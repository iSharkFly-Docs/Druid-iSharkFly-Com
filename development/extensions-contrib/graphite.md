---
title: "Graphite Emitter"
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

# Graphite Emitter

要使用此 Apache Druid 扩展，请在扩展加载列表中[包含](../../configuration/extensions.md#loading-extensions) `graphite-emitter`。

## 简介 {#introduction}

此扩展将 Druid 指标发送到 graphite carbon 服务器。
可以使用 [plaintext](http://graphite.readthedocs.io/en/latest/feeding-carbon.html#the-plaintext-protocol) 或 [pickle](http://graphite.readthedocs.io/en/latest/feeding-carbon.html#the-pickle-protocol) 协议发送指标。
pickle 协议效率更高，并且支持在一个请求中发送一批指标（plaintext 协议每次只能发送一个指标）；批次大小可以配置。

## 配置 {#configuration}

graphite emitter 的所有配置参数都位于 `druid.emitter.graphite` 下。

|属性|描述|是否必需|默认值|
|--------|-----------|---------|-------|
|`druid.emitter.graphite.hostname`|graphite 服务器的主机名。|是|无|
|`druid.emitter.graphite.port`|graphite 服务器的端口。|是|无|
|`druid.emitter.graphite.batchSize`|作为一个批次发送的事件数量（仅适用于 pickle 协议）。|否|100|
|`druid.emitter.graphite.protocol`|Graphite 协议；可用协议：pickle、plaintext。|否|pickle|
|`druid.emitter.graphite.eventConverter`| 将 Druid 事件过滤并转换为 graphite 事件的转换器（请参阅下一节）。|是|无|
|`druid.emitter.graphite.flushPeriod` | 队列刷新周期（毫秒）。 |否|1 分钟|
|`druid.emitter.graphite.maxQueueSize`| 用于缓冲事件的队列的最大大小。 |否|`MAX_INT`|
|`druid.emitter.graphite.alertEmitters`| 告警将被转发到的 emitter 列表。这是一个 JSON 列表，包含 emitter 名称，例如 `["logging", "http"]`|否|空列表（不转发）|
|`druid.emitter.graphite.requestLogEmitters`| 请求日志（即当 `druid.request.logging.type` 设置为 `emitter` 时发送给 emitter 的查询日志事件）将被转发到的 emitter 列表。这是一个 JSON 列表，包含 emitter 名称，例如 `["logging", "http"]`|否|空列表（不转发）|
|`druid.emitter.graphite.emitWaitTime` | 尝试发送事件的等待时间（毫秒），超时后 emitter 将抛出事件。 |否|0|
|`druid.emitter.graphite.waitForEventTime` | 如有必要，等待事件可用的时间（毫秒）。 |否|1000（1 秒）|

### 支持的事件类型 {#supported-event-types}

graphite emitter 只会将服务指标事件发送到 graphite（有关指标列表，请参阅 [Druid 指标](../../operations/metrics.md)）。

告警和请求日志不会发送到 graphite。这些事件类型在 Graphite 中表示效果不佳，因为 Graphite 更适合对数值指标进行时间序列展示，而不是存储非数值的日志事件。

相反，告警和请求日志可以分别通过 `druid.emitter.graphite.alertEmitters` 和 `druid.emitter.graphite.requestLogEmitters` 可选地转发给其他 emitter 实现。

### Druid 到 Graphite 事件转换器 {#druid-to-graphite-event-converter}

Graphite 事件转换器定义了 Druid 指标名称加维度与 Graphite 指标路径之间的映射。
Graphite 指标路径使用以下格式组织：
`<namespacePrefix>.[<druid service name>].[<druid hostname>].<druid metrics dimensions>.<druid metrics name>`
为指标正确命名对于避免冲突、数据混乱以及后续可能出现的错误解释至关重要。

示例 `druid.historical.hist-host1_yahoo_com:8080.MyDataSourceName.GroupBy.query/time`：

 * `druid` -> 命名空间前缀
 * `historical` -> 服务名称
 * `hist-host1.yahoo.com:8080` -> Druid 主机名
 * `MyDataSourceName` -> 维度值
 * `GroupBy` -> 维度值
 * `query/time` -> 指标名称

事件转换器有两种不同的实现：

#### 全量发送转换器 {#send-all-converter}

第一种实现名为 `all`，会发送所有 Druid 服务的指标事件。
路径格式为 `<namespacePrefix>.[<druid service name>].[<druid hostname>].<dimensions values ordered by dimension's name>.<metric>`
用户可以控制 `<namespacePrefix>.[<druid service name>].[<druid hostname>].` 部分。

可以通过设置 `ignoreHostname=true` 省略主机名：
`druid.SERVICE_NAME.dataSourceName.queryType.query/time`

可以通过设置 `ignoreServiceName=true` 省略服务名称：
`druid.HOSTNAME.dataSourceName.queryType.query/time`

默认情况下，指标名称中的元素以 "/" 分隔，因此 graphite 会将所有指标放在同一层级。如果希望指标呈树状结构，则必须设置 `replaceSlashWithDot=true`。
原始：`druid.HOSTNAME.dataSourceName.queryType.query/time`
修改后：`druid.HOSTNAME.dataSourceName.queryType.query.time`


```json

druid.emitter.graphite.eventConverter={"type":"all", "namespacePrefix": "druid.test", "ignoreHostname":true, "ignoreServiceName":true}

```

#### 基于白名单的转换器 {#white-list-based-converter}

第二种实现名为 `whiteList`，只会发送白名单中的指标和维度。
与 `all` 转换器相同，用户可以控制 `<namespacePrefix>.[<druid service name>].[<druid hostname>].` 部分。
基于白名单的转换器自带默认白名单映射，位于 `./src/main/resources/defaultWhiteListMap.json` 中的资源目录下。

不过，用户可以通过提供名为 `mapPath` 的属性来覆盖默认白名单映射。
该属性是一个字符串，包含存放**白名单映射 JSON 对象**的文件路径。
例如，以下转换器将从文件 `/pathPrefix/fileName.json` 读取映射。

```json

druid.emitter.graphite.eventConverter={"type":"whiteList", "namespacePrefix": "druid.test", "ignoreHostname":true, "ignoreServiceName":true, "mapPath":"/pathPrefix/fileName.json"}

```

**Druid 会发出大量指标，我们强烈建议使用 `whiteList` 转换器**
