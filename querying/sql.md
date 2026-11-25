---
title: "Druid SQL 概述"
sidebar_label: "概述与语法"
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

# Druid SQL 概述

:::info
 Apache&circledR; Druid 支持两种查询语言：Druid SQL 和[原生查询](querying.md)。
 本文介绍 SQL 语言。
:::

你可以使用 Druid SQL 查询 Druid 数据源中的数据。Druid 会将 SQL 查询转换为其[原生查询语言](querying.md)。要了解转换过程以及如何让 Druid SQL 获得最佳性能，请参阅 [SQL 查询转换](sql-translation.md)。

Druid SQL 的查询规划在 Broker 上进行。
可以设置 [Broker 运行时属性](../configuration/index.md#sql)来配置查询计划和 JDBC 查询。

有关执行 SQL 查询所需权限的信息，请参阅[定义 SQL 权限](../operations/security-user-auth.md#sql-permissions)。

本主题介绍 Druid SQL 语法。
有关更多信息和 SQL 查询选项，请参阅：
- [数据类型](./sql-data-types.md)：Druid 列支持的数据类型列表。
- [聚合函数](./sql-aggregations.md)：Druid SQL SELECT 语句中可用的聚合函数列表。
- [标量函数](./sql-scalar.md)：Druid SQL 标量函数，包括数值函数和字符串函数、IP 地址函数、Sketch 函数等。
- [SQL 多值字符串函数](./sql-multivalue-string-functions.md)：可以对包含多个值的字符串维度执行的操作。
- [查询转换](./sql-translation.md)：Druid 在运行 SQL 查询之前如何将其转换为原生查询。

有关 API 的信息，请参阅：
- [Druid SQL API](../api-reference/sql-api.md)：HTTP API 的相关信息。
- [Druid JDBC 驱动](./sql-jdbc.md)：推荐使用的 JDBC 驱动的相关信息。
- [Avatica JDBC 驱动](./sql-jdbc-avatica.md)：作为替代方案的 Avatica JDBC 驱动的相关信息。
- [SQL 查询上下文](./sql-query-context.md)：影响 SQL 规划的查询上下文参数的相关信息。

## 语法 {#syntax}

Druid SQL 支持具有以下结构的 SELECT 查询：

```
[ EXPLAIN PLAN FOR ]
[ WITH tableName [ ( column1, column2, ... ) ] AS ( query ) ]
SELECT [ ALL | DISTINCT ] { * | exprs }
FROM { <table> | (<subquery>) | <o1> [ INNER | LEFT ] JOIN <o2> ON condition }
[PIVOT (aggregation_function(column_to_aggregate) FOR column_with_values_to_pivot IN (pivoted_column1 [, pivoted_column2 ...]))]
[UNPIVOT (values_column FOR names_column IN (unpivoted_column1 [, unpivoted_column2 ... ]))]
[ CROSS JOIN UNNEST(source_expression) as table_alias_name(column_alias_name) ]
[ WHERE expr ]
[ GROUP BY [ exprs | GROUPING SETS ( (exprs), ... ) | ROLLUP (exprs) | CUBE (exprs) ] ]
[ HAVING expr ]
[ ORDER BY expr [ ASC | DESC ], expr [ ASC | DESC ], ... ]
[ LIMIT limit ]
[ OFFSET offset ]
[ UNION ALL <another query> ]
```

## FROM {#from}

FROM 子句可以引用以下任意一种：

- `druid` schema 中的[表数据源](datasource.md#table)。这是默认 schema，因此 Druid 表数据源既可以通过
`druid.dataSourceName` 引用，也可以直接通过 `dataSourceName` 引用。
- `lookup` schema 中的 [lookup](datasource.md#lookup)，例如 `lookup.countries`。请注意，也可以使用
[`LOOKUP` 函数](sql-scalar.md#string-functions)查询 lookup。
- [子查询](datasource.md#query)。
- 本列表中任意对象之间的 [join](datasource.md#join)，但原生数据源（table、lookup、query）与系统表之间不能 join。
join 条件必须是 join 左右两侧表达式之间的等值比较。
- `INFORMATION_SCHEMA` 或 `sys` schema 中的[元数据表](sql-metadata-tables.md)。与 FROM 子句的其他选项不同，
元数据表不被视为数据源，它们只存在于 SQL 层。

有关 table、lookup、query 和 join 数据源的更多信息，请参阅[数据源](datasource.md)文档。

## PIVOT {#pivot}

:::info
PIVOT 运算符是一项[实验性功能](../development/experimental.md)。
:::

PIVOT 运算符执行聚合，并在输出中将行转换为列。

以下是 PIVOT 运算符的通用语法。请注意，PIVOT 运算符用括号括起来，并构成查询 FROM 子句的一部分。

```sql
PIVOT (aggregation_function(column_to_aggregate)
  FOR column_with_values_to_pivot
  IN (pivoted_column1 [, pivoted_column2 ...])
)
```

PIVOT 语法参数：

* `aggregation_function`：聚合函数，例如 SUM、COUNT、MIN、MAX 或 AVG。
* `column_to_aggregate`：要聚合的源列。
* `column_with_values_to_pivot`：其值将作为透视后列名的列。
* `pivoted_columnN`：要透视为输出列标题的值列表。

以下示例演示了如何将 `cityName` 的值转换为列标题 `ba_sum_deleted` 和 `ny_sum_deleted`：

```sql
SELECT user, channel, ba_sum_deleted, ny_sum_deleted
FROM "wikipedia"
PIVOT (SUM(deleted) AS "sum_deleted" FOR "cityName" IN ( 'Buenos Aires' AS ba, 'New York' AS ny))
WHERE ba_sum_deleted IS NOT NULL OR ny_sum_deleted IS NOT NULL
LIMIT 15
```

<details>
<summary> 查看结果 </summary>

|`user`|`channel`|`ba_sum_deleted`|`ny_sum_deleted`|
|------|---------|----------------|----------------|
|181.230.118.178|`#en.wikipedia`|0|null|
|181.230.118.178|`#en.wikipedia`|0|null|
|69.86.6.150|`#en.wikipedia`|null|1|
|190.123.145.147|`#es.wikipedia`|0|null|
|181.230.118.178|`#en.wikipedia`|16|null|
|181.230.118.178|`#en.wikipedia`|0|null|
|181.230.118.178|`#en.wikipedia`|0|null|
|181.230.118.178|`#en.wikipedia`|0|null|
|181.230.118.178|`#en.wikipedia`|0|null|
|181.230.118.178|`#en.wikipedia`|0|null|
|181.230.118.178|`#en.wikipedia`|0|null|
|190.192.179.192|`#en.wikipedia`|0|null|
|181.230.118.178|`#en.wikipedia`|0|null|
|181.230.118.178|`#en.wikipedia`|0|null|
|181.230.118.178|`#en.wikipedia`|0|null|

</details>

## UNPIVOT {#unpivot}

:::info
UNPIVOT 运算符是一项[实验性功能](../development/experimental.md)。
:::

UNPIVOT 运算符将现有的列值转换为行。
请注意，UNPIVOT 并不是 PIVOT 的完全逆操作。PIVOT 运算符会执行聚合并根据需要合并行，而 UNPIVOT 不会还原已被合并的原始行。

以下是 UNPIVOT 运算符的通用语法。请注意，UNPIVOT 运算符用括号括起来，并构成查询 FROM 子句的一部分。

```sql
UNPIVOT (values_column 
  FOR names_column
  IN (unpivoted_column1 [, unpivoted_column2 ... ])
)
```

UNPIVOT 语法参数：

* `values_column`：包含被逆透视列的值的列。
* `names_column`：包含被逆透视列的名称的列。
* `unpivoted_columnN`：要在输出中转换为行的列的列表。

以下示例演示了如何将 `added` 和 `deleted` 列转换为与特定 `channel` 相对应的行值：

```sql
SELECT channel, user, action, SUM(changes) AS total_changes
FROM "wikipedia" 
UNPIVOT ( changes FOR action IN ("added", "deleted") )
WHERE channel LIKE '#ar%'
GROUP BY channel, user, action
LIMIT 15
```

<details>
<summary> 查看结果 </summary>

|`channel`|`user`|`action`|`total_changes`|
|---------|------|--------|---------------|
|`#ar.wikipedia`|156.202.189.223|added|0|
|`#ar.wikipedia`|156.202.189.223|deleted|30|
|`#ar.wikipedia`|156.202.76.160|added|0|
|`#ar.wikipedia`|156.202.76.160|deleted|0|
|`#ar.wikipedia`|156.212.124.165|added|451|
|`#ar.wikipedia`|156.212.124.165|deleted|0|
|`#ar.wikipedia`|160.166.147.167|added|1|
|`#ar.wikipedia`|160.166.147.167|deleted|0|
|`#ar.wikipedia`|185.99.32.50|added|1|
|`#ar.wikipedia`|185.99.32.50|deleted|0|
|`#ar.wikipedia`|197.18.109.148|added|0|
|`#ar.wikipedia`|197.18.109.148|deleted|24|
|`#ar.wikipedia`|`2001:16A2:3C7:6C00:917E:AD28:FAD3:FD5C`|added|1|
|`#ar.wikipedia`|`2001:16A2:3C7:6C00:917E:AD28:FAD3:FD5C`|deleted|0|
|`#ar.wikipedia`|41.108.33.83|added|0|

</details>

## UNNEST {#unnest}

UNNEST 子句用于展开 ARRAY 类型的值。UNNEST 的来源可以是数组类型的列，也可以是已被转换为数组的输入，例如使用 [`MV_TO_ARRAY`](./sql-multivalue-string-functions.md) 或 [`ARRAY`](./sql-array-functions.md) 等辅助函数转换得到的数组。

以下是 UNNEST 的通用语法，具体来说是一个返回被展开列的查询：

```sql
SELECT column_alias_name
FROM datasource
CROSS JOIN UNNEST(source_expression1) AS table_alias_name1(column_alias_name1)
CROSS JOIN UNNEST(source_expression2) AS table_alias_name2(column_alias_name2) ...
```

* UNNEST 的 `datasource` 可以是任意 Druid 数据源，例如：
  * 一张表，例如 `FROM a_table`。
  * 基于查询、过滤器或 JOIN 得到的表的子集。例如 `FROM (SELECT columnA,columnB,columnC from a_table)`。
* UNNEST 函数的 `source_expression` 必须是数组，可以来自任意表达式。UNNEST 可以直接作用于 Druid 的 ARRAY 类型列。如果要展开的列是多值 VARCHAR，必须指定 `MV_TO_ARRAY(dimension)` 将其转换为 ARRAY 类型。你也可以指定任何具有 SQL 数组数据类型的表达式。例如，可以对以下内容调用 UNNEST：
  * `ARRAY[dim1,dim2]`：用两个维度构造一个数组。
  * `ARRAY_CONCAT(dim1,dim2)`：拼接两个多值维度。
* `AS table_alias_name(column_alias_name)` 子句不是必需的，但强烈建议使用。可以用它来指定输出，输出既可以是现有列，也可以是新列。请将 `table_alias_name` 和 `column_alias_name` 替换为你想为展开结果设置的表别名和列别名。如果不提供，Druid 会使用一个没有描述性的名称，例如 `EXPR$0`。

编写查询时，请注意以下几点：

- 可以在单个查询中展开多个源表达式。
- 注意数据源与 UNNEST 函数之间的 CROSS JOIN。大多数情况下使用 UNNEST 函数都需要它。具体来说，展开内联数组时不需要，因为数组本身就是数据源。
- 如果查看 SQL UNNEST 的原生查询解释，你会发现 Druid 使用 `j0.unnest` 作为虚拟列来执行展开。每多一次展开就会多加一个下划线，因此你可能会看到名为 `_j0.unnest` 或 `__j0.unnest` 的虚拟列。
- UNNEST 会保留被展开的源数组中元素的顺序。

有关示例，请参阅[展开数组教程](../tutorials/tutorial-unnest-arrays.md)。

UNNEST 函数有以下限制：

- 该函数不会删除数组中的任何重复值或 null。null 会被视为数组中的普通值。如果数组中有多个 null，则每个 null 都会生成一条对应的记录。
- 不支持复杂 JSON 类型内部的复杂对象数组。
  
UNNEST 在 SQL 中等价于 [unnest 数据源](./datasource.md#unnest)。

## WHERE {#where}

WHERE 子句引用 FROM 表中的列，并会被转换为[原生过滤器](filters.md)。WHERE 子句也可以引用子查询，
例如 `WHERE col1 IN (SELECT foo FROM ...)`。这类查询会作为对子查询的 join 执行，详见[查询转换](sql-translation.md#subqueries)部分。

在 SQL 查询的 WHERE 子句中，字符串和数字可以通过隐式类型转换进行比较。
例如，对于名为 `stringDim` 的字符串类型维度，可以计算 `WHERE stringDim = 1`。
不过，为了获得最佳性能，与字符串维度比较时，应将用于比较的数字显式转换为字符串：
```
WHERE stringDim = '1'
```

同样，如果将字符串类型维度与一个数字数组进行比较，也应将这些数字转换为字符串：
```
WHERE stringDim IN ('1', '2', '3')
```

请注意，在涉及数值维度的字符串与数字比较中，显式类型转换并不会显著提升性能，因为数值维度没有索引。

## GROUP BY {#group-by}

GROUP BY 子句引用 FROM 表中的列。使用 GROUP BY、DISTINCT 或任何聚合函数，都会触发使用 Druid
[三种原生聚合查询类型](sql-translation.md#query-types)之一的聚合查询。GROUP BY 可以引用表达式，也可以引用 select 子句中的序号位置
（例如 `GROUP BY 2` 表示按第二个被选择的列分组）。

GROUP BY 子句还可以通过三种方式引用多个分组集。最灵活的方式是 GROUP BY GROUPING SETS，
例如 `GROUP BY GROUPING SETS ( (country, city), () )`。该示例等价于先执行 `GROUP BY country, city`，
再执行 `GROUP BY ()`（总计）。使用 GROUPING SETS 时，底层数据只扫描一次，因此效率更高。其次，GROUP BY ROLLUP 会为分组表达式的每个层级计算一个分组集。
例如，`GROUP BY ROLLUP (country, city)` 等价于 `GROUP BY GROUPING SETS ( (country, city), (country), () )`，
会为每个 country / city 组合生成分组行，同时生成每个 country 的小计以及总计。
最后，GROUP BY CUBE 会为分组表达式的每种组合计算一个分组集。例如，
`GROUP BY CUBE (country, city)` 等价于 `GROUP BY GROUPING SETS ( (country, city), (country), (city), () )`。

不适用于某一行的分组列将包含 `NULL`。例如，计算 `GROUP BY GROUPING SETS ( (country, city), () )` 时，
与 `()` 对应的总计行中，"country" 和 "city" 列的值为 `NULL`。如果数据本身的值就是 `NULL`，列也可能为 `NULL`。
要区分这两类行，可以使用 `GROUPING` 聚合。

使用 GROUP BY GROUPING SETS、GROUP BY ROLLUP 或 GROUP BY CUBE 时，请注意结果的生成顺序不一定与查询中指定分组集的顺序一致。
如果需要按特定顺序生成结果，请使用 ORDER BY 子句。

## HAVING {#having}

HAVING 子句引用 GROUP BY 执行后存在的列。它可用于对分组表达式或聚合值进行过滤。它只能与 GROUP BY 一起使用。

## ORDER BY {#order-by}

ORDER BY 子句引用 GROUP BY 执行后存在的列。它可用于根据分组表达式或聚合值对结果进行排序。ORDER BY 可以引用表达式，
也可以引用 select 子句中的序号位置（例如 `ORDER BY 2` 表示按第二个被选择的列排序）。对于非聚合查询，ORDER BY
只能按 `__time` 列排序。对于聚合查询，ORDER BY 可以按任意列排序。

## LIMIT {#limit}

LIMIT 子句限制返回的行数。在某些情况下，Druid 会将该限制下推到数据服务器，从而提升性能。
对于以原生 Scan 或 TopN 查询类型运行的查询，limit 总是会被下推。对于原生 GroupBy 查询类型，当按某个分组列排序时，limit 会被下推。
如果你发现添加 limit 后性能变化不大，那么可能是 Druid 无法为你的查询下推 limit。

## OFFSET {#offset}

OFFSET 子句在返回结果时跳过一定数量的行。

如果同时提供了 LIMIT 和 OFFSET，则先应用 OFFSET，再应用 LIMIT。例如，使用
LIMIT 100 OFFSET 10 将从第 10 行开始返回 100 行。

LIMIT 和 OFFSET 结合使用可以实现分页。但请注意，如果底层数据源在两次获取分页之间被修改，那么不同的分页之间不一定能对齐。

有两个重要因素会影响使用 OFFSET 的查询的性能：

- 被跳过的行仍需在内部生成，然后再被丢弃。这意味着将 offset 调到很大的值，可能会导致查询占用更多资源。
- 只有 Scan 和 GroupBy 这两种[原生查询类型](sql-translation.md#query-types)支持 OFFSET。因此，带有 OFFSET 的查询会使用这两种类型之一，
  即使它原本可能以 Timeseries 或 TopN 运行。以这种方式切换查询引擎可能会影响性能。

## UNION ALL {#union-all}

UNION ALL 运算符将多个查询合并在一起。Druid SQL 在两种情况下支持 UNION ALL 运算符：顶层和表级，如下所述。以其他任何方式使用 UNION ALL 的查询都会失败。

### 顶层 {#top-level}

在顶层查询中，可以在查询的最外层使用 UNION ALL——不能在子查询中，也不能在 FROM 子句中。底层查询依次运行，Druid 会将它们的结果拼接起来，使其一个接一个地出现。

例如：

```
SELECT COUNT(*) FROM tbl WHERE my_column = 'value1'
UNION ALL
SELECT COUNT(*) FROM tbl WHERE my_column = 'value2'
```

使用顶层 UNION ALL 时存在一些限制。对于所有顶层 UNION ALL 查询，都不能对查询结果应用 GROUP BY、ORDER BY 或任何其他运算符。对于任何使用 MSQ 任务引擎的顶层 UNION ALL，SQL 规划器会尝试将其规划为表级 UNION ALL。因此，使用 MSQ 任务引擎的 UNION ALL 查询的行为始终与表级 UNION ALL 查询相同，具有相同的特性和限制。如果规划器无法将查询规划为表级 UNION ALL，查询就会失败。

### 表级 {#table-level}

在表级查询中，必须在 FROM 子句的子查询中使用 UNION 或 UNION ALL，并且作为 UNION 运算符输入的下层子查询必须是简单的表 SELECT。每个输入都可以使用 WHERE 过滤其表，也可以选择表达式和设置列别名，但不能使用 JOIN、GROUP BY 或 ORDER BY 等功能。

该查询会使用 [union 数据源](datasource.md#union)以原生方式运行。

在表级查询中，必须从每张表中选择相同数量的列，这些列按位置一一对应，并且必须具有相同的类型，或者具有可以相互隐式转换的类型（例如不同的数值类型）。因此，编写查询时选择具体的列通常更加稳妥。如果使用 `SELECT *`，那么当某张表新增了一列而其他表没有时，就必须修改查询。

例如：

```
SELECT col1, COUNT(*)
FROM (
  SELECT col1, col2, col3 FROM tbl1
  UNION ALL
  SELECT col1, col2, col3 FROM tbl2
)
GROUP BY col1
```

使用表级 UNION ALL 时，不保证来自各个被合并表的行按任何特定顺序处理，它们可能会交错处理。如果需要特定的结果顺序，请在外层查询中使用 [ORDER BY](#order-by)。

也可以使用 [TABLE(APPEND())](datasource.md#dynamic-table-append) 数据源来引用这类 union：
```sql
SELECT col1, COUNT(*) from TABLE(APPEND('tbl1', 'tbl2'))
```


## EXPLAIN PLAN {#explain-plan}

在任意查询的开头添加 "EXPLAIN PLAN FOR"，即可获取该查询将如何被转换的信息。此时查询并不会真正执行。
有关 EXPLAIN PLAN 输出的更多信息，请参阅[查询转换](sql-translation.md#interpreting-explain-plan-output)文档。

:::info
 对于旧版计划，解读 EXPLAIN PLAN 输出时请务必谨慎，如有疑问，请使用[请求日志](../configuration/index.md#request-logging)。
请求日志会显示将要运行的确切原生查询。或者，要查看原生查询计划，可以在查询上下文中将 `useNativeQueryExplain` 设置为 true。
:::

## SET {#set}

SET 语句用于指定 SQL 查询上下文参数，以修改 Druid SQL 查询的行为。可以在主 SQL 查询之前包含一条或多条 SET 语句。Druid 支持在 Druid SQL [JSON API](../api-reference/sql-api.md)、[Web 控制台](../operations/web-console.md)和 [Druid JDBC 驱动](./sql-jdbc.md#set-statements)中使用 SET。

`SET` 语句的语法为：

```sql
SET identifier = literal;
```

例如：

```sql
SET useApproximateTopN = false;
SET sqlTimeZone = 'America/Los_Angeles';
SET timeout = 90000;
SELECT some_column, COUNT(*) FROM druid.foo WHERE other_column = 'foo' GROUP BY 1 ORDER BY 2 DESC
```

在 JSON API 和 Web 控制台中，SET 语句只作用于同一请求中的查询，不会影响后续请求。使用 [Druid JDBC 驱动](./sql-jdbc.md#set-statements)时，SET 语句会作用于同一连接上的所有后续查询。

SET 语句适用于 SELECT、INSERT 和 REPLACE 查询。

如果使用 [JSON API](../api-reference/sql-api.md)，也可以通过 `context` 字段包含查询上下文参数。如果两者同时包含，SET 中的参数值优先于 `context` 中的参数值。

请注意，SET 只能用于赋予字面量值，例如数字、字符串或布尔值。要将查询上下文参数设置为数组或 JSON 对象，请使用 `context` 字段，而不是 SET。

有关设置查询上下文的其他方法，请参阅[设置查询上下文](./query-context.md)。

## 标识符和字面量 {#identifiers-and-literals}

数据源名称、列名等标识符可以选择用双引号括起来。要在标识符中转义双引号，请再使用一个双引号，例如 `"My ""very own"" identifier"`。
所有标识符都区分大小写，并且不会执行任何隐式大小写转换。

字符串字面量应使用单引号括起来，例如 `'foo'`。带有 Unicode 转义的字符串字面量可以写成 `U&'fo\00F6'` 这样的形式，
其中十六进制字符码以反斜杠为前缀。数字字面量可以写成 `100`（表示整数）、`100.0`（表示浮点值）或 `1.0e5`（科学记数法）等形式。
时间戳字面量可以写成 `TIMESTAMP '2000-01-01 00:00:00'` 这样的形式。用于时间运算的时间间隔字面量可以写成
`INTERVAL '1' HOUR`、`INTERVAL '1 02:03' DAY TO MINUTE`、`INTERVAL '1-2' YEAR TO MONTH` 等形式。


## 动态参数 {#dynamic-parameters}

Druid SQL 支持使用问号（`?`）语法的动态参数，参数会在执行时绑定到 `?` 占位符。要使用动态参数，
请将查询中的任意字面量替换为 `?` 字符，并在执行查询时提供相应的参数值。参数按照传入的顺序绑定到占位符。
[HTTP POST](../api-reference/sql-api.md) API 以及 [Druid](./sql-jdbc.md) 和 [Avatica](./sql-jdbc-avatica.md) 两种 JDBC 驱动都支持参数。

对于动态查询，Druid 支持数组中的 double 值和 null 值。
以下示例查询使用 [ARRAY_CONTAINS](./sql-functions.md#array_contains) 函数，当参考数组 `[-25.7, null, 36.85]` 包含 `doubleArrayColumn` 值的所有元素时，返回 `doubleArrayColumn`：

```sql
{
   "query": "SELECT doubleArrayColumn from druid.table where ARRAY_CONTAINS(doubleArrayColumn, ?)",
   "parameters": [
      {
        "type": "ARRAY",
        "value": [-25.7, null, 36.85]
      }
   ]
}
```

在某些情况下，在表达式中使用动态参数可能会导致类型推断问题，从而导致查询失败，例如：

```sql
SELECT * FROM druid.foo WHERE dim1 like CONCAT('%', ?, '%')
```

要解决这个问题，请使用 `CAST` 关键字显式指定动态参数的类型。上例的修正如下：

```sql
SELECT * FROM druid.foo WHERE dim1 like CONCAT('%', CAST (? AS VARCHAR), '%')
```

动态参数甚至可以替代数组，从而减少解析时间。用法请参阅 [API 请求体](../api-reference/sql-api.md#request-body)中的 parameters。

```sql
SELECT arrayColumn from druid.table where ARRAY_CONTAINS(arrayColumn, ?)
```

可以通过向 [SCALAR_IN_ARRAY](sql-functions.md#scalar_in_array) 动态传入参数，来替代包含大量值的 IN 过滤器。
有关 Java 查询示例，请参阅[动态参数](./sql-jdbc-avatica.md#dynamic-parameters)。

```sql
SELECT count(city) from druid.table where SCALAR_IN_ARRAY(city, ?)
```

## 保留关键字 {#reserved-keywords}

Druid SQL 保留了其查询语言中使用的某些关键字。Apache&circledR; Druid 继承了 [Apache Calcite](https://calcite.apache.org/docs/reference.html#keywords) 的所有保留关键字。除此之外，以下保留关键字是 Apache Druid 特有的：

* **CLUSTERED**
* **PARTITIONED**

要在查询中使用保留关键字，请用双引号将其括起来。例如，只有在正确加引号的情况下，才能在查询中使用保留关键字 **PARTITIONED**：

```sql
SELECT "PARTITIONED" from druid.table
```
