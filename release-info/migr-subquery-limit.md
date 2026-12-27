---
title: "迁移指南：子查询限制"
sidebar_label: "子查询限制"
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

# 迁移指南：子查询限制

Druid 现在允许你设置基于字节的子查询大小限制，以防止 Broker 在处理大型子查询时耗尽内存。
Druid 会将子查询用于连接，也会用于公用表表达式，例如 WITH。

基于字节的子查询限制会覆盖 Druid 基于行的子查询限制。

:::info
我们建议从 Druid 30.0 开始使用基于字节的限制。
:::

对于会生成大量行（500 万行或更多）的查询，我们建议你一开始不要使用 `maxSubqueryBytes`。
你可以先增大 `maxSubqueryRows`，如果发现 Druid 处理该查询确实需要，再配置基于字节的限制。

## 基于行的子查询限制 {#row-based-subquery-limit}

Druid 使用 `maxSubqueryRows` 属性限制子查询返回的行数。
由于这是基于行的限制，它并不会限制返回数据的总体大小。

`maxSubqueryRows` 属性的默认值为 100,000。

## 启用基于字节的子查询限制 {#enable-a-byte-based-subquery-limit}

设置可选属性 `maxSubqueryBytes` 可以指定返回字节数的上限。
该属性的优先级高于 `maxSubqueryRows`。

## 使用注意事项 {#usage-considerations}

你可以在集群级别设置 `maxSubqueryRows` 和 `maxSubqueryBytes`，也可以在单个查询中覆盖它们。
更多信息请参阅[覆盖默认查询上下文值](../configuration#overriding-default-query-context-values)。

请确保启用 Broker 监控器 `SubqueryCountStatsMonitor`，以便 Druid 发送子查询统计指标。
为此，请将 `org.apache.druid.server.metrics.SubqueryCountStatsMonitor` 添加到 Broker 的 `runtime.properties` 配置文件中的 `druid.monitoring.monitors` 属性里。
更多信息请参阅[指标监控器](../configuration/index.md#metrics-monitors-for-each-service)。

## 了解更多 {#learn-more}

请参阅以下主题以获取更多信息：

- [查询上下文参考](../querying/query-context-reference.md)，了解查询上下文参数的相关信息。
- [Broker 配置参考](../configuration#guardrails-for-materialization-of-subqueries)，了解 `maxSubqueryRows` 和 `maxSubqueryBytes` 的更多信息。
