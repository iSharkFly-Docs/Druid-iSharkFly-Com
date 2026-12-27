---
title: "Kerberos"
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

# Kerberos

这是一个 Apache&circledR; Druid 扩展，用于为 Druid 进程启用基于 Kerberos 的认证。
该扩展添加了一个认证器，用于通过简单且受保护的 GSSAPI 协商机制 [SPNEGO](https://en.wikipedia.org/wiki/SPNEGO) 保护 HTTP 端点。
请确保在扩展加载列表中[加载](../../configuration/extensions.md#loading-extensions) `druid-kerberos`。


## 配置 {#configuration}

### 创建认证器 {#creating-an-authenticator}
```
druid.auth.authenticatorChain=["MyKerberosAuthenticator"]

druid.auth.authenticator.MyKerberosAuthenticator.type=kerberos
```

要使用 Kerberos 认证器，请在 authenticatorChain 中添加一个类型为 `kerberos` 的认证器。上例中认证器的名称为 "MyKerberosAuthenticator"。

已命名认证器的配置通过如下形式的属性进行设置：

```
druid.auth.authenticator.<authenticatorName>.<authenticatorProperty>
```

本文档其余部分的配置示例将使用 "kerberos" 作为被配置的认证器名称。

### 属性 {#properties}
|属性|可选值|描述|默认值|是否必需|
|--------|---------------|-----------|-----|--|
|`druid.auth.authenticator.kerberos.serverPrincipal`|`HTTP/_HOST@EXAMPLE.COM`| Druid 进程使用的 SPNEGO 服务主体|空|是|
|`druid.auth.authenticator.kerberos.serverKeytab`|`/etc/security/keytabs/spnego.service.keytab`|Druid 进程使用的 SPNEGO 服务 keytab|空|是|
|`druid.auth.authenticator.kerberos.authToLocal`|`RULE:[1:$1@$0](druid@EXAMPLE.COM)s/.*/druid DEFAULT`|用于设置将主体名映射为本地用户名的通用规则。当待转换的主体名没有显式映射时，将使用该规则。|DEFAULT|否|
|`druid.auth.authenticator.kerberos.cookieSignatureSecret`|`secretString`| 用于对认证 Cookie 进行签名的密钥|空|是|
|`druid.auth.authenticator.kerberos.authorizerName`|取决于可用的授权器|请求应转发到的授权器|空|是|

需要说明的是，Druid 进程所使用的 SPNEGO 主体必须以 HTTP 开头（这是 [RFC-4559](https://tools.ietf.org/html/rfc4559) 的规定），并且格式必须为 "HTTP/_HOST@REALM"。
特殊字符串 _HOST 会自动替换为配置项 `druid.host` 的值。

### `druid.auth.authenticator.kerberos.excludedPaths` {#druid-auth-authenticator-kerberos-excludedpaths}

在较早的版本中，Kerberos 认证器有一个 `excludedPaths` 属性，允许用户指定一组跳过认证检查的路径。该属性已从 Kerberos 认证器中移除，因为路径排除功能现在通过设置 `druid.auth.unsecuredPaths` 在所有认证器/授权器中统一处理，详见[认证主文档](../../operations/auth.md)。

### Auth to Local 语法 {#auth-to-local-syntax}
`druid.auth.authenticator.kerberos.authToLocal` 允许你设置将主体名映射为本地用户名的通用规则。
映射规则的语法为 `RULE:\[n:string](regexp)s/pattern/replacement/g`。整数 n 表示目标主体应包含的组件数量。如果匹配，则由 string 构造一个字符串，将主体的 realm 替换为 $0，将主体的第 n 个组件替换为 $n。例如，如果主体为 druid/admin，则 `\[2:$2$1suffix]` 会生成字符串 `admindruidsuffix`。
如果该字符串与 regexp 匹配，则会对字符串执行 s//\[g] 替换命令。可选的 g 表示替换在整个字符串范围内进行全局替换，而不是只替换第一个匹配项。
如有需要，可以用换行符连接多条规则，并作为一个字符串指定。

### 为大型 SPNEGO negotiate 头增大 HTTP 头大小 {#increasing-http-header-size-for-large-spnego-negotiate-header}
在 Active Directory 环境中，Authorization 头中的 SPNEGO 令牌包含 PAC（特权访问证书）信息，其中包括用户的所有安全组。在某些情况下，如果用户属于许多安全组，头的大小可能会超出 Druid 默认的处理能力。
此时，可以通过设置 `druid.server.http.maxRequestHeaderSize`（默认 8KiB）和 `druid.router.http.maxRequestBufferSize`（默认 8KiB）来增大 Druid 可处理的最大请求头大小。

## 配置 Kerberos 提升权限客户端 {#configuring-kerberos-escalated-client}

Druid 内部进程之间使用提升权限的 HTTP 客户端进行通信。可以通过以下属性配置支持 Kerberos 的提升权限 HTTP 客户端：


|属性|示例值|描述|默认值|是否必需|
|--------|---------------|-----------|-------|--------|
|`druid.escalator.type`|`kerberos`| 内部进程通信所使用的提升权限客户端类型。|不适用|是|
|`druid.escalator.internalClientPrincipal`|`druid@EXAMPLE.COM`| 用于内部进程通信的主体用户名|不适用|是|
|`druid.escalator.internalClientKeytab`|`/etc/security/keytabs/druid.keytab`|用于内部进程通信的 keytab 文件路径|不适用|是|
|`druid.escalator.authorizerName`|`MyBasicAuthorizer`|请求应转发到的授权器。|不适用|是|

## 在启用 Kerberos 安全时访问 Druid HTTP 端点 {#accessing-druid-http-end-points-when-kerberos-security-is-enabled}
1. 若要通过 curl 访问 Druid HTTP 端点，用户需要先使用 `kinit` 命令登录，方法如下：

    ```
    kinit -k -t &lt;path_to_keytab_file&gt; user@REALM.COM
    ```

2. 登录成功后，使用 `klist` 命令确认登录已生效
3. 现在可以使用 curl 命令访问 Druid HTTP 端点，方法如下：

    ```
    curl --negotiate -u:anyUser -b ~/cookies.txt -c ~/cookies.txt -X POST -H'Content-Type: application/json' &lt;HTTP_END_POINT&gt;
    ```

    例如，要从文件 `query.json` 向 Druid Broker 发送查询，请使用以下命令：

    ```
    curl --negotiate -u:anyUser -b ~/cookies.txt -c ~/cookies.txt -X POST -H'Content-Type: application/json'  http://broker-host:port/druid/v2/?pretty -d @query.json
    ```
    注意：以上命令首次会通过 SPNEGO negotiate 机制对用户进行认证，并将认证 Cookie 存储在文件中。后续请求将使用该 Cookie 进行认证。

## 从 Web 浏览器访问 Coordinator 或 Overlord 控制台 {#accessing-coordinator-or-overlord-console-from-web-browser}
若要从浏览器访问 Coordinator/Overlord 控制台，需要按如下方式为浏览器配置 SPNEGO 认证：

1. Safari - 无需任何配置。
2. Firefox - 打开 Firefox 并按以下步骤操作：
    1. 进入 `about:config`，搜索 `network.negotiate-auth.trusted-uris`。
    2. 双击并添加以下值：`"http://druid-coordinator-hostname:ui-port"` 和 `"http://druid-overlord-hostname:port"`
3. Google Chrome - 在命令行中运行以下命令：
    1. `google-chrome --auth-server-whitelist="druid-coordinator-hostname" --auth-negotiate-delegate-whitelist="druid-coordinator-hostname"`
    2. `google-chrome --auth-server-whitelist="druid-overlord-hostname" --auth-negotiate-delegate-whitelist="druid-overlord-hostname"`
4. Internet Explorer -
    1. 将 `"druid-coordinator-hostname"` 和 `"druid-overlord-hostname"` 添加到受信任的网站中。
    2. 允许 UI 网站进行协商。

## 以编程方式发送查询 {#sending-queries-programmatically}
许多 HTTP 客户端库（例如 Apache Commons [HttpComponents](https://hc.apache.org/)）已经支持执行 SPNEGO 认证。你可以使用任何可用的 HTTP 客户端库与 Druid 集群通信。
