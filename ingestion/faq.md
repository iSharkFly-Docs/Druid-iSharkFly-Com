---
title: "摄取故障排查常见问题"
sidebar_label: "故障排查常见问题"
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

# 摄取故障排查常见问题

## 批量摄取 {#batch-ingestion}

如果你在尝试批量加载历史数据，但没有任何事件被加载，请确认摄取规范中的时间间隔确实覆盖了数据所在的时间间隔。超出该时间间隔的事件会被丢弃。

## Druid 已经摄取了事件，但查询结果中没有这些事件 {#druid-ingested-my-events-but-they-are-not-in-my-query-results}

如果摄取的事件数量看起来是正确的，请确认查询的写法是否正确。如果在摄取规范中使用了 `count` 聚合器，那么需要使用 `longSum` 聚合器来查询该聚合的结果。如果在查询中使用 count 聚合器，统计的将是 Druid 中的行数，而这会受到 [rollup](../design/index.md) 的影响。

## 摄取完成后，Druid 的段存放在哪里？ {#where-do-my-druid-segments-end-up-after-ingestion}

Druid 会根据 `druid.storage.type` 的设置将段上传到相应的[深度存储](../design/deep-storage.md)中。默认使用本地磁盘作为深度存储。

## 流式摄取没有交接段 {#my-stream-ingest-is-not-handing-segments-off}

首先，确认摄取进程的日志中没有异常。如果运行的是分布式集群，还要确认 `druid.storage.type` 设置为 `local` 以外的深度存储。

交接失败的其他常见原因如下：

1) Druid 无法写入元数据存储。请确认配置正确。

2) Historical 进程容量已满，无法再下载更多段。出现这种情况时，Coordinator 日志中会出现异常，Web 控制台也会显示 Historical 接近容量上限。

3) 段已损坏，无法下载。出现这种情况时，Historical 进程中会出现异常。

4) 深度存储配置不当。请确认段确实存在于深度存储中，并且 Coordinator 日志中没有错误。

## 提交批量摄取任务后，如何知道何时可以查询 Druid？ {#how-do-i-know-when-i-can-make-query-to-druid-after-submitting-batch-ingestion-task}

你可以按照以下流程，验证最近一次摄取任务创建的段是否已经加载到 Historical 上并可供查询。
1. 提交摄取任务。
2. 反复轮询 [Overlord 的任务 API](../api-reference/tasks-api.md)（ `/druid/indexer/v1/task/{taskId}/status`），直到显示任务已成功完成。
3. 使用 `forceMetadataRefresh=true` 和 `interval=<INTERVAL_OF_INGESTED_DATA>` 调用一次[按数据源查询段加载状态 API](../api-reference/legacy-metadata-api.md#segment-loading-by-datasource)（`/druid/coordinator/v1/datasources/{dataSourceName}/loadstatus`）。

（注意：`forceMetadataRefresh=true` 会刷新 Coordinator 中所有数据源的元数据缓存。这对元数据存储来说可能是一项负载较重的操作，但为了确保验证到所有最新段的加载状态，这一步是必要的。）
如果还有段尚未加载，请继续执行第 4 步，否则现在就可以查询数据了。
4. 使用 `forceMetadataRefresh=false` 和 `interval=<INTERVAL_OF_INGESTED_DATA>` 反复轮询[按数据源查询段加载状态 API](../api-reference/legacy-metadata-api.md#segment-loading-by-datasource)（`/druid/coordinator/v1/datasources/{dataSourceName}/loadstatus`）。

持续轮询，直到所有段都加载完成。所有段加载完成后，就可以查询数据了。
请注意，此流程只能保证在调用[按数据源查询段加载状态 API](../api-reference/legacy-metadata-api.md#segment-loading-by-datasource) 的那一刻段是可用的。此后，段仍可能因为 Historical 进程故障或其他原因而缺失。

## 在 Historical 进程上看不到 Druid 段 {#i-don-t-see-my-druid-segments-on-my-historical-processes}

你可以在 [Web 控制台](../operations/web-console.md)中确认段是否确实已加载到 [Historical 进程](../design/historical.md)上。如果段不存在，请在 Coordinator 日志中查找有关容量或副本错误的消息。段没有被下载的一个原因是 Historical 进程的 maxSize 设置得太小，导致无法下载更多数据。你可以通过以下方式修改该设置（示例）：

```
-Ddruid.segmentCache.locations=[{"path":"/tmp/druid/storageLocation","maxSize":"500000000000"}]
 ```

## 查询返回空结果 {#my-queries-are-returning-empty-results}

你可以使用[段元数据查询](../querying/segmentmetadataquery.md)查看为数据源创建的维度和指标。请确认查询中使用的聚合器名称与其中某个指标相匹配。同时确认指定的查询时间间隔与实际存在数据的有效时间范围相匹配。

## 实时摄取似乎卡住了 {#real-time-ingestion-seems-to-be-stuck}

出现这种情况的原因有几种。如果中间持久化耗时过长，或者交接耗时过长，Druid 会对摄取进行限流，以防止出现内存不足的问题。如果进程日志显示某些列的构建耗时很长（例如，段粒度为小时，但创建单个列就需要 30 分钟），则应重新评估配置，或者扩容实时摄取。
