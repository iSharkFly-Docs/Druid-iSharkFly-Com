---
title: "TopN 查询"
sidebar_label: "TopN"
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

# TopN 查询

:::info
 Apache&circledR; Druid 支持两种查询语言：[Druid SQL](sql.md) 和[原生查询](querying.md)。
 本文介绍的是原生查询语言中的一种查询
 类型。关于 Druid SQL 何时会使用这种查询类型，请参阅
 [SQL 文档](sql-translation.md#query-types)。
:::

Apache&circledR; Druid TopN 查询会按照某种条件，对给定维度中的值返回一组排好序的结果。从概念上讲，可以把它看作是在单个维度上、带有 [Ordering](../querying/limitspec.md) 规范的近似 [GroupByQuery](../querying/groupbyquery.md)。在这种场景下，TopN 比 GroupBy 快得多，资源效率也高得多。这类查询接收一个 topN 查询对象，并返回一个 JSON 对象数组，其中每个对象表示 topN 查询所请求的一个值。

TopN 之所以是近似的，是因为每个数据进程会对各自的前 K 个结果进行排名，并只将这前 K 个结果返回给 Broker。在 Druid 中，K 默认为 `max(1000, threshold)`。

topN 查询对象如下所示：

```json
{
  "queryType": "topN",
  "dataSource": "sample_data",
  "dimension": "sample_dim",
  "threshold": 5,
  "metric": "count",
  "granularity": "all",
  "filter": {
    "type": "and",
    "fields": [
      {
        "type": "selector",
        "dimension": "dim1",
        "value": "some_value"
      },
      {
        "type": "selector",
        "dimension": "dim2",
        "value": "some_other_val"
      }
    ]
  },
  "aggregations": [
    {
      "type": "longSum",
      "name": "count",
      "fieldName": "count"
    },
    {
      "type": "doubleSum",
      "name": "some_metric",
      "fieldName": "some_metric"
    }
  ],
  "postAggregations": [
    {
      "type": "arithmetic",
      "name": "average",
      "fn": "/",
      "fields": [
        {
          "type": "fieldAccess",
          "name": "some_metric",
          "fieldName": "some_metric"
        },
        {
          "type": "fieldAccess",
          "name": "count",
          "fieldName": "count"
        }
      ]
    }
  ],
  "intervals": [
    "2013-08-31T00:00:00.000/2013-09-03T00:00:00.000"
  ]
}
```

topN 查询由 11 个部分组成。

|属性|描述|是否必需|
|--------|-----------|---------|
|queryType|该字符串应始终为 "topN"；Druid 首先根据它来确定如何解析查询|是|
|dataSource|定义要查询的数据源的字符串或对象，与关系型数据库中的表非常相似。更多信息请参阅 [DataSource](../querying/datasource.md)。|是|
|intervals|表示 ISO-8601 时间间隔的 JSON 对象，定义了运行查询的时间范围。|是|
|granularity|定义对查询结果分桶所用的粒度。参阅[粒度](../querying/granularities.md)|是|
|filter|参阅[过滤器](../querying/filters.md)|否|
|virtualColumns|[虚拟列](./virtual-columns.md)的 JSON 列表。可以将虚拟列作为分组的 `dimension` 引用，也可以作为 `aggregations` 或 `postAggregations` 的输入引用。| 否（默认无）|
|aggregations|参阅[聚合](../querying/aggregations.md)|对于数值型 metricSpec，应指定 aggregations 或 postAggregations；否则为否。|
|postAggregations|参阅[后聚合](../querying/post-aggregations.md)|对于数值型 metricSpec，应指定 aggregations 或 postAggregations；否则为否。|
|dimension|定义要取其 top 值的维度的字符串或 JSON 对象。更多信息请参阅 [DimensionSpecs](../querying/dimensionspecs.md)|是|
|threshold|定义 topN 中 N 的整数（即希望在 top 列表中返回多少个结果）|是|
|metric|指定 top 列表排序所依据的指标的字符串或 JSON 对象。更多信息请参阅 [TopNMetricSpec](../querying/topnmetricspec.md)。|是|
|context|参阅[查询上下文参考](../querying/query-context-reference.md)|否|

请注意，topN 查询同样可以使用 context JSON 对象，并且应与 timeseries 查询一样谨慎使用。
结果的格式如下所示：

```json
[
  {
    "timestamp": "2013-08-31T00:00:00.000Z",
    "result": [
      {
        "dim1": "dim1_val",
        "count": 111,
        "some_metrics": 10669,
        "average": 96.11711711711712
      },
      {
        "dim1": "another_dim1_val",
        "count": 88,
        "some_metrics": 28344,
        "average": 322.09090909090907
      },
      {
        "dim1": "dim1_val3",
        "count": 70,
        "some_metrics": 871,
        "average": 12.442857142857143
      },
      {
        "dim1": "dim1_val4",
        "count": 62,
        "some_metrics": 815,
        "average": 13.14516129032258
      },
      {
        "dim1": "dim1_val5",
        "count": 60,
        "some_metrics": 2787,
        "average": 46.45
      }
    ]
  }
]
```

## 多值维度上的行为 {#behavior-on-multi-value-dimensions}

topN 查询可以按多值维度分组。按多值维度分组时，匹配行中的*所有*值
都会被使用，每个值生成一个分组。因此，查询返回的分组数可能多于
行数。例如，在维度 `tags` 上使用过滤器 `"t1" AND "t3"` 执行 topN，只会匹配 row1，
并生成包含三个分组的结果：`t1`、`t2` 和 `t3`。如果只需要包含与过滤器匹配的值，
可以使用[带过滤的 dimensionSpec](dimensionspecs.md#filtered-dimensionspecs)。这样还能
提升性能。

更多详情请参阅[多值维度](multi-value-dimensions.md)。

## 混叠 {#aliasing}

当前的 TopN 算法是一种近似算法。每个段会返回本地排名前 1000 的结果，再合并以确定全局的 topN。因此，topN 算法在排名和结果上都是近似的。近似结果*仅在维度值超过 1000 个时才会出现*。对于唯一维度值少于 1000 个的维度，topN 的排名和聚合值都可以视为准确的。

可以通过查询上下文中的 `minTopNThreshold` 修改该阈值的默认值 1000，修改对单个查询生效。

如果你希望获取某个高基数、均匀分布的维度的前 100 名，并按某个低基数、均匀分布的维度排序，那么返回的聚合值可能会缺失数据。

换句话说，topN 最适合的场景是：你能够确信总体结果始终稳定地位于前列。例如，如果某个站点 ID 在每天的每个小时里，某个指标都位于前 10 名，那么在跨越多天的 topN 中，它的结果很可能是准确的。但如果某个站点在任意给定小时内都勉强处于前 1000 名，而在整个查询粒度上却位于前 500 名（例如：某个流量非常均匀的站点，与数据周期性很强的站点混杂在同一数据集中），那么 top500 查询可能无法给出该站点的准确排名，其聚合值也可能不准确。

在继续阅读本节之前，请考虑你是否真的需要精确结果。获取精确结果是一个非常消耗资源的过程。对于绝大多数“有用”的数据结果来说，近似 topN 算法提供的精度已经足够。

如果用户希望在唯一值超过 1000 个的维度上获得*精确排名和精确聚合值*的 topN，应发出 groupBy 查询并自行对结果排序。对于高基数维度，这种做法的计算开销非常大。

如果用户可以接受在唯一值超过 1000 个的维度上得到*近似排名*的 topN，但要求*精确的聚合值*，可以发出两个查询：第一个查询获取近似的 topN 维度值，第二个 topN 查询使用维度选择过滤器，只选取第一个查询返回的 topN 结果。

### 第一个查询示例 {#example-first-query}

```json
{
    "aggregations": [
         {
             "fieldName": "L_QUANTITY_longSum",
             "name": "L_QUANTITY_",
             "type": "longSum"
         }
    ],
    "dataSource": "tpch_year",
    "dimension":"l_orderkey",
    "granularity": "all",
    "intervals": [
        "1900-01-09T00:00:00.000Z/2992-01-10T00:00:00.000Z"
    ],
    "metric": "L_QUANTITY_",
    "queryType": "topN",
    "threshold": 2
}
```

### 第二个查询示例 {#example-second-query}

```json
{
    "aggregations": [
         {
             "fieldName": "L_TAX_doubleSum",
             "name": "L_TAX_",
             "type": "doubleSum"
         },
         {
             "fieldName": "L_DISCOUNT_doubleSum",
             "name": "L_DISCOUNT_",
             "type": "doubleSum"
         },
         {
             "fieldName": "L_EXTENDEDPRICE_doubleSum",
             "name": "L_EXTENDEDPRICE_",
             "type": "doubleSum"
         },
         {
             "fieldName": "L_QUANTITY_longSum",
             "name": "L_QUANTITY_",
             "type": "longSum"
         },
         {
             "name": "count",
             "type": "count"
         }
    ],
    "dataSource": "tpch_year",
    "dimension":"l_orderkey",
    "filter": {
        "fields": [
            {
                "dimension": "l_orderkey",
                "type": "selector",
                "value": "103136"
            },
            {
                "dimension": "l_orderkey",
                "type": "selector",
                "value": "1648672"
            }
        ],
        "type": "or"
    },
    "granularity": "all",
    "intervals": [
        "1900-01-09T00:00:00.000Z/2992-01-10T00:00:00.000Z"
    ],
    "metric": "L_QUANTITY_",
    "queryType": "topN",
    "threshold": 2
}
```
