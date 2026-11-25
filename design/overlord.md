---
title: "Overlord 服务"
sidebar_label: "Overlord"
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

# Overlord 服务

Overlord 服务负责接收任务、协调任务分发、为任务加锁，以及向调用方返回状态。Overlord 可以配置为以两种模式之一运行：本地模式或远程模式（默认为本地模式）。
在本地模式下，Overlord 还负责创建用于执行任务的 Peon。以本地模式运行 Overlord 时，还必须提供所有 Middle Manager 和 Peon 的配置。
本地模式通常用于简单的工作流。在远程模式下，Overlord 和 Middle Manager 运行在不同的服务中，你可以将它们分别运行在不同的服务器上。
如果你打算将索引服务作为所有 Druid 索引工作的唯一入口，则推荐使用这种模式。

## 配置 {#configuration}

有关 Apache&circledR; Druid Overlord 服务的配置，请参阅 [Overlord 配置](../configuration/index.md#overlord)。

有关 Overlord 服务的基本调优指南，请参阅 [集群基本调优](../operations/basic-cluster-tuning.md#overlord)。

## HTTP 端点 {#http-endpoints}

有关 Overlord 支持的 API 端点列表，请参阅 [服务状态 API 参考](../api-reference/service-status-api.md#overlord)。

## 列入黑名单的 worker {#blacklisted-workers}

如果某个 Middle Manager 的任务失败次数超过阈值，Overlord 会将这些 Middle Manager 列入黑名单。被列入黑名单的 Middle Manager 不会超过总数的 20%。被列入黑名单的 Middle Manager 会定期被移出黑名单。

可以使用以下变量来设置阈值和黑名单超时时间。

```
druid.indexer.runner.maxRetriesBeforeBlacklist
druid.indexer.runner.workerBlackListBackoffTime
druid.indexer.runner.workerBlackListCleanupPeriod
druid.indexer.runner.maxPercentageBlacklistWorkers
```

## 自动扩缩容 {#autoscaling}

目前现有的自动扩缩容机制与我们的部署基础设施紧密耦合，但其框架应当可以支持其他实现。我们非常欢迎新的实现或对现有机制的扩展。在我们自己的部署中，Middle Manager 服务运行在 Amazon AWS EC2 节点上，这些节点在开通时会将自己注册到 [galaxy](https://github.com/ning/galaxy) 环境中。

如果启用了自动扩缩容，当某个任务处于待处理（pending）状态的时间过长时，可能会添加新的 Middle Manager。如果某些 Middle Manager 在一段时间内没有运行任何任务，它们可能会被终止。
