---
title: "Realtime 进程"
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

# Realtime 进程

旧版本的 Apache&circledR; Druid 支持一种独立的“Realtime”进程，用于以“流拉取（stream pull）”模式进行实时摄取并提供查询。
这些进程会定期为一段时间内收集到的数据构建段，然后将段交接给 [Historical](../design/historical.md) 服务器。

可以通过以下命令启动该进程：

```
org.apache.druid.cli.Main server realtime
```

出于运维和架构上的多种原因，这种流拉取摄取模式已被弃用，并在 Druid 0.16.0 中被彻底移除。在运维方面，由于每个节点都需要独立的配置，
realtime 节点难以配置、部署和扩展。在设计方面，realtime 节点的流拉取摄取系统也存在一些限制，
导致无法实现精确一次摄取。

`druid-kafka-eight`、`druid-kafka-eight-simpleConsumer`、`druid-rabbitmq` 和 `druid-rocketmq` 这些扩展也在同一时间被移除，
因为它们是为在 realtime 节点上运行而构建的。

对于流拉取摄取，请考虑改用 [Kafka 索引服务](../ingestion/kafka-ingestion.md)或
[Kinesis 索引服务](../ingestion/kinesis-ingestion.md)。
