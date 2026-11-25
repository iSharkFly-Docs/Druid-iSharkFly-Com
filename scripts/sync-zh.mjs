// 让根目录的中文页面与 en/ 下的英文页面一一对应（参照 Angular-iSharkFly-Com 的 scripts/sync-zh.mjs）。
//
//   node scripts/sync-zh.mjs
//
// - 还没有翻译的页面：写入英文原文，frontmatter 加 untranslated: true（页面顶部会显示“本页尚未翻译”的提示）。
//   图片等相对路径会按中文页面的位置重新计算。重新导入英文后再运行一次即可刷新这些页面。
// - 已翻译的页面（没有 untranslated 标记）：不改动内容，只给标题补上与英文相同的锚点 {#english-slug}，
//   这样站内的 #锚点 链接在中文页面中依然有效。
// - 英文中已经不存在的未翻译页面会被删除；已翻译但英文已不存在的页面只给出提示。
import fs from 'node:fs';
import path from 'node:path';
import {
  CJK, EN_DIR, ROOT_DIR, headingIds, headings, isUntranslated, listEnglishPages, splitFrontmatter, toPosix,
} from './zh-common.mjs';

const enPages = listEnglishPages();
const enSet = new Set(enPages);

// 中文页面的相对链接：链接目标在英文页面所在目录中解析，再换算成相对中文页面所在目录的路径。
// .md 链接不变，因为两边目录结构相同。
function relocateLinks(body, rel) {
  const enDir = path.dirname(path.join(EN_DIR, rel));
  const zhDir = path.dirname(path.join(ROOT_DIR, rel));
  const fix = target => {
    if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(target)) return target;
    const [p, suffix = ''] = target.split(/(?=[#?])/);
    if (/\.md$/i.test(p) || !p) return target;
    const abs = path.resolve(enDir, decodeURI(p));
    if (!fs.existsSync(abs)) return target;
    return toPosix(path.relative(zhDir, abs)) + suffix;
  };
  return body
    .replace(/(\]\()\s*([^)\s]+)/g, (_, pre, t) => pre + fix(t))
    .replace(/(<img\b[^>]*?\bsrc\s*=\s*")([^"]+)/gi, (_, pre, t) => pre + fix(t));
}

function untranslatedCopy(rel) {
  const src = fs.readFileSync(path.join(EN_DIR, rel), 'utf8');
  const { raw, body } = splitFrontmatter(src);
  return `---\n${raw}\nuntranslated: true\n---\n${relocateLinks(body, rel)}`;
}

// 给已翻译页面的标题补上英文锚点
function addAnchors(rel, zhSrc) {
  const enBody = splitFrontmatter(fs.readFileSync(path.join(EN_DIR, rel), 'utf8')).body;
  const ids = headingIds(enBody);
  const { body } = splitFrontmatter(zhSrc);
  const offset = zhSrc.length - body.length;
  const zhHeadings = headings(body);
  if (zhHeadings.length !== ids.length) {
    console.warn(`[anchors skipped] ${rel}: ${zhHeadings.length} headings, English has ${ids.length}`);
    return zhSrc;
  }
  const lines = body.split('\n');
  zhHeadings.forEach((h, i) => {
    if (h.anchor || h.level === 1) return;
    lines[h.index] = lines[h.index].replace(/\s*#*\s*$/, '') + ` {#${ids[i]}}`;
  });
  return zhSrc.slice(0, offset) + lines.join('\n');
}

let created = 0, refreshed = 0, translated = 0, removed = 0;
const translatedPages = [];

for (const rel of enPages) {
  const zhFile = path.join(ROOT_DIR, rel);
  const exists = fs.existsSync(zhFile);
  const current = exists ? fs.readFileSync(zhFile, 'utf8') : '';
  if (exists && !isUntranslated(current)) {
    const next = addAnchors(rel, current);
    if (next !== current) fs.writeFileSync(zhFile, next);
    translated++;
    translatedPages.push(rel);
    continue;
  }
  const copy = untranslatedCopy(rel);
  if (copy !== current) {
    fs.mkdirSync(path.dirname(zhFile), { recursive: true });
    fs.writeFileSync(zhFile, copy);
    exists ? refreshed++ : created++;
  }
}

// 清理英文中已不存在的页面
const SKIP_TOP = new Set(['en', 'node_modules', 'scripts', 'assets', 'img']);
(function clean(dir, rel) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || (!rel && SKIP_TOP.has(e.name))) continue;
    const r = rel ? `${rel}/${e.name}` : e.name;
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) {
      clean(abs, r);
      if (!fs.readdirSync(abs).length) fs.rmdirSync(abs);
    } else if (rel && e.name.endsWith('.md') && !enSet.has(r)) {
      if (isUntranslated(fs.readFileSync(abs, 'utf8'))) {
        fs.rmSync(abs);
        removed++;
      } else {
        console.warn(`[orphan] ${r} is translated but no longer exists in en/`);
      }
    }
  }
})(ROOT_DIR, '');

const cjkPages = translatedPages.filter(rel => (fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8').match(CJK) ?? []).length > 50);
console.log(`Pages: ${enPages.length}, translated: ${translated} (${cjkPages.length} contain Chinese), untranslated created: ${created}, refreshed: ${refreshed}, removed: ${removed}`);
