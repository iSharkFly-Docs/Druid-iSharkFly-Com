// sync-zh.mjs 与 check-zh.mjs 共用的工具函数
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const EN_DIR = path.join(ROOT_DIR, 'en');

export const toPosix = p => p.split(path.sep).join('/');

// en/ 下的全部页面（相对路径，不含 en/ 前缀）。en/index.md 是英文首页，中文首页是 README.md，所以不参与同步。
export function listEnglishPages(dir = EN_DIR, rel = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) return listEnglishPages(path.join(dir, e.name), r);
    return e.name.endsWith('.md') && r !== 'index.md' ? [r] : [];
  });
}

export function splitFrontmatter(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!m) return { raw: '', data: {}, body: src };
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([\w-]+):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (/^".*"$/.test(v)) {
      try { v = JSON.parse(v); } catch { v = v.slice(1, -1); }
    } else if (/^'.*'$/.test(v)) v = v.slice(1, -1).replace(/''/g, "'");
    data[kv[1]] = v;
  }
  return { raw: m[1], data, body: src.slice(m[0].length) };
}

export const isUntranslated = src => /^untranslated:\s*true\s*$/m.test(splitFrontmatter(src).raw);

// 围栏行：反引号围栏的 info string 不能含反引号（CommonMark），否则是行内代码，例如 ```cpu,...``` 不是围栏
function fenceMatch(line) {
  const m = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
  if (!m || (m[1][0] === '`' && m[2].includes('`'))) return null;
  return m;
}

// 逐行遍历，跳过代码块
export function linesOutsideFences(body) {
  const result = [];
  let fence = null;
  body.split('\n').forEach((line, index) => {
    const m = fenceMatch(line);
    if (m) {
      if (!fence) fence = m[1];
      else if (m[1][0] === fence[0] && m[1].length >= fence.length) fence = null;
      return;
    }
    if (!fence) result.push({ line, index });
  });
  return result;
}

export function fencedBlocks(body) {
  const blocks = [];
  let fence = null, current = [];
  for (const line of body.split('\n')) {
    const m = fenceMatch(line);
    if (m && !fence) { fence = m[1]; current = [line.trim()]; continue; }
    if (fence) {
      if (m && m[1][0] === fence[0] && m[1].length >= fence.length) {
        current.push(line.trim());
        blocks.push(current.join('\n'));
        fence = null;
      } else current.push(line.replace(/\s+$/, ''));
    }
  }
  return blocks;
}

// 与 VitePress 默认的标题 slugify 相同
export function slugify(str) {
  return str.normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[\u0000-\u001f]/g, '')
    .replace(/[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'“”‘’<>,.?/]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/^(\d)/, '_$1')
    .toLowerCase();
}

const CUSTOM_ANCHOR = /\s*\{#([^}\s]+)\}\s*$/;

// 标题列表：{ level, text, anchor(自定义锚点), index(行号) }
export function headings(body) {
  return linesOutsideFences(body).flatMap(({ line, index }) => {
    const m = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (!m) return [];
    const custom = m[2].match(CUSTOM_ANCHOR);
    return [{ level: m[1].length, text: m[2].replace(CUSTOM_ANCHOR, ''), anchor: custom?.[1], index }];
  });
}

// 标题渲染后的纯文本（近似 markdown-it 的结果）
function headingPlainText(text) {
  return text
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

// 英文页面每个标题最终的 id（含重复标题的 -1、-2 后缀）
export function headingIds(body) {
  const seen = {};
  return headings(body).map(h => {
    if (h.anchor) return h.anchor;
    const base = slugify(headingPlainText(h.text));
    const count = seen[base] ?? 0;
    seen[base] = count + 1;
    return count ? `${base}-${count}` : base;
  });
}

export const CJK = /[一-鿿]/g;
