---
title: "Middle Manager 服务"
sidebar_label: "Middle Manager"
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

# Middle Manager 服务

Middle Manager 服务是一个执行已提交任务的工作服务。Middle Manager 会将任务转发给运行在独立 JVM 中的 [Peon](../design/peons.md)。
Druid 为任务使用独立的 JVM，以隔离资源和日志。每个 Peon 一次只能运行一个任务，而一个 Middle Manager 可以拥有多个 Peon。

## 配置 {#configuration}

有关 Apache&circledR; Druid Middle Manager 服务的配置，请参阅 [Middle Manager 和 Peon](../configuration/index.md#middle-manager-and-peon)。

有关 Middle Manager 服务的基本调优指南，请参阅 [集群基本调优](../operations/basic-cluster-tuning.md#middle-manager)。

## HTTP 端点 {#http-endpoints}

有关 Middle Manager 支持的 API 端点列表，请参阅 [服务状态 API 参考](../api-reference/service-status-api.md#middle-manager)。

## 运行 {#running}

```
org.apache.druid.cli.Main server middleManager
```
