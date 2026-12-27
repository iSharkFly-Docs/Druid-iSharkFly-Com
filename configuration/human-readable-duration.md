---
title: "易读时长配置参考"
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

# 易读时长配置参考

本页介绍 Druid 支持的超时设置所使用的易读时长格式。

## 支持的格式 {#supported-formats}

Druid 接受三种时长表示方式：

1. 非负整数，表示毫秒，例如 `30000`。
2. 非负整数后跟小写单位，例如 `30s`、`5m` 或 `2h`。
3. 固定长度的 ISO-8601 时长，例如 `PT30S`、`PT5M` 或 `P1W`。

例如：

```properties
druid.global.http.readTimeout=30s
druid.global.http.unusedConnectionTimeout=25s
druid.global.http.connectTimeout=PT10S
druid.server.http.defaultQueryTimeout=30000
```

## 支持的单位后缀 {#supported-unit-suffixes}

| 后缀 | 单位 |
|---|---|
| `ms` | 毫秒 |
| `s` | 秒 |
| `m` | 分钟 |
| `h` | 小时 |
| `d` | 天 |

整数值可以带可选的前导正号（例如 `+30000` 或 `+30s`）。
后缀为小写，且必须直接紧跟在整数后面。例如，`5m` 有效，而 `5 m` 和 `1.5h` 不受支持。

## ISO-8601 时长 {#iso-8601-durations}

支持的固定长度 ISO-8601 值包括：

| 值 | 含义 |
|---|---|
| `PT30S` | 30 秒 |
| `PT5M` | 5 分钟 |
| `PT2H` | 2 小时 |
| `P1D` | 1 天 |
| `P1W` | 7 天 |
| `P1W2D` | 9 天 |
| `PT1.5S` | 1.5 秒 |

ISO 周表示固定的七天间隔。包含周的 ISO 时长要求周和天部分为无符号数。
包含月或年的日历型时长（例如 `P1M` 或 `P1Y`）不受支持，即使这些部分为零（例如 `P0Y`）也是如此。

ISO-8601 解析不区分大小写，因此 `pt5m` 等同于 `PT5M`。
秒的小数部分必须是整数毫秒数：`PT1.5S` 受支持，而 `PT0.000001S` 不受支持。
