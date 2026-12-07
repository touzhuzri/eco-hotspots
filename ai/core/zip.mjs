/**
 * 零依赖 ZIP 条目解析（store/deflate）：只读不写。
 *
 * 插件安装上传 zip 时用：解析中央目录，解出条目录项的文本内容供插件管理器校验安装。
 * 仅支持 method 0/8；加密条目、zip64 直接拒绝。安全边界由调用方负责
 * （路径校验、总量上限在 plugin-manager._writeBundle 与本模块条目数上限）。
 */
import { inflateRawSync } from "node:zlib";

export const ZIP_LIMITS = Object.freeze({
  maxEntries: 2000,
  maxUncompressedBytes: 4 * 1024 * 1024,
});

function u16(buf, off) { return buf.readUInt16LE(off); }
function u32(buf, off) { return buf.readUInt32LE(off); }

function findEocd(buf) {
  const sig = 0x06054b50;
  const min = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= min; i--) {
    if (u32(buf, i) === sig) {
      const total = u16(buf, i + 10);
      const cdSize = u32(buf, i + 12);
      const cdOffset = u32(buf, i + 16);
      if (cdOffset + cdSize <= buf.length && (total === 0xffff || true)) return { total, cdSize, cdOffset };
    }
  }
  return null;
}

/** 解析 zip Buffer → { 文件名: utf8 文本 }（目录项跳过）。 */
export function unzipEntries(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 22) throw new Error("不是有效的 zip 文件");
  const eocd = findEocd(buf);
  if (!eocd) throw new Error("无法解析 zip 中央目录（可能已损坏或不是 zip）");
  const decoder = new TextDecoder("utf-8", { fatal: false });
  const entries = {};
  let totalOut = 0;
  let p = eocd.cdOffset;
  const count = Math.min(eocd.total, ZIP_LIMITS.maxEntries + 1);
  for (let n = 0; n < count; n++) {
    if (p + 46 > buf.length || u32(buf, p) !== 0x02014b50) break;
    const flags = u16(buf, p + 8);
    const method = u16(buf, p + 10);
    const compSize = u32(buf, p + 20);
    const uncompSize = u32(buf, p + 24);
    const nameLen = u16(buf, p + 28);
    const extraLen = u16(buf, p + 30);
    const commentLen = u16(buf, p + 32);
    const localOffset = u32(buf, p + 42);
    const nameStart = p + 46;
    const rawName = buf.subarray(nameStart, nameStart + nameLen).toString("utf8");
    const name = rawName.replace(/\\/g, "/");
    p = nameStart + nameLen + extraLen + commentLen;
    if (name.endsWith("/")) continue;
    if (flags & 0x1) throw new Error(`zip 含加密条目，无法安装：${name}`);
    // 本地文件头定位数据区
    if (localOffset + 30 > buf.length || u32(buf, localOffset) !== 0x04034b50) {
      throw new Error(`zip 条目定位失败：${name}`);
    }
    const lNameLen = u16(buf, localOffset + 26);
    const lExtraLen = u16(buf, localOffset + 28);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    const dataEnd = dataStart + compSize;
    if (dataEnd > buf.length) throw new Error(`zip 条目数据不完整：${name}`);
    if (uncompSize === 0xffffffff) throw new Error(`zip 条目过大暂不支持（zip64）：${name}`);
    let out;
    if (method === 0) {
      out = buf.subarray(dataStart, dataEnd);
    } else if (method === 8) {
      try {
        out = inflateRawSync(buf.subarray(dataStart, dataEnd));
      } catch (e) {
        throw new Error(`zip 条目解压失败：${name}（${e?.message || e}）`);
      }
    } else {
      throw new Error(`不支持的 zip 压缩方式（${method}）：${name}`);
    }
    totalOut += out.length;
    if (totalOut > ZIP_LIMITS.maxUncompressedBytes) throw new Error("zip 解压后总大小过大");
    entries[name] = decoder.decode(out);
  }
  if (Object.keys(entries).length > ZIP_LIMITS.maxEntries) throw new Error("zip 条目过多");
  return entries;
}
