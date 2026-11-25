import fs from 'node:fs';
import path from 'node:path';
import type { DefaultTheme } from 'vitepress';

// 中文侧边栏由英文侧边栏（.vitepress/generated/en-sidebar.json）生成：
// - 分类名按下表翻译
// - 页面名取中文页面 frontmatter 中的 sidebar_label / title（未翻译的页面保持英文）
const zhCategoryText: Record<string, string> = {
  'Getting started': '快速开始',
  'Ingestion tutorials': '数据摄取教程',
  'Data management tutorials': '数据管理教程',
  'Querying tutorials': '查询教程',
  'Other tutorials': '其他教程',
  'Design': '设计',
  'Services': '服务',
  'Ingestion': '数据摄取',
  'Ingestion concepts': '摄取概念',
  'SQL-based batch': '基于 SQL 的批量摄取',
  'Streaming': '流式摄取',
  'Classic batch': '经典批量摄取',
  'Data management': '数据管理',
  'Compaction': '压缩',
  'Querying': '查询',
  'Druid SQL': 'Druid SQL',
  'Native query types': '原生查询类型',
  'Native query components': '原生查询组件',
  'Concepts': '概念',
  'Lookups': 'Lookup',
  'API reference': 'API 参考',
  'HTTP APIs': 'HTTP API',
  'Configuration': '配置',
  'Operations': '运维',
  'Monitoring': '监控',
  'Security': '安全',
  'Performance tuning': '性能调优',
  'Migration guides': '迁移指南',
  'Development': '开发',
  'Release info': '版本信息',
  'Misc': '其他',
};

const EN_PREFIX = '/en';

function pageFile(rootDir: string, link: string) {
  const rel = link.replace(/^\//, '');
  return path.join(rootDir, rel === '' || rel.endsWith('/') ? `${rel}index.md` : `${rel}.md`);
}

function zhPageTitle(rootDir: string, link: string): string | undefined {
  const file = pageFile(rootDir, link);
  if (!fs.existsSync(file)) return undefined;
  const fm = fs.readFileSync(file, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  if (/^untranslated:\s*true\s*$/m.test(fm)) return undefined;
  const value = (key: string) => {
    const v = fm.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))?.[1].trim();
    if (!v) return undefined;
    try { return /^".*"$/.test(v) ? JSON.parse(v) : v.replace(/^'(.*)'$/, '$1'); } catch { return v.slice(1, -1); }
  };
  return value('sidebar_label') ?? value('title');
}

export function zhSidebar(enSidebar: DefaultTheme.SidebarItem[], rootDir: string): DefaultTheme.SidebarItem[] {
  const toZh = (link: string) => link.startsWith(`${EN_PREFIX}/`) ? link.slice(EN_PREFIX.length) : link;
  const mapItems = (items: DefaultTheme.SidebarItem[]): DefaultTheme.SidebarItem[] => items.map(item => {
    const link = item.link ? toZh(item.link) : undefined;
    const text = item.items
      ? zhCategoryText[item.text ?? ''] ?? item.text
      : (link && zhPageTitle(rootDir, link)) ?? item.text;
    return {
      ...item,
      text,
      ...(link ? { link } : {}),
      ...(item.items ? { items: mapItems(item.items) } : {}),
    };
  });
  return [
    {
      text: '概述',
      items: [
        { text: '项目概述', link: '/' },
        { text: '联系我们', link: '/CONTACT' },
      ],
    },
    ...mapItems(enSidebar),
  ];
}
