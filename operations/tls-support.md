---
title: "TLS 支持"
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

# TLS 支持

## 通用配置 {#general-configuration}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.enablePlaintextPort`|启用/禁用 HTTP 连接器。|`true`|
|`druid.enableTlsPort`|启用/禁用 HTTPS 连接器。|`false`|

虽然不推荐，但可以同时启用 HTTP 和 HTTPS 连接器。各自的端口可以在每个进程上通过 `druid.plaintextPort`
和 `druid.tlsPort` 属性进行配置。这些端口的有效值和默认值，请参阅各个进程的 `Configuration` 部分。

## Jetty 服务器配置 {#jetty-server-configuration}

Apache&circledR; Druid 使用 Jetty 作为内嵌的 Web 服务器。

要熟悉 TLS/SSL 以及密钥和证书等相关概念，
请阅读 Jetty 文档中的 [Configuring Secure Protocols](https://www.eclipse.org/jetty/documentation/jetty-12/operations-guide/index.html#og-protocols-ssl)。
要更深入地了解 Java 中 TLS/SSL 支持的总体情况，请参阅 [Java Secure Socket Extension (JSSE) Reference Guide](https://docs.oracle.com/en/java/javase/17/security/java-secure-socket-extension-jsse-reference-guide.html)。
[Class SslContextFactory](https://javadoc.jetty.org/jetty-12/org/eclipse/jetty/util/ssl/SslContextFactory.html)
参考文档有助于理解下面列出的 TLS/SSL 配置。最后，[Java Cryptography Architecture
Standard Algorithm Name Documentation for JDK 17](https://docs.oracle.com/en/java/javase/17/docs/specs/security/standard-names.html) 列出了下面这些配置的所有可能取值，
以及 Java 实现提供的其他取值。

|属性|描述|默认值|是否必需|
|--------|-----------|-------|--------|
|`druid.server.https.keyStorePath`|TLS/SSL keystore 的文件路径或 URL。|无|是|
|`druid.server.https.keyStoreType`|keystore 的类型。|无|是|
|`druid.server.https.certAlias`|连接器所用 TLS/SSL 证书的别名。|无|是|
|`druid.server.https.keyStorePassword`|keystore 的 [Password Provider](../operations/password-provider.md) 或字符串密码。|无|是|
|`druid.server.https.reloadSslContext`|Druid 服务器是否检测 keystore 文件的变化并重新加载。|false|否|
|`druid.server.https.reloadSslContextSeconds`|Druid 服务器扫描 keystore 文件变化的频率。|60|是|
|`druid.server.https.forceApplyConfig`|即使已经绑定了现有的 `SslContextFactory.Server` 实例，是否仍应用 TLS 服务器配置。|false|否|

下表列出了与客户端证书认证相关的配置项。

|属性|描述|默认值|是否必需|
|--------|-----------|-------|--------|
|`druid.server.https.requireClientCertificate`|如果设置为 true，客户端必须提供 TLS 证书以表明身份，否则连接会失败。|false|否|
|`druid.server.https.requestClientCertificate`|如果设置为 true，客户端可以选择提供 TLS 证书以表明身份。即使未提供 TLS 证书，连接也不会失败。如果 `requireClientCertificate` 设置为 true，则忽略此属性。如果 `requireClientCertificate` 和 `requestClientCertificate` 均为 false，则忽略本表中其余的配置项。|false|否|
|`druid.server.https.trustStoreType`|truststore 的类型，其中包含用于验证客户端证书的证书。如果 `requireClientCertificate` 和 `requestClientCertificate` 均为 false，则不需要设置。|`java.security.KeyStore.getDefaultType()`|否|
|`druid.server.https.trustStorePath`|truststore 的文件路径或 URL，其中包含用于验证客户端证书的证书。如果 `requireClientCertificate` 和 `requestClientCertificate` 均为 false，则不需要设置。|无|仅当 `requireClientCertificate` 为 true 时必需|
|`druid.server.https.trustStoreAlgorithm`|TrustManager 用于验证客户端证书链的算法。如果 `requireClientCertificate` 和 `requestClientCertificate` 均为 false，则不需要设置。|`javax.net.ssl.TrustManagerFactory.getDefaultAlgorithm()`|否|
|`druid.server.https.trustStorePassword`|truststore 的 [password provider](../operations/password-provider.md) 或字符串密码。如果 `requireClientCertificate` 和 `requestClientCertificate` 均为 false，则不需要设置。|无|否|
|`druid.server.https.validateHostnames`|如果设置为 true，则检查客户端的主机名是否与客户端证书中的 CN/subjectAltNames 匹配。如果 `requireClientCertificate` 和 `requestClientCertificate` 均为 false，则不使用此属性。|true|否|
|`druid.server.https.crlPath`|指定一个包含静态[证书吊销列表](https://en.wikipedia.org/wiki/Certificate_revocation_list)（CRL）的文件路径，用于检查客户端证书是否已被吊销。如果 `requireClientCertificate` 和 `requestClientCertificate` 均为 false，则不使用此属性。|null|否|

下表列出了非必需的高级配置项，请谨慎使用。

|属性|描述|默认值|是否必需|
|--------|-----------|-------|--------|
|`druid.server.https.keyManagerFactoryAlgorithm`|创建 KeyManager 时使用的算法，详情请参阅[这里](https://docs.oracle.com/javase/7/docs/technotes/guides/security/jsse/JSSERefGuide.html#KeyManager)。|`javax.net.ssl.KeyManagerFactory.getDefaultAlgorithm()`|否|
|`druid.server.https.keyManagerPassword`|KeyManager 的 [Password Provider](../operations/password-provider.md) 或字符串密码。|无|否|
|`druid.server.https.includeCipherSuites`|要包含的密码套件名称列表。可以使用精确的密码套件名称，也可以使用正则表达式。|Jetty 默认的包含密码套件列表|否|
|`druid.server.https.excludeCipherSuites`|要排除的密码套件名称列表。可以使用精确的密码套件名称，也可以使用正则表达式。|Jetty 默认的排除密码套件列表|否|
|`druid.server.https.includeProtocols`|要包含的协议的精确名称列表。|Jetty 默认的包含协议列表|否|
|`druid.server.https.excludeProtocols`|要排除的协议的精确名称列表。|Jetty 默认的排除协议列表|否|

## 基于 TLS 的内部通信 {#internal-communication-over-tls}

只要条件允许，Druid 进程之间都会使用 HTTPS 进行通信。要启用这种通信，需要为 Druid 的 HttpClient
配置一个合适的 [SSLContext](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/javax/net/ssl/SSLContext.html)，使其
能够验证服务器证书，否则通信会失败。

由于配置 SSLContext 的方式有很多种，默认情况下，Druid 在创建 HttpClient 时会查找 SSLContext 的 Guice 绑定实例。
可以编写一个提供 SSLContext 实例的 [Druid 扩展](../configuration/extensions.md)来实现该绑定。
Druid 自带了一个简单的扩展，见[这里](../development/extensions-core/simple-client-sslcontext.md)，
它足以应对大多数简单场景；关于如何引入扩展，请参阅[此处](../configuration/extensions.md#loading-extensions)。
如果该扩展不能满足需求，请参考该扩展的[实现](https://github.com/apache/druid/tree/master/extensions-core/simple-client-sslcontext)
来创建你自己的扩展。

当 Druid Coordinator/Overlord 同时启用了 HTTP 和 HTTPS，并且客户端向非 leader 进程发送请求时，客户端总是会被重定向到 leader 进程的 HTTPS 端点。
因此，应先升级客户端，使其能够处理到 HTTPS 的重定向；然后升级 Druid Overlord/Coordinator，并将其配置为同时运行 HTTP 和 HTTPS 端口；接着修改客户端配置，使其通过 HTTPS 端点访问 Druid Coordinator/Overlord；最后禁用 Druid Coordinator/Overlord 上的 HTTP 端口。

## 自定义证书检查 {#custom-certificate-checks}

Druid 支持自定义证书检查扩展。需要实现的方法详见 `org.apache.druid.server.security.TLSCertificateChecker` 接口。

要使用自定义 TLS 证书检查器，请指定以下属性：

|属性|描述|默认值|是否必需|
|--------|-----------|-------|--------|
|`druid.tls.certificateChecker`|自定义 TLS 证书检查器的类型名称，由扩展提供。应指定的类型名称请参阅相应扩展的文档。|"default"|否|

默认检查器会委托给标准的 trust manager，不执行任何额外的操作或检查。

如果使用非默认的证书检查器，所需的其他配置属性请参阅相应扩展的文档。
