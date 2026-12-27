---
title: "OpenLineage Emitter"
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

# OpenLineage Emitter

要使用此 Apache Druid 扩展，请在扩展加载列表中[包含](../../configuration/extensions.md#loading-extensions) `openlineage-emitter`。

## 简介 {#introduction}

此扩展会为每个已完成的 Druid 查询发送 [OpenLineage](https://openlineage.io) `RunEvent`，从而可以借助任何兼容 OpenLineage 的后端（例如 [Marquez](https://marquezproject.ai)）实现数据血缘追踪。

对于 MSQ DML 语句（`INSERT INTO` / `REPLACE INTO`），输出数据源会从 SQL 文本中提取，并作为输出数据集发送。不会从 SQL 中提取输入——在 logger 层可靠地解析 `FROM` / `JOIN` 表会重复规划器的工作。对于原生查询，输入表名会从数据源树中解析，并作为输入数据集发送。由 SQL 执行派生的原生子查询，会在其上下文 facet 中携带 `sqlQueryId`，以便与父 SQL 事件关联。

:::info
MSQ DML 输出提取依赖于类路径中存在 `calcite-core`，Broker 节点即满足此条件。原生查询血缘可在所有节点上使用。
:::

## 配置 {#configuration}

所有配置参数都位于 `druid.request.logging` 下。

| 属性 | 描述 | 是否必需 | 默认值 |
|---|---|---|---|
| `druid.request.logging.type` | 设置为 `openlineage` 以启用此扩展。 | 是 | — |
| `druid.request.logging.namespace` | 用于 OpenLineage 作业和数据集 URI 的命名空间。通常为 Broker 的 URL。 | 否 | `druid://<hostname>` |
| `druid.request.logging.transportType` | 事件的发送目标。`CONSOLE` 将 JSON 记录到 Druid 日志中；`HTTP` 则向 OpenLineage API 端点发送 POST 请求。 | 否 | `CONSOLE` |
| `druid.request.logging.transportUrl` | OpenLineage API 端点的 URL。当 `transportType=HTTP` 时必需。 | 否 | — |
| `druid.request.logging.excludedNativeQueryTypes` | 从血缘发送中排除的原生查询类型。段元数据查找等内部 broker 查询会产生大量低价值事件。 | 否 | `["segmentMetadata", "dataSourceMetadata", "timeBoundary"]` |
| `druid.request.logging.emitQueueCapacity` | 异步 HTTP 发送队列中可缓存的最大事件数。队列已满时，事件会被丢弃（并输出警告）。仅在 `transportType=HTTP` 时生效。 | 否 | `1000` |
| `druid.request.logging.emitThreadCount` | 用于向 HTTP 端点发送 POST 请求的后台线程数。仅在 `transportType=HTTP` 时生效。 | 否 | `1` |
| `druid.request.logging.trustStorePath` | HTTPS 传输所用 TrustStore 文件的路径。仅在 `transportType=HTTP` 时生效。 | 否 | — |
| `druid.request.logging.trustStorePassword` | TrustStore 的密码。接受普通字符串或 [PasswordProvider](../../operations/password-provider.md)（例如环境变量）。仅在 `transportType=HTTP` 时生效。 | 否 | — |
| `druid.request.logging.keyStorePath` | 双向 TLS 所用 KeyStore 文件的路径。仅在 `transportType=HTTP` 时生效。 | 否 | — |
| `druid.request.logging.keyStorePassword` | KeyStore 的密码。接受普通字符串或 [PasswordProvider](../../operations/password-provider.md)。仅在 `transportType=HTTP` 时生效。 | 否 | — |

### 示例 {#examples}

**控制台（开发环境）**

```properties
druid.request.logging.type=openlineage
druid.request.logging.namespace=druid://broker.prod:8082
```

**HTTP（生产环境）**

```properties
druid.request.logging.type=openlineage
druid.request.logging.namespace=druid://broker.prod:8082
druid.request.logging.transportType=HTTP
druid.request.logging.transportUrl=http://marquez:5000/api/v1/lineage
```

**与使用 `composing` 提供者的其他 logger 组合**

```properties
druid.request.logging.type=composing
druid.request.logging.loggerProviders=[{"type":"slf4j"},{"type":"openlineage","namespace":"druid://broker.prod:8082","transportType":"HTTP","transportUrl":"http://marquez:5000/api/v1/lineage"}]
```

## 事件结构 {#event-structure}

每个发送的事件都遵循 [OpenLineage 规范](https://openlineage.io/spec/2-0-2/OpenLineage.json)，并包含以下 facet。

### Run facet {#run-facets}

| Facet | 描述 |
|---|---|
| `processing_engine` | 引擎名称（`druid`）。标准 OpenLineage facet。 |
| `druid_query_context` | 查询元数据：`identity`（已认证的用户）、`remoteAddress`、`queryType`，以及 `sqlQueryId`（SQL 的原生子查询上，用于与父 SQL 事件关联）。 |
| `druid_query_statistics` | 执行统计信息：`durationMs`、`bytes`、`planningTimeMs`、`statusCode`。 |
| `errorMessage` | 失败查询的异常信息。标准 OpenLineage facet。 |

### Job facet {#job-facets}

| Facet | 描述 |
|---|---|
| `jobType` | `processingType=BATCH`、`integration=DRUID`、`jobType=QUERY`。标准 OpenLineage facet。 |
| `sql` | 原始 SQL 文本。仅存在于 SQL 查询中。标准 OpenLineage facet。 |
