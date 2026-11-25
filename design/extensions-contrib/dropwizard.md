---
title: "Dropwizard 指标 emitter"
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

# Dropwizard 指标 emitter

# Dropwizard Emitter

要使用此扩展，请确保在扩展加载列表中 [包含](../../configuration/extensions.md#loading-extensions) `dropwizard-emitter`。

## 简介 {#introduction}

此扩展将 [Dropwizard](http://metrics.dropwizard.io/3.1.0/getting-started/#) 指标库与 Druid 集成，使 Dropwizard 用户可以轻松地将 Druid 纳入其监控体系。
它将 Druid 指标累积为 Dropwizard 指标，并通过 Dropwizard 支持的 reporter 将其发送到各种目标。
目前支持的 Dropwizard 指标类型有 counter、gauge、meter、timer 和 histogram。
这些指标可以通过 Console 或 JMX reporter 发送。

要使用此 emitter，请设置：

```
druid.emitter=dropwizard
```

## 配置 {#configuration}

Dropwizard emitter 的所有配置参数都位于 `druid.emitter.dropwizard` 下。

|属性|描述|是否必需|默认值|
|--------|-----------|---------|-------|
|`druid.emitter.dropwizard.reporters`|要使用的 Dropwizard reporter 列表。请参阅 [支持的 reporter](#supported-dropwizard-reporters) 列表。|是|无|
|`druid.emitter.dropwizard.prefix`|指标名称使用的可选前缀|否|无|
|`druid.emitter.dropwizard.includeHost`|是否将主机和端口作为指标名称的一部分。|否|是|
|`druid.emitter.dropwizard.dimensionMapPath`|JSON 文件的路径，该文件为每个 Druid 指标定义 Dropwizard 指标类型以及所需的维度|否|提供默认映射。见下文。|
|`druid.emitter.dropwizard.alertEmitters`| 告警将被转发到的 emitter 列表。 |否| 空列表（不转发）|
|`druid.emitter.dropwizard.maxMetricsRegistrySize`| 任意时刻可缓存的指标注册表的最大大小。 |否| 100 Mb|


### Druid 到 Dropwizard 的事件转换 {#druid-to-dropwizard-event-conversion}

通过 Dropwizard 发送的每个指标都必须指定一种类型，取值为 `[timer, counter, guage, meter, histogram]` 之一。Dropwizard Emitter 要求以 JSON 文件的形式
提供这一映射。此外，该映射还指定了每个指标应包含哪些维度。
如果用户没有指定自己的 JSON 文件，则会使用 [默认映射](#default-metrics-mapping)。
所有指标都应当被映射，未映射的指标将被忽略。
Dropwizard 指标路径按照以下结构组织：

`<druid metric name> : { "dimensions" : <dimension list>, "type" : <Dropwizard metric type>, "timeUnit" : <For timers, timeunit in which metric is emitted>}`

例如：
```json
"query/time" : { "dimensions" : ["dataSource", "type"], "type" : "timer", "timeUnit": "MILLISECONDS"},
"segment/scan/pending" : { "dimensions" : [], "type" : "gauge"}
```

对于大多数使用场景，默认映射就已足够。

### 支持的 Dropwizard reporter {#supported-dropwizard-reporters}

#### JMX Reporter {#jmx-reporter}
用于通过 JMX 上报 Druid 指标。
```

druid.emitter.dropwizard.reporters=[{"type":"jmx"}]

```

#### Console Reporter {#console-reporter}
用于将 Druid 指标打印到控制台日志中。

```

druid.emitter.dropwizard.reporters=[{"type":"console","emitIntervalInSecs":30}"}]

```

### 默认指标映射 {#default-metrics-mapping}
最新的默认指标映射可以在 [这里](https://github.com/apache/druid/blob/master/extensions-contrib/dropwizard-emitter/src/main/resources/defaultMetricDimensions.json) 找到。
