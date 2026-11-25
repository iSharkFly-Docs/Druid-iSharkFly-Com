---
title: "指标"
---

<!--
  ~ Licensed to the Apache Software Foundation (ASF) under one
  ~ or more contributor license agreements.  See the NOTICE file
  ~ distributed with this work for additional information
  ~ regarding copyright ownership.  The ASF licenses this file
  ~ to you under the Apache License, Version 2.0 (the
  ~ "License"); you may not use this file except in compliance
  ~ with the License.  You may obtain a copy of the License at
  ~
  ~   http://www.apache.org/licenses/LICENSE-2.0
  ~
  ~ Unless required by applicable law or agreed to in writing,
  ~ software distributed under the License is distributed on an
  ~ "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
  ~ KIND, either express or implied.  See the License for the
  ~ specific language governing permissions and limitations
  ~ under the License.
  -->

# 指标

你可以配置 Druid [发送指标](../configuration/index.md#metrics-monitors)，这些指标对于监控查询执行、摄取、协调等工作至关重要。

所有 Druid 指标都包含一组公共字段：

* `timestamp`：指标的创建时间
* `metric`：指标的名称
* `service`：发送该指标的服务名称
* `host`：发送该指标的主机名
* `version`：发送该指标的服务的 Druid 版本
* `buildRevision`：构建该服务二进制文件时所用的 git commit。在滚动部署期间，可用于确认集群中的所有节点都运行着预期的版本。
* `value`：与该指标关联的某个数值

除上面列出的字段外，指标还可能带有其他维度。

:::info
大多数指标值会在每个发送周期重置，发送周期由 `druid.monitoring.emissionPeriod` 指定。
:::

## 查询指标 {#query-metrics}

### Router {#router}

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`query/time`|完成一次查询所花费的毫秒数。|原生查询：`dataSource`, `type`, `interval`, `hasFilters`, `duration`, `context`, `remoteAddress`, `id`, `statusCode`。|< 1s|

### Broker {#broker}

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`query/time`|完成一次查询所花费的毫秒数。|<p>通用：`dataSource`, `type`, `interval`, `hasFilters`, `duration`, `context`, `remoteAddress`, `id`, `statusCode`。</p><p>聚合查询：`numMetrics`, `numComplexMetrics`。</p><p>GroupBy：`numDimensions`。</p><p> TopN：`threshold`, `dimension`。</p>|< 1s|
|`query/bytes`|Broker 在查询响应中返回给请求客户端的总字节数。其他服务报告的是它们各自负责的那部分查询的总字节数。 |<p>通用：`dataSource`, `type`, `interval`, `hasFilters`, `duration`, `context`, `remoteAddress`, `id`。</p><p> 聚合查询：`numMetrics`, `numComplexMetrics`。</p><p> GroupBy：`numDimensions`。</p><p> TopN：`threshold`, `dimension`。</p>| |
|`query/node/time`|查询单个 Historical/实时进程所花费的毫秒数。|`id`, `status`, `server`|< 1s|
|`query/resultCache/hit`|查询是否命中结果缓存（1 表示命中，0 表示未命中）。发送此指标表示查询轮询过结果级缓存。|<p>通用：`dataSource`, `type`, `interval`, `hasFilters`, `duration`, `context`, `remoteAddress`, `id`。</p>|视情况而定|
|`query/node/bytes`|查询单个 Historical/实时进程所返回的字节数。|`id`, `status`, `server`| |
|`query/node/ttfb`|首字节时间（time to first byte），即 Broker 开始从单个 Historical/实时进程接收响应之前经过的毫秒数。|`id`, `status`, `server`|< 1s|
|`query/count`|查询总数。|仅当包含 `QueryCountStatsMonitor` 模块时才提供此指标。| |
|`query/success/count`|成功处理的查询数。|仅当包含 `QueryCountStatsMonitor` 模块时才提供此指标。| |
|`query/failed/count`|失败的查询数。|仅当包含 `QueryCountStatsMonitor` 模块时才提供此指标。| |
|`query/interrupted/count`|因取消而中断的查询数。|仅当包含 `QueryCountStatsMonitor` 模块时才提供此指标。| |
|`query/timeout/count`|超时的查询数。|仅当包含 `QueryCountStatsMonitor` 模块时才提供此指标。| |
|`query/segments/count`|此指标默认不启用。表示查询将会涉及的段数量。Broker 会根据段分布状态的快照制定计划，将查询分发给实时任务和 Historical。如果在创建快照之后有段发生了迁移，某些 Historical 和实时任务可能会向 Broker 报告这些段缺失。Broker 会把查询重新发送给迁移后承载这些段的新服务器。在这种情况下，这些段在此指标中可能会被重复计数。||视情况而定|
|`query/priority`|分配的通道（lane）和优先级，仅在启用分道（laning）策略时提供。参见[分道策略](../configuration/index.md#laning-strategies)|`lane`, `dataSource`, `type`|0|
|`sqlQuery/time`|完成一次 SQL 查询所花费的毫秒数。|`id`, `nativeQueryIds`, `dataSource`, `remoteAddress`, `success`, `engine`, `statusCode`|< 1s|
|`sqlQuery/planningTimeMs`|将 SQL 规划为原生查询所花费的毫秒数。|`id`, `nativeQueryIds`, `dataSource`, `remoteAddress`, `success`, `engine`| |
|`sqlQuery/bytes`|SQL 查询响应中返回的字节数。|`id`, `nativeQueryIds`, `dataSource`, `remoteAddress`, `success`, `engine`| |
|`serverview/init/time`|初始化 Broker 服务器视图所花费的时间。可用于检测 Broker 是否启动过慢。||取决于段的数量。|
|`metadatacache/init/time`|初始化 Broker 段元数据缓存所花费的时间。可用于检测 Broker 是否启动过慢||取决于段的数量。|
|`segment/metadataCache/sync/time`|从 Coordinator 轮询段元数据并更新段元数据缓存所花费的时间。仅当 Broker 上启用了[元数据缓存](../configuration/index.md#sql)时才会发送此指标。||取决于段的数量。|
|`segment/schemaCache/refresh/count`|Broker 段 schema 缓存中刷新的段数量。|`dataSource`||
|`segment/schemaCache/refresh/time`|在 Broker 段 schema 缓存中刷新段所花费的时间。|`dataSource`||
|`segment/schemaCache/refresh/failed`|Broker 段 schema 缓存中 schema 刷新失败（例如段元数据查询超时）的数据源数量。仅在刷新失败时发送；失败的数据源会在本轮中被跳过并在稍后重试，其他数据源不受影响。如果此指标反复出现，说明有数据源缺失于 SQL schema 中。|`dataSource`||
|`segment/schemaCache/poll/count`|为获取数据源 schema 而轮询 Coordinator 的次数。|||
|`segment/schemaCache/poll/failed`|为获取数据源 schema 而轮询 Coordinator 失败的次数。|||
|`metadatacache/schemaPoll/time`|为获取数据源 schema 而轮询 Coordinator 所花费的时间。|||
|`serverview/sync/healthy`|Broker 与加载段的服务器（例如 Historical 或 Peon）之间的同步状态。仅当启用了[基于 HTTP 的服务器视图](../configuration/index.md#segment-management)时才会发送。此指标可以与 `serverview/sync/unstableTime` 结合使用，用于排查 Broker 启动缓慢的问题。|`server`, `tier`|已完全同步的服务器为 1，否则为 0|
|`serverview/sync/unstableTime`|Broker 与某个加载段的服务器同步持续失败的时间（毫秒）。仅当启用了[基于 HTTP 的服务器视图](../configuration/index.md#segment-management)时才会发送。|`server`, `tier`|已同步的服务器不会发送此指标。|
|`subquery/rows`|子查询结果物化后的行数。 |`id`, `subqueryId`| 视情况而定 |
|`subquery/bytes`|子查询结果物化后的字节数。仅当查询使用了[基于字节的子查询防护机制](https://druid.apache.org/docs/latest/configuration/#guardrails-for-materialization-of-subqueries)时才会发送此指标 |`id`, `subqueryId` | 视情况而定 |
|`subquery/rowLimit/count`|结果被物化为行（堆上的 Java 对象）的子查询数量。|仅当包含 `SubqueryCountStatsMonitor` 模块时才提供此指标。| |
|`subquery/byteLimit/count`|结果被物化为帧（Druid 内部的行字节表示形式）的子查询数量。|仅当包含 `SubqueryCountStatsMonitor` 模块时才提供此指标。| |
|`subquery/fallback/count`|无法物化为帧的子查询数量|仅当包含 `SubqueryCountStatsMonitor` 模块时才提供此指标。| |
|`subquery/fallback/insufficientType/count`|由于行签名中的类型信息不足而无法物化为帧的子查询数量。|仅当包含 `SubqueryCountStatsMonitor` 模块时才提供此指标。| |
|`subquery/fallback/unknownReason/count`|由于其他原因而无法物化为帧的子查询数量。|仅当包含 `SubqueryCountStatsMonitor` 模块时才提供此指标。| |
|`query/rowLimit/exceeded/count`|内联子查询结果超出指定行数限制的查询数量|仅当包含 `SubqueryCountStatsMonitor` 模块时才提供此指标。| |
|`query/byteLimit/exceeded/count`|内联子查询结果超出指定字节数限制的查询数量|仅当包含 `SubqueryCountStatsMonitor` 模块时才提供此指标。| |
|`mergeBuffer/pendingRequests`|等待从合并缓冲区池获取一批缓冲区的请求数。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|理想情况下应为 0，但数值较高并不一定代表存在问题。|
|`mergeBuffer/used`|从合并缓冲区池中使用的合并缓冲区数量。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|取决于需要合并缓冲区的 groupBy 查询数量。|
|`mergeBuffer/queries`|从合并缓冲区池获取了一批缓冲区的 groupBy 查询数量。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|取决于需要合并缓冲区的 groupBy 查询数量。|
|`mergeBuffer/acquisitionTimeNs`|groupBy 查询获取合并缓冲区所花费的总时间（纳秒）。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|
|`mergeBuffer/maxAcquisitionTimeNs`|在一个发送周期内，任意单个 groupBy 查询获取合并缓冲区所花费的最长时间（纳秒）。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|
|`mergeBuffer/bytesUsed`|处理 groupBy 查询所使用的合并缓冲区总字节数，按所有查询求和。每个查询的值本身也是其所持有的各个切片之和：合并缓冲区会被划分给 `druid.processing.numThreads` 个并发查询切片，因此即使这个求和后的用量看起来远低于 `druid.processing.buffer.sizeBytes`，只要单个切片被填满，查询就可能发生溢写。要衡量溢写压力，请使用 `mergeBuffer/maxSpillProximity`，而不要将此值与 `sizeBytes` 比较。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|
|`mergeBuffer/maxBytesUsed`|在一个发送周期内，任意单个 groupBy 查询所使用的合并缓冲区最大字节数，其中每个查询的用量是其所持有的各个切片之和。由于缓冲区被划分为 `druid.processing.numThreads` 个查询切片，此值不能直接与 `druid.processing.buffer.sizeBytes` 比较；请使用 `mergeBuffer/maxSpillProximity` 衡量溢写压力。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|
|`mergeBuffer/maxSpillProximity`|在一个发送周期内，任意单个 groupBy 查询距离发生溢写的程度，以 [0.0, 1.0] 区间内的比例表示。合并缓冲区被划分为 `druid.processing.numThreads` 个切片，一旦查询中最满的那个切片的哈希表无法再分配新的桶，查询就会溢写；此指标就是该最满切片的峰值填充率（桶数量与负载因子桶上限之比），取所有切片和所有查询中的最大值。**1.0 恰好对应溢写触发点**——该值基于桶数量计算，因此不会受到桶宽度、offset 列表开销或整数截断的影响。如果看到 1.0，请调高 `druid.processing.buffer.sizeBytes` 或调低 `druid.processing.numThreads`，以增大每个切片。请结合 `groupBy/spilledQueries` 一起查看。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|
|`groupBy/spilledQueries`|已溢写到磁盘的 groupBy 查询数量。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|
|`groupBy/spilledBytes`|groupBy 查询溢写到磁盘的字节数。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|
|`groupBy/maxSpilledBytes`|在一个发送周期内，任意单个 groupBy 查询溢写到磁盘的最大字节数。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|
|`groupBy/mergeDictionarySize`|堆内合并字典的大小（字节）。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|
|`groupBy/maxMergeDictionarySize`|在一个发送周期内观测到的任意单个 groupBy 查询的堆内合并字典最大大小（字节）。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|

### Historical {#historical}

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`query/time`|完成一次查询所花费的毫秒数。|<p>通用：`dataSource`, `type`, `interval`, `hasFilters`, `duration`, `context`, `remoteAddress`, `id`, `statusCode`。</p><p> 聚合查询：`numMetrics`, `numComplexMetrics`。</p><p> GroupBy：`numDimensions`。</p><p> TopN：`threshold`, `dimension`。</p>|< 1s|
|`query/segments/count`|此指标默认不启用。表示此 Historical 为一次查询扫描的段数量。|<p>通用：`dataSource`, `type`, `interval`, `hasFilters`, `duration`, `context`, `remoteAddress`, `id`。</p><p> 聚合查询：`numMetrics`, `numComplexMetrics`。</p><p> GroupBy：`numDimensions`。</p><p> TopN：`threshold`, `dimension`。</p>|视情况而定|
|`query/segment/time`|查询单个段所花费的毫秒数，包括将段从磁盘换入内存的时间。|`id`, `status`, `segment`, `vectorized`.|几百毫秒|
|`query/wait/time`|等待段被扫描所花费的毫秒数。|`id`, `segment`|< 几百毫秒|
|`segment/scan/pending`|队列中等待扫描的段数量。||接近 0|
|`segment/scan/active`|当前正在扫描的段数量。此指标也反映了 `druid.processing.numThreads` 中当前有多少线程正在使用。||接近 `druid.processing.numThreads`|
|`query/segmentAndCache/time`|查询单个段或命中缓存（如果 Historical 进程上启用了缓存）所花费的毫秒数。|`id`, `segment`|几百毫秒|
|`query/cpu/time`|完成一次查询所花费的 CPU 时间（微秒）。|<p>通用：`dataSource`, `type`, `interval`, `hasFilters`, `duration`, `context`, `remoteAddress`, `id`。</p><p> 聚合查询：`numMetrics`, `numComplexMetrics`。</p><p> GroupBy：`numDimensions`。</p><p> TopN：`threshold`, `dimension`。</p>|视情况而定|
|`query/count`|查询总数。|仅当包含 `QueryCountStatsMonitor` 模块时才提供此指标。||
|`query/success/count`|成功处理的查询数。|仅当包含 `QueryCountStatsMonitor` 模块时才提供此指标。||
|`query/failed/count`|失败的查询数。|仅当包含 `QueryCountStatsMonitor` 模块时才提供此指标。||
|`query/interrupted/count`|因取消而中断的查询数。|仅当包含 `QueryCountStatsMonitor` 模块时才提供此指标。||
|`query/timeout/count`|超时的查询数。|仅当包含 `QueryCountStatsMonitor` 模块时才提供此指标。||
|`mergeBuffer/pendingRequests`|等待从合并缓冲区池获取一批缓冲区的请求数。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|理想情况下应为 0，但数值较高并不一定代表存在问题。|
|`mergeBuffer/used`|从合并缓冲区池中使用的合并缓冲区数量。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|取决于需要合并缓冲区的 groupBy 查询数量。|
|`mergeBuffer/queries`|从合并缓冲区池获取了一批缓冲区的 groupBy 查询数量。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|取决于需要合并缓冲区的 groupBy 查询数量。|
|`mergeBuffer/acquisitionTimeNs`|groupBy 查询获取合并缓冲区所花费的总时间（纳秒）。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|
|`mergeBuffer/maxAcquisitionTimeNs`|在一个发送周期内，任意单个 groupBy 查询获取合并缓冲区所花费的最长时间（纳秒）。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|
|`mergeBuffer/bytesUsed`|处理 groupBy 查询所使用的合并缓冲区总字节数，按所有查询求和。每个查询的值本身也是其所持有的各个切片之和：合并缓冲区会被划分给 `druid.processing.numThreads` 个并发查询切片，因此即使这个求和后的用量看起来远低于 `druid.processing.buffer.sizeBytes`，只要单个切片被填满，查询就可能发生溢写。要衡量溢写压力，请使用 `mergeBuffer/maxSpillProximity`，而不要将此值与 `sizeBytes` 比较。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|
|`mergeBuffer/maxBytesUsed`|在一个发送周期内，任意单个 groupBy 查询所使用的合并缓冲区最大字节数，其中每个查询的用量是其所持有的各个切片之和。由于缓冲区被划分为 `druid.processing.numThreads` 个查询切片，此值不能直接与 `druid.processing.buffer.sizeBytes` 比较；请使用 `mergeBuffer/maxSpillProximity` 衡量溢写压力。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|
|`mergeBuffer/maxSpillProximity`|在一个发送周期内，任意单个 groupBy 查询距离发生溢写的程度，以 [0.0, 1.0] 区间内的比例表示。合并缓冲区被划分为 `druid.processing.numThreads` 个切片，一旦查询中最满的那个切片的哈希表无法再分配新的桶，查询就会溢写；此指标就是该最满切片的峰值填充率（桶数量与负载因子桶上限之比），取所有切片和所有查询中的最大值。**1.0 恰好对应溢写触发点**——该值基于桶数量计算，因此不会受到桶宽度、offset 列表开销或整数截断的影响。如果看到 1.0，请调高 `druid.processing.buffer.sizeBytes` 或调低 `druid.processing.numThreads`，以增大每个切片。请结合 `groupBy/spilledQueries` 一起查看。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|
|`groupBy/spilledQueries`|已溢写到磁盘的 groupBy 查询数量。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|
|`groupBy/spilledBytes`|groupBy 查询溢写到磁盘的字节数。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|
|`groupBy/maxSpilledBytes`|在一个发送周期内，任意单个 groupBy 查询溢写到磁盘的最大字节数。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|
|`groupBy/mergeDictionarySize`|堆内合并字典的大小（字节）。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|
|`groupBy/maxMergeDictionarySize`|在一个发送周期内观测到的任意单个 groupBy 查询的堆内合并字典最大大小（字节）。|仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|视情况而定|

### 实时 {#real-time}

:::info
Peon 上的监控器 `JettyMonitor`、`OshiSysMonitor`、`JvmMonitor`、`JvmCpuMonitor` 和 `JvmThreadsMonitor` 以前通过 `id` 维度
表示任务 ID，这种用法已弃用，并将在未来的版本中移除。请改用 `taskId` 维度。
:::

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`query/time`|完成一次查询所花费的毫秒数。|<p>通用：`dataSource`, `type`, `interval`, `hasFilters`, `duration`, `context`, `remoteAddress`, `id`, `statusCode`。</p><p> 聚合查询：`numMetrics`, `numComplexMetrics`。</p><p> GroupBy：`numDimensions`。</p><p> TopN：`threshold`, `dimension`。</p>|< 1s|
|`query/segments/count`|此指标默认不启用。表示此 Peon 为一次查询扫描的段数量。|<p>通用：`dataSource`, `type`, `interval`, `hasFilters`, `duration`, `context`, `remoteAddress`, `id`。</p><p> 聚合查询：`numMetrics`, `numComplexMetrics`。</p><p> GroupBy：`numDimensions`。 </p><p>TopN：`threshold`, `dimension`。</p>|视情况而定|
|`query/wait/time`|等待段被扫描所花费的毫秒数。|`id`, `segment`|几百毫秒|
|`segment/scan/pending`|队列中等待扫描的段数量。||接近 0|
|`segment/scan/active`|当前正在扫描的段数量。此指标也反映了 `druid.processing.numThreads` 中当前有多少线程正在使用。||接近 `druid.processing.numThreads`|
|`query/cpu/time`|完成一次查询所花费的 CPU 时间（微秒）。|<p>通用：`dataSource`, `type`, `interval`, `hasFilters`, `duration`, `context`, `remoteAddress`, `id`。</p><p> 聚合查询：`numMetrics`, `numComplexMetrics`。</p><p> GroupBy：`numDimensions`。 </p><p>TopN：`threshold`, `dimension`。</p>|视情况而定|
|`query/count`|查询总数。|仅当包含 `QueryCountStatsMonitor` 模块时才提供此指标。||
|`query/success/count`|成功处理的查询数。|仅当包含 `QueryCountStatsMonitor` 模块时才提供此指标。||
|`query/failed/count`|失败的查询数。|仅当包含 `QueryCountStatsMonitor` 模块时才提供此指标。||
|`query/interrupted/count`|因取消而中断的查询数。|仅当包含 `QueryCountStatsMonitor` 模块时才提供此指标。||
|`query/timeout/count`|超时的查询数。|仅当包含 `QueryCountStatsMonitor` 模块时才提供此指标。||
|`mergeBuffer/pendingRequests`|等待从合并缓冲区池获取一批缓冲区的请求数。仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|`dataSource`, `taskId`|理想情况下应为 0，但数值较高并不一定代表存在问题。|
|`mergeBuffer/used`|从合并缓冲区池中使用的合并缓冲区数量。仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|`dataSource`, `taskId`|取决于需要合并缓冲区的 groupBy 查询数量。|
|`mergeBuffer/queries`|从合并缓冲区池获取了一批缓冲区的 groupBy 查询数量。仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|`dataSource`, `taskId`|取决于需要合并缓冲区的 groupBy 查询数量。|
|`mergeBuffer/acquisitionTimeNs`|groupBy 查询获取合并缓冲区所花费的总时间（纳秒）。仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|`dataSource`, `taskId`|视情况而定|
|`mergeBuffer/maxAcquisitionTimeNs`|在一个发送周期内，任意单个 groupBy 查询获取合并缓冲区所花费的最长时间（纳秒）。仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|`dataSource`, `taskId`|视情况而定|
|`mergeBuffer/bytesUsed`|处理 groupBy 查询所使用的合并缓冲区总字节数，按所有查询求和。每个查询的值本身也是其所持有的各个切片之和：合并缓冲区会被划分给 `druid.processing.numThreads` 个并发查询切片，因此即使这个求和后的用量看起来远低于 `druid.processing.buffer.sizeBytes`，只要单个切片被填满，查询就可能发生溢写。要衡量溢写压力，请使用 `mergeBuffer/maxSpillProximity`，而不要将此值与 `sizeBytes` 比较。仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|`dataSource`, `taskId`|视情况而定|
|`mergeBuffer/maxBytesUsed`|在一个发送周期内，任意单个 groupBy 查询所使用的合并缓冲区最大字节数，其中每个查询的用量是其所持有的各个切片之和。由于缓冲区被划分为 `druid.processing.numThreads` 个查询切片，此值不能直接与 `druid.processing.buffer.sizeBytes` 比较；请使用 `mergeBuffer/maxSpillProximity` 衡量溢写压力。仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|`dataSource`, `taskId`|视情况而定|
|`mergeBuffer/maxSpillProximity`|在一个发送周期内，任意单个 groupBy 查询距离发生溢写的程度，以 [0.0, 1.0] 区间内的比例表示。合并缓冲区被划分为 `druid.processing.numThreads` 个切片，一旦查询中最满的那个切片的哈希表无法再分配新的桶，查询就会溢写；此指标就是该最满切片的峰值填充率（桶数量与负载因子桶上限之比），取所有切片和所有查询中的最大值。**1.0 恰好对应溢写触发点**——该值基于桶数量计算，因此不会受到桶宽度、offset 列表开销或整数截断的影响。如果看到 1.0，请调高 `druid.processing.buffer.sizeBytes` 或调低 `druid.processing.numThreads`，以增大每个切片。请结合 `groupBy/spilledQueries` 一起查看。仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|`dataSource`, `taskId`|视情况而定|
|`groupBy/spilledQueries`|已溢写到磁盘的 groupBy 查询数量。仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|`dataSource`, `taskId`|视情况而定|
|`groupBy/spilledBytes`|groupBy 查询溢写到磁盘的字节数。仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|`dataSource`, `taskId`|视情况而定|
|`groupBy/maxSpilledBytes`|在一个发送周期内，任意单个 groupBy 查询溢写到磁盘的最大字节数。仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|`dataSource`, `taskId`|视情况而定|
|`groupBy/mergeDictionarySize`|堆内合并字典的大小（字节）。仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|`dataSource`, `taskId`|视情况而定|
|`groupBy/maxMergeDictionarySize`|在一个发送周期内观测到的任意单个 groupBy 查询的堆内合并字典最大大小（字节）。仅当包含 `GroupByStatsMonitor` 模块时才提供此指标。|`dataSource`, `taskId`|视情况而定|

### Jetty {#jetty}

|指标|描述|正常值|
|------|-----------|------------|
|`jetty/numOpenConnections`|打开的 Jetty 连接数。|不会比 Jetty 线程数高出太多。|
|`jetty/threadPool/total`|已分配的线程总数，包括内部线程和准备好处理请求的线程。|等于 Jetty 线程池中的线程总数，即 `jetty/threadPool/ready` + `jetty/threadPool/utilized` + 为 Jetty 内部使用而保留的线程。|
|`jetty/threadPool/ready`|准备好处理请求的线程数。|等于 Jetty 线程池中可用于处理请求的线程总数，即 `jetty/threadPool/idle` + 为 Jetty 内部使用而保留的线程。|
|`jetty/threadPool/utilized`|线程池当前用于处理请求的线程数。|值 < `jetty/threadPool/ready`。|
|`jetty/threadPool/utilizationRate`|线程池容量中当前用于处理请求的比例。|0.0 ≤ 值 ≤ 1。值为 0.0 表示线程池未被使用，值为 1.0 表示线程池已被完全占用。|
|`jetty/threadPool/idle`|空闲线程数。|值 ≤（`jetty/threadPool/ready` - 为 Jetty 内部使用而保留的线程）。非零值表示需要处理的工作少于配置的容量。|
|`jetty/threadPool/busy`|正在处理工作队列中工作的繁忙线程数。|值 ≤（`jetty/threadPool/utilized` + 为 Jetty 内部使用而保留的线程）。|
|`jetty/threadPool/isLowOnThreads`|一个粗略的指示，表示已分配的可工作线程总数是否足以处理工作队列中的工作。|0|
|`jetty/threadPool/min`|可分配的最少线程数。|`druid.server.http.numThreads` 加上为 Jetty acceptor 和 selector 分配的少量固定线程。|
|`jetty/threadPool/max`|可分配的最多线程数。|`druid.server.http.numThreads` 加上为 Jetty acceptor 和 selector 分配的少量固定线程。|
|`jetty/threadPool/queueSize`|工作队列的大小。|不会比 `druid.server.http.queueSize` 高出太多。|

### 缓存 {#cache}

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`query/cache/delta/*`|自上次发送以来的缓存指标。||N/A|
|`query/cache/total/*`|累计缓存指标。||N/A|
|`*/numEntries`|缓存条目数。||视情况而定|
|`*/sizeBytes`|缓存条目的大小（字节）。||视情况而定|
|`*/hits`|缓存命中次数。||视情况而定|
|`*/misses`|缓存未命中次数。||视情况而定|
|`*/evictions`|缓存驱逐次数。||视情况而定|
|`*/hitRate`|缓存命中率。||~40%|
|`*/averageByte`|缓存条目的平均字节大小。||视情况而定|
|`*/timeouts`|缓存超时次数。||0|
|`*/errors`|缓存错误次数。||0|
|`*/put/ok`|成功缓存的新缓存条目数。||视情况而定，但大于 0|
|`*/put/error`|因出错而未能缓存的新缓存条目数。||视情况而定，但大于 0|
|`*/put/oversized`|因过大（依据 `druid.{broker,historical,realtime}.cache.maxEntrySize` 属性判断）而被跳过的潜在新缓存条目数。||视情况而定|

#### Memcached 专有指标 {#memcached-only-metrics}

Memcached 客户端指标按如下方式报告。这些指标直接来自客户端，而不是来自缓存检索层。

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`query/cache/memcached/total`|memcached 特有的缓存指标（仅当 `druid.cache.type=memcached` 时），报告其实际值。|可变|N/A|
|`query/cache/memcached/delta`|memcached 特有的缓存指标（仅当 `druid.cache.type=memcached` 时），报告其相对于上一次事件发送的增量。|可变|N/A|

## SQL 指标 {#sql-metrics}

如果启用了 SQL，Broker 会为 SQL 发送以下指标。

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`sqlQuery/time`|完成一次 SQL 查询所花费的毫秒数。|`id`, `nativeQueryIds`, `dataSource`, `remoteAddress`, `success`, `engine`, `statusCode`|< 1s|
|`sqlQuery/planningTimeMs`|将 SQL 规划为原生查询所花费的毫秒数。|`id`, `nativeQueryIds`, `dataSource`, `remoteAddress`, `success`, `engine`| |
|`sqlQuery/bytes`|SQL 响应中返回的字节数。|`id`, `nativeQueryIds`, `dataSource`, `remoteAddress`, `success`, `engine`| |

## 摄取指标 {#ingestion-metrics}

### 通用原生摄取指标 {#general-native-ingestion-metrics}

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`ingest/count`|每运行一次摄取作业（包括压缩作业）计数 `1`。可按维度进行聚合。 | `dataSource`, `taskId`, `taskType`, `groupId`, `taskIngestionMode`, `tags` |始终为 `1`。|
|`ingest/segments/count`|作业创建的最终段数量（包括 tombstone）。 | `dataSource`, `taskId`, `taskType`, `groupId`, `taskIngestionMode`, `tags` |至少为 `1`。|
|`ingest/segments/oversized`|作业创建的最终段中被检测为过大的段数量。过大是指段中的行数超过了规范中 maxRowsPerSegment 的两倍。仅适用于哈希分区和范围分区的摄取。 | `dataSource`, `taskId`, `taskType`, `groupId`, `taskIngestionMode`, `tags` |至少为 `1`。|
|`ingest/rows/published`|作业成功发布的行数。 | `dataSource`, `taskId`, `taskType`, `groupId`, `taskIngestionMode`, `tags` |至少为 `1`。|
|`ingest/tombstones/count`|作业创建的 tombstone 数量。 | `dataSource`, `taskId`, `taskType`, `groupId`, `taskIngestionMode`, `tags` |替换任务为 0 或更多。非替换任务始终为 0（旧版替换也始终为 0，见下文）。|

`taskIngestionMode` 维度包括以下模式：

* `APPEND`：追加到现有段的原生摄取作业
* `REPLACE_LEGACY`：引入 tombstone 之前的原始替换方式
* `REPLACE`：使用 tombstone 替换现有段的原生摄取作业

模式由任务 `IOConfig` 中
`isAppendToExisting` 和 `isDropExisting` 标志的值
按如下方式决定：

|`isAppendToExisting`|`isDropExisting`|模式|
|--------------------|----------------|----|
|`true`|`false`|`APPEND`|
|`true`|`true `|无效组合，会抛出异常。|
|`false`|`false`|`REPLACE_LEGACY`。基于 JSON 的批量摄取的默认模式。 |
|`false`|`true`|`REPLACE`|

只有当摄取任务的摄取规范在 `context` 字段中指定了 `tags`
字段时，该任务发送的指标才会报告 `tags` 维度。`tags` 应为字符串到对象的映射。

### Kafka 摄取指标 {#ingestion-metrics-for-kafka}

这些指标适用于 [Kafka 索引服务](../ingestion/kafka-ingestion.md)。

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`ingest/kafka/lag`|在所有分区上，Kafka 索引任务已消费的 offset 与 Kafka broker 中最新 offset 之间的总延迟。此指标的最小发送周期为一分钟。|`supervisorId`, `dataSource`, `stream`, `tags`|大于 0，不应是一个很大的数值。 |
|`ingest/kafka/maxLag`|在所有分区上，Kafka 索引任务已消费的 offset 与 Kafka broker 中最新 offset 之间的最大延迟。此指标的最小发送周期为一分钟。|`supervisorId`, `dataSource`, `stream`, `tags`|大于 0，不应是一个很大的数值。 |
|`ingest/kafka/avgLag`|在所有分区上，Kafka 索引任务已消费的 offset 与 Kafka broker 中最新 offset 之间的平均延迟。此指标的最小发送周期为一分钟。|`supervisorId`, `dataSource`, `stream`, `tags`|大于 0，不应是一个很大的数值。 |
|`ingest/kafka/partitionLag`|按分区统计的 Kafka 索引任务已消费的 offset 与 Kafka broker 中最新 offset 之间的延迟。此指标的最小发送周期为一分钟。|`supervisorId`, `dataSource`, `stream`, `partition`, `tags`|大于 0，不应是一个很大的数值。 |
|`ingest/kafka/fetchOffsets/time`|从 Kafka 流和摄取任务获取并更新最新 offset 所花费的总时间（毫秒）。|`supervisorId`, `dataSource`, `taskId`, `taskType`, `groupId`, `tags`|通常最多几秒。|
|`ingest/kafka/lag/time`|在所有分片上，Kafka 索引任务当前消费的消息序列号与 Kafka 中最新序列号之间的总延迟时间（毫秒）。此指标的最小发送周期为一分钟。仅当 supervisor 配置中的 `pusblishLagTime` 设置为 true 时启用。|`dataSource`, `stream`, `tags`|大于 0，最大不超过 Kafka 的最长保留期（毫秒）。 |
|`ingest/kafka/maxLag/time`|在所有分片上，Kafka 索引任务当前消费的消息序列号与 Kafka 中最新序列号之间的最大延迟时间（毫秒）。此指标的最小发送周期为一分钟。仅当 supervisor 配置中的 `pusblishLagTime` 设置为 true 时启用。|`dataSource`, `stream`, `tags`|大于 0，最大不超过 Kafka 的最长保留期（毫秒）。 |
|`ingest/kafka/avgLag/time`|在所有分片上，Kafka 索引任务当前消费的消息序列号与 Kafka 中最新序列号之间的平均延迟时间（毫秒）。此指标的最小发送周期为一分钟。仅当 supervisor 配置中的 `pusblishLagTime` 设置为 true 时启用。|`dataSource`, `stream`, `tags`|大于 0，最大不超过 Kafka 的最长保留期（毫秒）。 |

### Kinesis 摄取指标 {#ingestion-metrics-for-kinesis}

这些指标适用于 [Kinesis 索引服务](../ingestion/kinesis-ingestion.md)。

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`ingest/kinesis/lag/time`|在所有分片上，Kinesis 索引任务当前消费的消息序列号与 Kinesis 中最新序列号之间的总延迟时间（毫秒）。此指标的最小发送周期为一分钟。|`supervisorId`, `dataSource`, `stream`, `tags`|大于 0，最大不超过 Kinesis 的最长保留期（毫秒）。 |
|`ingest/kinesis/maxLag/time`|在所有分片上，Kinesis 索引任务当前消费的消息序列号与 Kinesis 中最新序列号之间的最大延迟时间（毫秒）。此指标的最小发送周期为一分钟。|`supervisorId`, `dataSource`, `stream`, `tags`|大于 0，最大不超过 Kinesis 的最长保留期（毫秒）。 |
|`ingest/kinesis/avgLag/time`|在所有分片上，Kinesis 索引任务当前消费的消息序列号与 Kinesis 中最新序列号之间的平均延迟时间（毫秒）。此指标的最小发送周期为一分钟。|`supervisorId`, `dataSource`, `stream`, `tags`|大于 0，最大不超过 Kinesis 的最长保留期（毫秒）。 |
|`ingest/kinesis/partitionLag/time`|按分区统计的 Kinesis 索引任务当前消费的消息序列号与 Kinesis 中最新序列号之间的延迟时间（毫秒）。此指标的最小发送周期为一分钟。|`supervisorId`, `dataSource`, `stream`, `partition`, `tags`|大于 0，最大不超过 Kinesis 的最长保留期（毫秒）。 |
|`ingest/kinesis/fetchOffsets/time`|从 Kafka 流和摄取任务获取并更新最新 offset 所花费的总时间（毫秒）。|`supervisorId`, `dataSource`, `taskId`, `taskType`, `groupId`, `tags`|通常最多几秒。|

### 压缩指标 {#compaction-metrics}

[压缩任务](../data-management/compaction.md)会发送以下指标。

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`compact/segmentAnalyzer/fetchAndProcessMillis`|为运行压缩任务而获取并处理段以推断 schema 所花费的时间。|`dataSource`, `taskId`, `taskType`, `groupId`,`tags`| 视情况而定。值较高说明显式设置数据 schema 可以加快压缩任务。 |

### 其他摄取指标 {#other-ingestion-metrics}

流式摄取任务和某些类型的
批量摄取会发送以下指标。这些指标是每个发送周期内的增量。

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`ingest/events/processed`|每个发送周期内处理的事件数。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|等于每个发送周期内的事件数。|
|`ingest/events/processedWithError`|每个发送周期内处理时出现部分错误的事件数。出现部分错误的事件会同时计入此指标和 `ingest/events/processed`。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|0|
|`ingest/events/unparseable`|因无法解析而被拒绝的事件数。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|0|
|`ingest/events/thrownAway`|因为为 null、被 `transformSpec` 过滤掉，或超出 `lateMessageRejectionPeriod`、`earlyMessageRejectionPeriod` 之一而被拒绝的事件数。`reason` 维度表示事件被丢弃的原因。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`, `reason`|0|
|`ingest/events/filtered`|在解析之前被基于消息头的过滤拒绝的事件数。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|0|
|`ingest/events/duplicate`|因重复而被拒绝的事件数。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|0|
|`ingest/input/bytes`|从输入源读取的字节数，按解压之后、解析之前计算。它涵盖所有读取的数据，包括最终未被完整处理和摄取的数据，例如因无法解析而被拒绝或被过滤掉的数据。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|取决于读取的数据量。|
|`ingest/rows/output`|持久化的 Druid 行数。|`dataSource`, `taskId`, `taskType`, `groupId`|经过 rollup 之后的事件数。|
|`ingest/persists/count`|执行持久化的次数。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|取决于配置。|
|`ingest/persists/time`|执行中间持久化所花费的毫秒数。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|取决于配置。通常最多几分钟。|
|`ingest/persists/cpu`|执行中间持久化所花费的 CPU 时间（纳秒）。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|取决于配置。通常最多几分钟。|
|`ingest/persists/backPressure`|创建持久化任务并阻塞等待其完成所花费的毫秒数。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|0 或非常低|
|`ingest/persists/failed`|失败的持久化次数。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|0|
|`ingest/handoff/failed`|失败的交接次数。|`dataSource`, `taskId`, `taskType`, `groupId`,`tags`|0|
|`ingest/merge/time`|合并中间段所花费的毫秒数。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|取决于配置。通常最多几分钟。|
|`ingest/merge/cpu`|合并中间段所花费的 CPU 时间（纳秒）。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|取决于配置。通常最多几分钟。|
|`ingest/handoff/count`|已发生的交接次数。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|视情况而定。如果集群运行正常，通常每个段粒度周期内都大于 0。|
|`ingest/sink/count`|尚未交接的 sink 数量。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|1~3|
|`ingest/events/messageGap`|最新摄取事件的时间戳与发送指标时当前系统时间戳之间的时间差（毫秒）。如果该值不断增大而延迟很低，说明 Druid 可能没有收到新数据。新任务启动时此指标会重置。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|大于 0，取决于事件中携带的时间。|
|`ingest/events/maxMessageGap`|观测到的各个摄取事件时间戳与发送指标时当前系统时间戳之间的最大时间差（毫秒）。此指标在每个发送周期都会重置。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|大于 0，取决于事件中携带的时间。|
|`ingest/events/minMessageGap`|观测到的各个摄取事件时间戳与发送指标时当前系统时间戳之间的最小时间差（毫秒）。此指标在每个发送周期都会重置。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|大于 0，取决于事件中携带的时间。|
|`ingest/events/avgMessageGap`|各个摄取事件时间戳与发送指标时当前系统时间戳之间的平均时间差（毫秒）。此指标在每个发送周期都会重置。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|大于 0，取决于事件中携带的时间。|
|`ingest/notices/queueSize`|等待 Coordinator 处理的通知（notice）数量。|`supervisorId`, `dataSource`, `tags`|通常为 0，偶尔为较小的个位数。不应是一个很大的数值。 |
|`ingest/notices/time`|supervisor 处理一条通知所花费的毫秒数。|`supervisorId`, `dataSource`, `tags`| < 1s |
|`ingest/pause/time`|任务处于暂停状态而未进行摄取所花费的毫秒数。|`dataSource`, `taskId`, `tags`| < 10 秒|
|`ingest/handoff/time`|交接一组段所花费的总毫秒数。|`dataSource`, `taskId`, `taskType`, `groupId`, `tags`|取决于 Coordinator 的周期时间。|
|`ingest/realtime/segmentUpgrade/persisted`|在向某个时间间隔发布段时，在元数据存储中被升级的待定段（pending segment）数量。仅当 REPLACE 任务（例如 `useConcurrentLocks` 设置为 `true` 的压缩任务）向一个已包含分配给 APPEND 任务（例如 `useConcurrentLocks` 设置为 `true` 的流式任务）的待定段的时间间隔提交段时，由 Overlord 发送。|`dataSource`, `taskId`, `taskType`, `groupId`, `interval`, `version`, `tags`|除非使用了[并发追加和替换](../ingestion/concurrent-append-replace.md)，否则为 0。|
|`ingest/realtime/segmentUpgrade/notified`|supervisor 向运行中的任务发送的通知数量。每个任务发送一次，因此会随副本数量成比例增长。请将其与各任务的结果进行核对：在相同时间段和 `dataSource` 内，`notified` 应等于 `announced` + `skipped` + `sendFailed`，因为每个收到通知的任务要么进行公告，要么跳过，要么未能收到请求。如果出现差额，说明有通知被静默丢弃。|`supervisorId`, `dataSource`, `stream`, `taskId`, `interval`, `version`, `tags`|等于 `announced` + `skipped` + `sendFailed`。|
|`ingest/realtime/segmentUpgrade/unmatched`|supervisor 无法路由到任何运行中任务的已升级待定段数量。在交接之前，这些段不会以新版本进行公告，因此相应的数据可能会短暂地无法被查询到。|`supervisorId`, `dataSource`, `stream`, `interval`, `version`, `tags`|0。非零值表示有升级公告丢失。|
|`ingest/realtime/segmentUpgrade/sendFailed`|与某个运行中任务匹配、但重试之后仍未能通过网络送达该任务的升级请求数量。|`supervisorId`, `dataSource`, `stream`, `taskId`, `interval`, `version`, `tags`|0|
|`ingest/realtime/segmentUpgrade/announced`|任务以新版本公告的已升级段数量。每个任务发送一次，因此会随副本数量成比例增长。请将其与同样按任务统计的 `notified` 核对，而不是与 `ingest/realtime/segmentUpgrade/persisted` 核对，后者是按段而非按副本统计的。|`dataSource`, `taskId`, `taskType`, `groupId`, `interval`, `version`, `tags`|发生并发替换时大于 0。|
|`ingest/realtime/segmentUpgrade/skipped`|任务收到但未进行公告的升级请求数量。`reason` 维度取值为以下之一：`unknown base`（请求到达了错误的任务）、`base sink already dropped`（基础 sink 已不存在），或 `dropping base sink`（基础 sink 正在交接，这种情况无害，由持久的发布路径保证）。|`dataSource`, `taskId`, `taskType`, `groupId`, `interval`, `version`, `tags`, `reason`|0，不包括 `reason=dropping base sink`。|
|`task/autoScaler/requiredCount`|根据自动扩缩器的计算得出的所需任务数量。|`supervisorId`, `dataSource`, `stream`, `scalingSkipReason`|取决于自动扩缩器的配置。|
|`task/autoScaler/scaleActionTime`|完成扩缩容操作所花费的时间（毫秒）。|`supervisorId`, `dataSource`, `stream`, `tags`|取决于自动扩缩器的配置。|
|`task/autoScaler/costBased/optimalTaskCount`|基于成本的自动扩缩器计算出的最优任务数量。|`supervisorId`, `dataSource`, `stream`|取决于自动扩缩器的配置。|
|`task/autoScaler/costBased/lagWeight`|自动扩缩器的成本函数中使用的延迟权重。|`supervisorId`, `dataSource`, `stream`|取决于自动扩缩器的配置。|
|`task/autoScaler/costBased/idleWeight`|自动扩缩器的成本函数中使用的空闲权重。|`supervisorId`, `dataSource`, `stream`|取决于自动扩缩器的配置。|
|`task/autoScaler/costBased/avgProcessingRate`|supervisor 中所有任务处理记录的窗口平均速率。|`supervisorId`, `dataSource`, `stream`|取决于传入数据的速率以及任务的处理能力。|
|`task/autoScaler/costBased/avgPollIdleRatio`|流式 consumer 报告的轮询空闲比（poll-to-idle ratio），按 supervisor 中所有任务求平均。目前仅 Kafka supervisor 支持。|`supervisorId`, `dataSource`, `stream`|consumer 从不空闲时为 0，始终空闲时为 1，无法获取该比值时为 -1。|

如果 JVM 不支持测量当前线程的 CPU 时间，`ingest/merge/cpu` 和 `ingest/persists/cpu` 将为 0。

## 索引服务 {#indexing-service}

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`task/run/time`|运行一个任务所花费的毫秒数。| `dataSource`, `taskId`, `taskType`, `groupId`, `taskStatus`, `description`, `tags`|视情况而定|
|`task/pending/time`|任务被 Overlord 调度后到开始运行所花费的毫秒数。| `dataSource`, `taskId`, `taskType`, `groupId`, `tags`|视情况而定|
|`task/waiting/time`|任务提交到 Overlord 后到被调度运行所花费的毫秒数。| `dataSource`, `taskId`, `taskType`, `groupId`, `tags`|视情况而定|
|`task/action/run/time`|执行一个任务操作（task action）所花费的毫秒数。| `dataSource`, `taskId`, `taskType`, `groupId`, `taskActionType`, `tags`|从不到一秒到数秒不等，取决于操作类型。|
|`task/action/success/count`|发送周期内成功执行的任务操作数。目前仅针对[批量执行的 `segmentAllocate` 操作](../ingestion/tasks.md#batching-segmentallocate-actions)发出。| `dataSource`, `taskId`, `taskType`, `groupId`, `taskActionType`, `tags`|视情况而定|
|`task/action/failed/count`|发送周期内执行失败的任务操作数。目前仅针对[批量执行的 `segmentAllocate` 操作](../ingestion/tasks.md#batching-segmentallocate-actions)发出。| `dataSource`, `taskId`, `taskType`, `groupId`, `taskActionType`, `tags`|视情况而定|
|`task/action/batch/queueTime`|一批任务操作在队列中等待的毫秒数。目前仅针对[批量执行的 `segmentAllocate` 操作](../ingestion/tasks.md#batching-segmentallocate-actions)发出。| `dataSource`, `taskActionType`, `interval`|视 `batchAllocationWaitTime` 和队列中的批次数而定。|
|`task/action/batch/runTime`|执行一批任务操作所花费的毫秒数。目前仅针对[批量执行的 `segmentAllocate` 操作](../ingestion/tasks.md#batching-segmentallocate-actions)发出。| `dataSource`, `taskActionType`, `interval`|从不到一秒到数秒不等，取决于操作类型和批次大小。|
|`task/action/batch/size`|发送周期内执行的一个批次中的任务操作数。目前仅针对[批量执行的 `segmentAllocate` 操作](../ingestion/tasks.md#batching-segmentallocate-actions)发出。| `dataSource`, `taskActionType`, `interval`|视并发任务操作的数量而定。|
|`task/action/batch/attempts`|单个批次的任务操作的执行尝试次数。目前仅针对[批量执行的 `segmentAllocate` 操作](../ingestion/tasks.md#batching-segmentallocate-actions)发出。| `dataSource`, `taskActionType`, `interval`|没有失败或重试时为 1。|
|`task/segmentAvailability/wait/time`|批量索引任务等待新创建的段变为可查询状态所花费的毫秒数。| `dataSource`, `taskType`, `groupId`, `taskId`, `segmentAvailabilityConfirmed`, `tags`|视情况而定|
|`segment/added/bytes`|新创建的段的大小（字节）。| `dataSource`, `taskId`, `taskType`, `groupId`, `interval`, `tags`|视情况而定|
|`segment/moved/bytes`|通过 Move 任务移动或归档的段的大小（字节）。| `dataSource`, `taskId`, `taskType`, `groupId`, `interval`, `tags`|视情况而定|
|`segment/nuked/bytes`|通过 Kill 任务删除的段的大小（字节）。| `dataSource`, `taskId`, `taskType`, `groupId`, `interval`, `tags`|视情况而定|
|`segment/allocated/count`|Overlord 成功分配给追加任务（实时或批量）的段数。如果多个任务使用相同参数请求分配，同一个已分配的段 ID 可能会多次发出该指标。|`id`, `dataSource`, `taskId`, `taskType`, `groupId`, `tags`, `supervisorId`|始终为 1|
|`task/success/count`|每个发送周期内成功的任务数。仅当包含 `TaskCountStatsMonitor` 模块时才提供此指标。| `dataSource`,`taskType`, `supervisorId`|视情况而定|
|`task/failed/count`|每个发送周期内失败的任务数。仅当包含 `TaskCountStatsMonitor` 模块时才提供此指标。|`dataSource`,`taskType`, `supervisorId`|视情况而定|
|`task/running/count`|当前正在运行的任务数。仅当包含 `TaskCountStatsMonitor` 模块时才提供此指标。|`dataSource`,`taskType`, `supervisorId`|视情况而定|
|`task/pending/count`|当前处于 pending 状态的任务数。仅当包含 `TaskCountStatsMonitor` 模块时才提供此指标。|`dataSource`,`taskType`, `supervisorId`|视情况而定|
|`task/waiting/count`|当前处于 waiting 状态的任务数。仅当包含 `TaskCountStatsMonitor` 模块时才提供此指标。|`dataSource`,`taskType`, `supervisorId`|视情况而定|
|`supervisor/count`|活跃的 supervisor 数量。每个 supervisor 发出 1，并带有其状态、数据源、流（如适用）和详细状态等标签。`state` 和 `detailedState` 的可能取值请参阅 [supervisor 状态报告](../ingestion/supervisor.md#status-report)。仅当包含 `SupervisorStatsMonitor` 模块时才提供此指标。|`supervisorId`, `type`, `state`, `dataSource`, `stream`（可选）, `detailedState`（可选）|每个 supervisor 为 1；按状态聚合可得到总数|
|`taskSlot/total/count`|每个发送周期内的任务槽总数。仅当包含 `TaskSlotCountStatsMonitor` 模块时才提供此指标。| `category`|视情况而定|
|`taskSlot/idle/count`|每个发送周期内空闲的任务槽数。仅当包含 `TaskSlotCountStatsMonitor` 模块时才提供此指标。| `category`|视情况而定|
|`taskSlot/used/count`|每个发送周期内被占用的任务槽数。仅当包含 `TaskSlotCountStatsMonitor` 模块时才提供此指标。| `category`|视情况而定|
|`taskSlot/lazy/count`|每个发送周期内被标记为 lazy 的 Middle Manager 和 Indexer 上的任务槽总数。仅当包含 `TaskSlotCountStatsMonitor` 模块时才提供此指标。| `category`|视情况而定|
|`taskSlot/blacklisted/count`|每个发送周期内被列入黑名单的 Middle Manager 和 Indexer 上的任务槽总数。仅当包含 `TaskSlotCountStatsMonitor` 模块时才提供此指标。| `category`|视情况而定|
|`worker/task/failed/count`|每个发送周期内在基于 Middle Manager 的 worker 上运行失败的任务数。仅当包含 `WorkerTaskCountStatsMonitor` 模块时才提供此指标。| `category`, `workerVersion`|视情况而定|
|`worker/task/success/count`|每个发送周期内在基于 Middle Manager 的 worker 上运行成功的任务数。仅当包含 `WorkerTaskCountStatsMonitor` 模块时才提供此指标。| `category`,`workerVersion`|视情况而定|
|`worker/taskSlot/idle/count`|每个发送周期内基于 Middle Manager 的 worker 上空闲的任务槽数。仅当包含 `WorkerTaskCountStatsMonitor` 模块时才提供此指标。| `category`, `workerVersion`|视情况而定|
|`worker/taskSlot/total/count`|每个发送周期内基于 Middle Manager 的 worker 上的任务槽总数。仅当包含 `WorkerTaskCountStatsMonitor` 模块时才提供此指标。| `category`, `workerVersion`|视情况而定|
|`worker/taskSlot/used/count`|每个发送周期内基于 Middle Manager 的 worker 上被占用的任务槽数。仅当包含 `WorkerTaskCountStatsMonitor` 模块时才提供此指标。| `category`, `workerVersion`|视情况而定|
|`worker/task/assigned/count`|每个发送周期内分配给基于 Indexer 的 worker 的任务数。仅当包含 `WorkerTaskCountStatsMonitor` 模块时才提供此指标。|`dataSource`|视情况而定|
|`worker/task/completed/count`|每个发送周期内基于 Indexer 的 worker 完成的任务数。仅当包含 `WorkerTaskCountStatsMonitor` 模块时才提供此指标。|`dataSource`|视情况而定|
|`worker/task/failed/count`|每个发送周期内在基于 Indexer 的 worker 上失败的任务数。仅当包含 `WorkerTaskCountStatsMonitor` 模块时才提供此指标。|`dataSource`|视情况而定|
|`worker/task/success/count`|每个发送周期内在基于 Indexer 的 worker 上成功的任务数。仅当包含 `WorkerTaskCountStatsMonitor` 模块时才提供此指标。|`dataSource`|视情况而定|
|`worker/task/running/count`|每个发送周期内在基于 Indexer 的 worker 上运行的任务数。仅当包含 `WorkerTaskCountStatsMonitor` 模块时才提供此指标。|`dataSource`|视情况而定|

### 段元数据缓存 {#segment-metadata-cache}

只有在 Overlord 上启用了[段元数据缓存](../configuration/index.md#segment-metadata-cache)时，才会发出以下指标。

|指标|描述|维度|
|------|-----------|----------|
|`segment/used/count`|元数据存储中当前存在的已使用段的数量。|`dataSource`|
|`segment/pending/count`|元数据存储中当前存在的 pending 段的数量。|`dataSource`|
|`segment/metadataCache/interval/count`|缓存中单个数据源的时间间隔总数。|`dataSource`|
|`segment/metadataCache/used/count`|缓存中单个数据源的已使用段总数。|`dataSource`|
|`segment/metadataCache/unused/count`|缓存中单个数据源的未使用段总数。|`dataSource`|
|`segment/metadataCache/pending/count`|缓存中单个数据源的 pending 段总数。|`dataSource`|
|`segment/metadataCache/transactions/readOnly`|针对单个数据源在缓存上执行的只读事务数。|`dataSource`|
|`segment/metadataCache/transactions/readWrite`|针对单个数据源在缓存上执行的读写事务数。|`dataSource`|
|`segment/metadataCache/transactions/writeOnly`|针对单个数据源在缓存上执行的只写事务数。只有当缓存以 `ifSynced` 模式运行，且 leader Overlord 上的首次同步尚未完成时，才会出现这类事务。|`dataSource`|
|`segment/metadataCache/sync/time`|缓存与元数据存储同步所花费的毫秒数。||
|`segment/metadataCache/fetchIds/time`|一次同步中从元数据存储获取已使用段 ID 所花费的时间。||
|`segment/metadataCache/fetchPayloads/time`|一次同步中获取自上次同步以来发生变化的已使用段的负载（payload）所花费的时间。||
|`segment/metadataCache/fetchPending/time`|一次同步中从元数据存储获取 pending 段所花费的时间。||
|`segment/metadataCache/fetchSchemas/time`|一次同步中从元数据存储获取段 schema 所花费的时间。仅在启用集中式数据源 schema 时发出。||
|`segment/metadataCache/fetchIndexingStates/time`|一次同步中从元数据存储获取段索引状态所花费的时间。||
|`segment/metadataCache/updateIds/time`|一次同步中将各数据源缓存的段 ID 与元数据存储进行核对所花费的时间。||
|`segment/metadataCache/updateSnapshot/time`|一次同步中根据缓存重建数据源快照所花费的时间。||
|`segment/metadataCache/dataSource/deleted`|表示某个数据源已不再有任何已使用段或 pending 段，并已从缓存中移除。|`dataSource`|
|`segment/metadataCache/deleted`|最近一次同步中从缓存删除的段总数。||
|`segment/metadataCache/skipped`|最近一次同步中因无法解析而被跳过的段记录总数。||
|`segment/metadataCache/used/stale`|缓存中已过时、需要刷新的已使用段的数量。|`dataSource`|
|`segment/metadataCache/used/updated`|最近一次同步中在缓存中更新的已使用段的数量。|`dataSource`|
|`segment/metadataCache/pending/deleted`|最近一次同步中从缓存删除的 pending 段的数量。|`dataSource`|
|`segment/metadataCache/pending/updated`|最近一次同步中在缓存中更新的 pending 段的数量。|`dataSource`|
|`segment/metadataCache/pending/skipped`|最近一次同步中因无法解析而被跳过的 pending 段记录的数量。|`dataSource`|
|`segment/metadataCache/schema/skipped`|最近一次同步中因无法解析而被跳过的段 schema 记录的数量。仅在启用集中式数据源 schema 时发出。||
|`segment/metadataCache/indexingState/added`|最近一次同步中添加到缓存的段索引状态的数量。||
|`segment/metadataCache/indexingState/deleted`|最近一次同步中从缓存删除的段索引状态的数量。||

### 自动 Kill 未使用的段 {#auto-kill-unused-segments}

只有在 Overlord 上启用了[未使用段的自动 Kill](../data-management/delete.md#auto-kill-data-on-the-overlord-experimental) 时，才会发出这些指标。

|指标|描述|维度|
|------|-----------|----------|
|`segment/killed/metadataStore/count`|从元数据存储中永久删除的段数。|`taskId`, `groupId`, `taskType`(=`kill`), `dataSource`|
|`segment/killed/deepStorage/count`|从深度存储中永久删除的段数。|`taskId`, `groupId`, `taskType`(=`kill`), `dataSource`|
|`segment/kill/unusedIntervals/count`|给定数据源中包含未使用段的时间间隔数。|`dataSource`|
|`segment/kill/eligibleSegments/count`|某个时间间隔内符合 Kill 条件的未使用段的数量。|`dataSource`, `interval`|
|`segment/kill/skippedIntervals/count`|因已被其他任务锁定而在 Kill 时被跳过的时间间隔数。|`taskId`, `groupId`, `taskType`(=`kill`), `dataSource`|
|`segment/kill/queueReset/time`|重置 Kill 队列所花费的毫秒数。||
|`segment/kill/queueProcess/time`|完整处理 Kill 队列所花费的毫秒数。||
|`segment/kill/jobsProcessed/count`|针对给定数据源从 Kill 队列中处理的作业数。|`dataSource`|

## Shuffle 指标（原生并行任务） {#shuffle-metrics-native-parallel-task}

在 `druid.monitoring.monitors` 中添加 `org.apache.druid.indexing.worker.shuffle.ShuffleMonitor` 即可启用 shuffle 指标。
更多详情请参阅[启用指标](../configuration/index.md#metrics-monitors)。

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`ingest/shuffle/bytes`|每个发送周期内 shuffle 的字节数。|`supervisorTaskId`|视情况而定|
|`ingest/shuffle/requests`|每个发送周期内的 shuffle 请求数。|`supervisorTaskId`|视情况而定|

## 协调 {#coordination}

这些指标由 Druid Coordinator 在相应 Coordinator 职责的每次运行中发出。

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`segment/assigned/count`|被分配到集群中加载的段数。|`dataSource`, `tier`|视情况而定|
|`segment/moved/count`|在集群中被移动的段数。|`dataSource`, `tier`|视情况而定|
|`segment/dropped/count`|因副本过多而被选中从集群中删除的段数。|`dataSource`, `tier`|视情况而定|
|`segment/deleted/count`|因删除规则而被标记为未使用的段数。|`dataSource`|视情况而定|
|`segment/unneeded/count`|因被标记为未使用而被删除的段数。|`dataSource`, `tier`|视情况而定|
|`segment/assignSkipped/count`|无法分配给任何服务器加载的段数。这可能是由于副本限流、没有可用的磁盘空间或加载队列已满所致。|`dataSource`, `server`, `tier`, `description`|视情况而定|
|`segment/moveSkipped/count`|被选中进行均衡但无法移动的段数。当段已经处于最优位置时可能出现这种情况。|`dataSource`, `server`, `tier`, `description`|视情况而定|
|`segment/dropSkipped/count`|无法从任何服务器删除的段数。|`dataSource`, `server`, `tier`, `description`|视情况而定|
|`segment/clone/assigned/count`|被分配到某个 Historical 克隆上加载的段数。|`dataSource`, `server`, `tier`|视情况而定|
|`segment/clone/dropped/count`|从某个 Historical 克隆上删除的段数。|`dataSource`, `server`, `tier`|视情况而定|
|`segment/clone/pendingSync/count`|已在源服务器上加载、但仍需在 Historical 克隆上加载的段数。|`server`, `tier`|视情况而定|
|`segment/loadQueue/size`|待加载段的大小（字节）。|`server`|视情况而定|
|`segment/loadQueue/count`|待加载的段数。|`server`|视情况而定|
|`segment/loading/rateKbps`|某个服务器当前的段加载速率，单位为 kbps（每秒 1000 比特）。该速率是根据该服务器最近 10 GiB 或更多成功的段加载计算出的移动平均值。|`server`|视情况而定|
|`segment/dropQueue/count`|待删除的段数。|`server`|视情况而定|
|`segment/loadQueue/assigned`|分配到某个服务器加载队列中进行加载或删除的段数。|`dataSource`, `server`|视情况而定|
|`segment/loadQueue/success`|成功完成的段分配数。|`dataSource`, `server`|视情况而定|
|`segment/loadQueue/failed`|未能完成的段分配数。|`dataSource`, `server`|0|
|`segment/loadQueue/cancelled`|在完成前被取消的段分配数。|`dataSource`, `server`|视情况而定|
|`segment/size`|某个数据源中已使用段的总大小。仅针对至少拥有一个已使用段的数据源发出。|`dataSource`|视情况而定|
|`segment/count`|属于某个数据源的已使用段的数量。仅针对至少拥有一个已使用段的数据源发出。|`dataSource`|< max|
|`segment/overShadowed/count`|因被覆盖（overshadow）而被标记为未使用的段数。| |视情况而定|
|`segment/unneededEternityTombstone/count`|被标记为未使用的、未被覆盖的 eternity tombstone 的数量。| |视情况而定|
|`segment/unavailable/count`|在所有已使用段均可查询之前，仍需加载的唯一段的数量。|`dataSource`|0|
|`segment/underReplicated/count`|在所有已使用段均可查询之前，仍需加载的段数（包括副本）。|`tier`, `dataSource`|0|
|`segment/availableDeepStorageOnly/count`|只能直接从深度存储查询的唯一段的数量。|`dataSource`|视情况而定|
|`tier/historical/count`|每个 tier 中可用的 Historical 节点数。只有当该 tier 属于通过 [`historicalTierAliases`](../configuration/index.md#dynamic-configuration) 配置的别名时，才会发出 `tierAlias` 维度，可用于在同一别名下的多个 tier 之间聚合指标。|`tier`, `tierAlias`|视情况而定|
|`tier/historical/clone/count`|某个 tier 中作为同一或其他 tier 中另一个 Historical 的克隆的 Historical 节点数。只有当该 tier 属于通过 [`historicalTierAliases`](../configuration/index.md#dynamic-configuration) 配置的别名时，才会发出 `tierAlias` 维度，可用于在同一别名下的多个 tier 之间聚合指标。|`tier`, `tierAlias`|视情况而定|
|`tier/historical/clone/synced`|某个 tier 中当前与其源服务器保持同步的 Historical 克隆数。 |`server`, `tier`|已同步为 1，未同步为 0|
|`tier/replication/factor`|每个 tier 中配置的最大副本因子。只有当该 tier 属于通过 [`historicalTierAliases`](../configuration/index.md#dynamic-configuration) 配置的别名时，才会发出 `tierAlias` 维度。|`tier`, `tierAlias`|视情况而定|
|`tier/storage/required`|加载规则要求每个 tier 提供的段存储空间（字节），每个副本按其完整段大小计算。可与 `tier/storage/capacity` 对比，以了解该 tier 的负载程度。只有当该 tier 属于通过 [`historicalTierAliases`](../configuration/index.md#dynamic-configuration) 配置的别名时，才会发出 `tierAlias` 维度。|`tier`, `tierAlias`|视情况而定|
|`tier/storage/capacity`|每个 tier 对外宣告可用于段分配的段存储总量（字节）。如果使用虚拟存储，该值可能大于 `tier/segmentCache/capacity` 报告的物理磁盘容量，因此监控物理容量时应使用后者而非此指标。只有当该 tier 属于通过 [`historicalTierAliases`](../configuration/index.md#dynamic-configuration) 配置的别名时，才会发出 `tierAlias` 维度。|`tier`, `tierAlias`|视情况而定|
|`tier/segmentCache/capacity`|每个 tier 中各 Historical 上配置的段缓存位置的物理总大小（字节）。只有当该 tier 属于通过 [`historicalTierAliases`](../configuration/index.md#dynamic-configuration) 配置的别名时，才会发出 `tierAlias` 维度。|`tier`, `tierAlias`|视情况而定|
|`tier/segmentCache/used`|每个 tier 中其 Historical 已宣告的段在磁盘上占用的字节数。部分加载的段只计入 Historical 报告已加载的字节数，而不是其完整大小。可与 `tier/segmentCache/capacity` 对比，以了解该 tier 的磁盘使用程度。只有当该 tier 属于通过 [`historicalTierAliases`](../configuration/index.md#dynamic-configuration) 配置的别名时，才会发出 `tierAlias` 维度。|`tier`, `tierAlias`|视情况而定|
|`tier/required/capacity`|已弃用。请改用 `tier/storage/required`，它报告相同的值，但名称与应进行对比的存储容量指标归为一组。此指标将在未来版本中移除。|`tier`, `tierAlias`|视情况而定|
|`tier/total/capacity`|已弃用。请改用 `tier/storage/capacity`，它报告相同的值，但名称与应进行对比的所需存储指标归为一组。此指标将在未来版本中移除。|`tier`, `tierAlias`|视情况而定|
|`compact/task/count`|自动压缩运行中发起的任务数。| |视情况而定|
|`compactTask/maxSlot/count`|自动压缩运行中可供自动压缩任务使用的最大任务槽数。| |视情况而定|
|`compactTask/availableSlot/count`|分配给自动压缩任务的总任务槽中当前空闲的任务槽数。该值等于分配给自动压缩的任务槽总数减去正在运行的压缩任务估计占用的任务槽数。每个压缩任务的子任务数按 `maxNumConcurrentSubTasks` 估算。| |视情况而定|
|`killTask/availableSlot/count`| 自动 Kill 运行中可供自动 Kill 任务使用的可用任务槽数。该值等于最大任务槽数减去当前正在运行的自动 Kill 任务数。                                                                                                                                                                                                                                                                                                                     | |视情况而定|
|`killTask/maxSlot/count`| 自动 Kill 运行中可供自动 Kill 任务使用的最大任务槽数。                                                                                                                                                                                                                                                                                                                                                                                                                | |视情况而定|
|`kill/task/count`| 自动 Kill 运行中发起的任务数。                                                                                                                                                                                                                                                                                                                                                                                                                                    | |视情况而定|
|`kill/eligibleUnusedSegments/count`|Coordinator 判定为符合从元数据存储中删除条件的某个数据源的未使用段数。|`dataSource`|视情况而定|
|`kill/pendingSegments/count`|从元数据存储中删除的过期 pending 段数。|`dataSource`|视情况而定|
|`segment/waitCompact/bytes`|该数据源中等待自动压缩的总字节数（仅考虑符合自动压缩条件的时间间隔/段）。|`dataSource`|视情况而定|
|`segment/waitCompact/count`|该数据源中等待自动压缩的段总数（仅考虑符合自动压缩条件的时间间隔/段）。|`dataSource`|视情况而定|
|`interval/waitCompact/count`|该数据源中等待自动压缩的时间间隔总数（仅考虑符合自动压缩条件的时间间隔/段）。|`dataSource`|视情况而定|
|`segment/compacted/bytes`|该数据源中已按自动压缩配置中设置的规范完成压缩的总字节数。|`dataSource`|视情况而定|
|`segment/compacted/count`|该数据源中已按自动压缩配置中设置的规范完成压缩的段总数。|`dataSource`|视情况而定|
|`interval/compacted/count`|该数据源中已按自动压缩配置中设置的规范完成压缩的时间间隔总数。|`dataSource`|视情况而定|
|`segment/skipCompact/bytes`|该数据源中被自动压缩跳过（不符合自动压缩条件）的总字节数。|`dataSource`|视情况而定|
|`segment/skipCompact/count`|该数据源中被自动压缩跳过（不符合自动压缩条件）的段总数。|`dataSource`|视情况而定|
|`interval/skipCompact/count`|该数据源中被自动压缩跳过（不符合自动压缩条件）的时间间隔总数。|`dataSource`|视情况而定|
|`coordinator/time`|Coordinator 职责的大致运行时间（毫秒）。 |`duty`|视情况而定|
|`coordinator/global/time`|一个完整协调周期的大致运行时间（毫秒）。`dutyGroup` 维度表示本次运行属于哪种协调类型，例如 Historical 管理或索引。|`dutyGroup`|视情况而定|
|`metadata/kill/supervisor/count`|每次 Coordinator kill supervisor 职责运行时，从元数据存储中自动删除的已终止 supervisor 总数。根据每个周期需要删除更多还是更少的已终止 supervisor，此指标可帮助调整 `druid.coordinator.kill.supervisor.durationToRetain` 配置。仅当 `druid.coordinator.kill.supervisor.on` 设置为 true 时才发出此指标。| |视情况而定|
|`metadata/kill/audit/count`|每次 Coordinator kill audit 职责运行时，从元数据存储中自动删除的审计日志总数。根据每个周期需要删除更多还是更少的审计日志，此指标可帮助调整 `druid.coordinator.kill.audit.durationToRetain` 配置。仅当 `druid.coordinator.kill.audit.on` 设置为 true 时才发出此指标。| |视情况而定|
|`metadata/kill/compaction/count`|每次 Coordinator kill compaction configuration 职责运行时，从元数据存储中自动删除的压缩配置总数。仅当 `druid.coordinator.kill.compaction.on` 设置为 true 时才发出此指标。| |视情况而定|
|`metadata/kill/rule/count`|每次 Coordinator kill rule 职责运行时，从元数据存储中自动删除的规则总数。根据每个周期需要删除更多还是更少的规则，此指标可帮助调整 `druid.coordinator.kill.rule.durationToRetain` 配置。仅当 `druid.coordinator.kill.rule.on` 设置为 true 时才发出此指标。| |视情况而定|
|`metadata/kill/datasource/count`|每次 Coordinator kill datasource 职责运行时，从元数据存储中自动删除的数据源元数据总数。注意，只有由 supervisor 创建的数据源才有数据源元数据。根据每个周期需要删除更多还是更少的数据源元数据，此指标可帮助调整 `druid.coordinator.kill.datasource.durationToRetain` 配置。仅当 `druid.coordinator.kill.datasource.on` 设置为 true 时才发出此指标。| |视情况而定|
|`serverview/init/time`|初始化 Coordinator 服务器视图所花费的时间。||取决于段的数量。|
|`serverview/sync/healthy`|Coordinator 与加载段的服务器（如 Historical 或 Peon）之间的同步状态。仅在启用[基于 HTTP 的服务器视图](../configuration/index.md#segment-management)时发出。你可以将此指标与 `serverview/sync/unstableTime` 结合使用，排查 Coordinator 启动缓慢的问题。|`server`, `tier`|完全同步的服务器为 1，否则为 0|
|`serverview/sync/unstableTime`|Coordinator 与某个加载段的服务器持续同步失败的时间（毫秒）。仅在启用[基于 HTTP 的服务器视图](../configuration/index.md#segment-management)时发出。|`server`, `tier`|已同步的服务器不发出。|
|`metadatacache/init/time`|初始化 Coordinator 段元数据缓存所花费的时间。||取决于段的数量。|
|`segment/schemaCache/refresh/count`|在 Coordinator 段 schema 缓存中刷新了 schema 的段数。|`dataSource`||
|`segment/schemaCache/refreshSkipped/count`|由于从 Coordinator 轮询到的数据源中已存在段元数据而跳过 schema 刷新的段数。|`dataSource`||
|`segment/schemaCache/dataSource/removed`|当某个数据源因其段被标记为未使用而从 Broker 缓存中移除时发出。|`dataSource`||
|`segment/schemaCache/refresh/time`|在 Coordinator 段 schema 缓存中刷新段所花费的时间。|`dataSource`||
|`segment/schemaCache/refresh/failed`|在 Coordinator 段 schema 缓存中 schema 刷新失败的数据源数量（例如段元数据查询超时）。仅在刷新失败时发出；失败的数据源会在本周期内被跳过并在稍后重试，其他数据源不受影响。如果反复发出，说明 SQL schema 中缺少某个数据源。|`dataSource`||
|`segment/schemaCache/backfill/count`|在数据库中回填了 schema 的段数。|`dataSource`||
|`segment/schemaCache/rowSignature/changed`|当 Broker 段元数据缓存中某个数据源的缓存行签名发生变化时发出，表明 schema 发生了演进或出现了某种抖动。|`dataSource`||
|`segment/schemaCache/rowSignature/column/count`|Broker 段元数据缓存中某个数据源的行签名在初始化或更新时包含的列数。|`dataSource`||
|`segment/schemaCache/realtime/count`|已缓存 schema 的实时段数。||取决于集群中实时段的数量。|
|`segment/schemaCache/used/count`|已缓存 schema 的已发布且已使用的段数。||取决于集群中段的数量。|
|`segment/schemaCache/usedFingerprint/count`|为已发布且已使用的段缓存的唯一 schema 指纹数。||取决于集群中不同 schema 的数量。|
|`segment/schemaCache/pendingBackfill/count`|通过执行段元数据查询获取了 schema、且正在等待回填到元数据存储的段数。||最终应为 0。|
|`segment/used/deepStorageOnly/count`|仅存在于深度存储中的已发布且已使用的段数。|`dataSource`||
|`segment/schemaCache/deepStorageOnly/count`|已缓存 schema 的仅存在于深度存储中的段数。|`dataSource`||
|`segment/schemaCache/deepStorageOnly/refresh/time`|刷新仅存在于深度存储中的段的 schema 所花费的毫秒数。||不到一分钟|

## 安全 {#security}

当 `druid.auth.emitAuthMetrics` 设置为 `true` 时，会发出这些指标。

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`auth/forbidden`|当请求因权限不足而被拒绝时发出。既包括直接拒绝访问的情况，也包括已授予基本访问权限、但行级策略限制了完全访问的情况。|`identity`, `authorizerName`, `resourceName`, `resourceType`, `action`, `errorMessage`|1|
|`auth/exception`|当发生内部授权错误时发出，例如缺少 authorizer、存在重复的资源策略，或对同一请求进行了重复授权检查。|`identity`, `authorizerName`, `resourceName`（如可用）, `resourceType`（如可用）, `action` (when available), `errorMessage` (when available)|1|

## 总体健康状况 {#general-health}

### 服务健康状况 {#service-health}

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
| `service/heartbeat` | 表示服务处于运行状态的指标。仅在启用 `ServiceStatusMonitor` 时才发出此指标。 | Overlord 和 Coordinator 上：`leader`<br />Middle Manager 上：`workerVersion`, `category`, `status`<br />Peon 上：`taskId`, `groupId`, `taskType`, `status`, `dataSource`, `tags` |1|

### Historical {#historical-1}

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`segment/max`|可用于段的最大字节数上限。|`tier`, `priority`|视情况而定。|
|`segment/used`|已服务段所使用的字节数。|`dataSource`, `tier`, `priority`|< max|
|`segment/usedPercent`|已服务段所使用空间的百分比。|`dataSource`, `tier`, `priority`|< 100%|
|`segment/count`|已服务段的数量。|`dataSource`, `tier`, `priority`|视情况而定|
|`segment/pendingDelete`|等待清除的段在磁盘上的大小（字节）。| |视情况而定|
|`segment/rowCount/avg`| Historical 上每个段的平均行数。必须启用 `SegmentStatsMonitor`。| `dataSource`, `tier`, `priority`|视情况而定。关于最佳段大小的指导，请参阅[段优化](../operations/segment-optimization.md)。 |
|`segment/rowCount/range/count`| 某个分桶中的段数。必须启用 `SegmentStatsMonitor`。| `dataSource`, `tier`, `priority`, `range`|视情况而定|

### HTTP 客户端连接池 {#http-client-connection-pools}

只有在 `druid.monitoring.monitors` 中包含 `HttpClientPoolMonitor` 模块时，才提供这些指标。
它们覆盖 Druid 服务之间相互通信所使用的连接池，每个远端发出一次。
`server` 维度表示该远端，`httpClient` 维度表示为该远端维护连接池的客户端：
`client` 和 `escalatedClient` 由 `druid.broker.http` 配置，`global` 和 `escalatedGlobal` 由
`druid.global.http` 配置。即使服务已不再与某个远端通信，该远端仍会继续以零值被报告，直到
服务重启。

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`httpClient/pool/opened`|打开的连接数。|`httpClient`, `server`|视情况而定。如果集群空闲时仍持续有连接被打开和关闭，说明连接被过早丢弃。|
|`httpClient/pool/closed`|关闭的连接数，无论是因为连接损坏、长时间未使用还是多余。|`httpClient`, `server`|视情况而定|
|`httpClient/pool/errored`|打开连接、对连接进行健康检查或关闭连接时发生失败的次数。|`httpClient`, `server`|0|
|`httpClient/pool/timedOut`|因未使用时间超过 `unusedConnectionTimeout` 而被丢弃的连接数。|`httpClient`, `server`|视情况而定|
|`httpClient/pool/taken`|交给调用方的连接数，即获得连接的请求数。|`httpClient`, `server`|视情况而定|
|`httpClient/pool/returned`|调用方归还的连接数。|`httpClient`, `server`|接近 `httpClient/pool/taken`|
|`httpClient/pool/used`|发出指标时调用方正在使用的连接数，即发往该远端的进行中的请求数。这是一个瞬时水位值，而不是按周期统计的计数。|`httpClient`, `server`|&le; `druid.<service>.http.numConnections`。如果一直处于该上限，说明有请求在等待连接。|
|`httpClient/pool/idle`|发出指标时为下一个调用方保留的空闲连接数。这是一个瞬时水位值，而不是按周期统计的计数。|`httpClient`, `server`|&le; `druid.<service>.http.numConnections`|

### JVM {#jvm}

只有在 `druid.monitoring.monitors` 中包含 `JvmMonitor` 模块时，才提供这些指标。
更多信息请参阅[启用指标](../configuration/index.md#metrics-monitors)。

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`jvm/pool/committed`|已提交的内存池|`poolKind`, `poolName`, `jvmVersion`|接近内存池最大值|
|`jvm/pool/init`|初始内存池|`poolKind`, `poolName`, `jvmVersion`|视情况而定|
|`jvm/pool/max`|最大内存池|`poolKind`, `poolName`, `jvmVersion`|视情况而定|
|`jvm/pool/used`|已使用的内存池|`poolKind`, `poolName`, `jvmVersion`|< 内存池最大值|
|`jvm/bufferpool/count`|缓冲池数量|`bufferpoolName`, `jvmVersion`|视情况而定|
|`jvm/bufferpool/used`|已使用的缓冲池|`bufferpoolName`, `jvmVersion`|接近容量|
|`jvm/bufferpool/capacity`|缓冲池容量|`bufferpoolName`, `jvmVersion`|视情况而定|
|`jvm/mem/init`|初始内存|`memKind`, `jvmVersion`|视情况而定|
|`jvm/mem/max`|最大内存|`memKind`, `jvmVersion`|视情况而定|
|`jvm/mem/used`|已使用内存|`memKind`, `jvmVersion`|< 最大内存|
|`jvm/mem/committed`|已提交内存|`memKind`, `jvmVersion`|接近最大内存|
|`jvm/gc/count`|垃圾回收次数|`gcName`（cms/g1/parallel 等）, `gcGen`（old/young）, `jvmVersion`|视情况而定|
|`jvm/gc/cpu`|垃圾回收所花费的 CPU 时间（纳秒）。注意：`jvm/gc/cpu` 表示多个 GC 周期的总时间；除以 `jvm/gc/count` 可得到每个周期的平均 GC 时间。|`gcName`, `gcGen`, `jvmVersion`|`jvm/gc/cpu` 的总和应在 `jvm/cpu/total` 总和的 10-30% 范围内，具体取决于所用的 GC 算法（由 [`JvmCpuMonitor`](../configuration/index.md#metrics-monitors) 报告）。 |

### ZooKeeper {#zookeeper}

只有当 `druid.zk.service.enabled = true` 时，才提供这些指标。

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`zk/connected`|连接状态指示器。`1` 表示已连接，`0` 表示已断开。每个监控周期发出一次。|无|1|
|`zk/reconnect/time`|服务器在重新连接之前与 ZooKeeper 断开连接的时间（毫秒）。在重新连接时发出。如果与 ZooKeeper 的连接永久丢失，则不会发出，因为这种情况下不会发生重新连接。|无|不出现|

## OshiSysMonitor {#oshisysmonitor}

只有在包含 `OshiSysMonitor` 模块时，才提供这些指标。

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`sys/swap/free`|空闲交换空间||视情况而定|
|`sys/swap/max`|最大交换空间||视情况而定|
|`sys/swap/pageIn`|换入的交换页||视情况而定|
|`sys/swap/pageOut`|换出的交换页||视情况而定|
|`sys/disk/write/count`|磁盘写入次数|`diskName`|视情况而定|
|`sys/disk/read/count`|磁盘读取次数|`diskName`|视情况而定|
|`sys/disk/write/size`|写入磁盘的字节数。可作为段发生分页（paging）程度的指标之一。|`diskName`|视情况而定|
|`sys/disk/read/size`|从磁盘读取的字节数。可作为段发生分页（paging）程度的指标之一。|`diskName`|视情况而定|
|`sys/disk/queue`|磁盘队列长度。衡量等待磁盘处理的请求数|`diskName`|通常为 0|
|`sys/disk/transferTime`|读取或写入磁盘的传输时间|`diskName`|取决于硬件|
|`sys/net/write/size`|写入网络的字节数|`netName`, `netAddress`, `netHwaddr`|视情况而定|
|`sys/net/read/size`|从网络读取的字节数|`netName`, `netAddress`, `netHwaddr`|视情况而定|
|`sys/net/read/packets`|从网络读取的数据包总数|`netName`, `netAddress`, `netHwaddr`|视情况而定|
|`sys/net/write/packets`|写入网络的数据包总数|`netName`, `netAddress`, `netHwaddr`|视情况而定|
|`sys/net/read/errors`|网络读取错误总数|`netName`, `netAddress`, `netHwaddr`|通常为 0|
|`sys/net/write/errors`|网络写入错误总数|`netName`, `netAddress`, `netHwaddr`|通常为 0|
|`sys/net/read/dropped`|来自网络的丢弃数据包总数|`netName`, `netAddress`, `netHwaddr`|通常为 0|
|`sys/net/write/collisions`|网络写入冲突总数|`netName`, `netAddress`, `netHwaddr`|通常为 0|
|`sys/fs/used`|文件系统已使用字节数 |`fsDevName`, `fsDirName`|< max|
|`sys/fs/max`|文件系统最大字节数 |`fsDevName`, `fsDirName`|视情况而定|
|`sys/fs/files/count`|文件系统 IO 节点总数 |`fsDevName`, `fsDirName`|< max|
|`sys/fs/files/free`|文件系统空闲 IO 节点数|`fsDevName`, `fsDirName`| 视情况而定 |
|`sys/mem/used`|已使用内存||< max|
|`sys/mem/max`|最大内存||视情况而定|
|`sys/mem/free`|空闲内存||视情况而定|
|`sys/cpu`|CPU 使用量|`cpuName`, `cpuTime`|视情况而定|
|`sys/uptime`|系统总运行时间||视情况而定|
|`sys/la/{i}`|过去 `i` 分钟内的系统 CPU 平均负载，其中 `i={1,5,15}`||视情况而定|
|`sys/tcpv4/activeOpens`|TCP 主动打开连接总数||视情况而定|
|`sys/tcpv4/passiveOpens`|TCP 被动打开连接总数||视情况而定|
|`sys/tcpv4/attemptFails`|TCP 主动连接失败总数||通常为 0|
|`sys/tcpv4/estabResets`|TCP 连接重置总数||通常为 0|
|`sys/tcpv4/in/segs`|连接中接收的 TCP 报文段总数||视情况而定|
|`sys/tcpv4/in/errs`|读取 TCP 报文段时的错误数||通常为 0|
|`sys/tcpv4/out/segs`|发送的 TCP 报文段总数||视情况而定|
|`sys/tcpv4/out/rsts`|为重置连接而发送的“out reset”数据包总数||通常为 0|
|`sys/tcpv4/retrans/segs`|重传的 TCP 报文段总数||视情况而定|

如果只想启用其中部分指标类别，可以设置 `druid.monitoring.sys.categories`。
可选值为 `mem`、`swap`、`fs`、`disk`、`net`、`cpu`、`sys` 和 `tcp`。

## S3 分段上传 {#s3-multi-part-upload}

只有在包含 `druid-s3-extensions` 模块并使用了特定功能（MSQ 导出到 S3、S3 上的持久中间存储）时，才提供这些指标。

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`s3/upload/part/queueSize`|当前在队列中等待上传到 S3 的项目数。队列中的每一项对应分段上传中的一个分段。||视情况而定|
|`s3/upload/part/queuedTime`|单个项目（即分段）在开始上传到 S3 之前在队列中等待的毫秒数。|`uploadId`, `partNumber`|视情况而定|
|`s3/upload/part/time`|将分段上传中的单个分段上传到 S3 所花费的毫秒数。|`uploadId`, `partNumber`|视情况而定|
|`s3/upload/total/time`|将分段上传的所有分段上传到 S3 所花费的毫秒数。|`uploadId`|视情况而定|
|`s3/upload/total/bytes`|一次分段上传中上传到 S3 的总字节数。|`uploadId`|视情况而定|

## Cgroup {#cgroup}

这些指标在具有 cgroup 内核特性的操作系统上可用。所有值均通过读取 `/sys/fs/cgroup` 得到。

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
|`cgroup/cpu/shares`|该进程可用 CPU 时间的相对值。读取自 `cpu.shares`。||视情况而定|
|`cgroup/cpu/cores_quota`|该进程可用的核数。由 `cpu.cfs_quota_us`/`cpu.cfs_period_us` 计算得出。||视情况而定。值为 -1 表示未显式设置配额。|
|`cgroup/cpu/usage/total/percentage`|正在运行的进程所在 cgroup 使用的 CPU 总百分比||0-100|
|`cgroup/cpu/usage/user/percentage`|正在运行的进程所在 cgroup 使用的用户态 CPU 百分比||0-100|
|`cgroup/cpu/usage/sys/percentage`|正在运行的进程所在 cgroup 使用的内核态 CPU 百分比||0-100|
|`cgroup/disk/read/size`|报告正在运行的进程所在 cgroup 向特定设备传输的字节数。|`diskName`|视情况而定|
|`cgroup/disk/write/size`|报告正在运行的进程所在 cgroup 从特定设备传输的字节数。|`diskName`|视情况而定|
|`cgroup/disk/read/count`|报告正在运行的进程所在 cgroup 在特定设备上执行的读操作次数。|`diskName`|视情况而定|
|`cgroup/disk/write/count`|报告正在运行的进程所在 cgroup 在特定设备上执行的写操作次数。|`diskName`|视情况而定|
|`cgroup/memory/*`|该进程的内存统计信息，例如 `cache` 和 `total_swap`。每项统计信息都会生成一个单独的指标。读取自 `memory.stat`。||视情况而定|
|`cgroup/memory_numa/*/pages`|该进程按 NUMA 节点划分的内存统计信息，例如 `total` 和 `unevictable`。每项统计信息都会生成一个单独的指标。读取自 `memory.num_stat`。|`numaZone`|视情况而定|
|`cgroup/memory/limit/bytes`|报告该 cgroup 中的进程可使用的最大内存（字节）||视情况而定|
|`cgroup/memory/usage/bytes`|报告用户内存的最大使用量（包括文件缓存）||视情况而定|
|`cgroup/cpuset/cpu_count`|该进程可用的 CPU 总数。由 `cpuset.cpus` 计算得出。||视情况而定|
|`cgroup/cpuset/effective_cpu_count`|该进程可用的活跃 CPU 总数。由 `cpuset.effective_cpus` 计算得出。||视情况而定|
|`cgroup/cpuset/mems_count`|该进程可用的内存节点总数。由 `cpuset.mems` 计算得出。||视情况而定|
|`cgroup/cpuset/effective_mems_count`|该进程可用的活跃内存节点总数。由 `cpuset.effective_mems` 计算得出。||视情况而定|

## HDFS {#hdfs}

当使用 `druid-hdfs-storage` 扩展推送/拉取段文件时，会提供这些指标。

| 指标               | 描述                                                                   | 维度                                  | 正常值 |
|----------------------|-------------------------------------------------------------------------------|---------------------------------------------|--------------|
| `hdfs/pull/size`     | 从 HDFS 拉取的解压后段文件的总字节数。                   | `format`：压缩格式（`ZIP`、`LZ4`） | 视情况而定       |
| `hdfs/pull/duration` | 从 HDFS 解压并拉取段文件所花费的时间（毫秒）。 | `format`：压缩格式（`ZIP`、`LZ4`） | 视情况而定       |
| `hdfs/push/size`     | 推送到 HDFS 的压缩后段文件的总字节数。                          | `format`：压缩格式（`ZIP`、`LZ4`） | 视情况而定       |
| `hdfs/push/duration` | 压缩段文件并推送到 HDFS 所花费的时间（毫秒）。     | `format`：压缩格式（`ZIP`、`LZ4`） | 视情况而定       |
