---
title: "使用 Dart 引擎的 SQL 查询"
sidebar_label: "Dart 引擎"
---




<!--
  ~ Licensed to the Apache Software Foundation (ASF) under one
  ~ or more contributor license agreements.  See the NOTICE file
  ~ distributed with this work for additional information
  ~ regarding copyright ownership.  The ASF licenses this file
  ~ to you under the Apache License, Version 2.0 (the
  ~ License); you may not use this file except in compliance
  ~ with the License.  You may obtain a copy of the License at
  ~
  ~   http://www.apache.org/licenses/LICENSE-2.0
  ~
  ~ Unless required by applicable law or agreed to in writing,
  ~ software distributed under the License is distributed on an
  ~ AS IS BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
  ~ KIND, either express or implied.  See the License for the
  ~ specific language governing permissions and limitations
  ~ under the License.
  -->

# 使用 Dart 引擎的 SQL 查询

:::info[实验性功能]

Dart 是实验性功能。在 Dart 比原生查询引擎更适合你的用例时可以使用它，但请注意，Dart 所经过的测试不如其他查询引擎充分。

:::


Dart 是一种查询引擎，它在 Broker 和 Historical 上（而不是在任务上）运行 SELECT 查询。
它是 MSQ 的一种配置形态：由 Broker 充当 controller，Historical 充当 worker。

可以使用 Dart 替代原生查询引擎，因为它具有更好的并行能力，尤其擅长以下类型的查询：

- 大型连接（join），Dart 使用并行的排序合并（sort-merge）来执行。
- 高基数的精确 groupBy 操作。
- 高基数的精确去重计数（count distinct）。

处理这类查询时，Dart 可以在整个查询过程中并行执行，从而获得更好的性能。

默认情况下，Dart 查询的结果包含来自已发布段和实时任务的数据。

## 启用 Dart {#enable-dart}

要启用 Dart，请在 `_common/common.runtime.properties` 文件中添加以下行：

```
druid.msq.dart.enabled = true
```

### 配置资源消耗 {#configure-resource-consumption}

你可以配置 Broker 和 Historical 来调优 Dart 的资源消耗。由于 Broker 仅充当 controller，它们不需要大量资源。而 Historical 负责处理查询，为 Historical 提供更多资源可以加快查询处理速度。

对于 Broker，可以设置以下配置：

| 属性 | 描述 | 默认值 |
|---|---|---|
| `druid.msq.dart.controller.concurrentQueries` | 该 Broker 上可以同时运行的查询 controller 的最大数量。多出的 controller 会由 Druid 排队等待。如果所有 Broker 上的总值超过单个 Historical 上的设置（`druid.msq.dart.worker.concurrentQueries`），查询可能会因相互等待而卡住。| 1 |
| `druid.msq.dart.query.context.targetPartitionsPerWorker` |为了在每个 Historical 上尽可能并行执行查询，请将其设置为与 Historical 上的 `druid.processing.numThreads` 相同的值。 | 1（Historical 上关闭多线程） |


对于 Historical，可以设置以下配置：

| 属性 | 描述 | 默认值 |
|---|---|---|
| `druid.msq.dart.worker.concurrentQueries` | 一个 Historical 上可以同时运行的查询 worker 的最大数量。建议保留该配置的默认值。如果需要修改，请将其设置为大于或等于 Broker 上 `druid.msq.dart.controller.concurrentQueries` 的值，否则查询可能会因相互等待而卡住。不要将其设置为大于合并缓冲区数量的值。 | 等于合并缓冲区的数量 |
| `druid.msq.dart.worker.heapFraction` | 所有 Dart 查询可用的最大堆内存比例，以小数表示。 | 0.35（堆的 35%） |
| `druid.msq.dart.worker.segmentLoadAheadCount` | worker 在处理段之前预取的段数量。这让使用不同硬件的 tier 可以各自独立调优预取。它作为 worker 本地的默认值：如果在查询上下文中设置了值（`segmentLoadAheadCount`），则始终以查询上下文中的值为准。非正数视为未设置。 | 未设置（使用处理线程数的两倍） |


## 运行 Dart 查询 {#run-a-dart-query}

启用后，你可以在 Druid 控制台或通过 SQL 查询 API 使用 Dart 发起查询。

### Druid 控制台 {#druid-console}

在 **Query** 视图中，从引擎选择菜单中选择 **Engine: SQL (Dart)**。

### API {#api}

Dart 使用 SQL 端点 `/druid/v2/sql`。要使用 Dart，请在查询上下文中包含参数 `engine` 并将其设置为 `msq-dart`：

<Tabs :tabs='[{"label":"SET","value":"SET"},{"label":"context 块","value":"context_block"}]' default-value="SET">
<TabItem value="SET">

在查询中使用 `SET engine = 'msq-dart'`：

```json
{
"query":"SET \"engine\"='msq-dart';\nSELECT\n  user,\n  commentLength,\n  COUNT(*) AS \"COUNT\"\nFROM \"wikipedia\"\nGROUP BY 1, 2\nORDER BY 2 DESC"
}
```

</TabItem>

<TabItem value="context_block">

在 `context` 块中设置：

```json
{
  "query": "SELECT\n  user,\n  commentLength,\n  COUNT(*) AS \"COUNT\"\nFROM \"wikipedia\"\nGROUP BY 1, 2\nORDER BY 2 DESC",
  "context": {
    "engine": "msq-dart"
  }
}
```


  </TabItem>
  </Tabs>

## 查询上下文参数 {#query-context-parameters}

除非另有说明，你可以使用任何 SQL 查询上下文参数来控制 Dart 的行为。此外，下表列出了 Dart 支持的 MSQ 引擎查询上下文参数：

| 参数 | 描述 | 默认值 |
|---|---|---|
| `finalizeAggregations` | 决定返回的聚合类型。如果为 true，Druid 会对直接出现在查询结果中的复杂聚合结果进行最终化（finalize）。如果为 false，Druid 返回聚合的中间类型，而不是最终类型。该参数在摄取时很有用，可以将 sketch 直接存储在 Druid 表中。关于聚合的更多信息，参见 [SQL 聚合函数](../querying/sql-aggregations.md)。 | `true` |
| `includeSegmentSource` |  控制除了深度存储中的段之外，Druid 还从哪些来源查询结果。可以是 `NONE` 或 `REALTIME`。如果设置为 `NONE`，则只从深度存储下载非实时（已发布且已使用）的段。如果设置为 `REALTIME`，结果中还会包含来自实时任务的数据。|  `REALTIME` |
| `removeNullBytes` |MSQ 引擎无法处理字符串中的空字节（null byte），如果在源数据中遇到空字节，会抛出 `InvalidNullByteFault`。如果该参数设置为 true，MSQ 引擎在读取数据时会移除字符串字段中的空字节。 | `false` |
|`maxConcurrentStages`|一个查询中可以同时运行的阶段数。数值越大，越有可能改善流水线执行，但每个阶段可用的内存会减少。|2|
|`maxNonLeafWorkers`|叶子阶段之后的各阶段使用的 worker 数量。| 1（scatter-gather 方式）|
| `sqlJoinAlgorithm` | JOIN 使用的算法。使用 `broadcast`（默认）表示广播哈希连接，使用 `sortMerge` 表示排序合并连接。会影响查询中的所有 JOIN 操作。这只是给 MSQ 引擎的提示，查询中的实际连接可能以与指定方式不同的方式执行。更多信息参见[连接](../multi-stage-query/reference.md#joins)。 | `broadcast` |
|`targetPartitionsPerWorker`|Druid 为每个 worker 生成的分区数。该数值决定了整个查询过程中能维持多大的并行度。|1|


  ## 已知问题与限制

- Dart 不会执行以下操作：
  - 校验 `druid.msq.dart.controller.concurrentQueries` 是否设置得当。如果设置得过高，查询可能会因相互等待而卡住。
  - 使用查询缓存。
  - 执行查询优先级划分或分道（laning）。
- TopN 查询始终是精确的，不支持近似 TopN 查询（`useApproximateTopN`）。
- Dart 不支持 [Avatica JDBC 驱动](sql-jdbc-avatica.md)。通过 Avatica 连接传递 `engine` 上下文参数时，Druid 会忽略它。请改用 [Druid JDBC 驱动](sql-jdbc.md)。
- MSQ 引擎的实时扫描无法可靠地读取复杂类型。例如，当你的实时数据中包含 HLL Sketch 时就可能出现这种情况，Dart 会返回 `NullPointerException`。更多信息参见 [#18340](https://github.com/apache/druid/issues/18340)。
- `NilStageOutputReader` 有时会导致 `NoClassDefFoundError`。更多信息参见 [#18336](https://github.com/apache/druid/pull/18336)。
- 不支持对实时数据进行广播连接。如果连接的左表包含实时数据并且你使用的是广播连接，则必须将 `sqlJoinAlgorithm` 设置为 `sortMerge`。
