---
title: "本地快速入门"
sidebar_label: "本地快速入门"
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

# 本地快速入门

本快速入门将帮助你安装 Apache&circledR; Druid，并介绍 Druid 的摄取和查询功能。完成本教程需要一台至少有 6 GiB 内存的机器。

在本快速入门中，你将：
- 安装 Druid
- 启动 Druid 服务
- 使用 SQL 摄取和查询数据

Druid 支持多种摄取方式。完成本教程后，请参阅
[摄取](../ingestion/index.md)页面，确定哪种摄取方式最适合你。

## 前提条件 {#prerequisites}

你可以在配置相对一般的机器上完成以下步骤，例如一台有 6 GiB 内存的工作站或虚拟服务器。

安装所用机器的软件要求如下：

* Linux、Mac OS X 或其他类 Unix 操作系统（不支持 Windows）
* [Java 25](../operations/java.md)
* Python 3 
* Perl 5

必须能够使用 Java：要么 Java 在你的 path 中，要么设置了 `JAVA_HOME` 或 `DRUID_JAVA_HOME` 环境变量之一。
你可以运行 `apache-druid-39.0.0/bin/verify-java` 来验证你的环境是否满足 Java 要求。

在安装生产环境的 Druid 实例之前，请务必阅读[安全
概述](../operations/security-overview.md)。一般来说，应避免以 root 用户身份运行 Druid，可以考虑创建一个
专门用于运行 Druid 的用户账号。  

## 安装 Druid {#install-druid}

从 Apache Druid 下载 [\{\{DRUIDVERSION}} 发行版](https://druid.apache.org/downloads/)。 

在终端中解压文件，并进入发行版目录：

```bash
tar -xzf apache-druid-39.0.0-bin.tar.gz
cd apache-druid-39.0.0
```

发行版目录中包含 `LICENSE` 和 `NOTICE` 文件，以及存放可执行文件、配置文件、示例数据等内容的子目录。

## 启动 Druid 服务 {#start-up-druid-services}

使用自动单机配置启动 Druid 服务。
该配置包含适用于本教程的默认设置。

你可以在 `conf/druid/auto` 下的配置文件中查看这些默认设置。

在 `apache-druid-39.0.0` 包的根目录下运行以下命令：

```bash
./bin/start-druid
```

该命令会启动 ZooKeeper 和各个 Druid 服务的实例。
例如：

```bash
$ ./bin/start-druid
[Tue Nov 29 16:31:06 2022] Starting Apache Druid.
[Tue Nov 29 16:31:06 2022] Open http://localhost:8888/ in your browser to access the web console.
[Tue Nov 29 16:31:06 2022] Or, if you have enabled TLS, use https on port 9088.
[Tue Nov 29 16:31:06 2022] Starting services with log directory [/apache-druid-39.0.0/log].
[Tue Nov 29 16:31:06 2022] Running command[zk]: bin/run-zk conf
[Tue Nov 29 16:31:06 2022] Running command[broker]: bin/run-druid broker /apache-druid-39.0.0/conf/druid/single-server/quickstart '-Xms1187m -Xmx1187m -XX:MaxDirectMemorySize=791m'
[Tue Nov 29 16:31:06 2022] Running command[router]: bin/run-druid router /apache-druid-39.0.0/conf/druid/single-server/quickstart '-Xms128m -Xmx128m'
[Tue Nov 29 16:31:06 2022] Running command[coordinator-overlord]: bin/run-druid coordinator-overlord /apache-druid-39.0.0/conf/druid/single-server/quickstart '-Xms1290m -Xmx1290m'
[Tue Nov 29 16:31:06 2022] Running command[historical]: bin/run-druid historical /apache-druid-39.0.0/conf/druid/single-server/quickstart '-Xms1376m -Xmx1376m -XX:MaxDirectMemorySize=2064m'
[Tue Nov 29 16:31:06 2022] Running command[middleManager]: bin/run-druid middleManager /apache-druid-39.0.0/conf/druid/single-server/quickstart '-Xms64m -Xmx64m' '-Ddruid.worker.capacity=2 -Ddruid.indexer.runner.javaOptsArray=["-server","-Duser.timezone=UTC","-Dfile.encoding=UTF-8","-XX:+ExitOnOutOfMemoryError","-Djava.util.logging.manager=org.apache.logging.log4j.jul.LogManager","-Xms256m","-Xmx256m","-XX:MaxDirectMemorySize=256m"]'
```

Druid 最多可能使用系统总可用内存的 80%。
如需显式设置 Druid 可用的总内存，请为内存参数传入一个值，例如 `./bin/start-druid -m 16g`。 

Druid 将所有持久化状态数据（例如集群的元数据存储和数据段）保存在 `apache-druid-39.0.0/var` 中。
每个服务都会写入 `apache-druid-39.0.0/log` 下的一个日志文件。

任何时候，你都可以删除整个 `var` 目录，将 Druid 恢复到刚安装完成时的初始状态。例如，在做不同的 Druid 教程之间或者完成实验之后，你可能希望这样做，以便从一个全新的实例开始。 

任何时候要停止 Druid，在终端中按 CTRL+C 即可。这会退出 `bin/start-druid` 脚本并终止所有 Druid 进程。

## 打开 Web 控制台 {#open-the-web-console}

启动 Druid 服务后，在 [http://localhost:8888](http://localhost:8888) 打开 [Web 控制台](../operations/web-console.md)。 

![Web 控制台](../en/assets/tutorial-quickstart-01.png "Web 控制台")

所有 Druid 服务可能需要几秒钟才能完成启动，其中包括提供控制台的 [Druid Router](../design/router.md)。如果在启动完成之前就尝试打开 Web 控制台，浏览器中可能会出现错误。请稍等片刻再试。

在本快速入门中，你将使用 Web 控制台执行摄取。MSQ 任务引擎专门使用 **Query**（查询）视图来编辑和运行 SQL 查询。
有关 **Query** 视图与多阶段查询架构及 MSQ 任务引擎相关功能的完整介绍，请参阅 [UI 使用指南](../operations/web-console.md)。

## 加载数据 {#load-data}

Druid 发行版自带了可用于测试的示例数据集 `wikiticker-2015-09-12-sampled.json.gz`。该示例数据集位于 Druid 根目录下的 `quickstart/tutorial/` 文件夹中，内容是某一天的 Wikipedia 页面编辑记录。 

按照以下步骤加载 Wikipedia 示例数据集：

1. 在 **Query** 视图中，点击 **Connect external data**（连接外部数据）。
2. 选择 **Local disk**（本地磁盘）图块，并输入以下值：

   - **Base directory**：`quickstart/tutorial/`

   - **File filter**：`wikiticker-2015-09-12-sampled.json.gz` 

   ![数据位置](../en/assets/tutorial-quickstart-02.png "数据位置")

   UI 允许分别输入基础目录和[通配符文件过滤器](https://commons.apache.org/proper/commons-io/apidocs/org/apache/commons/io/filefilter/WildcardFileFilter.html)，这样你就可以一次指定多个要摄取的文件。

3. 点击 **Connect data**。 
4. 在 **Parse**（解析）页面上，你可以查看原始数据，并在将数据加载到 Druid 之前执行以下可选操作： 
   - 展开某一行，查看对应的源数据。
   - 从 **Input format** 选项中选择，自定义数据的处理方式。
   - 调整数据的主时间戳列。
   Druid 要求数据具有一个主时间戳列（内部存储在名为 `__time` 的列中）。
   如果你的数据集没有时间戳，Druid 会使用默认值 `1970-01-01 00:00:00`。

   ![数据示例](../en/assets/tutorial-quickstart-03.png "数据示例")

5. 点击 **Done**。你会回到 **Query** 视图，其中显示了新生成的查询。
   该查询会将示例数据插入名为 `wikiticker-2015-09-12-sampled` 的表中。

   <details>
   <summary>显示查询</summary>

   ```sql
   REPLACE INTO "wikiticker-2015-09-12-sampled" OVERWRITE ALL
   WITH input_data AS (SELECT *
   FROM TABLE(
     EXTERN(
       '{"type":"local","baseDir":"quickstart/tutorial/","filter":"wikiticker-2015-09-12-sampled.json.gz"}',
       '{"type":"json"}',
       '[{"name":"time","type":"string"},{"name":"channel","type":"string"},{"name":"cityName","type":"string"},{"name":"comment","type":"string"},{"name":"countryIsoCode","type":"string"},{"name":"countryName","type":"string"},{"name":"isAnonymous","type":"string"},{"name":"isMinor","type":"string"},{"name":"isNew","type":"string"},{"name":"isRobot","type":"string"},{"name":"isUnpatrolled","type":"string"},{"name":"metroCode","type":"long"},{"name":"namespace","type":"string"},{"name":"page","type":"string"},{"name":"regionIsoCode","type":"string"},{"name":"regionName","type":"string"},{"name":"user","type":"string"},{"name":"delta","type":"long"},{"name":"added","type":"long"},{"name":"deleted","type":"long"}]'
        )
      ))
   SELECT
     TIME_PARSE("time") AS __time,
     channel,
     cityName,
     comment,
     countryIsoCode,
     countryName,
     isAnonymous,
     isMinor,
     isNew,
     isRobot,
     isUnpatrolled,
     metroCode,
     namespace,
     page,
     regionIsoCode,
     regionName,
     user,
     delta,
     added,
     deleted
   FROM input_data
   PARTITIONED BY DAY
   ```
   </details>

6. 你还可以点击 **Preview**（预览），在摄取之前查看数据的大致样貌。
7. 编辑查询的第一行，将默认的目标数据源名称从 `wikiticker-2015-09-12-sampled` 改为 `wikipedia`。
8. 点击 **Run** 执行查询。任务可能需要一两分钟才能完成。完成后，任务会显示其运行时长以及插入表中的行数。该视图设置为自动刷新，因此你无需刷新浏览器即可看到状态变化。

    ![运行查询](../en/assets/tutorial-quickstart-04.png "运行查询")

   任务成功表示 Druid 数据服务器已经获取了一个或多个段。

## 查询数据 {#query-data}

摄取作业完成后，就可以查询数据了。 

在 **Query** 视图中运行以下查询，列出排名靠前的频道：

```sql
SELECT
  channel,
  COUNT(*)
FROM "wikipedia"
GROUP BY channel
ORDER BY COUNT(*) DESC
```

![Query 视图](../en/assets/tutorial-quickstart-05.png "Query 视图")

恭喜！只用了一个快速入门，你就完成了从下载 Druid 到使用 MSQ 任务引擎查询数据的全过程。

## 后续步骤 {#next-steps}

更多信息请参阅以下主题：

* [Druid SQL 概述](../querying/sql.md)或[查询教程](./tutorial-query.md)：了解如何查询你刚刚摄取的数据。
* [摄取概述](../ingestion/index.md)：了解摄取更多数据的各种方式。
* [教程：使用 SQL 加载文件](./tutorial-msq-extern.md)：了解如何生成将外部数据加载到 Druid 数据源中的 SQL 查询。
* [教程：使用原生批量摄取加载数据](tutorial-batch-native.md)：使用 Druid 的原生批量摄取功能加载和查询数据。
* [教程：从 Apache Kafka 加载流数据](./tutorial-kafka.md)：从 Kafka topic 加载流式数据。
* [扩展](../configuration/extensions.md)：了解 Druid 扩展的详细信息。

请记住，停止 Druid 服务后，下次你可以删除 Druid 根目录下的 `var` 目录，然后重新运行 `bin/start-druid` 脚本，以全新状态启动。在使用其他数据摄取教程之前，你可能需要这样做，因为这些教程使用的是同一个 Wikipedia 数据源。
