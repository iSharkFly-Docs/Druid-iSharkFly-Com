---
title: "简单 SSLContext 提供者模块"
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

# 简单 SSLContext 提供者模块

这个 Apache&circledR; Druid 模块包含一个简单的 [SSLContext](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/javax/net/ssl/SSLContext.html) 实现，它会被注入，供 Druid 进程内部相互通信所使用的 HttpClient 使用。要进一步了解 Java 的 SSL 支持，请参阅[这份](https://docs.oracle.com/en/java/javase/17/security/java-secure-socket-extension-jsse-reference-guide.html)指南。


|属性|描述|默认值|是否必需|
|--------|-----------|-------|--------|
|`druid.client.https.protocol`|要使用的 SSL 协议。|`TLSv1.2`|否|
|`druid.client.https.trustStoreType`|存储受信任根证书的密钥库类型。|`java.security.KeyStore.getDefaultType()`|否|
|`druid.client.https.trustStorePath`|存储受信任根证书的 TLS/SSL 密钥库的文件路径或 URL。|无|是|
|`druid.client.https.trustStoreAlgorithm`|TrustManager 用于验证证书链的算法|`javax.net.ssl.TrustManagerFactory.getDefaultAlgorithm()`|否|
|`druid.client.https.trustStorePassword`|信任库的[密码提供者](../../operations/password-provider.md)或字符串密码。|无|是|

以下表格包含用于支持客户端证书认证的可选参数：

|属性|描述|默认值|是否必需|
|--------|-----------|-------|--------|
|`druid.client.https.keyStorePath`|包含客户端证书的 TLS/SSL 密钥库的文件路径或 URL，Druid 在与其他 Druid 服务通信时使用该证书。如果此项为空，则本表中的其他属性都会被忽略。|无|是|
|`druid.client.https.keyStoreType`|密钥库的类型。|无|是|
|`druid.client.https.certAlias`|密钥库中 TLS 客户端证书的别名。|无|是|
|`druid.client.https.keyStorePassword`|密钥库的[密码提供者](../../operations/password-provider.md)或字符串密码。|无|否|
|`druid.client.https.keyManagerFactoryAlgorithm`|用于创建 KeyManager 的算法，更多详情见[这里](https://docs.oracle.com/javase/7/docs/technotes/guides/security/jsse/JSSERefGuide.html#KeyManager)。|`javax.net.ssl.KeyManagerFactory.getDefaultAlgorithm()`|否|
|`druid.client.https.keyManagerPassword`|KeyManager 的[密码提供者](../../operations/password-provider.md)或字符串密码。|无|否|
|`druid.client.https.validateHostnames`|校验服务器的主机名。除非你使用了[自定义 TLS 证书检查](../../operations/tls-support.md)，并且确定不需要标准的主机名校验，否则不应禁用此项。|true|否|

[这份文档](https://docs.oracle.com/en/java/javase/17/docs/specs/security/standard-names.html)列出了上述配置以及 Java 实现提供的其他配置所有可能的取值。
