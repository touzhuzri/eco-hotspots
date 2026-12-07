/** 联网兜底策略：业务策略层，不进入通用 Agent Loop。 */

export function wantsWebSearch(text) {
  return /(联网|上网|网上查|网络搜索|网页搜索|web[_\s-]?search|最新(?:消息|研究|进展|新闻)|实时|新闻)/i.test(
    String(text || "")
  );
}

export function looksInformational(text) {
  const t = String(text || "");
  if (/(订|买|下单|预订|点餐|打开|关闭|设置|删除|发送|安装|下载|帮我做|制作)/.test(t)) {
    return false;
  }
  return /[？?]|什么|为什么|怎么|如何|哪|是否|有没有|介绍|研究|资料|信息|数据|历史|最新|来源|机制|作用|原理|成分|区别|对比|进展/.test(
    t
  );
}

export function looksStuck(text) {
  const t = String(text || "").trim();
  if (!t || t.length > 360) return false;
  return /(无法(?:回答|提供|完成|确定|查询)|不能(?:回答|提供|确定)|查不到|没有(?:相关|匹配|找到)[^。\n]{0,10}(?:数据|信息|结果)|超出[^。\n]{0,8}(?:范围|数据)|不在[^。\n]{0,8}(?:范围|数据)|没有足够)/.test(
    t
  );
}

export function searchQueryFrom(text) {
  let q = String(text || "")
    .replace(/\[附件\][^\n]*/g, " ")
    .replace(/[「」『』“”‘’]/g, " ")
    .replace(/\n+/g, " ")
    .trim();
  q = q.replace(
    /^(请|麻烦你?|帮我|你可以|能否|可以)?\s*(先|再)?\s*(联网|上网|在网上|网上|网络|网页)?\s*(搜索一下|搜索|搜一下|搜搜|查一下|查查|查找|查询)?\s*[：:，,。]?\s*/i,
    ""
  );
  const first =
    q
      .split(/[，,。;；：:\n]/)
      .map((s) => s.trim())
      .filter(Boolean)[0] || q;
  q = first
    .replace(/(并|请)?\s*(给出|附上|提供)?\s*[^。]{0,14}(来源|链接|出处)[。]?$/i, "")
    .trim();
  return (q || String(text || "").trim()).slice(0, 120);
}
