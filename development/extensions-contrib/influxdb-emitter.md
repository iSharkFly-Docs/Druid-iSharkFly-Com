---
title: "InfluxDB Emitter"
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

# InfluxDB Emitter

要使用此 Apache Druid 扩展，请在扩展加载列表中[包含](../../configuration/extensions.md#loading-extensions) `druid-influxdb-emitter`。

## 简介 {#introduction}

此扩展通过 HTTP 将 Druid 指标发送到 [InfluxDB](https://www.influxdata.com/time-series-platform/influxdb/)。目前，此 emitter 只会将服务指标事件发送到 InfluxDB（有关指标列表，请参阅 [Druid 指标](../../operations/metrics.md)）。
指标事件触发后会被添加到事件队列中。经过可配置的时间后，队列中的事件会被转换为 InfluxDB 的 line protocol 并通过 POST 发送到 InfluxDB HTTP API。此时整个队列会被刷新。emitter 关闭时也会刷新队列。

请注意，InfluxDB 服务器上必须[启用](https://docs.influxdata.com/influxdb/v1.7/administration/authentication_and_authorization/)认证和授权。

## 配置 {#configuration}

influxdb emitter 的所有配置参数都位于 `druid.emitter.influxdb` 下。

|属性|描述|是否必需|默认值|
|--------|-----------|---------|-------|
|`druid.emitter.influxdb.hostname`|InfluxDB 服务器的主机名。|是|N/A|
|`druid.emitter.influxdb.port`|InfluxDB 服务器的端口。|否|8086|
|`druid.emitter.influxdb.protocol`|用于向 InfluxDB 发送指标的协议，可选 http/https。|否|http|
|`druid.emitter.influxdb.trustStorePath`|用于 https 的 trustStore 路径。|否|none|
|`druid.emitter.influxdb.trustStoreType`|用于 https 的 trustStore 类型。|否|`jks`|
|`druid.emitter.influxdb.trustStorePassword`|用于 https 的 trustStore 密码。|否|none|
|`druid.emitter.influxdb.databaseName`|InfluxDB 中数据库的名称。|是|N/A|
|`druid.emitter.influxdb.maxQueueSize`|保存事件的队列大小。|否|Integer.MAX_VALUE(=2^31-1)|
|`druid.emitter.influxdb.flushPeriod`|将事件队列解析为 Line Protocol 并通过 POST 发送到 InfluxDB 的频率（毫秒）。|否|60000|
|`druid.emitter.influxdb.flushDelay`|计划方法在首次运行前等待的时间（毫秒）。|否|60000|
|`druid.emitter.influxdb.influxdbUserName`|用于向 InfluxDB 数据库进行认证的用户名。|是|N/A|
|`druid.emitter.influxdb.influxdbPassword`|已授权用户的数据库密码。|是|N/A|
|`druid.emitter.influxdb.dimensionWhitelist`|要作为 tag 包含的指标维度白名单。|否|`["dataSource","type","numMetrics","numDimensions","threshold","dimension","taskType","taskStatus","tier"]`|

## InfluxDB Line Protocol {#influxdb-line-protocol}

下面给出了此 emitter 如何将 Druid 指标事件解析为 InfluxDB [line protocol](https://docs.influxdata.com/influxdb/v1.7/write_protocols/line_protocol_reference/) 的示例：

line protocol 的语法为：

`<measurement>[,<tag_key>=<tag_value>[,<tag_key>=<tag_value>]] <field_key>=<field_value>[,<field_key>=<field_value>] [<timestamp>]`

其中 timestamp 为自纪元以来的纳秒数。

Druid 的 logging emitter 记录的典型服务指标事件如下：`Event [{"feed":"metrics","timestamp":"2017-10-31T09:09:06.857Z","service":"druid/historical","host":"historical001:8083","version":"0.11.0-SNAPSHOT","metric":"query/cache/total/hits","value":34787256}]`。

此事件会按照以下规则解析为 line protocol：

* measurement 为 druid_query，因为 query 是指标的第一部分。
* tag 为 service=druid/historical、hostname=historical001、metric=druid_cache_total。（metric tag 是 druid 指标中以 _ 分隔、位于 druid_ 之后的中间部分。另一个例子是，如果事件的 metric=query/time，则没有中间部分，因此也就没有 metric tag。）
* field 为 druid_hits，因为它是指标的最后一部分。

这将得到以下可以通过 POST 发送到 InfluxDB 的字符串：`"druid_query,service=druid/historical,hostname=historical001,metric=druid_cache_total druid_hits=34787256 1509440946857000000"`

InfluxDB emitter 有一个维度白名单。如果指标包含白名单中的维度，该维度就会作为 tag 添加到 line protocol 字符串中。
维度的值会被清理，即将每个点号或空白字符替换为 `_`。
