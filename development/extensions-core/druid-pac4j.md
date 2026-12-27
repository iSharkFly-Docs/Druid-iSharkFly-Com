---
title: "基于 Druid pac4j 的安全扩展"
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

# 基于 Druid pac4j 的安全扩展

这是一个 Apache&circledR; Druid 扩展，使用 [pac4j](https://github.com/pac4j/pac4j) 作为底层客户端库，为 Druid 进程启用基于 [OpenID Connect](https://openid.net/connect/) 的认证。
它可以与任何支持 OpenID Connect 的认证服务器配合使用，例如 [Okta](https://developer.okta.com/)。
pac4j 认证器应仅在 Router 节点上使用，使现有认证服务器中的一组用户能够通过 [Web 控制台](../../operations/web-console.md)与 Druid 集群交互。

该扩展还提供了一个 JWT 认证器，用于校验与请求关联的 [ID Token](https://openid.net/specs/openid-connect-core-1_0.html#CodeIDToken)。ID Token 以 Bearer 令牌前缀 `Bearer ` 附加在请求的 `Authorization` 头中。该认证器适用于需要与 Druid 通信的服务：这些服务首先与 OIDC 服务器完成认证以获取 ID Token，然后将其附加到每个 Druid 请求中。

该扩展不支持 JDBC 客户端认证。

## 配置 {#configuration}

### 创建认证器 {#creating-an-authenticator}
```
#Create a pac4j web user authenticator
druid.auth.authenticatorChain=["pac4j"]
druid.auth.authenticator.pac4j.type=pac4j

#Create a JWT token authenticator
druid.auth.authenticatorChain=["jwt"]
druid.auth.authenticator.jwt.type=jwt
```

### 属性 {#properties}
|属性|描述|默认值|是否必需|
|--------|---------------|-----------|-------|
|`druid.auth.pac4j.cookiePassphrase`|用于加密浏览器会话认证 Cookie 的口令。可以是明文字符串，也可以是（推荐的）[密码提供程序](../../operations/password-provider.md)。|无|是|
|`druid.auth.pac4j.readTimeout`|与认证服务器通信时使用的 Socket 连接和读取超时时长|PT5S|否|
|`druid.auth.pac4j.enableCustomSslContext`|是否通过 [simple-client-sslcontext](simple-client-sslcontext.md) 扩展使用自定义 SSLContext 设置。将此属性设置为 true 时，必须将该扩展添加到扩展列表中。|false|否|
|`druid.auth.pac4j.oidc.clientID`|OAuth 客户端应用的 ID。|无|是|
|`druid.auth.pac4j.oidc.clientSecret`|OAuth 客户端应用的密钥。可以是明文字符串，也可以是[密码提供程序](../../operations/password-provider.md)。|无|是|
|`druid.auth.pac4j.oidc.discoveryURI`|用于获取 OP 元数据的发现 URI，[参见此处](http://openid.net/specs/openid-connect-discovery-1_0.html)。|无|是|
|`druid.auth.pac4j.oidc.oidcClaim`|在校验后从 ID Token 中提取的 [claim](https://openid.net/specs/openid-connect-core-1_0.html#Claims)。|name|否|
|`druid.auth.pac4j.oidc.scope`| 应用在认证期间使用的 scope，用于授权访问用户的详细信息。|`openid profile email`|否|
|`druid.auth.pac4j.oidc.clientAuthenticationMethod`|与 OIDC 提供方通信时使用的客户端认证方法。支持的值：`client_secret_basic`、`client_secret_post`、`client_secret_jwt`、`private_key_jwt`、`none`。如果未指定，pac4j 将根据提供方的发现文档自动检测该方法。如果需要使用特定方法（例如提供方公布了多种方法但你只想使用其中一种），请显式设置。|从提供方自动检测|否|

:::info
用户必须设置高强度的口令，以确保攻击者无法通过暴力破解轻易猜出。
口令一旦泄露，攻击者可能会读取并篡改会话 Cookie。
更多详情请参阅 [CVE-2024-45384](https://nvd.nist.gov/vuln/detail/CVE-2024-45384)。
:::

### 认证结果上下文 {#authentication-result-context}

登录成功后，pac4j 认证器会将 `AuthenticationResult` 上下文设置为 `{"profile": {"attributes": {...}}}`，其中 `attributes` 保存用户 OIDC 配置文件中的 claim。自定义授权器可以读取这些 claim（例如组成员身份）以做出访问决策。
