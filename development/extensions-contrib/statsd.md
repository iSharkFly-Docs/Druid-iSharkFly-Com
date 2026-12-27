---
title: "StatsD Emitter"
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

# StatsD Emitter

要使用此 Apache Druid 扩展，请在扩展加载列表中[包含](../../configuration/extensions.md#loading-extensions) `statsd-emitter`。

## 简介 {#introduction}

此扩展将 Druid 指标发送到 StatsD 服务器。
(https://github.com/etsy/statsd)
(https://github.com/armon/statsite)

## 配置 {#configuration}

StatsD emitter 的所有配置参数都位于 `druid.emitter.statsd` 下。

|属性|描述|是否必需|默认值|
|--------|-----------|---------|-------|
|`druid.emitter.statsd.hostname`|StatsD 服务器的主机名。|是|无|
|`druid.emitter.statsd.port`|StatsD 服务器的端口。|是|无|
|`druid.emitter.statsd.prefix`|可选的指标名称前缀。|否|""|
|`druid.emitter.statsd.separator`|指标名称分隔符。|否|.|
|`druid.emitter.statsd.includeHost`|是否将主机名作为指标名称的一部分包含的标志。|否|false|
|`druid.emitter.statsd.dimensionMapPath`|定义每个 Druid 指标的 StatsD 类型及所需维度的 JSON 文件。|否|提供默认映射。见下文。|
|`druid.emitter.statsd.blankHolder`|由于 StatsD 不支持包含空白字符的路径，用于替换空白字符的字符。|否|"-"|
|`druid.emitter.statsd.queueSize`|消息队列中未处理消息的最大数量。|否|StatsD 客户端的默认值（4096）|
|`druid.emitter.statsd.poolSize`|网络数据包缓冲池的大小。|否|StatsD 客户端的默认值（512）|
|`druid.emitter.statsd.processorWorkers`|负责组装待提交缓冲区的处理器工作线程数。|否|StatsD 客户端的默认值（1）|
|`druid.emitter.statsd.senderWorkers`|将缓冲区提交到 socket 的发送工作线程数。|否|StatsD 客户端的默认值（1）|
|`druid.emitter.statsd.dogstatsd`|启用 [DogStatsD](https://docs.datadoghq.com/developers/dogstatsd/) 支持的标志。启用后，维度会作为 tag 包含，而不是作为指标名称的一部分。`convertRange` 字段将被忽略。|否|false|
|`druid.emitter.statsd.dogstatsdConstantTags`|如果 `druid.emitter.statsd.dogstatsd` 为 true，则 JSON 字符串列表中的 tag 会随每个事件一起发送。|否|[]|
|`druid.emitter.statsd.dogstatsdServiceAsTag`|如果 `druid.emitter.statsd.dogstatsd` 和 `druid.emitter.statsd.dogstatsdServiceAsTag` 均为 true，则 Druid 服务（例如 `druid/broker`、`druid/coordinator` 等）会以 tag 的形式上报（例如 `druid_service:druid/broker`），而不是包含在指标名称中（例如 `druid.broker.query.time`），并且使用 `druid` 作为指标前缀（例如 `druid.query.time`）。|否|false|
|`druid.emitter.statsd.dogstatsdEvents`|如果 `druid.emitter.statsd.dogstatsd` 和 `druid.emitter.statsd.dogstatsdEvents` 均为 true，则[告警事件](../../operations/alerts.md)会上报到 DogStatsD。|否|false|

### Druid 到 StatsD 事件转换器 {#druid-to-statsd-event-converter}

发送到 StatsD 的每个指标都必须指定类型，类型为 `[timer, counter, guage]` 之一。StatsD emitter 要求此映射以 JSON 文件的形式提供。此外，该映射还指定了每个指标应包含哪些维度。
StatsD 要求指标值为整数。Druid 会发送一些值介于 0 到 1 之间的指标。为了兼容这些指标，它们会被转换到 0 到 100 的范围内。可以通过在 JSON 映射文件中将可选字段 "convertRange" 设置为 true 来启用此转换。
如果用户没有指定自己的 JSON 文件，则会使用默认映射。所有指标都应该有映射。没有映射的指标会记录一条错误日志。
StatsD 指标路径使用以下格式组织：
`<druid metric name> : { "dimensions" : <dimension list>, "type" : <StatsD type>, "convertRange" : true/false}`
例如：
`query/time" : { "dimensions" : ["dataSource", "type"], "type" : "timer"}`

对于由多个具有不同维度的服务发出的指标，指标名称会以服务名称作为前缀。
例如：
`"druid/coordinator-segment/count" : { "dimensions" : ["dataSource"], "type" : "gauge" },
 "druid/historical-segment/count" : { "dimensions" : ["dataSource", "tier", "priority"], "type" : "gauge" }`

带服务前缀的映射也适用于名称以所映射服务名称开头的服务。当多个映射匹配时，使用服务名称最长的那个。例如，`druid.service=druid/historical/glacier` 或 `druid.service=druid/historical-hot` 的 historical 会使用 `druid/historical-segment/count` 映射。

对于大多数使用场景，默认映射已经足够。
