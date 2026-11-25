---
title: "Scan 查询"
sidebar_label: "Scan"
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

# Scan 查询

:::info
 Apache&circledR; Druid 支持两种查询语言：[Druid SQL](sql.md) 和[原生查询](querying.md)。
 本文介绍的是原生查询语言中的一种查询类型。
 关于 Druid SQL 何时会使用这种查询类型，请参阅
 [SQL 文档](sql-translation.md#query-types)。
:::

Scan 查询以流式方式返回 Apache&circledR; Druid 的原始行。

除了常规用法（将 Scan 查询发送给 Broker）之外，Scan 查询也可以直接发送给 Historical 进程或流式摄取任务。
如果你需要并行获取大量数据，这会很有用。

下面是一个 Scan 查询对象示例：

```json
 {
   "queryType": "scan",
   "dataSource": "wikipedia",
   "resultFormat": "list",
   "columns":[ "__time", "isRobot", "page","added", "isAnonymous", "user", "deleted" ],
   "intervals": [
     "2016-01-01/2017-01-02"
   ],
   "batchSize":20480,
   "limit":2
 }
```

Scan 查询的主要参数如下：

|属性|描述|是否必需|
|--------|-----------|---------|
|queryType|该字符串应始终为 "scan"；Druid 首先通过它来判断如何解析查询|是|
|dataSource|定义要查询的数据源的字符串或对象，与关系型数据库中的表非常类似。更多信息参见 [DataSource](../querying/datasource.md)。|是|
|intervals|表示 ISO-8601 时间间隔的 JSON 对象，定义查询运行的时间范围。|是|
|resultFormat|结果的表示方式：list、compactedList 或 valueVector。目前仅支持 `list` 和 `compactedList`。默认为 `list`|否|
|filter|参见[过滤器](../querying/filters.md)|否|
|columns|要扫描的维度和指标的字符串数组。如果留空，则返回所有维度和指标。|否|
|batchSize|返回给客户端之前缓冲的最大行数。默认为 `20480`|否|
|limit|要返回的行数。如果不指定，则返回所有行。|否|
|offset|返回结果时跳过的行数。被跳过的行仍然需要在内部生成后再丢弃，因此把 offset 设得很大会导致查询消耗额外的资源。<br /><br />结合使用 "limit" 和 "offset" 可以实现分页。但要注意，如果底层数据源在两次获取分页之间发生了影响整体查询结果的修改，不同分页之间就不一定能对齐。|否|
|order|基于时间戳对返回行排序。支持 "ascending"、"descending" 和 "none"（默认）。目前，只有当 `columns` 字段中包含 `__time` 列，并且满足[时间排序](#time-ordering)一节所述的要求时，才支持 "ascending" 和 "descending"。|none|
|context|附加的 JSON 对象，可用于指定某些标志（参见下文的 `query context properties` 一节）。|否|

## 结果示例 {#example-results}

当 resultFormat 等于 `list` 时，结果格式如下：

```json
 [ {
  "segmentId" : "wikipedia_2016-06-27T00:00:00.000Z_2016-06-28T00:00:00.000Z_2024-12-17T13:08:03.142Z",
  "columns" : [ "__time", "isRobot", "page","added", "isAnonymous", "user", "deleted" ],
  "events" : [ {
    "__time" : 1466985611080,
    "isRobot" : "true",
    "page" : "Salo Toraut",
    "added" : 31,
    "isAnonymous" : "false",
    "user" : "Lsjbot",
    "deleted" : 0
  }, {
    "__time" : 1466985634959,
    "isRobot" : "false",
    "page" : "Bailando 2015",
    "added" : 2,
    "isAnonymous" : "true",
    "user" : "181.230.118.178",
    "deleted" : 0
  } ],
  "rowSignature" : [ {
    "name" : "__time",
    "type" : "LONG"
  }, {
    "name" : "isRobot",
    "type" : "STRING"
  }, {
    "name" : "page",
    "type" : "STRING"
  }, {
    "name" : "added",
    "type" : "LONG"
  }, {
    "name" : "isAnonymous",
    "type" : "STRING"
  }, {
    "name" : "user",
    "type" : "STRING"
  }, {
    "name" : "deleted",
    "type" : "LONG"
  } ]
} ]
```

当 resultFormat 等于 `compactedList` 时，结果格式如下：

```json
 [ {
  "segmentId" : "wikipedia_2016-06-27T00:00:00.000Z_2016-06-28T00:00:00.000Z_2024-12-17T13:08:03.142Z",
  "columns" : [ "__time", "isRobot", "isUnpatrolled", "page","added", "isNew", "delta", "isAnonymous", "user", "deleted", "namespace" ],
  "events" : [
    [ 1466985611080, "true", "Salo Toraut", 31, "false", "Lsjbot", 0 ],
    [ 1466985634959, "false", "Bailando 2015", 2, "true", "181.230.118.178", 0]
  ],
  "rowSignature" : [ {
    "name" : "__time",
    "type" : "LONG"
  }, {
    "name" : "isRobot",
    "type" : "STRING"
  }, {
    "name" : "page",
    "type" : "STRING"
  }, {
    "name" : "added",
    "type" : "LONG"
  }, {
    "name" : "isAnonymous",
    "type" : "STRING"
  }, {
    "name" : "user",
    "type" : "STRING"
  }, {
    "name" : "deleted",
    "type" : "LONG"
  } ]
} ]
```

## 时间排序 {#time-ordering}

Scan 查询目前支持基于时间戳排序。注意，使用时间排序时，结果中不会标明各行来自哪个段（`segmentId` 会显示为 `null`）。
此外，只有当结果集的 limit 小于 `druid.query.scan.maxRowsQueuedForOrdering` 行，**或者**所有被扫描的段的分区数都少于
`druid.query.scan.maxSegmentPartitionsOrderedInMemory` 时，才支持时间排序。另外，对于直接发送给 Historical 的查询，
除非指定了段列表，否则不支持时间排序。之所以有这些限制，是因为时间排序的实现使用了两种策略，如果不加限制，它们可能会消耗过多的堆内存。
Druid 会根据查询结果集的 limit 和被扫描的段数量，在每个 Historical 上分别选择以下策略之一。

1. 优先级队列（Priority Queue）：依次打开 Historical 上的每个段。每一行都会被加入一个按时间戳排序的有界优先级队列。
超出结果集 limit 的每一行都会导致时间戳最早（降序时）或最晚（升序时）的那一行出队。处理完所有行之后，
优先级队列中已排序的内容会分批以流式方式返回给 Broker。试图将过多的行加载到内存中，可能导致 Historical 节点内存不足。
`druid.query.scan.maxRowsQueuedForOrdering` 属性通过在使用时间排序时限制查询结果集的行数来防止这种情况。

2. N 路归并（N-Way Merge）：对于每个段，并行打开它的每个分区。由于每个分区中的行已经按时间排序，
因此可以对各分区的结果执行 n 路归并。这种方法不会把整个结果集保存在内存中（不像优先级队列那样），因为归并函数返回一批结果就流式返回一批。
不过，查询过多的分区同样可能导致内存占用过高，因为需要为每个分区打开解压缩和解码缓冲区。
`druid.query.scan.maxSegmentPartitionsOrderedInMemory` 限制通过在使用时间排序时限制任意时刻打开的分区数量来防止这种情况。

`druid.query.scan.maxRowsQueuedForOrdering` 和 `druid.query.scan.maxSegmentPartitionsOrderedInMemory` 都是可配置的，
可以根据硬件规格和查询的维度数量进行调优。这些配置属性也可以在查询上下文中通过 `maxRowsQueuedForOrdering` 和
`maxSegmentPartitionsOrderedInMemory` 属性覆盖（参见“查询上下文属性”一节）。

## 配置属性 {#configuration-properties}

配置属性：

|属性|描述|取值|默认值|
|--------|-----------|------|-------|
|druid.query.scan.maxRowsQueuedForOrdering|使用时间排序时返回的最大行数|[1, 2147483647] 范围内的整数|100000|
|druid.query.scan.maxSegmentPartitionsOrderedInMemory|使用时间排序时每个 Historical 扫描的最大段数|[1, 2147483647] 范围内的整数|50|


## 查询上下文属性 {#query-context-properties}

|属性|描述|取值|默认值|
|--------|-----------|------|-------|
|maxRowsQueuedForOrdering|使用时间排序时返回的最大行数。会覆盖同名配置。|[1, 2147483647] 范围内的整数|`druid.query.scan.maxRowsQueuedForOrdering`| <!-- GENERATED QUERY CONTEXT PARAMETER: maxRowsQueuedForOrdering -->
|maxSegmentPartitionsOrderedInMemory|使用时间排序时每个 Historical 扫描的最大段数。会覆盖同名配置。|[1, 2147483647] 范围内的整数|`druid.query.scan.maxSegmentPartitionsOrderedInMemory`|

查询上下文 JSON 对象示例：

```json
{
  "maxRowsQueuedForOrdering": 100001,
  "maxSegmentPartitionsOrderedInMemory": 100
}
```

## 旧版模式 {#legacy-mode}

在较早版本的 Druid 中，Scan 查询支持一种旧版模式（legacy mode），用于与 0.11 之前版本 Druid 中原有的 scan-query contrib 扩展保持协议兼容。该模式现已移除。
