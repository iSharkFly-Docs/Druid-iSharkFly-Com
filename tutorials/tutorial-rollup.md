---
title: "使用 rollup 聚合数据"
sidebar_label: "使用 rollup 聚合数据"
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

# 使用 rollup 聚合数据

Apache&circledR; Druid 可以在摄取时通过一种称为“rollup”的过程对原始数据进行汇总。[Rollup](../multi-stage-query/concepts.md#rollup) 是对选定的一组列执行的一级聚合操作，可以减小存储数据的体积。

本教程演示如何在摄取过程中应用 rollup，并展示它在查询执行时产生的效果。教程中的示例使用[多阶段查询（MSQ）](../multi-stage-query/index.md)任务引擎来执行 SQL 语句。

## 前提条件 {#prerequisites}

开始之前，请按照[快速入门（本地）](./index.md)中的说明下载 Druid，并让它在你的本地机器上运行。你不需要向 Druid 集群加载任何数据。

你应当熟悉如何在 Druid 中查询数据。如果还没有，请先完成[查询数据](../tutorials/tutorial-query.md)教程。


## 加载示例数据 {#load-the-example-data}

本教程使用一小份表示 IP 流量的网络流事件示例数据。
这些数据包含从源 IP 地址到目标 IP 地址的数据包数和字节数。

```json
{"timestamp":"2018-01-01T01:01:35Z","srcIP":"1.1.1.1", "dstIP":"2.2.2.2","packets":20,"bytes":9024}
{"timestamp":"2018-01-01T01:01:51Z","srcIP":"1.1.1.1", "dstIP":"2.2.2.2","packets":255,"bytes":21133}
{"timestamp":"2018-01-01T01:01:59Z","srcIP":"1.1.1.1", "dstIP":"2.2.2.2","packets":11,"bytes":5780}
{"timestamp":"2018-01-01T01:02:14Z","srcIP":"1.1.1.1", "dstIP":"2.2.2.2","packets":38,"bytes":6289}
{"timestamp":"2018-01-01T01:02:29Z","srcIP":"1.1.1.1", "dstIP":"2.2.2.2","packets":377,"bytes":359971}
{"timestamp":"2018-01-01T01:03:29Z","srcIP":"1.1.1.1", "dstIP":"2.2.2.2","packets":49,"bytes":10204}
{"timestamp":"2018-01-02T21:33:14Z","srcIP":"7.7.7.7", "dstIP":"8.8.8.8","packets":38,"bytes":6289}
{"timestamp":"2018-01-02T21:33:45Z","srcIP":"7.7.7.7", "dstIP":"8.8.8.8","packets":123,"bytes":93999}
{"timestamp":"2018-01-02T21:35:45Z","srcIP":"7.7.7.7", "dstIP":"8.8.8.8","packets":12,"bytes":2818}
```

使用 [`INSERT INTO`](../multi-stage-query/reference.md#insert) 语句和 [`EXTERN`](../multi-stage-query/reference.md#extern-function) 函数以内联方式摄取数据，加载示例数据集。在 [Druid Web 控制台](../operations/web-console.md)中，进入 **Query**（查询）视图并运行以下查询：

```sql
INSERT INTO "rollup_tutorial"
WITH "inline_data" AS (
  SELECT *
  FROM TABLE(EXTERN('{
    "type":"inline",
    "data":"{\"timestamp\":\"2018-01-01T01:01:35Z\",\"srcIP\":\"1.1.1.1\",\"dstIP\":\"2.2.2.2\",\"packets\":20,\"bytes\":9024}\n{\"timestamp\":\"2018-01-01T01:02:14Z\",\"srcIP\":\"1.1.1.1\",\"dstIP\":\"2.2.2.2\",\"packets\":38,\"bytes\":6289}\n{\"timestamp\":\"2018-01-01T01:01:59Z\",\"srcIP\":\"1.1.1.1\",\"dstIP\":\"2.2.2.2\",\"packets\":11,\"bytes\":5780}\n{\"timestamp\":\"2018-01-01T01:01:51Z\",\"srcIP\":\"1.1.1.1\",\"dstIP\":\"2.2.2.2\",\"packets\":255,\"bytes\":21133}\n{\"timestamp\":\"2018-01-01T01:02:29Z\",\"srcIP\":\"1.1.1.1\",\"dstIP\":\"2.2.2.2\",\"packets\":377,\"bytes\":359971}\n{\"timestamp\":\"2018-01-01T01:03:29Z\",\"srcIP\":\"1.1.1.1\",\"dstIP\":\"2.2.2.2\",\"packets\":49,\"bytes\":10204}\n{\"timestamp\":\"2018-01-02T21:33:14Z\",\"srcIP\":\"7.7.7.7\",\"dstIP\":\"8.8.8.8\",\"packets\":38,\"bytes\":6289}\n{\"timestamp\":\"2018-01-02T21:33:45Z\",\"srcIP\":\"7.7.7.7\",\"dstIP\":\"8.8.8.8\",\"packets\":123,\"bytes\":93999}\n{\"timestamp\":\"2018-01-02T21:35:45Z\",\"srcIP\":\"7.7.7.7\",\"dstIP\":\"8.8.8.8\",\"packets\":12,\"bytes\":2818}"}', 
    '{"type":"json"}')) 
    EXTEND ("timestamp" VARCHAR, "srcIP" VARCHAR, "dstIP" VARCHAR, "packets" BIGINT, "bytes" BIGINT)
)
SELECT
  FLOOR(TIME_PARSE("timestamp") TO MINUTE) AS __time,
  "srcIP",
  "dstIP",
  SUM("bytes") AS "bytes",
  SUM("packets") AS "packets",
  COUNT(*) AS "count"
FROM "inline_data"
GROUP BY 1, 2, 3
PARTITIONED BY DAY
```

注意该摄取语句的以下几个方面：
* 使用 `FLOOR` 函数转换时间戳字段，将时间戳向下取整到分钟。
* 按维度 `timestamp`、`srcIP` 和 `dstIP` 进行分组。
* 创建 `bytes` 和 `packets` 指标，它们分别由对应的输入字段求和得到。
* 还创建了 `count` 指标，用于记录数据源中每一行由多少行 rollup 而来。

使用 rollup 时，Druid 会在截断时间戳之后，把时间戳和维度值都相同的行合并在一起。对于每一组被 rollup 的行，Druid 使用指定的聚合函数计算并存储指标值。

摄取完成后，就可以查询数据了。

## 查询示例数据 {#query-the-example-data}

在 Web 控制台的 **Query** 视图中打开一个新标签页，运行以下查询查看已摄取的数据：

```sql
SELECT * FROM "rollup_tutorial"
```

返回结果如下：

| `__time` | `srcIP` | `dstIP` | `bytes` | `count` | `packets` |
| -- | -- | -- | -- | -- | -- |
| `2018-01-01T01:01:00.000Z` | `1.1.1.1` | `2.2.2.2` | `35,937` | `3` | `286` |
| `2018-01-01T01:02:00.000Z` | `1.1.1.1` | `2.2.2.2` | `366,260` | `2` | `415` |
| `2018-01-01T01:03:00.000Z` | `1.1.1.1` | `2.2.2.2` | `10,204` | `1` | `49` |
| `2018-01-02T21:33:00.000Z` | `7.7.7.7` | `8.8.8.8` | `100,288` | `2` | `161` |
| `2018-01-02T21:35:00.000Z` | `7.7.7.7` | `8.8.8.8` | `2,818` | `1` | `12` |

注意，结果中只有五行，而示例数据中有九行。在下一节中，你将了解这些 rollup 后的行是如何构成的。

## 查看 rollup 的实际效果 {#view-rollup-in-action}

来看原始输入数据中发生在 `2018-01-01T01:01` 这一分钟内的三个事件：

```json
{"timestamp":"2018-01-01T01:01:35Z","srcIP":"1.1.1.1", "dstIP":"2.2.2.2","packets":20,"bytes":9024}
{"timestamp":"2018-01-01T01:01:51Z","srcIP":"1.1.1.1", "dstIP":"2.2.2.2","packets":255,"bytes":21133}
{"timestamp":"2018-01-01T01:01:59Z","srcIP":"1.1.1.1", "dstIP":"2.2.2.2","packets":11,"bytes":5780}
```

在 rollup 过程中，Druid 将这三行合并为一行：

| `__time` | `srcIP` | `dstIP` | `bytes` | `count` | `packets` |
| -- | -- | -- | -- | -- | -- |
| `2018-01-01T01:01:00.000Z` | `1.1.1.1` | `2.2.2.2` | `35,937` | `3` | `286` |

在分组之前，`FLOOR(TIME_PARSE("timestamp") TO MINUTE)` 表达式会按分钟对原始输入的时间戳列进行分桶（向下取整）。

这些输入行之所以被分到一组，是因为它们的维度列 `{timestamp, srcIP, dstIP}` 取值相同。指标列对分组后各行的 `packets` 和 `bytes` 进行求和聚合。`count` 指标表示最终 rollup 后的这一行是由多少行原始输入数据汇总而来的。

接下来，看原始输入数据中发生在 `2018-01-01T01:02` 这一分钟内的两个事件：

```json
{"timestamp":"2018-01-01T01:02:14Z","srcIP":"1.1.1.1", "dstIP":"2.2.2.2","packets":38,"bytes":6289}
{"timestamp":"2018-01-01T01:02:29Z","srcIP":"1.1.1.1", "dstIP":"2.2.2.2","packets":377,"bytes":359971}
```

在 rollup 过程中，这些行被合并为：

| `__time` | `srcIP` | `dstIP` | `bytes` | `count` | `packets` |
| -- | -- | -- | -- | -- | -- |
| `2018-01-01T01:02:00.000Z` | `1.1.1.1` | `2.2.2.2` | `366,260` | `2` | `415` |

在原始输入数据中，`2018-01-01T01:03` 这一分钟内只发生了一个事件：

```json
{"timestamp":"2018-01-01T01:03:29Z","srcIP":"1.1.1.1", "dstIP":"2.2.2.2","packets":49,"bytes":10204}
```

因此不会发生 rollup：

| `__time` | `srcIP` | `dstIP` | `bytes` | `count` | `packets` |
| -- | -- | -- | -- | -- | -- |
| `2018-01-01T01:03:00.000Z` | `1.1.1.1` | `2.2.2.2` | `10,204` | `1` | `49` |


## 了解更多 {#learn-more}

更多信息请参阅以下主题：

* [数据 rollup](../ingestion/rollup.md)：执行 rollup 时的建议和最佳实践。
* [基于 SQL 的摄取概念](../multi-stage-query/concepts.md#rollup)：介绍如何在基于 SQL 的摄取中使用 rollup。
* [基于 SQL 的摄取查询示例](../multi-stage-query/examples.md#insert-with-rollup)：提供另一个数据 rollup 示例。
* [Druid schema 模型](../ingestion/schema-model.md)：了解主时间戳、维度和指标。
