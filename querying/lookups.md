---
title: "Lookup"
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

# Lookup

lookup 是 Apache&circledR; Druid 中的一个概念：维度值可以（可选地）被替换为新值，从而实现类似 join 的
功能。在 Druid 中应用 lookup，类似于在数据仓库中连接一张维度表。更多信息请参阅
[维度规范](./dimensionspecs.md)。在本文中，“键”（key）指要匹配的维度值，“值”（value）
指替换后的值。因此，如果你想把 `appid-12345` 映射为 `Super Mega Awesome App`，那么键就是 `appid-12345`，值就是
`Super Mega Awesome App`。

值得注意的是，lookup 不仅支持键与唯一值一一对应的用例（例如国家代码与国家名称），
也支持多个 ID 映射到同一个值的用例，例如多个 app-id
映射到同一位客户经理。当 lookup 是一对一映射时，Druid 能够应用额外的
[查询重写](#query-rewrites)，详见下文。

lookup 没有历史记录，始终使用当前数据。这意味着，如果某个 app-id 的首席客户经理发生了变化，
而你发出一个使用 lookup 来保存 app-id 与客户经理对应关系的查询，
那么无论查询的时间范围是什么，它都会返回该 app-id 的当前客户经理。

如果你需要对数据时间范围敏感的 lookup，目前不支持在查询时动态实现这类用例，
这类数据应当放在原始的反规范化数据中，供 Druid 使用。

lookup 通常会预加载到所有服务器的内存中。但非常小的 lookup（几十到几百个条目的量级）
也可以使用 "map" lookup 类型，在原生查询中以内联方式传递。详情请参阅
[维度规范](./dimensionspecs.md)文档。

还有其他 lookup 类型以扩展的形式提供，包括：

- 通过 [lookups-cached-global](./lookups-cached-global.md) 从本地文件、远程 URI 或 JDBC 加载的全局缓存 lookup。
- 通过 [kafka-extraction-namespace](./kafka-extraction-namespace.md) 从 Kafka topic 加载的全局缓存 lookup。

:::info
lookup 不支持将[多值维度](multi-value-dimensions.md)（MVD）作为键。例如，要在 lookup 中将 MVD `["A", "B", "C"]` 映射到值 `x`，需要先将 MVD 扁平化，再把 MVD 的每个元素分别映射到该值。这样 lookup 中会为 MVD 的每个元素保存单独的键值对：`"A": "x"`、`"B": "x"` 和 `"C": "x"`。
:::

查询语法
------------

在 [Druid SQL](sql.md) 中，可以使用 [`LOOKUP` 函数](sql-scalar.md#string-functions)查询 lookup，例如：

```sql
SELECT
  LOOKUP(store, 'store_to_country') AS country,
  SUM(revenue)
FROM sales
GROUP BY 1
```

`LOOKUP` 函数还接受第三个参数 `replaceMissingValueWith`，其值为常量字符串。如果 lookup
中不包含所给键对应的值，`LOOKUP` 函数会返回这个 `replaceMissingValueWith` 值，
而不是 `NULL`，效果与 `COALESCE` 相同。例如，`LOOKUP(store, 'store_to_country', 'NA')` 等价于
`COALESCE(LOOKUP(store, 'store_to_country'), 'NA')`。

也可以使用 [JOIN 运算符](datasource.md#join)查询 lookup：

```sql
SELECT
  store_to_country.v AS country,
  SUM(sales.revenue) AS country_revenue
FROM
  sales
  INNER JOIN lookup.store_to_country ON sales.store = store_to_country.k
GROUP BY 1
```

:::info
`LOOKUP` 函数支持一些 `JOIN` 方式所不具备的自动[查询重写](#query-rewrites)，
包括[反向 lookup](#reverse-lookup) 和[上拉到 `GROUP BY` 之后](#pull-up)。如果这些重写
对你很重要，请考虑使用 `LOOKUP` 函数而不是 `JOIN`。
:::

在原生查询中，可以使用[维度规范或提取函数](dimensionspecs.md)查询 lookup。

查询重写
--------------
使用 `LOOKUP` 函数时，Druid 可以执行两种自动查询重写：[反向 lookup](#reverse-lookup) 和
[上拉到 `GROUP BY` 之后](#pull-up)。下面各节介绍这些重写及其前提条件。

### 反向 lookup {#reverse-lookup}

当 `LOOKUP` 函数调用出现在查询的 `WHERE` 子句中时，Druid 会[在可能的情况下](#table)将其反转。
例如，如果 lookup 表 `sku_to_name` 包含映射 `'WB00013' => 'WhizBang Sprocket'`，那么 Druid
会自动将下面的查询：

```sql
SELECT
  LOOKUP(sku, 'sku_to_name') AS name,
  SUM(revenue)
FROM sales
WHERE LOOKUP(sku, 'sku_to_name') = 'WhizBang Sprocket'
GROUP BY LOOKUP(sku, 'sku_to_name')
```

重写为：

```sql
SELECT
  LOOKUP(sku, 'sku_to_name') AS name,
  SUM(revenue)
FROM sales
WHERE sku = 'WB00013'
GROUP BY LOOKUP(sku, 'sku_to_name')
```

区别在于，在后一种情况下，数据服务器在过滤时无需应用 `LOOKUP` 函数，
并且可以更高效地利用 `sku` 的索引。

<a name="table">下表</a>列出了在 Druid 默认的 null 处理模式下，可以反转 `LOOKUP` 调用的
示例。这些示例仅作说明，并未穷尽所有情况。

|SQL|是否可反转？|
|---|-----------|
|`LOOKUP(sku, 'sku_to_name') = 'WhizBang Sprocket'`|是|
|`LOOKUP(sku, 'sku_to_name') IS NOT DISTINCT FROM 'WhizBang Sprocket'`|是，适用于非 null 字面量|
|`LOOKUP(sku, 'sku_to_name') <> 'WhizBang Sprocket'`|否，除非 `sku_to_name` 是[单射的](#injective-lookups)|
|`LOOKUP(sku, 'sku_to_name') IS DISTINCT FROM 'WhizBang Sprocket'`|是，适用于非 null 字面量|
|`LOOKUP(sku, 'sku_to_name') = 'WhizBang Sprocket' IS NOT TRUE`|是|
|`LOOKUP(sku, 'sku_to_name') IN ('WhizBang Sprocket', 'WhizBang Chain')`|是|
|`LOOKUP(sku, 'sku_to_name') NOT IN ('WhizBang Sprocket', 'WhizBang Chain')`|否，除非 `sku_to_name` 是[单射的](#injective-lookups)|
|`LOOKUP(sku, 'sku_to_name') IN ('WhizBang Sprocket', 'WhizBang Chain') IS NOT TRUE`|是|
|`LOOKUP(sku, 'sku_to_name') IS NULL`|否|
|`LOOKUP(sku, 'sku_to_name') IS NOT NULL`|否|
|`LOOKUP(UPPER(sku), 'sku_to_name') = 'WhizBang Sprocket'`|是，反转为 `UPPER(sku) = [key for 'WhizBang Sprocket']`（保留 `UPPER` 函数）|
|`COALESCE(LOOKUP(sku, 'sku_to_name'), 'N/A') = 'WhizBang Sprocket'`|是，但 `= 'N/A'` 的情况见下一项|
|`COALESCE(LOOKUP(sku, 'sku_to_name'), 'N/A') = 'N/A'`|否，除非 `sku_to_name` 是[单射的](#injective-lookups)，这样 Druid 可以忽略 `COALESCE`|
|`COALESCE(LOOKUP(sku, 'sku_to_name'), 'N/A') = 'WhizBang Sprocket' IS NOT TRUE`|是|
|`COALESCE(LOOKUP(sku, 'sku_to_name'), 'N/A') <> 'WhizBang Sprocket'`|是，但 `<> 'N/A'` 的情况见下一项|
|`COALESCE(LOOKUP(sku, 'sku_to_name'), 'N/A') <> 'N/A'`|否，除非 `sku_to_name` 是[单射的](#injective-lookups)，这样 Druid 可以忽略 `COALESCE`|
|`COALESCE(LOOKUP(sku, 'sku_to_name'), sku) = 'WhizBang Sprocket'`|否，只有当第二个参数为常量时 `COALESCE` 才可反转|
|`LOWER(LOOKUP(sku, 'sku_to_name')) = 'whizbang sprocket'`|否，除 `COALESCE` 以外的函数都不可反转|
|`MV_CONTAINS(LOOKUP(sku, 'sku_to_name'), 'WhizBang Sprocket')`|是|
|`NOT MV_CONTAINS(LOOKUP(sku, 'sku_to_name'), 'WhizBang Sprocket')`|否，除非 `sku_to_name` 是[单射的](#injective-lookups)|
|`MV_OVERLAP(LOOKUP(sku, 'sku_to_name'), ARRAY['WhizBang Sprocket'])`|是|
|`NOT MV_OVERLAP(LOOKUP(sku, 'sku_to_name'), ARRAY['WhizBang Sprocket'])`|否，除非 `sku_to_name` 是[单射的](#injective-lookups)|

你可以在 SQL 规划期间生成的原生查询中看到这种区别，该原生查询
可以通过 [`EXPLAIN PLAN FOR`](sql.md#explain-plan) 获取。当 lookup 以这种方式被反转时，`lookup`
函数会消失，取而代之的是一个更简单的过滤器，通常是 `equals` 或 `in` 类型。

如果匹配的键数量超过查询的 [`sqlReverseLookupThreshold`](sql-query-context.md)
或 [`inSubQueryThreshold`](sql-query-context.md)，则不会反转 lookup。

这项重写会增加一些规划时间，对于较大的 lookup 可能会比较明显，尤其是在许多键映射到
同一个值的情况下。你可以通过 `sqlQuery/planningTimeMs` 指标查看它对规划时间的影响，也可以测量
`EXPLAIN PLAN FOR` 所花费的时间，它只规划查询而不执行。

可以在查询上下文中设置 [`sqlReverseLookup: false`](sql-query-context.md) 来禁用这项重写。

### 上拉 {#pull-up}

标记为[*单射*](#injective-lookups)的 lookup 可以被上拉到 `GROUP BY` 之后执行。例如，如果 lookup
`sku_to_name` 是单射的，Druid 会自动将下面的查询：

```sql
SELECT
  LOOKUP(sku, 'sku_to_name') AS name,
  SUM(revenue)
FROM sales
GROUP BY LOOKUP(sku, 'sku_to_name')
```

重写为：

```sql
SELECT
  LOOKUP(sku, 'sku_to_name') AS name,
  SUM(revenue)
FROM sales
GROUP BY sku
```

区别在于，`LOOKUP` 函数要等到 `GROUP BY` 完成之后才会应用，从而加快了
`GROUP BY` 的执行速度。

你可以在 SQL 规划期间生成的原生查询中看到这种区别，该原生查询
可以通过 [`EXPLAIN PLAN FOR`](sql.md#explain-plan) 获取。当 lookup 以这种方式被上拉时，`lookup`
函数调用通常会从原生查询的 `virtualColumns` 或 `dimensions` 部分移动到
`postAggregations` 中。

可以在查询上下文中设置 [`sqlPullUpLookup: false`](sql-query-context.md) 来禁用这项重写。

### 单射 lookup {#injective-lookups}

单射 lookup 可以应用的查询重写最多。单射 lookup 必须满足以下
“一对一 lookup”特性：

- lookup 表中的所有值都必须唯一。也就是说，不能有两个键映射到同一个值。
- 对于 `LOOKUP` 函数调用可能遇到的每一个输入，lookup 表都必须定义相应的键值对。
  例如，调用 `LOOKUP(sku, 'sku_to_name')` 时，`sku_to_name` lookup 表必须包含
  所有可能的 `sku` 作为键。
- 单射 lookup 表不需要包含 `null` 键，因为对 `null` 执行 `LOOKUP` 的结果始终是 `null` 本身。

为了判断 lookup 是否为单射，Druid 依赖你在
[lookup 定义](./lookups-cached-global.md)中设置的 `injective` 属性。一般来说，对于任何满足上述特性的 lookup，
都应设置 `injective: true`，让 Druid 尽可能快地运行你的查询。

Druid 不会验证 lookup 是否满足这些特性。如果为一个实际上并非一对一的 lookup 表
设置了 `injective: true`，Druid 可能会返回错误的查询结果。

动态配置
---------------------

下面介绍集群范围配置的行为，这些配置可以通过 Coordinator 访问。
配置通过服务器 "tier" 的概念进行传播。
"tier" 定义为应接收同一组 lookup 的一组服务。
例如，可以让所有 Historical 都属于 `__default`，而 Peon 则按照各自负责的数据源归入单独的 tier。
lookup 的 tier 与 Historical 的 tier 完全独立。

这些配置通过以下 URI 模板以 JSON 形式访问

```
http://<COORDINATOR_IP>:<PORT>/druid/coordinator/v1/lookups/config/{tier}/{id}
```

下文中的所有 URI 都默认以 `http://<COORDINATOR_IP>:<PORT>` 为前缀。

如果你从未配置过 lookup，则必须向 `/druid/coordinator/v1/lookups/config` POST 一个空 JSON 对象 `{}` 来初始化配置。

这些端点会返回以下结果之一：

* 404：未找到资源
* 400：请求格式有问题
* 202：请求已被异步接受（`POST` 和 `DELETE`）
* 200：请求成功（仅限 `GET`）

## 配置传播行为 {#configuration-propagation-behavior}
Coordinator 会将配置传播到提供查询服务的进程（Broker / Router / Peon / Historical）。
提供查询服务的进程有一个用于管理本进程上 lookup 的内部 API，Coordinator 会使用这些 API。
Coordinator 会定期检查是否有进程需要加载或删除 lookup，并对其进行相应的更新。

请注意，单个提供查询服务的进程最多只能同时处理 2 个 lookup 配置传播请求。设置这一限制是为了防止 lookup 处理占用过多的服务器 HTTP 连接。

## API {#api}
关于配置 lookup 和查看 lookup 状态的参考信息，请参阅 [Lookup API](../api-reference/lookups-api.md)。 

## 配置 {#configuration}

关于 Coordinator 的配置，请参阅 [Lookup 动态配置](../configuration/index.md#lookups-dynamic-configuration)。

要将 Broker / Router / Historical / Peon 配置为将自身声明为某个 lookup tier 的一部分，请使用以下属性。

|属性 | 描述 | 默认值 |
|---------|-------------|---------|
|`druid.lookup.lookupTier`| 该进程的 **lookup** 所属的 tier。它与其他 tier 相互独立。|`__default`|
|`druid.lookup.lookupTierIsDatasource`|对于索引服务任务等场景，数据源会通过任务的运行时属性传入。该选项会从与任务数据源相同的值中获取 tierName。建议仅将其作为索引服务的 Peon 选项使用（如果确实需要）。如果为 true，则不得指定 `druid.lookup.lookupTier`|`"false"`|

要配置动态配置管理器的行为，请在 Coordinator 上使用以下属性：

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.manager.lookups.hostTimeout`|每台主机处理请求的超时时间（毫秒）|`2000`（2 秒）|
|`druid.manager.lookups.allHostTimeout`|在所有进程上完成 lookup 管理的超时时间（毫秒）。|`900000`（15 分钟）|
|`druid.manager.lookups.period`|两次管理周期之间的暂停时长|`120000`（2 分钟）|
|`druid.manager.lookups.threadPoolSize`|可以同时管理的服务进程数|`10`|

## 在重启后保留配置 {#saving-configuration-across-restarts}

可以在重启后保留配置，这样进程就不必等待 Coordinator 操作来重新填充其 lookup。为此需要设置以下属性：

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.lookup.snapshotWorkingDir`|用于保存当前 lookup 配置快照的工作路径，将该属性留空会禁用快照/引导功能|null|
|`druid.lookup.enableLookupSyncOnStartup`|在启动时启用与 Coordinator 的 lookup 同步过程。可查询进程会从 Coordinator 获取并加载 lookup，而不是等待 Coordinator 为它们加载。如果集群中没有配置任何 lookup，用户可以选择禁用该选项。|true|
|`druid.lookup.numLookupLoadingThreads`|启动时并行加载 lookup 的线程数。该线程池在启动完成后即被销毁，不会在 JVM 的整个生命周期内保留|可用处理器数 / 2|
|`druid.lookup.coordinatorFetchRetries`|启动同步期间，从 Coordinator 获取 lookup bean 列表的重试次数。|3|
|`druid.lookup.lookupStartRetries`|启动同步期间或运行期间，启动每个 lookup 的重试次数。|3|
|`druid.lookup.coordinatorRetryDelay`|启动同步期间，从 Coordinator 获取 lookup 列表的两次重试之间的延迟（毫秒）。|60_000|

## 内省 lookup {#introspect-a-lookup}

如果 lookup 类型实现了 `LookupIntrospectHandler`，Broker 会提供用于内省 lookup 的 API。

向 `/druid/v1/lookups/introspect/{lookupId}` 发送 `GET` 请求会返回完整的值映射。

例如：`GET /druid/v1/lookups/introspect/nato-phonetic`
```
{
    "A": "Alfa",
    "B": "Bravo",
    "C": "Charlie",
    ...
    "Y": "Yankee",
    "Z": "Zulu",
    "-": "Dash"
}

```

可以向 `/druid/v1/lookups/introspect/{lookupId}/keys"` 发送 `GET` 请求获取键列表

例如：`GET /druid/v1/lookups/introspect/nato-phonetic/keys`
```
[
    "A",
    "B",
    "C",
    ...
    "Y",
    "Z",
    "-"
]
```

向 `/druid/v1/lookups/introspect/{lookupId}/values"` 发送 `GET` 请求会返回值列表。

例如：`GET /druid/v1/lookups/introspect/nato-phonetic/values`
```
[
    "Alfa",
    "Bravo",
    "Charlie",
    ...
    "Yankee",
    "Zulu",
    "Dash"
]
```
