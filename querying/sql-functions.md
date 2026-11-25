---
title: "Druid SQL 函数大全"
sidebar_label: "全部函数"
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

# Druid SQL 函数大全

:::info
 Apache&circledR; Druid 支持两种查询语言：Druid SQL 和[原生查询](querying.md)。本文介绍 SQL 语言。
:::

本页按字母顺序列出 Apache&circledR; Druid SQL 函数的参考信息。有关某个函数的更多详情，请参阅以下内容：
* [聚合函数](sql-aggregations.md)
* [数组函数](sql-array-functions.md)
* [JSON 函数](sql-json-functions.md)
* [多值字符串函数](sql-multivalue-string-functions.md)
* [标量函数](sql-scalar.md)
* [窗口函数](sql-window-functions.md)

## 示例数据 {#example-data}

本页示例使用以下示例数据源：
* `array-example`：使用[基于 SQL 的摄取](../multi-stage-query/index.md)创建
* `flight-carriers`：使用 Druid 自带的 `FlightCarrierOnTime (1 month)`
* `kttm`：使用 Druid 自带的 `KoalasToTheMax one day`
* `mvd-example`：使用[基于 SQL 的摄取](multi-value-dimensions.md#sql-based-ingestion)创建
* `taxi-trips`：使用 Druid 自带的 `NYC Taxi cabs (3 files)`

要加载 Druid 自带的数据源，请打开 [Web 控制台](../operations/web-console.md)，进入 **Load data > Batch - SQL > Example data**。选择 **Connect data**，并使用默认设置进行解析。在配置 schema 的页面上，选择数据源标签，并输入上面列出的数据源名称。

使用以下查询创建 `array-example` 数据源：

<details>
<summary>数组数据源</summary>

```sql
REPLACE INTO "array-example" OVERWRITE ALL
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

</details>

使用以下查询创建 `mvd-example` 数据源：

<details>
<summary>多值字符串维度数据源</summary>

```sql
REPLACE INTO "mvd-example" OVERWRITE ALL
WITH "ext" AS (
  SELECT *
  FROM TABLE(
    EXTERN(
      '{"type":"inline","data":"{\"timestamp\": \"2011-01-12T00:00:00.000Z\", \"label\": \"row1\", \"tags\": [\"t1\",\"t2\",\"t3\"]}\n{\"timestamp\": \"2011-01-13T00:00:00.000Z\", \"label\": \"row2\", \"tags\": [\"t3\",\"t4\",\"t5\"]}\n{\"timestamp\": \"2011-01-14T00:00:00.000Z\", \"label\": \"row3\", \"tags\": [\"t5\",\"t6\",\"t7\"]}\n{\"timestamp\": \"2011-01-14T00:00:00.000Z\", \"label\": \"row4\", \"tags\": []}"}',
      '{"type":"json"}',
      '[{"name":"timestamp", "type":"STRING"},{"name":"label", "type":"STRING"},{"name":"tags", "type":"ARRAY<STRING>"}]'
    )
  )
)
SELECT
  TIME_PARSE("timestamp") AS "__time",
  "label",
  ARRAY_TO_MV("tags") AS "tags"
FROM "ext"
PARTITIONED BY DAY
```

</details>

## ABS {#abs}

计算数值表达式的绝对值。

* **语法：** `ABS(<NUMERIC>)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例对 `flight-carriers` 数据源中的 `ArrDelay` 列应用 ABS 函数。

```sql
SELECT
  "ArrDelay" AS "arrival_delay",
  ABS("ArrDelay") AS "absolute_arrival_delay"
FROM "flight-carriers"
WHERE "ArrDelay" < 0
LIMIT 1
```
返回结果如下：

| `arrival_delay` | `absolute_arrival_delay` |
| -- | -- |
| `-27` | `27` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## ACOS {#acos}

计算数值表达式的反余弦（arccosine）。

* **语法：** `ACOS(expr)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例计算 `0` 的反余弦。

```sql
SELECT ACOS(0) AS "arc_cosine"
```
返回结果如下：

| `arc_cosine` |  
| -- |
| `1.5707963267948966` |

</details>

[了解更多](sql-scalar.md#numeric-functions)

## ANY_VALUE {#any-value}

返回指定表达式的任意一个值。

* **语法：** `ANY_VALUE(expr, [maxBytesPerValue, [aggregateMultipleValues]])`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例返回 `flight-carriers` 中按州分组的州名缩写、州名和平均飞行时间：

```sql
SELECT
  "OriginState",
  ANY_VALUE("OriginStateName") AS "OriginStateName",
  AVG("ActualElapsedTime") AS "AverageFlightTime"
FROM "flight-carriers"
GROUP BY 1
LIMIT 3
```

返回结果如下：

|`OriginState`|`OriginStateName`|`AverageFlightTime`|
|-------------|-----------------|-------------------|
|`AK`|`Alaska`|`113.2777967841259`|
|`AL`|`Alabama`|`92.28766697732215`|
|`AR`|`Arkansas`|`95.0391382405745`|

</details>

[了解更多](sql-aggregations.md)

## APPROX_COUNT_DISTINCT {#approxcountdistinct}

使用近似算法统计普通列或预先构建的 sketch 列中不同值的数量。

* **语法：** `APPROX_COUNT_DISTINCT(expr)`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例统计 `flight-carriers` 中报告的不同航空公司的数量：

```sql
SELECT APPROX_COUNT_DISTINCT("Reporting_Airline") AS "num_airlines"
FROM "flight-carriers"
```

返回结果如下：

| `num_airlines` |
| -- |
| `20` |

</details>

[了解更多](sql-aggregations.md)

## APPROX_COUNT_DISTINCT_BUILTIN {#approxcountdistinct-builtin}

使用 Druid 内置的 `cardinality` 或 `hyperUnique` 聚合器，统计字符串列、数值列或 `hyperUnique` 列中不同值的数量。在很多情况下，可以考虑改用精度更高的 `APPROX_COUNT_DISTINCT_DS_HLL`。

* **语法：** `APPROX_COUNT_DISTINCT_BUILTIN(expr)`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例统计 `flight-carriers` 中报告的不同航空公司的数量：

```sql
SELECT APPROX_COUNT_DISTINCT_BUILTIN("Reporting_Airline") AS "num_airlines"
FROM "flight-carriers"
```

返回结果如下：

| `num_airlines` |
| -- |
| `20` |

</details>

[了解更多](sql-aggregations.md)

## APPROX_COUNT_DISTINCT_DS_HLL {#approxcountdistinctdshll}

返回 HLL sketch 列或普通列中不同值的近似数量。可选参数的说明请参阅 [DataSketches HLL Sketch 模块](../development/extensions-core/datasketches-hll.md)。

* **语法：** `APPROX_COUNT_DISTINCT_DS_HLL(expr, [lgK, tgtHllType])`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例返回 `flight-carriers` 数据源中不同机尾号的近似数量。

```sql
SELECT APPROX_COUNT_DISTINCT_DS_HLL("Tail_Number") AS "estimate"
FROM "flight-carriers"
```

返回结果如下：

| `estimate` |
| -- |
| `4686` |

</details>

[了解更多](sql-aggregations.md)

## APPROX_COUNT_DISTINCT_DS_THETA {#approxcountdistinctdstheta}

返回 Theta sketch 列或普通列中不同值的近似数量。可选参数的说明请参阅 [DataSketches Theta Sketch 模块](../development/extensions-core/datasketches-theta.md#aggregator)。

* **语法：** `APPROX_COUNT_DISTINCT_DS_THETA(expr, [size])`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例返回 `flight-carriers` 数据源 `Tail_Number` 列中不同机尾号的近似数量。

```sql 
SELECT APPROX_COUNT_DISTINCT_DS_THETA("Tail_Number") AS "estimate"
FROM "flight-carriers"
```

返回结果如下：

| `estimate` |
| -- |
| `4667` |

</details>

[了解更多](sql-aggregations.md)

## APPROX_QUANTILE {#approx-quantile}

:::info
已弃用，请改用 [`APPROX_QUANTILE_DS`](#approx_quantile_ds)。
:::

* **语法：** `APPROX_QUANTILE(expr, probability, [k])`
* **函数类型：** 聚合

[了解更多](sql-aggregations.md)

## APPROX_QUANTILE_DS {#approxquantileds}

在 Quantiles sketch 列或普通数值列上计算近似分位数。参数说明请参阅 [DataSketches Quantiles Sketch 模块](../development/extensions-core/datasketches-quantiles.md)。

* **语法：** `APPROX_QUANTILE_DS(expr, probability, [k])`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例近似计算 `flight-carriers` 数据源中 `Distance` 列的中位数。每次执行查询返回的近似值可能不同。

```sql
SELECT APPROX_QUANTILE_DS("Distance", 0.5, 128)  AS "estimate_median"
FROM "flight-carriers"
```

返回类似如下的结果：

| `estimate_median` |
| -- |
| `569` |

</details>

[了解更多](sql-aggregations.md)

## APPROX_QUANTILE_FIXED_BUCKETS {#approxquantilefixed-buckets}

在固定分桶直方图列或普通数值列上计算近似分位数。参数说明请参阅[固定分桶直方图](../development/extensions-core/approximate-histograms.md#fixed-buckets-histogram)。

* **语法：** `APPROX_QUANTILE_FIXED_BUCKETS(expr, probability, numBuckets, lowerLimit, upperLimit, [outlierHandlingMode])`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例基于 `flight-carriers` 数据源 `Distance` 列上的直方图近似计算中位数。该直方图有 10 个桶，下限为 0，上限为 2500，并忽略离群值。

```sql
SELECT APPROX_QUANTILE_FIXED_BUCKETS("Distance", 0.5, 10, 0, 2500, 'ignore')  AS "estimate_median"
FROM "flight-carriers"
```

返回结果如下：

| `estimate_median` |
| -- |
| `571.6983032226562` |

</details>

[了解更多](sql-aggregations.md)

## ARRAY {#array}

根据提供的表达式参数构造一个 SQL `ARRAY` 字面量。所有参数的类型必须相同。

* **语法：** `ARRAY[expr1, expr2, ...]`
* **函数类型：** 数组

<details>
<summary>示例</summary>

以下示例根据 `kttm` 数据源中 `agent_category`、`browser` 和 `browser_version` 列的值构造数组。

```sql
SELECT ARRAY["agent_category", "browser", "browser_version"] AS "user_agent_details"
FROM "kttm"
LIMIT 5
```

返回结果如下：

| `user_agent_details` |
| -- |
| `["Personal computer","Chrome","76.0.3809.100"]` |
| `["Smartphone","Chrome Mobile","50.0.2661.89"]` |
| `["Personal computer","Chrome","76.0.3809.100"]` |
| `["Personal computer","Opera","62.0.3331.116"]` |
| `["Smartphone","Mobile Safari","12.0"]` |

</details>

[了解更多](sql-array-functions.md)

## ARRAY_AGG {#array-agg}

返回由指定表达式的所有值组成的数组。如果只想包含不重复的值，请指定 `DISTINCT`。

* **语法：** `ARRAY_AGG([DISTINCT] expr, [size])`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例返回 `flight-carriers` 数据源中 `OriginState` 列的不重复值组成的数组，并按 `Reporting_Airline` 分组。

```sql
SELECT "Reporting_Airline", ARRAY_AGG(DISTINCT "OriginState", 50000) AS "Origin"
FROM "flight-carriers"
GROUP BY "Reporting_Airline"
LIMIT 5
```

返回结果如下：

| `Reporting_Airline` | `Origin` |
| -- | -- |
| `AA` |`["AL","AR","AZ","CA","CO","CT","FL","GA","HI","IL","IN","KS","KY","LA","MA","MD","MI","MN","MO","NC","NE","NJ","NM","NV","NY","OH","OK","OR","PA","PR","RI","TN","TX","UT","VA","VI","WA"]`|
| `AS` |`["AK","AZ","CA","CO","FL","ID","IL","MA","NJ","NV","OR","TX","VA","WA"]`|
| `B6` |`["AZ","CA","CO","FL","LA","MA","NJ","NV","NY","OR","PR","UT","VA","VT","WA"]`|
| `CO` |`["AK","AL","AZ","CA","CO","CT","FL","GA","HI","IL","IN","LA","MA","MD","MI","MN","MO","MS","NC","NE","NH","NJ","NM","NV","NY","OH","OK","OR","PA","PR","RI","SC","TN","TX","UT","VA","VI","WA"]`|
| `DH` |`["AL","CA","CT","FL","GA","IL","MA","ME","MI","NC","NH","NJ","NV","NY","OH","PA","RI","SC","TN","VA","VT","WA","WV"]`|

</details>

[了解更多](sql-aggregations.md)

## ARRAY_APPEND {#array-append}

将表达式追加到数组末尾。结果数组的类型由源数组的类型决定。

* **语法：** `ARRAY_APPEND(arr, expr)`
* **函数类型：** 数组

<details>
<summary>示例</summary>

以下示例将 `c` 追加到 `array-example` 数据源 `arrayString` 列的值中。

```sql
SELECT ARRAY_APPEND("arrayString",'c') AS "array_appended"
FROM "array-example"
```

返回结果如下：

| `array_appended` |
| -- |
| `[a, b, c]` |
| `[null,"b","c"]`|
| `[c]` |
| `[a, b, c]`|
| `null` |

</details>

[了解更多](sql-array-functions.md)

## ARRAY_CONCAT {#array-concat}

连接两个数组。结果数组的类型由 `arr1` 的类型决定。

* **语法：** `ARRAY_CONCAT(arr1, arr2)`
* **函数类型：** 数组

<details>
<summary>示例</summary>

以下示例连接 `array-example` 数据源中 `arrayLong` 列和 `arrayDouble` 列的数组。

```sql
SELECT ARRAY_CONCAT("arrayLong", "arrayDouble") AS "arrayConcatenated" 
FROM "array-example"
```

返回结果如下：

| `arrayConcatenated` |
| -- |
| `[1,null,3,1.1,2.2,null]` |
| `null`|
| `[1,2,3,null,2.2,1.1]` |
| `[1,2,3]`|
| `null` |

</details>

[了解更多](sql-array-functions.md)

## ARRAY_CONCAT_AGG {#arrayconcatagg}

将输入的数组连接成一个数组。如果只想包含不重复的值，请指定 `DISTINCT`。

* **语法：** `ARRAY_CONCAT_AGG([DISTINCT] expr, [size])`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例将 `array-example` 数据源 `arrayDouble` 列中输入的数组连接成一个数组。

```sql
SELECT ARRAY_CONCAT_AGG( DISTINCT "arrayDouble") AS "array_concat_agg_distinct"
FROM "array-example"
```

返回结果如下：

| `array_concat_agg_distinct` |
| -- |
| `[null,1.1,2.2,5.5,999]` |

</details>

[了解更多](sql-aggregations.md)

## ARRAY_CONTAINS {#array-contains}

检查数组是否包含指定的表达式。

### 标量 {#scalar}

如果指定的表达式是标量值，当源数组包含该值时返回 true。

* **语法：** `ARRAY_CONTAINS(arr, expr)`
* **函数类型：** 数组

<details>
<summary>示例</summary>

以下示例在 `array-example` 数据源的 `arraySring` 列包含 `2` 时返回 true。

```sql
SELECT "arrayLong", ARRAY_CONTAINS("arrayLong", 2) AS "arrayContains"
FROM "array-example"
```

返回结果如下：

| `arrayLong` | `arrayContains` |
| -- | --|
| `[1,null,3]` | `false` |
| `null` | `null` |
| `[1,2,3]` |  `true` |
| `[1,2,3]` | `true` |
| `[]` | `false` |

</details>

[了解更多](sql-array-functions.md)

### 数组 {#array-1}

如果指定的表达式是数组，当源数组包含该表达式的所有元素时返回 true。

* **语法：** `ARRAY_CONTAINS(arr, expr)`
* **函数类型：** 数组

<details>
<summary>示例</summary>

以下示例在 `array-example` 数据源的 `arrayLong` 列包含所给表达式的所有元素时返回 true。

```sql
SELECT "label", "arrayLong", ARRAY_CONTAINS("arrayLong", ARRAY[1,2,3]) AS "arrayContains"
FROM "array-example"
```

返回结果如下：

| `label` | `arrayLong` | `arrayContains` |
| -- | -- | -- |
| `row1` | `[1,null,3]` | `false` |
| `row2`| `null` | `null` |
| `row3`| `[1,2,3]` | `true` |
| `row4`| `[1,2,3]` | `true` |
| `row5`| `[]` | `false` |

</details>

[了解更多](sql-array-functions.md)

## ARRAY_LENGTH {#array-length}

返回数组的长度。

* **语法：** `ARRAY_LENGTH(arr)`
* **函数类型：** 数组

<details>
<summary>示例</summary>

以下示例返回 `array-example` 数据源 `arrayDouble` 列中数组表达式的长度。

```sql
SELECT "arrayDouble" AS "array", ARRAY_LENGTH("arrayDouble") AS "arrayLength"
FROM "array-example"
```

返回结果如下：

| `larray` | `arrayLength` |
| -- | -- |
| `row1` | 3 |
| `row2`| 3 |
| `row3`| 3 |
| `row4`| 0 |
| `row5`| `null` |

</details>

[了解更多](sql-array-functions.md)

## ARRAY_OFFSET {#array-offset}

返回数组中指定索引（从 0 开始）处的元素。如果索引越界，则返回 null。

* **语法：** `ARRAY_OFFSET(arr, long)`
* **函数类型：** 数组

<details>
<summary>示例</summary>

以下示例从 `array-example` 数据源 `arrayLong` 列的数组中返回指定索引（从 0 开始）处的元素。

```sql
SELECT "arrayLong" as "array", ARRAY_OFFSET("arrayLong", 2) AS "elementAtIndex"
FROM "array-example"
```

返回结果如下：

| `array` | `elementAtIndex` |
| -- | -- |
| `[1,null,3]` | 3 |
| `null`| `null` |
| `[1,2,3]`| 3 |
| `[1,2,3]`| 3 |
| `[]`| `null` |

</details>

[了解更多](sql-array-functions.md)

## ARRAY_OFFSET_OF {#arrayoffsetof}

返回表达式在数组中第一次出现的索引（从 0 开始）。如果该值不存在，则返回 null。

* **语法：** `ARRAY_OFFSET_OF(arr, expr)`
* **函数类型：** 数组

<details>
<summary>示例</summary>

以下示例返回 `3` 在 `array-example` 数据源 `arrayLong` 列的数组中第一次出现的索引（从 0 开始）。

```sql
SELECT "arrayLong" as "array", ARRAY_OFFSET_OF("arrayLong", 3) AS "offset"
FROM "array-example"
```

返回结果如下：

| `array` | `offset` |
| -- | -- |
| `[1,null,3]` | 2 |
| `null`| `null` |
| `[1,2,3]`| 2 |
| `[1,2,3]`| 2 |
| `[]`| `null` |

</details>

[了解更多](sql-array-functions.md)

## ARRAY_ORDINAL {#array-ordinal}

返回数组中指定索引（从 1 开始）处的元素。如果索引越界，则返回 null。

* **语法：** `ARRAY_ORDINAL(arr, long)`
* **函数类型：** 数组

<details>
<summary>示例</summary>

以下示例从 `array-example` 数据源 `arrayLong` 列的数组中返回指定索引（从 1 开始）处的元素。

```sql
SELECT "arrayLong" as "array", ARRAY_ORDINAL("arrayLong", 2) AS "elementAtIndex"
FROM "array-example"
```

返回结果如下：

| `array` | `elementAtIndex` |
| -- | -- |
| `[1,null,3]` | `null` |
| `null`| `null` |
| `[1,2,3]`| 2 |
| `[1,2,3]`| 2 |
| `[]`| `null` |

</details>

[了解更多](sql-array-functions.md)

## ARRAY_ORDINAL_OF {#arrayordinalof}

返回表达式在数组中第一次出现的索引（从 1 开始）。如果该值不存在，则返回 null。

* **语法：** `ARRAY_ORDINAL_OF(arr, expr)`
* **函数类型：** 数组

<details>
<summary>示例</summary>

以下示例返回 `3` 在 `array-example` 数据源 `arrayLong` 列的数组中第一次出现的索引（从 1 开始）。

```sql
SELECT "arrayLong" as "array", ARRAY_ORDINAL_OF("arrayLong", 3) AS "ordinal"
FROM "array-example"
```

返回结果如下：

| `array` | `ordinal` |
| -- | -- |
| `[1,null,3]` | 3 |
| `null`| `null` |
| `[1,2,3]`| 3 |
| `[1,2,3]`| 3 |
| `[]`| `null` |

</details>

[了解更多](sql-array-functions.md)

## ARRAY_OVERLAP {#array-overlap}

如果两个数组有任何共同元素，则返回 true。`NULL` 值被视为已知元素。

* **语法：** `ARRAY_OVERLAP(arr1, arr2)`
* **函数类型：** 数组

<details>
<summary>示例</summary>

以下示例在 `array-example` 数据源的 `arrayString` 列和 `arrayDouble` 列有共同元素时返回 true。

```sql
SELECT "arrayString", "arrayDouble",  ARRAY_OVERLAP("arrayString", "arrayDouble") AS "overlap"
FROM "array-example"
```

返回结果如下：

| `arrayString` | `arrayDouble` | `overlap`|
| -- | -- | -- |
| `["a","b"]` | `[1.1,2.2,null]` | false |
| `[null,"b"]`| `[999,null,5.5]` | true |
| `[]`| `[null,2.2,1.1]` | false |
| `["a","b"]`| `[]` | false |
| `null`| `null` | `null` |

</details>

[了解更多](sql-array-functions.md)

## SCALAR_IN_ARRAY {#scalarinarray}

检查标量值是否存在于数组中。如果该值不存在且非 null，返回 false；如果该值为 `NULL`，返回 `UNKNOWN`。如果数组为 `NULL`，返回 `UNKNOWN`。

* **语法：** `SCALAR_IN_ARRAY(expr, arr)`
* **函数类型：** 数组

<details>
<summary>示例</summary>

以下示例在值 `36` 存在于由 `flight-carriers` 数据源 `DestStateFips` 列元素生成的数组中时返回 true。

```sql
SELECT "Reporting_Airline", ARRAY_AGG(DISTINCT "DestStateFips") AS "StateFipsArray", SCALAR_IN_ARRAY(36, ARRAY_AGG(DISTINCT "DestStateFips")) AS "ValueInArray"
FROM "flight-carriers"
GROUP BY "Reporting_Airline"
LIMIT 5
```

返回结果如下：

| `Reporting_Airline` | `StateFipsArray` | `ValueInArray`|
| -- | -- | -- |
| `AA` | `[1,4,5,6,8,9,12,13,15,17,18,20,21,22,24,25,26,27,29,31,32,34,35,36,37,39,40,41,42,44,47,48,49,51,53,72,78]` | true |
| `AS`| `[2,4,6,8,12,16,17,25,32,34,41,48,51,53]` | false |
| `B6`| `[4,6,8,12,22,25,32,34,36,41,49,50,51,53,72]` | true |
| `CO`| `[1,2,4,6,8,9,12,13,15,17,18,22,24,25,26,27,28,29,31,32,33,34,35,36,37,39,40,41,42,44,45,47,48,49,51,53,72,78]` | true |
| `DH`| `[1,6,9,12,13,17,23,25,26,32,33,34,36,37,39,42,44,45,47,50,51,53,54]` | true |

</details>

[了解更多](sql-array-functions.md)

## ARRAY_PREPEND {#array-prepend}

将表达式添加到数组开头。结果数组的类型由源数组的类型决定。

* **语法：** `ARRAY_PREPEND(expr, arr)`
* **函数类型：** 数组

<details>
<summary>示例</summary>

以下示例将 `c` 添加到 `array-example` 数据源 `arrayString` 列中数组的开头。

```sql
SELECT ARRAY_PREPEND('c', "arrayString") AS "arrayPrepended"
FROM "array-example"
```

返回结果如下：

| `arrayPrepended` |
| -- |
| `[c, a, b]` |
| `["c",null,"b"]`|
| `[c]`|
| `[c,a,b]`|
| `null`|

</details>

[了解更多](sql-array-functions.md)

## ARRAY_SLICE {#array-slice}

返回数组从索引 `start`（从 0 开始，包含）到 `end`（不包含）的子集。如果 `start` 小于 0、大于数组长度或大于 `end`，则返回 null。

* **语法：** `ARRAY_SLICE(arr, start, end)`
* **函数类型：** 数组

<details>
<summary>示例</summary>

以下示例用 `array-example` 数据源 `arrayDouble` 列中数组的元素构造新数组。

```sql
SELECT "arrayDouble", ARRAY_SLICE("arrayDouble", 0, 2) AS "arrayNew"
FROM "array-example"
```

返回结果如下：

| `arrayDouble` | `arrayNew` |
| -- | -- |
| `[1.1,2.2,null]` | `[1.1,2.2]` |
| `[999,null,5.5]`| `[999,null]` |
| `[null,2.2,1.1]`| `[null,2.2]` |
| `[]`| `[null,null]` |
| `null`| `null` |

</details>

[了解更多](sql-array-functions.md)

## ARRAY_TO_MV {#arraytomv}

将任意类型的数组转换为[多值字符串](sql-data-types.md#multi-value-strings)。

* **语法：** `ARRAY_TO_MV(arr)`
* **函数类型：** 数组

<details>
<summary>示例</summary>

以下示例将 `array-example` 数据源 `arrayDouble` 列中的数组转换为多值字符串。

```sql
SELECT ARRAY_TO_MV("arrayDouble") AS "multiValueString"
FROM "array-example"
```

返回结果如下：

| `multiValueString` |
| -- |
| `["1.1","2.2",null]` |
| `["999.0",null,"5.5"]`|
| `[null,"2.2","1.1"]`|
| `[]`|
| `null`|

</details>

[了解更多](sql-array-functions.md)

## ARRAY_TO_STRING {#arraytostring}

使用指定的分隔符将数组的所有元素连接成一个字符串。

* **语法：** `ARRAY_TO_STRING(arr, delimiter)`
* **函数类型：** 数组

<details>
<summary>示例</summary>

以下示例将 `array-example` 数据源 `arrayDouble` 列中的数组转换为连接后的字符串。

```sql
SELECT ARRAY_TO_STRING("arrayDouble", '') AS "notSeparated"
FROM "array-example"
```

返回结果如下：

| `multiValueString` |
| -- |
| `1.12.2null` |
| `999.0null5.5` |
| `null2.21.1` |
| ` ` |
| `null`|

</details>

[了解更多](sql-array-functions.md)

## ASIN {#asin}

计算数值表达式的反正弦（arcsine）。

* **语法：** `ASIN(expr)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例计算 `1` 的反正弦。

```sql
SELECT ASIN(1) AS "arc_sine"
```
返回结果如下：

| `arc_sine` |  
| -- |
| `1.5707963267948966` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## ATAN {#atan}

计算数值表达式的反正切（arctangent）。

* **语法：** `ATAN(expr)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例计算 `1` 的反正切。

```sql
SELECT ATAN(1) AS "arc_tangent"
```
返回结果如下：

| `arc_tangent` |  
| -- |
| `0.7853981633974483` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## ATAN2 {#atan2}

计算指定 x、y 坐标的反正切（arctangent）。

* **语法：** `ATAN2(x, y)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例计算坐标 `(1, -1)` 的反正切。

```sql
SELECT ATAN2(1,-1) AS "arc_tangent_2"
```
返回结果如下：

| `arc_tangent_2` |  
| -- |
| `2.356194490192345` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## AVG {#avg}

计算一组值的平均值。

* **语法：** `AVG(<NUMERIC>)`
* **函数类型：** 聚合


<details>
<summary>示例</summary>

以下示例计算 `flight-carriers` 中特定航空公司的平均延误分钟数：

```sql
SELECT AVG("DepDelayMinutes") AS avg_delay
FROM "flight-carriers"
WHERE "Reporting_Airline" = 'AA'
```

返回结果如下：

| `avg_delay` |
| -- |
| `8.936` |

</details>

[了解更多](sql-aggregations.md)

## BIT_AND {#bit-and}

对所有输入值执行按位与（AND）运算。

* **语法：** `BIT_AND(expr)`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例返回对 `taxi-trips` 中 `passenger-count` 所有值执行按位与运算的结果：

```sql
SELECT
  BIT_AND("passenger_count") AS "bit_and"
FROM "taxi-trips"
```

返回结果如下：

| `bit_and` |
| -- |
| `0` |

</details>

[了解更多](sql-aggregations.md)

## BIT_OR {#bit-or}

对所有输入值执行按位或（OR）运算。

* **语法：** `BIT_OR(expr)`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例返回对 `taxi-trips` 中 `passenger-count` 所有值执行按位或运算的结果：

```sql
SELECT
  BIT_OR("passenger_count") AS "bit_or"
FROM "taxi-trips"
```

返回结果如下：

| `bit_or` |
| -- |
| `15` |

</details>

[了解更多](sql-aggregations.md)

## BIT_XOR {#bit-xor}

对所有输入值执行按位异或（XOR）运算。

* **语法：** `BIT_XOR(expr)`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例返回对 `taxi-trips` 中 `passenger-count` 所有值执行按位异或运算的结果：

```sql
SELECT
  BIT_OR("passenger_count") AS "bit_xor"
FROM "taxi-trips"
```

返回结果如下：

| `bit_xor` |
| -- |
| `6` |

</details>

[了解更多](sql-aggregations.md)

## BITWISE_AND {#bitwise-and}

返回两个表达式按位与（AND）的结果：`expr1 & expr2`。

* **语法：** `BITWISE_AND(expr1, expr2)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例执行按位与运算 `12 & 10`。

```sql
SELECT BITWISE_AND(12, 10) AS "bitwise_and"
```
返回结果如下：

| `bitwise_and` |
| -- |
| 8 |

</details>

[了解更多](sql-scalar.md#numeric-functions)

## BITWISE_COMPLEMENT {#bitwise-complement}

返回表达式的按位取反（按位非）结果：`~expr`。

* **语法：** `BITWISE_COMPLEMENT(expr)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例执行按位取反运算 `~12`。

```sql
SELECT BITWISE_COMPLEMENT(12) AS "bitwise_complement"
```
返回结果如下：

| `bitwise_complement` |
| -- |
| -13 |

</details>

[了解更多](sql-scalar.md#numeric-functions)

## BITWISE_CONVERT_DOUBLE_TO_LONG_BITS {#bitwiseconvertdoubletolong-bits}

将 IEEE 754 双精度浮点值的位转换为 long。

* **语法：** `BITWISE_CONVERT_DOUBLE_TO_LONG_BITS(expr)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例将 `255` 的 IEEE 754 双精度浮点表示作为 long 返回。

```sql
SELECT BITWISE_CONVERT_DOUBLE_TO_LONG_BITS(255) AS "ieee_754_double_to_long"
```
返回结果如下：

| `ieee_754_double_to_long` |
| -- |
| `4643176031446892544` |

</details>

[了解更多](sql-scalar.md#numeric-functions)


## BITWISE_CONVERT_LONG_BITS_TO_DOUBLE {#bitwiseconvertlongbitsto-double}

将 long 转换为由该 long 中存储的位所表示的 IEEE 754 双精度浮点数。

* **语法：** `BITWISE_CONVERT_LONG_BITS_TO_DOUBLE(expr)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例将 `4643176031446892544` 的 long 表示作为 IEEE 754 双精度浮点数返回。

```sql
SELECT BITWISE_CONVERT_LONG_BITS_TO_DOUBLE(4643176031446892544) AS "long_to_ieee_754_double"
```
返回结果如下：

| `long_to_ieee_754_double` |
| -- |
| `255` |

</details>

[了解更多](sql-scalar.md#numeric-functions)

## BITWISE_OR {#bitwise-or}

返回两个表达式按位或（OR）的结果：`expr1 | expr2`。

* **语法：** `BITWISE_OR(expr1, expr2)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例执行按位或运算 `12 | 10`。

```sql
SELECT BITWISE_OR(12, 10) AS "bitwise_or"
```
返回结果如下：

| `bitwise_or` |
| -- |
| `14` |

</details>

[了解更多](sql-scalar.md#numeric-functions)

## BITWISE_SHIFT_LEFT {#bitwiseshiftleft}

返回 expr 按位左移 x 位的结果：`expr << x`。

* **语法：** `BITWISE_SHIFT_LEFT(expr, x)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例执行按位移位运算 `2 << 3`。

```sql
SELECT BITWISE_SHIFT_LEFT(2, 3) AS "bitwise_shift_left"
```
返回结果如下：

| `bitwise_shift_left` |
| -- |
| `16` |

</details>

[了解更多](sql-scalar.md#numeric-functions)

## BITWISE_SHIFT_RIGHT {#bitwiseshiftright}

返回 expr 按位右移 x 位的结果：`expr >> x`。

* **语法：** `BITWISE_SHIFT_RIGHT(expr, x)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例执行按位移位运算 `16 >> 3`。

```sql
SELECT BITWISE_SHIFT_RIGHT(16, 3) AS "bitwise_shift_right"
```
返回结果如下：

| `bitwise_shift_right` |
| -- |
| `2` |

</details>

[了解更多](sql-scalar.md#numeric-functions)

## BITWISE_XOR {#bitwise-xor}

返回两个表达式按位异或（XOR）的结果：`expr1 ^ expr2`。

* **语法：** `BITWISE_XOR(expr1, expr2)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例执行按位异或运算 `12 ^ 10`。

```sql
SELECT BITWISE_XOR(12, 10) AS "bitwise_xor"
```
返回结果如下：

| `bitwise_xor` |
| -- |
| `6` |

</details>

[了解更多](sql-scalar.md#numeric-functions)

## BLOOM_FILTER {#bloom-filter}

根据表达式提供的值计算 [Bloom 过滤器](../development/extensions-core/bloom-filter.md)。


* **语法：** `BLOOM_FILTER(expr, numEntries)`  
  `numEntries` 指定误报率开始上升之前不同值的最大数量。
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例返回一个 Base64 编码的 Bloom 过滤器，表示在阿尔巴尼亚使用的设备（`agent_category`）集合：

```sql
SELECT "country",
  BLOOM_FILTER(agent_category, 10) as albanian_bloom
FROM "kttm"
WHERE "country" = 'Albania'
GROUP BY "country"
```

返回结果如下：

|`country`| `albanian_bloom`|
|---| --- | 
|`Albania`|`BAAAAAgAAACAAEAAAAAAAAAAAEIAAAAAAAAAAAAAAAAAAAAAAAIIAAAAAAAAAAAAAAAAAAIAAAAAAQAAAAAAAAAAAAAA`|

</details>

[了解更多](sql-aggregations.md)

## BLOOM_FILTER_TEST {#bloomfiltertest}

如果表达式包含在 Base64 编码的 [Bloom 过滤器](../development/extensions-core/bloom-filter.md)字符串中，则返回 true。

* **语法：** `BLOOM_FILTER_TEST(expr, <STRING>)`
* **函数类型：** 标量，其他

<details>
<summary>示例</summary>

以下示例在设备类型 `agent_category` 存在于表示阿尔巴尼亚所用设备集合的 Bloom 过滤器中时返回 `true`：

```sql
SELECT agent_category,
BLOOM_FILTER_TEST("agent_category", 'BAAAAAgAAACAAEAAAAAAAAAAAEIAAAAAAAAAAAAAAAAAAAAAAAIIAAAAAAAAAAAAAAAAAAIAAAAAAQAAAAAAAAAAAAAA') AS bloom_test
FROM "kttm"
GROUP BY 1
```

返回结果如下：

| `agent_category` | `bloom_test` |
| --- | --- |
| `empty` | `false` |
| `Game console` | `false` |
| `Personal computer` | `true` |
| `Smart TV` | `false` |
| `Smartphone` | `true` |
| `Tablet` | `false` |

</details>

[了解更多](sql-scalar.md#other-scalar-functions)


## BTRIM {#btrim}

去除表达式开头和结尾的字符。如果未提供 `chars`，默认去除空格。

* **语法：** `BTRIM(expr[, chars])`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例去除字符串表达式两端的 `_` 字符。

```sql
SELECT 
  '___abc___' AS "original_string",
  BTRIM('___abc___', '_') AS "trim_both_ends"
```

返回结果如下：

| `original_string` | `trim_both_ends` |
| -- | -- |
| `___abc___` | `abc` |

</details>

[了解更多](sql-scalar.md#string-functions)

## CASE {#case}

根据给定条件返回结果。

### 简单 CASE {#simple-case}

将表达式与一组值或表达式进行比较。

* **语法：** `CASE expr WHEN value1 THEN result1 \[ WHEN value2 THEN result2 ... \] \[ ELSE resultN \] END`
* **函数类型：** 标量，其他

<details>
<summary>示例</summary>

以下示例根据 `kttm` 数据源中 `agent_category` 的值返回 UI 类型。

```sql
SELECT "agent_category" AS "device_type",
CASE "agent_category"
    WHEN 'Personal computer' THEN 'Large UI'
    WHEN 'Smartphone' THEN 'Mobile UI'
    ELSE 'other'
END AS "UI_type"
FROM "kttm"
LIMIT 2
```

返回结果如下：

| `device_type` | `UI_type` |
| -- | -- |
| `Personal computer` | `Large UI` |
| `Smartphone` | `Mobile UI` |

</details>

[了解更多](sql-scalar.md#other-scalar-functions)

### 搜索 CASE {#searched-case}

计算一组布尔表达式。

* **语法：** `CASE WHEN boolean_expr1 THEN result1 \[ WHEN boolean_expr2 THEN result2 ... \] \[ ELSE resultN \] END`
* **函数类型：** 标量，其他

<details>
<summary>示例</summary>

以下示例返回与 `flight-carriers` 数据源 `OriginStateName` 列的值对应的出发地点。

```sql
SELECT "OriginStateName" AS "flight_origin",
CASE
    WHEN "OriginStateName" = 'Puerto Rico' THEN 'U.S. Territory'
    WHEN "OriginStateName" = 'U.S. Virgin Islands' THEN 'U.S. Territory'
    ELSE 'U.S. State'
END AS "state_status"
FROM "flight-carriers"
LIMIT 2
```

返回结果如下：

| `flight_origin` | `departure_location` |
| -- | -- |
| `Puerto Rico` | `U.S. Territory` |
| `Massachusetts` | `U.S. State` |

</details>

[了解更多](sql-scalar.md#other-scalar-functions)

## CAST {#cast}

将值转换为指定的数据类型。

* **语法：** `CAST(value AS TYPE)`
* **函数类型：** 标量，其他

<details>
<summary>示例</summary>

以下示例将 `flight-carriers` 数据源 `Distance` 列中的值从 `DOUBLE` 转换为 `VARCHAR`。

```sql
SELECT "Distance" AS "original_column",
      CAST("Distance" AS VARCHAR) "cast_to_string" 
FROM "flight-carriers"
LIMIT 1
```

返回结果如下：

| `original_column` | `cast_to_string` |
| -- | -- |
| `1571` | `1571.0` |

</details>

[了解更多](sql-scalar.md#other-scalar-functions)

## CBRT {#cbrt}

计算 `expr` 的立方根。

* **语法：** `CBRT(expr)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例计算 27 的立方根。

```sql
SELECT CBRT(27) AS "cube_root"
```
返回结果如下：

| `cube_root` |
| -- |
| `3` |

</details>

[了解更多](sql-scalar.md#numeric-functions)

## CEIL {#ceil}

### 日期和时间 {#date-and-time}

按给定的时间单位将时间戳向上取整。

* **语法：** `CEIL(timestamp_expr TO unit>)`
* **函数类型：** 标量，日期和时间

<details>
<summary>示例</summary>

以下示例将 `taxi-trips` 数据源中的 `__time` 列向上取整到最近的年份。

```sql
SELECT
  "__time" AS "original_time",
  CEIL("__time" TO YEAR) AS "ceiling"
FROM "taxi-trips"
LIMIT 1
```

返回结果如下：

| `original_time` | `ceiling` |
| -- | -- |
| `2013-08-01T08:14:37.000Z` | `2014-01-01T00:00:00.000Z` |

</details>

[了解更多](sql-scalar.md#date-and-time-functions)

### 数值 {#numeric}

计算大于或等于该数值表达式的最小整数。
* **语法：** `CEIL(<NUMERIC>)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例对 `taxi-trips` 数据源中的 `fare_amount` 列应用 CEIL 函数。

```sql
SELECT
  "fare_amount" AS "fare_amount",
  CEIL("fare_amount") AS "ceiling_fare_amount"
FROM "taxi-trips"
LIMIT 1
```
返回结果如下：

| `fare_amount` | `ceiling_fare_amount` |
| -- | -- |
| `21.25` | `22` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## CHAR_LENGTH {#char-length}

[`LENGTH`](#length) 的别名。

* **语法：** `CHAR_LENGTH(expr)`
* **函数类型：** 标量，字符串

[了解更多](sql-scalar.md#string-functions)

## CHARACTER_LENGTH {#character-length}

[`LENGTH`](#length) 的别名。

* **语法：** `CHARACTER_LENGTH(expr)`
* **函数类型：** 标量，字符串

[了解更多](sql-scalar.md#string-functions)


## COALESCE {#coalesce}

返回第一个非 null 值。
* **语法：** `COALESCE(expr, expr, ...)`
* **函数类型：** 标量，其他

<details>
<summary>示例</summary>

以下示例从参数列表中返回第一个非 null 值。

```sql
SELECT COALESCE(null, null, 5, 'abc') AS "first_non_null"
```

返回结果如下：

| `first_non_null` |
| -- |
| `5` |

</details>

[了解更多](sql-scalar.md#other-scalar-functions)

## CONCAT {#concat}

连接一组表达式。

* **语法：** `CONCAT(expr[, expr,...])`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例将 `flight-carriers` 中的 `OriginCityName` 列、字符串 ` to ` 和 `flight-carriers` 中的 `DestCityName` 列连接起来。

```sql
SELECT
  "OriginCityName" AS "origin_city",
  "DestCityName" AS "destination_city",
  CONCAT("OriginCityName", ' to ', "DestCityName") AS "concatenate_flight_details"
FROM "flight-carriers"
LIMIT 1
```

返回结果如下：

| `origin_city` | `destination_city` | `concatenate_flight_details` |
| -- | -- | -- |
| `San Juan, PR` | `Washington, DC` | `San Juan, PR to Washington, DC` |

</details>

[了解更多](sql-scalar.md#string-functions)

## CONTAINS_STRING {#contains-string}

如果 `str` 是 `expr` 的子字符串（区分大小写），返回 true；否则返回 false。

* **语法：** `CONTAINS_STRING(expr, str)`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例在 `flight-carriers` 数据源的 `OriginCityName` 列包含子字符串 `San` 时返回 true。

```sql
SELECT
  "OriginCityName" AS "origin_city",
  CONTAINS_STRING("OriginCityName", 'San') AS "contains_string"
FROM "flight-carriers"
LIMIT 2
```

返回结果如下：

| `origin_city` | `contains_string` |
| -- | -- |
| `San Juan, PR` | `true` |
| `Boston, MA` | `false` |

</details>


[了解更多](sql-scalar.md#string-functions)

## COS {#cos}

计算以弧度表示的角度的三角余弦。

* **语法：** `COS(expr)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例计算 `PI/3` 弧度角的余弦。

```sql
SELECT COS(PI / 3) AS "cosine"
```
返回结果如下：

| `cosine` |  
| -- |
| `0.5000000000000001` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## COSH {#cosh}

计算 `expr` 的双曲余弦。

* **语法：** `COSH(expr)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例计算 `1` 的双曲余弦。

```sql
SELECT COSH(1) AS "hyperbolic_cosine"
```
返回结果如下：

| `hyperbolic_cosine` |
| -- |
| `1.5430806348152437` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## COT {#cot}

计算以弧度表示的角度的三角余切。

* **语法：** `COT(expr)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例计算 `PI/3` 弧度角的余切。

```sql
SELECT COT(PI / 3) AS "cotangent"
```
返回结果如下：

| `cotangent` |  
| -- |
| `0.577350269189626` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## COUNT {#count}

统计行数。

* **语法：** `COUNT([DISTINCT] expr)` `COUNT(*)`  
COUNT DISTINCT 是 [`APPROX_COUNT_DISTINCT`](#approx_count_distinct) 的别名。
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例统计 `flight-carriers` 中 `'2005-01-01 00:00:00'` 之后每天不同航班的数量：

```sql
SELECT
  TIME_FLOOR(__time, 'P1D') AS "flight_day",
  COUNT(*) AS "num_flights"
FROM "flight-carriers"
WHERE __time > '2005-01-01 00:00:00'
GROUP BY 1
LIMIT 3
```

返回结果如下：

|`flight_day`|`num_flights`|
|------------|------------|
|`2005-11-01T00:00:00.000Z`|`18961`|
|`2005-11-02T00:00:00.000Z`|`19434`|
|`2005-11-03T00:00:00.000Z`|`19745`|

</details>

[了解更多](sql-aggregations.md)

## CUME_DIST {#cume-dist}

返回当前行在窗口内的累积分布，计算方式为 `number of window rows at the same rank or higher than current row` / `total window rows`。返回值的范围在 `1/number of rows` 到 1 之间。

* **语法：** `CUME_DIST()`
* **函数类型：** 窗口

<details>
<summary>示例</summary>

以下示例返回某一天从两个机场出发的各航空公司航班数量的累积分布。

```sql
SELECT FLOOR("__time" TO DAY)  AS "flight_day",
    "Origin" AS "airport",
    "Reporting_Airline" as "airline",
    COUNT("Flight_Number_Reporting_Airline") as "num_flights",
    CUME_DIST() OVER (PARTITION BY "Origin" ORDER BY COUNT("Flight_Number_Reporting_Airline") DESC) AS "cume_dist"
FROM "flight-carriers"
WHERE FLOOR("__time" TO DAY) = '2005-11-01'
   AND "Origin" IN ('KOA', 'LIH')
GROUP BY 1, 2, 3
```

返回结果如下：

| `flight_day` | `airport` | `airline` | `num_flights` | `cume_dist` |
| --- | --- | --- | --- | ---|
| `2005-11-01T00:00:00.000Z` | `KOA` | `HA` | `11` | `0.25` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `UA` | `4` |  `0.5` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `AA` | `1` |  `1` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `NW` | `1` | `1` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `HA` | `15` |  `0.3333333333333333` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `AA` | `2` | `1`|
| `2005-11-01T00:00:00.000Z` | `LIH` | `UA` | `2` | `1` |
 
</details>


[了解更多](sql-window-functions.md#window-function-reference)

## CURRENT_DATE {#current-date}

返回 UTC 时间的当前日期，除非在查询上下文中指定了其他时区。

* **语法：** `CURRENT_DATE`
* **函数类型：** 标量，日期和时间

<details>
<summary>示例</summary>

以下示例返回当前日期。

```sql
SELECT CURRENT_DATE AS "current_date"
```

返回结果如下：

| `current_date` |
| -- |
| `2024-08-14T00:00:00.000Z `|

</details>

[了解更多](sql-scalar.md#date-and-time-functions)

## CURRENT_TIMESTAMP {#current-timestamp}

返回 UTC 时间的当前时间戳，除非在查询上下文中指定了其他时区。


* **语法：** `CURRENT_TIMESTAMP`
* **函数类型：** 标量，日期和时间

<details>
<summary>示例</summary>

以下示例返回当前时间戳。

```sql
SELECT CURRENT_TIMESTAMP AS "current_timestamp"
```

返回结果如下：

| `current_timestamp` |
| -- |
| `2024-08-14T21:30:13.793Z` |

</details>

[了解更多](sql-scalar.md#date-and-time-functions)

## DATE_TRUNC {#date-trunc}

按给定的时间单位将时间戳向下取整。

* **语法：** `DATE_TRUNC(unit, timestamp_expr)`
* **函数类型：** 标量，日期和时间

<details>
<summary>示例</summary>

以下示例将 `taxi-trips` 数据源 `__time` 列中的时间戳截断到最近的 `decade`（十年）。

```sql
SELECT 
  "__time" AS "original_timestamp",
  DATE_TRUNC('decade', "__time") AS "truncate_timestamp"
FROM "taxi-trips"
LIMIT 1
```

返回结果如下：

| `original_timestamp` | `truncate_time` |
| -- | -- |
| `2013-08-01T08:14:37.000Z` | `2010-01-01T00:00:00.000Z` |

</details>

[了解更多](sql-scalar.md#date-and-time-functions)


## DECODE_BASE64_COMPLEX {#decodebase64complex}

将 Base64 编码的表达式解码为复杂数据类型。

当某列包含编码后的数据 sketch（例如 Theta 或 HLL）时，可以使用该函数摄取数据。该函数默认支持 `hyperUnique` 和 `serializablePairLongString` 数据类型。要支持某种复杂数据类型，请加载[相应的扩展](../configuration/extensions.md)：


- `druid-bloom-filter`：`bloom`
- `druid-datasketches`：`arrayOfDoublesSketch`、`HLLSketch`、`KllDoublesSketch`、`KllFloatsSketch`、`quantilesDoublesSketch`、`thetaSketch`
- `druid-histogram`：`approximateHistogram`、`fixedBucketsHistogram`
- `druid-stats`：`variance`
- `druid-compressed-bigdecimal`：`compressedBigDecimal`
- `druid-momentsketch`：`momentSketch`
- `druid-tdigestsketch`：`tDigestSketch`

* **语法：** `DECODE_BASE64_COMPLEX(dataType, expr)`
* **函数类型：** 标量，其他

<details>
<summary>示例</summary>

以下示例根据 sketch 的 Base64 编码字符串表示返回一个 Theta sketch 复杂类型：

```sql
SELECT DECODE_BASE64_COMPLEX('thetaSketch','AgMDAAAazJNBAAAAAACAP+k/tkWGkSoFYWMAG0y+3gVabvKcIUNrBv0jAkGsw7sK5szX1k0ScwtMfCQmFP/rDhFK6yU7PPkObZ/Ugw5fcBQZ+GaO+Nt6FP+Whz6TmxkWyRJ+gaQLFhcts1+c0Q/vF9FLFfaVlOkb3/XpXaZ3JhyZ2dG8Di2/HO10sMs9C0AdM4FdHuye6SB+GYinIhTOITOHzB5SAfIiph3de9qIGSM89V+s/TkdI/WZVzK9wF0npfi4ZrmgBSnVjphCtQA5K2fp0x59UCwvMopZarsSkzEo81OIxjznNNXLr1BbQBo1Ei3OxJOoNzVs0x9xzsm4NfgAZSvZQvI1c2TmPsZvlzpW7tmIlizOOsr6pGWoh0U99/tV8RFwhz0SJoWyU1Z2P0hZ5d7KRnZBjlWC+e/FLEKrWsu14rlFRXhsOuxRId9FboEuH9PqMUixI2lB8MhLS803hJDoZ7tMy7Egl+YNU04QM11stXX4Tu96NHHcGiZRuCyciGiTGVQflMLmNt6lW6zIwJy0baNdbwjMCTjtUF7oZOtugWLYYJE9sJU3HuVijc0J10l6SmPslbfY6Fw0Za9w/Zdhn/5nIuKc1WMrYWnAJQJKXY73bHYWq7gI6dRvYdC2fLJyv3F8qwQcOJgFc0GaGXw8KRF3w3IVCwxsMntWhdTkaJ88e++5NFyM1Hd/D79wg0b9vH8=') AS "theta_sketch"
```

你可以对得到的 `COMPLEX<thetaSketch>` 值执行 Theta sketch 操作，该值与输入字符串类似。

</details>

[了解更多](./sql-scalar.md#other-scalar-functions)

## DECODE_BASE64_UTF8 {#decodebase64utf8}

将 Base64 编码的表达式解码为 UTF-8 编码的字符串。

* **语法：** `DECODE_BASE64_UTF8(expr)`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例对 "Hello, World!" 的 Base64 编码表示进行解码：

```sql
SELECT
  DECODE_BASE64_UTF8('SGVsbG8sIFdvcmxkIQ==') as decoded
```

返回结果如下：

| `decoded` |
| -- |
| `Hello, World!` |

</details>

[了解更多](./sql-scalar.md#string-functions)

## DEGREES {#degrees}

将角度从弧度转换为度。

* **语法：** `DEGREES(expr)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例将 `PI` 弧度的角度转换为度。

```sql
SELECT DEGREES(PI) AS "degrees"
```
返回结果如下：

| `degrees` |  
| -- |
| `180` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## DENSE_RANK {#dense-rank}

返回某行在窗口内的排名，排名之间没有间隔。例如，如果两行并列排名第 1，则下一行排名第 2。

* **语法：** `DENSE_RANK()`
* **函数类型：** 窗口

<details>
<summary>示例</summary>

以下示例返回某一天从两个机场出发的航班按航空公司计算的密集排名。

```sql
SELECT FLOOR("__time" TO DAY)  AS "flight_day",
    "Origin" AS "airport",
    "Reporting_Airline" as "airline",
    COUNT("Flight_Number_Reporting_Airline") as "num_flights",
    DENSE_RANK() OVER (PARTITION BY "Origin" ORDER BY COUNT("Flight_Number_Reporting_Airline") DESC) AS "dense_rank"
FROM "flight-carriers"
WHERE FLOOR("__time" TO DAY) = '2005-11-01'
    AND "Origin" IN ('KOA', 'LIH')
GROUP BY 1, 2, 3
```

返回结果如下：

| `flight_day` | `airport` | `airline` | `num_flights` | `dense_rank` |
| --- | --- | --- | --- | ---|
| `2005-11-01T00:00:00.000Z` | `KOA` | `HA` | `11` | `1` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `UA` | `4` | `2` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `AA` | `1` | `3` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `NW` | `1` | `3` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `HA` | `15` | `1` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `AA` | `2` | `2`|
| `2005-11-01T00:00:00.000Z` | `LIH` | `UA` | `2` | `2` |
 
</details>

[了解更多](sql-window-functions.md#window-function-reference)

## DIV {#div}

返回 `x` 整除 `y` 的结果。

:::info
Druid 30.0.0 及更早版本没有实现 `DIV` 函数。可以考虑改用 [`SAFE_DIVIDE`](./sql-functions.md#safe_divide)。
:::

* **语法：** `DIV(x, y)`
* **函数类型：** 标量，数值


<details>
<summary>示例</summary>

  以下示例计算 `78` 整除 `10` 的结果。

  ```sql
  SELECT DIV(78, 10) as "division"
  ``` 

  返回结果如下：

  | `division` |
  | -- |
  | `7` |

</details>


[了解更多](sql-scalar.md#numeric-functions)

## DS_CDF {#ds-cdf}

根据定义分箱边界的一组分割点，从 Quantiles sketch 返回一个表示累积分布函数近似值的字符串。  

* **语法：** `DS_CDF(expr, splitPoint0, splitPoint1, ...)`
* **函数类型：** 标量，sketch

<details>
<summary>示例</summary>

以下示例指定三个分割点，返回 `flight-carriers` 数据源 `Distance` 列累积分布函数的近似值。每次执行查询，每个分箱返回的近似值可能不同。

```sql 
SELECT DS_CDF( DS_QUANTILES_SKETCH("Distance"), 750, 1500, 2250) AS "estimate_cdf"
FROM "flight-carriers"
```

返回类似如下的结果：

| `estimate_cdf` |
| -- |
| `[0.6332237016416492,0.8908411023460711,0.9612303007393957,1.0]` |

</details>

[了解更多](sql-scalar.md#sketch-functions)

## DS_GET_QUANTILE {#dsgetquantile}

从 Quantiles sketch 返回与给定比例对应的分位数估计值。

* **语法：** `DS_GET_QUANTILE(expr, fraction)`
* **函数类型：** 标量，sketch

<details>
<summary>示例</summary>

以下示例近似计算 `flight-carriers` 数据源中 `Distance` 列的中位数。每次执行查询返回的近似值可能不同。

```sql
SELECT DS_GET_QUANTILE( DS_QUANTILES_SKETCH("Distance"), 0.5) AS "estimate_median"
FROM "flight-carriers"
```

返回类似如下的结果：

| `estimate_median` |
| -- |
| `569` |

</details>

[了解更多](sql-scalar.md#sketch-functions)

## DS_GET_QUANTILES {#dsgetquantiles}

从 Quantiles sketch 返回一个字符串，表示与一组比例对应的分位数估计值数组。

* **语法：** `DS_GET_QUANTILES(expr, fraction0, fraction1, ...)`
* **函数类型：** 标量，sketch

<details>
<summary>示例</summary>

以下示例近似计算 `flight-carriers` 数据源中 `Distance` 列的第 25、50 和 75 百分位数。每次执行查询，每个百分位数返回的近似值可能不同。

```sql 
SELECT DS_GET_QUANTILES( DS_QUANTILES_SKETCH("Distance"), 0.25, 0.5, 0.75) AS "estimate_fractions"
FROM "flight-carriers"
```

返回类似如下的结果：

| `estimate_fractions` |
| -- |
| `[316.0,571.0,951.0]` |

</details>

[了解更多](sql-scalar.md#sketch-functions)

## DS_HISTOGRAM {#ds-histogram}

从 Quantiles sketch 返回直方图的近似值。分割点定义了直方图的分箱。

* **语法：** `DS_HISTOGRAM(expr, splitPoint0, splitPoint1, ...)`
* **函数类型：** 标量，sketch

<details>
<summary>示例</summary>

以下示例指定三个分割点，近似计算 `flight-carriers` 数据源 `Distance` 列的直方图。每次执行查询，每个分箱返回的近似值可能不同。

```sql
SELECT DS_HISTOGRAM( DS_QUANTILES_SKETCH("Distance"), 750, 1500, 2250) AS "estimate_histogram"
FROM "flight-carriers"

```

返回类似如下的结果：

| `estimate_histogram` |
| -- |
| `[358496.0,153974.99999999997,39909.99999999999,13757.000000000005]` |

</details>

[了解更多](sql-scalar.md#sketch-functions)

## DS_HLL {#ds-hll}

在包含 HLL sketch 的列或普通列上创建 HLL sketch。可选参数的说明请参阅 [DataSketches HLL Sketch 模块](../development/extensions-core/datasketches-hll.md)。

* **语法：** `DS_HLL(expr, [lgK, tgtHllType])`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例在 `flight-carriers` 数据源的 `Tail_number` 列上创建 HLL sketch，并按 `OriginState` 和 `DestState` 分组。

```sql
SELECT
  "OriginState" AS "origin_state",
  "DestState" AS "destination_state",
  DS_HLL("Tail_Number") AS "hll_tail_number"
FROM "flight-carriers"
GROUP BY 1,2
LIMIT 1
```

返回结果如下：

| `origin_state` | `destination_state` | `hll_tail_number` |
| -- | -- | -- |
| `AK` | `AK` | `"AwEHDAcIAAFBAAAAfY..."` |

</details>


[了解更多](sql-aggregations.md)

## DS_QUANTILE_SUMMARY {#dsquantilesummary}

返回 Quantiles sketch 的字符串摘要。
* **语法：** `DS_QUANTILE_SUMMARY(expr)`
* **函数类型：** 标量，sketch

<details>
<summary>示例</summary>

以下示例返回 `flight-carriers` 数据源 `Distance` 列上 Quantiles sketch 的摘要。

```sql
SELECT DS_QUANTILE_SUMMARY( DS_QUANTILES_SKETCH("Distance") ) AS "summary"
FROM "flight-carriers"
```

返回结果如下：

<table>
<tr>
<td><code>summary</code></td>
</tr>
<tr>
<td>

```
### Quantiles DirectCompactDoublesSketch SUMMARY: 
   Empty                        : false
   Memory, Capacity bytes       : true, 6128
   Estimation Mode              : true
   K                            : 128
   N                            : 566,138
   Levels (Needed, Total, Valid): 12, 12, 5
   Level Bit Pattern            : 100010100011
   BaseBufferCount              : 122
   Combined Buffer Capacity     : 762
   Retained Items               : 762
   Compact Storage Bytes        : 6,128
   Updatable Storage Bytes      : 14,368
   Normalized Rank Error        : 1.406%
   Normalized Rank Error (PMF)  : 1.711%
   Min Item                     : 2.400000e+01
   Max Item                     : 4.962000e+03
### END SKETCH SUMMARY
```

</td>
</tr>
</table>

</details>

[了解更多](sql-scalar.md#sketch-functions)

## DS_QUANTILES_SKETCH {#dsquantilessketch}

在 Quantiles sketch 列或普通列上创建 Quantiles sketch。参数说明请参阅 [DataSketches Quantiles Sketch 模块](../development/extensions-core/datasketches-quantiles.md)。

* **语法：** `DS_QUANTILES_SKETCH(expr, [k])`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例在 `flight-carriers` 数据源的 `Distance` 列上创建 Quantiles sketch。

```sql
SELECT DS_QUANTILES_SKETCH("Distance") AS "quantile_sketch"
FROM "flight-carriers"
```

返回结果如下：

| `quantile_sketch` |
| -- |
| `AgMIGoAAAAB6owgAA...` |

</details>

[了解更多](sql-aggregations.md)

## DS_RANK {#ds-rank}

返回给定值在分布中的近似排名。该排名表示分布中小于给定值的部分所占的比例。

* **语法：** `DS_RANK(expr, value)`
* **函数类型：** 标量，sketch

<details>
<summary>示例</summary>

以下示例估算 `flight-carriers` 数据源中 `Distance` 列的值小于 500 的记录所占的比例。每次执行查询返回的近似值可能不同。

```sql
SELECT DS_RANK( DS_QUANTILES_SKETCH("Distance"), 500) AS "estimate_rank"
FROM "flight-carriers"
```

返回类似如下的结果：

| `estimate_rank` |
| -- |
| `0.43837721544923675 ` |


</details>

[了解更多](sql-scalar.md#sketch-functions)

## DS_THETA {#ds-theta}

在包含 Theta sketch 的列或普通列上创建 Theta sketch。可选参数的说明请参阅 [DataSketches Theta Sketch 模块](../development/extensions-core/datasketches-theta.md#aggregator)。

* **语法：** `DS_THETA(expr, [size])`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例在 `flight-carriers` 数据源的 `Tail_number` 列上创建 Theta sketch，并按 `OriginState` 和 `DestState` 分组。

```sql
SELECT
  "OriginState" AS "origin_state",
  "DestState" AS "destination_state",
  DS_THETA("Tail_Number") AS "theta_tail_number"
FROM "flight-carriers"
GROUP BY 1,2
LIMIT 1
```

返回结果如下：

| `origin_state` | `destination_state` | `theta_tail_number` |
| -- | -- | -- |
| `AK` | `AK` | `AgMDAAAazJNBAAAAA...` |

</details>

[了解更多](sql-aggregations.md)

## DS_TUPLE_DOUBLES {#dstupledoubles}

在原始数据或预先计算的 sketch 列上创建 Tuple sketch。参数说明请参阅 [DataSketches Tuple Sketch 模块](../development/extensions-core/datasketches-tuple.md)。

* **语法：** `DS_TUPLE_DOUBLES(expr[, nominalEntries])`  
              `DS_TUPLE_DOUBLES(dimensionColumnExpr, metricColumnExpr1[, metricColumnExpr2, ...], [nominalEntries])`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例创建一个 Tuple sketch 列，存储 `flight-carriers` 中每家航空公司的到达延误分钟数和出发延误分钟数：

```sql
SELECT
  "Reporting_Airline",
  DS_TUPLE_DOUBLES("Reporting_Airline", "ArrDelayMinutes", "DepDelayMinutes") AS tuples_delay
FROM "flight-carriers"
GROUP BY 1
LIMIT 2
```

返回结果如下：

|`Reporting_Airline`|`tuples_delay`|
|-------------------|--------------|
|`AA`|`1.0`|
|`AS`|`1.0`|

</details>

[了解更多](sql-aggregations.md)

## DS_TUPLE_DOUBLES_INTERSECT {#dstupledoubles-intersect}

返回多个 Tuple sketch 的交集，每个 Tuple sketch 都以 double 值数组作为其 Summary Object。合并时会对 Summary Object 中的值求和。如果数组的最后一个值是数值字面量，Druid 会将其视为[名义条目数（nominal entries）](../development/extensions-core/datasketches-tuple.md)的覆盖参数。

* **语法：** `DS_TUPLE_DOUBLES_INTERSECT(expr, ..., [nominalEntries])`
* **函数类型：** 标量，sketch

<details>
<summary>示例</summary>

以下示例计算同时从 `SFO` 和 `LAX` 出发的航空公司的到达延误总分钟数。没有同时从这两个机场出发的航空公司返回值为 0。

```sql
SELECT
  "Reporting_Airline",
  DS_TUPLE_DOUBLES_METRICS_SUM_ESTIMATE(
    DS_TUPLE_DOUBLES_INTERSECT(
      DS_TUPLE_DOUBLES("Reporting_Airline", "ArrDelayMinutes") FILTER(WHERE "Origin" = 'SFO'),
      DS_TUPLE_DOUBLES("Reporting_Airline", "ArrDelayMinutes") FILTER(WHERE "Origin" = 'LAX')
    )
  ) AS arrival_delay_sfo_lax
FROM "flight-carriers"
GROUP BY 1
LIMIT 5
```

返回结果如下：

|`Reporting_Airline`|`arrival_delay_sfo_lax`|
|----|---------|
|`AA`|`[33296]`|
|`AS`|`[13694]`|
|`B6`|`[0]`|
|`CO`|`[13582]`|
|`DH`|`[0]`|

</details>

[了解更多](sql-scalar.md#tuple-sketch-functions)

## DS_TUPLE_DOUBLES_METRICS_SUM_ESTIMATE {#dstupledoublesmetricssum-estimate}

对以 double 值数组作为 Summary Object 的 Tuple sketch 中所含的值计算近似和。

* **语法：** `DS_TUPLE_DOUBLES_METRICS_SUM_ESTIMATE(expr)`
* **函数类型：** 标量，sketch

<details>
<summary>示例</summary>

以下示例计算 `flight-carriers` 中每家航空公司的到达延误和出发延误分钟数之和：

```sql
SELECT
  "Reporting_Airline",
  DS_TUPLE_DOUBLES_METRICS_SUM_ESTIMATE(DS_TUPLE_DOUBLES("Reporting_Airline", "ArrDelayMinutes", "DepDelayMinutes")) AS sum_delays
FROM "flight-carriers"
GROUP BY 1
LIMIT 2
```

返回结果如下：

|`Reporting_Airline`|`sum_delays`|
|----|-----------------|
|`AA`|`[612831,474309]`|
|`AS`|`[157340,141462]`|

可以将此示例与不使用近似计算的类似 SQL 语句进行比较：

```sql
SELECT
  "Reporting_Airline",
  SUM("ArrDelayMinutes") AS sum_arrival_delay,
  SUM("DepDelayMinutes") AS sum_departure_delay
FROM "flight-carriers"
GROUP BY 1
LIMIT 2
```

返回结果如下：

|`Reporting_Airline`|`sum_arrival_delay`|`sum_departure_delay`|
|----|--------|--------|
|`AA`|`612831`|`475735`|
|`AS`|`157340`|`143620`|

</details>

[了解更多](sql-scalar.md#tuple-sketch-functions)

## DS_TUPLE_DOUBLES_NOT {#dstupledoubles-not}

返回多个 Tuple sketch 的差集，每个 Tuple sketch 都以 double 值数组作为其 Summary Object。Summary Object 中的值会原样保留。如果数组的最后一个值是数值字面量，Druid 会将其视为[名义条目数（nominal entries）](../development/extensions-core/datasketches-tuple.md)的覆盖参数。

* **语法：** `DS_TUPLE_DOUBLES_NOT(expr, ..., [nominalEntries])`
* **函数类型：** 标量，sketch

<details>
<summary>示例</summary>

以下示例计算从 `SFO` 出发但不从 `LAX` 出发的航空公司的到达延误总分钟数。

```sql
SELECT
  "Reporting_Airline",
  DS_TUPLE_DOUBLES_METRICS_SUM_ESTIMATE(
    DS_TUPLE_DOUBLES_NOT(
      DS_TUPLE_DOUBLES("Reporting_Airline", "ArrDelayMinutes") FILTER(WHERE "Origin" = 'SFO'),
      DS_TUPLE_DOUBLES("Reporting_Airline", "ArrDelayMinutes") FILTER(WHERE "Origin" = 'LAX')
    )
  ) AS arrival_delay_sfo_lax
FROM "flight-carriers"
GROUP BY 1
LIMIT 5
```

返回结果如下：

|`Reporting_Airline`|`arrival_delay_sfo_lax`|
|----|---------|
|`AA`|`[0]`|
|`AS`|`[0]`|
|`B6`|`[0]`|
|`CO`|`[0]`|
|`DH`|`[93]`|

</details>

[了解更多](sql-scalar.md#tuple-sketch-functions)

## DS_TUPLE_DOUBLES_UNION {#dstupledoubles-union}

返回多个 Tuple sketch 的并集，每个 Tuple sketch 都以 double 值数组作为其 Summary Object。合并时会对 Summary Object 中的值求和。如果数组的最后一个值是数值字面量，Druid 会将其视为[名义条目数（nominal entries）](../development/extensions-core/datasketches-tuple.md)的覆盖参数。

* **语法：** `DS_TUPLE_DOUBLES_UNION(expr, ..., [nominalEntries])`
* **函数类型：** 标量，sketch

<details>
<summary>示例</summary>

以下示例计算从 `SFO` 或 `LAX` 出发的航空公司的到达延误总分钟数。

```sql
SELECT
  "Reporting_Airline",
  DS_TUPLE_DOUBLES_METRICS_SUM_ESTIMATE(
    DS_TUPLE_DOUBLES_UNION(
      DS_TUPLE_DOUBLES("Reporting_Airline", "ArrDelayMinutes") FILTER(WHERE "Origin" = 'SFO'),
      DS_TUPLE_DOUBLES("Reporting_Airline", "ArrDelayMinutes") FILTER(WHERE "Origin" = 'LAX')
    )
  ) AS arrival_delay_sfo_lax
FROM "flight-carriers"
GROUP BY 1
LIMIT 5
```

返回结果如下：

|`Reporting_Airline`|`arrival_delay_sfo_lax`|
|----|---------|
|`AA`|`[33296]`|
|`AS`|`[13694]`|
|`B6`|`[0]`|
|`CO`|`[13582]`|
|`DH`|`[93]`|

</details>

[了解更多](sql-scalar.md#tuple-sketch-functions)

## EARLIEST {#earliest}

返回与最早的 `__time` 值对应的数值或字符串表达式的值。

* **语法：** `EARLIEST(expr, [maxBytesPerValue])`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例返回 `flight-carriers` 中 `'2005-01-01 00:00:00'` 之后每天最早出发航班对应的始发机场代码：

```sql
SELECT
  TIME_FLOOR(__time, 'P1D') AS "departure_day",
  EARLIEST("Origin") AS "origin"
FROM "flight-carriers"
WHERE __time >= TIMESTAMP '2005-01-01 00:00:00'
GROUP BY 1
LIMIT 2
```

返回结果如下：

|`departure_day`|`origin`|
|------------|--------|
|`2005-11-01T00:00:00.000Z`|`LAS`|
|`2005-11-02T00:00:00.000Z`|`SDF`|

</details>

[了解更多](sql-aggregations.md)

## EARLIEST_BY {#earliest-by}

返回与 `timestampExpr` 中最早的时间值对应的数值或字符串表达式的值。

* **语法：** `EARLIEST_BY(expr, timestampExpr, [maxBytesPerValue])`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例返回 `flight-carriers` 中 `'2005-01-01 00:00:00'` 之后每天最早到达航班对应的目的地机场代码：

```sql
SELECT
  TIME_FLOOR(TIME_PARSE("arrivalime"), 'P1D') AS "arrival_day",
  EARLIEST_BY("Dest", TIME_PARSE("arrivalime")) AS "dest"
FROM "flight-carriers"
WHERE TIME_PARSE("arrivalime") >= TIMESTAMP '2005-01-01 00:00:00'
GROUP BY 1
LIMIT 2
```

返回结果如下：

|`arrival_day`|`origin`|
|-------------|--------|
|`2005-11-01T00:00:00.000Z`|`RSW`|
|`2005-11-02T00:00:00.000Z`|`CLE`|

</details>

[了解更多](sql-aggregations.md)

## EXP {#exp}

计算 *e* 的该数值表达式次幂。

* **语法：** `EXP(<NUMERIC>)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例计算 *e* 的 1 次幂。

```sql
SELECT EXP(1) AS "exponential" 
```
返回结果如下：

| `exponential` |
| -- |
| `2.7182818284590455` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## EXTRACT {#extract}

从时间戳中提取某个单位的值。

* **语法：** `EXTRACT(unit FROM timestamp_expr)`
* **函数类型：** 标量，日期和时间

<details>
<summary>示例</summary>

以下示例从 `taxi-trips` 数据源的 `__time` 列中提取年份。

```sql
SELECT 
  "__time" AS "original_time",
  EXTRACT(YEAR FROM "__time" ) AS "year"
FROM "taxi-trips"
LIMIT 1
```

返回结果如下：

| `original_time` | `year` |
| -- | -- |
| `2013-08-01T08:14:37.000Z` | `2013` |

</details>

[了解更多](sql-scalar.md#date-and-time-functions)

## FIRST_VALUE {#first-value}

返回窗口内第一行的表达式求值结果。

* **语法：** `FIRST_VALUE(expr)`
* **函数类型：** 窗口

<details>
<summary>示例</summary>

以下示例返回某一天两个机场按航空公司划分的航班窗口中第一家航空公司的名称。

```sql
SELECT FLOOR("__time" TO DAY)  AS "flight_day",
    "Origin" AS "airport",
    "Reporting_Airline" as "airline",
    COUNT("Flight_Number_Reporting_Airline") as "num_flights",
    FIRST_VALUE("Reporting_Airline") OVER (PARTITION BY "Origin" ORDER BY COUNT("Flight_Number_Reporting_Airline") DESC) AS "first_val"
FROM "flight-carriers"
WHERE FLOOR("__time" TO DAY) = '2005-11-01'
    AND "Origin" IN ('KOA', 'LIH')
GROUP BY 1, 2, 3
```

返回结果如下：

| `flight_day` | `airport` | `airline` | `num_flights` | `first_val` |
| --- | --- | --- | --- | ---|
| `2005-11-01T00:00:00.000Z` | `KOA` | `HA` | `11` | `HA` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `UA` | `4` | `HA` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `AA` | `1` | `HA` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `NW` | `1` | `HA` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `HA` | `15` | `HA` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `AA` | `2` | `HA` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `UA` | `2` | `HA` |
 
</details>

[了解更多](sql-window-functions.md#window-function-reference)

## FLOOR {#floor}

### 日期和时间 {#date-and-time-1}

按给定的时间单位将时间戳向下取整。

* **语法：** `FLOOR(timestamp_expr TO unit)`
* **函数类型：** 标量，日期和时间

<details>
<summary>示例</summary>

以下示例将 `taxi-trips` 数据源中的 `__time` 列向下取整到最近的年份。

```sql
SELECT
  "__time" AS "original_time",
  FLOOR("__time" TO YEAR) AS "floor"
FROM "taxi-trips"
LIMIT 1
```

返回结果如下：

| `original_time` | `floor` |
| -- | -- |
| `2013-08-01T08:14:37.000Z` | `2013-01-01T00:00:00.000Z` |

</details>

[了解更多](sql-scalar.md#date-and-time-functions)

### 数值 {#numeric-1}

计算小于或等于该数值表达式的最大整数。

* **语法：** `FLOOR(expr)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例对 `taxi-trips` 数据源中的 `fare_amount` 列应用 FLOOR 函数。

```sql
SELECT
  "fare_amount" AS "fare_amount",
  FLOOR("fare_amount") AS "floor_fare_amount"
FROM "taxi-trips"
LIMIT 1
```
返回结果如下：

| `fare_amount` | `floor_fare_amount` |
| -- | -- |
| `21.25` | `21` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## GREATEST {#greatest}

返回所提供表达式中的最大值。关于 Druid 如何解释传入函数的参数，请参阅[归约函数](sql-scalar.md#reduction-functions)。

* **语法：** `GREATEST([expr1, ...])`
* **函数类型：** 标量，归约

<details>
<summary>示例</summary>

以下示例返回数值常量 `PI`、整数 `4` 和 double 值 `-5.0` 中的最大值。Druid 将这些参数解释为 DOUBLE 数据类型。

```sql
SELECT GREATEST(PI, 4, -5.0) AS "greatest"
```

返回结果如下：

| `greatest` |
| -- |
| `4` |

</details>

[了解更多](sql-scalar.md#reduction-functions)


## GROUPING {#grouping}

为 groupBy 查询的每个输出行返回一个数字，表示该行是否包含指定的维度。

* **语法：** `GROUPING(expr, expr...)`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例返回 `flight-carriers` 中一周内每天的航班延误总分钟数。
GROUP BY 子句创建了两个分组集：一个按星期几分组，另一个用于总计。

更多信息请参阅 [CASE](#case) 以及 [SQL GROUP BY](sql.md#group-by) 中的分组集。

```sql
SELECT
  CASE
     WHEN GROUPING("DayOfWeek") = 1 THEN 'Total'
     ELSE "DayOfWeek"
  END AS "DayOfWeek",
  GROUPING("DayOfWeek") AS Subgroup,
  SUM("DepDelayMinutes") AS "MinutesDelayed"
FROM "flight-carriers"
GROUP BY GROUPING SETS("DayOfWeek", ())
```

返回结果如下：

|`DayOfWeek`|`Subgroup`|`MinutesDelayed`|
|-----------|-----------|----------------|
|`1`|`0`|`998505`|
|`2`|`0`|`1031599`|
|`3`|`0`|`884677`|
|`4`|`0`|`525351`|
|`5`|`0`|`519413`|
|`6`|`0`|`354601`|
|`7`|`0`|`848704`|
|`Total`|`1`|`5162850`|

</details>

[了解更多](sql-aggregations.md)

## HLL_SKETCH_ESTIMATE {#hllsketchestimate}

从 HLL sketch 返回不同值计数的估计值。要对估计值取整，请将 `round` 设置为 true。`round` 默认为 false。

* **语法：** `HLL_SKETCH_ESTIMATE(expr, [round])`
* **函数类型：** 标量，sketch


<details>
<summary>示例</summary>

以下示例估算 `flight-carriers` 数据源中不同机尾号的数量。

```sql
SELECT
  HLL_SKETCH_ESTIMATE(DS_HLL("Tail_Number")) AS "estimate"
FROM "flight-carriers"
```

返回结果如下：

| `estimate` |
| -- |
| `4685.8815405960595` |

</details>

[了解更多](sql-scalar.md#sketch-functions)

## HLL_SKETCH_ESTIMATE_WITH_ERROR_BOUNDS {#hllsketchestimatewitherror-bounds}

从 HLL sketch 返回不同值计数的估计值及误差界限。要指定标准差的倍数，请使用 `numStdDev`。

* **语法：** `HLL_SKETCH_ESTIMATE_WITH_ERROR_BOUNDS(expr, [numStdDev])`
* **函数类型：** 标量，sketch

<details>
<summary>示例</summary>

以下示例估算 `flight-carriers` 数据源中不同机尾号的数量，误差界限为正负一个标准差。

```sql
SELECT
  HLL_SKETCH_ESTIMATE_WITH_ERROR_BOUNDS(DS_HLL("Tail_Number"), 1) AS "estimate_with_errors"
FROM "flight-carriers"
```

返回结果如下：

| `estimate_with_errors` |
| -- |
| `[4685.8815405960595,4611.381540678335,4762.978259800803]` |


</details>

[了解更多](sql-scalar.md#sketch-functions)

## HLL_SKETCH_TO_STRING {#hllsketchto-string}

返回 HLL sketch 的可读字符串表示，用于调试。

* **语法：** `HLL_SKETCH_TO_STRING(expr)`
* **函数类型：** 标量，sketch

<details>
<summary>示例</summary>

以下示例以可读字符串的形式返回 `flight-carriers` 数据源 `Tail_Number` 列上的 HLL sketch。

```sql
SELECT
  HLL_SKETCH_TO_STRING( DS_HLL("Tail_Number") ) AS "summary"
FROM "flight-carriers"
```

返回结果如下：

<table>
<tr>
<td><code>summary</code></td>
</tr>
<tr>
<td>

```
### HLL SKETCH SUMMARY: 
  Log Config K   : 12
  Hll Target     : HLL_4
  Current Mode   : HLL
  Memory         : false
  LB             : 4611.381540678335
  Estimate       : 4685.8815405960595
  UB             : 4762.978259800803
  OutOfOrder Flag: true
  CurMin         : 0
  NumAtCurMin    : 1316
  HipAccum       : 0.0
  KxQ0           : 2080.7755126953125
  KxQ1           : 0.0
  Rebuild KxQ Flg: false
```

</td>
</tr>
</table>

</details>

[了解更多](sql-scalar.md#sketch-functions)

## HLL_SKETCH_UNION {#hllsketchunion}

返回多个 HLL sketch 的并集。可选参数的说明请参阅 [DataSketches HLL Sketch 模块](../development/extensions-core/datasketches-hll.md)。

* **语法：** `HLL_SKETCH_UNION([lgK, tgtHllType], expr0, expr1, ...)`
* **函数类型：** 标量，sketch


<details>
<summary>示例</summary>

以下示例估算从 `CA` 起飞的机尾号 HLL sketch 与从 `TX` 起飞的机尾号 HLL sketch 的并集。该示例使用 `flight-carriers` 数据源中的 `Tail_Number` 和 `OriginState` 列。

```sql
SELECT
  HLL_SKETCH_ESTIMATE(
    HLL_SKETCH_UNION( 
      DS_HLL("Tail_Number") FILTER(WHERE "OriginState" = 'CA'),
      DS_HLL("Tail_Number") FILTER(WHERE "OriginState" = 'TX')
    )
  ) AS "estimate_union"
FROM "flight-carriers"
```

返回结果如下：

| `estimate_union` |
| -- |
| `4204.798431046455` |

</details>

[了解更多](sql-scalar.md#sketch-functions)

## HUMAN_READABLE_BINARY_BYTE_FORMAT {#humanreadablebinarybyteformat}

将整数字节大小转换为可读的 [IEC](https://en.wikipedia.org/wiki/Binary_prefix) 格式。

* **语法：** `HUMAN_READABLE_BINARY_BYTE_FORMAT(value[, precision])`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

  以下示例将 `1000000` 转换为 IEC 格式。

  ```sql
    SELECT HUMAN_READABLE_BINARY_BYTE_FORMAT(1000000, 2) AS "iec_format"
  ```
  
  返回结果如下：

  | `iec_format` |
  | -- |
  | `976.56 KiB` |
 
</details>

[了解更多](sql-scalar.md#numeric-functions)

## HUMAN_READABLE_DECIMAL_BYTE_FORMAT {#humanreadabledecimalbyteformat}

将字节大小转换为可读的 [SI](https://en.wikipedia.org/wiki/Binary_prefix) 格式。

* **语法：** `HUMAN_READABLE_DECIMAL_BYTE_FORMAT(value[, precision])`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例将 `1000000` 转换为 SI 格式。

```sql
SELECT HUMAN_READABLE_DECIMAL_BYTE_FORMAT(1000000, 2) AS "si_format"
```

返回结果如下：

|`si_format`|
|--|
|`1.00 MB`|

</details>

[了解更多](sql-scalar.md#numeric-functions)

## HUMAN_READABLE_DECIMAL_FORMAT {#humanreadabledecimal-format}

将字节大小转换为使用单字符单位的可读 SI 格式。

* **语法：** `HUMAN_READABLE_DECIMAL_FORMAT(value[, precision])`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

  以下示例将 `1000000` 转换为单字符 SI 格式。

```sql
SELECT HUMAN_READABLE_DECIMAL_FORMAT(1000000, 2) AS "single_character_si_format"
```

返回结果如下：

|`single_character_si_format`|
|--|
|`1.00 M`|
</details>

[了解更多](sql-scalar.md#numeric-functions)

## ICONTAINS_STRING {#icontains-string}

如果 `str` 是 `expr` 的子字符串（不区分大小写），返回 true；否则返回 false。

* **语法：** `ICONTAINS_STRING(expr, str)`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例在 `flight-carriers` 数据源的 `OriginCityName` 列包含子字符串 `san`（不区分大小写）时返回 true。  

```sql
SELECT
  "OriginCityName" AS "origin_city",
  ICONTAINS_STRING("OriginCityName", 'san') AS "contains_case_insensitive_string"
FROM "flight-carriers"
LIMIT 2
```

返回结果如下：

| `origin_city` | `contains_case_insensitive_string` |
| -- | -- |
| `San Juan, PR` | `true` |
| `Boston, MA` | `false` |

</details>

[了解更多](sql-scalar.md#string-functions)

## IPV4_MATCH {#ipv4-match}

如果 IPv4 `address` 属于 `subnet` 字面量，则返回 true，否则返回 false。

* **语法：** `IPV4_MATCH(address, subnet)`
* **函数类型：** 标量，IP 地址

<details>
<summary>示例</summary>

以下示例在 `kttm` 数据源 `forward_for` 列中的 IPv4 地址属于子网 `181.13.41.0/24` 时返回 true。

```sql
SELECT 
  "forwarded_for" AS "ipv4_address",
  IPV4_MATCH("forwarded_for", '181.13.41.0/24') AS "belongs_in_subnet"
FROM "kttm"
LIMIT 2
```

返回结果如下：

| `ipv4_address` | `belongs_in_subnet`|
| -- | -- |
| `181.13.41.82` | `true`|
| `177.242.100.0` | `false`|

</details>


[了解更多](sql-scalar.md#ip-address-functions)


## IPV4_PARSE {#ipv4-parse}

将 IPv4 `address` 解析为整数表示形式。

* **语法：** `IPV4_PARSE(address)`
* **函数类型：** 标量，IP 地址

<details>
<summary>示例</summary>

以下示例返回表示 IPv4 地址 `5.5.5.5` 的整数。

```sql
SELECT 
  '5.5.5.5' AS "ipv4_address",
  IPV4_PARSE('5.5.5.5') AS "integer"
```

返回结果如下：

| `ipv4_address` | `integer` |
| -- | -- |
| `5.5.5.5` | `84215045` |

</details>

[了解更多](sql-scalar.md#ip-address-functions)

## IPV4_STRINGIFY {#ipv4-stringify}

将整数表示形式的 IPv4 `address` 转换为点分十进制表示形式。

* **语法：** `IPV4_STRINGIFY(address)`
* **函数类型：** 标量，IP 地址

<details>
<summary>示例</summary>

以下示例以 IPv4 点分十进制表示形式返回整数 `84215045`。

```sql
SELECT 
  '84215045' AS "integer",
  IPV4_STRINGIFY(84215045) AS "dot_decimal_notation"
```

返回结果如下：

| `integer` | `dot_decimal_notation` |
| -- | -- |
| `84215045` | `5.5.5.5` |

</details>

[了解更多](sql-scalar.md#ip-address-functions)

## IPV6_MATCH {#ipv6-match}

如果 IPv6 `address` 属于 `subnet` 字面量，则返回 true，否则返回 false。

* **语法：** `IPV6_MATCH(address, subnet)`
* **函数类型：** 标量，IP 地址

<details>
<summary>示例</summary>

以下示例返回 true，因为 `75e9:efa4:29c6:85f6::232c` 位于子网 `75e9:efa4:29c6:85f6::/64` 中。

```sql
SELECT 
  '75e9:efa4:29c6:85f6::232c' AS "ipv6_address",
  IPV6_MATCH('75e9:efa4:29c6:85f6::232c', '75e9:efa4:29c6:85f6::/64') AS "belongs_in_subnet" 
```

返回结果如下： 

| `ipv6_address` | `belongs_in_subnet` |
| -- | -- |
| `75e9:efa4:29c6:85f6::232c` | `true` |


</details>

[了解更多](sql-scalar.md#ip-address-functions)


## JSON_KEYS {#json-keys}

返回表达式中指定路径处的字段名数组。

* **语法：** `JSON_KEYS(expr, path)`
* **函数类型：** JSON

<details>
<summary>示例</summary>

以下示例返回嵌套列 `agent` 中的字段名数组：

```sql
SELECT
  JSON_KEYS(agent, '$.') AS agent_keys
FROM "kttm_nested"
LIMIT 1
```

返回结果如下：

| `agent_keys` |
| -- |
| `[type, category, browser, browser_version, os, platform]` |

</details>

[了解更多](sql-json-functions.md)

## JSON_MERGE {#json-merge}

将两个或多个 JSON `STRING` 或 `COMPLEX<json>` 表达式合并为一个，键重复时保留最右侧的值。
只要有任一参数为 `NULL`，就返回 `NULL`。
该函数始终返回 `COMPLEX<json>` 对象。

* **语法：** `JSON_MERGE(expr1, expr2[, expr3 ...])`
* **函数类型：** JSON

<details>
<summary>示例</summary>

以下示例将 `event` 对象与静态字符串 `example_string` 合并：

```sql
SELECT 
  event,
  JSON_MERGE(event, '{"example_string": 123}') as event_with_string
FROM "kttm_nested"
LIMIT 1
```

返回结果如下：

| `event` | `event_with_string` |
| -- | -- |
| `{"type":"PercentClear","percentage":55}` | `{"type":"PercentClear","percentage":55,"example_string":123}` |

</details>

[了解更多](sql-json-functions.md)

## JSON_OBJECT {#json-object}

由一个或多个表达式构造一个新的 `COMPLEX<json>` 对象。 
`KEY` 表达式的计算结果必须为字符串类型。
`VALUE` 表达式可以由任意输入类型组成，包括其他 `COMPLEX<json>` 对象。
该函数也接受以冒号分隔的键值对。

* **语法：** `JSON_OBJECT(KEY expr1 VALUE expr2[, KEY expr3 VALUE expr4, ...])`  
  或  
  `JSON_OBJECT(expr1:expr2[, expr3:expr4, ...])`
* **函数类型：** JSON

<details>
<summary>示例</summary>

以下示例由 `geo_ip` 中的 `continent` 和 `event` 中的 `type` 创建一个新对象 `combinedJSON`：

```sql
SELECT
  JSON_OBJECT(
     KEY 'geo_ip' VALUE JSON_QUERY(geo_ip, '$.continent'),
     KEY 'event' VALUE JSON_QUERY(event, '$.type')
     )
  as combined_JSON
FROM "kttm_nested"
LIMIT 1
```

返回结果如下：

| `combined_JSON` |
| -- |
| `{"geo_ip": {"continent": "South America"},"event": {"type": "PercentClear"}}` |

</details>

[了解更多](sql-json-functions.md)

## JSON_PATHS {#json-paths}

以 JSONPath 格式返回表达式中所有指向原始值的路径组成的数组。

* **语法：** `JSON_PATHS(expr)`  
* **函数类型：** JSON

<details>
<summary>示例</summary>

以下示例返回 `geo_ip` 嵌套列中不同路径组成的数组：

```sql
SELECT
  ARRAY_CONCAT_AGG(DISTINCT JSON_PATHS(geo_ip)) AS geo_ip_paths
from "kttm_nested"
```

返回结果如下：

| `geo_ip_paths` |
| -- |
| `[$.city, $.continent, $.country, $.region]` |

</details>

[了解更多](sql-json-functions.md)

## JSON_QUERY {#json-query}

从表达式中提取指定路径处的 `COMPLEX<json>` 值。

* **语法：** `JSON_QUERY(expr, path)`  
* **函数类型：** JSON

<details>
<summary>示例</summary>

以下示例返回 `event` 嵌套列中 `percentage` 的值：

```sql
SELECT
   "event",
   JSON_QUERY("event", '$.percentage')
FROM "kttm_nested"
LIMIT 2
```

返回结果如下：

| `event` | `percentage` |
| -- | -- |
| `{"type":"PercentClear","percentage":55}` | `55` |
| `{"type":"PercentClear","percentage":80}` | `80` |

</details>

[了解更多](sql-json-functions.md)

## JSON_QUERY_ARRAY {#jsonqueryarray}

从表达式中提取指定路径处的 `ARRAY<COMPLEX<json>>` 值。

如果该值不是数组，函数会将其转换为只包含 `path` 处值的单元素 `ARRAY`。
该函数主要用于提取对象数组，作为其他[数组函数](./sql-array-functions.md)的输入。

* **语法：** `JSON_QUERY_ARRAY(expr, path)`
* **函数类型：** JSON

<details>
<summary>示例</summary>

以下示例返回 `event` 嵌套列中 `percentage` 值组成的数组：

```sql
SELECT
   "event",
   JSON_QUERY_ARRAY("event", '$.percentage')
FROM "kttm_nested"
LIMIT 2
```

返回结果如下：

| `event` | `percentage` |
| -- | -- |
| `{"type":"PercentClear","percentage":55}` | `[55]` |
| `{"type":"PercentClear","percentage":80}` | `[80]` |

</details>

[了解更多](sql-json-functions.md)

## JSON_VALUE {#json-value}

从表达式中提取指定路径处的原始值。

如果包含 `RETURNING` 并指定 SQL 类型（例如 `VARCHAR`、`BIGINT`、`DOUBLE`），函数会使用该建议类型来规划查询。
如果不包含 `RETURNING`，函数会尝试根据上下文推断类型。
如果函数无法推断类型，则默认为 `VARCHAR`。也可以返回原始类型数组，但前提是 `RETURNING` 指定为 `ARRAY` 类型，例如 `RETURNING VARCHAR ARRAY`。

* **语法：** `JSON_VALUE(expr, path [RETURNING sqlType])`
* **函数类型：** JSON

<details>
<summary>示例</summary>

以下示例返回 `geo_ip` 嵌套列中 `city` 的值：

```sql
SELECT
  geo_ip,
  JSON_VALUE(geo_ip, '$.city' RETURNING VARCHAR) as city
FROM "kttm_nested"
WHERE JSON_VALUE(geo_ip, '$.continent') = 'Asia'
LIMIT 2
```

返回结果如下：

| `geo_ip` | `city` |
| -- | -- |
| `{"continent":"Asia","country":"Taiwan","region":"Taipei City","city":"Taipei"}` | `Taipei` |
| `{"continent":"Asia","country":"Thailand","region":"Bangkok","city":"Bangkok"}` | `Bangkok` |

</details>

[了解更多](sql-json-functions.md)

## LAG {#lag}

如果未提供 `offset`，则返回在当前行的前一行上计算得到的值。指定偏移量 `n` 可返回在当前行之前第 `n` 行上计算得到的值。

* **语法：** `LAG(expr[, offset])`
* **函数类型：** 窗口

<details>
<summary>示例</summary>

以下示例针对两个机场在某一天的航班，按航空公司返回窗口中的前一个航空公司。

```sql
SELECT FLOOR("__time" TO DAY)  AS "flight_day",
    "Origin" AS "airport",
    "Reporting_Airline" as "airline",
    COUNT("Flight_Number_Reporting_Airline") as "num_flights",
    LAG("Reporting_Airline") OVER (PARTITION BY "Origin" ORDER BY COUNT("Flight_Number_Reporting_Airline") DESC) AS "lag"
FROM "flight-carriers"
WHERE FLOOR("__time" TO DAY) = '2005-11-01'
    AND "Origin" IN ('KOA', 'LIH')
GROUP BY 1, 2, 3
```

返回结果如下：

| `flight_day` | `airport` | `airline` | `num_flights` | `lag` |
| --- | --- | --- | --- | ---|
| `2005-11-01T00:00:00.000Z` | `KOA` | `HA` | `11` | `null` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `UA` | `4` | `HA` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `AA` | `1` | `UA` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `NW` | `1` | `AA` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `HA` | `15` | `null` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `AA` | `2` | `HA` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `UA` | `2` | `AA` |
 
</details>

[了解更多](sql-window-functions.md#window-function-reference)

## LAST_VALUE {#last-value}

返回在窗口内最后一行上对表达式计算得到的值。

* **语法：** `LAST_VALUE(expr)`
* **函数类型：** 窗口

<details>
<summary>示例</summary>

以下示例返回两个机场在某一天的航班窗口中最后一个航空公司的名称。
请注意，RANGE BETWEEN 子句将窗口框架定义为从当前行到窗口中的最后一行，而不是使用 ORDER BY 时默认的 RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW。

```sql
SELECT FLOOR("__time" TO DAY)  AS "flight_day",
    "Origin" AS "airport",
    "Reporting_Airline" as "airline",
    COUNT("Flight_Number_Reporting_Airline") as "num_flights",
    LAST_VALUE("Reporting_Airline") OVER (PARTITION BY "Origin" ORDER BY COUNT("Flight_Number_Reporting_Airline") DESC
      RANGE BETWEEN CURRENT ROW AND UNBOUNDED FOLLOWING) AS "last_value"
FROM "flight-carriers"
WHERE FLOOR("__time" TO DAY) = '2005-11-01'
    AND "Origin" IN ('KOA', 'LIH')
GROUP BY 1, 2, 3
```

返回结果如下：

| `flight_day` | `airport` | `airline` | `num_flights` | `last_value` |
| --- | --- | --- | --- | ---|
| `2005-11-01T00:00:00.000Z` | `KOA` | `HA` | `11` | `NW` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `UA` | `4` | `NW` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `AA` | `1` | `NW` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `NW` | `1` | `NW` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `HA` | `15` | `UA` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `AA` | `2` | `UA` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `UA` | `2` | `UA` |
 
</details>

[了解更多](sql-window-functions.md#window-function-reference)

## LATEST {#latest}

返回与最晚的 `__time` 值对应的数值或字符串表达式的值。

* **语法：** `LATEST(expr, [maxBytesPerValue])`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例返回 `flight-carriers` 中 `'2005-01-01 00:00:00'` 之后每天最晚出发航班对应的始发机场代码：

```sql
SELECT
  TIME_FLOOR(__time, 'P1D') AS "departure_day",
  LATEST("Origin") AS "origin"
FROM "flight-carriers"
WHERE __time >= TIMESTAMP '2005-01-01 00:00:00'
GROUP BY 1
LIMIT 2
```

返回结果如下：

|`departure_day`|`origin`|
|------------|--------|
|`2005-11-01T00:00:00.000Z`|`LAS`|
|`2005-11-02T00:00:00.000Z`|`LAX`|

</details>

[了解更多](sql-aggregations.md)

## LATEST_BY {#latest-by}

返回与 `timestampExpr` 中最晚时间值对应的数值或字符串表达式的值。

* **语法：** `LATEST_BY(expr, timestampExpr, [maxBytesPerValue])`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例返回 `flight-carriers` 中 `'2005-01-01 00:00:00'` 之后每天最晚到达航班对应的目的地机场代码：

```sql
SELECT
  TIME_FLOOR(TIME_PARSE("arrivalime"), 'P1D') AS "arrival_day",
  LATEST_BY("Dest", TIME_PARSE("arrivalime")) AS "dest"
FROM "flight-carriers"
WHERE TIME_PARSE("arrivalime") >= TIMESTAMP '2005-01-01 00:00:00'
GROUP BY 1
LIMIT 2
```

返回结果如下：

|`arrival_day`|`origin`|
|-------------|--------|
|`2005-11-01T00:00:00.000Z`|`MCO`|
|`2005-11-02T00:00:00.000Z`|`BUF`|

</details>

[了解更多](sql-aggregations.md)

## LEAD {#lead}

如果未提供 `offset`，则返回在当前行的后一行上计算得到的值。指定偏移量 `n` 可返回在当前行之后第 `n` 行上计算得到的值；如果不存在这样的行，则返回给定的默认值。

* **语法：** `LEAD(expr[, offset])`
* **函数类型：** 窗口

<details>
<summary>示例</summary>

以下示例返回两个机场在某一天的航班窗口中某个航空公司的下一个值。

```sql
SELECT FLOOR("__time" TO DAY)  AS "flight_day",
    "Origin" AS "airport",
    "Reporting_Airline" as "airline",
    COUNT("Flight_Number_Reporting_Airline") as "num_flights",
    LEAD("Reporting_Airline") OVER (PARTITION BY "Origin" ORDER BY COUNT("Flight_Number_Reporting_Airline") DESC) AS "lead"
FROM "flight-carriers"
WHERE FLOOR("__time" TO DAY) = '2005-11-01'
    AND "Origin" IN ('KOA', 'LIH')
GROUP BY 1, 2, 3
```

返回结果如下：

| `flight_day` | `airport` | `airline` | `num_flights ` | `lead` |
| --- | --- | --- | --- | ---|
| `2005-11-01T00:00:00.000Z` | `KOA` | `HA` | `11` |`UA` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `UA` | `4` | `AA` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `AA` | `1` | `NW` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `NW` | `1` | `null` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `HA` | `15` | `AA` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `AA` | `2` | `UA` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `UA` | `2` | `null` |
 
</details>

[了解更多](sql-window-functions.md#window-function-reference)

## LEAST {#least}

返回所提供表达式中的最小值。关于 Druid 如何解释传入该函数的参数，请参阅[归约函数](sql-scalar.md#reduction-functions)。

* **语法：** `LEAST([expr1, ...])`
* **函数类型：** 标量，归约

<details>
<summary>示例</summary>

以下示例返回字符串 `apple`、`orange` 和 `pear` 中的最小值。Druid 会将这些参数解释为 STRING 数据类型。 

```sql
SELECT LEAST( 'apple', 'orange', 'pear') AS "least"
```

返回结果如下：

| `least` |
| -- |
| `apple` |

</details>

[了解更多](sql-scalar.md#reduction-functions)


## LEFT {#left}

返回表达式最左侧的 `N` 个字符，其中 `N` 为整数值。

* **语法：** `LEFT(expr, N)`
* **函数类型：** 标量，字符串 

<details>
<summary>示例</summary>

以下示例返回表达式 `ABCDEFG` 最左侧的 `3` 个字符。

```sql
SELECT
  'ABCDEFG' AS "expression",
  LEFT('ABCDEFG', 3) AS "leftmost_characters"
```

返回结果如下：

| `expression` | `leftmost_characters` |
| -- | -- |
| `ABCDEFG` | `ABC` |

</details>

[了解更多](sql-scalar.md#string-functions)

## LENGTH {#length}

以 UTF-16 代码单元为单位返回表达式的长度。

* **语法：** `LENGTH(expr)`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例返回 `flight-carriers` 数据源中 `OriginCityName` 列的字符长度。

```sql
SELECT 
  "OriginCityName" AS "origin_city_name",
  LENGTH("OriginCityName") AS "city_name_length"
FROM "flight-carriers"
LIMIT 1
```

返回结果如下：

| `origin_city_name` | `city_name_length` |
| -- | -- |
| `San Juan, PR` | `12` |

</details>

[了解更多](sql-scalar.md#string-functions)

## LISTAGG {#listagg}

[`STRING_AGG`](#string_agg) 的别名。

* **语法：** `LISTAGG([DISTINCT] expr, [separator, [size]])`
* **函数类型：** 聚合

[了解更多](sql-aggregations.md)

## LN {#ln}

计算数值表达式的自然对数。

* **语法：** `LN(<NUMERIC>)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例对 `taxi-trips` 数据源中的 `max_temperature` 列应用 LN 函数。

```sql
SELECT
  "max_temperature" AS "max_temperature",
  LN("max_temperature") AS "natural_log_max_temp"
FROM "taxi-trips"
LIMIT 1
```

返回结果如下：

| `max_temperature` | `natural_log_max_temp` |
| -- | -- |
| `76` | `4.330733340286331` |

</details>

[了解更多](sql-scalar.md#numeric-functions)

## LOG10 {#log10}

计算数值表达式以 10 为底的对数。

* **语法：** `LOG10(<NUMERIC>)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例对 `taxi-trips` 数据源中的 `max_temperature` 列应用 LOG10 函数。

```sql
SELECT
  "max_temperature" AS "max_temperature",
  LOG10("max_temperature") AS "log10_max_temp"
FROM "taxi-trips"
LIMIT 1
```
返回结果如下：

| `max_temperature` | `log10_max_temp` |
| -- | -- |
| `76` | `1.8808135922807914` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## LOOKUP {#lookup}

在名为 `lookupName` 的已注册[查询时 lookup 表](lookups.md)中查找 `expr`，并返回映射后的值。如果 `expr` 为 null 或不在该 lookup 中，则在提供了 `defaultValue` 时返回该值，否则返回 null。

* **语法：** `LOOKUP(expr, lookupName[, defaultValue])`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例使用一个名为 `code_to_name` 的 `map` 类型 lookup 表，其中包含以下键值对：

```json
{
  "SJU": "Luis Munoz Marin International Airport",
  "IAD": "Dulles International Airport"
}
```

该示例使用 `code_to_name` 将 `flight-carriers` 数据源中的 `Origin` 列映射为对应的机场全称。如果 lookup 表中不存在匹配的键，则返回 `key not found`。

```sql
SELECT 
  "Origin" AS "origin_airport",
  LOOKUP("Origin", 'code_to_name','key not found') AS "full_airport_name"
FROM "flight-carriers"
LIMIT 2
```

返回结果如下：

| `origin_airport` | `full_airport_name` |
| -- | -- |
| `SJU` | `Luis Munoz Marin International Airport` |
| `BOS` | `key not found` |

</details> 

[了解更多](sql-scalar.md#string-functions)

## LOWER {#lower}

返回表达式的小写形式。

* **语法：** `LOWER(expr)`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例将 `flight-carriers` 数据源中的 `OriginCityName` 列转换为小写。

```sql
SELECT 
  "OriginCityName" AS "origin_city",
  LOWER("OriginCityName") AS "lowercase"
FROM "flight-carriers"
LIMIT 1
```

返回结果如下：

| `origin_city` | `lowercase` |
| -- | -- |
`San Juan, PR` | `san juan, pr` |

</details>

[了解更多](sql-scalar.md#string-functions)


## LPAD {#lpad}

从 `expr` 返回长度为 `length` 的字符串。当 `expr` 的长度小于 `length` 时，在 `expr` 左侧用 `chars` 填充，`chars` 默认为空格字符。如果 `length` 小于 `expr` 的长度，则将 `expr` 截断为 `length`。

* **语法：** `LPAD(expr, length[, chars])`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例对 `flight-carriers` 数据源中 `OriginStateName` 的值进行左填充，使其总长度为 11 个字符。

```sql
SELECT 
  "OriginStateName" AS "origin_state",
  LPAD("OriginStateName", 11, '+') AS "add_left_padding"
FROM "flight-carriers"
LIMIT 3
```

返回结果如下：

| `origin_state` | `add_left_padding` |
| -- | -- |
| `Puerto Rico` | `Puerto Rico` |
| `Massachusetts` | `Massachuset` |
| `Florida` | `++++Florida` |

</details>

[了解更多](sql-scalar.md#string-functions)


## LTRIM {#ltrim}

去除表达式开头的字符。如果未提供 `chars`，则默认为空格。

* **语法：** `LTRIM(expr[, chars])`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例去除字符串表达式开头的 `_` 字符。

```sql
SELECT 
  '___abc___' AS "original_string",
  LTRIM('___abc___', '_') AS "trim_leading_end_of_expression"
```

返回结果如下：

| `original_string` | `trim_leading_end_of_expression` |
| -- | -- |
| `___abc___` | `abc___` |

</details>

[了解更多](sql-scalar.md#string-functions)

## MAX {#max}

返回一组值中的最大值。

* **语法：** `MAX(expr)`
* **函数类型：** 聚合


<details>
<summary>示例</summary>

以下示例计算 `flight-carriers` 中某个航空公司的最大延误分钟数：

```sql
SELECT MAX("DepDelayMinutes") AS max_delay
FROM "flight-carriers"
WHERE "Reporting_Airline" = 'AA'
```

返回结果如下：

| `max_delay` |
| -- |
| `1210` |

</details>

[了解更多](sql-aggregations.md)

## MILLIS_TO_TIMESTAMP {#millistotimestamp}

将自 epoch 以来的毫秒数转换为时间戳。

* **语法：** `MILLIS_TO_TIMESTAMP(millis_expr)`
* **函数类型：** 标量，日期和时间

<details>
<summary>示例</summary>

以下示例将自 epoch 以来的 1375344877000 毫秒转换为时间戳。 

```sql
SELECT MILLIS_TO_TIMESTAMP(1375344877000) AS "timestamp"
```

返回结果如下：

| `timestamp` |
| -- |
| `2013-08-01T08:14:37.000Z` |

</details>

[了解更多](sql-scalar.md#date-and-time-functions)

## MIN {#min}

返回一组值中的最小值。

* **语法：** `MIN(expr)`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例计算 `flight-carriers` 中某个航空公司的最小延误分钟数：

```sql
SELECT MIN("DepDelayMinutes") AS min_delay
FROM "flight-carriers"
WHERE "Reporting_Airline" = 'AA'
```

返回结果如下：

| `min_delay` |
| -- |
| `0` |

</details>

[了解更多](sql-aggregations.md)

## MOD {#mod}

计算 x 对 y 取模，即 x 除以 y 的余数，其中 x 和 y 为数值表达式。

* **语法：** `MOD(x, y)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例计算 78 MOD 10。

```sql
SELECT MOD(78, 10) as "modulo"
```
返回结果如下：

| `modulo` |
| -- |
| `8` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## MV_APPEND {#mv-append}

将表达式添加到数组末尾。

* **语法：** `MV_APPEND(arr1, expr)`
* **函数类型：** 多值字符串

<details>
<summary>示例</summary>

以下示例将字符串 `label` 追加到 `mvd-example` 中的多值字符串 `tags`：

```sql
SELECT MV_APPEND("tags", "label") AS append
FROM "mvd-example"
LIMIT 1
```

返回结果如下：

| `append` |
| -- |
| `["t1","t2","t3","row1"]` |

</details>

[了解更多](sql-multivalue-string-functions.md)

## MV_CONCAT {#mv-concat}

连接两个数组。

* **语法：** `MV_CONCAT(arr1, arr2)`
* **函数类型：** 多值字符串

<details>
<summary>示例</summary>

以下示例将 `mvd-example` 中的 `tags` 与其自身连接：

```sql
SELECT MV_CONCAT("tags", "tags") AS cat
FROM "mvd-example"
LIMIT 1
```

返回结果如下：

| `cat` |
| -- |
| `["t1","t2","t3","t1","t2","t3"]` |

</details>

[了解更多](sql-multivalue-string-functions.md)


## MV_CONTAINS {#mv-contains}

如果表达式在数组中，则返回 true，否则返回 false。

* **语法：** `MV_CONTAINS(arr, expr)`
* **函数类型：** 多值字符串

<details>
<summary>示例</summary>

以下示例检查字符串 `t3` 是否存在于 `mvd-example` 的 `tags` 中：

```sql
SELECT "tags", MV_CONTAINS("tags", 't3') AS contained
FROM "mvd-example"
```

返回结果如下：

|`tags`|`contained`|
|------|-----------|
|`["t1","t2","t3"]`|`true`|
|`["t3","t4","t5"]`|`true`|
|`["t5","t6","t7"]`|`false`|
|`null`|`false`|

</details>

[了解更多](sql-multivalue-string-functions.md)

## MV_FILTER_NONE {#mvfilternone}

过滤多值表达式，排除数组中的值。

* **语法：** `MV_FILTER_NONE(expr, arr)`
* **函数类型：** 多值字符串

<details>
<summary>示例</summary>

以下示例过滤 `mvd-example` 中的 `tags`，移除其中存在的值 `t1` 或 `t3`：

```sql
SELECT MV_FILTER_NONE("tags", ARRAY['t1', 't3']) AS exclude
FROM "mvd-example"
LIMIT 3
```

返回结果如下：

| `exclude` |
| -- |
| `t2` |
| `["t4", "t5"]` |
| `["t5","t6","t7"]` |

</details>

[了解更多](sql-multivalue-string-functions.md)

## MV_FILTER_ONLY {#mvfilteronly}

过滤多值表达式，只保留数组中包含的值。

* **语法：** `MV_FILTER_ONLY(expr, arr)`
* **函数类型：** 多值字符串

<details>
<summary>示例</summary>

以下示例过滤 `mvd-example` 中的 `tags`，只保留值 `t1` 或 `t3`：

```sql
SELECT MV_FILTER_ONLY("tags", ARRAY['t1', 't3']) AS filt
FROM "mvd-example"
LIMIT 3
```

返回结果如下：

| `filt` |
| -- |
| `["t1","t3"]` |
| `t3` |
| null |

</details>

[了解更多](sql-multivalue-string-functions.md)

## MV_FILTER_REGEX {#mvfilterregex}

过滤多值表达式，只保留与指定正则表达式模式匹配的值。

* **语法：** `MV_FILTER_REGEX(expr, pattern)`
* **函数类型：** 多值字符串

<details>
<summary>示例</summary>

以下示例过滤 `mvd-example` 数据源中的多值字符串 `tags`，只保留以字母 `t` 开头的值：

```sql
SELECT MV_FILTER_REGEX("tags", '^t.*') AS regex_filtered
FROM "mvd-example"
LIMIT 4
```

返回结果如下：

| `regex_filtered` |
| -- |
| `["t1","t2","t3"]` |
| `["t3","t4","t5"]` |
| `["t5","t6","t7"]` |
| `[]` |

</details>

过滤多值 `expr`，保留与 `pattern` 匹配的值。

---

## MV_FILTER_PREFIX {#mvfilterprefix}

过滤多值表达式，只保留以指定前缀开头的值。

* **语法：** `MV_FILTER_PREFIX(expr, prefix)`
* **函数类型：** 多值字符串

<details>
<summary>示例</summary>

以下示例过滤 `mvd-example` 数据源中的多值字符串 `tags`，只保留以 `t3` 开头的值：

```sql
SELECT MV_FILTER_PREFIX("tags", 't3') AS prefix_filtered
FROM "mvd-example"
LIMIT 4
```

返回结果如下：

| `prefix_filtered` |
| -- |
| `[]` |
| `["t3"]` |
| `[]` |
| `[]` |

</details>

过滤多值 `expr`，保留具有前缀 `prefix` 的值。

## MV_LENGTH {#mv-length}

返回数组表达式的长度。

* **语法：** `MV_LENGTH(arr)`
* **函数类型：** 多值字符串

<details>
<summary>示例</summary>

以下示例返回 `mvd-example` 中多值字符串 `tags` 的长度：

```sql
SELECT MV_LENGTH("tags") AS len
FROM "mvd-example"
LIMIT 1
```

返回结果如下：

| `len` |
| -- |
| `3` |

</details>

[了解更多](sql-multivalue-string-functions.md)

## MV_OFFSET {#mv-offset}

返回给定从 0 开始的索引处的数组元素。

* **语法：** `MV_OFFSET(arr, long)`
* **函数类型：** 多值字符串

<details>
<summary>示例</summary>

以下示例返回 `mvd-example` 中的 `tags` 以及 `tags` 第三个位置上的元素：

```sql
SELECT "tags", MV_OFFSET("tags", 2) AS elem
FROM "mvd-example"
```

返回结果如下：

|`tags`|`elem`|
|------|------|
|`["t1","t2","t3"]`|`t3`|
|`["t3","t4","t5"]`|`t5`|
|`["t5","t6","t7"]`|`t7`|
|`null`|`null`|

</details>

[了解更多](sql-multivalue-string-functions.md)

## MV_OFFSET_OF {#mvoffsetof}

返回给定表达式在数组中第一次出现的位置（从 0 开始的索引）。

* **语法：** `MV_OFFSET_OF(arr, expr)`
* **函数类型：** 多值字符串

<details>
<summary>示例</summary>

以下示例返回 `mvd-example` 中的 `tags`，以及字符串 `t3` 在 `tags` 中从 0 开始的索引：

```sql
SELECT "tags", MV_OFFSET_OF("tags", 't3') AS index
FROM "mvd-example"
```

返回结果如下：

|`tags`|`index`|
|------|-------|
|`["t1","t2","t3"]`|`2`|
|`["t3","t4","t5"]`|`0`|
|`["t5","t6","t7"]`|`null`|
|`null`|`null`|

</details>

[了解更多](sql-multivalue-string-functions.md)

## MV_ORDINAL {#mv-ordinal}

返回给定从 1 开始的索引处的数组元素。

* **语法：** `MV_ORDINAL(arr, long)`
* **函数类型：** 多值字符串

<details>
<summary>示例</summary>

以下示例返回 `mvd-example` 中的 `tags` 以及 `tags` 第三个位置上的元素：

```sql
SELECT "tags", MV_ORDINAL("tags", 3) AS elem
FROM "mvd-example"
```

返回结果如下：

|`tags`|`elem`|
|------|------|
|`["t1","t2","t3"]`|`t3`|
|`["t3","t4","t5"]`|`t5`|
|`["t5","t6","t7"]`|`t7`|
|`null`|`null`|

</details>

[了解更多](sql-multivalue-string-functions.md)

## MV_ORDINAL_OF {#mvordinalof}

返回给定表达式第一次出现的位置（从 1 开始的索引）。

* **语法：** `MV_ORDINAL_OF(arr, expr)`
* **函数类型：** 多值字符串

<details>
<summary>示例</summary>

以下示例返回 `mvd-example` 中的 `tags`，以及字符串 `t3` 在 `tags` 中从 1 开始的索引：

```sql
SELECT "tags", MV_ORDINAL_OF("tags", 't3') AS index
FROM "mvd-example"
```

返回结果如下：

|`tags`|`index`|
|------|-------|
|`["t1","t2","t3"]`|`3`|
|`["t3","t4","t5"]`|`1`|
|`["t5","t6","t7"]`|`null`|
|`null`|`null`|

</details>

[了解更多](sql-multivalue-string-functions.md)

## MV_OVERLAP {#mv-overlap}

如果两个数组有任何共同元素，则返回 true，否则返回 false。

* **语法：** `MV_OVERLAP(arr1, arr2)`
* **函数类型：** 多值字符串

<details>
<summary>示例</summary>

以下示例找出 `mvd-example` 的 `tags` 中包含 `t1` 或 `t3` 的行：

```sql
SELECT "tags", MV_OVERLAP("tags", ARRAY['t1', 't3']) AS overlap
FROM "mvd_example"
```

返回结果如下：

|`tags`|`overlap`|
|------|---------|
|`["t1","t2","t3"]`|`true`|
|`["t3","t4","t5"]`|`true`|
|`["t5","t6","t7"]`|`false`|
|`null`|`false`|

</details>

[了解更多](sql-multivalue-string-functions.md)

## MV_PREPEND {#mv-prepend}

将表达式添加到数组开头。

* **语法：** `MV_PREPEND(expr, arr)`
* **函数类型：** 多值字符串

<details>
<summary>示例</summary>

以下示例将字符串维度 `label` 添加到 `mvd-example` 中多值字符串维度 `tags` 的开头：

```sql
SELECT MV_PREPEND("label", "tags") AS prepend
FROM "mvd-example"
LIMIT 1
```

返回结果如下：

| `prepend` |
| -- |
| `["row1","t1","t2","t3"]` |


</details>

[了解更多](sql-multivalue-string-functions.md)

## MV_SLICE {#mv-slice}

按从 0 开始的起始索引和结束索引返回数组的一个切片。

* **语法：** `MV_SLICE(arr, start, end)`
* **函数类型：** 多值字符串

<details>
<summary>示例</summary>

以下示例返回 `mvd-example` 中的 `tags` 以及 `tags` 的第二个和第三个值：

```sql
SELECT "tags", MV_SLICE(tags, 1, 3) AS slice
FROM "mvd-example"
```

返回结果如下：

|`tags`|`slice`|
|------|-------|
|`["t1"","t2","t3"]`|`["t2","t3"]`|
|`["t3"","t4","t5"]`|`["t4","t5"]`|
|`["t5"","t6","t7"]`|`["t6","t7"]`|
|`null`|`null`|

</details>

[了解更多](sql-multivalue-string-functions.md)

## MV_TO_ARRAY {#mvtoarray}

将多值字符串从 `VARCHAR` 转换为 `VARCHAR ARRAY`。

* **语法：** `MV_TO_ARRAY(str)`
* **函数类型：** 多值字符串

<details>
<summary>示例</summary>

以下示例将 `mvd-example` 中的 `tags` 列转换为数组：

```sql
SELECT MV_TO_ARRAY(tags) AS arr
FROM "mvd-example"
LIMIT 1
```

返回结果如下：

| `arr` |
| -- |
| `[t1, t2, t3]` |

</details>

[了解更多](sql-multivalue-string-functions.md)

## MV_TO_STRING {#mvtostring}

使用给定的分隔符将数组中的所有元素连接起来。

* **语法：** `MV_TO_STRING(arr, str)`
* **函数类型：** 多值字符串

<details>
<summary>示例</summary>

以下示例将 `mvd-example` 中的 `tags` 列转换为以空格字符分隔的字符串：

```sql
SELECT MV_TO_STRING("tags", ' ') AS str
FROM mvd-example
LIMIT 1
```

返回结果如下：

| `str` |
| -- |
| `t1 t2 t3` |

</details>

[了解更多](sql-multivalue-string-functions.md)

## NTILE {#ntile}

将窗口内的行尽可能均匀地划分为指定数量的分块（tile，也称为桶），并返回该行所在分块的编号。

* **语法：** `NTILE(tiles)`
* **函数类型：** 窗口

<details>
<summary>示例</summary>

以下示例将两个机场在某一天按航空公司统计的航班结果划分为 3 个分块。

```sql
SELECT FLOOR("__time" TO DAY)  AS "flight_day",
    "Origin" AS "airport",
    "Reporting_Airline" as "airline",
    COUNT("Flight_Number_Reporting_Airline") as "num_flights",
    NTILE(3) OVER (PARTITION BY "Origin" ORDER BY COUNT("Flight_Number_Reporting_Airline") DESC) AS "ntile"
FROM "flight-carriers"
WHERE FLOOR("__time" TO DAY) = '2005-11-01'
    AND "Origin" IN ('KOA', 'LIH')
GROUP BY 1, 2, 3
```

返回结果如下：

| `flight_day` | `airport` | `airline` | `lead` | `ntile` |
| --- | --- | --- | --- | ---|
| `2005-11-01T00:00:00.000Z` | `KOA` | `HA` | `11` | `1` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `UA` | `4` | `1` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `AA` | `1` | `2` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `NW` | `1` | `3` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `HA` | `15` | `1` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `AA` | `2` | `2` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `UA` | `2` | `3` |
 
</details>

[了解更多](sql-window-functions.md#window-function-reference)

## NULLIF {#nullif}

如果两个值相等，则返回 null，否则返回第一个值。
* **语法：** `NULLIF(value1, value2)`
* **函数类型：** 标量，其他

<details>
<summary>示例</summary>

以下示例在 `flight-carriers` 数据源的 `OriginState` 列为 `PR` 时返回 null。

```sql
SELECT "OriginState" AS "origin_state",
  NULLIF("OriginState", 'PR') AS "remove_pr"
FROM "flight-carriers"
LIMIT 2
```

返回结果如下：

| `origin_state` | `remove_pr` |
| -- | -- |
| `PR` | `null` |
| `MA` | `MA` |

</details>

[了解更多](sql-scalar.md#other-scalar-functions)


## NVL {#nvl}

如果 `value1` 不为 null，则返回 `value1`，否则返回 `value2`。

* **语法：** `NVL(value1, value1)`
* **函数类型：** 标量，其他

<details>
<summary>示例</summary>

以下示例将 `flight-carriers` 数据源 `Tail_Number` 列中的每个 null 值替换为字符串“No tail number.”。

```sql
SELECT "Tail_Number" AS "original_column",
  NVL("Tail_Number", 'No tail number') AS "remove_null"
FROM "flight-carriers"
WHERE "OriginState" = 'CT'
LIMIT 2
```

返回结果如下：

| `original_column` | `remove_null`
| -- | -- |
| `N951DL` | `N951DL` |
| `null` | `No tail number` |

</details>

[了解更多](sql-scalar.md#other-scalar-functions)

## PARSE_JSON {#parse-json}

将表达式解析为 `COMPLEX<json>` 对象。 

该函数在处理 JSON 值时会对其进行反序列化，将字符串化的 JSON 转换为嵌套结构。
如果输入是无效的 JSON 或不是 `VARCHAR`，则返回错误。

* **语法：** `PARSE_JSON(expr)`
* **函数类型：** JSON

<details>
<summary>示例</summary>

以下示例由一个字段字符串创建 `COMPLEX<json>` 对象 `gus`：

```sql
SELECT
  PARSE_JSON('{"name":"Gus","email":"gus_cat@example.com","type":"Pet"}') as gus
```

返回结果如下：

| `gus` |
| -- |
| `{"name":"Gus","email":"gus_cat@example.com","type":"Pet"}` |

</details>

[了解更多](sql-json-functions.md)
## PARSE_LONG {#parse-long}

将字符串按给定的基数（radix）转换为 long（BIGINT）；如果未提供基数，则按十进制（DECIMAL，基数 10）转换。

* **语法：**`PARSE_LONG(string[, radix])`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例将二进制（基数 2）数字 `1100` 的字符串表示形式转换为对应的 long（BIGINT）值。

```sql
SELECT 
  '1100' AS "binary_as_string", 
  PARSE_LONG('1110', 2) AS "bigint_value"
```

返回结果如下：

| `binary_as_string` | `bigint_value` |
| -- | -- |
| `1100` | `14` |

</details>

[了解更多](sql-scalar.md#string-functions)


## PERCENT_RANK {#percent-rank}

返回该行的相对排名，以百分比表示，计算公式为：`RANK() OVER (window) / COUNT(1) OVER (window)`。

* **语法：** `PERCENT_RANK()`
* **函数类型：** 窗口

<details>
<summary>示例</summary>

以下示例针对两个机场在某一天的航班，按航空公司返回窗口内的百分比排名。

```sql
SELECT FLOOR("__time" TO DAY)  AS "flight_day",
    "Origin" AS "airport",
    "Reporting_Airline" as "airline",
    COUNT("Flight_Number_Reporting_Airline") as "num_flights",
    PERCENT_RANK() OVER (PARTITION BY "Origin" ORDER BY COUNT("Flight_Number_Reporting_Airline") DESC) AS "pct_rank"
FROM "flight-carriers"
WHERE FLOOR("__time" TO DAY) = '2005-11-01'
    AND "Origin" IN ('KOA', 'LIH')
GROUP BY 1, 2, 3
```

返回结果如下：

| `flight_day` | `airport` | `airline` | `num_flights` | `pct_rank` |
| --- | --- | --- | --- | ---|
| `2005-11-01T00:00:00.000Z` | `KOA` | `HA` | `11` | `0` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `UA` | `4` | `0.3333333333333333` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `AA` | `1` | `0.6666666666666666` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `NW` | `1` | `0.6666666666666666` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `HA` | `15` | `0` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `AA` | `2` | `0.5` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `UA` | `2` | `0.5` |
 
</details>


[了解更多](sql-window-functions.md#window-function-reference)

## POSITION {#position}

返回子字符串在表达式中的位置（从 1 开始的索引），可以选择从给定的索引（从 1 开始）处开始查找。如果未找到 `substring`，则返回 0。

* **语法：** `POSITION(substring IN expr [FROM startingIndex])`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例从索引 5 开始，返回子字符串 `PR` 在 `flight-carriers` 数据源 `OriginCityName` 列中的位置（从 1 开始的索引）。

```sql
SELECT 
  "OriginCityName" AS "origin_city",
  POSITION('PR' IN "OriginCityName" FROM 5) AS "index"
FROM "flight-carriers"
LIMIT 2
```

返回结果如下：

| `origin_city` | `index` |
| -- | -- |
| `San Juan, PR` | `11` |
| `Boston, MA` | `0` |

</details>

[了解更多](sql-scalar.md#string-functions)

## POWER {#power}

计算数值表达式的指定次幂。

* **语法：** `POWER(base, exponent)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例计算 5 的 2 次幂。

```sql
SELECT POWER(5, 2) AS "power"
```
返回结果如下：

| `power` |
| -- |
| `25` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## RADIANS {#radians}

将角度从度转换为弧度。

* **语法：** `RADIANS(expr)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例将 `180` 度的角转换为弧度

```sql
SELECT RADIANS(180) AS "radians"
```
返回结果如下：

| `radians` |  
| -- |
| `3.141592653589793` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## RANK {#rank}

返回行在窗口内的排名，排名之间可能有间隔。例如，如果有两行并列第 1 名，则下一个排名为 3。

* **语法：** `RANK()`
* **函数类型：** 窗口

<details>
<summary>示例</summary>

以下示例针对两个机场在某一天的航班，按航空公司返回窗口内的排名。

```sql
SELECT FLOOR("__time" TO DAY)  AS "flight_day",
    "Origin" AS "airport",
    "Reporting_Airline" as "airline",
    COUNT("Flight_Number_Reporting_Airline") as "num_flights",
    RANK() OVER (PARTITION BY "Origin" ORDER BY COUNT("Flight_Number_Reporting_Airline") DESC) AS "rank"
FROM "flight-carriers"
WHERE FLOOR("__time" TO DAY) = '2005-11-01'
    AND "Origin" IN ('KOA', 'LIH')
GROUP BY 1, 2, 3
```

返回结果如下：

| `flight_day` | `airport` | `airline` | `num_flights` | `rank` |
| --- | --- | --- | --- | ---|
| `2005-11-01T00:00:00.000Z` | `KOA` | `HA` | `11` | `1` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `UA` | `4` | `2` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `AA` | `1` | `3` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `NW` | `1` | `3` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `HA` | `15` | `1` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `AA` | `2` | `2` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `UA` | `2` | `3` |
 
</details>

[了解更多](sql-window-functions.md#window-function-reference)

## REGEXP_EXTRACT {#regexp-extract}

对 `expr` 应用正则表达式 `pattern` 并提取第 N 个捕获组。如果未指定 `N` 或其为 0，则返回第一个与模式匹配的子字符串。如果没有匹配，则返回 null。

* **语法：** `REGEXP_EXTRACT(expr, pattern[, N])`
* **函数类型：** 标量，字符串 

<details>
<summary>示例</summary>

以下示例使用正则表达式匹配逗号之前的内容，从 `flight-carriers` 数据源的 `OriginCityName` 列中找出城市名称。

```sql
SELECT 
  "OriginCityName" AS "origin_city",
  REGEXP_EXTRACT("OriginCityName", '([^,]+)', 0) AS "pattern_match"
FROM "flight-carriers"
LIMIT 1
```

返回结果如下：

| `origin_city` | `pattern_match` |
| -- | -- |
| `San Juan, PR` | `San Juan`|

</details>

[了解更多](sql-scalar.md#string-functions)

## REGEXP_LIKE {#regexp-like}

如果正则表达式 `pattern` 在 `expr` 中找到匹配，则返回 `true`，否则返回 `false`。

* **语法：** `REGEXP_LIKE(expr, pattern)`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例在 `flight-carriers` 的 `OriginCityName` 列中的城市名称包含空格时返回 `true`。

```sql
SELECT 
  "OriginCityName" AS "origin_city",
  REGEXP_LIKE("OriginCityName", '[A-Za-z]+\s[A-Za-z]+') AS "pattern_found"
FROM "flight-carriers"
LIMIT 2
```

返回结果如下：

| `origin_city` | `pattern_found` |
| -- | -- |
| `San Juan, PR` | `true` |
| `Boston, MA` | `false` |

</details>

[了解更多](sql-scalar.md#string-functions)

## REGEXP_REPLACE {#regexp-replace}

将字符串表达式中所有与正则表达式匹配的部分替换为替换字符串。在替换字符串中使用 `$group` 语法引用捕获组，例如 `$1` 或 `$2`。

* **语法：** `REGEXP_REPLACE(expr, pattern, replacement)`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例匹配三个连续的单词，每个单词各为一个捕获组，并将匹配到的单词替换为第二个捕获组中的单词，再加上感叹号。

```sql
SELECT 
  'foo bar baz' AS "original_string",
  REGEXP_REPLACE('foo bar baz', '([A-Za-z]+) ([A-Za-z]+) ([A-Za-z]+)' , '$2!') AS "modified_string"
```

返回结果如下：

| `original_string` | `modified_string` |
| -- | -- |
| `foo bar baz` | `bar!` |

</details>

[了解更多](sql-scalar.md#string-functions)


## REPEAT {#repeat}

将字符串表达式重复 `N` 次，其中 `N` 为整数。

* **语法：** `REPEAT(expr, N)`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例返回将字符串表达式 `abc` 重复 `3` 次的结果。

```sql
SELECT 
  'abc' AS "original_string",
  REPEAT('abc', 3) AS "with_repetition"
```

返回结果如下： 

| `original_string` | `with_repetition` |
| -- | -- |
| `abc` | `abcabcabc` |

</details>

[了解更多](sql-scalar.md#string-functions)

## REPLACE {#replace}

在给定表达式中，将子字符串的所有实例替换为替换字符串。

* **语法：** `REPLACE(expr, substring, replacement)`
* **函数类型：** 标量，字符串 

<details>
<summary>示例</summary>

以下示例将子字符串 `abc` 的所有实例替换为 `XYZ`。

```sql
SELECT 
  'abc 123 abc 123' AS "original_string",
   REPLACE('abc 123 abc 123', 'abc', 'XYZ') AS "modified_string"
```

返回结果如下：

| `original_string` | `modified_string` |
| -- | -- |
| `abc 123 abc 123` | `XYZ 123 XYZ 123` |

</details>

[了解更多](sql-scalar.md#string-functions)

## REVERSE {#reverse}

反转给定的表达式。

* **语法：** `REVERSE(expr)`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例反转字符串表达式 `abc`。

```sql
SELECT 
  'abc' AS "original_string",
  REVERSE('abc') AS "reversal"
```

返回结果如下：

| `original_string` | `reversal` |
| -- | -- |
| `abc` | `cba` |

</details>

[了解更多](sql-scalar.md#string-functions)

## RIGHT {#right}

返回表达式最右侧的 `N` 个字符，其中 `N` 为整数值。

* **语法：** `RIGHT(expr, N)`
* **函数类型：** 标量，字符串 

<details>
<summary>示例</summary>

以下示例返回表达式 `ABCDEFG` 最右侧的 `3` 个字符。

```sql
SELECT
  'ABCDEFG' AS "expression",
  RIGHT('ABCDEFG', 3) AS "rightmost_characters"
```

返回结果如下：

| `expression` | `rightmost_characters` |
| -- | -- |
| `ABCDEFG` | `EFG` |

</details>

[了解更多](sql-scalar.md#string-functions)

## ROUND {#round}

计算数值表达式四舍五入后的值。

* **语法：** `ROUND(expr[, digits])`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例对 `taxi-trips` 数据源中的 `pickup_longitude` 列应用 ROUND 函数，保留 0 位小数。

```sql
SELECT
  "pickup_longitude" AS "pickup_longitude",
  ROUND("pickup_longitude", 0) as "rounded_pickup_longitude"
FROM "taxi-trips"
WHERE "pickup_longitude" IS NOT NULL
LIMIT 1
```
返回结果如下：

| `pickup_longitude` | `rounded_pickup_longitude` |
| -- | -- |
| `-73.9377670288086` | `-74` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## ROW_NUMBER {#row-number}

返回该行在窗口内的行号，从 1 开始。

* **语法：** `ROW_NUMBER()`
* **函数类型：** 窗口

<details>
<summary>示例</summary>

以下示例针对两个机场在某一天的航班，按航空公司返回窗口内的行号。

```sql
SELECT FLOOR("__time" TO DAY)  AS "flight_day",
    "Origin" AS "airport",
    "Reporting_Airline" as "airline",
    COUNT("Flight_Number_Reporting_Airline") as "num_flights",
    ROW_NUMBER() OVER (PARTITION BY "Origin" ORDER BY COUNT("Flight_Number_Reporting_Airline") DESC) AS "row_num"
FROM "flight-carriers"
WHERE FLOOR("__time" TO DAY) = '2005-11-01'
    AND "Origin" IN ('KOA', 'LIH')
GROUP BY 1, 2, 3
```

返回结果如下：

| `flight_day` | `airport` | `airline` | `num_flights` | `row_num` |
| --- | --- | --- | --- | ---|
| `2005-11-01T00:00:00.000Z` | `KOA` | `HA` | `11` | `1` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `UA` | `4` | `2` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `AA` | `1` | `3` |
| `2005-11-01T00:00:00.000Z` | `KOA` | `NW` | `1` | `4` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `HA` | `15` | `1` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `AA` | `2` | `2` |
| `2005-11-01T00:00:00.000Z` | `LIH` | `UA` | `2` | `3` |
 
</details>

[了解更多](sql-window-functions.md#window-function-reference)

## RPAD {#rpad}

从 `expr` 返回长度为 `length` 的字符串。当 `expr` 的长度小于 `length` 时，在 `expr` 右侧用 `chars` 填充，`chars` 默认为空格字符。如果 `length` 小于 `expr` 的长度，则将 `expr` 截断为 `length`。

* **语法：** `RPAD(expr, length[, chars])`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例对 `flight-carriers` 数据源中 `OriginStateName` 的值进行右填充，使其总长度为 11 个字符。

```sql
SELECT 
  "OriginStateName" AS "origin_state",
  RPAD("OriginStateName", 11, '+') AS "add_right_padding"
FROM "flight-carriers"
LIMIT 3
```

返回结果如下：

| `origin_state` | `add_right_padding` |
| -- | -- |
| `Puerto Rico` | `Puerto Rico` |
| `Massachusetts` | `Massachuset` |
| `Florida` | `Florida++++` |

</details>

[了解更多](sql-scalar.md#string-functions)

## RTRIM {#rtrim}

去除表达式末尾的字符。如果未提供 `chars`，则默认为空格。

* **语法：** `RTRIM(expr[, chars])`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例去除字符串表达式末尾的 `_` 字符。

```sql
SELECT 
  '___abc___' AS "original_string",
  RTRIM('___abc___', '_') AS "trim_end"
```

返回结果如下：

| `original_string` | `trim_end` |
| -- | -- |
| `___abc___` | `___abc` |

</details>

[了解更多](sql-scalar.md#string-functions)

## SAFE_DIVIDE {#safe-divide}

返回 `x` 除以 `y` 的结果，并对除数为 0 的情况进行保护。

* **语法：** `SAFE_DIVIDE(x, y)`
* **函数类型：** 标量，数值 

<details>
<summary>示例</summary>

以下示例计算整数 `78` 除以整数 `10`。

```sql
SELECT SAFE_DIVIDE(78, 10) AS "safe_division"
```

返回结果如下：

|`safe_division`|
|--|
| `7` |

</details>

[了解更多](sql-scalar.md#numeric-functions)

## SIN {#sin}

计算以弧度表示的角的三角正弦值。

* **语法：** `SIN(expr)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例计算 `PI/3` 弧度角的正弦值。

```sql
SELECT SIN(PI / 3) AS "sine"
```
返回结果如下：

| `sine` |  
| -- |
| `0.8660254037844386` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## SINH {#sinh}

计算 `expr` 的双曲正弦值。

* **语法：** `SINH(expr)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例计算 `1` 的双曲正弦值。

```sql
SELECT SINH(1) AS "hyperbolic_sine"
```
返回结果如下：

| `hyperbolic_sine` |
| -- |
| `1.1752011936438014` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## SQRT {#sqrt}

计算数值表达式的平方根。

* **语法：** `SQRT(<NUMERIC>)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例计算 25 的平方根。

```sql
SELECT SQRT(25) AS "square_root"
```
返回结果如下：

| `square_root` |  
| -- |
| `5` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## STDDEV {#stddev}

[`STDDEV_SAMP`](#stddev_samp) 的别名。  
需要 [`druid-stats` 扩展](../development/extensions-core/stats.md)。

* **语法：** `STDDEV(expr)`
* **函数类型：** 聚合

[了解更多](sql-aggregations.md)

## STDDEV_POP {#stddev-pop}

计算一组值的总体标准差。  
需要 [`druid-stats` 扩展](../development/extensions-core/stats.md)。

* **语法：** `STDDEV_POP(expr)`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例计算 `flight-carriers` 中某个航空公司延误分钟数的总体标准差：

```sql
SELECT STDDEV_POP("DepDelayMinutes") AS sd_delay
FROM "flight-carriers"
WHERE "Reporting_Airline" = 'AA'
```

返回结果如下：

| `sd_delay` |
| -- |
| `27.083557` |

</details>

[了解更多](sql-aggregations.md)

## STDDEV_SAMP {#stddev-samp}

计算一组值的样本标准差。  
需要 [`druid-stats` 扩展](../development/extensions-core/stats.md)。

* **语法：** `STDDEV_SAMP(expr)`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例计算 `flight-carriers` 中某个航空公司延误分钟数的样本标准差：

```sql
SELECT STDDEV_SAMP("DepDelayMinutes") AS sd_delay
FROM "flight-carriers"
WHERE "Reporting_Airline" = 'AA'
```

返回结果如下：

| `sd_delay` |
| -- |
| `27.083811` |

</details>

[了解更多](sql-aggregations.md)

## STRING_AGG {#string-agg}

将表达式的所有值收集到一个字符串中。

* **语法：** `STRING_AGG(expr, separator, [size])`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例将 `flight-carriers` 中所有不同的航空公司以一个空格分隔的字符串返回：

```sql
SELECT
  STRING_AGG(DISTINCT "Reporting_Airline", ' ') AS "AllCarriers"
FROM "flight-carriers"
```

返回结果如下：

|`AllCarriers`|
|-------------|
|`AA AS B6 CO DH DL EV F9 FL HA HP MQ NW OH OO TZ UA US WN XE`|

</details>

[了解更多](sql-aggregations.md)

## STRING_FORMAT {#string-format}

返回按照 Java [String.format](https://docs.oracle.com/javase/8/docs/api/java/lang/String.html#format-java.lang.String-java.lang.Object...-) 方式格式化的字符串。

* **语法：** `STRING_FORMAT(pattern[, args...])`
* **函数类型：** 标量，字符串 

<details>
<summary>示例</summary>

以下示例使用 Java 字符串格式，将 `flight-carriers` 数据源中的 `Flight_Number_Reporting_Airline` 列和 `origin_airport` 列作为参数传入字符串。 

```sql
SELECT 
  "Flight_Number_Reporting_Airline" AS "flight_number",
  "Origin" AS "origin_airport",
  STRING_FORMAT('Flight No.%d departing from %s', "Flight_Number_Reporting_Airline", "Origin") AS "departure_announcement"
FROM "flight-carriers"
LIMIT 1
```

返回结果如下：

| `flight_number` | `origin_airport` | `departure_announcement` |
| -- | -- | -- |
| `314` | `SJU` | `Flight No.314 departing from SJU` |

</details>

[了解更多](sql-scalar.md#string-functions)

## STRING_TO_ARRAY {#stringtoarray}

使用指定的分隔符将字符串拆分为子字符串数组。分隔符必须是有效的正则表达式。

* **语法：** `STRING_TO_ARRAY(string, delimiter)`
* **函数类型：** 数组

[了解更多](sql-array-functions.md)

## STRING_TO_MV {#stringtomv}

按 `str2` 指定的分隔符（一个正则表达式）将 `str1` 拆分为多值字符串。

* **语法：** `STRING_TO_MV(str1, str2)`
* **函数类型：** 多值字符串

<details>
<summary>示例</summary>

以下示例按空白字符拆分街道地址：

```sql
SELECT STRING_TO_MV('123 Rose Lane', '\s+') AS mv
```

返回结果如下：

| `mv` |
| -- |
| `["123","Rose","Lane"]` |

</details>

[了解更多](sql-multivalue-string-functions.md)

## STRLEN {#strlen}

[`LENGTH`](#length) 的别名。

* **语法：** `STRLEN(expr)`
* **函数类型：** 标量，字符串 

[了解更多](sql-scalar.md#string-functions)

## STRPOS {#strpos}

返回子字符串在表达式中的位置（从 1 开始的索引）。如果未找到 `substring`，则返回 0。

* **语法：** `STRPOS(expr, substring)`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例返回 `World` 的位置（从 1 开始的索引）。

```sql
SELECT 
  'Hello World!' AS "original_string",
  STRPOS('Hello World!', 'World') AS "index"
```

返回结果如下：

| `original_string` | `index` |
| -- | -- |
| `Hello World!` | `7` |

</details>

[了解更多](sql-scalar.md#string-functions)

## SUBSTR {#substr}

[`SUBSTRING`](#substring) 的别名。

* **语法：** `SUBSTR(expr, index[, length])`
* **函数类型：** 标量，字符串

[了解更多](sql-scalar.md#string-functions)


## SUBSTRING {#substring}

返回表达式从给定索引（从 1 开始）处开始的子字符串。如果省略 `length`，则提取到字符串末尾的所有字符，否则返回长度为 `length` 个字符的子字符串。

* **语法：** `SUBSTRING(expr, index[, length])`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例从字符串表达式 `abcdefghi` 的索引 `4` 处开始提取长度为 `3` 的子字符串

```sql
SELECT 
  'abcdefghi' AS "original_string",
  SUBSTRING('abcdefghi', 4, 3) AS "substring"
```

返回结果如下：

| `original_string` | `substring` |
| -- | -- |
| `abcdefghi` | `def` |

</details>



[了解更多](sql-scalar.md#string-functions)

## SUM {#sum}

计算一组值的总和。

* **语法：** `SUM(expr)`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例计算 `flight-carriers` 中某个航空公司的延误总分钟数：

```sql
SELECT SUM("DepDelayMinutes") AS tot_delay
FROM "flight-carriers"
WHERE "Reporting_Airline" = 'AA'
```

返回结果如下：

| `tot_delay` |
| -- |
| `475735` |

</details>

[了解更多](sql-aggregations.md)

## TAN {#tan}

计算以弧度表示的角的三角正切值。

* **语法：** `TAN(expr)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例计算 `PI/3` 弧度角的正切值。

```sql
SELECT TAN(PI / 3) AS "tangent"
```
返回结果如下：

| `tangent` |  
| -- |
| `1.7320508075688767` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## TANH {#tanh}

计算 `expr` 的双曲正切值。

* **语法：** `TANH(expr)`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例计算 `1` 的双曲正切值。

```sql
SELECT TANH(1) AS "hyperbolic_tangent"
```
返回结果如下：

| `hyperbolic_tangent` |
| -- |
| `0.7615941559557649` |
</details>

[了解更多](sql-scalar.md#numeric-functions)

## TEXTCAT {#textcat}

连接两个字符串表达式。

* **语法：** `TEXTCAT(expr, expr)`
* **函数类型：** 标量，字符串
  
<details>
<summary>示例</summary>

以下示例将 `flight-carriers` 数据源中的 `OriginState` 列与 `, USA` 连接。

```sql
SELECT
  "OriginState" AS "origin_state",
  TEXTCAT("OriginState", ', USA') AS "concatenate_state_with_USA"
FROM "flight-carriers"
LIMIT 1
```

返回结果如下：

| `origin_state` | `concatenate_state_with_USA` |
| -- | -- |
| `PR` | `PR, USA` |

</details>

[了解更多](sql-scalar.md#string-functions)

## THETA_SKETCH_ESTIMATE {#thetasketchestimate}

返回 Theta sketch 的去重计数估计值。`expr` 参数必须返回 Theta sketch。

* **语法：** `THETA_SKETCH_ESTIMATE(expr)`
* **函数类型：** 标量，sketch

<details>
<summary>示例</summary>

以下示例估计 `flight-carriers` 数据源 `Tail_Number` 列中不同机尾号的数量。

```sql
SELECT THETA_SKETCH_ESTIMATE( DS_THETA("Tail_Number") ) AS "estimate"
FROM "flight-carriers"
```

返回结果如下：

| `estimate` |
| -- |
| `4667` |

</details>

[了解更多](sql-scalar.md#sketch-functions)

## THETA_SKETCH_ESTIMATE_WITH_ERROR_BOUNDS {#thetasketchestimatewitherror-bounds}

返回 Theta sketch 的去重计数估计值及误差界限。`expr` 参数必须返回 Theta sketch。使用 `errorBoundsStdDev` 指定误差界限对应的标准差个数。

* **语法：** `THETA_SKETCH_ESTIMATE_WITH_ERROR_BOUNDS(expr, errorBoundsStdDev)`
* **函数类型：** 标量，sketch

<details>
<summary>详细信息</summary>

以下示例估计 `flight-carriers` 数据源 `Tail_Number` 列中不同机尾号的数量，误差界限为正负一个标准差。

```sql
SELECT THETA_SKETCH_ESTIMATE_WITH_ERROR_BOUNDS(DS_THETA("Tail_Number", 4096), 1) AS "estimate_with_error"
FROM "flight-carriers"
```

返回结果如下：

| `estimate_with_error` |
| -- |
| `{"estimate":4691.201541339628,"highBound":4718.4577807143205,"lowBound":4664.093801991001,"numStdDev":1}` |

</details>

[了解更多](sql-scalar.md#sketch-functions)

## THETA_SKETCH_INTERSECT {#thetasketchintersect}

返回 Theta sketch 的交集。每个输入表达式都必须返回 Theta sketch。有关可选参数的说明，请参阅 [DataSketches Theta Sketch 模块](../development/extensions-core/datasketches-theta.md#aggregator)。 

* **语法：** `THETA_SKETCH_INTERSECT([size], expr0, expr1, ...)`
* **函数类型：** 标量，sketch

<details>
<summary>示例</summary>

以下示例估计 `flight-carriers` 数据源中始发地为 CA、TX 和 NY 的航班的不同机尾号交集。

```sql
SELECT
  THETA_SKETCH_ESTIMATE(
    THETA_SKETCH_INTERSECT( 
      DS_THETA("Tail_Number") FILTER(WHERE "OriginState" = 'CA'),
      DS_THETA("Tail_Number") FILTER(WHERE "OriginState" = 'TX'),
      DS_THETA("Tail_Number") FILTER(WHERE "OriginState" = 'NY')
    )
  ) AS "estimate_intersection"
FROM "flight-carriers"
```

返回结果如下：

| `estimate_intersection` |
| -- |
| `1701` |

</details>

[了解更多](sql-scalar.md#sketch-functions)

## THETA_SKETCH_NOT {#thetasketchnot}

返回 Theta sketch 的差集。每个输入表达式都必须返回 Theta sketch。有关可选参数的说明，请参阅 [DataSketches Theta Sketch 模块](../development/extensions-core/datasketches-theta.md#aggregator)。

* **语法：** `THETA_SKETCH_NOT([size], expr0, expr1, ...)`
* **函数类型：** 标量，sketch

<details>
<summary>示例</summary>

以下示例估计 `flight-carriers` 数据源中始发地不是 CA、TX 或 NY 的航班的不同机尾号数量。

```sql
SELECT
  THETA_SKETCH_ESTIMATE(
    THETA_SKETCH_NOT( 
      DS_THETA("Tail_Number"),
      DS_THETA("Tail_Number") FILTER(WHERE "OriginState" = 'CA'),
      DS_THETA("Tail_Number") FILTER(WHERE "OriginState" = 'TX'),
      DS_THETA("Tail_Number") FILTER(WHERE "OriginState" = 'NY')
    )
  ) AS "estimate_not"
FROM "flight-carriers"
```

返回结果如下：

| `estimate_not` |
| -- |
| `145` |

</details>

[了解更多](sql-scalar.md#sketch-functions)

## THETA_SKETCH_UNION {#thetasketchunion}

返回 Theta sketch 的并集。每个输入表达式都必须返回 Theta sketch。有关可选参数的说明，请参阅 [DataSketches Theta Sketch 模块](../development/extensions-core/datasketches-theta.md#aggregator)。

* **语法：**`THETA_SKETCH_UNION([size], expr0, expr1, ...)`
* **函数类型：** 标量，sketch

<details>
<summary>示例</summary>

以下示例估计从 CA、TX 或 NY 出发的航班的不同机尾号数量。

```sql
SELECT
  THETA_SKETCH_ESTIMATE(
    THETA_SKETCH_UNION( 
      DS_THETA("Tail_Number") FILTER(WHERE "OriginState" = 'CA'),
      DS_THETA("Tail_Number") FILTER(WHERE "OriginState" = 'TX'),
      DS_THETA("Tail_Number") FILTER(WHERE "OriginState" = 'NY')
    )
  ) AS "estimate_union"
FROM "flight-carriers"
```
返回结果如下：

| `estimate_union` |
| -- |
| `4522` |

</details>

[了解更多](sql-scalar.md#sketch-functions)

## TIME_CEIL {#time-ceil}

将时间戳向上取整到给定的 ISO 8601 时间周期。可以指定 `origin` 来提供开始取整的参考时间戳。如果提供 `timezone`，它应为时区名称（如 `America/Los_Angeles`）或偏移量（如 `-08:00`）。

* **语法：** `TIME_CEIL(timestamp_expr, period[, origin[, timezone]])`
* **函数类型：** 标量，日期和时间

<details>
<summary>示例</summary>

以下示例以时间戳 `2013-08-01 08:0:00` 为参考，将 `taxi-trips` 数据源中的 `__time` 列向上取整到最接近的第 45 分钟。

```sql
SELECT 
  "__time" AS "original_timestamp",
  TIME_CEIL("__time", 'PT45M', TIMESTAMP '2013-08-01 08:0:00') AS "time_ceiling"
FROM "taxi-trips"
LIMIT 2
```

返回结果如下：

| `original_timestamp` | `time_ceiling` |
| -- | -- |
| `2013-08-01T08:14:37.000Z` | `2013-08-01T08:45:00.000Z` |
| `2013-08-01T09:13:00.000Z` | `2013-08-01T09:30:00.000Z` |
</details>

[了解更多](sql-scalar.md#date-and-time-functions)

## TIME_EXTRACT {#time-extract}

从时间戳中提取 `unit` 的值并以数字形式返回。如果提供 `timezone`，它应为时区名称（如 `America/Los_Angeles`）或偏移量（如 `-08:00`）。

* **语法：** `TIME_EXTRACT(timestamp_expr[, unit[, timezone]])`
* **函数类型：** 标量，日期和时间

<details>
<summary>示例</summary>

以下示例从 `taxi-trips` 数据源的 `__time` 列中提取小时，并将其时区偏移 `-04:00` 小时。

```sql
SELECT 
  "__time" AS "original_timestamp",
  TIME_EXTRACT("__time", 'hour', '-04:00') AS "extract_hour"
FROM "taxi-trips"
LIMIT 2
```

返回结果如下：

| `original_timestamp` | `extract_hour` |
| -- | -- |
| `2013-08-01T08:14:37.000Z` | `4` |
| `2013-08-01T09:13:00.000Z` | `5` |

</details>

[了解更多](sql-scalar.md#date-and-time-functions)

## TIME_FLOOR {#time-floor}

将时间戳向下取整到给定的 ISO 8601 时间周期。可以指定 `origin` 来提供开始取整的参考时间戳。如果提供 `timezone`，它应为时区名称（如 `America/Los_Angeles`）或偏移量（如 `-08:00`）。

* **语法：** `TIME_FLOOR(timestamp_expr, period[, origin[, timezone]])`
* **函数类型：** 标量，日期和时间

<details>
<summary>示例</summary>

以下示例以时间戳 `2013-08-01 08:0:00` 为参考，将 `taxi-trips` 数据源中的 `__time` 列向下取整到最接近的第 45 分钟。

```sql
SELECT 
  "__time" AS "original_timestamp",
  TIME_FLOOR("__time", 'PT45M', TIMESTAMP '2013-08-01 08:0:00') AS "time_floor"
FROM "taxi-trips"
LIMIT 2
```

返回结果如下：

| `original_timestamp` | `time_floor` |
| -- | -- |
| `2013-08-01T08:14:37.000Z` | `2013-08-01T08:00:00.000Z` |
| `2013-08-01T09:13:00.000Z` | `2013-08-01T08:45:00.000Z` |

</details>

[了解更多](sql-scalar.md#date-and-time-functions)

## TIME_FORMAT {#time-format}

按照提供的 [Joda DateTimeFormat 模式](http://www.joda.org/joda-time/apidocs/org/joda/time/format/DateTimeFormat.html)将时间戳格式化为字符串。如果未提供模式，`pattern` 默认为 ISO 8601。如果提供 `timezone`，它应为时区名称（如 `America/Los_Angeles`）或偏移量（如 `-08:00`）。

* **语法：** `TIME_FORMAT(timestamp_expr[, pattern[, timezone]])`
* **函数类型：** 标量，日期和时间

<details>
<summary>示例</summary>

以下示例将 `flight-carriers` 数据源中的 `__time` 列格式化为字符串，并将结果的时区偏移 `-05:00` 小时。

```sql
SELECT
  "__time" AS "original_time",
TIME_FORMAT( "__time", 'dd-MM-YYYY hh:mm aa zzz', '-05:00') AS "string"
FROM "taxi-trips"
LIMIT 1
```

返回结果如下：

| `original_time` | `string` |
| -- | -- |
| `2013-08-01T08:14:37.000Z` | `01-08-2013 03:14 AM -05:00` |

</details>

[了解更多](sql-scalar.md#date-and-time-functions)

## TIME_IN_INTERVAL {#timeininterval}

如果时间戳位于特定时间间隔内，则返回 true。时间间隔必须格式化为包含任意 ISO 8601 时间间隔的字符串字面量。时间间隔的起始时刻包含在内，结束时刻不包含在内。

* **语法：** `TIME_IN_INTERVAL(timestamp_expr, interval)`
* **函数类型：** 标量，日期和时间

<details>
<summary>示例</summary>

以下示例在 `taxi-trips` 数据源 `__time` 列中的时间戳位于从 `2013-08-01T08:00:00` 开始的一小时时间间隔内时返回 true。

```sql
SELECT 
  "__time" AS "original_time",
  TIME_IN_INTERVAL("__time", '2013-08-01T08:00:00/PT1H') AS "in_interval"
FROM "taxi-trips"
LIMIT 2
```

返回结果如下：

| `original_time` | `in_interval` |
| -- | -- |
| `2013-08-01T08:14:37.000Z` | `true` |
| `2013-08-01T09:13:00.000Z` | `false` |

</details>

[了解更多](sql-scalar.md#date-and-time-functions)

## TIME_PARSE {#time-parse}

使用给定的 [Joda DateTimeFormat 模式](http://www.joda.org/joda-time/apidocs/org/joda/time/format/DateTimeFormat.html)将字符串解析为时间戳。如果未提供模式，`pattern` 默认为 ISO 8601。如果字符串无法解析，则返回 NULL。如果提供 `timezone`，它应为时区名称（如 `America/Los_Angeles`）或偏移量（如 `-08:00`）。

* **语法：** `TIME_PARSE(string_expr[, pattern[, timezone]])`
* **函数类型：** 标量，日期和时间

<details>
<summary>示例</summary>

以下示例将 `flight-carriers` 数据源中的 STRING 列 `FlightDate` 解析为有效的时间戳，偏移量为 `-05:00` 小时。

```sql
SELECT
  "FlightDate" AS "original_string",
  TIME_PARSE("FlightDate", 'YYYY-MM-dd', '-05:00') AS "timestamp"
FROM "flight-carriers"
LIMIT 1
```

返回结果如下：

| `original_string` | `timestamp` |
| -- | -- |
| `2005-11-01` | `2005-11-01T05:00:00.000Z` |

</details>

[了解更多](sql-scalar.md#date-and-time-functions)

## TIME_SHIFT {#time-shift}

将时间戳偏移给定数量的时间单位。`period` 参数可以是任意 ISO 8601 周期。`step` 参数可以为负数。如果提供 `timezone`，它应为时区名称（如 `America/Los_Angeles`）或偏移量（如 `-08:00`）。

* **语法：** `TIME_SHIFT(timestamp_expr, period, step[, timezone])`
* **函数类型：** 标量，日期和时间

<details>
<summary>示例</summary>

以下示例将 `taxi-trips` 数据源中的 `__time` 列向前偏移 24 小时。

```sql
SELECT
  "__time" AS "original_timestamp",
  TIME_SHIFT("__time", 'PT1H', -24) AS "shift_back"
FROM "taxi-trips"
LIMIT 1
```

返回结果如下：

| `original_timestamp` | `shift_back` |
| -- | -- |
| `2013-08-01T08:14:37.000Z` | `2013-07-31T08:14:37.000Z` |

</details>

[了解更多](sql-scalar.md#date-and-time-functions)


## TIMESTAMP_TO_MILLIS {#timestamptomillis}

返回给定时间戳自 epoch 以来的毫秒数。

* **语法：** `TIMESTAMP_TO_MILLIS(timestamp_expr)`
* **函数类型：** 标量，日期和时间

<details>
<summary>示例</summary>

以下示例将 `taxi-trips` 数据源中的 `__time` 列转换为自 epoch 以来的毫秒数。

```sql
SELECT 
  "__time" AS "original_time",
  TIMESTAMP_TO_MILLIS("__time") AS "miliseconds"
FROM "taxi-trips"
LIMIT 1
```

返回结果如下：

| `original_time` | `miliseconds` |
| -- | -- |
| `2013-08-01T08:14:37.000Z` | `1375344877000` |

</details>

[了解更多](sql-scalar.md#date-and-time-functions)

## TIMESTAMPADD {#timestampadd}

将 `unit` 时间单位乘以 `count` 后加到 `timestamp` 上。

* **语法：** `TIMESTAMPADD(unit, count, timestamp)`
* **函数类型：** 标量，日期和时间

<details>
<summary>示例</summary>

以下示例为时间戳 `2000-01-01 00:00:00` 加上五个月。

```sql
SELECT
  TIMESTAMP '2000-01-01 00:00:00' AS "original_time",
  TIMESTAMPADD (MONTH, 5, TIMESTAMP '2000-01-01 00:00:00') AS "new_time"
```

返回结果如下：

| `original_time` | `new_time` |
| -- | -- |
| `2000-01-01T00:00:00.000Z` | `2000-06-01T00:00:00.000Z` |

</details>

[了解更多](sql-scalar.md#date-and-time-functions)

## TIMESTAMPDIFF {#timestampdiff}

以给定单位返回两个时间戳之间的差值。

* **语法：** `TIMESTAMPDIFF(unit, timestamp1, timestamp2)`
* **函数类型：** 标量，日期和时间

<details>
<summary>示例</summary>

以下示例用 `taxi-trips` 数据源中的 `dropoff_datetime` 列减去 `__time` 列，以分钟为单位计算出租车行程时长。

```sql
SELECT
  "__time" AS "pickup_time",
  "dropoff_datetime" AS "dropoff_time",
  TIMESTAMPDIFF (MINUTE, "__time", TIME_PARSE("dropoff_datetime")) AS "trip_length"
FROM "taxi-trips"
LIMIT 1
```

返回结果如下： 

| `pickup_time` | `dropoff_time` | `trip_length` |
| -- | -- | -- |
| `2013-08-01T08:14:37.000Z` | `2013-08-01 09:09:06` | `54` |

</details>

[了解更多](sql-scalar.md#date-and-time-functions)

## TO_JSON_STRING {#tojsonstring}

将表达式序列化为 JSON 字符串。

* **语法：** `TO_JSON_STRING(expr)`
* **函数类型：** JSON

<details>
<summary>示例</summary>

以下示例将 `events` 嵌套列中的不同列名写入一个 JSON 字符串：

```sql
SELECT
  TO_JSON_STRING(ARRAY_CONCAT_AGG(DISTINCT JSON_KEYS(event, '$.'))) as json_string
FROM "kttm_nested"
```

返回结果如下：

| `json_string` |
| -- |
| `["error","layer","percentage","saveNumber","type","url","userAgent"]` |

</details>

[了解更多](sql-json-functions.md)


## TRIM {#trim}

去除表达式开头和/或末尾的字符。如果未提供 `chars`，则默认为空格。如果未提供方向参数，则默认为 `BOTH`。

* **语法：** `TRIM([BOTH|LEADING|TRAILING] [chars FROM] expr)`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例去除字符串表达式两端的 `_` 字符。

```sql
SELECT 
  '___abc___' AS "original_string",
  TRIM( BOTH '_' FROM '___abc___') AS "trim_expression"
```

返回结果如下：

| `original_string` | `trim_expression` |
| -- | -- |
| `___abc___` | `abc` |

</details>

[了解更多](sql-scalar.md#string-functions)

## TRUNC {#trunc}

[`TRUNCATE`](#truncate) 的别名。

* **语法：** `TRUNC(expr[, digits])`
* **函数类型：** 标量，数值

[了解更多](sql-scalar.md#numeric-functions)

## TRUNCATE {#truncate}

将数值表达式截断到指定的小数位数。

* **语法：** `TRUNCATE(expr[, digits])`
* **函数类型：** 标量，数值

<details>
<summary>示例</summary>

以下示例对 `taxi-trips` 数据源中的 `pickup_longitude` 列应用 TRUNCATE 函数，保留 1 位小数。

```sql
SELECT
  "pickup_longitude" as "pickup_longitude",
  TRUNCATE("pickup_longitude", 1) as "truncate_pickup_longitude"
FROM "taxi-trips"
WHERE "pickup_longitude" IS NOT NULL
LIMIT 1
```
返回结果如下：

| `pickup_longitude` | `truncate_pickup_longitude` |
| -- | -- |
| `-73.9377670288086` | `-73.9` |

</details>


[了解更多](sql-scalar.md#numeric-functions)

## TRY_PARSE_JSON {#tryparsejson}

将表达式解析为 `COMPLEX<json>` 对象。

该函数在处理 JSON 值时会对其进行反序列化，将字符串化的 JSON 转换为嵌套结构。
如果输入是无效的 JSON 或不是 `VARCHAR`，则返回 `NULL` 值。

在处理无效数据时，可以使用该函数代替 [PARSE_JSON](#parse_json)，以插入 null 值而不是报错。

* **语法：** `TRY_PARSE_JSON(expr)`
* **函数类型：** JSON

<details>
<summary>示例</summary>

以下示例由一个字段字符串创建 `COMPLEX<json>` 对象 `gus`：

```sql
SELECT
  TRY_PARSE_JSON('{"name":"Gus","email":"gus_cat@example.com","type":"Pet"}') as gus
```

返回结果如下：

| `gus` |
| -- |
| `{"name":"Gus","email":"gus_cat@example.com","type":"Pet"}` |


以下示例包含无效数据 `x:x`：

```sql
SELECT
  TRY_PARSE_JSON('{"name":"Gus","email":"gus_cat@example.com","type":"Pet",x:x}') as gus
```

返回结果如下：

| `gus` |
| -- |
| `null` |

</details>

[了解更多](sql-json-functions.md)


## UPPER {#upper}

返回表达式的大写形式。

* **语法：** `UPPER(expr)`
* **函数类型：** 标量，字符串

<details>
<summary>示例</summary>

以下示例将 `flight-carriers` 数据源中的 `OriginCityName` 列转换为大写。

```sql
SELECT 
  "OriginCityName" AS "origin_city",
  UPPER("OriginCityName") AS "uppercase"
FROM "flight-carriers"
LIMIT 1
```

返回结果如下：

| `origin_city` | `uppercase` |
| -- | -- |
| `San Juan, PR` | `SAN JUAN, PR` |

</details>

[了解更多](sql-scalar.md#string-functions)

## VAR_POP {#var-pop}

计算一组值的总体方差。  
需要 [`druid-stats` 扩展](../development/extensions-core/stats.md)。

* **语法：** `VAR_POP(expr)`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例计算 `flight-carriers` 中某个航空公司延误分钟数的总体方差：

```sql
SELECT VAR_POP("DepDelayMinutes") AS varpop_delay
FROM "flight-carriers"
WHERE "Reporting_Airline" = 'AA'
```

返回结果如下：

| `varpop_delay` |
| -- |
| `733.51908` |

</details>

[了解更多](sql-aggregations.md)

## VAR_SAMP {#var-samp}

计算一组值的样本方差。  
需要 [`druid-stats` 扩展](../development/extensions-core/stats.md)。

* **语法：** `VAR_SAMP(expr)`
* **函数类型：** 聚合

<details>
<summary>示例</summary>

以下示例计算 `flight-carriers` 中某个航空公司延误分钟数的样本方差：

```sql
SELECT VAR_SAMP("DepDelayMinutes") AS varsamp_delay
FROM "flight-carriers"
WHERE "Reporting_Airline" = 'AA'
```

返回结果如下：

| `varsamp_delay` |
| -- |
| `733.53286` |

</details>

[了解更多](sql-aggregations.md)

## VARIANCE {#variance}

[`VAR_SAMP`](#var_samp) 的别名。  
需要 [`druid-stats` 扩展](../development/extensions-core/stats.md)。

* **语法：** `VARIANCE(expr)`
* **函数类型：** 聚合

[了解更多](sql-aggregations.md)
