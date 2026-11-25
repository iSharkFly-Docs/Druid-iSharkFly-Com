// 检查中文译文与英文原文的结构是否一致。
//
//   node scripts/check-zh.mjs design/architecture.md tutorials/index.md   # 检查指定页面
//   node scripts/check-zh.mjs design                                       # 检查目录下全部已翻译页面
//   node scripts/check-zh.mjs                                              # 检查全部已翻译页面
//
// 有错误时退出码为 1。
import fs from 'node:fs';
import path from 'node:path';
import {
  CJK, EN_DIR, ROOT_DIR, fencedBlocks, headings, isUntranslated, linesOutsideFences, listEnglishPages, splitFrontmatter, toPosix,
} from './zh-common.mjs';

const args = process.argv.slice(2).map(a => toPosix(a).replace(/^\.\//, '').replace(/\/$/, ''));
const all = listEnglishPages();
const targets = args.length
  ? all.filter(rel => args.some(a => rel === a || rel.startsWith(`${a}/`)))
  : all;

const count = (re, s) => (s.match(re) ?? []).length;

function linkTargets(body, file) {
  const dir = path.dirname(file);
  const out = [];
  for (const { line } of linesOutsideFences(body)) {
    const noCode = line.replace(/`[^`]*`/g, '');
    for (const m of noCode.matchAll(/\]\(\s*([^)\s]+)/g)) out.push(m[1]);
    for (const m of noCode.matchAll(/<img\b[^>]*?\bsrc\s*=\s*"([^"]+)"/gi)) out.push(m[1]);
  }
  // 非 .md 的相对路径按实际文件位置比较（中文页面的图片路径与英文不同）
  return out.map(t => {
    if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(t)) return t;
    const [p, suffix = ''] = t.split(/(?=[#?])/);
    if (/\.md$/i.test(p) || !p) return t;
    // 与 sync-zh.mjs 一致：只有实际存在的文件才按位置换算，否则（例如指向目录的链接）原样比较
    const abs = path.resolve(dir, decodeURI(p));
    if (!fs.existsSync(abs) || fs.statSync(abs).isDirectory()) return t;
    return toPosix(path.relative(ROOT_DIR, abs)) + suffix;
  }).sort();
}

function structure(body) {
  const outside = linesOutsideFences(body).map(l => l.line).join('\n');
  return {
    headings: headings(body).map(h => h.level).join(','),
    // 只匹配同一行内的 ::: 标记（\s 会跨行，吞掉下一段开头的英文单词）
    containers: (outside.match(/^[ \t]*:::[ \t]*[a-z]*/gm) ?? []).map(s => s.trim()).join(','),
    tableRows: count(/^\s*\|/gm, outside),
    tabs: count(/<Tabs\b/g, outside),
    tabItems: count(/<TabItem\b/g, outside),
    details: count(/<details\b/g, outside),
    listItems: count(/^\s*(?:[-*+]|\d+\.)\s+/gm, outside),
  };
}

let errors = 0, checked = 0, skipped = 0;
for (const rel of targets) {
  const zhFile = path.join(ROOT_DIR, rel);
  if (!fs.existsSync(zhFile)) continue;
  const zhSrc = fs.readFileSync(zhFile, 'utf8');
  if (isUntranslated(zhSrc)) { skipped++; continue; }
  checked++;
  const enFile = path.join(EN_DIR, rel);
  const en = splitFrontmatter(fs.readFileSync(enFile, 'utf8'));
  const zh = splitFrontmatter(zhSrc);
  const problems = [];
  const warnings = [];

  if (!zh.data.title) problems.push('frontmatter has no title');
  if (en.data.sidebar_label && !zh.data.sidebar_label) problems.push('frontmatter is missing sidebar_label');

  const a = structure(en.body), b = structure(zh.body);
  for (const key of Object.keys(a)) {
    if (a[key] === b[key]) continue;
    const msg = `${key}: English ${JSON.stringify(a[key])}, Chinese ${JSON.stringify(b[key])}`;
    (key === 'listItems' ? warnings : problems).push(msg);
  }

  const enBlocks = fencedBlocks(en.body), zhBlocks = fencedBlocks(zh.body);
  if (enBlocks.length !== zhBlocks.length) problems.push(`code blocks: English ${enBlocks.length}, Chinese ${zhBlocks.length}`);
  else enBlocks.forEach((block, i) => {
    if (block !== zhBlocks[i]) problems.push(`code block #${i + 1} differs from English (code must not be changed): ${JSON.stringify(block.split('\n')[0])}`);
  });

  const enLinks = linkTargets(en.body, enFile), zhLinks = linkTargets(zh.body, zhFile);
  const missing = enLinks.filter(l => !zhLinks.includes(l));
  const extra = zhLinks.filter(l => !enLinks.includes(l));
  if (missing.length || extra.length)
    problems.push(`links differ. missing: ${JSON.stringify([...new Set(missing)])} extra: ${JSON.stringify([...new Set(extra)])}`);

  const cjk = count(CJK, zh.body);
  const enWords = count(/[A-Za-z]{2,}/g, linesOutsideFences(en.body).map(l => l.line).join('\n').replace(/`[^`]*`/g, '').replace(/<!--[\s\S]*?-->/g, ''));
  // 只有一两句话的页面（如跳转说明）按英文长度降低要求
  if (cjk < Math.min(20, enWords * 0.5)) problems.push('page contains almost no Chinese');
  if (enWords > 200 && cjk < enWords * 0.5) warnings.push(`little Chinese relative to the English length (${cjk} CJK chars vs ${enWords} English words); part of the page may be untranslated`);

  if (problems.length || warnings.length) {
    console.log(`\n${rel}`);
    for (const p of problems) console.log(`  ERROR ${p}`);
    for (const w of warnings) console.log(`  warn  ${w}`);
  }
  errors += problems.length ? 1 : 0;
}

console.log(`\nChecked ${checked} translated page(s), skipped ${skipped} untranslated, ${errors} with errors.`);
process.exitCode = errors ? 1 : 0;
