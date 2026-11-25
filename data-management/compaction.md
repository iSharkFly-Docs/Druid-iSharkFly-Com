---
title: "压缩"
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

# 压缩

Apache&circledR; Druid 的查询性能取决于段的大小是否合适。压缩（compaction）是一种可以用来优化 Druid 数据库段大小的策略。压缩任务会读取给定时间间隔内的一组现有段，并将数据合并成一组新的“已压缩”段。在某些情况下，压缩后的段更大，但数量更少；在另一些情况下，压缩后的段可能更小。压缩通常能提升性能，因为经过优化的段在摄取和查询路径上需要的逐段处理更少，内存开销也更小。

## 压缩指南 {#compaction-guidelines}

在以下几种情况下，可以考虑使用压缩来优化段：

- 使用流式摄取时，数据可能不按时间顺序到达，从而产生许多小段。
- 在[原生批量](../ingestion/native-batch.md)摄取中使用 `appendToExisting` 追加数据，产生了大小不理想的段。
- 使用 `index_parallel` 进行并行批量索引时，并行摄取任务产生了许多小段。
- 配置错误的摄取任务产生了过大的段。

默认情况下，压缩不会修改段中的底层数据。不过，在某些情况下，你可能希望在压缩期间修改数据以提升查询性能：

- 如果在摄取之后发现某个时间间隔内的数据很稀疏，可以通过压缩来增大段粒度。
- 如果较旧的数据不需要细粒度，可以通过压缩将较旧的段改为更粗的查询粒度，例如从 `minute` 改为 `hour`，或从 `hour` 改为 `day`。这样可以减少较旧数据所需的存储空间。
- 可以修改维度顺序，以改善排序并减小段的大小。
- 可以在压缩中删除未使用的列，或为较旧的数据实现聚合指标。
- 可以将段的 rollup 方式从使用尽力而为 rollup 的动态分区，改为使用完美 rollup 的哈希分区或范围分区。有关 rollup 的更多信息，请参阅[完美 rollup 与尽力而为 rollup](../ingestion/rollup.md#perfect-rollup-vs-best-effort-rollup)。

压缩并不能在所有情况下都提升性能。例如，如果每个摄取任务都会重写你的数据，就不需要使用压缩。有关如何判断压缩是否对你的环境有帮助的更多指导，请参阅[段优化](../operations/segment-optimization.md)。

## 运行压缩的方式 {#ways-to-run-compaction}

自动压缩（automatic compaction，也称 auto-compaction）适用于大多数用例，应作为你的首选。

Coordinator 使用其[段搜索策略](../design/coordinator.md#segment-search-policy-in-automatic-compaction)定期识别需要压缩的段，按从新到旧的顺序进行。当 Coordinator 发现尚未压缩的段，或者使用不同或已更改的规范压缩过的段时，就会针对覆盖这些段的时间间隔提交压缩任务。

要了解更多信息，请参阅[自动压缩](../data-management/automatic-compaction.md)。

如果需要对压缩进行更多控制，可以手动提交压缩任务。例如：

- 自动压缩达到了可用任务槽的上限，导致任务需要等待之前的自动压缩任务完成。手动压缩可以使用所有可用的任务槽，因此你可以为更多时间间隔提交更多并发任务，从而更快地完成压缩。
- 你希望对特定时间范围强制执行压缩，或者希望不按时间顺序压缩数据。

有关手动压缩任务的更多信息，请参阅[设置手动压缩任务](./manual-compaction.md#setting-up-manual-compaction)。

如果需要更高级的数据生命周期管理，在数据的不同时期使用不同的压缩配置（例如随时间推移将段粒度变粗、删除旧行或更改压缩方式），请参阅[级联重新索引](./cascading-reindexing.md)。

## 压缩中的数据处理 {#data-handling-with-compaction}

在压缩期间，Druid 会用压缩后的段集覆盖原始段集。Druid 还会锁定正在压缩的时间间隔，以确保数据一致性。默认情况下，压缩任务不会修改底层数据。你可以配置压缩任务来更改查询粒度，或者在压缩任务中添加或删除维度。这意味着查询结果的变化只应来自有意为之的更改，而不是自动产生的更改。

你可以在压缩任务中将 `ioConfig` 的 `dropExisting` 设置为 "true"，让 Druid 替换该时间间隔所完全包含的所有现有段。示例请参阅[实现注意事项](../ingestion/native-batch.md#implementation-considerations)中关于使用更细粒度重新索引的建议。
:::info
 警告：`ioConfig` 中的 `dropExisting` 是一项 beta 功能。
:::

如果某个摄取任务需要向已被压缩锁定的时间间隔中的段写入数据，默认情况下摄取任务会取代压缩任务，压缩任务会失败而无法完成。对于手动压缩任务，你可以调整输入规范的时间间隔，以避免摄取与压缩之间的冲突。对于自动压缩，你可以设置 `skipOffsetFromLatest` 键，将自动压缩的起始点从当前时间往前调整，以降低摄取与压缩之间发生冲突的可能性。
另一种做法是将压缩任务的优先级设置得高于摄取任务。
更多信息请参阅[避免与摄取冲突](../data-management/automatic-compaction.md#avoid-conflicts-with-ingestion)。

### 段粒度的处理 {#segment-granularity-handling}

除非你在 [`granularitySpec`](manual-compaction.md#compaction-granularity-spec) 中修改了段粒度，否则 Druid 会尽量为压缩后的段保留原有粒度。当多个段具有不同的段粒度且时间间隔互不重叠时，Druid 会为每个段分别创建一个压缩任务，以便在压缩后的段中保留其段粒度。

如果多个段在压缩前具有不同的段粒度，但时间间隔有部分重叠，Druid 会尝试找出重叠时间间隔的起点和终点，并为压缩后的段选用最接近的段粒度级别。

例如，考虑两个相互重叠的段：段 "A" 的时间间隔为 01/01/2020-01/02/2020，粒度为天；段 "B" 的时间间隔为 01/01/2020-02/01/2020。Druid 会尝试合并并压缩这些重叠的段。在这个例子中，两个段的最早开始时间是 01/01/2020，最晚结束时间是 02/01/2020。尽管它们的段粒度不同，Druid 仍会将它们压缩在一起。即使段 A 原本的段粒度是天，Druid 也会为新压缩的段使用月作为段粒度。

### 查询粒度的处理 {#query-granularity-handling}

除非你在 [`granularitySpec`](manual-compaction.md#compaction-granularity-spec) 中修改了查询粒度，否则 Druid 会为压缩后的段保留原有的查询粒度。如果多个段在压缩前具有不同的查询粒度，Druid 会为压缩生成的段选择其中最细的粒度。例如，如果一个压缩任务合并了两个段，一个的查询粒度为天，另一个为分钟，那么生成的段将使用分钟作为查询粒度。

:::info
 在 Apache Druid 0.21.0 及更早版本中，无论原始段的查询粒度是什么，Druid 都会将压缩后段的粒度设置为默认粒度 `NONE`。
:::

如果你在压缩中将查询粒度从较细的粒度（如月）改为较粗的查询粒度（如年），Druid 会用粒度更粗的段覆盖原始段。由于新段的粒度更粗，运行 Kill 任务删除这些时间间隔内被覆盖的段后，你将永久丢失粒度更细的数据。

### 维度的处理 {#dimension-handling}

Apache Druid 支持 schema 变更。因此，即使属于同一个数据源，不同段的维度也可能不同。请参阅 [schema 不同的段](../design/segments.md#segments-with-different-schemas)。如果输入段的维度不同，压缩生成的段会包含所有输入段的全部维度。

即使输入段的维度集合相同，维度的顺序或数据类型也可能不同。在数据类型和顺序上，较新段的维度优先于较旧段，因为较新的段更有可能具有期望的顺序和数据类型。

如果你想控制维度顺序，或者确保维度类型为特定值，可以在压缩任务规范中配置自定义的 `dimensionsSpec`。

### Rollup {#rollup}

只有当所有输入段都设置了 `rollup` 时，Druid 才会对输出段进行 rollup。
更多详情请参阅 [Rollup](../ingestion/rollup.md)。
你可以使用[段元数据查询](../querying/segmentmetadataquery.md#analysistypes)检查段是否经过了 rollup。

## 了解更多 {#learn-more}

更多信息请参阅以下主题：
- [段优化](../operations/segment-optimization.md)：帮助判断压缩是否对你的场景有帮助。
- [手动压缩](./manual-compaction.md)：如何运行一次性的压缩任务。
- [自动压缩](automatic-compaction.md)：如何启用和配置自动压缩。
