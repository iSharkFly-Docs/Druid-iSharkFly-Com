---
title: "告警"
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

# 告警

Druid 在遇到意外情况时会生成告警。

告警以 JSON 对象的形式发送到运行时日志文件，或通过 HTTP 发送（例如发送到 Apache Kafka&circledR; 等服务）。告警发送默认处于禁用状态。

所有 Druid 告警都包含一组公共字段：

* `timestamp` - 告警的创建时间
* `service` - 发出告警的服务名称
* `host` - 发出告警的主机名
* `severity` - 告警的严重程度，例如 anomaly、component-failure、service-failure 等
* `description` - 告警的描述
* `data` - 如果发生了异常，则为包含 `exceptionType`、`exceptionMessage` 和 `exceptionStackTrace` 字段的 JSON 对象
