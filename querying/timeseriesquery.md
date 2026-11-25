---
title: "Timeseries 查询"
sidebar_label: "Timeseries"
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

# Timeseries 查询

:::info
 Apache&circledR; Druid 支持两种查询语言：[Druid SQL](sql.md) 和[原生查询](querying.md)。
 本文介绍的是原生查询语言中的一种查询
 类型。关于 Druid SQL 何时会使用这种查询类型，请参阅
 [SQL 文档](sql-translation.md#query-types)。
:::

这类查询接收一个 timeseries 查询对象，并返回一个 JSON 对象数组，其中每个对象表示 timeseries 查询所请求的一个值。

timeseries 查询对象示例如下：

```json
{
  "queryType": "timeseries",
  "dataSource": "sample_datasource",
  "granularity": "day",
  "descending": "true",
  "filter": {
    "type": "and",
    "fields": [
      { "type": "selector", "dimension": "sample_dimension1", "value": "sample_value1" },
      { "type": "or",
        "fields": [
          { "type": "selector", "dimension": "sample_dimension2", "value": "sample_value2" },
          { "type": "selector", "dimension": "sample_dimension3", "value": "sample_value3" }
        ]
      }
    ]
  },
  "aggregations": [
    { "type": "longSum", "name": "sample_name1", "fieldName": "sample_fieldName1" },
    { "type": "doubleSum", "name": "sample_name2", "fieldName": "sample_fieldName2" }
  ],
  "postAggregations": [
    { "type": "arithmetic",
      "name": "sample_divide",
      "fn": "/",
      "fields": [
        { "type": "fieldAccess", "name": "postAgg__sample_name1", "fieldName": "sample_name1" },
        { "type": "fieldAccess", "name": "postAgg__sample_name2", "fieldName": "sample_name2" }
      ]
    }
  ],
  "intervals": [ "2012-01-01T00:00:00.000/2012-01-03T00:00:00.000" ]
}
```

timeseries 查询包含 7 个主要部分：

|属性|描述|是否必需|
|--------|-----------|---------|
|queryType|该字符串应始终为 "timeseries"；Apache&circledR; Druid 首先根据它来确定如何解析查询|是|
|dataSource|定义要查询的数据源的字符串或对象，与关系型数据库中的表非常相似。更多信息请参阅 [DataSource](../querying/datasource.md)。|是|
|descending|是否按降序返回结果。默认为 `false`（升序）。|否|
|intervals|表示 ISO-8601 时间间隔的 JSON 对象，定义了运行查询的时间范围。|是|
|granularity|定义对查询结果分桶所用的粒度。参阅[粒度](../querying/granularities.md)|是|
|filter|参阅[过滤器](../querying/filters.md)|否|
|virtualColumns|[虚拟列](./virtual-columns.md)的 JSON 列表。可以在 `aggregations` 或 `postAggregations` 中引用这些虚拟列。| 否（默认无）|
|aggregations|参阅[聚合](../querying/aggregations.md)|否|
|postAggregations|参阅[后聚合](../querying/post-aggregations.md)|否|
|limit|限制结果数量的整数。默认不限制。|否|
|context|可用于修改查询行为，包括[总计](#grand-totals)和[空桶值](#empty-bucket-values)。适用于所有查询类型的参数，另请参阅[查询上下文参考](../querying/query-context-reference.md)。|否|

综合起来，上面的查询会从 "sample\_datasource" 表中返回 2 个数据点，2012-01-01 到 2012-01-03 之间的每一天各一个。对于满足过滤条件的数据，每个数据点包含 sample\_fieldName1 的（long）总和、sample\_fieldName2 的（double）总和，以及 sample\_fieldName1 除以 sample\_fieldName2 的（double）结果。输出如下所示：

```json
[
  {
    "timestamp": "2012-01-01T00:00:00.000Z",
    "result": { "sample_name1": <some_value>, "sample_name2": <some_value>, "sample_divide": <some_value> }
  },
  {
    "timestamp": "2012-01-02T00:00:00.000Z",
    "result": { "sample_name1": <some_value>, "sample_name2": <some_value>, "sample_divide": <some_value> }
  }
]
```

## 总计 {#grand-totals}

Druid 可以在 timeseries 结果集的最后额外添加一行“总计”（grand totals）。要启用该功能，请在查询上下文中添加
`"grandTotal" : true`。例如：

```json
{
  "queryType": "timeseries",
  "dataSource": "sample_datasource",
  "intervals": [ "2012-01-01T00:00:00.000/2012-01-03T00:00:00.000" ],
  "granularity": "day",
  "aggregations": [
    { "type": "longSum", "name": "sample_name1", "fieldName": "sample_fieldName1" },
    { "type": "doubleSum", "name": "sample_name2", "fieldName": "sample_fieldName2" }
  ],
  "context": {
    "grandTotal": true
  }
}
```

总计行会作为结果数组的最后一行出现，并且没有时间戳。即使查询以 "descending" 模式运行，它也仍然是
最后一行。总计行中的后聚合会基于总计的聚合值
计算。

## 空桶值 {#empty-bucket-values}

默认情况下，Druid 会使用[聚合函数](./sql-aggregations.md)的默认值，填充 timeseries 查询结果中位于中间的空时间桶。
例如，如果针对时间间隔 2012-01-01/2012-01-04 发出一个使用 SUM 聚合器、粒度为 "day" 的
timeseries 查询，而 2012-01-02 没有数据，Druid 会返回：

```json
[
  {
    "timestamp": "2012-01-01T00:00:00.000Z",
    "result": { "sample_name1": <some_value> }
  },
  {
   "timestamp": "2012-01-02T00:00:00.000Z",
   "result": { "sample_name1": NULL }
  },
  {
    "timestamp": "2012-01-03T00:00:00.000Z",
    "result": { "sample_name1": <some_value> }
  }
]
```

完全位于数据时间范围之外的时间桶不会用默认值填充。

可以使用上下文标志 `skipEmptyBuckets` 禁用所有空桶填充。
在这种模式下，Druid 会从结果中省略 2012-01-02 这个数据点。
例如：

```json
{
  "queryType": "timeseries",
  "dataSource": "sample_datasource",
  "granularity": "day",
  "aggregations": [
    { "type": "longSum", "name": "sample_name1", "fieldName": "sample_fieldName1" }
  ],
  "intervals": [ "2012-01-01T00:00:00.000/2012-01-04T00:00:00.000" ],
  "context" : {
    "skipEmptyBuckets": "true"
  }
}
```
