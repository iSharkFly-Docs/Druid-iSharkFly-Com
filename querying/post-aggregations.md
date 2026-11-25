---
title: "后聚合"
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

# 后聚合

:::info
 Apache&circledR; Druid 支持两种查询语言：[Druid SQL](sql.md) 和[原生查询](querying.md)。
 本文介绍的是原生
 查询语言。有关 SQL 中可用函数的信息，请参阅
 [SQL 文档](sql-aggregations.md)。
:::

后聚合（post-aggregation）用于定义对 Apache&circledR; Druid 输出的聚合值进一步执行的处理。如果在查询中使用了后聚合，请确保查询中包含该后聚合器所需的全部聚合器。

Druid 提供了以下几种后聚合器。

### 算术后聚合器 {#arithmetic-post-aggregator}

算术后聚合器按从左到右的顺序，将指定的函数应用于给定的
字段。这些字段可以是聚合器，也可以是其他后聚合器。

| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 `"arithmetic"`。 | 是 |
| `name` | 后聚合的输出名称 | 是 |
| `fn`| 支持的函数有 `+`、`-`、`*`、`/`、`pow` 和 `quotient` | 是 |
| `fields` | 后聚合器规范列表，定义 `fn` 的输入 | 是 |
| `ordering` | 如果未指定排序方式（或指定为 `null`），则使用默认的浮点数排序。`numericFirst` 排序总是先返回有限值，然后是 `NaN`，最后是无穷值。 | 否 |


**注意**：
* 使用 `/` 除法时，如果除数为 `0`，无论被除数是多少，结果总是 `0`。
* `quotient` 除法的行为与常规浮点数除法相同。
* 算术后聚合器始终使用浮点运算。

示例：

```json
{
  "type"  : "arithmetic",
  "name"  : "mult",
  "fn"    : "*",
  "fields": [
    {"type": "fieldAccess", "fieldName":  "someAgg"},
    {"type": "fieldAccess", "fieldName":  "someOtherAgg"}
  ]
}
```

### 字段访问后聚合器 {#field-accessor-post-aggregators}

这类后聚合器返回指定[维度](../querying/dimensionspecs.md)或[聚合器](../querying/aggregations.md)产生的值。

| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 `"fieldAccess"` 或 `"finalizingFieldAccess"`。使用 `"fieldAccess"` 类型返回原始的聚合对象，使用 `"finalizingFieldAccess"` 类型返回最终化后的值，例如基数估计值。 | 是 |
| `name` | 后聚合的输出名称 | 作为独立后聚合定义时必需；如果在其他后聚合器的 `fields` 列表中内联使用，则可以省略 |
| `fieldName` | 要引用的维度或聚合器的输出名称 | 是 |

示例：

```json
{ "type" : "fieldAccess", "name": "someField", "fieldName" : "someAggregator" }
```

或

```json
{ "type" : "finalizingFieldAccess", "name": "someFinalizedField", "fieldName" : "someAggregator" }
```


### 常量后聚合器 {#constant-post-aggregator}

常量后聚合器总是返回指定的值。

| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 `"constant"` | 是 |
| `name` | 后聚合的输出名称 | 是 |
| `value` | 常量值 | 是 |

示例：

```json
{ "type"  : "constant", "name"  : "someConstant", "value" : 1234 }
```


### 表达式后聚合器 {#expression-post-aggregator}
表达式后聚合器使用 Druid [表达式](math-expr.md)定义。

| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 `"expression"` | 是 |
| `name` | 后聚合的输出名称 | 是 |
| `expression` | 要计算的原生 Druid [表达式](math-expr.md)，可以引用任意维度或聚合器的输出名称 | 是 |
| `ordering` | 如果未指定排序方式（或指定为 `null`），则使用“自然”排序。`numericFirst` 排序总是先返回有限值，然后是 `NaN`，最后是无穷值。如果表达式产生数组或复杂类型，请将 `ordering` 指定为 null，并改用 `outputType`，以便使用该类型正确的原生排序。 | 否 |
| `outputType` | 输出类型，可选，可以是任意 Druid 原生类型：`LONG`、`FLOAT`、`DOUBLE`、`STRING`、`ARRAY` 类型（例如 `ARRAY<LONG>`）或 `COMPLEX` 类型（例如 `COMPLEX<json>`）。如果未指定，则根据 `expression` 推断输出类型。如果已指定且 `ordering` 为 null，则使用该类型的原生排序对值进行排序。如果表达式产生数组或复杂类型，则必须为该值指定非 null 值，以确保使用正确的排序。如果 `outputType` 与 `expression` 的实际输出类型不一致，Druid 会尝试将值强制转换为指定类型；如果无法转换，则可能失败。 | 否 |

示例：
```json
{
  "type": "expression",
  "name": "someExpression",
  "expression": "someAgg + someOtherAgg",
  "ordering": null,
  "outputType": "LONG" 
}
```

### 最大值/最小值后聚合器 {#greatest-least-post-aggregators}

`doubleGreatest` 和 `longGreatest` 计算所有字段与 Double.NEGATIVE_INFINITY 中的最大值。
`doubleLeast` 和 `longLeast` 计算所有字段与 Double.POSITIVE_INFINITY 中的最小值。

| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 `"doubleGreatest"`、`"doubleLeast"`、`"longGreatest"` 或 `"longLeast"`。 | 是 |
| `name` | 后聚合的输出名称 | 是 |
| `fields` | 后聚合器规范列表，定义 greatest 或 least 函数的输入 | 是 |

`doubleMax` 聚合器与 `doubleGreatest` 后聚合器的区别在于：`doubleMax` 返回某一列在所有行中的最大值，
而 `doubleGreatest` 返回同一行中多个列的最大值。它们分别类似于
SQL 的 `MAX` 和 `GREATEST` 函数。

示例：

```json
{
  "type"  : "doubleGreatest",
  "name"  : "theGreatest",
  "fields": [
   { "type": "fieldAccess", "fieldName": "someAgg" },
   { "type": "fieldAccess", "fieldName": "someOtherAgg" }
  ]
}
```

### JavaScript 后聚合器 {#javascript-post-aggregator}

将提供的 JavaScript 函数应用于给定的字段。字段按给定顺序作为参数传递给 JavaScript 函数。

| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 `"javascript"` | 是 |
| `name` | 后聚合的输出名称 | 是 |
| `fieldNames` | 输入维度或聚合器输出名称的列表 | 是 |
| `function` | 字符串形式的 JavaScript 函数，以 `fieldNames` 作为参数 | 是 |

示例：
```json
{
  "type": "javascript",
  "name": "someJavascript",
  "fieldNames" : ["someAgg", "someOtherAgg"],
  "function": "function(someAgg, someOtherAgg) { return 100 * Math.abs(someAgg) / someOtherAgg;"
}
```

:::info
 基于 JavaScript 的功能默认处于禁用状态。有关使用 Druid JavaScript 功能的指南（包括如何启用该功能），请参阅 Druid [JavaScript 编程指南](../development/javascript.md)。
:::

### HyperUnique 基数后聚合器 {#hyperunique-cardinality-post-aggregator}

hyperUniqueCardinality 后聚合器用于包装 hyperUnique 对象，使其可以在后聚合中使用。

| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 `"hyperUniqueCardinality"` | 是 |
| `name` | 后聚合的输出名称 | 是 |
| `fieldName` | [`hyperUnique` 聚合器](aggregations.md#cardinality-hyperunique)的输出名称 | 是 |

```json
{
  "type"  : "hyperUniqueCardinality",
  "name": "someCardinality",
  "fieldName"  : "someHyperunique"
}
```

可以在如下示例计算中使用它：

```json
{
  ...
  "aggregations" : [{
    {"type" : "count", "name" : "rows"},
    {"type" : "hyperUnique", "name" : "unique_users", "fieldName" : "uniques"}
  }],
  "postAggregations" : [{
    "type"   : "arithmetic",
    "name"   : "average_users_per_row",
    "fn"     : "/",
    "fields" : [
      { "type" : "hyperUniqueCardinality", "fieldName" : "unique_users" },
      { "type" : "fieldAccess", "name" : "rows", "fieldName" : "rows" }
    ]
  }]
  ...
```

该后聚合器会继承其所引用聚合器的舍入行为。请注意，只有直接引用聚合器时，这种继承
才会生效。例如，如果通过另一个后聚合器间接引用，用户指定的舍入行为就会
丢失，并回退为默认的“不舍入”。

## 用法示例 {#example-usage}

在本示例中，我们使用后聚合器计算一个简单的百分比。假设数据集中有一个名为“total”的指标。

查询 JSON 的格式如下：

```json
{
  ...
  "aggregations" : [
    { "type" : "count", "name" : "rows" },
    { "type" : "doubleSum", "name" : "tot", "fieldName" : "total" }
  ],
  "postAggregations" : [{
    "type"   : "arithmetic",
    "name"   : "average",
    "fn"     : "/",
    "fields" : [
           { "type" : "fieldAccess", "name" : "tot", "fieldName" : "tot" },
           { "type" : "fieldAccess", "name" : "rows", "fieldName" : "rows" }
         ]
  }]
  ...
}
```


```json
{
  ...
  "aggregations" : [
    { "type" : "doubleSum", "name" : "tot", "fieldName" : "total" },
    { "type" : "doubleSum", "name" : "part", "fieldName" : "part" }
  ],
  "postAggregations" : [{
    "type"   : "arithmetic",
    "name"   : "part_percentage",
    "fn"     : "*",
    "fields" : [
       { "type"   : "arithmetic",
         "name"   : "ratio",
         "fn"     : "/",
         "fields" : [
           { "type" : "fieldAccess", "name" : "part", "fieldName" : "part" },
           { "type" : "fieldAccess", "name" : "tot", "fieldName" : "tot" }
         ]
       },
       { "type" : "constant", "name": "const", "value" : 100 }
    ]
  }]
  ...
}
```

也可以使用表达式后聚合器完成同样的计算：
```json
{
  ...
  "aggregations" : [
    { "type" : "doubleSum", "name" : "tot", "fieldName" : "total" },
    { "type" : "doubleSum", "name" : "part", "fieldName" : "part" }
  ],
  "postAggregations" : [{
    "type"       : "expression",
    "name"       : "part_percentage",
    "expression" : "100 * (part / tot)"
  }]
  ...
}
```

