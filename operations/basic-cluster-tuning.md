---
title: "集群基本调优"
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

# 集群基本调优

本文针对 Apache&circledR; Druid 部署的性能调优，给出配置属性方面的基本指导，以及集群架构方面需要考虑的事项。

请注意，本文提供的是一般性指导和经验法则：它们并不是集群调优的绝对、通用规则；作为入门指南，本文也没有涵盖 Druid 所有的调优属性，完整内容请参阅[配置参考](../configuration/index.md)。

如果你对针对特定用例调优 Druid 有疑问，或者对本指南未涵盖的配置属性有疑问，请到 [Druid 用户邮件列表或其他社区渠道](https://druid.apache.org/community/)提问。

## 各进程的调优指南 {#process-specific-guidelines}

### Historical {#historical}

#### 堆内存大小 {#heap-sizing}

Historical 上堆内存占用的主要来源是：

- 来自各个段、尚未合并的部分查询结果
- [lookup](../querying/lookups.md) 存储的映射表。

确定 Historical 堆内存大小的一般经验法则是 `(0.5GiB * number of CPU cores)`，即每个 CPU 核心 0.5GiB。

这只是一个起点，而不是确定 Historical 堆内存大小的硬性规则。
请注意，对于某些垃圾回收器，堆内存过大可能导致 GC 停顿时间过长。对于大于约 24GiB 的堆内存，我们建议使用能够处理大堆内存的回收器，例如 Shenandoah 或 ZGC。

如果在 Historical 上启用了缓存，缓存存储在堆内存中，大小由 `druid.cache.sizeInBytes` 决定。

Historical 堆内存耗尽，可能说明配置有误，或者使用模式让集群超出了负荷。

##### Lookup {#lookups}

如果你在使用 lookup，请计算所加载的 lookup 映射表的总大小。

Druid 在更新 lookup 映射表时执行原子交换（交换期间新旧两个映射表会同时存在于堆内存中），因此 lookup 映射表可能占用的最大堆内存为（2 * 所有已加载 lookup 的总大小）。

除了 `(0.5GiB * number of CPU cores)` 这条指导之外，请务必在堆内存大小中再加上 `(2 * total size of all loaded lookups)`。

#### 处理线程和缓冲区 {#processing-threads-and-buffers}

关于处理线程/缓冲区配置的概述，请参阅[处理线程和缓冲区的通用指南](#processing-threads-buffers)一节。

在 Historical 上：

- `druid.processing.numThreads` 一般应设置为 `(number of cores - 1)`，即核心数减 1：值太小可能导致 CPU 利用不足，而超过核心数则可能造成不必要的 CPU 争用。
- `druid.processing.buffer.sizeBytes` 可以设置为 500MiB。
- `druid.processing.numMergeBuffers`：对于一般用途，合并缓冲区与处理线程的数量按 1:4 的比例配置是一个合理的选择。

#### 直接内存大小 {#direct-memory-sizing}

上面提到的处理缓冲区和合并缓冲区都是直接内存缓冲区。

Historical 处理查询时，必须打开一组段进行读取。这同样需要一些直接内存空间，详见[段解压缓冲区](#segment-decompression)。

直接内存用量可以按以下公式估算：

(`druid.processing.numThreads` + `druid.processing.numMergeBuffers` + 1) * `druid.processing.buffer.sizeBytes`

其中的 `+ 1` 是一个粗略估计，用于计入段解压缓冲区。

#### 连接池大小 {#connection-pool-sizing}

关于连接池配置的概述，请参阅[连接池通用指南](#connection-pool)一节。

对于 Historical，`druid.server.http.numThreads` 应设置为略高于集群中所有 Broker 的 `druid.broker.http.numConnections` 之和的值。

将集群调优到每个 Historical 可以接受 50 个查询请求和 10 个非查询请求，是一个合理的起点。

#### 段缓存大小 {#segment-cache-size}

为了获得更好的查询性能，分配给 Historical 的段数据不要超过系统的空闲内存。Historical 使用系统空闲内存来缓存段。
更多详情，请参阅[从缓存加载和提供段](../design/historical.md#loading-and-serving-segments-from-cache)。

Druid 使用 `druid.segmentCache.locations` 来计算分配给 Historical 的段数据总大小。在少数用例中，你可以通过 `druid.server.maxSize` 属性覆盖这一行为。

#### Historical 的数量 {#number-of-historicals}

集群所需的 Historical 数量取决于集群的数据量。为了获得良好的性能，你需要足够多的 Historical，使每个 Historical 都有良好的（`free system memory` / 所有 `druid.segmentCache.locations` 的总大小）比值，如上文段缓存大小一节所述。

只要能满足你的用例对容错的需求，使用数量较少的大型服务器通常比使用大量小型服务器更好。

#### SSD 存储 {#ssd-storage}

我们建议 Historical 使用 SSD 作为存储，因为它们要处理存储在磁盘上的段数据。

#### 总内存用量 {#total-memory-usage}

按照这些指南，Historical 的总内存用量可以这样估算：

- 堆内存：`(0.5GiB * number of CPU cores) + (2 * total size of lookup maps) + druid.cache.sizeInBytes`
- 直接内存：`(druid.processing.numThreads + druid.processing.numMergeBuffers + 1) * druid.processing.buffer.sizeBytes`

Historical 会使用所有可用的系统空闲内存（即未被 Historical JVM、堆内存/直接内存缓冲区或系统上其他进程占用的内存）对磁盘上的段进行内存映射。为了获得更好的查询性能，你需要保证良好的（`free system memory` / 所有 `druid.segmentCache.locations` 的总大小）比值，这样更大比例的段可以保留在内存中。

#### 段大小很重要 {#segment-sizes-matter}

请务必查看[段大小优化](./segment-optimization.md)，以便将 Historical 进程调优到最佳性能。

### Broker {#broker}

#### 堆内存大小 {#heap-sizing-1}

Broker 上堆内存占用的主要来源是：
- 来自 Historical 和任务、尚未合并的部分查询结果
- 段时间线：包含当前所有[可用](../design/storage.md#segment-lifecycle)段的位置信息（哪个 Historical/任务正在提供某个段）。
- 缓存的段元数据：包含当前所有可用段的元数据，例如每个段的 schema。

Broker 的堆内存需求随集群中段的数量以及段的数据总大小而增长。

堆内存大小会因数据量和使用模式而异，但对于中小型集群（约 15 台服务器或更少），4GiB 到 8GiB 是一个不错的起点。作为高端内存需求的粗略估计，节点数在 100 个左右的超大型集群可能需要 30GiB-60GiB 的 Broker 堆内存。

如果在 Broker 上启用了缓存，缓存存储在堆内存中，大小由 `druid.cache.sizeInBytes` 决定。

#### 直接内存大小 {#direct-memory-sizing-1}

在 Broker 上，所需的直接内存大小取决于配置了多少合并缓冲区（用于合并 GroupBy 结果）。Broker 一般不需要处理线程或处理缓冲区，因为查询结果是在 HTTP 连接线程中于堆内存上合并的。

- `druid.processing.buffer.sizeBytes` 可以设置为 500MiB。
- `druid.processing.numMergeBuffers`：设置为与 Historical 上相同的值，或者稍高一些

#### 连接池大小 {#connection-pool-sizing-1}

关于连接池配置的概述，请参阅[连接池通用指南](#connection-pool)一节。

在 Broker 上，请确保所有 Broker 的 `druid.broker.http.numConnections` 之和略低于 Historical 和任务上 `druid.server.http.numThreads` 的值。

Broker 上的 `druid.server.http.numThreads` 应设置为略高于同一 Broker 上 `druid.broker.http.numConnections` 的值。

将集群调优到每个 Historical 可以接受 50 个查询请求和 10 个非查询请求，并相应地调整 Broker，是一个合理的起点。

#### Broker 背压 {#broker-backpressure}

从 Historical 进程或任务获取查询结果时，Broker 可以选择为已排队但尚未读取的数据指定最大缓冲区大小，并在达到该限制时对通往 Historical 或任务的通道施加背压（使 Historical/任务一侧对通道的写入被阻塞，直到 Broker 能够从通道中取走一些数据）。

该缓冲区大小由 `druid.broker.http.maxQueuedBytes` 设置控制。

这个限制会在查询所涉及的 Historical/任务之间平分：假设 `druid.broker.http.maxQueuedBytes` 设置为 5MiB，Broker 收到一个需要分发到 2 个 Historical 的查询，那么在这种情况下，每个 Historical 的通道将获得 2.5MiB 的缓冲区。

一般可以将其设置为大约 `2MiB * number of Historicals`（即 2MiB 乘以 Historical 的数量）。随着集群扩展、Historical 和任务增多，可以考虑增大该缓冲区，并相应增大 Broker 的堆内存。

- 如果缓冲区太小，缓冲区会很快被填满并使通道停滞，从而导致查询效率低下
- 如果缓冲区太大，HTTP 通道中排队的结果数据会更多，从而给 Broker 带来更大的内存压力。

#### Broker 的数量 {#number-of-brokers}

Broker 与 Historical 按 1:15 的比例配置是一个合理的起点（这不是硬性规则）。

如果需要 Broker 高可用（HA），可以先部署 2 个，之后再按 1:15 的比例指导增加 Broker。

#### 总内存用量 {#total-memory-usage-1}

按照这些指南，Broker 的总内存用量可以这样估算：

- 堆内存：分配的堆内存大小
- 直接内存：`(druid.processing.numMergeBuffers + 1) * druid.processing.buffer.sizeBytes`

### Middle Manager {#middle-manager}

Middle Manager 是一个轻量级的任务控制器/管理器，负责启动执行摄取工作的任务进程。

#### Middle Manager 堆内存大小 {#middle-manager-heap-sizing}

Middle Manager 本身不需要太多资源，堆内存一般设置为约 128MiB 即可。

#### SSD 存储 {#ssd-storage-1}

我们建议 Middle Manager 使用 SSD 作为存储，因为由 Middle Manager 启动的任务要处理存储在磁盘上的段数据。

#### 任务数量 {#task-count}

Middle Manager 可以启动的任务数量由 `druid.worker.capacity` 设置控制。

集群所需的 worker 数量取决于你的用例需要同时运行多少个摄取任务。一台机器上能启动的 worker 数量取决于为每个 worker 分配的资源大小以及系统的可用资源。

你可以为集群增加更多的 Middle Manager 机器来提高任务容量。

#### 任务配置 {#task-configurations}

下面一节介绍由 Middle Manager 启动的任务的配置。任务既可以被查询，又要执行摄取工作负载，因此它们需要的资源比 MM 更多。

##### 任务堆内存大小 {#task-heap-sizing}

对于任务，1GiB 的堆内存通常就足够了。

###### Lookup {#lookups-1}

如果你在使用 lookup，请计算所加载的 lookup 映射表的总大小。

Druid 在更新 lookup 映射表时执行原子交换（交换期间新旧两个映射表会同时存在于堆内存中），因此 lookup 映射表可能占用的最大堆内存为（2 * 所有已加载 lookup 的总大小）。

如果你在使用 lookup，请务必在任务的堆内存大小中加上 `(2 * total size of all loaded lookups)`。

##### 任务的处理线程和缓冲区 {#task-processing-threads-and-buffers}

对于任务，1 到 2 个处理线程通常就足够了，因为任务持有的可查询数据往往比 Historical 进程少得多。

- `druid.indexer.fork.property.druid.processing.numThreads`：设置为 1 或 2
- `druid.indexer.fork.property.druid.processing.numMergeBuffers`：设置为 2
- `druid.indexer.fork.property.druid.processing.buffer.sizeBytes`：可以设置为 100MiB

##### 直接内存大小 {#direct-memory-sizing-2}

上面提到的处理缓冲区和合并缓冲区都是直接内存缓冲区。

任务处理查询时，必须打开一组段进行读取。这同样需要一些直接内存空间，详见[段解压缓冲区](#segment-decompression)。

摄取任务还需要合并部分摄取结果，这也需要直接内存空间，详见[段合并](#segment-merging)。

直接内存用量可以按以下公式估算：

(`druid.processing.numThreads` + `druid.processing.numMergeBuffers` + 1) * `druid.processing.buffer.sizeBytes`

其中的 `+ 1` 是一个粗略估计，用于计入段解压缓冲区和字典合并缓冲区。

##### 连接池大小 {#connection-pool-sizing-2}

关于连接池配置的概述，请参阅[连接池通用指南](#connection-pool)一节。

对于任务，`druid.server.http.numThreads` 应设置为略高于集群中所有 Broker 的 `druid.broker.http.numConnections` 之和的值。

将集群调优到每个任务可以接受 50 个查询请求和 10 个非查询请求，是一个合理的起点。

#### 总内存用量 {#total-memory-usage-2}

按照这些指南，单个任务的总内存用量可以这样估算：

- 堆内存：`1GiB + (2 * total size of lookup maps)`
- 直接内存：`(druid.processing.numThreads + druid.processing.numMergeBuffers + 1) * druid.processing.buffer.sizeBytes`

Middle Manager 加上任务的总内存用量为：

`MM heap size + druid.worker.capacity * (single task memory usage)`

##### 特定摄取类型的配置指南 {#configuration-guidelines-for-specific-ingestion-types}

###### Kafka/Kinesis 摄取 {#kafka-kinesis-ingestion}

如果你使用 [Kafka 索引服务](../ingestion/kafka-ingestion.md)或 [Kinesis 索引服务](../ingestion/kinesis-ingestion.md)，所需的任务数量取决于分区数以及你的 taskCount/replica 设置。

在满足上述需求的基础上，最好在集群中分配更多的任务槽，这样就有空闲的任务槽
可供其他任务使用，例如[压缩任务](../data-management/compaction.md)。

###### 并行原生摄取 {#parallel-native-ingestion}

如果你使用[并行原生批量摄取](../ingestion/native-batch.md)，最好分配更多的可用任务槽，这样可以提高摄取的并发度。

### Coordinator {#coordinator}

Coordinator 上与性能相关的主要设置是堆内存大小。

Coordinator 的堆内存需求随集群中服务器、段和任务的数量而增长。

你可以将 Coordinator 的堆内存设置为与 Broker 的堆内存相同，或者略小一些：这两个服务都要处理整个集群范围的状态，并响应有关该状态的 API 请求。

#### 动态配置 {#dynamic-configuration}

`percentOfSegmentsToConsiderPerMove`
* 默认值为 100。这意味着 Coordinator 在查找要移动的段时会考虑所有段。Coordinator 会做加权选择，容量最小的服务器上的段最有可能被移动。
  * 这种加权选择策略意味着，可用容量最多的服务器上的段最不可能被选中。
  * 随着集群中段数量的增加，选中第 N 个段进行移动的概率会降低，其中 N 是最后一个被考虑移动的段。
  * 管理员可以使用此配置跳过对第 N 个段的考虑。
* 我们不是跳过精确数量的段，而是跳过集群中一定百分比的段。
  * 例如，当值设置为 25 时，只有前 25% 的段会被视为可移动的段。这 25% 的段来自可用容量最少的服务器。
    * 在此示例中，Coordinator 每次查找要移动的段时，考虑的段会比配置为 100 时少 75%。在拥有数十万个段的集群上，这可以累积节省可观的协调时间。
* 关于此配置的一般建议：
  * 如果你不在意 Coordinator 完成一个完整协调周期所需的时间，那么很可能不需要修改此配置。
  * 如果 Coordinator 运行一个完整协调周期的时间太长让你困扰，并且你已经将 Coordinator 动态配置 `maxSegmentsToMove` 设置为大于 0 的值（默认值为 5），那么将此配置设置为非默认值有助于缩短协调时间。
    * 建议的起始值为 66。这个值能显著降低被考虑的段的百分比，同时又不会过于激进（使用这个值，每次移动操作考虑的段会减少 1/3）。
* 修改此配置对协调时间的影响，取决于你把配置值设得多低、`maxSegmentsToMove` 的值以及集群中段的总数。
  * 如果你的集群中段的数量相对较少，或者你选择在每个协调周期中只移动少量段，那么在这里可能节省不了多少时间。

### Overlord {#overlord}

Overlord 上与性能相关的主要设置是堆内存大小。

Overlord 的堆内存需求主要随正在运行的任务数量而增长。

Overlord 需要的资源往往比 Coordinator 或 Broker 少。一般可以将 Overlord 的堆内存设置为 Coordinator 堆内存的 25-50%。

### Router {#router}

Router 的资源需求很低，因为它只是把请求代理到 Broker，本身不执行太多计算工作。

你可以先为它分配 256MiB 的堆内存，需要时再增加。

<a name="processing-threads-buffers"></a>

## 处理线程和缓冲区指南 {#guidelines-for-processing-threads-and-buffers}

### 处理线程 {#processing-threads}

`druid.processing.numThreads` 配置控制用于计算查询结果的处理线程池的大小。该线程池的大小限制了可以同时处理的查询数量。

### 处理缓冲区 {#processing-buffers}

`druid.processing.buffer.sizeBytes` 是与之密切相关的属性，它控制分配给处理线程的堆外缓冲区的大小。

每个处理线程分配一个缓冲区。对于一般用途，500MiB 到 1GiB 之间的大小是一个合理的选择。

TopN 和 GroupBy 查询使用这些缓冲区来存储计算的中间结果。缓冲区越大，单次处理的数据就越多。

### GroupBy 合并缓冲区 {#groupby-merging-buffers}

如果你打算执行 GroupBy 查询，`druid.processing.numMergeBuffers` 是一个重要的配置属性。

GroupBy 查询会使用额外的一个堆外缓冲区池来合并查询结果。这些缓冲区与上文描述的处理缓冲区大小相同，由 `druid.processing.buffer.sizeBytes` 属性设置。

非嵌套的 GroupBy 查询每个查询需要 1 个合并缓冲区，而嵌套的 GroupBy 查询需要 2 个合并缓冲区（与嵌套深度无关）。

合并缓冲区的数量决定了可以同时处理的 GroupBy 查询数量。

#### 使用指标调优 GroupBy 缓冲区配置 {#using-metrics-to-tune-groupby-buffer-configuration}

Druid 可以发出一些指标，帮助你合理确定合并缓冲区及相关 GroupBy 配置的大小。将 `org.apache.druid.server.metrics.GroupByStatsMonitor` 添加到 `druid.monitoring.monitors` 以启用 `GroupByStatsMonitor` 模块后，就可以获得这些指标。完整详情请参阅[指标参考](metrics.md)。

##### 确定 `druid.processing.buffer.sizeBytes` 的大小 {#sizing-druid-processing-buffer-sizebytes}

- `mergeBuffer/maxBytesUsed`：在发送周期内，任意单个 GroupBy 查询使用的合并缓冲区字节数峰值。如果该值始终接近 `druid.processing.buffer.sizeBytes`，可以考虑增大缓冲区。
- `groupBy/maxSpilledBytes`：任意单个 GroupBy 查询溢写到磁盘的字节数峰值。非零值表示合并缓冲区太小，无法在内存中容纳中间结果，从而导致溢写到磁盘。增大 `druid.processing.buffer.sizeBytes` 可以减少溢写。你也可以调整 `druid.query.groupBy.maxOnDiskStorage`，控制查询失败之前允许溢写多少数据。
- `groupBy/spilledQueries`：在发送周期内溢写到磁盘的 GroupBy 查询数量。非零值可能表示缓冲区太小，应当增大，以避免过度溢写造成的性能问题。

##### 确定 `druid.processing.numMergeBuffers` 的大小 {#sizing-druid-processing-nummergebuffers}

- `mergeBuffer/pendingRequests`：等待获取合并缓冲区的查询数量。如果该值持续不为零，说明合并缓冲区池已经耗尽，可以考虑增大 `druid.processing.numMergeBuffers`。
- `mergeBuffer/maxAcquisitionTimeNs`：任意单个 GroupBy 查询等待获取合并缓冲区的时间峰值，单位为纳秒。该值较高说明合并缓冲区池存在争用，增大 `druid.processing.numMergeBuffers` 可以缩短等待时间。

##### 确定 `druid.query.groupBy.maxMergingDictionarySize` 的大小 {#sizing-druid-query-groupby-maxmergingdictionarysize}

- `groupBy/maxMergeDictionarySize`：任意单个 GroupBy 查询在堆内存上的合并字典大小峰值，单位为字节。如果该值接近 `druid.query.groupBy.maxMergingDictionarySize`，在配置了 `druid.query.groupBy.maxOnDiskStorage` 时查询可能会溢写到磁盘，否则查询会失败。出现这种情况时，可以考虑提高字典大小上限。

<a name="connection-pool"></a>

## 连接池指南 {#connection-pool-guidelines}

每个 Druid 进程都有一个配置属性 `druid.server.http.numThreads`，用于设置处理 HTTP 连接的线程数。

HTTP 服务器线程数限制了某个进程能够同时处理的 HTTP API 请求数量。

### 为查询确定连接池大小 {#sizing-the-connection-pool-for-queries}

Broker 有一个设置 `druid.broker.http.numConnections`，用于控制它可以向某个 Historical 或任务进程建立多少个出站连接。

这些连接用于将查询发送到 Historical 或任务，每个查询使用一个连接；因此 `druid.broker.http.numConnections` 的值实际上限制了某个 Broker 能够同时处理的查询数量。

假设一个集群有 3 个 Broker，`druid.broker.http.numConnections` 设置为 10。

这意味着集群中的每个 Broker 最多会向每个 Historical 或任务打开 10 个连接（每个 Historical/任务总共有 30 个入站查询连接）。

在 Historical/任务一侧，这意味着 `druid.server.http.numThreads` 必须至少设置为集群中所有 Broker 的 `druid.broker.http.numConnections` 之和。

实践中，你还需要为状态检查等非查询 API 请求分配额外的服务器线程；一般来说，为这些请求增加 10 个线程是不错的做法。沿用集群中有 3 个 Broker、`druid.broker.http.numConnections` 设置为 10 的例子，Historical 和任务上的 `druid.server.http.numThreads` 设置为 40 是合适的。

作为起点，让 Historical 和任务能够同时处理 50 个查询（从数据源读取段数据的请求）加 10 个非查询请求（状态检查等其他请求）是合理的（即在它们上面将 `druid.server.http.numThreads` 设置为 60），同时根据集群中 Broker 的数量确定 `druid.broker.http.numConnections` 的大小，使其不超过每个 Historical/任务 50 个查询连接的限制。

- 如果 Broker 与 Historical/任务之间的连接池太小，可用于并发查询的槽位太少，集群就会利用不足。
- 如果连接池太大，过高的并发负载可能导致内存不足错误，并加剧资源争用。
- 当你需要 QoS 类的保证并使用查询优先级时，连接池大小最为重要；否则，这些设置可以配置得宽松一些。
- 如果你的集群使用模式严重偏向大量小型并发查询（每个查询耗时不到约 15ms），扩大连接池可能是个好主意。
- 这里的 50/10 一般指导只是一个粗略的起点，因为不同的查询给系统带来的负载各不相同。要为你的集群更精确地确定连接池大小，你需要了解查询的执行时间，并确保查询的到达速率不超过你的“排空”速率。

## 每个段的直接内存缓冲区 {#per-segment-direct-memory-buffers}

### 段解压 {#segment-decompression}

在段合并或查询处理过程中打开段进行读取时，Druid 会为每个被读取的列分配一个 64KiB 的堆外解压缓冲区。

因此，读取段时会产生额外的直接内存开销，大小为（64KiB * 每个段读取的列数 * 读取的段数）。

### 段合并 {#segment-merging}

除了上面描述的段解压开销之外，在摄取过程中合并一组段时，对于待合并集合中的每个段，Druid 会为其中每个 String 类型的列分配一个直接缓冲区。

这些缓冲区的大小等于该 String 列在其所在段中的基数乘以 4 字节（缓冲区中存储的是整数）。

例如，如果正在合并两个段，第一个段有一个基数为 1000 的 String 列，第二个段有一个基数为 500 的 String 列，那么合并步骤将分配 (1000 + 500) * 4 = 6000 字节的直接内存。

这些缓冲区用于跨段合并 String 列的值字典。这些“字典合并缓冲区”与由 `druid.processing.numMergeBuffers` 配置的“合并缓冲区”相互独立。


## 一般建议 {#general-recommendations}

### JVM 调优 {#jvm-tuning}

#### 垃圾回收 {#garbage-collection}
我们建议使用 G1GC 垃圾回收器：

`-XX:+UseG1GC`

启用在内存不足错误时终止进程也很有用，因为进程一般无法从这种状态中恢复，重启进程是更好的选择：

`-XX:+ExitOnOutOfMemoryError`

#### 其他常用的 JVM 参数 {#other-generally-useful-jvm-flags}

```
-Duser.timezone=UTC
-Dfile.encoding=UTF-8
-Djava.io.tmpdir=<should not be volatile tmpfs and also has good read and write speed. Strongly recommended to avoid using NFS mount>
-Djava.util.logging.manager=org.apache.logging.log4j.jul.LogManager
-Dorg.jboss.logging.provider=slf4j
-Dnet.spy.log.LoggerImpl=net.spy.memcached.compat.log.SLF4JLogger
-Dlog4j.shutdownCallbackRegistry=org.apache.druid.common.config.Log4jShutdown
-Dlog4j.shutdownHookEnabled=true
-XX:+PrintGCDetails
-XX:+PrintGCDateStamps
-XX:+PrintGCTimeStamps
-XX:+PrintGCApplicationStoppedTime
-XX:+PrintGCApplicationConcurrentTime
-Xloggc:/var/logs/druid/historical.gc.log
-XX:+UseGCLogFileRotation
-XX:NumberOfGCLogFiles=50
-XX:GCLogFileSize=10m
-XX:+ExitOnOutOfMemoryError
-XX:+HeapDumpOnOutOfMemoryError
-XX:HeapDumpPath=/var/logs/druid/historical.hprof
-XX:MaxDirectMemorySize=1g
```
:::info
 请注意，上面的参数设置仅为示例和一般性指导。请务必根据你的具体场景使用合适的值，
并确保在预发布（staging）环境中测试所有更改。
:::

`ExitOnOutOfMemoryError` 参数仅从 JDK 8u92 开始支持。对于更早的版本，可以使用 `-XX:OnOutOfMemoryError='kill -9 %p'`。

`MaxDirectMemorySize` 限制 JVM 分配超过指定上限的直接内存；将其设置为无限制后，JVM 层面的限制会被解除，但操作系统层面的内存限制仍然有效。仍然需要确保 Druid 的配置不会分配超过机器可用量的堆外内存。这方面重要的设置包括 `druid.processing.numThreads`、`druid.processing.numMergeBuffers` 和 `druid.processing.buffer.sizeBytes`。

此外，对于大型 JVM 堆内存，下面几条提高垃圾回收效率的指导在某些情况下已被证明有帮助。


- 将 /tmp 挂载到 tmpfs 上。请参阅 [The Four Month Bug: JVM statistics cause garbage collection pauses](http://www.evanjones.ca/jvm-mmap-pause.html)。
- 对于磁盘 IO 密集型的进程（例如 Historical 和 Middle Manager），GC 日志和 Druid 日志应写入与数据不同的磁盘。
- 禁用[透明大页（Transparent Huge Pages）](https://www.kernel.org/doc/html/latest/admin-guide/mm/transhuge.html)。
- 尝试使用 `-XX:-UseBiasedLocking` JVM 参数禁用偏向锁。请参阅 [Logging Stop-the-world Pauses in JVM](https://dzone.com/articles/logging-stop-world-pauses-jvm)。

### 使用 UTC 时区 {#use-utc-timezone}

我们建议所有事件和所有主机都使用 UTC 时区，不仅是 Druid，所有数据基础设施都应如此。这可以大大减少时区不一致可能引起的查询问题。如需在非 UTC 时区中查询，请参阅[查询粒度](../querying/granularities.md#period-granularities)。

### 系统配置 {#system-configuration}

#### SSD {#ssds}

如果你运行的集群并非完全基于内存，强烈建议 Historical、Middle Manager 和 Indexer 进程使用 SSD。SSD 可以大大缩短数据在内存中换入换出所需的时间。

#### JBOD 与 RAID {#jbod-vs-raid}

Historical 进程在磁盘上存储大量的段，并支持指定多个路径来存储这些段。通常，主机上的多块磁盘会配置成 RAID，使它们在操作系统看来就像一块磁盘。RAID 可能会带来额外开销，特别是基于软件而非硬件控制器实现的 RAID。因此，使用 JBOD 可能会提升 Historical 的磁盘吞吐量。

#### 交换空间 {#swap-space}

我们建议 Historical、Middle Manager 和 Indexer 进程*不要*使用交换空间，因为大量内存映射的段文件可能会导致性能低下且难以预测。

#### Linux 限制 {#linux-limits}

对于 Historical、Middle Manager 和 Indexer 进程（在超大型集群中还包括 Broker 进程），你可能需要调整一些 Linux 系统限制，以适应大量打开的文件、大量网络连接或大量内存映射文件。

##### ulimit {#ulimit}

打开文件数的限制可以通过编辑 `/etc/security/limits.conf` 永久设置。该值应远大于服务器上将会存在的段文件数量。

##### max_map_count {#maxmapcount}

Historical 进程，以及程度较轻的 Middle Manager 和 Indexer 进程，都会对段文件进行内存映射，因此根据每台服务器上的段数量，可能还需要调整 `/proc/sys/vm/max_map_count`。根据 Linux 发行版的不同，可以通过在 `/etc/sysctl.d/` 中放置一个设置 `vm.max_map_count` 的文件，由 `sysctl` 来完成。
