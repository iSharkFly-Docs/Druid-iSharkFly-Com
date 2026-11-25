---
title: "SQL ARRAY 函数"
sidebar_label: "数组函数"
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

# SQL ARRAY 函数

<!--
  The format of the tables that describe the functions and operators
  should not be changed without updating the script create-sql-docs
  in web-console/script/create-sql-docs, because the script detects
  patterns in this markdown file and parse it to TypeScript file for web console
-->


:::info
 Apache&circledR; Druid 支持两种查询语言：Druid SQL 和[原生查询](querying.md)。
 本文介绍的是 SQL 语言。
:::

本文介绍可以使用 [Druid SQL](./sql.md) 对数组执行的操作。更多详情请参阅 [`ARRAY` 数据类型文档](./sql-data-types.md#arrays)。

数组函数文档中所有对数组的引用，既可以指多值字符串列，也可以指 `ARRAY` 字面量。
这些函数与[多值字符串函数](sql-multivalue-string-functions.md)基本相同，但
使用的是 `ARRAY` 类型及其行为。可以使用 `MV_TO_ARRAY` 将多值字符串 `VARCHAR` 列转换为 `VARCHAR ARRAY`，
以便配合这些函数使用；也可以使用 `ARRAY_TO_MV` 将 `ARRAY` 类型转换为多值字符串 `VARCHAR`。

下表介绍了各个数组函数。如需了解数组聚合函数，请参阅 [SQL 聚合函数](./sql-aggregations.md)。

|函数|描述|
|--------|-----|
|`ARRAY[expr1, expr2, ...]`|由提供的表达式参数构造 SQL `ARRAY` 字面量。所有参数的类型必须相同。|
|`ARRAY_APPEND(arr, expr)`|将表达式追加到数组末尾。结果数组的类型由源数组的类型决定。|
|`ARRAY_CONCAT(arr1, arr2)`|拼接两个数组。结果数组的类型由 `arr1` 的类型决定。|
|`ARRAY_CONTAINS(arr, expr)`|检查数组是否包含指定的表达式。如果指定的表达式是标量值，则当源数组包含该值时返回 true；如果指定的表达式是数组，则当源数组包含该表达式的所有元素时返回 true。|
|`ARRAY_LENGTH(arr)`|返回数组的长度。|
|`ARRAY_OFFSET(arr, long)`|返回指定索引（从 0 开始）处的数组元素。索引越界时返回 null。|
|`ARRAY_OFFSET_OF(arr, expr)`|返回 `expr` 在数组中首次出现的索引（从 0 开始）。如果数组中没有匹配的元素，则返回 `null`。|
|`ARRAY_ORDINAL(arr, long)`|返回指定索引（从 1 开始）处的数组元素。索引越界时返回 null。|
|`ARRAY_ORDINAL_OF(arr, expr)`|返回 `expr` 在数组中首次出现的索引（从 1 开始）。如果数组中没有匹配的元素，则返回 `null`。|
|`ARRAY_OVERLAP(arr1, arr2)`|当两个数组有任何共同元素时返回 true。`NULL` 值被视为已知元素。|
|`ARRAY_PREPEND(expr, arr)`|将表达式添加到数组开头。结果数组的类型由源数组的类型决定。|
|`ARRAY_SLICE(arr, start, end)`|返回数组从索引 `start`（包含）到 `end`（不包含）的子集，索引从 0 开始。如果 `start` 小于 0、大于数组长度或大于 `end`，则返回 null。|
|`ARRAY_TO_MV(arr)`|将任意类型的数组转换为[多值字符串](sql-data-types.md#multi-value-strings)。|
|`ARRAY_TO_STRING(arr, delimiter)`|使用指定的分隔符将数组的所有元素连接成一个字符串。|
|`SCALAR_IN_ARRAY(expr, arr)`|检查标量值是否存在于数组中。如果值不存在：值非 null 时返回 false，值为 `NULL` 时返回 `UNKNOWN`。如果数组为 `NULL`，则返回 `UNKNOWN`。|
|`STRING_TO_ARRAY(string, delimiter)`|使用指定的分隔符将字符串拆分为子字符串数组。分隔符必须是有效的正则表达式。|
