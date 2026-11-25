---
title: "SQL 查询上下文"
sidebar_label: "SQL 查询上下文"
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

# SQL 查询上下文

:::info
 Apache&circledR; Druid 支持两种查询语言：Druid SQL 和[原生查询](querying.md)。
 本文介绍的是 SQL 语言。
:::

在 Apache&circledR; Druid 中，可以通过查询上下文参数来控制 [Druid SQL 查询](./sql.md)的运行方式。这些参数可以调整查询处理的各个方面，例如是否使用近似算法、选择特定的过滤器，以及控制 lookup 的执行方式。

有关所有查询类型都支持的其他上下文参数，请参阅[查询上下文参考](query-context-reference.md)。要了解如何设置查询上下文，请参阅[设置查询上下文](../querying/query-context.md)。

下表列出了可用于 Druid SQL 的查询上下文参数。

|参数|描述|默认值|
|---------|-----------|-------------|
|`sqlQueryId`|SQL 查询 ID。对于 HTTP 客户端，Druid 会在 `X-Druid-SQL-Query-Id` 响应头中返回该 ID。<br/><br/>要指定 SQL 查询 ID，请使用 `sqlQueryId`，而不是 [`queryId`](query-context-reference.md)。为 SQL 请求设置 `queryId` 不会产生任何效果。SQL 底层的所有原生查询都使用自动生成的 `queryId`。|自动生成|
|`sqlTimeZone`|连接的时区，例如 "America/Los_Angeles"，或类似 "-08:00" 的偏移量。该参数会影响时间函数和时间戳字面量的行为。 |UTC|
|`sqlStringifyArrays`|如果为 `true`，Druid 会在响应中将包含数组值的结果列序列化为 JSON 字符串，而不是数组。|`true`，但 JDBC 连接除外，JDBC 连接始终为 `false`|
|`useApproximateCountDistinct`|是否对 `COUNT(DISTINCT foo)` 使用近似基数算法。|`true`|
|`useGroupingSetForExactDistinct`|是否使用分组集（grouping sets）来执行包含多个精确去重聚合的查询。|`false`|
|`useApproximateTopN`|如果为 `true`，Druid 会尽可能将 SQL 查询转换为近似的 [TopN 查询](topnquery.md)。如果为 `false`，Druid 会改用精确的 [GroupBy 查询](groupbyquery.md)。|`true`|
|`useLexicographicTopN`|如果为 `true`，Druid 可以使用按字典序对维度排序的 [TopN 查询](topnquery.md)。如果为 `false`，Druid 会改用 [GroupBy 查询](groupbyquery.md)来实现字典序排序。当 `useLexicographicTopN` 和 `useApproximateTopN` 均为 `false` 时，永远不会使用 TopN 查询。|`false`|
|`enableTimeBoundaryPlanning`|如果为 `true`，Druid 会尽可能将 SQL 查询转换为 [时间边界查询](timeboundaryquery.md)。对于计算数据源中 `__time` 列的最小值和最大值，时间边界查询非常高效。 |`false`|
|`useNativeQueryExplain`|如果为 `true`，`EXPLAIN PLAN FOR` 会以等价原生查询的 JSON 形式返回执行计划；否则返回由 Calcite 生成的原始版本执行计划。<br /><br />该属性是为了向后兼容而提供的。除非应用程序依赖旧的行为，否则不建议设置此参数。|`true`|
|`sqlFinalizeOuterSketches`|如果为 `false`（Druid 25.0.0 及更高版本的默认行为），`DS_HLL`、`DS_THETA` 和 `DS_QUANTILES_SKETCH` 会在查询结果中返回 sketch。如果为 `true`（Druid 24.0.1 及更早版本的默认行为），当这些函数的结果出现在查询结果中时，Druid 会对其 sketch 进行最终化（finalize）。<br /><br />该属性是为了与 Druid 24.0.1 及更早版本的行为保持向后兼容而提供的。除非应用程序使用的是 Druid 24.0.1 或更早版本，否则不建议设置此参数。请改用不返回 sketch 的函数，例如 `APPROX_COUNT_DISTINCT_DS_HLL`、`APPROX_COUNT_DISTINCT_DS_THETA`、`APPROX_QUANTILE_DS`、`DS_THETA_ESTIMATE` 或 `DS_GET_QUANTILE`。|`false`|
|`sqlUseBoundAndSelectors`|如果为 `false`（Druid 27.0.0 及更高版本的默认行为），SQL 规划器会使用 [equality](./filters.md#equality-filter)、[null](./filters.md#null-filter) 和 [range](./filters.md#range-filter) 过滤器，而不是 [selector](./filters.md#selector-filter) 和 [bound](./filters.md#bound-filter) 过滤器。要过滤 `ARRAY` 类型的值，`sqlUseBoundAndSelectors` 必须为 `false`。 | `false`。|
|`sqlUseExtractionFns`|如果为 false，SQL 规划器会避免使用 [`extractionFn`](dimensionspecs.md#extraction-functions)，转而使用[虚拟列](virtual-columns.md)等其他构造。该参数是为了与之前的行为保持兼容而提供的，在未来的版本中可能会被移除。|false|
|`sqlReverseLookup`|在 SQL 规划期间是否考虑对 `LOOKUP` 函数进行[反向 lookup 重写](lookups.md#reverse-lookup)。<br /><br />只有当匹配键的数量同时小于 `inSubQueryThreshold` 和 `sqlReverseLookupThreshold` 时，Druid 才会对 `LOOKUP` 调用进行反向处理。|`true`|
|`sqlReverseLookupThreshold`|应用[反向 lookup 重写](lookups.md#reverse-lookup)时所创建的 `IN` 过滤器的最大规模。如果某个 `LOOKUP` 调用匹配的键数超过指定阈值，则保持不变。<br /><br />如果 `inSubQueryThreshold` 小于 `sqlReverseLookupThreshold`，Druid 会改用 `inSubQueryThreshold` 阈值。|10000|
|`sqlPullUpLookup`|在 SQL 规划期间是否考虑对 `LOOKUP` 函数进行[上拉重写](lookups.md#pull-up)。|`true`|
|`enableJoinLeftTableScanDirect`|该参数适用于包含连接（join）的查询。默认情况下，当左子节点是带过滤器的简单扫描时，Druid 会先将该扫描作为查询运行，然后在 Broker 上与右子节点进行连接。将此参数设置为 `true` 会覆盖该行为，改为将连接下推到数据服务器上执行。即使查询没有显式包含连接，该参数仍可能生效，因为 SQL 规划器可能会在内部将查询转换为连接。|`false`|
|`maxNumericInFilters`|当查询的整个 SQL WHERE 子句仅转换为由 [bound 过滤器](../querying/filters.md#bound-filter)组成的 [OR](../querying/filters.md#or) 时，Druid 针对字符串类型维度可比较的数值个数上限。默认情况下，Druid 不限制字符串列上数值 bound 过滤器的数量，但这种情况可能会阻塞其他查询的运行。将此参数设置为较小的值，可以防止 Druid 运行段处理时间过长的查询。最佳上限需要反复试验才能确定，建议从 100 开始。如果用户提交的查询超出了 `maxNumericInFilters` 的限制，应改写查询，在 `WHERE` 子句中使用字符串而不是数字，例如 `WHERE someString IN (‘123’, ‘456’)`。该值不能超过系统配置 `druid.sql.planner.maxNumericInFilters` 的设置值。如果没有显式设置 `druid.sql.planner.maxNumericInFilters`，Druid 会忽略该值。|`-1`|
|`inFunctionThreshold`| 当值的数量达到或超过该阈值时，Druid 会将 SQL `IN` 转换为 [`SCALAR_IN_ARRAY`](sql-functions.md#scalar_in_array)。阈值为 0 时，在所有情况下都会强制执行这一转换；阈值为 `Integer.MAX_VALUE` 时则禁用该转换。转换后的函数可应用的规划期优化较少，这会加快规划速度，但也可能导致某些规划期优化无法进行。| `100`|
|`inFunctionExprThreshold`|当值的数量达到或超过该阈值时，即使值的数量低于 `inFunctionThreshold`，SQL `IN` 也可以使用原生函数 `scalar_in_array` 执行，而不是使用由 `==` 组成的 <code>&#124;&#124;</code>。该属性只影响 SQL `IN` 到[原生表达式](math-expr.md)的转换，不影响 SQL `IN` 到[原生过滤器](filters.md)的转换。该属性是为了向后兼容而提供的，在未来的版本中可能会被移除。|`2`|
|`inSubQueryThreshold`|当值的数量达到或超过该阈值时，Druid 会将 SQL `IN` 转换为与内联表的 `JOIN`。`inFunctionThreshold` 的优先级高于此设置。阈值为 0 时，只要 SQL `IN` 的规模大于 `inFunctionThreshold`，就会强制使用内联表。阈值为 `2147483647` 时，则禁用将 SQL `IN` 重写为 `JOIN`。 |`2147483647`|
|`maxPlanningTimeMs`|允许在 Broker 上规划此查询的最长挂钟时间，单位为毫秒。当规划时间超出该预算时，规划会被中止，查询会失败并返回 HTTP 504 `Query timeout` 错误。可用它来防范规划时间可能激增的异常查询，例如带有非常大的 `IN` 过滤器的查询。非正值表示禁用超时。如需应用集群级默认值，请设置运行时属性 `druid.query.default.context.maxPlanningTimeMs`（或 Broker 的动态 `queryContext` 配置）；请参阅[覆盖默认查询上下文值](../configuration/index.md#overriding-default-query-context-values)。|`0`（禁用）|

## 了解更多 {#learn-more}
- [设置查询上下文](../querying/query-context.md)：介绍如何设置查询上下文。
- [查询上下文参考](query-context-reference.md)：列出可用的查询上下文参数。
- [覆盖默认查询上下文值](../configuration/index.md#overriding-default-query-context-values)：介绍如何使用 `druid.query.default.context.*` 为任意查询上下文参数设置集群级默认值。
- [MSQ 上下文参数](../multi-stage-query/reference.md#context-parameters)：介绍如何为多阶段查询设置上下文参数。
