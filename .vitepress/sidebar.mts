import type { DefaultTheme } from 'vitepress';

// 由原 docsify 的 _sidebar.md 转换而来，新增页面时在这里维护目录
export const sidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'DRUID.ISHARKFLY.COM 概述',
    items: [
      { text: '项目概述', link: '/' },
      { text: '联系我们', link: '/CONTACT' },
    ],
  },
  {
    text: '开始使用',
    items: [
      { text: 'Druid 介绍', link: '/design/' },
      { text: '快速开始', link: '/tutorials/' },
      { text: 'Docker 容器', link: '/tutorials/docker' },
      { text: '独立服务器方式部署', link: '/operations/single-server' },
      { text: '集群方式部署', link: '/tutorials/cluster' },
    ],
  },
  {
    text: '教程（Tutorials）',
    items: [
      { text: '原生文件载入数据', link: '/tutorials/tutorial-batch' },
      { text: '从 Apache Kafka 载入数据', link: '/tutorials/tutorial-kafka' },
      { text: '从 Apache Hadoop 载入数据', link: '/tutorials/tutorial-batch-hadoop' },
      { text: '查询数据', link: '/tutorials/tutorial-query' },
      { text: 'Roll-up', link: '/tutorials/tutorial-rollup' },
      { text: '配置数据保存时间', link: '/tutorials/tutorial-retention' },
      { text: '更新已经存在的数据', link: '/tutorials/tutorial-update-data' },
      { text: '压缩段', link: '/tutorials/tutorial-compaction' },
      { text: '删除数据', link: '/tutorials/tutorial-delete-data' },
      { text: '写入数据导入属性', link: '/tutorials/tutorial-ingestion-spec' },
      { text: '转换导入数据', link: '/tutorials/tutorial-transform-spec' },
      { text: 'Kerberized HDFS 深度存储', link: '/tutorials/tutorial-kerberos-hadoop' },
    ],
  },
  {
    text: '设计（Design）',
    items: [
      { text: '设计', link: '/design/architecture' },
      { text: '段（Segments）', link: '/design/segments' },
      { text: '进程和服务', link: '/design/processes' },
      { text: '深度存储', link: '/dependencies/deep-storage' },
      { text: '元数据存储', link: '/dependencies/metadata-storage' },
      { text: 'ZooKeeper', link: '/dependencies/zookeeper' },
    ],
  },
  {
    text: '载入（Ingestion）',
    items: [
      { text: '载入数据', link: '/ingestion/' },
      { text: '数据格式', link: '/ingestion/data-formats' },
      { text: 'Schema 设计技巧', link: '/ingestion/schema-design' },
      { text: '数据管理', link: '/ingestion/data-management' },
      {
        text: '流（Stream）数据载入',
        items: [
          { text: 'Apache Kafka', link: '/development/extensions-core/kafka-ingestion' },
          { text: 'Amazon Kinesis', link: '/development/extensions-core/kinesis-ingestion' },
          { text: 'Tranquility', link: '/ingestion/tranquility' },
        ],
      },
      {
        text: '批量数据载入',
        items: [
          { text: '原生批量', link: '/ingestion/native-batch' },
          { text: 'Hadoop 数据载入', link: '/ingestion/hadoop' },
        ],
      },
      { text: '任务参考', link: '/ingestion/tasks' },
      { text: 'FAQ 常见问题', link: '/ingestion/faq' },
    ],
  },
  {
    text: '查询（Querying）',
    items: [
      { text: 'Druid SQL', link: '/querying/sql' },
      { text: '原生查询', link: '/querying/querying' },
      { text: '查询执行', link: '/querying/query-execution' },
      {
        text: '概念',
        items: [
          { text: '数据源', link: '/querying/datasource' },
          { text: '连接（joins）', link: '/querying/joins' },
        ],
      },
      {
        text: '原生查询类型',
        items: [
          { text: 'Timeseries 查询', link: '/querying/timeseriesquery' },
          { text: 'TopN 查询', link: '/querying/topnquery' },
          { text: 'GroupBy 查询', link: '/querying/groupbyquery' },
        ],
      },
    ],
  },
  {
    text: '开发（Development）',
    items: [
      { text: '在 Druid 中进行开发', link: '/development/' },
      { text: '创建扩展（extensions）', link: '/development/modules' },
    ],
  },
  {
    text: '其他杂项（Misc）',
    items: [
      { text: 'Druid 资源快速导航', link: '/misc/' },
    ],
  },
];
