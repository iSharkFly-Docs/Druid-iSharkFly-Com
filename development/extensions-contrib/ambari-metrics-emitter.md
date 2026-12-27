---
title: "Ambari Metrics Emitter"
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

# Ambari Metrics Emitter

要使用此 Apache Druid 扩展，请在扩展加载列表中[包含](../../configuration/extensions.md#loading-extensions) `ambari-metrics-emitter`。

## 简介 {#introduction}

此扩展将 Druid 指标发送到 ambari-metrics carbon 服务器。事件会先经过 pickle 处理（即批量打包）再发送。批次大小可以配置。

## 配置 {#configuration}

ambari-metrics emitter 的所有配置参数都位于 `druid.emitter.ambari-metrics` 下。

|属性|描述|是否必需|默认值|
|--------|-----------|---------|-------|
|`druid.emitter.ambari-metrics.hostname`|ambari-metrics 服务器的主机名。|是|无|
|`druid.emitter.ambari-metrics.port`|ambari-metrics 服务器的端口。|是|无|
|`druid.emitter.ambari-metrics.protocol`|用于向 ambari metrics collector 发送指标的协议，可选 http/https。|否|http|
|`druid.emitter.ambari-metrics.trustStorePath`|用于 https 的 trustStore 路径。|否|无|
|`druid.emitter.ambari-metrics.trustStoreType`|用于 https 的 trustStore 类型。|否|无|
|`druid.emitter.ambari-metrics.trustStoreType`|用于 https 的 trustStore 密码。|否|无|
|`druid.emitter.ambari-metrics.batchSize`|作为一个批次发送的事件数量。|否|100|
|`druid.emitter.ambari-metrics.eventConverter`| 将 Druid 事件过滤并转换为 ambari-metrics 时间线事件的转换器（请参阅下一节）。|是|无|
|`druid.emitter.ambari-metrics.flushPeriod` | 队列刷新周期（毫秒）。|否|1 分钟|
|`druid.emitter.ambari-metrics.maxQueueSize`| 用于缓冲事件的队列的最大大小。|否|`MAX_INT`|
|`druid.emitter.ambari-metrics.alertEmitters`| 告警将被转发到的 emitter 列表。|否|空列表（不转发）|
|`druid.emitter.ambari-metrics.emitWaitTime` | 尝试发送事件的等待时间（毫秒），超时后 emitter 将抛出事件。|否|0|
|`druid.emitter.ambari-metrics.waitForEventTime` | 如有必要，等待事件可用的时间（毫秒）。|否|1000（1 秒）|

### Druid 到 Ambari Metrics 时间线事件转换器 {#druid-to-ambari-metrics-timeline-event-converter}

Ambari Metrics 时间线事件转换器定义了 Druid 指标名称加维度与时间线事件 metricName 之间的映射。
ambari-metrics 指标路径使用以下格式组织：
`<namespacePrefix>.[<druid service name>].[<druid hostname>].<druid metrics dimensions>.<druid metrics name>`
为指标正确命名对于避免冲突、数据混乱以及后续可能出现的错误解释至关重要。

示例 `druid.historical.hist-host1:8080.MyDataSourceName.GroupBy.query/time`：

 * `druid` -> 命名空间前缀
 * `historical` -> 服务名称
 * `hist-host1:8080` -> Druid 主机名
 * `MyDataSourceName` -> 维度值
 * `GroupBy` -> 维度值
 * `query/time` -> 指标名称

事件转换器有两种不同的实现：

#### 全量发送转换器 {#send-all-converter}

第一种实现名为 `all`，会发送所有 Druid 服务的指标事件。
路径格式为 `<namespacePrefix>.[<druid service name>].[<druid hostname>].<dimensions values ordered by dimension's name>.<metric>`
用户可以控制 `<namespacePrefix>.[<druid service name>].[<druid hostname>].` 部分。

```json

druid.emitter.ambari-metrics.eventConverter={"type":"all", "namespacePrefix": "druid.test", "appName":"druid"}

```

#### 基于白名单的转换器 {#white-list-based-converter}

第二种实现名为 `whiteList`，只会发送白名单中的指标和维度。
与 `all` 转换器相同，用户可以控制 `<namespacePrefix>.[<druid service name>].[<druid hostname>].` 部分。
基于白名单的转换器自带默认白名单映射，位于 `./src/main/resources/defaultWhiteListMap.json` 中的资源目录下。

不过，用户可以通过提供名为 `mapPath` 的属性来覆盖默认白名单映射。
该属性是一个字符串，包含存放**白名单映射 JSON 对象**的文件路径。
例如，以下转换器将从文件 `/pathPrefix/fileName.json` 读取映射。

```json

druid.emitter.ambari-metrics.eventConverter={"type":"whiteList", "namespacePrefix": "druid.test", "ignoreHostname":true, "appName":"druid", "mapPath":"/pathPrefix/fileName.json"}

```

**Druid 会发出大量指标，我们强烈建议使用 `whiteList` 转换器**
