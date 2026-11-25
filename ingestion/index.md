---
title: "摄取概述"
sidebar_label: "概述"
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

# 摄取概述

在 Druid 中加载数据称为“摄取”（_ingestion_）或“索引”（_indexing_）。将数据摄取到 Druid 时，Druid 会从源系统读取数据，
并将其存储到称为[“段”](../design/segments.md)（_segments_）的数据文件中。
一般来说，每个段文件包含几百万行数据。

对于大多数摄取方式，由 Druid 的 [Middle Manager](../design/middlemanager.md) 进程或
[Indexer](../design/indexer.md) 进程加载源数据。

在摄取过程中，Druid 创建段并将其存储到[深度存储](../design/deep-storage.md)中。Historical 节点将段加载到内存中以响应查询。对于流式摄取，Middle Manager 和 Indexer 可以使用刚到达的数据实时响应查询。更多信息请参阅[存储概述](../design/storage.md)。

本文介绍流式摄取和批量摄取方式。以下主题介绍适用于所有[摄取方式](#ingestion-methods)的摄取概念和信息：

- [Druid schema 模型](./schema-model.md)介绍数据源、主时间戳、维度和指标等概念。
- [数据 rollup](./rollup.md) 介绍 rollup 的概念，并就如何最大限度地发挥 rollup 的作用给出建议。
- [分区](./partitioning.md)介绍 Druid 中的时间块分区和二级分区。
- [摄取规范参考](./ingestion-spec.md)提供摄取规范中各配置项的参考。

有关每种摄取方式特有的概念和配置的更多信息，请参阅该摄取方式对应的主题。

## 摄取方式 {#ingestion-methods}

下表列出了 Druid 最常用的数据摄取方式，并对它们进行了比较，帮助你选择最适合自己场景的方式。
每种摄取方式都支持各自可拉取数据的源系统。有关每种方式的工作原理以及该方式特有的配置属性，
请查看其文档页面。

### 流式 {#streaming}

流式摄取有两种可选方式。流式摄取由一个持续运行的
supervisor 控制。

| **方式** | [Kafka](../ingestion/kafka-ingestion.md) | [Kinesis](../ingestion/kinesis-ingestion.md) |
|---|-----|--------------|
| **Supervisor 类型** | `kafka` | `kinesis`|
| **工作原理** | Druid 直接从 Apache Kafka&circledR; 读取数据。 | Druid 直接从 Amazon Kinesis 读取数据。|
| **能否摄取迟到数据？** | 是。 | 是。 |
| **是否保证精确一次？** | 是。 | 是。 |

### 批量 {#batch}

批量摄取有两种可选方式。批量摄取作业关联一个控制器任务，
该任务在作业运行期间一直运行。

| **方式** | [原生批量](./native-batch.md) | [SQL](../multi-stage-query/index.md) |
|---|-----|--------------|
| **控制器任务类型** | `index_parallel` | `query_controller` |
| **提交方式** | 将 `index_parallel` 规范发送到 [Tasks API](../api-reference/tasks-api.md)。 | 将 [INSERT](../multi-stage-query/concepts.md#load-data-with-insert) 或 [REPLACE](../multi-stage-query/concepts.md#overwrite-data-with-replace) 语句发送到 [SQL 任务 API](../api-reference/sql-ingestion-api.md#submit-a-query)。 |
| **并行** | 如果 [`maxNumConcurrentSubTasks`](native-batch.md#tuningconfig) 大于 1，则使用子任务并行。 | 使用 `query_worker` 子任务并行。 |
| **容错** | worker 失败后会自动重新启动。控制器任务失败会导致作业失败。 | 控制器任务或 worker 任务失败都会导致作业失败。 |
| **能否追加？** | 是。 | 是（INSERT）。 |
| **能否覆盖？** | 是。 | 是（REPLACE）。 |
| **外部依赖** | 无。 | 无。 |
| **输入源** | 任意 [`inputSource`](./input-sources.md)。 | 任意 [`inputSource`](./input-sources.md)（使用 [EXTERN](../multi-stage-query/concepts.md#write-to-an-external-destination-with-extern)）或 Druid 数据源（使用 FROM）。 |
| **输入格式** | 任意 [`inputFormat`](./data-formats.md#input-format)。 | 任意 [`inputFormat`](./data-formats.md#input-format)。 |
| **二级分区选项** | 可使用动态分区、基于哈希的分区和基于范围的分区。详情请参阅 [partitionsSpec](./native-batch.md#partitionsspec)。| 范围分区（[CLUSTERED BY](../multi-stage-query/concepts.md#clustering)）。 |
| **[Rollup 模式](./rollup.md#perfect-rollup-vs-best-effort-rollup)** | 如果在 [`tuningConfig`](native-batch.md#tuningconfig) 中设置 `forceGuaranteedRollup` = true，则为完美 rollup。  | 始终为完美 rollup。 |
