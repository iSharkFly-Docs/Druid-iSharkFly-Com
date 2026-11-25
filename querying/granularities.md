---
title: "查询粒度"
sidebar_label: "粒度"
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

# 查询粒度

:::info
 Apache&circledR; Druid 支持两种查询语言：[Druid SQL](sql.md) 和[原生查询](querying.md)。
 本文介绍的是原生查询语言。
 关于 SQL 中可用的时间函数，请参阅
 [SQL 文档](sql-scalar.md#date-and-time-functions)。
:::

粒度决定了如何在时间维度上对数据进行分桶，即如何按小时、天、分钟等聚合数据，同时也决定了数据的存储方式。
这里介绍的粒度格式同样适用于[摄取规范](../ingestion/ingestion-spec.md#granularityspec)中 `granularitySpec` 部分的 `segmentGranularity` 和 `queryGranularity`。

例如，在[原生查询](querying.md)中可以使用时间粒度按时间对结果分桶；在摄取规范的 `dataSchema` \ [`granularitySpec`](../ingestion/ingestion-spec.md#granularityspec) 部分中，可以使用时间粒度对传入数据进行分段。

时间周期可以指定为[简单](#simple-granularities)字符串、以毫秒为单位的[时长](#duration-granularities)，或者任意 ISO8601 [周期](#period-granularities)。

### 简单粒度 {#simple-granularities}

简单粒度以字符串形式指定，并按 UTC 时间对时间戳分桶（例如，每天从 UTC 00:00 开始）。

Druid 支持以下粒度字符串：
  - `all`
  - `none`
  - `second`
  - `minute`
  - `five_minute`
  - `ten_minute`
  - `fifteen_minute`
  - `thirty_minute`
  - `hour`
  - `six_hour`
  - `eight_hour`
  - `day`
  - `week`*
  - `month`
  - `quarter` 
  - `year`

最小和最大的粒度分别是 `none` 和 `all`，说明如下：
* `all` 将所有数据放入同一个桶中。
* `none` 并不表示不分桶。它按毫秒粒度（即内部索引的粒度）对数据分桶。可以将 `none` 视为等同于 `millisecond`。
:::info
 不要在 [timeseries 查询](../querying/timeseriesquery.md)中使用 `none`：Druid 会用零填充中间的空时间桶，这意味着输出会包含所请求时间间隔内每一毫秒的结果。
:::

*避免在摄取时使用 `week` 粒度进行分区，因为周与月、年无法整齐对齐，之后很难再按更粗的粒度分区。

#### 示例： {#example}

假设 Apache&circledR; Druid 中以毫秒摄取粒度存储了以下数据：

``` json
{"timestamp": "2013-08-31T01:02:33Z", "page": "AAA", "language" : "en"}
{"timestamp": "2013-09-01T01:02:33Z", "page": "BBB", "language" : "en"}
{"timestamp": "2013-09-02T23:32:45Z", "page": "CCC", "language" : "en"}
{"timestamp": "2013-09-03T03:32:45Z", "page": "DDD", "language" : "en"}
```

使用 `hour` 粒度提交 groupBy 查询后：

``` json
{
   "queryType":"groupBy",
   "dataSource":"my_dataSource",
   "granularity":"hour",
   "dimensions":[
      "language"
   ],
   "aggregations":[
      {
         "type":"count",
         "name":"count"
      }
   ],
   "intervals":[
      "2000-01-01T00:00Z/3000-01-01T00:00Z"
   ]
}
```

将得到：

``` json
[ {
  "version" : "v1",
  "timestamp" : "2013-08-31T01:00:00.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-09-01T01:00:00.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-09-02T23:00:00.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-09-03T03:00:00.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
} ]
```

注意，所有空桶都会被丢弃。


如果将粒度改为 `day`，将得到：

``` json
[ {
  "version" : "v1",
  "timestamp" : "2013-08-31T00:00:00.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-09-01T00:00:00.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-09-02T00:00:00.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-09-03T00:00:00.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
} ]
```


如果将粒度改为 `none`，得到的结果与将其设置为摄取粒度时相同。

``` json
[ {
  "version" : "v1",
  "timestamp" : "2013-08-31T01:02:33.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-09-01T01:02:33.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-09-02T23:32:45.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-09-03T03:32:45.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
} ]
```

查询时的 `granularity` 小于[摄取时](../ingestion/ingestion-spec.md#granularityspec)设置的 `queryGranularity` 参数是没有意义的，
因为索引数据中并不包含更小粒度的信息。因此，如果查询时的粒度小于摄取时的查询粒度，
Druid 产生的结果等同于将 `granularity` 设置为 `queryGranularity`。


如果将粒度改为 `all`，所有数据都会聚合到 1 个桶中：

``` json
[ {
  "version" : "v1",
  "timestamp" : "2000-01-01T00:00:00.000Z",
  "event" : {
    "count" : 4,
    "language" : "en"
  }
} ]
```


### 时长粒度 {#duration-granularities}

时长粒度以毫秒为单位指定一个精确的时长，返回的时间戳为 UTC 时间。时长粒度的值以毫秒为单位。

时长粒度还支持指定一个可选的起点（origin），用于定义从何处开始计算时间桶（默认为 1970-01-01T00:00:00Z）。

```javascript
{"type": "duration", "duration": 7200000}
```

这会每 2 小时划分一个块。

```javascript
{"type": "duration", "duration": 3600000, "origin": "2012-01-01T00:30:00Z"}
```

这会在每个整点过半（即每小时的第 30 分钟）划分一个块。

#### 示例： {#example-1}

沿用上一个示例的数据，使用 24 小时时长提交 groupBy 查询后：

``` json
{
   "queryType":"groupBy",
   "dataSource":"my_dataSource",
   "granularity":{"type": "duration", "duration": "86400000"},
   "dimensions":[
      "language"
   ],
   "aggregations":[
      {
         "type":"count",
         "name":"count"
      }
   ],
   "intervals":[
      "2000-01-01T00:00Z/3000-01-01T00:00Z"
   ]
}
```

将得到：

``` json
[ {
  "version" : "v1",
  "timestamp" : "2013-08-31T00:00:00.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-09-01T00:00:00.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-09-02T00:00:00.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-09-03T00:00:00.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
} ]
```

如果将该粒度的 origin 设置为 `2012-01-01T00:30:00Z`：

``` javascript
   "granularity":{"type": "duration", "duration": "86400000", "origin":"2012-01-01T00:30:00Z"}
```

将得到：

``` json
[ {
  "version" : "v1",
  "timestamp" : "2013-08-31T00:30:00.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-09-01T00:30:00.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-09-02T00:30:00.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-09-03T00:30:00.000Z",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
} ]
```

注意，每个桶的时间戳都从第 30 分钟开始。

### 周期粒度 {#period-granularities}

周期粒度以 [ISO8601](https://en.wikipedia.org/wiki/ISO_8601) 格式指定，可以是年、月、周、小时、分钟和秒的任意周期组合（例如 P2W、P3M、PT1H30M、PT0.750S）。周期粒度支持指定时区，时区决定了周期边界的起始位置，以及返回时间戳所使用的时区。默认情况下，除非指定了 origin，否则年从 1 月 1 日开始，月从每月 1 日开始，周从周一开始。

时区是可选的（默认为 UTC）。origin 也是可选的（默认为给定时区下的 1970-01-01T00:00:00）。

```javascript
{"type": "period", "period": "P2D", "timeZone": "America/Los_Angeles"}
```

这会按太平洋时区的两天为一块进行分桶。

```javascript
{"type": "period", "period": "P3M", "timeZone": "America/Los_Angeles", "origin": "2012-02-01T00:00:00-08:00"}
```

这会按太平洋时区的 3 个月为一块进行分桶，其中每个三个月的季度从二月开始计算。

#### 示例 {#example-2}

沿用上一个示例的数据，如果在太平洋时区使用 1 天的周期提交 groupBy 查询：

``` json
{
   "queryType":"groupBy",
   "dataSource":"my_dataSource",
   "granularity":{"type": "period", "period": "P1D", "timeZone": "America/Los_Angeles"},
   "dimensions":[
      "language"
   ],
   "aggregations":[
      {
         "type":"count",
         "name":"count"
      }
   ],
   "intervals":[
      "1999-12-31T16:00:00.000-08:00/2999-12-31T16:00:00.000-08:00"
   ]
}
```

将得到：

``` json
[ {
  "version" : "v1",
  "timestamp" : "2013-08-30T00:00:00.000-07:00",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-08-31T00:00:00.000-07:00",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-09-02T00:00:00.000-07:00",
  "event" : {
    "count" : 2,
    "language" : "en"
  }
} ]
```

注意，每个桶的时间戳都已转换为太平洋时间。行 `{"timestamp": "2013-09-02T23:32:45Z", "page": "CCC", "language" : "en"}` 和
`{"timestamp": "2013-09-03T03:32:45Z", "page": "DDD", "language" : "en"}` 被放入同一个桶中，因为它们在太平洋时间中属于同一天。

另请注意，groupBy 查询中的 `intervals` 不会被转换为指定的时区，粒度中指定的时区只会应用于
查询结果。

如果将该粒度的 origin 设置为 `1970-01-01T20:30:00-08:00`：

``` javascript
   "granularity":{"type": "period", "period": "P1D", "timeZone": "America/Los_Angeles", "origin": "1970-01-01T20:30:00-08:00"}
```

将得到：

``` json
[ {
  "version" : "v1",
  "timestamp" : "2013-08-29T20:30:00.000-07:00",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-08-30T20:30:00.000-07:00",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-09-01T20:30:00.000-07:00",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
}, {
  "version" : "v1",
  "timestamp" : "2013-09-02T20:30:00.000-07:00",
  "event" : {
    "count" : 1,
    "language" : "en"
  }
} ]
```

注意，所指定的 `origin` 与时区无关，它只用作定位第一个粒度桶的起点。
在本例中，行 `{"timestamp": "2013-09-02T23:32:45Z", "page": "CCC", "language" : "en"}` 和 `{"timestamp": "2013-09-03T03:32:45Z", "page": "DDD", "language" : "en"}`
不在同一个桶中。

#### 支持的时区 {#supported-time-zones}
时区支持由 [Joda Time 库](http://www.joda.org)提供，它使用标准的 IANA 时区。请参阅 [Joda Time 支持的时区](http://joda-time.sourceforge.net/timezones.html)。
