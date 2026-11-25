---
title: "安全概述"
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

# 安全概述

本文概述 Apache&circledR; Druid 的安全功能、配置方法，以及保护 Druid 安全的一些最佳实践。

默认情况下，Druid 的安全功能处于禁用状态，以简化初次部署的体验。但在生产部署中必须配置这些安全功能，包括 TLS、认证和授权。

## 最佳实践 {#best-practices}

以下建议适用于 Druid 集群的部署：
* 以非特权 Unix 用户身份运行 Druid，不要以 root 用户运行 Druid。
:::warning
Druid 管理员拥有与运行 Druid 的 Unix 用户账户相同的操作系统权限。请参阅[认证和授权模型](security-user-auth.md#authentication-and-authorization-model)。如果 Druid 进程以操作系统的 root 用户账户运行，Druid 管理员就可以读写 root 账户能够访问的所有文件，包括 `/etc/passwd` 等敏感文件。
:::
* 在生产环境以及其他可被不可信网络访问的环境中，为 Druid 集群启用认证。
* 启用授权，并且不要在未启用授权的情况下暴露 Web 控制台。如果未启用授权，任何能够访问 Web 控制台的用户都拥有与运行 Web 控制台进程的操作系统用户相同的权限。
* 只授予用户完成其工作所需的最小权限。例如，不要允许只需要查询数据的用户写入数据源或查看状态。
* 不要在生产系统的配置规范中提供明文密码。例如，敏感属性不应放在 `KafkaSupervisorIngestionSpec` 的 `consumerProperties` 字段中。更多信息请参阅[环境变量动态配置提供程序](./dynamic-config-provider.md#environment-variable-dynamic-config-provider)。
* 禁用 JavaScript，参见 JavaScript 指南中的[安全部分](https://druid.apache.org/docs/latest/development/javascript.html#security)。

以下建议适用于 Druid 所在的网络：
* 启用 TLS 以加密集群内部的通信。
* 使用 API 网关来：
  - 限制来自不可信网络的访问
  - 为用户需要访问的特定 API 创建允许列表
  - 实现账户锁定和限流功能。
* 在可能的情况下，使用防火墙和其他网络层过滤手段，只暴露你的使用场景确实需要的 Druid 服务和端口。例如，只向执行查询的下游应用暴露 Broker 端口。你还可以将访问限制在特定的 IP 地址或 IP 范围内，以进一步加强安全性。这对 Avatica JDBC 端点（`/druid/v2/sql/avatica/`）尤为重要：该端点在 JDBC 协议内部进行认证，因此网络层的限制是该端点的主要防护手段。 

以下建议适用于 Druid 的授权和认证模型：
* 只将任何 `DATASOURCE` 的 `WRITE` 权限授予可信用户。Druid 的信任模型假定这些用户拥有与运行 Web 控制台进程的操作系统用户相同的权限。此外，拥有 `WRITE` 权限的用户可以修改数据源，并且可以访问任务和 supervisor 的更新（POST）API，这可能会影响摄取。
* 只将 `STATE READ`、`STATE WRITE`、`CONFIG READ`、`CONFIG WRITE` 和 `DATASOURCE WRITE` 权限授予高度可信的用户。这些权限允许用户以 Druid 服务器进程的身份访问资源，而不受数据源的限制。
* 如果你的 Druid 客户端应用允许可信度较低的用户控制摄取任务的输入源，请对用户提供的 URL 进行校验。未经检查的 URL 可能指向你网络内部或本地文件系统中的其他位置和资源。

## 启用 TLS {#enable-tls}

启用 TLS 后，外部客户端与 Druid 集群之间的流量，以及集群内各服务之间的流量都会被加密。

### 生成密钥 {#generating-keys}
在 Druid 中启用 TLS 之前，需要先生成 KeyStore 和 truststore。当一个 Druid 进程（例如 Broker）与另一个 Druid 进程（例如 Historical）通信时，前者是后者的客户端，后者则被视为服务器。

客户端使用 trustStore，其中包含客户端所信任的证书。例如 Broker。

服务器使用 KeyStore，其中包含用于安全地标识自身的私钥和证书链。

以下示例演示如何使用 Java keytool 为服务器生成 KeyStore，然后创建 trustStore，使客户端信任该密钥：

1. 使用 Java `keytool` 命令生成 KeyStore：
```bash
keytool -keystore keystore.jks -alias druid -genkey -keyalg RSA
```
2. 导出公钥证书：
```bash
keytool -export -alias druid -keystore keystore.jks -rfc -file public.cert
```
3. 创建 trustStore：
```bash
keytool -import -file public.cert -alias druid -keystore truststore.jks
```

Druid 使用 Jetty 作为嵌入式 Web 服务器。请参阅 Jetty 文档中的[配置 SSL/TLS KeyStore
](https://www.eclipse.org/jetty/documentation/jetty-11/operations-guide/index.html#og-keystore)。

:::warning
不要在生产环境中使用自签名证书，而应依靠你现有的公钥基础设施来生成和分发受信任的密钥。
:::

### 更新 Druid 的 TLS 配置 {#update-druid-tls-configurations}
在所有节点上，为所有 Druid 服务编辑 `common.runtime.properties`，添加或更新以下 TLS 选项。完成后重启集群。

```properties
# Turn on TLS globally
druid.enableTlsPort=true

# Disable non-TLS communicatoins
druid.enablePlaintextPort=false

# For Druid processes acting as a client
# Load simple-client-sslcontext to enable client side TLS
# Add the following to extension load list
druid.extensions.loadList=[......., "simple-client-sslcontext"]

# Setup client side TLS
druid.client.https.protocol=TLSv1.2
druid.client.https.trustStoreType=jks
druid.client.https.trustStorePath=truststore.jks # replace with correct trustStore file
druid.client.https.trustStorePassword=secret123  # replace with your own password

# Setup server side TLS
druid.server.https.keyStoreType=jks
druid.server.https.keyStorePath=my-keystore.jks # replace with correct keyStore file
druid.server.https.keyStorePassword=secret123 # replace with your own password
druid.server.https.certAlias=druid
```
更多信息请参阅 [TLS 支持](tls-support.md)和 [Simple SSLContext Provider 模块](../development/extensions-core/simple-client-sslcontext.md)。

## 认证和授权 {#authentication-and-authorization}

你可以配置认证和授权来控制对 Druid API 的访问，然后按照以下各节的说明配置用户、角色和权限。请在集群中所有 Druid 服务器的 `common.runtime.properties` 文件中进行这些配置更改。

在 Druid 的运行环境中，认证器控制验证用户身份的方式。授权器借助用户角色，将已认证的用户与其有权访问的数据源关联起来。最细粒度的权限可以按数据源设置。

下图描绘了请求经过认证流程的过程：

![Druid 安全检查流程](../assets/security-model-1.png "Druid security check flow")

## 启用认证器 {#enable-an-authenticator}

要在 Druid 中认证请求，需要配置一个认证器（Authenticator）。目前有用于 HTTP Basic 认证、LDAP 和 Kerberos 的认证器扩展。

下面通过示例配置步骤介绍如何启用 Basic 认证：

1. 在 `common.runtime.properties` 中将 `druid-basic-security` 扩展添加到 `druid.extensions.loadList`。以快速入门安装为例，该属性文件位于 `conf/druid/cluster/_common`：
   ```properties
   druid.extensions.loadList=["druid-basic-security", "druid-histogram", "druid-datasketches", "druid-kafka-indexing-service"]
   ```
2. 在同一个 common.runtime.properties 文件中配置 Basic 认证器、授权器和 Escalator。Escalator 定义了 Druid 进程之间如何相互认证。

   配置示例：

   ```properties
   # Druid basic security
   druid.auth.authenticatorChain=["MyBasicMetadataAuthenticator"]
   druid.auth.authenticator.MyBasicMetadataAuthenticator.type=basic

   # Default password for 'admin' user, should be changed for production.
   druid.auth.authenticator.MyBasicMetadataAuthenticator.initialAdminPassword=password1

   # Default password for internal 'druid_system' user, should be changed for production.
   druid.auth.authenticator.MyBasicMetadataAuthenticator.initialInternalClientPassword=password2

   # Uses the metadata store for storing users.
   # You can use the authentication API to create new users and grant permissions
   druid.auth.authenticator.MyBasicMetadataAuthenticator.credentialsValidator.type=metadata

   # If true and if the request credential doesn't exist in this credentials store,
   # the request will proceed to next Authenticator in the chain.
   druid.auth.authenticator.MyBasicMetadataAuthenticator.skipOnFailure=false

   druid.auth.authenticator.MyBasicMetadataAuthenticator.authorizerName=MyBasicMetadataAuthorizer

   # Escalator
   druid.escalator.type=basic
   druid.escalator.internalClientUsername=druid_system
   druid.escalator.internalClientPassword=password2
   druid.escalator.authorizerName=MyBasicMetadataAuthorizer

   druid.auth.authorizers=["MyBasicMetadataAuthorizer"]

   druid.auth.authorizer.MyBasicMetadataAuthorizer.type=basic
   ```

3. 重启集群。

更多信息请参阅以下主题：

* [认证与授权](../operations/auth.md)：了解认证器、
Escalator 和授权器的更多信息。
* [Basic 安全](../development/extensions-core/druid-basic-security.md)：了解上述示例中所用
扩展的更多信息。
* [Kerberos](../development/extensions-core/druid-kerberos.md)：了解 Kerberos 认证。
* [用户认证和授权](security-user-auth.md)：了解权限的详细信息。
* [SQL 权限](security-user-auth.md#sql-permissions)：了解 SQL 系统表的权限。

## 启用授权器 {#enable-authorizers}

启用 Basic 认证扩展后，你可以通过 Druid Coordinator 的 `user` 端点添加用户、角色和权限。注意，不能直接为单个用户分配权限，权限必须通过角色来分配。

下图描绘了授权模型，以及用户、角色、权限和资源之间的关系。

![Druid 安全模型](../assets/security-model-2.png "Druid security model")


以下步骤演示了一个示例设置过程：

:::info
 Coordinator API 的默认端口在非 TLS 连接下为 8081，在安全连接下为 8281。
:::

1. 向 `druid-ext/basic-security/authentication/db/MyBasicMetadataAuthenticator/users/<USERNAME>` 发送 POST 请求以创建用户。
   将 `<USERNAME>` 替换为你要创建的*新*用户名。例如：
   ```bash
   curl -u admin:password1 -XPOST https://my-coordinator-ip:8281/druid-ext/basic-security/authentication/db/MyBasicMetadataAuthenticator/users/myname
   ```
:::info
 如果启用了 TLS，请相应地调整 curl 命令。例如，如果你的 Druid 服务器使用自签名证书，
可以在 curl 命令中加上 `insecure` 选项以跳过证书检查。
:::

2. 向 `druid-ext/basic-security/authentication/db/MyBasicMetadataAuthenticator/users/<USERNAME>/credentials` 发送 POST 请求，为该用户添加凭据。例如：
   ```bash
   curl -u admin:password1 -H'Content-Type: application/json' -XPOST https://my-coordinator-ip:8281/druid-ext/basic-security/authentication/db/MyBasicMetadataAuthenticator/users/myname/credentials --data-raw '{"password": "my_password"}'
   ```
3. 对于你创建的每个认证器用户，向 `druid-ext/basic-security/authorization/db/MyBasicMetadataAuthorizer/users/<USERNAME>` 发送 POST 请求，创建对应的授权器用户。例如：
   ```bash
   curl -u admin:password1 -XPOST https://my-coordinator-ip:8281/druid-ext/basic-security/authorization/db/MyBasicMetadataAuthorizer/users/myname
   ```
4. 向 `druid-ext/basic-security/authorization/db/MyBasicMetadataAuthorizer/roles/<ROLENAME>` 发送 POST 请求，创建用于控制权限的授权器角色。例如：
   ```bash
   curl -u admin:password1 -XPOST https://my-coordinator-ip:8281/druid-ext/basic-security/authorization/db/MyBasicMetadataAuthorizer/roles/myrole
   ```
5. 向 `druid-ext/basic-security/authorization/db/MyBasicMetadataAuthorizer/users/<USERNAME>/roles/<ROLENAME>` 发送 POST 请求，将角色分配给用户。例如：
   ```bash
   curl -u admin:password1 -XPOST https://my-coordinator-ip:8281/druid-ext/basic-security/authorization/db/MyBasicMetadataAuthorizer/users/myname/roles/myrole | jq
   ```

6. 最后，通过 `druid-ext/basic-security/authorization/db/MyBasicMetadataAuthorizer/roles/<ROLENAME>/permissions` 为角色附加权限，以控制它们与 Druid 交互的方式。例如：
   ```bash
   curl -u admin:password1 -H'Content-Type: application/json' -XPOST --data-binary @perms.json https://my-coordinator-ip:8281/druid-ext/basic-security/authorization/db/MyBasicMetadataAuthorizer/roles/myrole/permissions
   ```
   `perms.json` 的内容应采用以下格式：
   ```json
   [
      {
        "resource": {
          "type": "DATASOURCE",
          "name": "<PATTERN>"
        },
        "action": "READ"
      },
      {
        "resource": {
          "type": "STATE",
          "name": "STATE"
        },
        "action": "READ"
      }
   ]
   ```
:::info
 注意：Druid 将资源名称视为正则表达式（regex）。你可以使用具体的数据源名称，也可以使用正则表达式一次为多个数据源授予权限。
:::


## 配置 LDAP 认证器 {#configuring-an-ldap-authenticator}

除了使用 Basic 元数据认证器之外，你还可以使用 LDAP 来认证用户。有关为 Druid 配置 LDAP 和 LDAPS 的信息，请参阅[配置 LDAP 认证](./auth-ldap.md)。

## Druid 安全信任模型 {#druid-security-trust-model}
在 Druid 的信任模型中，用户可以拥有不同的授权级别：
- 拥有资源写权限的用户可以执行 Druid 进程能执行的任何操作。
- 已认证的只读用户可以对其有权限的资源执行查询。
- 没有任何权限的已认证用户可以执行不需要访问资源的查询。

此外，Druid 遵循以下原则运行：

从最内层开始：
1. Druid 进程对本地文件的访问权限，与运行该进程的指定系统用户被授予的权限相同。
2. Druid 摄取系统可以创建新进程来执行任务。这些任务继承其父进程的用户。这意味着，任何有权提交摄取任务的用户，都可以利用摄取任务的权限读写 Druid 进程能够访问的任何本地文件或外部资源。

:::info
 注意：只将 `DATASOURCE WRITE` 授予可信用户，因为他们可以以 Druid 进程的身份执行操作。
:::

在集群内部：
1. Druid 假定自己运行在一个隔离且受保护的网络中，网络内任何可访问的 IP 都不受攻击者控制。部署 Druid 时，请注意设置防火墙和其他安全措施，以保护入站和出站连接。
Druid 假定集群内部的网络流量（包括 API 调用和数据传输）是加密的。默认的加密实现使用 TLS。
2. Druid 假定元数据存储和 ZooKeeper 节点等辅助服务不受攻击者控制。

集群到深度存储：
1. Druid 不对深度存储的安全性做任何假定，而是遵循该存储系统原生的安全策略与深度存储进行认证和授权。
2. Druid 不对深度存储中的文件进行加密，而是依赖存储系统原生的加密能力，以确保与所有存储类型的加密方案兼容。

集群到客户端：
1. Druid 根据配置的认证器对客户端进行认证。
2. Druid 只有在授权器授予权限后才会执行操作。默认配置为 `allowAll authorizer`。

## 报告安全问题 {#reporting-security-issues}

Apache Druid 团队非常重视安全问题。如果你在 Druid 中发现了潜在的安全问题，例如绕过上述安全机制的方法，请将问题报告至 [security@apache.org](mailto:security@apache.org)。这是一个私有邮件列表。请针对每个漏洞单独发送一封纯文本邮件。

### 漏洞处理 {#vulnerability-handling}

以下列表概括了漏洞处理流程：

* 报告者私下向 [security@apache.org](mailto:security@apache.org) 报告漏洞
* 报告者收到回复，告知 Druid 团队已收到报告并将调查该问题。
* Druid 项目安全团队与报告者私下合作，解决该漏洞。
* Druid 团队为受该漏洞影响的软件包发布新版本，以提供修复。
* Druid 团队公开宣布该漏洞，并说明如何应用修复。

Committer 应阅读[该流程更详细的说明](https://www.apache.org/security/committers.html)。安全漏洞的报告者也可能会觉得它很有用。
