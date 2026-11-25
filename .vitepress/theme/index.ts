import { h } from 'vue';
import DefaultTheme from 'vitepress/theme';
import type { Theme } from 'vitepress';
import UntranslatedNotice from './components/UntranslatedNotice.vue';
import Tabs from './components/Tabs.vue';
import TabItem from './components/TabItem.vue';
import './custom.css';

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    // 英文原文（Docusaurus）中的 <Tabs>/<TabItem>，组件来自 Angular-iSharkFly-Com
    app.component('Tabs', Tabs);
    app.component('TabItem', TabItem);
  },
  // 未翻译页面（frontmatter untranslated: true）顶部显示提示，组件来自 Angular-iSharkFly-Com
  Layout: () => h(DefaultTheme.Layout, null, {
    'doc-before': () => h(UntranslatedNotice),
  }),
} satisfies Theme;
