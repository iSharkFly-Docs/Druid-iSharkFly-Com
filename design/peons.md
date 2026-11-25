---
title: "Peon 服务"
sidebar_label: "Peon"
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

# Peon 服务

Peon 服务是由 Middle Manager 派生出来的任务执行引擎。每个 Peon 运行在一个独立的 JVM 中，负责执行单个任务。Peon 总是与派生它的 Middle Manager 运行在同一台主机上。

## 配置 {#configuration}

有关 Apache&circledR; Druid Peon 的配置，请参阅 [Peon 查询配置](../configuration/index.md#peon-query-configuration) 和 [Peon 的其他配置](../configuration/index.md#additional-peon-configuration)。

有关 Middle Manager 任务的基本调优指南，请参阅 [集群基本调优](../operations/basic-cluster-tuning.md#task-configurations)。

## HTTP 端点 {#http-endpoints}

Peon 在单个 JVM 中运行单个任务。Middle Manager 负责创建用于运行任务的 Peon。
Peon 很少单独运行。

## 运行 {#running}

除了用于开发目的之外，Peon 很少脱离 Middle Manager 单独运行。

```
org.apache.druid.cli.Main internal peon <task_file> <status_file>
```

任务文件包含任务的 JSON 对象。
状态文件指明任务状态的输出位置。
