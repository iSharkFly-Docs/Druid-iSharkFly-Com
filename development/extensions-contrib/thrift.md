---
title: "Thrift"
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

# Thrift

要使用此 Apache Druid 扩展，请在扩展加载列表中[包含](../../configuration/extensions.md#loading-extensions) `druid-thrift-extensions`。

此扩展使 Druid 能够从 Kafka、Kinesis 等流式数据源摄取 Thrift 编码的数据。

如果你需要使用其他版本的 thrift，请修改 pom 中的依赖并自行编译。

## Thrift 输入格式 {#thrift-input-format}

可以使用 Thrift [输入格式](../../ingestion/data-formats.md#input-format) 摄取用于流式摄取（Kafka、Kinesis）的 Thrift 编码数据。它支持 `flattenSpec`，可以使用 JSONPath 表达式提取嵌套 Thrift 结构体中的字段。

| 字段 | 类型 | 描述 | 是否必需 |
|-------|------|-------------|----------|
| type | String | 必须为 `thrift` | 是 |
| thriftClass | String | 要反序列化为的 Thrift 生成的 `TBase` 类的全限定类名。 | 是 |
| thriftJar | String | 包含 Thrift 类的 JAR 文件路径。如果未提供，则从类路径中查找该类。 | 否 |
| flattenSpec | JSON Object | 指定对嵌套 Thrift 结构体的扁平化方式。详见[扁平化嵌套数据](../../ingestion/data-formats.md#flattenspec)。 | 否 |

### 示例：Kafka 摄取 {#example-kafka-ingestion}

假设有以下 Thrift schema 定义：

```
namespace java com.example.druid

struct Author {
  1: string firstName;
  2: string lastName;
}

struct Book {
  1: string date;
  2: double price;
  3: string title;
  4: Author author;
}
```

编译它以生成 `com.example.druid.Book`（以及 `com.example.druid.Author`），并使生成的 JAR 可在 Druid 进程的类路径上使用，或通过 `thriftJar` 引用它。

以下 Kafka supervisor 规范会摄取 compact 编码的 `Book` 消息，并使用 `flattenSpec` 提取嵌套的 `author.lastName` 字段：

```json
{
  "type": "kafka",
  "spec": {
    "dataSchema": {
      "dataSource": "books",
      "timestampSpec": {
        "column": "date",
        "format": "auto"
      },
      "dimensionsSpec": {
        "dimensions": [
          "title",
          "lastName"
        ]
      },
      "granularitySpec": {
        "type": "uniform",
        "segmentGranularity": "DAY",
        "queryGranularity": "NONE"
      }
    },
    "tuningConfig": {
      "type": "kafka"
    },
    "ioConfig": {
      "type": "kafka",
      "consumerProperties": {
        "bootstrap.servers": "localhost:9092"
      },
      "topic": "books",
      "inputFormat": {
        "type": "thrift",
        "thriftClass": "com.example.druid.Book",
        "flattenSpec": {
          "useFieldDiscovery": true,
          "fields": [
            {
              "type": "path",
              "name": "lastName",
              "expr": "$.author.lastName"
            }
          ]
        }
      },
      "taskCount": 1,
      "replicas": 1,
      "taskDuration": "PT1H"
    }
  }
}
```
