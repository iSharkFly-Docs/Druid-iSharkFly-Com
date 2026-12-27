---
title: "压缩大十进制数"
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

# 压缩大十进制数

## 概述 {#overview}
**Compressed Big Decimal** 是一个扩展，提供可变的大十进制数值，可用于累加数值，且不会损失精度，也无需重新分配内存。该类型适用于对精度要求更高的应用场景，例如金融应用和基于货币的交易，有助于进行绝对精度的大数运算。它可以避免舍入误差，否则大额资金可能因此而损失。

累加要求两个数具有相同的小数位数（scale），但不要求它们的大小相同。如果被累加的值底层数组比当前值（即结果）更大，则高位会被丢弃，这与将 long 加到 int 上并将结果存入 int 时的情况类似。压缩大十进制数使用内嵌数组来保存其数据。

压缩大十进制数是一种基于 Java 中 BigDecimal 的绝对数值复合类型。它支持 Java BigDecimal 所支持的全部功能。Java BigDecimal 是不可变的，以避免大量垃圾回收问题。而压缩大十进制数需要能够在累加器中修改其值。

#### 该扩展提供的主要增强功能： {#main-enhancements-provided-by-this-extension}
1. 功能：支持以更高精度修改大十进制类型的值
2. 精度：在十进制运算中提供更高的精确度

## 运维 {#operations}
要使用该扩展，请确保在配置文件中[加载](../../configuration/extensions.md#loading-extensions) `druid-compressed-bigdecimal`。

## 配置 {#configuration}
目前没有专属于 Compressed Big Decimal 的配置属性。

## 限制 {#limitations}
* 当被累加的值底层数组比当前值（即结果）更大时，Compressed Big Decimal 无法给出正确的结果，高位会被丢弃，这与将 long 加到 int 上并将结果存入 int 时的情况类似。


### 摄取规范： {#ingestion-spec}
* 摄取规范中的大多数属性源自 [摄取规范](../../ingestion/index.md) / [数据格式](../../ingestion/data-formats.md)


|属性|描述|是否必需|
|--------|-----------|---------|
|metricsSpec|指标规范。在指标规范中指定指标的详细信息（例如名称）时，类型应指定为 compressedBigDecimal|是|

### 查询规范： {#query-spec}
* 查询规范中的大多数属性源自 [groupBy 查询](../../querying/groupbyquery.md) / [timeseries](../../querying/timeseriesquery.md)，具体请参阅这些查询类型的文档。

|属性|描述|是否必需|
|--------|-----------|---------|
|queryType|该字符串应始终为 "groupBy" 或 "timeseries"；这是 Druid 判断如何解释查询时首先查看的属性。|是|
|dataSource|定义要查询的数据源的字符串或对象，与关系数据库中的表非常相似。更多信息请参阅 [DataSource](../../querying/datasource.md)。|是|
|dimensions|[DimensionSpec](../../querying/dimensionspecs.md) 的 JSON 列表（注意，该属性是可选的）|否|
|limitSpec|参见 [LimitSpec](../../querying/limitspec.md)|否|
|having|参见 [Having](../../querying/having.md)|否|
|granularity|周期粒度；参见[周期粒度](../../querying/granularities.md#period-granularities)|是|
|filter|参见[过滤器](../../querying/filters.md)|否|
|aggregations|聚合构成平均器的输入；参见[聚合](../../querying/aggregations.md)。对于 compressedBigDecimal 类型，聚合必须按如下方式指定类型、小数位数（scale）和大小（size）：```"aggregations": [{"type": "compressedBigDecimal","name": "..","fieldName": "..","scale": [Numeric],"size": [Numeric]}```。示例请参阅“示例”部分的查询示例。|是|
|postAggregations|仅支持以聚合作为输入；参见[后聚合](../../querying/post-aggregations.md)|否|
|intervals|表示 ISO-8601 时间间隔的 JSON 对象。它定义了查询运行的时间范围。|是|
|context|可用于指定某些标志的附加 JSON 对象。|否|

## 示例 {#examples}

假设数据如下：

|日期|商品|销售金额|
|--------|-----------|---------|

```
20201208,ItemA,0.0
20201208,ItemB,10.000000000
20201208,ItemA,-1.000000000
20201208,ItemC,9999999999.000000000
20201208,ItemB,5000000000.000000005
20201208,ItemA,2.0
20201208,ItemD,0.0
```

摄取规范语法：

```json
{
	"type": "index_parallel",
	"spec": {
		"dataSchema": {
			"dataSource": "invoices",
			"timestampSpec": {
				"column": "timestamp",
				"format": "yyyyMMdd"
			},
			"dimensionsSpec": {
				"dimensions": [{
					"type": "string",
					"name": "itemName"
				}]
			},
			"metricsSpec": [{
				"name": "saleAmount",
				"type": "compressedBigDecimalSum",
				"fieldName": "saleAmount"
			}],
			"transformSpec": {
				"filter": null,
				"transforms": []
			},
			"granularitySpec": {
				"type": "uniform",
				"rollup": false,
				"segmentGranularity": "DAY",
				"queryGranularity": "none",
				"intervals": ["2020-12-08/2020-12-09"]
			}
		},
		"ioConfig": {
			"type": "index_parallel",
			"inputSource": {
				"type": "local",
				"baseDir": "/home/user/sales/data/staging/invoice-data",
				"filter": "invoice-001.20201208.txt"
			},
			"inputFormat": {
				"type": "tsv",
                                "delimiter": ",",
                                "skipHeaderRows": 0,
				"columns": [
						"timestamp",
						"itemName",
						"saleAmount"
					]
			}
		},
		"tuningConfig": {
			"type": "index_parallel"
		}
	}
}
```

基于 SQL 的摄取示例查询：
```sql

REPLACE INTO "bigdecimal" OVERWRITE ALL
WITH "ext" AS (
  SELECT *
  FROM TABLE(
    EXTERN(
      '{"type":"local","baseDir":""/home/user/sales/data/staging/invoice-data","filter":"invoice-001.20201208.txt"}',
      '{"type":"csv","findColumnsFromHeader":false,"columns":["timestamp","itemName","saleAmount"]}',
      '[{"name":"timestamp","type":"string"},{"name":"itemName","type":"string"},{"name":"saleAmount","type":"double"}]'
    )
  ) 
)
SELECT
  TIME_PARSE(TRIM("timestamp")) AS "__time",
  "itemName",
  BIG_SUM("saleAmount") as amount
FROM "ext"
group by TIME_PARSE(TRIM("timestamp")) , itemName
PARTITIONED BY DAY
```


### Group By 查询示例 {#group-by-query-example}

按全部数据对销售额进行 groupBy 计算。

查询语法：

```json
{
    "queryType": "groupBy",
    "dataSource": "invoices",
    "granularity": "ALL",
    "dimensions": [
    ],
    "aggregations": [
        {
            "type": "compressedBigDecimalSum",
            "name": "saleAmount",
            "fieldName": "saleAmount",
            "scale": 9,
            "size": 3

        }
    ],
    "intervals": [
        "2020-01-08T00:00:00.000Z/P1D"
    ]
}
```

结果：

```json
[ {
  "version" : "v1",
  "timestamp" : "2020-12-08T00:00:00.000Z",
  "event" : {
    "revenue" : 15000000010.000000005
  }
} ]
```

如果使用 *doubleSum* 代替 *compressedBigDecimalSum*，结果将是：

```json
[ {
  "timestamp" : "2020-12-08T00:00:00.000Z",
  "result" : {
    "revenue" : 1.500000001E10
  }
} ]
```
如上所示，精度丢失了，并可能导致资金损失。

### TimeSeries 查询示例 {#timeseries-query-example}

查询语法：

```json
{
    "queryType": "timeseries",
    "dataSource": "invoices",
    "granularity": "ALL",
    "aggregations": [
        {
            "type": "compressedBigDecimalSum",
            "name": "revenue",
            "fieldName": "revenue",
            "scale": 9,
            "size": 3
        }
    ],
    "filter": {
        "type": "not",
        "field": {
            "type": "selector",
            "dimension": "itemName",
            "value": "ItemD"
        }
    },
    "intervals": [
        "2020-12-08T00:00:00.000Z/P1D"
    ]
}
```

结果：

```json
[ {
  "timestamp" : "2020-12-08T00:00:00.000Z",
  "result" : {
    "revenue" : 15000000010.000000005
  }
} ]
```

### 支持的查询函数 {#supported-query-functions}

原生聚合函数：

 * `compressedBigDecimalSum`
 * `compressedBigDecimalMin`
 * `compressedBigDecimalMax`

SQL 聚合函数：
 * `big_sum()`
 * `big_min()`
 * `big_max()`

