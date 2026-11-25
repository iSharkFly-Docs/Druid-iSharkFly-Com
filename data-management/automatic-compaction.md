---
title: "自动压缩"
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

# 自动压缩

在 Apache&circledR; Druid 中，压缩（compaction）是一种特殊的摄取任务，它从某个 Druid 数据源读取数据，再写回同一个数据源。一个常见的用例是在摄取之后[优化段的大小](../operations/segment-optimization.md)，以提升查询性能。自动压缩（automatic compaction，也称 auto-compaction）是指由 Druid 自身发起并自动执行压缩任务的机制。除了自动压缩之外，你还可以使用 Overlord API 执行[手动压缩](./manual-compaction.md)。

:::info
 自动压缩会跳过段粒度为 `ALL` 的数据源。
:::

在 Druid 中运行自动压缩有两种方式：

* **Overlord 上的压缩 supervisor**（推荐）：响应更及时，支持 MSQ 任务引擎，并且可以通过 supervisor 框架更方便地进行管理。请参阅[使用压缩 supervisor 进行自动压缩](#auto-compaction-using-compaction-supervisors)。
* **Coordinator 职责**：另一种方式，以 Coordinator 职责（duty）的形式运行压缩。请参阅[使用 Coordinator 职责进行自动压缩](#auto-compaction-using-coordinator-duties)。

作为最佳实践，你应该为所有 Druid 数据源设置自动压缩。在需要分配更多系统资源的情况下，你可以手动运行压缩任务。例如，你可以选择并行运行多个压缩任务，对一个已有数据源进行首次压缩。更多细节和用例请参阅[压缩](compaction.md)。

本文介绍如何为 Druid 集群设置自动压缩。自动压缩的常见用例请参阅[示例](#examples)。

## 自动压缩语法 {#auto-compaction-syntax}

你可以动态配置自动压缩，无需重启 Druid。
自动压缩系统使用以下语法：

```json
{
    "dataSource": <task_datasource>,
    "ioConfig": <IO config>,
    "dimensionsSpec": <custom dimensionsSpec>,
    "transformSpec": <custom transformSpec>,
    "metricsSpec": <custom metricsSpec>,
    "tuningConfig": <parallel indexing task tuningConfig>,
    "granularitySpec": <compaction task granularitySpec>,
    "skipOffsetFromLatest": <time period to avoid compaction>,
    "skipIntervals": <list of time intervals to avoid compaction>,
    "taskPriority": <compaction task priority>,
    "taskContext": <task context>
}
```

自动压缩配置中的大多数字段都与典型的 [Druid 摄取规范](../ingestion/ingestion-spec.md)相对应。
以下属性仅适用于自动压缩：
* `skipOffsetFromLatest`
* `skipIntervals`
* `taskPriority`
* `taskContext`

由于自动压缩系统是在手动压缩任务之上提供的一个管理层，
因此自动压缩配置中不包含典型 Druid 摄取规范里那些特定于任务的属性。
以下属性由自动压缩系统自动设置：
* `type`：设为 `compact`。
* `id`：根据任务类型、数据源名称、时间间隔和时间戳生成。任务 ID 以 `auto` 为前缀。
* `context`：根据用户提供的 `taskContext` 设置。

压缩任务通常会在启动任何子任务之前获取所有[相关的段](manual-compaction.md#compaction-io-configuration)，
*除非*以下属性全部设置为非 null 值。强烈建议将它们设置为非 null 值，
以便最大限度地提升自动压缩所启动的 `compact` 任务的性能，并尽量减少其磁盘占用：

- [`granularitySpec`](manual-compaction.md#compaction-granularity-spec)，其中 `segmentGranularity`、`queryGranularity` 和 `rollup` 均为非 null 值
- [`dimensionsSpec`](manual-compaction.md#compaction-dimensions-spec)
- `metricsSpec`

有关自动压缩配置中各个规范的更多细节，请参阅[自动压缩动态配置](../configuration/index.md#automatic-compaction-dynamic-configuration)。

## 使用压缩 supervisor 进行自动压缩 {#auto-compaction-using-compaction-supervisors}

:::info
如需进行更高级的基于时间的数据生命周期管理，例如随着数据变旧而粗化段粒度、删除旧行或更改压缩格式，请参阅[级联重新索引](cascading-reindexing.md)。
:::

运行自动压缩的推荐方式是使用 Overlord 上的压缩 supervisor。压缩 supervisor 具有以下优势：

* 可以借助 supervisor 框架获取自动压缩的相关信息，例如状态
* 更容易暂停或恢复某个数据源的压缩
* 既可以使用原生压缩引擎，也可以使用 [MSQ 任务引擎](#use-msq-for-auto-compaction)
* 响应更及时，一旦有可用的压缩槽就会提交任务
* 跟踪压缩任务状态，避免反复压缩同一个时间间隔
* 可以配置为在元数据存储中存储压缩指纹（fingerprint），而不是完整的压缩状态
* 通过[碎片最多优先策略](../api-reference/automatic-compaction-api.md#compaction-policy-mostfragmentedfirst)支持minor 压缩

要使用压缩 supervisor，请将自动压缩配置作为 supervisor 规范提交。将 `type` 设为 `autocompact`，并把自动压缩配置放在 `spec` 中。

要提交自动压缩任务，你可以通过 [Web 控制台](#manage-compaction-supervisors-with-the-web-console)或 [supervisor API](#manage-compaction-supervisors-with-supervisor-apis) 提交 supervisor 规范。


### 使用 Web 控制台管理压缩 supervisor {#manage-compaction-supervisors-with-the-web-console}

要为使用 MSQ 任务引擎的自动压缩提交 supervisor 规范，请执行以下步骤：

1. 在 Web 控制台中，进入 **Supervisors** 选项卡。
1. 点击 **...** > **Submit JSON supervisor**。
1. 在对话框中填写以下内容：
     - supervisor 规范的类型，即设置 `"type": "autocompact"`
     - 压缩配置，将其添加到 `spec` 字段中
    ```json
    {
     "type": "autocompact",
     "spec": {
       "dataSource": YOUR_DATASOURCE,
       "tuningConfig": {...},
       "granularitySpec": {...},
       "engine": &lt;native|msq&gt;,
       ...
    }
    ```
1. 提交该 supervisor。

要停止自动压缩任务，请通过 UI 或 API 暂停或终止该 supervisor。

### 使用 supervisor API 管理压缩 supervisor {#manage-compaction-supervisors-with-supervisor-apis}

以 supervisor 任务的形式提交自动压缩，所用的端点与流式摄取的 supervisor 任务相同。

以下示例为 `wikipedia` 数据源配置自动压缩：

```sh
curl --location --request POST 'http://localhost:8081/druid/indexer/v1/supervisor' \
--header 'Content-Type: application/json' \
--data-raw '{
   "type": "autocompact",                     // required
   "suspended": false,                        // optional 
   "spec": {                                  // required
       "dataSource": "wikipedia",             // required
       "tuningConfig": {...},                 // optional
       "granularitySpec": {...},              // optional
       "engine": <native|msq>,                // optional
       ...
   }
}'
```

注意，如果省略 `spec.engine`，Druid 会使用默认的压缩引擎。你可以通过在[压缩动态配置](../api-reference/automatic-compaction-api.md#update-cluster-level-compaction-config)中设置 `engine` 来控制默认压缩引擎。如果 `spec.engine` 和压缩动态配置中的 `engine` 都被省略，Druid 默认使用 `native` 引擎。

要停止自动压缩任务，请通过 UI 或 API 暂停或终止该 supervisor。

### 使用 MSQ 进行自动压缩 {#use-msq-for-auto-compaction}

如果将自动压缩配置为使用压缩 supervisor，就可以使用 MSQ 任务引擎作为压缩引擎。要使用 MSQ 任务引擎进行自动压缩，请确保满足以下要求：

* 在 Overlord 上启用[增量段元数据缓存](../configuration/index.md#metadata-retrieval)。
* 启用[使用压缩 supervisor 进行自动压缩](#auto-compaction-using-compaction-supervisors)。
* 更新[压缩动态配置](../api-reference/automatic-compaction-api.md#update-cluster-level-compaction-config)，将 `engine` 设为 `msq`，使 MSQ 任务引擎成为所有压缩 supervisor 的默认压缩引擎。
  * 或者，你也可以在相应数据源的压缩 supervisor 中将 `spec.engine` 设为 `msq`，以覆盖默认引擎。
* 至少有两个可用的压缩任务槽，或者将 `spec.taskContext.maxNumTasks` 设为 2 或更大。MSQ 任务引擎至少需要两个任务才能运行：一个 controller 任务和一个 worker 任务。

为数据源配置自动压缩时，你可以在 `spec.taskContext` 中使用 [MSQ 任务引擎上下文参数](../multi-stage-query/reference.md#context-parameters)，例如使用 `spec.taskContext.maxNumTasks` 参数设置最大任务数。部分 MSQ 任务引擎上下文参数与自动压缩参数重叠。出现重叠时，只设置其中之一即可。


#### MSQ 任务引擎的限制 {#msq-task-engine-limitations}

<!--This list also exists in multi-stage-query/known-issues-->

使用 MSQ 任务引擎进行自动压缩时，请注意以下限制：

- `metricSpec` 字段仅支持部分聚合器。更多信息请参阅[支持的聚合器](#supported-aggregators)。
- 仅支持动态分区和基于范围的分区。
- 当且仅当 `metricSpec` 不为空或 null 时，才将 `rollup` 设为 `true`。
- 只能按字符串维度进行分区，但不支持多值字符串维度。
- `DynamicPartitionsSpec` 不支持 `maxTotalRows` 配置，请改用 `maxRowsPerSegment`。
- 段只能以 `__time` 作为第一列进行排序。

#### 支持的聚合器 {#supported-aggregators}

使用 MSQ 任务引擎的自动压缩只支持满足以下特性的聚合器：
* **可合并性**：能够合并部分聚合结果
* **幂等性**：对列中已经聚合过的值重复运行该聚合器，得到的结果相同

以下 `longSum` 聚合器就是一个例子：

```
{"name": "added", "type": "longSum", "fieldName": "added"}
```

其中，`longSum` 能够合并部分结果，满足可合并性；而输入列和输出列相同（都是 `added`），保证了幂等性。

以下是一些不受支持的聚合器示例，它们至少不满足上述条件之一：

*  `longSum` 聚合器将 `added` 列 rollup 到 `sum_added` 列，并丢弃了输入的 `added` 列。由于后续运行将再也找不到 `added` 列，这违反了幂等性：
    ```
    {"name": "sum_added", "type": "longSum", "fieldName": "added"}
    ```
* 部分 sketch 本身不能用来合并部分聚合结果，需要借助合并聚合器（例如下面的 `HLLSketchBuild` 聚合器就需要 `HLLSketchMerge`），这违反了可合并性：
    ```
    {"name": "added", "type": "HLLSketchBuild", "fieldName": "added"}
    ```
* Count 聚合器，因为它不能用来合并部分聚合结果，而且会 rollup 到另一个 `count` 列并丢弃输入列，同时违反了可合并性和幂等性。
    ```
    {"type": "count", "name": "count"}
    ```


## 使用 Coordinator 职责进行自动压缩 {#auto-compaction-using-coordinator-duties}

除了压缩 supervisor，你还可以使用 Coordinator 职责来运行自动压缩。Coordinator 的[索引周期](../configuration/index.md#data-management) `druid.coordinator.period.indexingPeriod` 控制压缩任务的执行频率。
默认索引周期为 30 分钟，这意味着从启用自动压缩开始，Coordinator 最多在 30 分钟后首次检查需要压缩的段。
这个时间周期还会影响其他 Coordinator 职责，例如清理未使用的段和过期的待处理段。
如需在不影响 `indexingPeriod` 的情况下配置自动压缩的时间周期，请参阅[设置压缩运行频率](#change-compaction-frequency)。

每次调用自动压缩时，Coordinator 都会发起一次[段搜索](../design/coordinator.md#segment-search-policy-in-automatic-compaction)，以确定符合压缩条件的段。
当存在符合条件的段时，Coordinator 会根据可用的 worker 容量发出压缩任务。
如果某个压缩任务的耗时超过索引周期，Coordinator 会等待它完成后，再恢复周期性的段搜索。

你可以通过 Web 控制台或以编程方式通过 API，为数据源配置基于 Coordinator 的自动压缩。
这与手动压缩任务的流程不同，手动压缩任务可以通过 [Web 控制台的 Tasks 视图](../operations/web-console.md)或[任务 API](../api-reference/tasks-api.md) 提交。

要使用基于 Coordinator 的自动压缩，必须满足以下配置要求：

* 更新[压缩动态配置](../api-reference/automatic-compaction-api.md#update-cluster-level-compaction-config)，并设置：
  *  `useSupervisors` 为 `false`
  *  `engine` 为 `native` 以使用原生引擎，因为 Coordinator 不支持将 MSQ 任务引擎用作压缩引擎。

### 使用 Web 控制台管理自动压缩 {#manage-auto-compaction-using-the-web-console}

按以下步骤使用 Web 控制台为数据源启用自动压缩：

1. 在顶部导航栏中点击 **Datasources**。
2. 在 **Compaction** 列中，点击要压缩的数据源对应的编辑图标。
3. 在 **Compaction config** 对话框中配置自动压缩设置。该对话框同时提供表单视图和 JSON 视图。编辑表单会更新 JSON 规范，编辑 JSON 也会更新对应的表单字段（如果存在）。JSON 中没有出现的表单字段表示使用默认值。对于表单中未显示的自动压缩设置，你可以在 JSON 中添加额外属性。自动压缩支持的设置请参阅[配置自动压缩](#auto-compaction-syntax)。
4. 点击 **Submit**。
5. 刷新 **Datasources** 视图。该数据源的 **Compaction** 列会从 "Not enabled" 变为 "Awaiting first run."。

以下截图展示了一个已启用自动压缩的数据源的压缩配置对话框。
![Web 控制台中的压缩配置](../en/assets/compaction-config.png)

要为数据源禁用自动压缩，请在 **Compaction config** 对话框中点击 **Delete**。Druid 不会保留你的自动压缩配置。

### 使用 Coordinator API 管理自动压缩 {#manage-auto-compaction-using-coordinator-apis}

使用[自动压缩 API](../api-reference/automatic-compaction-api.md#manage-automatic-compaction) 配置自动压缩。
要为数据源启用自动压缩，请创建一个包含所需自动压缩设置的 JSON 对象。
自动压缩规范的语法请参阅[配置自动压缩](#auto-compaction-syntax)。
将该 JSON 对象作为 [`POST` 请求](../api-reference/automatic-compaction-api.md#create-or-update-automatic-compaction-configuration)的请求体发送到 `/druid/coordinator/v1/config/compaction`。
以下示例为 `wikipedia` 数据源配置自动压缩：

```sh
curl --location --request POST 'http://localhost:8081/druid/coordinator/v1/config/compaction' \
--header 'Content-Type: application/json' \
--data-raw '{
    "dataSource": "wikipedia",
    "granularitySpec": {
        "segmentGranularity": "DAY"
    }
}'
```

要为数据源禁用自动压缩，请向 `/druid/coordinator/v1/config/compaction/{dataSource}` 发送 [`DELETE` 请求](../api-reference/automatic-compaction-api.md#remove-automatic-compaction-configuration)。将 `{dataSource}` 替换为要禁用自动压缩的数据源名称。例如：

```sh
curl --location --request DELETE 'http://localhost:8081/druid/coordinator/v1/config/compaction/wikipedia'
```

### 更改压缩频率 {#change-compaction-frequency}

如果希望 Coordinator 以比索引周期更高的频率检查压缩，可以创建一个单独的职责组来处理压缩职责。
在 `coordinator/runtime.properties` 文件中设置该职责组的时间周期。
以下示例展示了如何创建一个名为 `compaction` 的职责组，并将自动压缩周期设为 1 分钟：
```
druid.coordinator.dutyGroups=["compaction"]
druid.coordinator.compaction.duties=["compactSegments"]
druid.coordinator.compaction.period=PT60S
```

### 查看 Coordinator 职责的自动压缩统计信息 {#view-coordinator-duty-auto-compaction-stats}

Coordinator 发起自动压缩后，你可以查看数据源的压缩统计信息，包括已压缩和等待压缩的字节数、段数以及时间间隔数。Coordinator 还会根据其[段搜索策略](../design/coordinator.md#segment-search-policy-in-automatic-compaction)，报告不符合压缩条件的总字节数、段数和时间间隔数。

在 Web 控制台中，Datasources 视图会显示自动压缩统计信息。Tasks 视图会显示由自动压缩系统触发的压缩任务的任务信息。

要通过 API 获取统计信息，请向 `/druid/coordinator/v1/compaction/status` 发送 [`GET` 请求](../api-reference/automatic-compaction-api.md#view-automatic-compaction-status)。如需将结果过滤为某个特定数据源，可以将数据源名称作为查询参数传入请求，例如 `/druid/coordinator/v1/compaction/status?dataSource=wikipedia`。


## 避免与摄取冲突 {#avoid-conflicts-with-ingestion}

当压缩任务与摄取相互干扰时，压缩任务可能会被中断。例如，当某个摄取任务需要向一个已被压缩锁定的时间间隔中的段写入数据时，就会发生这种情况。如果持续失败导致压缩无法推进，可以考虑以下策略之一：

* 在数据源和摄取任务上启用[并发追加与替换任务](#enable-concurrent-append-and-replace)。
* 设置 `skipOffsetFromLatest`，降低摄取与压缩发生冲突的可能性。更多细节请参阅[跳过最新段的压缩](#skip-compaction-for-latest-segments)。
* 设置 `skipIntervals`，将特定时间间隔排除在压缩之外，例如当某个回填作业正在向该间隔写入数据，或者该间隔的压缩一直失败时。更多细节请参阅[跳过特定时间间隔的压缩](#skip-compaction-for-specific-intervals)。
* 提高压缩任务相对于摄取任务的优先级值。仅建议高级用户使用。这种方式可能导致摄取作业失败或产生延迟。要更改压缩任务的优先级，请在自动压缩配置中将 `taskPriority` 设为所需的优先级值。有关不同任务类型的优先级值，请参阅[锁优先级](../ingestion/tasks.md#lock-priority)。

### 启用并发追加与替换 {#enable-concurrent-append-and-replace}

借助并发追加与替换，即使在压缩期间，你也可以在向数据源的某个时间间隔追加新数据的同时，安全地替换该间隔中的已有数据。

为此，你需要更新数据源，使其允许并发追加与替换任务：

* 如果使用 API，请在 API 调用中包含以下 `taskContext` 属性：`"useConcurrentLocks": true`
* 如果使用 UI，请在数据源的 **Compaction config** 中启用 **Use concurrent locks**。

你还需要更新该数据源的摄取作业，使其包含任务上下文 `"useConcurrentLocks": true`。

具体做法请参阅[并发追加与替换](../ingestion/concurrent-append-replace.md)。

### 跳过最新段的压缩 {#skip-compaction-for-latest-segments}

Coordinator 按从新到旧的顺序压缩段。在自动压缩配置中，你可以设置一个相对于最新段结束时间的时间段，落在该时间段内的段不会被压缩。将这个值赋给 `skipOffsetFromLatest`。注意，这个偏移量并不是相对于当前时间，而是相对于最新段的时间。例如，如果你想跳过最新段结束时间之前五天内的段，可以设置 `"skipOffsetFromLatest": "P5D"`。

设置 `skipOffsetFromLatest` 时，需要考虑数据流接收迟到数据的频率。如果数据流只是偶尔收到迟到数据，即使有数据在 `skipOffsetFromLatest` 窗口之外被摄取，自动压缩系统也能稳健地压缩你的数据。对于大多数实时流式摄取用例，将 `skipOffsetFromLatest` 设为几个小时或一天是合理的。

### 跳过特定时间间隔的压缩 {#skip-compaction-for-specific-intervals}

除了 `skipOffsetFromLatest`，你还可以将 `skipIntervals` 设置为一组需要排除在压缩之外的时间间隔。任何与这些间隔重叠的候选压缩间隔都会被跳过。

这在某些情况下很有用，例如：某个回填作业正在向特定时间间隔写入数据，而你希望等回填完成后再压缩它；或者某个特定时间间隔的压缩总是失败，你希望在排查期间将其排除：

```json
"skipIntervals": ["2015-04-01/2015-04-02"]
```

## 示例 {#examples}

以下示例展示了一些自动压缩可能提升 Druid 性能的潜在用例。更多细节请参阅[压缩策略](../data-management/compaction.md#compaction-guidelines)。本节中的示例不会改变底层数据。

### 更改段粒度 {#change-segment-granularity}

你设置了一个数据流，以 `HOUR` 段粒度将数据摄取到 `wikistream` 数据源中。你注意到 Druid 段小于[推荐的段大小](../operations/segment-optimization.md)，即每个段 500 万行。你希望自动将段压缩为 `DAY` 粒度，同时让最近一周的数据保持*不*压缩，因为你的数据流会持续收到这一时间段内的数据。

以下自动压缩配置会将已有的 `HOUR` 段压缩为 `DAY` 段，同时保持最近一周的数据不压缩：

```json
{
  "dataSource": "wikistream",
  "granularitySpec": {
    "segmentGranularity": "DAY"
  },
  "skipOffsetFromLatest": "P1W"
}
```

### 更新分区方案 {#update-partitioning-scheme}

对于 `wikipedia` 数据源，你希望在定期摄取数据时优化段的访问，同时又不影响查询数据时的计算时间。你的批量追加摄取规范使用[动态分区](../ingestion/native-batch.md#dynamic-partitioning)来优化写入时的操作，而流式摄取的分区则由流服务配置。你希望通过自动压缩，使用[多维度范围分区](../ingestion/native-batch.md#multi-dimension-range-partitioning)以适合读取的分区方式重新组织数据。根据查询中经常访问的维度，你希望按以下维度进行分区：`channel`、`countryName`、`namespace`。

以下自动压缩配置会更新 `wikipedia` 的段，使其使用多维度范围分区：

```json
{
  "dataSource": "wikipedia",
  "tuningConfig": {
    "partitionsSpec": {
      "type": "range",
      "partitionDimensions": [
        "channel",
        "countryName",
        "namespace"
      ],
      "targetRowsPerSegment": 5000000
    }
  }
}
```

## 了解更多 {#learn-more}

更多信息请参阅以下主题：
* [压缩](compaction.md)：Druid 中压缩的概述。
* [手动压缩](manual-compaction.md)：如何手动执行压缩任务。
* [段优化](../operations/segment-optimization.md)：评估和优化 Druid 段大小的指南。
* [Coordinator 进程](../design/coordinator.md#automatic-compaction)：Coordinator 如何规划压缩任务的详细信息。
