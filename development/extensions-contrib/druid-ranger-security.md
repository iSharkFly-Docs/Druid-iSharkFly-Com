---
title: "Apache Ranger Security"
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

# Apache Ranger 安全

这个 Apache&circledR; Druid 扩展添加了一个授权器，使用 [Apache&circledR; Ranger](https://ranger.apache.org/) 为 Druid 实现访问控制。更多信息请参阅[认证和授权](../../operations/auth.md)。

请确保在扩展加载列表中[包含](../../configuration/extensions.md#loading-extensions) `druid-ranger-security`。


## 配置 {#configuration}

Apache Ranger 授权支持由三个部分组成：
* 在 Apache Druid 中配置扩展
* 配置与 Apache Ranger 的连接
* 为 Apache Ranger 提供 Druid 的服务定义

### 启用扩展 {#enabling-the-extension}
请确保在 `common.runtime.properties` 中设置了有效的认证器链和 escalator。对于你希望使用该授权器的每个认证器，将 `druid.auth.authenticator.<authenticatorName>.authorizerName` 设置为你为授权器起的名称，例如 `ranger`。

然后添加以下内容，并根据需要进行修改（如果需要使用多个授权器）：

```
druid.auth.authorizers=["ranger"]
druid.auth.authorizer.ranger.type=ranger
```

以下示例展示了使用 `druid-basic-security` 进行认证、使用 `druid-ranger-security` 进行授权的配置。

```
druid.auth.authenticatorChain=["basic"]
druid.auth.authenticator.basic.type=basic
druid.auth.authenticator.basic.initialAdminPassword=password1
druid.auth.authenticator.basic.initialInternalClientPassword=password2
druid.auth.authenticator.basic.credentialsValidator.type=metadata
druid.auth.authenticator.basic.skipOnFailure=false
druid.auth.authenticator.basic.enableCacheNotifications=true
druid.auth.authenticator.basic.authorizerName=ranger

druid.auth.authorizers=["ranger"]
druid.auth.authorizer.ranger.type=ranger

# Escalator
druid.escalator.type=basic
druid.escalator.internalClientUsername=druid_system
druid.escalator.internalClientPassword=password2
druid.escalator.authorizerName=ranger
```

:::info
 与 `druid-basic-auth` 文档的说明不同，Ranger 不会自动创建拥有高权限的系统用户，你需要自行创建。在 `druid-basic-auth` 中，该系统用户名为 `druid_system`；而 escalator 的用户名则可配置，如上所示。请务必记下这些用户名，并在 Ranger 策略中为 `state:STATE` 和 `config:security` 配置 `READ` 权限，否则系统服务将无法正常工作。
:::

#### 在 Apache Druid 中配置扩展的属性 {#properties-to-configure-the-extension-in-apache-druid}
|属性|描述|默认值|是否必需|
|--------|-----------|-------|--------|
|`druid.auth.ranger.keytab`|定义在认证 Apache Ranger 以获取策略并提供审计时使用的 keytab|null|否|
|`druid.auth.ranger.principal`|定义在认证 Apache Ranger 以获取策略并提供审计时使用的 principal|null|否|
|`druid.auth.ranger.use_ugi`|确定是否应从 Hadoop 的 `UserGroupInformation` 获取已认证用户所属的组|null|否|

### 配置与 Apache Ranger 的连接 {#configuring-the-connection-to-apache-ranger}

Apache Ranger 授权扩展会读取多个配置文件。这些文件的具体内容超出了本文档的范围。根据你的需求，你可能需要创建它们。最低限度需要一个 `ranger-druid-security.xml` 文件，并将其放入类路径中（例如 `_common`）。审计配置位于 `ranger-druid-audit.xml` 中。

### 将 Apache Druid 的服务定义添加到 Apache Ranger {#adding-the-service-definition-for-apache-druid-to-apache-ranger}

在编写本文档时，Apache Ranger (2.0) 并未内置 Druid 的服务和服务定义。你可以通过执行以下命令将服务定义添加到 Apache Ranger：

`curl -u <user>:<password> -d "@ranger-servicedef-druid.json" -X POST -H "Accept: application/json" -H "Content-Type: application/json" http://localhost:6080/service/public/v2/api/servicedef/`

你应该会收到描述刚刚添加的服务定义的 `json` 响应。现在可以进入 Apache Ranger 的 Web 界面，此时应会出现一个 "Druid" 组件。点击加号并创建新服务。确保服务名称与你在 `ranger-druid-security.xml` 中配置的名称一致。

#### 配置 Apache Ranger 策略 {#configuring-apache-ranger-policies}

首次在 Apache Ranger 中安装新的 Druid 服务时，Ranger 会预先配置策略，允许管理员用户对所有属性和数据源进行 `read/write` 访问。你可能希望对此加以限制。请务必为 `druid_system` 用户以及 escalator 的 `internalClientUserName` 添加正确的策略。

:::info
 加载新数据源之前，需要先对 `datasource` 拥有 `write` 权限。因此，如果你想创建数据源 `wikipedia`，则必须先在 Apache Ranger 中配置允许的策略，然后才能尝试加载规范。
:::

## 使用 {#usage}

### HTTP 方法 {#http-methods}

有关特定请求端点支持哪些 HTTP 方法，请参阅 [API 文档](../../api-reference/api-reference.md)。

GET 需要 READ 权限，而 POST 和 DELETE 需要 WRITE 权限。

### SQL 权限 {#sql-permissions}

对 Druid 数据源的查询需要对指定数据源拥有 DATASOURCE READ 权限。

对 [INFORMATION_SCHEMA 表](../../querying/sql-metadata-tables.md#information-schema)的查询只会返回调用者拥有 DATASOURCE READ 访问权限的数据源相关信息，其他数据源将被省略。

对[系统 schema 表](../../querying/sql-metadata-tables.md#system-schema)的查询需要以下权限：
- `segments`：段将根据 DATASOURCE READ 权限进行过滤。
- `servers`：用户需要 STATE READ 权限。
- `server_segments`：用户需要 STATE READ 权限，并且段将根据 DATASOURCE READ 权限进行过滤。
- `tasks`：任务将根据 DATASOURCE READ 权限进行过滤。


### 调试 {#debugging}

如果你难以理解为何某些元素被拒绝访问，并且 Apache Ranger 中的 `audit` 部分也没有提供足够的细节，你可以为 `org.apache.druid.security.ranger` 启用调试日志。为此，请在 `log4j2.xml` 中添加以下内容：

```xml
<!-- Set level="debug" to see access requests to Apache Ranger -->
<Logger name="org.apache.druid.security" level="debug" additivity="false">
  <AppenderRef ref="Console"/>
</Logger>
```
