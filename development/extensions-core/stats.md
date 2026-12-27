---
title: "统计聚合器"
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

# 统计聚合器

这个 Apache&circledR; Druid 扩展包含与统计相关的聚合器，包括方差和标准差等。请确保在扩展加载列表中[加入](../../configuration/extensions.md#loading-extensions) `druid-stats`。

## 方差聚合器 {#variance-aggregator}

该聚合器的算法与 Apache Hive 的相同，描述见 Hive 中的 GenericUDAFVariance。

方差使用 Chan、Golub 和 LeVeque 提出的算法计算，出处为
"Algorithms for computing the sample variance: analysis and recommendations"
The American Statistician, 37 (1983) pp. 242--247.

variance = variance1 + variance2 + n/(m*(m+n)) * pow(((m/n)*t1 - t2),2)

其中：
 - variance 为 sum(x-avg^2)（实际上是方差的 n 倍），在每一步都会更新。
 - n 是 chunk1 中元素的个数
 - m 是 chunk2 中元素的个数
 - t1 是 chunk1 中元素的总和
 - t2 是 chunk2 中元素的总和

J.L. Barlow 已证明该算法在数值上是稳定的，出处为
"Error analysis of a pairwise summation algorithm to compute sample variance"
Numer. Math, 58 (1991) pp. 583--590

:::info
 与所有[聚合器](../../querying/sql-aggregations.md)一样，跨段的运算顺序是不确定的。这意味着，如果该聚合器的输入类型为 "float" 或 "double"，那么多次运行同一查询时，聚合结果可能并不完全相同。

 为获得一致的结果，请将方差四舍五入到固定的小数位数，以便每次查询运行的结果完全相同。
:::

### 方差与标准差 SQL 聚合函数 {#variance-and-standard-deviation-sql-aggregators}

你可以在任何 Druid SQL 查询的 SELECT 子句中使用方差和标准差聚合函数。

|函数|说明|默认值|
|--------|-----|-------|
|`VAR_POP(expr)`|计算 `expr` 的总体方差。|`null`|
|`VAR_SAMP(expr)`|计算 `expr` 的样本方差。|`null`|
|`VARIANCE(expr)`|计算 `expr` 的样本方差。|`null`|
|`STDDEV_POP(expr)`|计算 `expr` 的总体标准差。|`null`|
|`STDDEV_SAMP(expr)`|计算 `expr` 的样本标准差。|`null`|
|`STDDEV(expr)`|计算 `expr` 的样本标准差。|`null`|

### 摄取时预聚合方差 {#pre-aggregating-variance-at-ingestion-time}

要使用此功能，必须在索引时包含 "variance" 聚合器。
摄取聚合器只能作用于数值。如果使用 "variance"，那么缺少该值的输入行将被视为值为 0。

摄取时，用户可以将期望的输入类型指定为 "float"、"double"、"long" 或 "variance" 之一，默认为 "float"。

```json
{
  "type" : "variance",
  "name" : <output_name>,
  "fieldName" : <metric_name>,
  "inputType" : <input_type>,
  "estimator" : <string>
}
```

要查询结果，查询中必须包含输入类型为 "variance" 的 "variance" 聚合器，或者直接包含 "varianceFold" 聚合器。

```json
{
  "type" : "varianceFold",
  "name" : <output_name>,
  "fieldName" : <metric_name>,
  "estimator" : <string>
}
```

|属性                 |描述                   |默认值                           |
|-------------------------|------------------------------|----------------------------------|
|`estimator`|设为 "population" 可获得总体方差 variance_pop，而非默认的样本方差 variance_sample。|null|


### 标准差后聚合器 {#standard-deviation-post-aggregator}

要从方差得到标准差，用户可以使用 "stddev" 后聚合器。

```json
{
  "type": "stddev",
  "name": "<output_name>",
  "fieldName": "<aggregator_name>",
  "estimator": <string>
}
```

## 查询示例 {#query-examples}

### 时间序列查询 {#timeseries-query}

#### Druid SQL {#druid-sql}

```SQL
SELECT 
  DATE_TRUNC('day', __time),
  VARIANCE("index_var") AS index_var
FROM "testing"
WHERE TIME_IN_INTERVAL(__time, '2013-03-01/2016-03-20')
GROUP BY 1
```

#### 原生查询 {#native-query}
```json
{
  "queryType": "timeseries",
  "dataSource": "testing",
  "granularity": "day",
  "aggregations": [
    {
      "type": "variance",
      "name": "index_var",
      "fieldName": "index_var"
    }
  ],
  "intervals": [
    "2016-03-01/2013-03-20"
  ]
}
```

### TopN 查询 {#topn-query}

#### Druid SQL {#druid-sql-1}

```SQL
SELECT
  alias,
  VARIANCE("index") AS index_var
FROM "testing"
WHERE TIME_IN_INTERVAL(__time, '2016-03-06/2016-03-07')
GROUP BY 1
ORDER BY 2
LIMIT 5
```

#### 原生查询 {#native-query-1}

```json
{
  "queryType": "topN",
  "dataSource": "testing",
  "dimensions": ["alias"],
  "threshold": 5,
  "granularity": "all",
  "aggregations": [
    {
      "type": "variance",
      "name": "index_var",
      "fieldName": "index"
    }
  ],
  "postAggregations": [
    {
      "type": "stddev",
      "name": "index_stddev",
      "fieldName": "index_var"
    }
  ],
  "intervals": [
    "2016-03-06/2016-03-07"
  ]
}
```

### GroupBy 查询 {#groupby-query}

#### Druid SQL {#druid-sql-2}

```SQL
SELECT
  alias,
  VARIANCE("index") AS index_var
FROM "testing"
WHERE TIME_IN_INTERVAL(__time, '2016-03-06/2016-03-07')
GROUP BY alias
```

#### 原生查询 {#native-query-2}

```json
{
  "queryType": "groupBy",
  "dataSource": "testing",
  "dimensions": ["alias"],
  "granularity": "all",
  "aggregations": [
    {
      "type": "variance",
      "name": "index_var",
      "fieldName": "index"
    }
  ],
  "postAggregations": [
    {
      "type": "stddev",
      "name": "index_stddev",
      "fieldName": "index_var"
    }
  ],
  "intervals": [
    "2016-03-06/2016-03-07"
  ]
}
```
