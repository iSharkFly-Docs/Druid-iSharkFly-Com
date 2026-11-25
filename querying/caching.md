---
title: "查询缓存"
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

# 查询缓存

你可以在 Apache&circledR; Druid 中启用缓存，以缩短频繁访问数据的查询时间。本文定义了 Druid 中不同类型的缓存，介绍了默认的缓存行为，并提供指导和示例，帮助你优化缓存策略。

如果你还不熟悉 Druid 的架构，请在了解缓存之前先阅读以下主题：
- [Druid 设计](../design/architecture.md)
- [段](../design/segments.md)
- [查询执行](./query-execution.md)

关于如何配置查询缓存，参见[使用查询缓存](./using-caching.md)。

缓存监控（包括命中率和驱逐次数）可通过 [Druid 指标](../operations/metrics.md#cache)获取。

查询级缓存是 Historical 上[数据级缓存](../design/historical.md)之外的另一层缓存。

## 缓存类型 {#cache-types}

Druid 支持两种查询缓存：

- [按段缓存](#per-segment-caching)存储特定段的部分查询结果，默认启用。
- [整体查询缓存](#whole-query-caching)存储最终的查询结果。

一旦底层数据发生任何变化，Druid 会立即使相关缓存失效，以避免返回过时的结果。这对于底层数据段变化频繁（包括实时数据段）的 `table` 数据源尤其重要。

:::info
 **Druid 可以将缓存数据存储在本地 JVM 堆中，也可以存储在外部的分布式键值存储（例如 memcached）中**

 默认使用基于 [Caffeine](https://github.com/ben-manes/caffeine) 的本地缓存。默认的最大缓存存储大小为 1 GiB 与 JVM 最大运行时内存的百分之十两者中的较小值，且缓存不会过期。关于如何配置缓存存储，参见[缓存配置](../configuration/index.md#cache-configuration)。使用 Caffeine 时，缓存位于 JVM 堆内，可以直接度量。堆使用量会增长到配置的最大值，之后最近最少使用的段结果会被驱逐，由更新的结果替换。
:::

### 按段缓存 {#per-segment-caching}

Druid 中主要的缓存形式是*分段结果缓存*。该缓存按段存储部分查询结果，默认在 Historical 服务上启用。

分段结果缓存使 Druid 能够为不发生变化的段维护一个低驱逐率的缓存，这对于 [Historical](../design/historical.md) 进程从[深度存储](../design/deep-storage.md)拉取到本地*段缓存*中的段尤为重要。而实时段的结果仍然在查询时计算。

对于基本形态相似、过滤器和聚合等也相似的后续查询，Druid 可能会将按段缓存结果与这些查询的结果合并。例如，查询除了覆盖的时间段不同之外完全相同。

按段缓存由参数 `useCache` 和 `populateCache` 控制。

对于实时数据，请使用按段缓存。例如，你的查询既请求正在从 Kafka 持续到达的数据，又请求已加载到 Historical 上的段中的时间间隔。Druid 可以将 Historical 段的缓存结果与来自流的实时结果合并。而[整体查询缓存](#whole-query-caching)在这种场景下没有帮助，因为来自实时摄取的新数据会不断使整个缓存结果失效。

### 整体查询缓存 {#whole-query-caching}

使用*整体查询缓存*时，Druid 会缓存单个查询的完整结果，这意味着 Broker 不再需要合并来自数据进程的分段结果。

当摄取在段级别使缓存失效的风险较低时，可以在 Broker 上使用*整体查询缓存*来提高查询效率。例如，在*不*使用实时摄取的情况下尤其适用。也许你的查询主要使用批量摄取的数据，这种情况下按段缓存的效率较低：底层段几乎从不变化，但 Druid 仍会为每个查询获取分段结果。

## 在哪里启用缓存 {#where-to-enable-caching}

**按段缓存**可在以下位置使用：

- 在 Historical 上，这是默认设置。对于较大的生产集群，请在 Historical 上启用按段缓存填充，以免 Broker 必须合并所有查询结果。在 Historical 而非 Broker 上启用缓存填充时，Historical 会合并自己的本地结果，从而减轻 Broker 的压力。

- 在 Peon 或 Indexer 服务中的摄取任务上。较大的生产集群应只在任务服务上启用按段缓存填充，以免 Broker 必须合并所有查询结果。在任务执行服务而非 Broker 上启用缓存填充时，任务执行服务会合并自己的本地结果，从而减轻 Broker 的压力。

     任务执行服务只支持在本地存储数据的缓存，例如 `caffeine` 缓存。之所以有这一限制，是因为缓存是在摄取任务生成的中间部分段这一级别存储结果的，而这些中间部分段在不同任务副本之间可能并不相同。因此，任务执行服务会忽略 `memcached` 等远程缓存类型。

- 在服务器少于五台的小型生产集群的 Broker 上。

对于大型生产集群，应避免在 Broker 上使用按段缓存。当启用了 Broker 缓存（`druid.broker.cache.populateCache` 为 `true`），且[查询上下文](../querying/query-context-reference.md)中的 `populateCache` *不*为 `false` 时，各个 Historical *不会*合并各自的段级结果，而是将它们返回给主导 Broker。这样 Broker 就必须独自对*所有*段执行大规模合并。

**整体查询缓存**只能在 Broker 上使用。

## 缓存的性能考量 {#performance-considerations-for-caching}
缓存可以提高同一系统上的并发能力，因此对于处理并发混合工作负载的 Druid 集群，查询性能会有明显提升。

如果你希望改善单个查询或单次页面加载的响应时间，则不应考虑缓存。一般来说，即使在缓存为冷的情况下，单个任务的响应时间也应满足性能目标。

在查询处理期间，按段缓存会拦截查询并将结果直接发送给 Broker，从而让查询绕过数据服务器的处理线程。对于在 Broker 中只需极少处理的查询，命中缓存的查询非常快。如果是 Broker 上的工作造成了查询瓶颈，那么启用缓存对查询的改善不会很明显。

段缓存带来的最大性能收益通常体现在 `topN` 和时间序列查询上。对于 `groupBy` 查询，如果瓶颈在 Broker 上的合并阶段，则影响较小。包含或不包含连接的查询也是如此。

### 缓存无法提升查询性能的场景 {#scenarios-where-caching-does-not-increase-query-performance}

缓存并不能解决所有类型的查询性能问题。对于每种缓存类型，都存在缓存可能几乎没有收益的场景。

**按段缓存**不适用于以下情况：
- 包含子查询的查询。不过子查询的输出可能会被缓存。关于子查询执行的更多信息，参见[查询执行](./query-execution.md)。
- 包含连接的查询不支持在 Broker 上进行任何缓存。
- GroupBy 查询不支持在 Broker 上进行按段缓存。
- 在查询上下文中设置了 `bySegment` 的查询不会在 Broker 上缓存。

**整体查询缓存**不适用于以下情况：
- 涉及内联数据源或 lookup 数据源的查询。
- 包含连接的查询。
- 使用 union 数据源的查询。


## 了解更多 {#learn-more}
更多信息请参阅以下主题：
- [使用查询缓存](./using-caching.md)，了解如何配置和使用缓存。
- [Druid 设计](../design/architecture.md)，了解 Druid 进程。
- [段](../design/segments.md)，了解 Druid 如何存储数据。
- [查询执行](./query-execution.md)，了解 Druid 服务如何处理查询语句。
