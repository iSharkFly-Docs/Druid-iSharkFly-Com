---
title: "基于 JSON 的批量摄取"
sidebar_label: "基于 JSON 的批量摄取"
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

# 基于 JSON 的批量摄取

:::info
 本页介绍使用[摄取规范](ingestion-spec.md)进行的基于 JSON 的批量摄取。如需了解使用[多阶段查询（MSQ）任务引擎](../multi-stage-query/index.md)进行的基于 SQL 的批量摄取，请参阅[基于 SQL 的摄取](../multi-stage-query/index.md)。请参阅[摄取方法](../ingestion/index.md#batch)表格，确定哪种摄取方法适合你。
:::

Apache&circledR; Druid 支持以下几种基于 JSON 的批量索引任务：

- 并行任务索引（`index_parallel`），可以并发运行多个索引任务。并行任务非常适合生产环境中的摄取任务。
- 简单任务索引（`index`），一次只运行一个索引任务。简单任务索引适用于开发和测试环境。

本主题介绍 `index_parallel` 摄取规范的配置。

有关批量索引的更多信息，请参阅：

- [批量摄取方法对比表](./index.md#batch)，了解各种批量摄取方法的对比。
- [教程：加载文件](../tutorials/tutorial-batch.md)，了解基于 JSON 的批量摄取教程。
- [输入源](./input-sources.md)，了解可用的输入源。
- [源数据输入格式](./data-formats.md#input-format)，了解可用的输入格式。

## 提交索引任务 {#submit-an-indexing-task}

要运行任意一种基于 JSON 的批量索引任务，你可以：

- 在 Web 控制台中使用 **Load Data** 界面定义并提交摄取规范。
- 参考批量索引的[示例](#parallel-indexing-example)和参考主题，用 JSON 定义摄取规范，然后将该摄取规范 POST 到 Overlord 服务的 [Tasks API 端点](../api-reference/tasks-api.md) `/druid/indexer/v1/task`。

## 并行任务索引 {#parallel-task-indexing}

并行任务类型 `index_parallel` 是一种用于多线程批量索引的任务。

`index_parallel` 任务是一个 supervisor 任务，负责协调
整个索引过程。supervisor 任务会拆分输入数据，并创建 worker 任务来处理各个数据部分。

Druid 将 worker 任务提交给 Overlord。Overlord 负责在 Middle Manager 或 Indexer 上调度和运行这些 worker。worker 任务成功处理分配给它的输入部分后，会将生成的段列表报告给 supervisor 任务。

supervisor 任务会定期检查 worker 任务的状态。如果某个任务失败，supervisor 会重试该任务，直到重试次数达到配置的上限。如果所有 worker 任务都成功，它会一次性发布所报告的段，并完成摄取。

并行任务的具体行为因 `partitionsSpec` 而异。更多详情请参阅 [`partitionsSpec`](#partitionsspec)。

并行任务需要满足以下条件：

- `ioConfig` 中使用可拆分的 [`inputSource`](#splittable-input-sources)。支持的可拆分输入格式列表请参阅[可拆分输入源](#splittable-input-sources)。
- `tuningConfig` 中的 `maxNumConcurrentSubTasks` 大于 1。否则任务将按顺序运行：`index_parallel` 任务会逐个读取每个输入文件，并自行创建段。

### 支持的压缩格式 {#supported-compression-formats}

基于 JSON 的批量摄取支持以下压缩格式：

- `bz2`
- `gz`
- `xz`
- `zip`
- `sz` (Snappy)
- `zst` (ZSTD)

### 实现注意事项 {#implementation-considerations}

本节介绍实现并行任务摄取时需要考虑的实现细节。

#### 控制 worker 任务的数据量 {#volume-control-for-worker-tasks}

你可以根据并行摄取所处的阶段，使用不同的配置来控制每个 worker 任务处理的输入数据量。
有关分区如何影响任务数据量的详情，请参阅 [`partitionsSpec`](#partitionsspec)。

对于从 `inputSource` 读取数据的任务，可以在 `tuningConfig` 中设置[拆分提示规范](#split-hint-spec)。
对于合并经过 shuffle 的段的任务，可以在 `tuningConfig` 中设置 `totalNumMergeTasks`。

#### 运行中的任务数量 {#number-of-running-tasks}

`tuningConfig` 中的 `maxNumConcurrentSubTasks` 决定了并行运行的并发 worker 任务数量。supervisor 任务会检查当前正在运行的 worker 任务数量，如果少于 `maxNumConcurrentSubTasks`，就会创建更多 worker 任务，而不管可用的任务槽有多少。这可能会影响其他摄取的性能。更多详情请参阅[容量规划](#capacity-planning)一节。

#### 替换或追加数据 {#replacing-or-appending-data}

默认情况下，对于写入的任何段，基于 JSON 的批量摄取都会替换 `granularitySpec` 中各个时间间隔内的所有数据。如果你希望向段中添加数据，请在 `ioConfig` 中设置 `appendToExisting` 标志。基于 JSON 的批量摄取只会替换它实际写入了数据的段中的数据。如果 `granularitySpec` 的时间间隔中有些段没有来自该任务的数据，这些段将保持不变。如果已有的段与 `granularitySpec` 中的时间间隔部分重叠，这些段中位于新规范时间间隔之外的部分仍然可见。

你还可以执行并发追加与替换任务。更多信息请参阅[并发追加与替换](./concurrent-append-replace.md)

#### 使用 tombstone 完全替换已有段 {#fully-replacing-existing-segments-using-tombstones}

如果希望摄取任务替换所有起止时间都在 `granularitySpec` 时间间隔内的已有段，可以在 `ioConfig` 中将 `dropExisting` 标志设置为 true。无论新数据是否覆盖所有已有段，都会如此处理。`dropExisting` 仅在 `appendToExisting` 为 false 且 `granularitySpec` 包含 `interval` 时生效。

以下示例说明何时应在 `ioConfig` 中将 `dropExisting` 属性设置为 true：

假设有一个已有段，其时间间隔为 2020-01-01 到 2021-01-01，`segmentGranularity` 为 `YEAR`。你希望使用更细的 segmentGranularity `MONTH`，用新数据覆盖 2020-01-01 到 2021-01-01 的整个时间间隔。如果替换数据并不是在 2020-01-01 到 2021-01-01 的每个月都有记录，那么即使原来的 `YEAR` 段中的数据已全部包含在替换数据中，Druid 也无法删除该段。在这种情况下，由于你不再需要原来 `segmentGranularity` 为 `YEAR` 的段，可以将 `dropExisting` 设置为 true 来替换它。

假设你要重新摄取或覆盖某个数据源，而新数据中不包含数据源中已有的某些时间间隔。例如，某数据源以 `MONTH` `segmentGranularity` 包含以下数据：

- **一月**：1 条记录  
- **二月**：10 条记录  
- **三月**：10 条记录  

你希望用以下新数据重新摄取并覆盖：

- **一月**：0 条记录  
- **二月**：10 条记录  
- **三月**：9 条记录  

除非将 `dropExisting` 设置为 true，否则使用相同的 `MONTH` `segmentGranularity` 进行覆盖摄取后，结果将是：

- **一月**：1 条记录  
- **二月**：10 条记录  
- **三月**：9 条记录

由于新数据中一月份有 0 条记录，这可能并非你所期望的结果。将 `dropExisting` 设置为 true，即可用 tombstone 替换不再需要的一月份段。

## 并行索引示例 {#parallel-indexing-example}

以下示例展示了并行索引任务的配置。

<details>
<summary>点击查看示例</summary>

```json
{
  "type": "index_parallel",
  "spec": {
    "dataSchema": {
      "dataSource": "wikipedia_parallel_index_test",
      "timestampSpec": {
        "column": "timestamp"
      },
      "dimensionsSpec": {
        "dimensions": [
          "country",
          "page",
          "language",
          "user",
          "unpatrolled",
          "newPage",
          "robot",
          "anonymous",
          "namespace",
          "continent",
          "region",
          "city"
        ]
      },
      "metricsSpec": [
        {
          "type": "count",
          "name": "count"
        },
        {
          "type": "doubleSum",
          "name": "added",
          "fieldName": "added"
        },
        {
          "type": "doubleSum",
          "name": "deleted",
          "fieldName": "deleted"
        },
        {
          "type": "doubleSum",
          "name": "delta",
          "fieldName": "delta"
        }
      ],
      "granularitySpec": {
        "segmentGranularity": "DAY",
        "queryGranularity": "second",
        "intervals": [
          "2013-08-31/2013-09-02"
        ]
      }
    },
    "ioConfig": {
      "type": "index_parallel",
      "inputSource": {
        "type": "local",
        "baseDir": "examples/indexing/",
        "filter": "wikipedia_index_data*"
      },
      "inputFormat": {
        "type": "json"
      }
    },
    "tuningConfig": {
      "type": "index_parallel",
      "partitionsSpec": {
        "type": "single_dim",
        "partitionDimension": "country",
        "targetRowsPerSegment": 5000000
      },
      "maxNumConcurrentSubTasks": 2
    }
  }
}
```

</details>

## 并行索引配置 {#parallel-indexing-configuration}

下表列出了输入规范的主要部分：

|属性|描述|是否必需|
|--------|-----------|--------|
|`type`|任务类型。对于并行任务索引，请将值设置为 `index_parallel`。|是|
|`id`|任务 ID。如果省略，Druid 会使用任务类型、数据源名称、时间间隔和日期时间戳生成任务 ID。|否|
|`spec`|摄取规范，定义了[数据 schema](#dataschema)、[IO 配置](#ioconfig)和[调优配置](#tuningconfig)。|是|
|`context`|用于指定各种任务配置参数的上下文。更多详情请参阅[任务上下文参数](../ingestion/tasks.md#context-parameters)。|否|

### `dataSchema` {#dataschema}

该字段为必填项。总体而言，它定义了 Druid 存储数据的方式：主时间戳列、维度、指标以及各种转换。概述请参阅[摄取规范 DataSchema](../ingestion/ingestion-spec.md#dataschema)。

为并行索引定义 `granularitySpec` 时，如果你知道数据的时间范围，请考虑显式定义 `intervals`。这样一来，锁定失败会更早暴露，而且即使某些行包含意外的时间戳，Druid 也不会意外替换时间间隔范围之外的数据。原因如下：

- 如果显式定义了 `intervals`，基于 JSON 的批量摄取会在启动时锁定所有指定的时间间隔。当多个摄取或索引任务尝试获取同一时间间隔上的锁时，锁定问题会很快显现出来。例如，Kafka 摄取任务尝试获取一个已被锁定的时间间隔上的锁，就会导致该摄取任务失败。此外，如果有行落在指定的时间间隔之外，Druid 会丢弃这些行，从而避免与意外的时间间隔发生冲突。
- 如果没有定义 `intervals`，基于 JSON 的批量摄取会在发现每个时间间隔时才锁定它。在这种情况下，如果该任务与更高优先级的任务重叠，锁冲突问题会在摄取过程的较晚阶段才出现。如果源数据中包含时间戳异常的行，可能会导致意外地锁定某些时间间隔。

### `ioConfig` {#ioconfig}

下表列出了 `ioConfig` 对象的属性：

|属性|描述|默认值|是否必需|
|--------|-----------|-------|---------|
|`type`|任务类型。将值设置为 `index_parallel`。|无|是|
|`inputFormat`|用于指定如何解析输入数据的 [`inputFormat`](./data-formats.md#input-format)。|无|是|
|`appendToExisting`|将段创建为最新版本的额外分片，实际效果是追加到段集合中，而不是替换它。这意味着无论数据源原来采用何种分区方案，你都可以向其追加新段。追加的段必须使用 `dynamic` 分区类型。如果指定了其他分区类型，任务会报错失败。|false|否|
|`dropExisting`|如果该值为 `true`、`appendToExisting` 为 `false`，并且 `granularitySpec` 中包含 `interval`，那么摄取任务在发布新段时，会替换完全包含在指定 `interval` 内的所有已有段。如果摄取失败，Druid 不会更改任何已有段。如果配置有误，即 `appendToExisting` 为 `true` 或 `granularitySpec` 中未指定 `interval`，那么即使 `dropExisting` 为 `true`，Druid 也不会替换任何段。|false|否|

### `tuningConfig` {#tuningconfig}

`tuningConfig` 是可选的。如果未指定 `tuningConfig`，Druid 会使用默认参数。

下表列出了 `tuningConfig` 对象的属性：

|属性|描述|默认值|是否必需|
|--------|-----------|-------|---------|
|`type`|任务类型。将值设置为 `index_parallel`。|无|是|
|`maxRowsInMemory`|决定 Druid 何时执行中间持久化（persist）到磁盘。通常不需要设置此项。视数据特性而定，如果行的字节数较小，例如你可能不希望在内存中存储一百万行，这种情况下请设置该值。|1000000|否|
|`maxBytesInMemory`|用于决定 Druid 何时执行中间持久化到磁盘。通常该值由 Druid 内部计算，你不需要设置。该值表示在持久化之前在堆内存中聚合的字节数。它基于对内存使用量的粗略估计，而不是实际使用量。索引时的最大堆内存使用量为 `maxBytesInMemory * (2 + maxPendingPersists)`。注意，`maxBytesInMemory` 还包括中间持久化所产生的产物占用的堆内存。这意味着每次持久化后，到下一次持久化之前可用的 `maxBytesInMemory` 额度会减少。当所有中间持久化产物的字节数总和超过 `maxBytesInMemory` 时，任务会失败。|JVM 最大内存的 1/6|否|
|`maxColumnsToMerge`|为发布而合并段时，单个阶段内可合并的段数上限。该限制会影响待合并段集合中的列总数。如果超出该限制，段合并将分多个阶段进行。无论如何设置，Druid 每个阶段至少会合并 2 个段。|-1（无限制）|否|
|`maxTotalRows`|已弃用，请改用 `partitionsSpec`。等待推送的段中的总行数，用于决定何时执行中间推送。|20000000|否|
|`numShards`|已弃用，请改用 `partitionsSpec`。在使用 `hashed` 类型的 `partitionsSpec` 时，直接指定要创建的分片数量。如果指定了该值，并且在 `granularitySpec` 中指定了 `intervals`，索引任务可以跳过为确定间隔/分区而对数据进行的遍历。|null|否|
|`splitHintSpec`|用于控制每个第一阶段任务读取数据量的提示。根据输入源的实现，Druid 可能会忽略该提示。更多详情请参阅[拆分提示规范](#split-hint-spec)。|基于大小的拆分提示规范|否|
|`partitionsSpec`|定义如何对每个 timeChunk 中的数据进行分区，参见 [PartitionsSpec](#partitionsspec)。|`forceGuaranteedRollup` = false 时为 `dynamic`，`forceGuaranteedRollup` = true 时为 `hashed` 或 `single_dim`|否|
|`indexSpec`|定义在索引时使用的段存储格式选项，参见 [IndexSpec](ingestion-spec.md#indexspec)。|null|否|
|`indexSpecForIntermediatePersists`|定义在索引时用于中间持久化临时段的段存储格式选项。可以用该配置禁用中间段上的维度/指标压缩，以减少最终合并所需的内存。但是，如果禁用中间段的压缩，在 Druid 将中间段合并为最终发布的段之前，使用这些中间段时页缓存占用可能会增加。可选值参见 [IndexSpec](./ingestion-spec.md#indexspec)。|与 `indexSpec` 相同|否|
|`maxPendingPersists`|处于挂起、尚未开始状态的持久化的最大数量。如果新的中间持久化超出此限制，摄取将阻塞，直到当前正在运行的持久化完成。索引时的最大堆内存使用量与 `maxRowsInMemory * (2 + maxPendingPersists)` 成正比。|0（表示可以有一个持久化与摄取并发运行，且不能有持久化排队）|否|
|`forceGuaranteedRollup`|强制实现[完美 rollup](rollup.md)。完美 rollup 可以优化生成段的总大小和查询时间，但会增加索引时间。如果为 true，需要在 `granularitySpec` 中指定 `intervals`，并在 `partitionsSpec` 中使用 `hashed` 或 `single_dim`。该标志不能与 `IOConfig` 的 `appendToExisting` 一起使用。更多详情请参阅[段推送模式](#segment-pushing-modes)。|false|否|
|`reportParseExceptions`|如果为 true，Druid 会抛出解析过程中遇到的异常并中止摄取。如果为 false，Druid 会跳过无法解析的行和字段。|false|否|
|`pushTimeout`|推送段的等待时间（毫秒）。必须 >= 0，其中 0 表示永久等待。|0|否|
|`segmentWriteOutMediumFactory`|创建段时使用的段写出介质。参见 [SegmentWriteOutMediumFactory](#segmentwriteoutmediumfactory)。|如果未指定，则使用 `druid.peon.defaultSegmentWriteOutMediumFactory.type` 的值 |否|
|`maxNumConcurrentSubTasks`|可以同时并行运行的 worker 任务的最大数量。无论当前可用的任务槽有多少，supervisor 任务最多都会创建 `maxNumConcurrentSubTasks` 个 worker 任务。如果该值为 1，supervisor 任务会自行处理数据摄取，而不创建 worker 任务。如果该值设置得过大，supervisor 可能会创建过多的 worker 任务，从而阻塞其他摄取任务。更多详情请参阅[容量规划](#capacity-planning)。|1|否|
|`maxRetry`|任务失败时的最大重试次数。|3|否|
|`maxNumSegmentsToMerge`|在第二阶段中，单个任务可同时合并的段数上限。仅在 `forceGuaranteedRollup` 为 true 时使用。|100|否|
|`totalNumMergeTasks`|当 `partitionsSpec` 设置为 `hashed` 或 `single_dim` 时，在合并阶段合并段的任务总数。|10|否|
|`taskStatusCheckPeriodMs`|检查运行中任务状态的轮询周期（毫秒）。|1000|否|
|`chatHandlerTimeout`|worker 任务报告已推送段的超时时间。|PT10S|否|
|`chatHandlerNumRetries`|worker 任务报告已推送段的重试次数。|5|否|
|`awaitSegmentAvailabilityTimeoutMillis`|摄取完成后，等待新索引的段变为可查询状态的毫秒数。如果 `<= 0`，则不等待。如果 `> 0`，任务会等待 Coordinator 表明新段已可供查询。如果超时，任务会以成功状态退出，但无法确认这些段已可供查询。|Long|否（默认值 = 0）|

### 拆分提示规范 {#split-hint-spec}

拆分提示规范（split hint spec）用于帮助 supervisor 任务划分输入源。每个 worker 任务处理一个输入分片。你可以控制每个 worker 任务在第一阶段读取的数据量。

#### 基于大小的拆分提示规范 {#size-based-split-hint-spec}

基于大小的拆分提示规范适用于除 HTTP 输入源和 SQL 输入源之外的所有可拆分输入源。

|属性|描述|默认值|是否必需|
|--------|-----------|-------|---------|
|`type`|将值设置为 `maxSize`。|无|是|
|`maxSplitSize`|单个子任务处理的输入文件的最大字节数。如果单个文件大于该限制，Druid 会在一个子任务中单独处理该文件。Druid 不会将文件拆分到多个任务中。即使文件总大小小于 `maxSplitSize`，一个子任务处理的文件数也不会超过 `maxNumFiles`。支持[人类可读格式](../configuration/human-readable-byte.md)。|1GiB|否|
|`maxNumFiles`|单个子任务处理的输入文件的最大数量。该限制用于避免因摄取规范过长而导致任务失败。序列化后的摄取规范的最大大小存在两个已知限制：ZooKeeper 中的最大 ZNode 大小（`jute.maxbuffer`）和 MySQL 中的最大数据包大小（`max_allowed_packet`）。如果序列化后的摄取规范大小达到其中任一限制，就可能导致摄取任务失败。即使文件总数少于 `maxNumFiles`，一个子任务处理的数据量也不会超过 `maxSplitSize`。|1000|否|

#### 段拆分提示规范 {#segments-split-hint-spec}

段拆分提示规范仅用于 [`DruidInputSource`](./input-sources.md)。

|属性|描述|默认值|是否必需|
|--------|-----------|-------|---------|
|`type`|将值设置为 `segments`。|无|是|
|`maxInputSegmentBytesPerTask`|单个子任务处理的输入段的最大字节数。如果单个段大于该值，Druid 会在一个子任务中单独处理该段。Druid 从不将输入段拆分到多个任务中。即使段总大小小于 `maxInputSegmentBytesPerTask`，单个子任务处理的段数也不会超过 `maxNumSegments`。支持[人类可读格式](../configuration/human-readable-byte.md)。|1GiB|否|
|`maxNumSegments`|单个子任务处理的输入段的最大数量。该限制用于避免因摄取规范过长而导致失败。序列化后的摄取规范的最大大小存在两个已知限制：ZooKeeper 中的最大 ZNode 大小（`jute.maxbuffer`）和 MySQL 中的最大数据包大小（`max_allowed_packet`）。如果序列化后的摄取规范大小达到其中任一限制，就可能导致摄取任务失败。即使段总数少于 `maxNumSegments`，单个子任务处理的数据量也不会超过 `maxInputSegmentBytesPerTask`。|1000|否|

### `partitionsSpec` {#partitionsspec}

Druid 的主分区是时间。你可以在分区规范中定义二级分区方法。请根据你的 [rollup](rollup.md) 方式选择适用的 `partitionsSpec` 类型。

对于完美 rollup，可以使用：

- `hashed`：基于每行中指定维度的哈希值进行分区
- `single_dim`：基于单个维度的值范围进行分区
- `range`：基于多个维度的值范围进行分区。

对于尽力而为（best-effort）rollup，请使用 `dynamic`。

概述请参阅[分区](./partitioning.md)。

不同的 `partitionsSpec` 类型具有不同的特性。

| PartitionsSpec | 摄取速度 | 分区方法 | 支持的 rollup 模式 | 查询时的二级分区裁剪 |
|----------------|-----------------|---------------------|-----------------------|-------------------------------|
| `dynamic` | 最快  | 基于段中行数的[动态分区](#dynamic-partitioning)。 | 尽力而为 rollup | 不适用 |
| `hashed`  | 中等 | 多维度[基于哈希的分区](#hash-based-partitioning)可以通过改善数据局部性来减小数据源大小并降低查询延迟。更多详情请参阅[分区](./partitioning.md)。 | 完美 rollup | Broker 可以利用分区信息提前裁剪段，从而加快查询速度。由于 Broker 知道如何对 `partitionDimensions` 的值进行哈希以定位段，因此当查询包含针对所有 `partitionDimensions` 的过滤器时，Broker 可以只选取包含满足 `partitionDimensions` 过滤条件的行的段来处理查询。<br/><br/>注意，必须在摄取时设置 `partitionDimensions`，才能在查询时启用二级分区裁剪。|
| `single_dim` | 较慢 | 单维度[范围分区](#single-dimension-range-partitioning)可以通过改善数据局部性来减小数据源大小并降低查询延迟。更多详情请参阅[分区](./partitioning.md)。 | 完美 rollup | Broker 可以利用分区信息提前裁剪段，从而加快查询速度。由于 Broker 知道每个段中 `partitionDimension` 值的范围，因此当查询包含针对 `partitionDimension` 的过滤器时，Broker 可以只选取包含满足 `partitionDimension` 过滤条件的行的段来处理查询。 |
| `range` | 最慢 | 多维度[范围分区](#multi-dimension-range-partitioning)可以通过改善数据局部性来减小数据源大小并降低查询延迟。更多详情请参阅[分区](./partitioning.md)。 | 完美 rollup | Broker 可以利用分区信息提前裁剪段，从而加快查询速度。由于 Broker 知道每个段中 `partitionDimensions` 值的范围，因此当查询包含针对 `partitionDimensions` 中第一个维度的过滤器时，Broker 可以只选取包含满足第一个分区维度过滤条件的行的段来处理查询。 |

#### 动态分区 {#dynamic-partitioning}

|属性|描述|默认值|是否必需|
|--------|-----------|-------|---------|
|`type`|将值设置为 `dynamic`。|无|是|
|`maxRowsPerSegment`|用于分片，决定每个段中包含多少行。值必须大于 0。|5000000|否|
|`maxTotalRows`|所有段中等待推送的总行数，用于决定何时执行中间段推送。值必须大于 0。|20000000|否|

使用动态分区时，并行索引任务在单个阶段中运行，会创建多个 worker 任务（类型为 `single_phase_sub_task`），每个 worker 任务都会创建段。

worker 任务创建段的时机：

- 每当当前段中的行数超过
  `maxRowsPerSegment` 时。
- 当所有时间块中所有段的总行数达到 `maxTotalRows` 时。此时，任务会将目前创建的所有段推送到深度存储，并创建新的段。

#### 基于哈希的分区 {#hash-based-partitioning}

|属性|描述|默认值|是否必需|
|--------|-----------|-------|---------|
|`type`|将值设置为 `hashed`。|无|是|
|`numShards`|直接指定要创建的分片数量。如果指定了该值，并且在 `granularitySpec` 中指定了 `intervals`，索引任务可以跳过为确定间隔/分区而对数据进行的遍历。该属性不能与 `targetRowsPerSegment` 同时设置。|无|否|
|`targetRowsPerSegment`|每个分区的目标行数。如果未指定 `numShards`，并行任务会自动确定分区数，使每个分区的行数接近目标值（假设输入数据中的键分布均匀）。如果 `numShards` 和 `targetRowsPerSegment` 均为 null，则使用每段 500 万行的目标行数。 |null（如果 `numShards` 和 `targetRowsPerSegment` 均为 null，则为 5,000,000）|否|
|`partitionDimensions`|用于分区的维度。留空则选择所有维度。|null|否|
|`partitionFunction`|用于计算分区维度哈希值的函数。参见[哈希分区函数](#hash-partition-function)|`murmur3_32_abs`|否|

采用基于哈希的分区的并行任务与 [MapReduce](https://en.wikipedia.org/wiki/MapReduce) 类似。
该任务最多分三个阶段运行：`partial dimension cardinality`、`partial segment generation` 和 `partial segment merge`。

`partial dimension cardinality` 阶段是可选阶段，仅在未指定 `numShards` 时运行。
并行任务会拆分输入数据，并根据拆分提示规范将其分配给各个 worker 任务。
每个 worker 任务（类型为 `partial_dimension_cardinality`）会收集每个时间块中分区维度基数的
估算值。并行任务会汇总来自各个 worker 任务的这些估算值，确定输入数据所有时间块中的最高
基数，再用该基数除以 `targetRowsPerSegment`，
从而自动确定 `numShards`。

在 `partial segment generation` 阶段，与 MapReduce 中的 Map 阶段一样，
并行任务会根据拆分提示规范拆分输入数据，
并将每个分片分配给一个 worker 任务。每个 worker 任务（类型为 `partial_index_generate`）读取分配给它的分片，先按 `granularitySpec` 中 `segmentGranularity` 确定的时间块（主分区键）对行进行分区，
再按 `partitionsSpec` 中 `partitionDimensions` 的哈希值（二级分区键）进行分区。
分区后的数据存储在
[Middle Manager](../design/middlemanager.md) 或 [Indexer](../design/indexer.md) 的本地存储中。

`partial segment merge` 阶段与 MapReduce 中的 Reduce 阶段类似。
并行任务会创建一组新的 worker 任务（类型为 `partial_index_generic_merge`），用于合并上一阶段创建的分区数据。此时，分区数据会根据
时间块和 `partitionDimensions` 的哈希值进行 shuffle 以便合并；每个 worker 任务会从多个 Middle Manager/Indexer 进程中读取属于同一时间块、具有相同哈希值的数据，并将其合并以创建最终的段。最后，它们会一次性将最终的段推送到深度存储。

##### 哈希分区函数 {#hash-partition-function}

在哈希分区中，分区函数用于计算分区维度的哈希值。分区维度的值首先会作为一个整体被序列化为字节数组，然后再使用分区函数计算该字节数组的哈希值。Druid 目前仅支持一种分区函数。

|名称|描述|
|----|-----------|
|`murmur3_32_abs`|对 [`murmur3_32`](https://guava.dev/releases/16.0/api/docs/com/google/common/hash/Hashing.html#murmur3_32()) 的结果应用绝对值函数。|

#### 单维度范围分区 {#single-dimension-range-partitioning}

:::info
 `index_parallel` 任务类型的顺序模式不支持单维度范围分区。
:::

范围分区在存储占用和查询
性能方面有[多项优势](#benefits-of-range-partitioning)。

当你将 `maxNumConcurrentSubTasks` 设置为 1 时，并行任务将只使用一个子任务。

使用这种方式对数据进行分区时，如果 `partitionDimension` 中的数据分布不均匀，段的大小也可能分布不均。因此，为避免数据布局失衡，请在确定分区策略之前检查源数据中值的分布情况。

无法对多值维度进行范围分区。如果所提供的
`partitionDimension` 是多值维度，摄取作业会报错。

|属性|描述|默认值|是否必需|
|--------|-----------|-------|---------|
|`type`|将值设置为 `single_dim`。|无|是|
|`partitionDimension`|用于分区的维度。只允许该维度只有单个值的行。|无|是|
|`targetRowsPerSegment`|一个分区中包含的目标行数，该值应使段大小达到 500MB\~1GB 左右。|无|与 `maxRowsPerSegment` 二选一|
|`maxRowsPerSegment`|一个分区中包含的行数的软上限。|无|与 `targetRowsPerSegment` 二选一|
|`assumeGrouped`|假设输入数据已经按时间和维度分组。摄取速度会更快，但如果该假设不成立，可能会选择次优的分区。|false|否|

使用 `single-dim` 分区时，并行任务分 3 个阶段运行，
即 `partial dimension distribution`、`partial segment generation` 和 `partial segment merge`。
第一个阶段用于收集一些统计信息，以找出
最佳分区方式；其余 2 个阶段分别用于创建部分段
和合并这些段，与基于哈希的分区相同。

在 `partial dimension distribution` 阶段，并行任务会拆分输入数据，并
根据拆分提示规范将其分配给各个 worker 任务。每个 worker 任务（类型为 `partial_dimension_distribution`）读取
分配给它的分片，并为 `partitionDimension` 构建直方图。
并行任务从各个 worker 任务收集这些直方图，并基于 `partitionDimension`
找出最佳的范围分区方式，使各分区中的行分布
均匀。注意，查找最佳分区方式时会使用 `targetRowsPerSegment`
或 `maxRowsPerSegment` 二者之一。

在 `partial segment generation` 阶段，并行任务会创建新的 worker 任务（类型为 `partial_range_index_generate`）
来生成分区数据。每个 worker 任务读取按上一阶段方式创建的分片，
先按 `granularitySpec` 中 `segmentGranularity` 确定的时间块（主分区键）对行进行分区，
再按上一阶段找到的范围分区方式进行分区。
分区后的数据存储在
[Middle Manager](../design/middlemanager.md) 或 [Indexer](../design/indexer.md) 的本地存储中。

在 `partial segment merge` 阶段，并行索引任务会创建一组新的 worker 任务（类型为 `partial_index_generic_merge`），用于合并上一阶段创建的
分区数据。此时，分区数据会根据
时间块和 `partitionDimension` 的值进行 shuffle；每个 worker 任务会从多个 Middle Manager/Indexer 进程中读取
属于同一范围、同一分区的段，并将其合并
以创建最终的段。最后，它们会将最终的段推送到深度存储。

:::info
 由于采用单维度范围分区的任务会在 `partial dimension distribution` 和
 `partial segment generation` 两个阶段中对输入数据进行两次遍历，
 如果输入在两次遍历之间发生变化，任务可能会失败。
:::

#### 多维度范围分区 {#multi-dimension-range-partitioning}

:::info
 `index_parallel` 任务类型的顺序模式不支持多维度范围分区。
:::

范围分区在存储占用和查询
性能方面有[多项优势](#benefits-of-range-partitioning)。多维度范围分区在单维度范围分区的基础上进行了改进，
让 Druid 能够更均匀地分布段的大小，并能基于更多维度进行裁剪。

无法对多值维度进行范围分区。如果所提供的
`partitionDimensions` 中有一个是多值维度，摄取作业会报错。

|属性|描述|默认值|是否必需|
|--------|-----------|-------|---------|
|`type`|将值设置为 `range`。|无|是|
|`partitionDimensions`|用于分区的维度数组。请按查询频率从高到低的顺序排列维度。为获得最佳效果，请将维度数量限制在三到五个之间。|无|是|
|`targetRowsPerSegment`|一个分区中包含的目标行数，该值应使段大小达到 500MB\~1GB 左右。|无|与 `maxRowsPerSegment` 二选一|
|`maxRowsPerSegment`|一个分区中包含的行数的软上限。|无|与 `targetRowsPerSegment` 二选一|
|`assumeGrouped`|假设输入数据已经按时间和维度分组。摄取速度会更快，但如果该假设不成立，可能会选择次优的分区。|false|否|

#### 范围分区的优势 {#benefits-of-range-partitioning}

范围分区（无论是 `single_dim` 还是 `range`）有以下几项优势：

1. 将相似的数据合并到相同的段中，提高了可压缩性，从而降低存储占用。
2. 借助 Broker 级别的段裁剪获得更好的查询性能：对于不可能包含匹配查询过滤条件数据的段，
   Broker 会直接将其排除在外。

要让 Broker 级别的段裁剪生效，必须在 `WHERE` 子句中包含分区维度。只有当某个
分区维度之前的分区维度（即其左侧的维度）也参与裁剪，并且查询使用了支持裁剪的过滤器时，
该分区维度才能参与裁剪。

支持裁剪的过滤器包括：

- 字符串字面量的相等比较，例如 `x = 'foo'` 和 `x IN ('foo', 'bar')`，其中 `x` 为字符串。
- 字符串列与字符串字面量之间的比较，例如 `x < 'foo'`，或其他涉及
  `<`、`>`、`<=` 或 `>=` 的比较。

例如，如果你在摄取时配置了以下 `range` 分区：

```json
"partitionsSpec": {
  "type": "range",
  "partitionDimensions": ["countryName", "cityName"],
  "targetRowsPerSegment": 5000000
}
```

那么，`WHERE countryName = 'United States'` 或 `WHERE countryName = 'United States' AND cityName = 'New York'` 这样的过滤条件
可以利用裁剪。但是，`WHERE cityName = 'New York'` 无法利用裁剪，因为其中不涉及
countryName。子句 `WHERE cityName LIKE 'New%'` 同样无法利用裁剪，因为 LIKE 过滤器
不支持裁剪。

## HTTP 状态端点 {#http-status-endpoints}

supervisor 任务提供了一些 HTTP 端点，用于获取运行状态。

`http://{PEON_IP}:{PEON_PORT}/druid/worker/v1/chat/{SUPERVISOR_TASK_ID}/mode`  
如果索引任务以并行方式运行，则返回 `parallel`；否则返回 `sequential`。

`http://{PEON_IP}:{PEON_PORT}/druid/worker/v1/chat/{SUPERVISOR_TASK_ID}/phase`  
如果任务以并行模式运行，则返回当前阶段的名称。

`http://{PEON_IP}:{PEON_PORT}/druid/worker/v1/chat/{SUPERVISOR_TASK_ID}/progress`  
如果 supervisor 任务以并行模式运行，则返回当前阶段的预计进度。

结果示例如下

```json
{
  "running":10,
  "succeeded":0,
  "failed":0,
  "complete":0,
  "total":10,
  "estimatedExpectedSucceeded":10
}
```

`http://{PEON_IP}:{PEON_PORT}/druid/worker/v1/chat/{SUPERVISOR_TASK_ID}/subtasks/running`  
返回正在运行的 worker 任务的任务 ID；如果 supervisor 任务以顺序模式运行，则返回空列表。

`http://{PEON_IP}:{PEON_PORT}/druid/worker/v1/chat/{SUPERVISOR_TASK_ID}/subtaskspecs`  
返回所有 worker 任务规范；如果 supervisor 任务以顺序模式运行，则返回空列表。

`http://{PEON_IP}:{PEON_PORT}/druid/worker/v1/chat/{SUPERVISOR_TASK_ID}/subtaskspecs/running`  
返回正在运行的 worker 任务规范；如果 supervisor 任务以顺序模式运行，则返回空列表。

`http://{PEON_IP}:{PEON_PORT}/druid/worker/v1/chat/{SUPERVISOR_TASK_ID}/subtaskspecs/complete`  
返回已完成的 worker 任务规范；如果 supervisor 任务以顺序模式运行，则返回空列表。

`http://{PEON_IP}:{PEON_PORT}/druid/worker/v1/chat/{SUPERVISOR_TASK_ID}/subtaskspec/{SUB_TASK_SPEC_ID}`  
返回指定 ID 的 worker 任务规范；如果 supervisor 任务以顺序模式运行，则返回 HTTP 404 Not Found 错误。

`http://{PEON_IP}:{PEON_PORT}/druid/worker/v1/chat/{SUPERVISOR_TASK_ID}/subtaskspec/{SUB_TASK_SPEC_ID}/state`  
返回指定 ID 的 worker 任务规范的状态；如果 supervisor 任务以顺序模式运行，则返回 HTTP 404 Not Found 错误。
返回结果包含 worker 任务规范、当前任务状态（如果存在）以及任务尝试历史。

<details>
<summary>点击查看响应</summary>

```json
{
  "spec": {
    "id": "index_parallel_lineitem_2018-04-20T22:12:43.610Z_2",
    "groupId": "index_parallel_lineitem_2018-04-20T22:12:43.610Z",
    "supervisorTaskId": "index_parallel_lineitem_2018-04-20T22:12:43.610Z",
    "context": null,
    "inputSplit": {
      "split": "/path/to/data/lineitem.tbl.5"
    },
    "ingestionSpec": {
      "dataSchema": {
        "dataSource": "lineitem",
        "timestampSpec": {
          "column": "l_shipdate",
          "format": "yyyy-MM-dd"
        },
        "dimensionsSpec": {
          "dimensions": [
            "l_orderkey",
            "l_partkey",
            "l_suppkey",
            "l_linenumber",
            "l_returnflag",
            "l_linestatus",
            "l_shipdate",
            "l_commitdate",
            "l_receiptdate",
            "l_shipinstruct",
            "l_shipmode",
            "l_comment"
          ]
        },
        "metricsSpec": [
          {
            "type": "count",
            "name": "count"
          },
          {
            "type": "longSum",
            "name": "l_quantity",
            "fieldName": "l_quantity",
            "expression": null
          },
          {
            "type": "doubleSum",
            "name": "l_extendedprice",
            "fieldName": "l_extendedprice",
            "expression": null
          },
          {
            "type": "doubleSum",
            "name": "l_discount",
            "fieldName": "l_discount",
            "expression": null
          },
          {
            "type": "doubleSum",
            "name": "l_tax",
            "fieldName": "l_tax",
            "expression": null
          }
        ],
        "granularitySpec": {
          "type": "uniform",
          "segmentGranularity": "YEAR",
          "queryGranularity": {
            "type": "none"
          },
          "rollup": true,
          "intervals": [
            "1980-01-01T00:00:00.000Z/2020-01-01T00:00:00.000Z"
          ]
        },
        "transformSpec": {
          "filter": null,
          "transforms": []
        }
      },
      "ioConfig": {
        "type": "index_parallel",
        "inputSource": {
          "type": "local",
          "baseDir": "/path/to/data/",
          "filter": "lineitem.tbl.5"
        },
        "inputFormat": {
          "type": "tsv",
          "delimiter": "|",
          "columns": [
            "l_orderkey",
            "l_partkey",
            "l_suppkey",
            "l_linenumber",
            "l_quantity",
            "l_extendedprice",
            "l_discount",
            "l_tax",
            "l_returnflag",
            "l_linestatus",
            "l_shipdate",
            "l_commitdate",
            "l_receiptdate",
            "l_shipinstruct",
            "l_shipmode",
            "l_comment"
          ]
        },
        "appendToExisting": false,
        "dropExisting": false
      },
      "tuningConfig": {
        "type": "index_parallel",
        "partitionsSpec": {
          "type": "dynamic"
        },
        "maxRowsInMemory": 1000000,
        "maxTotalRows": 20000000,
        "numShards": null,
        "indexSpec": {
          "bitmap": {
            "type": "roaring"
          },
          "dimensionCompression": "lz4",
          "metricCompression": "lz4",
          "longEncoding": "longs"
        },
        "indexSpecForIntermediatePersists": {
          "bitmap": {
            "type": "roaring"
          },
          "dimensionCompression": "lz4",
          "metricCompression": "lz4",
          "longEncoding": "longs"
        },
        "maxPendingPersists": 0,
        "reportParseExceptions": false,
        "pushTimeout": 0,
        "segmentWriteOutMediumFactory": null,
        "maxNumConcurrentSubTasks": 4,
        "maxRetry": 3,
        "taskStatusCheckPeriodMs": 1000,
        "chatHandlerTimeout": "PT10S",
        "chatHandlerNumRetries": 5,
        "logParseExceptions": false,
        "maxParseExceptions": 2147483647,
        "maxSavedParseExceptions": 0,
        "forceGuaranteedRollup": false
      }
    }
  },
  "currentStatus": {
    "id": "index_sub_lineitem_2018-04-20T22:16:29.922Z",
    "type": "index_sub",
    "createdTime": "2018-04-20T22:16:29.925Z",
    "queueInsertionTime": "2018-04-20T22:16:29.929Z",
    "statusCode": "RUNNING",
    "duration": -1,
    "location": {
      "host": null,
      "port": -1,
      "tlsPort": -1
    },
    "dataSource": "lineitem",
    "errorMsg": null
  },
  "taskHistory": []
}
```

</details>

`http://{PEON_IP}:{PEON_PORT}/druid/worker/v1/chat/{SUPERVISOR_TASK_ID}/subtaskspec/{SUB_TASK_SPEC_ID}/history`  
返回指定 ID 的 worker 任务规范的任务尝试历史；如果 supervisor 任务以顺序模式运行，则返回 HTTP 404 Not Found 错误。

## 段推送模式 {#segment-pushing-modes}

使用并行任务索引摄取数据时，Druid 会根据输入数据创建段并推送这些段。在段推送方面，
并行任务索引根据你所使用的 [rollup](./rollup.md) 类型支持以下段推送模式：

- 批量推送模式：用于完美 rollup。Druid 会在索引任务的最后才推送所有段。在此之前，Druid 会将已创建的段存储在运行索引任务的服务的内存和本地存储中。要启用批量推送模式，请在调优配置中将 `forceGuaranteedRollup` 设置为 `true`。批量推送不能与 IOConfig 中的 `appendToExisting` 一起使用。
- 增量推送模式：用于尽力而为 rollup。Druid 会在索引任务执行过程中增量地推送段。索引任务会收集数据，并将已创建的段存储在运行该任务的服务的内存和磁盘中，直到收集的总行数超过 `maxTotalRows`。此时，索引任务会立即推送截至目前创建的所有段，清理已推送的段，然后继续摄取剩余数据。

## 容量规划 {#capacity-planning}

无论当前有多少可用的任务槽，supervisor 任务最多都可以创建 `maxNumConcurrentSubTasks` 个 worker 任务。
因此，可以同时运行的任务总数为 `(maxNumConcurrentSubTasks + 1)`（包括 supervisor 任务）。
请注意，这个数量甚至可能大于任务槽总数（所有 worker 容量之和）。
如果 `maxNumConcurrentSubTasks` 大于 `n (available task slots)`，
supervisor 任务会创建 `maxNumConcurrentSubTasks` 个任务，但只有 `n` 个任务会启动。
其余任务会处于挂起（pending）状态，直到有运行中的任务完成。

如果你同时使用并行索引任务和流式摄取，
我们建议限制批量摄取的最大容量，以防
流式摄取被批量摄取阻塞。假设你需要同时运行
`t` 个并行索引任务，但希望将批量摄取的最大任务数
限制为 `b`。那么，（所有并行索引任务的 `maxNumConcurrentSubTasks`
之和 + `t`（用于 supervisor 任务））必须小于 `b`。

如果某些任务的优先级高于其他任务，你可以将这些任务的
`maxNumConcurrentSubTasks` 设置为比低优先级任务更高的值。
这样可以为高优先级任务分配更多任务槽，
帮助它们比低优先级任务更早完成。

## 可拆分输入源 {#splittable-input-sources}

使用 `inputSource` 对象定义索引读取数据的位置。只有原生并行任务和简单任务支持输入源。

有关可用输入源的详情，请参阅：

- [S3 输入源](./input-sources.md#s3-input-source)（`s3`）从 Amazon S3 存储读取数据。
- [Google Cloud Storage 输入源](./input-sources.md#google-cloud-storage-input-source)（`gs`）从 Google Cloud Storage 读取数据。
- [Azure 输入源](./input-sources.md#azure-input-source)（`azure`）从 Azure Blob Storage 和 Azure Data Lake 读取数据。
- [HDFS 输入源](./input-sources.md#hdfs-input-source)（`hdfs`）从 HDFS 存储读取数据。
- [HTTP 输入源](./input-sources.md#http-input-source)（`http`）从 HTTP 服务器读取数据。
- [Inline 输入源](./input-sources.md#inline-input-source)读取你粘贴到 Web 控制台中的数据。
- [Local 输入源](./input-sources.md#local-input-source)（`local`）从本地存储读取数据。
- [Druid 输入源](./input-sources.md#druid-input-source)（`druid`）从 Druid 数据源读取数据。
- [SQL 输入源](./input-sources.md#sql-input-source)（`sql`）从 RDBMS 数据源读取数据。

有关如何组合多个输入源，请参阅[组合输入源](./input-sources.md#combining-input-source)。

### `segmentWriteOutMediumFactory` {#segmentwriteoutmediumfactory}

|属性|类型|描述|是否必需|
|-----|----|-----------|--------|
|`type`|String|说明及可用选项请参阅[附加 Peon 配置：SegmentWriteOutMediumFactory](../configuration/index.md#segmentwriteoutmediumfactory)。|是|
