---
title: "SQL 聚合函数"
sidebar_label: "聚合函数"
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

# SQL 聚合函数

<!--
  The format of the tables that describe the functions and operators
  should not be changed without updating the script create-sql-docs
  in web-console/script/create-sql-docs, because the script detects
  patterns in this markdown file and parse it to TypeScript file for web console
-->

:::info
 Apache&circledR; Druid 支持两种查询语言：Druid SQL 和[原生查询](querying.md)。
 本文介绍的是 SQL 语言。
:::

你可以在任何 [Druid SQL](./sql.md) 查询的 SELECT 子句中使用聚合函数。

在 Druid 支持的聚合函数中，只有 `COUNT`、`ARRAY_AGG` 和 `STRING_AGG` 接受 DISTINCT 关键字。

:::info
 跨段执行聚合操作的顺序是不确定的。这意味着不满足交换律的聚合函数
 在多次执行同一查询时可能产生不一致的结果。

 出于同样的原因，作用于 "float" 或 "double" 输入类型的函数在多次运行查询时，
 聚合结果也可能出现这种差异。如果希望多次运行查询得到完全相同的值，
 可以考虑使用 `ROUND` 函数来消除查询之间的不一致。
:::

## 过滤聚合 {#filter-aggregations}

可以使用 FILTER 子句对任意聚合器进行过滤，例如：

```
SELECT 
  SUM(added) FILTER(WHERE channel = '#en.wikipedia')
FROM wikipedia
```

FILTER 子句将聚合查询限制为只处理与过滤条件匹配的行。
Druid 会将 FILTER 子句转换为原生的[过滤聚合器](aggregations.md#filtered-aggregator)。
同一个 SQL 查询中的两个聚合器可以使用不同的过滤条件。

当没有选中任何行时，聚合函数返回其初始值。以下情况可能导致这种结果：
* 在不分组、对整张表聚合值时，没有任何行与过滤条件匹配；或者
* 在分组中使用过滤聚合时。

初始值因聚合器而异。`COUNT` 和近似去重计数 sketch 函数
总是以 0 作为初始值。

## 通用聚合函数 {#general-aggregation-functions}

|函数|说明|默认值|
|--------|-----|-------|
|`COUNT(*)`|统计行数。|`0`|
|`COUNT([DISTINCT] expr)`|统计 `expr` 的值的个数。<br /><br />默认情况下，使用 DISTINCT 相当于 `APPROX_COUNT_DISTINCT` 的别名（`useApproximateCountDistinct=true`），具体算法取决于 [`druid.sql.approxCountDistinct.function`](../configuration/index.md#sql) 的值。在此模式下，可以使用字符串、数字或预先构建的 sketch。如果对预先构建的 sketch 计数，其 sketch 类型必须与所选算法相匹配。<br /><br />当 `useApproximateCountDistinct=false` 时，返回精确计算结果。此时 `expr` 必须是字符串或数值类型，因为无法使用预先构建的 sketch 进行精确计数。在精确模式下，每个查询只允许一个去重计数，除非启用了 `useGroupingSetForExactDistinct`。<br /><br />对于[`多值`](../querying/multi-value-dimensions.md)行，其中的每个不同值会被单独计数。|`0`|
|`SUM(expr)`|对数字求和。|`null`|
|`MIN(expr)`|取数字的最小值。|`null`|
|`MAX(expr)`|取数字的最大值。|`null`|
|`AVG(expr)`|对数字求平均值。|`null`|
|`APPROX_COUNT_DISTINCT(expr)`|使用近似算法统计 `expr` 的不同值个数。`expr` 可以是普通列，也可以是预先构建的 sketch 列。<br /><br />具体算法取决于 [`druid.sql.approxCountDistinct.function`](../configuration/index.md#sql) 的值，默认为 `APPROX_COUNT_DISTINCT_BUILTIN`。如果加载了 [DataSketches 扩展](../development/extensions-core/datasketches-extension.md)，可以将其设置为 `APPROX_COUNT_DISTINCT_DS_HLL` 或 `APPROX_COUNT_DISTINCT_DS_THETA`。<br /><br />在预先构建的 sketch 列上运行时，sketch 列的类型必须与该函数的实现相匹配。例如：当 `druid.sql.approxCountDistinct.function` 设置为 `APPROX_COUNT_DISTINCT_BUILTIN` 时，该函数可以在预先构建的 hyperUnique 列上运行，但不能在预先构建的 HLLSketchBuild 列上运行。|
|`APPROX_COUNT_DISTINCT_BUILTIN(expr)`|*使用说明：*建议改用 `APPROX_COUNT_DISTINCT_DS_HLL`，它在很多情况下精度更高。<br/><br/>使用 Druid 内置的 "cardinality" 或 "hyperUnique" 聚合器统计 `expr` 的不同值个数，这两种聚合器实现了 [HyperLogLog](http://algo.inria.fr/flajolet/Publications/FlFuGaMe07.pdf) 的一种变体。`expr` 可以是字符串、数字或预先构建的 hyperUnique 列。无论 `useApproximateCountDistinct` 的值是什么，结果始终是近似值。|
|`APPROX_QUANTILE(expr, probability, [resolution])`|*已弃用。*请改用 `APPROX_QUANTILE_DS`，它提供了更优秀的、与数据分布无关的算法，并具有正式的误差保证。<br/><br/>在数值或 [approxHistogram](../development/extensions-core/approximate-histograms.md#approximate-histogram-aggregator) 表达式上计算近似分位数。`probability` 应介于 0 和 1 之间（不含端点）。`resolution` 是计算所用的质心数量，分辨率越高结果越精确，但开销也越大。如果未提供，默认分辨率为 50。使用该函数需要加载[近似直方图扩展](../development/extensions-core/approximate-histograms.md)。|`NaN`|
|`APPROX_QUANTILE_FIXED_BUCKETS(expr, probability, numBuckets, lowerLimit, upperLimit, [outlierHandlingMode])`|在数值或[固定分桶直方图](../development/extensions-core/approximate-histograms.md#fixed-buckets-histogram)表达式上计算近似分位数。`probability` 应介于 0 和 1 之间（不含端点）。`numBuckets`、`lowerLimit`、`upperLimit` 和 `outlierHandlingMode` 参数的说明见固定分桶直方图文档。使用该函数需要加载[近似直方图扩展](../development/extensions-core/approximate-histograms.md)。|`0.0`|
|`BLOOM_FILTER(expr, numEntries)`|根据 `expr` 生成的值计算Bloom 过滤器，`numEntries` 是在误报率开始上升之前可容纳的最大不同值数量。更多详情请参阅[Bloom 过滤器扩展](../development/extensions-core/bloom-filter.md)文档。|空的 base64 编码Bloom 过滤器 STRING|
|`VAR_POP(expr)`|计算 `expr` 的总体方差。更多详情请参阅[统计扩展](../development/extensions-core/stats.md)文档。|`null`|
|`VAR_SAMP(expr)`|计算 `expr` 的样本方差。更多详情请参阅[统计扩展](../development/extensions-core/stats.md)文档。|`null`|
|`VARIANCE(expr)`|计算 `expr` 的样本方差。更多详情请参阅[统计扩展](../development/extensions-core/stats.md)文档。|`null`|
|`STDDEV_POP(expr)`|计算 `expr` 的总体标准差。更多详情请参阅[统计扩展](../development/extensions-core/stats.md)文档。|`null`|
|`STDDEV_SAMP(expr)`|计算 `expr` 的样本标准差。更多详情请参阅[统计扩展](../development/extensions-core/stats.md)文档。|`null`|
|`STDDEV(expr)`|计算 `expr` 的样本标准差。更多详情请参阅[统计扩展](../development/extensions-core/stats.md)文档。|`null`|
|`EARLIEST(expr, [maxBytesPerValue])`|返回 `expr` 的最早值。<br />如果 `expr` 来自带有时间戳列的关系（例如 Druid 数据源中的 `__time`），则“最早”值取自时间戳列中整体最早的非 null 值所在的行。<br />如果时间戳列的最早非 null 值出现在多行中，`expr` 可能取自其中任意一行。如果 `expr` 并非来自带有时间戳的关系，则只是取遇到的第一个值。<br /><br />如果 `expr` 是字符串或复杂类型，会为聚合分配 `maxBytesPerValue` 大小的空间，超过此限制的字符串会被截断。`maxBytesPerValue` 参数应尽可能设置得小一些，因为过大的值会造成内存浪费。<br/>如果省略 `maxBytesPerValue`，默认值为 `1024`。 |`null`|
|`EARLIEST_BY(expr, timestampExpr, [maxBytesPerValue])`|返回 `expr` 的最早值。<br />`expr` 的最早值取自 `timestampExpr` 整体最早的非 null 值所在的行。<br />如果 `timestampExpr` 的最早非 null 值出现在多行中，`expr` 可能取自其中任意一行。<br /><br />如果 `expr` 是字符串或复杂类型，会为聚合分配 `maxBytesPerValue` 大小的空间，超过此限制的字符串会被截断。`maxBytesPerValue` 参数应尽可能设置得小一些，因为过大的值会造成内存浪费。<br/>如果省略 `maxBytesPerValue`，默认值为 `1024`。<br /><br />如果表启用了 rollup，并且是使用 `EARLIEST`、`LATEST`、`EARLIEST_BY` 或 `LATEST_BY` 的任一变体创建的，请使用 `EARLIEST` 而不是 `EARLIEST_BY`。在这种情况下，中间类型已经存储了时间戳，Druid 会忽略 `timestampExpr` 中传入的值。 |`null`|
|`LATEST(expr, [maxBytesPerValue])`|返回 `expr` 的最新值。<br />`expr` 必须来自带有时间戳列的关系（例如 Druid 数据源中的 `__time`），“最新”值取自时间戳列中整体最新的非 null 值所在的行。<br />如果时间戳列的最新非 null 值出现在多行中，`expr` 可能取自其中任意一行。<br /><br />如果 `expr` 是字符串或复杂类型，会为聚合分配 `maxBytesPerValue` 大小的空间，超过此限制的字符串会被截断。`maxBytesPerValue` 参数应尽可能设置得小一些，因为过大的值会造成内存浪费。<br/>如果省略 `maxBytesPerValue`，默认值为 `1024`。 |`null`|
|`LATEST_BY(expr, timestampExpr, [maxBytesPerValue])`|返回 `expr` 的最新值。<br />`expr` 的最新值取自 `timestampExpr` 整体最新的非 null 值所在的行。<br />如果 `timestampExpr` 的整体最新非 null 值出现在多行中，`expr` 可能取自其中任意一行。<br /><br />如果 `expr` 是字符串或复杂类型，会为聚合分配 `maxBytesPerValue` 大小的空间，超过此限制的字符串会被截断。`maxBytesPerValue` 参数应尽可能设置得小一些，因为过大的值会造成内存浪费。<br/>如果省略 `maxBytesPerValue`，默认值为 `1024`。<br /><br />如果表启用了 rollup，并且是使用 `EARLIEST`、`LATEST`、`EARLIEST_BY` 或 `LATEST_BY` 的任一变体创建的，请使用 `LATEST` 而不是 `LATEST_BY`。在这种情况下，中间类型已经存储了时间戳，Druid 会忽略 `timestampExpr` 中传入的值。 |`null`|
|`ANY_VALUE(expr, [maxBytesPerValue, [aggregateMultipleValues]])`|返回 `expr` 的任意一个值（包括 null）。该聚合器直接返回遇到的第一个值（包括 `null`），从而简化处理并优化性能。<br /><br />如果 `expr` 是字符串或复杂类型，会为聚合分配 `maxBytesPerValue` 大小的空间，超过此限制的字符串会被截断。`maxBytesPerValue` 参数应尽可能设置得小一些，因为过大的值会造成内存浪费。<br/>如果省略 `maxBytesPerValue`，默认值为 `1024`。`aggregateMultipleValues` 是一个可选的布尔标志，用于控制对[多值维度](./multi-value-dimensions.md)的聚合行为。`aggregateMultipleValues` 默认为 true，对于多值维度会返回字符串化的数组；将其设置为 false 时，函数会改为返回第一个值。 |`null`|
|`GROUPING(expr, expr...)`|在使用 `GROUPING SETS` 时，返回一个数字，用于指示某一行中包含了哪些 groupBy 维度。关于如何推断该数字，请参阅[相关文档](aggregations.md#grouping-aggregator)。|N/A|
|`ARRAY_AGG([DISTINCT] expr, [size])`|将指定表达式的所有值收集到一个数组中。如果只需要包含唯一值，请指定 `DISTINCT`。`size` 决定聚合的最大大小（以字节为单位），默认为 1024 字节。如果结果数组超过大小限制，查询会失败。不支持 `ORDER BY`。输出数组中元素的顺序可能因处理顺序而不同。|`null`|
|`ARRAY_CONCAT_AGG([DISTINCT] expr, [size])`|将输入的多个数组拼接为一个数组。如果只需要包含唯一值，请指定 `DISTINCT`。`expr` 必须是数组。`size` 决定聚合的最大大小（以字节为单位），默认为 1024 字节。如果结果数组超过大小限制，查询会失败。Druid 会忽略为 null 的数组表达式，但数组中的 null 值会包含在输出中。不支持 `ORDER BY`。输出数组中元素的顺序可能因处理顺序而不同。|`null`|
|`STRING_AGG([DISTINCT] expr, [separator, [size]])`|将 `expr` 的所有值（或所有不同值）收集到一个 STRING 中，忽略 null 值。各个值之间用可选的 `separator` 连接，`separator` 必须是 STRING 字面量。如果未提供 `separator`，字符串之间直接拼接，不加分隔符。<br /><br />可以提供可选的 `size`（以字节为单位）来限制聚合大小（默认为 1024 字节）。如果聚合后的字符串超过最大字节数，查询会失败。目前不支持在 `STRING_AGG` 表达式中使用 `ORDER BY`，输出字符串中结果的顺序可能因处理顺序而不同。|`null`|
|`LISTAGG([DISTINCT] expr, [separator, [size]])`|`STRING_AGG` 的同义函数。|`null`|
|`BIT_AND(expr)`|对所有输入值执行按位 AND 运算。|`null`|
|`BIT_OR(expr)`|对所有输入值执行按位 OR 运算。|`null`|
|`BIT_XOR(expr)`|对所有输入值执行按位 XOR 运算。|`null`|

## Sketch 函数 {#sketch-functions}

这些函数用于创建 sketch 对象，借助它们可以执行快速的近似分析。
关于如何选择近似聚合函数的建议，请参阅[近似聚合文档](aggregations.md#approximate-aggregations)。
如需对 sketch 对象进行操作，请参阅标量函数中的 [DataSketches 后聚合器函数](sql-scalar.md#sketch-functions)。

### HLL sketch 函数 {#hll-sketch-functions}

使用以下函数需要加载 [DataSketches 扩展](../development/extensions-core/datasketches-extension.md)。

|函数|说明|默认值|
|--------|-----|-------|
|`APPROX_COUNT_DISTINCT_DS_HLL(expr, [lgK, tgtHllType])`|统计 `expr` 的不同值个数，`expr` 可以是普通列，也可以是 [HLL sketch](../development/extensions-core/datasketches-hll.md) 列。无论 [`useApproximateCountDistinct`](sql-query-context.md) 的值是什么，结果始终是近似值。这里的 `lgK` 和 `tgtHllType` 参数与[聚合器](../development/extensions-core/datasketches-hll.md#aggregators)中的同名参数相同，说明见 HLL sketch 文档。另请参阅 `COUNT(DISTINCT expr)`。|`0`|
|`DS_HLL(expr, [lgK, tgtHllType])`|在 `expr` 的值上创建 [HLL sketch](../development/extensions-core/datasketches-hll.md)，`expr` 可以是普通列，也可以是包含 HLL sketch 的列。`lgK` 和 `tgtHllType` 参数的说明见 HLL sketch 文档。|`'0'`（STRING）|


### Theta sketch 函数 {#theta-sketch-functions}

使用以下函数需要加载 [DataSketches 扩展](../development/extensions-core/datasketches-extension.md)。

|函数|说明|默认值|
|--------|-----|-------|
|`APPROX_COUNT_DISTINCT_DS_THETA(expr, [size])`|统计 `expr` 的不同值个数，`expr` 可以是普通列，也可以是 [Theta sketch](../development/extensions-core/datasketches-theta.md) 列。无论 [`useApproximateCountDistinct`](sql-query-context.md) 的值是什么，结果始终是近似值。`size` 参数的说明见 Theta sketch 文档。另请参阅 `COUNT(DISTINCT expr)`。|`0`|
|`DS_THETA(expr, [size])`|在 `expr` 的值上创建 [Theta sketch](../development/extensions-core/datasketches-theta.md)，`expr` 可以是普通列，也可以是包含 Theta sketch 的列。`size` 参数的说明见 Theta sketch 文档。|`'0.0'`（STRING）|


### Quantiles sketch 函数 {#quantiles-sketch-functions}

使用以下函数需要加载 [DataSketches 扩展](../development/extensions-core/datasketches-extension.md)。

|函数|说明|默认值|
|--------|-----|-------|
|`APPROX_QUANTILE_DS(expr, probability, [k])`|在数值或 [Quantiles sketch](../development/extensions-core/datasketches-quantiles.md) 表达式上计算近似分位数。`probability` 的值应介于 0 和 1 之间（不含端点）。`k` 参数的说明见 Quantiles sketch 文档。<br/><br/>请注意该函数的[已知问题](sql-translation.md#approximations)。|`NaN`|
|`DS_QUANTILES_SKETCH(expr, [k])`|在 `expr` 的值上创建 [Quantiles sketch](../development/extensions-core/datasketches-quantiles.md)，`expr` 可以是普通列，也可以是包含 quantiles sketch 的列。`k` 参数的说明见 Quantiles sketch 文档。<br/><br/>请注意该函数的[已知问题](sql-translation.md#approximations)。|`'0'`（STRING）|


### Tuple sketch 函数 {#tuple-sketch-functions}

使用以下函数需要加载 [DataSketches 扩展](../development/extensions-core/datasketches-extension.md)。

|函数|说明|默认值|
|--------|-----|-------|
|`DS_TUPLE_DOUBLES(expr[, nominalEntries])`|在预先计算好的 sketch 列 `expr` 上创建 [Tuple sketch](../development/extensions-core/datasketches-tuple.md)，该预计算的 Tuple sketch 以一个 double 值数组作为其 Summary Object。可选的 `nominalEntries` 覆盖参数的说明见 Tuple sketch 文档。
|`DS_TUPLE_DOUBLES(dimensionColumnExpr, metricColumnExpr1[, metricColumnExpr2, ...], [nominalEntries])`|在原始数据上创建 [Tuple sketch](../development/extensions-core/datasketches-tuple.md)。该 Tuple sketch 基于 `dimensionColumnExpr` 的维度值以及一个或多个 `metricColumnExpr` 列中的数值指标值，以一个 double 值数组作为其 Summary Object。如果数组的最后一个值是数值字面量，Druid 会将其视为 [nominal entries](../development/extensions-core/datasketches-tuple.md) 的覆盖参数。

### T-Digest sketch 函数 {#t-digest-sketch-functions}

使用以下函数需要加载 T-Digest 扩展。更多详情以及这些函数的更多信息，请参阅 [T-Digest 扩展](../development/extensions-contrib/tdigestsketch-quantiles.md)。

|函数|说明|默认值|
|--------|-----|-------|
|`TDIGEST_QUANTILE(expr, quantileFraction, [compression])`|在 `expr` 生成的值上构建 T-Digest sketch，并返回对应分位数的值。compression 参数（默认值 100）决定 sketch 的精度和大小：compression 越高，精度越高，但存储 sketch 所需的空间也越大。|`Double.NaN`|
|`TDIGEST_GENERATE_SKETCH(expr, [compression])`|在 `expr` 生成的值上构建 T-Digest sketch。compression 参数（默认值 100）决定 sketch 的精度和大小：compression 越高，精度越高，但存储 sketch 所需的空间也越大。|空的 base64 编码 T-Digest sketch STRING|

## 直方图函数 {#histogram-functions}

### Spectator Histogram {#spectator-histogram}

使用以下函数需要加载 [Spectator Histogram 扩展](../development/extensions-contrib/spectator-histogram.md)。

|函数|说明|默认值|
|--------|-----|-------|
|`SPECTATOR_COUNT(expr)`|统计 Spectator 直方图中观测值（数据点）的总数。`expr` 可以是数值列（会被聚合为直方图），也可以是预聚合的 [Spectator 直方图](../development/extensions-contrib/spectator-histogram.md)列。|`0`|
|`SPECTATOR_PERCENTILE(expr, percentile)`|根据 Spectator 直方图计算近似百分位数值。`expr` 可以是数值列（会被聚合为直方图），也可以是预聚合的 [Spectator 直方图](../development/extensions-contrib/spectator-histogram.md)列。`percentile` 应介于 0 和 100 之间。|`NaN`|
|`SPECTATOR_PERCENTILE(expr, ARRAY[p1, p2, ...])`|根据 Spectator 直方图计算多个近似百分位数值，并以 DOUBLE ARRAY 形式返回。`expr` 可以是数值列（会被聚合为直方图），也可以是预聚合的 [Spectator 直方图](../development/extensions-contrib/spectator-histogram.md)列。数组中的每个百分位数值都应介于 0 和 100 之间。这比针对不同百分位数多次调用 `SPECTATOR_PERCENTILE` 更高效。|`null`|
