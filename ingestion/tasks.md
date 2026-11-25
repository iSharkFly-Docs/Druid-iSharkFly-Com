---
title: "任务参考"
sidebar_label: "任务参考"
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

# 任务参考

在 Druid 中，所有与[摄取](index.md)相关的工作都由任务完成。

对于批量摄取，通常使用[任务 API](../api-reference/tasks-api.md) 直接向 Druid 提交任务。对于流式摄取，任务通常由
supervisor 代为提交。

## 任务 API {#task-api}

任务 API 主要在两个地方提供：

- [Overlord](../design/overlord.md) 进程提供 HTTP API，用于提交任务、取消任务、检查任务状态、
查看日志和报告等。完整列表请参阅[任务 API 参考](../api-reference/tasks-api.md)。
- Druid SQL 包含一张 [`sys.tasks`](../querying/sql-metadata-tables.md#tasks-table) 表，提供活跃任务和
最近完成任务的信息。这张表是只读的，所含信息是通过
Overlord API 获取的完整任务报告的一个子集。

<a name="reports"></a>

## 任务报告 {#task-reports}

已完成的任务和正在运行的任务都可以获取报告，其中包含已摄取的行数以及发生的解析异常等信息。

[原生批量任务](native-batch.md)以及 Kafka 和 Kinesis 摄取任务支持报告功能。

### 完成报告 {#completion-report}

任务完成后，如果它支持报告，可以通过以下地址获取其报告：

```
http://<OVERLORD-HOST>:<OVERLORD-PORT>/druid/indexer/v1/task/{taskId}/reports
```

输出示例如下：

```json
{
  "ingestionStatsAndErrors": {
    "taskId": "compact_twitter_2018-09-24T18:24:23.920Z",
    "payload": {
      "ingestionState": "COMPLETED",
      "unparseableEvents": {},
      "rowStats": {
        "determinePartitions": {
          "processed": 0,
          "processedBytes": 0,
          "processedWithError": 0,
          "thrownAway": 0,
          "unparseable": 0
        },
        "buildSegments": {
          "processed": 5390324,
          "processedBytes": 5109573212,
          "processedWithError": 0,
          "thrownAway": 0,
          "unparseable": 0
        }
      },
      "segmentAvailabilityConfirmed": false,
      "segmentAvailabilityWaitTimeMs": 0,
      "recordsProcessed": {
        "partition-a": 5789
      },
      "errorMsg": null
    },
    "type": "ingestionStatsAndErrors"
  },
  "taskContext": {
    "type": "taskContext",
    "taskId": "compact_twitter_2018-09-24T18:24:23.920Z",
    "payload": {
      "forceTimeChunkLock": true,
      "useLineageBasedSegmentAllocation": true
    }
  }
}
```

压缩任务可能会根据输入时间间隔的拆分方式生成多组段输出报告，因此整体报告中包含从每个拆分到对应报告的映射。
报告示例如下：

```json
{
  "ingestionStatsAndErrors_0": {
    "taskId": "compact_twitter_2018-09-24T18:24:23.920Z",
    "payload": {
      "ingestionState": "COMPLETED",
      "unparseableEvents": {},
      "rowStats": {
        "buildSegments": {
          "processed": 5390324,
          "processedBytes": 5109573212,
          "processedWithError": 0,
          "thrownAway": 0,
          "unparseable": 0
        }
      },
      "segmentAvailabilityConfirmed": false,
      "segmentAvailabilityWaitTimeMs": 0,
      "recordsProcessed": null,
      "errorMsg": null
    },
    "type": "ingestionStatsAndErrors"
  },
  "ingestionStatsAndErrors_1": {
   "taskId": "compact_twitter_2018-09-25T18:24:23.920Z",
   "payload": {
    "ingestionState": "COMPLETED",
    "unparseableEvents": {},
    "rowStats": {
     "buildSegments": {
      "processed": 12345,
      "processedBytes": 132456789,
      "processedWithError": 0,
      "thrownAway": 0,
      "unparseable": 0
     }
    },
    "segmentAvailabilityConfirmed": false,
    "segmentAvailabilityWaitTimeMs": 0,
    "recordsProcessed": null,
    "errorMsg": null
   },
   "type": "ingestionStatsAndErrors"
  }
}
```



#### 段可用性字段 {#segment-availability-fields}

对于某些任务类型，索引任务可以在摄取完成后等待新摄取的段变为可查询。下列字段向最终用户说明这次可用性等待的时长和结果。对于批量摄取任务类型，请查阅 `tuningConfig` 文档，确认该任务是否支持可用性等待期。

|字段|描述|
|---|---|
|`segmentAvailabilityConfirmed`|在任务完成之前，该摄取任务生成的所有段是否都已确认可在集群中查询。|
|`segmentAvailabilityWaitTimeMs`|摄取完成后，摄取任务等待新摄取的段变为可查询所用的毫秒数。|
|`recordsProcessed`|摄取任务处理过的分区，以及从每个分区处理的记录数。|


#### 压缩任务段信息字段 {#compaction-task-segment-info-fields}

|字段|描述|
|---|---|
|`segmentsRead`|压缩任务读取的段数。|
|`segmentsPublished`|压缩任务发布的段数。|

### 实时报告 {#live-report}

任务运行期间，可以通过以下地址获取实时报告，其中包含摄取状态、无法解析的事件，以及 1 分钟、5 分钟、15 分钟时间窗口内已处理事件数的移动平均值：

```
http://<OVERLORD-HOST>:<OVERLORD-PORT>/druid/indexer/v1/task/{taskId}/reports
```

输出示例如下：

```json
{
  "ingestionStatsAndErrors": {
    "taskId": "compact_twitter_2018-09-24T18:24:23.920Z",
    "payload": {
      "ingestionState": "RUNNING",
      "unparseableEvents": {},
      "rowStats": {
        "movingAverages": {
          "buildSegments": {
            "5m": {
              "processed": 3.392158326408501,
              "processedBytes": 627.5492903856,
              "unparseable": 0,
              "thrownAway": 0,
              "processedWithError": 0
            },
            "15m": {
              "processed": 1.736165476881023,
              "processedBytes": 321.1906130223,
              "unparseable": 0,
              "thrownAway": 0,
              "processedWithError": 0
            },
            "1m": {
              "processed": 4.206417693750045,
              "processedBytes": 778.1872733438,
              "unparseable": 0,
              "thrownAway": 0,
              "processedWithError": 0
            }
          }
        },
        "totals": {
          "buildSegments": {
            "processed": 1994,
            "processedBytes": 3425110,
            "processedWithError": 0,
            "thrownAway": 0,
            "unparseable": 0
          }
        }
      },
      "errorMsg": null
    },
    "type": "ingestionStatsAndErrors"
  }
}
```

字段说明：

`ingestionStatsAndErrors` 报告提供行数和错误相关的信息。

`ingestionState` 显示任务进行到了摄取的哪一步。可能的状态包括：
- `NOT_STARTED`：任务尚未开始读取任何行
- `DETERMINE_PARTITIONS`：任务正在处理行以确定分区
- `BUILD_SEGMENTS`：任务正在处理行以构建段
- `SEGMENT_AVAILABILITY_WAIT`：任务已发布其段，正在等待这些段变为可用。
- `COMPLETED`：任务已完成工作。

只有批量任务才有 DETERMINE_PARTITIONS 阶段。实时任务（例如 Kafka 索引服务创建的任务）没有 DETERMINE_PARTITIONS 阶段。

`unparseableEvents` 包含由无法解析的输入引起的异常消息列表，有助于找出有问题的输入行。DETERMINE_PARTITIONS 和 BUILD_SEGMENTS 阶段各有一个列表。

`rowStats` map 包含行数相关的信息，每个摄取阶段各有一个条目。各种行数的定义如下：
- `processed`：成功摄取且没有解析错误的行数
- `processedBytes`：任务处理的未压缩字节总数。它报告所有行的总字节大小，即也包括计入 `processedWithError`、`unparseable` 或 `thrownAway` 的行。
- `processedWithError`：已摄取但在一个或多个列中包含解析错误的行数。这通常发生在输入行结构可解析但列类型无效的情况下，例如为数值列传入非数字的 String 值。
- `thrownAway`：被跳过的行数。这包括时间戳超出摄取任务所定义时间间隔的行，以及被 [`transformSpec`](ingestion-spec.md#transformspec) 过滤掉的行，但不包括因用户显式配置而跳过的行。例如，CSV 格式中因 `skipHeaderRows` 或 `hasHeaderRow` 而跳过的行不计入其中。
- `unparseable`：完全无法解析而被丢弃的行数。它统计结构无法解析的输入行，例如在使用 JSON 输入格式时传入非 JSON 数据。

`errorMsg` 字段显示导致任务失败的错误描述信息。如果任务成功，该字段为 null。

## 实时报告 {#live-reports}

### 行统计 {#row-stats}

[原生批量任务](native-batch.md)以及 Kafka 和 Kinesis 摄取任务支持在任务运行期间获取行统计信息。

可以向运行任务的 Peon 上的以下 URL 发送 GET 请求来访问实时报告：

```
http://<middlemanager-host>:<worker-port>/druid/worker/v1/chat/{taskId}/rowStats
```

报告示例如下。`movingAverages` 部分包含四个行计数器增量的 1 分钟、5 分钟和 15 分钟移动平均值，这些计数器的定义与完成报告中的相同。`totals` 部分显示当前的总数。

```json
{
  "movingAverages": {
    "buildSegments": {
      "5m": {
        "processed": 3.392158326408501,
        "processedBytes": 627.5492903856,
        "unparseable": 0,
        "thrownAway": 0,
        "processedWithError": 0
      },
      "15m": {
        "processed": 1.736165476881023,
        "processedBytes": 321.1906130223,
        "unparseable": 0,
        "thrownAway": 0,
        "processedWithError": 0
      },
      "1m": {
        "processed": 4.206417693750045,
        "processedBytes": 778.1872733438,
        "unparseable": 0,
        "thrownAway": 0,
        "processedWithError": 0
      }
    }
  },
  "totals": {
    "buildSegments": {
      "processed": 1994,
      "processedBytes": 3425110,
      "processedWithError": 0,
      "thrownAway": 0,
      "unparseable": 0
    }
  }
}
```

对于 Kafka 索引服务，向以下 Overlord API 发送 GET 请求，可以获取该 supervisor 所管理的每个任务的实时行统计报告，并返回一份合并后的报告。

```
http://<OVERLORD-HOST>:<OVERLORD-PORT>/druid/indexer/v1/supervisor/{supervisorId}/stats
```

响应结构是一个嵌套 map：外层键是 **任务组 ID**，内层键是 **任务 ID**，每个任务映射到它的行统计数据。完整的 schema 以及面向自动化客户端的指导请参阅 [Supervisor API](../api-reference/supervisor-api.md)。

### 无法解析的事件 {#unparseable-events}

可以向以下 Peon API 发送 GET 请求，从正在运行的任务中获取最近遇到的无法解析事件的列表：

```
http://<middlemanager-host>:<worker-port>/druid/worker/v1/chat/{taskId}/unparseableEvents
```

注意，并非所有任务类型都支持此功能。目前只有
非并行的[原生批量任务](native-batch.md)（类型为 `index`）以及 Kafka
和 Kinesis 索引服务创建的任务支持。

<a name="locks"></a>

## 任务锁系统 {#task-lock-system}

本节介绍 Druid 中的任务锁系统。Druid 的锁系统
与版本系统紧密耦合，以保证已摄取数据的正确性。

### 段之间的“遮蔽” {#overshadowing-between-segments}

你可以运行任务来覆盖已有数据。覆盖任务创建的段会 _遮蔽_（overshadow）已有的段。
注意，遮蔽关系只在同一时间块、同一数据源内成立。
被遮蔽的段不会参与查询处理，从而过滤掉过时的数据。

每个段都有一个 _主_ 版本和一个 _次_ 版本。主版本
表示为 [`"yyyy-MM-dd'T'hh:mm:ss"`](https://www.joda.org/joda-time/apidocs/org/joda/time/format/DateTimeFormat) 格式的时间戳，
而次版本是一个整数。这些主版本和次版本
用于确定段之间的遮蔽关系，规则如下。

满足以下条件时，段 `s1` 遮蔽另一个段 `s2`：

- `s1` 的主版本高于 `s2`，或者
- `s1` 的主版本与 `s2` 相同，且次版本更高。

下面是一些示例。

- 主版本为 `2019-01-01T00:00:00.000Z`、次版本为 `0` 的段，会遮蔽
 主版本为 `2018-01-01T00:00:00.000Z`、次版本为 `1` 的另一个段。
- 主版本为 `2019-01-01T00:00:00.000Z`、次版本为 `1` 的段，会遮蔽
 主版本为 `2019-01-01T00:00:00.000Z`、次版本为 `0` 的另一个段。

### 加锁 {#locking}

如果你运行两个或更多为同一数据源、同一时间块生成段的 [Druid 任务](./tasks.md)，
生成的段可能会相互遮蔽，从而导致查询结果不正确。

为了避免这个问题，任务在 Druid 中创建任何段之前都会尝试获取锁。
锁有两种类型，即 _时间块锁_ 和 _段锁_。

使用时间块锁时，任务会锁定数据源中生成的段将要写入的整个时间块。
例如，假设有一个任务要把数据摄取到 `wikipedia` 数据源的 `2019-01-01T00:00:00.000Z/2019-01-02T00:00:00.000Z` 时间块中。
使用时间块锁时，该任务会在创建任何段之前锁定 `wikipedia` 数据源的整个 `2019-01-01T00:00:00.000Z/2019-01-02T00:00:00.000Z` 时间块。
只要它持有该锁，其他任务就无法为同一数据源的同一时间块创建段。
使用时间块锁创建的段的主版本 _高于_ 已有的段，其次版本始终为 `0`。

使用段锁时，任务锁定的是单个段而不是整个时间块。
因此，如果两个或更多任务读取的是不同的段，
它们就可以同时为同一数据源的同一时间块创建段。
例如，Kafka 索引任务和压缩任务总是可以同时向同一数据源的同一时间块写入段。
这是因为 Kafka 索引任务总是追加新段，而压缩任务总是覆盖已有的段。
使用段锁创建的段具有 _相同_ 的主版本和 _更高_ 的次版本。

:::info
 段锁已被弃用。它可能存在未知的 bug，进而导致查询结果不正确。
:::

要启用段锁，可能需要在[任务上下文](#context)中将 `forceTimeChunkLock` 设为 `false`。
取消设置 `forceTimeChunkLock` 后，任务会自动选择合适的锁类型。
请注意，段锁并非总是可用。最常见的强制使用时间块锁的场景是
覆盖任务更改了段粒度。
此外，只有原生索引任务和 Kafka/Kinesis 索引任务支持段锁。

任务上下文中的 `forceTimeChunkLock` 只作用于单个任务。
如果想为所有任务取消该设置，需要在 [Overlord 配置](../configuration/index.md#overlord-operations)中将 `druid.indexer.tasklock.forceTimeChunkLock` 设为 false。

如果两个或更多任务尝试为同一数据源中相互重叠的时间块获取锁，锁请求就可能相互冲突。
注意，不同类型的锁之间也可能发生锁冲突。

发生锁冲突时的行为取决于[任务优先级](#lock-priority)。
如果发出冲突锁请求的所有任务优先级相同，则最先发出请求的任务获得锁，
其他任务会等待该任务释放锁。

如果低优先级任务晚于高优先级任务请求锁，
该任务同样会等待高优先级任务释放锁。
如果高优先级任务晚于低优先级任务请求锁，
该任务会 _抢占_ 低优先级任务。低优先级任务的锁
会被撤销，高优先级任务则获得一个新锁。

这种锁抢占可以在任务运行期间的任何时刻发生，
唯独任务在临界区中 _发布段_ 时除外。段发布完成后，其锁会再次变为可抢占。

注意，同一 groupId 的任务共享锁。
例如，同一 supervisor 下的 Kafka 索引任务具有相同的 groupId，并彼此共享所有锁。

<a name="priority"></a>

### 锁优先级 {#lock-priority}

每种任务类型都有不同的默认锁优先级。下表列出了不同任务类型的默认优先级。数字越大，优先级越高。

|任务类型|默认优先级|
|---------|----------------|
|实时索引任务|75|
|批量索引任务，包括[原生批量](native-batch.md)和 [SQL](../multi-stage-query/index.md)|50|
|合并/追加/压缩任务|25|
|其他任务|0|

你可以按如下方式在任务上下文中设置优先级，以覆盖任务的默认优先级。

```json
"context" : {
  "priority" : 100
}
```
<a name="actions"></a>

## 任务操作 {#task-actions}

任务操作（task action）是任务在其生命周期中执行的 Overlord 操作。一些典型的任务操作如下：
- `lockAcquire`：为任务获取某个时间间隔上的时间块锁
- `lockRelease`：释放任务在某个时间间隔上获取的锁
- `segmentTransactionalInsert`：在单个事务中发布任务创建的新段，并可选择覆盖和/或删除已有的段
- `segmentAllocate`：为任务分配待定段（pending segment）以写入行

### 批处理 `segmentAllocate` 操作 {#batching-segmentallocate-actions}

在存在多个并发任务的集群中，Overlord 上的 `segmentAllocate` 操作可能需要很长时间才能完成，导致 `task/action/run/time` 出现尖峰。这可能会在任务等待段分配期间造成摄取延迟不断累积。
此类尖峰的根本原因可能是以下一项或多项：
- 多个并发任务尝试为同一数据源和时间间隔分配段
- 对段表和待定段表发起了大量元数据调用
- 获取分配段所需的任务锁时存在并发限制

由于争用通常源于多个任务为同一数据源和时间间隔分配段，你可以通过把这些操作合并为批次来缩短运行时间。
要在 Overlord 上启用批量段分配，请将 `druid.indexer.tasklock.batchSegmentAllocation` 设为 `true`。更多详情请参阅 [Overlord 配置](../configuration/index.md#overlord-operations)。

<a name="context"></a>

## 上下文参数 {#context-parameters}

任务上下文用于对单个任务进行各种配置。
请在摄取规范的 `context` 字段中指定任务上下文配置。
配置[自动压缩](../data-management/automatic-compaction.md)时，请在 `taskContext` 而不是 `context` 中设置任务上下文配置。
这些设置会传入发往 Middle Manager 的压缩任务的 `context` 字段。

以下参数适用于所有任务类型。

|属性|描述|默认值|
|--------|-------|-----------|
|`forceTimeChunkLock`|_将此项设为 false 仍处于实验阶段。_<br/> 强制使用时间块锁。为 `true` 时，此参数会覆盖 Overlord 运行时属性 `druid.indexer.tasklock.forceTimeChunkLock`（参见 [Overlord 配置](../configuration/index.md#overlord-operations)）。如果此参数和该运行时属性都不为 `true`，每个任务会自动选择要使用的锁类型。更多详情请参阅[加锁](#locking)。|`true`|
|`priority`|任务优先级|取决于任务类型。更多详情请参阅[优先级](#priority)。|
|`storeCompactionState`|让任务把所创建段的压缩状态存储到元数据存储中。为 `true` 时，任务创建的段会在段元数据中填充 `lastCompactionState`。压缩任务会自动设置此参数。|压缩任务为 `true`，其他任务类型为 `false`|
|`storeEmptyColumns`|让任务在摄取期间存储空列。为 `true` 时，Druid 会存储 [`dimensionsSpec`](ingestion-spec.md#dimensionsspec) 中指定的每一列。为 `false` 时，引用空列的 Druid SQL 查询会失败。如果打算保持 `storeEmptyColumns` 禁用，应当为空列摄取占位数据，或者不对空列进行查询。<br/><br/>在任务上下文中设置时，`storeEmptyColumns` 会覆盖系统属性 [`druid.indexer.task.storeEmptyColumns`](../configuration/index.md#additional-peon-configuration)。|`true`|
|`taskLockTimeout`|任务锁超时时间，单位为毫秒。更多详情请参阅[加锁](#locking)。<br/><br/>任务获取锁时会通过 HTTP 发送请求，并一直等待，直到收到包含锁获取结果的响应。因此，如果 `taskLockTimeout` 大于 Overlord 的 `druid.server.http.maxIdleTime`，可能会出现 HTTP 超时错误。|300000|
|`useLineageBasedSegmentAllocation`|为使用动态分区的原生并行任务启用新的基于血缘（lineage）的段分配协议。从 0.19 到 0.21 之间的某个 Druid 版本滚动升级到 Druid 0.22 或更高版本期间，应关闭此选项。升级完成后，必须将其设为 `true` 以确保数据正确。|0.21 及更早版本为 `false`，0.22 及更高版本为 `true`|
|`lookupLoadingMode`|控制任务中 lookup 的加载行为。此属性支持三个值：`ALL` 模式加载所有 lookup，`NONE` 模式不加载任何 lookup，`ONLY_REQUIRED` 模式加载通过上下文键 `lookupsToLoad` 指定的 lookup。对于 `MSQ` 和 `kill` 任务，不得指定此属性，因为任务引擎会对 `MSQWorkerTask` 强制使用 `ONLY_REQUIRED` 模式，对 `MSQControllerTask` 和 `kill` 任务强制使用 `NONE` 模式。|`ALL`|
|`lookupsToLoad`|要在任务中加载的 lookup 名称列表。只有当 `lookupLoadingMode` 设为 `ONLY_REQUIRED` 时才需要此属性。对于 `MSQWorkerTask` 类型，要加载的 lookup 名称由控制器任务通过解析 SQL 来确定。|`null`|
|`subTaskTimeoutMillis`|取消长时间运行的子任务之前等待的最长时间（毫秒）。仅适用于 `index_parallel` 任务和 `compact` 任务（以并行模式运行时）。设为 0 表示不超时（无限等待）。|0（无限制）|

## 任务日志 {#task-logs}

摄取任务在运行时会生成日志。你可以配置 Druid 在任务完成后把这些日志推送到存储库中长期保存。

任务提交到 Overlord 后，会保持 `WAITING` 状态，直到获取到锁。随后，在任务真正开始执行之前，Worker 槽位分配处于 `PENDING` 状态。

接着，任务开始在 Middle Manager（或 Indexer）的本地目录中创建日志，位置是 [`druid.worker.baseTaskDirs`](../configuration/index.md#middle-manager-configuration) 下对应 `taskId` 的 `log` 目录。

任务完成时（无论成功还是失败），Middle Manager（或 Indexer）都会把任务日志文件推送到 [`druid.indexer.logs`](../configuration/index.md#task-logging) 所指定的位置。

Druid Web 控制台上的任务日志是通过 Overlord 上的一个 [API](../api-reference/service-status-api.md#overlord) 获取的。它会自动检测日志文件所在位置（Middle Manager / Indexer 上或长期存储中），并将其返回。

如果在长期存储中看不到日志文件，说明出现了以下情况之一：

- Middle Manager / Indexer 未能把日志文件推送到深度存储，或者
- 任务没有完成。

你可以在本地查看 Middle Manager / Indexer 的日志，确认是否发生了推送失败。如果没有，请查看 Overlord 自身的进程日志，了解任务为何在启动前就失败了。

:::info
 如果以远程模式运行索引服务，任务日志必须存储在 S3、Azure Blob Store、Google Cloud Storage 或 HDFS 中。
:::

你可以通过设置[配置](../configuration/index.md#task-logging)中的 `druid.indexer.logs.kill` 系列属性，以毫秒为单位配置日志的保留期。随后，Overlord 会自动管理日志目录中的任务日志以及元数据存储中任务相关表的条目。

:::info
 自动删除日志文件通常基于后端存储中日志文件的“修改”时间戳。如果 Druid 进程与长期存储之间存在较大的时钟偏差，可能会导致意外行为。
:::

## 配置任务存储大小 {#configuring-task-storage-sizes}

任务在运行期间有时需要使用本地磁盘来存储数据。例如，实时摄取任务需要接收用于广播连接（broadcast join）的广播段，或者多阶段查询作业需要存放中间数据集。

任务存储大小通过以下三个属性共同配置：
1. `druid.worker.capacity`：即“任务槽数”
2. `druid.worker.baseTaskDirs`：即用于任务存储的目录列表。
3. `druid.worker.baseTaskDirSize`：即每个存储位置上可使用的存储量

虽然看起来一个任务可能会使用多个目录，但对于任何给定任务，只会使用基础目录列表中的一个目录，因此每个任务只会分配到一个目录作为临时空间。

分配给任一任务的实际空间大小，是通过确定能让所有任务槽获得同等磁盘存储量的最大值来计算的。例如，有 5 个槽位、2 个目录（A 和 B）、每个目录大小为 300 GB 时，3 个槽位分配给目录 A，2 个槽位分配给目录 B，每个槽位可使用 100 GB。

## 所有任务类型 {#all-task-types}

### `index_parallel` {#index-parallel}

请参阅[原生批量摄取（并行任务）](native-batch.md)。

### `index_kafka` {#index-kafka}

由[基于 Kafka 的摄取 supervisor](../ingestion/kafka-ingestion.md)
代表你自动提交。

### `index_kinesis` {#index-kinesis}

由[基于 Kinesis 的摄取 supervisor](../ingestion/kinesis-ingestion.md)
代表你自动提交。

### `compact` {#compact}

压缩任务会合并给定时间间隔内的所有段。详情请参阅
[压缩](../data-management/compaction.md)文档。

### `kill` {#kill}

Kill 任务会删除特定段的所有元数据，并将这些段从深度存储中移除。
详情请参阅[删除数据](../data-management/delete.md)文档。
