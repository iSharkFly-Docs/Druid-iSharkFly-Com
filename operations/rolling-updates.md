---
title: "滚动升级"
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

# 滚动升级

要在不停机的情况下对 Apache&circledR; Druid 集群进行滚动升级，我们建议按以下顺序
升级 Druid 进程：

1. Historical
2. Middle Manager 和 Indexer（如果有）
3. Broker
4. Router
5. Overlord（请注意，如果使用[基于自动扩缩容的替换](#autoscaling-based-replacement)，可以在升级任何 Middle Manager 进程之前先升级 Overlord。）
6. Coordinator（或合并部署的 Coordinator+Overlord）

如果需要进行滚动降级，请按相反的顺序操作，从 Coordinator 进程开始。

有关最新版本的信息，请参阅 [Druid 发行版本](https://github.com/apache/druid/releases)。

## Historical {#historical}

Historical 进程可以逐个升级。每个 Historical 进程启动时，都需要一段时间将升级前所服务的
所有段进行内存映射。根据主机硬件的不同，启动时间通常为几秒到
几分钟。只要每个 Historical 进程的升级之间留有足够的间隔
（大于单个进程启动所需的时间），就可以对整个 Historical 集群进行滚动
升级。

## Overlord {#overlord}

Overlord 进程可以以滚动方式逐个升级。

## Middle Manager / Indexer {#middle-managers-indexers}

Middle Manager 或 Indexer 节点同时运行批量索引任务和实时索引任务。通常，升级 Middle
Manager 时应避免实时索引任务失败。为此有三种
策略。

### 滚动重启（基于恢复） {#rolling-restart-restore-based}

设置 `druid.indexer.task.restoreTasksOnRestart=true` 后，Middle Manager 可以以滚动方式逐个升级。
这种情况下，支持恢复的索引任务会在 Middle Manager 重启时恢复其状态，
而不会失败。

目前只有实时任务支持恢复，因此非实时索引任务会失败，
需要重新提交。

### 滚动重启（基于优雅终止） {#rolling-restart-graceful-termination-based}

可以使用 “disable” API 优雅地终止 Middle Manager。这种方式适用于所有任务类型，
包括不可恢复的任务。

要让 Middle Manager 做好升级准备，请向 `<Middle_Manager_IP:PORT>/druid/worker/v1/disable`
发送 POST 请求。此后 Overlord 将不再向这个
Middle Manager 发送任务，已经启动的任务会继续运行直到完成。可以通过
`<Middle_Manager_IP:PORT>/druid/worker/v1/enabled` 检查当前状态。

要查看所有现有任务，请向 `<Middle_Manager_IP:PORT>/druid/worker/v1/tasks` 发送 GET 请求。
当该列表为空时，就可以安全地升级 Middle Manager 了。Middle Manager 重新启动后，
会自动重新启用。你也可以向 `<Middle_Manager_IP:PORT>/druid/worker/v1/enable`
发送 POST 请求来手动启用 Middle Manager。

### 基于自动扩缩容的替换 {#autoscaling-based-replacement}

如果 Overlord 上启用了自动扩缩容，Overlord 进程可以批量启动新的 Middle Manager 进程，
然后在旧进程上的任务完成后优雅地终止旧进程。此过程通过
设置 `druid.indexer.runner.minWorkerVersion=#{VERSION}` 来配置。每次升级 Overlord 进程时，
都应增大 `VERSION` 的值，这会触发批量启动新的 Middle Manager。

同时还需要设置 `druid.indexer.autoscale.workerVersion=#{VERSION}` 配置。

## 独立实时进程 {#standalone-real-time}

独立实时（Standalone Real-time）进程可以以滚动方式逐个升级。

## Broker {#broker}

Broker 进程可以以滚动方式逐个升级。每个进程的升级之间需要留出一定间隔，
因为 Broker 必须加载整个集群的状态之后才能返回有效
结果。

## Coordinator {#coordinator}

Coordinator 进程可以以滚动方式逐个升级。
