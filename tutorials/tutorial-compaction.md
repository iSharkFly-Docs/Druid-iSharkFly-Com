---
title: "压缩段"
sidebar_label: "压缩段"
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

# 压缩段

本教程演示如何在 Apache&circledR; Druid 中将现有的段压缩（compaction）成数量更少但体积更大的段。

在查询处理过程中，每个段都会带来一定的内存和处理开销。
因此，减少段的总数通常是有益的。
详情请参阅[段大小优化](../operations/segment-optimization.md)。

## 前提条件 {#prerequisites}

本教程假设你已经按照[单机快速入门](index.md)下载了 Apache Druid，
并已在本地机器上运行。

如果还没有完成，建议先完成以下教程：
- [教程：加载文件](../tutorials/tutorial-batch.md)
- [教程：查询数据](../tutorials/tutorial-query.md)

## 加载初始数据 {#load-the-initial-data}

本教程使用 Druid 发行版中自带的 Wikipedia 编辑示例数据。
加载初始数据时，你将使用一个摄取规范，以 `HOUR` 段粒度加载批量数据，并且每小时创建一到三个段。

你可以在 `quickstart/tutorial/compaction-init-index.json` 查看该摄取规范。
按如下方式将该规范提交给 Druid Overlord API，创建一个名为 `compaction-tutorial` 的数据源：

```bash
curl -X POST http://localhost:8081/druid/indexer/v1/task \
  -H "Content-Type: application/json" \
  -d @quickstart/tutorial/compaction-init-index.json
```

:::info
 为了演示，教程摄取规范中的 `maxRowsPerSegment` 被设置为 1000，以便每小时生成多个段。请不要在生产环境中使用该规范。
:::

摄取完成后，在浏览器中打开 [http://localhost:8888/unified-console.html#datasources](http://localhost:8888/unified-console.html#datasources)，即可在 Web 控制台中看到新的数据源。

![compaction-tutorial 数据源](../assets/tutorial-compaction-01.png "compaction-tutorial datasource")

在 `compaction-tutorial` 数据源的 **Availability** 列中，点击 **51 segments** 链接，查看该数据源的段信息。

该数据源由 51 个段组成，输入数据中每小时有一到三个段：

![原始段](../assets/tutorial-compaction-02.png "Original segments")

对数据源运行 COUNT 查询，确认共有 39,244 行：

```bash
dsql> select count(*) from "compaction-tutorial";
┌────────┐
│ EXPR$0 │
├────────┤
│  39244 │
└────────┘
Retrieved 1 row in 1.38s.
```

## 压缩数据 {#compact-the-data}

现在我们来压缩这 51 个小段，并保持 `HOUR` 段粒度不变。
Druid 发行版在 `quickstart/tutorial/compaction-keep-granularity.json` 中为本教程的数据源提供了一个压缩任务规范：

```json
{
  "type": "compact",
  "dataSource": "compaction-tutorial",
  "interval": "2015-09-12/2015-09-13",
  "tuningConfig" : {
    "type" : "index_parallel",
    "partitionsSpec": {
        "type": "dynamic"
    },
    "maxRowsInMemory" : 25000
  }
}
```

该任务会压缩 `compaction-tutorial` 数据源中 `2015-09-12/2015-09-13` 间隔内的所有段。

`tuningConfig` 中的参数控制每个压缩后段中的最大行数，从而影响压缩结果中段的数量。

该数据源只有 39,244 行。39,244 低于[动态分区](../ingestion/native-batch.md#dynamic-partitioning)中 `maxRowsPerSegment` 的默认上限 5,000,000。因此，Druid 每小时只会创建一个压缩后的段。

现在提交压缩任务：

```bash
curl -X POST http://localhost:8081/druid/indexer/v1/task \
  -H "Content-Type: application/json" \
  -d @quickstart/tutorial/compaction-keep-granularity.json
```

任务完成后，刷新[段视图](http://localhost:8888/unified-console.html#segments)。

随着时间推移，Coordinator 会将原来的 51 个段标记为未使用（unused），随后将其移除，最终只保留新的压缩后的段。

默认情况下，Coordinator 至少运行 15 分钟后才会将段标记为未使用。
在此期间，你可能会看到总共 75 个段，包括旧的段集合和新的压缩后段集合：

![压缩后段的中间状态 1](../assets/tutorial-compaction-03.png "Compacted segments intermediate state 1")

![压缩后段的中间状态 2](../assets/tutorial-compaction-04.png "Compacted segments intermediate state 2")

新的压缩后段的版本比原始段更新。
尽管 Web 控制台会同时显示两组段，但查询只会读取新的压缩后段。

再次对 `compaction-tutorial` 运行 COUNT 查询，确认行数仍为 39,244：

```bash
dsql> select count(*) from "compaction-tutorial";
┌────────┐
│ EXPR$0 │
├────────┤
│  39244 │
└────────┘
Retrieved 1 row in 1.30s.
```

Coordinator 运行至少 15 分钟后，段视图中只会显示新的 24 个段，每小时一个：

![按小时粒度压缩后的段 1](../assets/tutorial-compaction-05.png "Compacted segments hourly granularity 1")

![按小时粒度压缩后的段 2](../assets/tutorial-compaction-06.png "Compacted segments hourly granularity 2")

## 使用新的段粒度压缩数据 {#compact-the-data-with-new-segment-granularity}

你也可以在压缩任务中修改段粒度，使压缩后的段采用与输入段不同的粒度。

Druid 发行版在 `quickstart/tutorial/compaction-day-granularity.json` 中提供了一个用于创建 `DAY` 粒度段的压缩任务规范：

```json
{
  "type": "compact",
  "dataSource": "compaction-tutorial",
  "interval": "2015-09-12/2015-09-13",
  "tuningConfig" : {
    "type" : "index_parallel",
    "partitionsSpec": {
        "type": "dynamic"
    },
    "maxRowsInMemory" : 25000,
    "forceExtendableShardSpecs" : true
  },
  "granularitySpec" : {
    "segmentGranularity" : "DAY",
    "queryGranularity" : "none"
  }
}
```

注意，在该压缩任务规范中，`segmentGranularity` 被设置为 `DAY`。

现在提交该任务：

```bash
curl -X POST http://localhost:8081/druid/indexer/v1/task \
  -H "Content-Type: application/json" \
  -d @quickstart/tutorial/compaction-day-granularity.json
```

Coordinator 需要一段时间才会把旧的输入段标记为未使用，因此你可能会看到一个总共有 25 个段的中间状态。最终只会剩下一个 DAY 粒度的段：

![按天粒度压缩后的段 1](../assets/tutorial-compaction-07.png "Compacted segments day granularity 1")

![按天粒度压缩后的段 2](../assets/tutorial-compaction-08.png "Compacted segments day granularity 2")

## 了解更多 {#learn-more}

本教程演示了如何使用压缩任务规范手动压缩段，以及如何按需修改段的段粒度。


- 更多详情请参阅[压缩](../data-management/compaction.md)。
- 要了解压缩的好处，请参阅[段优化](../operations/segment-optimization.md)。
