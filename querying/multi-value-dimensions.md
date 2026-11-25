---
title: "多值维度"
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

# 多值维度

Apache&circledR; Druid 支持“多值”字符串维度。当输入字段包含一个值数组而不是单个值时，就会产生多值字符串维度，例如下面 JSON 数组示例中的 `tags` 值：

```
{"timestamp": "2011-01-12T00:00:00.000Z", "tags": ["t1","t2","t3"]} 
```

需要注意，多值维度与[数组类型](arrays.md)是不同的。数组类型的行为与标准 SQL 数组一致，而多值维度并非如此。本文介绍多值维度的行为，更多细节可参阅 [SQL 数据类型文档](sql-data-types.md#multi-value-strings-behavior)。

本文介绍多值维度的插入、过滤和分组行为。关于多值维度的内部表示，请参阅[段文档](../design/segments.md#multi-value-columns)。本文中的示例同时提供
[SQL](sql.md) 和 [Druid 原生查询](querying.md)两种形式。关于在 SQL 中处理多值字符串维度可用的函数，请参阅 [Druid SQL 文档](sql-multivalue-string-functions.md)。

下面各节基于以下示例数据介绍插入、过滤和分组行为，这些数据包含一个多值维度 `tags`。

```json lines
{"timestamp": "2011-01-12T00:00:00.000Z", "label": "row1", "tags": ["t1","t2","t3"]}
{"timestamp": "2011-01-13T00:00:00.000Z", "label": "row2", "tags": ["t3","t4","t5"]}
{"timestamp": "2011-01-14T00:00:00.000Z", "label": "row3", "tags": ["t5","t6","t7"]}
{"timestamp": "2011-01-14T00:00:00.000Z", "label": "row4", "tags": []}
```

## 摄取 {#ingestion}

### 原生批量摄取和流式摄取 {#native-batch-and-streaming-ingestion}
使用原生[批量](../ingestion/native-batch.md)摄取或流式摄取（例如 [Apache Kafka&circledR;](../ingestion/kafka-ingestion.md)）时，Druid Web 控制台的数据加载器可以检测出多值维度，并相应地配置 `dimensionsSpec`。

对于 TSV 或 CSV 数据，可以使用 `inputFormat` 中的 `listDelimiter` 字段指定多值分隔符。JSON 数据必须格式化为 JSON 数组，才能作为多值维度摄取。JSON 数据不需要配置 `inputFormat`。

下面是使用原生摄取导入本文示例数据时的 `dimensionsSpec` 示例：

```
"dimensions": [
  {
    "type": "string",
    "name": "label"
  },
  {
    "type": "string",
    "name": "tags",
    "multiValueHandling": "SORTED_ARRAY",
    "createBitmapIndex": true
  }
],
```

默认情况下，Druid 会对多值维度中的值进行排序。这一行为由 `multiValueHandling` 字段的 `SORTED_ARRAY` 值控制。你也可以将多值处理方式指定为：

* `SORTED_SET`：删除重复值
* `ARRAY`：保留值的原始顺序

关于如何配置多值处理方式，请参阅[维度对象](../ingestion/ingestion-spec.md#dimension-objects)。

### 基于 SQL 的摄取 {#sql-based-ingestion}
多值维度也可以通过[基于 SQL 的摄取](../multi-stage-query/index.md)插入。函数 `MV_TO_ARRAY` 和 `ARRAY_TO_MV` 分别可以帮助将 `VARCHAR` 转换为 `VARCHAR ARRAY`，以及将 `VARCHAR ARRAY` 转换为 `VARCHAR`。使用多阶段查询引擎插入数据时，`multiValueHandling` 不可用。

例如，插入本文所用的数据：
```sql
REPLACE INTO "mvd_example" OVERWRITE ALL
WITH "ext" AS (
  SELECT *
  FROM TABLE(
    EXTERN(
      '{"type":"inline","data":"{\"timestamp\": \"2011-01-12T00:00:00.000Z\", \"label\": \"row1\", \"tags\": [\"t1\",\"t2\",\"t3\"]}\n{\"timestamp\": \"2011-01-13T00:00:00.000Z\", \"label\": \"row2\", \"tags\": [\"t3\",\"t4\",\"t5\"]}\n{\"timestamp\": \"2011-01-14T00:00:00.000Z\", \"label\": \"row3\", \"tags\": [\"t5\",\"t6\",\"t7\"]}\n{\"timestamp\": \"2011-01-14T00:00:00.000Z\", \"label\": \"row4\", \"tags\": []}"}',
      '{"type":"json"}',
      '[{"name":"timestamp", "type":"STRING"},{"name":"label", "type":"STRING"},{"name":"tags", "type":"ARRAY<STRING>"}]'
    )
  )
)
SELECT
  TIME_PARSE("timestamp") AS "__time",
  "label",
  ARRAY_TO_MV("tags") AS "tags"
FROM "ext"
PARTITIONED BY DAY
```

### 带 rollup 的基于 SQL 的摄取 {#sql-based-ingestion-with-rollup}
这些输入数组也可以在转换为多值维度之前先进行分组：
```sql
REPLACE INTO "mvd_example_rollup" OVERWRITE ALL
WITH "ext" AS (
  SELECT *
  FROM TABLE(
    EXTERN(
      '{"type":"inline","data":"{\"timestamp\": \"2011-01-12T00:00:00.000Z\", \"label\": \"row1\", \"tags\": [\"t1\",\"t2\",\"t3\"]}\n{\"timestamp\": \"2011-01-13T00:00:00.000Z\", \"label\": \"row2\", \"tags\": [\"t3\",\"t4\",\"t5\"]}\n{\"timestamp\": \"2011-01-14T00:00:00.000Z\", \"label\": \"row3\", \"tags\": [\"t5\",\"t6\",\"t7\"]}\n{\"timestamp\": \"2011-01-14T00:00:00.000Z\", \"label\": \"row4\", \"tags\": []}"}',
      '{"type":"json"}',
      '[{"name":"timestamp", "type":"STRING"},{"name":"label", "type":"STRING"},{"name":"tags", "type":"ARRAY<STRING>"}]'
    )
  )
)
SELECT
  TIME_PARSE("timestamp") AS "__time",
  "label",
  ARRAY_TO_MV("tags") AS "tags",
  COUNT(*) AS "count"
FROM "ext"
GROUP BY 1, 2, "tags"
PARTITIONED BY DAY
```

注意，`GROUP BY` 子句中没有 `ARRAY_TO_MV`，因为我们只希望在分组*之后*再强制转换类型。


`EXTERN` 也可以将 `tags` 的输入类型声明为 `VARCHAR`，这与在包含多值维度的 Druid 表上查询时指定 `tags` 列类型的方式相同。在这种情况下，必须使用 `MV_TO_ARRAY`，因为多阶段查询引擎只支持将多值维度作为数组进行分组，所以必须先对它们进行强制转换。之后还需要在语句的 `SELECT` 部分使用 `ARRAY_TO_MV` 将这些数组转换回 `VARCHAR`。

```sql
REPLACE INTO "mvd_example_rollup" OVERWRITE ALL
WITH "ext" AS (
  SELECT *
  FROM TABLE(
    EXTERN(
      '{"type":"inline","data":"{\"timestamp\": \"2011-01-12T00:00:00.000Z\", \"label\": \"row1\", \"tags\": [\"t1\",\"t2\",\"t3\"]}\n{\"timestamp\": \"2011-01-13T00:00:00.000Z\", \"label\": \"row2\", \"tags\": [\"t3\",\"t4\",\"t5\"]}\n{\"timestamp\": \"2011-01-14T00:00:00.000Z\", \"label\": \"row3\", \"tags\": [\"t5\",\"t6\",\"t7\"]}\n{\"timestamp\": \"2011-01-14T00:00:00.000Z\", \"label\": \"row4\", \"tags\": []}"}',
      '{"type":"json"}'
    )
  ) EXTEND ("timestamp" VARCHAR, "label" VARCHAR, "tags" VARCHAR)
)
SELECT
  TIME_PARSE("timestamp") AS "__time",
  "label",
  ARRAY_TO_MV(MV_TO_ARRAY("tags")) AS "tags",
  COUNT(*) AS "count"
FROM "ext"
GROUP BY 1, 2, MV_TO_ARRAY("tags")
PARTITIONED BY DAY
```

## 查询多值维度 {#querying-multi-value-dimensions}

### 过滤 {#filtering}

所有查询类型以及[过滤聚合器](aggregations.md#filtered-aggregator)都可以对多值维度进行过滤。
过滤器在多值维度上遵循以下规则：

- 值过滤器（如 "selector"、"bound" 和 "in"）只要多值维度中有任意一个值与过滤器匹配，
  就会匹配该行。
- 列比较（Column Comparison）过滤器在维度之间存在任意重叠时匹配该行。
- 匹配 `null` 或 `""`（空字符串）的值过滤器会匹配多值维度中的空单元格。
- 逻辑表达式过滤器的行为与在单值维度上相同："and" 在所有底层过滤器都匹配某行时匹配该行；
  "or" 在任意一个底层过滤器匹配某行时匹配该行；"not" 在底层过滤器不匹配某行时
  匹配该行。
  
下面的示例说明了这些规则。该查询使用 "or" 过滤器匹配上述数据集中的 row1 和 row2，但不匹配 row3：

```sql
SELECT *
FROM "mvd_example_rollup"
WHERE tags = 't1' OR tags = 't3'
```

返回
```json lines
{"__time":"2011-01-12T00:00:00.000Z","label":"row1","tags":"[\"t1\",\"t2\",\"t3\"]","count":1}
{"__time":"2011-01-13T00:00:00.000Z","label":"row2","tags":"[\"t3\",\"t4\",\"t5\"]","count":1}
```

原生查询还可以执行在 SQL 中会被视为“矛盾”的过滤，例如下面这个 "and" 过滤器只会匹配上述数据集中的 row1：

```
{
  "type": "and",
  "fields": [
    {
      "type": "selector",
      "dimension": "tags",
      "value": "t1"
    },
    {
      "type": "selector",
      "dimension": "tags",
      "value": "t3"
    }
  ]
}
```

返回结果为
```json lines
{"__time":"2011-01-12T00:00:00.000Z","label":"row1","tags":"[\"t1\",\"t2\",\"t3\"]","count":1}
```

多值维度还会把空行视为 `null`，例如：
```sql
SELECT *
FROM "mvd_example_rollup"
WHERE tags is null
```

结果为：
```json lines
{"__time":"2011-01-14T00:00:00.000Z","label":"row4","tags":null,"count":1}
```

### 分组 {#grouping}

使用 SQL 或原生 [topN](topnquery.md)、[groupBy](groupbyquery.md) 查询对多值维度进行分组时，匹配行中的*所有*值
都会被用来为每个值生成一个分组。这类似于隐式的 SQL `UNNEST`
操作。这意味着查询返回的分组数可能多于行数。例如，在维度
`tags` 上使用过滤器 `"t1" AND "t3"` 的 topN 查询只会匹配 row1，并生成包含三个分组的结果：
`t1`、`t2` 和 `t3`。

如果只需要包含与过滤器匹配的值，可以使用 SQL 函数 [`MV_FILTER_ONLY`/`MV_FILTER_NONE`](sql-multivalue-string-functions.md)、
[过滤虚拟列](virtual-columns.md#list-filtered-virtual-column)或[过滤 dimensionSpec](dimensionspecs.md#filtered-dimensionspecs)。这样还可以提升性能。

#### 示例：不带过滤的 SQL 分组查询 {#example-sql-grouping-query-with-no-filtering}
```sql
SELECT label, tags
FROM "mvd_example_rollup"
GROUP BY 1,2
```
结果为：
```json lines
{"label":"row1","tags":"t1"}
{"label":"row1","tags":"t2"}
{"label":"row1","tags":"t3"}
{"label":"row2","tags":"t3"}
{"label":"row2","tags":"t4"}
{"label":"row2","tags":"t5"}
{"label":"row3","tags":"t5"}
{"label":"row3","tags":"t6"}
{"label":"row3","tags":"t7"}
{"label":"row4","tags":null}
```

#### 示例：带过滤器的 SQL 分组查询 {#example-sql-grouping-query-with-a-filter}
```sql
SELECT label, tags
FROM "mvd_example_rollup"
WHERE label in ('row1','row2')
GROUP BY 1,2
```

结果：
```json lines
{"label":"row1","tags":"t1"}
{"label":"row1","tags":"t2"}
{"label":"row1","tags":"t3"}
{"label":"row2","tags":"t3"}
{"label":"row2","tags":"t4"}
{"label":"row2","tags":"t5"}
```

#### 示例：不带过滤的原生 GroupBy 查询 {#example-native-groupby-query-with-no-filtering}

详情请参阅 [GroupBy 查询](groupbyquery.md)。

```json
{
  "queryType": "groupBy",
  "dataSource": "test",
  "intervals": [
    "1970-01-01T00:00:00.000Z/3000-01-01T00:00:00.000Z"
  ],
  "granularity": {
    "type": "all"
  },
  "dimensions": [
    {
      "type": "default",
      "dimension": "tags",
      "outputName": "tags"
    }
  ],
  "aggregations": [
    {
      "type": "count",
      "name": "count"
    }
  ]
}
```

该查询返回以下结果：

```json
[
  {
    "timestamp": "1970-01-01T00:00:00.000Z",
    "event": {
      "count": 1,
      "tags": "t1"
    }
  },
  {
    "timestamp": "1970-01-01T00:00:00.000Z",
    "event": {
      "count": 1,
      "tags": "t2"
    }
  },
  {
    "timestamp": "1970-01-01T00:00:00.000Z",
    "event": {
      "count": 2,
      "tags": "t3"
    }
  },
  {
    "timestamp": "1970-01-01T00:00:00.000Z",
    "event": {
      "count": 1,
      "tags": "t4"
    }
  },
  {
    "timestamp": "1970-01-01T00:00:00.000Z",
    "event": {
      "count": 2,
      "tags": "t5"
    }
  },
  {
    "timestamp": "1970-01-01T00:00:00.000Z",
    "event": {
      "count": 1,
      "tags": "t6"
    }
  },
  {
    "timestamp": "1970-01-01T00:00:00.000Z",
    "event": {
      "count": 1,
      "tags": "t7"
    }
  }
]
```

注意，原始行被“展开”成了多行并进行了合并。

#### 示例：带 selector 查询过滤器的原生 GroupBy 查询 {#example-native-groupby-query-with-a-selector-query-filter}

关于 selector 查询过滤器的详情，请参阅[查询过滤器](filters.md)。

```json
{
  "queryType": "groupBy",
  "dataSource": "test",
  "intervals": [
    "1970-01-01T00:00:00.000Z/3000-01-01T00:00:00.000Z"
  ],
  "filter": {
    "type": "selector",
    "dimension": "tags",
    "value": "t3"
  },
  "granularity": {
    "type": "all"
  },
  "dimensions": [
    {
      "type": "default",
      "dimension": "tags",
      "outputName": "tags"
    }
  ],
  "aggregations": [
    {
      "type": "count",
      "name": "count"
    }
  ]
}
```

该查询返回以下结果：

```json
[
  {
    "timestamp": "1970-01-01T00:00:00.000Z",
    "event": {
      "count": 1,
      "tags": "t1"
    }
  },
  {
    "timestamp": "1970-01-01T00:00:00.000Z",
    "event": {
      "count": 1,
      "tags": "t2"
    }
  },
  {
    "timestamp": "1970-01-01T00:00:00.000Z",
    "event": {
      "count": 2,
      "tags": "t3"
    }
  },
  {
    "timestamp": "1970-01-01T00:00:00.000Z",
    "event": {
      "count": 1,
      "tags": "t4"
    }
  },
  {
    "timestamp": "1970-01-01T00:00:00.000Z",
    "event": {
      "count": 1,
      "tags": "t5"
    }
  }
]
```

你可能会惊讶地发现结果中包含了 "t1"、"t2"、"t4" 和 "t5"。这是因为查询过滤器是在
展开之前作用于行的。对于多值维度，值为 "t3" 的过滤器会匹配 row1 和 row2，
随后才进行展开。对于多值维度，只要多个值中有任意一个值与查询过滤器匹配，
查询过滤器就会匹配该行。

#### 示例：带 selector 查询过滤器和维度过滤器的原生 GroupBy 查询 {#example-native-groupby-query-with-selector-query-and-dimension-filters}

要解决上述问题、只获取 "t3" 的行，可以像下面的查询那样使用“过滤维度规范”（filtered dimension spec）。

详情请参阅 [dimensionSpecs](dimensionspecs.md#filtered-dimensionspecs) 中的过滤 `dimensionSpecs`。

```json
{
  "queryType": "groupBy",
  "dataSource": "test",
  "intervals": [
    "1970-01-01T00:00:00.000Z/3000-01-01T00:00:00.000Z"
  ],
  "filter": {
    "type": "selector",
    "dimension": "tags",
    "value": "t3"
  },
  "granularity": {
    "type": "all"
  },
  "dimensions": [
    {
      "type": "listFiltered",
      "delegate": {
        "type": "default",
        "dimension": "tags",
        "outputName": "tags"
      },
      "values": ["t3"]
    }
  ],
  "aggregations": [
    {
      "type": "count",
      "name": "count"
    }
  ]
}
```

该查询返回以下结果：

```json
[
  {
    "timestamp": "1970-01-01T00:00:00.000Z",
    "event": {
      "count": 2,
      "tags": "t3"
    }
  }
]
```

注意，对于 groupBy 查询，使用 [having spec](having.md) 也可以得到类似的结果，但使用过滤
`dimensionSpec` 效率要高得多，因为它作用于查询处理管道的最底层。
而 having spec 是在 groupBy 查询处理的最外层应用的。

## 禁止在多值列上执行 GroupBy {#disable-groupby-on-multi-value-columns}

可以在[查询上下文](query-context-reference.md)中设置 `groupByEnableMultiValueUnnesting: false`，禁用 groupBy 的隐式展开行为。
在这种模式下，groupBy 引擎会返回错误，而不是完成查询。这是一项安全
功能，适用于你认为所有维度都是单值、并希望引擎拒绝任何被意外包含的
多值维度的场景。

## 数组与多值维度的区别 {#differences-between-arrays-and-multi-value-dimensions}
不要将字符串数组与[多值维度](multi-value-dimensions.md)混淆。数组和多值维度存储在不同的列类型中，查询行为也不同。如有需要，可以使用函数 `MV_TO_ARRAY` 和 `ARRAY_TO_MV` 在两者之间转换。一般来说，我们建议尽可能使用数组，因为它是更新、更强大的功能，并且行为符合 SQL 标准。

摄取时要格外小心，确保得到你想要的类型。

使用 JSON 摄取规范进行摄取时，例如[原生批量](../ingestion/native-batch.md)摄取或流式摄取（如 [Apache Kafka](../ingestion/kafka-ingestion.md)），要得到数组，请使用维度类型 `auto` 或启用 `useSchemaDiscovery`。执行[基于 SQL 的摄取](../multi-stage-query/index.md)时，编写生成数组的查询即可。数组可以包含字符串或数字。

使用 JSON 摄取规范进行摄取时，要得到多值维度，请使用维度类型 `string`，并且不要启用 `useSchemaDiscovery`。执行[基于 SQL 的摄取](../multi-stage-query/index.md)时，用 [`ARRAY_TO_MV`](multi-value-dimensions.md#sql-based-ingestion) 包裹数组。多值维度只能包含字符串。

可以通过查询 `INFORMATION_SCHEMA.COLUMNS` 表来判断列的类型，查询示例如下：

```sql
SELECT COLUMN_NAME, DATA_TYPE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME = 'mytable'
```

数组的类型为 `ARRAY`，多值字符串的类型为 `VARCHAR`。
