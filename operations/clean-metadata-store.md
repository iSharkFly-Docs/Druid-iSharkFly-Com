---
title: "自动清理元数据记录"
sidebar_label: "自动清理元数据"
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

# 自动清理元数据记录

Apache&circledR; Druid 依靠[元数据存储](../design/metadata-storage.md)来跟踪数据存储、运维操作和系统配置等信息。
元数据存储包含以下内容：

- 段记录
- 审计记录
- supervisor 记录
- 规则记录
- 压缩配置记录
- 由 supervisor 创建的数据源记录
- 索引器任务日志
- 索引状态（Indexing State）记录

从 Apache Druid 中删除某些实体后，与该实体相关的记录可能仍留在元数据存储中。
如果数据源的变动率很高，即频繁创建和删除大量短期存在的数据源，或者压缩配置、规则等相关实体，这些残留记录可能会占满元数据存储并导致性能问题。
为了保持元数据存储的性能，可以将 Apache Druid 配置为自动从元数据存储中删除与已删除实体相关的记录。

默认情况下，Druid 会自动清理超过 90 天的元数据。
这适用于本文涉及的所有元数据实体，但压缩配置记录和索引器任务日志除外，这两者的清理默认是禁用的。
对于支持的元数据类型，可以通过该记录的 `durationToRetain` 属性配置其保留期。
某些记录在清理之前可能还需要满足额外的条件。

关于如何针对特定场景定制自动元数据清理，请参阅[示例](#example-configuration-for-automated-metadata-cleanup)。


## 自动清理策略 {#automated-cleanup-strategies}

在以下几种情况下，应考虑自动清理与已删除数据源相关的元数据：
- 你知道存在大量高变动率的数据源，例如有脚本定期创建和删除 supervisor。
- 元数据数据库所在的硬盘出现空间被占满的问题。
- 元数据数据库遇到性能问题，例如 API 调用非常慢或执行失败。

如果出于合规要求需要保留审计记录，而又启用了审计记录的自动清理，请使用其他方式保存审计元数据，例如定期将审计元数据记录导出到外部存储。

## 配置自动元数据清理 {#configure-automated-metadata-cleanup}

如本节所述，可以为每种实体分别配置清理。
除非另有说明，请在 `coordinator/runtime.properties` 文件中定义这些属性。

一种实体的清理可能依赖于另一种实体的清理，具体如下：
- 必须先配置[段记录的 Kill 任务](#segment-records-and-segments-in-deep-storage-kill-task)，才能为[规则](#rules-records)或[压缩配置](#compaction-configuration-records)配置自动清理。
- 元数据管理任务的调度频率必须等于或高于最频繁的清理作业。例如，如果最频繁的清理作业每小时执行一次，就应将元数据存储管理周期设置为一小时或更短：`druid.coordinator.period.metadataStoreManagementPeriod=P1H`。

有关配置属性的详细信息，请参阅[元数据管理](../configuration/index.md#metadata-management)。
如果想跳过细节，可以直接查看配置自动元数据清理的[示例](#example-configuration-for-automated-metadata-cleanup)。

### 段记录和深度存储中的段（Kill 任务） {#segment-records-and-segments-in-deep-storage-kill-task}

:::info
 Kill 任务是本文中唯一会影响深度存储中实际数据的配置，而不仅仅是元数据或日志。
:::

当同时满足以下两个条件时，段记录和深度存储中的段即可被删除：

- 根据 Coordinator 动态配置中设置的 `killDataSourceWhitelist`，满足 Kill 任务数据源配置的资格要求。请参阅[动态配置](../configuration/index.md#dynamic-configuration)。
- 自创建以来已经超过 `durationToRetain` 时间。

要在 Coordinator 上配置自动 kill 未使用的段，请参阅 [Coordinator 上的数据管理](../configuration/index.md#data-management)。

### 审计记录 {#audit-records}

所有审计记录在创建后超过 `durationToRetain` 时间即可被删除。

审计记录清理使用以下配置：
 - `druid.coordinator.kill.audit.on`：为 `true` 时启用审计记录的清理。
 - `druid.coordinator.kill.audit.period`：以 [ISO 8601 格式](https://en.wikipedia.org/wiki/ISO_8601#Durations)定义清理作业检查并删除符合条件的审计记录的频率。默认为 `P1D`。
 - `druid.coordinator.kill.audit.durationToRetain`：以 [ISO 8601 格式](https://en.wikipedia.org/wiki/ISO_8601#Durations)定义保留期，审计记录在创建后超过该时长即可被删除。

### supervisor 记录 {#supervisor-records}

当 supervisor 已终止，并且自创建以来已超过 `durationToRetain` 时间时，supervisor 记录即可被删除。

supervisor 记录清理使用以下配置：
 - `druid.coordinator.kill.supervisor.on`：为 `true` 时启用 supervisor 记录的清理。
 - `druid.coordinator.kill.supervisor.period`：以 [ISO 8601 格式](https://en.wikipedia.org/wiki/ISO_8601#Durations)定义清理作业检查并删除符合条件的 supervisor 记录的频率。默认为 `P1D`。
 - `druid.coordinator.kill.supervisor.durationToRetain`：以 [ISO 8601 格式](https://en.wikipedia.org/wiki/ISO_8601#Durations)定义保留期，supervisor 记录在创建后超过该时长即可被删除。

### 规则记录 {#rules-records}

当数据源的所有段都已被 Kill 任务删除，并且自创建以来已超过 `durationToRetain` 时间时，规则记录即可被删除。规则的自动清理需要配置 [Kill 任务](#segment-records-and-segments-in-deep-storage-kill-task)。

规则记录清理使用以下配置：
 - `druid.coordinator.kill.rule.on`：为 `true` 时启用规则记录的清理。
 - `druid.coordinator.kill.rule.period`：以 [ISO 8601 格式](https://en.wikipedia.org/wiki/ISO_8601#Durations)定义清理作业检查并删除符合条件的规则记录的频率。默认为 `P1D`。
 - `druid.coordinator.kill.rule.durationToRetain`：以 [ISO 8601 格式](https://en.wikipedia.org/wiki/ISO_8601#Durations)定义保留期，规则记录在创建后超过该时长即可被删除。

### 压缩配置记录 {#compaction-configuration-records}

默认情况下，Druid 会保留所有压缩配置记录，这适用于大多数场景。
如果你会高频率地创建和删除短期存在的数据源，并且为这些数据源设置了自动压缩配置，那么可以考虑开启压缩配置记录的自动清理。

:::info
 启用压缩配置记录的自动清理后，如果在某个数据源尚不存在时就为其创建了压缩配置（例如初始摄取仍在进行中），Druid 可能会删除该压缩配置。
为防止配置被过早删除，请等到数据源创建完成后，再将压缩配置应用到该数据源。
:::

与其他元数据记录不同，压缩配置记录没有通过 `durationToRetain` 设置的保留期。对于不活跃的数据源（即既没有已使用的段也没有未使用的段的数据源），Druid 会在每个清理周期中删除其压缩配置记录。

数据源的所有段都被 Kill 任务删除后，`druid_config` 表中的压缩配置记录即可被删除。压缩配置的自动清理需要配置 [Kill 任务](#segment-records-and-segments-in-deep-storage-kill-task)。

压缩配置清理使用以下配置：
 - `druid.coordinator.kill.compaction.on`：为 `true` 时启用压缩配置记录的清理。
 - `druid.coordinator.kill.compaction.period`：以 [ISO 8601 格式](https://en.wikipedia.org/wiki/ISO_8601#Durations)定义清理作业检查并删除符合条件的压缩配置记录的频率。默认为 `P1D`。


:::info
如果现有的压缩配置已经非常大，可能会由于审计日志的大小限制而无法删除压缩配置。这种情况下，可以设置 `druid.audit.manager.maxPayloadSizeBytes` 和 `druid.audit.manager.skipNullField` 来避免审计问题。请参阅[审计日志](../configuration/index.md#audit-logging)。
:::

### 索引状态记录 {#indexing-state-records}

:::info
索引状态记录由 Overlord 负责清理，因此本节的配置应写在 `overlord/runtime.properties` 文件中。
:::

:::info
只有在使用自动压缩 supervisor 时才会创建索引状态记录。
:::

在以下情况下，索引状态记录即可被删除：
- 没有任何 `used` 段的 `indexing_state_fingerprint` 等于该记录的 `fingerprint`。
- 记录的 `pending` 状态被设置为 `true`。

索引状态清理使用以下配置：
 - `druid.overlord.kill.indexingStates.on`：为 `true` 时启用索引状态记录的清理。
 - `druid.overlord.kill.indexingStates.period`：以 [ISO 8601 格式](https://en.wikipedia.org/wiki/ISO_8601#Durations)定义清理作业检查并删除符合条件的索引状态记录的频率。默认为 `P1D`。
 - `druid.overlord.kill.indexingStates.durationToRetain`：以 [ISO 8601 格式](https://en.wikipedia.org/wiki/ISO_8601#Durations)定义保留期，索引状态记录在被标记为 `used=false` 后超过该时长即可被删除。默认为 `P7D`。
 - `druid.overlord.kill.indexingStates.pendingDurationToRetain`：以 [ISO 8601 格式](https://en.wikipedia.org/wiki/ISO_8601#Durations)定义保留期，处于 pending 状态的索引状态记录在创建后超过该时长即可被删除。默认为 `P7D`。
   - 建议将该值设置得大于压缩任务的最长预期持续时间，以免 pending 记录被过早删除。

### 由 supervisor 创建的数据源记录 {#datasource-records-created-by-supervisors}

当 supervisor 已终止或在 `druid_supervisors` 表中不存在，并且自创建以来已超过 `durationToRetain` 时间时，由 supervisor 创建的数据源记录即可被删除。

数据源记录清理使用以下配置：
 - `druid.coordinator.kill.datasource.on`：为 `true` 时启用对由 supervisor 创建的数据源的清理。
 - `druid.coordinator.kill.datasource.period`：以 [ISO 8601 格式](https://en.wikipedia.org/wiki/ISO_8601#Durations)定义清理作业检查并删除符合条件的数据源记录的频率。默认为 `P1D`。
 - `druid.coordinator.kill.datasource.durationToRetain`：以 [ISO 8601 格式](https://en.wikipedia.org/wiki/ISO_8601#Durations)定义保留期，数据源记录在创建后超过该时长即可被删除。

### 索引器任务日志 {#indexer-task-logs}

可以配置 Overlord 定期删除索引器任务日志及其相关元数据。在清理过程中，Overlord 会删除以下内容：
* 深度存储中的索引器任务日志。
* [元数据存储](../configuration/index.md#metadata-storage)中任务表（默认名为 `druid_tasks`）里的索引器任务日志元数据。

要配置由 Overlord 清理任务日志，请在 `overlord/runtime.properties` 文件中设置以下属性。

Overlord 上的索引器任务日志清理使用以下配置：
- `druid.indexer.logs.kill.enabled`：为 `true` 时启用任务日志的清理。
- `druid.indexer.logs.kill.durationToRetain`：定义任务日志的保留时长，单位为毫秒。
- `druid.indexer.logs.kill.initialDelay`：定义 Overlord 启动后到执行第一次任务日志 kill 作业之间的时长，单位为毫秒。
- `druid.indexer.logs.kill.delay`：两次任务日志 kill 作业之间的间隔时长，单位为毫秒。

更多详细信息，请参阅[任务日志](../configuration/index.md#task-logging)。


## 禁用自动元数据清理 {#disable-automated-metadata-cleanup}

Druid 会自动清理元数据记录，但不包括压缩配置记录和索引器任务日志。
要禁用自动元数据清理，

请在 `coordinator/runtime.properties` 文件中设置以下属性：

```properties
# Keep unused segments
druid.coordinator.kill.on=false

# Keep audit records
druid.coordinator.kill.audit.on=false

# Keep supervisor records
druid.coordinator.kill.supervisor.on=false

# Keep rules records
druid.coordinator.kill.rule.on=false

# Keep datasource records created by supervisors
druid.coordinator.kill.datasource.on=false
```
并在 `overlord/runtime.properties` 文件中设置以下属性：

```properties
# Keep indexing state records
druid.overlord.kill.indexingStates.on=false
```

## 自动元数据清理配置示例 {#example-configuration-for-automated-metadata-cleanup}

假设你有脚本每天创建和删除数百个数据源及相关实体，而你不希望残留记录占满元数据存储。这些数据源及相关实体通常只存在一到两天。因此，你希望运行一个清理作业，在 7 天缓冲期之后（以备需要恢复数据）识别并删除至少已存在 4 天的残留记录。审计日志是个例外，需要保留 30 天：

Coordinator 配置（`coordinator/runtime.properties`）：

```properties
...
# Schedule the metadata management store task for every hour:
druid.coordinator.period.metadataStoreManagementPeriod=PT1H

# Set a kill task to poll every day to delete segment records and segments
# in deep storage > 4 days old after a 7-day buffer period. When druid.coordinator.kill.on is set to true,
# you can set killDataSourceWhitelist in the dynamic configuration to limit
# the datasources that can be killed.
# Required also for automated cleanup of rules and compaction configuration.

druid.coordinator.kill.on=true
druid.coordinator.kill.period=P1D
druid.coordinator.kill.durationToRetain=P4D
druid.coordinator.kill.bufferPeriod=P7D
druid.coordinator.kill.maxSegments=1000

# Poll every day to delete audit records > 30 days old
druid.coordinator.kill.audit.on=true
druid.coordinator.kill.audit.period=P1D
druid.coordinator.kill.audit.durationToRetain=P30D

# Poll every day to delete supervisor records > 4 days old
druid.coordinator.kill.supervisor.on=true
druid.coordinator.kill.supervisor.period=P1D
druid.coordinator.kill.supervisor.durationToRetain=P4D

# Poll every day to delete rules records > 4 days old
druid.coordinator.kill.rule.on=true
druid.coordinator.kill.rule.period=P1D
druid.coordinator.kill.rule.durationToRetain=P4D

# Poll every day to delete compaction configuration records
druid.coordinator.kill.compaction.on=true
druid.coordinator.kill.compaction.period=P1D

# Poll every day to delete datasource records created by supervisors > 4 days old
druid.coordinator.kill.datasource.on=true
druid.coordinator.kill.datasource.period=P1D
druid.coordinator.kill.datasource.durationToRetain=P4D
...
```

Overlord 配置——如果使用自动压缩 supervisor（`overlord/runtime.properties`）：

```properties
...
# Poll every day to delete pending or unreferenced indexing state records > 4 days old
druid.overlord.kill.indexingStates.on=true
druid.overlord.kill.indexingStates.period=P1D
druid.overlord.kill.indexingStates.durationToRetain=P4D
druid.overlord.kill.indexingStates.pendingDurationToRetain=P4D
...
```

## 了解更多 {#learn-more}
更多信息请参阅以下主题：
- [元数据管理](../configuration/index.md#metadata-management)：元数据存储配置参考。
- [元数据存储](../design/metadata-storage.md)：元数据存储数据库概述。

