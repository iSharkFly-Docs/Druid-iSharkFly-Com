---
title: "转换输入数据"
sidebar_label: "转换输入数据"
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

# 转换输入数据

本教程演示如何在摄取过程中转换输入数据。

## 前提条件 {#prerequisite}

开始之前，请按照[快速入门（本地）](./index.md)中的说明下载 Apache&circledR; Druid，并让它在你的本地机器上运行。你不需要向 Druid 集群加载任何数据。

你应当熟悉如何在 Druid 中查询数据。如果还没有，请先完成[查询数据](../tutorials/tutorial-query.md)教程。

## 示例数据 {#sample-data}

本教程使用以下示例数据：

```json
{"timestamp":"2018-01-01T07:01:35Z", "animal":"octopus", "location":1, "number":100}
{"timestamp":"2018-01-01T05:01:35Z", "animal":"mongoose", "location":2,"number":200}
{"timestamp":"2018-01-01T06:01:35Z", "animal":"snake", "location":3, "number":300}
{"timestamp":"2018-01-01T01:01:35Z", "animal":"lion", "location":4, "number":300}
```

## 在摄取过程中转换数据 {#transform-data-during-ingestion}

使用 [`INSERT INTO`](../multi-stage-query/reference.md#insert) 语句和 [`EXTERN`](../multi-stage-query/reference.md#extern-function) 函数以内联方式摄取数据，加载示例数据集。在 [Druid Web 控制台](../operations/web-console.md)中，进入 **Query**（查询）视图并运行以下查询：

```sql
INSERT INTO "transform_tutorial"
WITH "ext" AS (
  SELECT *
  FROM TABLE(EXTERN('{"type":"inline","data":"{\"timestamp\":\"2018-01-01T07:01:35Z\",\"animal\":\"octopus\",  \"location\":1, \"number\":100}\n{\"timestamp\":\"2018-01-01T05:01:35Z\",\"animal\":\"mongoose\", \"location\":2,\"number\":200}\n{\"timestamp\":\"2018-01-01T06:01:35Z\",\"animal\":\"snake\", \"location\":3, \"number\":300}\n{\"timestamp\":\"2018-01-01T01:01:35Z\",\"animal\":\"lion\", \"location\":4, \"number\":300}"}', '{"type":"json"}')) EXTEND ("timestamp" VARCHAR, "animal" VARCHAR, "location" BIGINT, "number" BIGINT)
)
SELECT
  TIME_PARSE("timestamp") AS "__time",
  TEXTCAT('super-', "animal") AS "animal",
  "location",
  "number",
  "number" * 3 AS "triple-number"
FROM "ext"
WHERE (TEXTCAT('super-', "animal") = 'super-mongoose' OR "location" = 3 OR "number" = 100)
PARTITIONED BY DAY
```

在 `SELECT` 子句中，你指定了以下转换：
* `animal`：使用 [`TEXTCAT`](../querying/sql-functions.md#textcat) 函数在 `animal` 列的值前加上“super-”。注意，这里只摄取转换后的数据。
* `triple-number`：将 `number` 列乘以 3，并把结果存储在名为 `triple-number` 的列中。注意，该查询会同时摄取原始数据和转换后的数据。

此外，`WHERE` 子句使用三个 OR 运算符，使查询只摄取至少满足以下一个条件（结果为 `true`）的行：

* `TEXTCAT('super-', "animal")` 等于“super-mongoose”
* `location` 等于 3
* `number` 等于 100

一行数据通过过滤器后，摄取作业才会对其应用转换。在本例中，过滤器选中了前三行，因为每一行都至少满足一个 OR 条件。对于选中的行，摄取作业会摄取转换后的 `animal` 列、`location` 列，以及原始的 `number` 列和转换后的 `triple-number` 列。“lion”这一行不满足任何条件，因此既不会被摄取，也不会被转换。

## 查询转换后的数据 {#query-the-transformed-data}

在 Web 控制台的 **Query** 视图中打开一个新标签页，运行以下查询查看已摄取的数据：

```sql
SELECT * FROM "transform_tutorial"
```

返回结果如下：

| `__time` | `animal` | `location` | `number` | `triple-number` | 
| -- | -- | -- | -- | -- |
| `2018-01-01T05:01:35.000Z` | `super-mongoose` | `2` | `200` | `600` |
| `2018-01-01T06:01:35.000Z` | `super-snake` | `3` | `300` | `900` |
| `2018-01-01T07:01:35.000Z` | `super-octopus` | `1` |  `100` | `300` |

注意，“lion”这一行没有出现，而被摄取的另外三行都已应用了转换。

## 了解更多 {#learn-more}

更多信息请参阅以下主题：

* [所有函数](../querying/sql-functions.md)：可用于转换数据的函数列表。
* [转换规范参考](../ingestion/ingestion-spec.md#transformspec)：进一步了解基于 JSON 的批量摄取中的转换。
* [WHERE 子句](../querying/sql.md#where)：了解如何在 Druid SQL 中指定过滤器。