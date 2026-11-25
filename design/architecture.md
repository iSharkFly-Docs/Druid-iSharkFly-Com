---
title: "架构"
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

# 架构

Druid 采用分布式架构，设计上对云环境友好且易于运维。你可以独立地配置和扩展各个服务，从而在集群运维上获得最大的灵活性。这种设计还增强了容错能力：某个组件出现故障不会立即影响其他组件。

下图展示了构成 Druid 架构的各个服务、它们在服务器上的典型部署方式，以及查询和数据在该架构中的流转方式。

![Druid 架构](../en/assets/druid-architecture.svg)

以下各节介绍该架构中的各个组件。

## Druid 服务 {#druid-services}

Druid 有以下几种类型的服务：

* [Coordinator](../design/coordinator.md) 管理集群上数据的可用性。
* [Overlord](../design/overlord.md) 控制数据摄取工作负载的分配。
* [Broker](../design/broker.md) 处理来自外部客户端的查询。
* [Router](../design/router.md) 将请求路由到 Broker、Coordinator 和 Overlord。
* [Historical](../design/historical.md) 存储可查询的数据。
* [Middle Manager](../design/middlemanager.md) 和 [Peon](../design/peons.md) 负责摄取数据。
* [Indexer](../design/indexer.md) 是 Middle Manager + Peon 任务执行体系的替代方案。

你可以在 Web 控制台的 **Services** 选项卡中查看各个服务：

![Druid 服务](../en/assets/services-overview.png "Web 控制台中的服务")

## Druid 服务器 {#druid-servers}

你可以按照自己的偏好部署 Druid 服务。为了便于部署，我们建议将它们划分为三种服务器类型：[Master](#master-server)、[Query](#query-server) 和 [Data](#data-server)。

### 主服务器 {#master-server}

主服务器负责管理数据摄取和数据可用性。它负责启动新的摄取作业，并协调 [数据服务器](#data-server)上数据的可用性。

主服务器将工作分给 Coordinator 和 Overlord 两种服务。

#### Coordinator 服务 {#coordinator-service}

[Coordinator](../design/coordinator.md) 服务监管 数据服务器上的 Historical 服务。它们负责将段分配给特定的服务器，并确保段在各个 Historical 之间保持良好的均衡。

#### Overlord 服务 {#overlord-service}

[Overlord](../design/overlord.md) 服务监管 数据服务器上的 Middle Manager 服务，是 Druid 数据摄取的控制者。它们负责将摄取任务分配给 Middle Manager，并协调段的发布。

### 查询服务器 {#query-server}

查询服务器提供供用户和客户端应用程序交互的端点，将查询路由到 数据服务器或其他 查询服务器（也可以选择代理 主服务器的请求）。

查询服务器将工作分给 Broker 和 Router 两种服务。

#### Broker 服务 {#broker-service}

[Broker](../design/broker.md) 服务接收来自外部客户端的查询，并将这些查询转发给 数据服务器。Broker 收到这些子查询的结果后，会将结果合并并返回给调用方。通常，你应该查询 Broker，而不是直接查询 数据服务器上的 Historical 或 Middle Manager 服务。

#### Router 服务 {#router-service}

[**Router**](../design/router.md) 服务在 Broker、Overlord 和 Coordinator 前面提供统一的 API 网关。

Router 服务还运行 [Web 控制台](../operations/web-console.md)，这是一个用于加载数据、管理数据源和任务，以及查看服务器状态和段信息的 UI。

### 数据服务器 {#data-server}

数据服务器执行摄取作业并存储可查询的数据。

数据服务器将工作分给 Historical 和 Middle Manager 两种服务。

#### Historical 服务 {#historical-service}

[**Historical**](../design/historical.md) 服务负责历史数据的存储和查询，其中也包括已在系统中停留足够长时间并已提交的流式数据。Historical 服务从深度存储下载段，并响应针对这些段的查询。它们不接受写入。

#### Middle Manager 服务 {#middle-manager-service}

[**Middle Manager**](../design/middlemanager.md) 服务负责将新数据摄取到集群中。它们负责
从外部数据源读取数据并发布新的 Druid 段。

##### Peon 服务 {#peon-service}

[**Peon**](../design/peons.md) 服务是由 Middle Manager 派生出来的任务执行引擎。每个 Peon 运行在一个独立的 JVM 中，负责执行单个任务。Peon 总是与派生它的 Middle Manager 运行在同一台主机上。

#### Indexer 服务（可选） {#indexer-service-optional}

[**Indexer**](../design/indexer.md) 服务是 Middle Manager 和 Peon 的替代方案。Indexer
不会为每个任务派生独立的 JVM 进程，而是在单个 JVM 进程中以独立线程的形式运行任务。

与 MiddleManager + Peon 体系相比，Indexer 的设计目标是更易于配置和部署，并更好地实现任务之间的资源共享，这对流式摄取有所帮助。Indexer 目前被标记为[实验性](../development/experimental.md)功能。

通常，你只会部署以下选项之一：MiddleManager、[基于 Kubernetes&circledR; 的无 MiddleManager 摄取](../development/extensions-core/k8s-jobs.md)，或 Indexer。你不应同时部署其中多个选项。

## 服务的共置部署 {#colocation-of-services}

对于大多数集群来说，按服务器类型将 Druid 服务部署在一起通常能更好地利用硬件资源。
对于规模非常大的集群，可能需要将 Druid 服务拆分开，让它们分别运行在单独的服务器上，以避免资源争用。

本节介绍与服务共置部署相关的指导原则和配置参数。

### Coordinator 和 Overlord {#coordinators-and-overlords}

Coordinator 服务的工作负载往往会随着集群中段数量的增加而增加。Overlord 的工作负载同样会随集群中段数量的增加而增加，但增幅小于 Coordinator。

在段数量非常多的集群中，可以考虑将 Coordinator 和 Overlord 服务分开部署，为 Coordinator 的段均衡工作提供更多资源。

你可以通过设置 `druid.coordinator.asOverlord.enabled` 属性，将 Coordinator 和 Overlord 服务作为一个合并的服务来运行。
更多信息请参阅 [Coordinator 运行配置](../configuration/index.md#coordinator-operation)。

### Historical 和 Middle Manager {#historicals-and-middle-managers}

当摄取或查询负载较高时，可以考虑将 Historical 和 Middle Manager 服务部署在不同的主机上，以避免 CPU 和内存争用。

Historical 服务还能从用于内存映射段的空闲内存中受益，这也是将 Historical 和 Middle Manager 服务分开部署的另一个理由。

## 外部依赖 {#external-dependencies}

除了内置的服务类型之外，Druid 还有三个外部依赖。这样设计是为了能够
利用已有的基础设施（如果有的话）。

### 深度存储 {#deep-storage}

Druid 使用深度存储来保存所有已摄取到系统中的数据。深度存储是每台 Druid 服务器都能访问的共享文件
存储。在集群部署中，它通常是 S3 或 HDFS 这样的分布式对象存储，或者是网络挂载的文件系统。在单服务器部署中，它通常是本地磁盘。

Druid 将深度存储用于以下用途：

- 存储你摄取的所有数据。为了低延迟查询而加载到 Historical 服务上的段，也会保存在深度存储中作为备份。此外，只存在于深度存储中的段可以用于[从深度存储查询](../querying/query-from-deep-storage.md)。
- 作为在 Druid 服务之间进行后台数据传输的方式。Druid 将数据存储在称为*段*（segment）的文件中。

Historical 服务会将数据段缓存在本地磁盘上，并通过该缓存以及内存缓存来响应查询。
Historical 服务磁盘上的段带来了 Druid 闻名的低延迟查询性能。

你也可以直接从深度存储查询。当你查询只存在于深度存储中的段时，你会牺牲一部分性能，换来的是无需扩展 Historical 服务就能查询更多数据的能力。

在确定存储容量时，请注意以下几点：

- 深度存储需要能够容纳你摄取到 Druid 中的全部数据。
- Historical 服务的磁盘存储需要能够容纳你要加载到其上以运行查询的数据。Historical 服务上的数据应当是你经常访问、并且需要进行低延迟查询的数据。

深度存储是 Druid 弹性、容错设计中的重要组成部分。即使所有数据服务器都丢失并重新部署，Druid
也能从深度存储中引导恢复。

更多详细信息，请参阅[深度存储](../design/deep-storage.md)页面。

### 元数据存储 {#metadata-storage}

元数据存储保存各种共享的系统元数据，例如段的使用信息和任务信息。在
集群部署中，它通常是 PostgreSQL 或 MySQL 这样的传统 RDBMS。在单服务器
部署中，它通常是本地存储的 Apache Derby 数据库。

更多详细信息，请参阅[元数据存储](../design/metadata-storage.md)页面。

### ZooKeeper {#zookeeper}

用于内部服务发现、协调和 leader 选举。

更多详细信息，请参阅 [ZooKeeper](zookeeper.md) 页面。

## 了解更多 {#learn-more}

更多信息请参阅以下主题：

* [存储组件](storage.md)：了解 Druid 中的数据存储。
* [段](segments.md)：了解段文件。
* [查询处理](../querying/query-processing.md)：从整体上了解 Druid 如何处理查询。
