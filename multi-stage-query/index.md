---
title: "基于 SQL 的摄取"
sidebar_label: "基于 SQL 的摄取"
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

# 基于 SQL 的摄取

本页介绍使用[多阶段查询（MSQ）任务引擎](../multi-stage-query/index.md)进行的基于 SQL 的批量摄取。请参阅[摄取方法](../ingestion/index.md#batch)表格，确定哪种摄取方法适合你。

Apache&circledR; Druid 通过 MSQ 任务引擎支持基于 SQL 的摄取，该引擎可以将 SQL
[INSERT](concepts.md#load-data-with-insert) 和 [REPLACE](concepts.md#overwrite-data-with-replace) 语句作为批量任务运行。该任务引擎还支持将 `SELECT` 查询作为批量任务运行。

多阶段查询（MSQ）任务引擎几乎支持所有 `SELECT` 功能，少数例外列在[已知
问题](./known-issues.md#select-statement)页面中。这为在 `INSERT ... SELECT` 和 `REPLACE ... SELECT` 语句中应用转换、过滤、JOIN、
聚合等操作提供了极大的灵活性，也让库内转换成为可能：基于对其他表的查询来创建新表。

## 术语 {#vocabulary}

- **Controller**：类型为 `query_controller` 的索引服务任务，负责管理
  查询的执行。每个查询有一个 controller 任务。

- **Worker**：类型为 `query_worker` 的索引服务任务，负责执行
  查询。每个查询可以有多个 worker 任务。在内部，
  这些任务使用各自的处理线程池并行处理数据（在一个 worker 任务内，执行并行度最多为
  `druid.processing.numThreads`）。

- **阶段（Stage）**：查询执行中的一个阶段，会在多个
  worker 任务之间并行执行。worker 之间在阶段与阶段之间交换数据。

- **分区（Partition）**：worker 任务输出的一个数据切片。在 INSERT 或 REPLACE
  查询中，最后一个阶段的分区会成为 Druid 段。

- **Shuffle**：worker 之间按分区交换数据，这一过程称为
  shuffle。在 shuffle 期间，每个输出分区都会按聚簇键（clustering key）排序。

## 外部资源类型 {#external-resource-types}

MSQ 任务引擎支持通过 EXTERN 函数从外部数据源读取数据或向外部写入数据。

要使用 [EXTERN](reference.md#extern-function)，你需要对资源类型为 "EXTERNAL"、名为 "EXTERNAL" 的资源
拥有 READ 权限。如果在尝试使用 `EXTERN` 时遇到 403 错误，请检查你是否拥有正确的权限。
任何特定于输入源的表函数（例如 `S3` 或 `LOCALFILES`）也同样如此。

## 后续步骤 {#next-steps}

- [阅读关键概念](./concepts.md)，进一步了解基于 SQL 的摄取和多阶段查询的工作原理。
- [查看示例](./examples.md)，了解基于 SQL 的摄取的实际应用。
- [探索 Query 视图](../operations/web-console.md)，开始在 Web 控制台中使用。
