---
title: "InfluxDB Line Protocol Input Format"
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

# InfluxDB Line Protocol 输入格式

要使用此 Apache Druid 扩展，请在扩展加载列表中[包含](../../configuration/extensions.md#loading-extensions) `druid-influx-extensions`。

此扩展使 Druid 能够解析 [InfluxDB Line Protocol](https://docs.influxdata.com/influxdb/v1.5/write_protocols/line_protocol_tutorial/)，这是一种常用的基于文本的时间序列指标序列化格式。

## Line Protocol {#line-protocol}

典型的行如下所示：

```cpu,application=dbhost=prdb123,region=us-east-1 usage_idle=99.24,usage_user=0.55 1520722030000000000```

它包含四个部分：

  - measurement：表示所度量对象的名称的字符串（例如 cpu、network、web_requests）
  - tags：零个或多个键值对（即维度）
  - measurements：一个或多个键值对；值可以是数值、布尔值或字符串
  - timestamp：自 Unix 纪元以来的纳秒数（读取时会截断为毫秒）

输入格式会将这些字段提取为一个 map，measurement 的键为 `measurement`，时间戳的键为 `__ts`。tag 和 measurement 的键会被原样复制，因此用户应注意避免名称冲突。由摄取规范决定哪些字段应被视为维度，哪些应被视为指标（通常 tag 对应维度，measurement 对应指标）。

输入格式的配置方式如下：

```json
"inputFormat": {
  "type": "influx",
  "whitelistMeasurements": [
    "cpu"
  ]
}
```

|字段|类型|描述|是否必需|
|-----|----|-----------|--------|
|`type`|String|必须为 `influx`。|是|
|`whitelistMeasurements`|List of String|如果存在，则与列表中任何字符串都不匹配的 measurement 将被忽略。|否|

使用 `influx` 输入格式时，应使用列 `__ts` 和格式 `millis` 配置时间戳规范：

```json
"timestampSpec": {
  "column": "__ts",
  "format": "millis"
}
```