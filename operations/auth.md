---
title: "认证与授权"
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

# 认证与授权

本文介绍与具体扩展无关的 Apache&circledR; Druid 认证和授权配置。

|属性|类型|描述|默认值|是否必需|
|--------|-----------|--------|--------|--------|
|`druid.auth.authenticatorChain`|JSON 字符串列表|认证器（Authenticator）类型名称的列表|["allowAll"]|否|
|`druid.escalator.type`|String|Druid 内部通信所使用的 Escalator 类型。该 Escalator 使用的认证方案必须被 `druid.auth.authenticatorChain` 中的某个认证器支持。|"noop"|否|
|`druid.auth.authorizers`|JSON 字符串列表|授权器（Authorizer）类型名称的列表 |["allowAll"]|否|
|`druid.auth.unsecuredPaths`| 字符串列表|不执行安全检查的路径列表。对这些路径的所有请求都会被放行。|[]|否|
|`druid.auth.allowUnauthenticatedHttpOptions`|Boolean|如果为 true，则允许未经认证的用户发送 HTTP OPTIONS 请求。这主要用于支持 CORS 预检请求；Druid 本身不直接支持 CORS，但可以通过第三方扩展启用。<br /><br />注意，你必须将 "OPTIONS" 添加到 `druid.server.http.allowedHttpMethods` 中。<br /><br />另请注意，对 OPTIONS 请求关闭认证检查后，未经认证的用户可以判断哪些 Druid 端点是有效的（通过检查 OPTIONS 请求返回的是 200 还是 404）。启用此选项会向未经认证的用户泄露服务器配置信息，包括已加载了哪些扩展。|false|否|

## 启用认证/授权LoadingLookupTest {#enabling-authentication-authorizationloadinglookuptest}

## 认证器链 {#authenticator-chain}
认证决策由一条由认证器实例组成的链来处理。请求会按照 `druid.auth.authenticatorChain` 中定义的顺序依次经过各个认证器的检查。

认证器的实现由扩展提供。

例如，下面的认证器链定义分别启用了来自 `druid-kerberos` 和 `druid-basic-security` 核心扩展的 Kerberos 认证器和 HTTP Basic 认证器：

```
druid.auth.authenticatorChain=["kerberos", "basic"]
```

请求会依次经过链中的所有认证器，直到某个认证器成功认证该请求或返回 HTTP 错误响应为止。在首次认证成功之后，或者请求因错误响应而终止之后，链中后面的认证器都会被跳过。

如果链中没有任何认证器成功认证请求或返回 HTTP 错误响应，则在链的末尾返回 HTTP 错误响应。

Druid 内置了两个认证器，其中一个用于默认的非安全配置。

### AllowAll 认证器 {#allowall-authenticator}

这个内置认证器会认证所有请求，并始终将请求交给名为 `allowAll` 的授权器。它只用于默认的非安全配置，不应用于其他用途。

```properties
druid.auth.authorizer.allowAll.type=allowAll
```

### Anonymous 认证器 {#anonymous-authenticator}

这个内置认证器会认证所有请求，并将请求交给用户在配置中指定的授权器。它用于提供一个默认的访问级别，因此
Anonymous 认证器应添加在认证器链的末尾。到达链末尾 Anonymous 认证器的请求是成功还是失败，取决于与该认证器关联的授权器是如何配置的。

|属性|描述|默认值|是否必需|
|--------|-----------|-------|--------|
|`druid.auth.authenticator.<authenticatorName>.authorizerName`|请求要交给的授权器。|N/A|是|
|`druid.auth.authenticator.<authenticatorName>.identity`|请求者的身份。|defaultUser|否|

要使用 Anonymous 认证器，请在 authenticatorChain 中添加一个类型为 `anonymous` 的认证器。

例如，下面的配置在使用 `druid-basic-security` 扩展的同时启用了 Anonymous 认证器：

```
druid.auth.authenticatorChain=["basic", "anonymous"]

druid.auth.authenticator.anonymous.type=anonymous
druid.auth.authenticator.anonymous.identity=defaultUser
druid.auth.authenticator.anonymous.authorizerName=myBasicAuthorizer

# ... usual configs for basic authentication would go here ...
```

### 可信域认证器 {#trusted-domain-authenticator}

这个内置的可信域（Trusted Domain）认证器会认证来自所配置可信域的请求，并将请求交给用户在配置中指定的授权器。它用于提供一个默认的信任级别，允许同一域内的主机进行访问。 

|属性|描述|默认值|是否必需|
|--------|-----------|-------|--------|
|`druid.auth.authenticator.<authenticatorName>.name`|认证器名称。|N/A|是|
|`druid.auth.authenticator.<authenticatorName>.domain`|需要对其请求进行认证的可信域。如果只允许来自某个特定主机的连接通过认证，则需要指定该主机的完全限定主机名。|N/A|是|
|`druid.auth.authenticator.<authenticatorName>.useForwardedHeaders`|连接 Druid 的客户端可能会经过多层代理。有些代理会先把自己的 IP 地址追加到 'X-Forwarded-For' 请求头中，再把请求转发给下一个代理；有些代理还会代表客户端发起连接。如果此配置设为 true 且存在 'X-Forwarded-For' 请求头，可信域认证器将使用 X-Forwarded-For 请求头中最左侧的主机名。注意：HTTP 请求中的 X-Forwarded-For 请求头可以被伪造，请谨慎启用。|false|否|
|`druid.auth.authenticator.<authenticatorName>.authorizerName`|请求要交给的授权器。|N/A|是|
|`druid.auth.authenticator.<authenticatorName>.identity`|请求者的身份。|defaultUser|否|

要使用可信域认证器，请在 authenticatorChain 中添加一个类型为 `trustedDomain` 的认证器。

例如，下面的配置启用了可信域认证器：

```
druid.auth.authenticatorChain=["trustedDomain"]

druid.auth.authenticator.trustedDomain.type=trustedDomain
druid.auth.authenticator.trustedDomain.domain=trustedhost.mycompany.com
druid.auth.authenticator.trustedDomain.identity=defaultUser
druid.auth.authenticator.trustedDomain.authorizerName=myBasicAuthorizer
druid.auth.authenticator.trustedDomain.name=myTrustedAutenticator
# ... usual configs for druid would go here ...
```


## Escalator {#escalator}
`druid.escalator.type` 属性决定了 Druid 集群内部通信（例如 Broker 进程为处理查询而与 Historical 进程通信时）应使用哪种认证方案。

为该属性选择的 Escalator 所使用的认证方案，必须被 `druid.auth.authenticatorChain` 中的某个认证器支持。如果认证器扩展的实现者希望在 Druid 内部通信中使用某种特定的认证方案，还必须提供相应的 Escalator 实现。

### Noop escalator {#noop-escalator}

这是内置的默认 Escalator，只应与默认的 AllowAll 认证器和授权器一起使用。

## 授权器 {#authorizers}
授权决策由授权器处理。`druid.auth.authorizers` 属性决定启用哪些授权器实现。

Druid 内置了两个授权器："default" 和 "noop"。其他实现由扩展提供。

例如，下面的授权器定义启用了 `druid-basic-security` 中的 "basic" 实现：

```
druid.auth.authorizers=["basic"]
```


对于任意一个请求，只会由一个授权器进行授权。

Druid 内置了一个授权器：

### AllowAll 授权器 {#allowall-authorizer}

类型名称为 "allowAll" 的授权器会接受所有请求。

## 默认的非安全配置 {#default-unsecured-configuration}

当 `druid.auth.authenticatorChain` 为空或未指定时，Druid 会创建一条认证器链，其中只包含一个名为 "allowAll" 的 AllowAll 认证器。

当 `druid.auth.authorizers` 为空或未指定时，Druid 会创建一个名为 "allowAll" 的 AllowAll 授权器。

`druid.escalator.type` 的默认值为 "noop"，以与默认的非安全认证器/授权器配置相匹配。

## 认证器到授权器的路由 {#authenticator-to-authorizer-routing}

当认证器成功认证一个请求后，必须为该请求附加一个 AuthenticationResult，其中包含请求者的身份信息，以及应对该已认证请求进行授权的授权器名称。

认证器的实现应提供某种配置方式，让用户可以选择该认证器将请求路由到哪个（或哪些）授权器。

## 内部系统用户 {#internal-system-user}

Druid 进程之间的内部请求（非用户发起的通信）需要附带认证凭据。

这些请求应以“内部系统用户”的身份运行。该身份代表 Druid 集群本身，拥有完全的访问权限。

内部系统用户的具体定义方式由扩展实现自行决定。

### 授权器对内部系统用户的处理 {#authorizer-internal-system-user-handling}

授权器的实现必须能够识别“内部系统用户”的身份并为其授权，赋予其完全的访问权限。

### 认证器和 Escalator 对内部系统用户的处理 {#authenticator-and-escalator-internal-system-user-handling}

如果认证器的实现需要支持 Druid 内部通信，则必须能够识别由相应 Escalator 实现提供的“内部系统用户”凭据。

Escalator 必须实现以下三个与内部系统用户相关的方法：

```java
  public HttpClient createEscalatedClient(HttpClient baseClient);

  public org.eclipse.jetty.client.HttpClient createEscalatedJettyClient(org.eclipse.jetty.client.HttpClient baseClient);

  public AuthenticationResult createEscalatedAuthenticationResult();
```

`createEscalatedClient` 返回一个经过包装的 HttpClient，它会将“内部系统用户”的凭据附加到请求上。

`createEscalatedJettyClient` 与 `createEscalatedClient` 类似，区别在于它作用于 Jetty HttpClient。

`createEscalatedAuthenticationResult` 返回一个包含“内部系统用户”身份的 AuthenticationResult。

## 保留名称配置属性 {#reserved-name-configuration-property}

扩展实现者请注意，以下配置属性被保留用于认证器和授权器的名称：

```
druid.auth.authenticator.<authenticator-name>.name=<authenticator-name>
druid.auth.authorizer.<authorizer-name>.name=<authorizer-name>

```

这些属性以 @JsonProperty 参数的形式将认证器和授权器的名称提供给实现，在配置了多个同类型的认证器或授权器时可能会很有用。
