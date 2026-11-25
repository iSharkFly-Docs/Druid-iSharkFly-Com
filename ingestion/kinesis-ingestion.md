---
title: "Amazon Kinesis 摄取"
sidebar_label: "Amazon Kinesis 摄取"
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

# Amazon Kinesis 摄取

启用 Kinesis 索引服务后，你可以在 Overlord 上配置 supervisor，由它管理 Kinesis 索引任务的创建和生命周期。Kinesis 索引任务借助 Kinesis 的分片和序列号（sequence number）机制读取事件，从而保证精确一次（exactly-once）摄取。supervisor 负责监督索引任务的状态，以协调交接（handoff）、处理故障，并确保满足可扩展性和副本要求。

本文介绍 Apache&circledR; Druid 中 Kinesis 索引服务 supervisor 的配置信息。

## 设置 {#setup}

要使用 Kinesis 索引服务，必须先在 Overlord 和 Middle Manager 上都加载 `druid-kinesis-indexing-service` 核心扩展。更多信息请参阅[加载扩展](../configuration/extensions.md#loading-extensions)。

在将 `druid-kinesis-indexing-service` 扩展部署到生产环境之前，请先查看[已知问题](#known-issues)。

## supervisor 规范配置 {#supervisor-spec-configuration}

本节列出 Amazon Kinesis 流式摄取方式特有的配置属性。Druid 支持的所有流式摄取方式共有的配置属性，请参阅 [supervisor 规范](supervisor.md#supervisor-spec)。

下面的示例展示了一个用于名为 `KinesisStream` 的流的 supervisor 规范：

<details>
<summary>点击查看示例</summary>

```json
{
  "type": "kinesis",
  "spec": {
    "ioConfig": {
      "type": "kinesis",
      "stream": "KinesisStream",
      "inputFormat": {
        "type": "json"
      },
      "useEarliestSequenceNumber": true
    },
    "tuningConfig": {
      "type": "kinesis"
    },
    "dataSchema": {
      "dataSource": "KinesisStream",
      "timestampSpec": {
        "column": "timestamp",
        "format": "iso"
      },
      "dimensionsSpec": {
        "dimensions": [
          "isRobot",
          "channel",
          "flags",
          "isUnpatrolled",
          "page",
          "diffUrl",
          {
            "type": "long",
            "name": "added"
          },
          "comment",
          {
            "type": "long",
            "name": "commentLength"
          },
          "isNew",
          "isMinor",
          {
            "type": "long",
            "name": "delta"
          },
          "isAnonymous",
          "user",
          {
            "type": "long",
            "name": "deltaBucket"
          },
          {
            "type": "long",
            "name": "deleted"
          },
          "namespace",
          "cityName",
          "countryName",
          "regionIsoCode",
          "metroCode",
          "countryIsoCode",
          "regionName"
        ]
      },
      "granularitySpec": {
        "queryGranularity": "none",
        "rollup": false,
        "segmentGranularity": "hour"
      }
    }
  }
}
```
</details>

### I/O 配置 {#i-o-configuration}

下表列出 Kinesis 特有的 `ioConfig` 配置属性。
所有流式摄取方式共有的配置属性，请参阅 [supervisor I/O 配置](supervisor.md#io-configuration)。

|属性|类型|描述|是否必需|默认值|
|--------|----|-----------|--------|-------|
|`stream`|String|要读取的 Kinesis 流。|是||
|`endpoint`|String|某个区域的 AWS Kinesis 流端点。端点列表请参阅 [AWS 服务端点](http://docs.aws.amazon.com/general/latest/gr/rande.html#ak_region)文档。|否|`kinesis.us-east-1.amazonaws.com`|
|`useEarliestSequenceNumber`|Boolean|supervisor 首次管理某个数据源时，会从 Kinesis 获取一组起始序列号。此标志决定 supervisor 获取 Kinesis 中最早的还是最新的序列号。正常情况下，后续任务会从上一批段结束的位置开始，因此该标志只在首次运行时使用。|否|`false`|
|`fetchDelayMillis`|Integer|两次从 Kinesis 获取记录的调用之间等待的时间，单位为毫秒。请参阅[确定获取设置](#determine-fetch-settings)。|否|0|
|`awsAssumedRoleArn`|String|用于获取额外权限的 AWS 代入角色（assumed role）。|否||
|`awsExternalId`|String|用于获取额外权限的 AWS 外部 ID。|否||

#### 数据格式 {#data-format}

Kinesis 索引服务支持 [`inputFormat`](data-formats.md#input-format)。更多信息请参阅[源数据输入格式](data-formats.md)。

Kinesis 索引服务支持以下 `inputFormat` 取值：

* `kinesis`
* `csv`
* `tvs`
* `json`
* `avro_stream`
* `protobuf`
* `thrift`

### 调优配置 {#tuning-configuration}

下表列出 Kinesis 特有的 `tuningConfig` 配置属性。
所有流式摄取方式共有的配置属性，请参阅 [supervisor 调优配置](supervisor.md#tuning-configuration)。

|属性|类型|描述|是否必需|默认值|
|--------|----|-----------|--------|-------|
|`skipSequenceNumberAvailabilityCheck`|Boolean|是否检查当前序列号在特定 Kinesis 分片中是否仍然可用。如果为 `false`，索引任务会根据 `resetOffsetAutomatically` 的值尝试重置当前序列号。关于 `resetOffsetAutomatically` 属性的更多信息，请参阅 [supervisor 调优配置](supervisor.md#tuning-configuration)。|否|`false`|
|`recordBufferSizeBytes`|Integer| Druid 在 Kinesis 获取线程与主摄取线程之间使用的缓冲区大小（堆内存字节数）。|否| 默认值请参阅[确定获取设置](#determine-fetch-settings)。|
|`recordBufferOfferTimeout`|Integer|等待缓冲区出现可用空间的毫秒数，超过后即超时。|否|5000|
|`recordBufferFullWait`|Integer|在 Druid 再次尝试从 Kinesis 获取记录之前，等待缓冲区排空的毫秒数。|否|5000|
|`fetchThreads`|Integer|从 Kinesis 获取数据的线程池大小。线程数多于 Kinesis 分片数并不会带来好处。|否| `procs * 2`，其中 `procs` 是该任务可用的处理器数量。|
|`maxBytesPerPoll`|Integer| 每次 poll 从缓冲区获取的最大字节数。无论此配置如何，每次 poll 至少会从缓冲区取出一条记录。|否| 1000000 字节|
|`repartitionTransitionDuration`|ISO 8601 period|分片发生拆分或合并时，supervisor 会重新计算分片到任务组的映射，并通知按旧映射创建的正在运行的任务在“当前时间 + `repartitionTransitionDuration`”时提前停止。提前停止这些任务可以让 Druid 更快地开始读取新分片。此属性控制的重新分区过渡等待时间，让流在拆分或合并之后有更多时间向新分片写入记录，有助于避免[空分片处理](https://github.com/apache/druid/issues/7600)方面的问题。|否|`PT2M`|
|`useListShards`|Boolean|是否可以使用 AWS Kinesis SDK 的 `listShards` API 来避免摄取期间出现 `LimitExceededException`。你必须设置必要的 `IAM` 权限。|否|`false`|

## AWS 身份验证 {#aws-authentication}

Druid 使用 AWS 访问密钥（access key）和秘密密钥（secret key）对 Kinesis API 请求进行身份验证。可以通过以下几种方式向 Druid 提供这些信息：

1. 使用角色或短期凭证：

  Druid 会依次从[环境变量](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-envvars.html)、[Web Identity Token](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_providers_oidc.html)、默认的[配置文件（profile configuration file）](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-files.html)以及 EC2 实例配置文件提供程序中查找凭证。

2. 使用长期安全凭证：

  你可以直接在 `common.runtime.properties` 文件中提供 AWS 访问密钥和 AWS 秘密密钥，如下例所示：

  ```properties
  druid.kinesis.accessKey=AKIAWxxxxxxxxxx4NCKS
  druid.kinesis.secretKey=Jbytxxxxxxxxxxx2+555
  ```

:::info
AWS 不建议在配置文件中提供长期安全凭证，因为这可能带来安全风险。
如果使用这种方式，它的优先级高于其他所有提供凭证的方式。
:::

要从 Kinesis 摄取数据，请确保附加到你的 IAM 角色上的策略包含必要的权限。
所需权限取决于 `useListShards` 的取值。

如果 `useListShards` 标志设置为 `true`，需要以下权限：

- `ListStreams`：列出你的数据流。
- `Get*`：`GetShardIterator` 需要此权限。
- `GetRecords`：从数据流的分片中获取数据记录。
- `ListShards`：获取目标流的分片。

下面是一个策略示例：

```json
[
  {
    "Effect": "Allow",
    "Action": ["kinesis:List*"],
    "Resource": ["*"]
  },
  {
    "Effect": "Allow",
    "Action": ["kinesis:Get*"],
    "Resource": [<ARN for shards to be ingested>]
  }
]
```

如果 `useListShards` 标志设置为 `false`，需要以下权限：

- `ListStreams`：列出你的数据流。
- `Get*`：`GetShardIterator` 需要此权限。
- `GetRecords`：从数据流的分片中获取数据记录。
- `DescribeStream`：描述指定的数据流。

下面是一个策略示例：

```json
[
  {
    "Effect": "Allow",
    "Action": ["kinesis:ListStreams"],
    "Resource": ["*"]
  },
  {
    "Effect": "Allow",
    "Action": ["kinesis:DescribeStream"],
    "Resource": ["*"]
  },
  {
    "Effect": "Allow",
    "Action": ["kinesis:Get*"],
    "Resource": [<ARN for shards to be ingested>]
  }
]
```

## 分片与段交接 {#shards-and-segment-handoff}

每个 Kinesis 索引任务会把从 Kinesis 分片中消费的事件写入对应段粒度时间间隔内的单个段，直到达到以下限制之一：`maxRowsPerSegment`、`maxTotalRows` 或 `intermediateHandoffPeriod`。
此时，任务会为该段粒度创建一个新的分片来容纳后续事件。

Kinesis 索引任务还会执行增量交接，这样任务创建的段不必一直等到任务持续时间结束才交出。
当任务达到 `maxRowsPerSegment`、`maxTotalRows` 或 `intermediateHandoffPeriod` 限制之一时，它会交接所有段，并为后续事件创建一组新的段。这使任务可以运行更长时间，
而不会在 Middle Manager 服务本地积累旧段。

Kinesis 索引服务仍可能产生一些小段。
例如，考虑以下场景：

- 任务持续时间为 4 小时
- 段粒度设置为 HOUR
- supervisor 于 9:10 启动

4 小时后，即 13:10，Druid 会启动一组新任务。13:00 - 14:00 时间间隔内的事件可能会被拆分到现有任务和新任务中，从而产生小段。要将它们合并为理想大小的新段（每个段约 500-700 MB），可以安排重新索引任务，并可选择使用不同的段粒度。

关于如何优化段大小，请参阅[段大小优化](../operations/segment-optimization.md)。

## 确定获取设置 {#determine-fetch-settings}

Kinesis 索引任务使用 `fetchThreads` 个线程获取记录。
如果 `fetchThreads` 大于 Kinesis 分片数，多出来的线程将不会被使用。
每个获取线程一次最多从一个 Kinesis 分片获取 10 MB 的记录，两次获取之间间隔 `fetchDelayMillis`。
每个线程获取的记录会被推入一个大小为 `recordBufferSizeBytes` 的共享队列。

这些参数的默认值如下：

- `fetchThreads`：任务可用处理器数量的两倍。任务可用的处理器数量
等于服务器上处理器的总数除以 `druid.worker.capacity`（该服务器上的
任务槽数量）。该值还会受到进一步限制，以确保在任意时刻获取的数据记录总量不
超过所配置最大堆内存的 5%（假设每个线程一次获取 10 MB 的记录）。如果为
此配置指定的值高于该上限，不会导致失败，但会记录一条警告，并且该值会
被隐式降低到此约束所允许的最大值。
- `fetchDelayMillis`：0（两次获取之间无延迟）。
- `recordBufferSizeBytes`：100 MB 或可用堆内存的约 10%，取两者中较小者。
- `maxBytesPerPoll`：1000000。

Kinesis 对获取记录的调用有以下限制：

- 每条数据记录最大可达 1 MB。
- 每个分片每秒最多支持 5 次读取事务。
- 每个分片每秒最多可读取 2 MB。
- GetRecords 一次最多可返回 10 MB 数据。

如果超出上述限制，Kinesis 会抛出 `ProvisionedThroughputExceededException` 错误。发生这种情况时，Druid
Kinesis 任务会暂停 `fetchDelayMillis` 或 3 秒（取两者中较大者），然后重试调用。

在大多数情况下，获取参数的默认设置足以在不过度占用内存的情况下获得良好的
性能。不过在某些情况下，你可能需要调整这些参数，以更精细地控制获取速率
和内存使用。最优值取决于记录的平均大小，以及从某个分片读取数据的 consumer
数量；除非还有其他 consumer 在读取这个 Kinesis 流，否则该数量就等于 `replicas`。

## 解聚合 {#deaggregation}

Kinesis 索引服务支持对存储在单条 [Kinesis Data Streams](https://docs.aws.amazon.com/streams/latest/dev/introduction.html) 记录中的多行数据进行解聚合（de-aggregation），以实现更高效的数据传输。

## 重新分片 {#resharding}

[重新分片（resharding）](https://docs.aws.amazon.com/streams/latest/dev/kinesis-using-sdk-java-resharding.html)是一种高级操作，可以调整流中的分片数量，以适应流经该流的数据速率变化。

更改 Kinesis 流的分片数量时，在重新分片操作前后会有一段时间窗口，其间 Kinesis 摄取任务会提前关闭，并且可能出现任务失败。

这些提前关闭和任务失败是预期行为。它们之所以发生，是因为当分片被关闭且被完全读取后，supervisor 会更新分片到任务组的映射。这可以确保任务不会继续以
已关闭且已完全读取的分片作为分配来运行，并在各任务之间均衡分配活跃分片。

这段任务提前关闭、可能失败的时间窗口会在满足以下条件时结束：

- 所有已关闭的分片都已被完全读取，并且 Kinesis 摄取任务已发布来自这些分片的数据，将“closed”状态提交到元数据存储。
- 分配中包含非活跃分片的剩余任务都已关闭。这些任务是在已关闭分片被完全读完之前创建的。

请注意，当 supervisor 正在运行并检测到新分区时，无论 `useEarliestSequence` 如何设置，任务都会从最早的序列号开始读取新分区。这是因为这些新分片是被立即发现的，因此不太可能出现滞后。

如果重新分片发生在 supervisor 暂停期间，并且 `useEarliestSequence` 设置为 `false`，那么恢复 supervisor 后，任务会从最新的序列号开始读取新分片。这是有意为之的设计，以便 consumer 能够快速追上 supervisor 暂停期间积累的滞后。

## 已知问题 {#known-issues}

在将 `druid-kinesis-indexing-service` 扩展部署到生产环境之前，请考虑以下已知问题：

- Kinesis 对每个分片都有读取吞吐量限制。如果有多个 supervisor 从同一个 Kinesis 流读取数据，请考虑增加分片，以确保所有 supervisor 都有足够的读取吞吐量。
- Kinesis supervisor 有时会将检查点序列号与流的保留窗口进行比较，以判断自己是否已落后。这些检查会获取 Kinesis 中最早的序列号，可能导致 AWS CloudWatch 中的 `IteratorAgeMilliseconds` 变得非常高。

## 了解更多 {#learn-more}

更多信息请参阅以下主题：

* [Supervisor API](../api-reference/supervisor-api.md)：了解如何使用 API 管理和监控 supervisor。
* [Supervisor](../ingestion/supervisor.md)：了解 supervisor 状态和容量规划。
