---
title: "SQL 多值字符串函数"
sidebar_label: "多值字符串函数"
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

# SQL 多值字符串函数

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

Druid 支持包含多个值的字符串维度。
本文介绍可以使用 [Druid SQL](./sql.md) 对多值字符串维度执行的操作。
更多信息请参阅 [SQL 多值字符串](./sql-data-types.md#multi-value-strings)以及原生查询中的[多值维度](multi-value-dimensions.md)。

多值字符串函数文档中所有对数组的引用，既可以指多值字符串列，也可以指
`ARRAY` 类型。这些函数与[数组函数](./sql-array-functions.md)基本相同，但使用的是
`VARCHAR` 类型及其行为。也可以使用 `MV_TO_ARRAY` 将多值字符串转换为 `ARRAY` 类型，或使用
`ARRAY_TO_MV` 将 `ARRAY` 转换为多值字符串。有关 `ARRAY` 类型的更多详情，请参阅
[`ARRAY` 数据类型文档](./sql-data-types.md#arrays)。

|函数|描述|
|--------|-----|
|`MV_FILTER_ONLY(expr, arr)`|过滤多值 `expr`，只保留包含在数组 `arr` 中的值。|
|`MV_FILTER_NONE(expr, arr)`|过滤多值 `expr`，排除所有包含在数组 `arr` 中的值。|
|`MV_FILTER_REGEX(expr, pattern)`|过滤多值 `expr`，只保留匹配 `pattern` 的值。|
|`MV_FILTER_PREFIX(expr, prefix)`|过滤多值 `expr`，只保留以 `prefix` 为前缀的值。|
|`MV_LENGTH(arr)`|返回数组表达式的长度。|
|`MV_CONTAINS(arr, expr)`|如果 `expr` 是标量类型，则当 `arr` 包含 `expr` 时返回 true；如果 `expr` 是数组，则当 `arr` 包含 `expr` 的所有元素时返回 true。否则返回 false。|
|`MV_OVERLAP(arr1, arr2)`|当 `arr1` 与 `arr2` 有任何共同元素时返回 true，否则返回 false。|
|`MV_OFFSET(arr, long)`|返回给定索引（从 0 开始）处的数组元素；索引越界时返回 null。|
|`MV_OFFSET_OF(arr, expr)`|返回 `expr` 在数组中首次出现的索引（从 0 开始）。如果数组中没有匹配的元素，则返回 `null`。|
|`MV_ORDINAL(arr, long)`|返回给定索引（从 1 开始）处的数组元素；索引越界时返回 null。|
|`MV_ORDINAL_OF(arr, expr)`|返回 `expr` 在数组中首次出现的索引（从 1 开始）。如果数组中没有匹配的元素，则返回 `null`。|
|`MV_PREPEND(expr, arr)`|将 `expr` 添加到 `arr` 的开头，结果数组的类型由 `arr` 的类型决定。|
|`MV_APPEND(arr, expr)`|将 `expr` 追加到 `arr` 末尾，结果数组的类型由 `arr` 的类型决定。|
|`MV_CONCAT(arr1, arr2)`|将 `arr2` 拼接到 `arr1` 之后。结果数组的类型由 `arr1` 的类型决定。|
|`MV_SLICE(arr, start, end)`|返回 `arr` 从索引 `start`（包含）到 `end`（不包含）的子数组，索引从 0 开始。当 `start` 小于 0、大于数组长度或大于 `end` 时返回 null。当 `end` 大于数组长度时，会在子数组末尾补充 null 值。|
|`MV_TO_STRING(arr, str)`|使用 `str` 指定的分隔符连接 `arr` 的所有元素。|
|`STRING_TO_MV(str1, str2)`|按 `str2` 指定的分隔符（一个正则表达式）将 `str1` 拆分为数组。|
|`MV_TO_ARRAY(str)`|将多值字符串从 `VARCHAR` 转换为 `VARCHAR ARRAY`。|
