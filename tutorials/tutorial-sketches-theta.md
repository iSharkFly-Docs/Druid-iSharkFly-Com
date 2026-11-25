---
title: "使用 Theta sketch 进行近似计算"
sidebar_label: "Theta sketch 教程"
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

# 使用 Theta sketch 进行近似计算

Apache&circledR; Druid 可以支撑点击流的实时采集、流式处理和交互式可视化。
点击流分析中的一个常见问题是统计唯一事物的数量，例如访客数或会话数。
通常这需要扫描所有明细数据，因为在对数字进行聚合时，唯一计数是无法直接相加的。

## 在大型数据集上进行计数和集合运算的难题 {#the-problem-with-counts-and-set-operations-on-large-data-sets}

假设你想知道观看某部电视剧各集的访客人数。比如你发现某一天有 1000 名唯一访客观看了第一集，有 800 名访客观看了第二集。你可能还想进一步探究一些趋势，例如：
- 有多少访客 _两集都_ 看了？
- 有多少访客 _至少看了其中一集_？
- 有多少访客看了第 1 集 _但没有看_ 第 2 集？

仅凭聚合后的数字无法回答这些问题。你必须回到明细数据，逐行扫描。如果数据量足够大，这可能需要非常长的时间，也就无法进行交互式的数据探索。

另一个麻烦是唯一计数与 rollup 配合得不好。在这个例子中，如果每个 15 分钟时间间隔<sup>[^1]</sup>、每部剧、每一集只需要一行数据，那就再好不过了。毕竟你关心的并不是单个用户 ID，而只是唯一计数。

[^1]: 为什么是 15 分钟而不是 1 小时？15 分钟的时间间隔更适合各国时区，因为时区并不总是按整小时对齐。例如印度相差 30 分钟，尼泊尔甚至相差 45 分钟。使用 15 分钟粒度的聚合，你也能为这些时区计算出每小时的汇总值！

有没有办法避免每次都要处理明细数据，甚至还能启用 rollup？
这就轮到 Theta sketch 登场了。

## 使用 Theta sketch 快速近似计算集合运算 {#use-theta-sketches-for-fast-approximation-with-set-operations}

使用 Theta sketch，可以快速得到构建 sketch 所用的值的去重计数的近似估计值。
Theta sketch 是一种概率数据结构，能够在已知误差分布的前提下对大数据进行近似分析。
Druid 的实现基于 [Apache DataSketches](https://datasketches.apache.org/) 库。

Theta sketch 具有以下特性：
* 与其他 sketch 一样，Theta sketch 是 **可合并的**。这意味着你可以处理经过 rollup 的数据，并在不同的时间间隔上合并 sketch，从而充分利用 Druid 的 rollup 功能。
* 在 Druid 支持的 sketch 中，Theta sketch 特有的一点是支持 **集合运算**。给定基于两个数据子集的 Theta sketch，你可以计算这两个子集的并集、交集或差集。这样就能回答诸如示例中观看了特定剧集组合的访客人数之类的问题。

在本教程中，你将学习如何：
* 在摄取时根据输入数据创建 Theta sketch。
* 在 Theta sketch 上执行去重计数和集合运算查询，探究前面提出的问题。


## 前提条件 {#prerequisites}

在继续之前，请按照[单机快速入门](./index.md)中的说明下载 Druid，并在本地机器上运行。你不需要向 Druid 集群加载任何数据。

最好先完成[教程：加载文件](../tutorials/tutorial-batch.md)和[教程：查询数据](../tutorials/tutorial-query.md)。

## 示例数据 {#sample-data}

本教程使用以下数据：
- **date**：时间戳。这里只是日期，不过如前所述，在实际场景中使用更细的粒度更合理。
- **uid**：用户 ID
- **show**：电视剧名称
- **episode**：剧集标识

```csv
date,uid,show,episode
2022-05-19,alice,Game of Thrones,S1E1
2022-05-19,alice,Game of Thrones,S1E2
2022-05-19,alice,Game of Thrones,S1E1
2022-05-19,bob,Bridgerton,S1E1
2022-05-20,alice,Game of Thrones,S1E1
2022-05-20,carol,Bridgerton,S1E2
2022-05-20,dan,Bridgerton,S1E1
2022-05-21,alice,Game of Thrones,S1E1
2022-05-21,carol,Bridgerton,S1E1
2022-05-21,erin,Game of Thrones,S1E1
2022-05-21,alice,Bridgerton,S1E1
2022-05-22,bob,Game of Thrones,S1E1
2022-05-22,bob,Bridgerton,S1E1
2022-05-22,carol,Bridgerton,S1E2
2022-05-22,bob,Bridgerton,S1E1
2022-05-22,erin,Game of Thrones,S1E1
2022-05-22,erin,Bridgerton,S1E2
2022-05-23,erin,Game of Thrones,S1E1
2022-05-23,alice,Game of Thrones,S1E1
```

## 使用 Theta sketch 摄取数据 {#ingest-data-using-theta-sketches}

使用 [`INSERT INTO`](../multi-stage-query/reference.md#insert) 语句和 [`EXTERN`](../multi-stage-query/reference.md#extern-function) 函数以内联方式摄取示例数据集。在 [Druid Web 控制台](../operations/web-console.md)中进入 **Query** 视图，运行以下查询：

```sql
INSERT INTO "ts_tutorial"
WITH "source" AS (SELECT * FROM TABLE(
  EXTERN(
    '{"type":"inline","data":"date,uid,show,episode\n2022-05-19,alice,Game of Thrones,S1E1\n2022-05-19,alice,Game of Thrones,S1E2\n2022-05-19,alice,Game of Thrones,S1E1\n2022-05-19,bob,Bridgerton,S1E1\n2022-05-20,alice,Game of Thrones,S1E1\n2022-05-20,carol,Bridgerton,S1E2\n2022-05-20,dan,Bridgerton,S1E1\n2022-05-21,alice,Game of Thrones,S1E1\n2022-05-21,carol,Bridgerton,S1E1\n2022-05-21,erin,Game of Thrones,S1E1\n2022-05-21,alice,Bridgerton,S1E1\n2022-05-22,bob,Game of Thrones,S1E1\n2022-05-22,bob,Bridgerton,S1E1\n2022-05-22,carol,Bridgerton,S1E2\n2022-05-22,bob,Bridgerton,S1E1\n2022-05-22,erin,Game of Thrones,S1E1\n2022-05-22,erin,Bridgerton,S1E2\n2022-05-23,erin,Game of Thrones,S1E1\n2022-05-23,alice,Game of Thrones,S1E1"}',
    '{"type":"csv","findColumnsFromHeader":true}'
  )
) EXTEND ("date" VARCHAR, "show" VARCHAR, "episode" VARCHAR, "uid" VARCHAR))
SELECT
  TIME_FLOOR(TIME_PARSE("date"), 'P1D') AS "__time",
  "show",
  "episode",
  COUNT(*) AS "count",
  DS_THETA("uid") AS "theta_uid"
FROM "source"
GROUP BY 1, 2, 3
PARTITIONED BY DAY
```

注意 `SELECT` 语句中的 `theta_uid` 列。它在摄取期间为 `uid` 列定义了 `thetaSketch` 聚合器。
在这个场景中，你关心的不是单个用户 ID，而只是唯一计数。
因此，这里使用 `DS_THETA` 函数基于 `uid` 的值创建 Theta sketch。

[`DS_THETA`](../development/extensions-core/datasketches-theta.md#aggregator) 有一个可选的第二个参数，用于控制 sketch 的精度和大小。

`GROUP BY` 语句把同一天观看的同一部剧同一集的记录归为一组。

## 查询 Theta sketch 列 {#query-the-theta-sketch-column}

根据 Theta sketch 列计算唯一计数的估计值包括以下步骤：

1. 在 Druid SQL 中通过 `DS_THETA` [聚合函数](../querying/sql-aggregations.md#theta-sketch-functions)合并该列中的 Theta sketch。
2. 使用 [`THETA_SKETCH_ESTIMATE`](../querying/sql-scalar.md#theta-sketch-functions) 函数从合并后的 sketch 中获取估计值。

在第 1 步和第 2 步之间，可以应用集合函数，具体见后文的[集合运算](#set-operations)。

### 基本计数 {#basic-counting}

首先看看 Druid 中的数据是什么样子。在查询编辑器中运行以下 SQL 语句：
```sql
SELECT * FROM ts_tutorial
```

![使用 SELECT 全部查询查看数据](../en/assets/tutorial-theta-03.png)

Theta sketch 列 `theta_uid` 显示为一个 Base64 编码的字符串，其背后是一个位图。

以下查询使用 `THETA_SKETCH_ESTIMATE` 计算用户 ID 的去重计数，并按其他维度分组：

```sql
SELECT
  __time,
  "show",
  "episode",
  THETA_SKETCH_ESTIMATE(theta_uid) AS users
FROM ts_tutorial
```

![使用 Theta sketch 进行去重计数](../en/assets/tutorial-theta-04.png)

### 过滤指标 {#filtered-metrics}

Druid 支持使用[过滤指标](../querying/sql-aggregations.md)。这意味着你可以在查询的 SELECT 部分中加入 WHERE 子句。
:::info
 对于 Theta sketch，过滤子句必须插入在聚合器和估计器之间。
:::

例如，查询观看过 _Bridgerton_ 的唯一用户总数：

```sql
SELECT APPROX_COUNT_DISTINCT_DS_THETA(theta_uid) FILTER(WHERE "show" = 'Bridgerton') AS users
FROM ts_tutorial
```

![使用 Theta sketch 和过滤器进行去重计数](../en/assets/tutorial-theta-05.png)


在上面的查询中，`APPROX_COUNT_DISTINCT_DS_THETA` 等价于按如下方式调用 `DS_THETA` 和 `THETA_SKETCH_ESIMATE`：

```sql
SELECT THETA_SKETCH_ESTIMATE(
         DS_THETA(theta_uid) FILTER(WHERE "show" = 'Bridgerton')
       ) AS users
FROM ts_tutorial
```

`APPROX_COUNT_DISTINCT_DS_THETA` 函数执行了以下操作：

* `DS_THETA`：基于 Theta sketch 列创建一个新的 Theta sketch。
* `THETA_SKETCH_ESTIMATE`：根据 `DS_THETA` 的输出计算去重计数的估计值。

注意，过滤子句会把聚合查询限定在与过滤器匹配的行上。

### 集合运算 {#set-operations}

把在聚合器中过滤的能力与 _集合运算_ 结合起来，终于可以回答引言中提出的问题了。

有多少用户两集 _Bridgerton_ 都看了？使用 `THETA_SKETCH_INTERSECT` 计算两个（或多个）用户分组交集的唯一计数：

```sql
SELECT THETA_SKETCH_ESTIMATE(
         THETA_SKETCH_INTERSECT(
           DS_THETA(theta_uid) FILTER(WHERE "show" = 'Bridgerton' AND "episode" = 'S1E1'),
           DS_THETA(theta_uid) FILTER(WHERE "show" = 'Bridgerton' AND "episode" = 'S1E2')
         )
       ) AS users
FROM ts_tutorial
```

![使用 Theta sketch、过滤器和集合运算进行去重计数](../en/assets/tutorial-theta-06.png)

同样，集合函数被插入在聚合器和估计器之间。

类似地，使用 `THETA_SKETCH_UNION` 计算观看了 _任意一集_ 的访客人数：

```sql
SELECT THETA_SKETCH_ESTIMATE(
         THETA_SKETCH_UNION(
           DS_THETA(theta_uid) FILTER(WHERE "show" = 'Bridgerton' AND "episode" = 'S1E1'),
           DS_THETA(theta_uid) FILTER(WHERE "show" = 'Bridgerton' AND "episode" = 'S1E2')
         )
       ) AS users
FROM ts_tutorial
```

![使用 Theta sketch、过滤器和集合运算进行去重计数](../en/assets/tutorial-theta-07.png)

最后还有 `THETA_SKETCH_NOT`，它计算两个或多个用户分组的差集。
结果表示有多少访客看了 Bridgerton 的第 1 集但没有看第 2 集。


```sql
SELECT THETA_SKETCH_ESTIMATE(
         THETA_SKETCH_NOT(
           DS_THETA(theta_uid) FILTER(WHERE "show" = 'Bridgerton' AND "episode" = 'S1E1'),
           DS_THETA(theta_uid) FILTER(WHERE "show" = 'Bridgerton' AND "episode" = 'S1E2')
         )
       ) AS users
FROM ts_tutorial
```

![使用 Theta sketch、过滤器和集合运算进行去重计数](../en/assets/tutorial-theta-08.png)

## 结论 {#conclusions}

- 在 Apache Druid 中，可以使用 Theta sketch 对大型数据集进行去重计数。
- 这样就可以使用 rollup 并丢弃单个值，只在 sketch 中保留统计近似值。
- 借助 Theta sketch 的集合运算，关联分析变得更加容易，例如回答哪些用户分组之间存在关联、重叠程度有多大之类的问题。

## 了解更多 {#learn-more}

更多信息请参阅以下主题：
* [Theta sketch](../development/extensions-core/datasketches-theta.md)：Druid 中 Theta sketch 的摄取和原生查询参考。
* [Theta sketch 标量函数](../querying/sql-scalar.md#theta-sketch-functions)和 [Theta sketch 聚合函数](../querying/sql-aggregations.md#theta-sketch-functions)：Druid SQL 查询中的 Theta sketch 函数。
* [高基数列的 sketch](../ingestion/schema-design.md#sketches-for-high-cardinality-columns)：涉及 sketch 的 Druid schema 设计。
* [DataSketches 扩展](../development/extensions-core/datasketches-extension.md)：进一步了解 Druid 中的 DataSketches 扩展以及其他可用的 sketch。
* 使用 Theta sketch 的查询精度取决于 Theta sketch 的大小 _k_ 以及你执行的运算。更多详情请参阅 [Apache DataSketches 文档](https://datasketches.apache.org/docs/Theta/ThetaAccuracy.html)。

## 致谢 {#acknowledgments}

本教程改编自社区成员 Hellmar Becker 的一篇[博客文章](https://blog.hellmar-becker.de/2022/06/05/druid-data-cookbook-counting-unique-visitors-for-overlapping-segments/)。
