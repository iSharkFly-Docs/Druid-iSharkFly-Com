---
title: "查询执行"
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

# 查询执行

:::info
 本文介绍 Druid 如何执行[原生查询](querying.md)。由于 [Druid SQL](sql.md) 查询会被转换为原生查询，
 本文同样适用于 SQL 运行时。有关 SQL 查询如何转换为原生查询的信息，请参阅 SQL
 [查询转换](sql-translation.md)页面。
:::

Druid 执行查询的方式取决于所查询的[数据源](datasource.md)类型。

## 数据源类型 {#datasource-type}

### `table` {#table}

直接作用于[表数据源](datasource.md#table)的查询，采用由 Broker 进程主导的分散-聚集（scatter-gather）方式执行。过程如下：

1. Broker 根据 `"intervals"` 参数确定与查询相关的[段](../design/segments.md)。段总是按时间分区，
因此任何时间间隔与查询时间间隔重叠的段都可能是相关的。

2. 如果输入数据使用 [`single_dim` partitionsSpec](../ingestion/native-batch.md#partitionsspec) 按范围分区，
并且过滤器匹配用于分区的维度，Broker 还可以根据 `"filter"` 进一步裁剪段列表。

3. Broker 裁剪完查询的段列表后，会将查询转发给当前正在为这些段提供服务的数据服务器
（例如 Historical 以及在 Middle Manager 上运行的任务）。

4. 对于除 [Scan](scan-query.md) 之外的所有查询类型，数据服务器会并行处理每个段，并为每个段生成部分结果。
具体的处理方式取决于查询类型。如果启用了[查询缓存](caching.md)，这些部分结果可能会被缓存。对于 Scan 查询，段由单个线程按顺序处理。

5. Broker 接收来自各数据服务器的部分结果，将其合并为最终结果集并返回给调用方。对于 Timeseries 和 Scan 查询，
以及不需要排序的 GroupBy 查询，Broker 能够以流式方式完成这一步。否则，Broker 会先完整计算出结果集，然后才返回结果。

### `lookup` {#lookup}

直接作用于 [lookup 数据源](datasource.md#lookup)（不含 join）的查询，会在接收该查询的 Broker 上使用其本地 lookup 副本执行。
所有已注册的 lookup 表都会预先加载到 Broker 的内存中。查询以单线程方式运行。

将 lookup 用作 join 右侧输入的查询，其执行方式取决于它们的“基础”（最左下方的）数据源，详见下文的 [join](#join) 部分。

### `union` {#union}

直接作用于 [union 数据源](datasource.md#union)的查询，会在 Broker 上拆分为多个独立查询，union 中的每张表对应一个查询。
这些查询分别运行，然后由 Broker 将它们的结果合并在一起。

### `inline` {#inline}

直接作用于[内联数据源](datasource.md#inline)的查询，会在接收该查询的 Broker 上执行。查询以单线程方式运行。

将内联数据源用作 join 右侧输入的查询，其执行方式取决于它们的“基础”（最左下方的）数据源，详见下文的 [join](#join) 部分。

### `query` {#query}

[查询数据源](datasource.md#query)即子查询。每个子查询都像一个独立查询一样执行，其结果会被返回给 Broker。
然后，Broker 会将子查询视为已替换为内联数据源，继续执行查询的其余部分。

在大多数情况下，Druid 会先在 Broker 的内存中缓冲子查询结果，然后再继续执行查询的其余部分。
因此，子查询是顺序执行的。一个查询的所有子查询缓冲的总行数不能超过 [`druid.server.http.maxSubqueryRows`](../configuration/index.md)（默认为 100000 行），
如果设置了 [`druid.server.http.maxSubqueryBytes`](../configuration/index.md)，则不能超过该值。否则，Druid 会抛出超出资源限制的异常。

只有一种例外情况：如果外层查询的类型为 [`groupBy`](groupbyquery.md)，并且其 `dataSource` 的类型为 `query`，而该 `query` 本身也是一个 `groupBy`，
那么子查询结果可以以流式方式处理。在这种情况下，`druid.server.http.maxSubqueryRows` 和 `druid.server.http.maxSubqueryBytes` 限制不适用。

### `join` {#join}

[Join 数据源](datasource.md#join)采用广播哈希连接（broadcast hash-join）的方式处理。

1. Broker 执行作为 join 输入的所有子查询（如 [query](#query) 部分所述），并将它们替换为内联数据源。

2. 如果存在 join 树，Broker 会将其扁平化为一个“基础”数据源（最左下方的那个）和其他叶子数据源（其余的数据源）。

3. 查询执行沿用基础数据源单独查询时所使用的结构。如果基础数据源是[表](#table)，则照常根据 `"intervals"` 裁剪段，
并将查询并行转发给所有相关的数据服务器，在集群上执行。如果基础数据源是 [lookup](#lookup) 或[内联](#inline)数据源
（包括将子查询内联后得到的内联数据源），则查询在 Broker 本身上执行。基础查询不能是 union，因为目前不支持将 union 作为 join 的输入。

4. 在开始处理基础数据源之前，负责执行查询的服务器会先检查所有非基础的叶子数据源，以确定是否需要为接下来的哈希连接构建新的哈希表。
目前，lookup 不需要构建新的哈希表（因为它们已预先加载），但内联数据源需要。

5. 查询执行再次沿用基础数据源单独查询时所使用的结构，但有一点不同：在处理基础数据源时，
Druid 服务器会使用由其他 join 输入构建的哈希表逐行生成 join 结果，而查询引擎将对连接后的行而不是基础行进行操作。
