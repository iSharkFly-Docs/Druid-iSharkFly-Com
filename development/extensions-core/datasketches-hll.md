---
title: "DataSketches HLL Sketch 模块"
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

# DataSketches HLL Sketch 模块

该模块提供基于 [Apache DataSketches](https://datasketches.apache.org/) 库中 HLL sketch 的 Apache&circledR; Druid 聚合器，用于去重计数。在摄取时，该聚合器会创建 HLL sketch 对象并存储在 Druid 段中。默认情况下，Druid 在查询时读取并合并 sketch。默认结果是输入到 sketch 中的不同值数量的估计值。你还可以使用后聚合器，对同一行中的 sketch 列求并集。
你可以对任意列使用 HLL sketch 聚合器来估算其基数。

要使用该聚合器，请确保在配置文件中[加载](../../configuration/extensions.md#loading-extensions)该扩展：

```
druid.extensions.loadList=["druid-datasketches"]
```

有关 Druid 支持的其他 sketch 类型，请参阅 [DataSketches 扩展](datasketches-extension.md)。

## 聚合器 {#aggregators}

|属性|描述|是否必需？|
|--------|-----------|---------|
|`type`|[`HLLSketchBuild`](#hllsketchbuild-aggregator) 或 [`HLLSketchMerge`](#hllsketchmerge-aggregator)。|是|
|`name`|表示用于存储 sketch 值的输出列的字符串。|是|
|`fieldName`|输入字段的名称。|是|
|`lgK`|sketch 中分桶数量 K 的以 2 为底的对数，用于控制大小和精度的参数。必须在 4 到 21 之间（含）。|否，默认为 `12`|
|`tgtHllType`|目标 HLL sketch 的类型。必须为 `HLL_4`、`HLL_6` 或 `HLL_8`。|否，默认为 `HLL_4`|
|`round`|将值四舍五入为整数。仅影响查询时的行为，在摄取时会被忽略。|否，默认为 `false`|
|`shouldFinalize`|返回表示估计值的最终 double 类型，而不是中间的 sketch 类型本身。除了控制该聚合器的最终化外，你还可以通过查询上下文参数 [`finalize`](../../querying/query-context-reference.md) 和 [`sqlFinalizeOuterSketches`](../../querying/sql-query-context.md) 控制是否对所有聚合器进行最终化。|否，默认为 `true`|

:::info
 对于大多数用例，默认的 `lgK` 值已经足够；在正常情况下，将 `lgK` 设置为超过 `16` 的值，精度的提升通常极其有限。
:::

### HLLSketchBuild 聚合器 {#hllsketchbuild-aggregator}

```
{
  "type": "HLLSketchBuild",
  "name": <output name>,
  "fieldName": <metric name>,
  "lgK": <size and accuracy parameter>,
  "tgtHllType": <target HLL type>,
  "round": <false | true>
 }
```

`HLLSketchBuild` 聚合器会根据指定的输入列构建 HLL sketch 对象。在摄取时使用时，Druid 会将预先生成的 HLL sketch 对象存储在数据源中，而不是输入列的原始数据。
在查询时对现有维度应用该聚合器时，你可以通过[后聚合器](#post-aggregators)将结果列用作中间维度。

:::info
 在高基数列上创建[指标](../../ingestion/ingestion-spec.md#metricsspec)时，通常会将 `HLLSketchBuild` 与 [rollup](../../ingestion/rollup.md) 结合使用。在此示例中，`metricsSpec` 中包含一个名为 `userid_hll` 的指标。这会在摄取时对 `userid` 字段生成 HLL sketch，从而支持高性能的近似 `COUNT DISTINCT` 查询操作；当 `userid` 不再出现在 `dimensionsSpec` 中时，还能提高 roll-up 比率。

 ```
 "metricsSpec": [
   {
     "type": "HLLSketchBuild",
     "name": "userid_hll",
     "fieldName": "userid",
     "lgK": 12,
     "tgtHllType": "HLL_4"
   }
 ]
 ```

:::

### HLLSketchMerge 聚合器 {#hllsketchmerge-aggregator}

```
{
  "type": "HLLSketchMerge",
  "name": <output name>,
  "fieldName": <metric name>,
  "lgK": <size and accuracy parameter>,
  "tgtHllType": <target HLL type>,
  "round": <false | true>
}
```

你可以使用 `HLLSketchMerge` 聚合器从输入数据集中摄取预先生成的 sketch。例如，你可以设置一个批处理作业，在将数据发送到 Druid 之前生成 sketch。输入数据集中的 sketch 必须序列化为 Base64 编码的字节。然后，在原生摄取的 `metricsSpec` 中为输入列指定 `HLLSketchMerge`。

## 后聚合器 {#post-aggregators}

### Estimate {#estimate}

以 double 类型返回去重计数的估计值。

```
{
  "type": "HLLSketchEstimate",
  "name": <output name>,
  "field": <post aggregator that returns an HLL Sketch>,
  "round": <if true, round the estimate. Default is false>
}
```

### 带误差边界的估计 {#estimate-with-bounds}

从 HLL sketch 返回去重计数估计值及误差边界。
结果是一个包含三个 double 值的数组：估计值、下界和上界。
边界以给定的标准差倍数表示（可选，默认为 1）。
该值必须为整数 1、2 或 3，分别对应约 68.3%、95.4% 和 99.7% 的置信区间。

```
{
  "type": "HLLSketchEstimateWithBounds",
  "name": <output name>,
  "field": <post aggregator that returns an HLL Sketch>,
  "numStdDev": <number of standard deviations: 1 (default), 2 or 3>
}
```

### Union {#union}

```
{
  "type": "HLLSketchUnion",
  "name": <output name>,
  "fields": <array of post aggregators that return HLL sketches>,
  "lgK": <log2 of K for the target sketch>,
  "tgtHllType": <target HLL type>
}
```

### Sketch 转字符串 {#sketch-to-string}

用于调试的、可读的 sketch 摘要。

```
{
  "type": "HLLSketchToString",
  "name": <output name>,
  "field": <post aggregator that returns an HLL Sketch>
}
```
