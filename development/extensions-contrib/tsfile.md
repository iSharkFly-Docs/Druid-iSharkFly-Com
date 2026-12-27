---
title: "Apache TsFile input format"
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

# Apache TsFile 输入格式

要使用此 Apache Druid 扩展，请在扩展加载列表中[包含](../../configuration/extensions.md#loading-extensions) `druid-tsfile-extensions`。

此扩展使 Druid 能够摄取 [Apache TsFile](https://tsfile.apache.org/) 文件。TsFile 是 [Apache IoTDB](https://iotdb.apache.org/) 所使用的时间序列数据列式存储格式。它通过 TsFile Java 库读取，版本为 2.5.0。

该扩展支持从本地文件以及 Druid 可将其作为文件读取的任何输入源（例如 S3）进行批量摄取。本地文件会就地读取；来自远程输入源的文件会先被拉取到任务的临时目录中，因此非本地输入源需要有足够的本地磁盘空间，能够容纳同一时间的一个文件。

## TsFile 输入格式 {#tsfile-input-format}

| 字段 | 类型 | 描述 | 是否必需 |
|-------|------|-------------|----------|
| type | String | 必须为 `tsfile` | 是 |
| tables | Array of String | 要读取的表。省略或为空时，读取文件中的所有表。 | 否 |
| columns | Array of String | 要读取的列。省略或为空时，读取摄取 schema 所隐含的列：即摄取规范中的维度和指标，或 SQL 摄取中外部表的列签名。当 schema 未明确指定列时，读取所有列。 | 否 |
| interval | String | 要读取的时间范围，采用 Druid 间隔格式（`start/end`）。该范围不包含结束时间。省略时，每个文件都会被完整读取。 | 否 |

### 时间范围裁剪 {#time-range-pruning}

设置 `interval` 后，它会被下推到 TsFile 读取器，读取器会利用每个 chunk 中存储的时间统计信息跳过不在范围内的 chunk。只返回匹配的行。

Druid 不会将任务的时间窗口传递给输入格式，因此必须在此处显式设置时间范围。行仍会照常按粒度规范进行过滤。

### 时间戳 {#timestamp}

TsFile 存储自身的时间戳，该时间戳在 Druid 中以列名 `Time` 呈现。因此，摄取规范必须选择 `Time` 作为时间戳列，并使用数值格式，例如：

```json
"timestampSpec": {
  "column": "Time",
  "format": "millis"
}
```

如果将 `timestampSpec.column` 设置为其他名称，TsFile 时间戳也会被放到该名称下，以便现有的摄取规范仍能正常工作。在这种情况下，同名的 TsFile 列会被遮蔽。

### 列类型 {#column-types}

标签、字段和属性列都会被转换为输入行。TsFile 数据类型的映射关系如下：

| TsFile 类型 | Druid 值 |
|-------------|-------------|
| INT32 | Integer |
| INT64 | Long |
| FLOAT | Float |
| DOUBLE | Double |
| BOOLEAN | Boolean |
| TEXT, STRING | String |
| TIMESTAMP | Long（纪元毫秒） |
| DATE | Integer（纪元天数） |
| BLOB | Base64 编码的 String |

不支持 `VECTOR`、`OBJECT`、`ROW` 和 `UNKNOWN` 列；请求读取这些列会导致摄取任务失败。
空值会从行中省略。

## 示例：本地批量摄取 {#example-local-batch-ingestion}

假设 TsFile 文件 `sensor.tsfile` 包含表 `sensor`，其中标签列为 `region` 和 `device`，值列为 `temperature`、`humidity` 和 `status`。以下规范可以摄取该文件：

```json
{
  "type": "index_parallel",
  "spec": {
    "ioConfig": {
      "type": "index_parallel",
      "inputSource": {
        "type": "local",
        "baseDir": "/data/tsfile",
        "filter": "*.tsfile"
      },
      "inputFormat": {
        "type": "tsfile",
        "tables": ["sensor"],
        "columns": ["region", "device", "temperature", "humidity", "status"]
      }
    },
    "dataSchema": {
      "dataSource": "sensor",
      "timestampSpec": {
        "column": "Time",
        "format": "millis"
      },
      "dimensionsSpec": {
        "dimensions": ["region", "device"]
      },
      "metricsSpec": [
        {"type": "doubleSum", "name": "temperature", "fieldName": "temperature"},
        {"type": "doubleSum", "name": "humidity", "fieldName": "humidity"}
      ],
      "granularitySpec": {
        "type": "uniform",
        "segmentGranularity": "DAY",
        "queryGranularity": "MINUTE",
        "rollup": true
      }
    },
    "tuningConfig": {
      "type": "index_parallel"
    }
  }
}
```

## 示例：基于 SQL 的摄取 {#example-sql-based-ingestion}

同一文件也可以通过 MSQ `INSERT ... SELECT` 语句加载。`EXTERN` 接受输入源规范、输入格式规范以及外部表的列签名：

```sql
INSERT INTO sensor
SELECT
  MILLIS_TO_TIMESTAMP("Time") AS __time,
  region,
  device,
  temperature
FROM TABLE(
  EXTERN(
    '{"type":"local","baseDir":"/data/tsfile","filter":"*.tsfile"}',
    '{"type":"tsfile","tables":["sensor"]}',
    '[{"name":"Time","type":"long"},{"name":"region","type":"string"},'
    '{"name":"device","type":"string"},{"name":"temperature","type":"double"}]'
  )
)
PARTITIONED BY DAY
```

TsFile 隐式的 `Time` 列在列签名中被声明为 `long`，并通过 `MILLIS_TO_TIMESTAMP` 转换为 `__time`。未在列签名中列出的列不会被读取。

## 限制 {#limitations}

- 该输入格式不可切分。对于 `local`、`s3` 或 `gcs` 等可切分的输入源，Druid 仍会以每个任务一个文件的方式并行摄取。
- Druid 的段粒度不会下推到 TsFile。如需只读取文件的一部分，请设置 `interval`。
- 单个摄取规范只读取一种行 schema。如果一个文件包含多个列不同的表，请通过 `tables` 选择其中一个表，或分别摄取每个表。
