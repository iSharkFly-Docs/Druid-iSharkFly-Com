import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type DefaultTheme } from 'vitepress';
import { zhSidebar } from './sidebar.mts';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 英文原文由 scripts/import-en.mjs 从 Apache Druid 官方仓库导入到 en/
const EN_PREFIX = '/en';
const enSidebarFile = path.join(rootDir, '.vitepress', 'generated', 'en-sidebar.json');
if (!fs.existsSync(enSidebarFile))
  throw new Error('Run "node scripts/import-en.mjs <druid-repo>" first. The file .vitepress/generated/en-sidebar.json is missing.');
const enSidebar: DefaultTheme.SidebarItem[] = JSON.parse(fs.readFileSync(enSidebarFile, 'utf8'));

// 中文基于旧版本，部分页面在新版英文中换了位置：中文页面 -> 英文页面
const enMovedFile = path.join(rootDir, '.vitepress', 'generated', 'en-moved.json');
const zhToEn: Record<string, string> = fs.existsSync(enMovedFile) ? JSON.parse(fs.readFileSync(enMovedFile, 'utf8')) : {};
// 反向（英文 -> 中文）只保留一对一的映射
const enTargets = Object.values(zhToEn);
const enToZh = Object.fromEntries(Object.entries(zhToEn)
  .filter(([, en]) => enTargets.indexOf(en) === enTargets.lastIndexOf(en))
  .map(([zh, en]) => [en, zh]));

const EXCLUDED_DIRS = ['.git', '.vitepress', '.idea', 'node_modules', 'scripts', 'assets', 'img'];
const EXCLUDED_FILES = ['SUMMARY.md', '_sidebar.md'];

function listPages(dir: string, rel = '', skip: string[] = []): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.includes(entry.name) || (!rel && skip.includes(entry.name)))
        return [];
      return listPages(path.join(dir, entry.name), `${rel}${entry.name}/`);
    }
    if (!entry.name.endsWith('.md') || EXCLUDED_FILES.includes(entry.name))
      return [];
    return [rel + (!rel && entry.name === 'README.md' ? 'index.md' : entry.name)];
  });
}

// 语言切换时用来判断对方是否有同名页面
const pagesByLanguage = {
  zh: listPages(rootDir, '', ['en']),
  en: listPages(path.join(rootDir, 'en')),
};

const vueDir = (subPath: string) =>
  fileURLToPath(new URL(`./node_modules/vue/${subPath}`, import.meta.url)).replace(/[\\/]$/, '');

const zhThemeText: DefaultTheme.Config = {
  outline: { level: [2, 3], label: '本页目录' },
  docFooter: { prev: '上一页', next: '下一页' },
  darkModeSwitchLabel: '外观',
  lightModeSwitchTitle: '切换到浅色模式',
  darkModeSwitchTitle: '切换到深色模式',
  sidebarMenuLabel: '菜单',
  returnToTopLabel: '回到顶部',
  langMenuLabel: '切换语言',
  skipToContentLabel: '跳到正文',
  notFound: {
    title: '页面未找到',
    quote: '你要找的页面不存在，或者已经被移动。',
    linkLabel: '返回首页',
    linkText: '返回首页',
  },
};

// 中文页面与 en/ 一一对应（scripts/sync-zh.mjs），导航与英文保持相同结构
const zhNav: DefaultTheme.NavItem[] = [
  { text: '首页', link: '/' },
  { text: '快速开始', link: '/tutorials/', activeMatch: '^/tutorials/' },
  { text: '设计', link: '/design/architecture', activeMatch: '^/design/' },
  { text: '数据摄取', link: '/ingestion/', activeMatch: '^/(ingestion|data-management)/' },
  { text: '查询', link: '/querying/sql', activeMatch: '^/querying/' },
  { text: 'API', link: '/api-reference/api-reference', activeMatch: '^/api-reference/' },
  { text: '配置', link: '/configuration/', activeMatch: '^/configuration/' },
  { text: '运维', link: '/operations/web-console', activeMatch: '^/operations/' },
  { text: '联系我们', link: '/CONTACT' },
];

const enNav: DefaultTheme.NavItem[] = [
  { text: 'Home', link: `${EN_PREFIX}/` },
  { text: 'Getting started', link: `${EN_PREFIX}/tutorials/`, activeMatch: `^${EN_PREFIX}/tutorials/` },
  { text: 'Design', link: `${EN_PREFIX}/design/architecture`, activeMatch: `^${EN_PREFIX}/design/` },
  { text: 'Ingestion', link: `${EN_PREFIX}/ingestion/`, activeMatch: `^${EN_PREFIX}/(ingestion|data-management)/` },
  { text: 'Querying', link: `${EN_PREFIX}/querying/sql`, activeMatch: `^${EN_PREFIX}/querying/` },
  { text: 'API', link: `${EN_PREFIX}/api-reference/api-reference`, activeMatch: `^${EN_PREFIX}/api-reference/` },
  { text: 'Configuration', link: `${EN_PREFIX}/configuration/`, activeMatch: `^${EN_PREFIX}/configuration/` },
  { text: 'Operations', link: `${EN_PREFIX}/operations/web-console`, activeMatch: `^${EN_PREFIX}/operations/` },
  { text: 'Development', link: `${EN_PREFIX}/development/overview`, activeMatch: `^${EN_PREFIX}/development/` },
];

const zhSearchText = {
  button: { buttonText: '搜索', buttonAriaLabel: '搜索' },
  modal: {
    displayDetails: '显示详细列表',
    resetButtonTitle: '清除查询',
    backButtonTitle: '关闭搜索',
    noResultsText: '没有找到结果',
    footer: {
      selectText: '选择',
      selectKeyAriaLabel: '回车',
      navigateText: '切换',
      navigateUpKeyAriaLabel: '向上',
      navigateDownKeyAriaLabel: '向下',
      closeText: '关闭',
      closeKeyAriaLabel: 'Esc',
    },
  },
};

export default defineConfig({
  // 文档直接放在仓库根目录
  srcDir: '.',
  srcExclude: ['**/node_modules/**', 'scripts/**', ...EXCLUDED_FILES],
  // 原 docsify 使用 README.md 作为首页
  rewrites: {
    'README.md': 'index.md',
  },
  lang: 'zh-CN',
  title: 'Apache Druid',
  description: 'Apache Druid 中文技术文档',
  locales: {
    root: {
      label: '简体中文',
      lang: 'zh-CN',
      link: '/',
      description: 'Apache Druid 中文技术文档',
      themeConfig: {
        ...zhThemeText,
        nav: zhNav,
        sidebar: zhSidebar(enSidebar, rootDir),
        lastUpdated: { text: '最后更新于' },
        footer: {
          message: '基于 Apache License 2.0 许可证发布。',
          copyright: 'Copyright © iSharkFly',
        },
      },
    },
    en: {
      label: 'English',
      lang: 'en-US',
      link: `${EN_PREFIX}/`,
      description: 'Apache Druid documentation',
      themeConfig: {
        nav: enNav,
        sidebar: enSidebar,
        footer: {
          message: 'Released under the Apache License 2.0.',
          copyright: 'Copyright © The Apache Software Foundation',
        },
      },
    },
  },
  cleanUrls: true,
  lastUpdated: true,
  ignoreDeadLinks: true,
  head: [
    // Google Tag Manager
    ['script', {}, `(function (w, d, s, l, i) {
        w[l] = w[l] || [];
        w[l].push({
            'gtm.start':
                new Date().getTime(), event: 'gtm.js'
        });
        var f = d.getElementsByTagName(s)[0],
            j = d.createElement(s), dl = l != 'dataLayer' ? '&l=' + l : '';
        j.async = true;
        j.src =
            'https://www.googletagmanager.com/gtm.js?id=' + i + dl;
        f.parentNode.insertBefore(j, f);
    })(window, document, 'script', 'dataLayer', 'GTM-W3NL9V');`],
    // End Google Tag Manager
  ],
  markdown: {
    theme: { light: 'github-light', dark: 'github-dark' },
    config: md => {
      // 防止行内代码和正文中的 {{ }} 被 Vue 当成模板插值
      const defaultCodeInline = md.renderer.rules.code_inline!;
      md.renderer.rules.code_inline = (tokens, idx, options, env, self) =>
        defaultCodeInline(tokens, idx, options, env, self).replace(/^<code/, '<code v-pre');
      const defaultText = md.renderer.rules.text!;
      md.renderer.rules.text = (tokens, idx, options, env, self) =>
        defaultText(tokens, idx, options, env, self).replace(/\{\{/g, '&#123;&#123;').replace(/\}\}/g, '&#125;&#125;');
    },
  },
  themeConfig: {
    outline: { level: [2, 3] },
    search: {
      provider: 'local',
      options: {
        locales: { root: { translations: zhSearchText } },
      },
    },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/cwiki-us-docs/druid-docs-cn' },
    ],
    languageSwitcher: {
      enPrefix: EN_PREFIX,
      pages: pagesByLanguage,
      moved: { en: zhToEn, zh: enToZh },
    },
  } as DefaultTheme.Config,
  vite: {
    build: { chunkSizeWarningLimit: 4096 },
    resolve: {
      // 文档工具链安装在 .vitepress/node_modules，根目录下的页面需要显式指向这里的 vue
      alias: [
        { find: /^vue$/, replacement: vueDir('') },
        { find: /^vue\/server-renderer$/, replacement: vueDir('server-renderer') },
        // 与 Angular-iSharkFly-Com 一样，用自定义的语言切换替换默认的 translations 菜单
        {
          find: /^.*\/VPNavBarTranslations\.vue$/,
          replacement: fileURLToPath(new URL('./theme/components/NavBarLanguageSwitcher.vue', import.meta.url)),
        },
        {
          find: /^.*\/VPNavScreenTranslations\.vue$/,
          replacement: fileURLToPath(new URL('./theme/components/NavScreenLanguageSwitcher.vue', import.meta.url)),
        },
      ],
    },
  },
});
