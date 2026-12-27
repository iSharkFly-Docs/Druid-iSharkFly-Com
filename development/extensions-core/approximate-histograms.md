---
title: "近似直方图聚合器"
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

# 近似直方图聚合器

:::warning
 近似直方图聚合器已被弃用。请改用 [DataSketches Quantiles](../extensions-core/datasketches-quantiles.md)，它提供了与分布无关的更优算法，并具有形式化的误差保证。
:::

要使用该 Apache&circledR; Druid 扩展，请在扩展加载列表中[加载](../../configuration/extensions.md#loading-extensions) `druid-histogram`。

`druid-histogram` 扩展提供了近似直方图聚合器和固定分桶直方图聚合器。

<a name="approximate-histogram-aggregator"></a>

## 近似直方图聚合器 {#approximate-histogram-aggregator}


该聚合器基于
[http://jmlr.org/papers/volume11/ben-haim10a/ben-haim10a.pdf](http://jmlr.org/papers/volume11/ben-haim10a/ben-haim10a.pdf)
来计算近似直方图，并做了以下修改：

- 为了提高速度，在精度上做了一些权衡（见下文）。
- 当不同数据点的数量少于分辨率（质心数量）时，sketch 会保留精确的原始数据，从而在数据点较少或处理离散数据点时提高精度。你可以在[这篇文章](https://web.archive.org/web/20160304062800/https://metamarkets.com/2013/histograms/)中找到部分细节。

在使用近似直方图之前，请注意以下几点：

- 正如原始论文所指出的，该近似方法没有形式化的误差边界。实际上，如果分布存在偏斜，近似结果会变差。
- 该算法依赖于顺序，因此同一个查询的结果可能会因结果合并顺序的不同而有所变化。
- 一般来说，只有当到达的数据随机分布时，该算法才能很好地工作（即如果数据点在某一列中恰好有序排列，近似结果将非常糟糕）。
- 我们以精度换取聚合速度，在合并直方图时采取了一些捷径。如果数据具有某种顺序，或分布存在长尾，这可能导致病态情况。通过提高 sketch 的分辨率来获得所需精度，通常成本更低。

话虽如此，当平均值不够理想时，这些 sketch 仍可用于获得一阶近似。假设你的段中大多数行包含的数据点数少于直方图的分辨率，那么你应该可以将其用于监控目的，并通过几百个质心检测到有意义的变化。若要在数百万行数据上获得较好的 95 百分位数精度，你可能需要使用数千个质心，特别是在存在长尾的情况下，因为近似误差在那里会更大。

### 在摄取时创建近似直方图 sketch {#creating-approximate-histogram-sketches-at-ingestion-time}

要使用该功能，必须在索引时包含 "approxHistogram" 或 "approxHistogramFold" 聚合器。摄取聚合器只能应用于数值。如果使用 "approxHistogram"，则缺少该值的输入行将被视为值为 0；而使用 "approxHistogramFold" 时，此类行将被忽略。

若要查询结果，查询中必须包含 "approxHistogramFold" 聚合器。

```json
{
  "type" : "approxHistogram or approxHistogramFold (at ingestion time), approxHistogramFold (at query time)",
  "name" : <output_name>,
  "fieldName" : <metric_name>,
  "resolution" : <integer>,
  "numBuckets" : <integer>,
  "lowerLimit" : <float>,
  "upperLimit" : <float>
}
```

|属性                 |描述                   |默认值                           |
|-------------------------|------------------------------|----------------------------------|
|`resolution`             |要存储的质心（数据点）数量。分辨率越高，结果越精确，但计算速度越慢。|50|
|`numBuckets`             |结果直方图的输出分桶数量。分桶区间是动态的，基于底层数据的范围。如需更精细地控制分桶方案，请使用后聚合器。|7|
|`lowerLimit`/`upperLimit`|将近似限制在给定范围内。超出该范围的值将被聚合为两个质心。超出该范围的值的计数仍会被保留。 |-INF/+INF|
|`finalizeAsBase64Binary` |如果为 true，则最终化后的聚合器值为 Base64 编码的字节数组，其中包含直方图的序列化形式。如果为 false，则最终化后的聚合器值为直方图的 JSON 表示。|false|

## 固定分桶直方图 {#fixed-buckets-histogram}

固定分桶直方图聚合器会在数值列上构建直方图，并在指定的值范围内划分出大小相等的分桶。超出范围的值会根据用户指定的离群值处理模式进行处理。

该直方图支持 min/max/分位数后聚合器以及[固定分桶直方图计数后聚合器](#fixed-buckets-histogram-counts-post-aggregator)，但不支持分桶类后聚合器。

### 适用场景 {#when-to-use}

固定分桶直方图的准确性和实用性高度依赖于数据本身；提供该功能是为了支持特殊用例：用户对被聚合的数据有大量先验信息，并且知道固定分桶实现适用于该场景。

对于一般的直方图和分位数用例，建议使用 [DataSketches Quantiles Sketch](../extensions-core/datasketches-quantiles.md) 扩展。

### 属性 {#properties}


|属性                 |描述                   |默认值                           |
|-------------------------|------------------------------|----------------------------------|
|`type`|聚合器的类型。必须为 `fixedBucketsHistogram`。|无默认值，必须指定|
|`name`|聚合器的列名。|无默认值，必须指定|
|`fieldName`|聚合器输入的列名。|无默认值，必须指定|
|`lowerLimit`|直方图的下限。 |无默认值，必须指定|
|`upperLimit`|直方图的上限。 |无默认值，必须指定|
|`numBuckets`|直方图的分桶数量。范围 [lowerLimit, upperLimit) 将被划分为 `numBuckets` 个大小相等的区间。|10|
|`outlierHandlingMode`|指定如何处理超出 [lowerLimit, upperLimit) 范围的值。支持的模式有 "ignore"、"overflow" 和 "clip"。更多详情请参阅[离群值处理模式](#outlier-handling-modes)。|无默认值，必须指定|
|`finalizeAsBase64Binary`|如果为 true，则最终化后的聚合器值为 Base64 编码的字节数组，其中包含直方图的[序列化形式](#serialization-formats)。如果为 false，则最终化后的聚合器值为直方图的 JSON 表示。|false|

下面展示了一个聚合器规范示例：

```json
{
  "type" : "fixedBucketsHistogram",
  "name" : <output_name>,
  "fieldName" : <metric_name>,
  "numBuckets" : <integer>,
  "lowerLimit" : <double>,
  "upperLimit" : <double>,
  "outlierHandlingMode": <mode>
}
```

### 离群值处理模式 {#outlier-handling-modes}

离群值处理模式指定了对直方图范围之外的值应如何处理。支持以下三种模式：

- `ignore`：丢弃离群值。
- `overflow`：直方图会统计离群值的数量，可通过 `lowerOutlierCount` 和 `upperOutlierCount` 字段获取。
- `clip`：离群值会被裁剪到 `lowerLimit` 或 `upperLimit`，并计入直方图。

如果你不关心离群值，从性能角度看 `ignore` 是成本最低的选项。目前各模式之间的存储大小没有差异。

### 输出字段 {#output-fields}

直方图聚合器的输出对象包含以下字段：

- `lowerLimit`：直方图的下限
- `upperLimit`：直方图的上限
- `numBuckets`：直方图的分桶数量
- `outlierHandlingMode`：离群值处理模式
- `count`：直方图中包含的值的总数，不包括离群值
- `lowerOutlierCount`：低于 `lowerLimit` 的离群值计数。仅当离群值模式为 `overflow` 时使用。
- `upperOutlierCount`：高于 `upperLimit` 的离群值计数。仅当离群值模式为 `overflow` 时使用。
- `missingValueCount`：直方图中看到的 null 值计数。
- `max`：直方图中看到的最大值。不包括离群值。
- `min`：直方图中看到的最小值。不包括离群值。
- `histogram`：长整型数组，长度为 `numBuckets`，包含各分桶的计数

默认情况下，查询会将该对象返回为一个不是有效 JSON 的字符串。若要以数组形式获取分桶计数，请使用[固定分桶直方图计数后聚合器](#fixed-buckets-histogram-counts-post-aggregator)，或在 SQL 中使用 [`FIXED_BUCKETS_HISTOGRAM_COUNTS` 函数](#sql-functions)。

### 摄取已有的直方图 {#ingesting-existing-histograms}

也可以摄取已有的固定分桶直方图。输入必须是 Base64 字符串，编码的是包含序列化直方图对象的字节数组。"完整"和"稀疏"两种格式均可使用。详见下方的[序列化格式](#serialization-formats)。

### 序列化格式 {#serialization-formats}

#### 完整序列化格式 {#full-serialization-format}

该格式在序列化内容中包含完整的直方图分桶计数数组。

```
byte: serialization version, must be 0x01
byte: encoding mode, 0x01 for full
double: lowerLimit
double: upperLimit
int: numBuckets
byte: outlier handling mode (0x00 for `ignore`, 0x01 for `overflow`, and 0x02 for `clip`)
long: count, total number of values contained in the histogram, excluding outliers
long: lowerOutlierCount
long: upperOutlierCount
long: missingValueCount
double: max
double: min
array of longs: bucket counts for the histogram
```

#### 稀疏序列化格式 {#sparse-serialization-format}

该格式将直方图分桶计数表示为 (bucketNum, count) 对。当直方图中有值的分桶少于一半时，使用该序列化格式。

```
byte: serialization version, must be 0x01
byte: encoding mode, 0x02 for sparse
double: lowerLimit
double: upperLimit
int: numBuckets
byte: outlier handling mode (0x00 for `ignore`, 0x01 for `overflow`, and 0x02 for `clip`)
long: count, total number of values contained in the histogram, excluding outliers
long: lowerOutlierCount
long: upperOutlierCount
long: missingValueCount
double: max
double: min
int: number of following (bucketNum, count) pairs
sequence of (int, long) pairs:
  int: bucket number
  count: bucket count
```

### 合并具有不同分桶方案的直方图 {#combining-histograms-with-different-bucketing-schemes}

可以将两个具有不同分桶方案（lowerLimit、upperLimit、numBuckets）的直方图合并在一起。

"左侧"直方图的分桶方案会被保留（即运行查询时，查询中直方图聚合器指定的分桶方案会被保留）。

合并时，我们假设值在"右侧"直方图的分桶内均匀分布。

当右侧直方图包含离群值（使用 `overflow` 模式时），我们假设右侧直方图中计数的所有离群值在左侧直方图中也都是离群值。

出于性能和精度的考虑，如果可能，建议避免聚合分桶方案不同的直方图。

### 空值处理 {#null-handling}

Druid 会在直方图的 `missingValueCount` 字段中记录空值。

## 直方图后聚合器 {#histogram-post-aggregators}

后聚合器用于将不透明的近似直方图 sketch 转换为分桶后的直方图表示，并计算各种分布指标，例如分位数、最小值和最大值。

### 等宽分桶后聚合器 {#equal-buckets-post-aggregator}

计算近似直方图的可视化表示，使用给定数量的等宽分箱。
分桶区间基于底层数据的范围。该聚合器不支持固定分桶直方图。

```json
{
  "type": "equalBuckets",
  "name": "<output_name>",
  "fieldName": "<aggregator_name>",
  "numBuckets": <count>
}
```

### 分桶后聚合器 {#buckets-post-aggregator}

根据给定的初始断点、偏移量和分桶大小，计算可视化表示。

分桶大小决定分箱区间的宽度。

偏移量决定分箱区间对齐的值。

该聚合器不支持固定分桶直方图。

```json
{
  "type": "buckets",
  "name": "<output_name>",
  "fieldName": "<aggregator_name>",
  "bucketSize": <bucket_size>,
  "offset": <offset>
}
```

### 自定义分桶后聚合器 {#custom-buckets-post-aggregator}

根据给定的分界点计算近似直方图的可视化表示，分箱按这些分界点划分。

该聚合器不支持固定分桶直方图。

```json
{ "type" : "customBuckets", "name" : <output_name>, "fieldName" : <aggregator_name>,
  "breaks" : [ <value>, <value>, ... ] }
```

### min 后聚合器 {#min-post-aggregator}

返回底层近似直方图或固定分桶直方图聚合器的最小值

```json
{ "type" : "min", "name" : <output_name>, "fieldName" : <aggregator_name> }
```

### max 后聚合器 {#max-post-aggregator}

返回底层近似直方图或固定分桶直方图聚合器的最大值

```json
{ "type" : "max", "name" : <output_name>, "fieldName" : <aggregator_name> }
```

#### 分位数后聚合器 {#quantile-post-aggregator}

基于底层近似直方图或固定分桶直方图聚合器计算单个分位数

```json
{ "type" : "quantile", "name" : <output_name>, "fieldName" : <aggregator_name>,
  "probability" : <quantile> }
```

#### 分位数数组后聚合器 {#quantiles-post-aggregator}

基于底层近似直方图或固定分桶直方图聚合器计算分位数数组

```json
{ "type" : "quantiles", "name" : <output_name>, "fieldName" : <aggregator_name>,
  "probabilities" : [ <quantile>, <quantile>, ... ] }
```

### 固定分桶直方图计数后聚合器 {#fixed-buckets-histogram-counts-post-aggregator}

以长整型数组的形式返回底层固定分桶直方图聚合器的分桶计数，数组长度为 `numBuckets`，按从最低分桶到最高分桶排序。该数组不包括离群值计数和空值计数。该后聚合器不支持近似直方图。

```json
{ "type" : "fixedBucketsHistogramCounts", "name" : <output_name>, "fieldName" : <aggregator_name> }
```

## SQL 函数 {#sql-functions}

以下 SQL 函数可用于固定分桶直方图：

|函数|说明|
|--------|-----|
|`APPROX_QUANTILE_FIXED_BUCKETS(expr, probability, numBuckets, lowerLimit, upperLimit, [outlierHandlingMode])`|计算近似分位数的聚合函数。`expr` 可以是数值表达式或固定分桶直方图列。|
|`FIXED_BUCKETS_HISTOGRAM(expr, numBuckets, lowerLimit, upperLimit, [outlierHandlingMode])`|构建固定分桶直方图的聚合函数，与 `fixedBucketsHistogram` 聚合器相同。`expr` 可以是数值表达式或固定分桶直方图列。`outlierHandlingMode` 默认为 `'ignore'`。返回本页所述[序列化格式](#serialization-formats)的 Base64 字符串形式的直方图。|
|`FIXED_BUCKETS_HISTOGRAM_COUNTS(expr)`|标量函数，以 `ARRAY<BIGINT>` 的形式返回固定分桶直方图的分桶计数，与[固定分桶直方图计数后聚合器](#fixed-buckets-histogram-counts-post-aggregator)相同。`expr` 必须是 `FIXED_BUCKETS_HISTOGRAM` 聚合。|

例如，以下查询会按 `service` 合并 `latency_histogram` 列中存储的直方图，并返回 100 个分桶中每个分桶的值计数：

```sql
SELECT
  "service",
  FIXED_BUCKETS_HISTOGRAM_COUNTS(
    FIXED_BUCKETS_HISTOGRAM("latency_histogram", 100, 0, 1000)
  ) AS "latency_counts"
FROM "requests"
GROUP BY "service"
```
