---
title: "更新数据"
sidebar_label: "更新数据"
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

# 更新数据

Apache&circledR; Druid 将数据和索引存储在按时间分区的[段文件](../design/segments.md)中。
Druid 创建段之后，其内容就无法修改。
你可以替换整个段的数据，或者在某些情况下，覆盖（overshadow）段中的部分数据。

在 Druid 中，你需要使用时间范围来指定要更新的数据，而不是像事务型数据库那样常用主键或维度来指定。指定替换时间范围之外的数据不受影响。
你可以利用 Druid 的这一功能来执行数据的更新、插入和删除，类似于事务型数据库中的 UPSERT 功能。

本教程介绍如何使用 Druid SQL 的 [REPLACE](../multi-stage-query/reference.md#replace) 函数配合 OVERWRITE 子句来更新已有数据。

本教程将带你完成以下用例：

* [覆盖全部数据](#overwrite-all-data)
* [覆盖特定时间范围内的记录](#overwrite-records-for-a-specific-time-range)
* [使用部分段覆盖更新一行数据](#update-a-row-using-partial-segment-overshadowing)

所有示例都使用[多阶段查询（MSQ）](../multi-stage-query/index.md)任务引擎来执行 SQL 语句。

## 前提条件 {#prerequisites}

在按照本教程的步骤操作之前，请按照[快速入门（本地）](index.md)下载 Druid，并在本地机器上运行。你不需要向 Druid 集群加载任何数据。

你应当熟悉在 Druid 中查询数据。如果还没有，请先完成[查询数据](../tutorials/tutorial-query.md)教程。

## 加载示例数据 {#load-sample-data}

使用 [REPLACE](../multi-stage-query/reference.md#replace) 和 [EXTERN](../multi-stage-query/reference.md#extern-function) 函数加载示例数据集。
在 Druid SQL 中，REPLACE 函数既可以创建新的[数据源](../design/storage.md)，也可以更新已有的数据源。

在 Druid [Web 控制台](../operations/web-console.md)中，进入 **Query**（查询）视图并运行以下查询：

```sql
REPLACE INTO "update_tutorial" OVERWRITE ALL
WITH "ext" AS (
  SELECT *
  FROM TABLE(
    EXTERN(
     '{"type":"inline","data":"{\"timestamp\":\"2024-01-01T07:01:35Z\",\"animal\":\"octopus\", \"number\":115}\n{\"timestamp\":\"2024-01-01T05:01:35Z\",\"animal\":\"mongoose\", \"number\":737}\n{\"timestamp\":\"2024-01-01T06:01:35Z\",\"animal\":\"snake\", \"number\":1234}\n{\"timestamp\":\"2024-01-01T01:01:35Z\",\"animal\":\"lion\", \"number\":300}\n{\"timestamp\":\"2024-01-02T07:01:35Z\",\"animal\":\"seahorse\", \"number\":115}\n{\"timestamp\":\"2024-01-02T05:01:35Z\",\"animal\":\"skunk\", \"number\":737}\n{\"timestamp\":\"2024-01-02T06:01:35Z\",\"animal\":\"iguana\", \"number\":1234}\n{\"timestamp\":\"2024-01-02T01:01:35Z\",\"animal\":\"opossum\", \"number\":300}"}',
     '{"type":"json"}'
    )
  ) EXTEND ("timestamp" VARCHAR, "animal" VARCHAR, "number" BIGINT)
)
SELECT
  TIME_PARSE("timestamp") AS "__time",
  "animal",
  "number"
FROM "ext"
PARTITIONED BY DAY

```

在生成的 `update_tutorial` 数据源中，每一行由 `__time`、`animal` 和 `number` 唯一标识。
要查看结果，请打开一个新标签页并运行以下查询：

```sql
SELECT * FROM "update_tutorial"
```

<details>
<summary> 查看结果</summary>

| `__time` | `animal` | `number`|
| -- | -- | -- |
| `2024-01-01T01:01:35.000Z`| `lion`| 300 |
| `2024-01-01T05:01:35.000Z`| `mongoose`| 737 |
| `2024-01-01T06:01:35.000Z`| `snake`| 1234 |
| `2024-01-01T07:01:35.000Z`| `octopus`| 115 |
| `2024-01-02T01:01:35.000Z`| `opossum`| 300 |
| `2024-01-02T05:01:35.000Z`| `skunk`| 737 |
| `2024-01-02T06:01:35.000Z`| `iguana`| 1234 |
| `2024-01-02T07:01:35.000Z`| `seahorse`| 115 |

</details>

结果包含两天内八种动物的记录。

## 覆盖全部数据 {#overwrite-all-data}

你可以将 REPLACE 函数与 OVERWRITE ALL 配合使用，用新数据替换整个数据源，同时删除旧数据。

在 Web 控制台中打开一个新标签页，运行以下查询，覆盖整个 `update_tutorial` 数据源的时间戳数据：

```sql
REPLACE INTO "update_tutorial" OVERWRITE ALL
WITH "ext" AS (SELECT *
FROM TABLE(
  EXTERN(
    '{"type":"inline","data":"{\"timestamp\":\"2024-01-02T07:01:35Z\",\"animal\":\"octopus\", \"number\":115}\n{\"timestamp\":\"2024-01-02T05:01:35Z\",\"animal\":\"mongoose\", \"number\":737}\n{\"timestamp\":\"2024-01-02T06:01:35Z\",\"animal\":\"snake\", \"number\":1234}\n{\"timestamp\":\"2024-01-02T01:01:35Z\",\"animal\":\"lion\", \"number\":300}\n{\"timestamp\":\"2024-01-03T07:01:35Z\",\"animal\":\"seahorse\", \"number\":115}\n{\"timestamp\":\"2024-01-03T05:01:35Z\",\"animal\":\"skunk\", \"number\":737}\n{\"timestamp\":\"2024-01-03T06:01:35Z\",\"animal\":\"iguana\", \"number\":1234}\n{\"timestamp\":\"2024-01-03T01:01:35Z\",\"animal\":\"opossum\", \"number\":300}"}',
    '{"type":"json"}'
  )
) EXTEND ("timestamp" VARCHAR, "animal" VARCHAR, "number" BIGINT))
SELECT
  TIME_PARSE("timestamp") AS "__time",
  "animal",
  "number"
FROM "ext"
PARTITIONED BY DAY
```

<details>
<summary> 查看结果</summary>

| `__time` | `animal` | `number`|
| -- | -- | -- |
| `2024-01-02T01:01:35.000Z`| `lion`| 300 |
| `2024-01-02T05:01:35.000Z`| `mongoose`| 737 |
| `2024-01-02T06:01:35.000Z`| `snake`| 1234 |
| `2024-01-02T07:01:35.000Z`| `octopus`| 115 |
| `2024-01-03T01:01:35.000Z`| `opossum`| 300 |
| `2024-01-03T05:01:35.000Z`| `skunk`| 737 |
| `2024-01-03T06:01:35.000Z`| `iguana`| 1234 |
| `2024-01-03T07:01:35.000Z`| `seahorse`| 115 |

</details>

注意，`__time` 列中的值都推后了一天。

## 覆盖特定时间范围内的记录 {#overwrite-records-for-a-specific-time-range}

你可以使用 REPLACE 函数覆盖数据源中特定的时间范围。覆盖特定时间范围时，该时间范围必须与 PARTITIONED BY 子句中指定的粒度对齐。

在 Web 控制台中打开一个新标签页，运行以下查询，插入一行新数据并更新特定的行。注意，OVERWRITE WHERE 子句让查询只更新日期为 2024-01-03 的记录。

```sql
REPLACE INTO "update_tutorial" 
  OVERWRITE WHERE "__time" >= TIMESTAMP'2024-01-03 00:00:00' AND "__time" < TIMESTAMP'2024-01-04 00:00:00'
WITH "ext" AS (SELECT *
FROM TABLE(
  EXTERN(
    '{"type":"inline","data":"{\"timestamp\":\"2024-01-03T01:01:35Z\",\"animal\":\"tiger\", \"number\":300}\n{\"timestamp\":\"2024-01-03T07:01:35Z\",\"animal\":\"seahorse\", \"number\":500}\n{\"timestamp\":\"2024-01-03T05:01:35Z\",\"animal\":\"polecat\", \"number\":626}\n{\"timestamp\":\"2024-01-03T06:01:35Z\",\"animal\":\"iguana\", \"number\":300}\n{\"timestamp\":\"2024-01-03T01:01:35Z\",\"animal\":\"flamingo\", \"number\":999}"}',
    '{"type":"json"}'
  )
) EXTEND ("timestamp" VARCHAR, "animal" VARCHAR, "number" BIGINT))
SELECT
  TIME_PARSE("timestamp") AS "__time",
  "animal",
  "number"
FROM "ext"
PARTITIONED BY DAY
```

<details>
<summary> 查看结果</summary>

| `__time` | `animal` | `number`|
| -- | -- | -- |
| `2024-01-02T01:01:35.000Z`| `lion`| 300 |
| `2024-01-02T05:01:35.000Z`| `mongoose`| 737 |
| `2024-01-02T06:01:35.000Z`| `snake`| 1234 |
| `2024-01-02T07:01:35.000Z`| `octopus`| 115 |
| `2024-01-03T01:01:35.000Z`| `flamingo`| 999 |
| `2024-01-03T01:01:35.000Z`| `tiger`| 300 |
| `2024-01-03T05:01:35.000Z`| `polecat`| 626 |
| `2024-01-03T06:01:35.000Z`| `iguana`| 300 |
| `2024-01-03T07:01:35.000Z`| `seahorse`| 500 |

</details>

注意结果数据源中的变化：

* 新增了一行 `flamingo`。
* `opossum` 行的值变为 `tiger`。
* `skunk` 行的值变为 `polecat`。
* `iguana` 和 `seahorse` 行的数字发生了变化。

## 使用部分段覆盖更新一行数据 {#update-a-row-using-partial-segment-overshadowing}

在 Druid 中，你可以在特定分区内用较新的数据覆盖整个段或段中部分的旧数据。
这种能力称为[覆盖（overshadowing）](../ingestion/tasks.md#overshadowing-between-segments)。

你可以使用部分覆盖来更新单行数据，方法是在已有数据之上添加一个时间粒度更小的段。
这是一种不太常见的做法，更常见的做法是替换整个时间块（time chunk）。

下面的示例演示如何在混合段粒度下使用部分覆盖来更新数据。  
关于该示例，请注意以下要点：

* 该查询更新某个特定 `number` 行的单条记录。
* 原始数据源使用 DAY 段粒度。
* 新的数据段为 HOUR 粒度，所表示的时间范围比已有数据更小。
* OVERWRITE WHERE 子句和 WHERE TIME_IN_INTERVAL 子句分别指定更新发生的目标位置和更新的数据来源。
* 该查询会替换指定间隔内的所有内容。如果只想更新该间隔内的一部分数据，你必须把所有记录都带入新数据中，只修改需要更改的部分。你可以在 SELECT 列表中使用 [CASE](../querying/sql-functions.md#case) 函数来实现这一点。

```sql
REPLACE INTO "update_tutorial"
   OVERWRITE
       WHERE "__time" >= TIMESTAMP'2024-01-03 05:00:00' AND "__time" < TIMESTAMP'2024-01-03 06:00:00'
SELECT 
   "__time", 
   "animal", 
   CAST(486 AS BIGINT) AS "number"
FROM "update_tutorial" 
WHERE TIME_IN_INTERVAL("__time", '2024-01-03T05:01:35Z/PT1S')
PARTITIONED BY FLOOR(__time TO HOUR)
```

<details>
<summary> 查看结果</summary>

| `__time` | `animal` | `number`|
| -- | -- | -- |
| `2024-01-02T01:01:35.000Z`| `lion`| 300 |
| `2024-01-02T05:01:35.000Z`| `mongoose`| 737 |
| `2024-01-02T06:01:35.000Z`| `snake`| 1234 |
| `2024-01-02T07:01:35.000Z`| `octopus`| 115 |
| `2024-01-03T01:01:35.000Z`| `flamingo`| 999 |
| `2024-01-03T01:01:35.000Z`| `tiger`| 300 |
| `2024-01-03T05:01:35.000Z`| `polecat`| 486 |
| `2024-01-03T06:01:35.000Z`| `iguana`| 300 |
| `2024-01-03T07:01:35.000Z`| `seahorse`| 500 |

</details>

注意，`polecat` 的 `number` 已从 626 变为 486。

多次执行部分段覆盖可能会产生段碎片，进而影响查询性能。可以使用[压缩](../data-management/compaction.md)来消除碎片。

## 了解更多 {#learn-more}

更多信息请参阅以下主题：

* [数据更新](../data-management/update.md)：Druid 中数据更新的概述。
* [使用基于 SQL 的摄取加载文件](../tutorials/tutorial-msq-extern.md)：如何生成引用外部托管数据的查询。
* [使用 REPLACE 覆盖数据](../multi-stage-query/concepts.md#overwrite-data-with-replace)：MSQ 任务引擎如何执行 SQL REPLACE 查询的详细说明。
