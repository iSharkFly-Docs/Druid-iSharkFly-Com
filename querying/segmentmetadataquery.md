---
title: "SegmentMetadata 查询"
sidebar_label: "SegmentMetadata"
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

# SegmentMetadata 查询

:::info
 Apache&circledR; Druid 支持两种查询语言：[Druid SQL](sql.md) 和[原生查询](querying.md)。
 本文介绍的查询
 类型仅在原生查询语言中可用。不过，Druid SQL 的
 [元数据表](sql-metadata-tables.md)提供了类似的功能。
:::

段元数据查询会返回每个段的以下信息：

* 段中存储的行数
* 段覆盖的时间间隔
* 假设以“扁平格式”（例如 csv 文件）存储时，估算的段总字节数
* 段 ID
* 段是否经过 rollup
* 每一列的详细信息，例如：
  - 类型
  - 基数
  - 最小值/最大值
  - 是否存在 null 值
  - 估算的“扁平格式”字节数


```json
{
  "queryType":"segmentMetadata",
  "dataSource":"sample_datasource",
  "intervals":["2013-01-01/2014-01-01"]
}
```

段元数据查询包含以下几个主要部分：

|属性|描述|是否必需|
|--------|-----------|---------|
|queryType|该字符串应始终为 "segmentMetadata"；Apache&circledR; Druid 首先根据它来确定如何解析查询|是|
|dataSource|定义要查询的数据源的字符串或对象，与关系型数据库中的表非常相似。更多信息请参阅 [DataSource](../querying/datasource.md)。|是|
|intervals|表示 ISO-8601 时间间隔的 JSON 对象，定义了运行查询的时间范围。|否|
|toInclude|表示结果中应包含哪些列的 JSON 对象。默认为 "all"。|否|
|merge|将各个段的元数据结果合并为单个结果|否|
|context|参阅[上下文](../querying/query-context-reference.md)|否|
|analysisTypes|字符串列表，指定应计算并在结果中返回哪些列属性（例如 cardinality、size）。默认为 ["cardinality", "interval", "minmax"]，但可以通过[段元数据查询配置](../configuration/index.md#segmentmetadata-query-config)覆盖。更多详情请参阅 [analysisTypes](#analysistypes) 一节。|否|
|aggregatorMergeStrategy| Druid 跨段合并聚合器时使用的策略。如果为 true 并且启用了 `aggregators` 分析类型，`aggregatorMergeStrategy` 默认为 `strict`。可选值包括 `strict`、`lenient`、`earliest` 和 `latest`。详情请参阅 [`aggregatorMergeStrategy`](#aggregatormergestrategy)。|否|
|lenientAggregatorMerge|已弃用。请改用 `aggregatorMergeStrategy` 属性。如果为 true 并且启用了 `aggregators` 分析类型，Druid 会以宽松方式合并聚合器。|否|

结果的格式如下：

```json
[ {
  "id" : "some_id",
  "intervals" : [ "2013-05-13T00:00:00.000Z/2013-05-14T00:00:00.000Z" ],
  "columns" : {
    "__time" : { "type" : "LONG", "hasMultipleValues" : false, "hasNulls": false, "size" : 407240380, "cardinality" : null, "errorMessage" : null },
    "dim1" : { "type" : "STRING", "hasMultipleValues" : false, "hasNulls": false, "size" : 100000, "cardinality" : 1944, "errorMessage" : null },
    "dim2" : { "type" : "STRING", "hasMultipleValues" : true, "hasNulls": true, "size" : 100000, "cardinality" : 1504, "errorMessage" : null },
    "metric1" : { "type" : "FLOAT", "hasMultipleValues" : false, "hasNulls": false, "size" : 100000, "cardinality" : null, "errorMessage" : null }
  },
  "aggregators" : {
    "metric1" : { "type" : "longSum", "name" : "metric1", "fieldName" : "metric1" }
  },
  "queryGranularity" : {
    "type": "none"
  },
  "size" : 300000,
  "numRows" : 5000000
} ]
```

所有列都包含一个 `typeSignature`，Druid 在内部用它来表示列的类型信息。`typeSignature` 通常与查询或摄取时用于标识 JSON 类型信息的值相同，取值为以下之一：`STRING`、`FLOAT`、`DOUBLE`、`LONG` 或 `COMPLEX<typeName>`，例如 `COMPLEX<hyperUnique>`。

列还有一个旧版的 `type` 名称。对于某些列类型，该值可能与 `typeSignature` 相同（`STRING`、`FLOAT`、`DOUBLE` 或 `LONG`）。对于 `COMPLEX` 列，`type` 只包含底层复杂类型的名称，例如 `hyperUnique`。

新应用应使用 `typeSignature`，而不是 `type`。

如果 `errorMessage` 字段不为 null，则不应信任响应中的其他字段，它们的内容
是未定义的。

只有经过字典编码的列（即类型为 `STRING` 的列）才有基数。其余列（时间戳列和指标列）的基数显示为 `null`。

## intervals {#intervals}

如果未指定时间间隔，查询将使用一个默认时间间隔，该间隔覆盖最新段结束时间之前的一段可配置的时间。

该默认时间段的长度在 Broker 配置中通过以下属性设置：
  druid.query.segmentMetadata.defaultHistory

## toInclude {#toinclude}

toInclude 对象有 3 种类型。

### All {#all}

语法如下：

``` json
"toInclude": { "type": "all"}
```

### None {#none}

语法如下：

``` json
"toInclude": { "type": "none"}
```

### List {#list}

语法如下：

``` json
"toInclude": { "type": "list", "columns": [<string list of column names>]}
```

## analysisTypes {#analysistypes}

这是一个属性列表，决定了返回的列信息的多少，即要对列执行哪些分析。

默认情况下，会使用 "cardinality"、"interval" 和 "minmax" 类型。如果不需要某个属性，将其从列表中省略可以让查询更高效。

默认的分析类型可以在 Broker 配置中通过以下属性设置：
  `druid.query.segmentMetadata.defaultAnalysisTypes`

各类列分析的说明如下：

### cardinality {#cardinality}

* `cardinality` 是字符串列中唯一值的数量。对于其他列类型，该值为 null。

Druid 通过检查字符串列字典的大小来计算基数值。每个段的每一列都有一个字典。
如果 `merge` 关闭（false），则分别报告每个段每一列的基数。如果
`merge` 开启（true），则报告某一列在所有相关段中遇到的最大基数。

### minmax {#minmax}

* 每列估算的最小值/最大值。仅针对字符串列报告。

### size {#size}

* `size` 是假设数据以文本格式存储时估算的总字节数。它*并不是*该列在 Druid 中的实际存储
大小。如果需要段的实际存储字节数，请从其他途径获取。一些提示：

- 要获取整个段的存储字节数，请查看
[`sys.segments` 表](sql-metadata-tables.md#segments-table)中的 `size` 字段。这是可内存映射内容的大小。
- 要获取特定段中特定列的存储字节数，请解压该段并查看归档中的
`meta.smoosh` 文件。第三列与第四列之差即为字节数。
目前没有用于获取该信息的 API。

### interval {#interval}

* 结果中的 `intervals` 包含与所查询段相关联的时间间隔列表。

### timestampSpec {#timestampspec}

* 结果中的 `timestampSpec` 包含段中所存数据的 timestampSpec。如果段的 timestampSpec 未知或无法合并（在启用合并时），该值可能为 null。

### queryGranularity {#querygranularity}

* 结果中的 `queryGranularity` 包含段中所存数据的查询粒度。如果段的查询粒度未知或无法合并（在启用合并时），该值可能为 null。

### aggregators {#aggregators}

* 结果中的 `aggregators` 包含可用于查询指标列的聚合器列表。如果聚合器未知或无法合并（在启用合并时），
该值可能为 null。

* 合并方式可以是 `strict`、`lenient`、`earliest` 或 `latest`。详情请参阅 [`aggregatorMergeStrategy`](#aggregatormergestrategy)。

* 结果的形式是列名到聚合器的映射。

### rollup {#rollup}

* 结果中的 `rollup` 为 true/false/null。
* 启用合并时，如果有些段经过 rollup 而另一些没有，则结果为 null。

### projections {#projections}

* 结果中的 `projections` 包含段中的 projection 列表。
* 如果发现存在冲突的 projection，冲突的 projection 会被排除，没有冲突的则会被包含。

## aggregatorMergeStrategy {#aggregatormergestrategy}

如果某些段包含未知的聚合器，或者两个段对同一列使用了不兼容的聚合器（例如 `longSum` 改成了 `doubleSum`），
就可能出现跨段的聚合器元数据冲突。
Druid 支持以下聚合器合并策略：

- `strict`：如果有任何段包含未知聚合器，或存在任何类型的冲突，合并后的聚合器
  列表为 `null`。
- `lenient`：Druid 会忽略包含未知聚合器的段。聚合器之间发生冲突时，会将
  该列的聚合器设为 null。
- `earliest`：段之间发生冲突时，Druid 会为该列选择最早的段中的
  聚合器。
- `latest`：段之间发生冲突时，Druid 会为该列选择最新的段中的
   聚合器。


## lenientAggregatorMerge（已弃用） {#lenientaggregatormerge-deprecated}

已弃用。请改用 [`aggregatorMergeStrategy`](#aggregatormergestrategy)。
