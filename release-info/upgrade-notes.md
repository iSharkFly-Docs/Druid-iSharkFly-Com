---
title: "升级说明"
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

# 升级说明

升级说明假定你是从目标版本的前一个 Druid 版本升级而来。如果你要跨多个版本升级，请务必阅读所有中间版本的升级说明。

有关特定版本的完整发行说明，请参阅[发布页面](https://github.com/apache/druid/releases)。

## 39.0.0 {#_39-0-0}

### 升级说明 {#upgrade-notes-1}

#### Java {#java}

已停止支持 Java 21。你必须升级到 Java 25。

#### Netty 4.2 {#netty-4-2}

Druid 现在为其 HTTP 客户端使用 Netty 4.2。此前，Druid 使用的是 Netty 3。这在内存特性上有实质性变化：

- 直接内存：HTTP 客户端现在会占用一部分直接内存。如果运维人员的 `-XX:MaxDirectMemorySize` 预算接近上限，可能需要将其调大。
- 池化缓冲区：缓冲区现在是池化的，因此即使处于空闲状态，常驻内存也可能比 Netty 3 时更高。对于池化分配器来说，这是正常现象。

新增了用于控制 HTTP 客户端行为的配置：`druid.global.http.connectTimeout`、`druid.global.http.allocator`、`druid.broker.http.connectTimeout` 和 `druid.broker.http.allocator`。你也可以直接设置一些 Netty 配置。

[#19567](https://github.com/apache/druid/pull/19567)

#### Dart 工作节点 {#dart-workers}

Historical 上的 Dart 工作节点现在由 Broker 通过新的 `DartWorkerService` 机制进行通告和发现。如果你启用了 Dart，请遵循标准的滚动升级顺序：升级时，先重启 Historical，再重启 Broker；降级时，先重启 Broker，再重启 Historical。

[#20508](https://github.com/apache/druid/pull/20508)

#### Protobuf 摄取 {#protobuf-ingestion}

- Protobuf 摄取现在会保留未标记为 optional 的 `proto3` 字段的默认值。此前，值为 `0` 的 `int32` 字段（或值为 ""的字符串、值为 false 的 `bool`、取第一个值的 `enum`）会被摄取为 null。现在这些字段会按其实际值摄取。

[#20485](https://github.com/apache/druid/pull/20485)

#### 修复查询响应 trailer 导致的 JDK HTTP 客户端失败 {#fixed-jdk-http-client-failures-caused-by-query-response-trailers}

只有当请求包含 `TE: trailers` 请求头时，Broker 和 Historical 才会发送 `X-Druid-Response-Complete` 和 `X-Error-Message` HTTP trailer。读取这些 trailer 的客户端必须发送该请求头。这修复了在 JDK 17.0.21、21.0.13 和 25.0.5 上，基于 `java.net.http.HttpClient` 的客户端（包括 Druid JDBC 驱动）出现的查询失败（`java.net.ProtocolException: CR expected`）问题。

[#20717](https://github.com/apache/druid/pull/20717)

#### 类型化查询上下文参数 {#typed-query-context-parameters}

[查询上下文参考](../querying/query-context-reference.md)和[Scan 查询](../querying/scan-query.md)中列出的常用查询上下文参数，现在均为类型化的 `QueryContextParameter` 描述符。以下变更适用于查询上下文的处理：

* 整数和长整型参数会拒绝非精确整数的值，而不是将其截断或回绕。例如 `1.5`，以及超出范围的值。像 5.0 或 "5.0" 这样的整数值仍会被接受。无效值现在会报错，错误信息为："Query context parameter [x] should be ...."
* 查询上下文中的 null，或 SET x = NULL，不再清除通过 `druid.query.default.context` 或 Broker 动态配置设置的默认值。默认值的应用方式与未设置该键时相同。此前，null 会传给读取方，读取方会使用内置默认值。若要覆盖已配置的默认值，请显式设置一个值。
* `maxSubqueryBytes` 现在是类型化的字符串参数，与子查询保护机制一样，它可以接受 auto、disabled 或非负的字节数。无效值（例如 `SET maxSubqueryBytes = TRUE`）现在会在验证阶段失败，而 `1e9` 之类的数字现在可以被接受。

[#20555][https://github.com/apache/druid/pull/20555/]

#### Java home 变量 {#java-home-variable}

MiddleManager 在使用工作目录中应存在的 `bin/java` 脚本时，现在会遵循 `JAVA_HOME`。

Druid 使用以下逻辑

- 如果你指定了命令（例如 `config.getJavaCommand` 不为 null），则使用该命令。
- 如果 `bin/run-java` 存在，则使用它。
- 否则使用 java。

[#19709](https://github.com/apache/druid/pull/19709)

#### Coordinator 的服务质量（QoS）过滤 {#quality-of-service-filtering-for-coordinator}

你现在可以为 Coordinator 启用 QoS 过滤，以防止突发的大量慢速 API 请求耗尽线程池并阻塞健康检查。

使用 `druid.coordinator.server.maxConcurrentRequests` 配置此功能 `(默认值：max(1, max(serverHttpNumThreads - 4, serverHttpNumThreads * 0.8)))`。将此属性设置为 `0` 可将其关闭。

领导者状态端点不受并发上限限制，因此负载均衡器和监控程序不受影响。

[#19271](https://github.com/apache/druid/pull/19271)

### 不兼容变更 {#incompatible-changes}

#### 基于 SQL 的摄取的权限变更 {#permissions-changes-for-sql-based-ingestion}

[表可见性](./release-notes.md#table-visibility)变更会影响基于 SQL 的摄取所需的权限。INSERT 和 REPLACE 现在要求对目标表具有 READ 访问权限（除 WRITE 之外）。

若要恢复之前的行为，请将 `druid.sql.planner.authorizeTableVisibility` 设置为 `false`。

[#20075](https://github.com/apache/druid/pull/20075)

#### `task/run/time` 告警 {#alerts-on-task-run-time}

`statsd` 和 `prometheus` 发送器现在会在 `task/run/time` 上发出 `taskStatus` 维度。这对于基于 `task/run/time` 的仪表板和告警而言是一项破坏性变更：

- `statsd`（非 DogStatsD 模式）：维度值会被拼接到以点分隔的指标名称中，因此 `druid.overlord.task.run.time.DATASOURCE.TASKTYPE` 会变为 `druid.overlord.task.run.time.DATASOURCE.TASKSTATUS.TASKTYPE`。查询旧名称的请求将不再返回数据。
- `statsd`（DogStatsD 模式）：会新增一个 `taskStatus` 标签。现有查询仍可正常工作，并会按该标签进行聚合。
- `prometheus`：会新增一个 `taskStatus` 标签。请更新所有按精确标签集进行选择的查询，以及所有假设旧标签集的记录规则。

若要保持之前的行为，请使用 `druid.emitter.statsd.dimensionMapPath` 或 `druid.emitter.prometheus.dimensionMapPath` 固定旧的维度列表。

[#20122](https://github.com/apache/druid/pull/20122)

#### `SysMonitor` 已移除 {#sysmonitor-removed}

`SysMonitor` 在 Druid 27 中被弃用后已被移除。请改用 `OshiSysMonitor`。

[#20200](https://github.com/apache/druid/pull/20200)

#### MariaDB Connector/J 3.x 更改了连接 URI 的行为 {#mariadb-connector-j-3-x-changes-connection-uri-behavior}

MariaDB JDBC 连接器已从 2.7.3 升级到 3.5.10，这会带来以下影响：

- 对于使用 `org.mariadb.jdbc.Driver` 的 `druid.metadata.storage.connector.connectURI`，请使用 `jdbc:mariadb:`。旧的 `jdbc:mysql:` URI 只有在包含 `permitMysqlScheme` 时才仍可使用。例如 `jdbc:mysql://<host>/druid?permitMysqlScheme`，因为元数据存储会将 URI 直接传递给驱动。
- 对于基于 MariaDB 的 SQL 输入源，以及在默认 `druid.access.jdbc.enforceAllowedProperties=true` 设置下的 JDBC 查找，请使用 `jdbc:mariadb:`。Druid 的 JDBC 属性验证不会将 `jdbc:mysql:` 路由到 Connector/J 3.x 解析器，并且 `permitMysqlScheme` 不在默认的 `druid.access.jdbc.allowedProperties` 中，仅添加该选项并不足够。
- 继续使用 Connector/J 2.x 的用户无需更改现有的 `jdbc:mysql:` 或 `jdbc:mariadb:` URI。MySQL Connector/J 用户不受影响。
- 从 `distribution/docker/Dockerfile.mariadb` 重新构建的镜像现在会安装 Connector/J 3.5.10，并且必须遵循上述 3.x 的指导。

[#20036](https://github.com/apache/druid/pull/20036)

## 37.0.0 {#_37-0-0}

### 升级说明 {#upgrade-notes-2}

#### Hadoop 摄取 {#hadoop-based-ingestion}

已移除对基于 Hadoop 的摄取的支持。该功能在 Druid 32 中已被弃用。

请使用 Druid 支持的其他摄取方式之一，例如基于 SQL 的摄取，或使用 Kubernetes&circledR; 的无 MiddleManager 摄取。

[#19109](https://github.com/apache/druid/pull/19109)

#### 段元数据缓存默认开启 {#segment-metadata-cache-on-by-default}

从 Druid 37 开始，段元数据缓存默认开启。此功能允许 Broker 缓存从 Coordinator 轮询到的段元数据，而无需在每次针对 `sys.segments` 表的查询时都获取元数据。这可以提升性能，但会增加 Broker 上的内存占用。

`druid.sql.planner.metadataSegmentCacheEnable` 配置用于控制此功能。

[#19075](https://github.com/apache/druid/pull/19075)

#### 流式摄取的 `parser` {#streaming-ingestion-parser}

对于 Kafka 和 Kinesis 等流式摄取任务，已移除对已弃用的 `parser` 的支持。运维人员现在必须在监督器规范的 `ioConfig` 中指定 `inputSource`/`inputFormat`，并且 `dataSchema` 不得指定解析器。请在升级到 Druid 37 或更高版本之前完成此操作。

[#19173](https://github.com/apache/druid/pull/19173) [#19166](https://github.com/apache/druid/pull/19166)

#### 从 0.23 之前的 Druid 版本进行滚动升级 {#rolling-upgrades-from-druid-versions-prior-to-version-0-23}

你无法从 Druid 0.23 之前的版本执行滚动升级。

[#18961](https://github.com/apache/druid/pull/18961)

#### 使用压缩监督器进行自动压缩的元数据存储 {#metadata-storage-for-auto-compaction-with-compaction-supervisors}

使用压缩监督器的自动压缩现在要求在 Overlord 和 Coordinator 的运行时属性中启用增量段元数据缓存。具体而言，`druid.manager.segments.useIncrementalCache` 配置必须设置为 `always` 或 `ifSynced`。有关该配置的更多信息，请参阅[段元数据缓存](../configuration/index.md#segment-metadata-cache)。

此外，本次升级需要对元数据存储进行变更。

如果你已将 `druid.metadata.storage.connector.createTables` 设置为 `true`，则无需任何操作。

如果你关闭了此功能，则需要修改 segments 表并创建 `compactionStates` 表。下面提供了 Postgres DDL 作为参考：

```
-- create the indexing states lookup table and associated indices
CREATE TABLE druid_indexingStates (
    created_date VARCHAR(255) NOT NULL,
    datasource VARCHAR(255) NOT NULL,
    fingerprint VARCHAR(255) NOT NULL,
    payload BYTEA NOT NULL,
    used BOOLEAN NOT NULL,
    pending BOOLEAN NOT NULL,
    used_status_last_updated VARCHAR(255) NOT NULL,
    PRIMARY KEY (fingerprint),
  );

  CREATE INDEX idx_druid_compactionStates_used ON druid_compactionStates(used, used_status_last_updated);
```

```
-- modify druid_segments table to have a column for storing compaction state fingerprints
ALTER TABLE druid_segments ADD COLUMN indexing_state_fingerprint VARCHAR(255);
```

你可能需要根据你的表名前缀和元数据存储后端调整语法。

[#18844](https://github.com/apache/druid/pull/18844)

#### 段锁 {#segment-locking}

段锁和 `NumberedOverwriteShardSpec` 已被弃用，并将在未来的版本中移除。请改用时间块锁。你可以通过将 `druid.indexer.tasklock.forceTimeChunkLock` 设置为 `true`，确保只使用时间块锁。

[#19050](https://github.com/apache/druid/pull/19050)

### 不兼容变更 {#incompatible-changes-1}

#### 移除 `ParseSpec` 和已弃用的解析器 {#removed-parsespec-and-deprecated-parsers}

用于原生批量任务和流式摄取索引服务的解析器已被移除。在可能的情况下，请改用输入格式。注意，`JavascriptParseSpec` 和 `JSONLowercaseParseSpec` 没有对应的 InputFormat。

Druid 支持自定义文本数据格式，并可以使用正则表达式（Regex）输入格式来解析它们。但是，需要注意的是，这种方式解析数据的效率低于编写原生 Java `InputFormat` 扩展，或使用外部流处理器。我们欢迎社区贡献新的输入格式。

[#19239](https://github.com/apache/druid/pull/19239)

#### 移除 `defaultProcessingRate` 配置 {#removed-defaultprocessingrate-config}

该配置允许在第一批指标可用之前就开始扩缩容操作。

[#19028](https://github.com/apache/druid/pull/19028)

#### Front-coding 格式 {#front-coding-format}

如果启用了 front coding，Druid 现在默认使用 front-coded 格式的 v1 版本，而不是版本 0。版本 1 于 Druid 26 中引入。如果你启用了版本 0 的 front coding，那么在降级到 Druid 26 之前的版本或从此类版本升级时，可能需要重新索引。

[#18984](https://github.com/apache/druid/pull/18984)

## 36.0.0 {#_36-0-0}

### 升级说明 {#upgrade-notes-3}

#### 已弃用的指标 {#deprecated-metrics}

在 peon 上，以前由 `JettyMonitor`、`OshiSysMonitor`、`JvmMonitor`、`JvmCpuMonitor`、`JvmThreadsMonitor` 和 `SysMonitor` 发出的、用于表示任务 ID 的 `id` 维度已被弃用，并将在未来的版本中移除。请改用 `taskId` 维度。

[#18709](https://github.com/apache/druid/pull/18709)

#### 移除部分 `statsd` 指标 {#some-statsd-metrics-removed}

以下过时的指标已被移除：

* `segment/cost/raw`
* `segment/cost/normalized`
* `segment/cost/normalization`

[#18846](https://github.com/apache/druid/pull/18846)

## 35.0.0 {#_35-0-0}

### 升级说明 {#upgrade-notes-4}

#### 默认开启回退向量化 {#fallback-vectorization-on-by-default}

`druid.expressions.allowVectorizeFallback` 现在默认为 `true`。此外，`SAFE_DIVIDE` 现在可以作为回退进行向量化。

[#18549](https://github.com/apache/druid/pull/18549)

#### 移除 Java 11 支持 {#java-11-support-removed}

请升级到 Java 17 或 21。注意，某些版本的 Java 21 在测试中遇到了问题，特别是 Java 21.05 至 21.07。如有可能，请避免使用这些版本。

[#18424](https://github.com/apache/druid/pull/18424)

#### Jetty 12 {#jetty-12}

新增了一个服务器配置选项：`druid.server.http.uriCompliance`。Jetty 12 默认严格执行 `RFC3986` URI 格式，这与 Jetty 9 有所不同。为了保持与旧版 Druid 的兼容性，此配置默认为 `LEGACY`，即采用 Jetty 9 所使用的更宽松的 URI 格式校验。如果你运维的集群不需要旧版兼容性，我们建议在 Druid 部署中使用 Jetty 的上游默认值 `RFC3986`。更多信息请参阅 Jetty 文档。

[#18424](https://github.com/apache/druid/pull/18424)

#### Kerberos 认证 {#kerberos-authentication}

`druid.auth.authenticator.kerberos.cookieSignatureSecret` 配置现在是必需的。

[#18368](https://github.com/apache/druid/pull/18368)

#### 多阶段查询任务引擎 {#multi-stage-query-task-engine}

MSQ 任务引擎现在是 Druid 的核心能力，而不再是扩展。它已在默认扩展加载列表中存在了好几个版本。

在升级之前，请从 `common.runtimes.properties` 的 `druid.extensions.loadList` 中移除 `druid-multi-stage-query`。

如果该扩展仍在加载列表中，Druid 35.0.0 会忽略它。未来版本的 Druid 将因无法找到该扩展而无法启动。

[#18394](https://github.com/apache/druid/pull/18394)

#### pac4j 扩展 {#pac4j-extension}

由于 `pac4j` 从 4 升级到 5，会话序列化方式已从 `pac4j` 的 `JavaSerializer` 改为标准 Java 序列化。因此，使用 `pac4j` 扩展的集群中的客户端在滚动升级期间可能会被登出，并需要重新认证。

[#18259](https://github.com/apache/druid/pull/18259)

## 34.0.0 {#_34-0-0}

### 升级说明 {#upgrade-notes-5}

#### 基于 Hadoop 的摄取 {#hadoop-based-ingestion-1}

基于 Hadoop 的摄取自 Druid 32.0 起已被弃用，并计划在 Druid 37.0.0 中移除。

我们推荐使用 Druid 支持的其他摄取方式之一，例如[基于 SQL 的摄取](../multi-stage-query/index.md)，或[使用 Kubernetes 的无 MiddleManager 摄取](../development/extensions-core/k8s-jobs.md)。

作为此变更的一部分，你现在必须主动选择启用已弃用的 `index_hadoop` 任务类型。如果不这样做，基于 Hadoop 的摄取任务将会失败。

要选择启用，请在 `common.runtime.properties` 文件中将 `druid.indexer.task.allowHadoopTaskExecution` 设置为 `true`。
[#18239](https://github.com/apache/druid/pull/18239)

#### `groupBy` 与 `topN` 查询 {#groupby-and-topn-queries}

对于按同一列分组并按同一列排序、带有 `LIMIT` 且不带 `HAVING` 的 SQL 查询，Druid 现在使用 `groupBy` 原生查询类型，而不再使用 `topN`。由于 `groupBy` 支持向量化，而 `topN` 不支持，这会加快此类查询的执行速度。

你可以通过将查询上下文参数 `useLexicographicTopN` 设置为 `true` 来恢复之前的行为。`useApproximateTopN` 的行为保持不变，其默认值仍为 `true`。

#### 移除 `IS_INCREMENTAL_HANDOFF_SUPPORTED` 配置 {#isincrementalhandoff-supported-config-removed}

移除了监督器中的 `IS_INCREMENTAL_HANDOFF_SUPPORTED` 上下文引用，因为增量发布自 0.16.0 版本起就是默认行为。该上下文最初是为支持回退到 0.16.0 之前版本中的 `LegacyKafkaIndexTaskRunner` 而引入的，而该运行器现已被移除。

#### 移除 `useMaxMemoryEstimates` 配置 {#usemaxmemoryestimates-config-removed}

移除了 `useMaxMemoryEstimates` 配置。当它被设置为 false 时，Druid 使用的是 Druid 0.23.0 中引入的、准确得多的内存估算方法。现在该更准确的方法是唯一可用的方法。该配置已经默认为 false 好几个版本了。

[#17936](https://github.com/apache/druid/pull/17936)

## 33.0.0 {#_33-0-0}

### 升级说明 {#upgrade-notes-6}

#### `useMaxMemoryEstimates` {#usemaxmemoryestimates}

对于 MSQ 任务引擎的任务，`useMaxMemoryEstimates` 现在被设置为 false。此外，该属性已被弃用，并将在未来的版本中移除。将其设置为 false 可以更好地估算堆内内存。

[#17792](https://github.com/apache/druid/pull/17792)

#### 自动 kill 任务的时间间隔 {#automatic-kill-tasks-interval}

自动 kill 任务现在每个任务最多只能处理 30 天或更少的段。

若要恢复之前的行为（即每个 kill 任务的时间间隔不受限制），请设置 `druid.coordinator.kill.maxInterval = P0D`。

[#17680](https://github.com/apache/druid/pull/17680)

#### Kubernetes 部署 {#kubernetes-deployments}

默认情况下，如果你在 Kubernetes 中运行 Druid，Docker 镜像现在会使用规范主机名。否则，它使用 IP 地址。[#17697](https://github.com/apache/druid/pull/17697) 

#### 配置更新 {#updated-configs}

一些配置已在之前的版本中被弃用，现在已被移除。下表列出了被移除的配置及其替代配置：

| 已移除的配置 | 替代配置|
|-|-|
|`druid.processing.merge.task.initialYieldNumRows `|`druid.processing.merge.initialYieldNumRows`|
|`druid.processing.merge.task.targetRunTimeMillis`|`druid.processing.merge.targetRunTimeMillis`|
|`druid.processing.merge.task.smallBatchNumRows`|`druid.processing.merge.smallBatchNumRows`|
|`druid.processing.merge.pool.awaitShutdownMillis`|
|`druid.processing.merge.awaitShutdownMillis`|
|`druid.processing.merge.pool.parallelism`|`druid.processing.merge.parallelism`|
|`druid.processing.merge.pool.defaultMaxQueryParallelism`|`druid.processing.merge.defaultMaxQueryParallelism`|

[#17776](https://github.com/apache/druid/pull/17776)

#### 段元数据缓存配置 {#segment-metadata-cache-configs}

如果你需要降级到不支持段元数据缓存的 Druid 版本，则必须在升级之前将 `druid.manager.segments.useCache` 配置设置为 false 或将其删除。

此功能于 Druid 33.0 中引入。

[#17653](https://github.com/apache/druid/pull/17653)

## 32.0.0 {#_32-0-0}

### 不兼容变更 {#incompatible-changes-2}

#### ANSI-SQL 兼容性与查询结果 {#ansi-sql-compatibility-and-query-results}

用于保留旧版非 ANSI-SQL 兼容行为的配置已被移除：

- `druid.generic.useDefaultValueForNull=true`
- `druid.expressions.useStrictBooleans=false`
- `druid.generic.useThreeValueLogicForNativeFilters=false` 

这些配置不再影响你的查询结果。现在只支持符合 SQL 标准的非旧版行为。

如果这些配置被设置为旧版行为，Druid 服务将无法启动。

如果你希望在不使用这些设置的情况下获得相同的结果，则必须更新你的查询，否则升级后结果将不正确。

有关如何更新查询的更多信息，请参阅[迁移指南](https://druid.apache.org/docs/latest/release-info/migr-ansi-sql-null)。

[#17568](https://github.com/apache/druid/pull/17568) [#17609](https://github.com/apache/druid/pull/17609)

#### Java 支持 {#java-support}

Druid 的 Java 支持已更新：

- 已移除 Java 8 支持
- Java 11 支持已被弃用

我们建议你升级到 Java 17。

[#17466](https://github.com/apache/druid/pull/17466)

#### Javascript 支持 {#javascript-support}

- Javascript 分层 Broker 选择器策略和 Javascript 过滤器目前无法在 Java 17 上工作。

### 弃用项 {#deprecations}

#### 基于 Hadoop 的摄取 {#hadoop-based-ingestion-2}

基于 Hadoop 的摄取现已被弃用。我们建议你迁移到基于 SQL 的摄取。

## 31.0.0 {#_31-0-0}

### 升级说明 {#upgrade-notes-7}

#### 数组摄取模式现在默认为 array {#array-ingest-mode-now-defaults-to-array}

基于 SQL 的摄取查询上下文标志 `arrayIngestMode` 现在默认为 `array`，而不再是 `mvd`。这意味着 SQL 的 `VARCHAR ARRAY` 类型不再被隐式转换并存储到 `VARCHAR` 列中，而是会存储为 `VARCHAR ARRAY`。此变更使得 `BIGINT ARRAY` 和 `DOUBLE ARRAY` 等其他数组类型可以通过 MSQ 任务引擎插入到各自对应的数组列中，而不会像在 `mvd` 模式下那样失败。

若要继续存储多值字符串，请修改所有 insert/replace 查询，使用 `ARRAY_TO_MV` 运算符包装数组类型。

系统现在会进行校验，以防止同一张表中混用 `VARCHAR` 和 `VARCHAR ARRAY` 列，因此受此变更影响的摄取将失败，并给出描述性的错误信息，而不会出现意外行为。

`arrayIngestMode` 选项 `none` 已被移除。它是在表校验逻辑出现之前引入的，目的是让集群运维人员强制查询编写者在查询上下文中显式设置 `array` 或 `mvd`，但在 Druid 31 中其作用已经很小。

更多信息请参阅以下主题：
* [摄取多值维度](https://druid.apache.org/docs/latest/querying/multi-value-dimensions#sql-based-ingestion)，了解如何摄取多值字符串。
* [摄取数组](https://druid.apache.org/docs/latest/querying/arrays#sql-based-ingestion)，了解如何摄取数组。

[#16789](https://github.com/apache/druid/pull/16789)

#### 移除任务动作审计日志 {#removed-task-action-audit-logging}

已弃用的任务动作审计日志已被移除。此变更包括以下更新：

- 端点 `/indexer/v1/task/{taskId}/segments` 不再受支持。
- Druid 不再写入或读取元数据表 `druid_taskLog`。
- Druid 忽略属性 `druid.indexer.auditlog.enabled`。
- Druid 不再发出指标 `task/action/log/time`。

这些变更与所有现有的元数据存储扩展向后兼容。

[#16309](https://github.com/apache/druid/pull/16309)

#### 移除 Firehose 和 FirehoseFactory {#removed-firehose-and-firehosefactory}

移除了 Firehose 和 FirehoseFactory 以及剩余的实现。
Apache 在 0.17 版本中已弃用对 Druid Firehose 的支持。对 Firehose 摄取的支持已在 26.0 版本中移除。

[#16758](https://github.com/apache/druid/pull/16758)

### 不兼容变更 {#incompatible-changes-3}

#### 移除 scan 查询的旧版模式 {#removed-the-scan-query-legacy-mode}

原生 scan 查询的旧版模式已被移除。该模式引入于 Druid 0.11，目的是在从旧版 Druid 升级时保持兼容性，那时 scan 查询属于 `contrib` 扩展的一部分。

[#16659](https://github.com/apache/druid/pull/16659)

移除旧版模式后，硬编码的 `"legacy":false` 被保留，以防止滚动升级或降级期间出现错误。

[#16793](https://github.com/apache/druid/pull/16793)

#### 基于 ZK 的段加载 {#zk-based-segment-loading}

基于 ZK 的段加载现已被禁用。ZK 的 `servedSegmentsPath` 已在 Druid 0.7.1 中被弃用。该旧路径已由 `liveSegmentsPath` 取代。

Peon、Historical 和 Indexer 等段服务进程不再创建 ZK `loadQueuePath` 条目。属性 `druid.zk.paths.loadQueuePath` 和 `druid.zk.paths.servedSegmentsPath` 不再使用。

请先迁移到基于 HTTP 的段加载，然后再进行版本升级。
## 30.0.0 {#_30-0-0}

### 升级说明 {#upgrade-notes-8}

#### 追加 JsonPath 函数 {#append-jsonpath-function}

ORC 格式的 JsonPath `append` 函数现在会抛出异常。此前，它会运行但不追加任何内容。

[#15772](https://github.com/apache/druid/pull/15772)

#### Kinesis 摄取调优 {#kinesis-ingestion-tuning}

作为简化 Kinesis 摄取内存调优的一部分，以下属性已被弃用：

- `recordBufferSize`，请改用 `recordBufferSizeBytes`
- `maxRecordsPerPoll`，请改用 `maxBytesPerPoll`

[#15360](https://github.com/apache/druid/pull/15360)

#### 改进监督器滚动重启 {#improved-supervisor-rolling-restarts}

`stopTaskCount` 配置现在会优先停止较旧的任务。作为此变更的一部分，你还必须显式设置 `stopTaskCount` 的值。它不再默认与 `taskCount` 的值相同。

[#15859](https://github.com/apache/druid/pull/15859)

#### Coordinator 默认值的变更 {#changes-to-coordinator-default-values}

Coordinator 服务的默认值变更如下：

* `druid.coordinator.kill.period` 的默认值（若未指定）已从 `P1D` 变更为 `druid.coordinator.period.indexingPeriod` 的值。运维人员可以选择覆盖 `druid.coordinator.kill.period`，覆盖值将优先于默认行为。
* 动态配置属性 `killTaskSlotRatio` 的默认值已从 `1.0` 更新为 `0.1`。这确保了 kill 任务默认只占用一个任务槽，而不是占用所有可用的任务槽。

[#16247](https://github.com/apache/druid/pull/16247)

#### `GoogleTaskLogs` 上传缓冲区大小 {#googletasklogs-upload-buffer-size}

将 `GoogleTaskLogs` 中的上传缓冲区大小从 15 MB 改为 1 MB，以允许更多的并行上传，并防止 MiddleManager 服务耗尽内存。

[#16236](https://github.com/apache/druid/pull/16236)

### 不兼容变更 {#incompatible-changes-4}

#### EXPLAIN 查询中 `targetDataSource` 的变更 {#changes-to-targetdatasource-in-explain-queries}

Druid 30.0.0 包含一项破坏性变更，它将 `targetDataSource` 的行为恢复为 28.0.0 及更早版本的状态，这与 Druid 29.0.0（仅限 29.0.0）不同。在 29.0.0 中，`targetDataSource` 返回一个包含数据源名称的 JSON 对象。在所有其他版本中，`targetDataSource` 返回一个包含数据源名称的字符串。

如果你从 29.0.0 以外的任何版本升级，行为没有变化。

如果你从 29.0.0 升级，则这是一项不兼容变更。

[#16004](https://github.com/apache/druid/pull/16004)

#### 移除基于 ZooKeeper 的段加载 {#removed-zookeeper-based-segment-loading}

由于存在已知问题，基于 ZooKeeper 的段加载正在被移除。
该功能已被弃用多个版本。
Druid Coordinator 最近的改进大幅提升了基于 HTTP 的段加载的性能。

[#15705](https://github.com/apache/druid/pull/15705)

#### 移除 Coordinator 配置 {#removed-coordinator-configs}

移除了以下 Coordinator 配置：

* `druid.coordinator.load.timeout`：不再需要，因为该参数的默认值（15 分钟）已知对所有集群都运行良好。
* `druid.coordinator.loadqueuepeon.type`：不再需要，因为该值始终为 `http`。
* `druid.coordinator.curator.loadqueuepeon.numCallbackThreads`：不再需要，因为基于 ZooKeeper（curator）的段加载已不再是一个选项。

对于不活跃数据源的压缩配置，自动清理现在默认启用。

[#15705](https://github.com/apache/druid/pull/15705)

#### 为 Hadoop 作业更改 `useMaxMemoryEstimates` {#changed-usemaxmemoryestimates-for-hadoop-jobs}

Hadoop 作业的 `useMaxMemoryEstimates` 参数的默认值现在为 `false`。

[#16280](https://github.com/apache/druid/pull/16280)

## 29.0.1 {#_29-0-1}

### 不兼容变更 {#incompatible-changes-5}

#### EXPLAIN 查询中 `targetDataSource` 的变更 {#changes-to-targetdatasource-in-explain-queries-1}

Druid 29.0.1 包含一项破坏性变更，它将 `targetDataSource` 的行为恢复为 28.0.0 及更早版本的状态，这与 Druid 29.0.0（仅限 29.0.0）不同。在 29.0.0 中，`targetDataSource` 返回一个包含数据源名称的 JSON 对象。在所有其他版本中，`targetDataSource` 返回一个包含数据源名称的字符串。

如果你从 29.0.0 以外的任何版本升级，行为没有变化。

如果你从 29.0.0 升级，则这是一项不兼容变更。

[#16004](https://github.com/apache/druid/pull/16004)

## 29.0.0 {#_29-0-0}

### 升级说明 {#upgrade-notes-9}

#### 为原生查询更改 `equals` 过滤器 {#changed-equals-filter-for-native-queries}

对于包含数组的混合类型 `auto` 列，[等值过滤器](https://druid.apache.org/docs/latest/querying/filters#equality-filter)现在必须按其呈现类型进行过滤。这意味着，如果任何行是数组（例如，段元数据和 `information_schema` 报告的类型为某种数组类型），那么原生查询也必须按某种数组类型进行过滤。

此变更会影响同时包含标量和数组的混合类型 `auto` 列。它不影响 SQL，因为 SQL 由于类型的呈现方式，本身就存在这一限制。

[#15503](https://github.com/apache/druid/pull/15503)

#### 控制台为 MSQ 查询自动设置 `arrayIngestMode` {#console-automatically-sets-arrayingestmode-for-msq-queries}

Druid 控制台现在会在数据加载流程中配置 `arrayIngestMode` 参数，并且其值会在 SQL 标签页中保持不变，除非手动更新。在 Druid 控制台中加载多值维度或数组时，请注意 `arrayIngestMode` 参数的值，以防止同一数据源的同一列中混用多值维度和数组。

[#15588](https://github.com/apache/druid/pull/15588)

#### 改进的并发追加与替换（实验性） {#improved-concurrent-append-and-replace-experimental}

你不再需要通过 `taskLockType` 任务上下文手动为并发追加与替换（实验性）确定任务锁类型。Druid 现在可以自动为你确定。你可以为单个任务和数据源使用上下文参数 `"useConcurrentLocks": true`，或者通过 `druid.indexer.task.default.context` 在集群级别启用并发追加与替换。

[#15684](https://github.com/apache/druid/pull/15684)

#### 启用空摄取查询 {#enabled-empty-ingest-queries}

MSQ 任务引擎现在默认允许空摄取查询。对于不生成任何输出行的查询，MSQ 任务引擎会将 `numTotalRows` 和 `totalSizeInBytes` 报告为零值，而不是 null。此前，产生空数据的摄取查询会因 `InsertCannotBeEmpty` MSQ 故障而失败。

若要恢复为原始行为，请将 MSQ 查询参数 `failOnEmptyInsert` 设置为 `true`。

[#15495](https://github.com/apache/druid/pull/15495) [#15674](https://github.com/apache/druid/pull/15674)

#### 开启 total laning 时默认启用查询请求排队 {#enabled-query-request-queuing-by-default-when-total-laning-is-turned-on}

当查询调度器线程数少于服务器 HTTP 线程数时，会开启 total laning。
这会为健康检查等非查询请求预留部分 HTTP 线程。
此前，total laning 会拒绝任何超出分道容量的查询请求。
现在，超出的请求将改为排队，排队超时时间等于 `MIN(Integer.MAX_VALUE, druid.server.http.maxQueryTimeout)`。

[#15440](https://github.com/apache/druid/pull/15440)

#### 更改空数组列或 null 数组列的存储方式 {#changed-how-empty-or-null-array-columns-are-stored}

使用自动列索引器摄取的、仅包含空数组或 null 数组的列，现在会存储为 `ARRAY\<LONG\>`，而不再是 `COMPLEX<json\>`。

[#15505](https://github.com/apache/druid/pull/15505)

#### 更改 Druid 分配周段的方式 {#changed-how-druid-allocates-weekly-segments}

当请求的粒度为月或更大，但无法分配段时，Druid 会退回到按天分区。除非明确指定，Druid 会跳过按周粒度的段进行数据分区，因为这些段与月末或更粗粒度的时间间隔不对齐。

此前，如果 Druid 无法按月分配段，它接下来会尝试按周分配。在新行为中，Druid 会跳过按周分区，直接按天分区。只有当追加任务中选择的分区方式为 WEEK 时，才能分配周段。

[#15589](https://github.com/apache/druid/pull/15589)

#### 移除 `auto` 搜索策略 {#removed-the-auto-search-strategy}

从原生 search 查询中移除了 `auto` 搜索策略。现在将 `searchStrategy` 设置为 `auto` 等同于 `useIndexes`。

[#15550](https://github.com/apache/druid/pull/15550)

## 28.0.0 {#_28-0-0}

### 升级说明 {#upgrade-notes-10}

#### 升级 Druid 段表 {#upgrade-druid-segments-table}

Druid 28.0.0 为 Druid 元数据表新增了一列，因此需要更新该表。

如果 `druid.metadata.storage.connector.createTables` 设置为 `true`，并且元数据存储用户具有 DDL 权限，则段表会在启动时自动更新，以包含新的 `used_status_last_updated` 列。升级无需额外操作。

如果不满足上述任一条件，则需要执行升级前的步骤。你必须在升级到 Druid 28.0.0 之前完成这些更新，否则 Coordinator 和 Overlord 进程将失败。

虽然你可以手动修改表以添加新的 `used_status_last_updated` 列，但 Druid 也提供了一个 [CLI 工具](https://druid.apache.org/docs/latest/operations/metadata-migration/#create-druid-tables)来完成此操作。

[#12599](https://github.com/apache/druid/pull/12599) [#14868](https://github.com/apache/druid/pull/14868)

在以下示例命令中：

- `lib` 是 Druid 的 lib 目录
- `extensions` 是 Druid 的扩展目录
- `base` 对应配置中 `druid.metadata.storage.tables.base` 的值，默认为 `druid`。
- `--connectURI` 参数对应 `druid.metadata.storage.connector.connectURI` 的值。
- `--user` 参数对应 `druid.metadata.storage.connector.user` 的值。
- `--password` 参数对应 `druid.metadata.storage.connector.password` 的值。
- `--action` 参数对应你正在执行的更新操作。在此例中为 `add-last-used-to-segments`

##### MySQL 升级步骤 {#upgrade-step-for-mysql}

```bash
cd ${DRUID_ROOT}
java -classpath "lib/*" -Dlog4j.configurationFile=conf/druid/cluster/_common/log4j2.xml -Ddruid.extensions.directory="extensions" -Ddruid.extensions.loadList=[\"mysql-metadata-storage\"] -Ddruid.metadata.storage.type=mysql org.apache.druid.cli.Main tools metadata-update --connectURI="<mysql-uri>" --user USER --password PASSWORD --base druid --action add-used-flag-last-updated-to-segments
```

##### PostgreSQL 升级步骤 {#upgrade-step-for-postgresql}

```bash
cd ${DRUID_ROOT}
java -classpath "lib/*" -Dlog4j.configurationFile=conf/druid/cluster/_common/log4j2.xml -Ddruid.extensions.directory="extensions" -Ddruid.extensions.loadList=[\"postgresql-metadata-storage\"] -Ddruid.metadata.storage.type=postgresql org.apache.druid.cli.Main tools metadata-update --connectURI="<postgresql-uri>" --user  USER --password PASSWORD --base druid --action add-used-flag-last-updated-to-segments
```

##### 手动升级步骤 {#manual-upgrade-step}

```SQL
ALTER TABLE druid_segments
ADD used_status_last_updated varchar(255);
```

#### SQL UNNEST 的推荐语法 {#recommended-syntax-for-sql-unnest}

SQL UNNEST 的推荐语法已经变化。对于大多数查询，我们推荐使用 CROSS JOIN 代替逗号，以避免优先级问题。例如，应使用：

```sql
SELECT column_alias_name1 FROM datasource CROSS JOIN UNNEST(source_expression1) AS table_alias_name1(column_alias_name1) CROSS JOIN UNNEST(source_expression2) AS table_alias_name2(column_alias_name2), ...
```

不要使用：

```sql
SELECT column_alias_name FROM datasource, UNNEST(source_expression1) AS table_alias_name1(column_alias_name1), UNNEST(source_expression2) AS table_alias_name2(column_alias_name2), ...
```

#### 动态参数 {#dynamic-parameters}

Apache Calcite 版本已从 1.21 升级到 1.35。作为 Calcite 升级的一部分，动态参数的类型推断行为已发生变化。为避免任何类型干扰问题，请在 SQL 查询中显式地将所有动态参数 `CAST` 为特定数据类型。例如，应使用：

```sql
SELECT (1 * CAST (? as DOUBLE))/2 as tmp
```

不要使用：

```sql
SELECT (1 * ?)/2 as tmp
```

#### 嵌套列格式 {#nested-column-format}

使用 Druid 28.0.0 创建的 `json` 类型列与 26.0.0 之前的 Druid 版本不向后兼容。如果你从 Druid 26.0.0 之前的版本升级并使用了 `json` 列，请先升级到 Druid 26.0.0，再升级到 Druid 28.0.0。此外，若要降级到 26.0.0 之前的版本，在 Druid 28.0.0 中创建的任何新段，都应在进一步降级之前使用 Druid 26.0.0 或 27.0.0 重新摄取。

从之前的版本升级时，你可以继续以向后兼容的格式（版本 4）写入嵌套列。

在经典批量摄取作业中，请在 `dimensionsSpec` 属性的 `dimensions` 列表中包含 `formatVersion`。例如：

```json
      "dimensionsSpec": {
        "dimensions": [
          "product",
          "department",
          {
            "type": "json",
            "name": "shipTo",
            "formatVersion": 4
          }
        ]
      },
```

若要设置默认的嵌套列版本，请在通用运行时属性中设置所需的格式版本。例如：

```java
druid.indexing.formats.nestedColumnFormatVersion=4
```

#### SQL 兼容性 {#sql-compatibility}

从 Druid 28.0.0 开始，Druid 处理 null 和布尔值的默认方式已经改变。

对于 null，Druid 现在会区分空字符串与没有数据的记录，也会区分空数值记录与 `0`。
你可以通过将 `druid.generic.useDefaultValueForNull` 设置为 `true` 来恢复之前的行为。

此设置同时影响存储和查询，必须在所有 Druid 服务类型上设置，才能在摄取时和查询时均生效。将该设置改回旧值即可恢复之前的行为，无需重新摄取。

对于布尔值，Druid 现在严格使用 `1`（true）或 `0`（false）。此前，true 和 false 既可以表示为 `true` 和 `false`，也可以分别表示为 `1` 和 `0`。此外，Druid 现在对诸如 `True && NULL` 之类的布尔比较返回 null 值。

你可以通过将 `druid.expressions.useStrictBooleans` 设置为 `false` 来恢复之前的行为。
此设置同时影响存储和查询，必须在所有 Druid 服务类型上设置，才能在摄取时和查询时均生效。将该设置改回旧值即可恢复之前的行为，无需重新摄取。

下表列举了一些示例场景及变更的影响。

<details>
<summary>显示该表</summary>

| 查询| Druid 27.0.0 及更早版本| Druid 28.0.0 及更高版本|
|------|------------------------|----------------------|
| 查询空字符串| 空字符串（`''`）或 null| 空字符串（`''`）|
| 查询 null 字符串| null 或空| null|
| COUNT(*)| 所有行，包括 null| 所有行，包括 null|
| COUNT(column)| 所有行，不包括空字符串| 所有行，包括空字符串，但不包括 null|
| 表达式 100 && 11| 11| 1|
| 表达式 100 &#124;&#124; 11| 100| 1|
| 为 null 的 FLOAT/DOUBLE 列| 0.0| Null|
| 为 null 的 LONG 列| 0| Null|
| 为 null 的 `__time` 列| 0，即 1970-01-01 00:00:00 UTC| 1970-01-01 00:00:00 UTC|
| 为 null 的 MVD 列| `''`| Null|
| ARRAY| Null| Null|
| COMPLEX| none| Null|
</details>

在升级到 Druid 28.0.0 之前，请按照以下各节的说明更新你的查询，以适应变更后的行为。

##### NULL 过滤器 {#null-filters}

如果你的查询在过滤条件中使用 NULL 来同时匹配 null 和空字符串，则应为空字符串添加一个显式的过滤子句。例如，将 `s IS NULL` 更新为 `s IS NULL OR s = ''`。

##### COUNT 函数 {#count-functions}

`COUNT(column)` 现在会统计空字符串。如果你希望继续在计数中排除空字符串，请将 `COUNT(column)` 替换为 `COUNT(column) FILTER(WHERE column <> '')`。

##### GroupBy 查询 {#groupby-queries}

对于包含 null 值的列进行的 GroupBy 查询，现在可能会出现额外的条目，因为 null 可以与空字符串同时存在。

#### 降级前停止从多个 Kafka 主题摄取的监督器 {#stop-supervisors-that-ingest-from-multiple-kafka-topics-before-downgrading}

如果你在 Druid 28.0.0 或更高版本中添加了从多个 Kafka 主题摄取的监督器，请在降级到 Druid 28.0.0 之前的版本之前停止这些监督器，因为这些监督器在 28.0.0 之前的版本中会失败。

#### `lenientAggregatorMerge` 已弃用 {#lenientaggregatormerge-deprecated}

段元数据查询中的 `lenientAggregatorMerge` 属性已被弃用，并将在未来的版本中移除。请改用 `aggregatorMergeStrategy`。除了 `lenientAggregatorMerge` 中的 `strict` 和 `lenient` 策略外，`aggregatorMergeStrategy` 还支持 `latest` 和 `earliest` 策略。

[#14560](https://github.com/apache/druid/pull/14560)
[#14598](https://github.com/apache/druid/pull/14598)

#### Broker 并行合并配置选项 {#broker-parallel-merge-config-options}

`druid.processing.merge.pool.*` 和 `druid.processing.merge.task.*` 的路径已被扁平化，统一使用 `druid.processing.merge.*`。这些配置的旧路径现已被弃用，并将在未来的版本中移除。请将你的设置迁移到新路径，因为旧路径将来会被忽略。

[#14695](https://github.com/apache/druid/pull/14695)

#### ARRAY 类型列的摄取选项 {#ingestion-options-for-array-typed-columns}

从 Druid 28.0.0 开始，当你将查询上下文参数 `arrayIngestMode` 设置为 `array` 时，MSQ 任务引擎可以检测数组，并将其摄取为 ARRAY 类型列。
`arrayIngestMode` 上下文参数控制 ARRAY 类型的值在 Druid 段中的存储方式。

当你将 `arrayIngestMode` 设置为 `array`（推荐，以符合 SQL 标准）时，MSQ 任务引擎会将所有 ARRAY 类型的值存储在 [ARRAY 类型列](https://druid.apache.org/docs/latest/querying/arrays)中，并支持存储 VARCHAR 和数值类型的数组。

为了向后兼容，`arrayIngestMode` 默认为 `mvd`。当 `"arrayIngestMode":"mvd"` 时，Druid 只支持 VARCHAR 类型的数组，并将其存储为[多值字符串列](https://druid.apache.org/docs/latest/querying/multi-value-dimensions)。

当你将 `arrayIngestMode` 设置为 `none` 时，Druid 在尝试存储任何类型的数组时都会抛出异常。

有关如何使用基于 SQL 的摄取来摄取 `ARRAY` 类型列的更多信息，请参阅 [SQL 数据类型](https://druid.apache.org/docs/latest/querying/sql-data-types#arrays)和[数组列](https://druid.apache.org/docs/latest/querying/arrays)。

### 不兼容变更 {#incompatible-changes-6}

#### 移除 Hadoop 2 {#removed-hadoop-2}

已移除对 Hadoop 2 的支持。如果你目前使用 Hadoop 2.x 进行摄取，请迁移到基于 SQL 的摄取或基于 JSON 的批量摄取。如果无法迁移到 Druid 的内置摄取方式，则必须在升级到 Druid 28.0.0 之前将你的 Hadoop 基础设施升级到 3.x 或更高版本。

[#14763](https://github.com/apache/druid/pull/14763)

#### 移除 GroupBy v1 {#removed-groupby-v1}

GroupBy v1 引擎已被移除。请改用 GroupBy v2 引擎，它已作为默认 GroupBy 引擎使用了好几个版本。
这不应对你的查询产生影响。

此外，`AggregatorFactory.getRequiredColumns` 已被弃用，并将在未来的版本中移除。如果你有实现了 `AggregatorFactory` 的扩展，则应从你的实现中移除该方法。

[#14866](https://github.com/apache/druid/pull/14866)

#### 移除 Coordinator 动态配置 {#removed-coordinator-dynamic-configs}

`decommissioningMaxPercentOfMaxSegmentsToMove` 配置已被移除。该配置的用途现已由智能段加载处理，智能段加载默认开启。

[#14923](https://github.com/apache/druid/pull/14923)

#### 移除 `cachingCost` 策略 {#removed-cachingcost-strategy}

用于段加载的 `cachingCost` 策略已被移除。请改用 `cost`，它与 `cachingCost` 具有相同的优势。

如果你设置了 `cachingCost`，系统会忽略该设置，并自动使用 `cost`。

[#14798](https://github.com/apache/druid/pull/14798)

#### 移除 `InsertCannotOrderByDescending` {#removed-insertcannotorderbydescending}

已弃用的 MSQ 故障 `InsertCannotOrderByDescending` 已被移除。

[#14588](https://github.com/apache/druid/pull/14588)

#### 移除 Handoff API 的向后兼容代码 {#removed-the-backward-compatibility-code-for-the-handoff-api}

`CoordinatorBasedSegmentHandoffNotifier` 中 Handoff API 的向后兼容代码已被移除。如果你要从 0.14.0 之前的 Druid 版本升级，请先升级到较新的 Druid 版本，然后再升级到 Druid 28.0.0。

[#14652](https://github.com/apache/druid/pull/14652)

## 27.0.0 {#_27-0-0}

### 升级说明 {#upgrade-notes-11}

#### 基于 SQL 的摄取的 worker 输入字节数 {#worker-input-bytes-for-sql-based-ingestion}

基于 SQL 的摄取中，每个 worker 的最大输入字节数现在为 512 MiB（此前为 10 GiB）。

[#14307](https://github.com/apache/druid/pull/14307)

#### Kafka 的参数执行变更 {#parameter-execution-changes-for-kafka}

使用 Kafka 的内置 `FileConfigProvider` 时，插值现在会被 JsonConfigurator 拦截，而不再传递给 Kafka 提供程序。这会破坏现有部署。

有关更多信息，请参阅 [KIP-297](https://cwiki.apache.org/confluence/display/KAFKA/KIP-297%3A+Externalizing+Secrets+for+Connect+Configurations)。

[#13023](https://github.com/apache/druid/pull/13023)

#### 已弃用 Hadoop 2 {#hadoop-2-deprecated}

Druid 所使用的许多重要依赖库已不再支持 Hadoop 2。为了让 Druid 保持更新，并能够缓解安全漏洞，社区决定从本版本起弃用对 Hadoop 2.x 版本的支持。从 Druid 28.x 开始，Hadoop 3.x 将是唯一支持的 Hadoop 版本。

如果你目前使用 Hadoop 2.x 进行摄取，请考虑迁移到基于 SQL 的摄取或原生摄取。如果无法迁移到 Druid 摄取，请计划在升级到下一个 Druid 版本之前升级你的 Hadoop 基础设施。

#### 已弃用 GroupBy v1 {#groupby-v1-deprecated}

使用 v1 旧版引擎的 GroupBy 查询已被弃用，并将在未来的版本中移除。请改用 v2。注意，v2 已是默认的 GroupBy 引擎。

有关更多信息，请参阅 [GroupBy 查询](https://druid.apache.org/docs/latest/querying/groupbyquery.html)。

#### 已弃用基于推送的实时摄取 {#push-based-real-time-ingestion-deprecated}

对基于推送的实时摄取的支持已被弃用，并将在未来的版本中移除。

#### 已弃用 `cachingCost` 段均衡策略 {#cachingcost-segment-balancing-strategy-deprecated}

`cachingCost` 策略已被弃用，并将在未来的版本中移除。请改用其他段均衡策略，例如 `cost`。

#### 段加载配置变更 {#segment-loading-config-changes}

以下与段相关的配置现已被弃用，并将在未来的版本中移除：

* `maxSegmentsInNodeLoadingQueue`
* `maxSegmentsToMove`
* `replicationThrottleLimit`
* `useRoundRobinSegmentAssignment`
* `replicantLifetime`
* `maxNonPrimaryReplicantsToLoad`
* `decommissioningMaxPercentOfMaxSegmentsToMove`

请改用 `smartSegmentLoading` 模式，它会自动计算这些变量的值。

此外，以下 Coordinator 动态配置的默认值已发生变化：

* `maxsegmentsInNodeLoadingQueue`：500，此前为 100
* `maxSegmentsToMove`：100，此前为 5
* `replicationThrottleLimit`：500，此前为 10

这些新的默认值可以提升大多数用例的性能。

[#13197](https://github.com/apache/druid/pull/13197)
[#14269](https://github.com/apache/druid/pull/14269)

#### 已弃用 `SysMonitor` 支持 {#sysmonitor-support-deprecated}

请切换到 `OshiSysMonitor`，因为 `SysMonitor` 现已被弃用，并将在未来的版本中移除。

### 不兼容变更 {#incompatible-changes-7}

#### 移除维度查找缓存的最大字节数配置 {#removed-property-for-setting-max-bytes-for-dimension-lookup-cache}

`druid.processing.columnCache.sizeBytes` 已被移除，因为经过多次内部变更后，它的作用已非常有限。保留该配置没有害处，但它不起任何作用。

[#14500](https://github.com/apache/druid/pull/14500)

#### 移除 Coordinator 动态配置 {#removed-coordinator-dynamic-configs-1}

以下 Coordinator 动态配置已被移除：

* `emitBalancingStats`：均衡过程中遇到错误的统计信息将始终发出。其他调试统计信息将不再发出，但可以通过设置相应的 `debugDimensions` 进行记录。
* `useBatchedSegmentSampler` 和 `percentOfSegmentsToConsiderPerMove`：批量段采样现已成为标准方式，并将始终开启。

请改用新的[智能段加载](https://druid.apache.org/docs/latest/configuration/#smart-segment-loading)模式。

[#14524](https://github.com/apache/druid/pull/14524)

## 26.0.0 {#_26-0-0}

### 升级说明 {#upgrade-notes-12}

#### 实时任务 {#real-time-tasks}

通过降低实时摄取的默认 maxRowsInMemory，优化了查询性能，但这可能会降低整体摄取吞吐量。

[#13939](https://github.com/apache/druid/pull/13939)

### 不兼容变更 {#incompatible-changes-8}

#### 移除 Firehose 摄取 {#firehose-ingestion-removed}

旧版 Druid 流式格式所使用的 firehose/parser 规范已被移除。Firehose 摄取在 0.17 版本中已被弃用，对该摄取方式的支持已在 24.0.0 版本中移除。

[#12852](https://github.com/apache/druid/pull/12852)

#### 信息模式现在使用数值列类型 {#information-schema-now-uses-numeric-column-types}

Druid 系统表（`INFORMATION_SCHEMA`）现在对列使用 SQL 类型，而不再使用 Druid 类型。此变更使 `INFORMATION_SCHEMA` 表的行为更接近标准 SQL。如果你依赖以下任一特性，可能需要在以下场景中更新查询，以避免意外结果：

* 数值字段被当作字符串处理。
* 列编号从 0 开始。现在列编号从 1 开始。

[#13777](https://github.com/apache/druid/pull/13777)

#### `frontCoded` 段格式变更 {#frontcoded-segment-format-change}

`indexSpec` 上 `stringEncodingStrategy` 的 `frontCoded` 类型使用了新的段格式版本，通常读取速度更快，段大小也更小。此改进与 Druid 25.0.0 不向后兼容。

## 25.0.0 {#_25-0-0}

### 升级说明 {#upgrade-notes-13}

#### 默认基于 HTTP 的段发现和任务管理 {#default-http-based-segment-discovery-and-task-management}

默认的段发现方式现在使用 HTTP，而不再使用 ZooKeeper。

此次更新改变了以下属性的默认值：

|属性|新默认值|此前的默认值|
|--------|-----------|----------------|
|`druid.serverview.type` 用于段管理|http|batch|
|`druid.coordinator.loadqueuepeon.type` 用于段管理|http| curator|
|`druid.indexer.runner.type` 用于 Overlord|httpRemote|local|

若要改用 ZooKeeper 而非 HTTP，请将这些属性的值改回之前的默认值。基于 ZooKeeper 的实现已被弃用，并将在后续版本中移除。

[#13092](https://github.com/apache/druid/pull/13092)

#### 最终化 HLL 和分位数 sketch 聚合 {#finalizing-hll-and-quantiles-sketch-aggregates}

HLL 和分位数 sketch 的聚合函数在最终化时，会根据它们在原生查询计划中所处的位置，返回 sketch 或数值。

在以下两种情况下，Druid 不再对聚合器进行最终化：

* 聚合器出现在查询的外层
* 聚合器用作表达式或 finalizing-field-access 后聚合器的输入

此变更使 HLL 和分位数 sketch 的行为与 theta sketch 保持一致。

若要恢复旧行为，可以在查询上下文中设置 `sqlFinalizeOuterSketches=true`。

[#13247](https://github.com/apache/druid/pull/13247)

#### Kill 任务仅在指定时才将段标记为未使用 {#kill-tasks-mark-segments-as-unused-only-if-specified}

提交 kill 任务时，只有明确指定，Druid 才会将底层段标记为未使用。更多信息请参阅 [API 参考](https://druid.apache.org/docs/latest/api-reference/data-management-api)。

[#13104](https://github.com/apache/druid/pull/13104)

### 不兼容变更 {#incompatible-changes-9}

#### 将 curator 升级到 5.3.0 {#upgrade-curator-to-5-3-0}

Apache Curator 已升级到最新版本 5.3.0。该版本不再支持 ZooKeeper 3.4，但 Druid 已在 0.22 中正式停止支持该版本。在 5.3.0 中，Curator 已移除对 Exhibitor 的支持，因此所有相关配置和测试均已移除。

[#12939](https://github.com/apache/druid/pull/12939)

#### 修复 Parquet 列表转换 {#fixed-parquet-list-conversion}

Parquet 读取器对结构化对象列表的行为已更改，以与其他 Parquet 逻辑列表转换保持一致。现在数据会直接获取，更贴近其预期结构。

[#13294](https://github.com/apache/druid/pull/13294)

## 24.0.0 {#_24-0-0}

### 升级说明 {#upgrade-notes-14}

#### 多阶段查询引擎的权限 {#permissions-for-multi-stage-query-engine}

要使用多阶段查询任务引擎读取外部数据，你必须对 EXTERNAL 资源类型具有 READ 权限。没有正确权限的用户在运行包含 EXTERN 的 SQL 查询时，会遇到 403 错误。

分配权限的方式取决于你使用的授权器。例如，对于 Druid 中的[基础安全](https://github.com/apache/druid/blob/druid-24.0.0/docs/operations/security-user-auth.md)，可通过向[角色 API](https://github.com/apache/druid/blob/druid-24.0.0/docs/development/extensions-core/druid-basic-security.md#permissions) 发送 POST 请求来添加 EXTERNAL READ 权限。

示例为使用名为 MyBasicMetadataAuthorizer 的基础授权器、拥有 admin 角色的用户添加权限。将授予以下权限：

* DATASOURCE READ
* DATASOURCE WRITE
* CONFIG READ
* CONFIG WRITE
* STATE READ
* STATE WRITE
* EXTERNAL READ

```
curl --location --request POST 'http://localhost:8081/druid-ext/basic-security/authorization/db/MyBasicMetadataAuthorizer/roles/admin/permissions' \
--header 'Content-Type: application/json' \
--data-raw '[
{
  "resource": {
    "name": ".*",
    "type": "DATASOURCE"
  },
  "action": "READ"
},
{
  "resource": {
    "name": ".*",
    "type": "DATASOURCE"
  },
  "action": "WRITE"
},
{
  "resource": {
    "name": ".*",
    "type": "CONFIG"
  },
  "action": "READ"
},
{
  "resource": {
    "name": ".*",
    "type": "CONFIG"
  },
  "action": "WRITE"
},
{
  "resource": {
    "name": ".*",
    "type": "STATE"
  },
  "action": "READ"
},
{
  "resource": {
    "name": ".*",
    "type": "STATE"
  },
  "action": "WRITE"
},
{
  "resource": {
    "name": "EXTERNAL",
    "type": "EXTERNAL"
  },
  "action": "READ"
}
]'
```

#### 未使用段的行为 {#behavior-for-unused-segments}

Druid 会自动保留所有被标记为未使用的段。此前，Druid 会在保留期过后，永久删除元数据存储和深度存储中的未使用段。此行为已从 0.23.0 中撤回。

[#12693](https://github.com/apache/druid/pull/12693)

#### `druid.processing.fifo` 的默认值 {#default-for-druid-processing-fifo}

`druid.processing.fifo` 的默认值现为 true。这意味着相同优先级的任务将以先进先出（FIFO）的方式处理。对于大多数用例，此变更可以提升高负载集群的性能。

[#12571](https://github.com/apache/druid/pull/12571)

#### JDBC 语句关闭的更新 {#update-to-jdbc-statement-closure}

在之前的版本中，Druid 会在 ResultSet 关闭时自动关闭 JDBC Statement。Druid 会在遇到 EOF 时关闭 ResultSet，并在出现任何异常时关闭 Statement。然而，这种行为并不符合标准。
在本版本中，Druid 的 JDBC 驱动更严格地遵循 JDBC 标准：
ResultSet 在遇到 EOF 时自动关闭，但不会关闭 Statement 或 PreparedStatement。你的代码必须关闭这些语句，例如可以使用 try-with-resources 块。
PreparedStatement 现在可以使用不同参数多次执行。（此前并非如此，因为关闭 ResultSet 会同时关闭 PreparedStatement。）
如果对 Statement 或 PreparedStatement 的任何调用出错，客户端代码仍必须显式关闭该语句。根据 JDBC 标准，语句在出错时不会自动关闭。这使你能够在关闭失败的语句之前获取相关信息。
如果你的代码依赖旧的行为，你可能需要修改代码，添加必要的关闭语句。

[#12709](https://github.com/apache/druid/pull/12709)

## 0.23.0 {#_0-23-0}

### 升级说明 {#upgrade-notes-15}

#### 段的自动 kill {#auto-killing-of-segments}

在 0.23.0 中，段的自动 kill 现已默认启用 [(#12187)](https://github.com/apache/druid/pull/12187)。新的默认值会 kill 所有早于 90 天的未使用段。如果用户在升级后不希望出现此行为，应明确禁用它。这是一项有风险的变更，因为根据时间间隔的不同，段在被标记为未使用后会立即被 kill。该行为将在下一个 Druid 版本中撤回或修改。详情请参阅 [(#12693)](https://github.com/apache/druid/pull/12693)。

#### 其他变更 {#other-changes}

# 其他变更

- 摄取 Kinesis 需要对流具有 `listShards` API 访问权限。
- Kafka 客户端库已升级到 3.0.0 [(#11735)](https://github.com/apache/druid/pull/11735)
- Coordinator 动态配置 `percentOfSegmentsToConsiderPerMove` 已被弃用，并将在未来的 Druid 版本中移除。它正在被 [(#11257)](https://github.com/apache/druid/pull/11257) 中引入的新段选择策略所取代。该新策略目前默认关闭，但如果你将 Coordinator 动态配置 `useBatchedSegmentSampler` 设置为 true，则可以开启它。这样设置后，将禁用已弃用的 `percentOfSegmentsToConsiderPerMove`。在未来的版本中，`useBatchedSegmentSampler` 将永久为 true。 [(#11960)](https://github.com/apache/druid/pull/11960)

## 0.22.0 {#_0-22-0}

### 升级说明 {#upgrade-notes-16}

#### 停止支持 Apache ZooKeeper 3.4 {#dropped-support-for-apache-zookeeper-3-4}

继 0.21 正式弃用对 ZooKeeper 3.4 的支持之后（[ZooKeeper 3.4 已停止维护一段时间](https://lists.apache.org/thread/xckr6nnsg9rxchkbvltkvt7hr2d0mhbo)），0.22.0 中已移除对 ZooKeeper 3.4 的支持。在将 Druid 集群升级到 0.22.0 之前，请务必先升级你的 ZooKeeper 集群。

[#10780](https://github.com/apache/druid/issues/10780)
[#11073](https://github.com/apache/druid/pull/11073)

#### 原生批量摄取段分配修复 {#native-batch-ingestion-segment-allocation-fix}

Druid 0.22.0 包含了原生批量索引中的一个重要缺陷修复：子任务的临时失败可能导致结果段中出现不连续的分区，而由于检查“完整”集合的逻辑，这些段将永远无法被查询。该问题已在最新版本的 Druid 中解决，但需要更改批量任务用于分配段的协议，而此变更可能在滚动降级时引发问题，如果你决定从 Druid 0.22.0 回滚到更早版本。

为避免滚动降级期间任务失败，请在 Overlord 运行时属性中设置：

```
druid.indexer.task.default.context={ "useLineageBasedSegmentAllocation" : false }
```

并等待所有将 `useLineageBasedSegmentAllocation` 设为 true 的任务完成后，再开始降级。在这些任务全部完成后，降级应不会再有问题，并且可以从 Overlord 配置中移除该设置（建议这样做，因为如果你运行 Druid 0.22.0 或更高版本，你会希望启用此设置）。

[#11189](https://github.com/apache/druid/pull/11189)

#### SQL timeseries 不再跳过 all 粒度下的空桶 {#sql-timeseries-no-longer-skip-empty-buckets-with-all-granularity}

在 Druid 0.22 之前，使用单一通用分组键（例如仅包含聚合器）的 SQL GROUP BY 查询（如 `SELECT COUNT(*), SUM(x) FROM y WHERE z = 'someval'`）会返回空结果集，而不是此查询在没有匹配结果时可能期望的 `[0, null]`。这是因为该查询底层会被规划为 'ALL' 粒度的 timeseries 查询，并且在查询上下文中将 skipEmptyBuckets 设置为 true。后一选项导致此类查询的结果不返回任何数据，因为没有可供聚合的带值桶，它们被跳过，从而产生了空结果集，而非 'nil' 结果集。此行为已改为与其他 SQL 实现保持一致，但可以通过在查询上下文中显式设置 `skipEmptyBuckets` 来获得之前的行为。

[#11188](https://github.com/apache/druid/pull/11188)

#### Druid 重新摄取的不兼容变更 {#druid-reingestion-incompatible-changes}

使用 'Druid' 输入源重新摄取段数据的批量任务将不再接受其任务规范中的 'dimensions' 和 'metrics' 部分，而是会在内部使用新的列过滤器，来指定应保留原始段中的哪些列。此外，timestampSpec 不再被忽略，允许修改或用其他列替换 __time 列。这些变更还修复了一个缺陷：转换后的列会被忽略，并且在新段上不可用。

[#10267](https://github.com/apache/druid/pull/10267)

#### Druid web-console 不再支持 IE11 和其他旧版浏览器 {#druid-web-console-no-longer-supports-ie11-and-other-older-browsers}

某些功能可能仍可正常工作，但官方已不再支持，以便 web-console 能够使用较新的 JavaScript 特性进行开发。

[#11357](https://github.com/apache/druid/pull/11357)

#### 更改默认最大段加载队列大小 {#changed-default-maximum-segment-loading-queue-size}

Druid Coordinator 的动态配置 `maxSegmentsInNodeLoadingQueue` 已从无限制（`0`）更改为 `100`。这使得 Coordinator 在集群动荡期间（例如滚动升级期间）的行为更加平稳，但也会将每个 Coordinator 周期内每台服务器加载的段总数限制为 100，这可能会减慢从深度存储启动并加载完全停止的集群的速度。

[#11540](https://github.com/apache/druid/pull/11540)

## 0.21.0 {#_0-21-0}

#### 改进查询错误的 HTTP 状态码 {#improved-http-status-codes-for-query-errors}

在此版本之前，Druid 对大多数查询错误都返回 "internal error (500)"。现在，Druid 会根据错误原因返回不同的错误码。下表列出了已更改的错误及其对应的错误码：

| 异常 | 描述| 旧错误码 | 新错误码 |
|-----|-|--|-----|
| Calcite 的 SqlParseException 和 ValidationException | 查询规划失败 | 500 | 400 |
| QueryTimeoutException | 查询执行未在超时时间内完成 | 500 | 504 |
| ResourceLimitExceededException | 查询请求的资源超过了配置的阈值 | 500 | 400 |
| InsufficientResourceException | 查询提交时因可用合并缓冲区不足而无法调度 | 500 | 429，并合并为 QueryCapacityExceededException |
| QueryUnsupportedException | 不支持的功能 | 400 | 501 |

[#10464](https://github.com/apache/druid/pull/10464)
[#10746](https://github.com/apache/druid/pull/10746)

####  查询中断指标 {#query-interrupted-metric}
`query/interrupted/count` 不再统计超时的查询。这些查询由 `query/timeout/count` 统计。

#### 查询指标中的 context 维度 {#context-dimension-in-query-metrics}

`context` 现在是为所有查询指标默认发出的维度。`context` 是一个 JSON 格式的字符串，包含与所发出指标相关的查询的查询上下文。新增此前不存在的维度，会改变 Druid 发出的部分指标。你应该规划如何在指标流水线中处理这一新的 `context` 维度。由于该维度是 JSON 格式的字符串，常见做法是解析该维度，将其扁平化，或提取所需的部分，并丢弃完整的 JSON 字符串。

[#10578](https://github.com/apache/druid/pull/10578)

#### 已弃用对 Apache ZooKeeper 3.4 的支持 {#deprecated-support-for-apache-zookeeper-3-4}

由于 [ZooKeeper 3.4 已停止维护一段时间](https://mail-archives.apache.org/mod_mbox/zookeeper-user/202004.mbox/%3C41A7EC67-D8F4-4C3A-B2DB-C2741C2EECA3%40apache.org%3E)，对 ZooKeeper 3.4 的支持在 0.21.0 中被弃用，并将在不久的将来移除。

[#10780](https://github.com/apache/druid/issues/10780)

#### sys.segments 表统一的序列化格式和列命名约定 {#consistent-serialization-format-and-column-naming-convention-for-the-sys-segments-table}

`sys.segments` 表中的所有列现在都以 JSON 格式序列化，以便与其他系统表保持一致。列名现在使用相同的“蛇形命名法”（snake case）约定。

[#10481](https://github.com/apache/druid/pull/10481)
