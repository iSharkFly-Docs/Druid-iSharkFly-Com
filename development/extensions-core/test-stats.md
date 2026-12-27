---
title: "测试统计聚合器"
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

# 测试统计聚合器

Apache&circledR; Druid 的 `druid-stats` 扩展包含用于计算检验统计量（包括 z 分数和 p 值）的聚合器。
有关数学背景和细节，请参阅 [Democratizing Experimentation Data for Product Innovations](https://medium.com/paypal-tech/democratizing-experimentation-data-for-product-innovations-8b6e1cf40c27)。

要使用这些聚合器，请确保加载了 `druid-stats` 扩展。

## 双样本 z 检验的 Z 分数后聚合器 {#z-score-for-two-sample-ztests-post-aggregator}

更多细节请参阅 [Making Sense of the Two-Proportions Test](https://www.isixsigma.com/hypothesis-testing/making-sense-two-proportions-test/) 和 [An Introduction to Statistics: Comparing Two Means](https://userweb.ucs.louisiana.edu/~jcb0773/Berry_statbook/427bookall-August2024.pdf)。

```
z = (p1 - p2) / S.E.  (assuming null hypothesis is true)
```

p1 和 p2 的含义见下文。
请注意，S.E. 表示标准误差，其中

```
`S.E. = sqrt{ p1 * ( 1 - p1 )/n1 + p2 * (1 - p2)/n2) }`
```
（p1 – p2）是两个样本比例之间的观测差值。

### zscore2sample 后聚合器 {#zscore2sample-post-aggregator}

* **`zscore2sample`**：使用双样本 z 检验计算 z 分数，同时将二元变量（***例如*** 成功与否）转换为连续变量（***例如*** 转化率）。

```json
{
  "type": "zscore2sample",
  "name": "<output_name>",
  "successCount1": <post_aggregator> success count of sample 1,
  "sample1Size": <post_aggregaror> sample 1 size,
  "successCount2": <post_aggregator> success count of sample 2,
  "sample2Size" : <post_aggregator> sample 2 size
}
```

请注意，该后聚合器会将两个总体比例的二元变量转换为连续变量。具体来说：

p1 = (successCount1) / (sample size 1)

p2 = (successCount2) / (sample size 2)

### pvalue2tailedZtest 后聚合器 {#pvalue2tailedztest-post-aggregator}

* **`pvalue2tailedZtest`**：根据 z 分数计算双侧 z 检验的 p 值
    - ***pvalue2tailedZtest(zscore)*** - 输入为 z 分数，可使用 zscore2sample 后聚合器计算得到

```json
{
  "type": "pvalue2tailedZtest",
  "name": "<output_name>",
  "zScore": <zscore post_aggregator>
}
```

## 使用示例 {#example-usage}

在本示例中，我们使用 zscore2sample 后聚合器计算 z 分数，然后将 z 分数传给 pvalue2tailedZtest 后聚合器以计算 p 值。

JSON 查询示例如下：

```json
{
  ...
    "postAggregations" : {
    "type"   : "pvalue2tailedZtest",
    "name"   : "pvalue",
    "zScore" :
    {
     "type"   : "zscore2sample",
     "name"   : "zscore",
     "successCount1" :
       { "type"   : "constant",
         "name"   : "successCountFromPopulation1Sample",
         "value"  : 300
       },
     "sample1Size" :
       { "type"   : "constant",
         "name"   : "sampleSizeOfPopulation1",
         "value"  : 500
       },
     "successCount2":
       { "type"   : "constant",
         "name"   : "successCountFromPopulation2Sample",
         "value"  : 450
       },
     "sample2Size" :
       { "type"   : "constant",
         "name"   : "sampleSizeOfPopulation2",
         "value"  : 600
       }
     }
    }
}

```
