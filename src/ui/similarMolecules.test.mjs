/**
 * 右侧卡相似分子助手测试（node:test，无网络；fetch 用桩）。
 * 运行：node --test src/ui/similarMolecules.test.mjs
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fetchSimilarByInchiKey,
  filterBySimilarity,
  formatSimilarity,
  resolveSimilarPoint,
} from "./similarMolecules.js";

const RESULTS = [
  { inchikey: "B-B-B", name: "低相似", similarity: 0.42 },
  { inchikey: "A-A-A", name: "高相似", similarity: 0.91 },
  { inchikey: "C-C-C", name: "坏值", similarity: "x" },
  { inchikey: "D-D-D", name: "零相似", similarity: 0 },
];

test("formatSimilarity: 百分比与非法值", () => {
  assert.equal(formatSimilarity(0.872), "87.2%");
  assert.equal(formatSimilarity(1), "100.0%");
  assert.equal(formatSimilarity("x"), "—");
  assert.equal(formatSimilarity(null), "—");
});

test("filterBySimilarity: 阈值过滤、降序、剔除坏值与零值、不改入参", () => {
  const before = RESULTS.map((r) => r.inchikey).join(",");
  assert.deepEqual(
    filterBySimilarity(RESULTS, 0).map((r) => r.inchikey),
    ["A-A-A", "B-B-B"]
  );
  assert.deepEqual(
    filterBySimilarity(RESULTS, 0.7).map((r) => r.inchikey),
    ["A-A-A"]
  );
  assert.deepEqual(filterBySimilarity(null, 0), []);
  assert.equal(RESULTS.map((r) => r.inchikey).join(","), before);
});

test("resolveSimilarPoint: 精选优先、结构云兜底、缺失返回 null", () => {
  const points = [
    { id: "ls:AAA-BBB-CCC", inchikey: "AAA-BBB-CCC" },
    { id: "mol:node:0", inchikey: "AAA-BBB-CCC" },
    { id: "ls:DDD-EEE-FFF" },
  ];
  // 同 InChIKey 出现两次时，命中的是数组中首个（精选点排在结构云前时优先精选）
  const featuredFirst = [points[1], points[0], points[2]];
  assert.equal(
    resolveSimilarPoint("aaa-bbb-ccc", featuredFirst).id,
    "mol:node:0"
  );
  // 点上缺 inchikey 字段时靠 ls:<key> id 命中
  assert.equal(resolveSimilarPoint("DDD-EEE-FFF", points).id, "ls:DDD-EEE-FFF");
  assert.equal(resolveSimilarPoint("ZZZ-ZZZ-ZZZ", points), null);
  assert.equal(resolveSimilarPoint("", points), null);
  assert.equal(resolveSimilarPoint("AAA-BBB-CCC", null), null);
});

test("fetchSimilarByInchiKey: 请求体形状与成功返回", async () => {
  let seen = null;
  const payload = { ok: true, results: RESULTS, metric: "Morgan + Tanimoto" };
  const data = await fetchSimilarByInchiKey(" aaa-bbb-ccc ", {
    limit: 8,
    fetchImpl: async (url, opts) => {
      seen = { url, opts };
      return { ok: true, status: 200, json: async () => payload };
    },
  });
  assert.equal(data, payload);
  assert.equal(seen.url, "/api/ai/chem/similar");
  assert.equal(seen.opts.method, "POST");
  assert.deepEqual(JSON.parse(seen.opts.body), {
    inchikey: "AAA-BBB-CCC",
    limit: 8,
    min_similarity: 0,
    include_papers: false,
  });
});

test("fetchSimilarByInchiKey: 服务错误、HTTP 错误与不可达均抛可读错误", async () => {
  await assert.rejects(
    fetchSimilarByInchiKey("AAA-BBB-CCC", {
      fetchImpl: async () => ({
        ok: false,
        status: 400,
        json: async () => ({ ok: false, error: "库中没有该结构" }),
      }),
    }),
    /库中没有该结构/
  );
  await assert.rejects(
    fetchSimilarByInchiKey("AAA-BBB-CCC", {
      fetchImpl: async () => ({
        ok: false,
        status: 502,
        json: async () => ({}),
      }),
    }),
    /HTTP 502/
  );
  await assert.rejects(
    fetchSimilarByInchiKey("AAA-BBB-CCC", {
      fetchImpl: async () => {
        throw new TypeError("Failed to fetch");
      },
    }),
    /不可达/
  );
  await assert.rejects(fetchSimilarByInchiKey("", { fetchImpl: async () => {} }), /缺少 InChIKey/);
});
