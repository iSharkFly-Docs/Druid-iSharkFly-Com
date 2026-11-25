---
title: "为混合负载配置 Druid"
sidebar_label: "混合负载"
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

# 为混合负载配置 Druid

如果经常在 Apache&circledR; Druid 集群上并发运行异构负载，请配置 Druid 合理分配集群资源，以优化整体查询性能。

每个 Druid 查询都会消耗一定的集群资源，例如处理线程、用于存放中间查询结果的内存缓冲区，以及 Broker 与数据服务器之间通信所用的 HTTP 线程。
返回大量结果的“重型”查询比运行时间短的“轻型”查询更消耗资源。
通常你不希望这些耗时长、资源密集的查询拖累短时交互式查询的性能。
例如，如果在同一个 Druid 集群中同时运行这两类查询，重型查询可能会占用所有可用的 HTTP 线程。
这会拖慢后续的查询（无论重型还是轻型），并可能导致这些查询出现超时错误。
通过适当的资源隔离，可以在执行长时间运行的低优先级查询的同时，不影响短时运行的高优先级查询。

Druid 提供以下策略来隔离资源并提升查询并发能力：
- **查询分道（laning）**：限制每个 Broker 上执行的长时间运行查询的最大数量。
- **服务分层（service tiering）**：定义不同的 Historical 和 Broker 组，根据查询优先级接收不同的查询分配。

可以使用常规的性能分析手段（例如 Druid 查询指标分析、JVM 线程转储或火焰图）对 Druid 查询进行分析，找出哪些资源受到了混合负载的影响。
最大的瓶颈很可能出现在 Broker 的 HTTP 线程上。
可以通过查询分道来缓解 Broker HTTP 线程的资源争用。
不过，混合负载也会影响其他资源，包括处理线程和合并缓冲区。
为了减轻这些资源的负担，请同时应用服务分层和查询分道。


## 查询分道 {#query-laning}

当需要运行大量具有异构负载的并发查询时，可以先从查询分道入手来优化查询性能。
查询分道会限制不太紧急的查询的资源使用，从而确保为高优先级查询保留专用资源。

查询 lane 类似于高速公路上的拼车道和普通车道。借助查询分道，Druid 会将优先 lane 与其他普通 lane 区分开来。
Druid 将低优先级查询限制在普通 lane 中，并允许高优先级查询尽可能在任何地方运行，无论是在 VIP lane 还是普通 lane 中。

在 Druid 中，查询 lane 为 Broker 的 HTTP 线程预留资源。每个 Druid 查询都需要一个 Broker 线程。Broker 上的线程数由 `druid.server.http.numThreads` 参数定义。Broker 线程也可能被查询以外的任务占用，例如健康检查。可以使用查询分道来限制分配给资源密集型查询的 HTTP 线程数，从而为短时查询和其他任务留出可用线程。

### 通用属性 {#general-properties}

在 `broker/runtime.properties` 文件中设置以下查询分道属性。

* `druid.query.scheduler.laning.strategy` – 用于将查询分配到 lane 的策略。
可以使用内置的[“high/low”分道策略](../configuration/index.md#highlow-laning-strategy)，也可以[手动定义自己的分道策略](../configuration/index.md#manual-laning-strategy)。
* `druid.query.scheduler.numThreads` – 每个 Broker 可以处理的查询总数。建议将该值设置为比 `druid.server.http.numThreads` 小 1 到 2。

默认情况下，查询调度器不限制 Broker 可以处理的查询数量。将该属性设置为有限的数值会限制线程数。如果分配的线程都已被占用，任何新进入的查询（包括交互式查询）都会在 Broker 上排队，并在请求排队时间超过所配置的超时时间后超时。所配置的超时时间等于 `MIN(Integer.MAX_VALUE, druid.server.http.maxQueryTimeout)`。如果 `druid.server.http.maxQueryTimeout` 的值为负数，请求会一直排队。 

### 特定 lane 的属性 {#lane-specific-properties}

如果使用 **high/low 分道策略**，请设置以下属性：

* `druid.query.scheduler.laning.maxLowPercent` – 用于处理低优先级查询的查询线程的最大百分比。其余查询线程专用于高优先级查询。

还可以考虑为 Broker 定义一个[优先级策略](../configuration/index.md#prioritization-strategies)，将查询标记为高优先级或低优先级。否则，请在[查询上下文](../querying/query-context-reference.md)中为新进入的查询手动设置优先级。

如果使用 **手动分道策略**，请设置以下属性：

* `druid.query.scheduler.laning.lanes.{name}` – `name` lane 中可同时运行的查询数量上限。可以根据需要定义任意多个命名 lane。
* `druid.query.scheduler.laning.isLimitPercent` – 将 lane 上限视为确切数值，还是视为 `druid.server.http.numThreads` 与 `druid.query.scheduler.numThreads` 两者中较小值的百分比。

使用手动分道时，可以在[查询上下文](../querying/query-context-reference.md)的 `lane` 参数中为新进入的查询标记所需的 lane。

有关查询分道配置的更多详细信息，请参阅[查询优先级与分道](../configuration/index.md#query-prioritization-and-laning)。

### 示例 {#example}

使用 high/low 分道策略进行查询分道的配置示例：

```
# Laning strategy
druid.query.scheduler.laning.strategy=hilo
druid.query.scheduler.laning.maxLowPercent=20

# Limit the number of HTTP threads for query processing
# This value should be less than druid.server.http.numThreads
druid.query.scheduler.numThreads=40
```


## 服务分层 {#service-tiering}

在服务分层中，可以定义不同的 Historical 和 Broker 组，根据查询所涉及的段和资源需求来管理查询。
可以限制为某些类型的查询预留的资源。
大量涉及复杂子查询或大结果集的重型查询可能会抢占高优先级交互式查询的资源。
将这些重型查询限制在单独的 Broker tier 中，可以将其影响降到最低。
当为重型查询预留的所有 Broker 都被占用时，后续的重型查询必须等待，直到指定的资源可用。
等待时间过长会导致后来的查询因超时错误而失败。

注意，可以在不划分 Broker tier 的情况下将 Historical 进程划分为多个 tier。
仅对 Historical 分层不足以满足 Druid 集群上混合负载的需求。
不过，当某些段的查询频率明显高于其他段时（例如经常分析最新的数据），这种方式就很有用。
Historical 分层会将特定时间间隔的数据分配到特定的 tier，从而支持对热数据进行更高并发的查询。 

下面的示例为 Historical 和 Broker 都演示了两个 tier：hot 和 cold。Broker 会优先处理短时的轻型查询，再处理长时间运行的重型查询。轻型查询会被路由到 hot tier，重型查询会被路由到 cold tier。

### Historical 分层 {#historical-tiering}

本节介绍如何配置段加载，以及如何将 Historical 服务分配到 tier 中。

#### 配置段加载 {#configure-segment-loading}

Coordinator 服务使用加载规则将段分配到不同 tier 的 Historical 上。
定义[加载规则](rule-configuration.md#load-rules)来指明段副本应如何分配到不同的 Historical tier。例如，可以将较新数据的段存放在性能更强的硬件上，以获得更好的性能。

加载规则有几种类型：forever、interval 和 period。根据你的使用场景为每个 Historical 选择匹配的加载规则：是加载所有段、加载某个时间间隔内的段，还是加载某个时间段内的段。
interval 和 period 加载规则必须配合相应的[删除规则](rule-configuration.md#drop-rules)使用。

在加载规则中，通过 `tieredReplicants` 属性定义 tier。为 tier 取一个描述性的名称，并指定每个 tier 应有的副本数。可以为 hot tier 指定更多的副本，以提高查询处理的并发能力。

以下示例展示了一条 period 加载规则，其中包含两个 Historical tier，分别名为“hot”和“\_default\_tier”。
对于最近一个月的数据，Druid 会在 hot tier 中加载三个副本，在默认的 cold tier 中加载一个副本。
依赖这个月数据的查询可以使用 cold Historical tier 中的那个副本，也可以使用 hot Historical tier 中三个副本中的任意一个。

```
{
  "type" : "loadByPeriod",
  "period" : "P1M",
  "includeFuture" : true,
  "tieredReplicants": {
    "hot": 3,
    "_default_tier" : 1
  }
}
```

有关段加载规则的更多信息，请参阅[加载规则](rule-configuration.md#load-rules)。关于在 Druid Web 控制台中设置保留规则的示例，请参阅[教程：配置数据保留](../tutorials/tutorial-retention.md)。

#### 将 Historical 分配到 tier {#assign-historicals-to-tiers}

要将 Historical 分配到某个 tier，请在该 Historical 的 `historical/runtime.properties` 中添加 tier 名称标签并设置优先级值。

hot tier 中的 Historical 示例：

```
druid.server.tier=hot
druid.server.priority=1
```

cold tier 中的 Historical 示例：

```
druid.server.tier=_default_tier
druid.server.priority=0
```

有关这些属性的更多详细信息，请参阅 [Historical 通用配置](../configuration/index.md#historical-general-configuration)。

### Broker 分层 {#broker-tiering}

必须先设置好 Historical 分层，才能使用 Broker 分层。
要设置 Broker 分层，请将 Broker 分配到 tier，并配置由 Router 进行的查询路由。

#### 将 Broker 分配到 tier {#assign-brokers-to-tiers}

对于每个 Broker，在 `broker/runtime.properties` 文件中定义其所属的 Broker 组。

hot tier 中 Broker 的配置示例：
```
druid.service=druid:broker-hot
```

cold tier 中 Broker 的配置示例：
```
druid.service=druid:broker-cold
```

同样在 `broker/runtime.properties` 文件中，指示 Broker 按优先级选择 Historical，使 Broker 优先选择 hot tier 中的 Historical，然后才是 cold tier 中的 Historical。

优先选择 hot tier Historical 的 Broker 配置示例：
```
druid.broker.select.tier=highestPriority
```

有关这些属性的更多详细信息，请参阅 [Broker 配置](../configuration/index.md#broker-process-configs)。

#### 限制 Broker 只能看到特定 tier {#restrict-broker-visibility-to-specific-tiers}

默认情况下，Broker 会监视所有 Historical tier 上的段可用性。使用 `druid.broker.segment.watchedTiers` 可以限制 Broker 只看到特定 tier 上的段。这提供了严格的查询隔离：未被监视的 tier 上的段对该 Broker 不可见，也无法通过它查询。

只查询名为“hot”的 tier 中 Historical 的 Broker 配置示例：
```
druid.broker.segment.watchedTiers=["hot"]
```

查询多个 tier 的 Broker 配置示例：
```
druid.broker.segment.watchedTiers=["hot","_default_tier"]
```

注意 `druid.broker.select.tier` 与 `druid.broker.segment.watchedTiers` 之间的区别：
- `druid.broker.select.tier` 控制在可见 tier 之间的**偏好**（优先查询哪个 tier）
- `druid.broker.segment.watchedTiers` 控制**可见性**（Broker 究竟能看到哪些 tier）

如果某个段不存在于 Broker 所监视的 tier 上，Broker 就不会感知到该段，针对这些数据的查询将只返回部分结果或不返回结果。

#### 配置查询路由 {#configure-query-routing}

在 `router/runtime.properties` 文件中设置默认的 Broker tier 以及 Historical tier 到 Broker tier 的映射，让 Router 正确地路由查询。

将 hot/cold tier 的 Broker 分别映射到 hot/cold tier 的 Historical 的 Router 配置示例：

```
druid.router.defaultBrokerServiceName=druid:broker-cold
druid.router.tierToBrokerMap={"hot":"druid:broker-hot","_default_tier":"druid:broker-cold"}
```

如果计划运行 Druid SQL 查询，还需要设置以下属性来[启用 SQL 查询路由](../design/router.md#routing-of-sql-queries-using-strategies)：
```
druid.router.sql.enable=true
```

生产环境配置示例请参阅 [Router 进程](../design/router.md#example-production-configuration)。

## 了解更多 {#learn-more}

关于如何将查询并发应用于多租户负载，请参阅[多租户注意事项](../querying/multitenancy.md)。
