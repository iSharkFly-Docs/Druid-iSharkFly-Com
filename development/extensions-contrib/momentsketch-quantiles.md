---
title: "Moment Sketches for Approximate Quantiles module"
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

# 用于近似分位数模块的 Moment Sketch

本模块提供基于 [momentsketch](https://github.com/stanford-futuredata/momentsketch) 库的聚合器，用于近似分位数查询。
与传统 sketch 相比，momentsketch 以更少的空间和聚合时间开销提供粗略的分位数估计，通过从已计算的统计量重建分布，其性能接近计数和求和。

要使用此 Apache Druid 扩展，请在扩展加载列表中[包含](../../configuration/extensions.md#loading-extensions)它。

### 聚合器 {#aggregator}

聚合的结果是一个 momentsketch，它是所有从原始数据构建或从段中读取的 sketch 的并集。

`momentSketch` 聚合器处理原始数据，而在聚合预先计算的 sketch 时应使用 `momentSketchMerge` 聚合器。

```json
{
  "type" : <aggregator_type>,
  "name" : <output_name>,
  "fieldName" : <input_name>,
  "k" : <int>,
  "compress" : <boolean>
 }
```

|属性|描述|是否必需|
|--------|-----------|---------|
|type|所需聚合器的类型。可为 "momentSketch" 或 "momentSketchMerge" |是|
|name|计算结果（输出）名称的字符串。|是|
|fieldName|输入字段名称的字符串（可以包含 sketch 或原始数值）。|是|
|k|决定 sketch 精度和大小的参数。k 越大，精度越高，但存储 sketch 所需的空间越多。通常可用范围为 [3,15] |否，默认为 13。|
|compress|聚合器是否使用 arcsinh 压缩数值的标志。可以提高对偏斜和长尾分布的稳健性，但会略微降低较均匀分布的精度。| 否，默认为 true|

### 后聚合器 {#post-aggregators}

用户可以对 `momentSketch` 或 `momentSketchMerge` 聚合器创建的 sketch 使用 `momentSketchSolveQuantiles` 后聚合器，查询一组分位数。

```json
{
  "type"  : "momentSketchSolveQuantiles",
  "name" : <output_name>,
  "field" : <reference to moment sketch>,
  "fractions" : <array of doubles in [0,1]>
}
```

用户还可以查询分布的最小值或最大值：

```json
{
  "type" : "momentSketchMin" | "momentSketchMax",
  "name" : <output_name>,
  "field" : <reference to moment sketch>,
}
```

### 示例 {#example}
作为在摄取时预聚合 sketch 的查询示例，可以在摄取时设置如下聚合器：

```json
{
  "type": "momentSketch",
  "name": "sketch",
  "fieldName": "value",
  "k": 10,
  "compress": true
}
```

然后使用以下聚合器和后聚合器进行查询：

```json
{
  "aggregations": [{
    "type": "momentSketchMerge",
    "name": "sketch",
    "fieldName": "sketch",
    "k": 10,
    "compress": true
  }],
  "postAggregations": [
  {
    "type": "momentSketchSolveQuantiles",
    "name": "quantiles",
    "fractions": [0.1, 0.5, 0.9],
    "field": {
      "type": "fieldAccess",
      "fieldName": "sketch"
    }
  },
  {
    "type": "momentSketchMin",
    "name": "min",
    "field": {
      "type": "fieldAccess",
      "fieldName": "sketch"
    }
  }]
}
```
