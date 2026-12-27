---
title: "DataSketches Quantiles Sketch 模块"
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

# DataSketches Quantiles Sketch 模块

该模块提供基于 [Apache DataSketches](https://datasketches.apache.org/) 库中数值分位数 DoublesSketch 的 Apache&circledR; Druid 聚合器。Quantiles sketch 是一种可合并的流式算法，用于估计值的分布，并可近似回答以下查询：值的秩、分布的概率质量函数（PMF）或直方图、累积分布函数（CDF），以及分位数（中位数、最小值、最大值、第 95 百分位数等）。参见 [Quantiles Sketch 概述](https://datasketches.apache.org/docs/Quantiles/QuantilesSketchOverview.html)。

有三种主要的运行模式：

1. 摄取在 Druid 之外构建的 sketch（例如使用 Pig 或 Hive 构建）
2. 在摄取时由原始数据构建 sketch
3. 在查询时由原始数据构建 sketch

要使用该聚合器，请确保在配置文件中[加载](../../configuration/extensions.md#loading-extensions)该扩展：

```
druid.extensions.loadList=["druid-datasketches"]
```

有关 Druid 支持的其他 sketch 类型，请参阅 [DataSketches 扩展](datasketches-extension.md)。

## 聚合器 {#aggregator}

聚合的结果是一个 DoublesSketch，它是所有 sketch 的并集，这些 sketch 可以是由原始数据构建的，也可以是从段中读取的。

```json
{
  "type" : "quantilesDoublesSketch",
  "name" : <output_name>,
  "fieldName" : <metric_name>,
  "k": <parameter that controls size and accuracy>
 }
```

|属性|描述|是否必需？|
|--------|-----------|---------|
|`type`|该字符串应始终为 "quantilesDoublesSketch"|是|
|`name`|表示用于存储 sketch 值的输出列的字符串。|是|
|`fieldName`|输入字段名称的字符串（可以包含 sketch 或原始数值）。|是|
|`k`|决定 sketch 精度和大小的参数。k 越大精度越高，但存储 sketch 所需的空间也越多。必须是 2 到 32768 之间的 2 的幂。详见 DataSketches 文档中的[精度信息](https://datasketches.apache.org/docs/Quantiles/ClassicQuantilesSketch.html#accuracy-and-size)。|否，默认为 128|
|`maxStreamLength`|该参数定义了每个 sketch 在可能需要从堆外内存移动到堆内内存之前，可以接收的元素数量。这与使用堆外内存的查询类型相关，包括 [TopN](../../querying/topnquery.md) 和 [GroupBy](../../querying/groupbyquery.md)。理想情况下，应将其设置得足够高，以便大多数 sketch 都能保留在堆外内存中。|否，默认为 1000000000|
|`shouldFinalize`|返回表示估计值的最终 double 类型，而不是中间的 sketch 类型本身。除了控制该聚合器的最终化外，你还可以通过查询上下文参数 [`finalize`](../../querying/query-context-reference.md) 和 [`sqlFinalizeOuterSketches`](../../querying/sql-query-context.md) 控制是否对所有聚合器进行最终化。|否，默认为 `true`|

## 后聚合器 {#post-aggregators}

### 分位数 {#quantile}

返回与输入流假想排序版本中给定比例对应的值的近似值。

```json
{
  "type"  : "quantilesDoublesSketchToQuantile",
  "name": <output name>,
  "field"  : <post aggregator that refers to a DoublesSketch (fieldAccess or another post aggregator)>,
  "fraction" : <fractional position in the hypothetical sorted stream, number from 0 to 1 inclusive>
}
```

### 分位数数组 {#quantiles}

返回与给定比例数组对应的分位数数组。

```json
{
  "type"  : "quantilesDoublesSketchToQuantiles",
  "name": <output name>,
  "field"  : <post aggregator that refers to a DoublesSketch (fieldAccess or another post aggregator)>,
  "fractions" : <array of fractional positions in the hypothetical sorted stream, number from 0 to 1 inclusive>
}
```

### 直方图 {#histogram}

根据定义直方图分箱的分割点数组，或分箱数量（二者只能指定其一），返回直方图的近似值。一组 <i>m</i> 个互不相同、单调递增的分割点将实数轴划分为 <i>m+1</i> 个连续且互不相交的区间。区间包含左分割点，不包含右分割点。如果指定的是分箱数量而不是分割点，则最小值和最大值之间的区间会被划分为给定数量的等间距分箱。

```json
{
  "type"  : "quantilesDoublesSketchToHistogram",
  "name": <output name>,
  "field"  : <post aggregator that refers to a DoublesSketch (fieldAccess or another post aggregator)>,
  "splitPoints" : <array of split points (optional)>,
  "numBins" : <number of bins (optional, defaults to 10)>
}
```

### 秩 {#rank}

返回给定值秩的近似值，即分布中小于该值的部分所占的比例。

```json
{
  "type"  : "quantilesDoublesSketchToRank",
  "name": <output name>,
  "field"  : <post aggregator that refers to a DoublesSketch (fieldAccess or another post aggregator)>,
  "value" : <value>
}
```
### CDF {#cdf}

根据定义分箱边界的分割点数组，返回累积分布函数（Cumulative Distribution Function）的近似值。一组 <i>m</i> 个互不相同、单调递增的分割点将实数轴划分为 <i>m+1</i> 个连续且互不相交的区间。区间包含左分割点，不包含右分割点。结果数组中的比例可以视为每个分割点的秩，另外还有一个始终为 1 的秩。

```json
{
  "type"  : "quantilesDoublesSketchToCDF",
  "name": <output name>,
  "field"  : <post aggregator that refers to a DoublesSketch (fieldAccess or another post aggregator)>,
  "splitPoints" : <array of split points>
}
```

### Sketch 摘要 {#sketch-summary}

返回 sketch 的摘要，可用于调试。结果即调用 toString() 方法的返回值。

```json
{
  "type"  : "quantilesDoublesSketchToString",
  "name": <output name>,
  "field"  : <post aggregator that refers to a DoublesSketch (fieldAccess or another post aggregator)>
}
```
