---
title: "Kafka Emitter"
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

# Kafka Emitter

要使用此 Apache Druid 扩展，请在扩展加载列表中[包含](../../configuration/extensions.md#loading-extensions) `kafka-emitter`。

## 简介 {#introduction}

此扩展以 JSON 格式将 Druid 指标直接发送到 [Apache Kafka](https://kafka.apache.org)。<br />
Kafka 不仅拥有出色的生态系统，还提供了现成的 consumer API。
因此，如果你目前正在使用 Kafka，就可以借助此扩展轻松集成各种工具或 UI，来监控 Druid 集群的状态。

## 配置 {#configuration}

Kafka emitter 的所有配置参数都位于 `druid.emitter.kafka` 下。

| 属性                                           | 描述                                                                                                                                      | 是否必需 | 默认值                  |
|----------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------|-----------|-----------------------|
| `druid.emitter.kafka.bootstrap.servers`            | 以逗号分隔的 Kafka broker 列表（`[hostname:port],[hostname:port]...`）。                                                                      | 是       | 无                  |
| `druid.emitter.kafka.event.types`                  | 以逗号分隔的事件类型。<br/>支持的类型有 `alerts`、`metrics`、`requests` 和 `segment_metadata`。                                            | 否        | `["metrics", "alerts"]` |
| `druid.emitter.kafka.metric.topic`                 | emitter 发送服务指标的目标 Kafka topic 名称。如果 `event.types` 包含 `metrics`，则此字段不能为空。           | 否        | 无                  |
| `druid.emitter.kafka.alert.topic`                  | emitter 发送告警的目标 Kafka topic 名称。如果 `event.types` 包含 `alerts`，则此字段不能为空。                        | 否        | 无                  |
| `druid.emitter.kafka.request.topic`                | emitter 发送请求日志的目标 Kafka topic 名称。如果 `event.types` 包含 `requests`，则此字段不能为空。             | 否        | 无                  |
| `druid.emitter.kafka.segmentMetadata.topic`        | emitter 发送段元数据的目标 Kafka topic 名称。如果 `event.types` 包含 `segment_metadata`，则此字段不能为空。 | 否        | 无                  |
| `druid.emitter.kafka.producer.config`              | 用于为 Kafka producer 设置其他属性的 JSON 配置。                                                                        | 否        | 无                  |
| `druid.emitter.kafka.clusterName`                  | 可选值，用于指定 Druid 集群的名称。有助于在监控环境中对数据进行分组。                         | 否        | 无                  |
| `druid.emitter.kafka.extra.dimensions` | 可选的 JSON 配置，用于为发送的事件指定额外的字符串维度映射。这些维度有助于在监控环境中对数据进行分组。 | 否 | 无 |
| `druid.emitter.kafka.producer.hiddenProperties`    | 用于指定敏感 Kafka producer 属性（例如用户名和密码）的 JSON 配置。此属性接受 [DynamicConfigProvider](../../operations/dynamic-config-provider.md) 的实现。 | 否 | 无 |
| `druid.emitter.kafka.producer.shutdownTimeout`    | Kafka producer 在关闭前等待待处理请求完成的时长（毫秒）。 | 否 | Long.MAX_VALUE |
| `druid.emitter.kafka.samplingRate` | 0 到 100 之间的整数：要保留的匹配指标事件的百分比。`100` 保留所有事件；`0` 丢弃所有匹配事件。不支持小数值。请参阅[指标采样](#metric-sampling)。 | 否 | 100 |
| `druid.emitter.kafka.sampledMetrics` | 要采样的指标名称的 JSON 数组，例如 `["query/time"]`。名称必须完全匹配。如果为空，则对所有指标进行采样。 | 否 | `[]` |
| `druid.emitter.kafka.sampledServiceTypes` | 要采样的服务的 JSON 数组，例如 `["druid/broker"]`。如果为空，则对所有服务进行采样。 | 否 | `[]` |

### 示例 {#example}

```
druid.emitter.kafka.bootstrap.servers=hostname1:9092,hostname2:9092
druid.emitter.kafka.event.types=["metrics", "alerts", "requests", "segment_metadata"]
druid.emitter.kafka.metric.topic=druid-metric
druid.emitter.kafka.alert.topic=druid-alert
druid.emitter.kafka.request.topic=druid-request-logs
druid.emitter.kafka.segmentMetadata.topic=druid-segment-metadata 
druid.emitter.kafka.producer.config={"max.block.ms":10000}
druid.emitter.kafka.extra.dimensions={"region":"us-east-1","environment":"preProd"}
druid.emitter.kafka.producer.hiddenProperties={"config":{"sasl.jaas.config": "org.apache.kafka.common.security.plain.PlainLoginModule required username=\\"KV...NI\\" password=\\"gA3...n6a/\\";"}}
```

### 指标采样 {#metric-sampling}

高流量集群可能会发送大量指标事件。例如，每个查询都会发送 `query/time` 等指标。为了减少 Kafka 生产的数据量、网络流量和存储空间，Kafka emitter 可以在指标事件到达 Kafka producer 之前丢弃一定比例的指标事件。

采样的工作方式如下：

- 只对指标事件进行采样。告警、请求日志和段元数据事件始终会被发送。
- 只有当指标名称位于 `sampledMetrics` 中且其服务位于 `sampledServiceTypes` 中时，指标事件才会被采样。空列表表示匹配所有。
- 不匹配的指标事件始终会被发送。
- 如果匹配的事件具有 `id` 维度（例如查询 ID），则保留或丢弃该事件的决定基于该 ID 的哈希值。这样，同一查询的所有指标要么一起保留，要么一起丢弃。没有 `id` 维度的事件则随机保留。

每五分钟，emitter 会记录它发送了多少指标事件，以及因采样而丢弃了多少事件。

以下示例保留来自 Broker 的查询指标中的 10%：

```
druid.emitter.kafka.samplingRate=10
druid.emitter.kafka.sampledMetrics=["query/time", "query/bytes", "sqlQuery/time"]
druid.emitter.kafka.sampledServiceTypes=["druid/broker"]
```

:::info
采样会改变绝对计数。统计采样事件的数量或对其值求和时，请将结果乘以 `100 / samplingRate` 来估算总量。百分位数等分布类指标无需缩放。
:::
