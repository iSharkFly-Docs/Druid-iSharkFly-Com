# Druid 中文翻译术语表

翻译 `en/` 下的英文原文时使用。术语来自本项目早期（0.21.1）中文译文中最常用的译法，保持读者熟悉的用词。

## 原则

- 面向中文技术读者，译文自然通顺，不逐字硬译；句子过长时可以拆分。
- 中英文之间、中文与数字之间加一个空格，例如 `Apache Druid 的 Broker 进程`、`默认为 5 分钟`。
- 使用全角中文标点（，。：；？！（）），代码、路径、属性名、英文短语内部保留半角。
- 第一次出现的重要术语可以在中文后用括号附英文，例如 `压缩（compaction）`，之后直接用中文。
- 不翻译：代码块、行内代码、配置属性名、API 路径、JSON 字段、命令、类名、文件名、URL、产品名。
- 进程/服务名保留英文首字母大写：Coordinator、Overlord、Broker、Router、Historical、MiddleManager、Indexer、Peon。
- 保持 Markdown 结构与原文完全一致：标题层级和数量、代码块、表格行列、列表、`:::` 提示框、`<Tabs>`/`<TabItem>`、`<details>`/`<summary>`、链接目标、图片路径。

## 术语

| English | 中文 | 说明 |
|---|---|---|
| segment | 段 | segment file 译为段文件 |
| ingestion / ingest | 摄取 | 侧边栏分类名也用“数据摄取” |
| batch ingestion | 批量摄取 | |
| streaming ingestion | 流式摄取 | |
| native batch | 原生批量 | |
| datasource | 数据源 | |
| deep storage | 深度存储 | |
| metadata storage / metadata store | 元数据存储 | |
| task | 任务 | |
| supervisor | supervisor | 保留英文 |
| compaction | 压缩 | 首次出现可写“压缩（compaction）” |
| rollup / roll-up | rollup | 保留英文，必要时说明“预聚合” |
| dimension | 维度 | |
| metric | 指标 | |
| query | 查询 | |
| native query | 原生查询 | |
| cluster | 集群 | |
| process | 进程 | |
| service | 服务 | |
| server | 服务器 | |
| partition / partitioning | 分区 | |
| shard / sharding | 分片 | |
| granularity | 粒度 | segmentGranularity、queryGranularity 保留英文属性名 |
| interval | 时间间隔 / 间隔 | |
| retention | 保留 | retention rule 译为保留规则 |
| load rule / drop rule | 加载规则 / 删除规则 | |
| tier | tier | 保留英文 |
| lookup | lookup | 保留英文 |
| aggregation / aggregator | 聚合 / 聚合器 | |
| post-aggregation | 后聚合 | |
| sketch | sketch | 保留英文 |
| spec (ingestion spec 等) | 规范 | ingestion spec 译为摄取规范 |
| tuning | 调优 | |
| web console | Web 控制台 | |
| multi-stage query (MSQ) | 多阶段查询（MSQ） | |
| join | 连接（join） | |
| filter | 过滤器 | |
| virtual column | 虚拟列 | |
| extension | 扩展 | |
| emitter | emitter | 保留英文 |
| append / overwrite | 追加 / 覆盖 | |
| parallel | 并行 | |
| tutorial | 教程 | |
| prerequisites | 前提条件 | |
| Learn more | 了解更多 | |
| handoff / hand-off | 交接 | 首次出现可写“交接（handoff）” |
| exactly-once | 精确一次 | |
| task slot / worker slot | 任务槽 / worker 槽 | |
| Master / Query / Data server | 主服务器 / 查询服务器 / 数据服务器 | Druid 的三类服务器 |
| schema | schema | 保留英文，不译为“模式”（“模式”用于 mode） |
| offset / topic / consumer | offset / topic / consumer | Kafka 术语保留英文 |
| broker（Kafka） | broker | 小写，与 Druid 的 Broker 进程区分 |
| sequence number | 序列号 | |
| time chunk | 时间块 | |
| overshadow | 覆盖 | 首次出现可写“覆盖（overshadow）” |
| tombstone | tombstone | 保留英文 |
| publish / persist | 发布 / 持久化 | intermediate persist 译为中间持久化 |
| input source / input format | 输入源 / 输入格式 | |
| primary / secondary timestamp | 主时间戳 / 辅助时间戳 | |
| secondary partitioning | 二级分区 | |
| perfect / best-effort rollup | 完美 rollup / 尽力而为 rollup | |
| pruning | 裁剪 | segment pruning 译为段裁剪 |
| cardinality | 基数 | high cardinality 译为高基数 |
| indexing service / indexing task | 索引服务 / 索引任务 | |
| lag | 延迟 | |
| autoscaling | 自动扩缩容 | |
| replica / replication factor | 副本 / 副本因子 | |
| endpoint | 端点 | |
| quickstart | 快速入门 | |
| Further reading / Next steps | 延伸阅读 / 后续步骤 | |
| data loader | 数据加载器 | |
| query context | 查询上下文 | |
| bitmap index | 位图索引 | |
| Bloom filter | Bloom 过滤器 | |
| per-segment caching / whole-query caching | 按段缓存 / 整体查询缓存 | |
| spill (to disk) | 溢写（到磁盘） | spill file 译为溢写文件 |
| merge buffer | 合并缓冲区 | |
| flatten | 扁平化 | 与 flattenSpec 一致 |
| pull up (lookup rewrite) / reverse lookup | 上拉 / 反向 lookup | |
| injective | 单射 | |
| nested column | 嵌套列 | |
| multi-value dimension / string | 多值维度 / 多值字符串 | |
| extraction function | 提取函数 | |
| SQL planner | SQL 规划器 | |
| SQL query translation | SQL 查询转换 | |
| window function / window frame | 窗口函数 / 窗口框架 | |
| quantile / percentile | 分位数 / 百分位数 | |
| fixed buckets histogram | 固定分桶直方图 | |
| grouping sets / subtotals / grand total | 分组集 / 小计 / 总计 | |
| literal | 字面量 | |
| finalize | 最终化 | |
| JDBC driver | JDBC 驱动 | |
| Function type / Syntax / Example（SQL 函数参考） | 函数类型 / 语法 / 示例 | |
| automatic / manual compaction | 自动压缩 / 手动压缩 | major / minor compaction 译为 major 压缩 / minor 压缩 |
| cascading reindexing | 级联重新索引 | |
| Coordinator duty | Coordinator 职责 | duty group 译为职责组 |
| kill task / unused segments | Kill 任务 / 未使用的段 | |
| soft delete / hard delete | 软删除 / 硬删除 | |
| controller / worker（MSQ） | controller / worker | 保留英文 |
| stage（MSQ） | 阶段 | |
| frame（MSQ） | 帧 | |
| durable storage | 持久存储 | |
| error code | 错误码 | 错误码名称保留英文 |
| authentication / authorization | 认证 / 授权 | authenticator / authorizer 译为认证器 / 授权器；escalator 保留英文 |
| credentials / permission / role | 凭据 / 权限 / 角色 | |
| keystore / truststore（正文） | 密钥库 / 信任库 | 属性名保留英文 |
| certificate / CA | 证书 / 证书颁发机构（CA） | |
| metric（监控指标表） | 指标 | 表头：指标 / 描述 / 维度 / 正常值 |
| emit / emission period | 发送 / 发送周期 | |
| query laning / lane | 查询分道 / lane | |
| service tiering | 服务分层 | |
| rolling update | 滚动升级 | |
| high availability | 高可用 | |
| audit log | 审计日志 | |
| Troubleshooting | 故障排除 | |
| Export Metadata Tool | 元数据导出工具 | |
| Basic cluster tuning | 集群基本调优 | |
| load spec | 加载规范 | |

## 其他约定

- 表格表头统一为：属性 / 类型 / 描述 / 是否必需 / 默认值；Required 列的值写“是 / 否”。
- Web 控制台的界面文字（按钮、菜单，如 **Load data**）保留英文，首次出现可在括号中附中文。
- `<Tabs :tabs='[...]'>` 中的 `label` 要翻译（例如 "SQL-based ingestion" 译为“基于 SQL 的摄取”），`value` 不变；产品名（S3、GCS 等）不译。
- 图片的替代文字要翻译；与中文相邻的 `_斜体_` 改用 `*斜体*`，否则下划线不会被识别为强调。
