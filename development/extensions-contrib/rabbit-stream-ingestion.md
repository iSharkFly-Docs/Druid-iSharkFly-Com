---
title: "RabbitMQ superstream ingestion"
sidebar_label: "Rabbitmq superstream"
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

# RabbitMQ superstream 摄取

Rabbit stream 索引服务允许你在 Overlord 上配置 *supervisor*，以管理 [RabbitMQ](https://www.rabbitmq.com/) 索引任务的创建和生命周期。
这些索引任务从 rabbit super-stream 读取事件。supervisor 会监督索引任务的状态，以便：

  - 协调交接
  - 管理故障
  - 确保 Druid 满足可扩展性和副本要求

  要使用 rabbit stream 索引服务，请加载 `druid-rabbit-indexing-service` 社区 Druid 扩展。
  更多信息请参阅[加载社区扩展](../../configuration/extensions.md#loading-community-extensions)。

## 提交 supervisor 规范 {#submitting-a-supervisor-spec}

要使用 rabbit stream 索引服务，请在 Overlord 和 Middle Manager 上都加载 `druid-rabbit-indexing-service` 扩展。当你提交 supervisor 规范时，Druid 会为某个数据源启动一个 supervisor。请将你的 supervisor 规范提交到以下端点：


`http://<OVERLORD_IP>:<OVERLORD_PORT>/druid/indexer/v1/supervisor`

例如：

```
curl -X POST -H 'Content-Type: application/json' -d @supervisor-spec.json http://localhost:8090/druid/indexer/v1/supervisor
```

其中，文件 `supervisor-spec.json` 包含一个 rabbit supervisor 规范：

```json
{
  "type": "rabbit",
  "spec": {
    "dataSchema": {
      "dataSource": "metrics-rabbit",
      "timestampSpec": {
        "column": "timestamp",
        "format": "auto"
      },
     "dimensionsSpec": {
        "dimensions": [],
        "dimensionExclusions": [
         "timestamp",
         "value"
       ]
      },
     "metricsSpec": [
        {
         "name": "count",
          "type": "count"
       },
       {
          "name": "value_sum",
          "fieldName": "value",
          "type": "doubleSum"
        },
       {
         "name": "value_min",
         "fieldName": "value",
         "type": "doubleMin"
       },
        {
          "name": "value_max",
         "fieldName": "value",
         "type": "doubleMax"
       }
     ],
     "granularitySpec": {
        "type": "uniform",
        "segmentGranularity": "HOUR",
        "queryGranularity": "NONE"
     }
   },
    "ioConfig": {
     "stream": "metrics",
     "inputFormat": {
       "type": "json"
      },
      "uri": "rabbitmq-stream://localhost:5552",
      "taskCount": 1,
      "replicas": 1,
      "taskDuration": "PT1H"
   },
   "tuningConfig": {
     "type": "rabbit",
     "maxRowsPerSegment": 5000000
   }
  }
}
```

## Supervisor 规范 {#supervisor-spec}

|字段|描述|是否必需|
|--------|-----------|---------|
|`type`|supervisor 类型；应始终为 `rabbit`。|是|
|`spec`|supervisor 配置的容器对象。|是|
|`dataSchema`|摄取期间 rabbit 索引任务所使用的 schema。参见 [`dataSchema`](../../ingestion/ingestion-spec.md#dataschema)。|是|
|`ioConfig`|用于为 supervisor 和索引任务配置 rabbit super stream 连接及 I/O 相关设置的 [`ioConfig`](#ioconfig) 对象。|是|
|`tuningConfig`|用于为 supervisor 和索引任务配置性能相关设置的 [`tuningConfig`](#tuningconfig) 对象。|否|

### `ioConfig` {#ioconfig}

|字段|类型|描述|是否必需|
|-----|----|-----------|--------|
|`stream`|String|要读取的 RabbitMQ super stream。|是|
|`inputFormat`|Object|指定如何解析输入数据的输入格式。详见 [`inputFormat`](../../ingestion/data-formats.md#input-format)。|是|
|`uri`|String|连接 RabbitMQ 所用的 URI。 |是 |
|`replicas`|Integer|副本集的数量，其中 1 表示单个任务集（无副本）。副本任务将始终分配给不同的 worker，以防止进程故障。|否（默认 == 1）|
|`taskCount`|Integer|一个*副本集*中*读取*任务的最大数量。这意味着读取任务的最大数量为 `taskCount * replicas`，而任务总数（*读取* + *发布*）将高于此值。|否（默认 == 1）|
|`taskDuration`|ISO8601 Period|任务停止读取并开始发布其段之前的时长。|否（默认 == PT1H）|
|`startDelay`|ISO8601 Period|supervisor 开始管理任务之前等待的时长。|否（默认 == PT5S）|
|`period`|ISO8601 Period|supervisor 执行其管理逻辑的频率。请注意，supervisor 也会因某些事件（例如任务成功、失败以及达到其 taskDuration）而运行，因此该值表示两次迭代之间的最长时间。|否（默认 == PT30S）|
|`useEarliestSequenceNumber`|Boolean|如果 supervisor 是第一次管理某个数据源，它会从 RabbitMQ 获取一组起始序列号。此标志决定它获取的是流中最早还是最新的序列号。通常情况下，后续任务会从前一个段结束的位置开始，因此该标志仅在首次运行时使用。|否（默认 == false）|
|`completionTimeout`|ISO8601 Period|在声明发布任务失败并终止它之前等待的时长。如果设置得太低，你的任务可能永远无法发布。任务的发布计时大致在 `taskDuration` 过去后开始。|否（默认 == PT6H）|
|`lateMessageRejectionPeriod`|ISO8601 Period|配置任务拒绝时间戳早于任务创建之前此时长的消息；例如，如果设置为 `PT1H`，且 supervisor 在 *2016-01-01T12:00Z* 创建任务，则时间戳早于 *2016-01-01T11:00Z* 的消息将被丢弃。如果你的数据流中存在迟到消息，并且多个管道需要对同一段进行操作（例如实时摄取管道和夜间批量摄取管道），这有助于防止并发问题。|否（默认 == none）|
|`earlyMessageRejectionPeriod`|ISO8601 Period|配置任务拒绝时间戳晚于任务达到其 taskDuration 之后此时长的消息；例如，如果设置为 `PT1H`，taskDuration 设置为 `PT1H`，且 supervisor 在 *2016-01-01T12:00Z* 创建任务，则时间戳晚于 *2016-01-01T14:00Z* 的消息将被丢弃。**注意：** 任务有时会超出其任务时长运行，例如在 supervisor 故障转移的情况下。如果将 `earlyMessageRejectionPeriod` 设置得过低，每当任务超出其最初配置的任务时长运行时，消息都可能被意外丢弃。|否（默认 == none）|
|`Consumer Properties`|Object| 用于提供的动态映射 |否（默认 == none）|

<a name="tuningconfig"></a>

### `tuningConfig` {#tuningconfig}

`tuningConfig` 是可选的。如果未指定 `tuningConfig`，则使用默认参数。

|字段|类型|描述|是否必需|
|-----|----|-----------|--------|
|`type`| String|索引任务类型，应始终为 `rabbit`。|是|
|`maxRowsInMemory`|Integer|持久化之前聚合的行数。此数字是聚合后的行数，因此它不等于输入事件的数量，而是这些事件聚合后产生的行数。它用于管理所需的 JVM 堆大小。索引的最大堆内存使用量与 `maxRowsInMemory * (2 + maxPendingPersists)` 成正比。|否（默认 == 100000）|
|`maxBytesInMemory`|Long| 持久化之前在堆内存中聚合的字节数。这基于对内存使用量的粗略估计，并非实际使用量。通常由系统内部计算，用户无需设置。索引的最大堆内存使用量为 `maxBytesInMemory * (2 + maxPendingPersists)`。|否（默认 == 最大 JVM 内存的六分之一）|
|`maxRowsPerSegment`|Integer|聚合到一个段中的行数；此数字为聚合后的行数。当达到 `maxRowsPerSegment` 或 `maxTotalRows`，或每隔 `intermediateHandoffPeriod`（以先发生者为准）时，将进行交接。|否（默认 == 5000000）|
|`maxTotalRows`|Long|跨所有段聚合的行数；此数字为聚合后的行数。当达到 `maxRowsPerSegment` 或 `maxTotalRows`，或每隔 `intermediateHandoffPeriod`（以先发生者为准）时，将进行交接。|否（默认 == 无限制）|
|`intermediatePersistPeriod`|ISO8601 Period|决定中间持久化发生频率的时长。|否（默认 == PT10M）|
|`maxPendingPersists`|Integer|允许处于待处理但尚未开始状态的持久化的最大数量。如果新的中间持久化会超过此限制，摄取将阻塞，直到当前正在运行的持久化完成。已完成的持久化在开始于其之前的查询停止读取其内存数据之前，仍计为正在运行。请参阅 `druid.indexer.task.swappedIndexRelease.enabled`。索引的最大堆内存使用量与 `maxRowsInMemory * (2 + maxPendingPersists)` 成正比。|否（默认 == 0，表示一个持久化可以与摄取同时运行，且不会排队）|
|`indexSpec`|Object|调整数据的索引方式。详见 [IndexSpec](#indexspec)。|否|
|`indexSpecForIntermediatePersists`|Object|定义在索引期间用于中间持久化临时段的段存储格式选项。可用于禁用中间段上的维度/指标压缩，以减少最终合并所需的内存。但是，禁用中间段的压缩可能会在它们被合并为最终发布段之前的使用期间增加页缓存的使用，可选值参见 [IndexSpec](#indexspec)。| 否（默认 = 与 `indexSpec` 相同）|
|`reportParseExceptions`|Boolean|如果为 true，解析过程中遇到的异常将被抛出并停止摄取；如果为 false，无法解析的行和字段将被跳过。|否（默认 == false）|
|`handoffConditionTimeout`|Long| 等待段交接的毫秒数。必须 >= 0，其中 0 表示无限期等待。| 否（默认 == 0）|
|`resetOffsetAutomatically`|Boolean|控制当 Druid 需要读取已不再可用的 RabbitMQ 消息时的行为。不受支持。  |否（默认 == false）|
|`skipSequenceNumberAvailabilityCheck`|Boolean|是否启用检查当前序列号在特定 RabbitMQ 流中是否仍然可用。如果设置为 false，索引任务将尝试重置（或不重置）当前序列号，具体取决于 `resetOffsetAutomatically` 的值。|否（默认 == false）|
|`workerThreads`|Integer|supervisor 用于处理工作任务的请求/响应以及其他内部异步操作的线程数。|否（默认 == min(10, taskCount)）|
|`chatRetries`|Integer|在将索引任务视为无响应之前，对其进行 HTTP 请求的重试次数。| 否（默认 == 8）|
|`httpTimeout`|ISO8601 Period|等待索引任务 HTTP 响应的时长。|否（默认 == PT10S）|
|`shutdownTimeout`|ISO8601 Period|在退出之前，等待 supervisor 尝试优雅关闭任务的时长。|否（默认 == PT80S）|
|`recordBufferSize`|Integer|RabbitMQ 消费者与主摄取线程之间使用的缓冲区大小（事件数量）。|否（默认 == 100 MB 或估计可用堆的 10%，以较小者为准。）|
|`recordBufferOfferTimeout`|Integer|在缓冲区中等待可用空间时超时前的时长（毫秒）。| 否（默认 == 5000）|                                                 |
|`segmentWriteOutMediumFactory`|Object|创建段时使用的段写出介质。详见下文。|否（默认未指定，使用 `druid.peon.defaultSegmentWriteOutMediumFactory.type` 的值）|
|`intermediateHandoffPeriod`|ISO8601 Period|任务交接段的频率。当达到 `maxRowsPerSegment` 或 `maxTotalRows`，或每隔 `intermediateHandoffPeriod`（以先发生者为准）时，将进行交接。| 否（默认 == P2147483647D）|
|`logParseExceptions`|Boolean|如果为 true，当发生解析异常时记录错误消息，其中包含发生错误的行的信息。|否，默认 == false|
|`maxParseExceptions`|Integer|任务停止摄取并失败之前可以发生的最大解析异常数。如果设置了 `reportParseExceptions`，则会被覆盖。|否，默认无限制|
|`maxSavedParseExceptions`|Integer|发生解析异常时，Druid 可以跟踪最近的解析异常。`maxSavedParseExceptions` 限制 Druid 保存的异常实例数量。这些保存的异常可在任务完成后通过[任务完成报告](../../ingestion/tasks.md#task-reports)获取。如果设置了 `reportParseExceptions`，则会被覆盖。|否，默认 == 0|
|`maxRecordsPerPoll`|Integer|每次轮询从缓冲区获取的最大记录/事件数。实际最大值为 `Max(maxRecordsPerPoll, Max(bufferSize, 1))`|否，默认 = 100|
|`repartitionTransitionDuration`|ISO8601 Period|当分片被拆分或合并时，supervisor 会重新计算分片到任务组的映射，并向在旧映射下创建的正在运行的任务发出信号，使其在（当前时间 + `repartitionTransitionDuration`）时提前停止。提前停止任务可使 Druid 更快地开始从新分片读取。此属性控制的重新分区过渡等待时间为流在拆分/合并后向新分片写入记录提供了额外时间，有助于避免 https://github.com/apache/druid/issues/7600 中描述的空分片处理问题。|否（默认 == PT2M）|
|`offsetFetchPeriod`|ISO8601 Period|supervisor 查询 RabbitMQ 和索引任务以获取当前偏移量并计算延迟的频率。如果用户指定的值低于最小值（`PT5S`），supervisor 将忽略该值并改用最小值。|否（默认 == PT30S，最小 == PT5S）|


#### IndexSpec {#indexspec}

|字段|类型|描述|是否必需|
|-----|----|-----------|--------|
|bitmap|Object|位图索引的压缩格式。应为 JSON 对象。可选值参见下方的 [Bitmap 类型](#bitmap-types)。|否（默认为 Roaring）|
|dimensionCompression|String|维度列的压缩格式。可从 `LZ4`、`LZF` 或 `uncompressed` 中选择。|否（默认 == `LZ4`）|
|metricCompression|String|基本类型指标列的压缩格式。可从 `LZ4`、`LZF`、`uncompressed` 或 `none` 中选择。|否（默认 == `LZ4`）|
|longEncoding|String|long 类型的指标列和维度列的编码格式。可从 `auto` 或 `longs` 中选择。`auto` 会根据列的基数，使用序列号或查找表对值进行编码，并以可变长度存储。`longs` 则按原样存储值，每个值占 8 字节。|否（默认 == `longs`）|

##### Bitmap 类型 {#bitmap-types}

对于 Roaring 位图：

|字段|类型|描述|是否必需|
|-----|----|-----------|--------|
|`type`|String|必须为 `roaring`。|是|

对于 Concise 位图：

|字段|类型|描述|是否必需|
|-----|----|-----------|--------|
|`type`|String|必须为 `concise`。|是|

#### SegmentWriteOutMediumFactory {#segmentwriteoutmediumfactory}

|字段|类型|描述|是否必需|
|-----|----|-----------|--------|
|`type`|String|有关说明和可用选项，请参阅[其他 Peon 配置：SegmentWriteOutMediumFactory](../../configuration/index.md#segmentwriteoutmediumfactory)。|是|



## 运维 {#operations}

本节介绍一些 supervisor API 在 Rabbit Stream 索引服务中的工作方式。
有关所有 supervisor API，请参阅 [Supervisor API](../../api-reference/supervisor-api.md)。

### RabbitMQ 认证 {#rabbitmq-authentication}

要安全地与 RabbitMQ 进行认证，你必须提供用户名和密码；如果不使用标准证书提供者，还需要配置证书。

要配置这些内容，请使用 ioConfig 的动态配置提供者：
```
  "ioConfig": {
    "type": "rabbit",
    "stream": "api-audit",
    "uri": "rabbitmq-stream://localhost:5552",
    "taskCount": 1,
    "replicas": 1,
    "taskDuration": "PT1H",
    "consumerProperties": {
        "druid.dynamic.config.provider" : {
            "type": "environment",
            "variables": {
                "username": "RABBIT_USERNAME",
                "password": "RABBIT_PASSWORD"
            }
        }
    }
  },
  ```
