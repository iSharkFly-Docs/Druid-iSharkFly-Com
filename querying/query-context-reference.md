---
title: "查询上下文参考"
sidebar_label: "查询上下文参考"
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

# 查询上下文参考

查询上下文为 Apache&circledR; Druid 中的单个查询提供运行时配置。查询上下文中的每个参数都控制查询行为的某个特定方面，从执行超时和资源限制，到缓存策略和处理策略。

本参考按作用范围组织上下文参数：

- **通用参数**：适用于所有查询类型。
- **按查询类型划分的参数**：适用于特定类型的查询，例如 TopN。
- **向量化参数**：控制受支持查询的向量化执行。

要了解如何设置查询上下文，请参阅[设置查询上下文](./query-context.md)。

有关 Druid SQL 特有的查询上下文参数，请参阅 [SQL 查询上下文](sql-query-context.md)。
有关基于 SQL 的摄取相关的上下文参数，请参阅[基于 SQL 的摄取参考](../multi-stage-query/reference.md#context-parameters)。


## 通用参数 {#general-parameters}

除非另有说明，以下参数适用于所有查询类型，并且同时适用于原生查询和 SQL 查询。

|参数          |默认值                                 | 描述          |
|-------------------|----------------------------------------|----------------------|
|`timeout`| `druid.server.http.defaultQueryTimeout` | 查询超时时间（毫秒），超过该时间仍未完成的查询将被取消。超时时间为 0 表示 `no timeout`（不超时，但不超过服务器端的最大查询超时时间 `druid.server.http.maxQueryTimeout`）。要设置默认超时时间和最大超时时间，请参阅 [Broker 配置](../configuration/index.md#broker)。| <!-- GENERATED QUERY CONTEXT PARAMETER: timeout -->
|`perSegmentTimeout`| `null` | 每个段的处理超时时间（毫秒），超过该时间仍未完成的查询将被取消。应当 ≤ `timeout`。`perSegmentTimeout` 为 0 表示 `no per-segment timeout`（不设每段超时）。一般来说，标准默认值应在 O(X 秒) 量级。可以通过 `druid.query.default.context.perSegmentTimeout` 为该查询上下文参数指定集群范围的默认值。| <!-- GENERATED QUERY CONTEXT PARAMETER: perSegmentTimeout -->
|`priority`| 默认优先级为以下之一：<ul><li>查询上下文中 `priority` 的值（如果已设置）</li><li>运行时属性 `druid.query.default.context.priority` 的值（如果已设置且不为 null）</li><li>如果查询上下文和运行时属性中都未设置优先级，则为 `0`</li></ul> | 查询优先级。优先级较高的查询会优先获得计算资源。| <!-- GENERATED QUERY CONTEXT PARAMETER: priority -->
|`lane`| `null` | 查询通道（lane），用于控制各类查询的使用限制。更多详情请参阅 [Broker 配置](../configuration/index.md#broker)。| <!-- GENERATED QUERY CONTEXT PARAMETER: lane -->
|`queryId`| 自动生成 | 为该查询指定的唯一标识符。如果已设置或已知查询 ID，可以用它来取消查询。| <!-- GENERATED QUERY CONTEXT PARAMETER: queryId -->
|`brokerService`| `null` | 该查询应路由到的 Broker 服务。只有 *manual* 类型的 Broker 选择策略才会遵循此参数。更多详情请参阅 [Router 策略](../design/router.md#router-strategies)。| <!-- GENERATED QUERY CONTEXT PARAMETER: brokerService -->
|`useCache`| `true` | 指示该查询是否使用查询缓存的标志。设置为 false 时，该查询不会从查询缓存中读取。设置为 true 时，Apache Druid 会根据 `druid.broker.cache.useCache` 或 `druid.historical.cache.useCache` 来决定是否从查询缓存中读取。| <!-- GENERATED QUERY CONTEXT PARAMETER: useCache -->
|`populateCache`| `true` | 指示是否将查询结果保存到查询缓存的标志。主要用于调试。设置为 false 时，不会将该查询的结果保存到查询缓存。设置为 true 时，Druid 会根据 `druid.broker.cache.populateCache` 或 `druid.historical.cache.populateCache` 来决定是否将该查询的结果保存到查询缓存。| <!-- GENERATED QUERY CONTEXT PARAMETER: populateCache -->
|`useResultLevelCache`| `true` | 指示该查询是否使用结果级缓存的标志。设置为 false 时，该查询不会从查询缓存中读取。设置为 true 时，Druid 会根据 `druid.broker.cache.useResultLevelCache` 来决定是否从结果级查询缓存中读取。| <!-- GENERATED QUERY CONTEXT PARAMETER: useResultLevelCache -->
|`populateResultLevelCache`| `true` | 指示是否将查询结果保存到结果级缓存的标志。主要用于调试。设置为 false 时，不会将该查询的结果保存到查询缓存。设置为 true 时，Druid 会根据 `druid.broker.cache.populateResultLevelCache` 来决定是否将该查询的结果保存到结果级查询缓存。| <!-- GENERATED QUERY CONTEXT PARAMETER: populateResultLevelCache -->
|`bySegment`| `false` | 仅适用于原生查询。返回“按段”划分的结果。主要用于调试，设置为 `true` 时，返回的结果会关联到其来源的数据段。| <!-- GENERATED QUERY CONTEXT PARAMETER: bySegment -->
|`finalize`| `N/A` | 指示是否对聚合结果进行“最终化（finalize）”的标志。主要用于调试。例如，当此标志设置为 `false` 时，`hyperUnique` 聚合器会返回完整的 HyperLogLog sketch，而不是估算的基数。| <!-- GENERATED QUERY CONTEXT PARAMETER: finalize -->
|`maxScatterGatherBytes`| `druid.server.http.maxScatterGatherBytes` | 执行查询时从数据进程（例如 Historical 和实时进程）收集的最大字节数。此参数可用于在查询时进一步降低 `maxScatterGatherBytes` 限制。更多详情请参阅 [Broker 配置](../configuration/index.md#broker)。| <!-- GENERATED QUERY CONTEXT PARAMETER: maxScatterGatherBytes -->
|`maxQueuedBytes`| `druid.broker.http.maxQueuedBytes` | 每个查询在对通往数据服务器的通道施加背压之前，可以排队的最大字节数。与 `maxScatterGatherBytes` 类似，但不同之处在于，该配置触发的是背压而不是查询失败。0 表示禁用。| <!-- GENERATED QUERY CONTEXT PARAMETER: maxQueuedBytes -->
|`maxSubqueryRows`| `druid.server.http.maxSubqueryRows` | 子查询可以生成的行数上限。更多详情请参阅 [Broker 配置](../configuration/index.md#broker)和[子查询防护机制](../configuration/index.md#Guardrails for materialization of subqueries)。| <!-- GENERATED QUERY CONTEXT PARAMETER: maxSubqueryRows -->
|`maxSubqueryBytes`| `druid.server.http.maxSubqueryBytes` | 子查询可以生成的字节数上限。可接受 `auto`、`disabled` 或非负的字节数。更多详情请参阅 [Broker 配置](../configuration/index.md#broker)和[子查询防护机制](../configuration/index.md#Guardrails for materialization of subqueries)。| <!-- GENERATED QUERY CONTEXT PARAMETER: maxSubqueryBytes -->
|`serializeDateTimeAsLong`| `false` | 如果为 true，在 Broker 返回的结果中，以及 Broker 与计算进程之间的数据传输中，DateTime 都会序列化为 long 类型| <!-- GENERATED QUERY CONTEXT PARAMETER: serializeDateTimeAsLong -->
|`serializeDateTimeAsLongInner`| `false` | 如果为 true，在 Broker 与计算进程之间的数据传输中，DateTime 会序列化为 long 类型| <!-- GENERATED QUERY CONTEXT PARAMETER: serializeDateTimeAsLongInner -->
|`enableParallelMerge`| `true` | 在 Broker 上启用并行结果合并。注意，只有启用了 `druid.processing.merge.useParallelMergePool`，才能将此设置设为 `true`。更多详情请参阅 [Broker 配置](../configuration/index.md#broker)。| <!-- GENERATED QUERY CONTEXT PARAMETER: enableParallelMerge -->
|`parallelMergeParallelism`| `druid.processing.merge.parallelism` | 在 Broker 上进行并行结果合并时使用的最大并行线程数。更多详情请参阅 [Broker 配置](../configuration/index.md#broker)。| <!-- GENERATED QUERY CONTEXT PARAMETER: parallelMergeParallelism -->
|`parallelMergeInitialYieldRows`| `druid.processing.merge.initialYieldNumRows` | 在 Broker 上进行并行结果合并时，每个 ForkJoinPool 合并任务在派生（fork）新任务继续合并序列之前要让出的行数。更多详情请参阅 [Broker 配置](../configuration/index.md#broker)。| <!-- GENERATED QUERY CONTEXT PARAMETER: parallelMergeInitialYieldRows -->
|`parallelMergeSmallBatchRows`| `druid.processing.merge.smallBatchNumRows` | 在 Broker 上进行并行结果合并时，ForkJoinPool 合并任务所处理的结果批次大小。更多详情请参阅 [Broker 配置](../configuration/index.md#broker)。| <!-- GENERATED QUERY CONTEXT PARAMETER: parallelMergeSmallBatchRows -->
|`useFilterCNF`| `false` | 如果为 true，Druid 会尝试将查询过滤器转换为合取范式（CNF）。在查询处理过程中，可以通过对所有匹配可用过滤器的值的位图索引求交集来预先过滤列，这通常能大幅减少需要扫描的原始行数。但这种效果只适用于顶层过滤器，或顶层 'and' 过滤器的各个子句。因此，CNF 形式的过滤器在预过滤时更有可能利用字符串列上的大量位图索引。不过，使用此设置时应格外谨慎，因为它有时会对性能产生负面影响，而且在某些情况下，计算过滤器的 CNF 本身开销就很大。我们建议尽可能手动调优过滤器，使其达到最优形式，或者至少通过实验验证使用此参数确实能提升查询性能且没有副作用。| <!-- GENERATED QUERY CONTEXT PARAMETER: useFilterCNF -->
|`secondaryPartitionPruning`| `true` | 在 Broker 上启用二级分区裁剪。Broker 总是会根据时间间隔过滤器从输入扫描中裁剪掉不必要的段；如果数据还通过哈希分区或范围分区做了进一步分区，此选项会基于二级分区维度上的过滤器启用额外的裁剪。| <!-- GENERATED QUERY CONTEXT PARAMETER: secondaryPartitionPruning -->
|`debug`| `false` | 指示是否为查询启用调试输出的标志。设置为 false 时，不会产生额外的日志（产生的日志完全取决于你的日志级别）。设置为 true 时，会产生以下额外日志：<br />- 记录查询产生的异常（如果有）的堆栈跟踪| <!-- GENERATED QUERY CONTEXT PARAMETER: debug -->
|`setProcessingThreadNames`| `false` | 指示在处理查询时是否将处理线程名设置为 `processing_<queryId>` 的标志。线程重命名有助于解读线程转储（thread dump），但当段扫描非常快时，线程重命名会带来可观的开销。| <!-- GENERATED QUERY CONTEXT PARAMETER: setProcessingThreadNames -->
|`sqlPlannerBloat`|`1000`|Calcite 参数，用于控制在内联表达式导致复杂度增加时是否合并两个 Project 运算符。这是一种变通方案，用于解决拒绝合并两个 Project 后抛出的异常 `There are not enough rules to produce a node with desired properties: convention=DRUID, sort=[]`。|
|`cloneQueryMode`| `excludeClones` | 指示 Broker 是否应查询克隆 Historical。克隆服务器由 Coordinator 动态配置 `cloneServers` 创建。可选值为 `excludeClones`、`includeClones` 和 `preferClones`。`excludeClones` 表示 Broker 不查询克隆 Historical。`preferClones` 表示当可以在克隆 Historical 和被克隆的原始 Historical 之间选择时，Broker 选择克隆。未参与克隆过程的 Historical 仍然会被查询。`includeClones` 表示 Broker 查询任意 Historical，而不考虑其克隆状态。此参数只影响原生查询。MSQ 不会直接查询 Historical。| <!-- GENERATED QUERY CONTEXT PARAMETER: cloneQueryMode -->
|`realtimeSegmentsMode`| `include` | 控制是否查询实时段。`include` 查询所有段，包括实时段。`exclude` 跳过实时段。`exclusive` 只查询实时段。| <!-- GENERATED QUERY CONTEXT PARAMETER: realtimeSegmentsMode -->
|`realtimeSegmentsOnly`| `false` | **已弃用。** 请改用 `realtimeSegmentsMode=exclusive`。设置为 `true` 时，等同于 `realtimeSegmentsMode=exclusive`。设置为 `false` 时，等同于 `realtimeSegmentsMode=include`。| <!-- GENERATED QUERY CONTEXT PARAMETER: realtimeSegmentsOnly -->

## 按查询类型划分的参数 {#parameters-by-query-type}

某些查询类型提供了该查询类型特有的上下文参数。

### TopN {#topn}

|参数        |默认值              | 描述          |
|-----------------|---------------------|----------------------|
|`minTopNThreshold`| `1000` | 每个段返回本地排名前 minTopNThreshold 的结果用于合并，以确定全局 topN。| <!-- GENERATED QUERY CONTEXT PARAMETER: minTopNThreshold -->

### Timeseries {#timeseries}

|参数        |默认值              | 描述          |
|-----------------|---------------------|----------------------|
|`skipEmptyBuckets`| `false` | 禁用 timeseries 的补零行为，只返回有结果的时间桶。| <!-- GENERATED QUERY CONTEXT PARAMETER: skipEmptyBuckets -->

### join 过滤器 {#join-filter}

|参数        |默认值              | 描述          |
|-----------------|---------------------|----------------------|
|`enableJoinFilterPushDown`| `true` | 控制 join 查询是否尝试进行过滤器下推，以减少 join 操作中需要比较的行数。| <!-- GENERATED QUERY CONTEXT PARAMETER: enableJoinFilterPushDown -->
|`enableJoinFilterRewrite`| `true` | 控制是否将引用非基础表列的过滤子句改写为基础表列上的过滤器。| <!-- GENERATED QUERY CONTEXT PARAMETER: enableJoinFilterRewrite -->
|`enableJoinFilterRewriteValueColumnFilters`| `false` | 控制 Druid 是否改写非基础表中非键列上的非基础表过滤器。需要扫描非基础表。| <!-- GENERATED QUERY CONTEXT PARAMETER: enableJoinFilterRewriteValueColumnFilters -->
|`enableRewriteJoinToFilter`| `true` | 控制在运行时是否可以将 join 部分或全部作为过滤器下推到基础表。| <!-- GENERATED QUERY CONTEXT PARAMETER: enableRewriteJoinToFilter -->
|`joinFilterRewriteMaxSize`| `10000` | 用于过滤器改写的关联值集合的最大大小。设置此限制可以防止内存占用过高。| <!-- GENERATED QUERY CONTEXT PARAMETER: joinFilterRewriteMaxSize -->

### GroupBy {#groupby}

可用的 [GroupBy 查询上下文](groupbyquery.md#advanced-configurations)参数列表请参阅 groupBy 查询页面。

## 向量化参数 {#vectorization-parameters}

GroupBy、Timeseries、TimeBoundary 和 Scan（仅限 MSQ）查询类型可以在*向量化*模式下运行，通过一次处理一批行来加快查询执行。并非所有查询都能向量化。具体来说，向量化目前有以下要求：

- 所有查询级过滤器要么必须能够在位图索引上运行，要么必须提供向量化的行匹配器（row-matcher）。这些过滤器包括 `selector`、`bound`、`in`、`like`、`regex`、`search`、`and`、`or` 和 `not`。
- 过滤聚合器中的所有过滤器都必须提供向量化的行匹配器。
- 所有聚合器都必须提供向量化实现。这些聚合器包括 `count`、`doubleSum`、`floatSum`、`longSum`、`longMin`、`longMax`、`doubleMin`、`doubleMax`、`floatMin`、`floatMax`、`longAny`、`doubleAny`、`floatAny`、`stringAny`、`hyperUnique`、`filtered`、`approxHistogram`、`approxHistogramFold` 和 `fixedBucketsHistogram`（输入为数值时）。
- 所有虚拟列都必须提供向量化实现。目前对于表达式虚拟列，是否支持向量化需要按每个表达式分别判断，取决于输入类型以及表达式所使用的函数。当前支持的列表请参阅[表达式文档](math-expr.md#vectorization-support)。
- 对于 GroupBy：所有维度规范都必须为“default”（不能使用提取函数或过滤维度规范）。
- 对于 GroupBy：不能有多值维度。
- 只能是不可变段（不能是实时段）。
- 只能是[表数据源](datasource.md#table)（不能是 join、子查询、lookup 或 inline 数据源）。

其他查询类型（例如 TopN、Search 和原生 Scan）会忽略 `vectorize` 参数，并以非向量化方式执行。即使 `vectorize` 参数设置为 `"force"`，这些查询类型也会忽略它。

|参数|默认值| 描述|
|---------|-------|------------|
|`vectorize`| `true` | 启用或禁用向量化查询执行。可选值为 `false`（禁用）、`true`（按段判断，能启用时启用，否则禁用）和 `force`（启用，如果支持向量化的查询类型无法向量化，查询将失败）。`"force"` 设置主要用于辅助测试，在生产环境中通常没有用处（由于实时段永远无法以向量化方式处理，任何针对实时数据的查询都会失败）。如果设置了 `druid.query.default.context.vectorize`，此参数会覆盖它。| <!-- GENERATED QUERY CONTEXT PARAMETER: vectorize -->
|`vectorSize`| `512` | 设置特定查询的行批处理大小。如果设置了 `druid.query.default.context.vectorSize`，此参数会覆盖它。| <!-- GENERATED QUERY CONTEXT PARAMETER: vectorSize -->
|`vectorizeVirtualColumns`| `true` | 在 `vectorize` 的基础上，启用或禁用带虚拟列查询的向量化处理（查询要使用向量化，`vectorize` 也必须设置为 true）。可选值为 `false`（禁用）、`true`（按段判断，能启用时启用，否则禁用）和 `force`（启用，带有无法向量化的虚拟列的 groupBy 或 timeseries 查询将失败）。`"force"` 设置主要用于辅助测试，在生产环境中通常没有用处。如果设置了 `druid.query.default.context.vectorizeVirtualColumns`，此参数会覆盖它。| <!-- GENERATED QUERY CONTEXT PARAMETER: vectorizeVirtualColumns -->

## 了解更多 {#learn-more}

更多信息请参阅以下主题：

- [设置查询上下文](./query-context.md)：了解如何配置查询上下文参数。
- [SQL 查询上下文](sql-query-context.md)：Druid SQL 特有的查询上下文参数。
- [基于 SQL 的摄取参考](../multi-stage-query/reference/#context-parameters)：基于 SQL 的摄取（MSQ）中使用的上下文参数。
