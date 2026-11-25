---
title: "分区"
sidebar_label: "分区"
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

# 分区

你可以在 Druid 数据源内部对段进行分区和排序，以减小数据体积并提升性能。

分区的一种方式是将数据加载到不同的数据源中。这是一种完全可行的方法，只要数据源的数量不会导致每个数据源的额外开销过大，效果就非常好。

本文介绍如何在单个数据源内设置分区，不涉及如何使用多个数据源。有关将数据拆分到不同数据源以及可能涉及的运维考量的更多信息，请参阅[多租户注意事项](../querying/multitenancy.md)。

## 时间块分区 {#time-chunk-partitioning}

Druid 始终按时间将数据源划分为若干“时间块”（_time chunk_）。每个时间块包含一个或多个段。对于所有摄取方式，这种分区都基于摄取规范 `dataSchema` 对象中的 `segmentGranularity` 参数进行。

按时间分区之所以重要，有以下两个原因：

1. 按 `__time`（SQL）或 `intervals`（原生查询）过滤的查询可以利用时间分区来裁剪需要考虑的段集合。
2. 某些数据管理操作（例如覆盖和压缩现有数据）会在时间分区上获取排他写锁。
3. 每个段文件都完整地包含在一个时间分区内。分区粒度过细可能会产生大量
   小段，从而导致性能下降。

兼顾上述因素时，最常见的选择是 `hour` 和 `day`。对于流式摄取，`hour` 尤其
常用，因为它可以让压缩以更短的时间延迟紧跟在摄取之后进行。

下表介绍如何配置时间块分区。

|方式|配置|
|------|------------|
|[SQL](../multi-stage-query/index.md)|[`PARTITIONED BY`](../multi-stage-query/concepts.md#partitioning-by-time)|
|[Kafka](../ingestion/kafka-ingestion.md) 或 [Kinesis](../ingestion/kinesis-ingestion.md)|[`granularitySpec`](ingestion-spec.md#granularityspec) 中的 `segmentGranularity`|
|[原生批量](native-batch.md)|[`granularitySpec`](ingestion-spec.md#granularityspec) 中的 `segmentGranularity`|

## 二级分区 {#secondary-partitioning}

Druid 会进一步将每个时间块划分为不可变的段。在某个维度上进行二级分区可以改善数据局部性。也就是说，该维度值相同的行会存储在一起，从而缩短访问时间。

为了获得最佳性能和最小的总体存储占用，请按一个“自然”维度对数据进行分区，这个维度应当是经常用作过滤条件的维度，
或者能让数据在一定程度上对齐的维度。这样的分区可以使压缩率和查询性能
成倍提升。

下表介绍如何配置二级分区。

|方式|配置|
|------|------------|
|[SQL](../multi-stage-query/index.md)|[`CLUSTERED BY`](../multi-stage-query/concepts.md#clustering)|
|[Kafka](../ingestion/kafka-ingestion.md) 或 [Kinesis](../ingestion/kinesis-ingestion.md)|上游的分区方式决定了 Druid 如何对数据源分区。在初次摄取之后，你还可以使用 [`REPLACE`](../multi-stage-query/concepts.md#overwrite-data-with-replace)（配合 `CLUSTERED BY`）或[压缩](../data-management/compaction.md)来更改聚簇方式。|
|[原生批量](native-batch.md)|`tuningConfig` 中的 [`partitionsSpec`](native-batch.md#partitionsspec)|

## 排序 {#sorting}

每个段在内部都是有序的，以提升压缩率和数据局部性。

分区和排序可以很好地配合使用。如果确实有一个“自然”的分区维度，可以考虑同时把它放在
排序顺序的第一位。这样，Druid 会在每个段内按该列对行进行排序。与只使用分区相比，这种排序配置
通常能更大幅度地提升压缩率和性能。

下表介绍如何配置排序。

|方式|配置|
|------|------------|
|[SQL](../multi-stage-query/index.md)|使用 [`CLUSTERED BY`](../multi-stage-query/concepts.md#clustering) 中的字段顺序，或查询上下文中的 [`segmentSortOrder`](../multi-stage-query/reference.md#context-parameters)|
|[Kafka](../ingestion/kafka-ingestion.md) 或 [Kinesis](../ingestion/kinesis-ingestion.md)|使用 [`dimensionsSpec`](ingestion-spec.md#dimensionsspec) 中的字段顺序|
|[原生批量](native-batch.md)|使用 [`dimensionsSpec`](ingestion-spec.md#dimensionsspec) 中的字段顺序|

:::info
在段内，Druid 会隐式地先按 `__time` 对行排序，然后才按 `dimensions` 或 `CLUSTERED BY` 中的字段排序，除非
你在[查询上下文](../multi-stage-query/reference.md#context-parameters)（SQL）或
[`dimensionsSpec`](ingestion-spec.md#dimensionsspec)（其他摄取方式）中将
`forceSegmentSortByTime` 设置为 `false`。

将 `forceSegmentSortByTime` 设置为 `false` 是一项实验性功能。排序顺序不以 `__time` 开头的段
只能被 Druid 31 或更高版本读取。此外，目前这类段还不支持某些查询，
包括：

- `granularity` 不是 `all` 的原生查询。
- 按时间升序或降序排列的原生 `scan` 查询。
- 会被规划为不受支持的原生查询的 SQL 查询。
:::

## 了解更多 {#learn-more}

更多信息请参阅以下主题：

* [`partitionsSpec`](native-batch.md#partitionsspec)：详细介绍原生批量摄取中的分区。
* [重新索引](../data-management/update.md#reindex)和[压缩](../data-management/compaction.md)：介绍如何对 Druid 中的现有数据重新分区。
