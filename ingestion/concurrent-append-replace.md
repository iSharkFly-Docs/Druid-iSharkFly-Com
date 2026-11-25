---
title: "并发追加与替换"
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

# 并发追加与替换

并发追加与替换（concurrent append and replace）可以在向数据源的某个时间间隔追加新数据的同时，安全地替换该间隔中的已有数据。这一功能最常见的用途之一，是在某个间隔的压缩（compaction）正在进行时，向该间隔追加新数据（例如通过流式摄取）。在此期间摄取的数据，Druid 会使用 `dynamic` 分区进行分区。之后再次运行压缩时，会按照你在压缩配置中指定的粒度对这些数据进行分区。

要启用并发追加与替换，请使用上下文标志 `useConcurrentLocks`。Druid 随后会为你确定正确的锁类型，即追加锁或替换锁。虽然你也可以手动设置锁类型，但我们不建议这样做。

## 更新压缩配置以使用并发锁 {#update-compaction-config-to-use-concurrent-locks}

如果你希望在压缩运行期间向数据源追加数据，需要通过更新压缩设置来为该数据源启用并发追加与替换。

### 在 Druid Web 控制台中更新压缩配置 {#update-compaction-config-from-the-druid-web-console}

在数据源的 **Compaction config** 中，启用 **Use concurrent locks**。

有关如何在 UI 中访问压缩配置，请参阅[使用 Web 控制台启用自动压缩](../data-management/automatic-compaction.md#manage-auto-compaction-using-the-web-console)。

### 使用 REST API 更新压缩配置 {#update-compaction-config-using-rest-api}
 
像通过 API 设置其他自动压缩配置一样，添加 `taskContext`：

```shell
curl --location --request POST 'http://localhost:8081/druid/coordinator/v1/config/compaction' \
--header 'Content-Type: application/json' \
--data-raw '{
    "dataSource": "YOUR_DATASOURCE",
    "taskContext": {
        "useConcurrentLocks": true
    }
}'
```

## 在摄取作业中使用并发锁 {#use-concurrent-locks-in-ingestion-jobs}

你还需要将摄取作业配置为允许使用并发锁。

你可以像为摄取作业提供其他参数一样，通过 API 或 UI 提供该上下文参数。

### 在 Druid Web 控制台中使用并发锁 {#use-concurrent-locks-in-the-druid-web-console}

在用于经典批量（基于 JSON）摄取和流式摄取的 **Load data** 向导中，在 **Publish** 步骤启用以下配置：**Use concurrent locks**。

### 在 REST API 中使用并发锁 {#use-concurrent-locks-in-the-rest-apis}

如果你使用 API，请将以下 JSON 片段添加到 supervisor 规范或摄取规范中：

```json
"context": {
   "useConcurrentLocks": true
}
```

## 更新 Overlord 属性，使所有摄取和压缩作业都使用并发锁 {#update-overlord-properties-to-use-concurrent-locks-for-all-ingestion-and-compaction-jobs}

如果集群中有多个数据源，逐一更新每个数据源的压缩配置和摄取作业会很繁琐。你可以改为在 Overlord 服务的 `runtime.properties` 中设置以下配置，让所有摄取和压缩作业都使用并发锁。

```bash
druid.indexer.task.default.context={"useConcurrentLocks":true}
```

## 任务锁类型 {#task-lock-types}

我们建议使用 `useConcurrentLocks` 上下文参数，让 Druid 自动为你确定任务锁类型。如果出于某种原因需要手动显式设置任务锁类型，可以在本节中了解更多相关信息。

<details>
<summary>点击此处了解更多关于锁类型的信息。</summary>

Druid 使用任务锁来确保多个相互冲突的操作不会同时发生。
任务锁有两种类型：`APPEND` 和 `REPLACE`。使用哪种锁取决于你要完成的操作。

手动设置任务锁类型时，请注意以下几点：
- 追加任务的段粒度必须等于或细于替换任务的段粒度。
- 如果持有 `APPEND` 锁的任务使用的段粒度比持有 `REPLACE` 锁的任务更粗，并发追加与替换会失败。例如，如果 `APPEND` 任务的段粒度为 YEAR，而 `REPLACE` 任务的段粒度为 MONTH，则不应使用并发追加与替换。
-  在数据源的某个时间间隔上，只能有一个任务持有 `REPLACE` 锁。
  - 多个任务可以同时在数据源的某个时间间隔上持有 `APPEND` 锁，并同时向该间隔追加数据。

#### 为摄取作业添加任务锁类型 {#add-a-task-lock-type-to-your-ingestion-job}

按如下方式为摄取作业配置任务锁类型：

- 对于流式作业，`taskLockType` 上下文参数放在 supervisor 规范中，锁类型始终为 `APPEND`。
- 对于经典的基于 JSON 的批量摄取，`taskLockType` 上下文参数放在摄取规范中，锁类型可以是 `APPEND` 或 `REPLACE`。 
 
你可以像为摄取作业提供其他参数一样，通过 API 或 UI 提供该上下文参数。

##### 使用 Druid 控制台添加任务锁 {#add-a-task-lock-using-the-druid-console}

在用于经典批量（基于 JSON 的摄取）和流式摄取的 **Load data** 向导中，你可以在 **Publish** 步骤为摄取配置任务锁类型：

- 如果将 **Append to existing** 设置为 **True**，则可以将 **Allow concurrent append tasks (experimental)** 设置为 **True**。
- 如果将 **Append to existing** 设置为 **False**，则可以将 **Allow concurrent replace tasks (experimental)** 设置为 **True**。

##### 通过 API 添加任务锁类型 {#add-the-task-lock-type-through-the-api}

如果你使用 API，请将以下 JSON 片段添加到 supervisor 规范或摄取规范中：

```json
"context": {
   "taskLockType": LOCK_TYPE
}   
```
 
`LOCK_TYPE` 取决于你要完成的操作。

如果满足以下任一条件，请将 `taskLockType` 设置为 `APPEND`：

- 使用动态分区，并且追加到现有数据（append to existing）设置为 `true`
- 摄取作业是流式摄取作业

如果你有多个以追加方式写入同一数据源的摄取作业，并且希望它们同时运行，还需要加入以下上下文参数：

```json
"useSharedLock": "true"
```

请注意，`taskLockType` 的优先级高于 `useSharedLock`。不要将 `useSharedLock` 与 `REPLACE` 任务锁一起使用。


如果你要替换数据，请将 `taskLockType` 设置为 `REPLACE`。例如，如果使用以下任一分区类型，请使用 `REPLACE`：

- 哈希分区 
- 范围分区
- 动态分区，并且追加到现有数据（append to existing）设置为 `false`

</details>

## 已知限制 {#known-limitations}

如果满足以下任一条件，请不要在数据源上使用并发追加与替换：

- 数据源的某个时间间隔中存在混合粒度的数据。例如，如果某个间隔中同时存在 DAY 和 WEEK 粒度的数据，使用并发追加与替换可能会导致数据丢失或重复。
- 数据源的压缩配置会将数据压缩成更细粒度的数据块。例如，某个数据源摄取的是 MONTH 粒度的数据，而压缩配置要将其压缩为 DAY 粒度，则可能会出现数据丢失或重复。
