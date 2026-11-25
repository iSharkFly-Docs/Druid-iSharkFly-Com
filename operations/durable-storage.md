---
title: "多阶段查询引擎的持久存储"
sidebar_label: "持久存储"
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

# 多阶段查询引擎的持久存储

你可以使用持久存储来改进从深度存储查询以及基于 SQL 的摄取。

:::info
 支持使用 S3、Google Storage 和 Azure Blob Storage 作为持久存储位置。
:::

对于从深度存储查询，持久存储提供了一个可以写入查询结果的位置。对于基于 SQL 的摄取，持久存储用于临时存放中间文件，从而提高可靠性。

启用持久存储后，还会启用本地磁盘来存储临时文件，例如对数据进行排序时产生的中间文件。
任务会使用为其临时用途配置的存储空间，详见[配置任务存储大小](../ingestion/tasks.md#configuring-task-storage-sizes)。
如果配置的上限过低，Druid 可能会抛出 `NotEnoughTemporaryStorageFault` 错误。

## 启用持久存储 {#enable-durable-storage}

要启用持久存储，需要设置以下通用服务属性。

S3：

```
druid.msq.intermediate.storage.enable=true
druid.msq.intermediate.storage.type=s3

# Remote storage location
druid.msq.intermediate.storage.bucket=YOUR_BUCKET
druid.msq.intermediate.storage.prefix=YOUR_PREFIX

# Local temporary directory (on each Druid server)
druid.msq.intermediate.storage.tempDir=/path/to/your/temp/dir
```

Google Storage：

```
druid.msq.intermediate.storage.enable=true
druid.msq.intermediate.storage.type=google

# Remote storage location
druid.msq.intermediate.storage.bucket=YOUR_BUCKET
druid.msq.intermediate.storage.prefix=YOUR_PREFIX

# Local temporary directory (on each Druid server)
druid.msq.intermediate.storage.tempDir=/path/to/your/temp/dir
```

Azure Blob Storage：

```
druid.msq.intermediate.storage.enable=true
druid.msq.intermediate.storage.type=azure

# Remote storage location
druid.msq.intermediate.storage.container=YOUR_CONTAINER
druid.msq.intermediate.storage.prefix=YOUR_PREFIX

# Local temporary directory (on each Druid server)
druid.msq.intermediate.storage.tempDir=/path/to/your/temp/dir
```

有关这些设置以及其他持久存储相关设置的详细信息，请参阅[持久存储配置](../multi-stage-query/reference.md#durable-storage-configurations)。


## 在基于 SQL 的摄取查询中使用持久存储 {#use-durable-storage-for-sql-based-ingestion-queries}

运行查询时，加入上下文参数 `durableShuffleStorage` 并将其设置为 `true`。

如果希望查询对 worker 启用容错，请将 `faultTolerance` 设置为 `true`，这会自动将 `durableShuffleStorage` 设置为 `true`。

## 在从深度存储查询中使用持久存储 {#use-durable-storage-for-queries-from-deep-storage}

根据预期结果的大小，可能需要将从深度存储查询的最终结果保存到持久存储中。

默认情况下，Druid 会将从深度存储查询的最终结果保存到任务报告中。对于较小的结果集，这通常没有问题，但对于较大的结果集可能会导致超时。

运行查询时，加入上下文参数 `selectDestination` 并将其设置为 `durableStorage`：

```json
    "context":{
        ...
        "selectDestination": "durableStorage"
    }
```

你也可以将中间结果写入持久存储（`durableShuffleStorage`）以提高可靠性。worker 写入中间结果的位置与存储最终结果的位置不同。这意味着即使不把中间结果写入持久存储，也可以为结果启用持久存储。

如果将从深度存储查询的结果写入持久存储，那么当任务从元数据存储中移除时，这些结果也会被清理。

## 持久存储清理 {#durable-storage-clean-up}

为防止任务未能清理临时文件而导致持久存储被占满，可以调度一个周期性的清理器，
清理那些没有对应的 controller 任务在运行的目录。它借助存储连接器对持久存储进行操作。
持久存储位置只应用于存储集群中 MSQ 任务的输出。如果该位置还包含其他文件或目录，它们也会被一并清理。

使用 `druid.msq.intermediate.storage.cleaner.enabled` 和 `druid.msq.intermediate.storage.cleaner.delaySeconds` 来配置清理器。更多信息请参阅[持久存储配置](../multi-stage-query/reference.md#durable-storage-configurations)。

请注意，如果选择将查询结果写入持久存储，那么当任务从元数据存储中移除时，这些结果也会被清理。

