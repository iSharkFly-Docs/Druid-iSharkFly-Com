---
title: "扩展"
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

# 扩展

Druid 实现了一套扩展系统，允许在运行时添加功能。扩展
通常用于添加对深度存储（如 HDFS 和 S3）、元数据存储（如 MySQL
和 PostgreSQL）、新的聚合器、新的输入格式等的支持。

生产集群通常至少会使用两个扩展：一个用于深度存储，一个用于元数据存储。许多集群还会使用其他扩展。

## 核心扩展 {#core-extensions}

核心扩展由 Druid 提交者维护。

|名称|描述|文档|
|----|-----------|----|
|druid-avro-extensions|支持 Apache Avro 数据格式的数据。|[链接](../development/extensions-core/avro.md)|
|druid-azure-extensions|Microsoft&circledR; Azure 深度存储。|[链接](../development/extensions-core/azure.md)|
|druid-basic-security|支持 Basic HTTP 认证和基于角色的访问控制。|[链接](../development/extensions-core/druid-basic-security.md)|
|druid-bloom-filter|支持在 Druid 查询中使用 Bloom 过滤器。|[链接](../development/extensions-core/bloom-filter.md)|
|druid-catalog|该扩展允许用户配置、更新、检索和管理存储在 Druid 目录中的元数据。 |[链接](../development/extensions-core/catalog.md)|
|druid-datasketches|支持使用 [Apache DataSketches](https://datasketches.apache.org/) 进行近似计数和集合运算。|[链接](../development/extensions-core/datasketches-extension.md)|
|druid-google-extensions|Google Cloud Storage 深度存储。|[链接](../development/extensions-core/google.md)|
|druid-hdfs-storage|HDFS 深度存储。|[链接](../development/extensions-core/hdfs.md)|
|druid-histogram|近似直方图和分位数聚合器。已弃用，请改用 `druid-datasketches` 扩展中的 [DataSketches 分位数聚合器](../development/extensions-core/datasketches-quantiles.md)。|[链接](../development/extensions-core/approximate-histograms.md)|
|druid-kafka-extraction-namespace|基于 Apache Kafka 的命名空间 lookup。需要命名空间 lookup 扩展。|[链接](../querying/kafka-extraction-namespace.md)|
|druid-kafka-indexing-service|为索引服务提供受 supervisor 管理的精确一次 Apache Kafka&circledR; 摄取。|[链接](../ingestion/kafka-ingestion.md)|
|druid-kinesis-indexing-service|为索引服务提供受 supervisor 管理的精确一次 Kinesis 摄取。|[链接](../ingestion/kinesis-ingestion.md)|
|druid-kerberos|Druid 进程的 Kerberos 认证。|[链接](../development/extensions-core/druid-kerberos.md)|
|druid-lookups-cached-global|[lookup](../querying/lookups.md) 模块，为 lookup 提供 JVM 全局的预加载缓存。提供用于获取 lookup 数据的 JDBC 和 URI 实现。|[链接](../querying/lookups-cached-global.md)|
|druid-lookups-cached-single| 按 lookup 划分的缓存模块，适用于需要将某个 lookup 与全局 lookup 池隔离的场景。 |[链接](../development/extensions-core/druid-lookups.md)|
|druid-orc-extensions|支持 Apache ORC 数据格式的数据。|[链接](../development/extensions-core/orc.md)|
|druid-parquet-extensions|支持 Apache&circledR; Parquet 数据格式的数据。需要加载 druid-avro-extensions。|[链接](../development/extensions-core/parquet.md)|
|druid-protobuf-extensions| 支持 Protobuf 数据格式的数据。|[链接](../development/extensions-core/protobuf.md)|
|druid-s3-extensions|与 Amazon S3 中的数据交互，并将 S3 用作深度存储。|[链接](../development/extensions-core/s3.md)|
|druid-ec2-extensions|与 AWS EC2 交互，用于 Middle Manager 的自动扩缩容|未公开文档|
|druid-aws-rds-extensions|支持基于令牌访问 AWS RDS DB 集群。|[链接](../development/extensions-core/druid-aws-rds.md)|
|druid-stats|统计相关模块，包括方差和标准差。|[链接](../development/extensions-core/stats.md)|
|mysql-metadata-storage|MySQL 元数据存储。|[链接](../development/extensions-core/mysql.md)|
|postgresql-metadata-storage|PostgreSQL 元数据存储。|[链接](../development/extensions-core/postgresql.md)|
|simple-client-sslcontext|简单的 SSLContext 提供者模块，供 Druid 内部 HttpClient 在通过 HTTPS 与其他 Druid 进程通信时使用。|[链接](../development/extensions-core/simple-client-sslcontext.md)|
|druid-pac4j|为 Druid 进程提供 OpenID Connect 认证。|[链接](../development/extensions-core/druid-pac4j.md)|
|druid-kubernetes-extensions|在 Kubernetes&circledR; 上部署 Druid 集群，无需 Zookeeper。|[链接](../development/extensions-core/kubernetes.md)|
|druid-kubernetes-overlord-extensions|支持在 k8s 中启动任务，无需 Middle Manager|[链接](../development/extensions-core/k8s-jobs.md)|

## 社区扩展 {#community-extensions}

:::info
 社区扩展不由 Druid 提交者维护，但我们接受使用这些扩展的社区成员提交的补丁。它们的测试覆盖可能不如核心扩展全面。
:::

许多社区成员为 Druid 贡献了自己的扩展，这些扩展并未包含在默认的 Druid 发行包中。
如果你愿意承担某个社区扩展的维护工作，请发帖至 [dev@druid.apache.org](https://lists.apache.org/list.html?dev@druid.apache.org) 告知我们！

以上所有社区扩展都可以使用 [pull-deps](../operations/pull-deps.md) 下载，方法是通过 `-c` 坐标选项拉取 `org.apache.druid.extensions.contrib:{EXTENSION_NAME}:{DRUID_VERSION}`。

|名称|描述|文档|
|----|-----------|----|
|aliyun-oss-extensions|阿里云 OSS 深度存储 |[链接](../development/extensions-contrib/aliyun-oss-extensions.md)|
|ambari-metrics-emitter|Ambari Metrics Emitter |[链接](../development/extensions-contrib/ambari-metrics-emitter.md)|
|druid-cassandra-storage|Apache Cassandra 深度存储。|[链接](../development/extensions-contrib/cassandra.md)|
|druid-cloudfiles-extensions|Rackspace Cloudfiles 深度存储。|[链接](../development/extensions-contrib/cloudfiles.md)|
|druid-compressed-bigdecimal|压缩的 Big Decimal 类型 | [链接](../development/extensions-contrib/compressed-big-decimal.md)|
|druid-ddsketch|基于 [DDSketch](https://github.com/datadog/sketches-java) 的 DDSketch 近似分位数支持 | [链接](../development/extensions-contrib/ddsketch-quantiles.md)|
|druid-deltalake-extensions|支持摄取 Delta Lake 表。|[链接](../development/extensions-contrib/delta-lake.md)|
|druid-distinctcount|DistinctCount 聚合器|[链接](../development/extensions-contrib/distinctcount.md)|
|druid-exact-count-bitmap|支持在 Long 列上使用 Roaring Bitmap 进行精确基数计数。|[链接](../development/extensions-contrib/druid-exact-count-bitmap.md)|
|druid-iceberg-extensions|支持摄取 Iceberg 表。|[链接](../development/extensions-contrib/iceberg.md)|
|druid-redis-cache|基于 Redis 的 Druid 缓存实现。|[链接](../development/extensions-contrib/redis-cache.md)|
|druid-time-min-max|针对时间戳的 Min/Max 聚合器。|[链接](../development/extensions-contrib/time-min-max.md)|
|sqlserver-metadata-storage|Microsoft SQLServer 元数据存储。|[链接](../development/extensions-contrib/sqlserver.md)|
|graphite-emitter|Graphite 指标 emitter|[链接](../development/extensions-contrib/graphite.md)|
|statsd-emitter|StatsD 指标 emitter|[链接](../development/extensions-contrib/statsd.md)|
|kafka-emitter|Kafka 指标 emitter|[链接](../development/extensions-contrib/kafka-emitter.md)|
|openlineage-emitter|OpenLineage 数据血缘 emitter|[链接](../development/extensions-contrib/openlineage-emitter.md)|
|druid-thrift-extensions|支持 thrift 摄取 |[链接](../development/extensions-contrib/thrift.md)|
|druid-tsfile-extensions|支持摄取 Apache TsFile 文件|[链接](../development/extensions-contrib/tsfile.md)|
|druid-opentsdb-emitter|OpenTSDB 指标 emitter |[链接](../development/extensions-contrib/opentsdb-emitter.md)|
|druid-moving-average-query|支持在 Druid 查询中使用[移动平均](https://en.wikipedia.org/wiki/Moving_average)以及其他聚合[窗口函数](https://en.wikibooks.org/wiki/Structured_Query_Language/Window_functions)。|[链接](../development/extensions-contrib/moving-average-query.md)|
|druid-influxdb-emitter|InfluxDB 指标 emitter|[链接](../development/extensions-contrib/influxdb-emitter.md)|
|druid-momentsketch|支持使用 [momentsketch](https://github.com/stanford-futuredata/momentsketch) 库进行近似分位数查询|[链接](../development/extensions-contrib/momentsketch-quantiles.md)|
|druid-tdigestsketch|支持基于 [T-Digest](https://github.com/tdunning/t-digest) 的近似 sketch 聚合器|[链接](../development/extensions-contrib/tdigestsketch-quantiles.md)|
|gce-extensions|GCE 扩展|[链接](../development/extensions-contrib/gce-extensions.md)|
|prometheus-emitter|为 [Prometheus](https://prometheus.io/) 暴露 [Druid 指标](../operations/metrics.md)|[链接](../development/extensions-contrib/prometheus.md)|
|druid-spectator-histogram|支持高效的近似百分位数查询|[链接](../development/extensions-contrib/spectator-histogram.md)|
|druid-rabbit-indexing-service|支持创建和管理 [RabbitMQ](https://www.rabbitmq.com/) 索引任务|[链接](../development/extensions-contrib/rabbit-stream-ingestion.md)|
|druid-ranger-security|支持通过 Apache&circledR; Ranger 进行访问控制。|[链接](../development/extensions-contrib/druid-ranger-security.md)|
|druid-opa-authorizer|支持通过 Open Policy Agent（OPA）进行访问控制。|[链接](../development/extensions-contrib/druid-opa-authorizer.md)|

## 将社区扩展升级为核心扩展 {#promoting-community-extensions-to-core-extensions}

如果你希望某个扩展被升级为核心扩展，请发帖至 [dev@druid.apache.org](https://lists.apache.org/list.html?dev@druid.apache.org)。
如果我们看到某个社区扩展得到社区的积极支持，就可以根据社区反馈将其升级为核心扩展。

如需了解如何创建自己的扩展，请参阅[这里](../development/modules.md)。

## 加载扩展 {#loading-extensions}

### 加载核心扩展 {#loading-core-extensions}

Apache Druid 开箱即包含所有[核心扩展](../configuration/extensions.md#core-extensions)。
请参阅[扩展列表](../configuration/extensions.md#core-extensions)以了解可选项。你可以通过将捆绑扩展的名称添加到 common.runtime.properties 的
`druid.extensions.loadList` 属性中来加载它们。例如，要加载 postgresql-metadata-storage 和
druid-hdfs-storage 扩展，请使用以下配置：

```properties
druid.extensions.loadList=["postgresql-metadata-storage", "druid-hdfs-storage"]
```

这些扩展位于发行版的 `extensions` 目录中。

:::info
 Druid 提供两套配置：一套用于 [quickstart](../tutorials/index.md)，另一套用于[集群配置](../tutorials/cluster.md)。请确保你更新的是与你的部署方式对应的 `common.runtime.properties`。
:::

:::info
 由于许可证原因，mysql-metadata-storage 扩展不包含所需的 MySQL JDBC 驱动。有关安装该库的说明，请参阅 [MySQL 扩展页面](../development/extensions-core/mysql.md)。
:::

### 加载社区扩展 {#loading-community-extensions}

你也可以加载未随 Druid 捆绑的社区扩展和第三方扩展。为此，请先下载扩展，然后将其安装到你的 `extensions` 目录中。你可以直接从扩展的发布者处下载扩展，
如果扩展可从 Maven 获取，则可以使用随附的 [pull-deps](../operations/pull-deps.md) 为你下载。要使用 *pull-deps*，
请以 `groupId:artifactId:version` 的形式指定扩展的完整 Maven 坐标。例如，
对于（假设的）扩展 *com.example:druid-example-extension:1.0.0*，请运行：

```shell
java \
  -cp "lib/*" \
  -Ddruid.extensions.directory="extensions" \
  org.apache.druid.cli.Main tools pull-deps \
  -c "com.example:druid-example-extension:1.0.0"
```

扩展只需安装一次。然后，在 common.runtime.properties 的
`druid.extensions.loadList` 中添加 `"druid-example-extension"`，即可指示 Druid 加载该扩展。

:::info
 请确保正确设置了[这里](../configuration/index.md#extensions)列出的所有与扩展相关的配置属性。
:::

:::info
 几乎所有[社区扩展](../configuration/extensions.md#community-extensions)的 Maven `groupId` 都是 `org.apache.druid.extensions.contrib`。`artifactId` 是扩展的名称，版本为 Druid 的最新稳定版本。
:::

### 从类路径加载扩展 {#loading-extensions-from-the-classpath}

如果你在运行时将扩展的 jar 添加到类路径中，Druid 也会将其加载到系统中。这种机制相对容易理解，
但也意味着你必须确保类路径上的所有依赖 jar 相互兼容。也就是说，使用这种方法时，Druid 不会为维护类加载器隔离做任何处理，因此你必须确保类路径上的 jar 相互兼容。
