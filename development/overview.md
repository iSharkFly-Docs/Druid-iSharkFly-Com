---
title: "Apache Druid 开发指南"
sidebar_label: "Druid 开发指南"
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

# Apache Druid 开发指南

Druid 的代码库由若干主要组件构成。对于希望学习这部分代码的开发者，本文档概述了组成 Druid 的主要组件，以及适合作为学习起点的相关类。

## 存储格式 {#storage-format}

Druid 中的数据以一种称为[段](../design/segments.md)的自定义列格式存储。段由不同类型的列组成。`Column.java` 及其子类是了解存储格式的好去处。

## 段的创建 {#segment-creation}

原始数据在 `IncrementalIndex.java` 中被摄取，段则在 `IndexMerger.java` 中创建。

## 存储引擎 {#storage-engine}

Druid 段在 `IndexIO.java` 中被内存映射，以便用于查询。

## 查询引擎 {#query-engine}

与 Druid 查询相关的大部分逻辑都位于 Query* 类中。Druid 利用查询运行器（query runner）来执行查询。查询运行器通常会嵌套其他查询运行器，每个查询运行器都会添加一层逻辑。追踪查询逻辑的一个好的起点是从 `QueryResource.java` 开始。

## 协调 {#coordination}

Historical 进程的大部分协调逻辑位于 Druid Coordinator 中，起点是 `DruidCoordinator.java`。（实时）摄取的大部分协调逻辑位于 Druid 索引服务中，起点是 `OverlordResource.java`。

## 实时摄取 {#real-time-ingestion}

Druid 流式任务基于“可寻址流（seekable stream）”相关类，例如 `SeekableStreamSupervisor.java`、`SeekableStreamIndexTask.java` 和 `SeekableStreamIndexTaskRunner.java`。数据处理通过 `StreamAppenderator.java` 完成，持久化和交接逻辑位于 `StreamAppenderatorDriver.java` 中。

## 原生批量摄取 {#native-batch-ingestion}

Druid 原生批量摄取的主要任务类型基于 `AbstractBatchTask.java` 和 `AbstractBatchSubtask.java`。并行处理使用 `ParallelIndexSupervisorTask.java`，它会根据任务规范派生子任务来执行数据分析、分区等各种操作。段的生成由 `SinglePhaseSubTask.java`、`PartialHashSegmentGenerateTask.java` 或 `PartialRangeSegmentGenerateTask.java` 通过 `BatchAppenderator` 完成，持久化和交接逻辑位于 `BatchAppenderatorDriver.java` 中。

## 内部 UI {#internal-uis}

Druid 目前有两个内部 UI，一个供 Coordinator 使用，另一个供 Overlord 使用。

将来某个时候，我们可能会把内部 UI 代码从 Druid 核心代码中移出。

## 客户端库 {#client-libraries}

我们欢迎为与 Druid 交互而贡献新的客户端库。请参阅[社区和第三方库](https://druid.apache.org/libraries.html)页面，了解现有客户端库的链接。
