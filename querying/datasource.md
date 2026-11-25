---
title: "数据源"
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

# 数据源

Apache&circledR; Druid 中的数据源就是可以被查询的对象。最常见的数据源类型是表数据源（table datasource），在很多语境下，“数据源”一词默认指的就是表数据源。[数据摄取期间](../ingestion/index.md)尤其如此，因为摄取总是在创建或写入表数据源。但在查询时，还有许多其他类型的数据源可用。

“datasource”一词出现在 API 请求和响应中时，通常拼写为 `dataSource`（S 为大写）。

## 数据源类型 {#datasource-type}

### `table` {#table}

<Tabs :tabs='[{"label":"SQL","value":"1"},{"label":"原生","value":"2"}]'>
<TabItem value="1">

```sql
SELECT column1, column2 FROM "druid"."dataSourceName"
```
</TabItem>
<TabItem value="2">

```json
{
  "queryType": "scan",
  "dataSource": "dataSourceName",
  "columns": ["column1", "column2"],
  "intervals": ["0000/3000"]
}
```
</TabItem>
</Tabs>

表数据源是最常见的类型。执行[数据摄取](../ingestion/index.md)后得到的就是这类数据源。它们被拆分为多个段，分布在集群各处，并被并行查询。

在 [Druid SQL](sql.md#from) 中，表数据源位于 `druid` schema 下。这是默认 schema，因此表数据源既可以用 `druid.dataSourceName` 引用，也可以直接用 `dataSourceName` 引用。

在原生查询中，可以使用表数据源的名称字符串来引用它（如上例所示），也可以使用以下形式的 JSON 对象：

```json
"dataSource": {
  "type": "table",
  "name": "dataSourceName"
}
```

要查看所有表数据源的列表，可以使用 SQL 查询
`SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = 'druid'`。

### `lookup` {#lookup}

<Tabs :tabs='[{"label":"SQL","value":"3"},{"label":"原生","value":"4"}]'>
<TabItem value="3">

```sql
SELECT k, v FROM lookup.countries
```
</TabItem>
<TabItem value="4">

```json
{
  "queryType": "scan",
  "dataSource": {
    "type": "lookup",
    "lookup": "countries"
  },
  "columns": ["k", "v"],
  "intervals": ["0000/3000"]
}
```
</TabItem>
</Tabs>

lookup 数据源对应 Druid 的键值型 [lookup](lookups.md) 对象。在 [Druid SQL](sql.md#from) 中，它们位于 `lookup` schema 下。lookup 数据源预先加载到所有服务器的内存中，因此访问速度很快。可以使用 [join 运算符](#join)将它们与普通表连接。

lookup 数据源面向键值，始终恰好有两列：`k`（键）和 `v`（值），并且两列都始终是字符串。

要查看所有 lookup 数据源的列表，可以使用 SQL 查询
`SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = 'lookup'`。

:::info
 性能提示：lookup 既可以通过显式的 [join](#join) 与基础表连接，也可以通过 SQL 的 [`LOOKUP` 函数](sql-scalar.md#string-functions)与基础表连接。
 不过，join 运算符必须对每一行计算连接条件，而 `LOOKUP` 函数可以将计算推迟到聚合阶段之后。这意味着 `LOOKUP` 函数通常比与 lookup 数据源进行 join 更快。
:::

关于使用表数据源时查询如何执行的更多详情，请参阅[查询执行](query-execution.md#table)页面。

### `union` {#union}

<Tabs :tabs='[{"label":"SQL","value":"5"},{"label":"原生","value":"6"}]'>
<TabItem value="5">

```sql
SELECT column1, column2
FROM (
  SELECT column1, column2 FROM table1
  UNION ALL
  SELECT column1, column2 FROM table2
  UNION ALL
  SELECT column1, column2 FROM table3
)
```
</TabItem>
<TabItem value="6">

```json
{
  "queryType": "scan",
  "dataSource": {
    "type": "union",
    "dataSources": ["table1", "table2", "table3"]
  },
  "columns": ["column1", "column2"],
  "intervals": ["0000/3000"]
}
```
</TabItem>
</Tabs>

union 可以让你把两个或多个表当作单个数据源处理。在 SQL 中，这通过直接对表应用 UNION ALL 运算符来实现，称为[“表级 union”](sql.md#table-level)。在原生查询中，则通过“union”数据源来实现。

使用 SQL [表级 union](sql.md#table-level) 时，必须从每个表中选择相同数量的列，这些列按位置一一对应，并且类型必须相同，或者可以相互隐式转换（例如不同的数值类型）。因此，在查询中选择具体的列会更加稳妥。

使用原生 union 数据源时，被合并的表不需要具有完全相同的 schema。如果它们不完全匹配，那么只存在于某个表中的列，在不包含该列的表中会被视为全部为 null 值。

使用 SQL 表级 union 时，每个表都可以被过滤，也可以应用表达式和列别名，但在 union 内部不能使用 JOIN、GROUP BY、ORDER BY 等功能。

关于使用 union 数据源时查询如何执行的更多详情，请参阅[查询执行](query-execution.md#union)页面。

#### 动态表追加 {#dynamic-table-append}

<Tabs :tabs='[{"label":"SQL","value":"sql"}]'>
<TabItem value="sql">

```sql
SELECT column1, column2, column3
FROM TABLE(APPEND('table1','table2','table3'))
```
</TabItem>
</Tabs>

在 SQL 中可以使用 `TABLE(APPEND(...))` 进行动态表追加。这种写法简化了 SQL 语法，可以按列名匹配多个表中的列。原生查询的语法与原生 union 数据源相同。
假设你有三个表：
* `table1` 包含 `column1`
* `table2` 包含 `column2`
* `table3` 包含 `column1`、`column2`、`column3`

你可以使用[表级 union](sql.md#table-level) 为所有表创建一个合并视图：
```sql
SELECT * from (
  SELECT column1,NULL AS column2,NULL AS column3 FROM table1
  UNION ALL
  SELECT NULL AS column1,column2,NULL AS column3 FROM table2
  UNION ALL
  SELECT column1,column2,column3 FROM table3
) t
```

但是，根据表 schema 的规模，这样写可能会相当复杂；而 `TABLE(APPEND('table1','table2','table3'))` 能以更紧凑的形式表达同样的含义。

:::info
`TABLE(APPEND())` 只支持在 catalog 中定义的表；因此，对于如下查询，公共表表达式（CTE）会导致 `table not found` 错误：
```sql
WITH cte_table AS (SELECT * from TABLE1) SELECT * FROM TABLE(APPEND('cte_table'))
```
:::

### `inline` {#inline}

<Tabs :tabs='[{"label":"SQL","value":"sql"},{"label":"原生","value":"native"}]'>
<TabItem value="sql">

```sql
SELECT * from (VALUES ('United States', 'San Francisco'),
                      ('Canada', 'Calgary')
              ) t (country, city)
```
</TabItem>
<TabItem value="native">

```json
{
  "queryType": "scan",
  "dataSource": {
    "type": "inline",
    "columnNames": ["country", "city"],
    "rows": [
      ["United States", "San Francisco"],
      ["Canada", "Calgary"]
    ]
  },
  "columns": ["country", "city"],
  "intervals": ["0000/3000"]
}
```
</TabItem>
</Tabs>

inline 数据源让你可以查询嵌入在查询本身中的少量数据。当你想对少量数据编写查询而又不想先加载这些数据时，它非常有用。它也适合用作 [join](#join) 的输入。Druid 内部也使用 inline 数据源来处理需要在 Broker 上内联的子查询。更多详情请参阅 [`query` 数据源](#query)文档。

inline 数据源包含两个字段：`columnNames` 数组和 `rows` 数组。每一行都是一个数组，其长度必须与 `columnNames` 列表完全相同。每一行的第一个元素对应 `columnNames` 中的第一列，依此类推。

Druid SQL 不支持 inline 数据源。

关于使用 inline 数据源时查询如何执行的更多详情，请参阅[查询执行](query-execution.md#inline)页面。

### `query` {#query}

<Tabs :tabs='[{"label":"SQL","value":"8"},{"label":"原生","value":"9"}]'>
<TabItem value="8">

```sql
-- Uses a subquery to count hits per page, then takes the average.
SELECT
  AVG(cnt) AS average_hits_per_page
FROM
  (SELECT page, COUNT(*) AS hits FROM site_traffic GROUP BY page)
```
</TabItem>
<TabItem value="9">

```json
{
  "queryType": "timeseries",
  "dataSource": {
    "type": "query",
    "query": {
      "queryType": "groupBy",
      "dataSource": "site_traffic",
      "intervals": ["0000/3000"],
      "granularity": "all",
      "dimensions": ["page"],
      "aggregations": [
        { "type": "count", "name": "hits" }
      ]
    }
  },
  "intervals": ["0000/3000"],
  "granularity": "all",
  "aggregations": [
    { "type": "longSum", "name": "hits", "fieldName": "hits" },
    { "type": "count", "name": "pages" }
  ],
  "postAggregations": [
    { "type": "expression", "name": "average_hits_per_page", "expression": "hits / pages" }
  ]
}
```
</TabItem>
</Tabs>

query 数据源让你可以发起子查询。在原生查询中，它可以出现在任何接受 `dataSource` 的位置（`union` 下除外）。在 SQL 中，它可以出现在以下位置，并且始终用括号括起来：

- FROM 子句：`FROM (<subquery>)`。
- 作为 JOIN 的输入：`<table-or-subquery-1> t1 INNER JOIN <table-or-subquery-2> t2 ON t1.<col1> = t2.<col2>`。
- 在 WHERE 子句中：`WHERE <column> { IN | NOT IN } (<subquery>)`。SQL 规划器会将其转换为 join。

:::info
 性能提示：在大多数情况下，子查询结果会完整地缓存在 Broker 的内存中，然后在 Broker 上做进一步处理。这意味着结果集很大的子查询可能导致性能瓶颈，或触及 Broker 的内存使用限制。关于子查询如何执行以及适用哪些限制的更多详情，请参阅[查询执行](query-execution.md#query)页面。
:::

### `join` {#join}

<Tabs :tabs='[{"label":"SQL","value":"10"},{"label":"原生","value":"11"}]'>
<TabItem value="10">

```sql
-- Joins "sales" with "countries" (using "store" as the join key) to get sales by country.
SELECT
  store_to_country.v AS country,
  SUM(sales.revenue) AS country_revenue
FROM
  sales
  INNER JOIN lookup.store_to_country ON sales.store = store_to_country.k
GROUP BY
  countries.v
```
</TabItem>
<TabItem value="11">

```json
{
  "queryType": "groupBy",
  "dataSource": {
    "type": "join",
    "left": "sales",
    "right": {
      "type": "lookup",
      "lookup": "store_to_country"
    },
    "rightPrefix": "r.",
    "condition": "store == \"r.k\"",
    "joinType": "INNER"
  },
  "intervals": ["0000/3000"],
  "granularity": "all",
  "dimensions": [
    { "type": "default", "outputName": "country", "dimension": "r.v" }
  ],
  "aggregations": [
    { "type": "longSum", "name": "country_revenue", "fieldName": "revenue" }
  ]
}
```
</TabItem>
</Tabs>

join 数据源让你可以对两个数据源进行 SQL 风格的连接（join）。将多个 join 层层叠加，就可以连接任意多个数据源。

原生查询中的 join 采用广播哈希连接（broadcast hash-join）算法实现。这意味着除最左侧的“基础”数据源之外，其他所有数据源都必须能够放入内存。在原生查询中，连接条件必须是等式。在 SQL 中，任何连接条件都可以接受，但只有特定形式的等式（参见 [SQL 中的 join](#joins-in-sql)）能够作为原生 join 的一部分高效执行。对于其他类型的条件，规划器会尝试重新组织条件，使部分子条件作为 join 之上的过滤器进行计算，而其他子条件则保留在连接条件中。在最坏的情况下，SQL 会将连接条件作为交叉连接（笛卡尔积）加过滤器来执行。

此功能主要用于将普通 Druid 表与 [lookup](#lookup)、[inline](#inline) 和 [query](#query) 数据源进行连接。关于使用 join 数据源时查询如何执行的更多详情，请参阅[查询执行](query-execution.md#join)页面。

#### SQL 中的 join {#joins-in-sql}

SQL join 的形式如下：

```
<o1> [ INNER | LEFT [OUTER] ] JOIN <o2> ON <condition>
```

任何条件都可以接受，但只有某些类型的条件能作为原生 join 高效执行。条件必须是如下所示的单个子句，或者是由多个子句通过 `AND` 组成且其中至少包含以下一种子句：

- 两侧相同类型字段之间的等式，例如 `t1 JOIN t2 ON t1.x = t2.x`。
- 一侧为函数调用、另一侧为字段的等式，例如 `t1 JOIN t2 ON LOWER(t1.x) = t2.x`。
- 等式运算符可以是 `=`（不匹配 null）或 `IS NOT DISTINCT FROM`（匹配 null）。

在其他情况下，Druid 要么在 join 下方插入一个子查询，要么使用交叉连接（笛卡尔积）再加过滤器。以这些方式执行的 join 可能会遇到资源或性能方面的限制。要确定查询是否使用了这些执行路径，请运行 `EXPLAIN PLAN FOR <query>` 并查找以下内容：

- `join` 数据源的 `left` 或 `right` 键下存在 `query` 类型的数据源。
- `join` 类型的数据源中 `condition` 设置为 `"1"`（笛卡尔积），其后跟着一个对你提供的条件进行编码的 `filter`。

在这些情况下，你可以通过改写查询来提升性能。

关于 Druid 如何将 SQL 转换为原生查询的更多信息，请参阅 [Druid SQL](sql-translation.md) 文档。

#### 原生查询中的 join {#joins-in-native-queries}

原生 join 数据源具有以下属性，全部为必需属性。

|属性|描述|
|-----|-----------|
|`left`|左侧数据源。类型必须为 `table`、`join`、`lookup`、`query` 或 `inline`。将另一个 join 作为左侧数据源，可以连接任意多个数据源。|
|`right`|右侧数据源。类型必须为 `lookup`、`query` 或 `inline`。注意，这比 Druid SQL 的要求更严格。|
|`rightPrefix`|应用于右侧数据源所有列的字符串前缀，用于防止与左侧数据源的列发生冲突。可以是任意字符串，只要非空且不是字符串 `__time` 的前缀即可。左侧中以 `rightPrefix` 开头的列都会被遮蔽。你需要自行提供一个不会遮蔽左侧任何重要列的前缀。|
|`condition`|[表达式](math-expr.md)，必须是一个等式，其中一侧是关于左侧数据源的表达式，另一侧是对右侧数据源的简单列引用。注意，这比 Druid SQL 的要求更严格：此处右侧引用必须是简单列引用，而在 SQL 中可以是表达式。|
|`joinType`|`INNER` 或 `LEFT`。|

#### join 性能 {#join-performance}

join 是一项可能显著影响查询性能的功能。以下是一些性能提示和注意事项：

1. join 与 [lookup 数据源](#lookup)配合使用时尤其有用，但在大多数情况下，[`LOOKUP` 函数](sql-scalar.md#string-functions)的性能优于 join。如果适合你的用例，请考虑使用 `LOOKUP` 函数。
2. 在 Druid SQL 中使用 join 时，请注意它可能会生成你没有在查询中显式编写的子查询。关于何时会发生这种情况以及如何检测，请参阅 [Druid SQL](sql-translation.md) 文档。
3. 隐式生成子查询的一个常见原因是等式两侧的类型不匹配。例如，由于 lookup 的键始终是字符串，当 `d.field` 为字符串时，条件 `druid.d JOIN lookup.l ON d.field = l.field` 的性能最好。
4. join 运算符必须对每一行计算连接条件。
5. 目前，Druid 不支持将谓词（条件和过滤器）下推越过 join（即下推到 join 的子节点中）。Druid 仅支持将来自 join 上方的谓词下推到 join 中。因此，谓词和过滤器在 Druid SQL 中的位置非常重要。同样由于这个原因，应避免使用逗号连接（comma join）。

#### join 的限制 {#limitations-for-joins}

Druid 中的 join 存在以下限制：

- join 的顺序没有得到完全优化。join 操作不会被重新排序以获得性能最优的执行计划。
- 不支持比 lookup 更宽的预加载维度表（即支持多于一个键和一个值的维度表）。
- 原生查询引擎中的 RIGHT OUTER 和 FULL OUTER join 尚未完全实现。查询可以运行，但结果并不总是正确的。
- 列上的连接条件不能包含多值维度。

### `unnest` {#unnest}

使用 `unnest` 数据源可以展开数组中包含多个值的列。
例如，假设你有一个如下所示的源列：

| Nested |
| -- |
| [a, b] |
| [c, d] |
| [e, [f,g]] |

使用 `unnest` 数据源后，展开后的列如下所示：

| Unnested |
| -- |
| a |
| b |
| c |
| d |
| e |
| [f, g] |

展开数据时，请注意以下几点：

- 总行数会增加，以容纳展开后的数据所占用的新行。
- 你可以在单个 `unnest` 数据源中展开多个列的值，但根据数据集的不同，这可能会产生大量新行。

`unnest` 数据源使用以下语法：

```json
  "dataSource": {
    "type": "unnest",
    "base": {
      "type": "table",
      "name": "nested_data"
    },
    "virtualColumn": {
      "type": "expression",
      "name": "output_column",
      "expression": "\"column_reference\""
    },
    "unnestFilter": "optional_filter"
  }
```

* `dataSource.type`：设置为 `unnest`。
* `dataSource.base`：定义要展开的数据源。
  * `dataSource.base.type`：要展开的数据源的类型，例如表。
* `dataSource.virtualColumn`：引用嵌套值的[虚拟列](virtual-columns.md)。该列的输出名称会被复用为包含展开值的列的名称。如果指定源列的名称，就会用展开后的列替换源列；如果指定一个不同的名称，则会生成一个新列。输出到新列有助于确认得到的结果符合预期，但这不是必需的。
* `unnestFilter`：仅作用于输出列的过滤器。如果没有过滤器，可以省略此项或将其设置为 null。

要进一步了解如何使用 `unnest` 数据源，请参阅 [unnest 教程](../tutorials/tutorial-unnest-arrays.md)。
