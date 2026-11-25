// 从 Apache Druid 官方仓库导入英文原文文档到 en/ 目录，并生成英文侧边栏。
//
// 用法：
//   git clone --depth 1 --branch druid-0.21.1 --filter=blob:none --sparse https://github.com/apache/druid.git <dir>
//   git -C <dir> sparse-checkout set docs website
//   node scripts/import-en.mjs <dir>
//
// 生成内容：
//   en/**                                  英文页面（会先清空 en/）
//   .vitepress/generated/en-sidebar.json   英文侧边栏（来自 website/sidebars.json）
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DRUID_VERSION = '0.21.1';
const SITE_ORIGIN = 'https://druid.apache.org';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(rootDir, 'en');
const generatedDir = path.join(rootDir, '.vitepress', 'generated');

const srcRepo = process.argv[2];
if (!srcRepo) {
  console.error('Usage: node scripts/import-en.mjs <druid-repo-dir>');
  process.exit(1);
}
const srcDocs = path.resolve(srcRepo, 'docs');
const sidebarsFile = path.resolve(srcRepo, 'website', 'sidebars.json');
for (const p of [srcDocs, sidebarsFile])
  if (!fs.existsSync(p)) throw new Error(`Not found: ${p}`);

const toPosix = p => p.split(path.sep).join('/');
const sha1 = file => crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex');

function walk(dir, rel = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    if (e.name.startsWith('_') || e.name.startsWith('.')) return [];
    const r = rel ? `${rel}/${e.name}` : e.name;
    return e.isDirectory() ? walk(path.join(dir, e.name), r) : [r];
  });
}

// ---------- frontmatter ----------
function splitFrontmatter(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!m) return { data: {}, body: src };
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([\w-]+):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (/^".*"$/.test(v)) v = v.slice(1, -1).replace(/\\"/g, '"');
    else if (/^'.*'$/.test(v)) v = v.slice(1, -1).replace(/''/g, "'");
    data[kv[1]] = v;
  }
  return { data, body: src.slice(m[0].length) };
}

const yamlString = s => JSON.stringify(s);

// ---------- 图片：与根目录 assets/ 相同的文件直接复用，不重复存放 ----------
const rootAssets = path.join(rootDir, 'assets');
const assetDecision = new Map(); // en 内相对路径 -> 'root' | 'copy'
function resolveAsset(enRel) {
  if (assetDecision.has(enRel)) return assetDecision.get(enRel);
  let decision = 'copy';
  if (enRel.startsWith('assets/')) {
    const rootFile = path.join(rootAssets, enRel.slice('assets/'.length));
    if (fs.existsSync(rootFile) && sha1(rootFile) === sha1(path.join(srcDocs, enRel))) decision = 'root';
  }
  assetDecision.set(enRel, decision);
  return decision;
}

// ---------- 页面内容转换 ----------
function rewriteLinks(body, pageRel) {
  const pageDir = path.posix.dirname(pageRel);
  const fix = target => {
    if (/^(https?:|mailto:|#)/.test(target)) return target;
    if (target.startsWith('/')) return SITE_ORIGIN + target; // Docusaurus 站点内的绝对链接
    const [p, hash = ''] = target.split(/(?=#)/);
    if (!/\.(png|jpe?g|gif|svg)$/i.test(p)) return target;
    const enRel = path.posix.normalize(path.posix.join(pageDir, p));
    if (!fs.existsSync(path.join(srcDocs, enRel))) return target;
    if (resolveAsset(enRel) !== 'root') return target;
    // 从 en/<pageDir>/ 指向仓库根目录的 assets/
    const fromDir = path.posix.join('en', pageDir);
    return path.posix.relative(fromDir, enRel) + hash;
  };
  return body
    .replace(/(!?\[[^\]]*\]\()\s*([^)\s]+)/g, (_, pre, t) => pre + fix(t))
    .replace(/(<img\b[^>]*?\bsrc\s*=\s*")([^"]+)/gi, (_, pre, t) => pre + fix(t));
}

// 在代码块之外，把不是 HTML 标签的 <xxx> 转义，避免被 Vue 当成未闭合的元素
const HTML_TAGS = new Set(('a abbr b blockquote br caption center code col colgroup dd del details div dl dt em ' +
  'figcaption figure h1 h2 h3 h4 h5 h6 hr i img ins kbd li ol p pre q s small span strong sub summary sup ' +
  'table tbody td tfoot th thead tr tt u ul').split(' '));
function escapeStrayTags(body) {
  const parts = body.split(/(^ {0,3}(?:```|~~~)[^\n]*\n[\s\S]*?^ {0,3}(?:```|~~~)[ \t]*$)/m);
  return parts.map((part, i) => {
    if (i % 2 === 1) return part; // fenced code
    return part.split(/(`+[^`\n]*?`+)/).map((seg, j) => {
      if (j % 2 === 1) return seg; // inline code
      return seg.replace(/<(\/?)([A-Za-z][\w.:-]*)([^<>]*)>/g, (m, slash, name) =>
        HTML_TAGS.has(name.toLowerCase()) ? m : m.replace(/</g, '&lt;').replace(/>/g, '&gt;'));
    }).join('');
  }).join('');
}

// 官方原文中会导致 VitePress 编译失败的个别写法
const KNOWN_FIXES = {
  // `{ ... }` 会被 markdown-it-attrs 当成属性
  'development/extensions-core/test-stats.md': [
    ['S.E. = sqrt{ p1 * ( 1 - p1 )/n1 + p2 * (1 - p2)/n2) }', '`S.E. = sqrt{ p1 * ( 1 - p1 )/n1 + p2 * (1 - p2)/n2) }`'],
  ],
  // 原文把 </code> 写成了 <code>
  'querying/sql.md': [
    ['<code>timestamp_expr { + &#124; - } <interval_expr><code>', '<code>timestamp_expr { + &#124; - } &lt;interval_expr&gt;</code>'],
  ],
};

function convertPage(src, pageRel) {
  for (const [from, to] of KNOWN_FIXES[pageRel] ?? []) {
    if (!src.includes(from)) throw new Error(`Known fix no longer matches in ${pageRel}: ${from}`);
    src = src.replace(from, to);
  }
  const { data, body: rawBody } = splitFrontmatter(src.replace(/\r\n/g, '\n'));
  const title = data.title || path.posix.basename(pageRel, '.md');
  let body = rawBody.replace(/\{\{DRUIDVERSION\}\}/g, DRUID_VERSION);
  body = rewriteLinks(body, pageRel);
  body = escapeStrayTags(body);

  // Docusaurus 用 frontmatter 的 title 作为页面标题，VitePress 需要正文中的 H1
  const license = body.match(/^\s*<!--[\s\S]*?-->\s*/);
  const head = license ? license[0].trimEnd() + '\n\n' : '';
  const rest = license ? body.slice(license[0].length) : body.replace(/^\s+/, '');
  const fm = ['---', `title: ${yamlString(title)}`];
  if (data.sidebar_label) fm.push(`sidebar_label: ${yamlString(data.sidebar_label)}`);
  fm.push('---', '');
  return `${fm.join('\n')}${head}# ${title}\n\n${rest}`;
}

// ---------- 导入 ----------
fs.rmSync(outDir, { recursive: true, force: true });
const titles = {};
const files = walk(srcDocs);
const pages = files.filter(f => f.endsWith('.md'));

for (const rel of pages) {
  const src = fs.readFileSync(path.join(srcDocs, rel), 'utf8');
  const out = convertPage(src, rel);
  const { data } = splitFrontmatter(out);
  titles[rel.replace(/\.md$/, '')] = data.sidebar_label || data.title;
  fs.mkdirSync(path.dirname(path.join(outDir, rel)), { recursive: true });
  fs.writeFileSync(path.join(outDir, rel), out);
}

let copied = 0, reused = 0;
for (const rel of files.filter(f => !f.endsWith('.md'))) {
  if (resolveAsset(rel) === 'root') { reused++; continue; }
  fs.mkdirSync(path.dirname(path.join(outDir, rel)), { recursive: true });
  fs.copyFileSync(path.join(srcDocs, rel), path.join(outDir, rel));
  copied++;
}

// ---------- 侧边栏 ----------
const link = id => '/en/' + id.replace(/(^|\/)index$/, '$1');
const item = id => {
  if (!titles[id]) throw new Error(`sidebars.json references a missing page: ${id}`);
  return { text: titles[id], link: link(id) };
};
const sidebars = JSON.parse(fs.readFileSync(sidebarsFile, 'utf8')).docs;
const sidebar = Object.entries(sidebars)
  .filter(([category]) => category !== 'Hidden')
  .map(([category, entries], index) => ({
    text: category,
    collapsed: index > 1,
    items: entries.map(e => typeof e === 'string'
      ? item(e)
      : { text: e.label, collapsed: true, items: e.ids.map(item) }),
  }));

// en/ 首页
const home = [
  '---',
  'title: "Apache Druid documentation"',
  '---',
  '',
  `# Apache Druid ${DRUID_VERSION} documentation`,
  '',
  `This is the original English documentation of Apache Druid ${DRUID_VERSION}, imported from the`,
  `[apache/druid](https://github.com/apache/druid/tree/druid-${DRUID_VERSION}/docs) repository.`,
  'The Chinese translation is available [here](/).',
  '',
  ...sidebar.flatMap(group => [
    `## ${group.text}`,
    '',
    ...group.items.flatMap(i => i.items
      ? [`- ${i.text}`, ...i.items.map(c => `  - [${c.text}](${c.link})`)]
      : [`- [${i.text}](${i.link})`]),
    '',
  ]),
].join('\n');
fs.writeFileSync(path.join(outDir, 'index.md'), home);

fs.mkdirSync(generatedDir, { recursive: true });
fs.writeFileSync(path.join(generatedDir, 'en-sidebar.json'), JSON.stringify(sidebar, null, 2) + '\n');

console.log(`Imported ${pages.length} pages to ${toPosix(path.relative(rootDir, outDir))}/`);
console.log(`Assets: ${reused} reused from assets/, ${copied} copied to en/`);
