---
title: "Apache Kafka lookup"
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

# Apache Kafka lookup

要使用这个 Apache&circledR; Druid 扩展，请在扩展加载列表中[包含](../configuration/extensions.md#loading-extensions) `druid-lookups-cached-global` 和 `druid-kafka-extraction-namespace`。

如果希望更新尽可能及时地生效，可以接入一个 Kafka topic 作为 LookupExtractorFactory，该 topic 的 key 为旧值，消息为期望的新值（均为 UTF-8 编码）。

```json
{
  "type":"kafka",
  "kafkaTopic":"testTopic",
  "kafkaProperties":{
    "bootstrap.servers":"kafka.service:9092"
  }
}
```

| 属性 | 描述 | 是否必需 | 默认值 |
|-------------------|-----------------------------------------------------------------------------------------|----------|-------------------|
| `kafkaTopic`      | 读取数据的 Kafka topic                                                   | 是      ||
| `kafkaProperties` | Kafka consumer 属性（必须指定 `bootstrap.servers`）                       | 是      ||
| `connectTimeout`  | 等待初始连接的时长                                              | 否       | `0`（不等待） |
| `isOneToOne`      | 该映射是否为一对一映射（参见 [Lookup DimensionSpecs](./dimensionspecs.md)） | 否       | `false`           |

扩展 `kafka-extraction-namespace` 支持从包含名称/键值对的 [Apache Kafka&circledR;](https://kafka.apache.org/) topic 中读取数据，从而对维度值进行重命名。一个典型用例是把 ID 重命名为人类可读的格式。

## 工作原理 {#how-it-works}

该提取器从头开始消费所配置的 Kafka topic，并将每条记录追加到一个内部映射中。Kafka 记录的 key 用作映射的键，记录的负载（payload）用作值。在查询时，可以使用 lookup 将键转换为对应的值。关于如何在查询中配置和使用 lookup，请参阅 [lookup](./lookups.md)。lookup 提取器会将键和值都存储为字符串。

提取器会持续订阅该 topic，因此新记录一出现就会被添加到 lookup 映射中。这使得 lookup 值可以近实时地更新。如果 topic 中添加了两条 key 相同的记录，offset 较大的记录会替换 lookup 映射中之前的记录。负载为 `null` 的记录会被视为 tombstone 记录，对应的键会从 lookup 映射中删除。

提取器对待输入 topic 的方式与 [KTable](https://kafka.apache.org/23/javadoc/org/apache/kafka/streams/kstream/KTable.html) 非常相似。因此，最好使用[日志压缩](https://kafka.apache.org/documentation/#compaction)（log compaction）策略创建 Kafka topic，以确保 Kafka 中始终保留每个键的最新版本。如果没有正确配置保留策略和日志压缩，那些已被 Kafka 自动删除的旧键将无法获取，并会在 Druid 服务重启时丢失。

### 示例 {#example}

假设正在消费一个 `country_codes` topic，并且按以下顺序向该 topic 添加了下列记录：

| Offset | 键 | 负载     |
|--------|-----|-------------|
| 1      | NZ  | Nu Zeelund  |
| 2      | AU  | Australia   |
| 3      | NZ  | New Zealand |
| 4      | AU  | `null`      |
| 5      | NZ  | Aotearoa    |
| 6      | CZ  | Czechia     |

该输入 topic 会被从头开始消费，最终得到的 lookup 命名空间包含以下映射（注意 *Australia* 的条目先被添加，随后又被删除）：

| 键 | 值     |
|-----|-----------|
| NZ  | Aotearoa  |
| CZ  | Czechia   |

现在，当查询使用这个提取命名空间时，就可以在查询时将国家代码映射为完整的国家名称。

## Tombstone 与删除记录 {#tombstones-and-deleting-records}

Kafka lookup 提取器将 `null` Kafka 消息视为 tombstone。这意味着，输入 topic 中消息负载为 `null` 的记录会将对应的键从 lookup 映射中移除，相当于删除该键。

## 限制 {#limitations}

不能在 `kafkaProperties` 中设置 consumer 属性 `group.id`、`auto.offset.reset` 和 `enable.auto.commit`，因为扩展会将它们分别设置为 `UUID.randomUUID().toString()`、`earliest` 和 `false`。这是因为 Druid 服务必须从头开始消费整个 topic，才能构建完整的 lookup 值映射。设置其中任何一个 consumer 属性都会导致提取器无法启动。

目前，Kafka lookup 提取器会把整个 Kafka topic 加载到本地缓存中。如果使用堆内缓存，当 Kafka 流产生大量唯一键时，很容易耗尽 Java 堆内存。堆外缓存可以缓解这些问题，但可存储的数据量仍然有上限。目前没有淘汰策略。

## 测试 Kafka 重命名功能 {#testing-the-kafka-rename-functionality}

要测试这一配置，可以通过以下 producer 控制台向 Kafka 流发送键值对：

```
./bin/kafka-console-producer.sh --property parse.key=true --property key.separator="->" --broker-list localhost:9092 --topic testTopic
```

之后，就可以按 `OLD_VAL->NEW_VAL` 的格式发布重命名，并以换行（按 Enter 或 Return 键）结束。
