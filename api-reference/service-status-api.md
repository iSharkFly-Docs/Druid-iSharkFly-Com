---
title: "服务状态 API"
sidebar_label: "服务状态"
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

# 服务状态 API

本文档介绍用于获取 Apache&circledR; Druid 服务状态和集群信息的 API 端点。

在本文档中，`http://SERVICE_IP:SERVICE_PORT` 是部署的服务器地址和服务端口的占位符。例如，在快速入门配置中，请将 `http://ROUTER_IP:ROUTER_PORT` 替换为 `http://localhost:8888`。

## 通用 {#common}

所有服务都支持以下端点。

你可以使用各类服务对应的端口访问每个端点。下表列出了本地配置的端口地址：

|服务|端口地址|
| ------ | ------------ |
| Coordinator|8081|
| Overlord|8081|
| Router|8888|
| Broker|8082|
| Historical|8083|
| Middle Manager|8091|

### 获取服务信息 {#get-service-information}

获取 Druid 版本、已加载的扩展、已用内存、总内存以及该单个服务的其他有用信息。

修改端点的主机和端口，使其与要查询的服务相匹配。端口号请参阅[默认服务端口](#common)。

#### URL {#url}

`GET` `/status`

#### 响应 {#responses}

<Tabs :tabs='[{"label":"200 成功","value":"1"}]'>

<TabItem value="1">


<br/>

*成功获取服务信息*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request}

<Tabs :tabs='[{"label":"cURL","value":"2"},{"label":"HTTP","value":"3"}]'>

<TabItem value="2">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/status"
```

</TabItem>
<TabItem value="3">


```http
GET /status HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "version": "26.0.0",
    "modules": [
        {
            "name": "org.apache.druid.common.aws.AWSModule",
            "artifact": "druid-aws-common",
            "version": "26.0.0"
        },
        {
            "name": "org.apache.druid.common.gcp.GcpModule",
            "artifact": "druid-gcp-common",
            "version": "26.0.0"
        },
        {
            "name": "org.apache.druid.storage.hdfs.HdfsStorageDruidModule",
            "artifact": "druid-hdfs-storage",
            "version": "26.0.0"
        },
        {
            "name": "org.apache.druid.indexing.kafka.KafkaIndexTaskModule",
            "artifact": "druid-kafka-indexing-service",
            "version": "26.0.0"
        },
        {
            "name": "org.apache.druid.query.aggregation.datasketches.theta.SketchModule",
            "artifact": "druid-datasketches",
            "version": "26.0.0"
        },
        {
            "name": "org.apache.druid.query.aggregation.datasketches.theta.oldapi.OldApiSketchModule",
            "artifact": "druid-datasketches",
            "version": "26.0.0"
        },
        {
            "name": "org.apache.druid.query.aggregation.datasketches.quantiles.DoublesSketchModule",
            "artifact": "druid-datasketches",
            "version": "26.0.0"
        },
        {
            "name": "org.apache.druid.query.aggregation.datasketches.tuple.ArrayOfDoublesSketchModule",
            "artifact": "druid-datasketches",
            "version": "26.0.0"
        },
        {
            "name": "org.apache.druid.query.aggregation.datasketches.hll.HllSketchModule",
            "artifact": "druid-datasketches",
            "version": "26.0.0"
        },
        {
            "name": "org.apache.druid.query.aggregation.datasketches.kll.KllSketchModule",
            "artifact": "druid-datasketches",
            "version": "26.0.0"
        }
    ],
    "memory": {
        "maxMemory": 268435456,
        "totalMemory": 268435456,
        "freeMemory": 139060688,
        "usedMemory": 129374768,
        "directMemory": 134217728
    }
  }
  ```
</details>

### 获取服务健康状态 {#get-service-health}

获取单个 Druid 服务的在线状态。这是一个简单的健康检查，用于判断服务是否正在运行且可以访问。如果服务在线，则始终返回布尔值 `true`，表示该服务可以接收 API 调用。此端点适用于自动化健康检查。

修改端点的主机和端口，使其与要查询的服务相匹配。端口号请参阅[默认服务端口](#common)。

如需进一步检查就绪状态，请使用 [Historical 段就绪状态](#get-segment-readiness) 和 [Broker 查询就绪状态](#get-broker-query-readiness) 端点。

#### URL {#url-1}

`GET` `/status/health`

#### 响应 {#responses-1}

<Tabs :tabs='[{"label":"200 成功","value":"4"}]'>

<TabItem value="4">


<br/>

*成功获取服务健康状态*

</TabItem>
</Tabs>

#### 示例请求 {#sample-request-1}

<Tabs :tabs='[{"label":"cURL","value":"5"},{"label":"HTTP","value":"6"}]'>

<TabItem value="5">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/status/health"
```

</TabItem>
<TabItem value="6">


```http
GET /status/health HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-1}

<details>
  <summary>查看响应</summary>

  ```json
  true
  ```

</details>


### 获取配置属性 {#get-configuration-properties}

获取所查询的单个服务的当前配置属性。

修改端点的主机和端口，使其与要查询的服务相匹配。端口号请参阅[默认服务端口](#common)。

#### URL {#url-2}

`GET` `/status/properties`

#### 响应 {#responses-2}

<Tabs :tabs='[{"label":"200 成功","value":"7"}]'>

<TabItem value="7">


<br/>

*成功获取服务配置属性*

</TabItem>
</Tabs>

#### 示例请求 {#sample-request-2}

<Tabs :tabs='[{"label":"cURL","value":"8"},{"label":"HTTP","value":"9"}]'>

<TabItem value="8">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/status/properties"
```

</TabItem>
<TabItem value="9">


```http
GET /status/properties HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-2}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "gopherProxySet": "false",
    "awt.toolkit": "sun.lwawt.macosx.LWCToolkit",
    "druid.monitoring.monitors": "[\"org.apache.druid.java.util.metrics.JvmMonitor\"]",
    "java.specification.version": "11",
    "sun.cpu.isalist": "",
    "druid.plaintextPort": "8888",
    "sun.jnu.encoding": "UTF-8",
    "druid.indexing.doubleStorage": "double",
    "druid.metadata.storage.connector.port": "1527",
    "java.class.path": "/Users/genericUserPath",
    "log4j.shutdownHookEnabled": "true",
    "java.vm.vendor": "Homebrew",
    "sun.arch.data.model": "64",
    "druid.extensions.loadList": "[\"druid-hdfs-storage\", \"druid-kafka-indexing-service\", \"druid-datasketches\"]",
    "java.vendor.url": "https://github.com/Homebrew/homebrew-core/issues",
    "druid.router.coordinatorServiceName": "druid/coordinator",
    "user.timezone": "UTC",
    "druid.global.http.eagerInitialization": "false",
    "os.name": "Mac OS X",
    "java.vm.specification.version": "11",
    "sun.java.launcher": "SUN_STANDARD",
    "user.country": "US",
    "sun.boot.library.path": "/opt/homebrew/Cellar/openjdk@11/11.0.19/libexec/openjdk.jdk/Contents/Home/lib",
    "sun.java.command": "org.apache.druid.cli.Main server router",
    "http.nonProxyHosts": "local|*.local|169.254/16|*.169.254/16",
    "jdk.debug": "release",
    "druid.metadata.storage.connector.host": "localhost",
    "sun.cpu.endian": "little",
    "druid.zk.paths.base": "/druid",
    "user.home": "/Users/genericUser",
    "user.language": "en",
    "java.specification.vendor": "Oracle Corporation",
    "java.version.date": "2023-04-18",
    "java.home": "/opt/homebrew/Cellar/openjdk@11/11.0.19/libexec/openjdk.jdk/Contents/Home",
    "druid.service": "druid/router",
    "druid.selectors.coordinator.serviceName": "druid/coordinator",
    "druid.metadata.storage.connector.connectURI": "jdbc:derby://localhost:1527/var/druid/metadata.db;create=true",
    "file.separator": "/",
    "druid.selectors.indexing.serviceName": "druid/overlord",
    "java.vm.compressedOopsMode": "Zero based",
    "druid.metadata.storage.type": "derby",
    "line.separator": "\n",
    "druid.log.path": "/Users/genericUserPath",
    "java.vm.specification.vendor": "Oracle Corporation",
    "java.specification.name": "Java Platform API Specification",
    "druid.indexer.logs.directory": "var/druid/indexing-logs",
    "java.awt.graphicsenv": "sun.awt.CGraphicsEnvironment",
    "druid.router.defaultBrokerServiceName": "druid/broker",
    "druid.storage.storageDirectory": "var/druid/segments",
    "sun.management.compiler": "HotSpot 64-Bit Tiered Compilers",
    "ftp.nonProxyHosts": "local|*.local|169.254/16|*.169.254/16",
    "java.runtime.version": "11.0.19+0",
    "user.name": "genericUser",
    "druid.indexer.logs.type": "file",
    "druid.host": "localhost",
    "log4j2.is.webapp": "false",
    "path.separator": ":",
    "os.version": "12.6.5",
    "druid.lookup.enableLookupSyncOnStartup": "false",
    "java.runtime.name": "OpenJDK Runtime Environment",
    "druid.zk.service.host": "localhost",
    "file.encoding": "UTF-8",
    "druid.sql.planner.useGroupingSetForExactDistinct": "true",
    "druid.router.managementProxy.enabled": "true",
    "java.vm.name": "OpenJDK 64-Bit Server VM",
    "java.vendor.version": "Homebrew",
    "druid.startup.logging.logProperties": "true",
    "java.vendor.url.bug": "https://github.com/Homebrew/homebrew-core/issues",
    "log4j.shutdownCallbackRegistry": "org.apache.druid.common.config.Log4jShutdown",
    "java.io.tmpdir": "var/tmp",
    "druid.sql.enable": "true",
    "druid.emitter.logging.logLevel": "info",
    "java.version": "11.0.19",
    "user.dir": "/Users/genericUser/Downloads/apache-druid-26.0.0",
    "os.arch": "aarch64",
    "java.vm.specification.name": "Java Virtual Machine Specification",
    "druid.node.type": "router",
    "java.awt.printerjob": "sun.lwawt.macosx.CPrinterJob",
    "sun.os.patch.level": "unknown",
    "java.util.logging.manager": "org.apache.logging.log4j.jul.LogManager",
    "java.library.path": "/Users/genericUserPath",
    "java.vendor": "Homebrew",
    "java.vm.info": "mixed mode",
    "java.vm.version": "11.0.19+0",
    "druid.emitter": "noop",
    "sun.io.unicode.encoding": "UnicodeBig",
    "druid.storage.type": "local",
    "java.class.version": "55.0",
    "socksNonProxyHosts": "local|*.local|169.254/16|*.169.254/16",
    "druid.server.hiddenProperties": "[\"druid.s3.accessKey\",\"druid.s3.secretKey\",\"druid.metadata.storage.connector.password\", \"password\", \"key\", \"token\", \"pwd\", \"secret\", \"passphrase\", \"basicAuthentication\", \"druid.emitter.kafka.producer.hiddenProperties\"]"
}
```

</details>

### 获取节点发现状态及集群集成确认 {#get-node-discovery-status-and-cluster-integration-confirmation}

获取形如 `{"selfDiscovered": true/false}` 的 JSON 映射，指示该节点是否已从 Druid 集群的中心节点发现机制（目前为 ZooKeeper）收到确认，即该节点已加入集群。

只有当此端点返回 `{"selfDiscovered": true}` 时，才应在自动化部署或容器管理系统中将 Druid 节点视为“健康”或“就绪”。遇到网络问题的节点可能会被隔离，此时它们并不健康。

#### URL {#url-3}

`GET` `/status/selfDiscovered/status`

#### 响应 {#responses-3}

<Tabs :tabs='[{"label":"200 成功","value":"10"}]'>

<TabItem value="10">


<br/>

*节点已成功加入集群*

</TabItem>
</Tabs>

#### 示例请求 {#sample-request-3}

<Tabs :tabs='[{"label":"cURL","value":"11"},{"label":"HTTP","value":"12"}]'>

<TabItem value="11">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/status/selfDiscovered/status"
```

</TabItem>
<TabItem value="12">


```http
GET /status/selfDiscovered/status HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-3}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "selfDiscovered": true
  }
  ```

</details>


### 获取节点自发现状态 {#get-node-self-discovery-status}

返回一个 HTTP 状态码，用于指示节点在 Druid 集群中的发现情况。此端点与 `status/selfDiscovered/status` 端点类似，但仅依赖 HTTP 状态码。
适用于无法检查响应体的监控检查，例如 AWS 负载均衡器的健康检查。

#### URL {#url-4}

`GET` `/status/selfDiscovered`

#### 响应 {#responses-4}

<Tabs :tabs='[{"label":"200 成功","value":"13"},{"label":"503 服务不可用","value":"14"}]'>

<TabItem value="13">


<br/>

*成功获取节点状态*

</TabItem>
<TabItem value="14">


<br/>

*节点自发现失败*

</TabItem>
</Tabs>

#### 示例请求 {#sample-request-4}

<Tabs :tabs='[{"label":"cURL","value":"15"},{"label":"HTTP","value":"16"}]'>

<TabItem value="15">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/status/selfDiscovered"
```

</TabItem>
<TabItem value="16">


```http
GET /status/selfDiscovered HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-4}

该端点成功响应时，响应体为空。

## Coordinator {#coordinator}

### 获取 leader Coordinator 地址 {#get-coordinator-leader-address}

检索集群当前 leader Coordinator 的地址。如果向非 leader Coordinator 发送请求，该请求会自动重定向到 leader Coordinator。

#### URL {#url-5}

`GET` `/druid/coordinator/v1/leader`

#### 响应 {#responses-5}

<Tabs :tabs='[{"label":"200 成功","value":"17"}]'>

<TabItem value="17">


<br/>

*成功获取 leader Coordinator 地址*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-5}

<Tabs :tabs='[{"label":"cURL","value":"18"},{"label":"HTTP","value":"19"}]'>

<TabItem value="18">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/leader"
```

</TabItem>
<TabItem value="19">


```http
GET /druid/coordinator/v1/leader HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-5}

<details>
  <summary>查看响应</summary>

  ```json
  http://localhost:8081
  ```

</details>

### 获取 leader Coordinator 状态 {#get-coordinator-leader-status}

检索一个包含 `leader` 键的 JSON 对象。如果此服务器是集群当前的 leader Coordinator，则返回 `true`。如需获取 leader Coordinator 节点的具体地址，请参阅 [leader 端点](#get-coordinator-leader-address)。

当你只希望在负载均衡器中将活跃的 leader 视为在服务中时，可将此端点用作负载均衡器的状态检查。

#### URL {#url-6}

`GET` `/druid/coordinator/v1/isLeader`

#### 响应 {#responses-6}

<Tabs :tabs='[{"label":"200 成功","value":"20"},{"label":"404 未找到","value":"21"}]'>

<TabItem value="20">


<br/>

*当前服务器为 leader*

</TabItem>
<TabItem value="21">


<br/>

*当前服务器不是 leader*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-6}

<Tabs :tabs='[{"label":"cURL","value":"22"},{"label":"HTTP","value":"23"}]'>

<TabItem value="22">


```shell
curl "http://COORDINATOR_IP:COORDINATOR_PORT/druid/coordinator/v1/isLeader"
```

</TabItem>
<TabItem value="23">


```http
GET /druid/coordinator/v1/isLeader HTTP/1.1
Host: http://COORDINATOR_IP:COORDINATOR_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-6}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "leader": true
  }
  ```

</details>


### 获取 Historical 克隆状态 {#get-historical-cloning-status}

从 Coordinator 检索 Historical 克隆的当前状态。

#### URL {#url-7}

`GET` `/druid/coordinator/v1/config/cloneStatus`

#### 响应 {#responses-7}

<Tabs :tabs='[{"label":"200 成功","value":"56"}]'>

<TabItem value="56">


<br/>

*成功获取克隆状态*

</TabItem>
</Tabs>

#### 示例请求 {#sample-request-7}

<Tabs :tabs='[{"label":"cURL","value":"58"},{"label":"HTTP","value":"59"}]'>

<TabItem value="58">


```shell
curl "http://COORDINATOR_IP:COORDINATOR_PORT/druid/coordinator/v1/config/cloneStatus"
```

</TabItem>
<TabItem value="59">


```http
GET /druid/coordinator/v1/config/cloneStatus HTTP/1.1
Host: http://COORDINATOR_IP:COORDINATOR_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-7}

<details>
  <summary>查看响应</summary>

```json
{
  "cloneStatus": [
    {
      "sourceServer": "localhost:8089",
      "targetServer": "localhost:8083",
      "state": "IN_PROGRESS",
      "segmentLoadsRemaining": 0,
      "segmentDropsRemaining": 0,
      "bytesToLoad": 0
    }
  ]
}
```

</details>

### 获取 Historical 复制状态 {#get-historical-replication-status}

检索加载在 Historical 上的段的复制状态。
如果其他 Historical 上至少有 `minReplicas` 个该段的已加载副本，则该段被视为完全复制。给定 Historical 上的副本不计入在内。位于删除队列中的副本也不计入。

使用此端点可以确保停止某个 Historical 时不会导致段的可用性丢失，例如在滚动升级期间。

Coordinator 在每次运行时计算副本数量，因此结果可能略有滞后。

#### URL {#url-8}

`GET` `/druid/coordinator/v1/replication/status`

#### 查询参数 {#query-parameters}

|参数|类型|描述|
|---|---|---|
|`historical`|String|必需。Historical 的名称，格式为 `{hostname}:{port}`。请使用 [`GET /druid/coordinator/v1/servers`](./legacy-metadata-api.md#server-information) 返回的名称。如果启用了 TLS，则端口为 TLS 端口。|
|`minReplicas`|Integer|可选。其他 Historical 上每个段的已加载副本的最小数量。该值必须至少为 1。默认为 1。|

#### 响应 {#responses-8}

<Tabs :tabs='[{"label":"200 成功","value":"60"},{"label":"400 请求错误","value":"61"},{"label":"404 未找到","value":"62"}]'>

<TabItem value="60">


<br/>

*成功获取复制状态*

</TabItem>
<TabItem value="61">


<br/>

*缺少 `historical` 参数，或 `minReplicas` 参数小于 1*

</TabItem>
<TabItem value="62">


<br/>

*该服务器不是已知的 Historical，或 Coordinator 尚未计算副本数量*

</TabItem>
</Tabs>

---

响应包含以下字段：

|字段|描述|
|-----|-----------|
|`fullyReplicated`|如果 Historical 上的每个段在其他 Historical 上至少有 `minReplicas` 个已加载副本，则为 `true`。|
|`loadedSegments`|加载在 Historical 上的段的数量。|
|`underReplicatedSegments`|Historical 上在其他 Historical 上已加载副本数少于 `minReplicas` 个的段的数量。|

#### 示例请求 {#sample-request-8}

以下示例检索 Historical `localhost:8083` 上段的复制状态：

<Tabs :tabs='[{"label":"cURL","value":"63"},{"label":"HTTP","value":"64"}]'>

<TabItem value="63">


```shell
curl "http://COORDINATOR_IP:COORDINATOR_PORT/druid/coordinator/v1/replication/status?historical=localhost:8083&minReplicas=1"
```

</TabItem>
<TabItem value="64">


```http
GET /druid/coordinator/v1/replication/status?historical=localhost:8083&minReplicas=1 HTTP/1.1
Host: http://COORDINATOR_IP:COORDINATOR_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-8}

<details>
  <summary>查看响应</summary>

```json
{
  "fullyReplicated": false,
  "loadedSegments": 120,
  "underReplicatedSegments": 3
}
```

</details>

### 获取 Broker 动态配置视图 {#get-broker-dynamic-configuration-view}

检索拥有最新 Coordinator 动态配置视图的 Broker 列表。

#### URL {#url-9}

`GET` `/druid/coordinator/v1/config/syncedBrokers`

#### 响应 {#responses-9}

<Tabs :tabs='[{"label":"200 成功","value":"56"}]'>

<TabItem value="56">


<br/>

*成功获取 Broker 配置视图*

</TabItem>
</Tabs>

#### 示例请求 {#sample-request-9}

<Tabs :tabs='[{"label":"cURL","value":"58"},{"label":"HTTP","value":"59"}]'>

<TabItem value="58">


```shell
curl "http://COORDINATOR_IP:COORDINATOR_PORT/druid/coordinator/v1/config/syncedBrokers"
```

</TabItem>
<TabItem value="59">


```http
GET /druid/coordinator/v1/config/syncedBrokers HTTP/1.1
Host: http://COORDINATOR_IP:COORDINATOR_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-9}

<details>
  <summary>查看响应</summary>

```json
{
  "syncedBrokers": [
    {
      "host": "localhost",
      "port": 8082,
      "lastSyncTimestampMillis": 1745756337472
    }
  ]
}
```

</details>

## Overlord {#overlord}

### 获取 leader Overlord 地址 {#get-overlord-leader-address}

检索集群当前 leader Overlord 的地址。在由多个 Overlord 组成的集群中，只有一个 Overlord 承担领导角色，其余 Overlord 处于待命状态。

#### URL {#url-10}

`GET` `/druid/indexer/v1/leader`

#### 响应 {#responses-10}

<Tabs :tabs='[{"label":"200 成功","value":"24"}]'>

<TabItem value="24">


<br/>

*成功获取 leader Overlord 地址*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-10}

<Tabs :tabs='[{"label":"cURL","value":"25"},{"label":"HTTP","value":"26"}]'>

<TabItem value="25">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/leader"
```

</TabItem>
<TabItem value="26">


```http
GET /druid/indexer/v1/leader HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-10}

<details>
  <summary>查看响应</summary>

  ```json
  http://localhost:8081
  ```

</details>


### 获取 leader Overlord 状态 {#get-overlord-leader-status}

检索一个包含 `leader` 属性的 JSON 对象。其值可以为 `true` 或 `false`，表示此服务器是否为集群当前的 leader Overlord。如需获取 leader Overlord 节点的具体地址，请参阅 [leader 端点](#get-overlord-leader-address)。

当你只希望在负载均衡器中将活跃的 leader 视为在服务中时，可将此端点用作负载均衡器的状态检查。

#### URL {#url-11}

`GET` `/druid/indexer/v1/isLeader`

#### 响应 {#responses-11}

<Tabs :tabs='[{"label":"200 成功","value":"27"},{"label":"404 未找到","value":"28"}]'>

<TabItem value="27">


<br/>

*当前服务器为 leader*

</TabItem>
<TabItem value="28">


<br/>

*当前服务器不是 leader*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-11}

<Tabs :tabs='[{"label":"cURL","value":"29"},{"label":"HTTP","value":"30"}]'>

<TabItem value="29">


```shell
curl "http://OVERLORD_IP:OVERLORD_PORT/druid/indexer/v1/isLeader"
```

</TabItem>
<TabItem value="30">


```http
GET /druid/indexer/v1/isLeader HTTP/1.1
Host: http://OVERLORD_IP:OVERLORD_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-11}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "leader": true
  }
  ```

</details>


## Middle Manager {#middle-manager}

### 获取 Middle Manager 状态 {#get-middle-manager-state-status}

检索 Middle Manager 进程的启用状态。返回一个 JSON 对象，以 `druid.host` 与 `druid.port` 组合后的值为键，以布尔值 `true` 或 `false` 为值。

#### URL {#url-12}

`GET` `/druid/worker/v1/enabled`

#### 响应 {#responses-12}

<Tabs :tabs='[{"label":"200 成功","value":"31"}]'>

<TabItem value="31">


<br/>

*成功获取 Middle Manager 状态*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-12}

<Tabs :tabs='[{"label":"cURL","value":"32"},{"label":"HTTP","value":"33"}]'>

<TabItem value="32">


```shell
curl "http://MIDDLEMANAGER_IP:MIDDLEMANAGER_PORT/druid/worker/v1/enabled"
```

</TabItem>
<TabItem value="33">


```http
GET /druid/worker/v1/enabled HTTP/1.1
Host: http://MIDDLEMANAGER_IP:MIDDLEMANAGER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-12}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "localhost:8091": true
  }
  ```

</details>

### 获取活动任务 {#get-active-tasks}

检索 Middle Manager 上正在运行的活动任务列表。返回任务 ID 字符串的 JSON 列表。注意，正常使用时，应改用 `/druid/indexer/v1/tasks` [Tasks API](./tasks-api.md) 端点，或其特定任务状态的变体。

#### URL {#url-13}

`GET` `/druid/worker/v1/tasks`

#### 响应 {#responses-13}

<Tabs :tabs='[{"label":"200 成功","value":"34"}]'>

<TabItem value="34">


<br/>

*成功获取活动任务*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-13}

<Tabs :tabs='[{"label":"cURL","value":"35"},{"label":"HTTP","value":"36"}]'>

<TabItem value="35">


```shell
curl "http://MIDDLEMANAGER_IP:MIDDLEMANAGER_PORT/druid/worker/v1/tasks"
```

</TabItem>
<TabItem value="36">


```http
GET /druid/worker/v1/tasks HTTP/1.1
Host: http://MIDDLEMANAGER_IP:MIDDLEMANAGER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-13}

<details>
  <summary>查看响应</summary>

  ```json
  [
    "index_parallel_wikipedia_mgchefio_2023-06-13T22:18:05.360Z"
  ]
  ```

</details>

### 获取任务日志 {#get-task-log}

按任务 ID 检索任务日志输出流。正常使用时，应改用
[Tasks API](./tasks-api.md) 端点 `/druid/indexer/v1/task/{taskId}/log`。

#### URL {#url-14}

`GET` `/druid/worker/v1/task/{taskId}/log`

### 关闭正在运行的任务 {#shut-down-running-task}

按 ID 关闭正在运行的任务。正常使用时，应改用
`/druid/indexer/v1/task/{taskId}/shutdown` [Tasks API](./tasks-api.md) 端点。

#### URL {#url-15}

`POST` `/druid/worker/v1/task/{taskId}/shutdown`

#### 响应 {#responses-14}
<Tabs :tabs='[{"label":"200 成功","value":"37"}]'>

<TabItem value="37">


<br/>

*成功关闭任务*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-14}

以下示例关闭 ID 为 `index_kafka_wikiticker_f7011f8ffba384b_fpeclode` 的任务。

<Tabs :tabs='[{"label":"cURL","value":"38"},{"label":"HTTP","value":"39"}]'>

<TabItem value="38">


```shell
curl "http://MIDDLEMANAGER_IP:MIDDLEMANAGER_PORT/druid/worker/v1/task/index_kafka_wikiticker_f7011f8ffba384b_fpeclode/shutdown"
```

</TabItem>
<TabItem value="39">


```http
POST /druid/worker/v1/task/index_kafka_wikiticker_f7011f8ffba384b_fpeclode/shutdown HTTP/1.1
Host: http://MIDDLEMANAGER_IP:MIDDLEMANAGER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-14}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "task":"index_kafka_wikiticker_f7011f8ffba384b_fpeclode"
  }
  ```

</details>

### 禁用 Middle Manager {#disable-middle-manager}

禁用 Middle Manager，使其停止接受新任务，但完成所有现有任务。返回一个以 `druid.host` 与 `druid.port` 组合后的值为键的 JSON 对象。

#### URL {#url-16}

`POST` `/druid/worker/v1/disable`

#### 响应 {#responses-15}

<Tabs :tabs='[{"label":"200 成功","value":"40"}]'>

<TabItem value="40">


<br/>

*成功禁用 Middle Manager*

</TabItem>
</Tabs>

#### 示例请求 {#sample-request-15}

<Tabs :tabs='[{"label":"cURL","value":"41"},{"label":"HTTP","value":"42"}]'>

<TabItem value="41">


```shell
curl "http://MIDDLEMANAGER_IP:MIDDLEMANAGER_PORT/druid/worker/v1/disable"
```

</TabItem>
<TabItem value="42">


```http
POST /druid/worker/v1/disable HTTP/1.1
Host: http://MIDDLEMANAGER_IP:MIDDLEMANAGER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-15}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "localhost:8091":"disabled"
  }
  ```

</details>

### 启用 Middle Manager {#enable-middle-manager}

启用 Middle Manager，如果之前已被禁用，则允许其再次接受新任务。返回一个以 `druid.host` 与 `druid.port` 组合后的值为键的 JSON 对象。

#### URL {#url-17}

`POST` `/druid/worker/v1/enable`

#### 响应 {#responses-16}

<Tabs :tabs='[{"label":"200 成功","value":"43"}]'>

<TabItem value="43">


<br/>

*成功启用 Middle Manager*

</TabItem>
</Tabs>

#### 示例请求 {#sample-request-16}

<Tabs :tabs='[{"label":"cURL","value":"44"},{"label":"HTTP","value":"45"}]'>

<TabItem value="44">


```shell
curl "http://MIDDLEMANAGER_IP:MIDDLEMANAGER_PORT/druid/worker/v1/enable"
```

</TabItem>
<TabItem value="45">


```http
POST /druid/worker/v1/enable HTTP/1.1
Host: http://MIDDLEMANAGER_IP:MIDDLEMANAGER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-16}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "localhost:8091":"enabled"
  }
  ```

</details>

## Historical {#historical}

### 获取段加载状态 {#get-segment-load-status}

检索形如 `{"cacheInitialized":value}` 的 JSON 对象，其中 value 为 `true` 或 `false`，表示本地缓存中的所有段是否已加载完成。

使用此端点可在 Broker 服务重启后，判断其何时可以接受查询。

#### URL {#url-18}

`GET` `/druid/historical/v1/loadstatus`

#### 响应 {#responses-17}

<Tabs :tabs='[{"label":"200 成功","value":"46"}]'>

<TabItem value="46">


<br/>

*成功获取状态*

</TabItem>
</Tabs>

#### 示例请求 {#sample-request-17}

<Tabs :tabs='[{"label":"cURL","value":"47"},{"label":"HTTP","value":"48"}]'>

<TabItem value="47">


```shell
curl "http://HISTORICAL_IP:HISTORICAL_PORT/druid/historical/v1/loadstatus"
```

</TabItem>
<TabItem value="48">


```http
GET /druid/historical/v1/loadstatus HTTP/1.1
Host: http://HISTORICAL_IP:HISTORICAL_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-17}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "cacheInitialized": true
  }
  ```

</details>

### 获取段就绪状态 {#get-segment-readiness}

检索一个状态码，指示本地缓存中的所有段是否已加载。与 `/druid/historical/v1/loadstatus` 类似，但它不返回带标志的 JSON，而是返回状态码。

#### URL {#url-19}

`GET` `/druid/historical/v1/readiness`

#### 响应 {#responses-18}

<Tabs :tabs='[{"label":"200 成功","value":"49"},{"label":"503 服务不可用","value":"50"}]'>

<TabItem value="49">


<br/>

*本地缓存中的段已成功加载*

</TabItem>
<TabItem value="50">


<br/>

*本地缓存中的段尚未加载*

</TabItem>
</Tabs>

#### 示例请求 {#sample-request-18}

<Tabs :tabs='[{"label":"cURL","value":"51"},{"label":"HTTP","value":"52"}]'>

<TabItem value="51">


```shell
curl "http://HISTORICAL_IP:HISTORICAL_PORT/druid/historical/v1/readiness"
```

</TabItem>
<TabItem value="52">


```http
GET /druid/historical/v1/readiness HTTP/1.1
Host: http://HISTORICAL_IP:HISTORICAL_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-18}

该端点成功响应时，响应体为空。

## 加载状态 {#load-status}

### 获取 Broker 查询加载状态 {#get-broker-query-load-status}

检索一个标志，指示 Broker 是否知道集群中的所有段。使用此端点可在 Broker 服务重启后判断其何时可以接受查询。

#### URL {#url-20}

`GET` `/druid/broker/v1/loadstatus`

#### 响应 {#responses-19}

<Tabs :tabs='[{"label":"200 成功","value":"53"}]'>

<TabItem value="53">


<br/>

*成功加载段*

</TabItem>
</Tabs>

#### 示例请求 {#sample-request-19}

<Tabs :tabs='[{"label":"cURL","value":"54"},{"label":"HTTP","value":"55"}]'>

<TabItem value="54">


```shell
curl "http://BROKER_IP:BROKER_PORT/druid/broker/v1/loadstatus"
```

</TabItem>
<TabItem value="55">


```http
GET /druid/broker/v1/loadstatus HTTP/1.1
Host: http://<BROKER_IP>:<BROKER_PORT>
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-19}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "inventoryInitialized": true
  }
  ```

</details>

### 获取 Broker 查询就绪状态 {#get-broker-query-readiness}

检索一个状态码，指示 Broker 的就绪情况。就绪表示 Broker 知道集群中的所有段，并且在重启后已准备好接受查询。与 `/druid/broker/v1/loadstatus` 类似，但它不返回 JSON，而是返回状态码。

#### URL {#url-21}

`GET` `/druid/broker/v1/readiness`

#### 响应 {#responses-20}

<Tabs :tabs='[{"label":"200 成功","value":"56"},{"label":"503 服务不可用","value":"57"}]'>

<TabItem value="56">


<br/>

*成功加载段*

</TabItem>
<TabItem value="57">


<br/>

*段尚未加载*

</TabItem>
</Tabs>

#### 示例请求 {#sample-request-20}

<Tabs :tabs='[{"label":"cURL","value":"58"},{"label":"HTTP","value":"59"}]'>

<TabItem value="58">


```shell
curl "http://BROKER_IP:BROKER_PORT/druid/broker/v1/readiness"
```

</TabItem>
<TabItem value="59">


```http
GET /druid/broker/v1/readiness HTTP/1.1
Host: http://BROKER_IP:BROKER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-20}

该端点成功响应时，响应体为空。
