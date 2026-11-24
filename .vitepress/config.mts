import { fileURLToPath } from 'node:url';
import { defineConfig, type DefaultTheme } from 'vitepress';
import { sidebar } from './sidebar.mts';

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
  srcExclude: ['**/node_modules/**', 'SUMMARY.md', '_sidebar.md'],
  // 原 docsify 使用 README.md 作为首页
  rewrites: {
    'README.md': 'index.md',
  },
  lang: 'zh-CN',
  title: 'Apache Druid',
  description: 'Apache Druid 中文技术文档',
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
    ...zhThemeText,
    nav: [
      { text: '首页', link: '/' },
      { text: '快速开始', link: '/tutorials/', activeMatch: '^/tutorials/' },
      { text: '设计', link: '/design/', activeMatch: '^/(design|dependencies)/' },
      { text: '载入', link: '/ingestion/', activeMatch: '^/ingestion/' },
      { text: '查询', link: '/querying/sql', activeMatch: '^/querying/' },
      { text: '开发', link: '/development/', activeMatch: '^/development/' },
      { text: '联系我们', link: '/CONTACT' },
    ],
    sidebar,
    search: {
      provider: 'local',
      options: { translations: zhSearchText },
    },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/cwiki-us-docs/druid-docs-cn' },
    ],
    lastUpdated: { text: '最后更新于' },
    footer: {
      message: '基于 Apache License 2.0 许可证发布。',
      copyright: 'Copyright © iSharkFly',
    },
  },
  vite: {
    build: { chunkSizeWarningLimit: 4096 },
    resolve: {
      // 文档工具链安装在 .vitepress/node_modules，根目录下的页面需要显式指向这里的 vue
      alias: [
        { find: /^vue$/, replacement: vueDir('') },
        { find: /^vue\/server-renderer$/, replacement: vueDir('server-renderer') },
      ],
    },
  },
});
