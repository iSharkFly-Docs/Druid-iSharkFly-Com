---
title: "排序（topN）"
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

# 排序（topN）

:::info
 Apache&circledR; Druid 支持两种查询语言：[Druid SQL](sql.md) 和[原生查询](querying.md)。
 本文档介绍的是原生查询语言。
 关于 SQL 中的排序，请参阅 [SQL 文档](sql.md#order-by)。
:::

在 Apache&circledR; Druid 中，topN 指标规范（metric spec）用于指定 topN 值的排序方式。

## 数值 TopNMetricSpec {#numeric-topnmetricspec}

最简单的指标规范是一个字符串值，指明用于对 topN 结果排序的指标。在 topN 查询中按如下方式使用：

```json
"metric": "<metric_name>"
```

metric 字段也可以是一个 JSON 对象。按数值对维度值排序的语法如下：

```json
"metric": {
    "type": "numeric",
    "metric": "<metric_name>"
}
```

|属性|描述|是否必需|
|--------|-----------|---------|
|type|表示按数值排序|是|
|metric|用于对结果排序的实际指标字段|是|

## 维度 TopNMetricSpec {#dimension-topnmetricspec}

该指标规范按维度值对 TopN 结果排序，使用的排序顺序为[排序顺序](./sorting-orders.md)中介绍的其中一种。

|属性|类型|描述|是否必需|
|--------|----|-----------|---------|
|type|String|表示按维度值排序|是，必须为 'dimension'|
|ordering|String|指定排序顺序。可以是以下值之一："lexicographic"、"alphanumeric"、"numeric"、"strlen"。详情请参阅[排序顺序](./sorting-orders.md)。|否，默认值："lexicographic"|
|previousStop|String|排序的起点。例如，如果 previousStop 的值为 'b'，则 'b' 之前的所有值都会被丢弃。该字段可用于对所有维度值进行分页。|否|

下面的 metricSpec 使用字典序（lexicographic）排序。

```json
"metric": {
    "type": "dimension",
    "ordering": "lexicographic",
    "previousStop": "<previousStop_value>"
}
```

请注意，在早期版本的 Druid 中（当时只支持两种排序顺序），DimensionTopNMetricSpec 所提供的功能由 Lexicographic 和 Alphanumeric 两种独立的规范类型实现。这两种规范类型已被弃用，但仍然可以使用。

## 反转 TopNMetricSpec {#inverted-topnmetricspec}

以相反的顺序对维度值排序，即反转所委托的指标规范的顺序。可用于按升序对值进行排序。

```json
"metric": {
    "type": "inverted",
    "metric": <delegate_top_n_metric_spec>
}
```

|属性|描述|是否必需|
|--------|-----------|---------|
|type|表示反转排序|是|
|metric|被委托的指标规范。|是|
