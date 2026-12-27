---
title: "基于 Consul 的服务发现"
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

# 基于 Consul 的服务发现

Apache&circledR; Druid 扩展，用于启用 HashiCorp Consul 进行节点发现。该扩展允许 Druid 集群使用 Consul 的服务目录来发现节点，可替代 ZooKeeper 或 Kubernetes&circledR; 的发现机制。

## 快速入门 {#quick-start}

要使用该 Apache Druid 扩展，请在扩展加载列表中[引入](../../configuration/extensions.md#loading-extensions) `druid-consul-extensions`。

```properties
# Load the extension
druid.extensions.loadList=["druid-consul-extensions"]

# Minimal Consul configuration
druid.discovery.type=consul
druid.discovery.consul.connection.host=localhost
druid.discovery.consul.connection.port=8500
druid.discovery.consul.service.servicePrefix=druid

# Required HTTP-based configurations
druid.serverview.type=http
druid.indexer.runner.type=httpRemote

# Enable Consul-based leader election
druid.coordinator.selector.type=consul
druid.indexer.selector.type=consul
```

对于生产环境部署，请参阅下方的[配置](#configuration)部分，了解安全、TLS 和高级选项。

## 配置 {#configuration}

该扩展与 Druid 中基于 HTTP 的段和任务管理协同工作。所有 Druid 节点都必须设置以下配置：

```
druid.serverview.type=http
druid.indexer.runner.type=httpRemote
druid.discovery.type=consul
druid.coordinator.selector.type=consul
druid.indexer.selector.type=consul
```

**注意：** 该扩展可完全替代 ZooKeeper，同时为 Coordinator 和 Overlord 角色提供服务发现和主节点选举功能。

### 属性 {#properties}

| 属性 | 类型 | 描述 | 默认值 | 是否必需 |
|----------|-----------------|-------------|---------|--------|
| `druid.discovery.consul.connection.host` | 字符串 | Consul 代理的主机名或 IP 地址。 | `localhost` | 否 |
| `druid.discovery.consul.connection.port` | 整数 | Consul 代理的 HTTP API 端口。 | `8500` | 否 |
| `druid.discovery.consul.connection.connectTimeout` | ISO8601 时长 | Consul 客户端的连接超时时间。 | `PT10S` | 否 |
| `druid.discovery.consul.connection.socketTimeout` | ISO8601 时长 | Consul 客户端的套接字读取超时时间。必须大于 watchSeconds。 | `PT75S`（75 秒） | 否 |
| `druid.discovery.consul.connection.maxTotalConnections` | 整数 | 连接池中 HTTP 连接的最大总数。 | `50` | 否 |
| `druid.discovery.consul.connection.maxConnectionsPerRoute` | 整数 | 每个路由（主机）的最大 HTTP 连接数。 | `20` | 否 |
| `druid.discovery.consul.service.servicePrefix` | 字符串 | Consul 服务名称的前缀，用于区分不同集群。 | 无 | 是 |
| `druid.discovery.consul.service.datacenter` | 字符串 | 用于注册和发现的 Consul 数据中心。 | 默认数据中心 | 否 |
| `druid.discovery.consul.service.healthCheckInterval` | ISO8601 时长 | Consul 健康检查的更新间隔。 | `PT10S` | 否 |
| `druid.discovery.consul.service.deregisterAfter` | ISO8601 时长 | 健康检查失败后注销服务的等待时间。 | `PT90S` | 否 |
| `druid.discovery.consul.service.serviceTags.*` | 字符串 | 额外的 Consul 服务标签，以键/值对形式设置（显示为 `key:value`）。适用于可用区、层级或版本标识。 | 无 | 否 |
| `druid.discovery.consul.auth.aclToken` | 字符串 | 用于认证的 Consul ACL 令牌。 | 无 | 否 |
| `druid.discovery.consul.auth.basicAuthUser` | 字符串 | HTTP Basic 认证的用户名（抢先式 Basic 认证）。 | 无 | 否 |
| `druid.discovery.consul.auth.basicAuthPassword` | 字符串 | HTTP Basic 认证的密码。 | 无 | 否 |
| `druid.discovery.consul.auth.allowBasicAuthOverHttp` | 布尔值 | 是否允许通过未加密的 HTTP 传输 Basic 认证凭据。默认情况下，Basic 认证需要 TLS，如果未配置 TLS 则会快速失败。仅在 Sidecar 负责 TLS 终止的场景下才应设置为 `true`。 | `false` | 否 |
| `druid.discovery.consul.watch.watchSeconds` | ISO8601 时长 | 服务变更阻塞查询的超时时间。 | `PT60S` | 否 |
| `druid.discovery.consul.watch.maxWatchRetries` | 长整数 | 熔断器触发前允许的最大连续监听失败次数。使用 `-1` 或 `0` 表示无限重试（默认）。 | `unlimited` | 否 |
| `druid.discovery.consul.watch.watchRetryDelay` | ISO8601 时长 | 监听失败后重试前的等待时间。 | `PT10S` | 否 |
| `druid.discovery.consul.watch.circuitBreakerSleep` | ISO8601 时长 | 超过 maxWatchRetries 后熔断器触发时的休眠时长。 | `PT2M`（2 分钟） | 否 |
| `druid.discovery.consul.leader.coordinatorLeaderLockPath` | 字符串 | Coordinator 主节点锁在 Consul KV 中的路径。 | `druid/leader/coordinator` | 否 |
| `druid.discovery.consul.leader.overlordLeaderLockPath` | 字符串 | Overlord 主节点锁在 Consul KV 中的路径。 | `druid/leader/overlord` | 否 |
| `druid.discovery.consul.leader.leaderMaxErrorRetries` | 长整数 | 停止选主尝试之前允许的最大连续主节点选举错误次数。使用 `-1` 或 `0` 表示无限重试（默认）。默认无限重试，因为放弃会导致集群无法正常运行；指数退避（上限为 `leaderRetryBackoffMax`）可防止在瞬时故障期间对 Consul 造成过大压力。 | `unlimited` | 否 |
| `druid.discovery.consul.leader.leaderRetryBackoffMax` | ISO8601 时长 | 主节点选举重试之间的最大退避时长。 | `PT5M` | 否 |
| `druid.discovery.consul.leader.leaderSessionTtl` | ISO8601 时长 | 主节点选举会话的 TTL。未设置时自动计算。 | `max(45s, 3 * healthCheckInterval)` | 否 |

### TLS 配置 {#tls-configuration}

该扩展使用 Druid 标准的 TLS 配置来建立到 Consul 的安全 HTTPS 连接。要启用 TLS，请在 `druid.discovery.consul.connection.sslClientConfig.*` 下配置 SSL 客户端属性。

**安全注意事项：**
- 如果提供了 `sslClientConfig` 但 TLS 初始化失败（例如信任库无效），Consul 客户端会快速失败，不会回退到普通 HTTP。
- **Basic 认证安全性：** 默认情况下，如果配置了 Basic 认证（`basicAuthUser` 和 `basicAuthPassword`）但未启用 TLS，客户端会快速失败并报错。这样可以防止凭据被意外以明文传输。如需明确允许通过 HTTP 进行 Basic 认证（例如在 Sidecar 负责 TLS 终止的场景下），请设置 `allowBasicAuthOverHttp=true`。启用后，系统会记录一条关于明文凭据传输的警告。

TLS 属性：

| 属性 | 描述 | 默认值 |
|----------|-------------|---------|
| `druid.discovery.consul.connection.sslClientConfig.protocol` | 使用的 SSL/TLS 协议。 | `TLSv1.2` |
| `druid.discovery.consul.connection.sslClientConfig.trustStoreType` | 信任库的类型（PKCS12、JKS 等）。 | `java.security.KeyStore.getDefaultType()` |
| `druid.discovery.consul.connection.sslClientConfig.trustStorePath` | 用于验证 Consul 服务器证书的信任库路径。[TLS 必需] | 无 |
| `druid.discovery.consul.connection.sslClientConfig.trustStoreAlgorithm` | TrustManagerFactory 使用的算法。 | `javax.net.ssl.TrustManagerFactory.getDefaultAlgorithm()` |
| `druid.discovery.consul.connection.sslClientConfig.trustStorePassword` | 信任库的密码。可以使用[密码提供者](../../operations/password-provider.md)。 | 无 |
| `druid.discovery.consul.connection.sslClientConfig.keyStoreType` | 用于客户端证书的密钥库类型（PKCS12、JKS 等）。 | `java.security.KeyStore.getDefaultType()` |
| `druid.discovery.consul.connection.sslClientConfig.keyStorePath` | 包含 mTLS 客户端证书的密钥库路径。[可选] | 无 |
| `druid.discovery.consul.connection.sslClientConfig.keyStorePassword` | 密钥库的密码。可以使用[密码提供者](../../operations/password-provider.md)。 | 无 |
| `druid.discovery.consul.connection.sslClientConfig.keyManagerPassword` | 密钥库内密钥管理器的密码。可以使用[密码提供者](../../operations/password-provider.md)。 | 无 |
| `druid.discovery.consul.connection.sslClientConfig.keyManagerFactoryAlgorithm` | KeyManagerFactory 使用的算法。 | `javax.net.ssl.KeyManagerFactory.getDefaultAlgorithm()` |
| `druid.discovery.consul.connection.sslClientConfig.certAlias` | 用于 mTLS 的密钥库中证书的别名。[可选] | 无 |
| `druid.discovery.consul.connection.sslClientConfig.validateHostnames` | 是否验证证书中的 Consul 服务器主机名。 | `true` |

有关支持的密钥库格式和其他配置选项的详细信息，请参阅[简单客户端 SSL 上下文扩展](../../development/extensions-core/simple-client-sslcontext.md)文档。

### 配置示例 {#example-configuration}

典型部署示例：

```properties
# Extension loading
druid.extensions.loadList=["druid-consul-extensions", ...]

# Discovery configuration
druid.discovery.type=consul
druid.discovery.consul.connection.host=consul.example.com
druid.discovery.consul.connection.port=8500
druid.discovery.consul.service.servicePrefix=druid-prod

# HTTP-based segment and task management
druid.serverview.type=http
druid.indexer.runner.type=httpRemote

# Leader election using Consul (replaces ZooKeeper)
druid.coordinator.selector.type=consul
druid.indexer.selector.type=consul

# Optional: discovery watch retry behavior
# Use -1 for unlimited retries (default). Set a positive number to stop after N consecutive failures.
# druid.discovery.consul.watch.maxWatchRetries=-1

# Optional: leader election retry behavior (also defaults to -1/unlimited)
# druid.discovery.consul.leader.leaderMaxErrorRetries=-1
# druid.discovery.consul.leader.leaderRetryBackoffMax=PT5M
```

启用 ACL 的安全 Consul 集群示例：

```properties
druid.discovery.type=consul
druid.discovery.consul.connection.host=consul.example.com
druid.discovery.consul.connection.port=8500
druid.discovery.consul.service.servicePrefix=druid-prod
druid.discovery.consul.auth.aclToken=your-secret-acl-token
druid.discovery.consul.service.datacenter=dc1
```

启用 TLS 并验证服务器证书的 Consul 示例：

```properties
druid.discovery.type=consul
druid.discovery.consul.connection.host=consul.example.com
druid.discovery.consul.connection.port=8501
druid.discovery.consul.service.servicePrefix=druid-prod
druid.discovery.consul.auth.aclToken=your-secret-acl-token

# TLS configuration (standard Druid properties)
druid.discovery.consul.connection.sslClientConfig.trustStorePath=/etc/druid/certs/consul-ca-truststore.jks
druid.discovery.consul.connection.sslClientConfig.trustStorePassword=truststore-password
druid.discovery.consul.connection.sslClientConfig.validateHostnames=true
```

使用双向 TLS（mTLS）认证的 Consul 示例：

```properties
druid.discovery.type=consul
druid.discovery.consul.connection.host=consul.example.com
druid.discovery.consul.connection.port=8501
druid.discovery.consul.service.servicePrefix=druid-prod
druid.discovery.consul.auth.aclToken=your-secret-acl-token

# TLS with client certificates (mutual TLS)
druid.discovery.consul.connection.sslClientConfig.trustStorePath=/etc/druid/certs/consul-ca-truststore.jks
druid.discovery.consul.connection.sslClientConfig.trustStorePassword=truststore-password
druid.discovery.consul.connection.sslClientConfig.keyStorePath=/etc/druid/certs/druid-client-keystore.p12
druid.discovery.consul.connection.sslClientConfig.keyStorePassword=keystore-password
druid.discovery.consul.connection.sslClientConfig.validateHostnames=true
```

### 数据中心范围 {#datacenter-scope}

Consul 的数据中心范围包括：服务目录、KV、会话和锁。
- 主节点选举以数据中心为范围
- 通过 `datacenter` 配置支持多个数据中心
- 建议每个区域只使用一个数据中心

### 健康检查 TTL 行为 {#health-check-ttl-behavior}

服务健康检查的 TTL = 3 * `healthCheckInterval`（最小为 30 秒）。
心跳按 `healthCheckInterval` 的间隔发送。

## 运行验证 {#operational-verification}

启用该扩展后，请对 Consul 执行一次快速的“健全性检查”，确认所有配置均已生效：

1. **确认注册**
   ```bash
   consul catalog services -service druid-prod-broker -tag role:broker
   ```
   将 `druid-prod-broker` 替换为 `servicePrefix-role`。你应该能看到节点的 `host:port` 以及所有自定义标签。

2. **检查 TTL 状态**
   ```bash
   consul health service druid-prod-broker
   ```
   健康检查正常时应显示 `Status: passing`，并带有 TTL 说明（“Druid node is healthy”）。

3. **检查主节点 KV**
   ```bash
   consul kv get -detailed druid/leader/coordinator
   ```
   输出包括会话 ID 和存储的主节点 URI（例如 `http://host:8081`）。如果没有返回任何值，说明尚未注册主节点。

4. **监听更新**
   ```bash
   consul watch -type=service -service=druid-prod-broker
   ```
   在启动或停止 Druid 节点时，Consul 应发出变更通知，且与该扩展的日志和指标相对应。

如果任何命令返回空输出，请仔细检查与本地 Consul 代理的网络连通性、ACL 权限以及 `servicePrefix` 的拼写。

## 实现细节 {#implementation-details}

### 服务注册 {#service-registration}

- 服务名称：`{servicePrefix}-{nodeRole}`
- 服务 ID：`{servicePrefix}-{nodeRole}-{host}-{port}`
- 服务标签：`druid`、`role:{nodeRole}`
- 服务元数据：`DiscoveryDruidNode` JSON
- 健康检查：基于 TTL，每隔 `healthCheckInterval` 更新一次

### 服务发现 {#service-discovery}

1. 通过 Consul 健康服务 API 按角色查询服务
2. 使用阻塞查询监听变更
3. 通知监听器节点的新增或移除

### 主节点选举 {#leader-election}

使用 Consul 会话和 KV 锁：
- 会话 TTL：`max(45s, healthCheckInterval * 3)`
- 锁延迟：5 秒
- 故障转移时间：15 至 45 秒（取决于 healthCheckInterval）

## 认证方式 {#authentication-methods}

该扩展支持多种认证方式来保护与 Consul 之间的通信：

### 1. ACL 令牌认证（推荐） {#_1-acl-token-authentication-recommended}

这是生产环境中最常用的方式：

```properties
druid.discovery.consul.auth.aclToken=your-secret-token
```

该令牌必须具有相应的权限（参见下方的 Consul ACL 权限部分）。

### 2. 使用证书验证的 TLS/HTTPS {#_2-tls-https-with-certificate-verification}

为了实现加密通信和服务器验证，请配置包含 Consul CA 证书的信任库：

```properties
# TLS configuration using truststore
druid.discovery.consul.connection.sslClientConfig.protocol=TLSv1.3
druid.discovery.consul.connection.sslClientConfig.trustStoreType=PKCS12
druid.discovery.consul.connection.sslClientConfig.trustStorePath=/path/to/truststore.p12
druid.discovery.consul.connection.sslClientConfig.trustStorePassword=truststore-password
druid.discovery.consul.connection.sslClientConfig.validateHostnames=true
```

### 3. 双向 TLS（mTLS）认证 {#_3-mutual-tls-mtls-authentication}

为了获得最强的安全性，除服务器验证外，还可以使用客户端证书：

```properties
# TLS with both truststore and keystore (mTLS)
druid.discovery.consul.connection.sslClientConfig.protocol=TLSv1.3

# Server verification (truststore with Consul CA)
druid.discovery.consul.connection.sslClientConfig.trustStoreType=PKCS12
druid.discovery.consul.connection.sslClientConfig.trustStorePath=/path/to/truststore.p12
druid.discovery.consul.connection.sslClientConfig.trustStorePassword=truststore-password

# Client authentication (keystore with client certificate)
druid.discovery.consul.connection.sslClientConfig.keyStoreType=PKCS12
druid.discovery.consul.connection.sslClientConfig.keyStorePath=/path/to/client-keystore.p12
druid.discovery.consul.connection.sslClientConfig.keyStorePassword=keystore-password
druid.discovery.consul.connection.sslClientConfig.certAlias=client

# Hostname verification
druid.discovery.consul.connection.sslClientConfig.validateHostnames=true
```

**从 PEM 文件创建密钥库：**

如果你有 PEM 格式的证书和密钥文件，可以将其转换为 PKCS12 密钥库：

```bash
# 1. Create client keystore from PEM certificate and private key
openssl pkcs12 -export \
  -in client-cert.pem \
  -inkey client-key.pem \
  -out client-keystore.p12 \
  -name client \
  -passout pass:keystore-password

# 2. Create truststore from Consul CA certificate
keytool -import \
  -file consul-ca.pem \
  -alias consul-ca \
  -keystore truststore.p12 \
  -storetype PKCS12 \
  -storepass truststore-password \
  -noprompt
```

**注意事项：**
- 支持 JKS 和 PKCS12 两种密钥库类型
- 推荐使用 PKCS12，它是行业标准格式
- 密钥库可以同时包含加密和未加密的私钥
- `certAlias` 必须与创建密钥库时使用的别名一致（例如上例中的 "client"）
- 如果不需要主机名验证（例如在实验环境中），请设置 `validateHostnames=false`

### 4. Basic 认证 {#_4-basic-authentication}

这是一种简单的 HTTP Basic 认证方式（较少使用）。**安全要求：** 默认情况下，Basic 认证需要 TLS，以防止凭据泄露。

**使用 TLS（推荐）：**
```properties
# Basic auth over TLS (secure)
druid.discovery.consul.auth.basicAuthUser=username
druid.discovery.consul.auth.basicAuthPassword=password
druid.discovery.consul.connection.sslClientConfig.trustStorePath=/path/to/truststore.p12
druid.discovery.consul.connection.sslClientConfig.trustStorePassword=truststore-password
```

**不使用 TLS（仅适用于 Sidecar TLS 终止的场景）：**
```properties
# Basic auth over HTTP (requires explicit opt-in)
druid.discovery.consul.auth.basicAuthUser=username
druid.discovery.consul.auth.basicAuthPassword=password
druid.discovery.consul.auth.allowBasicAuthOverHttp=true
```

**重要：** 如果配置了 Basic 认证凭据，但既未启用 TLS，也未设置 `allowBasicAuthOverHttp=true`，客户端将无法启动并报错。这种快速失败机制可以防止凭据被意外以明文传输。只有当 Sidecar（例如 Envoy、nginx）在流量到达 Consul 之前负责加密时，才应使用 `allowBasicAuthOverHttp=true`。

### 5. 组合认证 {#_5-combined-authentication}

你可以组合多种认证方式以实现纵深防御。例如，TLS/mTLS + ACL 令牌（推荐）：

```properties
# TLS + ACL token
druid.discovery.consul.auth.aclToken=your-token
druid.discovery.consul.connection.sslClientConfig.trustStorePath=/path/to/truststore.p12
druid.discovery.consul.connection.sslClientConfig.trustStorePassword=truststore-password

# Optional: mTLS (client certificate)
druid.discovery.consul.connection.sslClientConfig.keyStorePath=/path/to/client-keystore.p12
druid.discovery.consul.connection.sslClientConfig.keyStorePassword=keystore-password
druid.discovery.consul.connection.sslClientConfig.certAlias=client
```

## 环境要求 {#requirements}

- Consul 1.0.0 或更高版本
- 所有 Druid 节点到 Consul 代理的网络连通性
- 如果使用 Consul ACL，ACL 令牌需要具有以下权限：
  - 注册和注销服务
  - 读取服务目录
  - 更新健康检查
- 如果使用 TLS/mTLS：
  - 由受信任 CA 签发的有效证书
  - Druid 进程可以访问证书文件
  - Consul 已配置为接受 TLS 连接

## Consul ACL 权限 {#consul-acl-permissions}

如果启用了 Consul ACL，ACL 令牌必须具有以下权限：

### 仅用于服务发现 {#for-service-discovery-only}

```hcl
service "{servicePrefix}-" {
  policy = "write"
}

service_prefix "" {
  policy = "read"
}
```

### 用于主节点选举（Coordinator/Overlord） {#for-leader-election-coordinator-overlord}

除上述服务权限外，Coordinator 和 Overlord 节点还需要用于主节点选举的 KV 和会话权限：

```hcl
# KV permissions for leader election locks
key_prefix "druid/leader/" {
  policy = "write"
}

# Session permissions for creating and managing Consul sessions
session_prefix "" {
  policy = "write"
}
```

### 完整的 ACL 策略示例 {#complete-acl-policy-example}

以下是使用 Consul 同时进行服务发现和主节点选举的完整 Druid 部署示例：

```hcl
# Service discovery permissions (all nodes)
service "druid-prod-" {
  policy = "write"
}

service_prefix "" {
  policy = "read"
}

# Leader election permissions (Coordinator and Overlord only)
key_prefix "druid/leader/" {
  policy = "write"
}

session_prefix "" {
  policy = "write"
}
```

**注意：** 你可以为不同类型的节点创建独立的 ACL 令牌：
- Broker、Historical、MiddleManager：仅需要服务权限
- Coordinator、Overlord：同时需要服务权限和主节点选举权限

## 监控 {#monitoring}

### Consul 监控 {#consul-monitoring}

请在 Consul 集群中监控以下内容：
- 每个 Druid 节点角色的服务注册情况
- 所有 Druid 服务的健康检查状态
- Consul 代理的连通性
- KV 存储中的主节点选举锁（`druid/leader/coordinator` 和 `druid/leader/overlord` 下的键）
- Coordinator 和 Overlord 节点的会话状态

### Druid 日志 {#druid-logs}

请在 Druid 日志中检查以下内容：
- `Successfully announced DiscoveryDruidNode` - 节点注册成功
- `Failed to announce` - 注册错误
- `Exception while watching for role` - 发现错误
- `Created Consul session [%s] for leader election` - 已为主节点选举创建会话
- `Failed to renew session` - 会话续期失败（可能表明网络存在问题）
- `Became leader` / `Lost leadership` - 主节点状态变更

### 指标与可观测性 {#metrics-and-observability}

当可用 ServiceEmitter 时，该扩展会输出轻量级的 Druid 指标：
- consul/announce/success|failure — 节点宣告/取消宣告的结果
- consul/healthcheck/failure — TTL 心跳更新失败
- consul/watch/error|added|removed — 发现监听的错误和变更
- consul/watch/lifecycle — 监听线程的启动/停止事件
- consul/leader/become|stop|renew/fail — 主节点选举状态转换
- consul/leader/ownership_mismatch — 由于会话不匹配而跳过的晋升
- consul/leader/loop — 主节点选举循环的生命周期
- consul/leader/giveup — 主节点循环超出重试预算

你还应当监控：
1. Consul 内置的指标和健康检查
2. Druid 应用日志
3. 用于查看服务健康状况和注册情况的 Consul UI

**推荐告警：**
- 当 Druid 服务从 Consul 目录中消失时告警
- 当健康检查长时间失败时告警
- 当主节点频繁变更时告警（表明系统不稳定）
- 当 Druid 节点无法访问 Consul 代理时告警

### Prometheus 映射（示例） {#prometheus-mapping-example}

如果使用 Prometheus emitter，请将以下内容添加到指标配置（维度映射）中，使我们的 Consul 指标带有有用的标签：

```json
{
  "consul/announce/success": {
    "dimensions": ["role"],
    "type": "count",
    "help": "Druid Consul announce success"
  },
  "consul/announce/failure": {
    "dimensions": ["role"],
    "type": "count",
    "help": "Druid Consul announce failure"
  },
  "consul/healthcheck/failure": {
    "dimensions": [],
    "type": "count",
    "help": "Druid Consul TTL heartbeat failures"
  },
  "consul/watch/error": {
    "dimensions": ["role"],
    "type": "count",
    "help": "Druid Consul discovery watch errors"
  },
  "consul/watch/added": {
    "dimensions": ["role"],
    "type": "count",
    "help": "Druid nodes added by Consul watch"
  },
  "consul/watch/removed": {
    "dimensions": ["role"],
    "type": "count",
    "help": "Druid nodes removed by Consul watch"
  },
  "consul/watch/lifecycle": {
    "dimensions": ["role", "state"],
    "type": "count",
    "help": "Consul watch thread start/stop events"
  },
  "consul/leader/become": {
    "dimensions": ["lock"],
    "type": "count",
    "help": "Leader elected"
  },
  "consul/leader/stop": {
    "dimensions": ["lock"],
    "type": "count",
    "help": "Leadership lost/stopped"
  },
  "consul/leader/loop": {
    "dimensions": ["lock", "state"],
    "type": "count",
    "help": "Leader election loop lifecycle events"
  },
  "consul/leader/renew/fail": {
    "dimensions": ["lock"],
    "type": "count",
    "help": "Leader session renew failures"
  },
  "consul/leader/ownership_mismatch": {
    "dimensions": ["lock"],
    "type": "count",
    "help": "Attempts blocked because Consul lock session changed unexpectedly"
  },
  "consul/leader/giveup": {
    "dimensions": ["lock"],
    "type": "count",
    "help": "Leader election aborted after exceeding retry budget"
  }
}
```

生命周期指标（`consul/watch/lifecycle`、`consul/leader/loop`）会输出 `state` 维度（`start` 或 `stop`），因此你可以在 Prometheus 中用启动计数减去停止计数来构建仪表盘。

在 Prometheus 中，你可以针对突增情况设置告警，例如：

```promql
sum by (role) (rate(druid_consul_watch_error[5m])) > 0
sum by (lock) (rate(druid_consul_leader_renew_fail[5m])) > 0
```

注意：Prometheus emitter 会对名称进行规范化，`consul/watch/error` 会变为 `druid_consul_watch_error`，并带上你配置的命名空间。

### 生产环境检查清单 {#production-checklist}

- 在单个数据中心内跨可用区部署 Consul 服务器；所有 Druid 节点都与该数据中心内的本地代理通信
- 使用遵循最小权限原则的 ACL 令牌（如有需要，可为主节点和其他节点使用不同的令牌）
- 为 Consul HTTP API 启用 TLS/mTLS；分发 CA 信任库以及可选的客户端密钥库
- 根据网络延迟设置合适的 healthCheckInterval 和 deregisterAfter（例如高延迟环境下可设为 30 秒/180 秒）
- 在大型集群中增大 watchSeconds（例如 120 秒）以减轻 Consul 负载
- 确保所有节点的时间已通过 NTP 同步；会话 TTL 依赖于准确的时钟
- 考虑添加服务标签（可用区、层级、版本），以便于观察和过滤

## 限制 {#limitations}

- 所有 Druid 节点都必须能够访问 Consul 代理
- 服务元数据大小受 Consul 限制（通常为 512KB）
- 主节点选举路径在每个集群中必须唯一（如果运行多个集群，请通过 `coordinatorLeaderLockPath` 和 `overlordLeaderLockPath` 进行配置）
- 对于 TLS 配置，相比 PEM 文件，推荐使用 Java 密钥库（PKCS12 或 JKS），以获得更好的兼容性

## 实现细节 {#implementation-details-1}

### 当前方案：服务注册 {#current-approach-service-registration}

该扩展使用 Consul 的**服务目录**，其设计如下：

- 每个 Druid 节点都注册为一个 Consul 服务
- 服务名称格式：`{servicePrefix}-{nodeRole}`（例如 `druid-prod-broker`）
- 完整的 `DiscoveryDruidNode` JSON 存储在服务元数据中
- 基于 TTL 的健康检查，并自动更新
- 使用阻塞查询高效地检测变更

**优势：**
- 原生的 Consul 集成
- 可在 Consul UI 中查看
- 内置健康检查
- 符合 Consul 的标准模式

**限制：**
- 服务元数据大小限制（通常约为 512KB）
- 需要定期更新健康检查

### 其他方案 {#alternative-approaches}

以下是其他可行的实现模式，可供考虑：

#### 1. 键值存储方案 {#_1-key-value-store-approach}
将节点信息存储在 Consul 的 KV 存储中：
```
/druid/{cluster}/{role}/{host:port} = DiscoveryDruidNode JSON
```

- 使用 Consul 会话实现临时键（自动清理）
- 监听 KV 前缀的变更
- 更接近 ZooKeeper 的行为
- 没有元数据大小限制

#### 2. 混合方案 {#_2-hybrid-approach}
将服务用于发现，同时使用 KV 存储详细元数据：
- 仅以最少的信息注册服务
- 将完整详情存储在 KV 存储中
- 兼具两者优点，但更为复杂

#### 3. 服务 + 标签 {#_3-service-tags}
使用大量 Consul 服务标签进行过滤：
- 基于标签过滤的查询更快
- 服务本身的元数据有限
- 更适合超大规模集群

当前实现（服务目录）因其简洁性、原生的 Consul 集成以及符合 Consul 最佳实践而被选用。
