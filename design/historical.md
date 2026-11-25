---
title: "Historical 服务"
sidebar_label: "Historical"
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

# Historical 服务

Historical 服务负责存储和查询历史数据。
Historical 服务将数据段缓存在本地磁盘上，并基于该缓存以及内存缓存来处理查询。

## 配置 {#configuration}

有关 Apache&circledR; Druid Historical 服务的配置，请参阅 [Historical 配置](../configuration/index.md#historical)。

有关 Historical 服务的基本调优指南，请参阅 [集群基本调优](../operations/basic-cluster-tuning.md#historical)。

## HTTP 端点 {#http-endpoints}

有关 Historical 支持的 API 端点列表，请参阅 [服务状态 API 参考](../api-reference/service-status-api.md#historical)。

## 运行 {#running}

```
org.apache.druid.cli.Main server historical
```

## 加载和提供段 {#loading-and-serving-segments}

每个 Historical 服务都会将段文件从深度存储复制或拉取到本地磁盘上一个称为段缓存的区域。要配置每个 Historical 服务上段缓存的大小和位置，请设置 `druid.segmentCache.locations`。
有关更多信息，请参阅 [段缓存大小](../operations/basic-cluster-tuning.md#segment-cache-size)。

[Coordinator](../design/coordinator.md) 负责控制将段分配给哪些 Historical，以及段在各个 Historical 之间的均衡。Historical 服务之间不会直接通信。Coordinator 通过 HTTP 向每个 Historical 发送段的加载和删除请求，而每个 Historical 都会暴露一个 HTTP 端点，供 Coordinator 轮询其段分配的当前状态。

当 Historical 服务收到加载请求时，它会先检查自己的段缓存。如果缓存中没有该段的任何信息，Historical 会使用请求中附带的段元数据（包括该段在深度存储中的位置，以及如何解压和处理它）从深度存储中拉取该段。

有关段元数据以及 Druid 段的更多信息，请参阅 [段](../design/segments.md)。

Historical 服务从深度存储中拉取并处理完一个段后，Druid 会将该段通告为可供 Broker 查询。Historical 通过一个 HTTP 端点（`/druid-internal/v1/segments`）暴露其当前提供的段集合，Broker 会轮询该端点，以了解每个 Historical 正在提供哪些数据。

有关 Broker 如何确定哪些数据可供查询的更多信息，请参阅 [Broker](broker.md)。

为了让段缓存中的数据尽快可供查询，Historical 服务在启动时会扫描本地段缓存，并通告在其中找到的段。

## 从缓存加载和提供段 {#loading-and-serving-segments-from-cache}

段缓存使用 [内存映射](https://en.wikipedia.org/wiki/Mmap)。缓存会占用底层操作系统的内存，这样 Historical 就可以将段文件的部分内容保存在内存中，从而在数据层面提升查询性能。内存中的段缓存会受到 Historical JVM 的大小、堆内存 / 直接内存缓冲区以及操作系统上其他服务的影响。

在查询时，如果段文件中所需的部分已经存在于内存映射缓存（即“页缓存”）中，Historical 会复用它，直接从内存中读取。如果不在内存映射缓存中，Historical 会从磁盘读取该段的这部分内容。在这种情况下，新数据有可能会把其他段的数据挤出内存。这意味着，操作系统的空闲内存越接近 `druid.server.maxSize`，段数据就越有可能位于内存中，从而缩短查询时间。反之，操作系统的空闲内存越少，Historical 就越有可能从磁盘读取段。

请注意，这种内存映射的段缓存是在其他 [查询级缓存](../querying/caching.md) 之外额外提供的。

## 查询段 {#querying-segments}

你可以配置 Historical 服务，让它为其处理的每个查询记录日志并上报指标。
有关查询 Historical 服务的信息，请参阅 [查询](../querying/querying.md)。
