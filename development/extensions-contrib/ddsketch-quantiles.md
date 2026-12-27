---
title: "DDSketches for Approximate Quantiles module"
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

# 用于近似分位数模块的 DDSketch

本模块提供基于 [DDSketch](https://github.com/datadog/sketches-java) 库的聚合器，用于近似分位数查询。DDSketch 库提供了一种快速且可完全合并、带相对误差的分位数 sketch。如果真实分位数为 100，相对误差为 1% 的 sketch 可保证分位数值位于 101 和 99 之间。对于长尾分布而言，这一特性非常重要且极具价值。这类 sketch 最适合用于精确描述长尾分布的上分位数，例如网络延迟。

要使用此 Apache Druid 扩展，请在扩展加载列表中[包含](../../configuration/extensions.md#loading-extensions)它。

```
druid.extensions.loadList=["druid-ddsketch", ...]
```

### 聚合器 {#aggregator}

聚合的结果是一个 DDSketch，它是所有从原始数据构建或从段中读取的 sketch 的并集。返回的单个数值表示所包含数据点的总数。默认聚合器类型 `ddSketch` 使用 collapsingLowestDense 策略来存储和合并 sketch。这意味着，为了以最高精度保留较大的值，sketch 会折叠并合并较低、较小的值。被折叠的桶将失去精度保证。默认桶数为 1000。只有使用相同的 relativeError 值时，sketch 才能合并。

`ddSketch` 聚合器既可以处理原始数据，也可以处理预先计算的 sketch。

```json
{
  "type" : "ddSketch",
  "name" : <output_name>,
  "fieldName" : <input_name>,
  "relativeError" : <double(0, 1)>,
  "numBins": <int>
 }
```

|属性|描述|是否必需|
|--------|-----------|---------|
|type|必须为 "ddSketch" |是|
|name|计算结果（输出）名称的字符串。|是|
|fieldName|输入字段名称的字符串（可以包含 sketch 或原始数值）。|是|
|relativeError|描述存储 sketch 的精度。必须为 0 到 1 之间的数字。|否，默认为 0.01（1% 误差）|
|numBins|sketch 允许用于描述分布的桶总数。这直接影响最大内存占用。可用桶越多，可精确计算的分位数范围就越大。相对精度为 2% 时，只需 275 个桶即可覆盖 1 毫秒到 1 分钟之间的值；覆盖 1 纳秒到 1 天之间的值则需要 800 个桶。|否，默认为 1000|


### 后聚合器 {#post-aggregators}

要计算近似分位数，请使用 `quantilesFromDDSketch` 查询一组分位数，或使用 `quantileFromDDSketch` 查询单个分位数。请对由 `ddSketch` 聚合器创建的 sketch 调用这些后聚合器。


#### quantilesFromDDSketch {#quantilesfromddsketch}

使用 `quantilesFromDDSketch` 获取多个分位数。

```json
{
  "type"  : "quantilesFromDDSketch",
  "name" : <output_name>,
  "field" : <reference to DDSketch>,
  "fractions" : <array of doubles in [0,1]>
}
```

|属性|描述|是否必需|
|--------|-----------|---------|
|type|必须为 "quantilesFromDDSketch" |是|
|name|计算结果（输出）名称的字符串。|是|
|field|已计算的 ddSketch。|是|
|fractions|要计算的分位数，为 0 到 1 之间的 double 数组|是|

#### quantileFromDDSketch {#quantilefromddsketch}

使用 `quantileFromDDSketch` 获取单个分位数。

```json
{
  "type"  : "quantileFromDDSketch",
  "name" : <output_name>,
  "field" : <reference to DDsketch>,
  "fraction" : <double [0,1]>
}
```

|属性|描述|是否必需|
|--------|-----------|---------|
|type|必须为 "quantileFromDDSketch" |是|
|name|计算结果（输出）名称的字符串。|是|
|field|已计算的 ddSketch。|是|
|fraction|要计算的分位数，为 0 到 1 之间的 double|是|


### 示例 {#example}

作为在摄取时预聚合 sketch 的查询示例，可以在摄取时设置如下聚合器：

```json
{
  "type": "ddSketch",
  "name": "sketch",
  "fieldName": "value",
  "relativeError": 0.01,
  "numBins": 1000
}
```

使用以下聚合器和后聚合器，从预聚合的 sketch 中计算分位数。

```json
{
  "aggregations": [{
    "type": "ddSketch",
    "name": "sketch",
    "fieldName": "sketch"
  }],
  "postAggregations": [
  {
    "type": "quantilesFromDDSketch",
    "name": "quantiles",
    "fractions": [0.5, 0.75, 0.9, 0.99],
    "field": {
      "type": "fieldAccess",
      "fieldName": "sketch"
    }
  }]
}
```
