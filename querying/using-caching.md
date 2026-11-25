---
title: "使用查询缓存"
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

# 使用查询缓存

本文介绍如何配置服务来填充和使用 Druid 查询缓存。关于查询缓存的概念概述和使用场景，请参阅[查询缓存](./caching.md)。关于如何配置缓存机制，请参阅[缓存配置](../configuration/index.md#cache-configuration)。

所有查询缓存都有一对参数，用于控制单个查询与缓存的交互方式：

- `useCache`：指示查询使用缓存中的结果。
- `populateCache`：指示查询将其结果写入缓存。

将使用和填充这两种职责分开，可以让针对不常见数据的查询也能利用缓存结果，同时又不会让那些不太可能被其他查询复用的结果污染缓存，例如大型报表或针对非常久远数据的查询。

要使用缓存，必须在执行缓存的服务的运行时属性中启用缓存。默认情况下，Historical 上启用了按段缓存。对于单个查询，你可以在查询上下文中控制缓存的使用和填充。


## 在 Historical 上启用查询缓存 {#enabling-query-caching-on-historicals}
Historical 只支持**段级别**缓存，并且默认启用。要控制 Historical 上的缓存，请设置 `useCache` 和 `populateCache` 运行时属性。例如，要让 Historical 在查询时既使用又填充段缓存：
 ```
 druid.historical.cache.useCache=true
 druid.historical.cache.populateCache=true
 ```
关于所有可用的 Historical 缓存配置，请参阅 [Historical 缓存](../configuration/index.md#historical-caching)。
 
## 在任务执行服务上启用查询缓存 {#enabling-query-caching-on-task-executor-services}
任务执行服务（Peon 或 Indexer）只支持**段级别**缓存。要控制任务执行服务上的缓存，请设置 `useCache` 和 `populateCache` 运行时属性。例如，要让 Peon 在查询时既使用又填充段缓存：

```
druid.realtime.cache.useCache=true
druid.realtime.cache.populateCache=true
```

关于任务执行服务的所有可用缓存选项，请参阅 [Peon 缓存](../configuration/index.md#peon-caching)和 [Indexer 缓存](../configuration/index.md#indexer-caching)。

## 在 Broker 上启用查询缓存 {#enabling-query-caching-on-brokers}
Broker 同时支持段级别缓存和整个查询结果级别的缓存。

要控制 Broker 上的**段缓存**，请设置 `useCache` 和 `populateCache` 运行时属性。例如，要让 Broker 在查询时使用并填充段缓存：
```
druid.broker.cache.useCache=true
druid.broker.cache.populateCache=true
```

要控制 Broker 上的**整个查询缓存**，请设置 `useResultLevelCache` 和 `populateResultLevelCache` 运行时属性。例如，要让 Broker 在查询时使用并填充整个查询缓存：

```
druid.broker.cache.useResultLevelCache=true
druid.broker.cache.populateResultLevelCache=true
```

关于所有可用的 Broker 缓存配置，请参阅 [Broker 缓存](../configuration/index.md#broker-caching)。
 
## 在查询上下文中启用缓存 {#enabling-caching-in-the-query-context}

只要服务被设置为填充缓存，你就可以在[查询上下文](./query-context-reference.md)中为单个查询设置缓存选项。例如，你可以向 Druid SQL API 发送一个 POST 请求，并将上下文作为 JSON 对象包含在其中：

```
{
  "query" : "SELECT COUNT(*) FROM data_source WHERE foo = 'bar' AND __time > TIMESTAMP '2020-01-01 00:00:00'",
  "context" : {
    "useCache" : "true",
    "populateCache" : "false"
  }
}
```

在这个示例中，用户将 `populateCache` 设置为 `false`，以避免用超过一年的段的结果填充结果缓存。更多信息请参阅 [Druid SQL 客户端 API](../api-reference/sql-api.md)。

你也可以使用 SET 命令直接在 SQL 查询字符串中指定缓存选项。更多信息请参阅 [SET](../querying/sql.md#set)。

## 了解更多 {#learn-more}
更多信息请参阅以下主题：
- [查询缓存](./caching.md)：缓存概述。
- [查询上下文参考](./query-context-reference.md)：查询上下文参数的更多详细信息。
- [缓存配置](../configuration/index.md#cache-configuration)：不同缓存类型和其他配置选项的相关信息。
