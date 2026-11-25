---
title: "空值处理教程"
sidebar_label: "处理空值"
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

# 空值处理教程

本教程介绍 Apache&circledR; Druid 中字符串列和数值列的空值（null）处理的基本概念。
本教程重点介绍在包含 NULL 值的列上使用逻辑 NOT 运算的过滤器。

## 前提条件 {#prerequisites}

在开始本教程之前，请按照[本地快速入门](index.md)中的说明，
在本地机器上下载并运行 Apache Druid。

本教程假定你熟悉如何使用 [Query 视图](./tutorial-sql-query-view.md)摄取和查询数据。

本教程还假定你没有修改任何与空值处理相关的默认设置。

## 加载包含空值的数据 {#load-data-with-null-values}

本教程的示例数据中，字符串列和数值列都包含空值，如下所示：

```json
{"date": "1/1/2024 1:02:00","title": "example_1","string_value": "some_value","numeric_value": 1}
{"date": "1/1/2024 1:03:00","title": "example_2","string_value": "another_value","numeric_value": 2}
{"date": "1/1/2024 1:04:00","title": "example_3","string_value": "", "numeric_value": null}
{"date": "1/1/2024 1:05:00","title": "example_4","string_value": null, "numeric_value": null}
```

在 Druid 控制台中运行以下查询加载数据：

```sql
REPLACE INTO "null_example" OVERWRITE ALL
WITH "ext" AS (
  SELECT *
  FROM TABLE(
    EXTERN(
      '{"type":"inline","data":"{\"date\": \"1/1/2024 1:02:00\",\"title\": \"example_1\",\"string_value\": \"some_value\",\"numeric_value\": 1}\n{\"date\": \"1/1/2024 1:03:00\",\"title\": \"example_2\",\"string_value\": \"another_value\",\"numeric_value\": 2}\n{\"date\": \"1/1/2024 1:04:00\",\"title\": \"example_3\",\"string_value\": \"\", \"numeric_value\": null}\n{\"date\": \"1/1/2024 1:05:00\",\"title\": \"example_4\",\"string_value\": null, \"numeric_value\": null}"}',
      '{"type":"json"}'
    )
  ) EXTEND ("date" VARCHAR, "title" VARCHAR, "string_value" VARCHAR, "numeric_value" BIGINT)
)
SELECT
  TIME_PARSE("date", 'd/M/yyyy H:mm:ss') AS "__time",
  "title",
  "string_value",
  "numeric_value"
FROM "ext"
PARTITIONED BY DAY
```

Druid 加载完数据后，运行以下查询查看该表：

```sql
SELECT * FROM "null_example"
```

Druid 返回以下结果：

|`__time`|`title`|`string_value`|`numeric_value`|
|---|---|---|---|
|`2024-01-01T01:02:00.000Z`|`example_1`|`some_value`|1|
|`2024-01-01T01:03:00.000Z`|`example_2`|`another_value`|2|
|`2024-01-01T01:04:00.000Z`|`example_3`|`empty`|`null`|
|`2024-01-01T01:05:00.000Z`|`example_4`|`null`|`null`|

注意 example 3 中的空字符串值与 example 4 中的 null 字符串值之间的区别。

## 字符串查询示例 {#string-query-example}

本节中的查询演示字符串的空值处理。
以下查询过滤出字符串值不等于 `some_value` 的行：

```sql
SELECT COUNT(*)
FROM "null_example"
WHERE "string_value" != 'some_value'
```

Druid 返回 2，分别对应 `another_value` 和空字符串 `""`。null 值不会被计入。

注意，null 值会被计入 `COUNT(*)`，但不会被计入该列的值计数，如下所示：

```sql
SELECT "string_value",
      COUNT(*) AS count_all_rows,
      COUNT("string_value") AS count_values
FROM "inline_data"
GROUP BY 1
```

Druid 返回以下结果：

|`string_value`|`count_all_rows`|`count_values`|
|---|---|---|
|`null`|1|0|
|`empty`|1|1|
|`another_value`|1|1|
|`some_value`|1|1|

另外请注意，GROUP BY 表达式会为 `null` 和空字符串分别生成不同的条目。

### 同时过滤空字符串和 null {#filter-for-empty-strings-in-addition-to-null}

如果你的查询需要把空字符串和 null 值同等对待，可以在过滤器中使用 OR 运算符。例如，选择所有值为 null 或空字符串的行：

```sql
SELECT *
FROM "null_example"
WHERE "string_value" IS NULL OR "string_value" = ''
```

Druid 返回以下结果：

|`__time`|`title`|`string_value`|`numeric_value`|
|---|---|---|---|
|`2024-01-01T01:04:00.000Z`|`example_3`|`empty`|`null`|
|`2024-01-01T01:05:00.000Z`|`example_4`|`null`|`null`|

再举一个例子，如果你不想计入空字符串，可以使用 FILTER 将其排除。例如：

```sql
SELECT COUNT("string_value") FILTER(WHERE "string_value" <> '')
FROM "null_example"
```

Druid 返回 2。空字符串和 null 值都被排除了。

## 数值查询示例 {#numeric-query-examples}

在数值比较中，Druid 不会计入 null 值。

```sql
SELECT COUNT(*)
FROM "null_example"
WHERE "numeric_value" < 2
```

Druid 返回 1。example 3 和 example 4 中的 `null` 值被排除了。

此外请注意，null 值的行为并不等同于 0。例如：

```sql
SELECT numeric_value + 1
FROM "null_example"
WHERE "__time" > '2024-01-01 01:04:00.000Z'
```

Druid 返回 `null` 而不是 1。一种做法是使用 COALESCE 函数处理空值。例如：

```sql
SELECT COALESCE(numeric_value, 0) + 1
FROM "null_example"
WHERE "__time" > '2024-01-01 01:04:00.000Z'
```

在这种情况下，Druid 返回 1。

## 摄取时过滤 {#ingestion-time-filtering}

同样的空值处理规则也适用于摄取时。
以下查询用经过 WHERE 子句过滤的数据替换示例数据：

```sql
REPLACE INTO "null_example" OVERWRITE ALL
WITH "ext" AS (
  SELECT *
  FROM TABLE(
    EXTERN(
      '{"type":"inline","data":"{\"date\": \"1/1/2024 1:02:00\",\"title\": \"example_1\",\"string_value\": \"some_value\",\"numeric_value\": 1}\n{\"date\": \"1/1/2024 1:03:00\",\"title\": \"example_2\",\"string_value\": \"another_value\",\"numeric_value\": 2}\n{\"date\": \"1/1/2024 1:04:00\",\"title\": \"example_3\",\"string_value\": \"\", \"numeric_value\": null}\n{\"date\": \"1/1/2024 1:05:00\",\"title\": \"example_4\",\"string_value\": null, \"numeric_value\": null}"}',
      '{"type":"json"}'
    )
  ) EXTEND ("date" VARCHAR, "title" VARCHAR, "string_value" VARCHAR, "numeric_value" BIGINT)
)
SELECT
  TIME_PARSE("date", 'd/M/yyyy H:mm:ss') AS "__time",
  "title",
  "string_value",
  "numeric_value"
FROM "ext"
WHERE "string_value" != 'some_value'
PARTITIONED BY DAY
```

生成的数据集只包含两行。Druid 过滤掉了 example 1（`some_value`）和 example 4（`null`）：

|`__time`|`title`|`string_value`|`numeric_value`|
|---|---|---|---|
|`2024-01-01T01:03:00.000Z`|`example_2`|`another_value`|2|
|`2024-01-01T01:04:00.000Z`|`example_3`|`empty`|`null`|

## 了解更多 {#learn-more}

更多信息请参阅：
- [空值](../querying/sql-data-types.md#null-values)
- [Learn druid](https://github.com/implydata/learn-druid/) 中的 "Generating and working with NULL values" notebook
