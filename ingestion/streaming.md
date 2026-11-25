---
title: "流式摄取"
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

# 流式摄取

Apache&circledR; Druid 可以从以下外部流式数据源消费数据流：

* Apache Kafka&circledR;：通过内置的 [Kafka 索引服务](kafka-ingestion.md)扩展。
* Amazon Kinesis：通过内置的 [Kinesis 索引服务](kinesis-ingestion.md)扩展。

每种索引服务都提供实时数据摄取，并保证流处理的精确一次（exactly-once）语义。
要使用任一种流式摄取方式，必须先在 Overlord 和 Middle Manager 上加载相应的扩展。更多信息请参阅[加载扩展](../configuration/extensions.md#loading-extensions)。

流式摄取由一个持续运行的 [supervisor](supervisor.md) 控制。
supervisor 监控索引任务的状态，以协调交接（handoff）、处理故障，并确保满足扩展性和副本要求。
要启动 supervisor，需要通过 Druid Web 控制台或 [Supervisor API](../api-reference/supervisor-api.md) 提交一个 JSON 规范，通常称为 supervisor 规范（supervisor spec）。