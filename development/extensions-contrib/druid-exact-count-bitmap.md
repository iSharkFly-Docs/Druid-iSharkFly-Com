---
title: "精确计数位图"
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

# 精确计数位图

该扩展使用 [Roaring Bitmaps](https://roaringbitmap.org/) 为 LONG 类型的列提供精确的基数计数功能。与 HyperLogLog 等近似基数聚合器不同，该聚合器提供精确的去重计数。

## 安装 {#installation}

要使用该 Apache Druid 扩展，请在扩展加载列表中[引入](../../configuration/extensions.md#loading-extensions) `druid-exact-count-bitmap`。

## 与类似聚合的比较 {#comparison-with-similar-aggregations}

[去重计数聚合器](https://druid.apache.org/docs/latest/development/extensions-contrib/distinctcount/)的工作方式与精确计数聚合器类似。因此，理解这两种聚合器的行为差异非常重要。

| 精确计数 | 去重计数 |
| -- | -- |
| 无需前提条件（例如配置哈希分区、段粒度） | 执行聚合需要前提条件 |
| 仅适用于数值列 | 适用于维度列（包括字符串、复杂类型等） |

## 32 位与 64 位变体 {#_32-bit-and-64-bit-variants}

该扩展提供两种变体。`Bitmap32` 聚合器用于统计所有值都能放入有符号 32 位整数（`-2147483648` 至 `2147483647`）的 LONG 列。`Bitmap64` 聚合器可统计任意 LONG 值。两者的用法相同，只是名称不同：

| | `Bitmap32` | `Bitmap64` |
| -- | -- | -- |
| 构建聚合器类型 | `Bitmap32ExactCountBuild` | `Bitmap64ExactCountBuild` |
| 合并聚合器类型 | `Bitmap32ExactCountMerge` | `Bitmap64ExactCountMerge` |
| 后聚合器类型 | `bitmap32ExactCount` | `bitmap64ExactCount` |
| SQL 函数 | `BITMAP32_EXACT_COUNT` | `BITMAP64_EXACT_COUNT` |

两种变体都会忽略 null 值，`0` 与其他值一样被计数。本页其余部分的描述和示例均使用 `Bitmap64` 的名称。

### 32 位变体的优缺点 {#pros-and-cons-of-the-32-bit-variant}

与 `Bitmap64` 相比，`Bitmap32` 有以下优势：

- **存储值更小**：每个值以普通的 32 位 roaring 位图存储。`Bitmap64` 会添加一个头部，并且为值的每个不同高 32 位分别保存一个位图。当每行只包含少量值时，节省的空间最为明显；对于较大的位图，节省的空间则很小。
- **读取已存储的值更快**：`Bitmap32` 的值直接从段中读取，而 `Bitmap64` 的值需要先反序列化到内存中。

它也有以下限制：

- **取值范围有限**：超出有符号 32 位范围的值会导致查询或摄取失败并报错，且绝不会被截断。这意味着大多数 64 位 ID 和哈希值都无法使用，超过 `2147483647` 的无符号 32 位 ID 也不行。在流式摄取中，Kafka 或 Kinesis supervisor 的任务会因遇到此类记录而持续失败，因为每个新任务都会再次读取该记录，并且该错误不属于 `maxParseExceptions` 会跳过的解析异常。如果输入中可能包含此类值，请在 `transformSpec` 中过滤掉这些行，或将这些值替换为 null。
- **后续难以切换**：两种变体以不同的格式存储位图，因此无法合并彼此的位图，二者之间也没有转换方式。如果某列的值可能超出 32 位范围，你必须从原始数据重新构建其位图，才能迁移到 `Bitmap64`。

只有在确定数值将始终保持在 32 位范围内时，才使用 `Bitmap32`。否则，请使用 `Bitmap64`。

## 工作原理 {#how-it-works}

`Bitmap32` 聚合器使用 32 位 roaring 位图作为底层数据结构。`Bitmap64` 聚合器使用 `Roaring64NavigableMap` 高效地存储 64 位整数并计算其精确基数。两种变体都提供两类用途不同的聚合器：

### 构建聚合器（Bitmap64ExactCountBuild） {#build-aggregator-bitmap64exactcountbuild}

当你希望直接从原始 LONG 值计算基数时，使用 BUILD 聚合器：

- 用于摄取期间，或查询原始数据时
- 必须用于数值列。FLOAT 和 DOUBLE 值会被按 long 读取，请参阅[注意事项](#considerations)。

示例：

```json
{
  "type": "Bitmap64ExactCountBuild",
  "name": "unique_values",
  "fieldName": "id"
}
```

### 合并聚合器（Bitmap64ExactCountMerge） {#merge-aggregator-bitmap64exactcountmerge}

当处理预先计算好的位图时，使用 MERGE 聚合器：

- 用于查询预聚合的数据（即之前使用 BUILD 聚合过的列）
- 使用按位运算合并多个位图。
- 必须用于由 BUILD 或之前的 MERGE 聚合过的列。
- 推荐在 `timeseries` 类型的查询中使用 `Bitmap64ExactCountMerge` 聚合器，它也适用于 `topN` 和 `groupBy` 查询。

示例：

```json
{
  "type": "Bitmap64ExactCountMerge",
  "name": "total_unique_values",
  "fieldName": "unique_values" // Must be a pre-computed bitmap
}
```

### 典型工作流 {#typical-workflow}

1. 摄取期间，使用 BUILD 创建初始位图：
    ```json
    {
      "type": "index",
      "spec": {
        "dataSchema": {
          "metricsSpec": [
            {
              "type": "Bitmap64ExactCountBuild",
              "name": "unique_users",
              "fieldName": "user_id"
            }
          ]
        }
      }
    }
    ```

2. 查询聚合后的数据时，使用 MERGE 合并位图：
    ```json
    {
      "queryType": "timeseries",
      "aggregations": [
        {
          "type": "Bitmap64ExactCountMerge",
          "name": "total_unique_users",
          "fieldName": "unique_users"
        }
      ]
    }
    ```

## 用法 {#usage}

### SQL 查询 {#sql-query}

你可以在 SQL 查询中使用 `BITMAP64_EXACT_COUNT` 函数：

```sql
SELECT BITMAP64_EXACT_COUNT(column_name)
FROM datasource
WHERE ...
GROUP BY ...
```

### 后聚合器 {#post-aggregator}

你还可以使用后聚合器进行进一步处理：

```json
{
  "type": "bitmap64ExactCount",
  "name": "<output_name>",
  "fieldName": "<aggregator_name>"
}
```

## 注意事项 {#considerations}

- **内存占用**：虽然 Roaring Bitmaps 很高效，但存储精确的去重值通常比 HyperLogLog 等近似算法占用更多内存。
- **输入类型**：该聚合器适用于 LONG（64 位整数）列。在使用该聚合器之前，字符串或其他数据类型必须先转换为 long。两种变体也接受 FLOAT 和 DOUBLE 列，并将其值按 long 读取，这会丢弃小数部分。例如，`1.1` 和 `1.9` 都会被计为 `1`，且不会报错。摄取的原始输入同样如此。请确保输入只包含整数。
- **作为输入的序列化位图**：MERGE 可以摄取在 Druid 外部构建的位图，形式可以是二进制值或 base64 字符串。它们必须采用 Druid 存储的格式：对于 `Bitmap32` 是标准的 Roaring 格式，对于 `Bitmap64` 是 Java 类 `Roaring64NavigableMap` 的旧版格式。其他语言的 Roaring 库所写入的可移植 64 位格式不受支持。格式不同的值、损坏的位图、后面带有其他字节的位图，或空字符串都会导致查询或摄取失败并报错，且该错误不属于 `maxParseExceptions` 会跳过的解析异常。对于没有位图的行，请使用 null。
- **BUILD 与 MERGE 的区别**：对原始数值数据始终使用 BUILD，对预聚合数据始终使用 MERGE。对预聚合数据使用 BUILD，或对原始数据使用 MERGE，都无法正确工作。

## 示例用例 {#example-use-cases}

1. **用户分析**：统计一段时间内的去重用户数

```sql
-- First ingest with BUILD aggregator
-- Then query with:
SELECT 
  TIME_FLOOR(__time, 'PT1H') AS hour,
  BITMAP64_EXACT_COUNT(unique_users) as distinct_users
FROM user_metrics
GROUP BY 1
```

2. **高精度指标**：需要精确计数时

```json
{
  "type": "groupBy",
  "dimensions": [
    "country"
  ],
  "aggregations": [
    {
      "type": "Bitmap64ExactCountMerge",
      "name": "exact_user_count",
      "fieldName": "unique_users"
    }
  ]
}
```

## 使用 Wikipedia 数据源的演练 {#walkthrough-using-wikipedia-datasource}

### 批量摄取任务规范 {#batch-ingestion-task-spec}

```json
{
  "type": "index",
  "spec": {
    "dataSchema": {
      "dataSource": "wikipedia_metrics",
      "timestampSpec": {
        "column": "__time",
        "format": "auto"
      },
      "dimensionsSpec": {
        "dimensions": [
          "channel",
          "namespace",
          "page",
          "user",
          "cityName",
          "countryName",
          "regionName",
          "isRobot",
          "isUnpatrolled",
          "isNew",
          "isAnonymous"
        ]
      },
      "metricsSpec": [
        {
          "type": "Bitmap64ExactCountBuild",
          "name": "unique_added_values",
          "fieldName": "added"
        },
        {
          "type": "Bitmap64ExactCountBuild",
          "name": "unique_delta_values",
          "fieldName": "delta"
        },
        {
          "type": "Bitmap64ExactCountBuild",
          "name": "unique_comment_lengths",
          "fieldName": "commentLength"
        },
        {
          "name": "count",
          "type": "count"
        },
        {
          "name": "sum_added",
          "type": "longSum",
          "fieldName": "added"
        },
        {
          "name": "sum_delta",
          "type": "longSum",
          "fieldName": "delta"
        }
      ],
      "granularitySpec": {
        "type": "uniform",
        "segmentGranularity": "DAY",
        "queryGranularity": "HOUR",
        "rollup": true,
        "intervals": [
          "2016-06-27/2016-06-28"
        ]
      }
    },
    "ioConfig": {
      "type": "index",
      "inputSource": {
        "type": "druid",
        "dataSource": "wikipedia",
        "interval": "2016-06-27/2016-06-28"
      },
      "inputFormat": {
        "type": "tsv",
        "findColumnsFromHeader": true
      }
    },
    "tuningConfig": {
      "type": "index",
      "maxRowsPerSegment": 5000000,
      "maxRowsInMemory": 25000
    }
  }
}
```

### 从带有原始字节的数据源查询 {#query-from-datasource-with-raw-bytes}

```json
{
  "queryType": "timeseries",
  "dataSource": {
    "type": "table",
    "name": "wikipedia_metrics"
  },
  "intervals": {
    "type": "intervals",
    "intervals": [
      "-146136543-09-08T08:23:32.096Z/146140482-04-24T15:36:27.903Z"
    ]
  },
  "granularity": {
    "type": "all"
  },
  "aggregations": [
    {
      "type": "Bitmap64ExactCountBuild",
      "name": "a0",
      "fieldName": "unique_added_values"
    }
  ]
}
```

### 从带有预聚合位图的数据源查询 {#query-from-datasource-with-pre-aggregated-bitmap}

```json
{
  "queryType": "timeseries",
  "dataSource": {
    "type": "table",
    "name": "wikipedia_metrics"
  },
  "intervals": {
    "type": "intervals",
    "intervals": [
      "-146136543-09-08T08:23:32.096Z/146140482-04-24T15:36:27.903Z"
    ]
  },
  "granularity": {
    "type": "all"
  },
  "aggregations": [
    {
      "type": "Bitmap64ExactCountMerge",
      "name": "a0",
      "fieldName": "unique_added_values"
    }
  ]
}
```

## 其他示例 {#other-examples}

### Kafka 摄取任务规范 {#kafka-ingestion-task-spec}

```json
{
  "type": "kafka",
  "spec": {
    "dataSchema": {
      "dataSource": "ticker_event_bitmap64_exact_count_rollup",
      "timestampSpec": {
        "column": "timestamp",
        "format": "millis",
        "missingValue": null
      },
      "dimensionsSpec": {
        "dimensions": [
          {
            "type": "string",
            "name": "key"
          }
        ],
        "dimensionExclusions": []
      },
      "metricsSpec": [
        {
          "type": "Bitmap64ExactCountBuild",
          "name": "count",
          "fieldName": "value"
        }
      ],
      "granularitySpec": {
        "type": "uniform",
        "segmentGranularity": "HOUR",
        "queryGranularity": "HOUR",
        "rollup": true,
        "intervals": null
      },
      "transformSpec": {
        "filter": null,
        "transforms": []
      }
    },
    "ioConfig": {
      "topic": "ticker_event",
      "inputFormat": {
        "type": "json",
        "flattenSpec": {
          "useFieldDiscovery": true,
          "fields": []
        },
        "featureSpec": {}
      },
      "replicas": 1,
      "taskCount": 1,
      "taskDuration": "PT3600S",
      "consumerProperties": {
        "bootstrap.servers": "localhost:9092"
      },
      "pollTimeout": 100,
      "startDelay": "PT5S",
      "period": "PT30S",
      "useEarliestOffset": false,
      "completionTimeout": "PT1800S",
      "lateMessageRejectionPeriod": null,
      "earlyMessageRejectionPeriod": null,
      "lateMessageRejectionStartDateTime": null,
      "stream": "ticker_event",
      "useEarliestSequenceNumber": false,
      "type": "kafka"
    }
  }
}
```

### 使用后聚合器的查询： {#query-with-post-aggregator}

```json
{
  "queryType": "timeseries",
  "dataSource": {
    "type": "table",
    "name": "ticker_event_bitmap64_exact_count_rollup"
  },
  "intervals": {
    "type": "intervals",
    "intervals": [
      "2020-09-13T06:35:35.000Z/146140482-04-24T15:36:27.903Z"
    ]
  },
  "descending": false,
  "virtualColumns": [],
  "filter": null,
  "granularity": {
    "type": "all"
  },
  "aggregations": [
    {
      "type": "count",
      "name": "cnt"
    },
    {
      "type": "Bitmap64ExactCountMerge",
      "name": "a0",
      "fieldName": "count"
    }
  ],
  "postAggregations": [
    {
      "type": "arithmetic",
      "fn": "/",
      "fields": [
        {
          "type": "bitmap64ExactCount",
          "name": "a0",
          "fieldName": "a0"
        },
        {
          "type": "fieldAccess",
          "name": "cnt",
          "fieldName": "cnt"
        }
      ],
      "name": "rollup_rate"
    }
  ],
  "limit": 2147483647
}
```
