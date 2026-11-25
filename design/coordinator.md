---
title: "Coordinator 服务"
sidebar_label: "Coordinator"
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

# Coordinator 服务

Coordinator 服务主要负责段的管理和分发。具体来说，
Coordinator 服务会根据配置与 Historical 服务通信，让它们加载或删除段。Coordinator 负责加载新段、删除过期段、确保段按照正确（已配置）的次数进行“复制”（即加载到多个不同的 Historical 节点上），以及在 Historical 节点之间移动
（“均衡”）段，使各个 Historical 节点的负载保持均匀。

Coordinator 会周期性地执行其职责，每次运行之间的时间间隔是一个可配置的参数。在每次
运行时，Coordinator 会先评估集群的当前状态，然后再决定要采取的相应操作。
Coordinator 使用 ZooKeeper 进行 leader 选举和发现其他 Druid 服务，并通过 HTTP 轮询每个 Historical
服务，获取它当前提供服务的段集合。Coordinator 还会与一个
数据库保持连接，该数据库包含“已使用”段（即*应当*加载到集群中的段）的信息
以及加载规则。

在任何未分配的段由 Historical 服务提供服务之前，每个 tier 中的 Historical 服务会先
按容量排序，容量最小的服务器优先级最高。未分配的段总是会
分配给容量最小的服务，以保持服务之间的均衡。Coordinator 通过 HTTP 向每个 Historical 服务发送
段加载和删除请求。收到请求后，Historical
服务会加载该段并开始为其提供服务。

## 配置 {#configuration}

有关 Apache&circledR; Druid Coordinator 服务的配置，请参阅 [Coordinator 配置](../configuration/index.md#coordinator)。

有关 Coordinator 服务的基本调优指导，请参阅[集群基本调优](../operations/basic-cluster-tuning.md#coordinator)。

## HTTP 端点 {#http-endpoints}

有关 Coordinator 支持的 API 端点列表，请参阅[服务状态 API 参考](../api-reference/service-status-api.md#coordinator)。

## 运行 {#running}

```
org.apache.druid.cli.Main server coordinator
```

## 规则 {#rules}

可以根据一组规则自动从集群中加载和删除段。有关规则的更多信息，请参阅[规则配置](../operations/rule-configuration.md)。

### 清理被覆盖的段 {#clean-up-overshadowed-segments}

每次运行时，Coordinator 会将数据库中已使用的段集合与集群中各 Historical 节点
所提供服务的段进行比较。Coordinator 会向 Historical 节点发送请求，卸载未使用的段或
已从数据库中移除的段。

被覆盖（overshadowed）的段（其版本过旧，数据已被更新的段替代）会被
标记为未使用。在 Coordinator 下一次运行时，这些段将从集群中的 Historical 节点上卸载。

### 清理未被覆盖的永久 tombstone 段 {#clean-up-non-overshadowed-eternity-tombstone-segments}

每次运行时，Coordinator 会为每个数据源找出并清理不再需要的永久（eternity）tombstone 段。这些段必须满足以下所有条件：
- 它是一个起始于 -INF 或结束于 INF 的 tombstone 段（例如，时间间隔为 `-146136543-09-08T08:23:32.096Z/2000-01-01`、`2020-01-01/146140482-04-24T15:36:27.903Z` 或 `-146136543-09-08T08:23:32.096Z/146140482-04-24T15:36:27.903Z` 的 tombstone）
- 它不与任何被覆盖的段重叠
- 它的核心分区数为 0

## 段的可用性 {#segment-availability}

如果某个 Historical 服务重启或由于任何原因变得不可用，Coordinator 会注意到有服务丢失，并将该服务所提供服务的所有段视为已删除。随后，这些段会被重新分配给集群中的其他 Historical 服务。不过，每个被删除的段并不会立即被遗忘。系统中有一个过渡性的数据结构，用于存储所有已删除的段及其关联的存活期。存活期表示一段时间，在这段时间内 Coordinator 不会重新分配已删除的段。因此，如果某个 Historical 服务在短时间内不可用后又重新可用，该 Historical 服务启动后会直接从其缓存中提供段服务，而这些段都不会在集群中被重新分配。

## 在 tier 内均衡段 {#balancing-segments-in-a-tier}

当段在各个 Historical 服务之间均匀分布时，Druid 查询的性能最佳。理想的分布应当确保所有 Historical 平等地分担查询负载，从而避免系统中出现热点。在一定程度上，可以通过在集群中保留段的多个副本来实现这一点。
但在包含多个 Historical 的 tier 中（或副本因子较低时），仅靠段复制不足以实现均衡。
因此，Coordinator 会持续监控 tier 中每个 Historical 上存在的段集合，并采用以下策略之一来找出可以从一个 Historical 移动到另一个 Historical 的段，以保持均衡。

- `cost`（默认）：对于 tier 中的某个段，该策略会选择放置该段“代价”最小的服务器。代价是该段的数据时间间隔与候选服务器上已有的所有段的数据时间间隔的函数。从本质上讲，该策略会尽量避免将数据时间间隔相邻或重叠的段放在同一台服务器上。其依据是：时间间隔相邻的段更有可能在同一个查询中一起被使用，而将它们放在同一台服务器上可能会导致各个 Historical 的 CPU 使用率不均衡。
- `diskNormalized`：`cost` 策略的一个衍生策略。当候选服务器的预计磁盘使用率在配置的阈值范围内时，按正常代价计算；对超出该阈值的候选服务器则施加指数级的惩罚。预计使用率为 `(diskUsed + segmentSizeIfNotAlreadyProjected) / maxSize`。如果某个候选服务器的预计使用率与使用率最低的候选服务器相差不超过 `druid.coordinator.balancer.diskNormalized.utilizationThreshold`（默认 `0.05`，即 5 个百分点），则按正常代价排序。超出该范围的候选服务器，其代价会乘以 `exp((utilizationGap - utilizationThreshold) / utilizationThreshold)`，其中 `utilizationGap` 是该候选服务器的预计使用率与使用率最低的候选服务器的预计使用率之差。这样可以让磁盘使用率趋向于配置的范围，同时避免仅因使用率的微小差异而移动段，有助于防止在服务器使用率相近时出现来回振荡。
- `random`：将段随机分布到各个服务器上。这是一个实验性策略，不建议在生产集群中使用。

上述所有策略都会优先从可用磁盘空间最少的 Historical 上移出段。

## 自动压缩 {#automatic-compaction}

Coordinator 负责管理[自动压缩系统](../data-management/automatic-compaction.md)。
每次运行时，Coordinator 都会通过合并小段或拆分大段来压缩段。当段的大小未经优化、可能降低查询性能时，这一功能非常有用。
详细信息请参阅[段大小优化](../operations/segment-optimization.md)。

Coordinator 首先根据[段搜索策略](#segment-search-policy-in-automatic-compaction)找到需要压缩的段。
找到段之后，它会发出一个[压缩任务](../ingestion/tasks.md#compact)来压缩这些段。
同时运行的压缩任务的最大数量为 `min(sum of worker capacity * slotRatio, maxSlots)`。
请注意，即使 `min(sum of worker capacity * slotRatio, maxSlots) = 0`，只要某个数据源启用了压缩，
也总是会至少提交一个压缩任务。
要启用和配置自动压缩，请参阅[自动压缩配置 API](../api-reference/automatic-compaction-api.md#manage-automatic-compaction) 和[自动压缩配置](../configuration/index.md#automatic-compaction-dynamic-configuration)。

压缩任务可能由于以下原因而失败：

- 如果压缩任务的输入段在任务启动之前被移除或被覆盖，该压缩任务会立即失败。
- 如果某个优先级更高的任务获取了一个[时间块锁](../ingestion/tasks.md#locking)，且其时间间隔与压缩任务的时间间隔重叠，则该压缩任务会失败。

压缩任务失败后，Coordinator 只会重新检查失败任务所在时间间隔中的段，并在下一次运行时发出另一个压缩任务。

请注意，压缩段的 Coordinator 职责（Compacting Segments Coordinator Duty）会自动启用，并作为 Indexing Service Duties 组的一部分运行。不过，也可以将压缩段的 Coordinator 职责配置为作为一个单独的 Coordinator 职责组独立运行。这样就可以修改压缩段的 Coordinator 职责的运行周期，而不影响其他 Indexing Service Duties 的周期。可以通过设置以下属性来实现。更多详细信息，请参阅[自定义可插拔 Coordinator 职责](../development/modules.md#adding-your-own-custom-pluggable-coordinator-duty)。
```
druid.coordinator.dutyGroups=[<SOME_GROUP_NAME>]
druid.coordinator.<SOME_GROUP_NAME>.duties=["compactSegments"]
druid.coordinator.<SOME_GROUP_NAME>.period=<PERIOD_TO_RUN_COMPACTING_SEGMENTS_DUTY>
```

## 自动压缩中的段搜索策略 {#segment-search-policy-in-automatic-compaction}

在每次 Coordinator 运行时，该策略会从最新到最旧依次查找时间块，并检查这些时间块中的段是否
需要压缩。
如果满足以下所有条件，则一组段需要压缩：

* 该时间块中段的总大小小于或等于配置的 `inputSegmentSizeBytes`。
* 这些段从未被压缩过，或者自上次压缩以来压缩规范中的 `maxTotalRows` 或 `indexSpec` 已被更新。

下面通过一个示例来说明细节。假设我们有两个数据源（`foo`、`bar`），如下所示：

- `foo`
  - `foo_2017-11-01T00:00:00.000Z_2017-12-01T00:00:00.000Z_VERSION`
  - `foo_2017-11-01T00:00:00.000Z_2017-12-01T00:00:00.000Z_VERSION_1`
  - `foo_2017-09-01T00:00:00.000Z_2017-10-01T00:00:00.000Z_VERSION`
- `bar`
  - `bar_2017-10-01T00:00:00.000Z_2017-11-01T00:00:00.000Z_VERSION`
  - `bar_2017-10-01T00:00:00.000Z_2017-11-01T00:00:00.000Z_VERSION_1`

假设每个段的大小都是 10 MB，并且都还没有被压缩过，那么该策略首先会返回
`foo_2017-11-01T00:00:00.000Z_2017-12-01T00:00:00.000Z_VERSION` 和 `foo_2017-11-01T00:00:00.000Z_2017-12-01T00:00:00.000Z_VERSION_1` 这两个段，将它们一起压缩，因为
`2017-11-01T00:00:00.000Z/2017-12-01T00:00:00.000Z` 是最近的时间块。

如果 Coordinator 有足够的任务槽用于压缩，该策略会继续搜索下一批段，并返回
`bar_2017-10-01T00:00:00.000Z_2017-11-01T00:00:00.000Z_VERSION` 和 `bar_2017-10-01T00:00:00.000Z_2017-11-01T00:00:00.000Z_VERSION_1`。
最后，即使 `2017-09-01T00:00:00.000Z/2017-10-01T00:00:00.000Z` 这个时间块中只有一个段，`foo_2017-09-01T00:00:00.000Z_2017-10-01T00:00:00.000Z_VERSION` 也会被选中。

可以通过设置 `skipOffsetFromLatest` 来更改搜索的起点。
设置该参数后，该策略会忽略落在（最新段的结束时间 - `skipOffsetFromLatest`）这一时间块中的段。
这是为了避免压缩任务与实时任务之间发生冲突。
请注意，默认情况下实时任务的优先级高于压缩任务。如果时间间隔重叠，实时任务会撤销压缩任务的锁，从而导致压缩任务终止。
更多信息请参阅[避免与摄取冲突](../data-management/automatic-compaction.md#avoid-conflicts-with-ingestion)。

:::info
 该策略目前无法处理这样一种情况：存在大量时间间隔相同的小段，
 并且它们的总大小超过了 [`inputSegmentSizeBytes`](../configuration/index.md#automatic-compaction-dynamic-configuration)。
 如果发现这样的段，该策略会直接跳过它们。
:::

## 常见问题 {#faq}

1. **客户端会直接联系 Coordinator 服务吗？**

    Coordinator 不参与查询。

    Historical 服务从不直接联系 Coordinator 服务。Coordinator 通过 ZooKeeper 告诉 Historical 服务加载/删除数据，但 Historical 服务完全不知道 Coordinator 的存在。

    Broker 也从不联系 Coordinator。Broker 根据 Historical 服务通过 ZooKeeper 公开的元数据来了解数据拓扑，同样完全不知道 Coordinator 的存在。

2. **Coordinator 服务在其他服务之前还是之后启动，有影响吗？**

    没有影响。如果 Coordinator 没有启动，集群中就不会加载新段，过期段也不会被删除。不过，Coordinator 服务可以在任何时候启动，并在一段可配置的延迟之后开始运行 Coordinator 任务。

    这也意味着，如果你有一个正常运行的集群，而所有 Coordinator 都宕掉了，集群仍会继续运行，只是其数据拓扑不会再发生任何变化。
