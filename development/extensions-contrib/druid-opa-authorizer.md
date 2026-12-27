---
title: "Open Policy Agent (OPA) Authorizer"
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

# Open Policy Agent (OPA) 授权器

要使用此 Apache Druid 扩展，请在扩展加载列表中[包含](../../configuration/extensions.md#loading-extensions) `druid-opa-authorizer`。

此扩展会向 [Open Policy Agent](https://www.openpolicyagent.org/)（OPA）请求策略决策。

## 配置 {#configuration}

OPA 授权器需要在认证器中引用。OPA 授权器的配置方式如下：

|属性|描述|默认值|是否必需|
|--------|-----------|-------|--------|
|`druid.auth.authorizer.<authorizerName>.type`|必须为 `opa`。|none|是|
|`druid.auth.authorizer.<authorizerName>.opaUri`|OPA 服务器的 URI（例如 `http://<host>:<port>/v1/data/my/druid/allow`）。|none|是|
|`druid.auth.authorizer.<authorizerName>.timeoutMs`|OPA HTTP 请求的超时时间（毫秒）。同时适用于连接超时和请求超时。如果 OPA 在此时长内没有响应，则拒绝授权。|5000|否|

## 编写 Rego 规则 {#write-rego-rules}

授权器会向配置中指定的 `opaUri` 发送请求。输入内容为：

```json
{
    "authenticationResult": {
        "identity": "username",
        "authorizerName": "authorizerName",
        "authenticatedBy": "authenticatorName",
        "context": null
    },
    "action": "READ|WRITE",
    "resource": {
        "name": "resourceName",
        "type": "resourceType"
    }
}
```

具体细节，尤其是资源类型，请参阅 Druid 文档中的[认证和授权模型](../../operations/security-user-auth.md#authentication-and-authorization-model)。

在你的 Rego 规则中，此数据片段可通过 `input` 获取。
有关如何编写 Rego 规则的详细信息，请参阅 [OPA 文档](https://www.openpolicyagent.org/docs/latest/)。

## 示例：在本地设置 OPA 进行测试 {#example-setting-up-opa-locally-to-test}

`druid-opa-authorizer` 扩展的源代码中包含一个[示例](https://github.com/apache/druid/tree/39.0.0/extensions-contrib/druid-opa-authorizer/example/)目录，其中有一些测试文件。

### 使用示例文件运行本地 OPA 服务器 {#run-a-local-opa-server-with-example-files}

将 [OPA 二进制文件](https://www.openpolicyagent.org/docs/latest/#running-opa)下载到 `extensions-contrib/druid-opa-authorizer/example/` 目录中，并按照说明操作（设置执行权限）。

使用提供的示例文件启动服务器：`./opa run -s druid.rego druid.json`。
默认情况下，服务器将运行在端口 `8181` 上。

示例文件定义了 6 个用户和 4 个角色，规则基于角色工作。
另有一个特殊的第五个角色 `admin`，可授予对所有内容的完全访问权限。

### 配置 Druid {#configure-druid}

在 Druid 的通用 `runtime.properties` 中：
- 将 `druid-opa-authorizer` 和 `druid-basic-security` 扩展添加到加载列表：
```properties
druid.extensions.loadList=[..., "druid-opa-authorizer", "druid-basic-security"]
```
- 添加以下条目：
```properties
# Druid basic security
druid.auth.authenticatorChain=["basicAuthenticator"]
druid.auth.authenticator.basicAuthenticator.type=basic

# Default password for 'admin' user, should be changed for production.
druid.auth.authenticator.basicAuthenticator.initialAdminPassword=password1

# Default password for internal 'druid_system' user, should be changed for production.
druid.auth.authenticator.basicAuthenticator.initialInternalClientPassword=password2

# Uses the metadata store for storing users, you can use authentication API to create new users and grant permissions
druid.auth.authenticator.basicAuthenticator.credentialsValidator.type=metadata

# If true and the request credential doesn't exist in this credentials store, the request will proceed to next Authenticator in the chain.
druid.auth.authenticator.basicAuthenticator.skipOnFailure=false
druid.auth.authenticator.basicAuthenticator.authorizerName=opaAuthorizer

# Escalator
druid.escalator.type=basic
druid.escalator.internalClientUsername=druid_system
druid.escalator.internalClientPassword=password2
druid.escalator.authorizerName=opaAuthorizer

druid.auth.authorizers=["opaAuthorizer"]
druid.auth.authorizer.opaAuthorizer.type=opa
druid.auth.authorizer.opaAuthorizer.opaUri=http://localhost:8181/v1/data/app/druid/allow
```

### 设置用户并验证 {#setup-users-and-verify}

在 `extensions-contrib/druid-opa-authorizer/example/setup/` 目录中运行 `setup.sh` 脚本，以创建示例用户。
将创建五个用户：alice、bob、christy、dylan 和 eve。每个用户的密码与其用户名相同。

连接到控制台时，现在会提示你登录。
- 如果以 alice（管理员）身份登录，你将可以访问所有内容。
- 如果以 eve（没有任何访问授权）身份登录，你应该会在 Druid 控制台中看到 403 错误。
- 如果以 christy（拥有 Datasource 和 State 读取权限）身份登录，你应该可以看到控制台中的 Services 标签页，但无法看到集群配置。


## 故障排除 {#troubleshooting}

如果遇到 401/403 类型的错误，请检查 OPA 日志（可能需要启用 debug 级别）。

如果遇到 500 类型的错误，可能是内部的 `druid_system` 用户没有完整的权限。

你可以在 `log4j2.xml` 中添加以下代码片段，以增加授权器的日志输出：

```xml
<Logger name="org.apache.druid.security.opa.OpaAuthorizer" level="trace" additivity="false">
  <Appender-ref ref="Console"/>
</Logger>
```

## 示例：使用 LDAP 认证进行测试 {#example-testing-with-ldap-authentication}

要使用 OPA 授权器测试 LDAP 认证，可以使用 `extensions-contrib/druid-opa-authorizer/example/ldap/` 目录中提供的 LDAP 示例文件。

### 运行本地 LDAP 服务器 {#run-a-local-ldap-server}

进入 `extensions-contrib/druid-opa-authorizer/example/ldap/` 目录，运行 `run-ldap.sh` 脚本以启动模拟 LDAP 服务器：

```bash
./run-ldap.sh
```

这将启动一个 OpenLDAP 服务器，端口为 `8389`，其中包含用户 `alice`、`bob`、`christy`、`dylan`、`eve` 和 `druid_system`。

### 为 LDAP 和 OPA 配置 Druid {#configure-druid-for-ldap-and-opa}

在通用 `runtime.properties` 中，将 `basicAuthenticator` 配置替换为以下内容：

```properties
# Druid basic security with LDAP
druid.auth.authenticatorChain=["ldapAuthenticator"]
druid.auth.authenticator.ldapAuthenticator.type=basic

# LDAP Validator Configuration
druid.auth.authenticator.ldapAuthenticator.credentialsValidator.type=ldap
druid.auth.authenticator.ldapAuthenticator.credentialsValidator.url=ldap://localhost:8389
druid.auth.authenticator.ldapAuthenticator.credentialsValidator.bindUser=cn=admin,dc=example,dc=org
druid.auth.authenticator.ldapAuthenticator.credentialsValidator.bindPassword=admin
druid.auth.authenticator.ldapAuthenticator.credentialsValidator.baseDn=ou=Users,dc=example,dc=org
druid.auth.authenticator.ldapAuthenticator.credentialsValidator.userSearch=(&(uid=%s)(objectClass=inetOrgPerson))
druid.auth.authenticator.ldapAuthenticator.credentialsValidator.userAttribute=uid

# Redirect to OPA authorizer
druid.auth.authenticator.ldapAuthenticator.authorizerName=opaAuthorizer

# Escalator using LDAP system user
druid.escalator.type=basic
druid.escalator.internalClientUsername=druid_system
druid.escalator.internalClientPassword=password2
druid.escalator.authorizerName=opaAuthorizer

# OPA Authorizer
druid.auth.authorizers=["opaAuthorizer"]
druid.auth.authorizer.opaAuthorizer.type=opa
druid.auth.authorizer.opaAuthorizer.opaUri=http://localhost:8181/v1/data/app/druid/allow
```

### 验证 {#verify}

使用用户名 `alice` 和密码 `alice` 登录 Druid 控制台。OPA 将接收到身份 `alice`，并根据你的 OPA 策略中定义的角色进行授权。
