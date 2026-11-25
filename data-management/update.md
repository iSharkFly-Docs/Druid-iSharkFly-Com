---
title: "数据更新"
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

# 数据更新

## 覆盖 {#overwrite}

Apache&circledR; Druid 按[时间块分区](../design/storage.md)存储数据，并支持按时间范围覆盖现有数据。替换时间范围之外的数据不受影响。
覆盖现有数据所使用的机制与[批量摄取](../ingestion/index.md#batch)相同。

例如：

- 在[原生批量](../ingestion/native-batch.md)中设置 `appendToExisting: false`，并将 `intervals` 设置为特定的
  时间范围，即可覆盖该时间范围内的数据。
- [SQL `REPLACE <table> OVERWRITE [ALL | WHERE ...]`](../multi-stage-query/reference.md#replace) 会覆盖
  整张表或指定时间范围内的数据。

在这两种情况下，Druid 的原子更新机制都能确保查询以时间块为单位，从旧数据无缝切换到新数据。

对于同一数据源的同一时间范围，摄取和覆盖不能同时运行。当某个数据源的特定时间范围正在执行覆盖作业时，
针对该时间范围的新摄取会进入排队等待。其他时间范围的摄取照常进行。只读查询也照常进行，
并使用数据原有的版本。

:::info
 Druid 不支持按主键更新单条记录。
:::

## 重新索引 {#reindex}

重新索引是一种[覆盖现有数据](#overwrite)的操作，其新数据的来源就是现有数据本身。
它可用于执行 schema 变更、对数据重新分区、过滤掉不需要的数据、丰富现有数据等。在原子更新和锁定方面，
它的行为与其他任何[覆盖](#overwrite)操作完全相同。

使用[原生批量](../ingestion/native-batch.md)时，请使用 [`druid`
输入源](../ingestion/input-sources.md#druid-input-source)。如有需要，可以在重新索引作业中使用
[`transformSpec`](../ingestion/ingestion-spec.md#transformspec) 来过滤或修改数据。

使用 SQL 时，请将 [`REPLACE <table> OVERWRITE`](../multi-stage-query/reference.md#replace) 与 `SELECT ... FROM <table>` 结合使用。
（Druid 没有 `UPDATE` 或 `ALTER TABLE` 语句。）在重新索引作业中，可以使用任何 SQL SELECT 查询来过滤、
修改或丰富数据。

## 经过 rollup 的数据源 {#rolled-up-datasources}

经过 rollup 的数据源可以通过追加而非重写的方式有效地更新。当你追加的行与现有行具有完全相同的维度集合时，
使用聚合运算符的查询会在查询时自动将这两行合并在一起。

之后可以使用[压缩](compaction.md)或[自动压缩](automatic-compaction.md)在后台重写段，
从而在物理上将这些匹配的行合并在一起。

## Lookup {#lookups}

如果某个维度的值需要频繁更新，请首先尝试使用 [lookup](../querying/lookups.md)。
lookup 的一个典型用例是：Druid 段中存储了一个 ID 维度，而你希望将该 ID 维度映射为
一个可能需要定期更新的、便于阅读的字符串。
