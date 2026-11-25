---
title: "数据 rollup"
sidebar_label: "Rollup"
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

# 数据 rollup

Druid 可以在摄取时对数据进行 rollup，以减少需要存储在磁盘上的原始数据量。rollup 是一种汇总或预聚合形式。对数据进行 rollup 可以大幅减小需要存储的数据量，并可能将行数减少几个数量级。作为 rollup 带来高效率的代价，你将无法查询单个事件。

在摄取时，你可以通过 [`granularitySpec`](./ingestion-spec.md#granularityspec) 中的 `rollup` 设置来控制 rollup。rollup 默认启用。这意味着，经过[基于 `queryGranularity` 的截断](./ingestion-spec.md#granularityspec)之后，[维度](./schema-model.md#dimensions)值和[时间戳](./schema-model.md#primary-timestamp)值都相同的行会被 Druid 合并为一行。

禁用 rollup 时，Druid 会按原样加载每一行，不进行任何形式的预聚合。这种模式类似于不支持 rollup 功能的数据库。如果希望 Druid 按原样存储每条记录、不进行任何 rollup 汇总，请将 `rollup` 设置为 `false`。

在创建表数据源时，如果同时满足以下两个条件，请使用 rollup：

- 你希望获得最佳性能，或者存储空间受到严格限制。
- 你不需要[高基数维度](schema-design.md#sketches-for-high-cardinality-columns)的原始值。

反之，如果满足以下任一条件，请禁用 rollup：

- 你需要获取单行的结果。
- 你需要对*任意*列执行 `GROUP BY` 或 `WHERE` 查询。

如果不同用例的需求相互冲突，可以创建多张表，每张表使用不同的 rollup 配置。

## 最大化 rollup 比率 {#maximizing-rollup-ratio}

要衡量数据源的 rollup 比率，可以将 Druid 中的行数（`COUNT`）与摄取的事件数进行比较。例如，运行如下 [Druid SQL](../querying/sql.md) 查询，其中“num_rows”是在摄取时生成的 `count` 类型指标：

```sql
SELECT SUM("num_rows") / (COUNT(*) * 1.0) FROM datasource
```

结果越高，从 rollup 中获得的收益就越大。有关启用 rollup 时计数如何工作的更多详情，请参阅[统计摄取的事件数](schema-design.md#counting-the-number-of-ingested-events)。

最大化 rollup 的技巧：

- 在设计 schema 时使用更少的维度和基数更低的维度，以获得更高的 rollup 比率。
- 使用 [sketch](schema-design.md#sketches-for-high-cardinality-columns) 来避免存储会降低 rollup 比率的高基数维度。
- 在摄取时调整 `queryGranularity`，以增加 Druid 中多行具有相同时间戳的可能性。例如，使用 5 分钟的查询粒度（`PT5M`）而不是 1 分钟（`PT1M`）。
- 你还可以选择将同一份数据加载到多个 Druid 数据源中。例如：
  - 创建一个“完整”数据源，禁用 rollup，或者启用 rollup 但 rollup 比率很低。
  - 再创建一个“精简”数据源，使用更少的维度和更高的 rollup 比率。
     当查询只涉及“精简”维度集合中的维度时，使用第二个数据源来缩短查询时间。由于精简数据源通常要小得多，这种方法往往只会略微增加存储占用。
- 如果使用的是不保证完美 rollup 的[尽力而为 rollup](#perfect-rollup-vs-best-effort-rollup) 摄取配置，可以尝试以下方法之一：
  - 切换到保证完美 rollup 的选项。
  - 在初次摄取之后，在后台对数据进行[重新索引](../data-management/update.md#reindex)或[压缩](../data-management/compaction.md)。

## 完美 rollup 与尽力而为 rollup {#perfect-rollup-vs-best-effort-rollup}

根据摄取方式的不同，Druid 提供以下 rollup 选项：

- 保证“完美 rollup”（_perfect rollup_）：Druid 在摄取时对输入数据进行完美聚合。
- “尽力而为 rollup”（_best-effort rollup_）：Druid 可能无法对输入数据进行完美聚合。因此，多个段中可能包含时间戳和维度值都相同的行。

一般来说，提供尽力而为 rollup 的摄取方式出于以下原因之一而采用这种方式：

- 该摄取方式以并行方式进行摄取，没有完美 rollup 所需的 shuffle 步骤。
- 该摄取方式使用“增量发布”（_incremental publishing_），即在接收到某个时间块的全部数据之前就完成并发布段。
在这两种情况下，理论上可以 rollup 在一起的记录可能最终会落在不同的段中。所有类型的流式摄取都以这种模式运行。

保证完美 rollup 的摄取方式会在数据摄取之前增加一个预处理步骤，用于确定时间间隔和分区。该预处理步骤会扫描整个输入数据集。虽然这一步会增加摄取所需的时间，但它提供了完美 rollup 所必需的信息。

下表展示了每种方式如何处理 rollup：

|方式|工作原理|
|------|------------|
|[原生批量](native-batch.md)|`index_parallel` 和 `index` 类型可以是完美 rollup，也可以是尽力而为 rollup，具体取决于配置。|
|[基于 SQL 的批量摄取](../multi-stage-query/index.md)|始终为完美 rollup。|
|[Kafka 索引服务](../ingestion/kafka-ingestion.md)|始终为尽力而为 rollup。|
|[Kinesis 索引服务](../ingestion/kinesis-ingestion.md)|始终为尽力而为 rollup。|

## 了解更多 {#learn-more}

更多信息请参阅以下主题：

- [rollup 教程](../tutorials/tutorial-rollup.md)：通过示例演示如何配置 rollup，以及该功能如何改变你的数据。
