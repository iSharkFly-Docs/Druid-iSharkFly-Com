---
title: "用户认证与授权"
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

# 用户认证与授权

本文介绍 Druid 的安全模型，扩展可以基于该模型为 Druid 提供用户认证和授权服务。

## 认证与授权模型 {#authentication-and-authorization-model}

Druid 用户认证与授权模型的核心是*资源*（resource）和*操作*（action）。资源是已认证的用户试图访问或修改的对象，操作是用户试图执行的动作。

### 资源类型 {#resource-types}

Druid 使用以下资源类型：

* DATASOURCE &ndash; 每个 Druid 表（即 SQL 中 `druid` schema 下的 `tables`）都是一个资源。
* CONFIG &ndash; 集群组件公开的配置资源。
* EXTERNAL &ndash; 通过 SQL 中的 [EXTERN 函数](../multi-stage-query/concepts.md#read-external-data-with-extern)读取的外部数据。
* STATE &ndash; 集群范围的状态资源。
* SYSTEM_TABLE &ndash; 当 Broker 属性 `druid.sql.planner.authorizeSystemTablesDirectly` 为 true 时，Druid 使用此资源类型对 SQL 中 `sys` schema 下的系统表进行授权。

关于各资源类型对应的具体资源，请参阅[定义权限](#defining-permissions)以及 [API 参考](../api-reference/api-reference.md)中相应的端点说明。

### 操作 {#actions}

用户可以对资源执行以下操作之一：

* READ &ndash; 用于只读操作。
* WRITE &ndash; 用于非只读操作。

资源的 WRITE 权限并不包含 READ 权限。如果用户需要同时拥有某个资源的 READ 和 WRITE 权限，必须显式地同时授予这两种权限。例如，仅拥有 `DATASOURCE READ` 权限的用户
可能可以访问某些 API 或系统 schema 记录，而拥有 `DATASOURCE WRITE` 权限的用户却无法访问。

### 用户类型 {#user-types}

实际上，大多数部署只需要定义两类用户：

* 管理员：对所有资源类型都拥有 WRITE 操作权限。这类用户负责添加数据源和管理系统。
* 数据用户：只需要 DATASOURCE 的 READ 访问权限。这类用户应当只通过 API 网关访问查询 API。其他 API 和权限所涉及的功能应当仅限服务器管理员使用。

需要特别注意的是，DATASOURCE 的 WRITE 访问权限会授予用户非常广泛的访问能力。例如，这类用户可以访问 Druid 文件系统、S3 存储桶和凭据等。因此，添加和管理数据源的能力应当有选择地只分配给管理员。

## 默认用户账户 {#default-user-accounts}

### Authenticator {#authenticator}
如果设置了 `druid.auth.authenticator.<authenticator-name>.initialAdminPassword`，系统会创建一个名为“admin”的默认管理员用户，并使用指定的初始密码。如果省略此配置，则不会创建“admin”用户。

如果设置了 `druid.auth.authenticator.<authenticator-name>.initialInternalClientPassword`，系统会创建一个名为“druid_system”的默认内部系统用户，并使用指定的初始密码。如果省略此配置，则不会创建“druid_system”用户。


### Authorizer {#authorizer}

每个 Authorizer 始终都有拥有全部权限的默认用户“admin”和“druid_system”。

## 定义权限 {#defining-permissions}

你先定义权限，然后再将权限授予用户组。
权限由资源类型、操作和资源名称共同定义。
本节介绍每种资源类型可用的资源名称。

### `DATASOURCE` {#datasource}
此类型的资源名称就是数据源名称。通过指定数据源权限，管理员可以授予用户访问特定数据源的权限。

:::info
任何已认证的用户都可以读取任意 [lookup](../querying/lookups.md) 的内容。请避免在 lookup 中存储敏感数据。
:::

### `CONFIG` {#config}
“CONFIG”资源类型有两个可用的资源名称：“CONFIG”和“security”。授予用户 CONFIG 资源的访问权限后，用户可以访问以下端点。

“CONFIG”资源名称涵盖以下端点：

|端点|进程类型|
|--------|---------|
|`/druid/coordinator/v1/config`|coordinator|
|`/druid/indexer/v1/worker`|overlord|
|`/druid/indexer/v1/worker/history`|overlord|
|`/druid/worker/v1/disable`|middleManager|
|`/druid/worker/v1/enable`|middleManager|

“security”资源名称涵盖以下端点：

|端点|进程类型|
|--------|---------|
|`/druid-ext/basic-security/authentication`|coordinator|
|`/druid-ext/basic-security/authorization`|coordinator|

### `EXTERNAL` {#external}

EXTERNAL 资源类型只接受资源名称“EXTERNAL”。
授予用户 EXTERNAL 资源的访问权限后，用户可以运行包含
SQL [EXTERN 函数](../multi-stage-query/concepts.md#read-external-data-with-extern)的查询，
以读取外部数据。

### `STATE` {#state}
“STATE”配置资源类型只有一个可用的资源名称：“STATE”。授予用户 STATE 资源的访问权限后，用户可以访问以下端点。

“STATE”资源名称涵盖以下端点：

|端点|进程类型|
|--------|---------|
|`/druid/coordinator/v1`|coordinator|
|`/druid/coordinator/v1/rules`|coordinator|
|`/druid/coordinator/v1/rules/history`|coordinator|
|`/druid/coordinator/v1/servers`|coordinator|
|`/druid/coordinator/v1/tiers`|coordinator|
|`/druid/broker/v1`|broker|
|`/druid/v2/candidates`|broker|
|`/druid/indexer/v1/leader`|overlord|
|`/druid/indexer/v1/isLeader`|overlord|
|`/druid/indexer/v1/action`|overlord|
|`/druid/indexer/v1/workers`|overlord|
|`/druid/indexer/v1/scaling`|overlord|
|`/druid/worker/v1/enabled`|middleManager|
|`/druid/worker/v1/tasks`|middleManager|
|`/druid/worker/v1/task/{taskid}/shutdown`|middleManager|
|`/druid/worker/v1/task/{taskid}/log`|middleManager|
|`/druid/historical/v1`|historical|
|`/druid-internal/v1/segments/`|historical|
|`/druid-internal/v1/segments/`|peon|
|`/druid-internal/v1/segments/`|realtime|
|`/status`|所有进程类型|

### `SYSTEM_TABLE` {#system-table}
此类型的资源名称是 SQL 中 `sys` schema 下的系统 schema 表名，例如 `sys.segments` 和 `sys.server_segments`。只有当 Broker 属性 `druid.sql.planner.authorizeSystemTablesDirectly` 为 true 时，Druid 才会对 `SYSTEM_TABLE` 资源执行授权检查。
### HTTP 方法 {#http-methods}

关于特定请求端点支持哪些 HTTP 方法，请参阅 [API 参考](../api-reference/api-reference.md)。

`GET` 请求需要 READ 权限，而 `POST` 和 `DELETE` 请求需要 WRITE 权限。

### SQL 权限 {#sql-permissions}

查询 Druid 数据源需要对指定数据源拥有 DATASOURCE READ 权限。

通过 [EXTERN 函数](../multi-stage-query/concepts.md#read-external-data-with-extern)访问外部数据的查询需要 EXTERNAL READ 权限。

查询 [INFORMATION_SCHEMA 表](../querying/sql-metadata-tables.md#information-schema)时，只会返回调用者拥有 DATASOURCE READ 访问权限的数据源的信息，
其他数据源会被省略。

查询[系统 schema 表](../querying/sql-metadata-tables.md#system-schema)需要以下权限：
- `segments`：Druid 根据 DATASOURCE READ 权限过滤段。
- `servers`：用户需要 STATE READ 权限。
- `server_segments`：用户需要 STATE READ 权限。Druid 根据 DATASOURCE READ 权限过滤段。
- `tasks`：Druid 根据 DATASOURCE READ 权限过滤任务。
- `supervisors`：Druid 根据 DATASOURCE READ 权限过滤 supervisor。

当 Broker 属性 `druid.sql.planner.authorizeSystemTablesDirectly` 为 true 时，用户还需要拥有系统 schema 表的 `SYSTEM_TABLE` 授权才能查询该表。

## 配置传播 {#configuration-propagation}

为了避免给 Coordinator 带来过大负载，Authenticator 和 Authorizer 中用户/角色在 Druid 元数据存储中的状态会缓存在每个 Druid 进程上。

每个进程会定期轮询 Coordinator，获取最新的 Druid 元数据存储状态，轮询行为由 `druid.auth.basic.common.pollingPeriod` 和 `druid.auth.basic.common.maxRandomDelay` 属性控制。

发生配置更新时，Coordinator 可以选择将更新后的 Druid 元数据存储状态通知给每个进程。此行为由 Authenticator 和 Authorizer 上的 `enableCacheNotifications` 和 `cacheNotificationTimeout` 属性控制。

注意，由于存在缓存，对 Druid 元数据存储中用户/角色所做的更改可能不会立即反映到每个 Druid 进程上。
