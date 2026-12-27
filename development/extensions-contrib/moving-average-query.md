---
title: "移动平均查询"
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

# 移动平均查询

## 概述 {#overview}
**Moving Average Query** 是一个扩展，为 Druid 查询提供对[移动平均](https://en.wikipedia.org/wiki/Moving_average)以及其他聚合[窗口函数](https://en.wikibooks.org/wiki/Structured_Query_Language/Window_functions)的支持。

这些聚合窗口函数以标准的 Druid 聚合器作为输入，并输出称为[平均器](#averagers)的附加窗口化聚合结果。

#### 高层算法 {#high-level-algorithm}

Moving Average 将 [groupBy 查询](../../querying/groupbyquery.md)（如果没有维度，则为 [timeseries](../../querying/timeseriesquery.md)）封装在内部，以便依赖这些查询类型的成熟实现。

它分两个主要阶段运行查询：

1. 运行内层的 [groupBy](../../querying/groupbyquery.md) 或 [timeseries](../../querying/timeseriesquery.md) 查询，计算聚合器（例如每日事件计数）。
2. 在 Broker 上遍历聚合结果，计算平均器（例如每日计数的 7 天移动平均值）。

#### 该扩展提供的主要增强功能： {#main-enhancements-provided-by-this-extension}
1. 功能：扩展 Druid 查询功能（例如首次引入窗口函数）。
2. 性能：通过消除多次段扫描，提升此类移动聚合的性能。

#### 延伸阅读 {#further-reading}
[移动平均](https://en.wikipedia.org/wiki/Moving_average)

[窗口函数](https://en.wikibooks.org/wiki/Structured_Query_Language/Window_functions)

[分析函数](https://cloud.google.com/bigquery/docs/reference/standard-sql/analytic-function-concepts)


## 运维 {#operations}

### 安装 {#installation}
使用 Druid 自带的 [pull-deps](../../operations/pull-deps.md) 工具，在所有 Druid Broker 和 Router 节点上安装该[扩展](../../configuration/extensions.md#community-extensions)。

```bash
java -classpath "<your_druid_dir>/lib/*" org.apache.druid.cli.Main tools pull-deps -c org.apache.druid.extensions.contrib:druid-moving-average-query:{VERSION}
```

### 启用 {#enabling}
安装完成后，要启用该扩展，只需在 Broker 和 Router 的 `runtime.properties` 文件中，将 `druid-moving-average-query` 添加到 `druid.extensions.loadList` 中，然后重启 Broker 和 Router 节点。

例如：

```bash
druid.extensions.loadList=["druid-moving-average-query"]
```

## 配置 {#configuration}
目前没有专属于 Moving Average 的配置属性。

## 限制 {#limitations}
* movingAverage 不支持以下 groupBy 属性：`subtotalsSpec`、`virtualColumns`。
* movingAverage 不支持以下 timeseries 属性：`descending`。
* 除非另有说明，movingAverage 的平均器会将空桶和 null 聚合值视为 0。

## 查询规范 {#query-spec}
* 查询规范中的大多数属性都源自 [groupBy 查询](../../querying/groupbyquery.md)/[timeseries](../../querying/timeseriesquery.md)，具体请参阅这些查询类型的文档。

|属性|描述|是否必需|
|--------|-----------|---------|
|queryType|该字符串应始终为 "movingAverage"；这是 Druid 判断如何解释查询时首先查看的属性。|是|
|dataSource|定义要查询的数据源的字符串或对象，与关系数据库中的表非常相似。更多信息请参阅 [DataSource](../../querying/datasource.md)。|是|
|dimensions|[DimensionSpec](../../querying/dimensionspecs.md) 的 JSON 列表（注意，该属性是可选的）|否|
|limitSpec|参见 [LimitSpec](../../querying/limitspec.md)|否|
|having|参见 [Having](../../querying/having.md)|否|
|granularity|周期粒度；参见[周期粒度](../../querying/granularities.md#period-granularities)|是|
|filter|参见[过滤器](../../querying/filters.md)|否|
|aggregations|聚合构成平均器的输入；参见[聚合](../../querying/aggregations.md)|是|
|postAggregations|仅支持以聚合作为输入；参见[后聚合](../../querying/post-aggregations.md)|否|
|intervals|表示 ISO-8601 时间间隔的 JSON 对象。它定义了查询运行的时间范围。|是|
|context|可用于指定某些标志的附加 JSON 对象。|否|
|averagers|定义移动平均函数；参见[平均器](#averagers)|是|
|postAveragers|同时支持平均器和聚合作为输入；语法与 postAggregations 相同（参见[后聚合](../../querying/post-aggregations.md)）|否|

## 平均器 {#averagers}

平均器用于定义移动平均函数。平均器并不局限于求平均值，还可以提供其他类型的窗口函数，例如 MAX()/MIN()。

### 属性 {#properties}

以下属性是所有平均器共有的：

|属性|描述|是否必需|
|--------|-----------|---------|
|type|平均器类型；参见[平均器类型](#averager-types)|是|
|name|平均器名称|是|
|fieldName|输入名称（一个聚合的名称）|是|
|buckets|回溯的桶（时间周期）数量，包括当前桶。必须大于 0|是|
|cycleSize|周期大小；用于计算星期几选项；参见[周期大小（星期几）](#cycle-size-day-of-week)|否，默认为 1|


### 平均器类型： {#averager-types}

* [标准平均器](#standard-averagers)：
  * doubleMean
  * doubleMeanNoNulls
  * doubleSum
  * doubleMax
  * doubleMin
  * longMean
  * longMeanNoNulls
  * longSum
  * longMax
  * longMin

#### 标准平均器 {#standard-averagers}

这些平均器提供四种函数：

* Mean（平均值）
* MeanNoNulls（忽略空桶）
* Sum（求和）
* Max（最大值）
* Min（最小值）

**忽略 null 值**：
当时间间隔从数据集的起始时间开始时，使用 MeanNoNulls 平均器会很有用。
在这种情况下，前面的记录会忽略缺失的桶，平均值就不会被人为地拉低。
但这也意味着，在稀疏数据集中，没有数据的日子同样会被忽略。

用法示例：

```json
{ "type" : "doubleMean", "name" : <output_name>, "fieldName": <input_name> }
```

### 周期大小（星期几） {#cycle-size-day-of-week}
该可选参数用于在每个周期内只针对单个桶进行计算，而不是针对所有桶。
一个典型示例是按周划分的桶，从而得到星期几的计算结果。（其他示例：月份中的某月、一天中的某小时）。

也就是说，当使用以下参数时：

* *granularity*：period=P1D（按天）
* *buckets*：28
* *cycleSize*：7

在每条输出记录中，平均器会基于以下桶进行计算：当前桶（#0）、#7、#14、#21。
而如果不指定 cycleSize，则会基于全部 28 个桶进行计算。

## 示例 {#examples}

所有示例均基于 Druid [教程](../../tutorials/index.md)中提供的 Wikipedia 数据集。

### 基础示例 {#basic-example}

计算 Wikipedia 编辑差值的 7 桶移动平均值。

查询语法：

```json
{
  "queryType": "movingAverage",
  "dataSource": "wikipedia",
  "granularity": {
    "type": "period",
    "period": "PT30M"
  },
  "intervals": [
    "2015-09-12T00:00:00Z/2015-09-13T00:00:00Z"
  ],
  "aggregations": [
    {
      "name": "delta30Min",
      "fieldName": "delta",
      "type": "longSum"
    }
  ],
  "averagers": [
    {
      "name": "trailing30MinChanges",
      "fieldName": "delta30Min",
      "type": "longMean",
      "buckets": 7
    }
  ]
}
```

结果：

```json
[ {
   "version" : "v1",
   "timestamp" : "2015-09-12T00:30:00.000Z",
   "event" : {
     "delta30Min" : 30490,
     "trailing30MinChanges" : 4355.714285714285
   }
 }, {
   "version" : "v1",
   "timestamp" : "2015-09-12T01:00:00.000Z",
   "event" : {
     "delta30Min" : 96526,
     "trailing30MinChanges" : 18145.14285714286
   }
 }, {
...
...
...
}, {
  "version" : "v1",
  "timestamp" : "2015-09-12T23:00:00.000Z",
  "event" : {
    "delta30Min" : 119100,
    "trailing30MinChanges" : 198697.2857142857
  }
}, {
  "version" : "v1",
  "timestamp" : "2015-09-12T23:30:00.000Z",
  "event" : {
    "delta30Min" : 177882,
    "trailing30MinChanges" : 193890.0
  }
}
```

### 后平均器示例 {#post-averager-example}

计算 Wikipedia 编辑差值的 7 桶移动平均值，并计算当前时段与移动平均值之间的比率。

查询语法：

```json
{
  "queryType": "movingAverage",
  "dataSource": "wikipedia",
  "granularity": {
    "type": "period",
    "period": "PT30M"
  },
  "intervals": [
    "2015-09-12T22:00:00Z/2015-09-13T00:00:00Z"
  ],
  "aggregations": [
    {
      "name": "delta30Min",
      "fieldName": "delta",
      "type": "longSum"
    }
  ],
  "averagers": [
    {
      "name": "trailing30MinChanges",
      "fieldName": "delta30Min",
      "type": "longMean",
      "buckets": 7
    }
  ],
  "postAveragers" : [
    {
      "name": "ratioTrailing30MinChanges",
      "type": "arithmetic",
      "fn": "/",
      "fields": [
        {
          "type": "fieldAccess",
          "fieldName": "delta30Min"
        },
        {
          "type": "fieldAccess",
          "fieldName": "trailing30MinChanges"
        }
      ]
    }
  ]
}
```

结果：

```json
[ {
  "version" : "v1",
  "timestamp" : "2015-09-12T22:00:00.000Z",
  "event" : {
    "delta30Min" : 144269,
    "trailing30MinChanges" : 204088.14285714287,
    "ratioTrailing30MinChanges" : 0.7068955500319539
  }
}, {
  "version" : "v1",
  "timestamp" : "2015-09-12T22:30:00.000Z",
  "event" : {
    "delta30Min" : 242860,
    "trailing30MinChanges" : 214031.57142857142,
    "ratioTrailing30MinChanges" : 1.134692411867141
  }
}, {
  "version" : "v1",
  "timestamp" : "2015-09-12T23:00:00.000Z",
  "event" : {
    "delta30Min" : 119100,
    "trailing30MinChanges" : 198697.2857142857,
    "ratioTrailing30MinChanges" : 0.5994042624782422
  }
}, {
  "version" : "v1",
  "timestamp" : "2015-09-12T23:30:00.000Z",
  "event" : {
    "delta30Min" : 177882,
    "trailing30MinChanges" : 193890.0,
    "ratioTrailing30MinChanges" : 0.9174377224199288
  }
} ]
```


### 周期大小示例 {#cycle-size-example}

计算过去 3 小时内每个小时的前 10 分钟的平均值：

查询语法：

```json
{
  "queryType": "movingAverage",
  "dataSource": "wikipedia",
  "granularity": {
    "type": "period",
    "period": "PT10M"
  },
  "intervals": [
    "2015-09-12T00:00:00Z/2015-09-13T00:00:00Z"
  ],
  "aggregations": [
    {
      "name": "delta10Min",
      "fieldName": "delta",
      "type": "doubleSum"
    }
  ],
  "averagers": [
    {
      "name": "trailing10MinPerHourChanges",
      "fieldName": "delta10Min",
      "type": "doubleMeanNoNulls",
      "buckets": 18,
      "cycleSize": 6
    }
  ]
}
```
