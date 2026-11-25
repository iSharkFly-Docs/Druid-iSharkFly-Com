---
title: "GroupBy 查询"
sidebar_label: "GroupBy"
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

# GroupBy 查询

:::info
 Apache&circledR; Druid 支持两种查询语言：[Druid SQL](sql.md) 和[原生查询](querying.md)。
 本文介绍原生查询语言中的一种查询类型。关于 Druid SQL 何时会使用这种查询类型，
 请参阅 [SQL 文档](sql-translation.md#query-types)。
:::

这类 Apache&circledR; Druid 查询接收一个 groupBy 查询对象，并返回一个 JSON 对象数组，其中每个对象代表查询所要求的一个分组。

:::info
 注意：如果你只按时间分组进行聚合，或者对单个维度执行有序的 groupBy，除了 groupBy 之外，
 也可以考虑使用 [Timeseries](timeseriesquery.md) 和 [TopN](topnquery.md) 查询。在某些情况下，它们的性能可能更好。
 更多详情请参阅下文的[替代方案](#alternatives)。
:::

下面是一个 groupBy 查询对象的示例：

``` json
{
  "queryType": "groupBy",
  "dataSource": "sample_datasource",
  "granularity": "day",
  "dimensions": ["country", "device"],
  "limitSpec": { "type": "default", "limit": 5000, "columns": ["country", "data_transfer"] },
  "filter": {
    "type": "and",
    "fields": [
      { "type": "selector", "dimension": "carrier", "value": "AT&T" },
      { "type": "or",
        "fields": [
          { "type": "selector", "dimension": "make", "value": "Apple" },
          { "type": "selector", "dimension": "make", "value": "Samsung" }
        ]
      }
    ]
  },
  "aggregations": [
    { "type": "longSum", "name": "total_usage", "fieldName": "user_count" },
    { "type": "doubleSum", "name": "data_transfer", "fieldName": "data_transfer" }
  ],
  "postAggregations": [
    { "type": "arithmetic",
      "name": "avg_usage",
      "fn": "/",
      "fields": [
        { "type": "fieldAccess", "fieldName": "data_transfer" },
        { "type": "fieldAccess", "fieldName": "total_usage" }
      ]
    }
  ],
  "intervals": [ "2012-01-01T00:00:00.000/2012-01-03T00:00:00.000" ],
  "having": {
    "type": "greaterThan",
    "aggregation": "total_usage",
    "value": 100
  }
}
```

groupBy 查询的主要组成部分如下：

|属性|描述|是否必需|
|--------|-----------|---------|
|queryType|该字符串应始终为 "groupBy"；这是 Druid 用来确定如何解释该查询时首先查看的内容|是|
|dataSource|定义要查询的数据源的字符串或对象，与关系型数据库中的表非常相似。更多信息请参阅 [DataSource](../querying/datasource.md)。|是|
|dimensions|要执行 groupBy 的维度的 JSON 列表；也可以参阅 [DimensionSpec](../querying/dimensionspecs.md) 了解提取维度的方法。|是|
|virtualColumns|[虚拟列](./virtual-columns.md)的 JSON 列表。可以在 `dimensions`、`aggregations` 或 `postAggregations` 中引用虚拟列。|否（默认无）|
|limitSpec|请参阅 [LimitSpec](../querying/limitspec.md)。|否|
|having|请参阅 [Having](../querying/having.md)。|否|
|granularity|定义查询的粒度。请参阅[粒度](../querying/granularities.md)|是|
|filter|请参阅[过滤器](../querying/filters.md)|否|
|aggregations|请参阅[聚合](../querying/aggregations.md)|否|
|postAggregations|请参阅[后聚合](../querying/post-aggregations.md)|否|
|intervals|表示 ISO-8601 时间间隔的 JSON 对象，定义了运行查询的时间范围。|是|
|subtotalsSpec|一个由数组组成的 JSON 数组，用于针对顶层 `dimensions` 的子集分组返回额外的结果集。[下文](groupbyquery.md#more-on-subtotalsspec)会对其进行更详细的介绍。|否|
|context|一个额外的 JSON 对象，可用于指定某些标志。|否|

综上所述，上面的查询将从 `sample_datasource` 表中，针对 2012-01-01 到 2012-01-03 之间的每一天，返回 *n\*m* 个数据点（最多 5000 个），其中 n 是 `country` 维度的基数，m 是 `device` 维度的基数。对于 `country` 和 `device` 的特定分组，在过滤条件下，每个数据点包含 `total_usage` 的（long）总和（当该数据点的值大于 100 时）、`data_transfer` 的（double）总和，以及 `total_usage` 除以 `data_transfer` 的（double）结果。输出如下所示：

```json
[
  {
    "version" : "v1",
    "timestamp" : "2012-01-01T00:00:00.000Z",
    "event" : {
      "country" : <some_dim_value_one>,
      "device" : <some_dim_value_two>,
      "total_usage" : <some_value_one>,
      "data_transfer" :<some_value_two>,
      "avg_usage" : <some_avg_usage_value>
    }
  },
  {
    "version" : "v1",
    "timestamp" : "2012-01-01T00:00:12.000Z",
    "event" : {
      "dim1" : <some_other_dim_value_one>,
      "dim2" : <some_other_dim_value_two>,
      "sample_name1" : <some_other_value_one>,
      "sample_name2" :<some_other_value_two>,
      "avg_usage" : <some_other_avg_usage_value>
    }
  },
...
]
```

## 多值维度上的行为 {#behavior-on-multi-value-dimensions}

groupBy 查询可以按多值维度分组。按多值维度分组时，匹配行中的*所有*值都会被使用，每个值生成一个分组。
查询返回的分组数可能多于行数。例如，在 `tags` 维度上执行 groupBy，并使用过滤器 `"t1" AND "t3"`，将只匹配 row1，
并生成包含三个分组的结果：`t1`、`t2` 和 `t3`。如果只需要包含与过滤器匹配的值，可以使用[过滤型 dimensionSpec](dimensionspecs.md#filtered-dimensionspecs)。
这样还可以提高性能。

更多详情请参阅[多值维度](multi-value-dimensions.md)。

## subtotalsSpec 详解 {#more-on-subtotalsspec}

小计（subtotals）功能允许在单个查询中计算多个子分组。要使用此功能，请在查询中添加一个 "subtotalsSpec"，其值为子分组维度集合的列表。其中应包含 `dimensions` 属性中各维度的 `outputName`，顺序与它们在 `dimensions` 属性中出现的顺序相同（当然，你可以跳过其中一些维度）。

例如，考虑下面这样的 groupBy 查询：

```json
{
"type": "groupBy",
 ...
 ...
"dimensions": [
  {
  "type" : "default",
  "dimension" : "d1col",
  "outputName": "D1"
  },
  {
  "type" : "extraction",
  "dimension" : "d2col",
  "outputName" :  "D2",
  "extractionFn" : extraction_func
  },
  {
  "type":"lookup",
  "dimension":"d3col",
  "outputName":"D3",
  "name":"my_lookup"
  }
],
...
...
"subtotalsSpec":[ ["D1", "D2", "D3"], ["D1", "D3"], ["D3"]],
..

}
```

在上面所示 `DimensionSpec` 的前提下，subtotalsSpec 的结果相当于将三个 groupBy 查询的结果拼接在一起，这三个查询的 "dimensions" 字段分别为 `["D1", "D2", "D3"]`、`["D1", "D3"]` 和 `["D3"]`。
上述查询的响应大致如下：

```json
[
  {
    "version" : "v1",
    "timestamp" : "t1",
    "event" : { "D1": "..", "D2": "..", "D3": ".." }
    }
  },
    {
    "version" : "v1",
    "timestamp" : "t2",
    "event" : { "D1": "..", "D2": "..", "D3": ".." }
    }
  },
  ...
  ...

   {
    "version" : "v1",
    "timestamp" : "t1",
    "event" : { "D1": "..", "D2": null, "D3": ".." }
    }
  },
    {
    "version" : "v1",
    "timestamp" : "t2",
    "event" : { "D1": "..", "D2": null, "D3": ".." }
    }
  },
  ...
  ...

  {
    "version" : "v1",
    "timestamp" : "t1",
    "event" : { "D1": null, "D2": null, "D3": ".." }
    }
  },
    {
    "version" : "v1",
    "timestamp" : "t2",
    "event" : { "D1": null, "D2": null, "D3": ".." }
    }
  },
...
]
```

:::info
 请注意，未包含在某个 subtotalsSpec 分组中的维度会以 `null` 值返回。这种响应格式是自 Apache Druid 0.18.0 起的行为变化。
 在 0.17.0 及更早版本中，这类维度会被完全排除在结果之外。如果你之前依赖这种旧行为来判断某个维度是否不属于某个小计分组，
 现在可以改用 [Grouping 聚合器](aggregations.md#grouping-aggregator)。
:::


## 实现细节 {#implementation-details}

### 内存调优与资源限制 {#memory-tuning-and-resource-limits}

使用 groupBy 时，以下参数控制资源使用和限制：

- `druid.processing.buffer.sizeBytes`：每个查询用于聚合的堆外哈希表的大小，以字节为单位。
同一时间最多会创建 `druid.processing.numMergeBuffers` 个这样的哈希表，这同时也是并发运行的 groupBy 查询数量的上限。
- `druid.query.groupBy.maxSelectorDictionarySize`：在对没有预先存在字典的字符串或数组值表达式进行分组时，所使用的堆内段级字典的大小。
每个处理线程最多有一个字典，因此最多会有 `druid.processing.numThreads` 个这样的字典。请注意，该大小基于对字典内存占用的粗略估算。
- `druid.query.groupBy.maxMergingDictionarySize`：在对任意字符串表达式进行分组时，所使用的堆内查询级字典的大小。
每个并发运行的查询最多有一个字典，因此最多会有 `druid.server.http.numThreads` 个这样的字典。请注意，该大小基于对字典内存占用的粗略估算。
- `druid.query.groupBy.maxSpillFileCount`：每个 GroupBy 查询允许的溢写文件的最大数量。达到该限制时，查询会因 ResourceLimitExceededException 而失败。
该属性可用于防止 Historical 节点在合并阶段因同时打开过多溢写文件而发生 OOM。此配置是对 maxOnDiskStorage 的补充。
maxOnDiskStorage 限制的是所有溢写文件的总字节数，但无法阻止产生大量小文件——一个查询可能会创建数十万个溢写文件，而总大小仍远低于字节限制。
`maxSpillFileCount` 通过直接限制文件数量来弥补这一不足，从而限制合并阶段同时打开的文件句柄数量。
这种情况出现在对高基数维度进行分组、且包含大量聚合器和/或内存占用较大的聚合器的查询中。
当 thetaSketch 之类的聚合器在内存中为每一行预分配一个较大的固定缓冲区时，会导致缓冲区只积累少量行就频繁刷写；
由于在高基数维度中每一行都对应一个唯一的分组键，刷写时每个 sketch 只见过极少的值，使用 sketch 的紧凑格式序列化到磁盘后只有几个字节。
默认为 Integer.MAX_VALUE（无限制）。
- `druid.query.groupBy.maxOnDiskStorage`：每个查询用于聚合的磁盘空间大小，以字节为单位。默认为 0，表示聚合不会使用磁盘。

如果 `maxOnDiskStorage` 为 0（默认值），那么超出堆内字典限制或堆外聚合表限制的查询将失败，
并返回 "Resource limit exceeded" 错误，说明超出了哪项限制。

如果 `maxOnDiskStorage` 大于 0，超出内存限制的查询将开始使用磁盘进行聚合。
在这种情况下，当堆内字典或堆外哈希表任意一个被填满时，部分聚合的记录会被排序并刷写到磁盘。
然后，两种内存结构都会被清空，以便继续聚合。之后如果查询又超出了 `maxOnDiskStorage`，
则会失败并返回 "Resource limit exceeded" 错误，表明磁盘空间已耗尽。

使用 groupBy 时，集群运维人员应确保在最大可能的并发查询负载（由 `druid.processing.numMergeBuffers` 决定）下，
堆外哈希表和堆内合并字典不会超出可用内存。有关按 Druid 进程类型划分的直接内存使用的更多详情，
请参阅[基础集群调优指南](../operations/basic-cluster-tuning.md)。

对于基本的 groupBy 查询，Broker 不需要合并缓冲区。带有子查询（使用 `query` 类型的 dataSource）的查询，如果只有一个子查询，需要一个合并缓冲区；如果有多层嵌套子查询，则需要两个合并缓冲区。带有[小计](groupbyquery.md#more-on-subtotalsspec)的查询需要一个合并缓冲区。这些需求可以叠加：一个带有多层嵌套子查询、同时又使用小计的 groupBy 查询，需要三个合并缓冲区。

Historical 和摄取任务的每个 groupBy 查询需要一个合并缓冲区；如果启用了[并行合并](groupbyquery.md#parallel-combine)，则每个查询需要两个合并缓冲区。

### groupBy 性能调优 {#performance-tuning-for-groupby}

#### limit 下推优化 {#limit-pushdown-optimization}

Druid 会尽可能将 groupBy 查询中的 `limit` 规范下推到 Historical 上的段，以便尽早裁剪不必要的中间结果，并尽量减少传输到 Broker 的数据量。默认情况下，只有当 `orderBy` 规范中的所有字段都是分组键的子集时，才会应用这一技术。这是因为如果 `orderBy` 规范包含任何不在分组键中的字段，`limitPushDown` 无法保证结果精确。不过，如果你可以像 topN 查询那样牺牲一些准确性来换取更快的查询处理速度，那么在这种情况下也可以启用这一技术。请参阅[高级配置](#advanced-configurations)中的 `forceLimitPushDown`。


#### 哈希表优化 {#optimizing-hash-table}

groupBy 引擎使用开放寻址哈希表进行聚合。哈希表以给定的初始桶数进行初始化，并在缓冲区满时逐步扩容。发生哈希冲突时，使用线性探测技术。

初始桶数的默认值为 1024，哈希表的最大负载因子默认值为 0.7。如果发现哈希表中冲突过多，可以调整这些数值。请参阅[高级配置](#advanced-configurations)中的 `bufferGrouperInitialBuckets` 和 `bufferGrouperMaxLoadFactor`。


#### 并行合并 {#parallel-combine}

Historical 使用哈希表完成聚合后，会先对聚合结果进行排序和合并，然后再发送给 Broker，由 Broker 进行 N 路合并聚合。
默认情况下，Historical 使用所有可用的处理线程（由 `druid.processing.numThreads` 配置）进行聚合，
但只使用单个线程对聚合结果进行排序和合并，该线程就是向 Broker 发送数据的 http 线程。

这样做是为了防止一些繁重的 groupBy 查询阻塞其他查询。在 Druid 中，处理线程由所有已提交的查询共享，并且*不可中断*。
这意味着，如果一个繁重的查询占用了所有可用的处理线程，所有其他查询都可能被阻塞，直到该繁重查询完成。
GroupBy 查询通常比 timeseries 或 topN 查询耗时更长，因此应尽快释放处理线程。

不过，你可能会关注某些非常繁重的 groupBy 查询的性能。通常，繁重 groupBy 查询的性能瓶颈在于合并已排序的聚合结果。
在这种情况下，你也可以使用处理线程来完成合并。这被称为*并行合并*。要启用并行合并，请参阅[高级配置](#advanced-configurations)中的 `numParallelCombineThreads`。
请注意，只有在数据实际发生溢出时才能启用并行合并（请参阅[内存调优与资源限制](#memory-tuning-and-resource-limits)）。

启用并行合并后，groupBy 引擎可以创建一棵合并树来合并已排序的聚合结果。树的每个中间节点都是一个线程，负责合并来自子节点的聚合结果。
叶子节点线程从哈希表（包括已溢出的哈希表）中读取并合并聚合结果。通常，叶子进程比中间节点慢，因为它们需要从磁盘读取数据。
因此，默认情况下中间节点使用的线程较少。你可以更改中间节点的度数。请参阅[高级配置](#advanced-configurations)中的 `intermediateCombineDegree`。

请注意，每个 Historical 需要两个合并缓冲区才能使用并行合并处理 groupBy 查询：
一个用于计算每个段的中间聚合结果，另一个用于并行合并中间聚合结果。


### 替代方案 {#alternatives}

在某些情况下，其他查询类型可能比 groupBy 更合适。

- 对于没有 "dimensions" 的查询（即仅按时间分组），[Timeseries 查询](timeseriesquery.md)通常比 groupBy 更快。
主要区别在于它以完全流式的方式实现（利用了段已经按时间排序这一特点），并且合并时不需要使用哈希表。

- 对于只有一个 "dimensions" 元素的查询（即按一个字符串维度分组），[TopN 查询](topnquery.md)有时会比 groupBy 更快。
如果你按某个指标排序，并且可以接受近似结果，情况尤其如此。

### 嵌套 groupBy {#nested-groupbys}

嵌套 groupBy（类型为 "query" 的 dataSource）的执行方式是：Broker 首先以常规方式运行内层 groupBy 查询。
接着，在内层查询的结果流上运行外层查询，此时使用堆外事实映射表和可溢写到磁盘的堆内字符串字典。外层查询在 Broker 上以单线程方式运行。

### 配置 {#configurations}

本节介绍 groupBy 查询的相关配置。你可以在 Broker、Historical 和 Middle Manager 进程的 `runtime.properties` 文件中设置运行时属性。可以通过[查询上下文](query-context-reference.md)设置查询上下文参数。

支持的运行时属性：

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.query.groupBy.maxSelectorDictionarySize`|用于每个段的字符串字典的最大堆空间（近似值）。如果设置为 `0`（自动），每个查询的字典可以使用 Java 堆的 10% 除以 `druid.processing.numMergeBuffers` 所得的空间，或 1GB，取两者中较小者。<br /><br />有关修改此属性的详细信息，请参阅[内存调优与资源限制](#memory-tuning-and-resource-limits)。|0（自动）|
|`druid.query.groupBy.maxMergingDictionarySize`|用于每个查询的字符串字典的最大堆空间（近似值）。当字典超出此大小时，会触发溢写到磁盘。如果设置为 `0`（自动），每个查询的字典使用 Java 堆的 30% 除以 `druid.processing.numMergeBuffers` 所得的空间，或 1GB，取两者中较小者。<br /><br />有关修改此属性的详细信息，请参阅[内存调优与资源限制](#memory-tuning-and-resource-limits)。|0（自动）|
|`druid.query.groupBy.maxOnDiskStorage`|当合并缓冲区或字典被填满时，每个查询用于将结果集溢写到磁盘的最大磁盘空间。超出此限制的查询将失败。设置为 0 可禁用磁盘溢出。|0（禁用）|
|`druid.query.groupBy.maxSpillFileCount`|每个 GroupBy 查询允许的溢写文件的最大数量。超出此限制的查询将失败。<br /><br />有关修改此属性的详细信息，请参阅[内存调优与资源限制](#memory-tuning-and-resource-limits)。|Integer.MAX_VALUE（无限制）|
|`druid.query.groupBy.minSpillFileSize`|待处理的内存溢出批次累积到多少字节后，才会作为单个文件刷写到磁盘。较小的溢出会在堆内存中攒批，以避免产生大量小文件。值越大，文件数越少，但堆使用量越大。|1048576（1 MiB）|

支持的查询上下文：

|键|描述|
|---|-----------|
|`maxOnDiskStorage`|可用于为本查询调低 `druid.query.groupBy.maxOnDiskStorage` 的值。|
|`maxSpillFileCount`|可用于为本查询覆盖 `druid.query.groupBy.maxSpillFileCount` 的值。|
|`minSpillFileSize`|可用于为本查询覆盖 `druid.query.groupBy.minSpillFileSize` 的值。|

### 高级配置 {#advanced-configurations}

支持的运行时属性：

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.query.groupBy.singleThreaded`|使用单个线程合并结果。|false|
|`druid.query.groupBy.intermediateResultAsMapCompat`|Broker 是否能够理解基于 map 的结果行。将其设置为 `true` 会给所有 groupBy 查询带来一些额外开销。要与运行 0.16.0 之前版本的数据服务器兼容，必须启用此项；0.16.0 版本引入了[基于数组的结果行](#array-based-result-rows)。|false|
|`druid.query.groupBy.bufferGrouperInitialBuckets`|用于对结果进行分组的堆外哈希表的初始桶数。设置为 0 则使用合理的默认值（1024）。|0|
|`druid.query.groupBy.bufferGrouperMaxLoadFactor`|用于对结果进行分组的堆外哈希表的最大负载因子。当负载因子超过该值时，哈希表会扩容或溢写到磁盘。设置为 0 则使用合理的默认值（0.7）。|0|
|`druid.query.groupBy.forceHashAggregation`|强制使用基于哈希的聚合。|false|
|`druid.query.groupBy.intermediateCombineDegree`|合并树中合并在一起的中间节点数。度数越高，需要的线程越少；如果服务器的 CPU 核心足够强大，这可以减少线程过多带来的开销，从而有助于提升查询性能。|8|
|`druid.query.groupBy.numParallelCombineThreads`|并行合并线程数的提示值。该值应大于 1 才能开启并行合并功能。实际用于并行合并的线程数为 min(`druid.query.groupBy.numParallelCombineThreads`, `druid.processing.numThreads`)。|1（禁用）|
|`druid.query.groupBy.applyLimitPushDownToSegment`|如果 Broker 将 limit 下推到可查询的数据服务器（Historical、Peon），则在扫描段时就对结果应用 limit。如果数据服务器上通常有大量段参与查询，启用此设置反而可能降低性能。|false（禁用）|

支持的查询上下文：

|键|描述|默认值|
|---|-----------|-------|
|`groupByIsSingleThreaded`|为本查询覆盖 `druid.query.groupBy.singleThreaded` 的值。|无|
|`bufferGrouperInitialBuckets`|为本查询覆盖 `druid.query.groupBy.bufferGrouperInitialBuckets` 的值。|无|
|`bufferGrouperMaxLoadFactor`|为本查询覆盖 `druid.query.groupBy.bufferGrouperMaxLoadFactor` 的值。|无|
|`forceHashAggregation`|覆盖 `druid.query.groupBy.forceHashAggregation` 的值|无|
|`intermediateCombineDegree`|覆盖 `druid.query.groupBy.intermediateCombineDegree` 的值|无|
|`numParallelCombineThreads`|覆盖 `druid.query.groupBy.numParallelCombineThreads` 的值|无|
|`maxSelectorDictionarySize`|覆盖 `druid.query.groupBy.maxMergingDictionarySize` 的值|无|
|`maxMergingDictionarySize`|覆盖 `druid.query.groupBy.maxMergingDictionarySize` 的值|无|
|`mergeThreadLocal`|是否始终将合并缓冲区拆分为线程本地缓冲区。将其设置为 `true` 可以减少线程争用，但内存使用效率会降低。在内存充足时，这种取舍是有利的。|false|
|`sortByDimsFirst`|先按维度值对结果排序，再按时间戳排序。|false|
|`forceLimitPushDown`|当 orderby 中的所有字段都属于分组键时，Broker 会将 limit 的应用下推到 Historical 进程。当排序使用了不在分组键中的字段时，应用这项优化可能会得到准确性未知的近似结果，因此在这种情况下该优化默认处于禁用状态。启用此上下文标志后，对于包含非分组键列的 limit/orderby，也会开启 limit 下推。|false|
|`applyLimitPushDownToSegment`|如果 Broker 将 limit 下推到可查询节点（Historical、Peon），则在扫描段时就对结果应用 limit。此上下文值可用于覆盖 `druid.query.groupBy.applyLimitPushDownToSegment`。|true|
|`groupByEnableMultiValueUnnesting`|安全标志，用于启用/禁用将多值列作为分组键一部分时的隐式展开（unnest）。'true' 表示展开多值分组键。'false' 表示如果发现多值列作为分组键的一部分，则返回错误。|true|
|`deferExpressionDimensions`|当 `dimensions` 中的某一项引用了 `expression` 虚拟列时，该属性决定是否将表达式求值从游标处理阶段推迟到合并阶段。可选值如下：<ul><li>`fixedWidth`：推迟具有固定宽度输入（数值和字典编码字符串）的表达式。</li><li>`fixedWidthNonNumeric`：推迟具有固定宽度输入（数值和字典编码字符串）的表达式，除非表达式的输出和所有输入都是数值。</li><li>`singleString`：推迟只有单个字典编码字符串输入的字符串类型表达式。</li><li>`always`：推迟所有表达式。可能需要为表达式输入构建字典。</li></ul><br />这些属性仅在 `groupBy` 查询可以向量化时生效。非向量化查询只会推迟单个字符串输入的字符串类型表达式。|`fixedWidthNonNumeric`|

#### 基于数组的结果行 {#array-based-result-rows}

Druid 内部始终使用基于数组的方式来表示 groupBy 结果行，但默认情况下，Broker 会将其转换为基于 map 的结果格式。
为了减少这种转换的开销，如果在查询上下文中将 `resultAsArray` 设置为 `true`，Broker 也可以直接以基于数组的格式返回结果。

每一行都是按位置排列的，依次包含以下字段：

* 时间戳（可选；仅当 granularity != ALL 时存在）
* 维度（按顺序）
* 聚合器（按顺序）
* 后聚合器（可选；如果存在，按顺序）

响应中不包含此 schema，因此必须根据所发出的查询自行推算，才能正确读取结果。
