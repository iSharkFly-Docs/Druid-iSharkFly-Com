---
title: "Protobuf"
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

# Protobuf

这个 Apache&circledR; Druid 扩展使 Druid 能够摄取并解析 Protobuf 数据格式。请确保在扩展加载列表中[加入](../../configuration/extensions.md#loading-extensions) `druid-protobuf-extensions`。

`druid-protobuf-extensions` 为[流式摄取](../../ingestion/index.md#streaming)提供了 [Protobuf 输入格式](../../ingestion/data-formats.md#protobuf)。详情请参阅相应文档。

## 示例：从 Kafka 加载 Protobuf 消息 {#example-load-protobuf-messages-from-kafka}

本示例演示如何从 Kafka 加载 Protobuf 消息。请先阅读[从 Kafka 加载教程](../../tutorials/tutorial-kafka.md)，更多详情请参阅 [Kafka 索引服务](../../ingestion/kafka-ingestion.md)文档。

本示例所用文件位于 Druid 目录下的 [`./examples/quickstart/protobuf`](https://github.com/apache/druid/tree/master/examples/quickstart/protobuf)。

在本示例中：
- Kafka broker 主机为 `localhost:9092`
- Kafka topic 为 `metrics_pb`
- 数据源名称为 `metrics-protobuf`

以下是本示例所用 “metrics” 数据模式的 JSON 示例。

```json
{
  "unit": "milliseconds",
  "http_method": "GET",
  "value": 44,
  "timestamp": "2017-04-06T02:36:22Z",
  "http_code": "200",
  "page": "/",
  "metricType": "request/latency",
  "server": "www1.example.com"
}
```

### Proto 文件 {#proto-file}

“metrics” 数据集对应的 proto 文件如下所示。你可以将 Protobuf `inputFormat` 与 proto 文件或 [Confluent Schema Registry](https://docs.confluent.io/platform/current/schema-registry/index.html) 配合使用。
```
syntax = "proto3";
message Metrics {
  string unit = 1;
  string http_method = 2;
  int32 value = 3;
  string timestamp = 4;
  string http_code = 5;
  string page = 6;
  string metricType = 7;
  string server = 8;
}
```

### 使用描述符文件时 {#when-using-a-descriptor-file}

接下来，我们使用 `protoc` Protobuf 编译器生成描述符文件，并将其保存为 `metrics.desc`。描述符文件必须位于类路径中，或者可以通过 URL 访问。在本示例中，描述符文件保存在 `/tmp/metrics.desc`，不过该文件也包含在示例文件中。在 Druid 安装目录下运行：

```
protoc -o /tmp/metrics.desc ./quickstart/protobuf/metrics.proto
```

### 使用 Schema Registry 时 {#when-using-schema-registry}

请确保你的 Schema Registry 版本高于 5.5。接下来，我们可以提交一个 schema，将其添加到注册表中：

```
POST /subjects/test/versions HTTP/1.1
Host: schemaregistry.example1.com
Accept: application/vnd.schemaregistry.v1+json, application/vnd.schemaregistry+json, application/json

{
    "schemaType": "PROTOBUF",
    "schema": "syntax = \"proto3\";\nmessage Metrics {\n  string unit = 1;\n  string http_method = 2;\n  int32 value = 3;\n string timestamp = 4;\n string http_code = 5;\n string page = 6;\n string metricType = 7;\n string server = 8;\n}\n"
}
```

此功能使用 Confluent 的 Protobuf 提供者，该提供者未包含在 Druid 发行版中，需要单独安装。你可以从 Confluent 仓库和 Maven Central 获取它及其依赖：
- https://packages.confluent.io/maven/io/confluent/kafka-protobuf-provider/6.0.1/kafka-protobuf-provider-6.0.1.jar
- https://repo1.maven.org/maven2/org/jetbrains/kotlin/kotlin-stdlib/1.4.0/kotlin-stdlib-1.4.0.jar
- https://repo1.maven.org/maven2/com/squareup/wire/wire-schema/3.2.2/wire-schema-3.2.2.jar

将这些文件复制或符号链接到发行版根目录下的 `extensions-core/protobuf-extensions` 文件夹中。

## 创建 Kafka Supervisor {#create-kafka-supervisor}

以下是需要提交给 Overlord 的完整 Supervisor 规范 JSON。
请确保这些键配置正确，以便摄取成功。

### 使用描述符文件时 {#when-using-a-descriptor-file-1}

重要的 supervisor 属性：
- `protoBytesDecoder.descriptor`：描述符文件的 URL
- `protoBytesDecoder.protoMessageType`：来自 proto 定义的消息类型
- `protoBytesDecoder.type`：设置为 `file`，表示使用描述符文件解码 Protobuf 数据
- `inputFormat` 的 `type` 应设置为 `protobuf`

```json
{
    "type": "kafka",
    "spec": {
        "dataSchema": {
            "dataSource": "metrics-protobuf",
            "timestampSpec": {
                "column": "timestamp",
                "format": "auto"
            },
            "dimensionsSpec": {
                "dimensions": [
                    "unit",
                    "http_method",
                    "http_code",
                    "page",
                    "metricType",
                    "server"
                ],
                "dimensionExclusions": [
                    "timestamp",
                    "value"
                ]
            },
            "metricsSpec": [
                {
                    "name": "count",
                    "type": "count"
                },
                {
                    "name": "value_sum",
                    "fieldName": "value",
                    "type": "doubleSum"
                },
                {
                    "name": "value_min",
                    "fieldName": "value",
                    "type": "doubleMin"
                },
                {
                    "name": "value_max",
                    "fieldName": "value",
                    "type": "doubleMax"
                }
            ],
            "granularitySpec": {
                "type": "uniform",
                "segmentGranularity": "HOUR",
                "queryGranularity": "NONE"
            }
        },
        "tuningConfig": {
            "type": "kafka",
            "maxRowsPerSegment": 5000000
        },
        "ioConfig": {
            "topic": "metrics_pb",
            "consumerProperties": {
                "bootstrap.servers": "localhost:9092"
            },
            "inputFormat": {
                "type": "protobuf",
                "protoBytesDecoder": {
                    "type": "file",
                    "descriptor": "file:///tmp/metrics.desc",
                    "protoMessageType": "Metrics"
                },
                "flattenSpec": {
                    "useFieldDiscovery": true
                },
                "binaryAsString": false
            },
            "taskCount": 1,
            "replicas": 1,
            "taskDuration": "PT1H",
            "type": "kafka"
        }
    }
}
```

### 使用 Schema Registry 时 {#when-using-schema-registry-1}

重要的 supervisor 属性：
- `protoBytesDecoder.url`：单实例 Schema Registry 的 URL。
- `protoBytesDecoder.urls`：多实例 Schema Registry 的 URL。
- `protoBytesDecoder.capacity`：Schema Registry 缓存 schema 的容量。
- `protoBytesDecoder.config`：用于发送为 Schema Registry 配置的其他配置。
- `protoBytesDecoder.headers`：用于向 Schema Registry 发送的请求头。
- `protoBytesDecoder.type`：设置为 `schema_registry`，表示使用 Schema Registry 解码 Protobuf 数据。

```json

{
  "urls": ["http://schemaregistry.example1.com:8081","http://schemaregistry.example2.com:8081"],
  "type": "schema_registry",
  "capacity": 100,
  "config" : {
       "basic.auth.credentials.source": "USER_INFO",
       "basic.auth.user.info": "fred:letmein",
       "schema.registry.ssl.truststore.location": "/some/secrets/kafka.client.truststore.jks",
       "schema.registry.ssl.truststore.password": "<password>",
       "schema.registry.ssl.keystore.location": "/some/secrets/kafka.client.keystore.jks",
       "schema.registry.ssl.keystore.password": "<password>",
       "schema.registry.ssl.key.password": "<password>",
         ... 
  },
  "headers": {
      "traceID" : "b29c5de2-0db4-490b-b421",
      "timeStamp" : "1577191871865",
      ...
  }
}
```

## 向 Kafka 添加 Protobuf 消息 {#adding-protobuf-messages-to-kafka}

如有需要，请在 Kafka 安装目录下运行以下命令创建 Kafka topic：

```
./bin/kafka-topics.sh --create --bootstrap-server localhost:9092 --replication-factor 1 --partitions 1 --topic metrics_pb
```

本示例脚本需要 `protobuf` 和 `kafka-python` 模块。topic 创建完成后，在 Druid 安装目录下运行以下命令即可插入消息：

```
./bin/generate-example-metrics | python /quickstart/protobuf/pb_publisher.py
```

你可以在 Kafka 安装目录下使用以下命令确认数据已写入 Kafka topic：

```
./bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic metrics_pb --from-beginning
```

该命令应会输出类似如下的消息：

```
millisecondsGETR"2017-04-06T03:23:56Z*2002/list:request/latencyBwww1.example.com
```

如果上一步创建的 supervisor 正在运行，索引任务就会开始处理这些消息，数据很快即可在 Druid 中查询。

## 生成示例文件 {#generating-the-example-files}

快速入门示例中提供的文件可以从 `metrics.proto` 开始，按以下方式生成。

### `metrics.desc` {#metrics-desc}

描述符文件使用 `protoc` Protobuf 编译器生成。给定一个 `.proto` 文件，可以这样生成 `.desc` 文件：

```
protoc -o metrics.desc metrics.proto
```

### `metrics_pb2.py` {#metrics-pb2-py}

`metrics_pb2.py` 同样使用 `protoc` 生成：

```
 protoc -o metrics.desc metrics.proto --python_out=.
```

### `pb_publisher.py` {#pb-publisher-py}

生成 `metrics_pb2.py` 之后，还可以编写另一个脚本，用于解析 JSON 数据、将其转换为 Protobuf，并发送到 Kafka topic：

```python
#!/usr/bin/env python

import sys
import json

from kafka import KafkaProducer
from metrics_pb2 import Metrics


producer = KafkaProducer(bootstrap_servers='localhost:9092')
topic = 'metrics_pb'

for row in iter(sys.stdin):
    d = json.loads(row)
    metrics = Metrics()
    for k, v in d.items():
        setattr(metrics, k, v)
    pb = metrics.SerializeToString()
    producer.send(topic, pb)

producer.flush()
```
