---
title: "Druid schema 模型"
sidebar_label: "schema 模型"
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

# Druid schema 模型

Druid 将数据存储在数据源中，数据源类似于传统关系型数据库管理系统（RDBMS）中的表。Druid 的数据模型与关系型数据模型和时间序列数据模型都有相似之处。

## 主时间戳 {#primary-timestamp}

Druid 的 schema 必须始终包含一个主时间戳。Druid 使用主时间戳对数据进行[分区和排序](./partitioning.md)。Druid 利用主时间戳快速识别并检索查询时间范围内的数据。Druid 还将主时间戳列用于基于时间的[数据管理操作](../data-management/index.md)，
例如删除时间块（time chunk）、覆盖时间块，以及基于时间的保留规则。

Druid 在摄取时根据 [`timestampSpec`](./ingestion-spec.md#timestampspec) 配置解析主时间戳。无论主时间戳来自哪个源字段，Druid 始终将时间戳存储在 Druid 数据源的 `__time` 列中。

你可以在 [`granularitySpec`](./ingestion-spec.md#granularityspec) 中控制其他基于主时间戳的重要操作。如果有多个时间戳列，可以将其他时间戳列存储为
[辅助时间戳](./schema-design.md#secondary-timestamps)。

## 维度 {#dimensions}

维度是 Druid 按“原样”存储的列。维度可以用于任何用途。例如，在查询时，你可以根据需要对维度进行分组、过滤或应用聚合器。

如果禁用 [rollup](./rollup.md)，Druid 会把维度集合视为一组需要摄取的列。
这时维度的行为与任何不支持 rollup 功能的数据库完全一致。

在摄取时，你可以在 [`dimensionsSpec`](./ingestion-spec.md#dimensionsspec) 中配置维度。

## 指标 {#metrics}

指标是 Druid 以聚合形式存储的列。指标在启用 [rollup](rollup.md) 时最为有用。如果指定了指标，就可以在摄取期间对每一行应用聚合函数。
这样做有以下好处：

rollup 是一种聚合形式，它在聚合指标值的同时折叠维度，也就是说，它会折叠行，但保留其汇总信息。”
- [rollup](rollup.md) 是一种聚合形式，它将时间戳值和维度值都相同的多行合并为一行。例如，[rollup 教程](../tutorials/tutorial-rollup.md)演示了如何使用 rollup 将 netflow 数据折叠为每个 `(minute, srcIP, dstIP)` 元组一行，同时保留数据包总数和字节总数等聚合信息。
- 如果某些聚合器（尤其是近似聚合器）在摄取时已经部分计算，那么 Druid 在查询时可以更快地完成计算，即使数据没有经过 rollup 也是如此。

 在摄取时，你可以在 [`metricsSpec`](./ingestion-spec.md#metricsspec) 中配置指标。
