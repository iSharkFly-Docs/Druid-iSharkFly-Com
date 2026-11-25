---
title: "Search 查询"
sidebar_label: "Search"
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

# Search 查询

:::info
 Apache&circledR; Druid 支持两种查询语言：[Druid SQL](sql.md) 和[原生查询](querying.md)。
 本文介绍的查询
 类型仅在原生查询语言中可用。
:::

search 查询返回与搜索规范匹配的维度值。

```json
{
  "queryType": "search",
  "dataSource": "sample_datasource",
  "granularity": "day",
  "searchDimensions": [
    "dim1",
    "dim2"
  ],
  "query": {
    "type": "insensitive_contains",
    "value": "Ke"
  },
  "sort" : {
    "type": "lexicographic"
  },
  "intervals": [
    "2013-01-01T00:00:00.000/2013-01-03T00:00:00.000"
  ]
}
```

search 查询包含以下几个主要部分：

|属性|描述|是否必需|
|--------|-----------|---------|
|queryType|该字符串应始终为 "search"；Apache&circledR; Druid 首先根据它来确定如何解析查询。|是|
|dataSource|定义要查询的数据源的字符串或对象，与关系型数据库中的表非常相似。更多信息请参阅 [DataSource](../querying/datasource.md)。|是|
|granularity|定义查询的粒度。参阅[粒度](../querying/granularities.md)。|否（默认为 `all`）|
|filter|参阅[过滤器](../querying/filters.md)。|否|
|limit| 定义每个 Historical 进程返回的搜索结果的最大数量（解析为 int）。 |否（默认为 1000）|
|intervals|表示 ISO-8601 时间间隔的 JSON 对象，定义了运行查询的时间范围。|是|
|searchDimensions|要执行搜索的维度。如果省略，则在所有维度上执行搜索。|否|
|virtualColumns|可在 `searchDimensions` 中使用的[虚拟列](./virtual-columns.md)的 JSON 列表。| 否（默认无）|
|query|参阅 [SearchQuerySpec](#searchqueryspec)。|是|
|sort|指定搜索结果排序方式的对象。<br/>可选类型有 "lexicographic"（默认排序）、"alphanumeric"、"strlen" 和 "numeric"。<br/>更多详情请参阅[排序顺序](./sorting-orders.md)。|否|
|context|参阅[上下文](../querying/query-context-reference.md)|否|

结果的格式如下：

```json
[
  {
    "timestamp": "2013-01-01T00:00:00.000Z",
    "result": [
      {
        "dimension": "dim1",
        "value": "Ke$ha",
        "count": 3
      },
      {
        "dimension": "dim2",
        "value": "Ke$haForPresident",
        "count": 1
      }
    ]
  },
  {
    "timestamp": "2013-01-02T00:00:00.000Z",
    "result": [
      {
        "dimension": "dim1",
        "value": "SomethingThatContainsKe",
        "count": 1
      },
      {
        "dimension": "dim2",
        "value": "SomethingElseThatContainsKe",
        "count": 2
      }
    ]
  }
]
```

### 实现细节 {#implementation-details}

#### 策略 {#strategies}

search 查询可以使用两种不同的策略执行。默认策略由 Broker 上的
"druid.query.search.searchStrategy" 运行时属性决定，并可以通过查询上下文中的 "searchStrategy" 覆盖。
如果上下文字段和该属性都未设置，则使用 "useIndexes" 策略。

- "useIndexes" 是默认策略。它首先根据搜索维度是否支持位图索引，将其分为两组，
然后分别对支持位图的维度组和其他维度组应用仅索引（index-only）执行计划和基于游标（cursor-based）的执行计划。
仅索引计划只使用索引来处理 search 查询。对于每个维度，
它会读取每个维度值的位图索引，计算搜索谓词，最后检查时间间隔
和过滤器谓词。关于基于游标的执行计划，请参阅 "cursorOnly" 策略。对于高基数的
搜索维度（即搜索维度的大多数值都是唯一的），仅索引计划的性能
较低。

- "cursorOnly" 策略生成基于游标的执行计划。该计划创建一个游标，从
queryableIndexSegment 中读取行，然后计算搜索谓词。如果某些过滤器支持位图索引，游标可以
只读取满足这些过滤器的行，从而节省 I/O 开销。不过，在过滤器选择性较低时，它可能会比较慢。

## 服务器配置 {#server-configuration}

适用以下运行时属性：

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.query.search.searchStrategy`|默认的 search 查询策略。|useIndexes|

## 查询上下文 {#query-context}

适用以下查询上下文参数：

|属性|描述|
|--------|-----------|
|`searchStrategy`|为本次查询覆盖 `druid.query.search.searchStrategy` 的值。|

## SearchQuerySpec {#searchqueryspec}

### `insensitive_contains` {#insensitive-contains}

如果维度值的任何部分包含该搜索查询规范中指定的值（不区分大小写），即视为“匹配”。语法如下：

```json
{
  "type"  : "insensitive_contains",
  "value" : "some_value"
}
```

### `fragment` {#fragment}

如果维度值的任何部分包含该搜索查询规范中指定的所有值（默认不区分大小写），即视为“匹配”。语法如下：

```json
{
  "type" : "fragment",
  "case_sensitive" : false,
  "values" : ["fragment1", "fragment2"]
}
```

### `contains` {#contains}

如果维度值的任何部分包含该搜索查询规范中指定的值，即视为“匹配”。语法如下：

```json
{
  "type"  : "contains",
  "case_sensitive" : true,
  "value" : "some_value"
}
```

### `regex` {#regex}

如果维度值的任何部分包含该搜索查询规范中指定的模式，即视为“匹配”。语法如下：

```json
{
  "type"  : "regex",
  "pattern" : "some_pattern"
}
```
