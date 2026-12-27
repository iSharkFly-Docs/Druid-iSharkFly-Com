---
title: "发行说明"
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

# 发行说明

<!--Replace 39.0.0 with the correct Druid version.-->

Apache Druid \{\{DRUIDVERSION}} 包含超过 $NUMBER_FEATURES 项新功能、缺陷修复、性能增强、文档改进以及额外的测试覆盖，由 $NUMBER_OF_CONTRIBUTORS 位贡献者完成。

<!--
Replace {{MILESTONE}} with the correct milestone number. For example: https://github.com/apache/druid/issues?q=is%3Aclosed+milestone%3A28.0+sort%3Aupdated-desc+
-->

有关更多详细信息（包括缺陷修复），请参阅[完整变更列表](https://github.com/apache/druid/issues?q=is%3Aclosed+milestone%3A{{MILESTONE}}+sort%3Aupdated-desc+)。

在升级到 Druid \{\{DRUIDVERSION}} 之前，请先查看[升级说明](#upgrade-notes)和[不兼容变更](#incompatible-changes)。
如果你要跨多个版本升级，请参阅[升级说明](upgrade-notes.md)页面，其中列出了最近几个 Druid 版本的升级说明。

<!-- 
This file is a collaborative work in process. Adding a release note to this file doesn't guarantee its presence in the next release until the release branch is cut and the release notes are finalized.

This file contains the following sections:
- Important features, changes, and deprecations
- Functional area and related changes
- Upgrade notes and incompatible changes

Please add your release note to the appropriate section and include the following:
- Detailed title
- Summary of the changes (a couple of sentences) aimed at Druid users
- Link to the associated PR

If your release note contains images, put the images in the release-info/assets folder.

For tips about how to write a good release note, see [Release notes](https://github.com/apache/druid/blob/master/CONTRIBUTING.md#release-notes).
-->

## 重要功能、变更和弃用 {#important-features-changes-and-deprecations}

本节包含有关新功能和现有功能的重要信息。

### Java {#java}

已停止支持 Java 21。你必须升级到 Java 25。

### 目录的 DDL 语句（实验性） {#ddl-statements-for-the-catalog-experimental}

Druid 现在支持使用 CREATE 和 ALTER 语句管理目录中的元数据。你可以使用它们来声明表的列、时间分区、聚簇、聚合投影和物理布局，而无需在每个摄取规范中单独设置这些内容。

此功能默认关闭。要启用它，请将 `druid.sql.planner.enableCatalogDdl` 设置为 `true`。

更多信息请参阅[目录](../development/extensions-core/catalog.md)。

[#19830](https://github.com/apache/druid/pull/19830) [#20377](https://github.com/apache/druid/pull/20377) [#20452](https://github.com/apache/druid/pull/20452) [#19770](https://github.com/apache/druid/pull/19770) [#19711](https://github.com/apache/druid/pull/19711)

### 基于 Kafka 消息头的过滤 {#kafka-header-based-filtering}

Kafka 监督器现在可以根据记录的消息头过滤记录。当你只需要某个主题中的部分记录时，这可以减少摄取的 CPU 和内存占用。

要使用该过滤器，请在监督器的 `ioConfig` 中添加 `headerBasedFilterConfig`。使用 `in` 过滤器，其中 `dimension` 为消息头名称，`values` 列出要摄取的消息头值。消息头值不在列表中的记录会被丢弃，但偏移量仍会前进。

过滤采用宽松策略：如果记录没有该消息头、消息头值为 null、为空或无法解码，或者求值失败，则仍会摄取该记录。

新的 `ingest/events/filtered` 指标用于报告被消息头过滤丢弃的记录数量。

[#18525](https://github.com/apache/druid/pull/18525)

### 类型化查询上下文参数 {#typed-query-context-parameters}

[查询上下文参考](../querying/query-context-reference.md)和[Scan 查询](../querying/scan-query.md)中列出的常用查询上下文参数，现在均为类型化的 `QueryContextParameter` 描述符。以下变更适用于查询上下文的处理：

* 整数和长整型参数会拒绝非精确整数的值，而不是将其截断或回绕。例如 `1.5`，以及超出范围的值。像 5.0 或 "5.0" 这样的整数值仍会被接受。无效值现在会报错，错误信息为："Query context parameter [x] should be ...."
* 查询上下文中的 null，或 SET x = NULL，不再清除通过 `druid.query.default.context` 或 Broker 动态配置设置的默认值。默认值的应用方式与未设置该键时相同。此前，null 会传给读取方，读取方会使用内置默认值。若要覆盖已配置的默认值，请显式设置一个值。
* `maxSubqueryBytes` 现在是类型化的字符串参数，与子查询保护机制一样，它可以接受 auto、disabled 或非负的字节数。无效值（例如 `SET maxSubqueryBytes = TRUE`）现在会在验证阶段失败，而 `1e9` 之类的数字现在可以被接受。

[#20555](https://github.com/apache/druid/pull/20555/)

### Druid JDBC 驱动 {#druid-jdbc-driver}

Druid 现在提供了自己的 JDBC 驱动，它使用 `/druid/v2/sql/` 端点。我们建议你从 Avatica 驱动切换到此驱动。新驱动提供以下优势：驱动端的连接管理（不需要粘性负载均衡）、流式结果、对 SET 语句的支持，以及对非原生 SQL 引擎的支持。

[#19951](https://github.com/apache/druid/pull/19951)

### Netty 4.2 {#netty-4-2}

Druid 现在为其 HTTP 客户端使用 Netty 4.2。此前，Druid 使用的是 Netty 3。这在内存特性上有实质性变化：

- 直接内存：HTTP 客户端现在会占用一部分直接内存。如果运维人员的 `-XX:MaxDirectMemorySize` 预算接近上限，可能需要将其调大。
- 池化缓冲区：缓冲区现在是池化的，因此即使处于空闲状态，常驻内存也可能比 Netty 3 时更高。对于池化分配器来说，这是正常现象。

新增了用于控制 HTTP 客户端行为的配置：`druid.global.http.connectTimeout`、`druid.global.http.allocator`、`druid.broker.http.connectTimeout` 和 `druid.broker.http.allocator`。你也可以直接设置一些 Netty 配置。

[#19567](https://github.com/apache/druid/pull/19567)

### Coordinator 的服务质量（QoS）过滤 {#quality-of-service-filtering-for-coordinator}

你现在可以为 Coordinator 启用 QoS 过滤，以防止突发的大量慢速 API 请求耗尽线程池并阻塞健康检查。

使用 `druid.coordinator.server.maxConcurrentRequests` 配置此功能 `(默认值：max(1, max(serverHttpNumThreads - 4, serverHttpNumThreads * 0.8)))`。将此属性设置为 `0` 可将其关闭。

领导者状态端点不受并发上限限制，因此负载均衡器和监控程序不受影响。

[#19271](https://github.com/apache/druid/pull/19271)

## 功能领域及相关变更 {#functional-area-and-related-changes}

本节按功能领域分别列出了详细的发行说明。

### 摄取 {#ingestion}

- 为 `regex` 输入格式新增了对 RE2/J 正则表达式的支持 [#19514](https://github.com/apache/druid/pull/19514)
- 将 S3 客户端改为使用 AWS 推荐的标准重试策略。你可以使用 `druid.s3.retryMode` 和 `druid.s3.maxAttempts` 自定义重试策略 [#19892](https://github.com/apache/druid/pull/19892)
- Protobuf 摄取现在会保留未标记为 optional 的 `proto3` 字段的默认值。此前，值为 `0` 的 `int32` 字段（或值为 ""的字符串、值为 false 的 `bool`、取第一个值的 `enum`）会被摄取为 null。现在这些字段会按其实际值摄取。 [#20485](https://github.com/apache/druid/pull/20485)

#### 基于 SQL 的摄取 {#sql-based-ingestion}

- Worker 现在只将必要的 Worker 上下文传递给任务上下文，而不再传递整个 Worker 上下文。 [#20650](https://github.com/apache/druid/pull/20650)


#### 流式摄取 {#streaming-ingestion}

##### 从选定分区摄取 {#ingesting-from-selected-partitions}

Kafka 监督器现在接受 `ioConfig.partitionIds`，允许你只摄取某个主题中选定的分区。例如，你可以将其用于独立的诊断摄取。

[#20474](https://github.com/apache/druid/pull/20474)

##### 基于成本的自动扩缩容器改进 {#cost-based-autoscaler-improvements}

- 你现在可以为 Kafka 模拟基于成本的自动扩缩容器，以帮助确定在不同延迟量下的最优任务数。 [#19687](https://github.com/apache/druid/pull/19687)
- 你现在可以为基于成本的自动扩缩容器设置临界延迟阈值。当延迟达到阈值的 75% 时，自动扩缩容器会绕过扩容边界；当延迟达到 100% 时，自动扩缩容器会扩容至最大任务数。 [#19655](https://github.com/apache/druid/pull/19655)
- 你现在可以通过以下两种方式之一为监督器配置基于成本的自动扩缩容器的冷却时间：
     - **高灵敏度**：设置 `minScaleUpDelay / minScaleDownDelay < taskDuration`。例如，如果 `minScaleUpDelay = taskDuration / 2`，那么在两次任务滚动之间最多只会发生 1 次扩缩容事件
     - **低灵敏度**：设置 `minScaleUpDelay / minScaleDownDelay > taskDuration`。在这种情况下，冷却时间实际上被忽略，扩缩容只在任务滚动时发生。
     [#20706](https://github.com/apache/druid/pull/20706)
- 基于成本的自动扩缩容器现在使用任务指标的运行平均值而不是瞬时值来做决策。这会使扩缩容更平稳，但有时可能会以对任务生命周期末尾出现的指标趋势变化稍有延迟响应为代价。若要对变化趋势有更高的灵敏度，请将 `minScaleUpDelay` 和 `minScaleDownDelay` 设置为小于 `taskDuration`。

##### 其他流式摄取改进 {#other-streaming-ingestion-improvements}

- 修复了一个缺陷：Kafka 索引任务在尚未获得任何样本之前，会报告轮询空闲比率为 1.0（即完全空闲），这可能会使监督器自动扩缩容器计算的跨任务平均空闲比率出现偏差。 [#20783](https://github.com/apache/druid/pull/20783)

### 查询 {#querying}

#### 查询规划时间 {#query-planning-time}

你现在可以使用新的运行时属性 `druid.sql.planner.maxPlanningTimeMs` 限制 Broker 规划 SQL 查询所花费的时间。你也可以通过 `maxPlanningTimeMs` 查询上下文参数为每个查询单独设置。当规划时间超出配置的预算时，查询会失败并返回 HTTP 504 查询超时错误，而不会长时间占用 Broker 线程。默认值为 `0`，表示禁用超时。

[#20314](https://github.com/apache/druid/pull/20314)

#### 修复查询响应 trailer 导致的 JDK HTTP 客户端失败 {#fixed-jdk-http-client-failures-caused-by-query-response-trailers}

只有当请求包含 `TE: trailers` 请求头时，Broker 和 Historical 才会发送 `X-Druid-Response-Complete` 和 `X-Error-Message` HTTP trailer。读取这些 trailer 的客户端必须发送该请求头。这修复了在 JDK 17.0.21、21.0.13 和 25.0.5 上，基于 `java.net.http.HttpClient` 的客户端（包括 Druid JDBC 驱动）出现的查询失败（`java.net.ProtocolException: CR expected`）问题。

[#20717](https://github.com/apache/druid/pull/20717)

#### 其他查询改进 {#other-querying-improvements}

- 你现在可以使用 Dart 查询 `sys` 模式中的元数据表等元数据表 [#19952](https://github.com/apache/druid/pull/19952)
- 在 Druid SQL 中，`CAST(x AS LONG)` 现在被接受为 `CAST(x AS BIGINT)` 的别名 [#20402](https://github.com/apache/druid/pull/20402)
- 为 `sys.segments` 表新增了 `datasource` 过滤器下推 [#19718](https://github.com/apache/druid/pull/19718)
- 为 FIRST_VALUE 和 LAST_VALUE 窗口函数新增了框架（framing）支持 [#19301](https://github.com/apache/druid/pull/19301)
- 提升了按降序运行的 timeseries、timeBoundary 和 scan 查询的性能 [#19947](https://github.com/apache/druid/pull/19947)
- 提升了 COALESCE 的性能 [#18400](https://github.com/apache/druid/pull/18400)
- 提升了使用持久存储和 MSQ 导出的 MSQ 任务的 S3 API 使用效率 [#19893](https://github.com/apache/druid/pull/19893)
- 改进了目录类型的验证以及原生类型字符串的解析 [#19769](https://github.com/apache/druid/pull/19769)
- 升级到 Calcite 1.42.0 [#19976](https://github.com/apache/druid/pull/19976) [#19370](https://github.com/apache/druid/pull/19370)

### 集群管理 {#cluster-management}

#### Kubernetes 节点标签 {#kubernetes-node-labels}

`druid-kubernetes-extensions` 扩展现在支持 `k8sNodeLabel` 动态配置提供程序，它可以从 Druid 进程所在 Kubernetes 节点的标签中解析配置值。

[#20404](https://github.com/apache/druid/pull/20404)

#### Peon Pod 模板 {#peon-pod-template}

你现在可以使用新的 `GET` `/druid/indexer/v1/k8s/taskrunner/podTemplates` 端点，获取 Overlord 当前配置的 Peon Pod 模板名称。该端点返回每个已配置模板的名称。此端点需要 CONFIG 读取权限；当 Overlord 未使用自定义模板 Pod 适配器时，它会返回 404。

[#19712](https://github.com/apache/druid/pull/19712)

#### 环境变量 {#environment-variables}

`environment` 动态配置提供程序现在会省略环境中未设置的变量，而不是生成一个会导致 Kafka 监督器等使用方抛出 `NullPointerException` 的 null 值。被跳过的变量会以 info 级别记录日志。

[#20381](https://github.com/apache/druid/pull/20381)

#### 连接池 {#connection-pools}

你现在可以使用 `druid.global.http.poolImplementation` 配置 Druid 连接池如何跟踪连接需求。

默认值为 `retaining`。使用 `retaining` 时，连接池会保留它打开的每个连接，并用新连接替换每个过期或损坏的连接，因此连接池会保持在其高水位线。

[#20542](https://github.com/apache/druid/pull/20542) [#20273](https://github.com/apache/druid/pull/20273)

#### HTTP 响应头 {#http-response-headers}

Druid 现在可以选择在 HTTP 响应中返回 `X-Druid-Server`、`X-Druid-Service` 和 `X-Druid-Version`，使运维人员能够识别处理直接请求或经 Router 代理请求的进程及其版本。这些响应头会暴露集群拓扑和版本信息，因此只有在所有客户端都被允许接收这些信息时才应启用。要启用它们，请将 `druid.server.http.enableResponseIdentityHeaders` 设置为 `true`。

[#20268](https://github.com/apache/druid/pull/20268)

#### LDAP 支持改进 {#improved-ldap-support}

新增了对不返回 `memberOf` 属性的服务器（例如 OpenLDAP）进行基于 LDAP 组的授权的支持。在 LDAP 凭据验证器上配置 `groupBaseDn` 和 `groupSearch`，即可启用反向组查找，自动解析组成员身份。

[#19432](https://github.com/apache/druid/pull/19432)

#### 表可见性 {#table-visibility}

查询自己没有 READ 权限的表的用户，现在会看到"未找到"错误，而不是"禁止访问"错误。

若要恢复之前的行为，请将 `druid.sql.planner.authorizeTableVisibility` 设置为 `false`。

此外，当设置为 `true` 时，INSERT 和 REPLACE 需要同时对目标表具有 READ 和 WRITE 访问权限。如果将此属性设置为 `false`，则它们只需要 WRITE 权限。无论此属性的值如何，只有当用户对表具有 READ 访问权限时，该表才会出现在 INFORMATION_SCHEMA 中。

这是一项会影响所需权限的破坏性变更。更多信息请参阅[基于 SQL 的摄取的权限变更](#permissions-changes-for-sql-based-ingestion)。

[#20075](https://github.com/apache/druid/pull/20075)

#### Java home 变量 {#java-home-variable}

MiddleManager 在使用工作目录中应存在的 `bin/java` 脚本时，现在会遵循 `JAVA_HOME`。

Druid 使用以下逻辑：

- 如果你指定了命令（例如 `config.getJavaCommand` 不为 null），则使用该命令。
- 如果 `bin/run-java` 存在，则使用它。
- 否则使用 java。

[#19709](https://github.com/apache/druid/pull/19709)

#### 为 Coordinator 端点添加 QoS 过滤 {#add-qos-filtering-for-coordinator-endpoints}

为 Coordinator 新增了可配置的 QoS 过滤，以防止突发的大量慢速 API 请求耗尽线程池并阻塞健康检查。
新增配置：`druid.coordinator.server.maxConcurrentRequests`（默认值：`max(1, max(serverHttpNumThreads - 4, serverHttpNumThreads * 0.8))`，设置为 `<= 0` 可禁用）。
领导者状态端点不受并发上限限制，因此负载均衡器和监控程序不受影响。

[#19271](https://github.com/apache/druid/pull/19271)

#### 其他集群管理改进 {#other-cluster-management-improvements}

- 新增了 `KILL` 任务锁类型，嵌入式 kill 任务可以使用该锁类型，使 `UnusedSegmentsKiller` 不会跳过存在活动摄取的时间间隔 [#19921](https://github.com/apache/druid/pull/19921)
- `export-metadata` 工具新增对 PostgreSQL 的支持 [#19698](https://github.com/apache/druid/pull/19698)
- 运行不提供查询服务的任务（例如批量任务、压缩任务和 MSQ 任务）的 Peon 现在会忽略 `druid.server.http.unannouncePropagationDelay`，并且不等待即关闭。实时流式任务仍会遵守该延迟 [#20444](https://github.com/apache/druid/pull/20444)
- 改进了端口绑定。Druid 节点现在可以为对等发现通告不同的明文端口，同时将 Jetty 绑定到实际的服务端口 [#19598](https://github.com/apache/druid/pull/19598)
- 降低了已加载段的堆内存占用 [#20467](https://github.com/apache/druid/pull/20467)
- 修复了 `shutdownAllTasks` Overlord API（`POST /druid/indexer/v1/datasources/{datasource}/shutdownAllTasks`）自 Druid 32.0.0 起返回 404 错误的问题。 [#20824](https://github.com/apache/druid/pull/20824)

### 数据管理 {#data-management}

#### 压缩时跳过时间间隔 {#skip-intervals-during-compaction}

自动压缩现在支持在数据源压缩配置中使用 `skipIntervals` 设置，除了现有的 `skipOffsetFromLatest` 行为之外，还允许将特定时间间隔排除在压缩之外。例如，这在排除回填作业正在写入的时间间隔，或排除始终压缩失败的时间间隔时很有用。

[#19792](https://github.com/apache/druid/pull/19792)

#### 更好地掌握大段文件情况 {#better-visibility-for-large-segment-files}

Druid 现在会在你的范围分区或哈希分区设置在某个时间块内产生过大的段文件（热分区）时进行报告。使用哈希或范围分区的原生批量摄取现在会记录警告，并发出 `ingest/segments/oversized` 指标。该指标统计行数超过 `maxRowsPerSegment` 两倍的已发布段；对于范围分区，则统计行数超过 `targetRowsPerSegment` 三倍的段。任务完成报告中也会将此数量以 `oversizedSegments` 的形式包含在内。

[#20173](https://github.com/apache/druid/pull/20173)

#### 更快的段搜索 {#faster-segment-searches}

你现在可以通过启用快速间隔搜索，加快内存中时间线的段搜索速度。该功能使用[区间树](https://en.wikipedia.org/wiki/Interval_tree)索引在内存中组织时间线，从而加快段的加载和搜索。

要使用此功能，请将 `druid.segment.timeline.fastIntervalSearch` 设置为 `true`。

[#19138](https://github.com/apache/druid/pull/19138) [#19861](https://github.com/apache/druid/pull/19861)

#### 部分段加载 {#partial-segment-loading}

Druid 现在支持为虚拟存储进行部分段加载（默认开启）。要将其关闭，请将以下任一项设置为 `false`：

- 运行时属性 `druid.indexer.task.virtualStoragePartialDownloadsEnabled`
- 查询上下文参数 `virtualStoragePartialDownloadsEnabled`

[#19739](https://github.com/apache/druid/pull/19739)

#### 其他数据管理改进 {#other-data-management-improvements}

- 新增了对 S3 兼容存储的 MD5 请求校验和的支持。要启用此功能，请将 `druid.s3.enableLegacyMd5` 设置为 `true` [#20055](https://github.com/apache/druid/pull/20055)
- 新增了在 Azure 和 Google Cloud 深度存储中推送、拉取和删除不带 zip 压缩的段的支持 [#20454](https://github.com/apache/druid/pull/20454) [#20327](https://github.com/apache/druid/pull/20327) [#20382](https://github.com/apache/druid/pull/20382) [#20380](https://github.com/apache/druid/pull/20380)
- 改进了加载算法，在使用虚拟存储时，能更好地将请求分散到各个 Historical 层级 [#20155](https://github.com/apache/druid/pull/20155)
- 提升了嵌入式 kill 任务的效率 [#19772](https://github.com/apache/druid/pull/19772)

### 指标与监控 {#metrics-and-monitoring}

#### 层级存储指标 {#tier-storage-metrics}

无论是否使用虚拟存储，层级存储指标现在都能为 Historical 提供更好的可观测性。两个指标 `tier/required/capacity` 和 `tier/total/capacity` 已被弃用，并将在未来的版本中移除。请改用 `tier/storage/required` 和 `tier/storage/capacity`。

[#20199](https://github.com/apache/druid/pull/20199)

#### `task/run/time` 指标 {#task-run-time-metric}

`statsd` 和 `prometheus` 发送器现在会在 `task/run/time` 上发出 `taskStatus` 维度。这是一项破坏性变更。更多信息请参阅[基于 `task/run/time` 的告警](#alerts-on-taskruntime)。

[#20122](https://github.com/apache/druid/pull/20122)

#### 其他指标与监控改进 {#other-metrics-and-monitoring-improvements}

- 对于使用 Kubernetes Overlord 扩展的集群，Peon 任务指标现在包含 `podTemplate` 维度。这使得监控将不同任务映射到不同 Pod 模板的集群更加容易 [#20001](https://github.com/apache/druid/pull/20001)
- 新增 `mergeBuffer/maxSpillProximity`，用于衡量在发送周期内，任意单个 groupBy 查询距离溢写有多近，以 `[0.0, 1.0]` 区间内的小数表示 [#19627](https://github.com/apache/druid/pull/19627)
- 为各类任务数量指标新增 `taskType`，以便按任务类型进行过滤 [#20123](https://github.com/apache/druid/pull/20123)

### 贡献者扩展 {#contributor-extensions}

#### Iceberg {#iceberg}

Apache Iceberg 摄取现在支持由 `iceberg-arrow` 提供支持的可选向量化读取器。使用 `"useArrowReader": true` 启用它；通过 `arrowBatchSize`（默认 1024）调整批处理大小。Arrow 路径支持 Parquet 数据文件、字典编码的值、schema 演进、时间旅行快照、列投影和谓词下推。包含位置删除或等值删除文件的快照不受支持，Druid 会以错误拒绝它们；对于这些快照，请使用标准的支持删除的读取器。Arrow 路径不可切分，因此在需要并行批处理吞吐量的场景中请保持其关闭。默认读取器保持不变，两种路径在同一 Iceberg 输入源类型下共存。

[#19510](https://github.com/apache/druid/pull/19510)

#### Open Policy Agent {#open-policy-agent}

新增了 `druid-opa-authorizer` 贡献者扩展，它可以通过 Open Policy Agent（OPA）实现授权。你可以编写 Rego 策略，根据用户身份、操作和资源类型控制对 Druid 资源的访问。该扩展同时支持基本身份验证和 LDAP 身份验证工作流。

[#19670](https://github.com/apache/druid/pull/19670)

## 升级说明与不兼容变更 {#upgrade-notes-and-incompatible-changes}

### 升级说明 {#upgrade-notes}

#### Netty 4.2 {#netty-4-2-1}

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

#### 修复查询响应 trailer 导致的 JDK HTTP 客户端失败 {#fixed-jdk-http-client-failures-caused-by-query-response-trailers-1}

只有当请求包含 `TE: trailers` 请求头时，Broker 和 Historical 才会发送 `X-Druid-Response-Complete` 和 `X-Error-Message` HTTP trailer。读取这些 trailer 的客户端必须发送该请求头。这修复了在 JDK 17.0.21、21.0.13 和 25.0.5 上，基于 `java.net.http.HttpClient` 的客户端（包括 Druid JDBC 驱动）出现的查询失败（`java.net.ProtocolException: CR expected`）问题。

[#20717](https://github.com/apache/druid/pull/20717)

#### 类型化查询上下文参数 {#typed-query-context-parameters-1}

[查询上下文参考](../querying/query-context-reference.md)和[Scan 查询](../querying/scan-query.md)中列出的常用查询上下文参数，现在均为类型化的 `QueryContextParameter` 描述符。以下变更适用于查询上下文的处理：

* 整数和长整型参数会拒绝非精确整数的值，而不是将其截断或回绕。例如 `1.5`，以及超出范围的值。像 5.0 或 "5.0" 这样的整数值仍会被接受。无效值现在会报错，错误信息为："Query context parameter [x] should be ...."
* 查询上下文中的 null，或 SET x = NULL，不再清除通过 `druid.query.default.context` 或 Broker 动态配置设置的默认值。默认值的应用方式与未设置该键时相同。此前，null 会传给读取方，读取方会使用内置默认值。若要覆盖已配置的默认值，请显式设置一个值。
* `maxSubqueryBytes` 现在是类型化的字符串参数，与子查询保护机制一样，它可以接受 auto、disabled 或非负的字节数。无效值（例如 `SET maxSubqueryBytes = TRUE`）现在会在验证阶段失败，而 `1e9` 之类的数字现在可以被接受。

[#20555][https://github.com/apache/druid/pull/20555/]

#### Java home 变量 {#java-home-variable-1}

MiddleManager 在使用工作目录中应存在的 `bin/java` 脚本时，现在会遵循 `JAVA_HOME`。

Druid 使用以下逻辑：

- 如果你指定了命令（例如 `config.getJavaCommand` 不为 null），则使用该命令。
- 如果 `bin/run-java` 存在，则使用它。
- 否则使用 java。

[#19709](https://github.com/apache/druid/pull/19709)

#### Coordinator 的服务质量（QoS）过滤 {#quality-of-service-filtering-for-coordinator-1}

你现在可以为 Coordinator 启用 QoS 过滤，以防止突发的大量慢速 API 请求耗尽线程池并阻塞健康检查。

使用 `druid.coordinator.server.maxConcurrentRequests` 配置此功能 `(默认值：max(1, max(serverHttpNumThreads - 4, serverHttpNumThreads * 0.8)))`。将此属性设置为 `0` 可将其关闭。

领导者状态端点不受并发上限限制，因此负载均衡器和监控程序不受影响。

[#19271](https://github.com/apache/druid/pull/19271)

### 不兼容变更 {#incompatible-changes}

#### 基于 SQL 的摄取的权限变更 {#permissions-changes-for-sql-based-ingestion}

[表可见性](#table-visibility)变更会影响基于 SQL 的摄取所需的权限。INSERT 和 REPLACE 现在要求对目标表具有 READ 访问权限（除 WRITE 之外）。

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

### 开发者说明 {#developer-notes}

#### Web 控制台代码编辑器 {#web-console-code-editor}

Web 控制台的代码编辑器已从 Ace（`ace-builds` 和 `react-ace`）迁移到 Code Mirror 6。所有编辑器现在共用一个 `CodeEditor` 组件，包括工作台、探索视图的 SQL 输入、JSON 输入、规范和值对话框、历史记录以及执行计划（explain）。两个 Lezer 语法（一个用于 DruidSQL，一个用于 Hjson）负责语法高亮和自动补全。

[#20507](https://github.com/apache/druid/pull/20507)

#### 依赖更新 {#dependency-updates}

Druid 39.0.0 包含对 Calcite 等依赖的多项更新。完整列表请参阅里程碑中的 [Area - Dependencies 标签](https://github.com/apache/druid/milestone/69?closed=1&q=state%3Aclosed+milestone-number%3A69+archived%3Afalse+sort%3Amilestone_prio-desc+label%3A%22Area+-+Dependencies%22)。
