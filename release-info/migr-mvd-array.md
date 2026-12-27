---
title: "迁移指南：从 MVD 迁移到数组"
sidebar_label: "从 MVD 迁移到数组"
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

# 迁移指南：从 MVD 迁移到数组

Druid 现在支持符合 SQL 标准的[数组](../querying/arrays.md)。只要有可能，我们都建议使用数组而不是[多值维度](../querying/multi-value-dimensions.md)（MVD）。
对于新项目以及涉及多种数据类型的复杂用例，请使用数组。MVD 适用于特定用例，例如像普通字符串那样直接对单个元素进行操作。如果你的操作涉及整个数组的值（包括行内值的顺序），请使用数组而不是 MVD。

## 数组与 MVD 的对比 {#comparison-between-arrays-and-mvds}

下表比较了数组与 MVD 的一般行为。
关于数组与 MVD 在具体查询上的差异，请参阅[查询数组和 MVD](#querying-arrays-and-mvds)。

|  | 数组| MVD |
|---|---|---|
| 数据类型 | 支持 VARCHAR、BIGINT 和 DOUBLE 类型（ARRAY\&lt;STRING\&gt;、ARRAY\&lt;LONG\&gt;、ARRAY\&lt;DOUBLE\&gt;） | 仅支持字符串（VARCHAR）数组 |
| SQL 兼容性 | 表现与标准 SQL 数组一致，符合 SQL 标准行为 | 表现为 SQL 的 VARCHAR，而非标准 SQL 数组，需要使用特殊的 SQL 函数才能实现类似数组的行为。参见[示例](#examples)。 |
| 摄取 | <ul><li>JSON 数组会被摄取为 Druid 数组</li><li>在基于 SQL 的摄取中，通过查询上下文参数 `arrayIngestMode` 进行管理。支持的选项为 `array`、`mvd` 和 `none`。注意，如果将此模式设置为 `none`，那么当你尝试存储任何类型的数组时，Druid 都会抛出异常。</li></ul> | <ul><li>JSON 数组会被摄取为 MVD</li><li>在基于 SQL 的摄取中，使用 [ARRAY_TO_MV](../querying/sql-functions.md#array_to_mv) 等函数进行管理</li></ul> |
| 过滤与分组 | <ul><li>过滤器和分组匹配整个数组值</li><li>可以用作 GROUP BY 键，基于整个数组值进行分组</li><li>使用 [UNNEST 运算符](#group-by-array-elements)可以基于单个数组元素进行分组</li></ul> | <ul><li>过滤器匹配数组中的任意值</li><li>分组会为每个单独的值生成一个分组，类似于隐式的 UNNEST</li></ul> |
| 转换 | 使用 [MV_TO_ARRAY](../querying/sql-functions.md#mv_to_array) 将 MVD 转换为数组 | 使用 [ARRAY_TO_MV](../querying/sql-functions.md#array_to_mv) 将数组转换为 MVD |

## 查询数组和 MVD {#querying-arrays-and-mvds}

在 SQL 查询中，Druid 对数组的处理方式与 MVD 不同。
数组列中的一个值被视为单个数组实体（SQL ARRAY），而 MVD 列中的一个值则被视为各个字符串（SQL VARCHAR）。
即使同一 MVD 中的多个字符串值仍然作为 MVD 列中的单个字段存储，这种行为依然成立。

例如，假设将相同的值 `['a', 'b', 'c']` 分别摄取到一个数组列和一个 MVD 列中。
在查询中，你想通过将某个值与 `['a', 'b', 'c']` 进行比较来过滤结果。

* 对于数组列，只有当等值过滤器匹配整个数组时，Druid 才会返回该行。  
例如：`WHERE "array_column" = ARRAY['a', 'b', 'c']`。

* 对于 MVD 列，只要等值过滤器匹配 MVD 中的任意值，Druid 就会返回该行。  
例如，以下任意一个过滤器都会使查询返回该行：  
`WHERE "mvd_column" = 'a'`  
`WHERE "mvd_column" = 'b'`  
`WHERE "mvd_column" = 'c'`

在编写涉及过滤或分组的查询时，请注意数组与 MVD 之间的这一差异。

当查询同时应用过滤和分组时，MVD 可能会返回看起来与过滤条件不匹配的行，
因为分组是在 Druid 应用过滤之后进行的。示例请参见[过滤并按数组元素分组](#filter-and-group-by-array-elements)。

## 示例 {#examples}

以下示例展示了数组与 MVD 之间几组对应的查询。
更多信息和示例，请参阅[查询数组](../querying/arrays.md#querying-arrays)和[查询多值维度](../querying/multi-value-dimensions.md#querying-multi-value-dimensions)。

### 按数组元素过滤 {#filter-by-an-array-element}

过滤出数组或 MVD 中包含某个特定值的行。

#### 数组 {#array}

```sql
SELECT label, tags
FROM "array_example"
WHERE ARRAY_CONTAINS(tags, 't3')
```

#### MVD {#mvd}

```sql
SELECT label, tags
FROM "mvd_example"
WHERE tags = 't3'
```

### 按一个或多个元素过滤 {#filter-by-one-or-more-elements}

过滤出数组或 MVD 包含一个或多个元素的行。
注意，[ARRAY_OVERLAP](../querying/sql-functions.md#array_overlap) 检查的是是否存在任意重叠的元素，而上一个示例中的 [ARRAY_CONTAINS](../querying/sql-functions.md#array_contains) 检查的是是否包含所有元素。

#### 数组 {#array-1}

```sql
SELECT *
FROM "array_example"
WHERE ARRAY_OVERLAP(tags, ARRAY['t1', 't7'])
```

#### MVD {#mvd-1}

```sql
SELECT *
FROM "mvd_example"
WHERE tags = 't1' OR tags = 't7'
```

### 使用数组相等性过滤 {#filter-using-array-equality}

过滤出数组或 MVD 与参考数组相等的行。

#### 数组 {#array-2}

```sql
SELECT *
FROM "array_example"
WHERE tags = ARRAY['t1', 't2', 't3']
```

#### MVD {#mvd-2}

```sql
SELECT *
FROM "mvd_example"
WHERE MV_TO_ARRAY(tags) = ARRAY['t1', 't2', 't3']
```

### 按数组分组结果 {#group-results-by-array}

按数组或 MVD 对结果进行分组。

#### 数组 {#array-3}

```sql
SELECT label, tags
FROM "array_example"
GROUP BY 1, 2
```

#### MVD {#mvd-3}

```sql
SELECT label, MV_TO_ARRAY(tags)
FROM "mvd_example"
GROUP BY 1, 2
```

### 按数组元素分组 {#group-by-array-elements}

按数组或 MVD 中的单个元素对结果进行分组。

#### 数组 {#array-4}

```sql
SELECT label, strings
FROM "array_example" CROSS JOIN UNNEST(tags) as u(strings)
GROUP BY 1, 2
```

#### MVD {#mvd-4}

```sql
SELECT label, tags
FROM "mvd_example"
GROUP BY 1, 2
```

### 过滤并按数组元素分组 {#filter-and-group-by-array-elements}

先过滤出包含某个特定值的行，然后按数组或 MVD 中的元素进行分组。
此示例说明：虽然数组与 MVD 的过滤结果可能相同，但 MVD 会隐式地展开其值，因此在同时应用 GROUP BY 时结果会有所不同。

例如，考虑[按数组元素过滤](#filter-by-an-array-element)中的查询。
两个查询都会返回以下行：

```json
{"label":"row1","tags":["t1","t2","t3"]}
{"label":"row2","tags":["t3","t4","t5"]}
```

然而，在两个查询中都添加 `GROUP BY 1, 2` 后，输出会发生变化。
现在两个查询如下：

```sql
-- Array
SELECT label, tags
FROM "array_example"
WHERE ARRAY_CONTAINS(tags, 't3')
GROUP BY 1, 2

-- MVD
SELECT label, tags
FROM "mvd_example"
WHERE tags = 't3'
GROUP BY 1, 2
```

数组查询返回以下结果：

```json
{"label":"row1","tags":["t1","t2","t3"]}
{"label":"row2","tags":["t3","t4","t5"]}
```

MVD 查询返回以下结果：

```json
{"label":"row1","tags":"t1"}
{"label":"row1","tags":"t2"}
{"label":"row1","tags":"t3"}
{"label":"row2","tags":"t3"}
{"label":"row2","tags":"t4"}
{"label":"row2","tags":"t5"}
```

MVD 的结果中似乎多出了四行，其 `tags` 不等于 `t3`。
然而，根据 Druid 对 MVD 等值比较的计算方式，这些行确实符合过滤条件。

对于 MVD 上的等价查询，请使用 [MV_FILTER_ONLY](../querying/sql-functions.md#mv_filter_only) 函数：

```sql
SELECT label, MV_FILTER_ONLY(tags, ARRAY['t3'])
FROM "mvd_example"
WHERE tags = 't3'
GROUP BY 1, 2
```


## 如何摄取数组 {#how-to-ingest-arrays}

:::tip
最佳实践是将数据存储为数组，而不是 MVD。
:::

你可以通过以下方式在 Druid 中摄取数组：

* 对于原生批量摄取和流式摄取，请在 [`dimensionsSpec`](../ingestion/ingestion-spec.md#dimensionsspec) 中配置维度。
在 `dimensionsSpec` 中设置 `"useSchemaDiscovery": true`，并使用 `dimensions` 列出数组输入，类型为 `auto`。  
示例请参见[摄取数组：原生批量摄取和流式摄取](../querying/arrays.md#native-batch-and-streaming-ingestion)。

* 对于基于 SQL 的批量摄取，请添加[查询上下文参数](../multi-stage-query/reference.md#context-parameters) `"arrayIngestMode": "array"`，并在列出列名和数据类型的 [EXTEND 子句](../multi-stage-query/reference.md#extern-function)中引用相应的数组类型（`VARCHAR ARRAY`、`BIGINT ARRAY` 或 `DOUBLE ARRAY`）。
示例请参见[摄取数组：基于 SQL 的摄取](../querying/arrays.md#sql-based-ingestion)。

## 如何摄取 MVD {#how-to-ingest-mvds}

同一列中不能混用数组和 MVD。
如果你仍需要使用 MVD，请在摄取数据时使用 [ARRAY_TO_MV](../querying/sql-functions.md#array_to_mv) 函数。
这可以确保 VARCHAR ARRAY 被存储为 MVD，而不是字符串数组。
由于数组和 MVD 的行为不同，若要在现有查询中继续使用 MVD，你需要显式地摄取 MVD。

关于使用 ARRAY_TO_MV 的示例，请参阅[多值维度：基于 SQL 的摄取](../querying/multi-value-dimensions.md#sql-based-ingestion)。

如果你有 MVD 列并希望迁移到数组列，请[重新索引](../data-management/update.md#reindex)数据以更新其 schema。
重新索引会覆盖现有数据，其新数据的来源正是现有数据本身。
请遵循[如何摄取数组](#how-to-ingest-arrays)中的相同指导。
