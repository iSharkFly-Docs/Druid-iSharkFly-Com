---
title: "索引服务"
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

# 索引服务

Apache&circledR; Druid 索引服务是一个高可用的分布式服务，负责运行与索引相关的任务。

索引 [任务](../ingestion/tasks.md) 负责创建和 [删除（kill）](../ingestion/tasks.md#kill) Druid [段](../design/segments.md)。

索引服务由三个主要组件构成：可以运行单个任务的 [Peon](../design/peons.md)、管理 Peon 的 [Middle Manager](../design/middlemanager.md)，以及负责将任务分发给 Middle Manager 的 [Overlord](../design/overlord.md)。
Overlord 和 Middle Manager 既可以运行在同一个进程中，也可以分布在多个进程中；而 Middle Manager 和 Peon 总是运行在同一个进程中。

任务通过 Overlord 服务上的 API 端点进行管理。有关更多信息，请参阅 [任务 API](../api-reference/tasks-api.md)。

![索引服务](../assets/indexing_service.png "Indexing Service")

## Overlord {#overlord}

请参阅 [Overlord](../design/overlord.md)。

## Middle Manager {#middle-managers}

请参阅 [Middle Manager](../design/middlemanager.md)。

## Peon {#peons}

请参阅 [Peon](../design/peons.md)。

## 任务 {#tasks}

请参阅 [任务](../ingestion/tasks.md)。
