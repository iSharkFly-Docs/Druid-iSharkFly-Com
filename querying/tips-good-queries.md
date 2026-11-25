---
title: "在 Druid 中编写高质量查询的技巧"
sidebar_label: "编写高质量查询的技巧"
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

# 在 Druid 中编写高质量查询的技巧

本文提供了一些技巧和示例，帮助你在使用 [Apache&circledR; Druid SQL](./sql.md) 时排查并改善查询性能和准确性。

关于 Druid SQL 的交互式教程，参见 [Learn Druid 仓库](https://github.com/implydata/learn-druid)中的 [Learn the basics of Druid SQL](https://github.com/implydata/learn-druid/tree/main/notebooks)。

能否高效地查询数据，在很大程度上取决于你在 Apache Druid 中摄取和存储数据的方式。本文假设你在对数据建模时已遵循 [Schema 设计技巧与最佳实践](../ingestion/schema-design.md#general-tips-and-best-practices)中介绍的最佳实践。

## 排查查询性能 {#investigate-query-performance}

如果查询运行得比预期慢，可以使用以下工具排查查询性能问题。

### 分析查询指标 {#analyze-query-metrics}

你可以配置 Druid 进程发出对监控查询执行至关重要的指标。更多信息参见[查询指标](../operations/metrics.md#query-metrics)。

### 生成执行计划 {#generate-an-explain-plan}

执行计划（explain plan）展示了完整的查询细节，以及 Druid 执行该查询时进行的所有操作。你可以利用计划中的信息找出查询中可能改进的地方。

更多信息参见[执行计划](./sql.md#explain-plan)和[解读执行计划输出](./sql-translation.md#interpreting-explain-plan-output)。

你可以按照 [Query 视图入门教程](../tutorials/tutorial-sql-query-view.md)在 Druid 控制台中创建一个示例执行计划。

## 提升查询性能 {#improve-query-performance}

在大多数情况下，你可以通过调整 Druid 设置和手动调优查询来提升查询性能。

### 调整 Druid 设置 {#adjust-druid-settings}

本节介绍有助于提升查询性能的 Druid 设置。

#### 开启查询缓存 {#turn-on-query-caching}

你可以在 Druid 中启用缓存，以缩短频繁访问数据的查询时间。缓存可以提高同一系统上的并发能力，因此对于处理并发混合工作负载的查询，性能会有明显提升。

缓存带来的最大性能收益通常体现在 TopN 和 Timeseries 查询上。对于 GroupBy 查询，如果瓶颈在 Broker 上的合并阶段，启用缓存对查询的改善不会很明显。更多信息参见[缓存的性能考量](./caching.md#performance-considerations-for-caching)。

#### 使用近似计算 {#use-approximation}

在可能的情况下，按照 TopN 近似的规则来设计 SQL 查询，这样 Druid 默认就会启用 TopN。要让 Druid 自动针对 TopN 进行优化，SQL 查询必须包含：

- 对一个维度进行 GROUP BY，并且
- 对一个聚合进行 ORDER BY。

 更多信息参见 [TopN 查询](./topnquery.md)。

注意，TopN 查询之所以是近似的，是因为每个数据进程只对自己的前 K 个结果排名，并只将这前 K 个结果返回给 Broker。

你可以学习 [Learn Druid 仓库](https://github.com/implydata/learn-druid)中的教程 [Using TopN approximation in Druid queries](https://github.com/implydata/learn-druid/tree/main/notebooks)，通过一些示例对比开启和关闭近似计算的效果。
教程 [Query 视图入门](../tutorials/tutorial-sql-query-view.md)演示了如何在 Druid 控制台中运行聚合查询。

### 手动调优查询 {#manually-tune-your-queries}

本节介绍可用于提升查询准确性和性能的技巧。

#### 每次只查询一张表 {#query-one-table-at-a-time}

每次只查询一张表，以尽量降低 Druid 处理器的负载。

#### 选择特定的列 {#select-specific-columns}

只选择查询所需的列，而不是检索表中的所有列。这样可以减少从数据库中检索的数据量，从而提升查询性能。

#### 使用过滤器 {#use-filters}

使用过滤器（例如 WHERE 子句），并按时间过滤。尽量少用不等式过滤器，因为它们非常消耗资源。

以下示例查询按 `__time` 和 `product` 进行过滤：

```
SELECT
  FLOOR(__time to day),
  product,
  sum(quantity * price) as revenue
FROM "orders"
WHERE
  __time > '2023-08-20' and product = 'product 1'
GROUP BY 1, 2
```

以下示例对 `diffUrl` 列使用了通配符过滤器：

```
SELECT * from Wikipedia
WHERE diffUrl LIKE 'https://en.wikipedia%'
AND TIME_IN_INTERVAL(__time, '2016-06-27T01:00:00/2016-06-27T02:00:00')
```

#### 缩短查询 {#shorten-your-queries}

尽可能让查询更短&mdash;&mdash;Druid 处理较短查询的速度更快。你也可以考虑将一个查询拆分成多个查询。

例如，以下查询使用 UNION ALL 对多个数据源进行聚合：

```
SELECT id, SUM(revenue) FROM
   (SELECT id, revenue from datasource_1
UNION ALL
  SELECT id, revenue FROM datasource_2)
...
UNION ALL
   SELECT id, revenue FROM datasource_n)
GROUP BY id
```

为了简化这个查询，可以将它拆分为若干查询，例如：

```
SELECT id, SUM(revenue) FROM datasource_1

SELECT id, SUM(revenue) FROM datasource_2
...
SELECT id, SUM(revenue) FROM datasource_n
```

然后再手动聚合各个查询的结果。

#### 尽量减少或去掉子查询 {#minimize-or-remove-subqueries}

考虑能否预先计算子查询任务，并将其存储为连接，或者使其成为数据源的一部分。更多信息和示例参见[数据源：join](./datasource.md#join) 和 [SQL 查询转换：连接](./sql-translation.md#joins)。

#### 考虑 GroupBy 的替代方案 {#consider-alternatives-to-groupby}

考虑使用 Timeseries 和 TopN 替代 GroupBy。更多信息参见 [GroupBy 查询：替代方案](./groupbyquery.md#alternatives)。

避免对高基数列（例如用户 ID）进行分组。看看能否先应用过滤器，以减少需要分组的结果数量。

#### 查询更小的时间间隔 {#query-over-smaller-intervals}

考虑能否查询更小的时间间隔，以返回更小的结果集。

例如，以下查询没有按时间进行限制，可能会消耗大量资源：

```
SELECT cust_id, sum(revenue) FROM myDatasource
GROUP BY cust_id
```

可以将这个查询拆分为多个针对较短时间跨度的查询，再在客户端合并结果。例如：

```
SELECT cust_id, sum(revenue) FROM myDatasource
GROUP BY cust_id
WHERE __time BETWEEN '2023-07-01' AND '2023-07-31'

SELECT cust_id, sum(revenue) FROM myDatasource
GROUP BY cust_id
WHERE __time BETWEEN '2023-08-01' AND '2023-08-31'
```

#### 减少查询中的计算量 {#reduce-the-computation-in-your-queries}

检查查询是否使用了大量的转换、函数和表达式，并考虑能否改写查询以减少计算量。

## Druid SQL 查询示例 {#druid-sql-query-example}

以下示例查询体现了本文介绍的许多技巧。
该查询：

- 选择特定的维度和指标
- 使用近似计算
- 只从一张表中查询
- 按低基数列分组
- 同时按维度和时间过滤
- 按一个维度和一个度量排序
- 包含 limit

```
SELECT
   FLOOR() AS month,
   country,
   SUM(price),
   APPROX_COUNT_DISTINCT_DS_HLL(userid)
FROM sales
GROUP BY month, country
WHERE artist = 'Madonna' AND TIME_IN_INTERVAL(__time, '2023-08-01/P1M')
ORDER BY country, SUM(price) DESC
LIMIT 100
```
