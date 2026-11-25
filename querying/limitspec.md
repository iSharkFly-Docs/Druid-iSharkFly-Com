---
title: "排序与限制（groupBy）"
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

# 排序与限制（groupBy）

:::info
 Apache&circledR; Druid 支持两种查询语言：[Druid SQL](sql.md) 和[原生查询](querying.md)。
 本文档介绍的是原生查询语言。
 关于 SQL 中的排序，请参阅 [SQL 文档](sql.md#order-by)。
:::

limitSpec 字段用于对 groupBy 查询的结果集进行排序和限制。如果你只按单个维度分组并按单个指标排序，我们强烈建议改用 [TopN 查询](../querying/topnquery.md)，其性能会好得多。可用的选项如下：

### DefaultLimitSpec {#defaultlimitspec}

默认的 limit spec 接受一个限制值，以及一个用于执行 orderBy 操作的列列表。语法如下：

```json
{
    "type"    : "default",
    "limit"   : <optional integer>,
    "offset"  : <optional integer>,
    "columns" : [<optional list of OrderByColumnSpec>],
}
```

"limit" 参数是要返回的最大行数。

"offset" 参数告诉 Druid 在返回结果时跳过多少行。如果同时提供了 "limit" 和 "offset"，
则先应用 "offset"，再应用 "limit"。例如，limit 为 100、offset 为 10 的规范
将从第 10 行开始返回 100 行。在内部，查询的执行方式是先将 limit 增加 offset 的数量，
然后丢弃与 offset 相等数量的行。这意味着增大 offset 对资源使用量的影响
与增大 limit 相当。

"limit" 和 "offset" 结合使用可以实现分页。但请注意，如果在两次获取分页之间，底层数据源
发生了影响整体查询结果的修改，那么不同页之间的结果
不一定能够相互衔接。

#### OrderByColumnSpec {#orderbycolumnspec}

OrderByColumnSpec 指明如何执行排序操作。每个排序条件可以是一个 `jsonString`，也可以是如下形式的 map：

```json
{
    "dimension" : "<Any dimension or metric name>",
    "direction" : <"ascending"|"descending">,
    "dimensionOrder" : <"lexicographic"(default)|"alphanumeric"|"strlen"|"numeric">
}
```

如果只提供了维度（以 JSON 字符串的形式），则默认按升序、使用字典序（lexicographic）排序。

关于 "dimensionOrder" 所指定的排序顺序的更多信息，请参阅[排序顺序](./sorting-orders.md)。
