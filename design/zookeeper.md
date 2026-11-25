---
title: "ZooKeeper"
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

# ZooKeeper

Apache&circledR; Druid 使用 [Apache&circledR; ZooKeeper](http://zookeeper.apache.org/)（ZK）来管理集群的当前状态。

## ZooKeeper 最低版本要求 {#minimum-zookeeper-versions}

Apache Druid 支持 ZooKeeper 的所有稳定版本。有关 ZooKeeper 稳定版本的信息，请参阅 [ZooKeeper 发行版本](https://zookeeper.apache.org/releases.html)。

## ZooKeeper 上的操作 {#zookeeper-operations}

通过 ZK 完成的操作有：

1. [Coordinator](../design/coordinator.md) 的 leader 选举
2. [Overlord](../design/overlord.md) 的 leader 选举
3. 服务（节点）的通告与发现：各个服务通告自己的存在，以便其他服务能够找到它们

段的加载、段的发现，以及 Overlord ↔ Middle Manager 之间的任务管理已经不再使用 ZooKeeper，而是通过 HTTP 完成。

## Coordinator leader 选举 {#coordinator-leader-election}

Druid 使用 Curator 的 [LeaderLatch](https://curator.apache.org/docs/recipes-leader-latch) 方案在以下路径上进行 leader 选举：

```
${druid.zk.paths.coordinatorPath}/_COORDINATOR
```

## Overlord leader 选举 {#overlord-leader-election}

Druid 在以下路径上使用同样的 [LeaderLatch](https://curator.apache.org/docs/recipes-leader-latch) 方案进行 Overlord 的 leader 选举：

```
${druid.zk.paths.overlordPath}/_OVERLORD
```

## 服务的通告与发现 {#service-announcement-and-discovery}

每个 Druid 服务都会在内部发现路径（internal-discovery）下通告一条 `DruidNode` 记录（包含主机、端口、角色和服务），以便其他服务按角色列出集群成员：

```
${druid.zk.paths.base}/internal-discovery/${nodeRole}/${druid.host}
```

Broker 和 Coordinator 通过这个路径找到 Historical、Peon 和 Indexer，然后轮询每个已发现服务的 HTTP 端点 `/druid-internal/v1/segments`，获取该服务当前提供的段。
