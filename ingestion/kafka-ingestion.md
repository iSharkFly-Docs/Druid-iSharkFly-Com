---
title: "Apache Kafka 摄取"
sidebar_label: "Apache Kafka 摄取"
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

# Apache Kafka 摄取

:::info
要使用 Kafka 索引服务，Apache Kafka&circledR; 版本必须为 0.11.x 或更高。
如果你使用的是更早的版本，请参阅 [Apache Kafka 升级指南](https://kafka.apache.org/documentation/#upgrade)。
:::

启用 Kafka 索引服务后，你可以在 Overlord 上配置 supervisor，由它管理 Kafka 索引任务的创建和生命周期。
Kafka 索引任务借助 Kafka 的分区和 offset 机制读取事件，从而保证精确一次（exactly-once）摄取。supervisor 负责监督索引任务的状态，以协调交接（handoff）、处理故障，并确保满足可扩展性和副本要求。

本文介绍 Apache Druid 中 Kafka 索引服务 supervisor 的配置信息。

## 设置 {#setup}

要使用 Kafka 索引服务，必须先在 Overlord 和 Middle Manager 上都加载 `druid-kafka-indexing-service` 扩展。更多信息请参阅[加载扩展](../configuration/extensions.md)。

## supervisor 规范配置 {#supervisor-spec-configuration}

本节列出 Apache Kafka 流式摄取方式特有的配置属性。Druid 支持的所有流式摄取方式共有的配置属性，请参阅 [supervisor 规范](supervisor.md#supervisor-spec)。

下面的示例展示了 Kafka 索引服务的一个 supervisor 规范：

<details>
  <summary>点击查看示例</summary>

```json
{
  "type": "kafka",
  "spec": {
    "dataSchema": {
      "dataSource": "metrics-kafka",
      "timestampSpec": {
        "column": "timestamp",
        "format": "auto"
      },
      "dimensionsSpec": {
        "dimensions": [],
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
    "ioConfig": {
      "topic": "metrics",
      "inputFormat": {
        "type": "json"
      },
      "consumerProperties": {
        "bootstrap.servers": "localhost:9092"
      },
      "taskCount": 1,
      "replicas": 1,
      "taskDuration": "PT1H"
    },
    "tuningConfig": {
      "type": "kafka",
      "maxRowsPerSegment": 5000000
    }
  }
}
```

</details>

### I/O 配置 {#i-o-configuration}

下表列出 Kafka 特有的 `ioConfig` 配置属性。
所有流式摄取方式共有的配置属性，请参阅 [supervisor I/O 配置](supervisor.md#io-configuration)。

|属性|类型|描述|是否必需|默认值|
|--------|----|-----------|--------|-------|
|`topic`|String|要读取的 Kafka topic。注意，一旦为 supervisor 设定了该值，就不支持再更新。要从多个 topic 摄取数据，请使用 `topicPattern`。 |未设置 `topicPattern` 时为是。||
|`partitionIds`|Array of integers|可选，针对单个 `topic` 的非空、非负分区 ID 集合。省略或设置为 null 则读取所有分区。不能与 `topicPattern` 或 `boundedStreamConfig` 同时使用。请参阅[摄取选定分区](#ingest-selected-partitions)。|否|null|
|`topicPattern`|String|要读取的多个 Kafka topic，以正则表达式模式传入。更多信息请参阅[从多个 topic 摄取](#ingest-from-multiple-topics)。|未设置 `topic` 时为是。||
|`consumerProperties`|String, Object|传递给 Kafka consumer 的属性映射。详情请参阅 [consumer 属性](#consumer-properties)。|是。至少必须设置 `bootstrap.servers` 属性，以建立与 Kafka 集群的初始连接。||
|`pollTimeout`|Long|等待 Kafka consumer 拉取记录的时长，单位为毫秒。|否|100|
|`useEarliestOffset`|Boolean|supervisor 首次管理某个数据源时，会从 Kafka 获取一组起始 offset。此标志决定 supervisor 获取 Kafka 中最早的还是最新的 offset。正常情况下，后续任务会从上一批段结束的位置开始，因此该标志只在首次运行时使用。|否|`false`|
|`headerBasedFilterConfig`|Object|在摄取前根据 Kafka 记录的 header 进行过滤的配置。详情请参阅[基于 header 的过滤](#header-based-filtering)。|否|null|
|`idleConfig`|Object|定义 Kafka supervisor 如何以及何时进入空闲状态。详情请参阅[空闲配置](#idle-configuration)。|否|null|

#### 从多个 topic 摄取 {#ingest-from-multiple-topics}

:::info
如果为某个数据源启用了多 topic 摄取，降级到早于
28.0.0 的版本会导致该数据源的摄取失败。
:::

:::info
不支持将现有 supervisor 从使用 `topic` 迁移为使用 `topicPattern`，也不支持将现有 supervisor 的 `topicPattern` 改为另一个正则表达式模式。
你可以通过以下步骤强制迁移：
1. 暂停 supervisor。
2. 重置 offset。
3. 提交更新后的 supervisor。
:::

你可以从一个或多个 topic 摄取数据。
从多个 topic 摄取数据时，Druid 会根据 topic 名称的哈希码以及分区在该 topic 中的 ID 来分配分区。分区在所有任务之间的分配可能并不均匀。Druid 假定各个 topic 的分区负载相近。如果你想在同一个 supervisor 中同时摄取高负载和低负载的 topic，建议为高负载 topic 设置较多的分区，为低负载 topic 设置较少的分区。

要从多个 topic 摄取数据，请使用 `topicPattern` 属性代替 `topic`。
多个 topic 以正则表达式模式传入。例如，要从 clicks 和 impressions 摄取数据，可将 `topicPattern` 设置为 `clicks|impressions`。
同样，如果想从所有以 `metrics-` 开头的 topic 摄取数据，可以将 `topicPattern` 的值设为 `metrics-.*`。如果向集群中添加了与该正则表达式匹配的新 topic，Druid 会自动开始从新 topic 摄取数据。仅部分匹配的 topic 名称（例如 `my-metrics-12`）不会被纳入摄取。

#### consumer 属性 {#consumer-properties}

consumer 属性控制 supervisor 如何从 Kafka 流中读取和处理事件消息。有关 consumer 配置和高级用例的更多信息，请参阅 [Kafka 文档](https://kafka.apache.org/documentation/#consumerconfigs)。

你必须在 consumer 属性中包含 `bootstrap.servers`，其值为 Kafka broker 列表，格式为 `<BROKER_1>:<PORT_1>,<BROKER_2>:<PORT_2>,...`。
在某些情况下，你可能需要在运行时获取 consumer 属性，例如 `bootstrap.servers` 未知或不固定时。

`isolation.level` 属性决定 Druid 如何处理 Kafka 事务消息。虽然标准 Kafka consumer 默认使用 `read_uncommitted`，但 Druid 的摄取引擎默认使用 `read_committed`。这可以确保只有已最终确定的数据会被索引，而已中止的事务会被忽略。如果你需要使用旧版 Kafka broker，或者不希望 Druid 只消费已提交的事务，请显式将 `isolation.level` 设置为 `read_uncommitted`。注意，使用 `read_uncommitted` 会移除 Druid 的 offset 间隙检查，这要求消息源自行保证消息 offset 是连续的。

如果你的 Kafka 集群启用了 consumer group ACL，可以在 `consumerProperties` 中设置 `group.id` 来覆盖默认自动生成的 group ID。

要启用 SSL 连接，必须以保密的方式提供 `keystore`、`truststore` 和 `key` 的密码。你可以在 `jaas.conf` 登录配置文件中指定这些设置，也可以在 `consumerProperties` 中通过 `sasl.jaas.config` 指定。
为保护敏感信息，请使用[环境变量动态配置提供程序](../operations/dynamic-config-provider.md#environment-variable-dynamic-config-provider)将凭证存储在系统环境变量中，而不是以明文形式存放。
虽然也可以使用[密码提供程序](../operations/password-provider.md)接口为 Kafka 摄取指定 SSL 配置，但该功能已被弃用，建议考虑使用动态配置提供程序。

例如，在 Kafka 中使用 SASL 和 SSL 时，请在运行 Overlord 和 Peon 服务的机器上为 Druid 用户设置以下环境变量。请根据你的环境配置替换其中的值。

```
export KAFKA_JAAS_CONFIG="org.apache.kafka.common.security.plain.PlainLoginModule required username='accesskey' password='secret key';"
export SSL_KEY_PASSWORD=mysecretkeypassword
export SSL_KEYSTORE_PASSWORD=mysecretkeystorepassword
export SSL_TRUSTSTORE_PASSWORD=mysecrettruststorepassword
```

在 supervisor 规范中定义 consumer 属性时，使用动态配置提供程序来引用这些环境变量：

```json
"consumerProperties": {
  "bootstrap.servers": "localhost:9092",
  "security.protocol": "SASL_SSL", 
  "sasl.mechanism": "PLAIN", 
  "ssl.keystore.location": "/opt/kafka/config/kafka01.keystore.jks",
  "ssl.truststore.location": "/opt/kafka/config/kafka.truststore.jks",
  "druid.dynamic.config.provider": {
    "type": "environment",
    "variables": {
      "sasl.jaas.config": "KAFKA_JAAS_CONFIG",
      "ssl.key.password": "SSL_KEY_PASSWORD",
      "ssl.keystore.password": "SSL_KEYSTORE_PASSWORD",
      "ssl.truststore.password": "SSL_TRUSTSTORE_PASSWORD"
    }
  }
}
```

连接 Kafka 时，Druid 会将这些环境变量替换为对应的值。

#### 空闲配置 {#idle-configuration}

:::info
空闲状态转换目前被标记为实验性功能。
:::

当 supervisor 进入空闲状态后，在当前正在执行的任务完成之后不会再启动新任务。对于数据到达不规律的 topic，这一策略可以帮助集群运维人员降低成本。

下表列出 `idleConfig` 的配置选项：

|属性|描述|是否必需|
|--------|-----------|--------|
|`enabled`|如果为 `true`，当输入流或 topic 在一段时间内没有数据时，supervisor 会进入空闲状态。|否|`false`|
|`inactiveAfterMillis`|如果输入 topic 中的所有现有数据都已读取完毕，并且在 `inactiveAfterMillis` 毫秒内没有发布新数据，supervisor 就会进入空闲状态。|否|`600_000`|

下面的示例展示了一个启用了空闲配置的 supervisor 规范：

<details>
  <summary>点击查看示例</summary>

```json
{
  "type": "kafka",
  "spec": {
    "dataSchema": {...},
    "ioConfig": {
      "topic": "metrics",
      "inputFormat": {
        "type": "json"
      },
      "consumerProperties": {
        "bootstrap.servers": "localhost:9092"
      },
      "autoScalerConfig": {
        "enableTaskAutoScaler": true,
        "taskCountMax": 6,
        "taskCountMin": 2,
        "minScaleUpDelay": "PT10M",
        "minScaleDownDelay": "PT10M",
        "autoScalerStrategy": "lagBased",
        "lagCollectionIntervalMillis": 30000,
        "lagCollectionRangeMillis": 600000,
        "scaleOutThreshold": 6000000,
        "triggerScaleOutFractionThreshold": 0.3,
        "scaleInThreshold": 1000000,
        "triggerScaleInFractionThreshold": 0.9,
        "scaleActionStartDelayMillis": 300000,
        "scaleActionPeriodMillis": 60000,
        "scaleInStep": 1,
        "scaleOutStep": 2
      },
      "taskCount": 1,
      "replicas": 1,
      "taskDuration": "PT1H",
      "idleConfig": {
        "enabled": true,
        "inactiveAfterMillis": 600000
      }
    },
    "tuningConfig": {...}
  }
}
```
</details>

#### 基于 header 的过滤 {#header-based-filtering}

基于 header 的过滤允许你在摄取前根据 Kafka 记录的 header 对其进行过滤，从而减少需要处理的数据量并提升摄取性能。当你只想根据 header 值摄取 Kafka topic 中的一部分记录时，这一功能尤其有用。

**重要**：基于 header 的过滤默认采用**宽松行为**。在以下情况下，记录会被保留（不会被过滤掉）：
- 不包含指定 header 的记录
- 包含指定 header 但值为 null 或空的记录
- 包含指定 header 但解码失败的记录
- 评估 header 时遇到任何错误的记录

这可以确保即使 header 信息缺失或格式错误，数据摄取也能继续进行。只有 header 值解码成功且不满足过滤条件的记录才会被排除。

下表列出 `headerBasedFilterConfig` 的配置选项：

|属性|类型|描述|是否必需|默认值|
|--------|----|-----------|--------|-------|
|`filter`|Object|一个 Druid 过滤器规范，基于 header 值评估该过滤器，结果为 true 的记录会被保留。仅支持 `in` 过滤器。`dimension` 字段表示要过滤的 header 键/名称。|是||
|`encoding`|String|用于解码 header 值的字符编码。支持的编码包括 `UTF-8`、`UTF-16`、`ISO-8859-1`、`US-ASCII`、`UTF-16BE` 和 `UTF-16LE`。|否|`UTF-8`|
|`stringDecodingCacheSize`|Integer|在内存中缓存的已解码 header 字符串的最大数量。当需要处理大量不同的 header 值时，设置更大的值可以获得更好的性能。|否|10000|

##### 基于 header 的过滤示例 {#header-based-filtering-example}

下面的示例展示了如何配置基于 header 的过滤，只摄取 `environment` header 值为 `production` 或 `staging` 的记录：

<details>
  <summary>点击查看示例</summary>

```json
{
  "type": "kafka",
  "spec": {
    "dataSchema": {
      "dataSource": "metrics-kafka",
      "timestampSpec": {
        "column": "timestamp",
        "format": "auto"
      },
      "dimensionsSpec": {
        "dimensions": [],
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
        }
      ],
      "granularitySpec": {
        "type": "uniform",
        "segmentGranularity": "HOUR",
        "queryGranularity": "NONE"
      }
    },
    "ioConfig": {
      "topic": "metrics",
      "inputFormat": {
        "type": "json"
      },
      "consumerProperties": {
        "bootstrap.servers": "localhost:9092"
      },
      "headerBasedFilterConfig": {
        "filter": {
          "type": "in",
          "dimension": "environment",
          "values": ["production", "staging"]
        },
        "encoding": "UTF-8",
        "stringDecodingCacheSize": 10000
      },
      "taskCount": 1,
      "replicas": 1,
      "taskDuration": "PT1H"
    },
    "tuningConfig": {
      "type": "kafka",
      "maxRowsPerSegment": 5000000
    }
  }
}
```
</details>

在这个示例中：
- `environment` header 值为 `production` 或 `staging` 的记录会被摄取
- **不包含** `environment` header 的记录也会被摄取（宽松行为）
- 包含 `environment` header 但值为 null/空的记录也会被摄取（宽松行为）
- 包含 `environment` header 但解码失败的记录也会被摄取（宽松行为）
- 如果存在多个 `environment` header，则使用**最后一个** header 值进行过滤
- header 值会使用 UTF-8 编码进行解码
- 最多缓存 10,000 个已解码的 header 字符串以提升性能

##### 性能考量 {#performance-considerations}

基于 header 的过滤可以带来以下几方面的性能优势：

- **降低摄取负载**：记录在被摄取管道处理之前就已完成过滤
- **减少内存占用**：被过滤掉的记录不会在摄取过程中占用内存
- **提高吞吐量**：需要处理的数据更少，意味着有效吞吐量更高
- **字符串解码缓存**：频繁访问的 header 值会被缓存，避免重复解码

被过滤的事件会通过 Druid 标准摄取指标进行跟踪。`ingest/events/filtered` 指标报告被基于 header 的过滤拒绝的事件数量。有关摄取指标的更多信息，请参阅[摄取指标](../operations/metrics.md#other-ingestion-metrics)。

#### 流式分区规范 {#streaming-partitions-spec}

在调优配置中设置 `streamingPartitionsSpec.partitionDimensions` 后，supervisor 会在摄取期间跟踪所列每个维度上观察到的不同值。在发布段时，每个段都会以 `dim_value_set` 分片规范（shard spec）发布，并只标注它实际摄取到的值；该分片规范按每个被跟踪的维度记录观察到的值。之后，Broker 会在查询时利用这些标注，跳过查询过滤条件与段声明的值不相交的段。

这样，无需等待压缩（compaction）生成哈希分区或范围分区的段，就能对流式摄取的数据进行段裁剪。对于同一个数据源，`partitionDimensions` 应与压缩配置中的 `partitionDimensions` 保持一致。

`streamingPartitionsSpec` 是一个带类型的对象。默认且目前唯一的类型是 `dim_value_set`，它会记录每个被跟踪维度上观察到的不同值。`type` 可以省略，此时默认为 `dim_value_set`；你也可以显式设置它（`"streamingPartitionsSpec": {"type": "dim_value_set", "partitionDimensions": [...]}`），以便向前兼容未来的策略。

**使用建议：**

- 目前仅支持字符串类型的维度。
- 只使用低到中等基数的维度（例如 `tenant_id`、`region`、`environment`）。高基数维度会让段元数据膨胀，却带不来裁剪收益。
- 如果被跟踪的维度可能意外变为高基数，请设置 `maxValuesPerDimension` 作为安全上限。当某个段在某个维度上观察到的不同值数量超过该上限时，该维度会从该段所标记的过滤映射中省略：该段在这个维度上的裁剪会被禁用，但其他被跟踪的维度仍会照常裁剪。默认不设上限。
- 当 Kafka 分区以被跟踪的维度作为键时效果最好（例如使用租户 ID 作为消息键）。每个任务自然只会看到一部分值，段也会得到精确的过滤标注。
- 也适用于多个 supervisor 从不同 topic 读取数据写入同一个数据源的情况。
- 请使用 range 或 hashed 压缩 `partitionsSpec`，而不要使用 dynamic 策略：dynamic 压缩不按维度分区，因此无法在压缩后保留裁剪能力。
- 压缩之后，流式裁剪标注会被压缩输出的分区方式（哈希或范围）取代，后者自带裁剪能力。

下面的示例配置 supervisor 跟踪 `tenant` 维度：

```json
{
  "type": "kafka",
  "spec": {
    "dataSchema": {
      "dataSource": "multi_tenant_events",
      "timestampSpec": {"column": "timestamp", "format": "iso"},
      "dimensionsSpec": {"dimensions": ["tenant", "region", "event_type"]},
      "granularitySpec": {"type": "uniform", "segmentGranularity": "HOUR", "queryGranularity": "NONE"}
    },
    "ioConfig": {
      "type": "kafka",
      "topic": "events",
      "consumerProperties": {"bootstrap.servers": "localhost:9092"},
      "inputFormat": {"type": "json"},
      "taskCount": 4,
      "taskDuration": "PT1H"
    },
    "tuningConfig": {
      "type": "kafka",
      "streamingPartitionsSpec": {"partitionDimensions": ["tenant"]}
    }
  }
}
```

采用此配置后，像 `SELECT * FROM multi_tenant_events WHERE tenant = 'acme'` 这样的查询会跳过不包含 `acme` 行的段，从而减少需要扫描的段数量。

#### 数据格式 {#data-format}

Kafka 索引服务支持 [`inputFormat`](data-formats.md#input-format)。更多信息请参阅[源数据输入格式](data-formats.md)。

Kafka 索引服务支持以下 `inputFormat` 取值：

* `csv`
* `tvs`
* `json`
* `kafka`
* `avro_stream`
* `protobuf`
* `thrift`

##### Kafka 输入格式 supervisor 规范示例 {#kafka-input-format-supervisor-spec-example}

`kafka` 输入格式除了可以解析 Kafka 负载值的内容外，还可以解析 Kafka 元数据字段。

`kafka` 输入格式包装了用于解析负载的输入格式，并在其输出的数据中补充 Kafka 事件时间戳、Kafka topic 名称、Kafka 事件 header，以及键字段；键字段本身也可以使用任意可用的输入格式进行解析。

例如，考虑如下结构的 Kafka 消息，它表示开发环境中的一次 wiki 编辑：

- **Kafka 时间戳**：`1680795276351`
- **Kafka topic**：`wiki-edits`
- **Kafka header**：
  - `env=development`
  - `zone=z1`
- **Kafka 键**：`wiki-edit`
- **Kafka 负载值**：`{"channel":"#sv.wikipedia","timestamp":"2016-06-27T00:00:11.080Z","page":"Salo Toraut","delta":31,"namespace":"Main"}`

使用 `{ "type": "json" }` 作为输入格式时，只会解析负载值。
要在解析负载之外同时解析 Kafka 元数据，请使用 `kafka` 输入格式。

按如下方式进行配置：

- `valueFormat`：定义如何解析负载值。将其设置为用于解析负载的输入格式（`{ "type": "json" }`）。
- `timestampColumnName`：为 Druid schema 中的 Kafka 时间戳提供自定义名称，以避免与负载中的列冲突。默认值为 `kafka.timestamp`。
- `topicColumnName`：为 Druid schema 中的 Kafka topic 提供自定义名称，以避免与负载中的列冲突。默认值为 `kafka.topic`。将多个 topic 的数据摄取到同一个数据源时，这个字段非常有用。
- `headerFormat`：默认值 `string` 会以 UTF-8 编码解码 Kafka header 中的字符串。  
   其他支持的编码格式包括：
   - `ISO-8859-1`：ISO 拉丁字母表 1 号，即 ISO-LATIN-1。
   - `US-ASCII`：7 位 ASCII，也称为 ISO646-US，即 Unicode 字符集中的基本拉丁字母区块。
   - `UTF-16`：16 位 UCS 转换格式，字节顺序由可选的字节顺序标记（BOM）确定。
   - `UTF-16BE`：16 位 UCS 转换格式，大端字节序。
   - `UTF-16LE`：16 位 UCS 转换格式，小端字节序。
- `headerColumnPrefix`：为 Kafka header 提供前缀，以避免与负载中的列发生冲突。默认值为 `kafka.header.`。
  以示例中的 header 为例，Druid 会将这些 header 映射为以下列：`kafka.header.env`、`kafka.header.zone`。
- `keyFormat`：提供用于解析键的输入格式。只使用第一个值。
  如果像示例中那样，键值是简单字符串，则可以使用 `tsv` 格式来解析。
  ```json
  {
    "type": "tsv",
    "findColumnsFromHeader": false,
    "columns": ["x"]
  } 
  ```
  注意，对于 `tsv`、`csv` 和 `regex` 格式，需要提供 `columns` 数组才能构成有效的输入格式。只会使用第一列，并且它的名称会被忽略，改用 `keyColumnName`。
- `keyColumnName`：为 Kafka 键列提供名称，以避免与负载中的列冲突。默认值为 `kafka.key`。

下面的输入格式对 `timestampColumnName`、`topicColumnName`、`headerColumnPrefix` 和 `keyColumnName` 使用默认值：

```json
{
  "type": "kafka",
  "valueFormat": {
    "type": "json"
  },
  "headerFormat": {
    "type": "string"
  },
  "keyFormat": {
    "type": "tsv",
    "findColumnsFromHeader": false,
    "columns": ["x"]
  }
}
```

它会将示例消息解析为：

```json
{
  "channel": "#sv.wikipedia",
  "timestamp": "2016-06-27T00:00:11.080Z",
  "page": "Salo Toraut",
  "delta": 31,
  "namespace": "Main",
  "kafka.timestamp": 1680795276351,
  "kafka.topic": "wiki-edits",
  "kafka.header.env": "development",
  "kafka.header.zone": "z1",
  "kafka.key": "wiki-edit"
}
```

最后，将这些 Kafka 元数据列添加到 `dimensionsSpec` 中，或者将 `dimensionsSpec` 设置为自动检测列。
     
下面的 supervisor 规范演示了如何将 Kafka 的 header、键、时间戳和 topic 摄取为 Druid 维度：

<details>
  <summary>点击查看示例</summary>

```json
{
  "type": "kafka",
  "spec": {
    "ioConfig": {
      "type": "kafka",
      "consumerProperties": {
        "bootstrap.servers": "localhost:9092"
      },
      "topic": "wiki-edits",
      "inputFormat": {
        "type": "kafka",
        "valueFormat": {
          "type": "json"
        },
        "headerFormat": {
          "type": "string"
        },
        "keyFormat": {
          "type": "tsv",
          "findColumnsFromHeader": false,
          "columns": ["x"]
        }
      },
      "useEarliestOffset": true
    },
    "dataSchema": {
      "dataSource": "wikiticker",
      "timestampSpec": {
        "column": "timestamp",
        "format": "posix"
      },
      "dimensionsSpec":  "dimensionsSpec": {
        "useSchemaDiscovery": true,
        "includeAllDimensions": true
      },
      "granularitySpec": {
        "queryGranularity": "none",
        "rollup": false,
        "segmentGranularity": "day"
      }
    },
    "tuningConfig": {
      "type": "kafka"
    }
  }
}
```
</details>

Druid 摄取数据后，可以按如下方式查询 Kafka 元数据列：

```sql
SELECT
  "kafka.header.env",
  "kafka.key",
  "kafka.timestamp",
  "kafka.topic"
FROM "wikiticker"
```

该查询返回：

|`kafka.header.env`|`kafka.key`|`kafka.timestamp`|`kafka.topic`|
|------------------|-----------|-----------------|-------------|
|`development`|`wiki-edit`|`1680795276351`|`wiki-edits`|

### 调优配置 {#tuning-configuration}

下表列出 Kafka 特有的 `tuningConfig` 配置属性。
所有流式摄取方式共有的配置属性，请参阅 [supervisor 调优配置](supervisor.md#tuning-configuration)。

|属性|类型|描述|是否必需|默认值|
|--------|----|-----------|--------|-------|
|`numPersistThreads`|Integer|用于在磁盘上创建和持久化增量段的线程数。摄取数据吞吐量越高，产生的增量段越多，在磁盘上创建增量段就会耗费大量 CPU 时间。对于列数达到数百甚至数千的数据源，创建增量段可能需要相当长的时间，达到数秒级别。在这两种情况下，摄取都可能频繁停滞或暂停，导致进度落后。只要有足够的 CPU 资源，就可以使用更多线程来并行创建段，而不会阻塞摄取。|否|1|
|`streamingPartitionsSpec`|Object|为流式摄取的段配置查询时的段裁剪。这是一个带类型的对象，包含可选的 `type`（默认为 `dim_value_set`）；`partitionDimensions`（List of String），即每个段都要记录其观察值的维度，以便 Broker 能跳过不可能匹配查询过滤条件的段；以及可选的 `maxValuesPerDimension`（Integer），即每个段在每个维度上记录的不同值数量上限。详情请参阅[流式分区规范](#streaming-partitions-spec)。|否|null|

## 摄取选定分区 {#ingest-selected-partitions}

在 supervisor 的 `ioConfig` 中设置 `partitionIds`，即可只消费特定分区：

```json
{
  "type": "kafka",
  "topic": "events",
  "partitionIds": [0, 2, 5],
  "consumerProperties": {"bootstrap.servers": "localhost:9092"},
  "useEarliestOffset": true
}
```

可以使用这个片段，在单独的诊断用 supervisor 和数据源中排查生产数据，而无需重新摄取整个 topic。
诊断用 supervisor 会维护自己的 offset。
选定的分区不一定是有代表性的样本，而且选择分区并不会限制它们的吞吐量。
额外的摄取仍会消耗 Kafka 和 Druid 的资源。

在发现过程中（包括用于采样和监控的发现），Druid 会根据 Kafka 的 `partitionsFor(topic)` 元数据校验这些 ID。
解析规范时不会连接 Kafka。
缺失的 ID 会导致 supervisor 报错并进行重试；新的 supervisor 不会只以部分选定分区启动。
空列表、负数 ID 和 null 元素都是无效的。
重复的 ID 会被规范化处理，列表顺序无关紧要。

选定范围之外的新 topic 分区会被忽略。
省略 `partitionIds` 或将其设置为 null，即可恢复对所有分区的发现。
选定的分区会按照它们在排序后的选定列表中的位置分配到任务组：例如 `[0, 3, 6]` 搭配三个任务时会使用三个任务组。

提交更改或移除 `partitionIds` 的 supervisor 规范时，会请求受管理的读取任务完成并发布，然后使用更新后的选定分区重启 supervisor。
设置了显式选定分区的 supervisor 在重启时还会替换不兼容的已接管读取任务。
缩小 `partitionIds` 的范围不会删除之前从已移出选定范围的分区中摄取的行。
已在发布中的任务可能会继续完成；更新并不会立即截断。
保留下来的分区以及重新加入的分区，在有已保存 offset 时会从该 offset 继续。
否则，沿用现有的 `useEarliestOffset` 行为。

限定范围的重置请求会拒绝选定范围之外的 ID。
如果某个被排除分区的已保存 offset 已过期，并且禁用了自动 offset 重置，请先重新加入该分区，然后在出现 offset 不可用错误后发起限定范围的重置，或者使用 `resetOffsets` 显式设置一个可用的 offset。
对 supervisor 执行完全重置仍会清除所有已保存的 offset，包括被排除分区的 offset。

## 关于 Kafka 分区和 Druid 段的部署说明 {#deployment-notes-on-kafka-partitions-and-druid-segments}

Druid 会为每个 Kafka 索引任务分配 Kafka 分区。任务会把从 Kafka 消费的事件写入对应段粒度时间间隔内的单个段，直到达到以下限制之一：`maxRowsPerSegment`、`maxTotalRows` 或 `intermediateHandoffPeriod`。此时，任务会为该段粒度创建一个新的分区来容纳后续事件。

Kafka 索引任务还会执行增量交接。因此，段一旦就绪就可以使用，无需等到任务持续时间结束才获得全部段。当任务达到 `maxRowsPerSegment`、`maxTotalRows` 或 `intermediateHandoffPeriod` 之一时，它会交接所有段，并为后续事件创建一组新的段。这使任务可以运行更长时间，而不会在 Middle Manager 服务本地积累旧段。

Kafka 索引服务仍可能产生一些小段。例如，考虑以下场景：
- 任务持续时间为 4 小时。
- 段粒度设置为 HOUR。
- supervisor 于 9:10 启动。
4 小时后，即 13:10，Druid 会启动一组新任务。13:00 - 14:00 时间间隔内的事件可能会被拆分到现有任务和新任务中，从而产生小段。要将它们合并为理想大小的新段（每个段约 500-700 MB），可以安排重新索引任务，并可选择使用不同的段粒度。

关于如何优化段大小，请参阅[段大小优化](../operations/segment-optimization.md)。

## 了解更多 {#learn-more}

更多信息请参阅以下主题：

* [Supervisor API](../api-reference/supervisor-api.md)：了解如何使用 API 管理和监控 supervisor。
* [Supervisor](../ingestion/supervisor.md)：了解 supervisor 状态和容量规划。
* [从 Apache Kafka 加载数据](../tutorials/tutorial-kafka.md)：从 Apache Kafka 流式加载数据的教程。
* [Kafka 输入格式](../ingestion/data-formats.md#kafka)：了解 `kafka` 输入格式。
