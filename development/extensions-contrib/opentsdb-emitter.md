---
title: "OpenTSDB Emitter"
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

# OpenTSDB Emitter

要使用此 Apache Druid 扩展，请在扩展加载列表中[包含](../../configuration/extensions.md#loading-extensions) `opentsdb-emitter`。

## 简介 {#introduction}

此扩展通过 HTTP（使用 `Jersey client`）将 Druid 指标发送到 [OpenTSDB](https://github.com/OpenTSDB/opentsdb)。此 emitter 只会将服务指标事件发送到 OpenTSDB（有关指标列表，请参阅 [Druid 指标](../../operations/metrics.md)）。

## 配置 {#configuration}

OpenTSDB emitter 的所有配置参数都位于 `druid.emitter.opentsdb` 下。

|属性|描述|是否必需|默认值|
|--------|-----------|---------|-------|
|`druid.emitter.opentsdb.host`|OpenTSDB 服务器的主机地址。|是|无|
|`druid.emitter.opentsdb.port`|OpenTSDB 服务器的端口。|是|无|
|`druid.emitter.opentsdb.connectionTimeout`|`Jersey client` 连接超时时间（毫秒）。|否|2000|
|`druid.emitter.opentsdb.readTimeout`|`Jersey client` 读取超时时间（毫秒）。|否|2000|
|`druid.emitter.opentsdb.flushThreshold`|队列刷新阈值（事件将作为一个批次发送）。|否|100|
|`druid.emitter.opentsdb.maxQueueSize`|用于缓冲事件的队列的最大大小。|否|1000|
|`druid.emitter.opentsdb.consumeDelay`|队列消费延迟（毫秒）。实际上，我们使用 `ScheduledExecutorService` 来调度事件消费，因此 `consumeDelay` 表示一次执行结束与下一次执行开始之间的延迟。如果你的 Druid 进程产生指标事件的速度很快，则应减小此 `consumeDelay` 或增大 `maxQueueSize`。|否|10000|
|`druid.emitter.opentsdb.metricMapPath`|定义每个 Druid 指标所需指标和维度的 JSON 文件。|否|./src/main/resources/defaultMetrics.json|
|`druid.emitter.opentsdb.namespacePrefix`|指标名称的可选（字符串）前缀，例如，将 namespacePrefix 设置为 `druid` 时，默认指标名称 `query.count` 会以 `druid.query.count` 的形式发送。|否|null|

### Druid 到 OpenTSDB 的事件转换器 {#druid-to-opentsdb-event-converter}

OpenTSDB emitter 只会发送 JSON 文件中定义的所需指标和维度。
如果用户没有指定自己的 JSON 文件，则会使用默认文件。所有指标都应在 JSON 文件中配置。未配置的指标将被记录到日志中。
所需的指标和维度使用以下格式组织：`<druid 指标名称> : [ <维度列表> ]`<br />
例如：

```json
"query/time": [
    "dataSource",
    "type"
]
```

对于大多数使用场景，默认配置已经足够。
