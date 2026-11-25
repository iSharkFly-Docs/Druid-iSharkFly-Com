---
title: "基于 JSON 的批量简单任务索引"
sidebar_label: "基于 JSON 的批量（简单）"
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

# 基于 JSON 的批量简单任务索引

:::info
 本页介绍使用[摄取规范](ingestion-spec.md)进行的原生批量摄取。请参阅[摄取
 方法](../ingestion/index.md#batch)表格，确定哪种摄取方法适合你。
:::

简单任务（[任务类型](tasks.md)为 `index`）在索引服务中以单个任务的形式单线程执行。如需可并行、可扩展的方案，请考虑使用 [`index_parallel` 任务](./native-batch.md)或[基于 SQL 的批量摄取](../multi-stage-query/index.md)。

## 简单任务示例 {#simple-task-example}

下面是一个示例任务：

```json
{
  "type" : "index",
  "spec" : {
    "dataSchema" : {
      "dataSource" : "wikipedia",
      "timestampSpec" : {
        "column" : "timestamp",
        "format" : "auto"
      },
      "dimensionsSpec" : {
        "dimensions": ["country", "page","language","user","unpatrolled","newPage","robot","anonymous","namespace","continent","region","city"],
        "dimensionExclusions" : []
      },
      "metricsSpec" : [
        {
          "type" : "count",
          "name" : "count"
        },
        {
          "type" : "doubleSum",
          "name" : "added",
          "fieldName" : "added"
        },
        {
          "type" : "doubleSum",
          "name" : "deleted",
          "fieldName" : "deleted"
        },
        {
          "type" : "doubleSum",
          "name" : "delta",
          "fieldName" : "delta"
        }
      ],
      "granularitySpec" : {
        "type" : "uniform",
        "segmentGranularity" : "DAY",
        "queryGranularity" : "NONE",
        "intervals" : [ "2013-08-31/2013-09-01" ]
      }
    },
    "ioConfig" : {
      "type" : "index",
      "inputSource" : {
        "type" : "local",
        "baseDir" : "examples/indexing/",
        "filter" : "wikipedia_data.json"
       },
       "inputFormat": {
         "type": "json"
       }
    },
    "tuningConfig" : {
      "type" : "index",
      "partitionsSpec": {
        "type": "hashed",
        "partitionDimensions": ["country"],
        "targetRowsPerSegment": 5000000
      }
    }
  }
}
```

## 简单任务配置 {#simple-task-configuration}

|属性|描述|是否必需|
|--------|-----------|---------|
|type|任务类型，应始终为 `index`。|是|
|id|任务 ID。如果未显式指定，Druid 会使用任务类型、数据源名称、时间间隔和日期时间戳生成任务 ID。 |否|
|spec|摄取规范，包括[数据 schema](#dataschema)、[IO 配置](#ioconfig)和[调优配置](#tuningconfig)。|是|
|context|用于指定各种任务配置参数的上下文。更多详情请参阅[任务上下文参数](tasks.md#context-parameters)。|否|

### `dataSchema` {#dataschema}

该字段为必填项。

详情请参阅摄取文档中的 [`dataSchema`](./ingestion-spec.md#dataschema) 一节。

如果没有在 dataSchema 的 granularitySpec 中显式指定 `intervals`，本地索引任务（Local Index Task）在启动时会额外遍历一遍数据，
以确定需要锁定的范围。如果显式指定了 `intervals`，则落在指定间隔之外的行都会被丢弃。如果你知道数据的时间
范围，我们建议显式设置 `intervals`，这样任务可以跳过额外的遍历；而且当存在时间戳异常的零散数据时，也不会意外替换该范围之外的
数据。

### `ioConfig` {#ioconfig}

|属性|描述|默认值|是否必需|
|--------|-----------|-------|---------|
|type|任务类型，应始终为 "index"。|无|是|
|inputFormat|用于指定如何解析输入数据的 [`inputFormat`](./data-formats.md#input-format)。|无|是|
|appendToExisting|将段创建为最新版本的额外分片，实际效果是追加到段集合中，而不是替换它。这意味着无论数据源原来采用何种分区方案，你都可以向其追加新段。追加的段必须使用 `dynamic` 分区类型。如果指定了其他分区类型，任务会报错失败。|false|否|
|dropExisting|如果该设置为 `false`，摄取照常进行。将其设置为 `true` 并将 `appendToExisting` 设置为 `false`，即可实现下文所述的真正“替换”功能。如果该值为 `true`、`appendToExisting` 为 `false`，并且 `granularitySpec` 中至少包含一个 `interval`，摄取任务会为有输入数据的时间块间隔创建常规段，并为其他所有没有数据的时间块创建 `tombstones`（墓碑段）。任务在发布新段时，会将数据段和 tombstone 段一起发布。数据段和 tombstone 共同作用的结果是完全遵循“替换”语义：`granularitySpec` 间隔内包含的输入数据会替换这些间隔内的所有已有数据，即使某些时间块因没有关联的输入数据而为空也是如此。在极端情况下，如果落在 `granularitySpec` 间隔内的输入数据集为空，则该间隔内的所有已有数据都会被替换为空数据集（即什么都没有——所有已有数据都会被 `tombstones` 覆盖）。如果摄取失败，不会发布任何段和 tombstone。以下两种组合不受支持，会导致摄取报错失败：`dropExisting` 为 `true` 但 `granularitySpec` 中未指定 `interval`；或者 `appendToExisting` 为 true 且 `dropExisting` 为 `true`。警告：该功能仍处于 beta 阶段，尽管我们尚未发现任何 bug，但请谨慎使用。|false|否|

### `tuningConfig` {#tuningconfig}

tuningConfig 是可选的，如果未指定 tuningConfig，将使用默认参数。详情见下文。

|属性|描述|默认值|是否必需|
|--------|-----------|-------|---------|
|type|任务类型，应始终为 "index"。|无|是|
|maxRowsInMemory|用于决定何时执行中间持久化（persist）到磁盘。通常用户不需要设置此项，但视数据特性而定，如果行的字节数较小，用户可能不希望在内存中存储一百万行，此时应设置该值。|1000000|否|
|maxBytesInMemory|用于决定何时执行中间持久化到磁盘。通常该值由内部计算，用户不需要设置。该值表示在持久化之前在堆内存中聚合的字节数。它基于对内存使用量的粗略估计，而不是实际使用量。索引时的最大堆内存使用量为 maxBytesInMemory * (2 + maxPendingPersists)。注意，`maxBytesInMemory` 还包括中间持久化所产生的产物占用的堆内存。这意味着每次持久化后，到下一次持久化之前可用的 `maxBytesInMemory` 额度会减少；当所有中间持久化产物的字节数总和超过 `maxBytesInMemory` 时，任务会失败。|JVM 最大内存的 1/6|否|
|maxTotalRows|已弃用，请改用 `partitionsSpec`。等待推送的段中的总行数，用于决定何时执行中间推送。|20000000|否|
|numShards|已弃用，请改用 `partitionsSpec`。直接指定要创建的分片数量。如果指定了该值，并且在 `granularitySpec` 中指定了 `intervals`，索引任务可以跳过为确定间隔/分区而对数据进行的遍历。|null|否|
|partitionDimensions|已弃用，请改用 `partitionsSpec`。用于分区的维度。留空则选择所有维度。仅在 `forceGuaranteedRollup` = true 时使用，否则会被忽略。|null|否|
|partitionsSpec|定义如何对每个 timeChunk 中的数据进行分区，参见 [PartitionsSpec](#partitionsspec)|`forceGuaranteedRollup` = false 时为 `dynamic`，`forceGuaranteedRollup` = true 时为 `hashed`|否|
|indexSpec|定义在索引时使用的段存储格式选项，参见 [IndexSpec](ingestion-spec.md#indexspec)|null|否|
|indexSpecForIntermediatePersists|定义在索引时用于中间持久化临时段的段存储格式选项。可以用它禁用中间段上的维度/指标压缩，以减少最终合并所需的内存。但是，禁用中间段的压缩可能会增加这些段在合并为最终发布段之前被使用时的页缓存占用。可选值参见 [IndexSpec](ingestion-spec.md#indexspec)。|与 indexSpec 相同|否|
|maxPendingPersists|可以挂起但尚未开始的持久化的最大数量。如果新的中间持久化会超出此限制，摄取将阻塞，直到当前正在运行的持久化完成。索引时的最大堆内存使用量与 maxRowsInMemory * (2 + maxPendingPersists) 成正比。|0（表示可以有一个持久化与摄取并发运行，且不能有持久化排队）|否|
|forceGuaranteedRollup|强制保证[完美 rollup](rollup.md)。完美 rollup 可以优化生成段的总大小和查询时间，但会增加索引时间。如果设置为 true，索引任务会读取整个输入数据两次：一次用于找出每个时间块的最佳分区数，一次用于生成段。注意，生成的段将采用哈希分区。该标志不能与 IOConfig 的 `appendToExisting` 一起使用。更多详情请参阅下文的 __段推送模式__ 一节。|false|否|
|reportParseExceptions|已弃用。如果为 true，解析过程中遇到的异常会被抛出并中止摄取；如果为 false，将跳过无法解析的行和字段。将 `reportParseExceptions` 设置为 true 会覆盖 `maxParseExceptions` 和 `maxSavedParseExceptions` 的现有配置，即将 `maxParseExceptions` 设为 0，并将 `maxSavedParseExceptions` 限制为不超过 1。|false|否|
|pushTimeout|推送段的等待时间（毫秒）。必须 >= 0，其中 0 表示永久等待。|0|否|
|segmentWriteOutMediumFactory|创建段时使用的段写出介质。参见 [SegmentWriteOutMediumFactory](native-batch.md#segmentwriteoutmediumfactory)。|未指定，此时使用 `druid.peon.defaultSegmentWriteOutMediumFactory.type` 的值|否|
|logParseExceptions|如果为 true，发生解析异常时会记录一条错误消息，其中包含出错行的相关信息。|false|否|
|maxParseExceptions|任务中止摄取并失败之前允许出现的最大解析异常数。如果设置了 `reportParseExceptions`，则此项会被覆盖。|无限制|否|
|maxSavedParseExceptions|发生解析异常时，Druid 可以记录最近的若干个解析异常。"maxSavedParseExceptions" 限制保存的异常实例数量。这些保存的异常会在任务结束后通过[任务完成报告](tasks.md#task-reports)提供。如果设置了 `reportParseExceptions`，则此项会被覆盖。|0|否|

### `partitionsSpec` {#partitionsspec}

PartitionsSpec 用于描述二级分区方法。
你应根据所需的 [rollup 模式](rollup.md)使用不同的 partitionsSpec。
对于完美 rollup，应使用 `hashed`。

|属性|描述|默认值|是否必需|
|--------|-----------|-------|---------|
|type|应始终为 `hashed`|无|是|
|maxRowsPerSegment|用于分片，决定每个段中包含多少行。|5000000|否|
|numShards|直接指定要创建的分片数量。如果指定了该值，并且在 `granularitySpec` 中指定了 `intervals`，索引任务可以跳过为确定间隔/分区而对数据进行的遍历。如果设置了 `maxRowsPerSegment`，则不能指定 `numShards`。|null|否|
|partitionDimensions|用于分区的维度。留空则选择所有维度。|null|否|
|partitionFunction|用于计算分区维度哈希值的函数。参见[哈希分区函数](./native-batch.md#hash-partition-function)|`murmur3_32_abs`|否|

对于尽力而为（best-effort）rollup，应使用 `dynamic`。

|属性|描述|默认值|是否必需|
|--------|-----------|-------|---------|
|type|应始终为 `dynamic`|无|是|
|maxRowsPerSegment|用于分片，决定每个段中包含多少行。|5000000|否|
|maxTotalRows|等待推送的段中的总行数。|20000000|否|

## 段推送模式 {#segment-pushing-modes}

使用简单任务索引摄取数据时，Druid 会根据输入数据创建段并推送这些段。在段推送方面，
简单任务索引根据你所使用的 [rollup](./rollup.md) 类型支持以下段推送模式：

- 批量推送模式：用于完美 rollup。Druid 会在索引任务的最后才推送所有段。在此之前，Druid 会将已创建的段存储在运行索引任务的服务的内存和本地存储中。如果存储容量有限，此模式可能会引发问题，不建议在生产环境中使用。
要启用批量推送模式，请在 TuningConfig 中设置 `forceGuaranteedRollup`。批量推送不能与 IOConfig 中的 `appendToExisting` 一起使用。
- 增量推送模式：用于尽力而为 rollup。Druid 会在索引任务执行过程中增量地推送段。索引任务会收集数据，并将已创建的段存储在运行该任务的服务的内存和磁盘中，直到收集的总行数超过 `maxTotalRows`。此时，索引任务会立即推送截至目前创建的所有段，清理已推送的段，然后继续摄取剩余数据。
