---
title: "迁移指南：SQL 兼容模式"
sidebar_label: "SQL 兼容模式"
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

# 迁移指南：SQL 兼容模式

在 Apache&circledR; Druid 32.0.0 中，与 ANSI SQL 标准不兼容的旧版配置已被移除。 

这些配置包括：
* `druid.generic.useDefaultValueForNull`
* `druid.expressions.useStrictBooleans`
* `druid.generic.useThreeValueLogicForNativeFilters`

本指南为依赖旧版 Druid null 处理行为的 Druid 运维人员提供迁移策略，帮助他们过渡到 Druid 32.0.0 或更高版本。

## SQL 兼容的 null 处理 {#sql-compliant-null-handling}

从 Druid 28.0.0 开始，Druid 默认以 ANSI SQL 兼容的 null 处理模式写入段，而在 Druid 32.0.0 中，该模式已不再可配置。
这是对旧版行为的改变，意味着 Druid 对字符串维度会将 null 值与空字符串区分存储，对数值维度则会将 null 值与 0 区分存储。

这可能会影响你的应用行为，因为 ANSI SQL 标准规定，任何与 null 的比较结果都是未知（unknown）。
根据这种三值逻辑，`x <> 'some value'` 只会返回非 null 的值。

请参阅 [Null 处理教程](../tutorials/tutorial-sql-null.md)，了解 Druid 中 null 处理的工作原理。

## 旧版 null 处理与二值过滤逻辑 {#legacy-null-handling-and-two-valued-filter-logic}

在 Druid 28.0.0 之前，Druid 默认使用一种旧版模式，该模式存储默认值而不是 null。
在此模式下，Druid 在摄取时创建的段具有以下特征：

- 字符串列无法区分空字符串 `''` 与 null。
    因此，Druid 将这两个值视为可互换的。
- 数值列无法表示值为 null 的行。
    因此，Druid 存储 `0` 而不是 `null`。

## 迁移到 SQL 兼容模式 {#migrate-to-sql-compliant-mode}

如果你的业务逻辑依赖旧版模式的行为，你可以通过以下选项，以 ANSI SQL 兼容的 null 处理模式运行 Druid：

- 修改传入的数据，使用[避免 null](#replace-null-values-at-ingestion-time)或[避免空字符串](#coerce-empty-strings-to-null-at-ingestion-time)的方式，从而获得与旧版模式相同的查询行为。这意味着需要修改你的摄取 SQL 查询和摄取规范，以处理 null 或空字符串。
    例如，将字符串列中的 null 替换为空字符串，或将数值列中的 null 替换为 0。
    但这样一来，你现有的查询就能够像 Druid 处于旧版模式下一样运行。
    如果你不关心保留 null 值，这是一个不错的选择。

- 保留 null 值，并[更新所有 SQL 查询，使其符合 ANSI SQL 兼容标准](#rewrite-your-queries-to-be-sql-compliant)。
    这意味着你可以原样保留带有 null 的传入数据。
    但是，你必须将所有受影响的客户端查询重写为符合 ANSI SQL 标准。
    如果你需要保留 null 值，请选择此选项。

### 在摄取时替换 null 值 {#replace-null-values-at-ingestion-time}

如果你不需要在 Druid 中保留 null 值，可以在摄取时使用转换（transform）将 null 替换为其他值。

假设输入数据如下：

```json
{"time":"2024-01-01T00:00:00.000Z","string_example":"my_string","number_example":99}
{"time":"2024-01-02T00:00:00.000Z","string_example":"","number_example":0}
{"time":"2024-01-03T00:00:00.000Z","string_example":null,"number_example":null}
```
 
以下示例演示了如何在摄取时使用 COALESCE 和 NVL 避免 Druid 中出现 null 值：

<Tabs :tabs='[{"label":"基于 SQL 的批量摄取","value":"0"},{"label":"基于 JSON 的批量摄取","value":"1"}]'>

<TabItem value="0">

```sql
REPLACE INTO "no_nulls_example" OVERWRITE ALL
WITH "ext" AS (
  SELECT *
  FROM TABLE(
    EXTERN(
      '{"type":"inline","data":"{\"time\":\"2024-01-01T00:00:00.000Z\",\"string_example\":\"my_string\",\"number_example\":99}\n{\"time\":\"2024-01-02T00:00:00.000Z\",\"string_example\":\"\",\"number_example\":0}\n{\"time\":\"2024-01-03T00:00:00.000Z\",\"string_example\":null,\"number_example\":null}"}',
      '{"type":"json"}'
    )
  ) EXTEND ("time" VARCHAR, "string_example" VARCHAR, "number_example" BIGINT)
)
SELECT
  TIME_PARSE("time") AS "__time",
  -- Replace any null string values with an empty string
  COALESCE("string_example",'') AS string_example,
  -- Replace any null numeric values with 0
  NVL("number_example",0) AS number_example
FROM "ext"
PARTITIONED BY MONTH
```
</TabItem>

<TabItem value="1">

```json
{
  "type": "index_parallel",
  "spec": {
    "ioConfig": {
      "type": "index_parallel",
      "inputSource": {
        "type": "inline",
        "data": "{\"time\":\"2024-01-01T00:00:00.000Z\",\"string_example\":\"my_string\",\"number_example\":99}\n{\"time\":\"2024-01-02T00:00:00.000Z\",\"string_example\":\"\",\"number_example\":0}\n{\"time\":\"2024-01-03T00:00:00.000Z\",\"string_example\":null,\"number_example\":null}"
      },
      "inputFormat": {
        "type": "json"
      }
    },
    "tuningConfig": {
      "type": "index_parallel",
      "partitionsSpec": {
        "type": "dynamic"
      }
    },
    "dataSchema": {
      "dataSource": "inline_data_native",
      "timestampSpec": {
        "column": "time",
        "format": "iso"
      },
      "dimensionsSpec": {
        "dimensions": [
          "string_example",
          {
            "type": "long",
            "name": "number_example"
          }
        ]
      },
      "granularitySpec": {
        "queryGranularity": "none",
        "rollup": false,
        "segmentGranularity": "MONTH"
      },
      "transformSpec": {
        "transforms": [
          {
            "type": "expression",
            "name": "string_example",
            "expression": "COALESCE(\"string_example\",'')"
          },
          {
            "type": "expression",
            "name": "number_example",
            "expression": "NVL(\"number_example\",0)"
          }
        ]
      }
    }
  }
}
```

</TabItem>
</Tabs>

Druid 摄取后的数据不包含 null 值，如下所示：

| `__time` | `string_example` | `number_example`|
| -- | -- | -- |
| `2024-01-01T00:00:00.000Z`| `my_string`| 99 |
| `2024-01-02T00:00:00.000Z`| `empty`| 0 |
| `2024-01-03T00:00:00.000Z`| `empty`| 0 |

### 在摄取时将空字符串转换为 null {#coerce-empty-strings-to-null-at-ingestion-time}

在旧版模式下，Druid 在等值比较时会将空字符串识别为 null。
如果你的查询依赖空字符串来表示 null，可以在摄取时使用 NULLIF 将空字符串转换为 null。

例如，考虑以下示例输入数据：

```json
{"time":"2024-01-01T00:00:00.000Z","string_example":"my_string"}
{"time":"2024-01-02T00:00:00.000Z","string_example":""}
{"time":"2024-01-03T00:00:00.000Z","string_example":null}
```

在旧版模式下，Druid 会为第三条记录写入空字符串。
因此，以下查询返回 2：

```sql
SELECT count(*)
FROM "null_string"
WHERE "string_example" IS NULL
```

在 SQL 兼容模式下，Druid 会区分空字符串和 null，因此同一查询将返回 1。
以下示例展示了如何将空字符串转换为 null，以适配 IS NULL 比较：

<Tabs :tabs='[{"label":"基于 SQL 的批量摄取","value":"0"},{"label":"基于 JSON 的批量摄取","value":"1"}]'>

<TabItem value="0">

```sql
REPLACE INTO "null_string" OVERWRITE ALL
WITH "ext" AS (
  SELECT *
  FROM TABLE(
    EXTERN(
      '{"type":"inline","data":"{\"time\":\"2024-01-01T00:00:00.000Z\",\"string_example\":\"my_string\"}\n{\"time\":\"2024-01-02T00:00:00.000Z\",\"string_example\":\"\"}\n{\"time\":\"2024-01-03T00:00:00.000Z\",\"string_example\":null}"}',
      '{"type":"json"}'
    )
  ) EXTEND ("time" VARCHAR, "string_example" VARCHAR)
)
SELECT
  TIME_PARSE("time") AS "__time",
  NULLIF("string_example",'') AS "string_example"
FROM "ext"
PARTITIONED BY MONTH
```

</TabItem>

<TabItem value="1">

```json
{
  "type": "index_parallel",
  "spec": {
    "ioConfig": {
      "type": "index_parallel",
      "inputSource": {
        "type": "inline",
        "data": "{\"time\":\"2024-01-01T00:00:00.000Z\",\"string_example\":\"my_string\"}\n{\"time\":\"2024-01-02T00:00:00.000Z\",\"string_example\":\"\"}\n{\"time\":\"2024-01-03T00:00:00.000Z\",\"string_example\":null}"
      },
      "inputFormat": {
        "type": "json"
      }
    },
    "tuningConfig": {
      "type": "index_parallel",
      "partitionsSpec": {
        "type": "dynamic"
      }
    },
    "dataSchema": {
      "dataSource": "null_string",
      "timestampSpec": {
        "column": "time",
        "format": "iso"
      },
      "transformSpec": {
        "transforms": [
          {
            "type": "expression",
            "expression": "case_searched((\"string_example\" == ''),null,\"string_example\")",
            "name": "string_example"
          }
        ]
      },
      "dimensionsSpec": {
        "dimensions": [
          "string_example"
        ]
      },
      "granularitySpec": {
        "queryGranularity": "none",
        "rollup": false,
        "segmentGranularity": "month"
      }
    }
  }
}
```

</TabItem>
</Tabs>

Druid 摄取后的数据不包含空字符串，如下所示：

| `__time` | `string_example` |
| -- | -- | -- |
| `2024-01-01T00:00:00.000Z`| `my_string`|
| `2024-01-02T00:00:00.000Z`| `null`|
| `2024-01-03T00:00:00.000Z`| `null`|

因此，`SELECT count(*) FROM "null_string" WHERE "string_example" IS NULL` 返回 2。

### 将查询改写为 SQL 兼容 {#rewrite-your-queries-to-be-sql-compliant}

如果你希望在 Druid 中保留数据中的 null 值，可以使用以下符合 ANSI SQL 标准的查询策略，以获得与旧版 null 处理相同的结果：

- 修改不等式查询，使其包含 null 值。
  例如，`x <> 'some value'` 改写为 `(x <> 'some value' OR x IS NULL)`。
- 使用 COALESCE 或 NVL 将 null 替换为某个值。
  例如，`x + 1` 改写为 `NVL(numeric_value, 0)+1`。

假设有以下 Druid 数据源 `null_example`：

| `__time` | `string_example` | `number_example`|
| -- | -- | -- |
| `2024-01-01T00:00:00.000Z`| `my_string`| 99 |
| `2024-01-02T00:00:00.000Z`| `empty`| 0 |
| `2024-01-03T00:00:00.000Z`| `null`| null |

Druid 在等值比较中会排除 null 字符串。例如：

```sql
SELECT COUNT(*) AS count_example
FROM "null_example"
WHERE "string_example"<> 'my_string'
```

Druid 返回 1，因为 null 被视为未知：它既不等于该值，也不与该值不相等。

若要在结果中统计 null 值，可以使用 OR 运算符：

```sql
SELECT COUNT(*) AS count_example
FROM "null_example"
WHERE ("string_example"<> 'my_string') OR "string_example" IS NULL
```

Druid 返回 2。
若要获得相同的结果，也可以使用 IS DISTINCT FROM 进行 null 安全的比较：

```sql
SELECT COUNT(*) as count_example
FROM "null_example"
WHERE "string_example" IS DISTINCT FROM 'my_string'
```

同样，算术运算符作用于 null 时也会返回 null。例如：

```sql
SELECT "number_example" + 1 AS additon_example
FROM "null_example"
```

根据 ANSI SQL 标准，null 加上任何值都为 null，因此 Druid 返回以下结果：

| `addition_example`|
| -- |
| 100 |
| 1 |
| null |

若要在算术运算中避免 null，请使用 NVL。例如：

```sql
SELECT NVL("number_example",0) + 1 AS additon_example
FROM "null_example"
```

Druid 返回以下结果：

| `addition_example` |
| -- |
| 100 |
| 1 |
| 1 |

## 了解更多 {#learn-more}

更多信息请参阅以下主题：
 - [Null 处理教程](../tutorials/tutorial-sql-null.md)，了解 Druid 默认的 null 处理方式。
 - [Null 值](../querying/sql-data-types.md#null-values)，了解 Druid 的 null 值说明。
 - [处理 null 值](../design/segments.md#handling-null-values)，了解 Druid 如何存储 null 值的详细信息。
