/**
 * 联网搜索服务：智谱优先（与 GLM Key 共用），失败后 Bing 兜底。
 * 结果只供模型引用，必须在回答中标明来自网络，不能冒充 LOTUS 数据。
 */

const SEARCH_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36";

function htmlChar(n) {
  try {
    return String.fromCodePoint(n);
  } catch (_) {
    return "";
  }
}

function decodeHtml(input) {
  return String(input || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => htmlChar(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => htmlChar(Number(d)))
    .replace(/&nbsp;|&ensp;|&emsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function reorderForBing(query) {
  const ascii = query.match(/[A-Za-z0-9][A-Za-z0-9\-'.]*/g) || [];
  if (!ascii.length) return query;
  const rest = query.replace(/[A-Za-z0-9][A-Za-z0-9\-'.]*/g, " ").replace(/\s+/g, " ").trim();
  return [...ascii, rest].filter(Boolean).join(" ");
}

function queryVariants(query) {
  const ascii = (query.match(/[A-Za-z][A-Za-z0-9\-'.]*/g) || []).filter((t) => t.length >= 3).join(" ");
  const cjk = (query.match(/[一-鿿]{2,}/g) || []).join(" ");
  const out = [reorderForBing(query)];
  if (ascii) out.push(reorderForBing(ascii));
  if (cjk) out.push(cjk);
  return [...new Set(out.filter(Boolean))];
}

function resultsRelevant(results, query) {
  const probes = [
    ...(query.match(/[一-鿿]{2,}/g) || []),
    ...(query.match(/[A-Za-z][A-Za-z0-9\-'.]{2,}/g) || []),
  ].slice(0, 4);
  if (!probes.length) return true;
  return results.some((r) => {
    const text = `${r.title || ""} ${r.snippet || ""}`.toLowerCase();
    return probes.some((p) => text.includes(p.toLowerCase()));
  });
}

export class WebSearchService {
  constructor({ configStore, env = process.env } = {}) {
    this.configStore = configStore;
    this.env = env;
    this.cache = new Map();
    this.zhipuDisabledUntil = 0;
  }

  async #zhipu(query, limit) {
    const apiKey = this.configStore?.apiKey;
    const res = await fetch("https://open.bigmodel.cn/api/paas/v4/web_search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        search_engine: "search_std",
        search_query: query,
        count: limit,
        search_recency_filter: "noLimit",
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`智谱搜索 ${res.status}: ${(await res.text()).slice(0, 160)}`);
    const data = await res.json();
    const list = Array.isArray(data.search_result) ? data.search_result : [];
    return list
      .map((x) => ({
        title: decodeHtml(x.title || "").slice(0, 180),
        snippet: decodeHtml(x.content || x.snippet || "").slice(0, 420),
        url: String(x.link || x.url || "").trim(),
      }))
      .filter((x) => /^https?:\/\//i.test(x.url));
  }

  async #bing(query, limit) {
    const url = `https://cn.bing.com/search?q=${encodeURIComponent(reorderForBing(query))}&setlang=zh-Hans`;
    const res = await fetch(url, {
      headers: { "User-Agent": SEARCH_UA, "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`Bing ${res.status}`);
    const html = await res.text();
    const chunks = html.split(/<li class="b_algo"/i).slice(1);
    const out = [];
    const seen = new Set();
    for (const chunk of chunks) {
      if (out.length >= limit) break;
      const a = chunk.match(/<h2[^>]*>[\s\S]*?<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
      if (!a) continue;
      const link = decodeHtml(a[1]);
      if (!/^https?:\/\//i.test(link) || seen.has(link)) continue;
      const p =
        chunk.match(/<p[^>]*class="[^"]*b_lineclamp[^"]*"[^>]*>([\s\S]*?)<\/p>/i) ||
        chunk.match(/<div[^>]*class="[^"]*b_caption[^"]*"[^>]*>([\s\S]*?)<\/li>/i);
      const snippet = p ? decodeHtml(p[1]).slice(0, 420) : "";
      seen.add(link);
      out.push({ title: decodeHtml(a[2]).slice(0, 180) || link, snippet, url: link });
    }
    return out;
  }

  async search(args = {}) {
    let query = String(args.query || "").replace(/\s+/g, " ").trim();
    if (!query) return { ok: false, error: "web_search 缺少 query" };
    if (query.length > 160) query = query.slice(0, 160);
    const limit = Math.max(1, Math.min(8, Number(args.limit) || 5));
    const cacheKey = `${query.toLowerCase()}|${limit}`;
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.at < 10 * 60 * 1000) return { ...cached.value, cached: true };

    const glmKey =
      this.configStore?.apiKey &&
      /bigmodel\.cn/i.test(this.configStore.baseURL || "") &&
      Date.now() > this.zhipuDisabledUntil;
    const order = this.env.SEARCH_PROVIDER === "bing" ? ["bing"] : glmKey ? ["glm", "bing"] : ["bing"];
    const errors = [];
    for (const engine of order) {
      const variants = engine === "glm" ? [query] : queryVariants(query);
      for (const variant of variants) {
        try {
          const results = engine === "glm" ? await this.#zhipu(variant, limit) : await this.#bing(variant, limit);
          if (results.length && resultsRelevant(results, query)) {
            const value = {
              ok: true,
              query,
              searchedAs: variant,
              engine: engine === "glm" ? "智谱联网" : "Bing",
              results,
              note: "以下为公开网页结果，不是 LOTUS 数据；回答时必须注明“来自网络”，并用 Markdown 链接列出 1–3 个来源。",
            };
            console.log(`[ai] web_search ${engine} · ${variant.slice(0, 50)} · ${results.length} 条`);
            this.cache.set(cacheKey, { at: Date.now(), value });
            if (this.cache.size > 60) this.cache.delete(this.cache.keys().next().value);
            return value;
          }
          const why = results.length ? "结果不相关" : "没有结果";
          errors.push(`${engine}(${variant.slice(0, 24)}): ${why}`);
          console.error(`[ai] web_search ${engine} ${variant.slice(0, 60)}: ${why}`);
        } catch (err) {
          const msg = String(err?.message || err).slice(0, 200);
          errors.push(`${engine}: ${msg.slice(0, 140)}`);
          console.error(`[ai] web_search ${engine} failed: ${msg}`);
          if (engine === "glm" && /(429|1113|余额不足)/.test(msg)) {
            this.zhipuDisabledUntil = Date.now() + 10 * 60 * 1000;
          }
        }
      }
    }
    return { ok: false, query, error: `联网搜索没有拿到结果（${errors.join("；")}）` };
  }
}
