---
title: "聚合"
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

# 聚合

:::info
Apache&circledR; Druid 支持两种查询语言：[Druid SQL](sql.md) 和[原生查询](querying.md)。
本文介绍的是原生
查询语言。有关 SQL 中可用聚合器的信息，请参阅
[SQL 文档](sql-aggregations.md)。
:::

聚合可以用于：
-  在摄取期间的摄取规范中使用，在数据进入 Apache&circledR; Druid 之前对其进行汇总。
-  在查询时使用，对结果数据进行汇总。

以下各节列出了可用的聚合函数。除非另有说明，聚合在摄取时和查询时都可以使用。

## 精确聚合 {#exact-aggregations}

### Count 聚合器 {#count-aggregator}

`count` 计算与过滤器匹配的 Druid 行数。

| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 "count"。 | 是 |
| `name` | 聚合器的输出名称 | 是 |

示例：
```json
{ "type" : "count", "name" : "count" }
```

`count` 聚合器统计的是 Druid 行数，它并不总能反映摄取的原始事件数量。
这是因为 Druid 可以配置为在摄取时对数据进行 rollup。要
统计摄取的数据行数，请在摄取时使用 `count` 聚合器，并在查询时使用 `longSum`
聚合器。

### Sum 聚合器 {#sum-aggregators}

| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 "longSum"、"doubleSum" 或 "floatSum"。 | 是 |
| `name` | 求和结果的输出名称。 | 是 |
| `fieldName` | 要求和的输入列名称。 | 否。必须指定 `fieldName` 或 `expression`。 |
| `expression` | 可以指定一个内联[表达式](./math-expr.md)来代替 `fieldName`。 | 否。必须指定 `fieldName` 或 `expression`。 |

#### `longSum` 聚合器 {#longsum-aggregator}

以 64 位有符号整数计算值的总和。

示例：
```json
{ "type" : "longSum", "name" : "sumLong", "fieldName" : "aLong" }
```

#### `doubleSum` 聚合器 {#doublesum-aggregator}

以 64 位浮点数计算并存储值的总和。与 `longSum` 类似。

示例：
```json
{ "type" : "doubleSum", "name" : "sumDouble", "fieldName" : "aDouble" }
```

#### `floatSum` 聚合器 {#floatsum-aggregator}

以 32 位浮点数计算并存储值的总和。与 `longSum` 和 `doubleSum` 类似。

示例：
```json
{ "type" : "floatSum", "name" : "sumFloat", "fieldName" : "aFloat" }
```

### Min 和 max 聚合器 {#min-and-max-aggregators}

| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 "doubleMin"、"doubleMax"、"floatMin"、"floatMax"、"longMin" 或 "longMax"。 | 是 |
| `name` | 最小值或最大值的输出名称。 | 是 |
| `fieldName` | 要计算最小值或最大值的输入列名称。 | 否。必须指定 `fieldName` 或 `expression`。 |
| `expression` | 可以指定一个内联[表达式](./math-expr.md)来代替 `fieldName`。 | 否。必须指定 `fieldName` 或 `expression`。 |

#### `doubleMin` 聚合器 {#doublemin-aggregator}

`doubleMin` 计算所有输入值与 null 中的最小值。

示例：
```json
{ "type" : "doubleMin", "name" : "maxDouble", "fieldName" : "aDouble" }
```

#### `doubleMax` 聚合器 {#doublemax-aggregator}

`doubleMax` 计算所有输入值与 null 中的最大值。

示例：
```json
{ "type" : "doubleMax", "name" : "minDouble", "fieldName" : "aDouble" }
```

#### `floatMin` 聚合器 {#floatmin-aggregator}

`floatMin` 计算所有输入值与 null 中的最小值。

示例：
```json
{ "type" : "floatMin", "name" : "minFloat", "fieldName" : "aFloat" }
```

#### `floatMax` 聚合器 {#floatmax-aggregator}

`floatMax` 计算所有输入值与 null 中的最大值。

示例：
```json
{ "type" : "floatMax", "name" : "maxFloat", "fieldName" : "aFloat" }
```

#### `longMin` 聚合器 {#longmin-aggregator}

`longMin` 计算所有输入值与 null 中的最小值。

示例：
```json
{ "type" : "longMin", "name" : "minLong", "fieldName" : "aLong" }
```

#### `longMax` 聚合器 {#longmax-aggregator}

`longMax` 计算所有指标值与 null 中的最大值。

示例：
```json
{ "type" : "longMax", "name" : "maxLong", "fieldName" : "aLong" }
```

### `doubleMean` 聚合器 {#doublemean-aggregator}

计算列值的算术平均值，并以 64 位浮点数返回。

| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 "doubleMean"。 | 是 |
| `name` | 平均值的输出名称。 | 是 |
| `fieldName` | 要计算算术平均值的输入列名称。 | 是 |

示例：
```json
{ "type" : "doubleMean", "name" : "aMean", "fieldName" : "aDouble" }
```

`doubleMean` 只能在查询时使用，不能用于索引。如需在摄取时进行平均值聚合，请参阅 DataSketches 扩展中的 [Quantiles 聚合器](../development/extensions-core/datasketches-quantiles.md#aggregator)。


### First 和 last 聚合器 {#first-and-last-aggregators}

first 和 last 聚合器分别确定与时间列最早值和最晚值相对应的指标值。

如果对启用 rollup 创建的段使用 first 或 last 聚合器进行查询，返回的是 rollup 后的值，而不是原始
摄取数据中的第一个或最后一个值。这种情况下会忽略 `timeColumn`，聚合将使用创建段时所存储的
时间列原始值。

#### 数值型 first 和 last 聚合器 {#numeric-first-and-last-aggregators}

| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 "doubleFirst"、"doubleLast"、"floatFirst"、"floatLast"、"longFirst"、"longLast"。 | 是 |
| `name` | 第一个值或最后一个值的输出名称。 | 是 |
| `fieldName` | 要计算第一个值或最后一个值的输入列名称。 | 是 |
| `timeColumn` | 用作时间值的输入列名称，必须是 LONG 类型的列。 | 否。默认为 `__time`。 |

##### `doubleFirst` 聚合器 {#doublefirst-aggregator}

`doubleFirst` 计算时间列取最小值时对应的输入值；如果不存在任何行，则在默认模式下返回 0，在 SQL 兼容模式下返回 `null`。

示例：
```json
{
  "type" : "doubleFirst",
  "name" : "firstDouble",
  "fieldName" : "aDouble"
}
```

##### `doubleLast` 聚合器 {#doublelast-aggregator}

`doubleLast` 计算时间列取最大值时对应的输入值；如果不存在任何行，则在默认模式下返回 0，在 SQL 兼容模式下返回 `null`。

示例：
```json
{
  "type" : "doubleLast",
  "name" : "lastDouble",
  "fieldName" : "aDouble",
  "timeColumn" : "longTime"
}
```

##### `floatFirst` 聚合器 {#floatfirst-aggregator}

`floatFirst` 计算时间列取最小值时对应的输入值；如果不存在任何行，则在默认模式下返回 0，在 SQL 兼容模式下返回 `null`。

示例：
```json
{
  "type" : "floatFirst",
  "name" : "firstFloat",
  "fieldName" : "aFloat"
}
```

##### `floatLast` 聚合器 {#floatlast-aggregator}

`floatLast` 计算时间列取最大值时对应的指标值；如果不存在任何行，则在默认模式下返回 0，在 SQL 兼容模式下返回 `null`。

示例：
```json
{
  "type" : "floatLast",
  "name" : "lastFloat",
  "fieldName" : "aFloat"
}
```

##### `longFirst` 聚合器 {#longfirst-aggregator}

`longFirst` 计算时间列取最小值时对应的指标值；如果不存在任何行，则在默认模式下返回 0，在 SQL 兼容模式下返回 `null`。

示例：
```json
{
  "type" : "longFirst",
  "name" : "firstLong",
  "fieldName" : "aLong"
}
```

##### `longLast` 聚合器 {#longlast-aggregator}

`longLast` 计算时间列取最大值时对应的指标值；如果不存在任何行，则在默认模式下返回 0，在 SQL 兼容模式下返回 `null`。

示例：
```json
{
  "type" : "longLast",
  "name" : "lastLong",
  "fieldName" : "aLong",
  "timeColumn" : "longTime"
}
```

#### 字符串 first 和 last 聚合器 {#string-first-and-last-aggregators}

| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 "stringFirst"、"stringLast"。 | 是 |
| `name` | 第一个值或最后一个值的输出名称。 | 是 |
| `fieldName` | 要计算第一个值或最后一个值的输入列名称。 | 是 |
| `timeColumn` | 用作时间值的输入列名称，必须是 LONG 类型的列。 | 否。默认为 `__time`。 |
| `maxStringBytes` | 计算每个分组的第一个值或最后一个值时，所累积字符串值的最大大小。超过该长度的值会被截断。 | 否。默认为 1024。 |


#### `stringFirst` 聚合器 {#stringfirst-aggregator}

`stringFirst` 计算时间列取最小值时对应的指标值；如果不存在任何行，则返回 `null`。

示例：
```json
{
  "type" : "stringFirst",
  "name" : "firstString",
  "fieldName" : "aString",
  "maxStringBytes" : 2048,
  "timeColumn" : "longTime"
}
```

#### `stringLast` 聚合器 {#stringlast-aggregator}

`stringLast` 计算时间列取最大值时对应的指标值；如果不存在任何行，则返回 `null`。

示例：
```json
{
  "type" : "stringLast",
  "name" : "lastString",
  "fieldName" : "aString"
}
```

### ANY 聚合器 {#any-aggregators}

（Double/Float/Long/String）ANY 聚合器不能在摄取规范中使用，只能在查询中指定。

返回任意一个值（包括 null）。该聚合器直接返回遇到的第一个值（包括 null），从而简化计算并优化性能。

#### 数值型 any 聚合器 {#numeric-any-aggregators}
| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 "doubleAny"、"floatAny" 或 "longAny"。 | 是 |
| `name` | 值的输出名称。 | 是 |
| `fieldName` | 要计算值的输入列名称。 | 是 |

##### `doubleAny` 聚合器 {#doubleany-aggregator}

`doubleAny` 返回任意一个 double 类型的指标值。

示例：
```json
{
  "type" : "doubleAny",
  "name" : "anyDouble",
  "fieldName" : "aDouble"
}
```

##### `floatAny` 聚合器 {#floatany-aggregator}

`floatAny` 返回任意一个 float 类型的指标值。

示例：
```json
{
  "type" : "floatAny",
  "name" : "anyFloat",
  "fieldName" : "aFloat"
}
```

##### `longAny` 聚合器 {#longany-aggregator}

`longAny` 返回任意一个 long 类型的指标值。

示例：
```json
{
  "type" : "longAny",
  "name" : "anyLong",
  "fieldName" : "aLong"
}
```

#### `stringAny` 聚合器 {#stringany-aggregator}

`stringAny` 返回输入中存在的任意一个字符串值。

| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 "stringAny"。 | 是 |
| `name` | 值的输出名称。 | 是 |
| `fieldName` | 要计算值的输入列名称。 | 是 |
| `maxStringBytes` | 计算每个分组的第一个值或最后一个值时，所累积字符串值的最大大小。超过该长度的值会被截断。 | 否。默认为 1024。 |
| `aggregateMultipleValues` | `aggregateMultipleValues` 是一个可选的布尔标志，用于控制对[多值维度](./multi-value-dimensions.md)的聚合行为。`aggregateMultipleValues` 默认为 true，对于多值维度会返回字符串化的数组。如果设置为 false，函数将改为返回第一个值。 | 否。默认为 true。 |

示例：
```json
{
  "type" : "stringAny",
  "name" : "anyString",
  "fieldName" : "aString",
  "maxStringBytes" : 2048
}
```

<a name="approx"></a>

## 近似聚合 {#approximate-aggregations}

### 去重计数 {#count-distinct}

#### Apache DataSketches Theta Sketch {#apache-datasketches-theta-sketch}

[DataSketches Theta Sketch](../development/extensions-core/datasketches-theta.md) 扩展提供的聚合器使用 [Apache DataSketches](https://datasketches.apache.org/) 库中的 Theta sketch 给出去重计数的估计值，并支持集合并集、交集和差集后聚合器。

#### Apache DataSketches HLL Sketch {#apache-datasketches-hll-sketch}

[DataSketches HLL Sketch](../development/extensions-core/datasketches-hll.md) 扩展提供的聚合器使用 HyperLogLog 算法给出去重计数的估计值。

与 Theta sketch 相比，HLL sketch 不支持集合运算，更新和合并速度也略慢，但所需的空间要小得多。

#### Cardinality、hyperUnique {#cardinality-hyperunique}

:::info
对于新的使用场景，我们建议改为评估 [DataSketches Theta Sketch](../development/extensions-core/datasketches-theta.md) 或 [DataSketches HLL Sketch](../development/extensions-core/datasketches-hll.md)。
与经典的 Druid `cardinality` 和 `hyperUnique` 聚合器相比，DataSketches 聚合器通常更灵活，准确度也更高。
:::

[Cardinality 和 HyperUnique](../querying/hll-old.md) 聚合器是 Druid 默认提供的较早的聚合器实现，它们同样使用 HyperLogLog 算法给出去重计数的估计值。上文介绍的较新的 DataSketches Theta 和 HLL 扩展聚合器在准确度和性能方面都更胜一筹，建议改用它们。

DataSketches 团队发布了一份 Druid 原有 HLL 算法与 DataSketches HLL 算法之间的[对比研究](https://datasketches.apache.org/docs/HLL/HllSketchVsDruidHyperLogLogCollector.html)。基于 DataSketches 实现所展现出的优势，我们建议优先使用它们，而不是 Druid 原有的基于 HLL 的聚合器。
不过，为了保证向后兼容，我们会继续支持这些经典聚合器。

请注意，`hyperUnique` 聚合器与 Datasketches HLL sketch 或 Theta sketch 互不兼容。

##### 多列处理 {#multi-column-handling}

请注意，DataSketches Theta 和 HLL 聚合器目前只支持单列输入。如果你以前对多列输入使用 Cardinality 聚合器，可以按如下方式使用 Theta 或 HLL sketch 实现等效操作：

* 多列 `byValue` Cardinality 可以替换为对各输入列分别计算的 Theta sketch 的并集。
* 多列 `byRow` Cardinality 可以替换为对单个[虚拟列](../querying/virtual-columns.md)计算的 Theta 或 HLL sketch，该虚拟列将各输入列组合在一起。

### 直方图和分位数 {#histograms-and-quantiles}

#### DataSketches Quantiles Sketch {#datasketches-quantiles-sketch}

[DataSketches Quantiles Sketch](../development/extensions-core/datasketches-quantiles.md) 扩展提供的聚合器使用 [datasketches](https://datasketches.apache.org/) 库中的数值分位数 DoublesSketch，提供分位数估计和直方图近似。

对于分位数/直方图的使用场景，我们通常推荐使用该聚合器，因为它提供了形式化的误差界限，且准确度与数据分布无关。

#### Moments Sketch（实验性） {#moments-sketch-experimental}

[Moments Sketch](../development/extensions-contrib/momentsketch-quantiles.md) 扩展提供的聚合器是一个实验性聚合器，它使用 [Moments Sketch](https://github.com/stanford-futuredata/momentsketch) 提供分位数估计。

Moments Sketch 聚合器作为实验性选项提供。它针对合并速度进行了优化，与 DataSketches 分位数聚合器相比，聚合性能可能更高。不过，Moments Sketch 的准确度依赖于数据分布，因此用户需要通过实际验证来确认该聚合器是否适合自己的输入数据。

作为实验的一般性指导，[Moments Sketch 论文](https://arxiv.org/pdf/1803.01969.pdf)指出，该算法在高熵输入上效果更好。特别是当输入数据由少量聚集的离散值组成时，该算法并不适用。

#### 固定分桶直方图 {#fixed-buckets-histogram}

Druid 还提供了一种[简单的直方图实现](../development/extensions-core/approximate-histograms.md#fixed-buckets-histogram)，它使用固定的范围和固定数量的分桶，支持分位数估计，底层由一个分桶计数值数组支撑。

当输入数据的分布允许只使用少量分桶时，固定分桶直方图可以有良好的表现。

我们不建议将固定分桶直方图用于一般用途，因为它的实用性极度依赖于数据。不过，对于已经确定固定分桶直方图适合其使用场景的用户，仍然可以使用它。

#### 近似直方图（已弃用） {#approximate-histogram-deprecated}

:::info
近似直方图（Approximate Histogram）聚合器已弃用。
还有许多其他分位数估计算法，在性能、准确度和内存占用方面都更好。
我们建议改用 [DataSketches Quantiles](../development/extensions-core/datasketches-quantiles.md)。
:::

[近似直方图](../development/extensions-core/approximate-histograms.md)扩展提供的聚合器同样提供分位数估计和直方图近似，其实现基于 [http://jmlr.org/papers/volume11/ben-haim10a/ben-haim10a.pdf](http://jmlr.org/papers/volume11/ben-haim10a/ben-haim10a.pdf)。

这个已弃用的聚合器所使用的算法高度依赖于数据分布，当输入不符合算法的限制条件时，其输出会出现严重失真。

[DataSketches 团队发布的一项研究](https://datasketches.apache.org/docs/QuantilesStudies/DruidApproxHistogramStudy.html)展示了该算法的一些已知失效模式：

- 该算法的分位数计算可能在很大的排名值范围内无法给出结果（在该研究所用的示例中，所有小于 0.89 的排名都是如此），而是全部返回 0。
- 该算法可能完全无法记录分布尾部的尖峰。
- 总体而言，该算法生成的直方图可能与真实直方图存在显著偏差，且误差没有界限。

对于给定的输入流，无法预先判断该聚合器的表现如何，而且当输出出现严重失真时，聚合器也不会给出任何提示。

基于以上原因，我们已弃用该聚合器，并建议在新的和现有的使用场景中改用 DataSketches Quantiles 聚合器；不过为了向后兼容，我们会继续支持近似直方图。


## 表达式聚合 {#expression-aggregations}

### 表达式聚合器 {#expression-aggregator}

使用 [Druid 表达式](./math-expr.md)函数聚合结果，便于构建自定义函数。

表达式聚合器可以在查询时配合任意中间类型使用。它也可以在摄取时使用，但
仅限于 `initialValue` 的类型是基本数值类型（`LONG` 或 `DOUBLE`）且与
`initialCombineValue` 的类型一致的情况。其他中间类型（例如字符串、数组和复杂类型）只能在查询时使用。

| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 "expression"。 | 是 |
| `name` | 聚合器的输出名称。 | 是 |
| `fields` | 聚合器输入列的列表。 | 是 |
| `accumulatorIdentifier` | 在 `fold` 和 `combine` 表达式中标识累加器值的变量。 | 否。默认为 `__acc`。|
| `fold` | 对 `fields` 中的值进行累加的表达式。表达式的结果存储在 `accumulatorIdentifier` 中，可供下一次计算使用。 | 是 |
| `combine` | 在合并结果时，用于组合各个段上 `fold` 表达式结果的表达式。输入以 `name` 所标识的变量的形式提供给该表达式。 | 否。如果 `fields` 中只有一个输入，则默认为 `fold` 表达式。|
| `compare` | 比较器表达式，只能引用 `o1` 和 `o2` 两个输入变量，其中 `o1` 和 `o2` 是 `fold` 或 `combine` 表达式的输出，并且必须遵守 Java 比较器的约定。如果未设置，聚合器会尝试回退到与输出类型相匹配的比较器。 | 否 |
| `finalize` | 最终化表达式，只能引用单个输入变量 `o`。该表达式用于对 `fold` 或 `combine` 表达式的输出执行最终转换。如果未设置，则不对值进行转换。 | 否 |
| `initialValue` | `fold` 表达式（如果 `InitialCombineValue` 为 null，则也包括 `combine` 表达式）中累加器的初始值。 | 是 |
| `initialCombineValue` | `combine` 表达式中累加器的初始值。 | 否。默认为 `initialValue`。 |
| `isNullUnlessAggregated` | 如果为 true，当聚合器没有处理任何行时，将默认输出值设为 `null`。如果为 false，Druid 会以使用初始值运行表达式所得的结果作为该值。 | 否。默认为 `true`。 |
| `shouldAggregateNullInputs` | 指示 `fold` 表达式是否处理 `null` 输入值。 | 否。默认为 `true`。 |
| `shouldCombineAggregateNullInputs` | 指示 `combine` 表达式是否处理 `null` 输入值。 | 否。默认为 `shouldAggregateNullInputs` 的值。 |
| `maxSizeBytes` | 对于字符串、数组等大小可变的聚合器输出类型，在聚合失败之前允许增长到的最大字节数。 | 否。默认为 8192 字节。 |

#### 示例：“count”聚合器 {#example-a-count-aggregator}
初始值为 `0`。每处理一行，`fold` 就加 `1`。

```json
{
  "type": "expression",
  "name": "expression_count",
  "fields": [],
  "initialValue": "0",
  "fold": "__acc + 1",
  "combine": "__acc + expression_count"
}
```

#### 示例：“sum”聚合器 {#example-a-sum-aggregator}
初始值为 `0`。每处理一行，`fold` 就加上数值 `column_a`。

```json
{
  "type": "expression",
  "name": "expression_sum",
  "fields": ["column_a"],
  "initialValue": "0",
  "fold": "__acc + column_a"
}
```

#### 示例：按 array_length 排序的“distinct array element”聚合器 {#example-a-distinct-array-element-aggregator-sorted-by-array-length}
初始值为空数组。`fold` 以集合语义将 `column_a` 的元素添加到累加器中，`combine` 合并这些集合，`compare` 按 `array_length` 对值进行排序。

```json
{
  "type": "expression",
  "name": "expression_array_agg_distinct",
  "fields": ["column_a"],
  "initialValue": "[]",
  "fold": "array_set_add(__acc, column_a)",
  "combine": "array_set_add_all(__acc, expression_array_agg_distinct)",
  "compare": "if(array_length(o1) > array_length(o2), 1, if (array_length(o1) == array_length(o2), 0, -1))"
}
```

#### 示例：使用内置 hyper-unique 的“approximate count”聚合器 {#example-an-approximate-count-aggregator-using-the-built-in-hyper-unique}
与 cardinality 聚合器类似，默认值是一个空的 hyper-unique sketch，`fold` 将 `column_a` 的值添加到 sketch 中，`combine` 合并这些 sketch，`finalize` 从累积的 sketch 中获取计数估计值。

```json
{
  "type": "expression",
  "name": "expression_cardinality",
  "fields": ["column_a"],
  "initialValue": "hyper_unique()",
  "fold": "hyper_unique_add(column_a, __acc)",
  "combine": "hyper_unique_add(expression_cardinality, __acc)",
  "finalize": "hyper_unique_estimate(o)"
}
```

### JavaScript 聚合器 {#javascript-aggregator}

对一组列（指标和维度均可）计算任意 JavaScript 函数。你的
JavaScript 函数应当返回浮点值。

| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 "javascript"。 | 是 |
| `name` | 聚合器的输出名称。 | 是 |
| `fieldNames` | 聚合器输入列的列表。 | 是 |
| `fnAggregate` | 根据当前行的值更新部分聚合结果并返回更新后部分聚合结果的 JavaScript 函数。 | 是 |
| `fnCombine` | 组合部分聚合结果并返回组合结果的 JavaScript 函数。 | 是 |
| `fnReset` | 返回“初始”值的 JavaScript 函数。 | 是 |

#### 示例 {#example}

```json
{
  "type": "javascript",
  "name": "sum(log(x)*y) + 10",
  "fieldNames": ["x", "y"],
  "fnAggregate" : "function(current, a, b)      { return current + (Math.log(a) * b); }",
  "fnCombine"   : "function(partialA, partialB) { return partialA + partialB; }",
  "fnReset"     : "function()                   { return 10; }"
}
```

:::info
基于 JavaScript 的功能默认处于禁用状态。有关使用 Druid JavaScript 功能的指南（包括如何启用该功能），请参阅 Druid [JavaScript 编程指南](../development/javascript.md)。
:::


## 其他聚合 {#miscellaneous-aggregations}

### 过滤聚合器 {#filtered-aggregator}

过滤聚合器（filtered aggregator）可以包装任意给定的聚合器，但只对与给定维度过滤器匹配的值进行聚合。

这样就可以同时计算过滤聚合和未过滤聚合的结果，而无需发出多个查询，并且可以在后聚合中同时使用这两个结果。

如果只需要过滤后的结果，可以考虑将过滤器放在查询本身上。这样会快得多，因为不需要扫描全部数据。

| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 "filtered"。 | 是 |
| `name` | 聚合器的输出名称。 | 否 |
| `aggregator` | 内联的聚合器规范。 | 是 |
| `filter` | 内联的[过滤器](./filters.md)规范。 | 是 |

示例：
```json
{
  "type": "filtered",
  "name": "filteredSumLong",
  "filter": {
    "type" : "selector",
    "dimension" : "someColumn",
    "value" : "abcdef"
  },
  "aggregator": {
    "type": "longSum",
    "name": "sumLong",
    "fieldName": "aLong"
  }
}
```

### Grouping 聚合器 {#grouping-aggregator}

grouping 聚合器只能用于带有 subtotal 规范的 GroupBy 查询。它为每个输出行
返回一个数字，你可以据此推断该行所使用的子分组是否包含某个特定维度。你可以向该聚合器
传入一个*非空*的维度列表，该列表*必须*是你分组所用维度的子集。

| 属性 | 描述 | 是否必需 |
| --- | --- | --- |
| `type` | 必须为 "grouping"。 | 是 |
| `name` | 聚合器的输出名称。 | 是 |
| `groupings` | 分组集中要使用的列的列表。 | 是 |


例如，下面的聚合器以 `["dim1", "dim2"]` 作为输入维度：

```json
{ "type" : "grouping", "name" : "someGrouping", "groupings" : ["dim1", "dim2"] }
```

如果在以 `[["dim1", "dim2"], ["dim1"], ["dim2"], []]` 作为 subtotal 的分组查询中使用它，
该聚合器可能的输出如下：

| 查询中使用的 subtotal | 输出 | （位表示） |
|------------------------|--------|-----------------------|
| `["dim1", "dim2"]`       | 0      | (00)                  |
| `["dim1"]`               | 1      | (01)                  |
| `["dim2"]`               | 2      | (10)                  |
| `[]`                     | 3      | (11)                  |  

如本例所示，你可以把输出数字看作一个 *n* 位无符号数，其中 *n* 是传给该聚合器的维度数量。
如果子分组包含聚合器输入中位置 X 处的维度，Druid 就将该数字中位置 X 处的位设为 0，否则将该位设为 1。
