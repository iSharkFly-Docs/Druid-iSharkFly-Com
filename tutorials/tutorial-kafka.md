---
title: "从 Apache Kafka 加载流式数据"
sidebar_label: "从 Apache Kafka 加载"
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

# 从 Apache Kafka 加载流式数据

本教程介绍如何使用 Druid 的 Kafka 索引服务，将 Kafka 流中的数据加载到 Apache&circledR; Druid 中。

本教程将引导你把来自 [Koalas to the Max](https://www.koalastothemax.com/) 游戏的嵌套点击流示例数据加载到 Kafka topic 中，然后再将这些数据摄取到 Druid。

## 前提条件 {#prerequisites}

在按照本教程操作之前，请按照[快速入门](index.md)中的说明，使用[自动单机配置](../operations/single-server.md)下载 Druid，并让它在你的本地机器上运行。你不需要事先加载任何数据。

## 下载并启动 Kafka {#download-and-start-kafka}

[Apache Kafka&circledR;](http://kafka.apache.org/) 是一种高吞吐量的消息总线，能很好地与 Druid 配合使用。本教程使用 Kafka 2.7.0。

1. 在终端中运行以下命令下载 Kafka：

   ```bash
   curl -O https://archive.apache.org/dist/kafka/2.7.0/kafka_2.13-2.7.0.tgz
   tar -xzf kafka_2.13-2.7.0.tgz
   cd kafka_2.13-2.7.0
   ```
2. 如果你用于本教程的机器上已经在运行 Kafka，请删除或重命名 `/tmp` 下的 `kafka-logs` 目录。
   
:::info
 Druid 和 Kafka 都依赖 [Apache&circledR; ZooKeeper](https://zookeeper.apache.org/) 来协调和管理服务。由于 Druid 已经在运行，Kafka 启动时会连接到 Druid 的 ZooKeeper 实例。<br />

 在 Druid 和 Kafka 运行在不同机器上的生产环境中，请先[启动 Kafka 的 ZooKeeper](https://kafka.apache.org/quickstart)，再启动 Kafka broker。
:::

3. 在 Kafka 根目录下运行以下命令启动 Kafka broker：

   ```bash
   ./bin/kafka-server-start.sh config/server.properties
   ```

4. 打开一个新的终端窗口，进入 Kafka 根目录，运行以下命令创建名为 `kttm` 的 Kafka topic：

   ```bash
   ./bin/kafka-topics.sh --create --topic kttm --bootstrap-server localhost:9092
   ```

   成功添加 topic 后，Kafka 会返回消息：`Created topic kttm`。

## 将数据加载到 Kafka {#load-data-into-kafka}

在本节中，你将把示例数据下载到教程目录，并将数据发送到 Kafka topic。

1. 在 Kafka 根目录下，为示例数据创建一个目录：

   ```bash
   mkdir sample-data
   ```

2. 将示例数据下载到新目录并解压：

   ```bash
   (cd sample-data && curl -O https://static.imply.io/example-data/kttm-nested-v2/kttm-nested-v2-2019-08-25.json.gz)
   ```

3. 在 Kafka 根目录下运行以下命令，将示例事件发送到 `kttm` Kafka topic：

   ```bash
   export KAFKA_OPTS="-Dfile.encoding=UTF-8"
   gzcat ./sample-data/kttm-nested-v2-2019-08-25.json.gz | ./bin/kafka-console-producer.sh --broker-list localhost:9092 --topic kttm
   ```

## 将数据加载到 Druid {#load-data-into-druid}

现在 Kafka topic 中已经有了数据，你可以使用 Druid 的 Kafka 索引服务将这些数据摄取到 Druid 中。

为此，你可以使用 Druid 控制台的数据加载器，也可以提交 supervisor 规范。按照下面的步骤分别尝试这两种方法。

### 使用控制台数据加载器加载数据 {#load-data-with-the-console-data-loader}

Druid 控制台数据加载器会通过若干个页面引导你配置 supervisor 规范的各个部分，然后创建一个摄取任务来摄取 Kafka 数据。

使用控制台数据加载器的步骤如下：

1. 访问 [localhost:8888](http://localhost:8888)，点击 **Load data > Streaming**（加载数据 > 流式）。

   ![数据加载器初始页面](../en/assets/tutorial-kafka-data-loader-01.png "Data loader init")

2. 点击 **Apache Kafka**，然后点击 **Connect data**（连接数据）。

3. 输入 `localhost:9092` 作为 bootstrap 服务器，输入 `kttm` 作为 topic，然后点击 **Apply**（应用），确认能看到类似下面的数据：

   ![数据加载器示例数据](../en/assets/tutorial-kafka-data-loader-02.png "Data loader sample")

4. 点击 **Next: Parse data**（下一步：解析数据）。

   ![数据加载器解析数据](../en/assets/tutorial-kafka-data-loader-03.png "Data loader parse data")

   数据加载器会自动尝试确定数据的正确输入格式。对于示例数据，它选择的输入格式是 `json`。你可以尝试不同的选项，预览 Druid 如何解析你的数据。

5. 在选中 `json` 输入格式的情况下，点击 **Next: Parse time**（下一步：解析时间）。你可能需要先点击 **Apply**。

   ![数据加载器解析时间](../en/assets/tutorial-kafka-data-loader-04.png "Data loader parse time")

   Druid 的架构要求你指定一个主时间戳列。Druid 会把时间戳存储在 Druid 数据源的 `__time` 列中。
   在生产环境中，如果你的数据中没有时间戳，可以将 **Parse timestamp from:** 设为 `None`，以使用占位值。

   对于示例数据，数据加载器会选择原始数据中的 `timestamp` 列作为主时间列。

6. 点击三次 **Next: ...**，跳过 **Transform**（转换）和 **Filter**（过滤）步骤，进入 **Configure schema**（配置 schema）。这两个步骤中你无需输入任何内容，因为应用转换和过滤器不在本教程的讨论范围内。

   ![数据加载器 schema](../en/assets/tutorial-kafka-data-loader-05.png "Data loader schema")

7. 在 **Configure schema** 步骤中，你可以为列选择数据类型，并配置要摄取到 Druid 的[维度](../ingestion/schema-model.md#dimensions)和[指标](../ingestion/schema-model.md#metrics)。控制台会替你完成大部分工作。注意，维度 `event`、`agent` 和 `geo_ip` 的类型是 `json`。

8.  点击 **Next: Partition**（下一步：分区），配置 Druid 如何将数据划分为段。

    ![数据加载器分区](../en/assets/tutorial-kafka-data-loader-06.png "Data loader partition")

9.  将 **Segment granularity**（段粒度）设为 `day`。由于这是一个很小的数据集，无需做其他调整。点击 **Next: Tune**（下一步：调优），对 Druid 摄取数据的方式进行微调。
   
    ![数据加载器调优](../en/assets/tutorial-kafka-data-loader-07.png "Data loader tune")

10. 在 **Input tuning** 中，将 **Use earliest offset** 设为 `True`&mdash;这一点非常重要，因为你需要从流的起始位置开始消费数据。这里没有其他需要修改的地方，点击 **Next: Publish**（下一步：发布）。

    ![数据加载器发布](../en/assets/tutorial-kafka-data-loader-08.png "Data loader publish")

11. 将数据源命名为 `kttm-kafka`，然后点击 **Next: Edit spec**（下一步：编辑规范）查看你的规范。

    ![数据加载器规范](../en/assets/tutorial-kafka-data-loader-09.png "Data loader spec")

    控制台会展示你构建好的规范。你可以点击规范上方的按钮回到前面的步骤进行修改，并查看这些修改如何更新规范。你也可以直接编辑规范，并在前面的步骤中看到对应的变化。
   
12. 点击 **Submit**（提交）创建摄取任务。

    Druid 会显示任务视图，并聚焦在新创建的 supervisor 上。

    任务视图会自动刷新，请等待 supervisor 启动任务。当 Druid 开始摄取数据时，状态会从 **Pending** 变为 **Running**。

    ![任务视图](../en/assets/tutorial-kafka-data-loader-10.png "Tasks view")

13. 从页面顶部导航到 **Datasources**（数据源）视图。

    ![数据源视图](../en/assets/tutorial-kafka-data-loader-11.png "Datasource view")

    当 `kttm-kafka` 数据源出现在这里时，你就可以查询它了。详情请参阅[查询数据](#query-your-data)。

:::info
 如果一分钟后数据源仍未出现，可能是你没有将 supervisor 设置为从流的起始位置读取数据，即 **Tune** 步骤中的 `Use earliest offset` 设置。请进入 **Ingestion** 页面，使用 **Actions(...)** 菜单终止该 supervisor。然后重新[加载示例数据](#load-data-with-the-console-data-loader)，并在进行到 **Tune** 步骤时应用正确的设置。
:::

### 提交 supervisor 规范 {#submit-a-supervisor-spec}

除了使用数据加载器，你也可以向 Druid 提交 supervisor 规范。可以在控制台中提交，也可以使用 Druid API 提交。

#### 使用控制台 {#use-the-console}

使用 Druid 控制台提交 supervisor 规范的步骤如下：

1. 在控制台中点击 **Ingestion**（摄取），然后点击刷新按钮旁边的省略号，选择 **Submit JSON supervisor**（提交 JSON supervisor）。

2. 将以下规范粘贴到 JSON 窗口中，然后点击 **Submit**。
   ```json
   {
     "type": "kafka",
     "spec": {
       "ioConfig": {
         "type": "kafka",
         "consumerProperties": {
           "bootstrap.servers": "localhost:9092"
         },
         "topic": "kttm",
         "inputFormat": {
           "type": "json"
         },
         "useEarliestOffset": true
       },
       "tuningConfig": {
         "type": "kafka"
       },
       "dataSchema": {
         "dataSource": "kttm-kafka-supervisor-console",
         "timestampSpec": {
           "column": "timestamp",
           "format": "iso"
         },
         "dimensionsSpec": {
           "dimensions": [
             "session",
             "number",
             "client_ip",
             "language",
             "adblock_list",
             "app_version",
             "path",
             "loaded_image",
             "referrer",
             "referrer_host",
             "server_ip",
             "screen",
             "window",
             {
               "type": "long",
               "name": "session_length"
             },
             "timezone",
             "timezone_offset",
             {
               "type": "json",
               "name": "event"
             },
             {
               "type": "json",
               "name": "agent"
             },
             {
               "type": "json",
               "name": "geo_ip"
             }
           ]
         },
         "granularitySpec": {
           "queryGranularity": "none",
           "rollup": false,
           "segmentGranularity": "day"
         }
       }
     }
   }
   ```


   这会启动 supervisor&mdash;supervisor 会派生出若干任务，开始监听传入的数据。

3. 在控制台主页点击 **Tasks**（任务）监控作业状态。该规范会将 `kttm` topic 中的数据写入名为 `kttm-kafka-supervisor-console` 的数据源。

#### 使用 API {#use-the-api}

你也可以使用 Druid API 提交 supervisor 规范。

1. 运行以下命令下载示例规范：

   ```bash
   curl -o kttm-kafka-supervisor.json https://raw.githubusercontent.com/apache/druid/master/docs/assets/files/kttm-kafka-supervisor.json
   ```

2. 运行以下命令提交 `kttm-kafka-supervisor.json` 文件中的规范：

    ```bash
    curl -X POST -H 'Content-Type: application/json' -d @kttm-kafka-supervisor.json http://localhost:8081/druid/indexer/v1/supervisor
    ```

    Druid 成功创建 supervisor 后，你会收到一个包含 supervisor ID 的响应：`{"id":"kttm-kafka-supervisor-api"}`。

3. 在控制台主页点击 **Tasks** 监控作业状态。该规范会将 `kttm` topic 中的数据写入名为 `kttm-kafka-supervisor-api` 的数据源。

## 查询数据 {#query-your-data}

数据发送到 Kafka 流之后，即可立即在 Druid 中查询。在 Druid 控制台中点击 **Query**（查询），即可对数据源运行 SQL 查询。

由于本教程摄取的数据集很小，你可以运行查询 `SELECT * FROM "kttm-kafka"`，返回所创建数据集中的全部数据。

![查询视图](../en/assets/tutorial-kafka-data-loader-12.png "Query view")

请参阅[查询数据教程](../tutorials/tutorial-query.md)，对新加载的数据运行一些示例查询。

## 延伸阅读 {#further-reading}

更多信息请参阅以下主题：

- [Apache Kafka 摄取](../ingestion/kafka-ingestion.md)：介绍如何从 Kafka 流加载数据，以及如何为 Druid 维护 Kafka supervisor。
