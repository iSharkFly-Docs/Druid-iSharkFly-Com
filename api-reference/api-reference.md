---
title: "API 参考"
sidebar_label: "Overview"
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

# API 参考

本页是 Apache&circledR; Druid API 文档的索引。

将 `druid.server.http.enableResponseIdentityHeaders` 设置为 `true`，可在每个 HTTP 响应中包含用于标识生成该响应的 Druid 服务的响应头：

|响应头|描述|
|------|-----------|
|`X-Druid-Server`|生成响应的 Druid 服务器所公布的主机和端口。|
|`X-Druid-Service`|该 Druid 服务器的服务名，由 `druid.service` 配置。|
|`X-Druid-Version`|该 Druid 服务器的版本。|

当 Router 代理请求时，它会透传上游 Druid 服务器返回的这些响应头，而不是返回 Router 自身的标识。如果上游服务器没有返回全部三个响应头，则 Router 一个也不返回。
如果响应由 Router 自己生成，则这些响应头标识的是 Router。

此功能默认禁用，因为这些响应头可能会暴露内部主机名、IP 地址、端口以及 Druid 版本。仅当客户端获得授权可以接收这些信息时，才应启用此功能。

## HTTP API {#http-apis}
* [Druid SQL 查询](./sql-api.md)：使用 Druid SQL API 提交 SQL 查询。
* [基于 SQL 的摄取](./sql-ingestion-api.md)：提交基于 SQL 的批量摄取请求。
* [JSON 查询](./json-querying-api.md)：提交基于 JSON 的原生查询。
* [采样器](./sampler-api.md)：预览摄取规范如何解析输入行。
* [任务](./tasks-api.md)：管理数据摄取操作。
* [Supervisor](./supervisor-api.md)：管理用于数据摄取生命周期和数据处理的 supervisor。
* [保留规则](./retention-rules-api.md)：定义和管理跨数据源的数据保留规则。
* [数据管理](./data-management-api.md)：管理数据段。
* [自动压缩](./automatic-compaction-api.md)：在摄取后优化段大小。
* [Lookup](./lookups-api.md)：管理和修改键值数据源。
* [服务状态](./service-status-api.md)：监控 Druid 集群中的组件。 
* [动态配置](./dynamic-configuration-api.md)：配置 Coordinator 和 Overlord 进程的行为。
* [旧版元数据](./legacy-metadata-api.md)：检索数据源元数据。

## Java API {#java-apis}
* [Druid JDBC 驱动](../querying/sql-jdbc.md)：通过 JDBC 连接 Druid 并执行 Druid SQL 查询。这是推荐使用的 JDBC 驱动。
* [Avatica JDBC 驱动](../querying/sql-jdbc-avatica.md)：改用 Apache Calcite Avatica 驱动执行 Druid SQL 查询。
