---
title: "Druid SQL 运算符"
sidebar_label: "运算符"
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

# Druid SQL 运算符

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


[Druid SQL](./sql.md) 中的运算符通常作用于一个或两个值，并根据这些值返回结果。Druid SQL 中的运算符类型包括算术运算符、比较运算符、逻辑运算符等，下文将逐一介绍。

进行数学运算时，除非存在 double 或 float 值，否则 Druid 使用 64 位整数（long）数据类型。如果运算中使用了 float 或 double 值，结果为 double，即 64 位浮点数。float 和 double 值的精度由 [Java](https://docs.oracle.com/javase/specs/jls/se8/html/jls-5.html) 和 [IEEE 标准](https://en.wikipedia.org/wiki/IEEE_754)定义。

请牢记以下准则，以便处理精度问题：

- long 值可以精确存储最大 2^63 的数值，另有一位用于表示符号。
- float 值使用 32 位，double 值使用 64 位，两者都会受到浮点精度的影响。如果需要精确的小数值，可以考虑以非小数形式将数值存储为 long 值（不超过 long 的上限）。例如，如果需要保留三位小数，可以将数值乘以 1000 后存储，查询时再除以 1000。

## 算术运算符 {#arithmetic-operators}

|运算符|描述|
|--------|-----------|
|`x + y` |加|
|`x - y` |减|
|`x * y` |乘|
|`x / y` |除|

## 日期时间算术运算符 {#datetime-arithmetic-operators}

对于日期时间算术运算符，`interval_expr` 可以包含诸如 `INTERVAL '2' HOUR` 之类的间隔字面量。
该运算符统一将一天视为 86400 秒，不考虑夏令时。
如需考虑夏令时，请使用 [`TIME_SHIFT` 函数](sql-scalar.md#date-and-time-functions)。
日期时间算术还可以参阅 [`TIMESTAMPADD`](sql-scalar.md#date-and-time-functions)。

|运算符|描述|
|--------|-----------|
|`timestamp_expr + interval_expr`|为时间戳加上一段时间。|
|`timestamp_expr - interval_expr`|从时间戳中减去一段时间。|

## 连接运算符 {#concatenation-operator}
另请参阅 [CONCAT 函数](sql-scalar.md#string-functions)。

|运算符|描述|
|--------|-----------|
|<code>x &#124;&#124; y</code>|拼接字符串 `x` 和 `y`。|

## 比较运算符 {#comparison-operators}

|运算符|描述|
|--------|-----------|
|`x = y` |等于|
|`x IS NOT DISTINCT FROM y`|等于，将 `NULL` 视为一个值。永远不会返回 `NULL`。|
|`x <> y`|不等于|
|`x IS DISTINCT FROM y`|不等于，将 `NULL` 视为一个值。永远不会返回 `NULL`。|
|`x > y` |大于|
|`x >= y`|大于或等于|
|`x < y` |小于|
|`x <= y`|小于或等于|

## 逻辑运算符 {#logical-operators}

|运算符|描述|
|--------|-----------|
|`x AND y`|布尔 AND|
|`x OR y`|布尔 OR|
|`NOT x`|布尔 NOT|
|`x IS NULL`|当 *x* 为 NULL 或空字符串时为 true|
|`x IS NOT NULL`|当 *x* 既不是 NULL 也不是空字符串时为 true|
|`x IS TRUE`|当 *x* 为 true 时为 true|
|`x IS NOT TRUE`|当 *x* 不为 true 时为 true|
|`x IS FALSE`|当 *x* 为 false 时为 true|
|`x IS NOT FALSE`|当 *x* 不为 false 时为 true|
|`x BETWEEN y AND z`|等价于 `x >= y AND x <= z`|
|`x NOT BETWEEN y AND z`|等价于 `x < y OR x > z`|
|`x LIKE pattern [ESCAPE esc]`|当 *x* 匹配 SQL LIKE 模式（可选转义字符）时为 true|
|`x NOT LIKE pattern [ESCAPE esc]`|当 *x* 不匹配 SQL LIKE 模式（可选转义字符）时为 true|
|`x IN (values)`|当 *x* 是所列值之一时为 true|
|`x NOT IN (values)`|当 *x* 不是所列值之一时为 true|
|`x IN (subquery)`|当 *x* 在子查询的返回结果中时为 true。它会被转换为连接（join），详见[查询转换](sql-translation.md)。|
|`x NOT IN (subquery)`|当 *x* 不在子查询的返回结果中时为 true。它会被转换为连接（join），详见[查询转换](sql-translation.md)。|

## 其他运算符 {#other-operators}

|运算符|描述|
|--------|-----------|
|`PIVOT (aggregation_function(column_to_aggregate) FOR column_with_values_to_pivot IN (pivoted_column1 [, pivoted_column2 ...]))`|执行聚合，并在输出中将行转换为列。|
|`UNPIVOT (values_column FOR names_column IN (unpivoted_column1 [, unpivoted_column2 ... ]))`|将现有的列值转换为行。|
