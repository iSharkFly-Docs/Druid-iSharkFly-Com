---
title: "虚拟列"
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

# 虚拟列

:::info
 Apache&circledR; Druid 支持两种查询语言：[Druid SQL](sql.md) 和[原生查询](querying.md)。
 本文介绍的是原生查询语言。
 关于 SQL 中可用的函数，请参阅
 [SQL 文档](sql-scalar.md)。
:::

虚拟列是在查询期间基于一组列创建的、可查询的列“视图”。

虚拟列可以从多个底层列中取值，但它始终以单个列的形式呈现。

虚拟列可以通过其输出名称被引用，用作[维度](./dimensionspecs.md)，或者作为[过滤器](./filters.md)和[聚合器](./aggregations.md)的输入。

每个 Apache&circledR; Druid 查询都可以接受一个虚拟列列表作为参数。以下是一个 Scan 查询示例：

```
{
 "queryType": "scan",
 "dataSource": "page_data",
 "columns":[],
 "virtualColumns": [
    {
      "type": "expression",
      "name": "fooPage",
      "expression": "concat('foo' + page)",
      "outputType": "STRING"
    },
    {
      "type": "expression",
      "name": "tripleWordCount",
      "expression": "wordCount * 3",
      "outputType": "LONG"
    }
  ],
 "intervals": [
   "2013-01-01/2019-01-02"
 ]
}
```


## 虚拟列类型 {#virtual-column-types}

### 表达式虚拟列 {#expression-virtual-column}

表达式虚拟列使用 Druid 原生的[表达式](math-expr.md)系统，允许在查询时对来自一个或多个列的输入定义转换。

表达式虚拟列的语法如下：

```json
{
  "type": "expression",
  "name": <name of the virtual column>,
  "expression": <row expression>,
  "outputType": <output value type of expression>
}
```

|属性|描述|是否必需|
|--------|-----------|---------|
|type|必须为 `"expression"`，表示这是一个表达式虚拟列。|是|
|name|虚拟列的名称。|是|
|expression|一个[表达式](math-expr.md)，以一行作为输入，为虚拟列输出一个值。|是|
|outputType|表达式的输出会被强制转换为此类型。可以是 LONG、FLOAT、DOUBLE、STRING、ARRAY 类型或 COMPLEX 类型。|否，默认为 FLOAT|

### 嵌套字段虚拟列 {#nested-field-virtual-column}

嵌套字段虚拟列是一种经过优化的虚拟列，可以直接访问 `COMPLEX<json>` 列中的各个路径，包括使用这些路径的索引。

该虚拟列用于 SQL 运算符 `JSON_VALUE`（当 `processFromRaw` 设置为 false 时）或 `JSON_QUERY`（当 `processFromRaw` 为 true 时），
接受以 'JSONPath' 或 'jq' 语法表示的路径字符串，或者已解析的“路径片段”（path part）列表，用于确定要从列中选择什么。

你可以使用以下任意一种等价语法定义嵌套字段虚拟列。这些示例产生的输出值相同，每个示例展示了一种指定如何访问嵌套值的方式：
第一个使用 JSONPath 语法的 `path`，第二个使用 jq 语法的 `path`，第三个使用 `pathParts`。

```json
    {
      "type": "nested-field",
      "columnName": "shipTo",
      "outputName": "v0",
      "expectedType": "STRING",
      "path": "$.phoneNumbers[1].number"
    }
```

```json
    {
      "type": "nested-field",
      "columnName": "shipTo",
      "outputName": "v1",
      "expectedType": "STRING",
      "path": ".phoneNumbers[1].number",
      "useJqSyntax": true
    }
```

```json
    {
      "type": "nested-field",
      "columnName": "shipTo",
      "outputName": "v2",
      "expectedType": "STRING",
      "pathParts": [
        {
          "type": "field",
          "field": "phoneNumbers"
        },
        {
          "type": "arrayElement",
          "index": 1
        },
        {
          "type": "field",
          "field": "number"
        }
      ]
    }
```

|属性|描述|是否必需|
|--------|-----------|---------|
|type|必须为 `"nested-field"`，表示这是一个嵌套字段虚拟列。|是|
|columnName|`COMPLEX<json>` 输入列的名称。|是|
|outputName|虚拟列的名称。|是|
|expectedType|该列的 Druid 原生输出类型。如果与底层数据不匹配，Druid 会将输出强制转换为此类型。可以是 `STRING`、`LONG`、`FLOAT`、`DOUBLE` 或 `COMPLEX<json>`。目前尚不支持提取 `ARRAY` 类型。|否，默认为 `STRING`|
|pathParts|用于定位嵌套值的已解析路径片段。`path` 会在内部被转换为 `pathParts`。必须设置 `path` 或 `pathParts` 之一|如果定义了 `path`，则为否|
|processFromRaw|如果设置为 true，虚拟列会处理“原始”JSON 数据来提取值，而不是使用经过优化的“字面量”值选择器。该选项允许以 `COMPLEX<json>` 的形式提取非字面量值（例如嵌套的 JSON 对象或数组），但代价是性能会慢很多。|否，默认为 false|
|path|'JSONPath'（或 'jq'）语法的路径。必须设置 `path` 或 `pathParts` 之一。 |如果定义了 `pathParts`，则为否|
|useJqSyntax|如果为 true，则使用 'jq' 语法而不是 'JSONPath' 语法解析 `path`。|否，默认为 false|

#### 嵌套路径片段 {#nested-path-part}

将 `pathParts` 指定为一个对象数组，每个对象描述要遍历的路径中的一个组成部分。每个对象可以使用以下属性：

|属性|描述|是否必需|
|--------|-----------|---------|
|type|必须为 'field' 或 'arrayElement'。访问嵌套结构中的特定字段时使用 `field`；访问数组中特定的整数位置（从 0 开始）时使用 `arrayElement`。|是|
|field|`type` 为 'field' 的路径片段中的字段名称|如果 `type` 为 'field'，则为是|
|index|`type` 为 `arrayElement` 时的数组元素索引|如果 `type` 为 'arrayElement'，则为是|

关于摄取和存储嵌套数据的更多信息，参见[嵌套列](./nested-columns.md)。

### 列表过滤虚拟列 {#list-filtered-virtual-column}

该虚拟列提供了另一种方式，将[“列表过滤”维度规范](./dimensionspecs.md#filtered-dimensionspecs)作为虚拟列使用。它对底层列值索引的访问经过优化，在某些情况下可以带来小幅的性能提升。

```json
    {
      "type": "mv-filtered",
      "name": "filteredDim3",
      "delegate": "dim3",
      "values": ["hello", "world"],
      "isAllowList": true
    }
```

|属性|描述|是否必需|
|--------|-----------|---------|
|type|必须为 `"mv-filtered"`，表示这是一个列表过滤虚拟列。|是|
|name|虚拟列的输出名称|是|
|delegate|要过滤的多值 STRING 输入列的名称|是|
|values|要允许或拒绝的 STRING 值集合|是|
|isAllowList|如果为 true，虚拟列的输出将限制在 `values` 指定的集合内；否则输出*除*指定值之外的所有值。|否，默认为 true|
