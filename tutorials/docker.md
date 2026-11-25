---
title: "使用 Docker 运行"
sidebar_label: "使用 Docker 运行"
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

# 使用 Docker 运行

本快速入门将引导你从 [Docker Hub](https://hub.docker.com/r/apache/druid) 下载 Apache&circledR; Druid 镜像，并使用 [Docker](https://www.docker.com/get-started) 和 [Docker Compose](https://docs.docker.com/compose/) 将其部署到单台机器上。
完成初始设置后，集群就可以加载数据了。

在开始本快速入门之前，建议先阅读 [Druid 概述](../design/index.md)和[摄取概述](../ingestion/index.md)，因为教程中会引用这些页面讨论的概念。熟悉 [Docker](https://www.docker.com/get-started) 也会有所帮助。

本教程假设你将从 GitHub 下载所需文件。这些文件在 Druid 安装包和 Druid 源码中也都能找到。

## 前提条件 {#prerequisites}

* [Docker](https://www.docker.com/get-started)

### Docker 内存要求 {#docker-memory-requirements}

默认的 `docker-compose.yml` 会启动八个容器：Zookeeper、PostgreSQL，以及六个基于 [micro quickstart 配置](../operations/single-server.md#single-server-reference-configurations-deprecated)的 Druid 容器。
每个 Druid 服务都配置为最多使用 7 GiB 内存（6 GiB 直接内存和 1 GiB 堆内存）。不过，快速入门并不会用满所有可用内存。

在这种设置下，Docker 至少需要为 Druid 集群提供 6 GiB 可用内存。如果你在 Mac OS 上使用 Docker Desktop，请在 [Docker Desktop 偏好设置](https://docs.docker.com/desktop/mac/)中调整内存设置。如果遇到错误码为 137 的崩溃，很可能是分配给 Docker 的内存不足。

你可以修改 Docker [`environment`](#environment-file) 中 `DRUID_SINGLE_NODE_CONF` 的值，以使用不同的单服务器模式。例如，要使用 nano quickstart：`DRUID_SINGLE_NODE_CONF=nano-quickstart`。


## 快速开始 {#getting-started}

创建一个目录，用于存放 Druid 的 Docker 文件。

Druid 源码中包含[一个 `docker-compose.yml` 示例](https://github.com/apache/druid/blob/39.0.0/distribution/docker/docker-compose.yml)，它会从 Docker Hub 拉取镜像，适合作为示例环境，用来试验基于 Docker 的 Druid 配置和部署。请将该文件[下载](https://raw.githubusercontent.com/apache/druid/39.0.0/distribution/docker/docker-compose.yml)到上面创建的目录中。

### Compose 文件 {#compose-file}

示例 `docker-compose.yml` 会为每个 Druid 服务创建一个容器，同时还会创建 ZooKeeper 容器，以及一个用作元数据存储的 PostgreSQL 容器。

它还会创建一个名为 `druid_shared` 的命名卷作为深度存储，用于在 Druid 服务之间保存和共享段及任务日志。该卷在容器中挂载为 `opt/shared`。

### 环境文件 {#environment-file}

Druid 的 `docker-compose.yml` 示例使用一个[环境文件](https://docs.docker.com/compose/environment-variables/#the-env_file-configuration-option)来指定完整的 Druid 配置，其中包括[配置](#configuration)一节所述的环境变量。该文件默认名为 `environment`，并且必须与 `docker-compose.yml` 文件位于同一目录。请将示例 `environment` 文件[下载](https://raw.githubusercontent.com/apache/druid/39.0.0/distribution/docker/environment)到上面创建的目录中。该文件中的选项非常适合试用 Druid 和学习本教程。

单文件方式不足以满足生产系统的需要。我们建议改用 `DRUID_COMMON_CONFIG` 和 `DRUID_CONFIG_${service}`，或者使用专门定制的、针对各个服务的环境文件。

### 配置 {#configuration}

Druid Docker 容器通过在容器内设置的环境变量进行配置。Docker Compose 会将 `environment file` 中的值传入容器。这些变量还可以指定[标准 Druid 配置文件](../configuration/index.md)的路径，这些文件必须在容器内可用。

默认值适用于快速入门。生产系统通常需要修改这些默认值。

基本配置：

* `DRUID_MAXDIRECTMEMORYSIZE` -- 设置 Java 最大直接内存大小，默认为 6 GiB。
* `DRUID_XMX` -- 设置 Java `Xmx`，即最大堆大小，默认为 1 GB。

生产配置：

* `DRUID_CONFIG_COMMON` -- Druid 通用属性文件的完整路径
* `DRUID_CONFIG_${service}` -- Druid 服务属性文件的完整路径
* `JAVA_OPTS` -- 设置 Java 选项

日志配置：

* `DRUID_LOG4J` -- 原样设置整个 [`log4j.xml` 配置文件](https://logging.apache.org/log4j/2.x/manual/configuration.html#XML)。（[示例](https://github.com/apache/druid/blob/39.0.0/distribution/docker/environment#L51)）
* `DRUID_LOG_LEVEL` -- 覆盖默认的 [Log4j 日志级别](https://en.wikipedia.org/wiki/Log4j#Log4j_log_levels)
* `DRUID_SERVICE_LOG4J` -- 原样设置某个服务专用的整个 [`log4j.xml` 配置文件](https://logging.apache.org/log4j/2.x/manual/configuration.html#XML)。
* `DRUID_SERVICE_LOG_LEVEL` -- 覆盖服务专用 log4j 中默认的 [Log4j 日志级别](https://en.wikipedia.org/wiki/Log4j#Log4j_log_levels)。

高级内存配置：

* `DRUID_XMS` -- 设置 Java [`Xms`](https://docs.oracle.com/cd/E19900-01/819-4742/abeik/index.html)，即初始堆大小，默认为 1 GB。
* `DRUID_MAXNEWSIZE` -- 设置 [Java 最大新生代大小](https://docs.oracle.com/cd/E19900-01/819-4742/abeik/index.html)
* `DRUID_NEWSIZE` -- 设置 [Java 新生代大小](https://docs.oracle.com/cd/E19900-01/819-4742/abeik/index.html)

除了这些特殊的环境变量之外，在容器中启动 Druid 的脚本还会把所有以 `druid_` 前缀开头的环境变量用作命令行配置。例如，环境变量

`druid_metadata_storage_type=postgresql`

会被转换为容器中 Druid 进程的 Java 启动命令里的以下选项：

`-Ddruid.metadata.storage.type=postgresql`

注意，Druid 的控制台使用 8888 端口。Jupyter 和其他一些工具也使用这个端口。为避免冲突，你可以在 `docker-compose.yml` 文件的 [`ports`](https://github.com/apache/druid/blob/39.0.0/distribution/docker/docker-compose.yml#L129) 部分修改端口。例如，要将控制台暴露在主机的 9999 端口上：

```yaml
    container_name: router
    ...
    ports:
      - "9999:8888"
```

## 启动集群 {#launching-the-cluster}

使用 `cd` 进入包含配置文件的目录。这个目录就是你在上面创建的目录；如果你在本地安装了 Druid，也可以是 Druid 安装目录下的 `distribution/docker/`。

运行 `docker compose up` 启动集群并附加一个 shell，或者运行 `docker compose up -d` 在后台运行集群。

集群启动后，你可以通过 [http://localhost:8888](http://localhost:8888) 访问 [Web 控制台](../operations/web-console.md)。该 UI 由 [Druid Router 进程](../design/router.md)提供。

![Web 控制台](../en/assets/tutorial-quickstart-01.png "Web 控制台")

所有 Druid 进程需要几秒钟才能完全启动。如果在启动服务后立即打开控制台，可能会看到一些错误，可以放心忽略。

## 使用集群 {#using-the-cluster}

接下来你可以按照[快速入门](./index.md#load-data)继续操作。如需用于生产环境，请根据需要完善 `docker-compose.yml` 文件，添加其他外部服务依赖。

你可以使用 Docker 启动一个 shell 来查看 Druid 容器：

```sh
docker exec -ti <id> sh
```

其中 `<id>` 是通过 `docker ps` 查到的容器 ID。Druid 安装在 `/opt/druid` 中。读取上述环境变量并启动 Druid 的[脚本](https://github.com/apache/druid/blob/39.0.0/distribution/docker/druid.sh)位于 `/druid.sh`。

运行 `docker compose down` 可以关闭集群。你的数据会以一组 [Docker 卷](https://docs.docker.com/storage/volumes/)的形式持久保存，在重新启动 Druid 集群后仍然可用。

