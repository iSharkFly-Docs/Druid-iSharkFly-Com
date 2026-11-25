---
title: "Router 服务"
sidebar_label: "Router"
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

# Router 服务

Router 服务负责在不同的 Broker 服务之间分发查询。默认情况下，Broker 会根据预先配置的 [数据保留规则](../operations/rule-configuration.md) 来路由查询。例如，如果将最近一个月的数据加载到一个 `hot` 集群中，那么落在最近一个月内的查询就可以被路由到一组专用的 Broker 上，而超出这一范围的查询则被路由到另一组 Broker 上。这种部署方式实现了查询隔离，使针对较重要数据的查询不会受到针对次要数据的查询的影响。

就查询路由而言，只有当你的 Druid 集群的数据规模达到 TB 级别以上时，才需要使用 Router 服务。

除了路由查询之外，Router 还运行着 [Web 控制台](../operations/web-console.md)，这是一个用于加载数据、管理数据源和任务，以及查看服务器状态和段信息的 UI。

## 配置 {#configuration}

有关 Apache&circledR; Druid Router 服务的配置，请参阅 [Router 配置](../configuration/index.md#router)。

有关 Router 服务的基本调优指南，请参阅 [集群基本调优](../operations/basic-cluster-tuning.md#router)。

## HTTP 端点 {#http-endpoints}

有关 Router 支持的 API 端点列表，请参阅 [旧版元数据 API 参考](../api-reference/legacy-metadata-api.md#datasource-information)。

## 运行 {#running}

```
org.apache.druid.cli.Main server router
```

## 将 Router 用作管理代理 {#router-as-management-proxy}

你可以配置 Router，将请求转发给处于活动状态的 Coordinator 或 Overlord 服务。在某些情况下，非活动的
Coordinator 或 Overlord 服务向活动服务进行 HTTP 重定向的机制无法正常工作，例如服务器位于负载均衡器之后，或者重定向中使用的主机名只能在内部解析。
此时，这一功能对于搭建高可用集群会很有帮助。

### 启用管理代理 {#enable-the-management-proxy}

要启用管理代理，请在 Router 的 `runtime.properties` 中设置以下内容：

```
druid.router.managementProxy.enabled=true
```

### 管理代理路由 {#management-proxy-routing}

管理代理支持隐式路由和显式路由。隐式路由是指可以根据 Druid API 的路径约定，从原始请求路径中
确定目标服务的路由。对于 Coordinator，约定的路径为 `/druid/coordinator/*`；对于 Overlord，约定的路径为 `/druid/indexer/*`。
隐式路由的便利之处在于，使用管理代理时无需修改 API 请求，只需将请求发送给 Router，
而不是发送给 Coordinator 或 Overlord。大多数 Druid API 请求都可以通过隐式路由转发。

显式路由是指发送给 Router 的请求中包含一个路径前缀，用于指明请求应被路由到哪个服务。
对于 Coordinator，该前缀为 `/proxy/coordinator`；对于 Overlord，该前缀为 `/proxy/overlord`。
对于目标不明确的 API 调用，必须使用显式路由。例如，所有 Druid 服务上都有 `/status` API，
因此需要使用显式路由来指明代理的目标。

下表对此进行了总结：

|请求路由|目标|重写后的路由|示例|
|-------------|-----------|---------------|-------|
|`/druid/coordinator/*`|Coordinator|`/druid/coordinator/*`|`router:8888/druid/coordinator/v1/datasources` -> `coordinator:8081/druid/coordinator/v1/datasources`|
|`/druid/indexer/*`|Overlord|`/druid/indexer/*`|`router:8888/druid/indexer/v1/task` -> `overlord:8090/druid/indexer/v1/task`|
|`/proxy/coordinator/*`|Coordinator|`/*`|`router:8888/proxy/coordinator/status` -> `coordinator:8081/status`|
|`/proxy/overlord/*`|Overlord|`/*`|`router:8888/proxy/overlord/druid/indexer/v1/isLeader` -> `overlord:8090/druid/indexer/v1/isLeader`|

## Router 策略 {#router-strategies}

Router 有一个可配置的策略列表，用于决定将查询路由到哪些 Broker。策略的顺序很重要，因为一旦满足某个策略的条件，就会立即选定 Broker。

### timeBoundary {#timeboundary}

```json
{
  "type":"timeBoundary"
}
```

包含此策略意味着所有 `timeBoundary` 查询总是被路由到优先级最高的 Broker。

### priority {#priority}

```json
{
  "type":"priority",
  "minPriority":0,
  "maxPriority":1
}
```

优先级小于 `minPriority` 的查询会被路由到优先级最低的 Broker，优先级大于 `maxPriority` 的查询会被路由到优先级最高的 Broker。默认情况下，`minPriority` 为 0，`maxPriority` 为 1。使用这些默认值时，如果发送一个优先级为 0 的查询（查询的默认优先级为 0），该查询会跳过优先级选择逻辑。

### manual {#manual}

此策略从查询上下文中读取参数 `brokerService`，并将查询路由到该 Broker 服务。如果查询上下文中没有指定有效的 `brokerService`，则在 `defaultManualBrokerService` 字段的值有效且非 null 的情况下，使用该字段来确定目标 Broker 服务。如果某个值存在于 `druid.router.tierToBrokerMap` 中，则认为它是有效的。
此策略既可以路由原生查询，也可以路由 SQL 查询。

在下面的示例策略中，如果在查询上下文中找不到有效的 `brokerService`，查询将被路由到 Broker `druid:broker-hot`。

```json
{
  "type": "manual",
  "defaultManualBrokerService": "druid:broker-hot"
}
```

### JavaScript {#javascript}

允许使用 JavaScript 函数定义任意的路由规则。该函数接收配置以及要执行的查询作为参数，返回查询应被路由到的 tier；如果返回 null，则表示使用默认 tier。

下面的示例函数会将包含三个以上聚合器的查询发送到优先级最低的 Broker。

```json
{
  "type" : "javascript",
  "function" : "function (config, query) { if (query.getAggregatorSpecs && query.getAggregatorSpecs().size() >= 3) { var size = config.getTierToBrokerMap().values().size(); if (size > 0) { return config.getTierToBrokerMap().values().toArray()[size-1] } else { return config.getDefaultBrokerServiceName() } } else { return null } }"
}
```

:::info
 基于 JavaScript 的功能默认处于禁用状态。有关使用 Druid JavaScript 功能的指南（包括如何启用该功能），请参阅 Druid [JavaScript 编程指南](../development/javascript.md)。
:::

## 使用策略路由 SQL 查询 {#routing-of-sql-queries-using-strategies}

要启用使用策略来路由 SQL 查询，请将 `druid.router.sql.enable` 设置为 `true`。对于给定的 SQL 查询，
只会使用所提供的 Router 策略来确定 Broker 服务。如果所有策略都无法确定，
Router 会使用 `defaultBrokerServiceName`。这一行为与原生查询略有不同：对于原生查询，Router
会先尝试使用策略来确定 Broker 服务，然后使用加载规则，如果仍然无法确定，最后才使用 `defaultBrokerServiceName`。
当 `druid.router.sql.enable` 设置为 `false`（默认值）时，Router 会使用
`defaultBrokerServiceName`。

设置 `druid.router.sql.enable` 既不会影响 Avatica JDBC 请求，也不会影响原生查询。
Druid 总是按照文档所述，使用策略和加载规则来路由原生查询。
Druid 总是根据连接 ID 来路由 Avatica JDBC 请求。

## Avatica 查询均衡 {#avatica-query-balancing}

具有相同连接 ID 的所有 Avatica JDBC 请求都必须被路由到同一个 Broker，因为 Druid 的各个 Broker 之间不共享连接状态。

为此，Druid 提供了两种内置的均衡器，它们分别对请求的连接 ID 使用 rendezvous 哈希和一致性哈希，将请求分配给 Broker。

请注意，当使用多个 Router 时，所有 Router 都应具有相同的均衡器配置，以确保它们做出相同的路由决策。

### Rendezvous 哈希均衡器 {#rendezvous-hash-balancer}

该均衡器对 Avatica 请求的连接 ID 使用 [Rendezvous 哈希](https://en.wikipedia.org/wiki/Rendezvous_hashing)，将请求分配给某个 Broker。

要使用该均衡器，请指定以下属性：

```
druid.router.avatica.balancer.type=rendezvousHash
```

如果没有设置 `druid.router.avatica.balancer` 属性，Router 默认使用 rendezvous 哈希均衡器。

### 一致性哈希均衡器 {#consistent-hash-balancer}

该均衡器对 Avatica 请求的连接 ID 使用 [一致性哈希](https://en.wikipedia.org/wiki/Consistent_hashing)，将请求分配给某个 Broker。

要使用该均衡器，请指定以下属性：

```
druid.router.avatica.balancer.type=consistentHash
```

这是一个非默认的实现，仅供实验使用。一致性哈希器在初始化以及 Broker 集合发生变化时需要更长的准备时间，但在使用 5 个 Broker 进行测试时，其 Broker 分配速度比 rendezvous 哈希器更快。两种实现的基准测试分别见 `ConsistentHasherBenchmark` 和 `RendezvousHasherBenchmark`。此外，一致性哈希器需要加锁，而 rendezvous 哈希器则不需要。

## 生产环境配置示例 {#example-production-configuration}

在这个示例中，我们的生产集群有两个 tier：`hot` 和 `_default_tier`。针对 `hot` tier 的查询通过 `broker-hot` 这组 Broker 进行路由，针对 `_default_tier` 的查询则通过 `broker-cold` 这组 Broker 进行路由。如果出现任何异常或网络问题，查询会被路由到 `broker-cold` 这组 Broker。在这个示例中，我们使用的是 c3.2xlarge EC2 实例，并假设已经存在一个 `common.runtime.properties` 文件。

JVM 设置：

```
-server
-Xmx13g
-Xms13g
-XX:NewSize=256m
-XX:MaxNewSize=256m
-XX:+UseConcMarkSweepGC
-XX:+PrintGCDetails
-XX:+PrintGCTimeStamps
-XX:+UseLargePages
-XX:+HeapDumpOnOutOfMemoryError
-XX:HeapDumpPath=/mnt/galaxy/deploy/current/
-Duser.timezone=UTC
-Dfile.encoding=UTF-8
-Djava.io.tmpdir=/mnt/tmp

-Dcom.sun.management.jmxremote.port=17071
-Dcom.sun.management.jmxremote.authenticate=false
-Dcom.sun.management.jmxremote.ssl=false
```

Runtime.properties：

```
druid.host=#{IP_ADDR}:8080
druid.plaintextPort=8080
druid.service=druid/router

druid.router.defaultBrokerServiceName=druid:broker-cold
druid.router.coordinatorServiceName=druid:coordinator
druid.router.tierToBrokerMap={"hot":"druid:broker-hot","_default_tier":"druid:broker-cold"}
druid.router.http.numConnections=50
druid.router.http.readTimeout=PT5M

# Number of threads used by the Router proxy http client
druid.router.http.numMaxThreads=100

druid.server.http.numThreads=100
```
