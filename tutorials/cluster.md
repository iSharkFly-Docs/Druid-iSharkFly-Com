---
title: "集群部署"
sidebar_label: "集群部署"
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

# 集群部署

Apache&circledR; Druid 被设计为以可扩展、容错的集群方式进行部署。

在本文档中，我们将搭建一个简单的集群，并讨论如何进一步配置它以满足
你的需求。

这个简单的集群包括：

 - 一台主服务器（Master server），运行 Coordinator 和 Overlord 进程
 - 两台可扩展、容错的数据服务器（Data server），运行 Historical 和 Middle Manager 进程
 - 一台查询服务器（Query server），运行 Druid Broker 和 Router 进程

在生产环境中，我们建议根据你具体的容错需求，以容错配置部署多台主服务器和多台查询服务器。不过，你也可以先用一台主服务器和一台查询服务器快速上手，之后再添加更多服务器。

## 选择硬件 {#select-hardware}

### 全新部署 {#fresh-deployment}

如果你还没有 Druid 集群，并且希望以集群方式开始运行 Druid，本指南提供了一个带有预制配置的集群部署示例。

#### 主服务器 {#master-server}

Coordinator 和 Overlord 进程负责处理集群的元数据和协调工作。它们可以部署在同一台服务器上。

在本示例中，我们将部署一台相当于 AWS [m5.2xlarge](https://aws.amazon.com/ec2/instance-types/m5/) 实例的服务器。

该硬件提供：

- 8 个 vCPU
- 32 GiB 内存

针对该硬件调整好的主服务器配置示例位于 `conf/druid/cluster/master` 下。

#### 数据服务器 {#data-server}

Historical 和 Middle Manager 可以部署在同一台服务器上，负责处理集群中的实际数据。这类服务器能从 CPU、内存
和 SSD 中获得很大收益。

在本示例中，我们将部署两台相当于 AWS [i3.4xlarge](https://aws.amazon.com/ec2/instance-types/i3/) 实例的服务器。

该硬件提供：

- 16 个 vCPU
- 122 GiB 内存
- 2 * 1.9TB SSD 存储

针对该硬件调整好的数据服务器配置示例位于 `conf/druid/cluster/data` 下。

#### 查询服务器 {#query-server}

Druid Broker 接收查询，并将其分发到集群中的其他部分。它们还可以选择维护一个
内存中的查询缓存。这类服务器能从 CPU 和内存中获得很大收益。

在本示例中，我们将部署一台相当于 AWS [m5.2xlarge](https://aws.amazon.com/ec2/instance-types/m5/) 实例的服务器。

该硬件提供：

- 8 个 vCPU
- 32 GiB 内存

你可以考虑将开源 UI 或查询库部署在运行 Broker 的同一台服务器上。

针对该硬件调整好的查询服务器配置示例位于 `conf/druid/cluster/query` 下。

#### 其他硬件规格 {#other-hardware-sizes}

上面的示例集群只是 Druid 集群众多可行规格方案中的一个例子。

你可以根据自己的具体需求和限制，选择更小或更大的硬件，或者更少或更多的服务器。

如果你的使用场景有复杂的扩展需求，也可以选择不将 Druid 进程部署在一起（例如使用独立的 Historical 服务器）。

[基本集群调优指南](../operations/basic-cluster-tuning.md)中的信息可以帮助你做出决策，并确定配置的规格。

### 从单服务器部署迁移 {#migrating-from-a-single-server-deployment}

如果你已有单服务器部署（例如[单服务器部署示例](../operations/single-server.md)中的部署），并希望迁移到规模相近的集群部署，下面一节提供了按照主服务器/数据服务器/查询服务器的组织方式选择等效硬件的指导原则。

#### 主服务器 {#master-server-1}

主服务器的主要考虑因素是可用的 CPU，以及供 Coordinator 和 Overlord 堆使用的内存。

将单服务器部署中为 Coordinator 和 Overlord 分配的堆大小相加，选择内存足以容纳这些堆总和的主服务器硬件，并为机器上的其他进程留出一些额外内存。

对于 CPU 核数，你可以选择核数约为单服务器部署 1/4 的硬件。

#### 数据服务器 {#data-server-1}

为集群选择数据服务器硬件时，主要考虑因素是可用的 CPU 和内存，并尽可能使用 SSD 存储。

在集群部署中，出于容错考虑，使用多台数据服务器是个好主意。

选择数据服务器硬件时，你可以选定一个拆分因子 `N`，将单服务器部署原有的 CPU/内存除以 `N`，然后在新集群中部署 `N` 台规格较小的数据服务器。

针对拆分调整 Historical/Middle Manager 配置的说明，请参见本指南后面的章节。

#### 查询服务器 {#query-server-1}

查询服务器的主要考虑因素是可用的 CPU，以及供 Broker 堆 + 直接内存和 Router 堆使用的内存。

将单服务器部署中为 Broker 和 Router 分配的内存大小相加，选择内存足以满足 Broker/Router 需要的查询服务器硬件，并为机器上的其他进程留出一些额外内存。

对于 CPU 核数，你可以选择核数约为单服务器部署 1/4 的硬件。

[基本集群调优指南](../operations/basic-cluster-tuning.md)介绍了如何计算 Broker/Router 的内存用量。

## 选择操作系统 {#select-os}

我们建议使用你喜欢的 Linux 发行版。你还需要：

* [Java 25](../operations/java.md)
* Python 3

:::info
 如有需要，你可以通过环境变量 `DRUID_JAVA_HOME` 或 `JAVA_HOME`
 指定 Java 的位置。更多详情请运行 `bin/verify-java` 脚本。
:::

有关安装 Java 的信息，请参阅你的操作系统包管理器的文档。如果你使用的基于 Ubuntu 的操作系统没有足够新的 Java 版本，Linux Uprising 提供了[适用于这些
操作系统的软件包](https://launchpad.net/~linuxuprising/+archive/ubuntu/java)。

## 下载发行版 {#download-the-distribution}

首先，下载并解压发行版压缩包。最好先在一台机器上完成这一步，
因为你需要先编辑配置，然后再把修改后的发行版复制到所有
服务器上。

[下载](https://www.apache.org/dyn/closer.cgi?path=/druid/39.0.0/apache-druid{DRUIDVERSION}}-bin.tar.gz)
\{\{DRUIDVERSION}} 发行版。

在终端中运行以下命令解压 Druid：

```bash
tar -xzf apache-druid-39.0.0-bin.tar.gz
cd apache-druid-39.0.0
```

在安装包中，你应该能找到：

* `LICENSE` 和 `NOTICE` 文件
* `bin/*` - 与[单机快速入门](index.md)相关的脚本
* `conf/druid/cluster/*` - 集群部署的配置模板
* `extensions/*` - Druid 核心扩展
* `lib/*` - Druid 核心的库和依赖
* `quickstart/*` - 与[单机快速入门](index.md)相关的文件

我们将编辑 `conf/druid/cluster/` 中的文件来让集群运行起来。

### 从单服务器部署迁移 {#migrating-from-single-server-deployments}

在接下来的各节中，我们将编辑 `conf/druid/cluster` 下的配置。

如果你已有单服务器部署，请将现有配置复制到 `conf/druid/cluster`，以保留你所做的配置更改。

## 配置元数据存储和深度存储 {#configure-metadata-storage-and-deep-storage}

### 从单服务器部署迁移 {#migrating-from-single-server-deployments-1}

如果你已有单服务器部署，并希望在迁移过程中保留数据，请在更新元数据存储/深度存储配置之前，按照[元数据迁移](../operations/metadata-migration.md)和[深度存储迁移](../operations/deep-storage-migration.md)中的说明操作。

这些指南针对的是使用 Derby 元数据存储和本地深度存储的单服务器部署。如果你的单服务器集群已经在使用非 Derby 的元数据存储，可以在新集群中继续复用现有的元数据存储。

这些指南还介绍了如何从本地深度存储迁移段。集群部署需要 S3 或 HDFS 这样的分布式深度存储。如果你的单服务器部署已经在使用分布式深度存储，可以在新集群中继续复用现有的深度存储。

### 元数据存储 {#metadata-storage}

在 `conf/druid/cluster/_common/common.runtime.properties` 中，将
"metadata.storage.*" 替换为你将用作元数据存储的机器的地址：

- `druid.metadata.storage.connector.connectURI`
- `druid.metadata.storage.connector.host`

在生产部署中，我们建议运行一个带复制功能的专用元数据存储，例如 MySQL 或 PostgreSQL，并与 Druid 服务器分开部署。

[MySQL 扩展](../development/extensions-core/mysql.md)和 [PostgreSQL 扩展](../development/extensions-core/postgresql.md)文档中介绍了扩展的配置方法和数据库的初始设置。

### 深度存储 {#deep-storage}

Druid 依赖分布式文件系统或大对象（blob）存储来存储数据。最
常用的深度存储实现是 S3（在 AWS 用户中很流行）和 HDFS（如果你
已经部署了 Hadoop，则很常用）。

#### S3 {#s3}

在 `conf/druid/cluster/_common/common.runtime.properties` 中：

- 将 "druid-s3-extensions" 添加到 `druid.extensions.loadList`。

- 注释掉 "Deep Storage" 和 "Indexing service logs" 下的本地存储配置。

- 取消注释 "Deep Storage" 和 "Indexing service logs" 中 "For S3" 部分的配置，并设置合适的值。

完成后，你应该已经做了以下更改：

```
druid.extensions.loadList=["druid-s3-extensions"]

#druid.storage.type=local
#druid.storage.storageDirectory=var/druid/segments

druid.storage.type=s3
druid.storage.bucket=your-bucket
druid.storage.baseKey=druid/segments
druid.s3.accessKey=...
druid.s3.secretKey=...

#druid.indexer.logs.type=file
#druid.indexer.logs.directory=var/druid/indexing-logs

druid.indexer.logs.type=s3
druid.indexer.logs.s3Bucket=your-bucket
druid.indexer.logs.s3Prefix=druid/indexing-logs
```

更多信息请参阅 [S3 扩展](../development/extensions-core/s3.md)文档。

#### HDFS {#hdfs}

在 `conf/druid/cluster/_common/common.runtime.properties` 中：

- 将 "druid-hdfs-storage" 添加到 `druid.extensions.loadList`。

- 注释掉 "Deep Storage" 和 "Indexing service logs" 下的本地存储配置。

- 取消注释 "Deep Storage" 和 "Indexing service logs" 中 "For HDFS" 部分的配置，并设置合适的值。

完成后，你应该已经做了以下更改：

```
druid.extensions.loadList=["druid-hdfs-storage"]

#druid.storage.type=local
#druid.storage.storageDirectory=var/druid/segments

druid.storage.type=hdfs
druid.storage.storageDirectory=/druid/segments

#druid.indexer.logs.type=file
#druid.indexer.logs.directory=var/druid/indexing-logs

druid.indexer.logs.type=hdfs
druid.indexer.logs.directory=/druid/indexing-logs
```

此外：

- 将 Hadoop 配置 XML 文件（core-site.xml、hdfs-site.xml、yarn-site.xml、
mapred-site.xml）放到 Druid 进程的 classpath 中。你可以将它们复制到
`conf/druid/cluster/_common/` 来实现这一点。

更多信息请参阅 [HDFS 扩展](../development/extensions-core/hdfs.md)文档。

## 配置 Zookeeper 连接 {#configure-zookeeper-connection}

在生产集群中，我们建议使用一个以 quorum 方式运行的专用 ZK 集群，并与 Druid 服务器分开部署。

在 `conf/druid/cluster/_common/common.runtime.properties` 中，将
`druid.zk.service.host` 设置为一个[连接字符串](https://zookeeper.apache.org/doc/current/zookeeperProgrammers.html)，
其中包含以逗号分隔的 host:port 对列表，每一对对应 ZK quorum 中的一台 ZooKeeper 服务器。
（例如 "127.0.0.1:4545" 或 "127.0.0.1:3000,127.0.0.1:3001,127.0.0.1:3002"）

你也可以选择在主服务器上运行 ZK，而不使用专用的 ZK 集群。如果这样做，我们建议部署 3 台主服务器，以便组成 ZK quorum。

## 配置调优 {#configuration-tuning}

### 从单服务器部署迁移 {#migrating-from-a-single-server-deployment-1}

#### 主服务器 {#master}

如果你使用的是[单服务器部署示例](../operations/single-server.md)中的示例配置，这些示例会把 Coordinator 和 Overlord 进程合并为一个进程。

`conf/druid/cluster/master/coordinator-overlord` 下的示例配置同样合并了 Coordinator 和 Overlord 进程。

你可以将单服务器部署中现有的 `coordinator-overlord` 配置复制到 `conf/druid/cluster/master/coordinator-overlord`。

#### 数据服务器 {#data}

假设我们要从一个拥有 32 个 CPU 和 256GiB 内存的单服务器部署迁移。在旧部署中，Historical 和 Middle Manager 使用了以下配置：

Historical（单服务器）

```
druid.processing.buffer.sizeBytes=500MiB
druid.processing.numMergeBuffers=8
druid.processing.numThreads=31
```

Middle Manager（单服务器）

```
druid.worker.capacity=8
druid.indexer.fork.property.druid.processing.numMergeBuffers=2
druid.indexer.fork.property.druid.processing.buffer.sizeBytes=100MiB
druid.indexer.fork.property.druid.processing.numThreads=1
```

在集群部署中，我们可以选择一个拆分因子（本例中为 2），部署 2 台各有 16 个 CPU 和 128GiB 内存的数据服务器。需要调整的配置如下：

Historical

- `druid.processing.numThreads`：根据新硬件设置为 `(num_cores - 1)`
- `druid.processing.numMergeBuffers`：将单服务器部署中的旧值除以拆分因子
- `druid.processing.buffer.sizeBytes`：保持不变

Middle Manager：

- `druid.worker.capacity`：将单服务器部署中的旧值除以拆分因子
- `druid.indexer.fork.property.druid.processing.numMergeBuffers`：保持不变
- `druid.indexer.fork.property.druid.processing.buffer.sizeBytes`：保持不变
- `druid.indexer.fork.property.druid.processing.numThreads`：保持不变

拆分后得到的配置如下：

新的 Historical（位于 2 台数据服务器上）

```
druid.processing.buffer.sizeBytes=500MiB
druid.processing.numMergeBuffers=4
druid.processing.numThreads=15
```

新的 Middle Manager（位于 2 台数据服务器上）

```
druid.worker.capacity=4
druid.indexer.fork.property.druid.processing.numMergeBuffers=2
druid.indexer.fork.property.druid.processing.buffer.sizeBytes=100MiB
druid.indexer.fork.property.druid.processing.numThreads=1
```

#### 查询服务器 {#query}

只要新硬件的规格合适，你就可以将现有的 Broker 和 Router 配置复制到 `conf/druid/cluster/query` 下的相应目录中，无需任何修改。

### 全新部署 {#fresh-deployment-1}

如果你使用的是上面描述的示例集群：
- 1 台主服务器（m5.2xlarge）
- 2 台数据服务器（i3.4xlarge）
- 1 台查询服务器（m5.2xlarge）

`conf/druid/cluster` 下的配置已经针对这些硬件调整好规格，对于一般使用场景，你无需再做进一步修改。

如果你选择了不同的硬件，[基本集群调优指南](../operations/basic-cluster-tuning.md)可以帮助你确定配置的规格。

## 开放端口（如果使用防火墙） {#open-ports-if-using-a-firewall}

如果你使用防火墙或其他只允许特定端口流量的系统，请允许
以下端口的入站连接：

### 主服务器 {#master-server-2}
- 1527（Derby 元数据存储；如果你使用 MySQL 或 PostgreSQL 等独立的元数据存储，则不需要）
- 2181（ZooKeeper；如果你使用独立的 ZooKeeper 集群，则不需要）
- 8081（Coordinator）
- 8090（Overlord）

### 数据服务器 {#data-server-2}
- 8083（Historical）
- 8091、8100&ndash;8199（Druid Middle Manager；如果 `druid.worker.capacity` 设置得非常高，可能需要使用高于 8199 的端口）

### 查询服务器 {#query-server-2}
- 8082（Broker）
- 8088（Router，如果使用）

:::info
 在生产环境中，我们建议将 ZooKeeper 和元数据存储部署在各自的专用硬件上，
 而不是部署在主服务器上。
:::

## 启动主服务器 {#start-master-server}

将 Druid 发行版和你编辑过的配置复制到主服务器上。

如果你一直在本地机器上编辑配置，可以使用 *rsync* 来复制：

```bash
rsync -az apache-druid-39.0.0/ MASTER_SERVER:apache-druid-39.0.0/
```

### 主服务器上不运行 Zookeeper {#no-zookeeper-on-master}

在发行版根目录下运行以下命令启动主服务器：

```
bin/start-cluster-master-no-zk-server
```

### 主服务器上运行 Zookeeper {#with-zookeeper-on-master}

如果你计划在主服务器上运行 ZK，请先按照你计划的 ZK 运行方式更新 `conf/zoo.cfg`。然后，
可以使用以下命令同时启动主服务器进程和 ZK：

```
bin/start-cluster-master-with-zk-server
```

:::info
 在生产环境中，我们同样建议在专用硬件上运行 ZooKeeper 集群。
:::

## 启动数据服务器 {#start-data-server}

将 Druid 发行版和你编辑过的配置复制到数据服务器上。

在发行版根目录下运行以下命令启动数据服务器：

```
bin/start-cluster-data-server
```

你可以根据需要添加更多数据服务器。

:::info
 对于资源分配需求复杂的集群，你可以将 Historical 和 Middle Manager 拆开，分别对各个组件进行扩展。
 这样还可以利用 Druid 内置的 Middle Manager 自动扩缩容功能。
:::

## 启动查询服务器 {#start-query-server}

将 Druid 发行版和你编辑过的配置复制到查询服务器上。

在发行版根目录下运行以下命令启动查询服务器：

```
bin/start-cluster-query-server
```

你可以根据查询负载添加更多查询服务器。如果增加了查询服务器的数量，请务必按照[基本集群调优指南](../operations/basic-cluster-tuning.md)中的说明，调整 Historical 和任务上的连接池。

## 加载数据 {#loading-data}

恭喜，你现在拥有了一个 Druid 集群！下一步是根据你的使用场景，了解将数据加载到
Druid 的推荐方式。请阅读[加载数据](../ingestion/index.md)了解更多信息。
