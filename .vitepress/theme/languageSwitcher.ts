import { computed } from 'vue';
import { useData } from 'vitepress';

// 参照 Angular-iSharkFly-Com：中文在根目录，英文原文在 /en/ 下。
// 两边页面不完全对应：切换时优先跳到对方的同名页面，其次是移动后的页面（moved），都没有时跳到对方首页。
type SwitcherConfig = {
  enPrefix: string;
  pages: { zh: string[]; en: string[] };
  // 目标语言 -> { 当前页面: 目标页面 }
  moved?: { zh?: Record<string, string>; en?: Record<string, string> };
};

export type SwitcherLink = { text: string; link: string; lang?: string; active: boolean };

const READING_LANGUAGES = [
  { key: 'zh', text: '简体中文', lang: 'zh-CN' },
  { key: 'en', text: 'English', lang: 'en-US' },
] as const;

function pageUrl(base: string, page: string) {
  return base + page.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '');
}

export function useLanguageSwitcher() {
  const { page, theme, hash } = useData();
  const config = computed(() => theme.value.languageSwitcher as SwitcherConfig);

  const current = computed(() => {
    let rest = page.value.relativePath;
    const enDir = config.value.enPrefix.replace(/^\//, '') + '/';
    const reading = rest.startsWith(enDir) ? 'en' : 'zh';
    if (reading === 'en')
      rest = rest.slice(enDir.length);
    return { reading, page: rest };
  });

  function linkFor(reading: 'zh' | 'en', keepHash: boolean) {
    const base = reading === 'en' ? config.value.enPrefix + '/' : '/';
    if (reading === current.value.reading)
      return pageUrl(base, current.value.page) + (keepHash ? hash.value : '');
    if (config.value.pages[reading].includes(current.value.page))
      return pageUrl(base, current.value.page);
    const moved = config.value.moved?.[reading]?.[current.value.page];
    return moved ? pageUrl(base, moved) : base;
  }

  const isZh = computed(() => current.value.reading === 'zh');

  const readingLanguages = computed<SwitcherLink[]>(() => READING_LANGUAGES.map(reading => ({
    text: reading.text,
    lang: reading.lang,
    link: linkFor(reading.key, true),
    active: reading.key === current.value.reading,
  })));

  const labels = computed(() => isZh.value
    ? { menu: '切换语言', reading: '阅读语言' }
    : { menu: 'Change language', reading: 'Language' });

  const currentLabel = computed(() =>
    READING_LANGUAGES.find(reading => reading.key === current.value.reading)!.text);

  return { readingLanguages, labels, currentLabel, isZh };
}
