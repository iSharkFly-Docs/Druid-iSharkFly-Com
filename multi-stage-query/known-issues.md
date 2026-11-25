---
title: "基于 SQL 的摄取的已知问题"
sidebar_label: "已知问题"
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

# 基于 SQL 的摄取的已知问题

## 多阶段查询任务运行时 {#multi-stage-query-task-runtime}

- 容错功能只实现了一部分。worker 意外被终止时会被重新启动，但 controller 意外被终止时不会被重新启动。

- worker 任务的阶段输出存储在 `druid.indexer.task.baseDir` 指定的工作目录中。生成大量输出数据的阶段
可能会耗尽所有可用磁盘空间。在这种情况下，查询会失败，并返回
[UnknownError](./reference.md#error-codes) 错误，错误消息中包含 "No space left on device"。

## `SELECT` 语句 {#select-statement}

- 尚未实现 `GROUPING SETS`。使用这些功能的查询会返回
  [QueryNotSupported](./reference.md#error-codes) 错误。

## `INSERT` 和 `REPLACE` 语句 {#insert-and-replace-statements}

- 尚未实现带列列表的 `INSERT` 和 `REPLACE` 语句，例如 `INSERT INTO tbl (a, b, c) SELECT ...`。

- `INSERT ... SELECT` 和 `REPLACE ... SELECT` 根据列名插入 `SELECT` 语句中的列。这与 SQL 标准的行为不同，
SQL 标准是根据位置插入列。

- `INSERT` 和 `REPLACE` 并不支持[摄取规范](../ingestion/ingestion-spec.md)中的所有选项，
包括 `createBitmapIndex` 和 `multiValueHandling` 这两个[维度](../ingestion/ingestion-spec.md#dimension-objects)
属性，以及 `indexSpec` 这个 [`tuningConfig`](../ingestion/ingestion-spec.md#tuningconfig) 属性。

## `EXTERN` 函数 {#extern-function}

- [无 schema 维度](../ingestion/ingestion-spec.md#inclusions-and-exclusions)
  功能不可用。所有列及其类型都必须通过
  [`EXTERN` 函数](reference.md#extern-function)的 `signature` 参数显式指定。

- 如果 `EXTERN` 使用的输入源匹配了大量文件，可能会耗尽 controller 任务的可用内存。

- `EXTERN` 引用的是外部文件。要访问 `druid` 输入源，请使用 `FROM`。

## `WINDOW` 函数 {#window-function}

- 一个窗口中的元素数量不能超过 100,000。
- 为了避免在 MSQ 引擎中出现 `leafOperators`，对于原生引擎中 `leafOperator` 不为空的情况，
窗口函数会在窗口阶段之后额外增加一个扫描阶段。

## 自动压缩 {#automatic-compaction}

<!-- If you update this list, also update data-management/automatic-compaction.md -->

以下已知问题和限制会影响使用 MSQ 任务引擎的自动压缩：

- `metricSpec` 字段只支持部分聚合器。更多信息请参阅[支持的聚合器](../data-management/automatic-compaction.md#supported-aggregators)。
- 只支持动态分区和基于范围的分区。
- 当且仅当 `metricSpec` 不为空或不为 null 时，才将 `rollup` 设置为 `true`。
- 只能按字符串维度进行分区，但不支持多值字符串维度。
- `DynamicPartitionsSpec` 不支持 `maxTotalRows` 配置，请改用 `maxRowsPerSegment`。
- 段只能以 `__time` 作为第一列进行排序。
