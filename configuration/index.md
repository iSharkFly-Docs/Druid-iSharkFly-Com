---
title: "配置参考"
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

# 配置参考

本页记录了每种 Druid 服务类型的全部配置属性。

## 推荐的配置文件组织方式 {#recommended-configuration-file-organization}

Druid 配置文件的推荐组织方式可以参考 Druid 发行包根目录下的 `conf` 目录，如下所示：

```sh
$ ls -R conf
druid

conf/druid:
_common       broker        coordinator   historical    middleManager overlord

conf/druid/_common:
common.runtime.properties log4j2.xml

conf/druid/broker:
jvm.config         runtime.properties

conf/druid/coordinator:
jvm.config         runtime.properties

conf/druid/historical:
jvm.config         runtime.properties

conf/druid/middleManager:
jvm.config         runtime.properties

conf/druid/overlord:
jvm.config         runtime.properties
```

每个目录都包含一个 `runtime.properties` 文件，其中是对应 Druid 服务的配置属性，例如 `historical`。

`jvm.config` 文件包含每个服务的 JVM 参数，例如堆大小设置。

所有服务共用的属性放在 `_common/common.runtime.properties` 中。

## 配置插值 {#configuration-interpolation}

配置值可以从系统属性、环境变量或本地文件中插值获取。以下是一个示例：

```properties
druid.metadata.storage.type=${env:METADATA_STORAGE_TYPE}
druid.processing.tmpDir=${sys:java.io.tmpdir}
druid.segmentCache.locations=${file:UTF-8:/config/segment-cache-def.json}
```

插值是递归的，因此你也可以这样写：

```properties
druid.segmentCache.locations=${file:UTF-8:${env:SEGMENT_DEF_LOCATION}}
```

如果未设置某个属性，启动时会抛出异常，但如果需要，可以提供默认值。对于文件插值，设置默认值不起作用，因为如果文件不存在，仍会抛出异常。

```properties
druid.metadata.storage.type=${env:METADATA_STORAGE_TYPE:-mysql}
druid.processing.tmpDir=${sys:java.io.tmpdir:-/tmp}
```

如果你需要设置一个被 `${...}` 包裹的变量，但不希望它被插值，可以通过再加一个 `$` 进行转义。例如：

```properties
config.name=$${value}
```

## 常用配置 {#common-configurations}

本节下的属性是集群中所有 Druid 服务都应共用的常用配置。

### JVM 配置最佳实践 {#jvm-configuration-best-practices}

我们在所有服务上都设置了以下四个 JVM 参数：

* `-Duser.timezone=UTC`：将 JVM 的默认时区设置为 UTC。我们始终设置该参数，并且不在其他默认时区下进行测试，因此本地时区可能可以正常工作，但也可能暴露出奇怪而有趣的 bug。如需以非 UTC 时区发起查询，请参阅[查询粒度](../querying/granularities.md#period-granularities)
* `-Dfile.encoding=UTF-8`：与时区类似，我们的测试均假定使用 UTF-8。本地编码可能可以正常工作，但也可能导致奇怪而有趣的 bug。
* `-Djava.io.tmpdir=<a path>`：Druid 的多个部分会使用临时文件与文件系统交互。这些文件可能会变得很大。这意味着临时目录 `/tmp` 较小的系统可能会给 Druid 带来问题。因此，请将 JVM 临时目录设置为空间充足的位置。

     在配置 JVM 临时目录时，还请考虑以下事项：
  * 临时目录不应是易失性的 tmpfs。
  * 该目录还应具备良好的读写速度。
  * 避免使用 NFS 挂载。
* `-Djava.util.logging.manager=org.apache.logging.log4j.jul.LogManager`：使 log4j2 能够处理使用标准 Java 日志的非 log4j2 组件（例如 Jetty）的日志。

### 扩展 {#extensions}

Druid 的许多外部依赖都可以作为模块插入。可以通过以下配置提供扩展：

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.extensions.directory`|扩展的根目录，用户可以在此放置与扩展相关的文件。Druid 将加载存储在此目录下的扩展。|`extensions`（相对于 Druid 工作目录的相对路径）|
|`druid.extensions.loadList`|Druid 从扩展目录中加载的扩展的 JSON 数组。如果未指定，其值为 `null`，Druid 将加载 `druid.extensions.directory` 下的所有扩展。如果其值为空列表 `[]`，则不加载任何扩展。也允许指定未存储在通用扩展目录中的其他自定义扩展的绝对路径。|null|
|`druid.extensions.searchCurrentClassloader`|布尔标志，用于决定 Druid 是否搜索主类加载器以查找扩展。默认为 true，但如果你有理由不自动添加类路径上的所有模块，可以将其关闭。|true|
|`druid.extensions.useExtensionClassloaderFirst`|布尔标志，用于决定 Druid 扩展是否优先从其自身 jar 中加载类，而不是从 Druid 捆绑的 jar 中加载。如果为 false，扩展必须与 Druid 捆绑的任何 jar 提供的类兼容。如果为 true，扩展可以依赖冲突的版本。|false|

### 模块 {#modules}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.modules.excludeList`|不应被加载的模块类的规范类名（例如 `"org.apache.druid.somepackage.SomeModule"`）的 JSON 数组。即使这些模块位于 `druid.extensions.loadList` 指定的扩展中，或位于某个 Druid 服务类型指定加载的核心模块列表中，也不会被加载。当某个有用的扩展包含一个模块，而该模块的某些依赖无法满足，因此不应在某些 Druid 服务类型上加载时，此配置很有用。|[]|

### ZooKeeper {#zookeeper}

我们建议仅设置 ZK 基础路径和 ZK 服务主机，但 Druid 使用的所有 ZK 路径都可以覆盖为绝对路径。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.zk.paths.base`|ZooKeeper 基础路径。|`/druid`|
|`druid.zk.service.host`|要连接的 ZooKeeper 主机。这是必需属性，因此必须提供主机地址。|none|
|`druid.zk.service.user`|用于向 ZooKeeper 进行认证的用户名。这是可选属性。|none|
|`druid.zk.service.pwd`|用于向 ZooKeeper 进行认证的[密码提供者](../operations/password-provider.md)或字符串密码。这是可选属性。|none|
|`druid.zk.service.authScheme`|目前仅支持 digest 认证方案。|digest|

#### ZooKeeper 行为 {#zookeeper-behavior}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.zk.service.sessionTimeoutMs`|ZooKeeper 会话超时时间，单位为毫秒。|`30000`|
|`druid.zk.service.connectionTimeoutMs`|ZooKeeper 连接超时时间，单位为毫秒。|`15000`|
|`druid.zk.service.compress`|布尔标志，表示创建的 Znode 是否进行压缩。|`true`|
|`druid.zk.service.acl`|布尔标志，表示是否为 ZooKeeper 启用 ACL 安全机制。启用 ACL 后，zNode 的创建者将拥有全部权限。|`false`|
|`druid.zk.service.pathChildrenCacheStrategy`|决定服务公告所使用的底层缓存策略。设置为 true 时，公告者将使用 Apache Curator 的 PathChildrenCache 策略，否则使用 NodeCache 策略。当集群中存在大量 ZooKeeper watch 时，可以考虑使用 NodeCache 策略。|`true`|

#### 路径配置 {#path-configuration}

Druid 通过一组标准路径配置与 ZooKeeper 交互。我们建议仅设置 ZooKeeper 基础路径，但 Druid 使用的所有 ZooKeeper 路径都可以覆盖为绝对路径。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.zk.paths.base`|ZooKeeper 基础路径。|`/druid`|
|`druid.zk.paths.coordinatorPath`|Coordinator 用于进行 leader 选举。|`${druid.zk.paths.base}/coordinator`|

### TLS {#tls}

#### 通用配置 {#general-configuration}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.enablePlaintextPort`|启用或禁用 HTTP 连接器。|`true`|
|`druid.enableTlsPort`|启用或禁用 HTTPS 连接器。|`false`|

虽然不推荐，但 HTTP 和 HTTPS 连接器可以同时启用，各自的端口可以通过每个服务上的 `druid.plaintextPort` 和 `druid.tlsPort` 属性进行配置。请参阅各个服务的 `Configuration` 部分，以了解这些端口的有效值和默认值。

#### 公告的明文端口 {#advertised-plaintext-port}

默认情况下，服务公告的明文端口与其监听的端口相同。当其他服务必须通过不同端口访问它时，请设置 `druid.advertisedPlaintextPort`，例如当 Envoy 等 sidecar 代理在一个端口上终止 mTLS，并将流量转发到 `druid.plaintextPort` 上的 Jetty 时。

- `druid.plaintextPort` 仍然是 Jetty 绑定并监听的端口。
- `druid.advertisedPlaintextPort` 是服务通过服务发现发布的端口，其他服务使用该端口以明文方式访问它。这包括服务之间的内部 RPC、Router 到 Broker 的代理、动态配置同步、lookup 和安全缓存通知、目录同步、`sys.server_properties`、Indexer 上报的任务位置以及 Consul 注册。
- 如果未设置 `druid.advertisedPlaintextPort`，或其值为非正数，则回退为 `druid.plaintextPort`。
- 该设置仅在 `druid.enablePlaintextPort` 为 `true` 时生效。当 `druid.enableTlsPort` 为 `true` 时，服务之间仍优先使用 `druid.tlsPort` 进行访问。
- `sys.servers` 的 `plaintext_port` 列以及 `/druid/coordinator/v1/cluster` API 的 `plaintextPort` 字段仍然上报 `druid.plaintextPort`。

不能为此目的使用 `druid.host` 中的端口，因为 `druid.host` 中的端口必须与 `druid.plaintextPort` 一致。

由 Middle Manager fork 出的 Peon 不支持 `druid.advertisedPlaintextPort`。每个 Peon 监听来自 `druid.indexer.runner.startPort`、`druid.indexer.runner.endPort` 或 `druid.indexer.runner.ports` 的各自端口，因此单个公告端口无法标识某个具体的 Peon。Middle Manager 在启动 Peon 时始终将 `druid.advertisedPlaintextPort` 保持为未设置，因此每个 Peon 都会公告自己的端口。即使该属性是从 Middle Manager 继承的，或通过 `druid.indexer.fork.property.druid.advertisedPlaintextPort` 或任务上下文设置的，也同样适用。在 Middle Manager 本身上设置 `druid.advertisedPlaintextPort` 只会影响其他服务如何访问该 Middle Manager。

由 [Kubernetes 任务运行器](../development/extensions-core/k8s-jobs.md)启动的任务 Pod 不通过服务发现进行访问。Overlord 根据 Pod IP 和固定端口上报每个任务的位置，因此 `druid.advertisedPlaintextPort` 对它们不起作用。如需通过 sidecar 代理访问任务 Pod，请改为在 Overlord 上设置 [`druid.indexer.runner.advertisedPlaintextPort`](../development/extensions-core/k8s-jobs.md#properties)。

#### Jetty 服务器 TLS 配置 {#jetty-server-tls-configuration}

Druid 使用 Jetty 作为嵌入式 Web 服务器。要了解 Jetty 中关于 TLS/SSL、证书及相关概念的更多信息（包括以下配置项的说明），请参阅 [Jetty 运维指南](https://www.eclipse.org/jetty/documentation.php)中的“Configuring SSL/TLS KeyStores”。

有关 Java 中 TLS/SSL 支持的一般信息，请参阅 [Java 安全套接字扩展（JSSE）参考指南](https://docs.oracle.com/en/java/javase/17/security/java-secure-socket-extension-jsse-reference-guide.html)。
[适用于 JDK 17 的 Java 密码体系结构标准算法名称文档](https://docs.oracle.com/en/java/javase/17/docs/specs/security/standard-names.html)列出了以下属性（以及 Java 实现提供的其他属性）的所有可能取值。

|属性|描述|默认值|是否必需|
|--------|-----------|-------|--------|
|`druid.server.https.keyStorePath`|TLS/SSL KeyStore 的文件路径或 URL。|none|是|
|`druid.server.https.keyStoreType`|KeyStore 的类型。|none|是|
|`druid.server.https.certAlias`|连接器所用 TLS/SSL 证书的别名。|none|是|
|`druid.server.https.keyStorePassword`|KeyStore 的[密码提供者](../operations/password-provider.md)或字符串密码。|none|是|

以下表格包含非必需的高级配置选项，请谨慎使用。

|属性|描述|默认值|是否必需|
|--------|-----------|-------|--------|
|`druid.server.https.keyManagerFactoryAlgorithm`|用于创建 KeyManager 的算法，更多详情请参阅[此处](https://docs.oracle.com/javase/7/docs/technotes/guides/security/jsse/JSSERefGuide.html#KeyManager)。|`javax.net.ssl.KeyManagerFactory.getDefaultAlgorithm()`|否|
|`druid.server.https.keyManagerPassword`|Key Manager 的[密码提供者](../operations/password-provider.md)或字符串密码。|none|否|
|`druid.server.https.includeCipherSuites`|要包含的密码套件名称列表。可以使用精确的密码套件名称，也可以使用正则表达式。|Jetty 默认包含的密码套件列表|否|
|`druid.server.https.excludeCipherSuites`|要排除的密码套件名称列表。可以使用精确的密码套件名称，也可以使用正则表达式。|Jetty 默认排除的密码套件列表|否|
|`druid.server.https.includeProtocols`|要包含的精确协议名称列表。|Jetty 默认包含的协议列表|否|
|`druid.server.https.excludeProtocols`|要排除的精确协议名称列表。|Jetty 默认排除的协议列表|否|

#### 内部客户端 TLS 配置（需要 `simple-client-sslcontext` 扩展） {#internal-client-tls-configuration-requires-simple-client-sslcontext-extension}

这些属性适用于提供给 Druid 服务之间进行内部通信的 HTTP 客户端的 SSLContext。这些属性需要加载 `simple-client-sslcontext` 扩展。如果没有该扩展，启用 TLS 后 Druid 服务将无法相互通信。

|属性|描述|默认值|是否必需|
|--------|-----------|-------|--------|
|`druid.client.https.protocol`|使用的 SSL 协议。|`TLSv1.2`|否|
|`druid.client.https.trustStoreType`|存储受信任根证书的密钥库类型。|`java.security.KeyStore.getDefaultType()`|否|
|`druid.client.https.trustStorePath`|存储受信任根证书的 TLS/SSL 密钥库的文件路径或 URL。|none|是|
|`druid.client.https.trustStoreAlgorithm`|TrustManager 用于验证证书链的算法|`javax.net.ssl.TrustManagerFactory.getDefaultAlgorithm()`|否|
|`druid.client.https.trustStorePassword`|信任库的[密码提供者](../operations/password-provider.md)或字符串密码。|none|是|

[本文档](https://docs.oracle.com/en/java/javase/17/docs/specs/security/standard-names.html)列出了上述配置以及 Java 实现提供的其他配置的所有可能取值。

### 认证与授权 {#authentication-and-authorization}

|属性|类型|描述|默认值|是否必需|
|--------|-----------|--------|--------|--------|
|`druid.auth.authenticatorChain`|字符串 JSON 列表|认证器类型名称的列表|["allowAll"]|否|
|`druid.escalator.type`|字符串|Druid 内部通信所使用的 Escalator 类型。该 Escalator 必须使用 `druid.auth.authenticatorChain` 中某个认证器所支持的认证方案。|`noop`|否|
|`druid.auth.authorizers`|字符串 JSON 列表|授权器类型名称的列表|["allowAll"]|否|
|`druid.auth.unsecuredPaths`|字符串列表|不执行安全检查的路径列表。对这些路径的所有请求都将被允许。|[]|否|
|`druid.auth.allowUnauthenticatedHttpOptions`|布尔值|如果为 true，则跳过 HTTP OPTIONS 请求的认证检查。某些场景需要此设置，例如支持 CORS 预检请求。注意，禁用 OPTIONS 请求的认证检查，会让未认证用户能够通过检查 OPTIONS 请求返回 200 而非 404 来判断哪些 Druid 端点是有效的，因此启用此选项可能会泄露服务器配置信息，包括加载了哪些扩展（如果这些扩展本身又添加了扩展）。|false|否|
|`druid.auth.emitAuthMetrics`|布尔值|如果为 true，则为授权事件发送服务指标。启用后，Druid 在拒绝访问时发送 `auth/forbidden`，在发生内部授权错误时发送 `auth/exception`。详情请参阅[安全指标](../operations/metrics.md#security)。|false|否|
|`druid.auth.authorizeSystemTablesDirectly`|布尔值|如果为 true，则 Druid 将 `sys` schema 中的系统表作为需要 `READ` 访问权限的 `SYSTEM_TABLE` 资源进行授权：适用于 Broker 上的 SQL 查询，以及所有服务上的原生查询。请在所有服务上设置该属性。它替代了已弃用的 `druid.sql.planner.authorizeSystemTablesDirectly`。|false|否|
|`druid.auth.enableLookupAuthorization`|布尔值|如果为 true，则使用 `LOOKUP` 资源对 lookup 端点进行授权。无法解析出 tier 也无法解析出 lookup 的请求，需要 `LOOKUP:LOOKUP` 权限。详情请参阅 [LOOKUP 资源权限](../operations/security-user-auth.md#lookup)。|false|否|

更多信息请参阅[认证与授权](../operations/auth.md)。

有关特定认证扩展的配置选项，请参阅相应扩展的文档。

### 启动日志 {#startup-logging}

所有服务都可以在启动时输出调试信息。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.startup.logging.logProperties`|启动时输出所有属性（来自 common.runtime.properties、runtime.properties 以及 JVM 命令行）。|false|
|`druid.startup.logging.maskProperties`|**已弃用**，请改用 `druid.server.hiddenProperties`。此列表中的词语仍会添加到 `druid.server.hiddenProperties` 中。|null|

请注意，启用这些设置后，部分敏感信息可能会被记录到日志中。

### 请求日志 {#request-logging}

所有可以提供查询服务的服务，也可以记录其收到的查询请求。Broker 服务还可以记录其收到的 SQL 请求（包括来自 HTTP 和 JDBC 的请求）。
有关设置请求日志的示例，请参阅[请求日志](../operations/request-logging.md)。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.request.logging.type`|如何记录每个查询请求。可选值：`noop`、[`file`](#file-request-logging)、[`emitter`](#emitter-request-logging)、[`slf4j`](#slf4j-request-logging)、[`filtered`](#filtered-request-logging)、[`composing`](#composing-request-logging)、[`switching`](#switching-request-logging)|`noop`（默认禁用请求日志）|

要将所有 HTTP 请求发送到日志中，请将 `org.apache.druid.jetty.RequestLog` 设置为 `DEBUG` 级别。更多信息请参阅[日志](../configuration/logging.md)。

#### 文件请求日志 {#file-request-logging}

`file` 请求日志记录器会将每日的请求日志存储在磁盘上。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.request.logging.dir`|Historical、Realtime 和 Broker 服务会记录其收到的所有请求（交互通过 POST 进行，因此普通请求日志通常无法记录实际的查询内容）。该属性指定存储请求日志的目录。| none|
|`druid.request.logging.filePattern`|每个文件的 [Joda 日期时间格式](http://www.joda.org/joda-time/apidocs/org/joda/time/format/DateTimeFormat.html)。| "yyyy-MM-dd'.log'"|
|`druid.request.logging.durationToRetain`|请求日志在磁盘上的保留时长。该时长应不短于滚动周期。| none|
|`druid.request.logging.rollPeriod`|定义请求日志的滚动周期。该周期应至少为 `PT1H`。对于小于 1 天的周期，建议将文件模式设置为 `"yyyy-MM-dd-HH'.log'"`。| P1D|

请求日志的格式为 TSV，每个请求一行，包含五个字段：timestamp、remote\_addr、native\_query、query\_context、sql\_query。

对于原生 JSON 请求，`sql_query` 字段为空。例如：

```txt
2019-01-14T10:00:00.000Z        127.0.0.1   {"queryType":"topN","dataSource":{"type":"table","name":"wikiticker"},"virtualColumns":[],"dimension":{"type":"LegacyDimensionSpec","dimension":"page","outputName":"page","outputType":"STRING"},"metric":{"type":"LegacyTopNMetricSpec","metric":"count"},"threshold":10,"intervals":{"type":"LegacySegmentSpec","intervals":["2015-09-12T00:00:00.000Z/2015-09-13T00:00:00.000Z"]},"filter":null,"granularity":{"type":"all"},"aggregations":[{"type":"count","name":"count"}],"postAggregations":[],"context":{"queryId":"74c2d540-d700-4ebd-b4a9-3d02397976aa"},"descending":false}    {"query/time":100,"query/bytes":800,"success":true,"identity":"user1"}
```

对于 SQL 查询请求，`native_query` 字段为空。例如：

```txt
2019-01-14T10:00:00.000Z        127.0.0.1       {"sqlQuery/time":100, "sqlQuery/planningTimeMs":10, "sqlQuery/bytes":600, "success":true, "identity":"user1"}  {"query":"SELECT page, COUNT(*) AS Edits FROM wikiticker WHERE TIME_IN_INTERVAL(\"__time\", '2015-09-12/2015-09-13') GROUP BY page ORDER BY Edits DESC LIMIT 10","context":{"sqlQueryId":"c9d035a0-5ffd-4a79-a865-3ffdadbb5fdd","nativeQueryIds":"[490978e4-f5c7-4cf6-b174-346e63cf8863]"}}
```

#### Emitter 请求日志 {#emitter-request-logging}

`emitter` 请求日志记录器会将每个请求发送到 [emitter](#metrics-monitors) 配置中指定的外部位置。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.request.logging.feed`|请求的 feed 名称。|none|

#### SLF4J 请求日志 {#slf4j-request-logging}

`slf4j` 请求日志记录器使用 SLF4J 记录每个请求。无论 SLF4J 格式规范如何，它都会将原生查询序列化为 JSON 写入日志消息。请求记录在类 `org.apache.druid.server.log.LoggingRequestLogger` 下。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.request.logging.setMDC`|如果希望在日志条目中设置 MDC 条目，请将该值设置为 `true`。你的日志系统必须配置为支持 MDC，才能格式化这些数据。|false|
|`druid.request.logging.setContextMDC`|设置为 "true" 时，会将 Druid 查询 `context` 添加到 MDC 条目中。仅当 `setMDC` 为 `true` 时生效。|false|

对于原生查询，当 `setMDC` 为 `true` 时，会填充以下 MDC 字段：

|MDC 字段|描述|
|---------|-----------|
|`queryId`   |查询 ID|
|`sqlQueryId`|如果该查询属于某个 SQL 请求，则为 SQL 查询 ID|
|`dataSource`|该查询所针对的数据源|
|`queryType` |查询的类型|
|`hasFilters`|查询是否包含任何过滤器|
|`remoteAddr`|发起请求的客户端的远程地址|
|`duration`  |查询时间间隔的时长|
|`resultOrdering`|结果的排序方式|
|`descending`|查询是否为降序查询|

#### 过滤请求日志 {#filtered-request-logging}

`filtered` 请求日志记录器根据查询类型或查询完成所需的时长过滤请求。
对于原生查询，仅当 `query/time` 指标超过 `queryTimeThresholdMs` 中设置的阈值时，记录器才会记录请求。
对于 SQL 查询，仅当 `sqlQuery/time` 指标超过 `sqlQueryTimeThresholdMs` 中设置的阈值时，才会记录请求。
有关查询指标的更多详情，请参阅[指标](../operations/metrics.md)。

通过所有过滤器的请求，将使用 `druid.request.logging.delegate.type` 中设置的请求日志记录器类型进行记录。
设置 `alwaysLogFailures` 后，即使失败的查询原本会被过滤掉，也会将其记录下来。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.request.logging.queryTimeThresholdMs`|`query/time` 指标的阈值，单位为毫秒。|0，即不过滤|
|`druid.request.logging.sqlQueryTimeThresholdMs`|`sqlQuery/time` 指标的阈值，单位为毫秒。|0，即不过滤|
|`druid.request.logging.mutedQueryTypes`|这些类型的查询请求不会被记录。查询类型以字符串形式定义，对应 Druid [原生 JSON 查询 API](../querying/querying.md) 中指定查询的 "queryType" 值。拼写错误的查询类型将被忽略。示例：忽略 scan 和 timeBoundary 查询：`["scan", "timeBoundary"]`| []|
|`druid.request.logging.muteSqlPlannedNativeQueries`|如果为 `true`，则上下文中带有 `sqlQueryId` 的原生查询不会被记录，无论 `queryTimeThresholdMs` 如何设置。这涵盖了所有由 SQL 规划而来的原生查询；在 Broker 上，SQL 请求日志行仍会记录每个查询的结果及其 `nativeQueryIds`。数据服务器接收到的这些原生查询带有相同的 `sqlQueryId`，因此在数据服务器上同样会被静默。不带 `sqlQueryId` 直接提交的原生查询不受影响。|false|
|`druid.request.logging.alwaysLogFailures`|如果为 `true`，则失败的原生查询和 SQL 查询（任何 `success: false` 的查询，包括已取消、超时和无效的查询）始终会被记录，绕过时间阈值、`mutedQueryTypes` 和 `muteSqlPlannedNativeQueries`。|false|
|`druid.request.logging.delegate.type`|用于记录请求的委托请求日志记录器的类型。|none|

#### 组合请求日志 {#composing-request-logging}

`composing` 请求日志记录器会将请求日志输出到多个请求日志记录器。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.request.logging.loggerProviders`|用于输出请求日志的请求日志记录器列表。|none|

#### 切换请求日志 {#switching-request-logging}

`switching` 请求日志记录器会将原生查询的请求日志路由到一个请求日志记录器，将 SQL 查询的请求日志路由到另一个请求日志记录器。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.request.logging.nativeQueryLogger`|用于输出原生查询请求日志的请求日志记录器。|none|
|`druid.request.logging.sqlQueryLogger`|用于输出 SQL 查询请求日志的请求日志记录器。|none|

### 审计日志 {#audit-logging}

Coordinator 和 Overlord 会记录 lookup 的变更、段加载/删除规则的变更以及动态配置的变更，以便审计。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.audit.manager.type`|用于处理审计事件的审计管理器类型。设置为 `log` 时将审计事件记录到日志中；设置为 `sql` 时将审计事件持久化到元数据存储中。|sql|
|`druid.audit.manager.logLevel`|审计事件的日志级别，可选值为 DEBUG、INFO、WARN。仅当 `druid.audit.manager.type` 设置为 `log` 时使用该属性。|INFO|
|`druid.audit.manager.auditHistoryMillis`|查询审计历史的默认时长。|1 week|
|`druid.audit.manager.includePayloadAsDimensionInMetric`|是否在服务指标中添加 `payload` 列的布尔标志。|false|
|`druid.audit.manager.maxPayloadSizeBytes`|存储在 Druid 元数据存储审计表中的审计负载的最大大小。如果审计负载的大小超过该值，则审计日志将改为存储一条说明负载已被省略的消息。将 `maxPayloadSizeBytes` 设置为 -1（默认值）可禁用此检查，即 Druid 无论负载大小如何都会始终存储审计负载。设置为除 `-1` 以外的任何负数均无效。支持易读格式，详见[此处](human-readable-byte.md)。  |-1|
|`druid.audit.manager.skipNullField`|如果为 true，则存储在元数据存储中的审计负载将排除所有值为 null 的字段。|false|

### 元数据存储 {#metadata-storage}

这些属性用于指定元数据存储的 JDBC 连接及其他相关配置。仅 [Coordinator](../design/coordinator.md) 和 [Overlord](../design/overlord.md) 会使用这些属性连接元数据存储。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.metadata.storage.type`|要使用的元数据存储类型。可选值为 `mysql`、`postgresql` 或 `derby`。|`derby`|
|`druid.metadata.storage.connector.connectURI`|要连接的数据库的 JDBC URI|none|
|`druid.metadata.storage.connector.user`|用于连接的用户名。|none|
|`druid.metadata.storage.connector.password`|用于连接的[密码提供者](../operations/password-provider.md)或字符串密码。|none|
|`druid.metadata.storage.connector.createTables`|如果 Druid 需要的表不存在，是否创建该表？|true|
|`druid.metadata.storage.tables.base`|表的基础名称。|`druid`|
|`druid.metadata.storage.tables.dataSource`|用于查找由 [Kafka 索引服务](../ingestion/kafka-ingestion.md)创建的数据源的表。|`druid_dataSource`|
|`druid.metadata.storage.tables.pendingSegments`|用于查找待处理段的表。|`druid_pendingSegments`|
|`druid.metadata.storage.tables.segments`|用于查找段的表。|`druid_segments`|
|`druid.metadata.storage.tables.rules`|用于查找段加载/删除规则的表。|`druid_rules`|
|`druid.metadata.storage.tables.config`|用于查找配置的表。|`druid_config`|
|`druid.metadata.storage.tables.indexingStates`|存储索引状态负载和指纹的表。|`druid_indexingStates`|
|`druid.metadata.storage.tables.tasks`|索引服务用于存储任务的表。|`druid_tasks`|
|`druid.metadata.storage.tables.taskLog`|索引服务用于存储任务日志的表。|`druid_tasklogs`|
|`druid.metadata.storage.tables.taskLock`|索引服务用于存储任务锁的表。|`druid_tasklocks`|
|`druid.metadata.storage.tables.supervisors`|索引服务用于存储 supervisor 配置的表。|`druid_supervisors`|
|`druid.metadata.storage.tables.audit`|用于存储配置变更（例如 Coordinator 规则）审计历史的表。|`druid_audit`|
|`druid.metadata.storage.tables.useShortIndexNames`|是否使用基于 SHA 的唯一索引名称，以确保所有索引都能被创建。|`false`|
|`druid.metadata.storage.tables.migrateSegmentsUsedIndex`|是否在 Coordinator 和 Overlord 启动时迁移已有段表的索引，方法是创建覆盖索引 `IDX_<table>_USED_USLU_DATASOURCE` 并删除冗余的索引 `IDX_<table>_USED`。在大型段表上创建该索引可能较慢，并可能阻塞该表上的其他查询。当此项为 `false` 时，已有的段表保留当前索引，你可以手动创建覆盖索引。新创建的段表始终会带有覆盖索引。|`false`|

### 深度存储 {#deep-storage}

这些配置用于说明如何将[段](../design/segments.md)推送到深度存储以及从深度存储拉取段。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.storage.type`|要使用的深度存储类型。可选值为 `local`、`noop`、`s3`、`hdfs`、`c*`。|local|

#### 本地深度存储 {#local-deep-storage}

本地深度存储使用本地文件系统。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.storage.storageDirectory`|用作深度存储的磁盘目录。|`/tmp/druid/localStorage`|

#### Noop 深度存储 {#noop-deep-storage}

该深度存储不执行任何操作，没有相关配置。

#### S3 深度存储 {#s3-deep-storage}

该深度存储用于与 Amazon S3 交互。注意，必须加载 `druid-s3-extensions` 扩展。
下表列出了 S3 的一些重要配置。完整配置请参阅 [S3 深度存储](../development/extensions-core/s3.md)。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.storage.bucket`|S3 存储桶名称。|none|
|`druid.storage.baseKey`|用于存储的 S3 对象键前缀。|none|
|`druid.storage.disableAcl`|ACL 的布尔标志。如果设置为 `false`，则会将完全控制权限授予存储桶所有者。这可能需要设置额外的权限。请参阅 [S3 权限设置](../development/extensions-core/s3.md#s3-permissions-settings)。|false|
|`druid.storage.archiveBucket`|运行 _archive 任务_ 时用于归档的 S3 存储桶名称。|none|
|`druid.storage.archiveBaseKey`|用于归档的 S3 对象键前缀。|none|
|`druid.storage.sse.type`|服务端加密类型。应为 `s3`、`kms` 和 `custom` 之一。更多详情请参阅下方的[服务端加密部分](../development/extensions-core/s3.md#server-side-encryption)。|None|
|`druid.storage.sse.kms.keyId`|AWS KMS 密钥 ID。仅当 `druid.storage.sse.type` 为 `kms` 时使用，可以留空以使用默认密钥 ID。|None|
|`druid.storage.sse.custom.base64EncodedKey`|Base64 编码的密钥。当 `druid.storage.sse.type` 为 `custom` 时必须指定。|None|

#### HDFS 深度存储 {#hdfs-deep-storage}

该深度存储用于与 HDFS 交互。你必须加载 `druid-hdfs-storage` 扩展。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.storage.storageDirectory`|用作深度存储的 HDFS 目录。|none|
|`druid.storage.compressionFormat`|应用于上传到 HDFS 的段的压缩格式。支持 `zip`、`lz4` 和 `none`（未压缩的目录布局）。|zip|

#### Cassandra 深度存储 {#cassandra-deep-storage}

该深度存储用于与 Cassandra 交互。你必须加载 `druid-cassandra-storage` 扩展。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.storage.host`|Cassandra 主机。|none|
|`druid.storage.keyspace`|Cassandra keyspace。|none|

#### 集中式数据源 schema（实验性） {#centralized-datasource-schema-experimental}

这是一项[实验性功能](../development/experimental.md)，通过将段 schema 持久化到元数据存储并在 Coordinator 上缓存，来改进数据源 schema 的管理。
传统上，Broker 会向数据节点和任务发出段元数据查询，以获取所有可用段的 schema。
然后，每个 Broker 通过合并某个数据源所有段的 schema，单独构建该数据源的 schema。
这种机制存在冗余，并且容易出错，因为 schema 没有唯一的可信来源。

集中式 schema 管理在此设计基础上做了以下改进：
- 任务将段 schema 与段元数据一同发布到数据库。
- 任务定期向 Coordinator 公告实时段的 schema。
- Coordinator 缓存段 schema，并为每个数据源构建合并后的 schema。
- Broker 轮询 Coordinator 上缓存的数据源 schema，而不是自行构建。
- 如果无法从 Coordinator 获取数据源 schema，Broker 仍保留自行构建数据源 schema 的能力。

|属性|描述|默认值|是否必需|
|--------|-----------|-------|--------|
|`druid.centralizedDatasourceSchema.enabled`|用于启用 Coordinator 上的数据源 schema 构建与缓存的布尔标志。该属性应在通用运行时属性中指定。|false|否。|
|`druid.indexer.fork.property.druid.centralizedDatasourceSchema.enabled`|启用 CentralizedDatasourceSchema 功能时应设置此配置。应在 Middle Manager 的运行时属性中指定。|false|否。|

如果启用此功能，你可以查询仅存储在深度存储中、未加载到 Historical 上的数据源。更多信息请参阅[从深度存储查询](../querying/query-from-deep-storage.md)。

关于过期 schema 清理的配置，请参阅[元数据管理](#metadata-management)中以 `druid.coordinator.kill.segmentSchema` 为前缀的属性。

### Druid 引擎上的系统表（实验性） {#system-tables-on-the-druid-engine-experimental}

这是一项[实验性功能](../development/experimental.md)，允许对受支持的系统表的查询在 Druid 查询引擎上运行，而不是在 Broker 内置的 SQL 解释器上运行。更多信息请参阅[原生查询执行](../querying/sql-metadata-tables.md#native-query-execution)。

|属性|描述|默认值|是否必需|
|--------|-----------|-------|--------|
|`druid.query.enableDruidEngineForSystemTables`|用于启用系统表上 Druid 引擎的布尔标志。请在通用运行时属性中指定，以确保所有服务的值一致。当其值为 `false` 时，服务不会处理系统表上的原生查询，Coordinator、Overlord 和 Middle Manager 也不会提供 `/druid/v2/` 端点，且查询上下文参数 `useDruidEngineForSystemTables` 不生效。|false|否。|

### 摄取安全配置 {#ingestion-security-configuration}

#### HDFS 输入源 {#hdfs-input-source}

你可以设置以下属性，以指定 [HDFS 输入源](../ingestion/input-sources.md#hdfs-input-source)允许使用的协议。

|属性|可能的值|描述|默认值|
|--------|---------------|-----------|-------|
|`druid.ingestion.hdfs.allowedProtocols`|协议列表|HDFS 输入源允许使用的协议。|`["hdfs"]`|

#### HTTP 输入源 {#http-input-source}

你可以设置以下属性，以指定 [HTTP 输入源](../ingestion/input-sources.md#http-input-source)允许使用的协议。

|属性|可能的值|描述|默认值|
|--------|---------------|-----------|-------|
|`druid.ingestion.http.allowedProtocols`|协议列表|HTTP 输入源允许使用的协议。|`["http", "https"]`|
|`druid.ingestion.http.allowedHeaders`|HTTP 输入源允许的请求头列表。默认情况下，该列表为空，这意味着摄取规范中不允许使用任何请求头。|`[]`|

### 外部数据访问安全配置 {#external-data-access-security-configuration}

#### 连接外部数据库的 JDBC {#jdbc-connections-to-external-databases}

你可以使用以下属性，为以下场景指定允许的 JDBC 选项：

* [SQL 输入源](../ingestion/input-sources.md#sql-input-source)
* [全局缓存的 JDBC lookup](../querying/lookups-cached-global.md#jdbc-lookup)
* [用于按 lookup 缓存的 JDBC 数据获取器](../development/extensions-core/druid-lookups.md#data-fetcher-layer)。

这些属性不适用于元数据存储连接。

|属性|可能的值|描述|默认值|
|--------|---------------|-----------|-------|
|`druid.access.jdbc.enforceAllowedProperties`|布尔值|为 true 时，Druid 会对以 `jdbc:postgresql:`、`jdbc:mysql:` 或 `jdbc:mariadb:` 开头的 JDBC 连接应用 `druid.access.jdbc.allowedProperties`。为 false 时，Druid 允许任何类型的 JDBC 连接，且不进行 JDBC 属性校验。该配置用于向后兼容，尤其是在升级期间，因为强制执行允许列表可能会破坏现有的、基于 JDBC 的摄取作业或 lookup。该配置已弃用，将在未来版本中移除。|true|
|`druid.access.jdbc.allowedProperties`|JDBC 属性列表|定义允许使用的 JDBC 属性列表。当 `druid.access.jdbc.enforceAllowedProperties` 设置为 true 时，Druid 始终对以 `jdbc:postgresql:`、`jdbc:mysql:` 和 `jdbc:mariadb:` 开头的所有 JDBC 连接强制执行该列表。<br/><br/>该选项已针对 MySQL 连接器 8.2.0、MariaDB 连接器 4.0.0 和 PostgreSQL 连接器 42.2.14 进行测试。其他连接器版本可能无法正常工作。对于 MariaDB 连接器 4.x，Druid 会将 `useSSL=false` 和 `sslMode=disable` 都视为设置了 `sslMode`，因此请将 `sslMode` 保留在列表中，以允许不使用 TLS 的连接。|`["useSSL", "requireSSL", "sslMode", "ssl", "sslmode"]`|
|`druid.access.jdbc.allowUnknownJdbcUrlFormat`|布尔值|为 false 时，Druid 只接受以 `jdbc:postgresql:` 或 `jdbc:mysql:` 开头的 JDBC 连接。为 true 时，Druid 允许连接到任何类型的数据库，但仅对 PostgreSQL 和 MySQL/MariaDB 强制执行 `druid.access.jdbc.allowedProperties`。|true|

### 任务日志 {#task-logging}

你可以使用 `druid.indexer` 配置来设置任务日志文件的[长期存储](#log-long-term-storage)位置，以及设置[保留策略](#log-retention-policy)。

有关摄取任务以及生成日志的服务的更多信息，请参阅[任务参考](../ingestion/tasks.md)。

#### 日志长期存储 {#log-long-term-storage}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.indexer.logs.type`|任务日志的存储位置。`noop`、[`s3`](#s3-task-logs)、[`azure`](#azure-blob-store-task-logs)、[`google`](#google-cloud-storage-task-logs)、[`hdfs`](#hdfs-task-logs)、[`file`](#file-task-logs)|`file`|

##### 文件任务日志 {#file-task-logs}

将任务日志存储在本地文件系统中。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.indexer.logs.directory`|本地文件系统路径。|log|

##### S3 任务日志 {#s3-task-logs}

将任务日志存储在 S3 中。注意，必须加载 `druid-s3-extensions` 扩展。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.indexer.logs.s3Bucket`|S3 存储桶名称。|none|
|`druid.indexer.logs.s3Prefix`|S3 键前缀。|none|
|`druid.indexer.logs.disableAcl`|ACL 的布尔标志。如果设置为 `false`，则会将完全控制权限授予存储桶所有者。如果任务日志存储桶与深度存储（S3）存储桶相同，那么当 druid.storage.disableAcl 已设置为 true 时，此属性的值也需要设置为 true。|false|

##### Azure Blob Store 任务日志 {#azure-blob-store-task-logs}

将任务日志存储在 Azure Blob Store 中。要启用此功能，请加载 `druid-azure-extensions` 扩展，并为 Azure 配置深度存储。Druid 使用为深度存储配置的相同认证方式，并将任务日志存储在同一个存储账户中（在 `druid.azure.account` 中设置）。

| 属性 | 描述 | 默认值 |
|---|---|---|
| `druid.indexer.logs.container` | 用于写入日志的 Azure Blob Store 容器。 | 必须设置。 |
| `druid.indexer.logs.prefix` | 添加到日志前面的路径。 | 必须设置。 |

##### Google Cloud Storage 任务日志 {#google-cloud-storage-task-logs}

将任务日志存储在 Google Cloud Storage 中。

注意：必须加载 `druid-google-extensions` 扩展，并且该功能使用与 Google 深度存储模块相同的存储设置。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.indexer.logs.bucket`|用于写入日志的 Google Cloud Storage 存储桶|none|
|`druid.indexer.logs.prefix`|添加到日志前面的路径|none|

##### HDFS 任务日志 {#hdfs-task-logs}

将任务日志存储在 HDFS 中。注意，必须加载 `druid-hdfs-storage` 扩展。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.indexer.logs.directory`|用于存储日志的目录。|none|

#### 日志保留策略 {#log-retention-policy}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.indexer.logs.kill.enabled`|是否启用删除旧任务日志的布尔值。设置为 true 后，Overlord 将根据指定的 `druid.indexer.logs.kill.delay` 定期提交 kill 任务，删除日志目录中的任务日志，以及元数据存储中任务表和任务日志表的条目，但保留最近 `druid.indexer.logs.kill.durationToRetain` 时段内创建的任务。|false|
|`druid.indexer.logs.kill.durationToRetain`|启用 kill 时必需。以毫秒为单位，保留最近 x 毫秒内创建的任务日志以及任务相关元数据存储表中的条目。|None|
|`druid.indexer.logs.kill.initialDelay`|可选。Overlord 启动后，首次自动 kill 运行之前的毫秒数。|小于 300000（5 分钟）的随机值|
|`druid.indexer.logs.kill.delay`|可选。自动 kill 运行之间的连续执行间隔毫秒数。|21600000（6 小时）|

### 响应身份标识头 {#response-identity-headers}

该配置适用于所有 Druid 服务。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.server.http.enableResponseIdentityHeaders`|启用后，会添加包含响应服务的 Druid 服务名、版本以及公告的主机和端口的响应头。这可能会暴露内部集群拓扑和版本信息；仅当客户端获得授权可以接收这些信息时才应启用。|`false`|

### API 错误响应 {#api-error-response}

你可以配置 Druid API 错误响应，以隐藏内部信息，例如 Druid 类名、堆栈跟踪、线程名、servlet 名称、代码、行/列号、主机或 IP 地址。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.server.http.showDetailedJettyErrors`|设置为 true 时，Jetty 层或 Jetty 过滤器产生的任何错误，在 JSON 响应中都会包含以下字段：`servlet`、`message`、`url`、`status`，以及（如果存在）`cause`。设置为 false 时，JSON 响应仅包含 `message`、`url` 和 `status`。字段值保持不变。|true|
|`druid.server.http.errorResponseTransform.strategy`|错误响应转换策略。该策略控制 Druid 如何转换来自 Druid 服务的错误响应。未设置或设置为 `none` 时，Druid 保持错误响应不变。|`none`|

#### 错误响应转换策略 {#error-response-transform-strategy}

你可以使用错误响应转换策略，转换 Druid 服务内部的错误响应，以隐藏内部信息。
当你指定了 `none` 以外的错误响应转换策略时，Druid 会按以下方式转换来自 Druid 服务的错误响应：

* 对于在 Router 服务中失败的任何查询 API，Druid 会将 `errorClass` 和 `host` 字段设置为 null。Druid 会对 `errorMessage` 字段应用转换策略。
* 对于任何失败的 SQL 查询 API，例如 `POST /druid/v2/sql/...`，Druid 会将 `errorClass` 和 `host` 字段设置为 null。Druid 会对 `errorMessage` 字段应用转换策略。
* 对于任何与 JDBC 相关的异常，Druid 会将所有受检异常转换为 `QueryInterruptedException`，否则 Druid 会尝试保持异常类型不变。例如，如果原始异常不属于 Druid，则会转换为 `QueryInterruptedException`。Druid 会对 `errorMessage` 字段应用转换策略。

##### 无错误响应转换策略 {#no-error-response-transform-strategy}

在此模式下，Druid 保持底层服务返回的错误响应不变，并将未经修改的错误返回给 API 客户端。
这是 Druid 默认的错误响应模式。如需显式启用此策略，请将 `druid.server.http.errorResponseTransform.strategy` 设置为 `none`。

##### 允许正则表达式的错误响应转换策略 {#allowed-regular-expression-error-response-transform-strategy}

在此模式下，Druid 会根据一组正则表达式验证底层服务返回的错误响应。只有与已配置正则表达式匹配的错误消息才会被返回。要启用此策略，请将 `druid.server.http.errorResponseTransform.strategy` 设置为 `allowedRegex`。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.server.http.errorResponseTransform.allowedRegex`|Druid 用于验证错误消息的正则表达式列表。如果错误消息匹配其中任一正则表达式，Druid 会将其原样包含在响应中。如果错误消息不匹配任何正则表达式，Druid 会根据底层异常的类型，将错误消息替换为 null 或默认消息。|`[]`|

例如，考虑以下错误响应：

```json
{"error":"Plan validation failed","errorMessage":"org.apache.calcite.runtime.CalciteContextException: From line 1, column 15 to line 1, column 38: Object 'nonexistent-datasource' not found","errorClass":"org.apache.calcite.tools.ValidationException","host":null}
```

如果将 `druid.server.http.errorResponseTransform.allowedRegex` 设置为 `[]`，Druid 会将该查询错误响应转换为：

```json
{"error":"Plan validation failed","errorMessage":null,"errorClass":null,"host":null}
```

另一方面，如果将 `druid.server.http.errorResponseTransform.allowedRegex` 设置为 `[".*CalciteContextException.*"]`，则 Druid 会将该查询错误响应转换为：

```json
{"error":"Plan validation failed","errorMessage":"org.apache.calcite.runtime.CalciteContextException: From line 1, column 15 to line 1, column 38: Object 'nonexistent-datasource' not found","errorClass":null,"host":null}
```

##### 基于角色（persona）的错误响应转换策略 {#persona-based-error-response-transform-strategy}

在此模式下，Druid 会转换所有面向非用户角色（persona）的异常。该策略不会直接返回此类异常，而是将异常记录到一个随机 ID 下，并向用户返回该 ID 以及一条通用错误消息。

要启用此策略，请将 `druid.server.http.errorResponseTransform.strategy` 设置为 `persona`。

### Overlord 发现 {#overlord-discovery}

该配置用于通过 Curator 服务发现查找 [Overlord](../design/overlord.md)。仅在实际运行 Overlord 时需要。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.selectors.indexing.serviceName`|Overlord 服务的 druid.service 名称。如需使用其他名称启动 Overlord，请通过该属性进行设置。|druid/overlord|

### Coordinator 发现 {#coordinator-discovery}

该配置用于通过 Curator 服务发现查找 [Coordinator](../design/coordinator.md)。实时索引服务使用该配置获取集群中已加载段的信息。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.selectors.coordinator.serviceName`|Coordinator 服务的 druid.service 名称。如需使用其他名称启动 Coordinator，请通过该属性进行设置。|druid/coordinator|

### JavaScript {#javascript}

Druid 支持通过 JavaScript 函数进行动态的运行时扩展。该功能可以通过以下属性进行配置。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.javascript.enabled`|设置为 "true" 以启用 JavaScript 功能。这会影响 JavaScript 过滤器、extractionFn、聚合器、后聚合器、Router 策略以及 worker 选择策略。|false|

:::info
 基于 JavaScript 的功能默认处于禁用状态。关于使用 Druid JavaScript 功能的指南（包括如何启用该功能的说明），请参阅 Druid [JavaScript 编程指南](../development/javascript.md)。
:::

### 表达式处理 {#expression-processing}

以下属性用于调整 Druid 的原生表达式引擎。该引擎用于计算虚拟列、基于表达式的过滤器、`expression` 聚合器/后聚合器，以及任何会转换为原生表达式的 SQL 函数。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.expressions.processArraysAsMultiValueStrings`|为 true 时，列选择器会将所有 `ARRAY` 类型的值转换为 `STRING`，并将其视为多值字符串，而非原生数组。该属性用于与 Druid 24.0 及更早版本（即引入数组类型之前）的行为保持向后兼容。|false|
|`druid.expressions.homogenizeNullMultiValueStringArrays`|为 true 时，多值字符串表达式的输入值 `null`、`[]` 和 `[null]` 都会被统一转换为 `[null]`。该属性用于与 Druid 0.22 及更早版本保持向后兼容。为 false（默认值）时，仅当单值表达式被隐式映射到多值行上时才会发生这种转换，因此单值表达式的输入为 `null`。|false|
|`druid.expressions.allowVectorizeFallback`|为 true 时，向量化查询引擎会使用回退处理器处理没有原生向量化实现的表达式，该处理器会循环调用标量表达式求值器。为 false 时，此类表达式无法向量化，查询会回退到非向量化引擎。|true|
|`druid.expressions.useVectorApi`|为 true 时，向量化表达式向量处理器和数值向量聚合器会在可用时调度到由 JDK 孵化器 Vector API（`jdk.incubator.vector`）支持的 SIMD 特化实现。需要在 JVM 命令行中添加 `--add-modules=jdk.incubator.vector`（参见[强封装](../operations/java.md#strong-encapsulation)）。由于 Vector API 仍是孵化器 JDK 功能，该选项默认关闭。|false|
|`druid.expressions.useVectorMathApi`|当 `useVectorApi` 为 true 时，控制其 SIMD 路径由 JDK 的 VO_MATHLIB 路由（x86 上为 Intel SVML，Arm 上为 SLEEF）支持的数学表达式，是否调度到该 SIMD 路径。这些函数的 SIMD 与非 SIMD 结果可能略有不同，并且在长时间运行的查询中，JIT 提升 SIMD 循环后，具体的位级结果可能会发生变化。一般而言，应用程序不应依赖浮点结果的逐位相等，而应在比较或分组前进行舍入或截断。该标志是为依赖 `Math.<op>` 位级结果且未做舍入的旧查询提供的应急开关。只有在 `useVectorApi` 也为 true 时才生效。当启用 `useVectorApi` 时默认开启。|true|

### 双精度列存储 {#double-column-storage}

在 0.13.0 版本之前，Druid 的存储层在索引时会使用 32 位浮点数表示由 doubleSum、doubleMin 和 doubleMax 聚合器创建的列。
从 0.13.0 版本开始，双精度列默认使用 64 位浮点数。
使用 64 位表示双精度列可以避免精度损失，但代价是此类列的存储空间翻倍。
如需保留旧格式，请将系统级属性 `druid.indexing.doubleStorage=float` 设置为 float。
你也可以使用 `floatSum`、`floatMin` 和 `floatMax` 来使用 32 位浮点数表示。
对 64 位浮点列的支持在 Druid 0.11.0 中发布，因此如果你使用此功能，较旧版本的 Druid 将无法读取你的数据段。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.indexing.doubleStorage`|设置为 "float" 以对双精度列使用 32 位浮点表示。|double|

### HTTP 客户端 {#http-client}

所有 Druid 组件之间都可以通过 HTTP 相互通信。

HTTP 客户端的超时设置接受[易读时长格式](human-readable-duration.md)。
取值可以表示为毫秒、带小写单位后缀的时长，或固定长度的 ISO-8601 时长。已有的毫秒以及受支持的 ISO-8601 设置仍然兼容。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.global.http.numConnections`|每个目标 URL 的连接池大小。如果需要访问同一 URL 的 HTTP 请求数超过该数量，多余的请求将排队等待。|`20`|
|`druid.global.http.eagerInitialization`|指示是否应急切地初始化 HTTP 连接。设置为 true 时，初始化阶段即会创建 `numConnections` 个连接。|`false`|
|`druid.global.http.compressionCodec`|向其他服务请求的响应编码方式。可以是 `zstd`、`gzip` 或 `identity`。如果未设置，Druid 会优先请求 `zstd`，其次请求 `gzip`；如果无法加载 zstd 原生库，则只请求 `gzip`。参见 [HTTP 压缩](../operations/http-compression.md)。|未设置|
|`druid.global.http.readTimeout`|数据读取的超时时间。接受[易读时长格式](human-readable-duration.md)。|`PT15M`|
|`druid.global.http.unusedConnectionTimeout`|连接池中空闲连接的超时时间。池中的连接在此超时后会被关闭，并建立新的连接。该超时时间应小于 `druid.global.http.readTimeout`。建议将该超时时间设置为 `druid.global.http.readTimeout` 的约 90%。接受[易读时长格式](human-readable-duration.md)。|`PT4M`|
|`druid.global.http.numMaxThreads`|I/O 工作线程的最大数量|`(number of cores) * 3 / 2 + 1`|
|`druid.global.http.clientConnectTimeout`|用于在 Druid 服务之间转发管理 API 请求的 HTTP 客户端的连接超时时间（毫秒）。在 Router 上，它用于将管理 API 调用转发到 Coordinator 或 Overlord。在 Coordinator 上，它用于将 `/druid/indexer/*` 请求代理到 Overlord（当二者作为独立进程运行时）。它不影响 Router 向 Broker 的查询代理（参见 `druid.router.http.clientConnectTimeout`），也不影响服务之间的直接 RPC 连接（参见 `connectTimeout`）。接受[易读时长格式](human-readable-duration.md)。|500|
|`druid.global.http.connectTimeout`|用于大多数 Druid 服务之间直接 RPC 的 HTTP 客户端的连接超时时间。它涵盖了索引服务中 Overlord 到任务以及 supervisor 到任务的调用、Coordinator 的 lookup 管理、服务之间的动态配置同步、MSQ 任务从数据服务器读取数据，以及通用的 Coordinator/Overlord/Broker 服务客户端等。它不影响 Broker 到 Historical 的查询分发（参见 `druid.broker.http.connectTimeout`），也不影响请求转发（参见 `clientConnectTimeout`）。接受[易读时长格式](human-readable-duration.md)。|`PT10S`|
|`druid.global.http.allocator`|直接 RPC HTTP 客户端使用的 Netty 内存分配器。可选值为 `adaptive`（根据负载在 `pooled` 和 `unpooled` 之间自适应）、`pooled` 或 `unpooled`。|`adaptive`|
|`druid.global.http.poolImplementation`|连接池如何跟踪需求，两种方式都不会超过 `numConnections`。使用 `adaptive` 时，每个请求都会丢弃其遇到的所有过期或损坏的连接，只有在没有可用连接时才会新建连接，因此连接池会回落到实际流量所需的连接数。使用 `retaining` 时，连接池会保留它打开过的每一个连接，并以一对一的方式用新连接替换过期或损坏的连接，因此其连接数保持在历史最高水位。|`retaining`|
|`druid.client.coordinator.maxAttempts`|服务向 Coordinator 发起请求时，在遇到可重试错误后放弃之前，允许的最大尝试次数（包括第一次尝试）。必须至少为 1。|`15`|

### 通用端点配置 {#common-endpoints-configuration}

本节包含所有服务都支持的端点的配置选项。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.server.hiddenProperties`|名称中包含这些词语之一（不区分大小写）的属性会被视为敏感属性：它们的值会在启动属性日志（`druid.startup.logging.logProperties`）和已记录的任务命令中被掩码，并且这些属性会从 `/status/properties` 端点中省略。设置该属性会替换默认列表，因此添加新词语时请保留默认词语。|`["druid.s3.accessKey","druid.s3.secretKey","druid.metadata.storage.connector.password", "password", "key", "token", "pwd", "secret", "passphrase", "basicAuthentication", "druid.emitter.kafka.producer.hiddenProperties"]`|

## 主服务器 {#master-server}

本节包含建议的[三服务器配置](../design/architecture.md#druid-servers)中，驻留在主服务器（Coordinator 和 Overlord）上的服务的配置选项。

### Coordinator {#coordinator}

有关 Coordinator 服务的一般信息，请参阅 [Coordinator 服务](../design/coordinator.md)。

#### 静态配置 {#static-configuration}

以下 Coordinator 静态配置可以在 `coordinator/runtime.properties` 文件中定义。

##### Coordinator 服务配置 {#coordinator-service-config}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.host`|当前服务的主机。它用于公告当前服务的位置，使其可被其他服务访问。通常应将其设置为使 `http://${druid.host}/` 确实能够与该服务通信的地址。|`InetAddress.getLocalHost().getCanonicalHostName()`|
|`druid.bindOnHost`|指示服务的内部 Jetty 服务器是否绑定到 `druid.host`。默认为 false，即绑定到所有网络接口。|false|
|`druid.plaintextPort`|实际监听的端口；除非使用了端口映射，否则该端口与 `druid.host` 上的端口相同|8081|
|`druid.advertisedPlaintextPort`|其他服务用于访问该服务的明文端口（如果与 `druid.plaintextPort` 不同），例如当 sidecar 代理位于 Jetty 前面时。未设置或为非正数时，回退为 `druid.plaintextPort`。参见[公告的明文端口](#advertised-plaintext-port)。|`druid.plaintextPort`|
|`druid.tlsPort`|HTTPS 连接器的 TLS 端口，如果设置了 [druid.enableTlsPort](../operations/tls-support.md)，则会使用该配置。如果 `druid.host` 中包含端口，则该端口将被忽略。该值应为非负整数。|8281|
|`druid.service`|服务的名称。在输出指标和告警时，它被用作维度，以区分各个服务。|`druid/coordinator`|
|`druid.labels`|可选的 JSON 对象，包含用于定义服务器自定义标签的键值对。这些标签会显示在 Web 控制台的“Services”标签页下。示例：`druid.labels={"location":"Airtrunk"}` 或 `druid.labels.location=Airtrunk`|`null`|

##### Coordinator 运行 {#coordinator-operation}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.coordinator.period`|Coordinator 的运行周期。Coordinator 的工作方式是：在内存中维护当前的全局状态，并定期检查“已使用”段的集合以及正在提供服务的段，从而决定数据拓扑是否需要做出任何变更。该属性设置每次运行之间的间隔。|`PT60S`|
|`druid.coordinator.startDelay`|Coordinator 的运行基于一个假设：它在运行时拥有关于全局状态的最新视图。然而，当前的 ZooKeeper 交互代码的编写方式，使 Coordinator 无法确定地知道自己是否已加载完当前的全局状态。此延迟是一种变通方法，用于给它足够的时间，使其相信已经获得了所有数据。|`PT300S`|
|`druid.coordinator.load.timeout`|Coordinator 将段分配给 Historical 服务时的超时时长。|`PT15M`|
|`druid.coordinator.balancer.strategy`|Coordinator 用于在某个 tier 的 Historical 服务器之间分配段的[均衡策略](../design/coordinator.md#balancing-segments-in-a-tier)。`cost` 策略通过最小化代价函数来分配段；`diskNormalized` 在预计磁盘利用率阈值内使用常规代价，并对超出该阈值的候选者进行指数级惩罚；`random` 则随机分配段。|`cost`|
|`druid.coordinator.balancer.diskNormalized.utilizationThreshold`|仅当 `druid.coordinator.balancer.strategy` 为 `diskNormalized` 时使用。在应用指数级利用率惩罚之前，策略会忽略的预计磁盘利用率差值。取值为 `0.05` 时，与利用率最低的候选者相差 5 个百分点以内的候选者按常规代价排序，而超出该范围的候选者会按超出的利用率差值受到指数级惩罚。必须在 `(0.0, 1.0)` 范围内。|`0.05`|
|`druid.coordinator.loadqueuepeon.http.repeatDelay`|负载队列 peon 的启动和重复延迟（毫秒）。负载队列 peon 管理任意服务器上的段加载/删除队列。|1 minute|
|`druid.coordinator.loadqueuepeon.http.batchSize`|在一次 HTTP 请求中批量处理的段加载/删除请求数量。注意，该值必须小于或等于 Historical 服务上的 `druid.segmentCache.numLoadingThreads` 配置。如果未配置该值，Coordinator 将使用相应服务器的 `numLoadingThreads` 值。| `druid.segmentCache.numLoadingThreads` |
|`druid.coordinator.asOverlord.enabled`|布尔值，指示该 Coordinator 服务是否同时充当 Overlord。该配置允许用户无需部署任何独立的 Overlord 服务，从而简化 Druid 集群。设置为 true 时，可通过 `http://coordinator-host:port/console.html` 访问 Overlord 控制台。|false|

##### 数据管理 {#data-management}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.coordinator.period.indexingPeriod`|Coordinator 执行数据管理职责的运行周期，包括启动压缩任务以及清理未使用的数据。建议将该值设置为长于 `druid.manager.segments.pollDuration`。|`PT1800S`（30 分钟）|
|`druid.coordinator.kill.pendingSegments.on`|布尔标志，表示 Coordinator 是否清理元数据存储中 `pendingSegments` 表的旧条目。设置为 true 时，Coordinator 会检查最近完成的任务的创建时间。如果不存在已完成的任务，则查找最早的运行中/待处理/等待中任务的创建时间。找到创建时间后，对于不在 `killPendingSegmentsSkipList` 中的所有数据源（参见[动态配置](#dynamic-configuration)），Coordinator 会请求 Overlord 清理 `pendingSegments` 表中比所找到的创建时间早 1 天或更久的条目。该操作将根据指定的 `druid.coordinator.period.indexingPeriod` 定期执行。|true|
|`druid.coordinator.kill.on`|**已弃用**，请改用 [Overlord 上未使用段的自动 kill](#auto-kill-unused-segments)。布尔标志，用于启用 Coordinator 提交针对未使用段的 kill 任务，并将其从元数据存储和深度存储中永久删除。|false|
|`druid.coordinator.kill.period`|**已弃用**，仅适用于已弃用的 `druid.coordinator.kill.on`。向索引服务发送 kill 任务的频率。该值必须大于或等于 `druid.coordinator.period.indexingPeriod`。仅在启用 kill 时生效。|与 `druid.coordinator.period.indexingPeriod` 相同|
|`druid.coordinator.kill.durationToRetain`|**已弃用**，仅适用于已弃用的 `druid.coordinator.kill.on`。以 ISO 8601 格式表示的、相对于当前时间的时长，用于确定需要保留的段的数据时间间隔。当 `druid.coordinator.kill.on` 为 true 时，任何数据时间间隔结束于 `now - durationToRetain` 之前的段都可以被永久删除。例如，如果 `durationToRetain` 设置为 `P90D`，则时间间隔结束于 90 天前的未使用段都可以被删除。如果 `durationToRetain` 设置为负的 ISO 8601 周期，则时间间隔结束于 `now - durationToRetain` 之前的未来时间间隔的段也可以被删除。|`P90D`|
|`druid.coordinator.kill.ignoreDurationToRetain`|**已弃用**，仅适用于已弃用的 `druid.coordinator.kill.on`。用于覆盖 `druid.coordinator.kill.durationToRetain`，告诉 Coordinator 在删除未使用段时不考虑其数据时间间隔的结束日期。为 true 时，Coordinator 会将所有未使用段都视为可删除。|false|
|`druid.coordinator.kill.bufferPeriod`|**已弃用**，仅适用于已弃用的 `druid.coordinator.kill.on`。段在被标记为未使用后，必须经过的时长，才能被从元数据和深度存储中永久删除。该时长可作为缓冲期，以防数据在被标记为未使用后又被需要，从而避免数据丢失。|`P30D`|
|`druid.coordinator.kill.maxSegments`|**已弃用**，仅适用于已弃用的 `druid.coordinator.kill.on`。每个 kill 任务删除的未使用段数量。该数量必须大于 0。仅当 `druid.coordinator.kill.on=true` 时生效。|100|
|`druid.coordinator.kill.maxInterval`|**已弃用**，仅适用于已弃用的 `druid.coordinator.kill.on`。每个 kill 任务删除的段的最大时间间隔，以 [ISO 8601 时长](https://en.wikipedia.org/wiki/ISO_8601#Durations)表示。设置为零（例如 `PT0S`）表示不限制。仅当 `druid.coordinator.kill.on=true` 时生效。|`P30D`|
|`druid.coordinator.server.maxConcurrentRequests`|同时处理的非豁免 Coordinator API 路径请求的最大数量。超出该数量的请求会短暂排队，如果在此期间没有空闲槽位，则以 HTTP 503 拒绝。Leader 端点（`/leader`、`/isLeader`）以及不匹配的路径（例如 `/status/*`）永远不会被限流。该配置可防止繁重或过多的调用（例如大规模的 `/loadstatus`、`/metadata/segments` 或 `/intervals` 扫描）耗尽 Jetty 线程池。注意：该路径同时承载周期性的内部控制平面流量（段交接检查、Historical 引导、lookup 和规则同步），因此将其设置得过低可能会限制这些流量并降低集群性能；不建议降低默认值。将其设置为任何 `<= 0` 的值（例如 `-1`）可完全禁用 QoS 过滤。|`max(1, max(serverHttpNumThreads - 4, serverHttpNumThreads * 0.8))`|

##### 元数据管理 {#metadata-management}

|属性|描述|是否必需|默认值|
|--------|-----------|---------|-------|
|`druid.coordinator.period.metadataStoreManagementPeriod`|以 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 时长格式表示的元数据管理任务运行频率。|否 | `PT1H`|
|`druid.coordinator.kill.supervisor.on`|布尔值，表示是否启用自动删除已终止的 supervisor。设置为 true 时，Coordinator 会定期从元数据存储的 supervisor 表中删除已终止的 supervisor。| 否 |true|
|`druid.coordinator.kill.supervisor.period`|以 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 时长格式表示的自动删除已终止 supervisor 的频率。该值必须大于或等于 `druid.coordinator.period.metadataStoreManagementPeriod`。仅当 `druid.coordinator.kill.supervisor.on` 设置为 true 时生效。| 否| `P1D`|
|`druid.coordinator.kill.supervisor.durationToRetain`|以 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 时长格式表示的、从创建时间起需要保留已终止 supervisor 的时长。仅当 `druid.coordinator.kill.supervisor.on` 设置为 true 时生效。| 若 `druid.coordinator.kill.supervisor.on` 设置为 true，则为是。| `P90D`|
|`druid.coordinator.kill.audit.on`|布尔值，表示是否启用自动删除审计日志。设置为 true 时，Coordinator 会定期从元数据存储的审计表中删除审计日志。| 否 | True|
|`druid.coordinator.kill.audit.period`|以 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 时长格式表示的自动删除审计日志的频率。该值必须大于或等于 `druid.coordinator.period.metadataStoreManagementPeriod`。仅当 `druid.coordinator.kill.audit.on` 设置为 true 时生效。| 否| `P1D`|
|`druid.coordinator.kill.audit.durationToRetain`|以 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 时长格式表示的、从创建时间起需要保留审计日志的时长。仅当 `druid.coordinator.kill.audit.on` 设置为 true 时生效。| 若 `druid.coordinator.kill.audit.on` 设置为 true，则为是。| `P90D`|
|`druid.coordinator.kill.compaction.on`|布尔值，表示是否启用自动删除压缩配置。设置为 true 时，Coordinator 会定期从元数据存储的配置表中删除不活跃数据源（即没有已使用段和未使用段的数据源）的压缩配置。| 否 |True|
|`druid.coordinator.kill.compaction.period`|以 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 时长格式表示的自动删除压缩配置的频率。该值必须大于或等于 `druid.coordinator.period.metadataStoreManagementPeriod`。仅当 `druid.coordinator.kill.compaction.on` 设置为 true 时生效。| 否| `P1D`|
|`druid.coordinator.kill.rule.on`|布尔值，表示是否启用自动删除规则。设置为 true 时，Coordinator 会定期从元数据存储的规则表中删除不活跃数据源（即没有已使用段和未使用段的数据源）的规则。| 否 | True|
|`druid.coordinator.kill.rule.period`|以 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 时长格式表示的自动删除规则的频率。该值必须大于或等于 `druid.coordinator.period.metadataStoreManagementPeriod`。仅当 `druid.coordinator.kill.rule.on` 设置为 true 时生效。| 否| `P1D`|
|`druid.coordinator.kill.rule.durationToRetain`|以 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 时长格式表示的、从创建时间起需要保留规则的时长。仅当 `druid.coordinator.kill.rule.on` 设置为 true 时生效。| 若 `druid.coordinator.kill.rule.on` 设置为 true，则为是。| `P90D`|
|`druid.coordinator.kill.datasource.on`|布尔值，表示是否启用自动删除数据源元数据（注意：数据源元数据仅存在于由 supervisor 创建的数据源中）。设置为 true 时，Coordinator 会定期从元数据存储的数据源表中删除已终止 supervisor 的数据源元数据。| 否 | True|
|`druid.coordinator.kill.datasource.period`|以 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 时长格式表示的自动删除数据源元数据的频率。该值必须大于或等于 `druid.coordinator.period.metadataStoreManagementPeriod`。仅当 `druid.coordinator.kill.datasource.on` 设置为 true 时生效。| 否| `P1D`|
|`druid.coordinator.kill.datasource.durationToRetain`|以 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 时长格式表示的、从创建时间起需要保留数据源元数据的时长。仅当 `druid.coordinator.kill.datasource.on` 设置为 true 时生效。| 若 `druid.coordinator.kill.datasource.on` 设置为 true，则为是。| `P90D`|
|`druid.coordinator.kill.segmentSchema.on`|布尔值，表示是否启用自动删除未使用的段 schema。设置为 true 时，Coordinator 会定期识别未被任何已使用段引用的段 schema，并将其标记为未使用。这些未使用的 schema 会在之后被删除。仅当启用了[集中式数据源 schema](#centralized-datasource-schema-experimental) 功能时生效。| 否 | True|
|`druid.coordinator.kill.segmentSchema.period`|以 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 时长格式表示的自动删除段 schema 的频率。该值必须大于或等于 `druid.coordinator.period.metadataStoreManagementPeriod`。仅当 `druid.coordinator.kill.segmentSchema.on` 设置为 true 时生效。| 否| `P1D`|
|`druid.coordinator.kill.segmentSchema.durationToRetain`|以 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 时长格式表示的、从被标记为未使用的时间起需要保留段 schema 的时长。仅当 `druid.coordinator.kill.segmentSchema.on` 设置为 true 时生效。| 若 `druid.coordinator.kill.segmentSchema.on` 设置为 true，则为是。| `P90D`|

##### 段管理 {#segment-management}

|属性|可能的值|描述|默认值|
|--------|---------------|-----------|-------|
|`druid.coordinator.segment.awaitInitializationOnStart`|true 或 false|Coordinator 在启动前是否等待其段视图完全初始化。如果设置为 'true'，则在服务器视图初始化完成之前，Coordinator 的 HTTP 服务器不会启动，Coordinator 也不会公告自己可用。|true|

##### 元数据获取 {#metadata-retrieval}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.manager.config.pollDuration`|管理器轮询配置表以获取更新的频率。|`PT1M`|
|`druid.manager.segments.pollDuration`|Coordinator 轮询活动段集合更新的时间间隔。通常决定了 Coordinator 发现新段可能存在的延迟时长。|`PT1M`|
|`druid.manager.segments.useIncrementalCache`|表示段元数据增量缓存的使用模式。该缓存相比 Coordinator 目前采用的轮询机制有性能提升，因为它只获取已更新段的负载。可用的缓存模式有：(a) `never`：禁用增量缓存。(b) `always`：启用增量缓存。服务启动会被阻塞，直到缓存至少与元数据存储同步一次。(c) `ifSynced`：启用缓存。此模式不会阻塞服务启动，是保留 Coordinator 现有行为的一种方式。如果增量缓存处于 `always` 或 `ifSynced` 模式，成为 leader 后，从缓存读取的操作会阻塞，直到缓存至少与元数据存储同步一次。Coordinator 从不写入该缓存。|`ifSynced`|
|`druid.manager.rules.pollDuration`|Coordinator 轮询活动规则集合更新的时间间隔。通常决定了 Coordinator 发现规则可能存在的延迟时长。|`PT1M`|
|`druid.manager.rules.defaultRule`|集群的默认规则|`_default`|
|`druid.manager.rules.alertThreshold`|轮询失败后，经过多长时间应发出告警。|`PT10M`|

#### 动态配置 {#dynamic-configuration}

Coordinator 提供了动态配置，可在不重启服务的情况下实时调整某些行为。
你可以使用 [Web 控制台](../operations/web-console.md)（推荐）或通过 [Coordinator 动态配置 API](../api-reference/dynamic-configuration-api.md#coordinator-dynamic-configuration) 配置这些参数。

下表列出了 Coordinator 的动态配置属性。

|属性|描述|默认值|
|--------|-----------|-------|
|`millisToWaitBeforeDeleting`|Coordinator 需要成为 leader 多长时间，才能开始在元数据存储中将被覆盖的段标记为未使用。| 900000（15 分钟）|
|`maxOvershadowedSegmentsToMarkUnusedPerRun`|Coordinator 在一次运行中最多标记为未使用的被覆盖段数量。剩余的被覆盖段将在后续运行中标记为未使用。|50000|
|`smartSegmentLoading`|启用["智能"段加载模式](#smart-segment-loading)，该模式会动态计算多个属性的最优值，以最大化 Coordinator 的性能。|true|
|`maxSegmentsToMove`|任意时刻可以在某个 Historical tier 中移动的段的最大数量。|100|
|`replicantLifetime`|一个段在 Historical 的加载队列中可等待的最大 Coordinator 运行次数，超过后 Druid 会发出告警。|15|
|`replicationThrottleLimit`|在单次 Coordinator 运行中，可分配给某个 Historical tier 的段副本的最大数量。该属性可防止 Historical 服务在加载集群中已可用段的额外副本时不堪重负。|500|
|`balancerComputeThreads`|段均衡期间计算段移动成本所使用的线程池大小。如果你的段数量很多，并且段移动开始停滞，可以考虑增大该值。|`num_cores` / 2|
|`killDataSourceWhitelist`|**已弃用**，仅适用于已弃用的 `druid.coordinator.kill.on`。当 `druid.coordinator.kill.on` 为 true 时，可为其发出 kill 任务的特定数据源列表。可以是逗号分隔的数据源名称列表，也可以是 JSON 数组。如果 `killDataSourceWhitelist` 为空，Coordinator 会为所有数据源发出 kill 任务。|none|
|`killTaskSlotRatio`|**已弃用**，仅适用于已弃用的 `druid.coordinator.kill.on`。允许用于 kill 任务的可用任务槽总数的比例（如适用，包括自动扩缩容）。该值必须在 0 到 1 之间。仅适用于由 Coordinator 的自动 kill 职责自动生成的 kill 任务，该职责在 `druid.coordinator.kill.on` 为 true 时启用。|0.1|
|`maxKillTaskSlots`|**已弃用**，仅适用于已弃用的 `druid.coordinator.kill.on`。允许用于 kill 任务的最大任务数。该限制仅适用于由 Coordinator 的自动 kill 职责自动生成的 kill 任务，该职责在 `druid.coordinator.kill.on` 为 true 时启用。|`Integer.MAX_VALUE`，即无限制|
|`killPendingSegmentsSkipList`|当 `druid.coordinator.kill.pendingSegments.on` 为 true 时，_不_清理其 pendingSegments 的数据源列表。可以是逗号分隔的数据源列表，也可以是 JSON 数组。|none|
|`maxSegmentsInNodeLoadingQueue`|任意给定服务器的加载队列中允许的最大段数量。例如，如果集群中存在加载较慢的节点，或者需要复制到某个特定节点的段过多（即更倾向于更快加载，而非更好的段分布），可以使用此参数加快加载速度。最优值取决于段的加载速度、可接受的复制时间以及节点数量。|500|
|`useRoundRobinSegmentAssignment`|布尔标志，表示是否以轮询方式将段分配给 Historical 服务。禁用时，段分配使用所选的均衡策略完成。启用后，可以加快段分配速度，并将均衡工作延后，由均衡器（基于均衡策略）逐步将段移动到最优位置。|true|
|`decommissioningNodes`|要下线的 Historical 服务器列表。Coordinator 不会向下线中的服务器分配新段，段会以 `maxSegmentsToMove` 指定的最大速率从这些服务器迁移到未下线的服务器上。|none|
|`pauseCoordination`|布尔标志，表示 Coordinator 是否应执行其协调集群的各项职责。设置为 true 时，会暂停所有协调工作，但 API 仍保持可用。被暂停的职责包括所有实现 `CoordinatorDuty` 接口的类。这些职责包括：段均衡、段压缩、为未使用段提交 kill 任务（如果已启用）、记录集群中的已使用段、标记新产生的未使用段或被覆盖段、为已使用段匹配并执行加载/删除规则，以及从 Historical 服务器上卸载不再标记为已使用的段。管理员可能希望暂停协调的一个例子是：他们需要在停机期间对 HDFS NameNode 进行深度存储维护，并且不希望 Coordinator 在维护完成、深度存储重新被宣布可用之前，指示 Historical 节点向 NameNode 发起 API 请求。|false|
|`turboLoadingNodes`|实验性功能。要置于 turbo 加载模式的 Historical 服务器列表。这些服务器使用引导线程池加载段，可能会以查询性能为代价。仅当 `druid.segmentCache.numBootstrapThreads` 设置得高于 `druid.segmentCache.numLoadingThreads` 时，turbo 加载才会提高加载并发度。对于 `turboLoadingNodes` 中指定的服务器，会忽略 `druid.coordinator.loadqueuepeon.http.batchSize`，Coordinator 将使用相应的 `druid.segmentCache.numBootstrapThreads` 值作为批大小，与该服务器的 turbo 加载线程数保持一致。如果未设置 `druid.segmentCache.numBootstrapThreads`，则 turbo 加载线程数和 Coordinator 的批大小都会使用 `druid.segmentCache.numLoadingThreads`。<br/>请谨慎使用此配置。待相应 Historical 上的段加载完成后，所有服务器最终都应从该列表中移除。|none|
|`cloneServers`|实验性功能。从目标 Historical 服务器到其应复制的源 Historical 服务器的映射。目标 Historical 不参与常规的段分配或均衡。Coordinator 会将分配给源 Historical 的任何段同步镜像到目标 Historical 上，使目标成为源的完整副本。目标 Historical 上的段也不计入副本数量。如果源服务器消失，目标将保持源服务器最后已知的状态，直到从配置中移除为止。<br/>请谨慎使用此配置。待相应 Historical 达到所需状态后，所有服务器最终都应从该列表中移除。|none|
|`cloneSyncCriteria`|实验性功能。定义克隆 Historical 何时被视为已与其源服务器“同步”的条件。该条件是“待同步”段的数量和百分比的函数，即源服务器上已加载但目标服务器上仍在加载的段。尚未在源服务器上加载的段不影响同步状态。|参见下方字段。|
|`cloneSyncCriteria.maxSegmentsPendingSync`|实验性功能。`cloneSyncCriteria` 下的子字段。要使克隆被视为已与其源服务器“同步”，待同步段的数量必须小于或等于该值。|100|
|`cloneSyncCriteria.maxPercentPendingSync`|实验性功能。`cloneSyncCriteria` 下的子字段。要使克隆被视为已与其源服务器“同步”，待同步段的百分比必须小于或等于该值。|1|
|`historicalTierAliases`|从虚拟 tier 名称到其展开的真实 Historical tier 名称集合的映射。当某个加载/删除规则引用虚拟别名 tier 时，Coordinator 会将其替换为对应的真实 tier，每个 tier 都独立获得完整的副本数。别名键本身永远不会直接加载数据。例如，`{"hot": ["hot_1", "hot_2"]}` 会使规则 `{"hot": 2}` 在 `hot_1` 和 `hot_2` 上各加载 2 个副本；`hot` 不会直接分配任何数据。如果某个别名值 tier 没有服务器，则会触发常规的无效 tier 告警。如果规则已为同时作为别名值出现的某个 tier 指定了明确的副本数，则以明确的副本数为准。集合内的重复 tier 名称会被忽略。虚拟别名 tier 不能同时是物理 tier，且一个物理 tier 不能属于多个别名。<br/>在修改引用别名的任何加载或删除规则之前，务必先更改此映射；在删除别名本身之前，务必先删除引用该别名的规则。Coordinator 独立读取动态配置和保留规则，因此，引用了配置中未定义的虚拟 tier 的规则会被解析为一个没有服务器的 tier，Coordinator 会为该别名背后真实 tier 上的副本排队删除操作。|none|

##### 智能段加载 {#smart-segment-loading}

`smartSegmentLoading` 模式简化了段加载和均衡的 Coordinator 配置。
如果启用此模式，请不要为下表中的属性提供值，因为 Coordinator 会自动计算这些值。
Druid 会根据集群的当前状态计算这些值，以优化 Coordinator 的性能。

启用 `smartSegmentLoading` 模式后，Druid 会忽略你为以下属性提供的任何值。

|属性|计算值|描述|
|--------|--------------|-----------|
|`useRoundRobinSegmentAssignment`|true|加快段分配速度。|
|`maxSegmentsInNodeLoadingQueue`|0|取消加载队列大小的限制。|
|`replicationThrottleLimit`|已使用段数量的 5%，最小值为 100|防止 Historical 仅间歇性消失时进行过于激进的复制。|
|`replicantLifetime`|60|允许段在加载队列中等待约一小时（假设 Coordinator 运行周期为 1 分钟），之后才会发出告警。在 `smartSegmentLoading` 模式下，加载队列不受大小限制。因此，即使对应服务器加载较慢，段也可能被分配到加载队列中。|
|`maxSegmentsToMove`|已使用段数量的 2%，最小值为 100，最大值为 1000|确保集群中始终有一些段在移动，以保持良好的均衡。最大值可以限制 Coordinator 的运行时长。|
|`balancerComputeThreads`|`num_cores` / 2|确保有足够的线程执行均衡计算，同时不会占用 Coordinator 的全部资源。|

禁用 `smartSegmentLoading` 时，Druid 将使用这些属性的已配置值。
只有当你希望显式设置上述任一属性的值时，才应禁用 `smartSegmentLoading`。

##### Lookup 动态配置 {#lookups-dynamic-configuration}

这些配置选项用于控制 Coordinator 的 lookup 管理。有关影响 lookup 分发的配置，请参阅 [lookup 动态配置](../querying/lookups.md#dynamic-configuration)。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.manager.lookups.hostTimeout`|在将某个服务的 `GET` 或 `POST` 请求视为失败之前，等待其完成的时长。|`PT2S`|
|`druid.manager.lookups.allHostTimeout`|在一个管理周期内，等待所有服务的 lookup 管理完成的时长，超时则将该周期视为失败。|`PT15M`|
|`druid.manager.lookups.threadPoolSize`|可以同时管理的服务数量（并发的 `GET` 和 `POST` 请求数）。超出该限制的请求会在队列中等待，直到有空闲槽位。|10|
|`druid.manager.lookups.period`|检查配置变更的时间间隔，单位为毫秒。|120000（2 分钟）|

##### 自动压缩动态配置 {#automatic-compaction-dynamic-configuration}

你可以使用[自动压缩 API](../api-reference/automatic-compaction-api.md) 动态设置或更新[自动压缩](../data-management/automatic-compaction.md)属性，无需重启 Coordinator。

有关段压缩的详细信息，请参阅[段大小优化](../operations/segment-optimization.md)。

你可以通过以下属性配置自动压缩：

|属性|描述|是否必需|
|--------|-----------|--------|
|`type`|压缩 schema 的来源。`inline` 表示在此配置中声明 schema，使用下面的 schema 属性。`catalog` 表示每次运行时都从数据源的[目录](../development/extensions-core/catalog.md)表定义中读取 schema，且不接受任何 schema 属性；参见[基于目录的压缩](../development/extensions-core/catalog.md#catalog-based-compaction)。|否（默认为 `inline`）|
|`dataSource`|要压缩的数据源名称。|是|
|`taskPriority`|压缩任务的[优先级](../ingestion/tasks.md#lock-priority)。|否（默认为 25）|
|`inputSegmentSizeBytes`|每个压缩任务处理的段总字节数上限。由于一个时间块必须被完整处理，如果某个时间块的段总字节数超过该参数，则不会对该时间块运行压缩。|否（默认为 100,000,000,000,000，即 100TB）|
|`skipOffsetFromLatest`|以 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 时长格式表示的、用于搜索待压缩段的偏移量。强烈建议为实时数据源设置该值。参见[压缩时的数据处理](../data-management/compaction.md#data-handling-with-compaction)。|否（默认为 "P1D"）|
|`skipIntervals`|需要从压缩中排除的时间间隔列表。与这些时间间隔存在重叠的任何候选压缩时间间隔都会被跳过。参见[跳过特定时间间隔的压缩](../data-management/automatic-compaction.md#skip-compaction-for-specific-intervals)。|否|
|`tuningConfig`|压缩任务的调优配置。参见下方的[自动压缩 tuningConfig](#automatic-compaction-tuningconfig)。|否|
|`taskContext`|压缩任务的[任务上下文](../ingestion/tasks.md#context-parameters)。|否|
|`granularitySpec`|自定义 `granularitySpec`。参见[自动压缩 granularitySpec](#automatic-compaction-granularityspec)。|否|
|`dimensionsSpec`|自定义 `dimensionsSpec`。参见[自动压缩 dimensionsSpec](#automatic-compaction-dimensionsspec)。|否|
|`transformSpec`|自定义 `transformSpec`。参见[自动压缩 transformSpec](#automatic-compaction-transformspec)。|否|
|`metricsSpec`|自定义的 [`metricsSpec`](../ingestion/ingestion-spec.md#metricsspec)。无论是否指定 `metricsSpec`，压缩任务都会保留已有的所有指标。如果指定了 `metricsSpec`，Druid 不会对已经具有相应指标的行重新应用与 `metricsSpec` 中指定的指标名称匹配的任何聚合器。对于尚未具有 `metricsSpec` 中指定指标的行，Druid 会在源列上应用该指标聚合器，然后照常跨段合并指标。如果未指定 `metricsSpec`，Druid 会自动发现现有段中的指标，并跨段合并同名的现有指标。同名指标的聚合器被假定可以跨段合并，否则压缩任务可能会失败。|否|
|`ioConfig`|压缩任务的 IO 配置。参见[自动压缩 ioConfig](#automatic-compaction-ioconfig)。|否|

自动压缩配置示例：

```json
{
  "dataSource": "wikiticker",
  "granularitySpec" : {
    "segmentGranularity" : "none"
  }
}
```

当更高优先级的任务导致 Druid 撤销压缩任务的锁时，压缩任务会失败。默认情况下，摄取等实时任务的优先级高于压缩任务。压缩任务与实时任务之间频繁的冲突可能导致 Coordinator 的自动压缩陷入停滞。
使用 Kafka 和 Kinesis 进行流式摄取时，可能会遇到此问题，因为它们会摄取延迟到达的数据。

为缓解此问题，请将 `skipOffsetFromLatest` 设置为足够大的值，使新到达的数据通常落在距离当前时间的偏移量之外。这样就可以避免压缩任务与实时摄取任务之间的冲突。
例如，如果你希望跳过最新段结束时间之前 30 天的段，请设置 `"skipOffsetFromLatest": "P30D"`。
更多信息请参阅[避免与摄取冲突](../data-management/automatic-compaction.md#avoid-conflicts-with-ingestion)。

###### 自动压缩 tuningConfig {#automatic-compaction-tuningconfig}

自动压缩支持[并行任务 tuningConfig](../ingestion/native-batch.md#tuningconfig)的一个子集。

下表列出了自动压缩支持的配置。

|属性|描述|是否必需|
|--------|-----------|--------|
|type|任务类型。如果使用 Coordinator 职责进行自动压缩，请将其设置为 `index_parallel`。如果使用压缩 supervisor，请将其设置为 `autocompact`。|是|
|`maxRowsInMemory`|用于确定何时应将中间持久化写入磁盘。通常用户无需设置该值，但根据数据特点，如果行的字节数较小，用户可能不希望在内存中存储一百万行，此时应设置该值。|否（默认为 1000000）|
|`maxBytesInMemory`|用于确定何时应将中间持久化写入磁盘。通常该值由系统内部计算，用户无需设置。该值表示在持久化之前，在堆内存中聚合的字节数。它基于对内存使用的粗略估计，而非实际使用量。索引的最大堆内存使用量为 `maxBytesInMemory` *（2 + `maxPendingPersists`）|否（默认为 JVM 最大内存的 1/6）|
|`splitHintSpec`|用于提示控制每个第一阶段任务读取的数据量。该提示可能会被忽略，具体取决于输入源的实现。更多详情请参阅[拆分提示规范](../ingestion/native-batch.md#split-hint-spec)。|否（默认为基于大小的拆分提示规范）|
|`partitionsSpec`|定义如何在每个时间块中对数据进行分区，参见 [`PartitionsSpec`](../ingestion/native-batch.md#partitionsspec)|否（默认为 `dynamic`）|
|`indexSpec`|定义索引时使用的段存储格式选项，参见 [IndexSpec](../ingestion/ingestion-spec.md#indexspec)|否|
|`indexSpecForIntermediatePersists`|定义索引时用于中间持久化临时段的段存储格式选项。可用于禁用中间段的维度/指标压缩，以减少最终合并所需的内存。但是，在中间段被合并到最终发布的段之前，禁用其压缩可能会增加页缓存的使用量。可选值参见 [IndexSpec](../ingestion/ingestion-spec.md#indexspec)。|否|
|`maxPendingPersists`|可以处于待处理但尚未开始状态的持久化的最大数量。如果新的中间持久化会超出此限制，摄取将阻塞，直到当前正在运行的持久化完成。索引的最大堆内存使用量与 `maxRowsInMemory` *（2 + `maxPendingPersists`）成比例。|否（默认为 0，即一次持久化可以与摄取并行运行，且不排队）|
|`pushTimeout`|推送段时等待的毫秒数。必须 >= 0，其中 0 表示无限期等待。|否（默认为 0）|
|`segmentWriteOutMediumFactory`|创建段时使用的段写出介质。参见 [SegmentWriteOutMediumFactory](../ingestion/native-batch.md#segmentwriteoutmediumfactory)。|否（默认使用 `druid.peon.defaultSegmentWriteOutMediumFactory.type` 的值）|
|`maxNumConcurrentSubTasks`|可以同时并行运行的最大工作任务数。无论当前可用的任务槽有多少，supervisor 任务都会最多生成 `maxNumConcurrentSubTasks` 个工作任务。如果将该值设置为 1，则 supervisor 任务会自行处理数据摄取，而不生成工作任务。如果该值设置得过大，可能会创建过多的工作任务，从而阻塞其他摄取任务。更多详情请参阅[容量规划](../ingestion/native-batch.md#capacity-planning)。|否（默认为 1）|
|`maxRetry`|任务失败时的最大重试次数。|否（默认为 3）|
|`maxNumSegmentsToMerge`|在第二阶段中，单个任务可同时合并的段数量上限。仅用于 `hashed` 或 `single_dim` partitionsSpec。|否（默认为 100）|
|`totalNumMergeTasks`|当 `partitionsSpec` 设置为 `hashed` 或 `single_dim` 时，合并阶段用于合并段的任务总数。|否（默认为 10）|
|`taskStatusCheckPeriodMs`|检查正在运行任务状态的轮询周期，单位为毫秒。|否（默认为 1000）|
|`chatHandlerTimeout`|工作任务上报已推送段的超时时间。|否（默认为 PT10S）|
|`chatHandlerNumRetries`|工作任务上报已推送段的重试次数。|否（默认为 5）|
|`engine`|压缩所使用的引擎。可以是 `native` 或 `msq`。`msq` 使用 MSQ 任务引擎，且仅在[压缩 supervisor](../data-management/automatic-compaction.md#auto-compaction-using-compaction-supervisors) 中受支持。|否（默认为 native）|

###### 自动压缩 granularitySpec {#automatic-compaction-granularityspec}

|字段|描述|是否必需|
|-----|-----------|--------|
|`segmentGranularity`|段粒度的时间分块周期。默认为 'null'，即保留原始段粒度。接受所有[查询粒度](../querying/granularities.md)取值。|否|
|`queryGranularity`|每个段内时间戳存储的精度。默认为 'null'，即保留原始查询粒度。接受所有[查询粒度](../querying/granularities.md)取值。|否|
|`rollup`|是否启用摄取时的 rollup。默认为 null，即保留原始设置。注意，一旦数据经过 rollup，单条记录将无法再恢复。|否|

###### 自动压缩 dimensionsSpec {#automatic-compaction-dimensionsspec}

|字段|描述|是否必需|
|-----|-----------|--------|
|`dimensions`|维度名称或对象的列表。默认为 null，即保留原始维度。注意，设置此项会导致之前使用 `dimensionExclusions` 手动压缩的段被再次压缩。|否|

###### 自动压缩 transformSpec {#automatic-compaction-transformspec}

|字段|描述|是否必需|
|-----|-----------|--------|
|`filter`|在压缩期间有条件地过滤输入行。只有通过过滤器的行才会包含在压缩后的段中。可以使用 Druid 的任何标准[查询过滤器](../querying/filters.md)。默认为 null，即不过滤任何行。|否|

###### 自动压缩 ioConfig {#automatic-compaction-ioconfig}

自动压缩支持[并行任务 ioConfig](../ingestion/native-batch.md)的一个子集。
以下列出了自动压缩支持的配置。

|属性|描述|默认值|是否必需|
|--------|-----------|-------|--------|
|`dropExisting`|如果为 `true`，则压缩任务在发布新段和 tombstone 时，会替换被压缩段的整体时间间隔完全包含的所有现有段。如果压缩失败，Druid 不会发布任何段或 tombstone。警告：该功能仍处于 Beta 阶段。注意，更改此配置不会导致时间间隔被重新压缩。|false|否|

### Overlord {#overlord}

有关 Overlord 服务的一般信息，请参阅 [Overlord](../design/overlord.md)。

#### Overlord 静态配置 {#overlord-static-configuration}

以下 Overlord 静态配置可以在 `overlord/runtime.properties` 文件中定义。

##### Overlord 服务配置 {#overlord-service-configs}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.host`|当前服务的主机。它用于公告当前服务的位置，使其可被其他服务访问。通常应将其设置为使 `http://${druid.host}/` 确实能够与该服务通信的地址。|`InetAddress.getLocalHost().getCanonicalHostName()`|
|`druid.bindOnHost`|指示服务的内部 Jetty 服务器是否绑定到 `druid.host`。默认为 false，即绑定到所有网络接口。|false|
|`druid.plaintextPort`|实际监听的端口；除非使用了端口映射，否则该端口与 `druid.host` 上的端口相同。|8090|
|`druid.advertisedPlaintextPort`|其他服务用于访问该服务的明文端口（如果与 `druid.plaintextPort` 不同），例如当 sidecar 代理位于 Jetty 前面时。未设置或为非正数时，回退为 `druid.plaintextPort`。参见[公告的明文端口](#advertised-plaintext-port)。|`druid.plaintextPort`|
|`druid.tlsPort`|HTTPS 连接器的 TLS 端口，如果设置了 [druid.enableTlsPort](../operations/tls-support.md)，则会使用该配置。如果 `druid.host` 中包含端口，则该端口将被忽略。该值应为非负整数。|8290|
|`druid.service`|服务的名称。在输出指标和告警时，它被用作维度，以区分各个服务。|`druid/overlord`|
|`druid.labels`|可选的 JSON 对象，包含用于定义服务器自定义标签的键值对。这些标签会显示在 Web 控制台的“Services”标签页下。示例：`druid.labels={"location":"Airtrunk"}` 或 `druid.labels.location=Airtrunk`|`null`|

##### Overlord 运行配置 {#overlord-operations}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.indexer.runner.type`|指示任务应使用 `local` 在本地运行，还是使用 `httpRemote` 在分布式环境中运行。分布式部署推荐使用 `httpRemote`，它通过 HTTP 与 Middle Manager 交互。|`httpRemote`|
|`druid.indexer.server.maxConcurrentActions`|Overlord 同时处理的并发操作请求（例如获取锁、创建段、获取段等）的最大数量。这可以防止线程耗尽，同时保证仍能访问健康检查端点。设置为 `0` 可完全禁用服务质量过滤。如果未指定，默认为 `max(1, max(serverHttpNumThreads - 4, serverHttpNumThreads * 0.8))`。|`max(1, max(serverHttpNumThreads - 4, serverHttpNumThreads * 0.8))`|
|`druid.indexer.storage.type`|指示传入任务应存储在本地（堆内）还是元数据存储中。可选值为 `local` 或 `metadata`。`local` 主要用于内部测试，而生产环境推荐使用 `metadata`，因为将传入任务存储在元数据存储中，可以在 Overlord 发生故障时恢复任务。|`local`|
|`druid.indexer.storage.recentlyFinishedThreshold`|保存任务结果的时长。默认为 24 小时。如果一天中有数百个任务在运行，可以考虑增大该阈值。|`PT24H`|
|`druid.indexer.tasklock.forceTimeChunkLock`|设置为 true 时，将强制所有任务使用时间块锁。如果未设置，每个任务会自动选择要使用的锁类型，并可能选择已弃用的段锁。该配置可通过在[任务上下文](../ingestion/tasks.md#context-parameters)中设置 `forceTimeChunkLock` 来覆盖。有关任务加锁的更多详情，请参阅[任务锁系统](../ingestion/tasks.md#task-lock-system)。|true|
|`druid.indexer.tasklock.batchSegmentAllocation`|设置为 true 时，Druid 会批量执行段分配操作，以提高吞吐量并减少平均 `task/action/run/time`。详情请参阅[批量处理 `segmentAllocate` 操作](../ingestion/tasks.md#batching-segmentallocate-actions)。|true|
|`druid.indexer.tasklock.batchAllocationWaitTime`|Druid 将第一个段分配操作加入批次后，到执行该批次之前等待的毫秒数。这使批次能够容纳更多请求，从而提高平均段分配运行时间。仅当启用 `batchSegmentAllocation` 时，该配置才生效。|0|
|`druid.indexer.tasklock.batchAllocationNumThreads`|用于批量段分配的工作线程数。它表示对于不同的数据源，可以并行处理的分配批次的最大数量。单个数据源的批次始终按顺序处理。仅当启用 `batchSegmentAllocation` 时，该配置才生效。|5|
|`druid.indexer.task.default.context`|应用于提交给 Overlord 的所有任务的默认任务上下文。该配置中的任何默认值既不会覆盖用户提供的上下文值，也不会覆盖 `druid.indexer.tasklock.forceTimeChunkLock`。|空上下文|
|`druid.indexer.queue.maxSize`|同一时间允许的活动任务的最大数量。|`Integer.MAX_VALUE`|
|`druid.indexer.queue.startDelay`|在启动 Overlord 队列管理之前休眠的时长。这有助于让集群有时间重新调整状态（例如在大范围网络故障之后）。|`PT1M`|
|`druid.indexer.queue.restartDelay`|Overlord 队列管理抛出异常后，在重试之前休眠的时长。|`PT30S`|
|`druid.indexer.queue.storageSyncRate`|Overlord 与底层任务持久化机制同步状态的频率。|`PT1M`|
|`druid.indexer.queue.maxTaskPayloadSize`|Overlord 接受的单个任务负载允许的最大字节数。|none（允许任意任务负载大小）|

当 Overlord 使用 `httpRemote` 运行器运行时，以下配置适用。有关本地模式与分布式模式的说明，请参阅 [Overlord 服务](../design/overlord.md)。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.indexer.runner.taskAssignmentTimeout`|任务分配给 Middle Manager 后，抛出错误之前等待的时长。|`PT5M`|
|`druid.indexer.runner.minWorkerVersion`|向其发送任务的最低 Middle Manager 版本。版本号为字符串。它会影响某些操作中的预期行为，例如与 `druid.worker.version` 进行比较。具体来说，版本比较按字典序进行。版本号建议使用 ISO8601 日期格式，以便进行日期比较。|"0"|
|`druid.indexer.runner.parallelIndexTaskSlotRatio`|每个工作节点上可用于并行索引 supervisor 任务的任务槽比例。指定的值必须在 `[0, 1]` 范围内。|1|
|`druid.indexer.runner.taskCleanupTimeout`|Middle Manager 断开连接后，在将任务标记为失败之前等待的时长。|`PT15M`|
|`druid.indexer.runner.pendingTasksRunnerNumThreads`|用于将待处理任务分配给工作节点的线程数，必须至少为 1。|1|
|`druid.indexer.runner.maxRetriesBeforeBlacklist`|Middle Manager 连续失败任务的次数，超过该次数后工作节点会被加入黑名单，必须至少为 1|5|

|`druid.indexer.runner.workerBlackListBackoffTime`|工作节点加入黑名单后，等待多久才会被重新加入白名单。该值应大于 taskBlackListCleanupPeriod 的设置值。|`PT15M`|
|`druid.indexer.runner.workerBlackListCleanupPeriod`|清理线程启动以清理黑名单中工作节点的时间间隔。|`PT5M`|
|`druid.indexer.runner.maxPercentageBlacklistWorkers`|可加入黑名单的工作节点的最大百分比，必须在 0 到 100 之间。|20|

如果启用了自动扩缩容，你可以设置以下额外的配置：

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.indexer.autoscale.strategy`|设置需要自动扩缩容时运行的策略。可选值为 `noop`、`ec2` 或 `gce`。|`noop`|
|`druid.indexer.autoscale.doAutoscale`|设置为 true 时，将启用自动扩缩容。|false|
|`druid.indexer.autoscale.provisionPeriod`|检查是否应添加新 Middle Manager 的频率。|`PT1M`|
|`druid.indexer.autoscale.terminatePeriod`|检查何时应移除 Middle Manager 的频率。|`PT5M`|
|`druid.indexer.autoscale.originTime`|终止周期递增所依据的起始参考时间戳。|`2012-01-01T00:55:00.000Z`|
|`druid.indexer.autoscale.workerIdleTimeout`|工作节点可以空闲（未运行任务）多长时间，之后才会被考虑终止。|`PT90M`|
|`druid.indexer.autoscale.maxScalingDuration`|Overlord 在放弃之前，等待 Middle Manager 出现的时长。|`PT15M`|
|`druid.indexer.autoscale.numEventsToTrack`|需要跟踪的自动扩缩容相关事件（节点创建和终止）的数量。|10|
|`druid.indexer.autoscale.pendingTaskTimeout`|任务处于“待处理”状态多久后，Overlord 会尝试扩容。|`PT30S`|
|`druid.indexer.autoscale.workerVersion`|设置后，自动扩缩容期间将只创建指定版本的节点，并且运行中的旧版本工作节点将被视为无效，从而可以被终止。未设置时，由 `druid.indexer.runner.minWorkerVersion` 决定哪些工作节点有效。|null|
|`druid.indexer.autoscale.workerPort`|Middle Manager 运行所使用的端口。|8080|
|`druid.indexer.autoscale.workerCapacityHint`|在没有任何工作节点运行时，对自动扩缩容器启动的每个工作节点可用任务槽数量的估计值。自动扩缩容器使用该提示值来启动具有足够容量以处理待处理任务的工作节点。未设置或设置为小于等于 0 的值时，自动扩缩容器将改为启动与自动扩缩容配置中 `minNumWorkers` 相等数量的工作节点。自动扩缩容器假定每个工作节点（无论是 Middle Manager 还是 indexer）拥有相同数量的任务槽。因此，当所有工作节点的容量相同（同构容量）时，请将 `autoscale.workerCapacityHint` 设置为与 `druid.worker.capacity` 相等。如果工作节点的容量不同（异构容量），请将该值设置为各工作节点 `druid.worker.capacity` 的平均值。例如，如果两个工作节点的 `druid.worker.capacity=10`，另一个的 `druid.worker.capacity=4`，则设置 `autoscale.workerCapacityHint=8`。仅适用于 `pendingTaskBased` 分配策略。|-1|

##### Supervisor {#supervisors}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.supervisor.healthinessThreshold`|不健康的 supervisor 需要连续成功运行多少次，才会再次被视为健康。|3|
|`druid.supervisor.unhealthinessThreshold`|supervisor 连续失败运行多少次后，会被视为不健康。|3|
|`druid.supervisor.taskHealthinessThreshold`|不健康的 supervisor 需要连续成功的任务数，才会再次被视为健康。|3|
|`druid.supervisor.taskUnhealthinessThreshold`|supervisor 连续失败的任务数达到多少后，会被视为不健康。|3|
|`druid.supervisor.storeStackTrace`|是否存储 supervisor 异常的完整堆栈跟踪，并通过 supervisor 的 `/status` 端点返回。|false|
|`druid.supervisor.maxStoredExceptionEvents`|可通过 supervisor 的 `/status` 端点返回的异常事件最大数量。|`max(healthinessThreshold, unhealthinessThreshold)`|
|`druid.supervisor.idleConfig.enabled`|如果为 `true`，当输入流或 topic 在一段时间内没有数据时，supervisor 可以进入空闲状态。|false|
|`druid.supervisor.idleConfig.inactiveAfterMillis`|当已从输入 topic 读取完所有现有数据，且在 `inactiveAfterMillis` 毫秒内没有发布新数据时，supervisor 会被标记为空闲。|`600_000`|

Overlord 运行属性中的 `druid.supervisor.idleConfig.*` 规范定义了整个集群的默认行为。如需为单个 supervisor 覆盖该行为，请参阅 [Kafka supervisor IOConfig 中的空闲配置](../ingestion/kinesis-ingestion.md#io-configuration)。

##### 段元数据缓存 {#segment-metadata-cache}

以下属性与 Overlord 上的段元数据缓存有关，可用于加快段分配和其他元数据操作。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.manager.segments.useIncrementalCache`|表示段元数据增量缓存的使用模式。可选模式有：(a) `never`：禁用缓存。(b) `always`：读取始终从缓存中进行。服务启动会被阻塞，直到缓存至少与元数据存储同步一次。成为 leader 后，事务会被阻塞，直到缓存至少与元数据存储同步一次。(c) `ifSynced`：仅当缓存已与元数据存储同步时，才从缓存中读取。该模式不会阻塞服务启动或事务。|`ifSynced`|
|`druid.manager.segments.pollDuration`|缓存与元数据存储连续两次同步之间的时长（ISO 8601 格式）。仅当增量缓存使用模式为 `always` 或 `ifSynced` 时使用该属性。|`PT1M`（1 分钟）|

##### 自动删除未使用的段 {#auto-kill-unused-segments}

这些配置与在 Overlord 上运行 [kill 任务](../data-management/delete.md#auto-kill-data-on-the-overlord)的新嵌入式模式有关。
[由 Coordinator 执行的自动删除](../data-management/delete.md#auto-kill-data-using-coordinator-duties)所适用的配置均不会被此功能使用。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.manager.segments.killUnused.enabled`|布尔标志，用于启用对 Overlord 上符合条件的未使用段进行自动删除。该功能仅能在 Overlord 启用[段元数据缓存](#segment-metadata-cache)时使用，并且如果 Coordinator 上已将 `druid.coordinator.kill.on` 设置为 `true`，则不得启用该功能。|`false`|
|`druid.manager.segments.killUnused.bufferPeriod`|ISO8601 时长，段被标记为未使用后，超过该时长将无法再被标记为已使用，并且在 Overlord 上可以进行自动删除。仅当 `druid.manager.segments.killUnused.enabled` 设置为 `true` 时该配置才生效。|`P30D`（30 天）|
|`druid.manager.segments.killUnused.dutyPeriod`|ISO8601 时长，定义将未使用段加入 kill 队列的频率。如果队列中已有部分未使用段，则不会添加新的段。仅当 `druid.manager.segments.killUnused.enabled` 设置为 `true` 时该配置才生效。|`PT1H`（1 小时）|
|`druid.manager.segments.killUnused.maxSegmentsToKill`|单个周期内可以加入 kill 队列的未使用段的最大数量。该配置值过大可能会导致元数据存储在获取待删除的未使用段时变慢；而值过小则会使删除操作效果不佳，因为它无法跟上集群中陈旧未使用段的数量。仅当 `druid.manager.segments.killUnused.enabled` 设置为 `true` 时该配置才生效。|200,000|

#### Overlord 动态配置 {#overlord-dynamic-configuration}

Overlord 提供了动态配置，用于调整 Druid 将任务分配给工作节点的方式。
你可以使用 [Web 控制台](../operations/web-console.md)或通过 [Overlord 动态配置 API](../api-reference/dynamic-configuration-api.md#overlord-dynamic-configuration) 配置这些参数。

下表列出了 Overlord 的动态配置属性。

|属性|描述|默认值|
|--------|-----------|-------|
|`selectStrategy`|描述如何将任务分配给 Middle Manager。类型可以是 `equalDistribution`、`equalDistributionWithCategorySpec`、`fillCapacity`、`fillCapacityWithCategorySpec` 和 `javascript`。|`{"type":"equalDistribution"}`|
|`autoScaler`|仅在启用[自动扩缩容](#autoscaler)时使用。|null|

以下是一个 Overlord 动态配置示例：

<details>
<summary>点击查看示例</summary>

```json
{
  "selectStrategy": {
    "type": "fillCapacity",
    "affinityConfig": {
      "affinity": {
        "datasource1": ["host1:port", "host2:port"],
        "datasource2": ["host3:port"]
      }
    }
  },
  "autoScaler": {
    "type": "ec2",
    "minNumWorkers": 2,
    "maxNumWorkers": 12,
    "envConfig": {
      "availabilityZone": "us-east-1a",
      "nodeData": {
        "amiId": "${AMI}",
        "instanceType": "c3.8xlarge",
        "minInstances": 1,
        "maxInstances": 1,
        "securityGroupIds": ["${IDs}"],
        "keyName": "${KEY_NAME}"
      },
      "userData": {
        "impl": "string",
        "data": "${SCRIPT_COMMAND}",
        "versionReplacementString": ":VERSION:",
        "version": null
      }
    }
  }
}
```

</details>

##### 工作节点选择策略 {#worker-select-strategy}

选择策略用于控制 Druid 如何将任务分配给工作节点（Middle Manager）。
从总体上看，选择策略会先通过 `affinityConfig` 或 `categorySpec` 确定某个任务的可选工作节点列表，然后通过以下方式之一分配任务：尽量均衡地分配负载（`equalDistribution`），或尽可能将更多工作节点填满至满容量（`fillCapacity`）。
选择策略共有 4 种选项：

* [`equalDistribution`](#equaldistribution)
* [`equalDistributionWithCategorySpec`](#equaldistributionwithcategoryspec)
* [`fillCapacity`](#fillcapacity)
* [`fillCapacityWithCategorySpec`](#fillcapacitywithcategoryspec)

此外还提供 `javascript` 选项，但应仅用于原型开发新策略。

如果某个任务提供了 `affinityConfig`（作为 `fillCapacity` 和 `equalDistribution` 策略的一部分），则可分配的工作节点列表按以下规则确定：

* 如果该数据源未指定亲和性，则分配给非亲和性工作节点。任何未列在 `affinityConfig` 中的工作节点都被视为非亲和性工作节点。
* 如果首选工作节点不可用，且亲和性为_弱_亲和性（即 `strong: false`），则分配给非亲和性工作节点。
* 如果 `affinityConfig` 中为该数据源列出的首选工作节点有可用容量，则分配给该首选工作节点。
* 如果首选工作节点不可用，且亲和性为_强_亲和性（即 `strong: true`），则不分配任何工作节点。在这种情况下，任务将保持“待处理”状态。随后，所选的资源配置策略（例如 `pendingTaskBased`）可以根据待处理任务的总数来决定是否需要扩容新节点。

注意，`affinityConfig` 中列出的每个工作节点都只会用于其指定的数据源，而不会用于其他数据源。

如果为某个任务提供了 `categorySpec`（作为 `fillCapacityWithCategorySpec` 和 `equalDistributionWithCategorySpec` 策略的一部分），则某个数据源的任务可以被分配到：

* 如果未为该任务类型提供类别配置，则分配到任意工作节点。
* 如果为该任务类型提供了类别配置，但未为该数据源指定类别，且没有默认类别，则分配到任意工作节点。
* 如果存在可用的首选工作节点（基于类别配置和数据源的类别），则分配到该首选工作节点。
* 如果已提供类别配置和类别，但没有可用的首选工作节点，且类别配置为 `weak`，则分配到任意工作节点。
* 如果首选工作节点不可用，且类别配置为 `strong`，则根本不分配。

在上述两种情况下，Druid 都会确定可选工作节点列表，并根据其负载进行选择，目标是要么均衡地分配负载，要么尽可能少地填满工作节点。

如果你使用自动扩缩容，请使用 `fillCapacity` 选择策略，因为自动扩缩容的节点无法分配类别，并且你希望工作负载集中在尽可能少的工作节点上，以便空闲节点可以缩容。

###### `equalDistribution` {#equaldistribution}

任务会在开始运行时被分配给当前空闲任务槽最多的 Middle Manager。
这样可以将工作负载均匀地分布在各个 Middle Manager 上。

|属性|描述|默认值|
|--------|-----------|-------|
|`type`|`equalDistribution`|必需；必须为 `equalDistribution`|
|`affinityConfig`|[`AffinityConfig`](#affinityconfig) 对象|null（无亲和性）|
|`taskLimits`|[`TaskLimits`](#tasklimits) 对象|null（无限制）|

###### `equalDistributionWithCategorySpec` {#equaldistributionwithcategoryspec}

该策略是 `equalDistribution` 的变体，它支持 `workerCategorySpec` 字段，而不是 `affinityConfig`。
通过指定 `workerCategorySpec`，你可以根据任务的**类型**和 **dataSource** 将任务分配到不同类别的 Middle Manager 上运行。
由于其行为未定义，该策略不适用于 `AutoScaler`。

|属性|描述|默认值|
|--------|-----------|-------|
|`type`|`equalDistributionWithCategorySpec`|必需；必须为 `equalDistributionWithCategorySpec`|
|`workerCategorySpec`|[`WorkerCategorySpec`](#workercategoryspec) 对象|null（无工作节点类别规范）|
|`taskLimits`|[`TaskLimits`](#tasklimits) 对象|null（无限制）|

以下示例中，`index_kafka` 类型的任务默认运行在类别为 `c1` 的 Middle Manager 上，但写入数据源 `ds1` 的任务则运行在类别为 `c2` 的 Middle Manager 上。

```json
{
  "selectStrategy": {
    "type": "equalDistributionWithCategorySpec",
    "workerCategorySpec": {
      "strong": false,
      "categoryMap": {
        "index_kafka": {
          "defaultCategory": "c1",
          "categoryAffinity": {
            "ds1": "c2"
          }
        }
      }
    }
  }
}
```

###### `fillCapacity` {#fillcapacity}

任务会被分配给当前正在运行任务数最多的工作节点。这在使用 Middle Manager 自动扩缩容时非常有用，因为它倾向于将部分节点填满，而让其他节点保持空闲。空闲的节点可以安全地终止。

注意，如果将 `druid.indexer.runner.pendingTasksRunnerNumThreads` 设置为 _N_ > 1，则该策略会同时将 _N_ 个 Middle Manager 填满至满容量，而不是只填满一个 Middle Manager。

|属性|描述|默认值|
|--------|-----------|-------|
|`type`|`fillCapacity`|必需；必须为 `fillCapacity`|
|`affinityConfig`|[`AffinityConfig`](#affinityconfig) 对象|null（无亲和性）|
|`taskLimits`|[`TaskLimits`](#tasklimits) 对象|null（无限制）|

###### `fillCapacityWithCategorySpec` {#fillcapacitywithcategoryspec}

该策略是 `fillCapacity` 的变体，它支持 `workerCategorySpec` 而不是 `affinityConfig`。
其用法与 `equalDistributionWithCategorySpec` 策略相同。
由于其行为未定义，该策略不适用于 `AutoScaler`。

|属性|描述|默认值|
|--------|-----------|-------|
|`type`|`fillCapacityWithCategorySpec`。|必需；必须为 `fillCapacityWithCategorySpec`|
|`workerCategorySpec`|[`WorkerCategorySpec`](#workercategoryspec) 对象|null（无工作节点类别规范）|
|`taskLimits`|[`TaskLimits`](#tasklimits) 对象|null（无限制）|

<a name="javascript-worker-select-strategy"></a>

###### `javascript` {#javascript-1}

允许使用 JavaScript 函数定义任意逻辑，以选择运行任务的工作节点。
该函数接收 remoteTaskRunnerConfig、工作节点 ID 到可用工作节点的映射，以及待执行的任务，并返回应运行该任务的 workerId；如果任务无法运行，则返回 null。
它适用于快速开发那些需要频繁修改或调优工作节点选择逻辑的缺失功能。
如果选择逻辑相当复杂，且难以在 JavaScript 环境中轻松测试，则最好编写一个 Druid 扩展模块，扩展 Java 中现有的工作节点选择策略。

|属性|描述|默认值|
|--------|-----------|-------|
|`type`|`javascript`|必需；必须为 `javascript`|
|`function`|表示 JavaScript 函数的字符串| |

以下示例中的函数会将 `batch_index_task` 发送到工作节点 `10.0.0.1` 和 `10.0.0.2`，并将所有其他任务发送到其他可用的工作节点。

```json
{
  "type":"javascript",
  "function":"function (config, zkWorkers, task) {\nvar batch_workers = new java.util.ArrayList();\nbatch_workers.add(\"middleManager1_hostname:8091\");\nbatch_workers.add(\"middleManager2_hostname:8091\");\nworkers = zkWorkers.keySet().toArray();\nvar sortedWorkers = new Array()\n;for(var i = 0; i < workers.length; i++){\n sortedWorkers[i] = workers[i];\n}\nArray.prototype.sort.call(sortedWorkers,function(a, b){return zkWorkers.get(b).getCurrCapacityUsed() - zkWorkers.get(a).getCurrCapacityUsed();});\nvar minWorkerVer = config.getMinWorkerVersion();\nfor (var i = 0; i < sortedWorkers.length; i++) {\n var worker = sortedWorkers[i];\n  var zkWorker = zkWorkers.get(worker);\n  if(zkWorker.canRunTask(task) && zkWorker.isValidVersion(minWorkerVer)){\n    if(task.getType() == 'index_parallel' && batch_workers.contains(worker)){\n      return worker;\n    } else {\n      if(task.getType() != 'index_parallel' && !batch_workers.contains(worker)){\n        return worker;\n      }\n    }\n  }\n}\nreturn null;\n}"
}
```

:::info
 基于 JavaScript 的功能默认处于禁用状态。关于使用 Druid JavaScript 功能的指南（包括如何启用该功能的说明），请参阅 Druid [JavaScript 编程指南](../development/javascript.md)。
:::

###### affinityConfig {#affinityconfig}

使用 `affinityConfig` 字段可将亲和性配置传递给 `equalDistribution` 和 `fillCapacity` 策略。
如果未提供，则默认不设置亲和性。

|属性|描述|默认值|
|--------|-----------|-------|
|`affinity`|将数据源名称字符串映射到索引服务 Middle Manager `host:port` 值列表的 JSON 对象。Druid 不执行 DNS 解析，因此 'host' 的值必须与 Middle Manager 上的配置以及 Middle Manager 自我公告的地址一致（可查看 Overlord 日志，确认 Middle Manager 公告的地址）。|`{}`|
|`strong`|为 `true` 时，某数据源的任务必须分配给亲和性映射的 Middle Manager。任务会一直排队，直到有空闲槽位。为 `false` 时，当亲和性映射的 Middle Manager 都无法运行排队中的任务时，Druid 可以将该数据源的任务分配给其他 Middle Manager。|false|

###### workerCategorySpec {#workercategoryspec}

你可以通过 `workerCategorySpec` 字段，为 `equalDistributionWithCategorySpec` 和 `fillCapacityWithCategorySpec` 策略提供 `workerCategorySpec`。如果未提供，则默认完全不使用该配置。

|属性|描述|默认值|
|--------|-----------|-------|
|`categoryMap`|将任务类型字符串名称映射到 [CategoryConfig](#categoryconfig) 对象的 JSON map 对象，通过它可以为不同的任务类型指定类别配置。|`{}`|
|`strong`|在弱 workerCategorySpec（默认）下，如果 `categoryMap` 中指定的 Middle Manager 无法运行该数据源在队列中的所有待处理任务，则该数据源的任务可以被分配给其他 Middle Manager。在强 workerCategorySpec 下，某数据源的任务只会被分配给其指定的 Middle Manager，并在必要时在待处理队列中等待。|false|

###### `taskLimits` {#tasklimits}

`taskLimits` 字段可用于 `equalDistribution`、`fillCapacity`、`equalDistributionWithCategorySpec` 和 `fillCapacityWithCategorySpec` 策略。
如果不提供该字段，则默认不使用。

|属性|描述|默认值|
|--------|-----------|-------|
|`maxSlotCountByType`|一个 map，其每个键为任务类型（`String`），对应的值表示该类型任务可占用的任务槽数量的绝对上限。该值为大于等于 0 的 `Integer`。例如，值为 5 表示该类型的任务总共最多可占用 5 个任务槽。如果同一任务类型同时指定了绝对上限和比例上限，则实际上限为绝对上限与对应比例计算出的上限中的较小值。`maxSlotCountByType = {"index_parallel": 3, "query_controller": 5}`。在此示例中，并行索引任务最多可占用 3 个任务槽，查询 controller 最多可占用 5 个任务槽。|`{}`|
|`maxSlotRatioByType`|一个 map，其每个键为任务类型（`String`），对应的值为 `Double`，应在 [0, 1] 范围内，表示该类型任务可占用的任务槽比例。该比例定义了任务类型可使用的任务槽总数的占比，计算方式为 `ratio * totalSlots`。如果同一任务类型同时指定了绝对上限和比例上限，则实际上限为绝对上限与对应比例计算出的上限中的较小值。`maxSlotRatioByType = {"index_parallel": 0.5, "query_controller": 0.25}`。在此示例中，并行索引任务最多可占用任务槽总数的 50%，查询 controller 最多可占用任务槽总数的 25%。|`{}`|

###### CategoryConfig {#categoryconfig}

|属性|描述|默认值|
|--------|-----------|-------|
|`defaultCategory`|为某任务类型指定默认类别。|null|
|`categoryAffinity`|将数据源名称字符串映射到 Middle Manager 类别名称字符串的 JSON map 对象。如果未为某数据源指定类别，则使用 `defaultCategory`。如果既未指定类别，`defaultCategory` 也为 null，则任务可以运行在任意可用的 Middle Manager 上。|null|

##### 自动扩缩容器 {#autoscaler}

目前仅支持 Amazon 的 EC2 和 Google 的 GCE 自动扩缩容器。

EC2 自动扩缩容器的属性如下：

|属性|描述|默认值|
|--------|------------|-------|
|`type`|`ec2`|0|
|`minNumWorkers`|集群在任意时刻可包含的最小工作节点数。|0|
|`maxNumWorkers`|集群在任意时刻可包含的最大工作节点数。|0|
|`envConfig.availabilityZone`|运行所在的 Amazon 可用区。|none|
|`envConfig.nodeData`|描述如何启动新节点的 JSON 对象。|none；必需|
|`envConfig.userData`|描述如何配置新节点的 JSON 对象。如果你设置了 `druid.indexer.autoscale.workerVersion`，则该对象必须包含 `versionReplacementString`。否则，不需要 `versionReplacementString`。|none；可选|

有关 GCE 的属性，请参阅 [gce-extensions](../development/extensions-contrib/gce-extensions.md)。

## 数据服务器 {#data-server}

本节包含建议的[三服务器配置](../design/architecture.md#druid-servers)中，驻留在数据服务器（Middle Manager/Peon 和 Historical）上的服务的配置选项。

此处还提供了 [Indexer 进程](../design/indexer.md)的配置选项。

### Middle Manager 和 Peon {#middle-manager-and-peon}

这些 Middle Manager 和 Peon 配置可以在 `middleManager/runtime.properties` 文件中定义。

#### Middle Manager 服务配置 {#middle-manager-service-config}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.host`|当前服务的主机。它用于公告当前服务的位置，使其可被其他服务访问。通常应将其设置为使 `http://${druid.host}/` 确实能够与该服务通信的地址|`InetAddress.getLocalHost().getCanonicalHostName()`|
|`druid.bindOnHost`|指示服务的内部 Jetty 服务器是否绑定到 `druid.host`。默认为 false，即绑定到所有网络接口。|false|
|`druid.plaintextPort`|实际监听的端口；除非使用了端口映射，否则该端口与 `druid.host` 上的端口相同|8091|
|`druid.advertisedPlaintextPort`|其他服务用于访问该服务的明文端口（如果与 `druid.plaintextPort` 不同），例如当 sidecar 代理位于 Jetty 前面时。未设置或为非正数时，回退为 `druid.plaintextPort`。对于由 Middle Manager fork 出的 Peon，该属性会被忽略，因为 Peon 始终公告自己的端口。参见[公告的明文端口](#advertised-plaintext-port)。|`druid.plaintextPort`|
|`druid.tlsPort`|HTTPS 连接器的 TLS 端口，如果设置了 [druid.enableTlsPort](../operations/tls-support.md)，则会使用该配置。如果 `druid.host` 中包含端口，则该端口将被忽略。该值应为非负整数。|8291|
|`druid.service`|服务的名称。在输出指标和告警时，它被用作维度，以区分各个服务|`druid/middlemanager`|
|`druid.labels`|可选的 JSON 对象，包含用于定义服务器自定义标签的键值对。这些标签会显示在 Web 控制台的“Services”标签页下。示例：`druid.labels={"location":"Airtrunk"}` 或 `druid.labels.location=Airtrunk`|`null`|

#### Middle Manager 配置 {#middle-manager-configuration}

Middle Manager 会将其配置传递给其子 Peon。Middle Manager 需要以下配置：

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.indexer.runner.allowedPrefixes`|可传递给子 Peon 的配置前缀白名单。|`com.metamx`、`druid`、`org.apache.druid`、`user.timezone`、`file.encoding`、`java.io.tmpdir`、`hadoop`|
|`druid.indexer.runner.classpath`|Peon 的 Java 类路径。|`System.getProperty("java.class.path")`|
|`druid.indexer.runner.javaCommand`|执行 java 所需的命令。如果未指定，当工作目录中存在随 Druid 打包的 `bin/run-java` 脚本时，Druid 会使用该脚本（它会识别 `DRUID_JAVA_HOME`/`JAVA_HOME` 环境变量）；否则回退为 `PATH` 中的 `java`。|存在则为 `bin/run-java`，否则为 `java`|
|`druid.indexer.runner.javaOpts`|_已弃用_。传递给 Peon JVM 的 -X Java 选项字符串。建议对带引号或包含空格的参数使用 javaOptsArray|`''`|
|`druid.indexer.runner.javaOptsArray`|传递给 Peon JVM 的选项字符串 JSON 数组。它与 `druid.indexer.runner.javaOpts` 叠加生效，推荐用于正确处理包含引号或空格的参数，例如 `["-XX:OnOutOfMemoryError=kill -9 %p"]`|`[]`|
|`druid.indexer.runner.startPort`|Peon 服务使用的起始端口，应大于 1023 且小于 65536。|8100|
|`druid.indexer.runner.endPort`|Peon 服务使用的结束端口，应大于等于 `druid.indexer.runner.startPort` 且小于 65536。|65535|
|`druid.indexer.runner.ports`|指定 Peon 服务所用端口的整数 JSON 数组。如果提供且非空，则 Peon 服务的端口将从这些端口中选取，`druid.indexer.runner.startPort/druid.indexer.runner.endPort` 将被完全忽略。|`[]`|
|`druid.worker.ip`|工作节点的 IP。|`localhost`|
|`druid.worker.version`|Middle Manager 的版本标识符。版本号为字符串。它会影响某些操作中的预期行为，例如与 `druid.indexer.runner.minWorkerVersion` 进行比较。具体来说，版本比较按字典序进行。版本号建议使用 ISO8601 日期格式，以便进行日期比较。|0|
|`druid.worker.capacity`|Middle Manager 可接受的最大任务数。|机器 CPU 数量 - 1|
|`druid.worker.baseTaskDirs`|基础临时工作目录的列表，每个任务会以轮询方式分配其中一个目录。该属性可用于在索引时使用多块磁盘。推荐使用该属性代替 `${druid.indexer.task.baseTaskDir}`，并且其优先级高于后者。如果未设置此配置，则使用 `${druid.indexer.task.baseTaskDir}`。例如，`druid.worker.baseTaskDirs=[\"PATH1\",\"PATH2\",...]`。|null|
|`druid.worker.baseTaskDirSize`|任意单个任务目录上任务可使用的字节总量。该值对所有目录一视同仁，即如果该值为 500 GB，并且有 3 个 `baseTaskDirs`，则假定每个任务目录都允许使用 500 GB，所有任务可能总共可用 1.5 TB。分配给每个任务的实际内存量请参阅[配置任务存储大小](../ingestion/tasks.md#configuring-task-storage-sizes)|`Long.MAX_VALUE`|
|`druid.worker.category`|用于命名 Middle Manager 节点所属类别的字符串。|`_default_worker_category`|
|`druid.worker.startAlwaysEnabled`|如果为 true，Middle Manager 始终以启用状态启动。如果为 false，则通过工作节点禁用 API 设置的禁用状态会被持久化，并在重启后恢复。|`false`|
|`druid.indexer.fork.property.druid.centralizedDatasourceSchema.enabled`|启用[集中式数据源 Schema](#centralized-datasource-schema-experimental) 功能时应设置此配置。|false|

#### Peon 处理 {#peon-processing}

在 Middle Manager 上设置的处理属性会被传递给 Peon。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.processing.buffer.sizeBytes`|指定用于存储中间结果的缓冲区大小（小于 2GiB）。Historical 和实时进程中的计算引擎都会使用该大小的临时缓冲区，在堆外完成所有中间计算。较大的值允许在一次数据扫描中执行更多聚合，而较小的值则可能需要更多次扫描，具体取决于所执行的查询。支持[易读格式](human-readable-byte.md)。|自动（最大 1 GiB）|
|`druid.processing.buffer.poolCacheMaxCount`|处理缓冲区池会缓存缓冲区以供后续使用。这是缓存可增长到的最大数量。注意，如有必要，池可以创建的缓冲区数量会超过其可缓存的数量。|`Integer.MAX_VALUE`|
|`druid.processing.formatString`|实时和 Historical 进程使用该格式字符串为其处理线程命名。|processing-%s|
|`druid.processing.numMergeBuffers`|可用于合并查询结果的直接内存缓冲区数量。缓冲区大小由 `druid.processing.buffer.sizeBytes` 决定。该属性实际上是需要合并缓冲区的查询的并发上限。如果你使用的任何查询需要合并缓冲区（目前仅有 groupBy），则应至少配置 2 个。|`max(2, druid.processing.numThreads / 4)`|
|`druid.processing.numThreads`|可用于并行处理段的处理线程数。经验法则是 `num_cores - 1`，这意味着即使在高负载下，仍有一个核心可用于执行后台任务，例如与 ZooKeeper 通信以及下载段。如果只有一个核心可用，该属性默认为 `1`。|CPU 核心数 - 1（或 1）|
|`druid.processing.numTimeoutThreads`|可用于处理每段查询超时的处理线程数。将该值设置为 `0` 将移除处理每段超时的能力，无论 `perSegmentTimeout` 查询上下文参数如何设置。由于这些线程只负责处理计时器，建议将该值设置为 Peon 可用查询处理核心总数的较小比例（例如 5%）。|0|
|`druid.processing.fifo`|使处理队列以先进先出（FIFO）的方式处理优先级相同的任务。|`true`|
|`druid.processing.tmpDir`|处理查询时创建的临时文件的存储路径。如果指定，该配置的优先级高于默认的 `java.io.tmpdir` 路径。|`java.io.tmpdir` 所表示的路径|
|`druid.processing.intermediaryData.storage.type`|原生并行索引任务之间数据 shuffle 所产生的中间段的存储类型。<br />设置为 `local` 时，段文件存储在 Middle Manager 或 Indexer 的本地存储中。<br />设置为 `deepstore` 时，使用已配置的深度存储，以在滚动升级期间获得更好的容错能力。当存储类型为 `deepstore` 时，Druid 会将数据存储在已配置深度存储路径下的 `shuffle-data` 目录中。仅当深度存储基于 HDFS 时，才支持对 `shuffle-data` 目录进行自动清理。对于其他 deepstore 类型，你可以为云存储配置生命周期规则，以便在 `shuffle-data` 前缀位置自动清理数据。|`local`|
|`druid.processing.parallelPoolInit`|（实验性）允许在进程启动时并行分配所有合并/处理内存池。如果需要分配多个大缓冲区，这可能会显著加快 Peon 的启动速度。|`false`|

Druid 所需的直接内存至少为 `druid.processing.buffer.sizeBytes * (druid.processing.numMergeBuffers + druid.processing.numThreads + 1)`。你可以如上文所述，在 `druid.indexer.runner.javaOptsArray` 中通过提供 `-XX:MaxDirectMemorySize=<VALUE>` 来确保至少有这么多的直接内存可用。

#### Peon 查询配置 {#peon-query-configuration}

参见[通用查询配置](#general-query-configuration)。

#### Peon 缓存 {#peon-caching}

你可以通过在此设置缓存配置，选择性地在 Peon 上启用缓存。

|属性|可能的值|描述|默认值|
|--------|---------------|-----------|-------|
|`druid.realtime.cache.useCache`|true、false|在实时进程上启用缓存。|false|

|`druid.realtime.cache.populateCache`|true、false|在实时进程上填充缓存。|false|
|`druid.realtime.cache.unCacheable`|所有 Druid 查询类型|不缓存的所有查询类型。|`[scan]`|
|`druid.realtime.cache.maxEntrySize`|正整数|缓存条目的最大大小，单位为字节。|1_000_000|

有关如何配置缓存设置，请参阅[缓存配置](#cache-configuration)。

#### Peon 的其他配置 {#additional-peon-configuration}

虽然 Peon 会继承其父 Middle Manager 的配置，但可以在 Middle Manager 中为子 Peon 显式设置配置，方法是为其添加以下前缀：

```properties
druid.indexer.fork.property
```

Peon 的其他配置包括：

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.peon.mode`|`local` 或 `remote` 之一。将此属性设置为 `local` 表示你打算将 Peon 作为独立进程运行，但这并不推荐。|`remote`|
|`druid.indexer.task.baseDir`|基础临时工作目录。|`System.getProperty("java.io.tmpdir")`|
|`druid.indexer.task.baseTaskDir`|任务的基础临时工作目录。|`${druid.indexer.task.baseDir}/persistent/task`|
|`druid.indexer.task.defaultRowFlushBoundary`|持久化到磁盘之前的最大行数。用于生成索引的任务。|75000|
|`druid.indexer.task.directoryLockTimeout`|在放弃其替代进程之前，等待僵尸 Peon 退出的时长。|PT10M|
|`druid.indexer.task.gracefulShutdownTimeout`|Middle Manager 重启时，等待可恢复任务优雅退出的时长。|PT5M|
|`druid.indexer.task.restoreTasksOnRestart`|如果为 true，Middle Manager 将在关闭时尝试优雅地停止任务，并在重启时恢复这些任务。|false|
|`druid.indexer.task.ignoreTimestampSpecForDruidInputSource`|如果为 true，使用 [Druid 输入源](../ingestion/input-sources.md)的任务将忽略提供的 timestampSpec，而使用输入数据源的 `__time` 列。提供该选项是为了兼容 Druid 0.22.0 之前编写的摄取规范。|false|
|`druid.indexer.task.storeEmptyColumns`|布尔值，表示摄取期间是否存储空列。设置为 true 时，Druid 会存储 [`dimensionsSpec`](../ingestion/ingestion-spec.md#dimensionsspec) 中指定的每一列。如果你使用基于字符串的无 schema 摄取，且未指定任何要摄取的维度，则还必须设置 [`includeAllDimensions`](../ingestion/ingestion-spec.md#dimensionsspec)，Druid 才会存储空列。<br/><br/>如果将 `storeEmptyColumns` 设置为 false，引用空列的 Druid SQL 查询将会失败。如果你打算保持 `storeEmptyColumns` 禁用，则应为空列摄取占位数据，或者不要查询空列。<br/><br/>你可以通过在[任务上下文](../ingestion/tasks.md#context-parameters)中设置 `storeEmptyColumns` 来覆盖此配置。|true|
|`druid.indexer.task.buildV10`|任务是否以 [v10 段格式](../design/segments.md#v10-segment-file)而非 v9 写入段。适用于在该服务上写入段的所有任务，包括流式、批量、压缩以及基于 SQL 的摄取任务。你可以通过在[任务上下文](../ingestion/tasks.md#context-parameters)中设置 `buildV10` 为单个任务覆盖此配置。集群化的表布局需要 v10。当该值为 true 时，`storeEmptyColumns` 不生效，因为 v10 段始终会存储空列。|false|
|`druid.indexer.task.tmpStorageBytesPerTask`|每个任务可用于在磁盘上存储临时文件的最大字节数。该配置主要供内部使用。尝试设置它很可能会被执行任务的 TaskRunner 覆盖，因此在直接调整此配置参数之前，请确认你清楚预期的结果。记录此配置主要是为了让人们在看到它被设置时，能够理解其含义。值为 -1 表示禁用此限制。|-1|
|`druid.indexer.task.swappedIndexRelease.enabled`|如果为 true，当打开的中间持久化数量超过 `numPersistThreads + maxPendingPersists` 时，流式任务将停止读取新记录。持久化在排队或运行期间处于打开状态，并且在完成后仍保持打开，直到所有在其之前启动的查询都停止读取其内存中的数据。|true|
|`druid.indexer.task.swappedIndexRelease.timeout`|流式任务等待查询释放已持久化的内存数据的最长时间。|`PT5M`|
|`druid.indexer.task.swappedIndexRelease.pollPeriod`|等待查询释放已持久化内存数据的流式任务，检查其是否可以继续运行的频率。必须为正数，且最多为 `PT1S`。|`PT0.1S`|
|`druid.indexer.task.swappedIndexRelease.onTimeout`|当 `druid.indexer.task.swappedIndexRelease.timeout` 超时后采取的动作：`ALERT` 会发出告警并恢复读取，使被占用的数据在释放前保留在堆中并超出限制；`FAIL` 会使任务失败。|`ALERT`|
|`druid.indexer.server.maxChatRequests`|任务的 chat handler 同时处理的最大请求数。设置为 0 可禁用限制。|0|
|`druid.indexing.formats.maxStringLength`|每个字符串维度值最多存储的字符数。超出部分会在摄取期间被截断。不适用于多值字符串维度。可以通过[维度对象](../ingestion/ingestion-spec.md#dimension-objects)中的 `maxStringLength` 为单个维度覆盖此配置。该值必须大于等于 0。|`null`（不截断）|

如果 Peon 以 remote 模式运行，则必须有正在运行的 Overlord。以 remote 模式运行的 Peon 可以设置以下配置：

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.peon.taskActionClient.retry.minWait`|与 Overlord 通信的最小重试时间。|`PT5S`|
|`druid.peon.taskActionClient.retry.maxWait`|与 Overlord 通信的最大重试时间。|`PT1M`|
|`druid.peon.taskActionClient.retry.maxRetryCount`|与 Overlord 通信的最大重试次数。|13（约 10 分钟的重试时间）|

##### SegmentWriteOutMediumFactory {#segmentwriteoutmediumfactory}

创建新段时，Druid 会将一些预处理数据临时存储在若干缓冲区中。
缓冲区有以下几种介质类型：

* **临时文件**（`tmpFile`）存储在任务工作目录下（参见上文的 `druid.worker.baseTaskDirs` 配置），因此与该目录共享其挂载属性。例如，它们可以由 HDD、SSD 或内存（tmpfs）支持。
这种介质可能会产生不必要的磁盘 I/O，并且需要有可用的磁盘空间。

* **堆外内存**（`offHeapMemory`）在运行任务的 JVM 进程的堆外内存中创建缓冲区。
这种介质是首选，但可能需要通过修改 `-XX:MaxDirectMemorySize` 配置，允许 JVM 使用更多的堆外内存。目前尚不清楚所需的堆外内存大小与所创建段的大小之间的关系。但是，对于同一 JVM，额外的堆外内存不应超过配置的最大_堆_大小（`-Xmx`）。

* **堆内内存**（`onHeapMemory`）使用运行任务的 JVM 进程所分配的堆内存创建缓冲区。使用堆内内存会带来垃圾回收开销，因此在大多数情况下不推荐使用。这种介质对于在外部集群上运行的任务最有帮助，因为在这些集群上，有效分配和使用直接内存可能比较困难。

对于大多数类型的任务，可以按任务配置 `SegmentWriteOutMediumFactory`（更多信息请参阅[任务](../ingestion/tasks.md)）。但如果任务未指定该配置，或特定任务类型不支持该配置，则 Druid 会使用以下配置中的值：

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.peon.defaultSegmentWriteOutMediumFactory.type`|`tmpFile`、`offHeapMemory` 或 `onHeapMemory`|`tmpFile`|

### Indexer {#indexer}

#### Indexer 进程配置 {#indexer-process-configuration}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.host`|当前进程的主机。它用于公告当前进程的位置，使其可被其他进程访问。通常应将其设置为使 `http://${druid.host}/` 确实能够与该进程通信的地址|`InetAddress.getLocalHost().getCanonicalHostName()`|
|`druid.bindOnHost`|指示进程的内部 Jetty 服务器是否绑定到 `druid.host`。默认为 false，即绑定到所有网络接口。|false|
|`druid.plaintextPort`|实际监听的端口；除非使用了端口映射，否则该端口与 `druid.host` 上的端口相同|8091|
|`druid.advertisedPlaintextPort`|其他服务用于访问该服务的明文端口（如果与 `druid.plaintextPort` 不同），例如当 sidecar 代理位于 Jetty 前面时。未设置或为非正数时，回退为 `druid.plaintextPort`。参见[公告的明文端口](#advertised-plaintext-port)。|`druid.plaintextPort`|
|`druid.tlsPort`|HTTPS 连接器的 TLS 端口，如果设置了 [druid.enableTlsPort](../operations/tls-support.md)，则会使用该配置。如果 `druid.host` 中包含端口，则该端口将被忽略。该值应为非负整数。|8283|
|`druid.service`|服务的名称。在输出指标和告警时，它被用作维度，以区分各个服务|`druid/indexer`|
|`druid.labels`|可选的 JSON 对象，包含用于定义服务器自定义标签的键值对。这些标签会显示在 Web 控制台的“Services”标签页下。示例：`druid.labels={"location":"Airtrunk"}` 或 `druid.labels.location=Airtrunk`|`null`|

#### Indexer 通用配置 {#indexer-general-configuration}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.worker.version`|Indexer 的版本标识符。|0|
|`druid.worker.capacity`|Indexer 可接受的最大任务数。|可用处理器数量 - 1|
|`druid.worker.baseTaskDirs`|基础临时工作目录的列表，每个任务会以轮询方式分配其中一个目录。该属性可用于在索引时使用多块磁盘。推荐使用该属性代替 `${druid.indexer.task.baseTaskDir}`，并且其优先级高于后者。如果未设置此配置，则使用 `${druid.indexer.task.baseTaskDir}`。示例：`druid.worker.baseTaskDirs=[\"PATH1\",\"PATH2\",...]`。|null|
|`druid.worker.baseTaskDirSize`|任意单个任务目录上任务可使用的字节总量。该值对所有目录一视同仁，即如果该值为 500 GB，并且有 3 个 `baseTaskDirs`，则假定每个任务目录都允许使用 500 GB，所有任务可能总共可用 1.5 TB。分配给每个任务的实际内存量请参阅[配置任务存储大小](../ingestion/tasks.md#configuring-task-storage-sizes)|`Long.MAX_VALUE`|
|`druid.worker.globalIngestionHeapLimitBytes`|可用于摄取处理的堆内存总量。通过自动设置任务的 `maxBytesInMemory` 属性来实现。|已配置的最大 JVM 堆大小 / 6|
|`druid.worker.numConcurrentMerges`|所有任务中可以同时运行的段持久化或合并操作的最大数量。|`druid.worker.capacity` / 2，向下取整|
|`druid.worker.startAlwaysEnabled`|如果为 true，Indexer 始终以启用状态启动。如果为 false，则通过工作节点禁用 API 设置的禁用状态会被持久化，并在重启后恢复。|`false`|
|`druid.worker.useSeparateTaskLogFiles`|如果为 true，Indexer 会通过 Log4j 线程上下文，将每个任务的日志输出路由到单独的任务日志文件中。如果为 false，任务日志条目只写入 Indexer 进程日志，且不会生成或推送每个任务的日志文件到长期存储。对 Middle Manager 或 Overlord 进程无影响。|`true`|
|`druid.indexer.task.baseDir`|基础临时工作目录。|`System.getProperty("java.io.tmpdir")`|
|`druid.indexer.task.baseTaskDir`|任务的基础临时工作目录。|`${druid.indexer.task.baseDir}/persistent/tasks`|
|`druid.indexer.task.gracefulShutdownTimeout`|Indexer 重启时，等待可恢复任务优雅退出的时长。|`PT5M`|
|`druid.indexer.task.restoreTasksOnRestart`|如果为 true，Indexer 将在关闭时尝试优雅地停止任务，并在重启时恢复这些任务。|false|
|`druid.indexer.task.ignoreTimestampSpecForDruidInputSource`|如果为 true，使用 [Druid 输入源](../ingestion/input-sources.md)的任务将忽略提供的 timestampSpec，而使用输入数据源的 `__time` 列。提供该选项是为了兼容 Druid 0.22.0 之前编写的摄取规范。|false|
|`druid.indexer.task.storeEmptyColumns`|布尔值，表示摄取期间是否存储空列。设置为 true 时，Druid 会存储 [`dimensionsSpec`](../ingestion/ingestion-spec.md#dimensionsspec) 中指定的每一列。<br/><br/>如果将 `storeEmptyColumns` 设置为 false，引用空列的 Druid SQL 查询将会失败。如果你打算保持 `storeEmptyColumns` 禁用，则应为空列摄取占位数据，或者不要查询空列。<br/><br/>你可以通过在[任务上下文](../ingestion/tasks.md#context-parameters)中设置 `storeEmptyColumns` 来覆盖此配置。|true|
|`druid.indexer.task.buildV10`|任务是否以 [v10 段格式](../design/segments.md#v10-segment-file)而非 v9 写入段。适用于在该服务上写入段的所有任务，包括流式、批量、压缩以及基于 SQL 的摄取任务。你可以通过在[任务上下文](../ingestion/tasks.md#context-parameters)中设置 `buildV10` 为单个任务覆盖此配置。集群化的表布局需要 v10。当该值为 true 时，`storeEmptyColumns` 不生效，因为 v10 段始终会存储空列。|false|
|`druid.indexer.task.swappedIndexRelease.enabled`|如果为 true，当打开的中间持久化数量超过 `numPersistThreads + maxPendingPersists` 时，流式任务将停止读取新记录。持久化在排队或运行期间处于打开状态，并且在完成后仍保持打开，直到所有在其之前启动的查询都停止读取其内存中的数据。|true|
|`druid.indexer.task.swappedIndexRelease.timeout`|流式任务等待查询释放已持久化内存数据的最长时间。|`PT5M`|
|`druid.indexer.task.swappedIndexRelease.pollPeriod`|等待查询释放已持久化内存数据的流式任务，检查其是否可以继续运行的频率。必须为正数，且最多为 `PT1S`。|`PT0.1S`|
|`druid.indexer.task.swappedIndexRelease.onTimeout`|当 `druid.indexer.task.swappedIndexRelease.timeout` 超时后采取的动作：`ALERT` 会发出告警并恢复读取，使被占用的数据在释放前保留在堆中并超出限制；`FAIL` 会使任务失败。|`ALERT`|
|`druid.peon.taskActionClient.retry.minWait`|与 Overlord 通信的最小重试时间。|`PT5S`|
|`druid.peon.taskActionClient.retry.maxWait`|与 Overlord 通信的最大重试时间。|`PT1M`|
|`druid.peon.taskActionClient.retry.maxRetryCount`|与 Overlord 通信的最大重试次数。|13（约 10 分钟的重试时间）|

#### Indexer 并发请求 {#indexer-concurrent-requests}

Druid 使用 Jetty 处理 HTTP 请求。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.server.http.numThreads`|HTTP 请求的线程数。有关 Indexer 如何使用该配置的更多详情，请参阅 [Indexer 服务器 HTTP 线程](../design/indexer.md#server-http-threads)文档。|max(10, (核心数 * 17) / 16 + 2) + 30|
|`druid.server.http.queueSize`|Jetty 服务器用于临时存储传入客户端连接的工作队列大小。如果设置了该值，并且 Jetty 因队列已满而拒绝某个请求，则客户端将观察到请求失败，TCP 连接会被立即关闭，且服务器返回完全为空的响应。|无界|
|`druid.server.http.maxIdleTime`|连接的 Jetty 最大空闲时间。|`PT5M`|
|`druid.server.http.enableRequestLimit`|如果启用，请求不会在 Jetty 队列中排队，而是直接返回 "HTTP 429 Too Many Requests" 错误响应。|false|
|`druid.server.http.defaultQueryTimeout`|查询超时时间，超过该时间未完成的查询将被取消。接受[易读时长格式](human-readable-duration.md)，包括数字形式的毫秒、带 `5m` 等后缀的值，以及 `PT5M` 等 ISO-8601 时长。|`300s`|
|`druid.server.http.gracefulShutdownTimeout`|关闭时，Jetty 等待进行中的请求（例如查询）完成的时长，超时后关闭其余连接。空闲连接大约在一秒后关闭。该等待在 `druid.server.http.unannouncePropagationDelay` 经过后开始。`PT0S` 表示不等待。|`PT30S`|
|`druid.server.http.unannouncePropagationDelay`|关闭 Jetty 之前，等待 ZooKeeper 取消公告传播的时长。这是最短时长，`druid.server.http.gracefulShutdownTimeout` 只有在该时段过去之后才开始计时。|`PT0S`（不等待）|
|`druid.server.http.maxQueryTimeout`|允许的最大查询超时时间。接受[易读时长格式](human-readable-duration.md)。时长值必须在 1 到 `Long.MAX_VALUE` 毫秒之间（含边界）。超过此限制的查询将被拒绝。参见 [query-context](../querying/query-context-reference.md)。|`Long.MAX_VALUE`|
|`druid.server.http.maxRequestHeaderSize`|请求头的最大大小，单位为字节。更大的请求头会占用更多内存，并可能使服务器更容易受到拒绝服务攻击。|8 * 1024|
|`druid.server.http.headerCacheSize`|Jetty 为每个客户端连接保留的缓存大小，用于避免在同一连接上的请求之间重复解析相同的请求头。默认禁用（0），因为它节省的解析开销相比处理 Druid 请求的工作量可以忽略不计，并且使用该缓存的每个连接在保持打开期间都会占用额外的堆内存。大多数部署应将其保持为 0。|0|

|`druid.server.http.enableForwardedRequestCustomizer`|如果启用，将添加 Jetty ForwardedRequestCustomizer，当 Druid 部署在代理之后时，它会读取 X-Forwarded-* 请求头以修改 servlet 请求对象。|false|
|`druid.server.http.allowedHttpMethods`|除 Druid API 所需的方法之外，还应允许的 HTTP 方法列表。Druid API 需要 GET、PUT、POST 和 DELETE，这些方法始终被允许。除非你安装了需要这些额外 HTTP 方法的扩展，或安装了与 CORS 相关功能的扩展，否则此选项没有用处。Druid 内置的扩展均不需要这些方法。|`[]`|
|`druid.server.http.contentSecurityPolicy`|为每个非 POST 响应设置的 Content-Security-Policy 响应头值。将该属性设置为空字符串或省略该属性，都会使用默认值 `frame-ancestors: none`。|`frame-ancestors 'none'`|
|`druid.server.http.uriCompliance`|Druid 内嵌 Jetty 服务器的 Jetty `UriCompliance` 模式。如需修改，请使用 [Jetty 支持的任意 `UriCompliance` 模式](https://javadoc.jetty.org/jetty-12/org/eclipse/jetty/http/UriCompliance.html)的字符串形式覆盖该配置。|LEGACY|
|`druid.server.http.enforceStrictSNIHostChecking`|如果启用，Jetty 服务器将强制执行严格的 SNI 主机检查。这意味着，如果客户端使用 TLS 连接服务器但未提供 SNI 主机名，或提供的 SNI 主机名与服务器配置的主机名不匹配，请求将返回 400 响应。生产环境中不推荐将其设置为 false。|true|

#### Indexer 处理资源 {#indexer-processing-resources}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.processing.buffer.sizeBytes`|指定用于存储中间结果的缓冲区大小（小于 2GiB）。Indexer 进程中的计算引擎会使用该大小的临时缓冲区，在堆外完成所有中间计算。较大的值允许在一次数据扫描中执行更多聚合，而较小的值则可能需要更多次扫描，具体取决于所执行的查询。支持[易读格式](human-readable-byte.md)。|自动（最大 1GiB）|
|`druid.processing.buffer.poolCacheMaxCount`|处理缓冲区池会缓存缓冲区以供后续使用，这是缓存可增长到的最大数量。注意，如有必要，池可以创建的缓冲区数量会超过其可缓存的数量。|`Integer.MAX_VALUE`|
|`druid.processing.formatString`|Indexer 进程使用该格式字符串为其处理线程命名。|processing-%s|
|`druid.processing.numMergeBuffers`|可用于合并查询结果的直接内存缓冲区数量。缓冲区大小由 `druid.processing.buffer.sizeBytes` 决定。该属性实际上是需要合并缓冲区的查询的并发上限。如果你使用的任何查询需要合并缓冲区（目前仅有 groupBy），则应至少配置 2 个。|`max(2, druid.processing.numThreads / 4)`|
|`druid.processing.numThreads`|可用于并行处理段的处理线程数。经验法则是 `num_cores - 1`，这意味着即使在高负载下，仍有一个核心可用于执行后台任务，例如与 ZooKeeper 通信以及下载段。如果只有一个核心可用，该属性默认为 `1`。|CPU 核心数 - 1（或 1）|
|`druid.processing.numTimeoutThreads`|可用于处理每段查询超时的处理线程数。将该值设置为 `0` 将移除处理每段超时的能力，无论 `perSegmentTimeout` 查询上下文参数如何设置。由于这些线程只负责处理计时器，建议将该值设置为 Indexer 可用查询处理核心总数的较小比例（例如 5%）。|0|
|`druid.processing.fifo`|处理队列是否以先进先出（FIFO）的方式处理优先级相同的任务|`true`|
|`druid.processing.tmpDir`|处理查询时创建的临时文件的存储路径。如果指定，该配置的优先级高于默认的 `java.io.tmpdir` 路径。|`java.io.tmpdir` 所表示的路径|
|`druid.processing.parallelPoolInit`|（实验性）允许在进程启动时并行分配所有合并/处理内存池。如果需要分配多个大缓冲区，这可能会显著加快 Indexer 的启动速度。|`false`|

Druid 所需的直接内存至少为 `druid.processing.buffer.sizeBytes * (druid.processing.numMergeBuffers + druid.processing.numThreads + 1)`。你可以在命令行中提供 `-XX:MaxDirectMemorySize=<VALUE>`，以确保至少有这么多的直接内存可用。

#### 查询配置 {#query-configurations}

参见[通用查询配置](#general-query-configuration)。

#### Indexer 缓存 {#indexer-caching}

你可以通过在此设置缓存配置，选择性地在 Indexer 上启用缓存。

|属性|可能的值|描述|默认值|
|--------|---------------|-----------|-------|
|`druid.realtime.cache.useCache`|true, false|在实时进程上启用缓存。|false|
|`druid.realtime.cache.populateCache`|true, false|在实时进程上填充缓存。|false|
|`druid.realtime.cache.unCacheable`|所有 Druid 查询类型|不缓存的所有查询类型。|`[scan]`|
|`druid.realtime.cache.maxEntrySize`|正整数|缓存条目的最大大小，单位为字节。|1_000_000|

有关如何配置缓存设置，请参阅[缓存配置](#cache-configuration)。

注意，仅支持 `local` 类型缓存和 `caffeine` 缓存等本地缓存。如果使用 `memcached` 等远程缓存，则会被忽略。

### Historical {#historical}

有关 Historical 服务的一般信息，请参阅 [Historical](../design/historical.md)。

这些 Historical 配置可以在 `historical/runtime.properties` 文件中定义。

#### Historical 服务配置 {#historical-service-configuration}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.host`|当前服务的主机。它用于公告当前服务的位置，使其可被其他服务访问。通常应将其设置为使 `http://${druid.host}/` 确实能够与该服务通信的地址|`InetAddress.getLocalHost().getCanonicalHostName()`|
|`druid.bindOnHost`|指示服务的内部 Jetty 服务器是否绑定到 `druid.host`。默认为 false，即绑定到所有网络接口。|false|
|`druid.plaintextPort`|实际监听的端口；除非使用了端口映射，否则该端口与 `druid.host` 上的端口相同|8083|
|`druid.advertisedPlaintextPort`|其他服务用于访问该服务的明文端口（如果与 `druid.plaintextPort` 不同），例如当 sidecar 代理位于 Jetty 前面时。未设置或为非正数时，回退为 `druid.plaintextPort`。参见[公告的明文端口](#advertised-plaintext-port)。|`druid.plaintextPort`|
|`druid.tlsPort`|HTTPS 连接器的 TLS 端口，如果设置了 [druid.enableTlsPort](../operations/tls-support.md)，则会使用该配置。如果 `druid.host` 中包含端口，则该端口将被忽略。该值应为非负整数。|8283|
|`druid.service`|服务的名称。在输出指标和告警时，它被用作维度，以区分各个服务|`druid/historical`|
|`druid.labels`|可选的 JSON 对象，包含用于定义服务器自定义标签的键值对。这些标签会显示在 Web 控制台的“Services”标签页下。示例：`druid.labels={"location":"Airtrunk"}` 或 `druid.labels.location=Airtrunk`|`null`|

#### Historical 通用配置 {#historical-general-configuration}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.server.maxSize`|服务希望被分配的段的最大字节数。只有当该属性大于其所服务段的总大小时，Coordinator 服务才会尝试将段分配给 Historical 服务。由于该属性定义了可分配给 Historical 的段总大小上限，因此其默认值为 `druid.segmentCache.locations` 属性中所有 `maxSize` 值之和。支持易读格式，参见[此处](human-readable-byte.md)。|`druid.segmentCache.locations` 中定义的 `maxSize` 值之和|
|`druid.server.tier`|用于命名存储服务所属分发 tier 的字符串。Coordinator 服务用于管理段的许多[规则](../operations/rule-configuration.md)都可以按 tier 进行设置。|`_default_tier`|
|`druid.server.priority`|在分层架构中，tier 的优先级，从而可以控制查询哪些服务。数字越大，优先级越高。默认值（无优先级）适用于不存在跨副本复制的架构（即没有数据存储重叠的 tier）。数据中心通常具有相同的优先级。|0|

#### 存储段 {#storing-segments}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.segmentCache.locations`|分配给 Historical 服务的段首先存储在本地文件系统（磁盘缓存）中，然后由 Historical 服务提供查询。这些位置定义了本地缓存的存放位置。该值不能为 NULL 或空。示例：`druid.segmentCache.locations=[{"path": "/mnt/druidSegments", "maxSize": "10k", "freeSpacePercent": 1.0}]`。"freeSpacePercent" 为可选项，如果提供，则在存储段时会强制保留该比例的磁盘分区可用空间。但该功能依赖 `File.getTotalSpace()` 和 `File.getFreeSpace()` 方法，因此仅当这些方法在你的文件系统上可以正常工作时才应启用。|none|
|`druid.segmentCache.locationSelector.strategy`|从已配置的 `druid.segmentCache.locations` 中选择段分发位置所用的策略。可选值为 `leastBytesUsed`、`roundRobin`、`random` 或 `mostAvailableSize`。|leastBytesUsed|
|`druid.segmentCache.deleteOnRemove`|服务不再提供某个段时，从缓存中删除该段的文件。|true|
|`druid.segmentCache.dropSegmentDelayMillis`|服务在彻底删除段之前的延迟时长。|30000（30 秒）|
|`druid.segmentCache.infoDir`|Historical 服务会跟踪其所服务的段，以便在服务重启后无需等待 Coordinator 重新分配，即可重新加载相同的段。该路径定义了这些元数据的存储位置。如有需要，将创建该目录。|`${first_location}/info_dir`|
|`druid.segmentCache.announceIntervalMillis`|段从缓存加载期间，公告段的频率。将该值设置为 0 可等待所有段加载完成后再进行公告。|5000（5 秒）|
|`druid.segmentCache.numLoadingThreads`|同时从深度存储中删除或加载的段数量。注意，加载段的工作包括从深度存储下载段、解压缩它们，以及将其加载到内存映射位置。因此，这项工作并非全部受 I/O 限制。根据 CPU 和网络负载，可以考虑将该配置调高。|max(1, CPU 核心数 / 6)|
|`druid.segmentCache.numBootstrapThreads`|Historical 启动和 turbo 加载期间同时加载的段数量。同时也决定了 turbo 加载时 Coordinator 的加载请求批大小。|`druid.segmentCache.numLoadingThreads`|
|`druid.segmentCache.statusQueueMaxSize`|Historical 缓存的段加载/删除请求状态的最大数量。应将其设置为高于未完成请求的峰值数量，并在启用 turbo 加载时考虑 `numBootstrapThreads`。缓存过小可能会驱逐待处理状态，从而导致段被反复分配，产生加载抖动。|100|
|`druid.segmentCache.lazyLoadOnStart`|_已弃用_。请改用 `druid.segmentCache.startupLoadStrategy`。是否在 Historical 启动期间延迟加载段的列元数据。设置为 true 时，段的加载会被推迟到该段首次参与查询时，从而显著缩短 Historical 的启动时间，但该成本会转移到首次查询中。如果设置了 `druid.segmentCache.startupLoadStrategy.type`，则忽略此配置。|false|
|`druid.segmentCache.startupLoadStrategy.type`|选择 Historical 启动期间段列元数据的加载策略。可选值为 `eager`、`lazy` 和 `recent`。参见下方的策略表。|若 `druid.segmentCache.lazyLoadOnStart` 为 true，则为 `lazy`，否则为 `eager`|
|`druid.segmentCache.startupLoadStrategy.period`|ISO 8601 时段，例如 `P7D`。仅由 `recent` 使用，且该策略要求必须设置它：如果未设置，启动失败。零值和负值时段（例如 `P0D` 或 `P-7D`）无效，同样会导致启动失败。设置该属性时还需要设置 `druid.segmentCache.startupLoadStrategy.type`，如果缺少类型，启动会失败。假设 `t` 为 Historical 启动的时间戳，则结束时间晚于 `t - period` 的段（包括开始时间晚于 `t` 的段）会被立即加载。|none|
|`druid.segmentCache.numThreadsToLoadSegmentsIntoPageCacheOnDownload`|在 Historical 服务完成引导后，每次下载新段时，用于异步读取段索引文件并写入空输出流的线程数。建议设置为 1 或 2，或保持未指定以禁用该功能。另请参阅 `druid.segmentCache.numThreadsToLoadSegmentsIntoPageCacheOnBootstrap`|0|
|`druid.segmentCache.numThreadsToLoadSegmentsIntoPageCacheOnBootstrap`|在 Historical 服务引导期间，用于异步读取段索引文件并写入空输出流的线程数。Historical 服务完成引导后，该线程池会被终止。建议设置为可用核心数的一半。如果未指定，则使用 `druid.segmentCache.numThreadsToLoadSegmentsIntoPageCacheOnDownload`。如果两个配置都未指定，则禁用该功能。预先将段加载到页缓存中的好处是：之后查询某个段时，它已经位于页缓存中，只需触发轻微的页错误，而不是代价更高的主页错误，从而使查询延迟更加稳定。注意，将段加载到页缓存只是盲目地读取段索引文件，当本地磁盘上的段总大小超过 RAM 中可用于页缓存的部分时（大致等于主机总 RAM 减去 Druid 进程占用的内存（包括已分配的堆内存和直接内存），再减去主机上其他非 Druid 进程占用的内存），操作系统会自行决定驱逐页缓存中已有的段。因此，用户有责任确保主机有足够的 RAM 容纳所有段，以避免随机驱逐，从而充分利用该功能。|`druid.segmentCache.numThreadsToLoadSegmentsIntoPageCacheOnDownload`|
|`druid.segmentCache.deepStoragePathCacheEntries`|是否以段在深度存储中的位置而非段 ID 来命名段缓存条目，使指向深度存储中相同文件的段共享一份本地副本。当 Druid 在不重写数据的情况下为已有数据分配新的段 ID 时，会产生此类段，例如与追加任务并发运行的替换任务，将追加的段升级为其自身版本时。只有当两个段被分配到同一服务时，才能避免第二份副本。在修改此设置之前，请参阅本表之后的说明。|false|

在 `druid.segmentCache.locations` 中新增 `freeSpacePercent`，是因为 `maxSize` 设置只是理论上的上限，并且假设始终有这么多空间可用于存储段。如果 Druid 的某个 bug 导致未计入的段文件残留在磁盘上，或其他服务向磁盘写入了内容，此检查可以在磁盘被完全填满之前，提前使段加载失败，从而保证主机在其他方面仍可正常使用。

在 `druid.segmentCache.locationSelector.strategy` 中，可以指定 `leastBytesUsed`、`roundRobin`、`random` 或 `mostAvailableSize` 之一，以表示在多个段缓存位置之间分发段的策略。

|策略|描述|
|--------|-----------|
|`leastBytesUsed`|选择绝对已用字节数最少的位置。|
|`roundRobin`|以轮询方式选择位置，不考虑已用字节数或容量。|
|`random`|每次在可用存储位置中随机选择一个段缓存位置。|
|`mostAvailableSize`|在可用存储位置中选择剩余空间最多的段缓存位置。|

注意，如果 `druid.segmentCache.numLoadingThreads` 大于 1，则多个线程可以同时下载不同的段。在这种情况下，使用 `leastBytesUsed` 或 `mostAvailableSize` 策略时，Historical 可能会选择次优的存储位置，因为每次决策都基于请求下载段时存储位置状态的快照。

在 `druid.segmentCache.startupLoadStrategy.type` 中，可以指定 `eager`、`lazy` 或 `recent` 之一，以表示 Historical 服务启动时加载段的策略。

|策略|描述|
|--------|-----------|
|`eager`|默认的启动策略。Historical 服务会在初始启动过程中立即加载所有段的列元数据。|
|`lazy`|为显著缩短 Historical 系统的启动时间，段不会在初始启动阶段加载。相反，加载成本会被推迟，并在查询首次引用某个段时产生。|
|`recent`|在快速启动与查询性能之间取得平衡。Historical 服务只会主动加载 `druid.segmentCache.startupLoadStrategy.period` 所定义的最近时段（或更新）内的段的列元数据。较旧的段会在首次被查询时按需加载。|

启动加载策略仅适用于启动期间加载的段；之后加载的段始终会被主动加载。部分下载的虚拟存储段会忽略该策略，因为它们始终会推迟到首次使用时才构建索引。

当 `druid.segmentCache.deepStoragePathCacheEntries` 为 `true` 时：

- 缓存目录以数据源名称和段加载规范的哈希命名，只要服务仍在提供使用该目录的任何段，该目录就会被保留。
- 当两个段共享文件时，Coordinator 和 `segment/used` 指标仍会按各自的完整大小计算每个段，而 `druid.segmentCache.locations` 中占用的空间则只计算一次共享文件。在此期间，服务报告的段字节数可能会超过其磁盘上的实际字节数。
- 在该设置改变之后启动时，服务会重命名其段缓存的目录，因此已缓存的段不会被重新下载。当你关闭该设置时，在那一刻共享同一目录的段中只有一个会保留该目录，其余段将被重新加载。
- 没有该设置的 Druid 版本无法使用以这种方式命名的目录。在降级到此类版本之前，请将其设置为 `false` 并重启服务一次。
- 墓碑段和每任务段缓存不受影响。

段通常只会在短时间内共享文件。新 ID 的段会覆盖由其生成的原段，因此 Coordinator 会将较旧的段标记为未使用，并在较新的段加载完成后不久将其删除。其余时间，每个缓存目录只服务于一个段。

#### 加载段 {#loading-segments}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.segment.timeline.fastIntervalSearch`|（实验性）布尔标志，用于启用对内存中时间线上段的更快搜索。启用后，该设置会使用基于[区间树](https://en.wikipedia.org/wiki/Interval_tree)的索引来组织内存中的时间线，从而加快段的加载和搜索。|false|

#### Historical 查询配置 {#historical-query-configs}

##### 并发请求 {#concurrent-requests}

Druid 使用 Jetty 处理 HTTP 请求。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.server.http.numThreads`|HTTP 请求的线程数。|max(10, (核心数 * 17) / 16 + 2) + 30|
|`druid.server.http.queueSize`|Jetty 服务器用于临时存储传入客户端连接的工作队列大小。如果设置了该值，并且 Jetty 因队列已满而拒绝某个请求，则客户端将观察到请求失败，TCP 连接会被立即关闭，且服务器返回完全为空的响应。|无界|
|`druid.server.http.maxIdleTime`|连接的 Jetty 最大空闲时间。|`PT5M`|
|`druid.server.http.enableRequestLimit`|如果启用，请求不会在 Jetty 队列中排队，而是直接返回 "HTTP 429 Too Many Requests" 错误响应。|false|
|`druid.server.http.defaultQueryTimeout`|查询超时时间，超过该时间未完成的查询将被取消。接受[易读时长格式](human-readable-duration.md)，包括数字形式的毫秒、带 `5m` 等后缀的值，以及 `PT5M` 等 ISO-8601 时长。|`300s`|
|`druid.server.http.gracefulShutdownTimeout`|关闭时，Jetty 等待进行中的请求（例如查询）完成的时长，超时后关闭其余连接。空闲连接大约在一秒后关闭。该等待在 `druid.server.http.unannouncePropagationDelay` 经过后开始。`PT0S` 表示不等待。|`PT30S`|
|`druid.server.http.unannouncePropagationDelay`|关闭 Jetty 之前，等待 ZooKeeper 取消公告传播的时长。这是最短时长，`druid.server.http.gracefulShutdownTimeout` 只有在该时段过去之后才开始计时。|`PT0S`（不等待）|
|`druid.server.http.maxQueryTimeout`|允许的最大查询超时时间。接受[易读时长格式](human-readable-duration.md)。时长值必须在 1 到 `Long.MAX_VALUE` 毫秒之间（含边界）。超过此限制的查询将被拒绝。参见 [query-context](../querying/query-context-reference.md)。|`Long.MAX_VALUE`|
|`druid.server.http.maxRequestHeaderSize`|请求头的最大大小，单位为字节。更大的请求头会占用更多内存，并可能使服务器更容易受到拒绝服务攻击。|8 * 1024|
|`druid.server.http.headerCacheSize`|Jetty 为每个客户端连接保留的缓存大小，用于避免在同一连接上的请求之间重复解析相同的请求头。默认禁用（0），因为它节省的解析开销相比处理 Druid 请求的工作量可以忽略不计，并且使用该缓存的每个连接在保持打开期间都会占用额外的堆内存。大多数部署应将其保持为 0。|0|
|`druid.server.http.contentSecurityPolicy`|为每个非 POST 响应设置的 Content-Security-Policy 响应头值。将该属性设置为空字符串或省略该属性，都会使用默认值 `frame-ancestors: none`。|`frame-ancestors 'none'`|

##### 处理 {#processing}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.processing.buffer.sizeBytes`|指定用于存储中间结果的缓冲区大小（小于 2GiB）。Historical 和实时进程中的计算引擎都会使用该大小的临时缓冲区，在堆外完成所有中间计算。较大的值允许在一次数据扫描中执行更多聚合，而较小的值则可能需要更多次扫描，具体取决于所执行的查询。支持[易读格式](human-readable-byte.md)。|自动（最大 1GiB）|
|`druid.processing.buffer.poolCacheMaxCount`|处理缓冲区池会缓存缓冲区以供后续使用，这是缓存可增长到的最大数量。注意，如有必要，池可以创建的缓冲区数量会超过其可缓存的数量。|`Integer.MAX_VALUE`|
|`druid.processing.formatString`|实时和 Historical 进程使用该格式字符串为其处理线程命名。|processing-%s|
|`druid.processing.numMergeBuffers`|可用于合并查询结果的直接内存缓冲区数量。缓冲区大小由 `druid.processing.buffer.sizeBytes` 决定。该属性实际上是需要合并缓冲区的查询的并发上限。如果你使用的任何查询需要合并缓冲区（目前仅有 groupBy），则应至少配置 2 个。|`max(2, druid.processing.numThreads / 4)`|
|`druid.processing.numThreads`|可用于并行处理段的处理线程数。经验法则是 `num_cores - 1`，这意味着即使在高负载下，仍有一个核心可用于执行后台任务，例如与 ZooKeeper 通信以及下载段。如果只有一个核心可用，该属性默认为 `1`。|CPU 核心数 - 1（或 1）|
|`druid.processing.numTimeoutThreads`|可用于处理每段查询超时的处理线程数。将该值设置为 `0` 将移除处理每段超时的能力，无论 `perSegmentTimeout` 查询上下文参数如何设置。由于这些线程只负责处理计时器，建议将该值设置为 Historical 可用查询处理核心总数的较小比例（例如 5%）。|0|
|`druid.processing.fifo`|处理队列是否以先进先出（FIFO）的方式处理优先级相同的任务|`true`|
|`druid.processing.tmpDir`|处理查询时创建的临时文件的存储路径。如果指定，该配置的优先级高于默认的 `java.io.tmpdir` 路径。|`java.io.tmpdir` 所表示的路径|
|`druid.processing.parallelPoolInit`|（实验性）允许在进程启动时并行分配所有合并/处理内存池。如果需要分配多个大缓冲区，这可能会显著加快 Historical/Broker 的启动速度。|`false`|

Druid 所需的直接内存至少为 `druid.processing.buffer.sizeBytes * (druid.processing.numMergeBuffers + druid.processing.numThreads + 1)`。你可以在命令行中提供 `-XX:MaxDirectMemorySize=<VALUE>`，以确保至少有这么多的直接内存可用。

##### Historical 查询配置 {#historical-query-configuration}

参见[通用查询配置](#general-query-configuration)。

#### Historical 缓存 {#historical-caching}

你可以通过在此设置缓存配置，选择性地只在 Historical 上启用缓存。

|属性|可能的值|描述|默认值|
|--------|---------------|-----------|-------|
|`druid.historical.cache.useCache`|true, false|在 Historical 上启用缓存。|false|
|`druid.historical.cache.populateCache`|true, false|在 Historical 上填充缓存。|false|
|`druid.historical.cache.unCacheable`|所有 Druid 查询类型|不缓存的所有查询类型。|`[scan]`|
|`druid.historical.cache.maxEntrySize`|正整数|缓存条目的最大大小，单位为字节。|1_000_000|

有关如何配置缓存设置，请参阅[缓存配置](#cache-configuration)。

## 查询服务器 {#query-server}

本节包含建议的[三服务器配置](../design/architecture.md#druid-servers)中，驻留在查询服务器（Broker）上的服务的配置选项。

此处还提供了 [Router 进程](../design/router.md)的配置选项。

### Broker {#broker}

有关 Broker 进程的一般信息，请参阅[此处](../design/broker.md)。

这些 Broker 配置可以在 `broker/runtime.properties` 文件中定义。

#### Broker 进程配置 {#broker-process-configs}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.host`|当前进程的主机。它用于公告当前进程的位置，使其可被其他进程访问。通常应将其设置为使 `http://${druid.host}/` 确实能够与该进程通信的地址|`InetAddress.getLocalHost().getCanonicalHostName()`|
|`druid.bindOnHost`|指示进程的内部 Jetty 服务器是否绑定到 `druid.host`。默认为 false，即绑定到所有网络接口。|false|
|`druid.plaintextPort`|实际监听的端口；除非使用了端口映射，否则该端口与 `druid.host` 上的端口相同|8082|
|`druid.advertisedPlaintextPort`|其他服务用于访问该服务的明文端口（如果与 `druid.plaintextPort` 不同），例如当 sidecar 代理位于 Jetty 前面时。未设置或为非正数时，回退为 `druid.plaintextPort`。参见[公告的明文端口](#advertised-plaintext-port)。|`druid.plaintextPort`|
|`druid.tlsPort`|HTTPS 连接器的 TLS 端口，如果设置了 [druid.enableTlsPort](../operations/tls-support.md)，则会使用该配置。如果 `druid.host` 中包含端口，则该端口将被忽略。该值应为非负整数。|8282|
|`druid.service`|服务的名称。在输出指标和告警时，它被用作维度，以区分各个服务|`druid/broker`|
|`druid.labels`|可选的 JSON 对象，包含用于定义服务器自定义标签的键值对。这些标签会显示在 Web 控制台的“Services”标签页下。示例：`druid.labels={"location":"Airtrunk"}` 或 `druid.labels.location=Airtrunk`|`null`|

#### 查询配置 {#query-configuration}

##### 查询路由 {#query-routing}

|属性|可能的值|描述|默认值|
|--------|---------------|-----------|-------|
|`druid.broker.balancer.type`|`random`、`connectionCount`|决定 Broker 如何在 Historical 进程之间均衡连接。`random` 随机选择，`connectionCount` 选择活动连接数最少的进程。|`random`|
|`druid.broker.select.tier`|`highestPriority`、`lowestPriority`、`custom`、`preferred`|如果集群中段在多个 tier 之间进行了跨副本复制，你可以让 Broker 优先选择具有特定优先级的 tier 中的段。|`highestPriority`|
|`druid.broker.select.tier.custom.priorities`|整数优先级数组，例如 `[-1, 0, 1, 2]`|使用自定义优先级列表选择 tier 中的服务器。|仅当 `druid.broker.select.tier` 设置为 `custom` 时该配置才生效。如果 `druid.broker.select.tier` 设置为 `custom` 但未指定此配置，则效果与 `druid.broker.select.tier` 设置为 `highestPriority` 相同。如果不存在具有该优先级的对应 tier，则该配置中的任一整数都可以被忽略。在此配置中明确指定了优先级的 tier 总是比未指定的 tier 拥有更高的优先级，而未指定的 tier 之间则采用 `highestPriority` 策略。|
|`druid.broker.select.tier.preferred.tier`|首选 tier 名称，例如 `_default_tier`|非空值，用于指定优先选择查询所用 Historical 服务器的 tier。如果首选 tier 中的 Historical 服务器数量不足，则会选择其他 tier（如果存在）中的服务器。仅当 `druid.broker.select.tier` 设置为 `preferred` 时该配置才生效。|null|
|`druid.broker.select.tier.preferred.priority`|`highest`、`lowest`|如果首选 tier 中有多个候选者，则指定选择候选者的优先级。默认情况下，Historical 的优先级越高，被选中的机会就越大。仅当 `druid.broker.select.tier` 设置为 `preferred` 时该配置才生效。|`highest`|

##### 查询优先级与分道 {#query-prioritization-and-laning}

分道策略使你能够控制异构查询负载的容量利用率。通过分道，Broker 会检查并对查询进行分类，以将其分配到某个车道（lane）。车道具有由 Broker 强制执行的容量限制，可用于确保为其他车道或交互式查询（不属于任何车道）预留足够的资源，或限制车道内查询的整体吞吐量。超出容量的请求会以 HTTP 429 状态码被丢弃。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.query.scheduler.numThreads`|同时运行的查询的最大数量。当该参数设置得低于 `druid.server.http.numThreads` 时，超出限制的查询请求会被放入 Jetty 请求队列中。这样可以为非查询请求保留剩余的 Jetty 线程。<br /><br />当该参数设置为等于或高于 `druid.server.http.numThreads` 时，该参数不生效。|无界|
|`druid.query.scheduler.laning.strategy`|用于将查询分配到车道以控制特定类别查询容量的分道策略。|`none`|
|`druid.query.scheduler.prioritization.strategy`|用于自动分配优先级的查询优先级策略。|`manual`|

##### 优先级策略 {#prioritization-strategies}

###### 手动优先级策略 {#manual-prioritization-strategy}

使用此配置时，查询永远不会被自动分配优先级，而是保留在[查询上下文](../querying/query-context-reference.md)中通过 `priority` 键手动设置的优先级。将 `druid.query.scheduler.prioritization.strategy` 设置为 `manual` 可以显式启用此模式。

###### 阈值优先级策略 {#threshold-prioritization-strategy}

该优先级策略会降低超过一组可配置阈值的查询的优先级，这些阈值包括数据距今的久远程度、查询覆盖的时间间隔大小，或参与查询的段数量。

将 `druid.query.scheduler.prioritization.strategy` 设置为 `threshold` 即可启用该策略。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.query.scheduler.prioritization.periodThreshold`|在自动调整查询优先级之前，可查询的数据最久距今多长时间的 ISO 时长阈值。|none|
|`druid.query.scheduler.prioritization.durationThreshold`|在自动调整优先级之前，查询的时间间隔所能跨越的最大时长的 ISO 时长阈值。|none|
|`druid.query.scheduler.prioritization.segmentCountThreshold`|在自动调整优先级之前，参与查询的段的最大数量阈值。|none|
|`druid.query.scheduler.prioritization.segmentRangeThreshold`|在自动调整优先级之前，查询所能跨越的最大段范围的 ISO 时长阈值。|none|
|`druid.query.scheduler.prioritization.adjustment`|降低超过任一阈值的查询优先级的幅度。|5|

##### 分道策略 {#laning-strategies}

###### 无分道策略 {#no-laning-strategy}

在此模式下，查询永远不会被分配到车道，并发查询数仅受 `druid.server.http.numThreads` 或 `druid.query.scheduler.numThreads`（如已设置）的限制。这是 Druid 查询调度器的默认运行模式。可以通过将 `druid.query.scheduler.laning.strategy` 设置为 `none` 来显式启用此策略。

###### “高/低”分道策略 {#high-low-laning-strategy}

该分道策略会自动将 `priority` 低于零的查询划分到 `low` 查询车道。优先级为零（默认值）或更高的查询被视为“交互式”查询。可以将 `low` 查询的上限设置为总容量（或 HTTP 线程池大小）的某个期望百分比，从而为交互式查询预留容量。`low` 车道中的查询_不_保证能获得其容量，该容量可能会被交互式查询占用，但在总容量可用时，可以使用至此上限。

如果在[查询上下文](../querying/query-context-reference.md)的 `lane` 参数中指定了 `low` 车道，则会覆盖计算出的车道。

将 `druid.query.scheduler.laning.strategy=hilo` 设置即可启用该策略。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.query.scheduler.laning.maxLowPercent`|`druid.server.http.numThreads` 或 `druid.query.scheduler.numThreads` 中较小值的最大百分比，用于定义优先级低于 0 的查询可使用的 HTTP 线程数。该值必须为 1 到 100 之间的整数，并会向上取整|无默认值，使用该模式时必须设置|

##### 子查询物化的护栏 {#guardrails-for-materialization-of-subqueries}

Druid 将子查询的行存储在位于 Java 堆中的临时表中。在 Druid 中避免大型子查询是一种良好的实践。
因此，Druid 内置了护栏，以防止查询生成可能耗尽堆空间的子查询结果。集群管理员可以在集群级别设置这些护栏，也可以按查询级别根据需要进行修改。
以下是集群管理员可以设置、用于限制子查询结果的护栏：

1. Broker 配置中的 `druid.server.http.maxSubqueryRows` 用于为整个集群设置默认值，查询上下文中的 `maxSubqueryRows` 用于设置子查询可生成的行数上限
2. Broker 配置中的 `druid.server.http.maxSubqueryBytes` 用于为整个集群设置默认值，查询上下文中的 `maxSubqueryBytes` 用于设置子查询可生成的字节数上限

按字节限制子查询属于实验性功能，因为它以不同方式物化结果。

你可以将 `maxSubqueryBytes` 配置为以下值：

* `disabled`：开箱即用的默认设置。它会禁用子查询的基于字节的限制，实际上关闭了该功能。
* `auto`：Druid 根据可用的堆空间和最大并发查询数，自动决定最优的基于字节的限制。
* 正长整数值：用户可以手动指定单个查询的子查询结果可占用的堆内存字节数。

由于 Java 对象与 Frame 格式之间需要进行转换，如果子查询生成的行数达到约一千万甚至更多的数量级，设置 `maxSubqueryBytes` 可能会变慢。在这种情况下，请为此类查询禁用 `maxSubqueryBytes` 设置，评估子查询生成的行数，并将 `maxSubqueryRows` 覆盖为合适的值。

如果你选择修改或设置上述任何限制，还必须考虑处理子查询数据的所有 Broker、Historical 和任务 Peon 的堆大小，以容纳子查询结果。
目前没有计算正确值的公式，最佳方法是反复试验。

###### 手动分道策略 {#manual-laning-strategy}

该分道策略最适合于查询 Druid 的一个或多个外部应用能够手动决定某个查询应属于哪个车道的场景。通过配置车道名称到百分比或精确最大容量的映射，[查询上下文](../querying/query-context-reference.md)中 `lane` 参数匹配的查询将受到这些限制。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.query.scheduler.laning.lanes.{name}`|可在已定义车道中同时运行的查询的最大百分比或精确限制。可以以此方式定义任意数量的车道。车道名称 'total' 和 'default' 为内部保留。|无默认值，必须至少定义一个上限大于 0 的车道。如果 `druid.query.scheduler.laning.isLimitPercent` 设置为 `true`，则值必须为 1 到 100 之间的整数。|
|`druid.query.scheduler.laning.isLimitPercent`|如果设置为 `true`，则 `druid.query.scheduler.laning.lanes` 中设置的值将被视为 `druid.server.http.numThreads` 或 `druid.query.scheduler.numThreads` 中较小值的百分比。注意，在此模式下，各车道的值之和_不_必为 100%，并且可以超过 100%。|`false`|

###### 加权分道策略 {#weighted-laning-strategy}

该分道策略根据查询突破了一组可配置阈值中的多少个，为每个查询分配一个成本，然后将查询路由到其满足 `minCost` 的限制最严格的车道。它是 “高/低” 策略的更细粒度替代方案：不是二元划分，而是突破一个阈值的查询，与突破多个阈值的查询，可以被分配到不同的车道。所用阈值与[阈值优先级策略](#threshold-prioritization-strategy)相同（数据年龄、查询时间间隔时长、段数量以及段的总范围）。查询每突破一个阈值，就会将该阈值的权重计入其成本中：默认权重为 1；如果设置了对应的单阈值权重（`periodWeight`、`durationWeight`、`segmentCountWeight`、`segmentRangeWeight`），则可以使用更大的值，从而让某一维度的突破比其他维度计为更多。成本为 0 的查询不会被分配车道，而是在交互式（默认）池中运行。

如果在[查询上下文](../querying/query-context-reference.md)的 `lane` 参数中指定了车道，则会覆盖计算出的车道。

将 `druid.query.scheduler.laning.strategy=weighted` 设置即可启用该策略。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.query.scheduler.laning.periodThreshold`|ISO 8601 时段。如果查询的任一时间间隔开始于 `now - periodThreshold` 之前（即读取了比此更久远的数据），则该查询计为 1。|null（不计算）|
|`druid.query.scheduler.laning.durationThreshold`|ISO 8601 时长（不得包含月或年部分）。如果查询的总时间间隔时长超过此值，则该查询计为 1。|null（不计算）|
|`druid.query.scheduler.laning.segmentCountThreshold`|如果查询涉及的段数量超过此值，则该查询计为 1。必须大于 0。|null（不计算）|
|`druid.query.scheduler.laning.segmentRangeThreshold`|ISO 8601 时长（不得包含月或年部分）。如果查询涉及的不同段的时间范围总和超过此值，则该查询计为 1。|null（不计算）|
|`druid.query.scheduler.laning.periodWeight`|查询突破 `periodThreshold` 时，计入其成本的可选权重。必须为大于等于 1 的整数，且必须设置 `periodThreshold`。|1|
|`druid.query.scheduler.laning.durationWeight`|查询突破 `durationThreshold` 时，计入其成本的可选权重。必须为大于等于 1 的整数，且必须设置 `durationThreshold`。|1|
|`druid.query.scheduler.laning.segmentCountWeight`|查询突破 `segmentCountThreshold` 时，计入其成本的可选权重。必须为大于等于 1 的整数，且必须设置 `segmentCountThreshold`。|1|
|`druid.query.scheduler.laning.segmentRangeWeight`|查询突破 `segmentRangeThreshold` 时，计入其成本的可选权重。必须为大于等于 1 的整数，且必须设置 `segmentRangeThreshold`。|1|
|`druid.query.scheduler.laning.lanes`|车道名称到其配置的映射。至少必须定义一个车道。每个车道的配置包含两个字段：`minCost`，即分配到该车道所需的最低查询成本（查询会被分配到其满足的、`minCost` 最高的车道；该值必须大于 0，且各车道之间必须唯一，以确保车道选择具有确定性），以及 `maxPercent`，即该车道中的查询可同时使用的 `druid.server.http.numThreads` 或 `druid.query.scheduler.numThreads` 中较小值的最大百分比（1 到 100 之间的整数）。车道名称 'total' 和 'default' 为内部保留。|无默认值，必须至少定义一个车道|

`periodThreshold`、`durationThreshold`、`segmentCountThreshold` 或 `segmentRangeThreshold` 中至少必须设置一个。例如，以下配置会将突破 1 或 2 个阈值的查询路由到容量上限为 30% 的 `low` 车道，将突破 3 或 4 个阈值的查询路由到容量上限为 10% 的 `very-low` 车道：

```json
{
  "strategy": "weighted",
  "periodThreshold": "P1M",
  "durationThreshold": "P1D",
  "segmentCountThreshold": 1000,
  "segmentRangeThreshold": "P180D",
  "lanes": {
    "low": { "minCost": 1, "maxPercent": 30 },
    "very-low": { "minCost": 3, "maxPercent": 10 }
  }
}
```

##### 服务器配置 {#server-configuration}

Druid 使用 Jetty 处理 HTTP 请求。每个正在处理的查询都会占用 `druid.server.http.numThreads` 中的一个线程，因此可以考虑将 `druid.query.scheduler.numThreads` 设置为较小的值，以便为健康检查、lookup 加载以及其他非查询类（通常耗时非常短）的 HTTP 请求保留 HTTP 线程。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.server.http.numThreads`|HTTP 请求的线程数。|max(10, (核心数 * 17) / 16 + 2) + 30|
|`druid.server.http.queueSize`|Jetty 服务器用于临时存储传入客户端连接的工作队列大小。如果设置了该值，并且 Jetty 因队列已满而拒绝某个请求，则客户端将观察到请求失败，TCP 连接会被立即关闭，且服务器返回完全为空的响应。|无界|
|`druid.server.http.maxIdleTime`|连接的 Jetty 最大空闲时间。|`PT5M`|
|`druid.server.http.enableRequestLimit`|如果启用，请求不会在 Jetty 队列中排队，而是直接返回 "HTTP 429 Too Many Requests" 错误响应。|false|
|`druid.server.http.defaultQueryTimeout`|查询超时时间，超过该时间未完成的查询将被取消。接受[易读时长格式](human-readable-duration.md)，包括数字形式的毫秒、带 `5m` 等后缀的值，以及 `PT5M` 等 ISO-8601 时长。|`300s`|
|`druid.server.http.maxScatterGatherBytes`|执行一个查询时，从 Historical 和实时进程等数据进程中收集的最大字节数。超过该限制的查询将失败。这是一项高级配置，用于在 Broker 负载很重、无法快速使用内存中收集的数据并导致内存溢出（OOM）时提供保护。在查询时，可以通过上下文中的 `maxScatterGatherBytes` 进一步降低此限制。注意，如果 Broker 从未承受过很大的并发负载，那么设置较大的限制未必不好，因为收集的数据会被快速处理并释放内存。支持易读格式，参见[此处](human-readable-byte.md)。|`Long.MAX_VALUE`|
|`druid.server.http.maxSubqueryRows`|每个查询所有子查询的最大行数。Druid 将子查询的行存储在位于 Java 堆中的临时表中。`druid.server.http.maxSubqueryRows` 是一项护栏，用于防止系统耗尽可用堆空间。当子查询超过行数限制时，Druid 会抛出资源超限异常："Subquery generated results beyond maximum."<br /><br />在 Druid 中避免大型子查询是一种良好的实践。但是，如果你选择提高子查询行数限制，则还必须增加所有为子查询处理数据的 Broker、Historical 和任务 Peon 的堆大小，以容纳子查询结果。<br /><br />目前没有计算正确值的公式，最佳方法是反复试验。|100000|
|`druid.server.http.maxSubqueryBytes`|每个查询所有子查询的最大字节数。由于结果存储在 Java 堆上，`druid.server.http.maxSubqueryBytes` 与 `druid.server.http.maxSubqueryRows` 一样是一项护栏，用于防止堆空间耗尽。当子查询超过字节限制时，Druid 会抛出资源超限异常。护栏值为负数表示 Druid 不按内存进行限制。可以设置为 'disabled'，即不按字节限制子查询结果；设置为 'auto'，即自动根据可用堆空间设置该值；或设置为正长整数，表示每个查询的子查询结果可以占用的字节数。目前该功能仍为实验性功能，因为它以不同的格式物化结果。|'disabled'|
|`druid.server.http.gracefulShutdownTimeout`|关闭时，Jetty 等待进行中的请求（例如查询）完成的时长，超时后关闭其余连接。空闲连接大约在一秒后关闭。该等待在 `druid.server.http.unannouncePropagationDelay` 经过后开始。`PT0S` 表示不等待。|`PT30S`|
|`druid.server.http.unannouncePropagationDelay`|关闭 Jetty 之前，等待 ZooKeeper 取消公告传播的时长。这是最短时长，`druid.server.http.gracefulShutdownTimeout` 只有在该时段过去之后才开始计时。|`PT0S`（不等待）|
|`druid.server.http.maxQueryTimeout`|允许的最大查询超时时间。接受[易读时长格式](human-readable-duration.md)。时长值必须在 1 到 `Long.MAX_VALUE` 毫秒之间（含边界）。超过此限制的查询将被拒绝。参见 [query-context](../querying/query-context-reference.md)。|`Long.MAX_VALUE`|
|`druid.server.http.maxRequestHeaderSize`|请求头的最大大小，单位为字节。更大的请求头会占用更多内存，并可能使服务器更容易受到拒绝服务攻击。|8 * 1024|
|`druid.server.http.headerCacheSize`|Jetty 为每个客户端连接保留的缓存大小，用于避免在同一连接上的请求之间重复解析相同的请求头。默认禁用（0），因为它节省的解析开销相比处理 Druid 请求的工作量可以忽略不计，并且使用该缓存的每个连接在保持打开期间都会占用额外的堆内存。大多数部署应将其保持为 0。|0|
|`druid.server.http.contentSecurityPolicy`|为每个非 POST 响应设置的 Content-Security-Policy 响应头值。将该属性设置为空字符串或省略该属性，都会使用默认值 `frame-ancestors: none`。|`frame-ancestors 'none'`|
|`druid.server.http.enableHSTS`|设置为 true 时，Druid 服务会在所有 HTTP 响应中添加严格传输安全响应头 `Strict-Transport-Security: max-age=63072000; includeSubDomains`|`false`|

##### 客户端配置 {#client-configuration}

Druid Broker 使用 HTTP 客户端与数据服务器（Historical 服务器和实时任务）通信。该客户端具有以下配置选项。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.broker.http.numConnections`|Broker 连接 Historical 和实时进程的连接池大小。如果需要与同一进程通信的查询数量超过此数量，则多余的查询将排队等待。|20|
|`druid.broker.http.eagerInitialization`|指示 Broker 到 Historical 和实时进程的 HTTP 连接应被急切地初始化。设置为 true 时，初始化阶段即会创建 `numConnections` 个连接|`true`|
|`druid.broker.http.compressionCodec`|Broker 向 Historical 和实时进程请求的响应编码方式。可以是 `zstd`、`gzip` 或 `identity`。如果未设置，Broker 会优先请求 `zstd`，其次请求 `gzip`；如果无法加载 zstd 原生库，则只请求 `gzip`。参见 [HTTP 压缩](../operations/http-compression.md)。|未设置|
|`druid.broker.http.readTimeout`|从 Historical 服务器和实时任务读取数据的超时时间。支持[易读时长](human-readable-duration.md)，例如 `15m` 或 `PT15M`。|`PT15M`|
|`druid.broker.http.unusedConnectionTimeout`|连接池中空闲连接的超时时间。池中的连接在此超时后会被关闭，并建立新的连接。该超时时间应小于 `druid.broker.http.readTimeout`。建议将该超时时间设置为 `druid.broker.http.readTimeout` 的约 90%。支持[易读时长](human-readable-duration.md)，例如 `4m` 或 `PT4M`。|`PT4M`|
|`druid.broker.http.maxQueuedBytes`|每个查询在对数据服务器通道施加[背压](../operations/basic-cluster-tuning.md#broker-backpressure)之前，允许排队的最大字节数。<br /><br />与 `druid.server.http.maxScatterGatherBytes` 类似，但 `maxQueuedBytes` 触发的是[背压](../operations/basic-cluster-tuning.md#broker-backpressure)，而不是查询失败。设置为零可禁用。你可以通过使用[`maxQueuedBytes` 查询上下文参数](../querying/query-context-reference.md)覆盖此设置。Druid 支持[易读格式](human-readable-byte.md)。|25 MB 或最大 Broker 堆大小的 2%，以较大者为准。|
|`druid.broker.http.numMaxThreads`|最大 I/O 工作线程数|(核心数) * 3 / 2 + 1|
|`druid.broker.http.connectTimeout`|Broker 用于向 Historical 和实时进程分发查询的 HTTP 客户端的连接超时时间。支持[易读时长](human-readable-duration.md)，例如 `10s` 或 `PT10S`。|`PT10S`|
|`druid.broker.http.allocator`|直接 RPC HTTP 客户端使用的 Netty 内存分配器。可选值为 `adaptive`（根据负载在 `pooled` 和 `unpooled` 之间自适应）、`pooled` 或 `unpooled`。|`adaptive`|
|`druid.broker.http.poolImplementation`|连接池如何跟踪需求，两种方式都不会超过 `numConnections`。使用 `adaptive` 时，每个查询都会丢弃其遇到的所有过期或损坏的连接，只有在没有可用连接时才会新建连接，因此连接池会回落到实际流量所需的连接数。使用 `retaining` 时，连接池会保留它打开过的每一个连接，并以一对一的方式用新连接替换过期或损坏的连接，因此其连接数保持在历史最高水位。|`retaining`|


##### 重试策略 {#retry-policy}

Druid Broker 可以选择在内部对查询因瞬时错误而进行重试。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.broker.retryPolicy.numTries`|尝试次数。|1|

##### 处理 {#processing-1}

Broker 对嵌套的 groupBy 查询使用处理配置。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.processing.buffer.sizeBytes`|指定用于存储中间结果的缓冲区大小（小于 2GiB）。Historical 和实时进程中的计算引擎都会使用该大小的临时缓冲区，在堆外完成所有中间计算。较大的值允许在一次数据扫描中执行更多聚合，而较小的值则可能需要更多次扫描，具体取决于所执行的查询。支持[易读格式](human-readable-byte.md)。|自动（最大 1GiB）|
|`druid.processing.buffer.poolCacheInitialCount`|初始化中间结果池中分配的缓冲区数量。注意，如有必要，池可以创建更多缓冲区。|`0`|
|`druid.processing.buffer.poolCacheMaxCount`|处理缓冲区池会缓存缓冲区以供后续使用，这是缓存可增长到的最大数量。注意，如有必要，池可以创建的缓冲区数量会超过其可缓存的数量。|`Integer.MAX_VALUE`|
|`druid.processing.numMergeBuffers`|可用于合并查询结果的直接内存缓冲区数量。缓冲区大小由 `druid.processing.buffer.sizeBytes` 决定。该属性实际上是需要合并缓冲区的查询的并发上限。如果你使用的任何查询需要合并缓冲区（目前仅有 groupBy），则应至少配置 2 个。|`max(2, druid.processing.numThreads / 4)`|
|`druid.processing.fifo`|处理队列是否以先进先出（FIFO）的方式处理优先级相同的任务|`true`|
|`druid.processing.tmpDir`|处理查询时创建的临时文件的存储路径。如果指定，该配置的优先级高于默认的 `java.io.tmpdir` 路径。|`java.io.tmpdir` 所表示的路径|
|`druid.processing.merge.useParallelMergePool`|在专用的异步 ForkJoinPool 上为 Broker 启用自动并行合并。如果为 `false`，则合并将在 `HTTP` 线程池上串行完成。|`true`|
|`druid.processing.merge.parallelism`|ForkJoinPool 的大小。注意，默认配置假设 `Runtime.getRuntime().availableProcessors()` 返回的值代表每个物理核心 2 个超线程，并将该值乘以 `0.75`，以尝试设置为物理核心数的 1.5 倍。|`Runtime.getRuntime().availableProcessors() * 0.75`（向上取整）|
|`druid.processing.merge.defaultMaxQueryParallelism`|每个查询默认允许的最大并行合并任务数。注意，默认配置假设 `Runtime.getRuntime().availableProcessors()` 返回的值代表每个物理核心 2 个超线程，并将该值乘以 `0.5`，以尝试设置为物理核心数。|`Runtime.getRuntime().availableProcessors() * 0.5`（向上取整）|
|`druid.processing.merge.awaitShutdownMillis`|进程关闭时，在非正常停止 ForkJoinPool 合并任务之前，等待其完成的时间（毫秒）。|`60_000`|
|`druid.processing.merge.targetRunTimeMillis`|每个 ForkJoinPool 合并任务理想的运行时长，超过后会分叉出新任务以继续合并序列。|100|
|`druid.processing.merge.initialYieldNumRows`|每个 ForkJoinPool 合并任务在分叉出新任务以继续合并序列之前，应产出的行数。|16384|
|`druid.processing.merge.smallBatchNumRows`|ForkJoinPool 合并任务中操作的结果批次大小。|4096|

Druid 所需的直接内存至少为 `druid.processing.buffer.sizeBytes * (druid.processing.numMergeBuffers + 1)`。你可以在命令行中提供 `-XX:MaxDirectMemorySize=<VALUE>`，以确保至少有这么多的直接内存可用。

##### Broker 查询配置 {#broker-query-configuration}

参见[通用查询配置](#general-query-configuration)。

###### Broker 生成查询的配置补充 {#broker-generated-query-configuration-supplementation}

Broker 会在内部生成查询。本配置部分说明运维人员如何增强这些查询的配置。

目前唯一支持的增强方式是覆盖默认查询上下文。这使运维人员可以根据需要灵活调整。该配置的一个常见用途是覆盖集群生成查询的查询优先级，以避免它们以默认优先级 0 运行。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.broker.internal.query.config.context`|以 `key:value` 格式字符串表示的查询上下文 map，将添加到 Broker 内部生成的查询中。|null|

#### 动态配置 {#dynamic-configuration-1}

Broker 提供了动态配置，可在不重启服务的情况下动态调整某些行为。
你可以使用 [Web 控制台](../operations/web-console.md)（推荐）或通过 [Broker 动态配置 API](../api-reference/dynamic-configuration-api.md#broker-dynamic-configuration) 配置这些参数。

#### SQL {#sql}

Druid SQL 服务器通过 Broker 上的以下属性进行配置。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.sql.enable`|是否完全启用 SQL，包括后台元数据获取。如果为 false，则会覆盖所有其他 SQL 相关属性，并完全禁用 SQL 元数据、服务和规划功能。|true|
|`druid.sql.avatica.enable`|是否在 `/druid/v2/sql/avatica/` 上启用 JDBC 查询。|true|
|`druid.sql.avatica.maxConnections`|Avatica 服务器的最大打开连接数。这些并非 HTTP 连接，而是逻辑客户端连接，可能跨越多个 HTTP 连接。|25|
|`druid.sql.avatica.maxRowsPerFrame`|JDBC 客户端 `Statement.setFetchSize` 方法可接受的最大值。该设置决定了 Druid 在一次 JDBC `ResultSet` "fetch" 中最多填充的行数。将该属性设置为 -1 可在服务器端不设行数限制，并可能在首次执行语句时返回全部行。如果 JDBC 客户端以非 -1 的值调用 `Statement.setFetchSize`，Druid 会使用客户端提供的限制与 `maxRowsPerFrame` 中较小的那个。如果 `maxRowsPerFrame` 小于 `minRowsPerFrame`，则 `ResultSet` 的大小将固定。对于产生大量行的查询，你可以增大 `druid.sql.avatica.maxRowsPerFrame` 的值，以减少完整传输结果集所需的 fetch 次数。|5,000|
|`druid.sql.avatica.minRowsPerFrame`|JDBC 客户端 `Statement.setFetchSize` 方法可接受的最小值。该属性的值必须大于 0。如果 JDBC 客户端以更小的值调用 `Statement.setFetchSize`，Druid 将改用 `minRowsPerFrame`。如果 `maxRowsPerFrame` 小于 `minRowsPerFrame`，Druid 会使用两者中的最小值。对于产生大量行的查询，你可以增大该值，以减少完整传输结果集所需的 fetch 次数。|100|
|`druid.sql.avatica.maxStatementsPerConnection`|每个 Avatica 客户端连接同时打开的语句的最大数量。|4|
|`druid.sql.avatica.connectionIdleTimeout`|Avatica 客户端连接的空闲超时时间。|`PT5M`|
|`druid.sql.avatica.fetchTimeoutMs`|Avatica fetch 超时时间，单位为毫秒。当获取下一批数据的请求耗时超过该时间时，Druid 会返回空结果集，使客户端再次轮询。这可以避免长时间运行的查询触发 HTTP 超时。默认值 5 秒适用于大多数情况。|5000|
|`druid.sql.http.enable`|是否在 `/druid/v2/sql/` 上启用基于 HTTP 的 JSON 查询。|true|
|`druid.sql.planner.maxTopNLimit`|[TopN 查询](../querying/topnquery.md)的最大阈值。更高的限制会被规划为 [GroupBy 查询](../querying/groupbyquery.md)。|100000|

|`druid.sql.planner.metadataRefreshPeriod`|元数据刷新的节流周期。|`PT1M`|
|`druid.sql.planner.metadataColumnTypeMergePolicy`|在计算 SQL schema 时，当段之间的列类型存在差异，决定如何选择列类型。选项以 JSON 对象的形式指定，有效选择为 `leastRestrictive` 或 `latestInterval`。对于 `leastRestrictive`，Druid 会自动将 schema 的列类型扩展为能够容纳所有段数据的类型，但计划中的 schema 迁移只有在所有段都以新 schema 重新摄取之后才会生效。使用 `latestInterval` 时，最近时间块中的列类型决定 schema 的类型。|`leastRestrictive`|
|`druid.sql.planner.useApproximateCountDistinct`|是否对 `COUNT(DISTINCT foo)` 使用近似基数算法。|true|
|`druid.sql.planner.useGroupingSetForExactDistinct`|仅当禁用 `useApproximateCountDistinct` 时相关。设置为 true 时，精确去重查询会使用分组集进行重写；否则，精确去重查询会使用 join 进行重写。对于包含多个精确去重聚合的 group by 查询，应将其设置为 true。该标志可以按查询覆盖。|false|
|`druid.sql.planner.useApproximateTopN`|当 SQL 查询可以表示为 TopN 查询时，是否使用近似的 [TopN 查询](../querying/topnquery.md)。如果为 false，则改用精确的 [GroupBy 查询](../querying/groupbyquery.md)。|true|
|`druid.sql.planner.useLexicographicTopN`|是否使用按字典序排列维度的 [TopN 查询](../querying/topnquery.md)。如果为 false，则按字典序排序时改用 [GroupBy 查询](../querying/groupbyquery.md)。当该配置与 `useApproximateTopN` 都为 false 时，将永远不会使用 TopN 查询。|false|
|`druid.sql.planner.requireTimeCondition`|是否要求 SQL 对 `__time` 列设置过滤条件，以便所有生成的原生查询都具有用户指定的时间间隔。如果为 true，则所有未对 `__time` 设置过滤条件的查询都会被拒绝。该防护会检查每个物理叶子节点：即使左侧输入有界，未带 `__time` 过滤条件的右侧 join 输入或半连接子查询也会被拒绝。外层查询的时间条件无法满足无界的内层子查询或无界的右侧 join 输入。|false|
|`druid.sql.planner.sqlTimeZone`|设置服务器的默认时区，它会影响时间函数和时间戳字面量的行为。应为 "America/Los_Angeles" 这样的时区名称，或 "-08:00" 这样的偏移量。|UTC|
|`druid.sql.planner.metadataSegmentCacheEnable`|是否在 Broker 上保留已发布段的缓存，用于为针对 `sys.segments` 的查询提供服务。如果为 true，Broker 会在后台轮询 Coordinator，从元数据存储获取段并维护本地缓存。如果为 false，当 Broker 需要已发布段的信息时，将调用 Coordinator 的 REST API。|true|
|`druid.sql.planner.metadataSegmentPollPeriod`|如果将 `druid.sql.planner.metadataSegmentCacheEnable` 设置为 true，则定期轮询 Coordinator 获取已发布段列表的频率。轮询周期以毫秒为单位。|60000|
|`druid.sql.planner.authorizeSystemTablesDirectly`|已弃用：请改用 `druid.auth.authorizeSystemTablesDirectly`。如果为 true，Druid 会将针对任何系统 schema 表（SQL 中的 `sys`）的查询，作为需要 `READ` 访问权限的 `SYSTEM_TABLE` 资源进行授权，此外还会基于权限进行内容过滤。只要其中任一属性为 true，Broker 就会以这种方式授权系统表。|false|
|`druid.sql.planner.authorizeTableVisibility`|验证器中表的可见性是否需要 [READ DATASOURCE](../multi-stage-query/security.md) 权限。设置后，查询未授权表的用户会看到 "not found" 错误，而不是 "forbidden"。此外，设置后，INSERT 和 REPLACE 需要目标表同时具有 READ 和 WRITE 访问权限。（如果未设置该属性，则只需要 WRITE。）无论该属性的值如何，表要显示在 INFORMATION_SCHEMA 中都需要 READ 访问权限。|true|
|`druid.sql.planner.enableCatalogDdl`|如果为 true，则可以使用 `CREATE TABLE` 和 `ALTER TABLE` 语句定义 [目录](../development/extensions-core/catalog.md)表。这些语句需要对数据源同时具有 `READ` 和 `WRITE` 权限，与目录 API 写操作所需的权限相同，因此启用后，任何能够向数据源摄取数据的人也都可以修改其目录定义。需要加载 `druid-catalog` 扩展。不能按查询覆盖。|false|
|`druid.sql.planner.useNativeQueryExplain`|如果为 true，`EXPLAIN PLAN FOR` 将以 JSON 形式返回等价原生查询的执行计划；否则返回由 Calcite 生成的原始执行计划。可以通过查询上下文键 `useNativeQueryExplain` 为每个查询覆盖。|true|
|`druid.sql.planner.maxNumericInFilters`|当查询的整个 SQL WHERE 子句被转换为[ Bound 过滤器](../querying/filters.md#bound-filter)的 [OR](../querying/filters.md#or) 时，对字符串类型维度进行比较的数值数量上限。默认情况下，Druid 不限制字符串列上数值 Bound 过滤器的数量，但这种情况可能会阻塞其他查询的运行。将该属性设置为较小的值，可以防止 Druid 运行段处理时间过长的查询。最优上限需要通过反复试验确定；建议从 100 开始。提交的查询超过 `maxNumericInFilters` 上限的用户，应将查询重写为在 `WHERE` 子句中使用字符串而非数字。例如，`WHERE someString IN (‘123’, ‘456’)`。如果禁用该值，则通过查询上下文设置的 `maxNumericInFilters` 将被忽略。|`-1`（禁用）|
|`druid.sql.approxCountDistinct.function`|用于 [`APPROX_COUNT_DISTINCT` 函数](../querying/sql-aggregations.md)的实现。在未加载任何扩展的情况下，唯一有效的值是 `APPROX_COUNT_DISTINCT_BUILTIN`（基于 HyperLogLog，即 HLL 的实现）。如果加载了 [DataSketches 扩展](../development/extensions-core/datasketches-extension.md)，还可以设置为 `APPROX_COUNT_DISTINCT_DS_HLL`（另一种 HLL 实现）或 `APPROX_COUNT_DISTINCT_DS_THETA`。<br /><br />Theta sketch 比 HLL sketch 占用的内存多得多，因此应优先选择两种 HLL 实现之一。|`APPROX_COUNT_DISTINCT_BUILTIN`|
|`druid.sql.planner.enableSysQueriesTable`|**实验性。**是否启用 [`sys.queries` 表](../querying/sql-metadata-tables.md#queries-table)，该表提供当前正在运行以及最近已完成的 SQL 查询的信息。会显示来自 Dart（MSQ）引擎和原生引擎的查询。原生引擎仅显示当前正在 Broker 上运行的查询。|false|

:::info
 早期版本的 Druid 有名为 `druid.sql.planner.maxQueryCount` 和 `druid.sql.planner.maxSemiJoinRowsInMemory` 的属性。
 这些属性已不再可用。自 Druid 0.18.0 起，你可以使用 `druid.server.http.maxSubqueryRows` 控制所有子查询允许的最大行数。
:::

#### Broker 缓存 {#broker-caching}

你可以通过在此设置缓存配置，选择性地只在 Broker 上启用缓存。

|属性|可能的值|描述|默认值|
|--------|---------------|-----------|-------|
|`druid.broker.cache.useCache`|true, false|在 Broker 上启用缓存。|false|
|`druid.broker.cache.populateCache`|true, false|在 Broker 上填充缓存。|false|
|`druid.broker.cache.useResultLevelCache`|true, false|在 Broker 上启用结果级缓存。|false|
|`druid.broker.cache.populateResultLevelCache`|true, false|在 Broker 上填充结果级缓存。|false|
|`druid.broker.cache.includeDatasourceAndIntervalsInResultLevelCacheKey`|true, false|是否在结果级缓存键中包含查询的数据源和时间间隔。默认情况下，缓存键两者都不包含，因此仅时间间隔或数据源不同的查询会共享同一个缓存条目并相互覆盖。启用后，每个查询都会拥有自己的条目，当相同的查询在少数几个不同的时间间隔上重复出现时，这会有所帮助。权衡之处在于：缓存会容纳更多条目；而时间间隔每次运行都会变化的查询（例如滚动时间窗口），每次运行都会新增一个之后永远不会再被读取的条目。时间间隔覆盖相同数据、但在其他方面有所不同的查询（例如结束时间超出最新数据）不再复用彼此的条目。更改此设置后，已有的结果级缓存条目将不再被读取。|false|
|`druid.broker.cache.resultLevelCacheLimit`|正整数|可以缓存的查询响应的最大大小。|`Integer.MAX_VALUE`|
|`druid.broker.cache.unCacheable`|所有 Druid 查询类型|不缓存的所有查询类型。|`[scan]`|
|`druid.broker.cache.cacheBulkMergeLimit`|正整数或 0|段数量超过此数值的查询，将不会在 Broker 层尝试从缓存中获取数据，而是将潜在的缓存获取（以及缓存结果合并）留给 Historical 完成。|`Integer.MAX_VALUE`|
|`druid.broker.cache.maxEntrySize`|正整数|缓存条目的最大大小，单位为字节。|1_000_000|

有关如何配置缓存设置，请参阅[缓存配置](#cache-configuration)。

:::info
 注意：即使启用了缓存，对于 [groupBy](../querying/groupbyquery.md) 查询，段级缓存在 Broker 上也不起作用。
 更多信息请参阅[查询缓存](../querying/caching.md)。
:::

#### 段发现 {#segment-discovery}

|属性|可能的值|描述|默认值|
|--------|---------------|-----------|-------|
|`druid.broker.segment.watchedTiers`|字符串列表|Broker 会监听提供段服务的进程所发布的段公告，构建一份缓存，记录每个进程与其所提供段之间的关系。该配置允许 Broker 仅考虑来自指定 tier 列表中的段。默认情况下，Broker 会考虑所有 tier。它可用于将数据源划分到特定的 Historical tier 中，并配置 Broker 分区，使其只能查询特定的数据源。该配置与 `druid.broker.segment.ignoredTiers` 互斥，在一个 Broker 上最多只能配置其中一个。|none|
|`druid.broker.segment.ignoredTiers`|字符串列表|Broker 会监听提供段服务的进程所发布的段公告，构建一份缓存，记录每个进程与其所提供段之间的关系。该配置允许 Broker 忽略来自指定 tier 列表中的段。默认情况下，Broker 会考虑所有 tier。该配置与 `druid.broker.segment.watchedTiers` 互斥，在一个 Broker 上最多只能配置其中一个。|none|
|`druid.broker.segment.watchedDataSources`|字符串列表|Broker 会监听提供段服务的进程所发布的段公告，构建一份缓存，记录哪个进程提供哪些段。该配置允许仅考虑来自数据源白名单的段。默认情况下，Broker 会考虑所有数据源。它可用于将 Broker 分区配置为只能查询特定的数据源。|none|
|`druid.broker.segment.watchRealtimeTasks`|布尔值|Broker 会监听提供段服务的进程所发布的段公告，构建一份缓存，记录每个进程与其所提供段之间的关系。当 `watchRealtimeTasks` 为 true 时，Broker 同时监听 Historical 和实时进程发布的段公告。如果要配置 Broker 排除由实时进程提供的段，请将 `watchRealtimeTasks` 设置为 false。|true|
|`druid.broker.segment.awaitInitializationOnStart`|布尔值|Broker 在启动前是否等待其段视图完全初始化。如果设置为 'true'，则在服务器视图初始化完成之前，Broker 的 HTTP 服务器不会启动，Broker 也不会公告自己可用。另请参阅相关设置 `druid.sql.planner.awaitInitializationOnStart`。|true|
|`druid.broker.segment.failRequestsOfRemovedServerAfter`|ISO 8601 时段|Broker 从其视图中移除某个数据服务器后，等待多长时间，再对仍在等待该服务器返回结果的请求执行失败处理。如果没有该机制，此类请求将一直等待直到查询超时，例如当与已停止进程的连接从未报告关闭时。如果在此时间内同名服务器重新出现在其视图中，则 Broker 会跳过失败处理。正在排空的服务器在 Broker 移除它之后仍可能完成查询，因此请将该值至少设置为数据服务器的 `druid.server.http.unannouncePropagationDelay` 加上 `druid.server.http.gracefulShutdownTimeout` 的时长。`PT0S` 表示关闭此功能。|`PT30S`|

## 指标监控器 {#metrics-monitors}

你可以配置 Druid 服务，使其通过 [emitter](#metrics-emitters) 定期从多个[监控器](#metrics-monitors-for-each-service)输出[指标](../operations/metrics.md)。下表列出了指标的通用配置：

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.monitoring.emissionPeriod`|Druid 输出指标的频率。|`PT1M`|
|[`druid.monitoring.monitors`](#metrics-monitors-for-each-service)|设置服务使用的 Druid 监控器列表。|none（无监控器）|
|[`druid.emitter`](#metrics-emitters)|设置该值会初始化其中一个 emitter 模块。|`noop`（默认禁用指标输出）|

### 各服务的指标监控器 {#metrics-monitors-for-each-service}

指标监控是 Druid 运维的重要组成部分。
可以通过在通用配置文件 `common.runtime.properties` 中设置属性 `druid.monitoring.monitors` 来启用监控器。
如果某个服务不支持某个监控器，则在启动该服务时，该监控器会被简单地忽略。

下表列出了可用的监控器以及支持它们的服务：

|名称|描述|服务|
|----|-----------|-------|
|`org.apache.druid.client.cache.CacheMonitor`|（输出到日志）输出 Historical 和 Broker 服务的段结果缓存相关指标。报告的典型缓存统计信息包括命中、未命中、比率和大小（字节数和条目数），以及超时和错误。|Broker、Historical、Indexer、Peon|
|`org.apache.druid.java.util.metrics.OshiSysMonitor`|使用 [OSHI](https://github.com/oshi/oshi)（一个基于 JNA（原生）的 Java 操作系统和硬件信息库）报告各类系统活动和状态。|任意|
|`org.apache.druid.java.util.metrics.JvmMonitor`|报告各类 JVM 相关统计信息。|任意|
|`org.apache.druid.java.util.metrics.JvmCpuMonitor`|报告 JVM 的 CPU 消耗统计信息。|任意|
|`org.apache.druid.java.util.metrics.CpuAcctDeltaMonitor`|根据 cpuacct cgroup 报告已消耗的 CPU。|任意|
|`org.apache.druid.java.util.metrics.JvmThreadsMonitor`|报告 JVM 中的线程统计信息，例如线程总数、守护线程数、已启动线程数和已终止线程数。|任意|
|`org.apache.druid.java.util.metrics.NettyMemoryMonitor`|报告 Netty 为缓冲区持有的内存：进程的直接内存以及每个知名分配器的内存。|任意|
|`org.apache.druid.java.util.metrics.CgroupCpuMonitor`|根据 `cpu` cgroup 报告 CPU 份额和配额。检测到 `cgroupv2` 类型时会自动切换为 `CgroupV2CpuMonitor`。|任意|
|`org.apache.druid.java.util.metrics.CgroupCpuSetMonitor`|根据 `cpuset` cgroup 报告 CPU 核心/超线程和内存节点的分配情况。检测到 `cgroupv2` 类型时会自动切换为 `CgroupV2CpuSetMonitor`。|任意|
|`org.apache.druid.java.util.metrics.CgroupDiskMonitor`|根据 blkio cgroup 报告磁盘统计信息。检测到 `cgroupv2` 类型时会自动切换为 `CgroupV2DiskMonitor`。|任意|
|`org.apache.druid.java.util.metrics.CgroupMemoryMonitor`|根据 memory cgroup 报告内存统计信息。检测到 `cgroupv2` 类型时会自动切换为 `CgroupV2MemoryMonitor`。|任意|
|`org.apache.druid.java.util.metrics.CgroupV2CpuMonitor`|根据 `cpu.stat` 文件报告 CPU 使用情况。仅适用于 `cgroupv2`。|任意|
|`org.apache.druid.java.util.metrics.CgroupV2CpuSetMonitor`|根据 `cpuset` cgroup 报告 CPU 核心/超线程和内存节点的分配情况。仅适用于 `cgroupv2`。|任意|
|`org.apache.druid.java.util.metrics.CgroupV2DiskMonitor`|根据 `io.stat` 文件报告磁盘使用情况。仅适用于 `cgroupv2`。|任意|
|`org.apache.druid.java.util.metrics.CgroupV2MemoryMonitor`|根据 `memory.current` 和 `memory.max` 文件报告内存使用情况。仅适用于 `cgroupv2`。|任意|
|`org.apache.druid.server.metrics.HistoricalMetricsMonitor`|报告 Historical 服务的统计信息。|Historical|
|`org.apache.druid.server.metrics.SegmentStatsMonitor`|**实验性** 报告 Historical 服务上段的统计信息。配置了延迟加载时不应使用。|Historical|
|`org.apache.druid.server.metrics.QueryCountStatsMonitor`|报告成功、失败和被中断的查询数量。|Broker、Historical、Router、Indexer、Peon|
|`org.apache.druid.server.metrics.SubqueryCountStatsMonitor`|报告以行或字节形式物化的子查询数量，以及与子查询执行相关的其他各项统计信息|Broker|
|`org.apache.druid.server.emitter.HttpEmittingMonitor`|报告 `http` 或 `parametrized` emitter（见下文）的内部指标。不得与其他类型的 emitter 一起使用。有关这些指标的说明，请参阅：https://github.com/apache/druid/pull/4973。|任意|
|`org.apache.druid.server.metrics.TaskCountStatsMonitor`|报告每个输出周期内当前正在运行、待处理和等待中的摄取任务数量，以及成功和失败的任务数量。|Overlord|
|`org.apache.druid.server.metrics.TaskSlotCountStatsMonitor`|报告每个输出周期内任务槽的使用指标。|Overlord|
|`org.apache.druid.server.metrics.SupervisorStatsMonitor`|按每个输出周期、每个 supervisor 报告 supervisor 的数量和状态。|Overlord|
|`org.apache.druid.server.metrics.WorkerTaskCountStatsMonitor`|报告每个输出周期内当前正在运行、待处理和等待中的摄取任务数量、成功和失败的任务数量，以及报告该工作节点的任务槽使用指标。|MiddleManager、Indexer|
|`org.apache.druid.server.metrics.ServiceStatusMonitor`|报告服务的心跳。|任意|
|`org.apache.druid.server.metrics.GroupByStatsMonitor`|报告 groupBy 查询的指标，例如磁盘和合并缓冲区的使用率。|Broker、Historical、Indexer、Peon|
|`org.apache.druid.server.metrics.HttpClientPoolMonitor`|按远端、每个输出周期报告用于服务间通信的 HTTP 客户端连接池的连接变动和使用情况。|任意|
|`org.apache.druid.java.util.metrics.NettyEventLoopGroupMonitor`|按所有者报告活动的 Netty 事件循环组及其线程。|任意|

例如，如果你只希望在所有服务上启用系统和 JVM 信息的监控器，请在 `common.runtime.properties` 中添加以下内容：

```properties
druid.monitoring.monitors=["org.apache.druid.java.util.metrics.OshiSysMonitor","org.apache.druid.java.util.metrics.JvmMonitor"]
```

Druid 部署中的所有服务都会包含这两个监控器。

如果你希望某个服务使用特定的监控器，则需要将该服务要运行的所有监控器添加到该服务的 `runtime.properties` 文件中，即使它们已列在通用配置文件中。服务专属的属性优先级更高。

以下示例将 `TaskCountStatsMonitor`、`TaskSlotCountStatsMonitor` 和 `SupervisorStatsMonitor`，以及上一个示例中的 `OshiSysMonitor` 和 `JvmMonitor`，添加到 Overlord 服务（`coordinator-overlord/runtime.properties`）中：

```properties
druid.monitoring.monitors=["org.apache.druid.server.metrics.TaskCountStatsMonitor", "org.apache.druid.server.metrics.TaskSlotCountStatsMonitor", "org.apache.druid.server.metrics.SupervisorStatsMonitor", "org.apache.druid.java.util.metrics.OshiSysMonitor","org.apache.druid.java.util.metrics.JvmMonitor"]
```

如果你没有在 Overlord 的 `runtime.properties` 文件中包含 `OshiSysMonitor` 和 `JvmMonitor`，那么即使它们在通用配置文件中有指定，这些监控器也不会加载到 Overlord 上。

### 指标 emitter {#metrics-emitters}

以下是可用的几种 emitter：

* `noop`（默认）：禁用指标输出。
* [`logging`](#logging-emitter-module)：使用 Log4j2 输出日志。
* [`http`](#http-emitter-module)：发送 JSON 事件的 `POST` 请求。
* [`parametrized`](#parametrized-http-emitter-module)：与 `http` emitter 的工作方式相同，但会根据事件的 feed 对接收端 URL 进行细化调整。
* [`composing`](#composing-emitter-module)：初始化多个 emitter 模块。
* [`graphite`](#graphite-emitter)：将指标输出到 [Graphite](https://graphiteapp.org/) Carbon 服务。
* [`switching`](#switching-emitter)：根据事件的 feed 初始化并输出到多个 emitter 模块。

#### Logging emitter 模块 {#logging-emitter-module}

要使用该 emitter 模块，请设置 `druid.emitter=logging`。`logging` emitter 使用名为 `druid.emitter.logging.loggerClass` 的 Log4j2 logger 输出事件。每个事件都会以单个 `json` 对象的形式记录，并以 [Marker](https://logging.apache.org/log4j/2.x/manual/markers.html) 作为事件的 feed。用户可能希望编辑 log4j 配置，以根据事件的 feed 将这些日志路由到不同的目标。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.emitter.logging.loggerClass`|用于记录日志的类。|`org.apache.druid.java.util.emitter.core.LoggingEmitter`|
|`druid.emitter.logging.logLevel`|可选值：debug、info、warn、error。记录消息所使用的日志级别。|info|
|`druid.emitter.logging.shouldFilterMetrics`|为 true 时，只输出允许列表中列出的指标；非指标事件（例如告警）始终会输出。为 false 时，记录所有事件（向后兼容）。|false|
|`druid.emitter.logging.allowedMetricsPath`|JSON 文件的路径，该文件的键为允许的指标名称。仅当 `shouldFilterMetrics` 为 true 时使用。如果为 null 或空，则使用随附的类路径资源 `loggingEmitterAllowedMetrics.json`。如果设置了路径但文件不存在，则会记录警告，并且 emitter 会回退为默认的类路径资源。|null|

#### HTTP emitter 模块 {#http-emitter-module}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.emitter.http.flushMillis`|内部消息缓冲区的刷新（发送数据）频率。|60000|
|`druid.emitter.http.flushCount`|内部消息缓冲区在刷新（发送）之前最多可容纳的消息数量。|500|
|`druid.emitter.http.basicAuthentication`|[密码提供者](../operations/password-provider.md)，以 `"login:password"` 形式提供用于认证的登录名和密码。例如，`druid.emitter.http.basicAuthentication=admin:adminpassword` 使用允许明文密码的默认密码提供者。|未指定 = 不进行认证|
|`druid.emitter.http.flushTimeOut`|即使内部缓冲区未满，事件也必须发送到端点的超时时间，单位为毫秒。|未指定 = 无超时|
|`druid.emitter.http.batchingStrategy`|批次的格式化策略。"ARRAY" 表示 `[event1,event2]`，"NEWLINES" 表示 `event1\nevent2`，ONLY_EVENTS 表示 `event1event2`。|ARRAY|
|`druid.emitter.http.maxBatchSize`|最大批次大小，单位为字节。|（JVM 堆大小的 10% 除以 2）与（5242880，即 5 MiB）中的较小值|
|`druid.emitter.http.batchQueueSizeLimit`|在发送出现问题时，emitter 队列中允许的最大批次数。|（2）与（JVM 堆大小的 10% 除以 5MiB）中的较大值|
|`druid.emitter.http.minHttpTimeoutMillis`|如果填充批次的速度所施加的超时时间小于该值，则根本不尝试向端点发送批次，因为在如此快的速度下，数据很可能无法成功发送。请根据 emitter/successfulSending/minTimeMs 指标进行配置。合理的取值范围为 10ms 到 100ms。|0|
|`druid.emitter.http.recipientBaseUrl`|输出消息的基础 URL。Druid 会将 JSON 以 POST 方式发送到该属性指定的 HTTP 端点。|none，必需配置|

#### HTTP emitter 模块的 TLS 覆盖 {#http-emitter-module-tls-overrides}

默认情况下，向启用了 TLS 的接收端发送事件时，HTTP Emitter 会使用从 [Druid 内部 TLS 通信](../operations/tls-support.md)所述服务获取的 SSLContext，即 Druid 服务之间内部通信所使用的同一个 SSLContext。

在某些场景下，可能希望 HTTP Emitter 使用其自身独立的信任库配置。例如，组织策略可能不允许将启用了 TLS 的指标接收端的证书添加到 Druid 内部 HTTP 客户端所使用的同一信任库中。

以下属性允许 HTTP Emitter 在构建其 SSLContext 时使用自己的信任库配置。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.emitter.http.ssl.useDefaultJavaContext`|如果设置为 true，HttpEmitter 将使用 `SSLContext.getDefault()`（即 Java 默认的 SSLContext），且下列所有其他属性都将被忽略。|false|
|`druid.emitter.http.ssl.trustStorePath`|存储受信任根证书的 TLS/SSL 密钥库的文件路径或 URL。如果未指定，HTTP Emitter 将使用与 Druid 内部 HTTP 客户端相同的 SSLContext（如本节开头所述），且下列所有其他属性都将被忽略。|null|
|`druid.emitter.http.ssl.trustStoreType`|存储受信任根证书的密钥库类型。|`java.security.KeyStore.getDefaultType()`|
|`druid.emitter.http.ssl.trustStoreAlgorithm`|TrustManager 用于验证证书链的算法|`javax.net.ssl.TrustManagerFactory.getDefaultAlgorithm()`|
|`druid.emitter.http.ssl.trustStorePassword`|信任库的[密码提供者](../operations/password-provider.md)或字符串密码。|none|
|`druid.emitter.http.ssl.protocol`|使用的 TLS 协议。|"TLSv1.2"|

#### Parametrized HTTP emitter 模块 {#parametrized-http-emitter-module}

Parametrized emitter 使用与 [`http` emitter](#http-emitter-module) 相同的配置，但需要加上前缀 `druid.emitter.parametrized.httpEmitting.`。
例如：

* `druid.emitter.parametrized.httpEmitting.flushMillis`
* `druid.emitter.parametrized.httpEmitting.flushCount`
* `druid.emitter.parametrized.httpEmitting.ssl.trustStorePath`

使用 parametrized emitter 时，不要指定 `recipientBaseUrl`。
请改用下表中描述的 `recipientBaseUrlPattern`。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.emitter.parametrized.recipientBaseUrlPattern`|根据事件的 feed 发送事件的 URL 模式。例如，`http://foo.bar/{feed}`，如果事件的 feed 为 "metrics"，则会将事件发送到 `http://foo.bar/metrics`。|none，必需配置|

#### Composing emitter 模块 {#composing-emitter-module}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.emitter.composing.emitters`|要加载的 emitter 模块列表，例如 ["logging","http"]。|[]|

#### Graphite emitter {#graphite-emitter}

要使用 graphite 作为 emitter，请设置 `druid.emitter=graphite`。有关配置详情，请参阅 Druid 扩展 [Graphite emitter](../development/extensions-contrib/graphite.md)。

#### Switching emitter {#switching-emitter}

要使用 switching 作为 emitter，请设置 `druid.emitter=switching`。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.emitter.switching.emitters`|feed 到 emitter 模块列表的 JSON 映射，这些模块将用于对应的 feed，例如 `{"metrics":["http"], "alerts":["logging"]}`|{}|
|`druid.emitter.switching.defaultEmitters`|要加载的 emitter 模块的 JSON 列表。如果没有专门为事件的 feed 指定 emitter，则使用这些 emitter，例如 `["logging","http"]`。|[]|


## 缓存配置 {#cache-configuration}

本节介绍 Broker、Historical 以及 Middle Manager/Peon 进程通用的缓存配置。

可以选择在 Broker、Historical 以及 Middle Manager/Peon 进程上启用缓存。有关如何为不同进程启用缓存的说明，请参阅 [Broker](#broker-caching)、[Historical](#historical-caching) 和 [Peon](#peon-caching) 的配置选项。

除非指定了其他类型的缓存，否则 Druid 默认使用本地内存缓存。
使用 `druid.cache.type` 配置可以设置其他类型的缓存。

缓存设置是全局的，因此当在通用属性文件中定义时，同一份配置可以同时用于 Broker 和 Historical 进程。

### 缓存类型 {#cache-type}

|属性|可能的值|描述|默认值|
|--------|---------------|-----------|-------|
|`druid.cache.type`|`local`、`memcached`、`hybrid`、`caffeine`|查询所使用的缓存类型。各类缓存的配置选项参见下文|`caffeine`|

#### 本地缓存 {#local-cache}

:::info
 已弃用：请改用 caffeine（自 v0.12.0 起为默认值）
:::

本地缓存已被 Caffeine 缓存取代，并可能在 Druid 未来版本中被移除。与 `local` 缓存相比，Caffeine 缓存在性能以及对淘汰行为的控制方面都有显著提升。在使用 JRE 8u60 或更高版本的任何场景下，都推荐使用 Caffeine 缓存。

这是一个简单的内存 LRU 缓存。本地缓存驻留在 JVM 堆内存中，因此如果启用它，请务必相应地增大堆大小。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.cache.sizeInBytes`|缓存的最大大小，单位为字节。设置为零将禁用缓存。|0|
|`druid.cache.initialSize`|缓存底层哈希表的初始大小。|500000|
|`druid.cache.logEvictionCount`|如果不为零，则每淘汰 `logEvictionCount` 个条目记录一次缓存淘汰日志。|0|

#### Caffeine 缓存 {#caffeine-cache}

基于 [Caffeine](https://github.com/ben-manes/caffeine) 的、为 Druid 提供的高性能本地缓存实现。如果使用 `COMMON_FJP`，则需要 JRE8u60 或更高版本。

##### 配置 {#configuration}

下表列出了该模块已知的配置选项：

|`runtime.properties`|描述|默认值|
|--------------------|-----------|-------|
|`druid.cache.type`|设置为 `caffeine` 或省略该参数|`caffeine`|
|`druid.cache.sizeInBytes`|堆上缓存的最大大小，单位为字节。可按[此处](human-readable-byte.md)所述进行配置。|min(1GiB, Runtime.maxMemory / 20)|
|`druid.cache.expireAfter`|缓存条目在最后一次访问之后可以过期的时间（毫秒）|None（无时间限制）|
|`druid.cache.cacheExecutorFactory`|用于 Caffeine 维护任务的执行器工厂。可选值为 `COMMON_FJP`、`SINGLE_THREAD` 或 `SAME_THREAD`|ForkJoinPool 公共池（`COMMON_FJP`）|
|`druid.cache.evictOnClose`|关闭某个命名空间（例如从进程中移除某个段）时，是否应立即淘汰与之关联的缓存值|`false`|

##### `druid.cache.cacheExecutorFactory` {#druid-cache-cacheexecutorfactory}

以下是 `druid.cache.cacheExecutorFactory` 的可选值，它控制维护任务的运行方式：

* `COMMON_FJP`（默认）：使用公共 ForkJoinPool。应配合 [JRE 8u60 或更高版本](https://github.com/apache/druid/pull/4810#issuecomment-329922810)使用。较旧版本的 JRE 性能可能比新版本差。
* `SINGLE_THREAD`：使用单线程执行器。
* `SAME_THREAD`：缓存维护会立即执行。

##### 指标 {#metrics}

除常规缓存指标外，caffeine 缓存实现还会在 `total` 和 `delta` 中报告以下指标：

|指标|描述|正常值|
|------|-----------|------------|
|`query/cache/caffeine/*/requests`|命中或未命中的次数。|hit + miss|
|`query/cache/caffeine/*/loadTime`|Caffeine 加载新值所花费的时间（未使用的功能）。|0|
|`query/cache/caffeine/*/evictionBytes`|从缓存中被淘汰的字节数|因情况而异，应调整缓存的 `sizeInBytes`，使 `sizeInBytes`/`evictionBytes` 大致等于你期望的缓存更替速率。|

##### Memcached {#memcached}

使用 memcached 作为缓存后端。这使所有进程都可以共享同一个缓存。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.cache.expiration`|Memcached 的[过期时间](https://code.google.com/p/memcached/wiki/NewCommands#Standard_Protocol)。|2592000（30 天）|
|`druid.cache.timeout`|等待 Memcached 响应的最长时间，单位为毫秒。|500|
|`druid.cache.hosts`|以逗号分隔的 Memcached 主机列表，格式为 `<host:port>`。当 `druid.cache.clientMode` 设置为 static 时，需要指定所有节点。动态模式会[自动识别集群中的节点](https://docs.aws.amazon.com/AmazonElastiCache/latest/mem-ug/AutoDiscovery.html)，因此只需指定配置端点和端口即可。|none|
|`druid.cache.maxObjectSize`|Memcached 对象的最大大小，单位为字节。|52428800（50 MiB）|
|`druid.cache.memcachedPrefix`|Memcached 中所有键的键前缀。|druid|
|`druid.cache.numConnections`|要使用的 memcached 连接数。|1|
|`druid.cache.protocol`|Memcached 通信协议。可以是 binary 或 text。|binary|
|`druid.cache.locator`|Memcached 定位器。可以是 consistent 或 `array_mod`。|consistent|
|`druid.cache.enableTls`|为 Memcached 客户端启用基于 TLS 的连接。布尔值。|false|
|`druid.cache.clientMode`|客户端模式。static 模式要求用户指定各个集群节点。dynamic 模式使用 AWS Memcached 的 [AutoDiscovery](https://docs.aws.amazon.com/AmazonElastiCache/latest/mem-ug/AutoDiscovery.HowAutoDiscoveryWorks.html) 功能。字符串。["static"](https://docs.aws.amazon.com/AmazonElastiCache/latest/mem-ug/AutoDiscovery.Manual.html) 或 ["dynamic"](https://docs.aws.amazon.com/AmazonElastiCache/latest/mem-ug/AutoDiscovery.Using.ModifyApp.Java.html)|static|
|`druid.cache.skipTlsHostnameVerification`|跳过 TLS 主机名验证。布尔值。|true|

#### Hybrid {#hybrid}

组合使用任意两种缓存，构成两级 L1 / L2 缓存。
这可用于将本地内存缓存与远程 memcached 缓存结合起来。

缓存请求会先检查 L1 缓存，然后再检查 L2。
如果 L1 未命中而 L2 命中，则还会填充 L1。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.cache.l1.type`|L1 缓存使用的缓存类型。有效类型请参阅 `druid.cache.type` 配置。|`caffeine`|
|`druid.cache.l2.type`|L2 缓存使用的缓存类型。有效类型请参阅 `druid.cache.type` 配置。|`caffeine`|
|`druid.cache.l1.*`|可以使用该前缀设置对应类型 L1 缓存的任意有效属性。例如，如果使用 `caffeine` 类型的 L1 缓存，请指定 `druid.cache.l1.sizeInBytes` 来设置其大小。|默认值与对应缓存类型相同|
|`druid.cache.l2.*`|L2 缓存设置的前缀，参见 L1 的说明。|默认值与对应缓存类型相同|
|`druid.cache.useL2`|布尔值，表示在 L1 未命中时是否查询 L2 缓存。如果 L2 是 `memcached` 等远程缓存，并且 Broker 也使用该缓存，则在 Historical 进程上将其配置为 `false` 是合理的，因为在这种情况下，如果查询到达了 Historical，则说明 Broker 在同一远程缓存中未找到对应结果，因此 Historical 对远程缓存的查询必然会未命中。|`true`|
|`druid.cache.populateL2`|布尔值，表示是否将结果写入 L2 缓存。|`true`|

## 通用查询配置 {#general-query-configuration}

本节介绍控制 Druid 各类查询行为的配置，适用于 Broker、Historical 和 Middle Manager 进程。

### 覆盖默认查询上下文值 {#overriding-default-query-context-values}

你可以通过设置 `druid.query.default.context.{query_context_key}` 格式的运行时属性，覆盖任意[查询上下文通用参数](../querying/query-context-reference.md#general-parameters)的默认值。
`druid.query.default.context.{query_context_key}` 运行时属性前缀适用于所有当前及未来的查询上下文键，其作用方式与随查询传递的查询上下文参数相同。如果查询上下文中指定了同一键的值，则可以覆盖该运行时属性的值。

查询上下文值的优先级链如下：

Druid 代码中硬编码的默认值 `<-` 不带 `druid.query.default.context` 前缀的运行时属性
`<-` 带有 `druid.query.default.context` 前缀的运行时属性 `<-` 查询中的上下文参数

注意，并非所有查询上下文键都有不带 `druid.query.default.context` 前缀、可以覆盖硬编码默认值的运行时属性。例如，`maxQueuedBytes` 有对应的 `druid.broker.http.maxQueuedBytes`，但 `joinFilterRewriteMaxSize` 没有。因此，覆盖 `joinFilterRewriteMaxSize` 硬编码默认值的唯一方式是使用运行时属性 `druid.query.default.context.joinFilterRewriteMaxSize`。

为进一步说明上面的示例：

如果既未设置 `druid.broker.http.maxQueuedBytes`，也未设置 `druid.query.default.context.maxQueuedBytes`，并且查询的上下文中也没有 `maxQueuedBytes`，则使用 Druid 代码中的硬编码值。
如果运行时属性中只包含 `druid.broker.http.maxQueuedBytes=x`，并且查询的上下文中没有 `maxQueuedBytes`，则使用该属性的值 `x`。但是，如果查询的上下文中包含 `maxQueuedBytes`，则改用该值。
如果运行时属性中只包含 `druid.query.default.context.maxQueuedBytes=y`，或者同时包含 `druid.broker.http.maxQueuedBytes=x` 和 `druid.query.default.context.maxQueuedBytes=y`，则（前提是查询的上下文中没有 `maxQueuedBytes`）使用 `druid.query.default.context.maxQueuedBytes` 的值 `y`。如果查询的上下文中包含 `maxQueuedBytes`，则改用该值。

### 查询上下文校验 {#query-context-validation}

Broker 会检查查询在其上下文中设置的参数。这适用于原生查询的顶层上下文，以及 SQL 查询的上下文和 `SET` 语句，包括 JDBC 连接的连接属性。

对于已识别但取值无效的参数，Broker 始终会拒绝。如果你将 `druid.query.context.rejectUnknownParameters` 设置为 `true`，Broker 还会拒绝 Druid 无法识别的参数（例如拼写错误的参数名），而不是忽略它们。错误信息会指出无效的参数；对于无法识别的参数，如存在名称相近的参数，还会给出建议。例如：`Unknown query context parameter [useCahce]. Did you mean [useCache]?`

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.query.context.rejectUnknownParameters`|Broker 是否拒绝带有无法识别的查询上下文参数的查询。如果为 `false`，Broker 将忽略无法识别的参数。|`false`|

Druid 也会以同样的方式检查运维人员配置的默认上下文：始终拒绝无效取值；如果 `druid.query.context.rejectUnknownParameters` 为 `true`，则还会拒绝无法识别的参数。

* 如果 `druid.query.default.context.*` 或 `druid.msq.dart.query.context.*` 设置了无效参数，Broker 将无法启动。
* 如果 [Broker 动态配置](../api-reference/dynamic-configuration-api.md)中的 `queryContext` 设置了无效参数，Coordinator 会拒绝对该配置的更新。要在此处拒绝无法识别的参数，请同时在 Coordinator 和 Broker 上设置 `druid.query.context.rejectUnknownParameters`，例如在 `common.runtime.properties` 中设置。

### 搜索查询配置 {#search-query-config}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.query.search.maxSearchLimit`|返回的搜索结果的最大数量。|1000|
|`druid.query.search.searchStrategy`|默认的搜索查询策略。|`useIndexes`|

### SegmentMetadata 查询配置 {#segmentmetadata-query-config}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.query.segmentMetadata.defaultHistory`|当查询中未指定时间间隔时，使用最近段结束时间之前 defaultHistory 时长的默认时间间隔，采用 ISO8601 格式指定。该属性还控制 `GET` `/druid/v2/datasources/{dataSourceName}` 交互中用于检索数据源维度和指标的默认时间间隔的时长。|`P1W`|
|`druid.query.segmentMetadata.defaultAnalysisTypes`|用于为所有段元数据查询设置默认分析类型，发起查询时可以覆盖该设置。|`["cardinality", "interval", "minmax"]`|

### GroupBy 查询配置 {#groupby-query-config}

本节介绍 groupBy 查询的配置。你可以在 Broker、Historical 和 Middle Manager 进程的 `runtime.properties` 文件中设置运行时属性。你可以通过[查询上下文](../querying/query-context-reference.md)设置查询上下文参数。

支持的运行时属性：

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.query.groupBy.maxSelectorDictionarySize`|每个段的字符串字典所使用的堆空间上限（近似值）。详情请参阅 [groupBy 内存调优与资源限制](../querying/groupbyquery.md#memory-tuning-and-resource-limits)。|100000000|
|`druid.query.groupBy.maxMergingDictionarySize`|每个查询的字符串字典所使用的堆空间上限（近似值）。当字典超过该大小时，将触发溢写到磁盘。详情请参阅 [groupBy 内存调优与资源限制](../querying/groupbyquery.md#memory-tuning-and-resource-limits)。|0（自动）|
|`druid.query.groupBy.maxOnDiskStorage`|每个查询可用于将结果集溢写到磁盘的最大磁盘空间，当合并缓冲区或字典写满时使用。超过该限制的查询将失败。设置为零可禁用磁盘溢写。|0（禁用）|
|`druid.query.groupBy.maxSpillFileCount`|每个 GroupBy 查询允许的最大溢写文件数。超过该限制的查询将失败。详情请参阅 [groupBy 内存调优与资源限制](../querying/groupbyquery.md#memory-tuning-and-resource-limits)。|Integer.MAX_VALUE（无限制）|
|`druid.query.groupBy.minSpillFileSize`|待处理的内存溢写批次在被作为单个文件刷写到磁盘之前，必须累积的最小字节数。较小的溢写会在堆内存中合并，以避免创建大量微小文件。较大的值会减少文件数量，但会增加堆内存的使用。|1048576（1 MiB）|
|`druid.query.groupBy.defaultOnDiskStorage`|每个查询默认可用于在合并缓冲区或字典写满时将结果集溢写到磁盘的磁盘空间量。设置为零可对未在上下文中覆盖 `maxOnDiskStorage` 的查询禁用磁盘溢写。|`druid.query.groupBy.maxOnDiskStorage`|

支持的查询上下文：

|键|描述|
|---|-----------|
|`maxSelectorDictionarySize`|可用于为此查询降低 `druid.query.groupBy.maxMergingDictionarySize` 的值。|
|`maxMergingDictionarySize`|可用于为此查询降低 `druid.query.groupBy.maxMergingDictionarySize` 的值。|
|`maxOnDiskStorage`|可用于为此查询将 `maxOnDiskStorage` 设置为 0 到 `druid.query.groupBy.maxOnDiskStorage` 之间的值。如果该查询上下文覆盖值超过 `druid.query.groupBy.maxOnDiskStorage`，查询将使用 `druid.query.groupBy.maxOnDiskStorage`。如果查询上下文中省略此项，查询将使用 `druid.query.groupBy.defaultOnDiskStorage` 作为 `maxOnDiskStorage`|
|`maxSpillFileCount`|可用于为此查询覆盖 `druid.query.groupBy.maxSpillFileCount` 的值。|
|`minSpillFileSize`|可用于为此查询覆盖 `druid.query.groupBy.minSpillFileSize` 的值。|

### 高级配置 {#advanced-configurations}

支持的运行时属性：

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.query.groupBy.singleThreaded`|使用单线程合并结果。|false|
|`druid.query.groupBy.bufferGrouperInitialBuckets`|用于分组结果的堆外哈希表的初始桶数。设置为 0 则使用合理的默认值（1024）。|0|
|`druid.query.groupBy.bufferGrouperMaxLoadFactor`|用于分组结果的堆外哈希表的最大负载因子。当负载因子超过该值时，哈希表将扩容或溢写到磁盘。设置为 0 则使用合理的默认值（0.7）。|0|
|`druid.query.groupBy.forceHashAggregation`|强制使用基于哈希的聚合。|false|
|`druid.query.groupBy.maxMultiDimensionArrayCardinality`|在多个分组维度的数组聚合中，字典大小的最大乘积（包括每个维度一个缺失值槽位）。超过该乘积的情况将使用哈希聚合。设置为 0 可禁用此路径。处理缓冲区也必须有足够的空间。|4096|
|`druid.query.groupBy.intermediateCombineDegree`|在合并树中一起合并的中间进程数量。更高的度数所需的线程更少，如果服务器的 CPU 核心足够强大，这有助于通过减少过多线程的开销来提升查询性能。|8|
|`druid.query.groupBy.numParallelCombineThreads`|并行合并线程数的提示值。该值应大于 1 才能启用并行合并功能。实际用于并行合并的线程数为 min(`druid.query.groupBy.numParallelCombineThreads`, `druid.processing.numThreads`)。|1（禁用）|

支持的查询上下文：

|键|描述|默认值|
|---|-----------|-------|
|`groupByIsSingleThreaded`|为此查询覆盖 `druid.query.groupBy.singleThreaded` 的值。| |
|`bufferGrouperInitialBuckets`|为此查询覆盖 `druid.query.groupBy.bufferGrouperInitialBuckets` 的值。|none|
|`bufferGrouperMaxLoadFactor`|为此查询覆盖 `druid.query.groupBy.bufferGrouperMaxLoadFactor` 的值。|none|
|`forceHashAggregation`|覆盖 `druid.query.groupBy.forceHashAggregation` 的值|none|
|`intermediateCombineDegree`|覆盖 `druid.query.groupBy.intermediateCombineDegree` 的值|none|
|`numParallelCombineThreads`|覆盖 `druid.query.groupBy.numParallelCombineThreads` 的值|none|
|`sortByDimsFirst`|先按维度值排序，再按时间戳排序。|false|
|`forceLimitPushDown`|当 orderby 中的所有字段都属于分组键的一部分时，Broker 会将 limit 的应用下推到 Historical 进程。当排序使用的字段不在分组键中时，应用此优化可能会产生精度未知的近似结果，因此在这种情况下默认禁用该优化。启用该上下文标志后，将对包含非分组键列的 limit/orderby 开启 limit 下推。|false|

### Router {#router}

#### Router 进程配置 {#router-process-configs}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.host`|当前进程的主机。它用于公告当前进程的位置，使其可被其他进程访问。通常应将其设置为使 `http://${druid.host}/` 确实能够与该进程通信的地址|`InetAddress.getLocalHost().getCanonicalHostName()`|
|`druid.bindOnHost`|指示进程的内部 Jetty 服务器是否绑定到 `druid.host`。默认为 false，即绑定到所有网络接口。|false|
|`druid.plaintextPort`|实际监听的端口；除非使用了端口映射，否则该端口与 `druid.host` 上的端口相同|8888|
|`druid.advertisedPlaintextPort`|其他服务用于访问该服务的明文端口（如果与 `druid.plaintextPort` 不同），例如当 sidecar 代理位于 Jetty 前面时。未设置或为非正数时，回退为 `druid.plaintextPort`。参见[公告的明文端口](#advertised-plaintext-port)。|`druid.plaintextPort`|
|`druid.tlsPort`|HTTPS 连接器的 TLS 端口，如果设置了 [druid.enableTlsPort](../operations/tls-support.md)，则会使用该配置。如果 `druid.host` 中包含端口，则该端口将被忽略。该值应为非负整数。|9088|
|`druid.service`|服务的名称。在输出指标和告警时，它被用作维度，以区分各个服务|`druid/router`|
|`druid.labels`|可选的 JSON 对象，包含用于定义服务器自定义标签的键值对。这些标签会显示在 Web 控制台的“Services”标签页下。示例：`druid.labels={"location":"Airtrunk"}` 或 `druid.labels.location=Airtrunk`|`null`|

#### 运行时配置 {#runtime-configuration}

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.router.defaultBrokerServiceName`|在服务发现失败时默认连接的 Broker。|`druid/broker`|
|`druid.router.tierToBrokerMap`|某一 tier 的数据查询会被路由到相应的 Broker。该值应为 tier 到 Broker 名称的有序 JSON 映射。Broker 的优先级由其排列顺序决定。|`{"_default_tier": "<defaultBrokerServiceName>"}`|
|`druid.router.defaultRule`|适用于所有数据源的默认规则。|`_default`|
|`druid.router.pollPeriod`|轮询新规则的频率。|`PT1M`|
|`druid.router.sql.enable`|是否使用策略路由 SQL 查询。当为 `true` 时，Router 使用 `druid.router.strategies` 中定义的策略，为给定的 SQL 查询确定 Broker 服务。当为 `false` 时，Router 使用 `defaultBrokerServiceName`。|`false`|
|`druid.router.strategies`|详情请参阅 [Router 策略](../design/router.md#router-strategies)。|`[{"type":"timeBoundary"},{"type":"priority"}]`|
|`druid.router.avatica.balancer.type`|用于在 Broker 之间均衡 Avatica 查询的类。请参阅 [Avatica 查询均衡](../design/router.md#avatica-query-balancing)。|`rendezvousHash`|
|`druid.router.managementProxy.enabled`|启用 Router 的[管理代理](../design/router.md#router-as-management-proxy)功能。|false|
|`druid.router.http.numConnections`|Router 连接 Broker 进程的连接池大小。如果需要与同一进程通信的查询数量超过此数量，则多余的查询将排队等待。|`20`|
|`druid.router.http.eagerInitialization`|指示 Router 到 Broker 的 HTTP 连接应被急切地初始化。设置为 true 时，初始化阶段即会创建 `numConnections` 个连接|`true`|
|`druid.router.http.readTimeout`|从 Broker 进程读取数据的超时时间。支持[易读时长](human-readable-duration.md)，例如 `15m` 或 `PT15M`。|`PT15M`|
|`druid.router.http.numMaxThreads`|用于处理 HTTP 请求和响应的最大工作线程数|`(number of cores) * 3 / 2 + 1`|
|`druid.router.http.numRequestsQueued`|可以排队等待发送到某个目标的最大请求数|`1024`|
|`druid.router.http.requestBuffersize`|用于接收请求的内容缓冲区大小。这些缓冲区仅用于活动连接，且其请求体无法放入请求头缓冲区的情况|`8 * 1024`|
|`druid.router.http.clientConnectTimeout`|Router 用于将传入查询转发到 Broker 的 HTTP 客户端的连接超时时间（毫秒）。不影响向 Coordinator 或 Overlord 转发管理 API 的操作（参见 `druid.global.http.clientConnectTimeout`）。支持[易读时长](human-readable-duration.md)，例如 `500ms` 或 `PT0.5S`，也支持数字形式的毫秒。|500|
