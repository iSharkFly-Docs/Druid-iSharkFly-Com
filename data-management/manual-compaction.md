---
title: "手动压缩"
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

# 手动压缩

在 Apache&circledR; Druid 中，压缩（compaction）是一种特殊的摄取任务，它从 Druid 数据源读取数据，再写回同一个数据源。常见的用途是在摄取之后[优化段的大小](../operations/segment-optimization.md)，以提升查询性能。

你可以执行手动压缩，即针对某个特定的时间间隔提交一次性的压缩任务。一般来说，如果你使用了[自动压缩](./automatic-compaction.md)，就不需要这样做；对于大多数工作负载，我们推荐使用自动压缩。

## 设置手动压缩 {#setting-up-manual-compaction}

 压缩任务会按照以下语法，合并指定时间间隔内的所有段：

```json
{
    "type": "compact",
    "id": <task_id>,
    "dataSource": <task_datasource>,
    "ioConfig": <IO config>,
    "dimensionsSpec": <custom dimensionsSpec>,
    "transformSpec": <custom transformSpec>,
    "metricsSpec": <custom metricsSpec>,
    "tuningConfig": <parallel indexing task tuningConfig>,
    "granularitySpec": <compaction task granularitySpec>,
    "context": <task context>
}
```

|属性|描述|是否必需|
|-----|-----------|--------|
|`type`|任务类型。将值设置为 `compact`。|是|
|`id`|任务 ID|否|
|`dataSource`|要压缩的数据源名称|是|
|`ioConfig`|压缩任务的 I/O 配置。详情请参阅[压缩 I/O 配置](#compaction-io-configuration)。|是|
|`dimensionsSpec`|设置后，压缩任务会使用指定的 `dimensionsSpec`，而不是根据现有段生成。详情请参阅[压缩 dimensionsSpec](#compaction-dimensions-spec)。|否|
|`transformSpec`|设置后，压缩任务会使用指定的 `transformSpec`，而不是使用 `null`。详情请参阅[压缩 transformSpec](#compaction-transform-spec)。|否|
|`metricsSpec`|设置后，压缩任务会使用指定的 `metricsSpec`，而不是根据现有段生成。|否|
|`segmentGranularity`|已弃用。请使用 `granularitySpec`。|否|
|`tuningConfig`|用于并行索引的[调优配置](../ingestion/native-batch.md#tuningconfig)。压缩任务不支持 `awaitSegmentAvailabilityTimeoutMillis`，请将该参数保留为默认值 0。|否|
|`granularitySpec`|设置后，压缩任务会使用指定的 `granularitySpec`，而不是根据现有段生成。详情请参阅[压缩 `granularitySpec`](#compaction-granularity-spec)。|否|
|`context`|[任务上下文](../ingestion/tasks.md#context-parameters)|否|

:::info
 注意：请优先使用 `granularitySpec` 而不是 `segmentGranularity`，并且两者只设置其一。如果在同一个压缩规范中为二者指定了不同的值，任务会失败。
:::

要控制每个时间块生成的段数量，可以设置 [`maxRowsPerSegment`](../ingestion/native-batch.md#partitionsspec) 或 [`numShards`](../ingestion/native-batch.md#tuningconfig)。

:::info
 你可以并行运行多个压缩任务。例如，如果要压缩一整年的数据，不必只为整年运行一个任务，而是可以运行 12 个压缩任务，每个任务的时间间隔为一个月。
:::

压缩任务在内部会生成一个 `index` 或 `index_parallel` 任务规范，并使用一些固定参数来执行压缩工作。例如，它的 `inputSource` 始终是 [`druid` 输入源](../ingestion/input-sources.md)，而 `dimensionsSpec` 和 `metricsSpec` 默认包含输入段的所有维度和指标。

压缩任务通常会在启动任何子任务之前先获取所有[相关的段](#compaction-io-configuration)，*除非*以下属性都被设置为非 null 值。强烈建议将它们设置为非 null 值，以最大化 `compact` 任务的性能并尽量减少磁盘占用：

- [`granularitySpec`](#compaction-granularity-spec)，其中 `segmentGranularity`、`queryGranularity` 和 `rollup` 均为非 null 值
- [`dimensionsSpec`](#compaction-dimensions-spec)
- `metricsSpec`

在以下任一情况下，压缩任务会直接退出而不做任何操作，并返回失败状态码：

- 你指定的时间间隔内没有已加载的数据段。
- 你指定的时间间隔为空。

请注意，如果输入段之间的元数据不同，那么输入段与压缩后生成的段之间的元数据也可能不同。不过，如果所有输入段的元数据都相同，那么生成的输出段也会具有相同的元数据。


## 手动压缩任务示例 {#manual-compaction-task-example}

以下 JSON 展示了一个压缩任务，它会压缩时间间隔 `2020-01-01/2021-01-01` 内的*所有段*并创建新的段：

```json
{
  "type": "compact",
  "dataSource": "wikipedia",
  "ioConfig": {
    "type": "compact",
    "inputSpec": {
      "type": "interval",
      "interval": "2020-01-01/2021-01-01"
    }
  },
  "granularitySpec": {
    "segmentGranularity": "day",
    "queryGranularity": "hour"
  }
}
```

`granularitySpec` 是可选字段。
如果不指定 `granularitySpec`，压缩完成后 Druid 会保留原有的段粒度和查询粒度。

## 压缩 I/O 配置 {#compaction-i-o-configuration}

压缩任务的 `ioConfig` 需要按如下方式指定 `inputSpec`：

|属性|描述|默认值|是否必需|
|-----|-----------|-------|--------|
|`type`|任务类型。将值设置为 `compact`。|无|是|
|`inputSpec`|目标 [interval](#interval-inputspec) 或 [minor](#minor-inputspec) 的规范。|无|是|
|`dropExisting`|如果为 `true`，任务会替换 `interval` 类型 `inputSpec` 中 `interval` 所完全包含的所有现有段。如果压缩失败，Druid 不会更改任何现有段。<br />**警告**：`ioConfig` 中的 `dropExisting` 是一项 beta 功能。|false|否|
|`allowNonAlignedInterval`|如果为 `true`，任务允许显式指定的 [`segmentGranularity`](#compaction-granularity-spec) 与所提供的 [interval](#interval-inputspec) 或 [minor](#minor-inputspec) 不对齐。仅当显式提供了 [`segmentGranularity`](#compaction-granularity-spec) 时才会使用该参数。<br /><br />提供该参数是为了向后兼容。在大多数场景下不应设置它，因为它可能导致数据被意外覆盖。该参数可能会在未来的版本中移除。|false|否|

压缩任务有两种 `inputSpec`：

### Interval `inputSpec` {#interval-inputspec}

|属性|描述|是否必需|
|-----|-----------|--------|
|`type`|任务类型。将值设置为 `interval` 以触发 major 压缩。|是|
|`interval`|要压缩的时间间隔。|是|

### Minor `inputSpec` {#minor-inputspec}

|属性|描述|是否必需|
|-----|-----------|--------|
|`type`|任务类型。将值设置为 `minor` 以触发 minor 压缩。|是|
|`interval`|要压缩的时间间隔。|是|
|`segments`|段描述符列表。|是|

所需的段描述符字段可以从 Web 控制台的 "Segments" 部分获取。

|属性|描述|是否必需|
|-----|-----------|--------|
|`itvl`|要压缩的段的时间间隔。|是|
|`ver`|段的版本。|是|
|`part`|段的分区编号。|是|

#### minor inputSpec 示例 {#example-minor-inputspec}

```json
{
  "type": "minor",
  "interval": "2020-01-01T00:00:00.000Z/2020-01-01T01:00:00.000Z",
  "segments": [
    {
      "itvl": "2020-01-01T00:00:00.000Z/2020-01-01T01:00:00.000Z",
      "ver": "2020-01-01T00:07:18.186Z",
      "part": 0
    },
    {
      "itvl": "2020-01-01T00:00:00.000Z/2020-01-01T01:00:00.000Z",
      "ver": "2020-01-01T00:07:18.186Z",
      "part": 1
    }
  ]
}
```

使用 minor `inputSpec` 时，任务只会压缩指定的段。同一时间间隔内未在规范中列出的段会被原地升级，而不会被压缩。这样就可以只压缩一部分段，同时保留其他段。

触发 minor 压缩有以下要求：
- 在任务上下文中设置 `useConcurrentLocks: true`。minor 压缩会在整个时间间隔上使用 REPLACE 锁。
- 在 ioConfig 中设置 `dropExisting: true`。

### Segment `inputSpec` {#segment-inputspec}

该规范已弃用，不再提供文档。请改用 `interval` 或 `minor` 规范。

## 压缩 dimensions spec {#compaction-dimensions-spec}

|属性|描述|是否必需|
|-----|-----------|--------|
|`dimensions`| 维度名称或对象的列表。同一列不能同时出现在 `dimensions` 和 `dimensionExclusions` 中。默认为 `null`，即保留原有维度。|否|
|`dimensionExclusions`| 要从压缩中排除的维度名称。这里只支持名称，不支持对象。仅当维度列表为 null 或为空时才使用此列表，否则会被忽略。默认为 `[]`。|否|

## 压缩 transform spec {#compaction-transform-spec}

|属性|描述|是否必需|
|-----|-----------|--------|
|`filter`| `filter` 会在压缩过程中有条件地过滤输入行，只有通过过滤器的行才会包含在压缩后的段中。可以使用 Druid 的任何标准[查询过滤器](../querying/filters.md)。默认为 'null'，即不过滤任何行。|否|

## 压缩 granularity spec {#compaction-granularity-spec}

|属性|描述|是否必需|
|-----|-----------|--------|
|`segmentGranularity`|段粒度的时间分块周期。默认为 'null'，即保留原有的段粒度。接受所有[查询粒度](../querying/granularities.md)取值。|否|
|`queryGranularity`|每个段内时间戳存储的精度。默认为 'null'，即保留原有的查询粒度。接受所有[查询粒度](../querying/granularities.md)取值。|否|
|`rollup`|启用压缩时的 rollup。要保留原有设置，请保持默认值。要启用压缩时的 rollup，请将值设置为 `true`。数据一旦经过 rollup，就无法再恢复单条记录。|否|

## 了解更多 {#learn-more}

更多信息请参阅以下主题：
* [压缩](compaction.md)：压缩概述，以及如何在 Druid 中设置手动压缩。
* [段优化](../operations/segment-optimization.md)：关于评估和优化 Druid 段大小的指南。
* [Coordinator 进程](../design/coordinator.md#automatic-compaction)：Coordinator 如何规划压缩任务的详细说明。
