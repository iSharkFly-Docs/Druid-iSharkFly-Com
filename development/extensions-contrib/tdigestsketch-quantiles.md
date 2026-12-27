---
title: "T-Digest Quantiles Sketch module"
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

# T-Digest 分位数 Sketch 模块

本模块提供基于 T-Digest 的 Apache Druid 近似 sketch 聚合器。
T-Digest (https://github.com/tdunning/t-digest) 是一种常用的数据结构，用于对分位数和修剪均值等基于秩的统计量进行精确的在线累积。
该数据结构还面向分布式聚合或 map reduce 作业等并行编程场景进行了设计，使合并两个中间 t-digest 变得简单高效。

tDigestSketch 聚合器既能从原始数值生成 sketch，也能聚合/合并由 tDigestSketch 聚合器预先生成的 T-Digest sketch。
虽然可以在查询时即时生成 sketch，但通常在摄取时生成 sketch，然后在查询时合并，性能会更好。
该模块还提供了一个后聚合器 quantilesFromTDigestSketch，可用于从 tDigestSketch 聚合器生成的 T-Digest sketch 中计算近似分位数。

要使用此聚合器，请确保在配置文件中[包含](../../configuration/extensions.md#loading-extensions)该扩展：

```
druid.extensions.loadList=["druid-tdigestsketch"]
```

### 配置 {#configuration}

可以在 `runtime.properties` 中设置以下运行时属性：

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.tdigest.maxCompression`|`tDigestSketch` 聚合器以及 `TDIGEST_GENERATE_SKETCH`/`TDIGEST_QUANTILE` SQL 函数所接受的 `compression` 参数上限。当查询指定的 compression 值超过此限制时，该值会被静默截断为 `maxCompression`。未设置时无效。|无（无上限）|

### 聚合器 {#aggregator}

聚合的结果是一个 T-Digest sketch，它是通过摄取原始数据中的数值，或合并预先生成的 T-Digest sketch 而构建的。

```json
{
  "type" : "tDigestSketch",
  "name" : <output_name>,
  "fieldName" : <metric_name>,
  "compression": <parameter that controls size and accuracy>
 }
```

示例：

```json
{
	"type": "tDigestSketch",
	"name": "sketch",
	"fieldName": "session_duration",
	"compression": 200
}
```

```json
{
	"type": "tDigestSketch",
	"name": "combined_sketch",
	"fieldName": <input-column>,
	"compression": 200
}
```

|属性|描述|是否必需|
|--------|-----------|---------|
|type|此字符串应始终为 "tDigestSketch"|是|
|name|计算结果（输出）名称的字符串。|是|
|fieldName|包含原始数值或预先生成的 T-Digest sketch 的输入字段名称的字符串。|是|
|compression|决定 sketch 精度和大小的参数。compression 越高，精度越高，但存储 sketch 所需的空间越多。设置了 `druid.tdigest.maxCompression` 时，会受其上限限制。|否，默认为 100|


### 后聚合器 {#post-aggregators}

#### 分位数 {#quantiles}

返回与给定分数数组对应的分位数数组。

```json
{
  "type"  : "quantilesFromTDigestSketch",
  "name": <output name>,
  "field"  : <post aggregator that refers to a TDigestSketch (fieldAccess or another post aggregator)>,
  "fractions" : <array of fractions>
}
```

|属性|描述|是否必需|
|--------|-----------|---------|
|type|此字符串应始终为 "quantilesFromTDigestSketch"|是|
|name|计算结果（输出）名称的字符串。|是|
|field|指向已聚合/合并的 T-Digest sketch 字段的字段引用。|是|
|fractions|由 0 到 1 之间的分数组成的非空数组|是|

示例：

```json
{
	"queryType": "groupBy",
	"dataSource": "test_datasource",
	"granularity": "ALL",
	"dimensions": [],
	"aggregations": [{
		"type": "tDigestSketch",
		"name": "merged_sketch",
		"fieldName": "ingested_sketch",
		"compression": 200
	}],
	"postAggregations": [{
		"type": "quantilesFromTDigestSketch",
		"name": "quantiles",
		"fractions": [0, 0.5, 1],
		"field": {
			"type": "fieldAccess",
			"fieldName": "merged_sketch"
		}
	}],
	"intervals": ["2016-01-01T00:00:00.000Z/2016-01-31T00:00:00.000Z"]
}
```

与 quantilesFromTDigestSketch 类似，但它接受单个分数来计算分位数。

```json
{
  "type"  : "quantileFromTDigestSketch",
  "name": <output name>,
  "field"  : <post aggregator that refers to a TDigestSketch (fieldAccess or another post aggregator)>,
  "fraction" : <value>
}
```

|属性|描述|是否必需|
|--------|-----------|---------|
|type|此字符串应始终为 "quantileFromTDigestSketch"|是|
|name|计算结果（输出）名称的字符串。|是|
|field|指向已聚合/合并的 T-Digest sketch 字段的字段引用。|是|
|fraction|0 到 1 之间的小数|是|

### SQL 函数 {#sql-functions}

加载 T-Digest 扩展后，即可使用以下 SQL 函数。

#### TDIGEST_GENERATE_SKETCH {#tdigestgeneratesketch}

对表达式生成的值构建 T-Digest sketch。
compression 参数（默认值为 100）决定 sketch 的精度和大小。
compression 越高，精度越高，但需要更多的存储空间。
设置了 `druid.tdigest.maxCompression` 时，compression 值会受其上限限制。

* **语法**：`TDIGEST_GENERATE_SKETCH(expr, [compression])`
* **默认值**：空的 Base64 编码 T-Digest sketch 字符串
* **函数类型**：[聚合](../../querying/sql-aggregations.md)

#### TDIGEST_QUANTILE {#tdigest-quantile}

对表达式生成的值构建 T-Digest sketch，并返回指定分位数的值。
compression 参数（默认值为 100）决定 sketch 的精度和大小。
compression 越高，精度越高，但需要更多的存储空间。
设置了 `druid.tdigest.maxCompression` 时，compression 值会受其上限限制。

* **语法**：`TDIGEST_QUANTILE(expr, quantileFraction, [compression])`
* **默认值**：`Double.NaN`
* **函数类型**：[聚合](../../querying/sql-aggregations.md)
