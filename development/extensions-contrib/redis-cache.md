---
title: "Druid Redis Cache"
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

# Druid Redis Cache

这是一个基于 [Redis](https://github.com/redis/redis) 的 Druid 缓存实现。

以下是此模块的使用指南和已知的配置选项。

## 安装 {#installation}

使用 Druid 随附的 [pull-deps](../../operations/pull-deps.md) 工具，在 broker、historical 和 middle manager 节点上安装此[扩展](../../configuration/extensions.md#community-extensions)。

```bash
java -classpath "druid_dir/lib/*" org.apache.druid.cli.Main tools pull-deps -c org.apache.druid.extensions.contrib:druid-redis-cache:{VERSION}
```

## 启用 {#enabling}

安装完成后，要启用此扩展：

1. [包含](../../configuration/extensions.md#loading-extensions) `druid-redis-cache` 扩展
2. 要在 broker 节点上启用缓存，请参阅 [broker 缓存文档](../../configuration/index.md#broker-caching) 设置相关属性
3. 要在 historical 节点上启用缓存，请参阅 [historical 缓存文档](../../configuration/index.md#historical-caching) 设置相关属性
4. 要在 middle manager 节点上启用缓存，请参阅 [peon 缓存文档](../../configuration/index.md#peon-caching) 设置相关属性
5. 将 `druid.cache.type` 设置为 `redis`
6. 添加以下属性

## 配置 {#configuration}

### 集群模式 {#cluster-mode}

要使用 redis 集群，必须设置以下属性。

注意：一些 redis 云服务提供商通过 redis 代理提供 redis 集群服务。对于这类集群，请按照下面的[单机模式](#standalone-mode)配置进行设置。

| 属性 |描述|默认值|是否必需|
|--------------------|-----------|-------|--------|
|`druid.cache.cluster.nodes`| 集群中的 Redis 节点，以逗号分隔的字符串表示。请参见下面的示例 | 无 | 是 |
|`druid.cache.cluster.maxRedirection`| 最大重试次数 | 5 | 否 |

#### 示例 {#example}

```properties
# a typical redis cluster with 6 nodes
druid.cache.cluster.nodes=127.0.0.1:7001,127.0.0.1:7002,127.0.0.1:7003,127.0.0.1:7004,127.0.0.1:7005,127.0.0.1:7006
```

### 单机模式 {#standalone-mode}

要使用单机 redis，必须设置以下属性。

| 属性 |描述|默认值|是否必需|
|--------------------|-----------|-------|--------|
|`druid.cache.host`|Redis 服务器主机|无|是|
|`druid.cache.port`|Redis 服务器端口|无|是|
|`druid.cache.database`|Redis 数据库索引|0|否|

注意：如果同时提供了 `druid.cache.cluster.nodes` 和 `druid.cache.host`，则优先使用集群模式。

### 共享属性 {#shared-properties}

除上述属性外，还有一些额外属性可以自定义，以满足不同需求。

| 属性 |描述|默认值|是否必需|
|--------------------|-----------|-------|--------|
|`druid.cache.password`| 访问 redis 服务器/集群的密码 | 无 |否|
|`druid.cache.enableTls`| 是否通过 TLS 连接 redis 服务器/集群 | false |否|
|`druid.cache.skipTlsHostnameVerification`| 启用 TLS 时，是否跳过验证服务器证书与 redis 主机名是否匹配 | false |否|
|`druid.cache.expiration`|缓存条目的过期时间 | P1D |否|
|`druid.cache.timeout`|连接 Redis 以及从 Redis 读取条目的超时时间|PT2S|否|
|`druid.cache.maxTotalConnections`|到 Redis 的最大总连接数|8|否|
|`druid.cache.maxIdleConnections`|到 Redis 的最大空闲连接数|8|否|
|`druid.cache.minIdleConnections`|到 Redis 的最小空闲连接数|0|否|

对于 `druid.cache.expiration` 和 `druid.cache.timeout` 属性，其值可以是 `Period` 格式，也可以是以毫秒为单位的数字。

```properties
# Period format(recommended)
# cache expires after 1 hour
druid.cache.expiration=PT1H

# or in number(milliseconds) format
# 1 hour = 3_600_000 milliseconds
druid.cache.expiration=3600000
```

## 指标 {#metrics}

除常规缓存指标外，redis 缓存实现还会在 `total` 和 `delta` 中上报以下指标：

|指标|描述|正常值|
|------|-----------|------------|
|`query/cache/redis/*/requests`|发送到 redis 缓存的请求数|每次向 redis 发送的请求都会使请求数增加 1|
