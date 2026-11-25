---
title: "Indexer 服务"
sidebar_label: "Indexer"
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

# Indexer 服务

:::info
 Indexer 是一项可选的实验性功能。如果你主要进行批量摄取，我们建议使用 MiddleManager 和 Peon 任务执行系统，或者 [使用 Kubernetes&circledR; 的无 MiddleManager 摄取](../development/extensions-core/k8s-jobs.md)。如果你主要进行流式摄取，可以尝试 [使用 Kubernetes 的无 MiddleManager 摄取](../development/extensions-core/k8s-jobs.md) 或 Indexer 服务。
:::

Apache&circledR; Druid Indexer 服务是 Middle Manager + Peon 任务执行系统的替代方案。Indexer 不会为每个任务 fork 一个单独的 JVM 进程，而是在单个 JVM 进程中以独立线程的形式运行各个任务。

与 Middle Manager + Peon 系统相比，Indexer 的设计目标是更易于配置和部署，并能更好地在任务之间共享资源。

## 配置 {#configuration}

有关 Apache Druid Indexer 服务的配置，请参阅 [Indexer 配置](../configuration/index.md#indexer)。

## HTTP 端点 {#http-endpoints}

Indexer 服务与 [Middle Manager](../api-reference/service-status-api.md#middle-manager) 使用相同的 HTTP 端点。

## 运行 {#running}

```
org.apache.druid.cli.Main server indexer
```

## 任务资源共享 {#task-resource-sharing}

以下资源由 Indexer 服务中运行的所有任务共享。

### 查询资源 {#query-resources}

查询处理线程和缓冲区由所有任务共享。Indexer 通过一个由所有任务共享的端点来处理查询。

如果启用了 [查询缓存](../configuration/index.md#indexer-caching)，查询缓存也由所有任务共享。

### 服务器 HTTP 线程 {#server-http-threads}

Indexer 维护两个大小相同的 HTTP 线程池。
其中一个线程池专门用于 Overlord 与 Indexer 之间的任务控制消息（“chat handler 线程”），另一个线程池用于处理所有其他 HTTP 请求。

要配置线程数，请使用 `druid.server.http.numThreads` 属性。例如，如果将 `druid.server.http.numThreads` 设置为 10，就会有 10 个 chat handler 线程和 10 个非 chat handler 线程。

除了这两个线程池之外，Indexer 还会另外分配两个线程用于处理 lookup。如果没有使用 lookup，这两个线程就不会被使用。

### 内存共享 {#memory-sharing}

Indexer 使用 `druid.worker.globalIngestionHeapLimitBytes` 属性，为其运行的所有任务设置一个全局堆内存上限。

这个全局上限会平均分配给由 `druid.worker.capacity` 配置的各个任务槽。

为了应用每个任务的堆内存上限，Indexer 会覆盖任务调优配置中的 `maxBytesInMemory`，也就是说会忽略默认值或任何用户配置的值。它还会将 `maxRowsInMemory` 覆盖为一个实际上无限大的值：Indexer 不支持行数限制。

默认情况下，`druid.worker.globalIngestionHeapLimitBytes` 设置为可用 JVM 堆内存的 1/6。之所以选择这个默认值，是为了与使用 Middle Manager + Peon 系统时任务调优配置中 `maxBytesInMemory` 的默认值保持一致，后者同样是 JVM 堆内存的 1/6。

堆内存中保存的行数据的峰值用量，取决于任务调优配置中 `maxBytesInMemory` 和 `maxPendingPersists` 这两个属性之间的相互作用。当任务在堆中保存的行数据量达到 `maxBytesInMemory` 指定的上限时，任务会持久化堆中的行数据。持久化开始后，在持久化运行期间，任务可以再次摄取最多 `maxBytesInMemory` 字节的行数据。

这意味着行数据在堆中的峰值用量最多可以达到大约 `maxBytesInMemory * (2 + maxPendingPersists)`。`maxPendingPersists` 的默认值为 0，即允许 1 个持久化操作与摄取工作并发运行。

堆内存的其余部分则预留给查询处理、段的持久化/合并操作以及其他杂项堆内存使用。

### 并发段持久化/合并限制 {#concurrent-segment-persist-merge-limits}

为了帮助降低峰值内存用量，Indexer 会对所有运行中任务的并发段持久化/合并操作数量施加限制。

默认情况下，并发持久化/合并操作的数量限制为 `(druid.worker.capacity / 2)`，向下取整。可以通过 `druid.worker.numConcurrentMerges` 属性配置此限制。

## 当前限制 {#current-limitations}

使用 Indexer 时，目前不支持单独的任务日志；所有任务日志消息都会记录在 Indexer 服务的日志中。

目前，Indexer 对每个任务施加相同的内存限制。在以后的版本中，将会移除每个任务的内存限制，只保留全局限制。并发合并的限制也将被移除。

在以后的版本中，每个任务的内存用量将实现动态管理。有关 Indexer 未来改进的详细信息，请参阅 https://github.com/apache/druid/issues/7900。
