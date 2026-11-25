---
title: "Supervisor"
sidebar_label: "Supervisor"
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

# Supervisor

Apache&circledR; Druid 使用 supervisor 来管理从外部流式数据源到 Druid 的流式摄取。
Supervisor 负责监管索引任务的状态，以协调交接（handoff）、处理故障，并确保满足可扩展性和副本方面的要求。在数据摄取完成后，还可以用 supervisor 执行[自动压缩](../data-management/automatic-compaction.md)。

本文沿用 Apache Kafka&circledR; 的术语 offset 来指代分区中记录的标识符。如果你使用的是 Amazon Kinesis，对应的概念是序列号（sequence number）。

## Supervisor 规范 {#supervisor-spec}

Druid 使用一个 JSON 规范（通常称为 supervisor 规范）来定义用于流式摄取或自动压缩的任务。
Supervisor 规范规定了 Druid 应如何消费、处理和索引来自外部流或 Druid 自身的数据。

下表列出了 supervisor 规范的顶层配置项：

|属性|类型|描述|是否必需|
|--------|----|-----------|--------|
|`id`|String|supervisor 的 ID，应是能唯一标识该 supervisor 的 ID。如果未指定，默认为 `spec.dataSchema.dataSource`。|否|
|`type`|String|supervisor 类型。对于流式摄取，可以是 `kafka`、`kinesis` 或 `rabbit`。对于自动压缩，将类型设为 `autocompact`。|是|
|`spec`|Object|supervisor 配置的容器对象。对于自动压缩，它与压缩配置相同。|是|
|`spec.dataSchema`|Object|索引任务在摄取过程中使用的 schema。详见 [`dataSchema`](../ingestion/ingestion-spec.md#dataschema)。|是|
|`spec.ioConfig`|Object|I/O 配置对象，用于定义 supervisor 和索引任务的连接及 I/O 相关设置。|是|
|`spec.tuningConfig`|Object|调优配置对象，用于定义 supervisor 和索引任务的性能相关设置。|否|
|`context`|Object|为 supervisor 及其创建的任务提供额外配置。|否|
|`suspended`|Boolean|使 supervisor 处于暂停状态。|否|

### I/O 配置 {#i-o-configuration}

下表列出了同时适用于 Apache Kafka 和 Amazon Kinesis 摄取方式的 `ioConfig` 配置属性。
Kafka 和 Kinesis 各自特有的配置属性，请分别参见 [Kafka I/O 配置](kafka-ingestion.md#io-configuration)和 [Kinesis I/O 配置](kinesis-ingestion.md#io-configuration)。

|属性|类型|描述|是否必需|默认值|
|--------|----|-----------|--------|-------|
|`inputFormat`|Object|用于定义输入数据解析方式的[输入格式](../ingestion/data-formats.md#input-format)。|是||
|`autoScalerConfig`|Object|定义摄取任务的自动扩缩容行为。详见[任务自动扩缩容](#task-autoscaler)。|否|null|
|`taskCount`|Integer|一个副本集中读取任务的最大数量。将 `taskCount` 与副本数相乘即可得到读取任务的最大数量。任务总数（包括读取任务和发布任务）会高于读取任务的最大数量。详见[容量规划](../ingestion/supervisor.md#capacity-planning)。当 `taskCount` 大于 Kafka 分区数或 Kinesis 分片数时，实际的读取任务数会小于 `taskCount` 的值。|否|1|
|`replicas`|Integer|副本集的数量，1 表示只有一组任务（无副本）。Druid 总是将任务副本分配给不同的 worker，以便在进程故障时提供容错能力。如需为任务副本分配服务器优先级，请参见 `serverPriorityToReplicas`。|否|1|
|`taskDuration`|ISO 8601 period|任务停止读取并开始发布段之前的时长。|否|`PT1H`|
|`startDelay`|ISO 8601 period|supervisor 开始管理任务之前的等待时间。|否|`PT5S`|
|`period`|ISO 8601 period|决定 supervisor 执行其管理逻辑的频率。注意，supervisor 也会在某些事件发生时运行，例如任务成功、任务失败以及任务达到其持续时间。`period` 的值指定了两次迭代之间的最长时间。|否|`PT30S`|
|`completionTimeout`|ISO 8601 period|在判定某个发布任务失败并终止它之前等待的时长。如果该值过低，任务可能永远无法完成发布。任务的发布计时大约在 `taskDuration` 结束后开始。|否|`PT30M`|
|`lateMessageRejectionStartDateTime`|ISO 8601 date time|配置任务拒绝时间戳早于该日期时间的消息。例如，如果将该属性设为 `2016-01-01T11:00Z`，而 supervisor 在 `2016-01-01T12:00Z` 创建了一个任务，Druid 会丢弃时间戳早于 `2016-01-01T11:00Z` 的消息。如果你的数据流中存在迟到的消息，并且有多个管道需要操作相同的段（例如一个实时摄取管道和一个每晚运行的批量摄取管道），这可以避免并发问题。|否||
|`lateMessageRejectionPeriod`|ISO 8601 period|配置任务拒绝时间戳早于任务创建时间减去该时长的消息。例如，如果将该属性设为 `PT1H`，而 supervisor 在 `2016-01-01T12:00Z` 创建了一个任务，Druid 会丢弃时间戳早于 `2016-01-01T11:00Z` 的消息。如果你的数据流中存在迟到的消息，并且有多个管道需要操作相同的段（例如一个流式摄取管道和一个每晚运行的批量摄取管道），这有助于避免并发问题。迟到消息拒绝相关的属性只能指定其中一个。|否||
|`earlyMessageRejectionPeriod`|ISO 8601 period|配置任务拒绝时间戳晚于任务达到其持续时间之后再加上该时长的消息。例如，如果将该属性设为 `PT1H`，任务持续时间设为 `PT1H`，而 supervisor 在 `2016-01-01T12:00Z` 创建了一个任务，Druid 会丢弃时间戳晚于 `2016-01-01T14:00Z` 的消息。任务有时会运行超过其持续时间，例如在 supervisor 发生故障转移时。|否||
|`stopTaskCount`|Integer|限制 Druid 在任意时刻可以轮换（cycle）的摄取任务数量。如果未设置，Druid 可以同时轮换所有任务。如果设为小于 `taskCount` 的值，集群运行该 supervisor 所需的可用槽位会更少。你可以通过缩减摄取 tier 的规模来节省成本，但这可能导致轮换时间变长和延迟（lag）增加。详见 [`stopTaskCount`](#stoptaskcount)。|否|`taskCount` 的值|
|`boundedStreamConfig`|Object|为有界（一次性）摄取配置 supervisor，并显式指定起始和结束 offset。设置后，supervisor 会创建从 `startSequenceNumbers` 读取到 `endSequenceNumbers` 的任务，并在所有数据摄取完成后自动终止。有界配置与数据源元数据一起存储；如果重启 supervisor，或为同一数据源创建了使用不同 offset 的新 supervisor，它将会失败。如需使用不同的 offset 重试，请使用 supervisor 重置 API 清除元数据，或使用不同的 supervisor ID。适用于数据回填和历史数据重新处理。详见[有界流配置](#bounded-stream-configuration)。|否|null|
|`serverPriorityToReplicas`|Object (`Map<Integer, Integer>`)|服务器优先级到每个优先级副本数的映射。设置后，每个任务副本会被分配一个服务器优先级，对应 Peon 进程上的 `druid.server.priority`，从而可以借助[查询路由策略](../configuration/index.md#query-routing)为混合负载实现查询隔离。如果未配置，则使用 `replicas` 设置，所有任务副本都分配默认优先级 0。<br/><br/>例如，将 `serverPriorityToReplicas` 设为 `{"1": 2, "0": 1}` 时，每个任务组会创建 2 个 `druid.server.priority=1` 的任务副本和 1 个 `druid.server.priority=0` 的任务副本。该配置会随 `taskCount` 按比例扩展。例如，如果 `taskCount` 设为 5，则总共会有 15 个任务：10 个优先级为 1 的任务和 5 个优先级为 0 的任务。如果同时设置了 `replicas` 和 `serverPriorityToReplicas`，则 `serverPriorityToReplicas` 中的副本数之和必须等于 `replicas`。|否|null|

#### 任务自动扩缩容 {#task-autoscaler}

你可以通过 `ioConfig` 对象的 `autoScalerConfig` 属性，为摄取任务配置可选的自动扩缩容行为。

下表列出了 `autoScalerConfig` 的配置属性：

|属性|描述|是否必需|默认值|
|--------|-----------|--------|-------|
|`enableTaskAutoScaler`|启用自动扩缩容。如果未指定，即使 `autoScalerConfig` 不为 null，Druid 也会禁用自动扩缩容。|否|`false`|
|`taskCountMax`|摄取任务的最大数量，必须大于或等于 `taskCountMin`。如果 `taskCountMax` 大于 Kafka 分区数或 Kinesis 分片数，Druid 会将读取任务的最大数量设为 Kafka 分区数或 Kinesis 分片数，并忽略 `taskCountMax`。|是||
|`taskCountMin`|摄取任务的最小数量。启用自动扩缩容后，Druid 会按以下顺序检查配置来计算初始启动的任务数：先 `taskCountStart`，然后是 `ioConfig` 中的 `taskCount`，最后是 `taskCountMin`。|是||
|`taskCountStart`|可选配置，用于指定初始启动的摄取任务数。如果在 POST 提交 supervisor 时提供了 `taskCountStart`，它将优先生效，并且此时 `taskCount` 会被重置为 `taskCountStart`。|否|`taskCount` 或 `taskCountMin`|
|`minScaleUpDelay`|两次扩容操作之间的最小冷却时长，以 ISO-8601 duration 字符串指定。如果未设置，则回退到 `minTriggerScaleActionFrequencyMillis`。|否||
|`minScaleDownDelay`|两次缩容操作之间的最小冷却时长，以 ISO-8601 duration 字符串指定。如果未设置，则回退到 `minTriggerScaleActionFrequencyMillis`。|否||
|`minTriggerScaleActionFrequencyMillis`|**已弃用。** 请改用 `minScaleUpDelay` 和 `minScaleDownDelay`。两次扩缩容操作之间的最小时间间隔（毫秒），在未设置基于 Duration 的字段时作为回退值。|否|600000|
|`autoScalerStrategy`|自动扩缩容算法。Druid 支持 `lagBased` 和 `costBased` 两种策略。详见[自动扩缩容策略](#autoscaler-strategy)。|否|`lagBased`|
|`stopTaskCountRatio`|`ioConfig.stopTaskCount` 的可变版本，有效范围为 (0.0, 1.0]。使稳定状态下可停止任务的最大数量与当前运行的任务数成比例。|否||

##### 自动扩缩容策略 {#autoscaler-strategy}

**1. 基于延迟的自动扩缩容策略**

:::info
与 Kafka 索引服务不同，Kinesis 报告的延迟指标是当前序列号与最新序列号之间以毫秒计的时间差，而不是消息数。
:::

下表列出了与 `lagBased` 自动扩缩容策略相关的配置属性：

|属性|描述|是否必需|默认值|
|--------|-----------|--------|-------|
|`lagCollectionIntervalMillis`|Druid 采集延迟指标点的时间周期。|否|30000|
|`lagCollectionRangeMillis`|延迟采集的总时间窗口。与 `lagCollectionIntervalMillis` 配合使用，指定采集延迟指标点的间隔。|否|600000|
|`scaleOutThreshold`|扩容操作的阈值。|否|6000000|
|`triggerScaleOutFractionThreshold`|当高于 `scaleOutThreshold` 的延迟点所占比例达到 `triggerScaleOutFractionThreshold` 时，触发扩容操作。|否|0.3|
|`scaleInThreshold`|缩容操作的阈值。|否|1000000|
|`triggerScaleInFractionThreshold`|当低于 `scaleOutThreshold` 的延迟点所占比例达到 `triggerScaleInFractionThreshold` 时，触发缩容操作。|否|0.9|
|`scaleActionStartDelayMillis`|supervisor 启动后，到第一次检查扩缩容逻辑之前延迟的毫秒数。|否|300000|
|`scaleActionPeriodMillis`|检查是否触发扩缩容操作的频率（毫秒）。|否|60000|
|`scaleInStep`|缩容时一次减少的任务数。|否|1|
|`scaleOutStep`|扩容时一次增加的任务数。|否|2|
|`lagAggregate`|用于计算扩缩容决策所依据的延迟指标的聚合函数。可选值为 `MAX`、`SUM` 和 `AVERAGE`。|否|`SUM`|

以下示例展示了使用 `lagBased` 自动扩缩容的 supervisor 规范：

<details>
  <summary>点击查看示例</summary>

```json
{
  "type": "kinesis",
  "dataSchema": {
    "dataSource": "metrics-kinesis",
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
    "autoScalerConfig": {
      "enableTaskAutoScaler": true,
      "taskCountMax": 6,
      "taskCountMin": 2,
      "minScaleUpDelay": "PT10M",
      "minScaleDownDelay": "PT10M",
      "autoScalerStrategy": "lagBased",
      "lagCollectionIntervalMillis": 30000,
      "lagCollectionRangeMillis": 600000,
      "scaleOutThreshold": 600000,
      "triggerScaleOutFractionThreshold": 0.3,
      "scaleInThreshold": 100000,
      "triggerScaleInFractionThreshold": 0.9,
      "scaleActionStartDelayMillis": 300000,
      "scaleActionPeriodMillis": 60000,
      "scaleInStep": 1,
      "scaleOutStep": 2
    },
    "inputFormat": {
      "type": "json"
    },
    "endpoint": "kinesis.us-east-1.amazonaws.com",
    "taskCount": 1,
    "replicas": 1,
    "taskDuration": "PT1H"
  },
  "tuningConfig": {
    "type": "kinesis",
    "maxRowsPerSegment": 5000000
  }
}
```
</details>

**2. 基于成本的自动扩缩容策略**

基于成本的自动扩缩容会选择使综合成本得分最小的摄取任务数。该得分由两部分组成：

- **延迟成本**：按观测到的处理速率，消化当前积压数据所需的时间。任务越多，该成本越低。
- **空闲成本**：预测的空闲率与约 25% 的目标值之间的差距。任务过于繁忙（资源不足）或过于空闲（资源过剩）都会使得分升高。
最佳点大约是 25% 的空闲率，既能留出余量吸收流量高峰，又不会浪费资源。

在每个评估间隔，Druid 会为每个候选任务数计算得分，并选择总成本最低的那个。

下表列出了与 `costBased` 自动扩缩容策略相关的配置属性：

基于成本的自动扩缩容使用聚合延迟，即所有分区延迟的总和。对于 Kafka 和 Rabbit，延迟以记录数计量；对于 Kinesis，延迟以毫秒计量。请按照流类型所报告的单位设置 `criticalLagThreshold`。

| 属性 | 描述 | 是否必需 | 默认值                   |
|----------|-------------|----------|---------------------------|
|`scaleActionPeriodMillis`|Druid 评估是否需要扩缩容的频率（毫秒）。|否| `120000`（2 分钟）          |
|`lagWeight`|延迟成本相对于空闲成本的权重。值越高，自动扩缩容越倾向于积极增加任务以消化积压。|否| `0.4`                     |
|`idleWeight`|空闲成本相对于延迟成本的权重。值越高，自动扩缩容越倾向于积极移除过剩的任务。|否| `0.6`                     |
|`useTaskCountBoundariesOnScaleUp`|将扩容限制为相对于当前任务数的一小步，避免大幅跃升。禁用后，自动扩缩容可以直接跳到任意任务数。|否| `false`                   |
|`useTaskCountBoundariesOnScaleDown`|将缩容限制为相对于当前任务数的一小步，避免大幅下降。禁用后，自动扩缩容可以直接降到任意任务数。|否| `true`                    |
|`minScaleUpDelay`|一次扩容后到允许下一次扩容之前的最小冷却时间，以 ISO-8601 duration 指定。|否| `PT15M`                   |
|`minScaleDownDelay`|一次缩容后到允许下一次缩容之前的最小冷却时间，以 ISO-8601 duration 指定。|否| `PT30M`                   |
|`scaleDownDuringTaskRolloverOnly`|如果为 `true`，缩容操作会推迟到下一次任务轮转（rollover）时执行，以避免干扰正在进行的摄取。|否| `false`                   |
|`criticalLagThreshold`|设置高延迟和临界延迟控制所使用的聚合延迟阈值。达到 75% 时，自动扩缩容会使用 `highLagCostFactor`，并绕过扩容的任务数边界限制。达到 100% 时，它会跳过成本最小化计算，直接跳到 `taskCountMax`。设置时必须大于 0。该阈值使用聚合延迟的单位：Kafka 和 Rabbit 为记录数，Kinesis 为毫秒。|否|`null`（禁用）|
|`highLagCostFactor`|当聚合延迟达到 `criticalLagThreshold` 的 75% 时应用的成本系数。值越高，高延迟期间的延迟成本越大。必须大于或等于 0。当 `criticalLagThreshold` 为 `null` 时，该属性不起作用。|否|`6.0`|

以下示例展示了使用 `costBased` 自动扩缩容的 supervisor 规范：

<details>
  <summary>点击查看示例</summary>

```json
{
  "ioConfig": {
    "stream": "metrics",
    "autoScalerConfig": {
      "enableTaskAutoScaler": true,
      "autoScalerStrategy": "costBased",
      "taskCountMin": 1,
      "taskCountMax": 10,
      "lagWeight": 0.4,
      "idleWeight": 0.6,
      "minScaleUpDelay": "PT10M",
      "minScaleDownDelay": "PT30M",
      "criticalLagThreshold": 1000000,
      "highLagCostFactor": 6.0
    }
  }
}
```
</details>


#### `stopTaskCount` {#stoptaskcount}

设置 `stopTaskCount` 之前，请注意以下几点：

- 有些操作要求所有任务同时轮换，例如修改 supervisor 规范以及更改 Kafka 分区数。如果任务槽容量不足，这些操作可能导致延迟。
- [任务自动扩缩容](#task-autoscaler)在因任务数变化而关闭任务时会忽略 `stopTaskCount`。任务自动扩缩容需要在任务之间重新分配分区，这要求关闭所有任务。
- 如果将 `stopTaskCount` 设为小于 `taskCount` 的值，Druid 会先轮换运行时间最长的任务，然后再轮换其他任务，直至达到所设的值。

#### 有界流配置 {#bounded-stream-configuration}

使用 `boundedStreamConfig` 可以对特定 offset 范围配置一次性摄取。这适用于回填历史数据，或使用不同配置重新处理数据。

`boundedStreamConfig` 对象包含以下属性：

|属性|类型|描述|是否必需|
|--------|----|-----------|--------|
|`startSequenceNumbers`|Object|分区 ID 到起始 offset 的映射（Kafka 包含该 offset，Kinesis 也包含）。|是|
|`endSequenceNumbers`|Object|分区 ID 到结束 offset 的映射（Kafka 不包含该 offset，Kinesis 包含）。|是|

配置后，supervisor 会：
1. 创建从 `startSequenceNumbers` 开始读取的任务
2. 任务在到达 `endSequenceNumbers` 时自动停止
3. 任务完成后，supervisor 不再创建替代任务
4. 所有任务结束后，supervisor 转为 `COMPLETED` 状态并终止

**元数据一致性：** 有界配置与已做检查点的 offset 一起存储在数据源元数据中。如果你重启 supervisor，或为同一数据源创建使用不同 `boundedStreamConfig` 的新 supervisor，该 supervisor 会报错失败。要使用不同的 offset 开始新的有界摄取，可以：
- 使用 [supervisor 重置 API](../api-reference/supervisor-api.md#reset-a-supervisor) 清除现有元数据
- 使用不同的 supervisor ID

**示例（Kafka）：**

```json
{
  "type": "kafka",
  "spec": {
    "ioConfig": {
      "topic": "my-topic",
      "inputFormat": {
        "type": "json"
      },
      "boundedStreamConfig": {
        "startSequenceNumbers": {
          "0": 1000,
          "1": 2000,
          "2": 1500
        },
        "endSequenceNumbers": {
          "0": 5000,
          "1": 6000,
          "2": 5500
        }
      }
    }
  }
}
```

该配置会摄取分区 0 中 offset 1000-4999、分区 1 中 offset 2000-5999 以及分区 2 中 offset 1500-5499 的数据。

### 调优配置 {#tuning-configuration}

`tuningConfig` 对象是可选的。如果未指定 `tuningConfig` 对象，Druid 会使用默认配置。

下表列出了同时适用于 Kafka 和 Kinesis 摄取方式的 `tuningConfig` 配置属性。
Kafka 和 Kinesis 各自特有的配置属性，请分别参见 [Kafka 调优配置](kafka-ingestion.md#tuning-configuration)和 [Kinesis 调优配置](kinesis-ingestion.md#tuning-configuration)。

|属性|类型|描述|是否必需|默认值|
|--------|----|-----------|--------|-------|
|`type`|String|摄取方式的调优类型代码，取值为 `kafka` 或 `kinesis`。|是||
|`maxRowsInMemory`|Integer|持久化之前累积的行数。该数字表示聚合后的行数，它并不等于输入事件的数量，而是聚合后得到的行数。Druid 使用 `maxRowsInMemory` 来管理所需的 JVM 堆大小。索引时的最大堆内存使用量为 `maxRowsInMemory * (2 + maxPendingPersists)`。通常无需设置此项，但视数据特点而定，如果每行的字节数很少，你可能不希望在内存中存储一百万行，此时应设置该值。|否|150000|
|`maxBytesInMemory`|Long|持久化之前在堆内存中累积的字节数。该值基于对内存使用量的粗略估算，而非实际使用量。通常由 Druid 在内部计算该值。索引时的最大堆内存使用量为 `maxBytesInMemory * (2 + maxPendingPersists)`。|否|最大 JVM 内存的六分之一|
|`skipBytesInMemoryOverheadCheck`|Boolean|`maxBytesInMemory` 的计算会考虑摄取过程中以及每次中间持久化时创建的开销对象。如果要在 `maxBytesInMemory` 检查中排除这些开销对象的字节数，请将 `skipBytesInMemoryOverheadCheck` 设为 `true`。|否|`false`|
|`maxRowsPerSegment`|Integer|一个段中存储的行数，该数字为聚合后的行数。当达到 `maxRowsPerSegment` 或 `maxTotalRows`，或者每经过一个 `intermediateHandoffPeriod` 时（以先发生者为准），就会进行交接。|否|5000000|
|`maxTotalRows`|Long|所有段中聚合的总行数，该数字为聚合后的行数。当达到 `maxRowsPerSegment` 或 `maxTotalRows`，或者每经过一个 `intermediateHandoffPeriod` 时（以先发生者为准），就会进行交接。|否|20000000|
|`intermediateHandoffPeriod`|ISO 8601 period|决定任务交接段频率的时间周期。当达到 `maxRowsPerSegment` 或 `maxTotalRows`，或者每经过一个 `intermediateHandoffPeriod` 时（以先发生者为准），就会进行交接。|否|`P2147483647D`|
|`intermediatePersistPeriod`|ISO 8601 period|决定中间持久化发生频率的时间周期。|否|`PT10M`|
|`maxPendingPersists`|Integer|可处于待处理但尚未开始状态的持久化的最大数量。如果新的中间持久化超出此限制，Druid 会阻塞摄取，直到当前正在运行的持久化完成。可以有一个持久化与摄取并发运行，且不能有持久化排队等待。索引时的最大堆内存使用量为 `maxRowsInMemory * (2 + maxPendingPersists)`。|否|0|
|`indexSpec`|Object|定义索引时使用的段存储格式选项。详见 [IndexSpec](../ingestion/ingestion-spec.md#indexspec)。|否||
|`indexSpecForIntermediatePersists`|Object|定义索引时用于中间持久化临时段的段存储格式选项。你可以使用 `indexSpecForIntermediatePersists` 禁用中间段上的维度/指标压缩，以减少最终合并所需的内存。但是，禁用中间段压缩可能会增加这些中间段在合并为最终发布段之前被使用时的页缓存占用。|否||
|`reportParseExceptions`|Boolean|已弃用。如果为 `true`，Druid 会抛出解析过程中遇到的异常，导致摄取停止。如果为 `false`，Druid 会跳过无法解析的行和字段。将 `reportParseExceptions` 设为 `true` 会覆盖 `maxParseExceptions` 和 `maxSavedParseExceptions` 的现有配置，将 `maxParseExceptions` 设为 0，并将 `maxSavedParseExceptions` 限制为不超过 1。|否|`false`|
|`handoffConditionTimeout`|Long|等待段交接的毫秒数。设为大于或等于 0 的值，0 表示无限期等待。|否|Kafka 为 900000（15 分钟），Kinesis 为 0。|
|`resetOffsetAutomatically`|Boolean|当 offset 不可用时重置分区。如果设为 `true`，Druid 会根据 `useEarliestOffset` 或 `useEarliestSequenceNumber` 的值将分区重置为最早或最新的 offset（为 `true` 时重置为最早，为 `false` 时重置为最新）。如果设为 `false`，Druid 会抛出异常，导致任务失败、摄取停止。出现这种情况时，需要人工干预来纠正，可能需要[重置 supervisor](../api-reference/supervisor-api.md#reset-a-supervisor)。|否|`false`|
|`workerThreads`|Integer|supervisor 用于处理 worker 任务请求/响应以及其他内部异步操作的线程数。|否|`min(10, taskCount)`|
|`chatRetries`|Integer|在判定索引任务无响应之前，Druid 向其重试 HTTP 请求的次数。|否|8|
|`httpTimeout`|ISO 8601 period|等待索引任务返回 HTTP 响应的时长。|否|`PT10S`|
|`shutdownTimeout`|ISO 8601 period|supervisor 在退出前尝试优雅关闭任务时等待的时长。|否|`PT80S`|
|`offsetFetchPeriod`|ISO 8601 period|决定 supervisor 查询流式数据源和索引任务以获取当前 offset 并计算延迟的频率。如果用户指定的值低于最小值 `PT5S`，supervisor 会忽略该值并改用最小值。|否|`PT30S`|
|`segmentWriteOutMediumFactory`|Object|创建段时使用的段写出介质。说明及可用选项请参见 [Peon 附加配置：SegmentWriteOutMediumFactory](../configuration/index.md#segmentwriteoutmediumfactory)。|否|如果未指定，Druid 使用 `druid.peon.defaultSegmentWriteOutMediumFactory.type` 的值。|
|`logParseExceptions`|Boolean|如果为 `true`，Druid 会在发生解析异常时记录一条错误消息，其中包含出错行的相关信息。|否|`false`|
|`maxParseExceptions`|Integer|任务停止摄取并失败之前允许发生的最大解析异常数。设置 `reportParseExceptions` 会覆盖此限制。|否|无限制|
|`maxSavedParseExceptions`|Integer|发生解析异常时，Druid 会记录最近的解析异常。`maxSavedParseExceptions` 限制保存的异常实例数量。任务结束后，可以在[任务完成报告](../ingestion/tasks.md#task-reports)中查看这些保存的异常。设置 `reportParseExceptions` 会覆盖此限制。|否|0|
|`maxColumnsToMerge`|Integer|为发布而合并段时，单个阶段内合并的段数上限。该限制影响待合并的一组段中包含的总列数。如果超出该限制，段合并会分多个阶段进行。无论该设置如何，Druid 每个阶段至少合并 2 个段。|否|-1|

## 启动 supervisor {#start-a-supervisor}

提交 supervisor 规范时，Druid 会启动一个新的 supervisor。
你可以在 Druid Web 控制台的[数据加载器](../operations/web-console.md#data-loader)中提交 supervisor 规范，也可以使用 [Supervisor API](../api-reference/supervisor-api.md) 提交。

下面的截图展示了某个集群中 Web 控制台的 [Supervisors](../operations/web-console.md#supervisors) 视图，该集群有两个 supervisor：

![Supervisors 视图](../en/assets/supervisor-view.png)

supervisor 启动后会持久化保存在所配置的元数据数据库中。多个 supervisor 可以摄取到同一个数据源。详见[多 supervisor 支持](#multi-supervisor-support)。提交与现有 supervisor ID 相同的 supervisor 规范会覆盖之前的规范。

当某个 Overlord 获得领导权时（无论是因为启动，还是因为另一个 Overlord 发生故障），它会为元数据数据库中的每个 supervisor 规范创建一个 supervisor。随后，supervisor 会发现正在运行的索引任务，如果这些任务与 supervisor 的配置兼容，就尝试接管它们。如果不兼容，这些任务会被终止，supervisor 会创建一组新任务。通过这种方式，supervisor 的摄取任务可以在 Overlord 重启和故障转移后继续保留。

### Schema 和配置变更 {#schema-and-configuration-changes}

要变更 schema 或配置，必须提交新的 supervisor 规范。Overlord 会对现有 supervisor 发起优雅关闭。正在运行的 supervisor 通知其任务停止读取并开始发布，然后自行退出。随后，Druid 使用新配置创建新的 supervisor。Druid 在提交更新后的 schema 的同时保留现有的发布任务，并从先前任务的 offset 处启动新任务。
这样，配置变更无需暂停摄取即可生效。

## 状态报告 {#status-report}

supervisor 状态报告包含 supervisor 任务的状态，以及一个以 `recentErrors` 形式报告的、最近抛出的异常数组。
你可以通过 `druid.supervisor.maxStoredExceptionEvents` 配置来控制异常的最大数量。

要在 Web 控制台中查看 supervisor 状态，请进入 **Supervisors** 视图，然后点击 supervisor ID 打开 **Supervisor** 对话框。
点击左侧导航栏中的 **Status** 即可显示状态：

![Supervisor 信息对话框](../en/assets/supervisor-info-dialog.png)

以下示例展示了名为 `social_media` 的 supervisor 的状态：

<details>
  <summary>点击查看示例</summary>

```json
{
  "dataSource": "social_media",
  "stream": "social_media",
  "partitions": 1,
  "replicas": 1,
  "durationSeconds": 3600,
  "activeTasks": [
    {
      "id": "index_kafka_social_media_8ff3096f21fe448_jajnddno",
      "startingOffsets": {
        "0": 0
      },
      "startTime": "2024-01-30T21:21:41.696Z",
      "remainingSeconds": 479,
      "type": "ACTIVE",
      "currentOffsets": {
        "0": 50000
      },
      "lag": {
        "0": 0
      }
    }
  ],
  "publishingTasks": [],
  "latestOffsets": {
    "0": 50000
  },
  "minimumLag": {
    "0": 0
  },
  "aggregateLag": 0,
  "offsetsLastUpdated": "2024-01-30T22:13:19.335Z",
  "suspended": false,
  "healthy": true,
  "state": "RUNNING",
  "detailedState": "RUNNING",
  "recentErrors": []
}
```
</details>

状态报告中有两个属性对应 supervisor 的状态：`state` 和 `detailedState`。`state` 属性包含少量适用于任意类型 supervisor 的通用状态。`detailedState` 属性包含更具描述性、与具体实现相关的状态，可以更深入地了解 supervisor 的活动。

`state` 的可能取值为 `PENDING`、`RUNNING`、`SUSPENDED`、`STOPPING`、`UNHEALTHY_SUPERVISOR` 和 `UNHEALTHY_TASKS`。

下表列出了 `detailedState` 的取值及其对应的 `state`：

|`detailedState`|`state`|描述|
|--------------|-------------------|-----------|
|`UNHEALTHY_SUPERVISOR`|`UNHEALTHY_SUPERVISOR`|supervisor 在之前的 `druid.supervisor.unhealthinessThreshold` 次迭代中均遇到错误。|
|`UNHEALTHY_TASKS`|`UNHEALTHY_TASKS`|最近的 `druid.supervisor.taskUnhealthinessThreshold` 个任务全部失败。|
|`UNABLE_TO_CONNECT_TO_STREAM`|`UNHEALTHY_SUPERVISOR`|supervisor 与流之间存在连接问题，且过去从未成功连接过。|
|`LOST_CONTACT_WITH_STREAM`|`UNHEALTHY_SUPERVISOR`|supervisor 与流之间存在连接问题，但过去曾成功连接过。|
|`PENDING`（仅首次迭代）|`PENDING`|supervisor 已初始化，但尚未开始连接流。|
|`CONNECTING_TO_STREAM`（仅首次迭代）|`RUNNING`|supervisor 正在尝试连接流并更新分区数据。|
|`DISCOVERING_INITIAL_TASKS`（仅首次迭代）|`RUNNING`|supervisor 正在发现已在运行的任务。|
|`CREATING_TASKS`（仅首次迭代）|`RUNNING`|supervisor 正在创建任务并发现状态。|
|`RUNNING`|`RUNNING`|supervisor 已启动任务，正在等待 `taskDuration` 结束。|
|`IDLE`|`IDLE`|由于输入流没有收到任何新数据且现有数据均已读取，supervisor 不再创建任务。|
|`SUSPENDED`|`SUSPENDED`|supervisor 已暂停。|
|`STOPPING`|`STOPPING`|supervisor 正在停止。|

在 supervisor 运行循环的每次迭代中，supervisor 会依次完成以下工作：

1. 获取分区列表，并确定每个分区的起始 offset。如果是继续运行，Druid 使用上次处理到的 offset。对于新的流，Druid 根据 `useEarliestOffset` 属性从流的开头或末尾开始。
2. 发现所有正在写入该 supervisor 数据源的索引任务，如果它们与 supervisor 的配置匹配就接管它们，否则通知它们停止。
3. 向每个受监管的任务发送状态请求，以更新对受监管任务状态的视图。
4. 处理已超过 `taskDuration`、应从读取状态转为发布状态的任务。
5. 处理已完成发布的任务，并通知多余的副本任务停止。
6. 处理已失败的任务，并清理 supervisor 的内部状态。
7. 将健康任务列表与所要求的 `taskCount` 和 `replicas` 配置进行比较，必要时创建额外的任务。

supervisor 在启动后或从暂停中恢复后首次执行该运行循环时，`detailedState` 属性会显示额外的取值（即上表中标记为“仅首次迭代”的值）。这样做是为了暴露
初始化类问题，即 supervisor 无法进入稳定状态的情况。例如，supervisor 无法连接到
流、无法从流中读取数据，或无法与现有任务通信。一旦 supervisor 进入稳定状态，
也就是完整执行一次而未遇到任何问题之后，`detailedState` 会一直显示 `RUNNING`
状态，直到它被停止、被暂停，或达到故障阈值而转为不健康状态。

:::info
对于 Kafka 索引服务，如果 supervisor 尚未收到 Kafka 返回的最新 offset 响应，Druid 可能会将每个分区的 consumer 延迟报告为负值。聚合延迟值始终大于或等于 0。
:::

## SUPERVISORS 系统表 {#supervisors-system-table}

Druid 通过特殊的系统 schema 公开系统信息。你可以查询 `sys.supervisors` 表来获取 supervisor 内部的信息。
以下示例展示了如何按健康状态过滤并获取 supervisor 任务信息：

```sql
SELECT * FROM sys.supervisors WHERE healthy=0;
```

关于 supervisors 系统表的更多信息，请参见 [SUPERVISORS 表](../querying/sql-metadata-tables.md#supervisors-table)。

## 管理 supervisor {#manage-a-supervisor}

你可以通过 Web 控制台或 [Supervisor API](../api-reference/supervisor-api.md) 管理 supervisor。
在 Web 控制台中，进入 **Supervisors** 视图，点击 **Actions** 列中的省略号，然后从弹出的菜单中选择所需的操作。

![Actions 菜单](../en/assets/supervisor-actions.png)

其中部分操作只有在 supervisor 运行时才可用。

### 暂停 {#suspend}

**Suspend** 会暂停正在运行的 supervisor。
暂停的 supervisor 会继续输出日志和指标。
在你恢复 supervisor 之前，索引任务会一直处于暂停状态。
关于如何通过 API 暂停 supervisor，请参见 [Supervisors：暂停正在运行的 supervisor](../api-reference/supervisor-api.md#suspend-a-running-supervisor)。

### 设置 offset {#set-offsets}

:::info
请谨慎执行此操作，因为它可能导致消息被跳过，进而造成数据丢失或数据重复。
:::

**Set offsets** 会重置 supervisor 分区的 offset。
该操作会清除已存储的 offset，并指示 supervisor 从指定的 offset 处恢复读取数据。如果没有已存储的 offset，Druid 会将指定的 offset 保存到元数据存储中。
**Set offsets** 会终止并重新创建指定分区的活动任务，使其从重置后的 offset 开始读取。
对于本次操作中未指定的分区，supervisor 会从上次存储的 offset 处恢复。

关于如何通过 API 重置 offset，请参见 [Supervisors：重置 supervisor 的 offset](../api-reference/supervisor-api.md#reset-offsets-for-a-supervisor)。

### 硬重置 {#hard-reset}

:::info
请谨慎执行此操作，因为它可能导致消息被跳过，进而造成数据丢失或数据重复。
:::

**Hard reset** 会清除 supervisor 元数据，使 supervisor 根据 `useEarliestOffset` 的设置，从最早或最新的可用位置恢复读取数据。**Hard reset** 会终止并重新创建活动任务，使任务从有效位置开始读取。

可使用此操作从因 offset 缺失而导致的停止状态中恢复。

关于如何通过 API 重置 supervisor，请参见 [Supervisors：重置 supervisor](../api-reference/supervisor-api.md#reset-a-supervisor)。

### 终止 {#terminate}

**Terminate** 会停止 supervisor 及其索引任务，并触发这些任务发布其段。终止 supervisor 时，Druid 会在元数据存储中放置一个墓碑（tombstone）标记，防止在重启时重新加载。
已终止的 supervisor 仍存在于元数据存储中，并且可以检索其历史记录。

关于如何通过 API 终止 supervisor，请参见 [Supervisors：终止 supervisor](../api-reference/supervisor-api.md#terminate-a-supervisor)。

## 容量规划 {#capacity-planning}

索引任务运行在 Middle Manager 上，并受 Middle Manager 集群可用资源的限制。尤其需要确保有足够的 worker 容量（通过
`druid.worker.capacity` 属性配置）来支撑 supervisor 规范中的配置。注意，worker 容量由
所有类型的索引任务共享，因此你应规划好 worker 容量，以承担全部索引负载，例如批处理、流式任务和合并任务。如果 worker 容量耗尽，索引任务会排队等待下一个可用的 worker。这可能导致查询返回部分结果，但不会造成数据丢失，前提是这些任务在流清除对应 offset 之前得以运行。

运行中的任务可能处于两种状态之一：读取或发布。任务在 `taskDuration` 定义的时长内保持读取状态，之后转为发布状态。任务会一直保持发布状态，直到生成段、将段推送到深度存储，并由 Historical 服务加载和提供服务，或者直到 `completionTimeout` 到期。

读取任务的数量由 `replicas` 和 `taskCount` 控制。一般情况下，共有 `replicas * taskCount` 个读取任务。例外情况是 `taskCount` 超过 Kinesis 分片数或 Kafka 分区数，此时 Druid 使用分片数或分区数。当 `taskDuration` 到期时，这些任务会转为发布状态，同时创建 `replicas * taskCount` 个新的读取任务。为了让读取任务和发布任务能够并发运行，最低容量应为：

```text
workerCapacity = 2 * replicas * taskCount
```

该值适用于理想情况，即最多只有一组任务在发布，同时另一组任务在读取。
在某些情况下，可能会有多组任务同时发布。当
发布耗时（生成段、推送到深度存储、在 Historical 上加载）大于 `taskDuration` 时就会出现这种情况。这是有效且正确的场景，但需要额外的 worker 容量来支撑。一般来说，最好将 `taskDuration` 设置得足够大，使上一组任务在当前这组任务开始发布之前完成发布。

## 多 supervisor 支持 {#multi-supervisor-support}
Druid 支持多个流 supervisor 摄取到同一个数据源。这意味着你可以让任意数量的流 supervisor（Kafka、Kinesis 等）同时摄取到同一个数据源。
为确保多个 supervisor 的摄取任务之间正确同步，务必在 supervisor 规范的 `context` 字段中设置 `useConcurrentLocks=true`。详见[此处](concurrent-append-replace.md)。

## 了解更多 {#learn-more}

更多信息请参见以下主题：

* [Supervisor API](../api-reference/supervisor-api.md)：了解如何使用 API 管理和监控 supervisor。
* [Apache Kafka 摄取](../ingestion/kafka-ingestion.md)：了解如何从 Apache Kafka 流中摄取数据。
* [Amazon Kinesis 摄取](../ingestion/kinesis-ingestion.md)：了解如何从 Amazon Kinesis 流中摄取数据。
