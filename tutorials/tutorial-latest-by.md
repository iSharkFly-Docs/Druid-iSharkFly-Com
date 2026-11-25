---
title: "查询最新值"
sidebar_label: "查询最新数据"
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

# 查询最新值

本教程介绍在 Apache&circledR; Druid 中处理那些在其他数据库里可能用 UPSERT 解决的用例的策略。你可以在查询时使用 LATEST_BY 聚合，或者在插入时为数值维度使用“增量”（delta）。

[更新数据](./tutorial-update-data.md)教程演示了如何使用批量操作按时间戳更新数据，其中包括 UPSERT 的场景。不过，对于流式数据，你或许可以使用 LATEST_BY 或增量来满足原本需要通过更新来实现的需求。

## 前提条件 {#prerequisites}

在按照本教程的步骤操作之前，请按照[本地快速入门](index.md)下载 Druid，并在本地机器上运行。你不需要向 Druid 集群加载任何数据。

你应当熟悉在 Druid 中查询数据。如果还没有，请先完成[查询数据](../tutorials/tutorial-query.md)教程。

## 使用 LATEST_BY 获取更新后的值 {#use-latest-by-to-retrieve-updated-values}

有时，你希望读取某个维度或度量相对于另一个维度的最新值。在事务型数据库中，你可能会使用 UPSERT 来维护维度或度量；而在 Druid 中，你可以在摄取时追加所有更新或变更。借助 LATEST_BY 函数，你可以通过以下形式的查询获取维度的最新值：

```sql
SELECT dimension,
       LATEST_BY(changed_dimension, updated_timestamp)
FROM my_table
GROUP BY 1
```

在这个示例中，`update_timestamp` 表示用于判断“最新”值的参考时间戳。它可以是 `__time`，也可以是其他时间戳。

例如，考虑下面这张记录用户总积分的事件表：

| `__time` |  `user_id`| `points`|
| --- | --- | --- |
| `2024-01-01T01:00:00.000Z`|`funny_bunny1`| 10 |
| `2024-01-01T01:05:00.000Z`|`funny_bunny1`| 30 |
| `2024-01-01T02:00:00.000Z`|`funny_bunny1`| 35 |
| `2024-01-01T02:00:00.000Z`|`silly_monkey2`| 30 |
| `2024-01-01T02:05:00.000Z`|`silly_monkey2`| 55 |
| `2024-01-01T03:00:00.000Z`|`funny_bunny1`| 40 |

<details>
<summary>插入示例数据</summary>

在 Druid Web 控制台中，进入 **Query**（查询）视图，运行以下查询插入示例数据：

```sql
REPLACE INTO "latest_by_tutorial1" OVERWRITE ALL
WITH "ext" AS (
  SELECT *
  FROM TABLE(
    EXTERN(
     '{"type":"inline","data":"{\"timestamp\":\"2024-01-01T01:00:00Z\",\"user_id\":\"funny_bunny1\", \"points\":10}\n{\"timestamp\":\"2024-01-01T01:05:00Z\",\"user_id\":\"funny_bunny1\", \"points\":30}\n{\"timestamp\": \"2024-01-01T02:00:00Z\",\"user_id\":\"funny_bunny1\", \"points\":35}\n{\"timestamp\":\"2024-01-01T02:00:00Z\",\"user_id\":\"silly_monkey2\", \"points\":30}\n{\"timestamp\":\"2024-01-01T02:05:00Z\",\"user_id\":\"silly_monkey2\", \"points\":55}\n{\"timestamp\":\"2024-01-01T03:00:00Z\",\"user_id\":\"funny_bunny1\", \"points\":40}"}',
     '{"type":"json"}'
    )
  ) EXTEND ("timestamp" VARCHAR, "user_id" VARCHAR, "points" BIGINT)
)
SELECT
  TIME_PARSE("timestamp") AS "__time",
  "user_id",
  "points"
FROM "ext"
PARTITIONED BY DAY
```
</details>

运行以下查询，获取每个 `user_id` 最新的 `points` 值：

```sql
SELECT user_id,
     LATEST_BY("points", "__time") AS latest_points
FROM latest_by_tutorial1
GROUP BY 1
```

结果如下：

|`user_id`|`total_points`|
| --- | --- |
|`silly_monkey2`| 55 |
|`funny_bunny1`| 40 |

在这个示例中，值每次都在增加，但即使值上下波动，这种方法同样适用。

你可以将这种形式的查询作为子查询做进一步处理。不过，如果 `user_id` 的值很多，查询的开销可能会很大。

如果你想在一个较大粒度的时间范围内追踪不同时间点的最新值，就需要一个额外的时间戳来记录更新时间，这样 Druid 才能追踪最新版本。考虑下面的数据，它表示在一小时时间范围内更新的各个用户的积分。`__time` 是小时粒度，而 `updated_timestamp` 是分钟粒度：

| `__time` | `updated_timestamp` | `user_id`| `points`|
| --- | --- | --- | --- |
| `2024-01-01T01:00:00.000Z`| `2024-01-01T01:00:00.000Z`|`funny_bunny1`| 10 |
|`2024-01-01T01:00:00.000Z`| `2024-01-01T01:05:00.000Z`|`funny_bunny1`| 30 |
|`2024-01-01T02:00:00.000Z`| `2024-01-01T02:00:00.000Z`|`funny_bunny1`| 35 |
|`2024-01-01T02:00:00.000Z`|`2024-01-01T02:00:00.000Z`|`silly_monkey2`| 30 |
|`2024-01-01T02:00:00.000Z`| `2024-01-01T02:05:00.000Z`|`silly_monkey2`| 55 |
|`2024-01-01T03:00:00.000Z`| `2024-01-01T03:00:00.000Z`|`funny_bunny1`| 40 |

<details>
<summary>插入示例数据</summary>

在 **Query** 视图中打开一个新标签页，运行以下查询插入示例数据：

```sql
REPLACE INTO "latest_by_tutorial2" OVERWRITE ALL
WITH "ext" AS (
  SELECT *
  FROM TABLE(
    EXTERN(
     '{"type":"inline","data":"{\"timestamp\":\"2024-01-01T01:00:00Z\",\"updated_timestamp\":\"2024-01-01T01:00:00Z\",\"user_id\":\"funny_bunny1\", \"points\":10}\n{\"timestamp\":\"2024-01-01T01:05:00Z\",\"updated_timestamp\":\"2024-01-01T01:05:00Z\",\"user_id\":\"funny_bunny1\", \"points\":30}\n{\"timestamp\": \"2024-01-01T02:00:00Z\",\"updated_timestamp\":\"2024-01-01T02:00:00Z\",\"user_id\":\"funny_bunny1\", \"points\":35}\n{\"timestamp\":\"2024-01-01T02:00:00Z\",\"updated_timestamp\":\"2024-01-01T02:00:00Z\",\"user_id\":\"silly_monkey2\", \"points\":30}\n{\"timestamp\":\"2024-01-01T02:00:00Z\",\"updated_timestamp\":\"2024-01-01T02:05:00Z\",\"user_id\":\"silly_monkey2\", \"points\":55}\n{\"timestamp\":\"2024-01-01T03:00:00Z\",\"updated_timestamp\":\"2024-01-01T03:00:00Z\",\"user_id\":\"funny_bunny1\", \"points\":40}"}',
     '{"type":"json"}'
    )
  ) EXTEND ("timestamp" VARCHAR, "updated_timestamp" VARCHAR, "user_id" VARCHAR, "points" BIGINT)
)
SELECT
  TIME_PARSE("timestamp") AS "__time",
  "updated_timestamp",
  "user_id",
  "points"
FROM "ext"
PARTITIONED BY DAY
```
</details>


运行以下查询，按用户获取每小时最新的积分值：

```sql
SELECT FLOOR("__time" TO HOUR) AS "hour_time",
      "user_id",
       LATEST_BY("points", TIME_PARSE(updated_timestamp)) AS "latest_points_hour"
FROM latest_by_tutorial2
GROUP BY 1,2
```

结果如下：

| `hour_time` | `user_id` | `latest_points_hour`|
|---|---|---|
|`2024-01-01T01:00:00.000Z`|`funny_bunny1`|20|
|`2024-01-01T02:00:00.000Z`|`funny_bunny1`|5|
|`2024-01-01T02:00:00.000Z`|`silly_monkey2`|25|
|`2024-01-01T03:00:00.000Z`|`funny_bunny1`|10|

LATEST_BY 是一个聚合函数。当与某个维度（例如 `user_id`）匹配的更新行不多时，它非常高效，但它会扫描具有相同维度值的所有匹配行。对于更新次数非常多的维度，例如某个用户玩了一百万次游戏，且更新没有按时间顺序到达，Druid 就需要处理与该 `user_id` 匹配的所有行，找出时间戳最大的那一行，才能给出最新数据。

例如，如果更新占数据的 1-5%，查询性能会很好；如果更新占数据的 50% 或更多，查询就会很慢。

为了缓解这一问题，你可以设置一个周期性的批量摄取作业，将修改过的数据重新索引到一个新的数据源中，通过预先计算并存储最新值，让查询可以直接进行而无需分组，从而降低这类查询的开销。注意，在下一次刷新之前，你看到的最新数据并不是实时的。
 
另一种做法是，在摄取时使用 LATEST_BY 进行聚合，并通过流式摄取将更新追加到启用了 rollup 的数据源中。向某个时间块追加数据会添加新的段，并不能完美地 rollup 数据，因此有些行可能只是部分 rollup 而非完整 rollup，你可能会得到多行部分 rollup 的数据。在这种情况下，你仍然需要使用 GROUP BY 查询才能正确查询已 rollup 的数据源。你可以调优自动压缩，大幅减少过时行的数量并提升性能。

## 使用增量值和聚合处理更新的值 {#use-delta-values-and-aggregation-for-updated-values}

与其在事件中追加最新的总值，不如在每个事件中记录值的变化量，并使用你平常使用的聚合器。这种方法可能让你在查询中省去一层聚合和分组。

对于大多数应用，你可以将事件数据直接发送到 Druid，无需预处理。例如，向 Druid 发送曝光次数时，不要发送从昨天起累计的总曝光次数，只需发送最近的曝光次数，然后在查询时由 Druid 聚合出总数。Druid 针对大量行的累加做了优化，所以对于熟悉批处理或预聚合数据的人来说，这一点可能有些违反直觉。

例如，假设某个数据源有一个度量列 `y`，你使用 SUM 对其聚合，并按另一个维度 `x` 分组。如果要将 `y` 的值从 3 更新为 2，就为 `y` 插入 -1。这样，对于任何按 `x` 分组的查询，聚合结果 `SUM(y)` 都是正确的。这可能带来显著的性能优势，但代价是聚合方式必须始终是 SUM。

在其他情况下，数据的更新本身可能就已经是相对于原始值的增量，因此追加这些更新所需的数据工程工作会很简单。缓解性能影响的方法与前面的示例相同：在摄取时使用 rollup，并结合持续运行的自动压缩。

例如，考虑下面这张事件表，它记录了用户在一段时间内获得或失去的积分：

| `__time` |  `user_id`| `delta`|
| --- | --- | --- |
| `2024-01-01T01:00:00.000Z`|`funny_bunny1`| 10 |
| `2024-01-01T01:05:00.000Z`|`funny_bunny1`| 10 |
| `2024-01-01T02:00:00.000Z`|`funny_bunny1`| 5 |
| `2024-01-01T02:00:00.000Z`|`silly_monkey2`| 30 |
| `2024-01-01T02:05:00.000Z`|`silly_monkey2`| -5 |
| `2024-01-01T03:00:00.000Z`|`funny_bunny1`| 10 |

<details>
<summary>插入示例数据</summary>

在 **Query** 视图中打开一个新标签页，运行以下查询插入示例数据：

```sql
REPLACE INTO "delta_tutorial" OVERWRITE ALL
WITH "ext" AS (
  SELECT *
  FROM TABLE(
    EXTERN(
     '{"type":"inline","data":"{\"timestamp\":\"2024-01-01T01:00:00Z\",\"user_id\":\"funny_bunny1\", \"points\":10}\n{\"timestamp\":\"2024-01-01T01:05:00Z\",\"user_id\":\"funny_bunny1\", \"points\":10}\n{\"timestamp\": \"2024-01-01T02:00:00Z\",\"user_id\":\"funny_bunny1\", \"points\":5}\n{\"timestamp\":\"2024-01-01T02:00:00Z\",\"user_id\":\"silly_monkey2\", \"points\":30}\n{\"timestamp\":\"2024-01-01T02:05:00Z\",\"user_id\":\"silly_monkey2\", \"points\":-5}\n{\"timestamp\":\"2024-01-01T03:00:00Z\",\"user_id\":\"funny_bunny1\", \"points\":10}"}',
     '{"type":"json"}'
    )
  ) EXTEND ("timestamp" VARCHAR, "user_id" VARCHAR, "points" BIGINT)
)
SELECT
  TIME_PARSE("timestamp") AS "__time",
  "user_id",
  "points" AS "delta"
FROM "ext"
PARTITIONED BY DAY
```

</details>

下面的查询返回的每小时积分与第二个 LATEST_BY 示例相同：

```sql
SELECT FLOOR("__time" TO HOUR) as "hour_time",
       "user_id",
       SUM("delta") AS "latest_points_hour"
FROM "delta_tutorial"
GROUP BY 1,2
```

## 了解更多 {#learn-more}

更多信息请参阅以下主题：

* [更新数据](./tutorial-update-data.md)：在 Druid 中更新数据的教程。
* [数据更新](../data-management/update.md)：Druid 中数据更新的概述。
