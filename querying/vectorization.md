---
title: "向量化"
sidebar_label: "向量化"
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

# 向量化

GroupBy、Timeseries、TimeBoundary 以及 Scan（仅限 MSQ）查询类型可以以 _向量化_ 模式运行，即每次批量处理一组行，从而加快查询执行速度。并非所有查询都能向量化。目前，向量化有以下要求：

- 所有查询级别的过滤器都必须能够在位图索引上运行，或者提供向量化的行匹配器。这些过滤器包括 `selector`、`bound`、`in`、`like`、`regex`、`search`、`and`、`or` 和 `not`。
- 过滤聚合器中的所有过滤器都必须提供向量化的行匹配器。
- 所有聚合器都必须提供向量化实现。这些聚合器包括 `count`、`doubleSum`、`floatSum`、`longSum`、`longMin`、`longMax`、`doubleMin`、`doubleMax`、`floatMin`、`floatMax`、`longAny`、`doubleAny`、`floatAny`、`stringAny`、`hyperUnique`、`filtered`、`approxHistogram`、`approxHistogramFold`，以及输入为数值时的 `fixedBucketsHistogram`。
- 所有虚拟列都必须提供向量化实现。目前，对于表达式虚拟列，是否支持向量化取决于具体表达式，由输入类型和表达式所用的函数决定。请参阅[表达式文档](math-expr.md#vectorization-support)中的当前支持列表。
- 对于 GroupBy：所有维度规范都必须为 "default"（不能使用提取函数或过滤维度规范）。
- 对于 GroupBy：不能使用多值维度。
- 仅限不可变段（不支持实时段）。
- 仅限[表数据源](datasource.md#table)（不支持连接、子查询、lookup 或内联数据源）。

其他查询类型（如 TopN、Search 和原生 Scan）会忽略 `vectorize` 参数，并以非向量化方式执行。即使将 `vectorize` 设置为 `"force"`，这些查询类型也会忽略该参数。

## 查询上下文参数 {#query-context-parameters}

以下查询上下文参数用于控制向量化执行：

<!-- BEGIN GENERATED QUERY CONTEXT PARAMETER TABLE: names=vectorize,vectorSize,vectorizeVirtualColumns -->

|参数|描述|默认值|
|---|---|---|
|[`vectorize`](query-context-reference.md#vectorize)|启用或禁用向量化查询执行。|`true`|
|[`vectorizeVirtualColumns`](query-context-reference.md#vectorizevirtualcolumns)|启用或禁用对包含虚拟列的查询进行向量化处理，该参数基于 `vectorize` 生效（查询要使用向量化，`vectorize` 也必须设置为 true）。|`true`|
|[`vectorSize`](query-context-reference.md#vectorsize)|设置特定查询的行批处理大小。|`512`|

<!-- END GENERATED QUERY CONTEXT PARAMETER TABLE -->
