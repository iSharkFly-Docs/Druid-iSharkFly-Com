// 从 Apache Druid 官方仓库导入英文原文文档到 en/ 目录，并生成英文侧边栏。
//
// 用法：
//   git clone --depth 1 --branch druid-39.0.0 --filter=blob:none --sparse https://github.com/apache/druid.git <dir>
//   git -C <dir> sparse-checkout set docs website
//   node scripts/import-en.mjs <dir> [version]
//
// version 省略时从 <dir> 当前所在的 git tag（druid-x.y.z）读取。
// 也可以导入未打 tag 的分支（如 master）：此时必须给出 version（最新的正式版本号，用于下载链接等），
// 英文首页会注明实际导入的提交。
//
// 生成内容：
//   en/**                                  英文页面（会先清空 en/）
//   .vitepress/generated/en-sidebar.json   英文侧边栏（来自 website/sidebars.json）
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

function detectVersion() {
  try {
    // 同一个提交可能同时有 druid-x.y.z 和 druid-x.y.z-rcN，优先取正式版本
    const versions = execFileSync('git', ['-C', srcRepo, 'tag', '--points-at', 'HEAD'], { encoding: 'utf8' })
      .split(/\r?\n/).map(t => t.trim().match(/^druid-(.+)$/)?.[1]).filter(Boolean);
    return versions.find(v => !v.includes('-')) ?? versions[0];
  } catch {
    return undefined;
  }
}
const DRUID_VERSION = process.argv[3] || detectVersion();
if (!DRUID_VERSION)
  throw new Error('Cannot detect the Druid version from the git tag. Pass it as the second argument.');

// HEAD 不是 version 对应的正式版本时（例如 master），记录实际导入的提交
function detectSnapshot() {
  const git = (...args) => execFileSync('git', ['-C', srcRepo, ...args], { encoding: 'utf8' }).trim();
  if (git('tag', '--points-at', 'HEAD').split(/\r?\n/).includes(`druid-${DRUID_VERSION}`)) return undefined;
  return { commit: git('rev-parse', 'HEAD'), date: git('log', '-1', '--format=%cs') };
}
const snapshot = detectSnapshot();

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
const COMPONENTS = new Set(['Tabs', 'TabItem']);
function escapeStrayTags(body) {
  const parts = body.split(/(^ {0,3}(?:```|~~~)[^\n]*\n[\s\S]*?^ {0,3}(?:```|~~~)[ \t]*$)/m);
  return parts.map((part, i) => {
    if (i % 2 === 1) return part; // fenced code
    return part.split(/(`+[^`\n]*?`+)/).map((seg, j) => {
      if (j % 2 === 1) return seg; // inline code
      return seg.replace(/<(\/?)([A-Za-z][\w.:-]*)([^<>]*)>/g, (m, slash, name) =>
        HTML_TAGS.has(name.toLowerCase()) || COMPONENTS.has(name) ? m : m.replace(/</g, '&lt;').replace(/>/g, '&gt;'));
    }).join('');
  }).join('');
}

// 逐行遍历，标记每一行是否在代码块中
function eachLine(body, fn) {
  let fence = null;
  return body.split('\n').map((line, i, lines) => {
    const m = line.match(/^\s*(`{3,}|~{3,})/);
    if (m) {
      if (!fence) fence = m[1];
      else if (m[1][0] === fence[0] && m[1].length >= fence.length) fence = null;
      return line;
    }
    return fence ? line : fn(line, i, lines);
  });
}

// Docusaurus 的 <Tabs><TabItem value label> 转成主题中的 <Tabs :tabs="[...]">（组件来自 Angular-iSharkFly-Com）
function convertTabs(body) {
  const attr = (attrs, name) => {
    const m = attrs.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`));
    return m ? (m[1] ?? m[2]) : undefined;
  };
  const stack = [];
  const closed = [];
  const lines = eachLine(body, (line, i) => {
    if (/^\s*<Tabs\b[^>]*>\s*$/.test(line)) {
      stack.push({ index: i, tabs: [], defaultValue: undefined });
    } else if (/^\s*<TabItem\b/.test(line) && stack.length) {
      const attrs = line.match(/<TabItem\b([^>]*)>/)?.[1] ?? '';
      const value = attr(attrs, 'value');
      const top = stack[stack.length - 1];
      top.tabs.push({ label: attr(attrs, 'label') ?? value, value });
      if (/\bdefault\b(?!\s*=)/.test(attrs.replace(/"[^"]*"|'[^']*'/g, ''))) top.defaultValue = value;
      return line.replace(/<TabItem\b[^>]*>/, `<TabItem value="${value}">`);
    } else if (/^\s*<\/Tabs>\s*$/.test(line) && stack.length) {
      const top = stack.pop();
      closed.push(top);
    }
    return line;
  });
  if (stack.length) throw new Error('Unclosed <Tabs>');
  for (const { index, tabs, defaultValue } of closed) {
    const json = JSON.stringify(tabs).replace(/'/g, '\\u0027');
    const indent = lines[index].match(/^\s*/)[0];
    lines[index] = `${indent}<Tabs :tabs='${json}'${defaultValue ? ` default-value="${defaultValue}"` : ''}>`;
  }
  return lines.join('\n');
}

// MDX 写法：import 语句、Docusaurus 专有的提示框类型、用注释指定的标题锚点
function convertMdx(body) {
  return eachLine(body, line => line
    .replace(/^(#{1,6} .*?)\s*\{\/\*\s*#([\w-]+)\s*\*\/\}\s*$/, '$1 {#$2}')
    .replace(/^import \w+ from '@(?:theme|docusaurus)\/[^']+';?\s*$/, '')
    .replace(/^(\s*):::caution\b/, '$1:::warning')
    .replace(/^(\s*):::note\b/, '$1:::info')).join('\n');
}

// 官方原文中会导致 VitePress 编译失败的个别写法（换版本后不再匹配的只给出提示）
const KNOWN_FIXES = {
  // `{ ... }` 会被 markdown-it-attrs 当成属性
  'development/extensions-core/test-stats.md': [
    ['S.E. = sqrt{ p1 * ( 1 - p1 )/n1 + p2 * (1 - p2)/n2) }', '`S.E. = sqrt{ p1 * ( 1 - p1 )/n1 + p2 * (1 - p2)/n2) }`'],
  ],
  // 原文把 </code> 写成了 <code>
  'querying/sql.md': [
    ['<code>timestamp_expr { + &#124; - } <interval_expr><code>', '<code>timestamp_expr { + &#124; - } &lt;interval_expr&gt;</code>'],
  ],
  // Docusaurus 的 <BrowserOnly> 跳转页，改成普通链接
  'tutorials/tutorial-jdbc.md': [
    [/Redirecting you to the Druid JDBC driver documentation\.\.\.\s*<BrowserOnly>[\s\S]*?<\/BrowserOnly>/,
      'This page has moved to the [Druid JDBC driver documentation](../querying/sql-jdbc.md).'],
  ],
};

function convertPage(src, pageRel) {
  for (const [from, to] of KNOWN_FIXES[pageRel] ?? []) {
    const matches = typeof from === 'string' ? src.includes(from) : from.test(src);
    if (!matches) {
      console.warn(`[known fix skipped] ${pageRel}: ${from}`);
      continue;
    }
    src = src.replace(from, to);
  }
  const { data, body: rawBody } = splitFrontmatter(src.replace(/\r\n/g, '\n'));
  const title = data.title || path.posix.basename(pageRel, '.md');
  let body = rawBody.replace(/\{\{DRUIDVERSION\}\}/g, DRUID_VERSION);
  body = convertMdx(body);
  body = convertTabs(body);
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
const idToPage = {}; // Docusaurus 文档 id（目录 + frontmatter id）-> 文件路径（不含 .md）
const files = walk(srcDocs);
const pages = files.filter(f => f.endsWith('.md'));

for (const rel of pages) {
  const src = fs.readFileSync(path.join(srcDocs, rel), 'utf8');
  const page = rel.replace(/\.md$/, '');
  const docId = splitFrontmatter(src).data.id?.trim();
  idToPage[docId ? path.posix.join(path.posix.dirname(page), docId) : page] = page;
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
  const page = idToPage[id] ?? id;
  if (!titles[page]) throw new Error(`sidebars.json references a missing page: ${id}`);
  return { text: titles[page], link: link(page) };
};
// 支持两种 sidebars.json 格式：
//   Docusaurus 1（0.x 版本）：{ "Category": ["id", { type: "subcategory", label, ids }] }
//   Docusaurus 2+（新版本）：[ "id", { type: "category", label, link?: { type: "doc", id }, items } ]
function convertEntry(e, depth) {
  if (typeof e === 'string') return item(e);
  if (e.type === 'doc') return item(e.id);
  if (e.type === 'link') return { text: e.label, link: e.href };
  if (e.type === 'subcategory') return { text: e.label, collapsed: true, items: e.ids.map(item) };
  if (e.type === 'category') {
    const group = { text: e.label, collapsed: depth > 0, items: e.items.map(c => convertEntry(c, depth + 1)) };
    if (e.link?.type === 'doc') group.link = item(e.link.id).link;
    return group;
  }
  throw new Error(`Unsupported sidebar entry: ${JSON.stringify(e)}`);
}
const sidebars = JSON.parse(fs.readFileSync(sidebarsFile, 'utf8')).docs;
const sidebar = Array.isArray(sidebars)
  ? sidebars.map(e => convertEntry(e, 0))
  : Object.entries(sidebars)
    .filter(([category]) => category !== 'Hidden')
    .map(([category, entries], index) => ({
      text: category,
      collapsed: index > 1,
      items: entries.map(e => convertEntry(e, 1)),
    }));

// en/ 首页
function homeList(items, depth) {
  const pad = '  '.repeat(depth);
  return items.flatMap(i => i.items
    ? [`${pad}- ${i.link ? `[${i.text}](${i.link})` : i.text}`, ...homeList(i.items, depth + 1)]
    : [`${pad}- [${i.text}](${i.link})`]);
}
const home = [
  '---',
  'title: "Apache Druid documentation"',
  '---',
  '',
  ...(snapshot ? [
    '# Apache Druid documentation (development version)',
    '',
    `This is the original English documentation from the development branch of Apache Druid, at commit`,
    `[${snapshot.commit.slice(0, 10)}](https://github.com/apache/druid/tree/${snapshot.commit}/docs) (${snapshot.date}).`,
    `It may describe features that are not in the latest release, ${DRUID_VERSION}.`,
  ] : [
    `# Apache Druid ${DRUID_VERSION} documentation`,
    '',
    `This is the original English documentation of Apache Druid ${DRUID_VERSION}, imported from the`,
    `[apache/druid](https://github.com/apache/druid/tree/druid-${DRUID_VERSION}/docs) repository.`,
  ]),
  'The Chinese translation is available [here](/).',
  '',
  ...sidebar.flatMap(group => group.items
    ? [`## ${group.link ? `[${group.text}](${group.link})` : group.text}`, '', ...homeList(group.items, 0), '']
    : [`- [${group.text}](${group.link})`, '']),
].join('\n');
fs.writeFileSync(path.join(outDir, 'index.md'), home);

// ---------- 移动过的页面：中文页面（基于旧版本）在英文中找不到同名页面时，语言切换按此跳转 ----------
// 来源 1：官方 website/redirects.js（只当作数据解析，不执行）
// 来源 2：英文中只有一个同名文件时，视为移动到了该位置
function loadRedirects() {
  const file = path.resolve(srcRepo, 'website', 'redirects.js');
  if (!fs.existsSync(file)) return [];
  const m = fs.readFileSync(file, 'utf8').match(/=\s*(\[[\s\S]*\])\s*;?\s*module\.exports/);
  if (!m) {
    console.warn('[redirects] website/redirects.js has an unexpected format, skipped');
    return [];
  }
  try {
    // 去掉 JS 数组/对象中的尾逗号后按 JSON 解析
    return JSON.parse(m[1].replace(/,(\s*[\]}])/g, '$1'));
  } catch (e) {
    console.warn(`[redirects] cannot parse website/redirects.js, skipped: ${e.message}`);
    return [];
  }
}
const docPath = url => url.replace(/^\/docs\/[^/]+\//, '').replace(/\.html$/, '').replace(/\/$/, '');
const enPageSet = new Set(Object.values(idToPage));
const redirectMap = {};
for (const { from, to } of loadRedirects())
  for (const f of [].concat(from)) redirectMap[docPath(f)] = idToPage[docPath(to)] ?? docPath(to);
const resolveMoved = page => {
  for (let i = 0, p = page; i < 10 && p; i++, p = redirectMap[p] ?? redirectMap[`${p}/index`]) {
    if (enPageSet.has(p)) return p;
    if (enPageSet.has(`${p}/index`)) return `${p}/index`;
  }
  return undefined;
};
const byBasename = {};
for (const p of enPageSet) (byBasename[path.posix.basename(p)] ??= []).push(p);

const zhPages = [];
(function collect(dir, rel) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (!rel && ['en', 'node_modules', 'scripts', 'assets', 'img'].includes(e.name) || e.name.startsWith('.')) continue;
      collect(path.join(dir, e.name), `${rel}${e.name}/`);
    } else if (e.name.endsWith('.md')) {
      zhPages.push(rel + e.name.replace(/\.md$/, ''));
    }
  }
})(rootDir, '');

// 保留之前记录的映射：旧的中文页面删除后，无法再从 zhPages 推算出来
const movedFile = path.join(generatedDir, 'en-moved.json');
const moved = {};
for (const [from, to] of Object.entries(fs.existsSync(movedFile) ? JSON.parse(fs.readFileSync(movedFile, 'utf8')) : {})) {
  const page = from.replace(/\.md$/, '');
  const target = enPageSet.has(page) ? undefined : resolveMoved(to.replace(/\.md$/, ''));
  if (target) moved[from] = `${target}.md`;
}
for (const page of zhPages.sort()) {
  if (enPageSet.has(page)) continue;
  const target = resolveMoved(page) ?? (byBasename[path.posix.basename(page)]?.length === 1 ? byBasename[path.posix.basename(page)][0] : undefined);
  if (target) moved[`${page}.md`] = `${target}.md`;
}

fs.mkdirSync(generatedDir, { recursive: true });
fs.writeFileSync(path.join(generatedDir, 'en-sidebar.json'), JSON.stringify(sidebar, null, 2) + '\n');
fs.writeFileSync(movedFile, JSON.stringify(Object.fromEntries(Object.entries(moved).sort()), null, 2) + '\n');

console.log(`Imported ${pages.length} pages to ${toPosix(path.relative(rootDir, outDir))}/ (Druid ${DRUID_VERSION})`);
console.log(`Assets: ${reused} reused from assets/, ${copied} copied to en/`);
console.log(`Moved pages mapped for the language switcher: ${Object.keys(moved).length}`);
