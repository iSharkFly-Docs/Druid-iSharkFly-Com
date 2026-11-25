---
title: "数组"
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

# 数组

Apache&circledR; Druid 支持 `VARCHAR`、`BIGINT` 和 `DOUBLE` 类型的 SQL 标准 `ARRAY` 类型列（对应的原生类型为 `ARRAY<STRING>`、`ARRAY<LONG>` 和 `ARRAY<DOUBLE>`）。其他更复杂的 ARRAY 类型必须存储在[嵌套列](nested-columns.md)中。Druid 的 ARRAY 类型不同于[多值维度](multi-value-dimensions.md)，后者的行为与标准数组有很大差异。

本文介绍 `ARRAY` 类型列的插入、过滤和分组行为。
关于在 SQL 中处理 ARRAY 列和类型时可用的函数，更多细节请参阅 [Druid SQL 数据类型文档](sql-data-types.md#arrays)和 [SQL 数组函数参考](sql-array-functions.md)。

下面各节基于以下示例数据介绍插入、过滤和分组行为，这些数据包含 3 个数组类型的列：

```json lines
{"timestamp": "2023-01-01T00:00:00", "label": "row1", "arrayString": ["a", "b"],  "arrayLong":[1, null,3], "arrayDouble":[1.1, 2.2, null]}
{"timestamp": "2023-01-01T00:00:00", "label": "row2", "arrayString": [null, "b"], "arrayLong":null,        "arrayDouble":[999, null, 5.5]}
{"timestamp": "2023-01-01T00:00:00", "label": "row3", "arrayString": [],          "arrayLong":[1, 2, 3],   "arrayDouble":[null, 2.2, 1.1]} 
{"timestamp": "2023-01-01T00:00:00", "label": "row4", "arrayString": ["a", "b"],  "arrayLong":[1, 2, 3],   "arrayDouble":[]}
{"timestamp": "2023-01-01T00:00:00", "label": "row5", "arrayString": null,        "arrayLong":[],          "arrayDouble":null}
```

## 摄取数组 {#ingesting-arrays}

### 原生批量摄取和流式摄取 {#native-batch-and-streaming-ingestion}
使用原生[批量](../ingestion/native-batch.md)摄取或流式摄取（例如 [Apache Kafka&circledR;](../ingestion/kafka-ingestion.md)）时，可以使用 [`"auto"`](../ingestion/ingestion-spec.md#dimension-objects) 类型的维度 schema 摄取数组，[类型感知 schema 发现](../ingestion/schema-design.md#type-aware-schema-discovery)使用的也是这种维度 schema。

从 TSV 或 CSV 数据摄取时，可以使用 `inputFormat` 中的 `listDelimiter` 字段指定数组分隔符。JSON 数据必须格式化为 JSON 数组，才能作为数组类型摄取。JSON 数据不需要配置 `inputFormat`。

下面是使用原生摄取导入本文示例数据时的 `dimensionsSpec` 示例：

```
"dimensions": [
  {
    "type": "auto",
    "name": "label"
  },
  {
    "type": "auto",
    "name": "arrayString"
  },
  {
    "type": "auto",
    "name": "arrayLong"
  },
  {
    "type": "auto",
    "name": "arrayDouble"
  }
],
```

### 基于 SQL 的摄取 {#sql-based-ingestion}

数组可以通过[基于 SQL 的摄取](../multi-stage-query/index.md)插入。

#### 示例 {#examples}

```sql
REPLACE INTO "array_example" OVERWRITE ALL
WITH "ext" AS (
  SELECT *
  FROM TABLE(
    EXTERN(
      '{"type":"inline","data":"{\"timestamp\": \"2023-01-01T00:00:00\", \"label\": \"row1\", \"arrayString\": [\"a\", \"b\"],  \"arrayLong\":[1, null,3], \"arrayDouble\":[1.1, 2.2, null]}\n{\"timestamp\": \"2023-01-01T00:00:00\", \"label\": \"row2\", \"arrayString\": [null, \"b\"], \"arrayLong\":null,        \"arrayDouble\":[999, null, 5.5]}\n{\"timestamp\": \"2023-01-01T00:00:00\", \"label\": \"row3\", \"arrayString\": [],          \"arrayLong\":[1, 2, 3],   \"arrayDouble\":[null, 2.2, 1.1]} \n{\"timestamp\": \"2023-01-01T00:00:00\", \"label\": \"row4\", \"arrayString\": [\"a\", \"b\"],  \"arrayLong\":[1, 2, 3],   \"arrayDouble\":[]}\n{\"timestamp\": \"2023-01-01T00:00:00\", \"label\": \"row5\", \"arrayString\": null,        \"arrayLong\":[],          \"arrayDouble\":null}"}',
      '{"type":"json"}'
    )
  ) EXTEND (
    "timestamp" VARCHAR,
    "label" VARCHAR,
    "arrayString" VARCHAR ARRAY,
    "arrayLong" BIGINT ARRAY,
    "arrayDouble" DOUBLE ARRAY
  )
)
SELECT
  TIME_PARSE("timestamp") AS "__time",
  "label",
  "arrayString",
  "arrayLong",
  "arrayDouble"
FROM "ext"
PARTITIONED BY DAY
```

数组也可以作为 `GROUP BY` 键用于 rollup：

```sql
REPLACE INTO "array_example_rollup" OVERWRITE ALL
WITH "ext" AS (
  SELECT *
  FROM TABLE(
    EXTERN(
      '{"type":"inline","data":"{\"timestamp\": \"2023-01-01T00:00:00\", \"label\": \"row1\", \"arrayString\": [\"a\", \"b\"],  \"arrayLong\":[1, null,3], \"arrayDouble\":[1.1, 2.2, null]}\n{\"timestamp\": \"2023-01-01T00:00:00\", \"label\": \"row2\", \"arrayString\": [null, \"b\"], \"arrayLong\":null,        \"arrayDouble\":[999, null, 5.5]}\n{\"timestamp\": \"2023-01-01T00:00:00\", \"label\": \"row3\", \"arrayString\": [],          \"arrayLong\":[1, 2, 3],   \"arrayDouble\":[null, 2.2, 1.1]} \n{\"timestamp\": \"2023-01-01T00:00:00\", \"label\": \"row4\", \"arrayString\": [\"a\", \"b\"],  \"arrayLong\":[1, 2, 3],   \"arrayDouble\":[]}\n{\"timestamp\": \"2023-01-01T00:00:00\", \"label\": \"row5\", \"arrayString\": null,        \"arrayLong\":[],          \"arrayDouble\":null}"}',
      '{"type":"json"}'
    )
  ) EXTEND (
    "timestamp" VARCHAR,
    "label" VARCHAR,
    "arrayString" VARCHAR ARRAY,
    "arrayLong" BIGINT ARRAY,
    "arrayDouble" DOUBLE ARRAY
  )
)
SELECT
  TIME_PARSE("timestamp") AS "__time",
  "label",
  "arrayString",
  "arrayLong",
  "arrayDouble",
  COUNT(*) as "count"
FROM "ext"
GROUP BY 1,2,3,4,5
PARTITIONED BY DAY
```

#### `arrayIngestMode` {#arrayingestmode}

为了与 Druid 31 之前的版本保持无缝的向后兼容，提供了 `arrayIngestMode` 查询上下文标志。

当 `arrayIngestMode` 为 `array` 时，SQL ARRAY 类型使用 Druid 数组列存储。这是新表的推荐设置，
也是 Druid 31 及更高版本的默认配置。

当 `arrayIngestMode` 为 `mvd`（旧版）时，SQL `VARCHAR ARRAY` 会被隐式地包裹在 [`ARRAY_TO_MV`](sql-functions.md#array_to_mv) 中。
这会使它们存储为[多值字符串](multi-value-dimensions.md)，使用与普通标量字符串相同的 `STRING` 列类型。
在 `arrayIngestMode: mvd` 下无法加载 SQL `BIGINT ARRAY` 和 `DOUBLE ARRAY`。
不推荐使用该模式，它将在未来的版本中移除，目前仅为向后兼容而保留。

下表总结了 `arrayIngestMode: array` 与
`arrayIngestMode: mvd` 在处理 SQL ARRAY 时的区别。

| SQL 类型 | `arrayIngestMode: array`（默认）时的存储类型 | `arrayIngestMode: mvd` 时的存储类型 |
|---|---|---|
|`VARCHAR ARRAY`|`ARRAY<STRING>`|[多值 `STRING`](multi-value-dimensions.md)|
|`BIGINT ARRAY`|`ARRAY<LONG>`|不支持（校验错误）|
|`DOUBLE ARRAY`|`ARRAY<DOUBLE>`|不支持（校验错误）|

无论哪种模式，都可以显式地用 `ARRAY_TO_MV` 包裹字符串数组，使其存储为
[多值字符串](multi-value-dimensions.md)。

在校验包含数组的 SQL INSERT 或 REPLACE 语句时，Druid 会检查该语句是否会导致
同一列中混合出现字符串数组和多值字符串。如果检测到这种情况，语句将无法通过校验，
除非该列名出现在 `skipTypeVerification` 上下文参数中。该参数可以是
以逗号分隔的列名列表，也可以是字符串形式的 JSON 数组。这项校验是为了防止意外地
在同一列中混合数组和多值字符串。

## 查询数组 {#querying-arrays}

### 过滤 {#filtering}

所有查询类型以及[过滤聚合器](aggregations.md#filtered-aggregator)都可以对数组类型的列进行过滤。过滤器对数组类型遵循以下规则：

- 所有过滤器都针对行中的整个数组值进行匹配
- [相等](filters.md#equality-filter)和[范围](filters.md#range-filter)等原生值过滤器会匹配整个数组值，被规划为这些原生过滤器的 SQL 结构也是如此
- [`IS NULL`](filters.md#null-filter) 过滤器会匹配整个数组值为 null 的行
- `ARRAY_CONTAINS` 和 `ARRAY_OVERLAP` 等[数组专用函数](sql-array-functions.md)遵循这些函数各自规定的行为
- 其他所有过滤器都不直接支持 ARRAY 类型，使用时会导致查询错误

#### 示例：相等 {#example-equality}
```sql
SELECT *
FROM "array_example"
WHERE arrayLong = ARRAY[1,2,3]
```

```json lines
{"__time":"2023-01-01T00:00:00.000Z","label":"row3","arrayString":"[]","arrayLong":"[1,2,3]","arrayDouble":"[null,2.2,1.1]"}
{"__time":"2023-01-01T00:00:00.000Z","label":"row4","arrayString":"[\"a\",\"b\"]","arrayLong":"[1,2,3]","arrayDouble":"[]"}
```

#### 示例：null {#example-null}
```sql
SELECT *
FROM "array_example"
WHERE arrayLong IS NULL
```

```json lines
{"__time":"2023-01-01T00:00:00.000Z","label":"row2","arrayString":"[null,\"b\"]","arrayLong":null,"arrayDouble":"[999.0,null,5.5]"}
```

#### 示例：范围 {#example-range}
```sql
SELECT *
FROM "array_example"
WHERE arrayString >= ARRAY['a','b']
```

```json lines
{"__time":"2023-01-01T00:00:00.000Z","label":"row1","arrayString":"[\"a\",\"b\"]","arrayLong":"[1,null,3]","arrayDouble":"[1.1,2.2,null]"}
{"__time":"2023-01-01T00:00:00.000Z","label":"row4","arrayString":"[\"a\",\"b\"]","arrayLong":"[1,2,3]","arrayDouble":"[]"}
```

#### 示例：ARRAY_CONTAINS {#example-array-contains}
```sql
SELECT *
FROM "array_example"
WHERE ARRAY_CONTAINS(arrayString, 'a')
```

```json lines
{"__time":"2023-01-01T00:00:00.000Z","label":"row1","arrayString":"[\"a\",\"b\"]","arrayLong":"[1,null,3]","arrayDouble":"[1.1,2.2,null]"}
{"__time":"2023-01-01T00:00:00.000Z","label":"row4","arrayString":"[\"a\",\"b\"]","arrayLong":"[1,2,3]","arrayDouble":"[]"}
```

### 分组 {#grouping}

使用 SQL 或原生 [groupBy 查询](groupbyquery.md)对数组进行分组时，分组遵循标准 SQL 行为，即把整个数组作为单个值进行分组。[`UNNEST`](sql.md#unnest) 函数可以对数组中的各个元素进行分组。

#### 示例：不带过滤的 SQL 分组查询 {#example-sql-grouping-query-with-no-filtering}
```sql
SELECT label, arrayString
FROM "array_example"
GROUP BY 1,2
```
结果为：
```json lines
{"label":"row1","arrayString":"[\"a\",\"b\"]"}
{"label":"row2","arrayString":"[null,\"b\"]"}
{"label":"row3","arrayString":"[]"}
{"label":"row4","arrayString":"[\"a\",\"b\"]"}
{"label":"row5","arrayString":null}
```

#### 示例：带过滤器的 SQL 分组查询 {#example-sql-grouping-query-with-a-filter}
```sql
SELECT label, arrayString
FROM "array_example"
WHERE arrayLong = ARRAY[1,2,3]
GROUP BY 1,2
```

结果：
```json lines
{"label":"row3","arrayString":"[]"}
{"label":"row4","arrayString":"[\"a\",\"b\"]"}
```

#### 示例：UNNEST {#example-unnest}
```sql
SELECT label, strings
FROM "array_example" CROSS JOIN UNNEST(arrayString) as u(strings)
GROUP BY 1,2
```

结果：
```json lines
{"label":"row1","strings":"a"}
{"label":"row1","strings":"b"}
{"label":"row2","strings":null}
{"label":"row2","strings":"b"}
{"label":"row4","strings":"a"}
{"label":"row4","strings":"b"}
```

## 数组与多值维度的区别 {#differences-between-arrays-and-multi-value-dimensions}
不要将字符串数组与[多值维度](multi-value-dimensions.md)混淆。数组和多值维度存储在不同的列类型中，查询行为也不同。如有需要，可以使用函数 `MV_TO_ARRAY` 和 `ARRAY_TO_MV` 在两者之间转换。一般来说，我们建议尽可能使用数组，因为它是更新、更强大的功能，并且行为符合 SQL 标准。

摄取时要格外小心，确保得到你想要的类型。

使用 JSON 摄取规范进行摄取时，例如[原生批量](../ingestion/native-batch.md)摄取或流式摄取（如 [Apache Kafka](../ingestion/kafka-ingestion.md)），要得到数组，请使用维度类型 `auto` 或启用 `useSchemaDiscovery`。执行[基于 SQL 的摄取](../multi-stage-query/index.md)时，编写生成数组的查询即可。数组可以包含字符串或数字。

使用 JSON 摄取规范进行摄取时，要得到多值维度，请使用维度类型 `string`，并且不要启用 `useSchemaDiscovery`。执行[基于 SQL 的摄取](../multi-stage-query/index.md)时，用 [`ARRAY_TO_MV`](multi-value-dimensions.md#sql-based-ingestion) 包裹数组，这样可以确保得到多值维度。多值维度只能包含字符串。

可以通过查询 `INFORMATION_SCHEMA.COLUMNS` 表来判断列的类型，查询示例如下：

```sql
SELECT COLUMN_NAME, DATA_TYPE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME = 'mytable'
```

数组的类型为 `ARRAY`，多值字符串的类型为 `VARCHAR`。
