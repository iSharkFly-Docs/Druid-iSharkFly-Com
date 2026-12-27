---
title: "DataSketches Tuple Sketch 模块"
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

# DataSketches Tuple Sketch 模块

该模块提供基于 [Apache DataSketches](https://datasketches.apache.org/) 库中 Tuple sketch 的 Apache&circledR; Druid 聚合器。

Tuple sketch 是在 [Theta sketch](datasketches-theta.md) 的基础上，为每个去重键附加一个数值向量。去重键可以像 Theta sketch 一样计数，并进行并集、交集和差集运算。除此之外，你还可以计算与这些键关联的数值的均值、方差以及估计总和。

它是 Theta sketch 的扩展，而不是分位数 sketch。分位数 sketch 用于估计数值流的分布；Tuple sketch 则保留去重键，并为每个键附加一个数值摘要。

例如，你可以将用户 ID 作为键，并为每个用户关联一个生命周期价值（单元素向量）。将 sketch 限定为符合某组参数的用户后，你可以估算这些用户的数量，并计算他们的平均生命周期价值。

Druid 基于 DataSketches 的 `ArrayOfDoublesSketch` 实现该功能：每个去重键关联一个 double 数组。参见 DataSketches 文档中的 [Tuple sketch 概述](https://datasketches.apache.org/docs/Tuple/TupleOverview.html)。

要使用该聚合器，请确保在配置文件中[加载](../../configuration/extensions.md#loading-extensions)该扩展：

```
druid.extensions.loadList=["druid-datasketches"]
```

有关 Druid 支持的其他 sketch 类型，请参阅 [DataSketches 扩展](datasketches-extension.md)。

你还可以在 SQL 中构建和查询 Tuple sketch。参见 [Tuple sketch 聚合函数](../../querying/sql-aggregations.md#tuple-sketch-functions)和 [Tuple sketch 标量函数](../../querying/sql-scalar.md#tuple-sketch-functions)。

## 聚合器 {#aggregator}

```json
{
  "type" : "arrayOfDoublesSketch",
  "name" : <output_name>,
  "fieldName" : <metric_name>,
  "nominalEntries": <number>,
  "metricColumns" : <array of strings>,
  "numberOfValues" : <number>
}
```

|属性|描述|是否必需？|
|--------|-----------|---------|
|`type`|该字符串应始终为 "arrayOfDoublesSketch"|是|
|`name`|表示用于存储 sketch 值的输出列的字符串。|是|
|`fieldName`|输入字段名称的字符串（从原始数据构建时为键列；合并 sketch 时为预先计算的 `arrayOfDoublesSketch` 列）。|是|
|`nominalEntries`|决定 sketch 精度和大小的参数。`nominalEntries` 越大，精度越高，但存储 sketch 所需的空间也越多。必须为 2 的幂。详见 [Theta sketch 精度](https://datasketches.apache.org/docs/Theta/ThetaErrorTable)。|否，默认为 4096|
|`metricColumns`|从原始数据构建 sketch 时，与每个去重键关联的数值输入列数组。如果未提供，则假定 `fieldName` 为 `arrayOfDoublesSketch`。|否，如果未提供，则假定 `fieldName` 为 arrayOfDoublesSketch|
|`numberOfValues`|与每个去重键关联的值的数量。如果同时设置了 `metricColumns`，则该值必须等于 `metricColumns` 的长度。|否，如果提供了 `metricColumns` 则默认为其长度，否则默认为 1|

你可以使用 `arrayOfDoublesSketch` 聚合器来：

- 从原始数据构建 sketch。此时，将 `metricColumns` 设置为与 `fieldName` 中每个键关联的数值列。如果某一行中任一指标列为 null，则跳过该行。如果同一个键被添加了多次，则其关联的 double 值会被累加。
- 合并或摄取预先计算的 `ArrayOfDoubles` sketch。此时，不设置 `metricColumns`，并将 `fieldName` 设置为包含 `numberOfValues` 个 double 的 `ArrayOfDoubles` sketch。从文本列摄取预先计算的 sketch 时，请将其编码为 Base64 字符串。Druid 也接受原始字节数组或 `ArrayOfDoublesSketch` 对象。

如果将该聚合器作为结果列进行查询，Druid 会将其最终化为 DOUBLE 类型的去重计数估计值（`ArrayOfDoublesSketch.getEstimate()`）。该聚合器没有 `shouldFinalize` 参数。若要在最终化之前从 sketch 计算均值、方差、估计总和、集合运算及其他结果，请使用下面的后聚合器。在 SQL 中，`DS_TUPLE_DOUBLES` 不读取 [`sqlFinalizeOuterSketches`](../../querying/sql-query-context.md)；作为结果列时，默认同样会被最终化为去重计数估计值。若要从原生或 SQL 查询中返回 sketch 本身，请将查询上下文参数 [`finalize`](../../querying/query-context-reference.md#finalize) 设置为 `false`。

### 基于原始数据的示例 {#example-on-top-of-raw-data}

构建唯一用户的 Tuple sketch，并为每个用户关联一个生命周期价值。新的 sketch 列名为 `users_ltv`。聚合完成后，可以使用 `arrayOfDoublesSketchToMeans` 等后聚合器，计算保留用户的平均生命周期价值。

```json
{
  "type": "arrayOfDoublesSketch",
  "name": "users_ltv",
  "fieldName": "user_id",
  "nominalEntries": 4096,
  "metricColumns": ["lifetime_value"]
}
```

每个键可以关联多个指标。例如，`metricColumns` 可以是 `["added", "deleted"]`。

### 摄取预先计算的 sketch 列的示例 {#example-ingesting-a-precomputed-sketch-column}

摄取名为 `user_sketches` 的 sketch 列，该列的值为 Base64 编码、数组中包含两个 double 的 sketch，并将其存储在名为 `users_sketch` 的列中。

```json
{
  "type": "arrayOfDoublesSketch",
  "name": "users_sketch",
  "fieldName": "user_sketches",
  "nominalEntries": 4096,
  "numberOfValues": 2
}
```

## 后聚合器 {#post-aggregators}

### 去重键数量的估计值 {#estimate-of-the-number-of-distinct-keys}

从给定的 ArrayOfDoublesSketch 返回去重计数估计值。

```json
{
  "type"  : "arrayOfDoublesSketchToEstimate",
  "name": <output name>,
  "field"  : <post aggregator that refers to an ArrayOfDoublesSketch (fieldAccess or another post aggregator)>
}
```

### 带误差边界的去重键数量估计值 {#estimate-of-the-number-of-distinct-keys-with-error-bounds}

从给定的 ArrayOfDoublesSketch 返回去重计数估计值及误差边界。结果为三个 double 值：去重键数量的估计值、下界和上界。边界以给定的标准差倍数表示（可选，默认为 1）。该值必须为整数 1、2 或 3，分别对应约 68.3%、95.4% 和 99.7% 的置信区间。

```json
{
  "type"  : "arrayOfDoublesSketchToEstimateAndBounds",
  "name": <output name>,
  "field"  : <post aggregator that refers to an ArrayOfDoublesSketch (fieldAccess or another post aggregator)>,
  "numStdDevs": <number from 1 to 3>
}
```

### 保留条目数 {#number-of-retained-entries}

从给定的 ArrayOfDoublesSketch 返回保留条目的数量。

```json
{
  "type"  : "arrayOfDoublesSketchToNumEntries",
  "name": <output name>,
  "field"  : <post aggregator that refers to an ArrayOfDoublesSketch (fieldAccess or another post aggregator)>
}
```

### 每列的均值 {#mean-values-for-each-column}

从给定的 ArrayOfDoublesSketch 返回均值列表，均值根据保留键上的值计算得出。结果为 N 个 double 值，其中 N 是 sketch 中每个键保留的 double 值的数量。

```json
{
  "type"  : "arrayOfDoublesSketchToMeans",
  "name": <output name>,
  "field"  : <post aggregator that refers to an ArrayOfDoublesSketch (fieldAccess or another post aggregator)>
}
```

对于上面的生命周期价值示例，该后聚合器会返回一个只有一个元素的数组，其中包含保留用户的平均生命周期价值：

```json
{
  "type": "arrayOfDoublesSketchToMeans",
  "name": "avg_lifetime_value",
  "field": {
    "type": "fieldAccess",
    "fieldName": "users_ltv"
  }
}
```

### 每列的方差 {#variance-values-for-each-column}

从给定的 ArrayOfDoublesSketch 返回方差列表，方差根据保留键上的值计算得出。结果为 N 个 double 值，其中 N 是 sketch 中每个键保留的 double 值的数量。

```json
{
  "type"  : "arrayOfDoublesSketchToVariances",
  "name": <output name>,
  "field"  : <post aggregator that refers to an ArrayOfDoublesSketch (fieldAccess or another post aggregator)>
}
```

### 从某一列构建分位数 sketch {#quantiles-sketch-from-a-column}

使用可选参数 k（决定分位数 sketch 的精度和大小），从给定 ArrayOfDoublesSketch 的某一列值构建分位数 DoublesSketch。参见 [Quantiles Sketch 模块](datasketches-quantiles.md)。

* 列编号从 1 开始，为可选项（默认为 1）。
* 参数 k 为可选项（默认为 128）。
* 结果为一个分位数 sketch。

```json
{
  "type"  : "arrayOfDoublesSketchToQuantilesSketch",
  "name": <output name>,
  "field"  : <post aggregator that refers to an ArrayOfDoublesSketch (fieldAccess or another post aggregator)>,
  "column" : <number>,
  "k" : <parameter that determines the accuracy and size of the quantiles sketch>
}
```

### 集合运算 {#set-operations}

对给定的一组 sketch 执行指定的集合运算，并返回结果。支持的运算包括：并集、交集和差集（UNION、INTERSECT、NOT）。

必须至少提供两个 `fields`。`nominalEntries` 为可选项，默认为 4096，且必须为 2 的幂。`numberOfValues` 为可选项，默认为 1；请将其设置为输入 sketch 中每个键的 double 值数量。

当同一个键出现在多个 sketch 中时，UNION 和 INTERSECT 会对关联的值求和。NOT（A-not-B，从左到右依次应用）对于保留下来的键，保留第一个 sketch 中的值。

```json
{
  "type"  : "arrayOfDoublesSketchSetOp",
  "name": <output name>,
  "operation": <"UNION"|"INTERSECT"|"NOT">,
  "fields"  : <array of post aggregators to access sketch aggregators or post aggregators to allow arbitrary combination of set operations>,
  "nominalEntries" : <parameter that determines the accuracy and size of the sketch>,
  "numberOfValues" : <number of values associated with each distinct key>
}
```

### Student's t 检验 {#student-s-t-test}

对两个 ArrayOfDoublesSketch 实例执行 Student's t 检验，并返回 p 值列表。必须恰好提供两个 sketch，且两者每个键的 double 值数量必须相同。结果为 N 个 double 值，其中 N 是 sketch 中每个键保留的 double 值的数量。参见 [t 检验文档](https://commons.apache.org/proper/commons-math/javadocs/api-3.6.1/org/apache/commons/math3/stat/inference/TTest.html)。

```json
{
  "type"  : "arrayOfDoublesSketchTTest",
  "name": <output name>,
  "fields"  : <array with two post aggregators to access sketch aggregators or post aggregators referring to an ArrayOfDoublesSketch>
}
```

### Sketch 摘要 {#sketch-summary}

返回给定 ArrayOfDoublesSketch 的可读摘要。该结果为 sketch 的 toString() 方法返回的字符串。这对调试很有用。

```json
{
  "type"  : "arrayOfDoublesSketchToString",
  "name": <output name>,
  "field"  : <post aggregator that refers to an ArrayOfDoublesSketch (fieldAccess or another post aggregator)>
}
```


### 常量 ArrayOfDoublesSketch {#constant-arrayofdoublessketch}

该后聚合器会添加一个 Base64 编码的常量 ArrayOfDoublesSketch 值，以便在其他后聚合器中使用。
```json
{
  "type": "arrayOfDoublesSketchConstant",
  "name": DESTINATION_COLUMN_NAME,
  "value": CONSTANT_SKETCH_VALUE
}
```

### ArrayOfDoublesSketch 的 Base64 输出 {#base64-output-of-arrayofdoublessketch}

该后聚合器将 ArrayOfDoublesSketch 输出为 Base64 编码的字符串。你可以在其他后聚合器（例如 `arrayOfDoublesSketchConstant`）中使用该字符串，也可以将其作为预先计算的 sketch 在之后进行摄取。

```json
{
  "type": "arrayOfDoublesSketchToBase64String",
  "name": DESTINATION_COLUMN_NAME,
  "field": <post aggregator that refers to an ArrayOfDoublesSketch (fieldAccess or another post aggregator)>
}
```

### ArrayOfDoublesSketch 每列的估计指标总和 {#estimated-metrics-values-for-each-column-of-arrayofdoublessketch}

对于给定 ArrayOfDoublesSketch 中的键值对，该后聚合器会估算每个指标在所有键上的总和。估计值为保留键上的值之和除以 sketch 的 theta。当 sketch 未处于估计模式时，theta 为 1，结果等于保留值的精确总和。例如，当 theta 为 1 时，对于以下键值对，该后聚合器返回 `{3.0, 8.0}`：

```
Key_1, {1.0, 3.0}
Key_2, {2.0, 5.0}
```

该后聚合器返回 _N_ 个 double 值，其中 _N_ 是每个键关联的值的数量。

```json
{
  "type": "arrayOfDoublesSketchToMetricsSumEstimate",
  "name": DESTINATION_COLUMN_NAME,
  "field": <post aggregator that refers to an ArrayOfDoublesSketch (fieldAccess or another post aggregator)>
}
```
