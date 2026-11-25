---
title: "Broker 服务"
sidebar_label: "Broker"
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

# Broker 服务

在分布式集群部署中，Broker 服务负责路由查询。它通过 ZooKeeper 发现提供数据的服务，再通过 HTTP 轮询每个服务当前提供的段，并据此路由查询。此外，Broker 服务还会合并来自各个服务的结果集。

## 配置 {#configuration}

有关 Apache&circledR; Druid Broker 服务的配置，请参阅 [Broker 配置](../configuration/index.md#broker)。

有关 Broker 服务的基本调优指南，请参阅 [集群基本调优](../operations/basic-cluster-tuning.md#broker)。

## HTTP 端点 {#http-endpoints}

有关 Broker 支持的 API 端点列表，请参阅 [Broker API](../api-reference/legacy-metadata-api.md#broker)。

## 运行 {#running}

```
org.apache.druid.cli.Main server broker
```

## 转发查询 {#forwarding-queries}

大多数 Druid 查询都包含一个 interval 对象，用于指明所请求数据的时间范围。同样，Druid 将 [段](../design/segments.md) 按时间间隔进行分区，使每个段包含某个时间间隔内的数据，并将这些段分布到整个集群中。以一个包含 7 个段的简单数据源为例，每个段包含一周中某一天的数据。对该数据源发出的任何超过一天数据的查询都会命中多个段。这些段很可能分布在多个服务上，因此该查询也很可能会命中多个服务。

为了确定将查询转发给哪些服务，Broker 服务会先根据集群构建一个全局视图。它通过 ZooKeeper 发现 [Historical](../design/historical.md) 和流式摄取的 [Peon](../design/peons.md) 服务，然后通过 HTTP 轮询每个服务，了解它们当前提供的段。对于每个数据源，Broker 服务都会构建一条时间线，记录各个段以及提供这些段的服务。当收到针对特定数据源和时间间隔的查询时，Broker 服务会在该数据源对应的时间线中查找查询时间间隔，找出包含查询所需数据的服务，然后将查询转发给这些选中的服务。

## 缓存 {#caching}

Broker 服务使用采用 LRU 失效策略的缓存。Broker 缓存存储的是按段划分的结果。缓存可以是每个 Broker 服务本地的，也可以借助 [memcached](http://memcached.org/) 等外部分布式缓存在多个服务之间共享。每当 Broker 服务收到一个查询时，它会先将该查询映射到一组段上。其中一部分段的结果可能已经存在于缓存中，可以直接从缓存中取出。对于缓存中不存在的段结果，Broker 服务会将查询转发给
Historical 服务。Historical 服务返回结果后，Broker 会将这些结果存入缓存。实时段永远不会被缓存，因此对实时数据的请求总是会被转发给实时服务。实时数据一直在变化，缓存其结果是不可靠的。