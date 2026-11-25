---
title: "存储概述"
sidebar_label: "存储"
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

# 存储概述

Druid 将数据存储在数据源中，数据源类似于传统 RDBMS 中的表。每个数据源都按时间进行分区，还可以选择再按其他属性进一步分区。每个时间范围称为一个时间块（chunk），例如，如果数据源按天分区，那么一个时间块就是一天。在一个时间块内，数据会被分成一个或多个[段](../design/segments.md)。每个段是一个单独的文件，通常最多包含几百万行数据。由于段是按时间块组织的，因此有时可以把段想象成排列在如下所示的时间线上：

![段时间线](../assets/druid-timeline.png)

一个数据源可能只有几个段，也可能多达几十万甚至几百万个段。每个段最初都由 Middle Manager 创建，此时它是可变的、未提交的。数据一旦被添加到未提交的段中就可以被查询。段的构建过程会生成一个紧凑且带索引的数据文件，从而加速之后的查询：

- 转换为列式格式
- 使用位图索引建立索引
- 压缩
    - 对字符串列使用字典编码，并尽量减少 id 的存储空间
    - 对位图索引进行位图压缩
    - 对所有列进行类型感知的压缩

段会定期被提交并发布到[深度存储](deep-storage.md)，随后变为不可变，并从 Middle Manager 转移到 Historical 服务上。同时，还会向[元数据存储](metadata-storage.md)写入一条关于该段的记录。这条记录是关于该段的一小段自描述元数据，包括段的 schema、大小以及它在深度存储上的位置等信息。这些记录告诉 Coordinator 集群上有哪些数据可用。

有关段文件格式的详细信息，请参阅[段文件](segments.md)。

有关在 Druid 中对数据建模的详细信息，请参阅 [schema 设计](../ingestion/schema-design.md)。

## 索引和交接 {#indexing-and-handoff}

索引（indexing）是创建新段的机制，交接（handoff）则是发布这些段并由 Historical 服务提供服务的机制。

在索引一侧：

1. 索引任务开始运行并构建一个新段。在开始构建之前，它必须先确定段的标识符。对于追加型任务（例如 Kafka 任务，或追加模式下的 index 任务），这一步是通过调用 Overlord 上的 "allocate" API 完成的，可能会向现有的一组段中添加一个新分区。对于
覆盖型任务（非追加模式下的 index 任务），这一步是通过锁定一个时间间隔，并创建新的版本号和一组新段来完成的。
2. 如果索引任务是实时任务（例如 Kafka 任务），那么此时该段就可以立即被查询。它是可用的，但尚未发布。
3. 当索引任务读取完该段的数据后，会将其推送到深度存储，然后通过向元数据存储写入一条记录来发布该段。
4. 如果索引任务是实时任务，为了确保数据持续可供查询，它会等待某个 Historical 服务加载该段。如果索引任务不是实时任务，它会立即退出。

在 Coordinator / Historical 一侧：

1. Coordinator 定期（默认每 1 分钟一次）轮询元数据存储，查找新发布的段。
2. 当 Coordinator 发现某个段已发布且处于使用状态，但尚不可用时，它会选择一个 Historical 服务来加载该段，并指示该 Historical 进行加载。
3. Historical 加载该段并开始为其提供服务。
4. 此时，如果索引任务正在等待交接，它就会退出。

## 段标识符 {#segment-identifiers}

所有段都有一个由四部分组成的标识符，包含以下组成部分：

- 数据源名称。
- 包含该段的时间块的时间间隔；它对应于摄取时指定的 `segmentGranularity`。格式与[查询粒度](../querying/granularities.md)相同。
- 版本号（通常是一个 ISO8601 时间戳，对应该组段首次开始创建的时间）。
- 分区号（一个整数，在 数据源 + 时间间隔 + 版本 范围内唯一；不一定是连续的）。

例如，下面是数据源 `clarity-cloud0` 中一个段的标识符，其时间块为
`2018-05-21T16:00:00.000Z/2018-05-21T17:00:00.000Z`，版本为 `2018-05-21T15:56:09.909Z`，分区号为 1：

```
clarity-cloud0_2018-05-21T16:00:00.000Z_2018-05-21T17:00:00.000Z_2018-05-21T15:56:09.909Z_1
```

分区号为 0 的段（时间块中的第一个分区）会省略分区号，如下例所示。该段与上一个段位于同一个时间块中，但分区号为 0 而不是 1：

```
clarity-cloud0_2018-05-21T16:00:00.000Z_2018-05-21T17:00:00.000Z_2018-05-21T15:56:09.909Z
```

## 段版本控制 {#segment-versioning}

版本号提供了一种[多版本并发控制](https://en.wikipedia.org/wiki/Multiversion_concurrency_control)（MVCC）机制，用于支持批量模式下的覆盖写入。如果你只追加数据，那么每个时间块只会有一个版本。但当你覆盖数据时，Druid 会无缝地从查询旧版本切换为查询新的、更新后的版本。具体来说，系统会创建一组新的段，它们具有相同的数据源、相同的时间间隔，但版本号更高。这会向 Druid 系统的其余部分发出信号：旧版本应当从集群中移除，并由新版本取而代之。

对用户来说，这种切换看起来是瞬间完成的，因为 Druid 会先加载新数据（但不允许查询它），一旦新数据全部加载完毕，就将所有新的查询切换到这些新段上。几分钟后，Druid 再删除旧段。

## 段的生命周期 {#segment-lifecycle}

每个段的生命周期涉及以下三个主要方面：

1. **元数据存储：** 段构建完成后，段的元数据（一小段 JSON，通常不超过几 KB）会被存储到[元数据存储](metadata-storage.md)中。将段的记录插入元数据存储的操作称为发布（publishing）。这些元数据记录有一个名为 `used` 的布尔标志，用于控制该段是否应当可被查询。由实时任务创建的段在
发布之前就已经可用，因为只有当段已完成、不再接受任何额外的数据行时才会被发布。
2. **深度存储：** 段构建完成后，段数据文件会被推送到深度存储。这一步紧接在向元数据存储发布元数据之前进行。
3. **查询可用性：** 段可以在某个 Druid 数据服务器上被查询，例如实时任务、直接从深度存储查询，或者 Historical 服务。

你可以使用 Druid SQL 的
[`sys.segments` 表](../querying/sql-metadata-tables.md#segments-table)来查看当前活跃段的状态。它包含以下标志：

- `is_published`：如果段的元数据已发布到元数据存储且 `used` 为 true，则为 true。
- `is_available`：如果该段当前可被查询（无论是在实时任务上还是在 Historical 服务上），则为 true。
- `is_realtime`：如果该段仅在实时任务上可用，则为 true。对于使用实时摄取的数据源，该值通常一开始为 `true`，在段发布并交接之后变为 `false`。
- `is_overshadowed`：如果该段已发布（`used` 设为 true）并且被其他已发布的段完全覆盖（overshadowed），则为 true。这通常是一个短暂的状态，处于该状态的段很快会被自动将 `used` 标志设为 false。

## 可用性和一致性 {#availability-and-consistency}

如上文[索引和交接](#indexing-and-handoff)中所述，Druid 在架构上将摄取和查询分离开来。这意味着在理解 Druid 的可用性和一致性特性时，我们必须分别考察这两个功能。

在摄取方面，Druid 的主要[摄取方式](../ingestion/index.md#ingestion-methods)都是基于拉取（pull）的，并提供事务性保证。这意味着使用这些方式进行摄取时，可以保证发布要么全部成功、要么全部不发生：

- 受 supervisor 管理的 "seekable-stream" 摄取方式，例如 [Kafka](../ingestion/kafka-ingestion.md) 和 [Kinesis](../ingestion/kinesis-ingestion.md)。使用这些方式时，Druid 会在同一个事务中将流的offset与段元数据一起提交到[元数据存储](metadata-storage.md)。请注意，如果摄取任务失败，尚未发布的数据摄取可以被回滚。在这种情况下，部分摄取的数据会被
丢弃，Druid 会从最后一次提交的流offset处恢复摄取。这确保了精确一次（exactly-once）的发布行为。
- [SQL REPLACE](../multi-stage-query/reference.md#replace) 语句。语句执行完毕后，controller 任务会发布所有段元数据。
- [原生批量摄取](../ingestion/native-batch.md)。在并行模式下，所有子任务完成后，supervisor 任务会在一个事务中发布所有段元数据。在简单（单任务）模式下，单个任务会在完成后于一个事务中发布所有段元数据。

此外，部分摄取方式还提供*幂等性*保证。这意味着重复执行同一次摄取不会导致数据被重复摄取：

- 受 supervisor 管理的 "seekable-stream" 摄取方式（例如 [Kafka](../ingestion/kafka-ingestion.md) 和 [Kinesis](../ingestion/kinesis-ingestion.md)）是幂等的，因为流的offset和段元数据是一起存储并同步更新的。
- [SQL REPLACE](../multi-stage-query/reference.md#replace) 语句是幂等的，除非它读取的正是你要摄取到的同一个 Druid 数据源。在这种情况下，同一个任务运行两次就不是幂等的，因为你是在向现有数据追加内容，而不是覆盖它。
- [原生批量摄取](../ingestion/native-batch.md)是幂等的，除非
[`appendToExisting`](../ingestion/native-batch.md) 为 true，或者你的某个输入源正是你要摄取到的同一个 Druid 数据源。在这两种情况中的任何一种下，同一个任务运行两次都不是幂等的，因为你是在向现有数据追加内容，而不是覆盖它。

在查询方面，Druid Broker 负责确保某个查询所涉及的段集合是一致的。它会在查询开始时根据当前可用的情况，选择要使用的合适的段版本集合。这依赖于原子替换（atomic replacement）功能：从用户的角度来看，查询会从旧版本的数据瞬间切换到新的数据集，而不会对一致性或性能产生影响。
SQL REPLACE 语句、`appendToExisting` 为 false 时的原生批量摄取以及压缩都会用到这一功能。

请注意，原子替换是针对每个时间块单独进行的。如果某个批量摄取任务或压缩涉及多个时间块，那么每个时间块都会在任务完成后很快进行原子替换，但这些替换不会全部同时发生。

通常，Druid 中的原子替换基于核心集合（core set）的概念，并与段版本配合使用。
当某个时间块被覆盖时，系统会创建一个具有更高版本号的新核心段集合。只有在核心集合中的段全部可用后，Broker 才会使用它们来替代旧集合。每个时间块的每个版本只能有一个核心集合。此外，对于每个时间块，Druid 同一时间只会使用一个版本。这些特性共同构成了 Druid 的原子替换保证。

Druid 还支持一种已弃用的段锁定模式，可以通过在摄取任务的 context 中将
[`forceTimeChunkLock`](../ingestion/tasks.md#context-parameters) 设为 false 来启用。在这种情况下，Druid 会使用该时间块的现有版本创建一个原子更新组（atomic update group），而不是创建一个带有新版本号的新核心集合。每个时间块中可以存在多个版本号相同的原子更新组。每个原子更新组会替换同一时间块中、具有相同版本号的一组特定的早期段。Druid 会查询完全可用的最新一个原子更新组。这是核心集合概念的一个更强大的版本，因为它既能原子地替换某个时间块中的部分数据，也能同时进行原子替换和追加。

如果由于多个 Historical 同时下线（超出了副本因子）而导致段不可用，那么 Druid 查询将只包含仍然可用的段。Druid 会在后台尽快在其他 Historical 上重新加载这些不可用的段，届时它们将再次被纳入查询。
