---
title: "DataSketches Theta Sketch 模块"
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

# DataSketches Theta Sketch 模块

该模块提供基于 [Apache DataSketches](https://datasketches.apache.org/) 库中 Theta sketch 的 Apache&circledR; Druid 聚合器。
Sketch 算法是近似的。更多信息请参阅 DataSketches 文档中的[精度](https://datasketches.apache.org/docs/Theta/ThetaAccuracy.html)。

在摄取时，Theta sketch 聚合器会创建 Theta sketch 对象并存储在 Druid 段中。从逻辑上讲，Theta sketch 对象可以看作一种集合（Set）数据结构。在查询时，sketch 会被读取并聚合（求并集）。最终，默认情况下，你将得到 sketch 对象中唯一条目数量的估计值。你可以使用后聚合器，对同一行中的 sketch 列执行并集、交集或差集运算。

请注意，你可以对并非通过同一聚合器摄取的列使用 `thetaSketch` 聚合器。它将返回该列基数的估计值。建议在摄取时也使用它，以加快查询速度。

要使用该聚合器，请确保在配置文件中[加载](../../configuration/extensions.md#loading-extensions)该扩展：

```
druid.extensions.loadList=["druid-datasketches"]
```

有关 Druid 支持的其他 sketch 类型，请参阅 [DataSketches 扩展](datasketches-extension.md)。

## 聚合器 {#aggregator}

```json
{
  "type" : "thetaSketch",
  "name" : <output_name>,
  "fieldName" : <metric_name>,
  "isInputThetaSketch": false,
  "size": 16384
 }
```

|属性|描述|是否必需？|
|--------|-----------|---------|
|`type`|该字符串应始终为 "thetaSketch"|是|
|`name`|表示用于存储 sketch 值的输出列的字符串。|是|
|`fieldName`|摄取时使用的聚合器名称的字符串。|是|
|`isInputThetaSketch`|仅当输入数据包含 Theta sketch 对象时，才在摄取时将其设置为 true。这适用于在 Druid 之外使用 DataSketches（例如使用 Pig 或 Hive）生成待摄取数据的情况。|否，默认为 false|
|`size`|必须为 2 的幂。在内部，size 指 sketch 对象保留的最大条目数。size 越大，精度越高，但存储 sketch 所需的空间也越多。使用某个 size 进行索引后，Druid 会将 sketch 持久化到段中。在查询时，你必须使用大于或等于摄取时 size 的值。详见 [DataSketches 网站](https://datasketches.apache.org/docs/Theta/ThetaSize)。对于大多数用例，建议使用默认值。|否，默认为 16384|
|`shouldFinalize`|返回表示估计值的最终 double 类型，而不是中间的 sketch 类型本身。除了控制该聚合器的最终化外，你还可以通过查询上下文参数 [`finalize`](../../querying/query-context-reference.md) 和 [`sqlFinalizeOuterSketches`](../../querying/sql-query-context.md) 控制是否对所有聚合器进行最终化。|否，默认为 `true`|

## 后聚合器 {#post-aggregators}

### Sketch 估计器 {#sketch-estimator}

```json
{
  "type"  : "thetaSketchEstimate",
  "name": <output name>,
  "field"  : <post aggregator of type fieldAccess that refers to a thetaSketch aggregator or that of type thetaSketchSetOp>
}
```

### Sketch 集合运算 {#sketch-operations}

```json
{
  "type"  : "thetaSketchSetOp",
  "name": <output name>,
  "func": <UNION|INTERSECT|NOT>,
  "fields"  : <array of fieldAccess type post aggregators to access the thetaSketch aggregators or thetaSketchSetOp type post aggregators to allow arbitrary combination of set operations>,
  "size": <16384 by default, must be max of size from sketches in fields input>
}
```

### Sketch 摘要 {#sketch-summary}

该后聚合器返回 sketch 的摘要，可用于调试。结果即调用 toString() 方法的返回值。

```json
{
  "type"  : "thetaSketchToString",
  "name": <output name>,
  "field"  : <post aggregator that refers to a Theta sketch (fieldAccess or another post aggregator)>
}
```



### 常量 Theta Sketch {#constant-theta-sketch}

你可以使用常量 Theta sketch 后聚合器添加一个 Base64 编码的常量 Theta sketch 值，以便在其他后聚合器（例如 `thetaSketchSetOp`）中使用。

```json
{
  "type"  : "thetaSketchConstant",
  "name": DESTINATION_COLUMN_NAME,
  "value"  : CONSTANT_SKETCH_VALUE
}
```

### 使用常量 Theta Sketch 的示例 {#example-using-a-constant-theta-sketch}

假设你有一个包含各类用户的数据源。使用 `filters` 和 `aggregation`，你生成了所有"足球迷"的 Theta sketch。

某第三方提供商提供了所有"板球迷"的常量 Theta sketch。你希望在 `post-aggregation` 阶段对板球迷和足球迷执行 `INTERSECT`，以找出同时对"板球"感兴趣的用户。然后，你希望使用 `thetaSketchEstimate` 计算唯一用户的数量。

```json
{
   "type":"thetaSketchEstimate",
   "name":"football_cricket_users_count",
   "field":{
      "type":"thetaSketchSetOp",
      "name":"football_cricket_fans_users_theta_sketch",
      "func":"INTERSECT",
      "fields":[
         {
            "type":"fieldAccess",
            "fieldName":"football_fans_users_theta_sketch"
         },
         {
            "type":"thetaSketchConstant",
            "name":"cricket_fans_users_theta_sketch",
            "value":"AgMDAAAazJMCAAAAAACAPzz9j7pWTMdROWGf15uY1nI="
         }
      ]
   }
}
```

## 示例 {#examples}

假设你有一个包含 (timestamp, product, user_id) 的数据集。你希望回答以下问题：

有多少唯一用户访问过产品 A？
有多少唯一用户同时访问过产品 A 和产品 B？

要回答上述问题，你可以使用以下聚合器对数据进行索引。

```json
{ "type": "thetaSketch", "name": "user_id_sketch", "fieldName": "user_id" }
```

然后，查询"有多少唯一用户访问过产品 A？"的示例如下：

```json
{
  "queryType": "groupBy",
  "dataSource": "test_datasource",
  "granularity": "ALL",
  "dimensions": [],
  "aggregations": [
    { "type": "thetaSketch", "name": "unique_users", "fieldName": "user_id_sketch" }
  ],
  "filter": { "type": "selector", "dimension": "product", "value": "A" },
  "intervals": [ "2014-10-19T00:00:00.000Z/2014-10-22T00:00:00.000Z" ]
}
```

查询"有多少唯一用户同时访问过产品 A 和 B？"的示例如下：

```json
{
  "queryType": "groupBy",
  "dataSource": "test_datasource",
  "granularity": "ALL",
  "dimensions": [],
  "filter": {
    "type": "or",
    "fields": [
      {"type": "selector", "dimension": "product", "value": "A"},
      {"type": "selector", "dimension": "product", "value": "B"}
    ]
  },
  "aggregations": [
    {
      "type" : "filtered",
      "filter" : {
        "type" : "selector",
        "dimension" : "product",
        "value" : "A"
      },
      "aggregator" :     {
        "type": "thetaSketch", "name": "A_unique_users", "fieldName": "user_id_sketch"
      }
    },
    {
      "type" : "filtered",
      "filter" : {
        "type" : "selector",
        "dimension" : "product",
        "value" : "B"
      },
      "aggregator" :     {
        "type": "thetaSketch", "name": "B_unique_users", "fieldName": "user_id_sketch"
      }
    }
  ],
  "postAggregations": [
    {
      "type": "thetaSketchEstimate",
      "name": "final_unique_users",
      "field":
      {
        "type": "thetaSketchSetOp",
        "name": "final_unique_users_sketch",
        "func": "INTERSECT",
        "fields": [
          {
            "type": "fieldAccess",
            "fieldName": "A_unique_users"
          },
          {
            "type": "fieldAccess",
            "fieldName": "B_unique_users"
          }
        ]
      }
    }
  ],
  "intervals": [
    "2014-10-19T00:00:00.000Z/2014-10-22T00:00:00.000Z"
  ]
}
```

### 留存分析示例 {#retention-analysis-example}

假设你想回答这样的问题："在特定时间段内执行过某个特定操作、并且在另一个不同时间段内也执行过另一个特定操作的唯一用户有多少？"

例如："第 1 周注册、并且在第 2 周购买过商品的唯一用户有多少？"

使用 `(timestamp, product, user_id)` 示例数据集，数据将使用上例中的以下聚合器进行索引：

```json
{ "type": "thetaSketch", "name": "user_id_sketch", "fieldName": "user_id" }
```

以下查询表达的是：

"在 2014/10/01 至 2014/10/07 期间访问过产品 A 的唯一用户中，有多少人在 2014/10/08 至 2014/10/14 这一周再次访问了产品 A？"

```json
{
  "queryType": "groupBy",
  "dataSource": "test_datasource",
  "granularity": "ALL",
  "dimensions": [],
  "filter": {
    "type": "or",
    "fields": [
      {"type": "selector", "dimension": "product", "value": "A"}
    ]
  },
  "aggregations": [
    {
      "type" : "filtered",
      "filter" : {
        "type" : "and",
        "fields" : [
          {
            "type" : "selector",
            "dimension" : "product",
            "value" : "A"
          },
          {
            "type" : "interval",
            "dimension" : "__time",
            "intervals" :  ["2014-10-01T00:00:00.000Z/2014-10-07T00:00:00.000Z"]
          }
        ]
      },
      "aggregator" :     {
        "type": "thetaSketch", "name": "A_unique_users_week_1", "fieldName": "user_id_sketch"
      }
    },
    {
      "type" : "filtered",
      "filter" : {
        "type" : "and",
        "fields" : [
          {
            "type" : "selector",
            "dimension" : "product",
            "value" : "A"
          },
          {
            "type" : "interval",
            "dimension" : "__time",
            "intervals" :  ["2014-10-08T00:00:00.000Z/2014-10-14T00:00:00.000Z"]
          }
        ]
      },
      "aggregator" : {
        "type": "thetaSketch", "name": "A_unique_users_week_2", "fieldName": "user_id_sketch"
      }
    },
  ],
  "postAggregations": [
    {
      "type": "thetaSketchEstimate",
      "name": "final_unique_users",
      "field":
      {
        "type": "thetaSketchSetOp",
        "name": "final_unique_users_sketch",
        "func": "INTERSECT",
        "fields": [
          {
            "type": "fieldAccess",
            "fieldName": "A_unique_users_week_1"
          },
          {
            "type": "fieldAccess",
            "fieldName": "A_unique_users_week_2"
          }
        ]
      }
    }
  ],
  "intervals": ["2014-10-01T00:00:00.000Z/2014-10-14T00:00:00.000Z"]
}
```
