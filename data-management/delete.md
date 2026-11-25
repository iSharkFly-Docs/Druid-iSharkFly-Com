---
title: "数据删除"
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

# 数据删除

## 手动删除某个时间范围的数据 {#delete-data-for-a-time-range-manually}

Apache&circledR; Druid 按[时间块分区](../design/storage.md)存储数据，并支持通过删除段来删除时间块中的数据。这是一种只涉及元数据的快速操作。

按时间范围删除分两步进行：

1. 首先必须将要删除的段标记为[“未使用”](../design/storage.md#segment-lifecycle)。当段被[删除规则](../operations/rule-configuration.md)删除，
   或者你通过 Coordinator API 或 Web 控制台手动将段标记为未使用时，就会发生这种情况。这是一种软删除：数据不再可供查询，
   但段文件仍保留在深度存储中，段记录也仍保留在元数据存储中。
2. 段被标记为“未使用”后，你可以使用 [`kill` 任务](#kill-task)从深度存储中永久删除段文件，并从元数据存储中移除其记录。
   这是一种硬删除：除非你有备份，否则数据无法恢复。

有关使用 Coordinator API 禁用段的文档，请参阅
[旧版元数据 API 参考](../api-reference/legacy-metadata-api.md#datasources)。

数据删除教程请参阅[教程：删除数据](../tutorials/tutorial-delete-data.md)。

## 使用删除规则自动删除数据 {#delete-data-automatically-using-drop-rules}

Druid 支持[加载规则和删除规则](../operations/rule-configuration.md)，用于定义哪些时间间隔内的数据应该保留，
哪些时间间隔内的数据应该丢弃。符合删除规则的数据会被标记为未使用，其方式与[手动将该时间范围标记为未使用](#delete-data-for-a-time-range-manually)相同。
这同样是一种只涉及元数据的快速操作。

以这种方式删除的数据会被标记为未使用，但仍保留在深度存储中。要永久删除这些数据，请使用
[`kill` 任务](#kill-task)。

## 删除特定记录 {#delete-specific-records}

Druid 支持通过带过滤器的[重新索引](update.md#reindex)来删除特定记录。过滤器指定的是重新索引后保留下来的数据，
因此它必须与要删除的数据相反。由于以这种方式删除数据需要重写段，这可能是一项耗时的操作。

例如，要在原生批量索引中删除 `userName` 为 `'bob'` 的记录，可以使用
[`transformSpec`](../ingestion/ingestion-spec.md#transformspec)，并设置过滤器 `{"type": "not", "field": {"type":
"selector", "dimension": "userName", "value": "bob"}}`。

要使用 SQL 删除相同的记录，请使用 [REPLACE](../multi-stage-query/concepts.md#overwrite-data-with-replace) 并加上 `WHERE userName <> 'bob'`。

要使用[原生批量](../ingestion/native-batch.md)进行重新索引，请使用 [`druid`
输入源](../ingestion/input-sources.md#druid-input-source)。如有需要，可以在重新索引作业中使用
[`transformSpec`](../ingestion/ingestion-spec.md#transformspec) 来过滤或修改数据。要使用 SQL 进行重新索引，请将
[`REPLACE <table> OVERWRITE`](../multi-stage-query/reference.md#replace) 与 `SELECT ... FROM <table>` 结合使用。（Druid 没有 `UPDATE` 或 `ALTER TABLE` 语句。）
在重新索引作业中，可以使用任何 SQL SELECT 查询来过滤、修改或丰富数据。

以这种方式删除的数据会被标记为未使用，但仍保留在深度存储中。要永久删除这些数据，请使用 [`kill`
任务](#kill-task)。

## 删除整张表 {#delete-an-entire-table}

删除整张表的方式与[按时间范围删除表的一部分](#delete-data-for-a-time-range-manually)相同。首先，
使用 Coordinator API 或 Web 控制台将所有段标记为未使用。然后，可以选择使用
[`kill` 任务](#kill-task)将其永久删除。

<a name="kill-task"></a>

## 使用 `kill` 任务永久删除数据 {#delete-data-permanently-using-kill-tasks}

已被覆盖或软删除的数据仍以被标记为未使用的段的形式存在。你可以使用
`kill` 任务永久删除这些数据。

可用的语法如下：

```json
{
    "type": "kill",
    "id": <task_id>,
    "dataSource": <task_datasource>,
    "interval" : <all_unused_segments_in_this_interval_will_die!>,
    "versions" : <optional_list_of_segment_versions_to_delete_in_this_interval>,
    "context": <task_context>,
    "batchSize": <optional_batch_size>,
    "limit": <optional_maximum_number_of_segments_to_delete>,
    "maxUsedStatusLastUpdatedTime": <optional_maximum_timestamp_when_segments_were_marked_as_unused>
}
```

下面进一步说明任务负载中使用的部分参数：

| 参数   | 默认值         | 描述                                                                                                                                                                                                                                                                                                                                                                 |
|-------------|-----------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `versions` | null（所有版本） | Kill 任务要删除的、位于指定 `interval` 内的段版本列表。默认行为是删除指定 `interval` 内所有版本的未使用的段。|
| `batchSize`    |100    | 一个 kill 批次中删除的最大段数。由于并发限制（例如 `TaskLockbox` 中的限制），在 `kill` 任务执行期间，Overlord 上的某些操作可能会卡住。因此，`kill` 任务会将待删除的未使用的段列表拆分成较小的批次，以便间歇性地将 Overlord 的资源让给其他任务操作。|
| `limit`     | null（无限制） | Kill 任务要删除的最大段数。|
| `maxUsedStatusLastUpdatedTime` | null（无截止时间） | 用于筛选未使用的段的截止时间戳上限。Kill 任务只会考虑位于指定 `interval` 内、且被标记为未使用的时间不晚于该时间的段。默认行为是删除 `interval` 内所有未使用的段，无论它们何时被标记为未使用。|

:::warning
- `kill` 任务会从元数据存储和深度存储中永久移除受影响段的所有信息。
此操作无法撤销。
- 使用[并发锁](../ingestion/concurrent-append-replace.md)运行 `kill` 任务时，务必在段被标记为未使用之后保留足够长的缓冲期，
再执行 kill。否则，如果某个并发追加作业升级了正在被 kill 的段，
就可能导致数据丢失。
:::

### 使用 Coordinator 职责自动 kill 数据 {#auto-kill-data-using-coordinator-duties}

除了手动提交 `kill` 任务来永久删除给定时间间隔的数据外，你还可以在 Coordinator 上启用未使用的段的自动 kill。
Coordinator 会定期运行一个 duty，识别包含可被 kill 的未使用的段的时间间隔，然后为每个这样的时间间隔启动一个 `kill` 任务。

要在 Coordinator 上配置未使用的段的自动 kill，请参阅 [Coordinator 上的数据管理](../configuration/index.md#data-management)。

### 在 Overlord 上自动 kill 数据（实验性） {#auto-kill-data-on-the-overlord-experimental}

:::info
这是一项实验性功能：
- 只有在 Overlord 上启用了[段元数据缓存](../configuration/index.md#segment-metadata-cache)时才能使用。
- 如果已在 Coordinator 上启用了未使用的段的自动 kill，则绝对不能使用此功能。
:::

这是一项实验性功能，用于在 Overlord 自身上以“嵌入式”模式运行 Kill 任务。

与 Coordinator 执行的自动 kill 相比，这些嵌入式任务具有以下优势：
- 避免了任务或 Coordinator 对 Overlord 发起大量不必要的 REST API 调用。
- 未使用的段一旦符合条件就会被立即 kill。
- 在 Overlord 上运行，不占用任务槽。
- 节省了启动任务进程的开销，因此完成得更快。
- 每个任务只 kill 少量段，以确保不会长时间持有某个时间间隔上的锁。
- 使用专用的 `KILL` 锁类型，可以在同一时间间隔的摄取进行时在后台 kill 段。
- 几乎不需要任何配置。
- 能够跟上集群中大量未使用的段的处理需求。
- 充分利用 Overlord 上的段元数据缓存。

要在 Overlord 上配置未使用的段的自动 kill，请参阅[在 Overlord 上自动 kill 未使用的段](../configuration/index.md#auto-kill-unused-segments-experimental)。
有关嵌入式 Kill 任务发出的指标，请参阅[自动 kill 指标](../operations/metrics.md#auto-kill-unused-segments)。
