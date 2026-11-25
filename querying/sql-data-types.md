---
title: "SQL 数据类型"
sidebar_label: "SQL 数据类型"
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

# SQL 数据类型

:::info
 Apache&circledR; Druid 支持两种查询语言：Druid SQL 和[原生查询](querying.md)。
 本文介绍的是 SQL 语言。
:::

Druid 会为每一列关联一个特定的数据类型。本文介绍 [Druid SQL](./sql.md) 支持的数据类型。

## 标准类型 {#standard-types}

Druid 原生支持以下基本列类型：

* LONG：64 位有符号整数
* FLOAT：32 位浮点数
* DOUBLE：64 位浮点数
* STRING：UTF-8 编码的字符串和字符串数组
* COMPLEX：非标准数据类型，例如嵌套 JSON、hyperUnique、approxHistogram 以及 DataSketches
* ARRAY：由上述任意类型组成的数组

Druid 将时间戳（包括 `__time` 列）视为 LONG，其值为自 1970-01-01 00:00:00 UTC 起经过的毫秒数，不计闰秒。
因此，Druid 中的时间戳不携带任何时区信息，只表示它所代表的确切时刻。有关时间戳处理的更多信息，请参阅
[时间函数](sql-scalar.md#date-and-time-functions)。

下表说明了 Druid 在运行查询时如何将 SQL 类型映射为原生类型：

|SQL 类型|Druid 运行时类型|默认值<sup>*</sup>|说明|
|--------|------------------|-------------|-----|
|CHAR|STRING|`''`||
|VARCHAR|STRING|`''`|Druid 的 STRING 列报告为 VARCHAR，也可以包含[多值字符串](#multi-value-strings)。|
|DECIMAL|DOUBLE|`0.0`|DECIMAL 使用浮点运算，而不是定点运算|
|FLOAT|FLOAT|`0.0`|Druid 的 FLOAT 列报告为 FLOAT|
|REAL|DOUBLE|`0.0`||
|DOUBLE|DOUBLE|`0.0`|Druid 的 DOUBLE 列报告为 DOUBLE|
|BOOLEAN|LONG|`false`||
|TINYINT|LONG|`0`||
|SMALLINT|LONG|`0`||
|INTEGER|LONG|`0`||
|BIGINT|LONG|`0`|Druid 的 LONG 列（`__time` 除外）报告为 BIGINT。`LONG` 仅作为 `BIGINT` 的 `CAST` 别名受支持，例如 `CAST(x AS LONG)`，与 Druid 原生引擎对该类型使用的名称一致。|
|TIMESTAMP|LONG|`0`，表示 1970-01-01 00:00:00 UTC|Druid 的 `__time` 列报告为 TIMESTAMP。字符串与时间戳类型之间的转换采用标准 SQL 格式（例如 `2000-01-02 03:04:05`），而不是 ISO 8601 格式。如需处理其他格式，请使用某个[时间函数](sql-scalar.md#date-and-time-functions)。|
|DATE|LONG|`0`，表示 1970-01-01|将 TIMESTAMP 转换为 DATE 时，时间戳会向下取整到最近的一天。字符串与日期类型之间的转换采用标准 SQL 格式&mdash;例如 `2000-01-02`。如需处理其他格式，请使用某个[时间函数](sql-scalar.md#date-and-time-functions)。|
|ARRAY|ARRAY|`NULL`|Druid 原生数组类型可作为 SQL 数组使用，多值字符串也可以转换为数组。更多信息请参阅[数组](#arrays)。|
|OTHER|COMPLEX|无|可表示多种 Druid 列类型，例如 hyperUnique、approxHistogram 等。|

<sup>*</sup> 
所有类型的默认值均为 <code>NULL</code>。 
<br /><br />
对于两种 SQL 类型之间的转换，其行为取决于运行时类型：

* 如果两种 SQL 类型的 Druid 运行时类型相同，除表中注明的例外情况外，转换不会产生任何效果。

* 如果两种 SQL 类型的 Druid 运行时类型不同，Druid 会执行运行时转换。

如果某个值无法转换为目标类型（例如 `CAST('foo' AS BIGINT)`），Druid 会以 [NULL](#null-values) 代替。

## 数组 {#arrays}

Druid 支持 [`ARRAY` 类型](arrays.md)，其行为与标准 SQL 数组一致，结果按完整数组的匹配进行分组。可以使用 [`UNNEST` 运算符](./sql.md#unnest)对单个数组元素执行操作，它会将每个元素转换为单独的一行。 

在基于 JSON 的摄取中，可以使用与 [schema 自动发现](../ingestion/schema-design.md#schema-auto-discovery-for-dimensions)共用的 'auto' 类型维度 schema，将数组检测并摄取为 ARRAY 类型的列，从而把 `ARRAY` 类型的列存储到段中。对于[基于 SQL 的摄取](../multi-stage-query/index.md)，必须将查询上下文参数 `arrayIngestMode` 设置为 `"array"` 才能摄取 ARRAY 类型。在 Druid 28 中，为了向后兼容，该参数的默认模式为 `"mvd"`，此模式只能处理 `ARRAY<STRING>`，并将其存储在[多值字符串列](#multi-value-strings)中。 

可以使用 `MV_TO_ARRAY` 显式地将多值维度转换为标准 SQL 数组，也可以通过[数组函数](./sql-array-functions.md)进行隐式转换。数组函数还可以用于由多个列构造数组。

默认情况下，Druid 将 `ARRAY` 结果序列化为数组的 JSON 字符串，可以通过上下文参数
[`sqlStringifyArrays`](sql-query-context.md) 控制这一行为。当该参数设置为 `false` 并使用 JSON [结果格式](../api-reference/sql-api.md#responses)时，数组将以普通 JSON 数组的形式返回，而不是字符串形式。

## 多值字符串 {#multi-value-strings}

Druid 的原生类型系统允许字符串拥有多个值。这些[多值字符串维度](multi-value-dimensions.md)在 SQL 中报告为 VARCHAR 类型，
在语法上可以像其他任何 VARCHAR 一样使用。引用多值字符串维度的常规字符串函数会分别作用于每一行的所有值。

可以使用专门的[多值字符串函数](sql-multivalue-string-functions.md)将多值字符串维度当作数组处理，
这些函数能够执行强大的数组感知操作，同时保留其 VARCHAR 类型和行为。

按多值维度分组时遵循 Druid 原生的多值聚合行为，类似于隐式的 SQL UNNEST。更多信息请参阅[分组](multi-value-dimensions.md#grouping)。

:::info
由于 SQL 规划器将多值维度视为 VARCHAR，因此 Druid SQL 与原生查询在处理多值维度时存在一些不一致。例如，涉及多值维度的表达式可能会被 Druid SQL 规划器错误地优化：`multi_val_dim = 'a' AND multi_val_dim = 'b'` 会被优化为
`false`，尽管单行的 `multi_val_dim` 完全可能同时包含 `'a'` 和 `'b'` 两个值。

在未来的版本中，多值维度的 SQL 行为可能会调整，以便与其在原生查询中的行为更加一致，不过[多值字符串函数](./sql-multivalue-string-functions.md)应当能够提供几乎所有的原生功能。
:::

## 多值字符串的行为 {#multi-value-strings-behavior}

Druid [多值字符串维度](multi-value-dimensions.md)的行为因
使用场景而异。

当与标准 VARCHAR 函数（例如 CONCAT）一起使用时，由于这类函数期望每行只有一个输入值，Druid 会将
函数映射到该行的所有值上。如果该行为 null 或为空，函数接收到的输入为 `NULL`。

当与显式的[多值字符串函数](./sql-multivalue-string-functions.md)一起使用时，Druid 会将
行值当作 ARRAY 类型来处理。任何产生 null 行和空行的操作都会将二者区分为
不同的值（这一点与隐式映射行为不同）。这些多值字符串函数通常以 `MV_`
为前缀，计算完成后仍保留其 VARCHAR 类型。请注意，Druid 多值列*不*
区分空行和 null 行。空行永远不会以原生方式作为多值函数的输入出现，
但任何操作值的数组形式的多值函数都可能产生空数组，这种情况在处理过程中会
单独处理。

:::info
 不要在同一个表达式中混用多值函数和普通标量函数，否则由于用法存在歧义，规划器将无法
 确定如何正确处理该值。在一个表达式中，必须以一致的方式处理多值字符串。
:::

当多值字符串被转换为 ARRAY 或与[数组函数](./sql-array-functions.md)一起使用时，其行为与标准 SQL 数组一致，并且不能再
使用非数组函数进行操作。

默认情况下，如果未对值进行分组，Druid 会将多值 VARCHAR 结果序列化为数组的 JSON 字符串。
如果对值进行了分组，由于隐式的 UNNEST 行为，所有结果始终都是标准的单值
VARCHAR。ARRAY 类型结果的序列化由上下文参数 [`sqlStringifyArrays`](sql-query-context.md) 控制。当该参数设置
为 `false` 并使用 JSON [结果格式](../api-reference/sql-api.md#responses)时，数组将以
普通 JSON 数组的形式返回，而不是字符串形式。


## NULL 值 {#null-values}

默认情况下，Druid 对 NULL 值的处理方式与 ANSI SQL 标准类似。

有关 null 处理的示例，请参阅 [null 处理教程](../tutorials/tutorial-sql-null.md)。

## 布尔逻辑 {#boolean-logic}

Druid 在过滤器处理和布尔表达式求值中使用 [SQL 三值逻辑](https://en.wikipedia.org/wiki/Three-valued_logic#SQL)。

## 嵌套列 {#nested-columns}

Druid 支持使用原生 `COMPLEX<json>` 类型在段中存储嵌套数据结构。更多信息请参阅[嵌套列](./nested-columns.md)。

可以使用 [JSON 函数](./sql-json-functions.md)处理嵌套数据，这些函数可以提取嵌套值、从字符串解析、序列化为字符串，以及创建新的 `COMPLEX<json>` 结构。

除了使用 COMPLEX 类型的专用函数之外，COMPLEX 类型的功能十分有限，因此在以下情况下其行为是未定义的：

* 对复杂值进行分组。
* 直接对复杂值进行过滤。
* 作为聚合器的输入，而该聚合器未针对特定复杂类型做专门处理。

在许多情况下，Druid 提供了将 COMPLEX 值类型转换为 STRING 的函数，在 COMPLEX 类型的功能得到改进之前，可以以此作为变通方案。
