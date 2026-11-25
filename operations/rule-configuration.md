---
title: "使用规则删除和保留数据"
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

# 使用规则删除和保留数据

通过数据保留规则，可以让 Apache&circledR; Druid 遵循你的数据保留策略。数据保留策略规定了哪些数据要保留在集群中，哪些数据要从集群中删除。

Druid 支持[加载规则](#load-rules)、[删除规则](#drop-rules)和[广播规则](#broadcast-rules)。每条规则都是一个 JSON 对象。详细信息请参阅[下文的规则定义](#load-rules)。

可以配置一组适用于所有数据源的默认规则，也可以（或同时）为特定数据源设置特定规则。关于规则顺序如何影响 Coordinator 应用保留规则的方式，请参阅[规则结构](#rule-structure)。

可以通过以下方式指定要保留或删除的数据：

- Forever：段中的所有数据。
- Period：以相对当前时间的偏移量指定的段数据。
- Interval：一个固定的时间范围。

保留规则是持久化的：在你修改之前会一直有效。Druid 将保留规则存储在其[元数据存储](../design/metadata-storage.md)中。

## 设置保留规则 {#set-retention-rules}

可以使用 Druid [Web 控制台](./web-console.md)或[服务状态 API 参考](../api-reference/service-status-api.md#coordinator)中的 API 来创建和管理保留规则。

### 使用 Web 控制台 {#use-the-web-console}

要在 Druid Web 控制台中设置保留规则：

1. 在控制台主页上，点击 **Datasources**。
2. 点击数据源名称，打开数据窗口。
3. 选择 **Actions > Edit retention rules**。
4. 点击 **+New rule**。
5. 选择规则类型并设置规则属性。
6. 点击 **Next**，为规则输入描述。
7. 点击 **Save**，保存规则并将其应用到数据源。

### 使用 Coordinator API {#use-the-coordinator-api}

要为所有数据源设置一条或多条默认保留规则，请向 `/druid/coordinator/v1/rules/_default` 发送 POST 请求，请求中为每条规则包含一个 JSON 对象。

以下示例请求为所有数据源设置了一条默认的 forever 广播规则：

```bash
curl --location --request POST 'http://localhost:8888/druid/coordinator/v1/rules/_default' \
--header 'Content-Type: application/json' \
--data-raw '[{
  "type": "broadcastForever"
  }]'
```

要为特定数据源设置一条或多条保留规则，请向 `/druid/coordinator/v1/rules/{datasourceName}` 发送 POST 请求，请求中为每条规则包含一个 JSON 对象。

以下示例请求为 `wikipedia` 数据源设置了一条 period 删除规则和一条 period 广播规则：

```bash
curl --location --request POST 'http://localhost:8888/druid/coordinator/v1/rules/wikipedia' \
--header 'Content-Type: application/json' \
--data-raw '[{
   "type": "dropByPeriod",
   "period": "P1M",
   "includeFuture": true
   },
   {
    "type": "broadcastByPeriod",
    "period": "P1M",
    "includeFuture": true
   }]'
```

要获取所有数据源的全部规则，请向 `/druid/coordinator/v1/rules` 发送 GET 请求，例如：

```bash
curl --location --request GET 'http://localhost:8888/druid/coordinator/v1/rules'
```

### 规则结构 {#rule-structure}

规则 API 接受一个由 JSON 对象组成的规则数组。在 API 请求中为每条规则发送的 JSON 对象，取决于下文介绍的具体规则类型。

:::info
 每次 API 请求都必须按所需顺序传入完整的规则数组。每次向规则 API 发送 POST 请求都会覆盖指定数据源的现有规则。
:::

规则的顺序非常重要。Coordinator 按照规则在规则列表中出现的顺序读取规则。例如，在下面的截图中，Coordinator 会先用规则 1 评估数据，然后是规则 2，最后是规则 3：

![保留规则](../en/assets/retention-rules.png)

Coordinator 会循环遍历所有已使用的段，并将每个段与第一条适用的规则匹配。每个段只能匹配一条规则。

在 Web 控制台中，可以使用界面右侧的上下箭头调整规则顺序。

## 加载规则 {#load-rules}

加载规则定义了 Druid 如何将段分配到 [Historical 进程的 tier](./mixed-workloads.md#historical-tiering)，以及每个 tier 中一个段有多少个副本。

如果只有一个 tier，Druid 会自动将其命名为 `_default`。如果定义了额外的 tier，就必须定义加载规则来指定要在该 tier 上加载哪些段。在定义加载规则之前，新 tier 会一直为空。

所有加载规则都可以包含以下属性：

|属性|描述|是否必需|默认值|
|---------|-----------|---------|-------------|
| `tieredReplicants`| 从 tier 名称到要在该 tier 上加载的段副本数的映射。每个 tier 的副本数必须为 0 或正整数。| 否 | 当 `useDefaultTierForNull` 为 `true` 时，默认值为 `{"_default_tier": 2}`，即在 `_default_tier` 上加载 2 个副本。<br/><br/>当 `useDefaultTierForNull` 为 `false` 时，默认值为 `{}`，即不在任何 tier 上加载副本。 |
|`useDefaultTierForNull`|决定在未指定 `tieredReplicants` 或将其设为 `null` 时 `tieredReplicants` 的默认值。| 否 | `true`|

下文介绍的特定类型的加载规则可能还有其他属性。

借助加载规则，你还可以利用[从深度存储查询数据](../querying/query-from-deep-storage.md)所带来的资源节省。若要让某些段不加载到 Historical tier 上、但仍可从深度存储中查询，一种配置方法是按 interval 或 period 为这些段将 `tieredReplicants` 设置为空数组，并将 `useDefaultTierForNull` 设置为 `false`。

### Forever 加载规则 {#forever-load-rule}

forever 加载规则会将数据源的所有段分配到指定的 tier。这是 Druid 对数据源应用的默认规则。forever 加载规则的类型为 `loadForever`。

以下示例在名为 `hot` 的自定义 tier 上为每个段放置一个副本，并在默认 tier 上再放置一个副本。

```json
{
  "type": "loadForever",
  "tieredReplicants": {
    "hot": 1,
    "_default_tier": 1
  }
}
```

设置以下属性：

- `tieredReplicants`：从 tier 名称到该 tier 段副本数的映射。
- `useDefaultTierForNull`：该参数决定 `tieredReplicants` 的默认值，仅在该字段不存在时生效。`useDefaultTierForNull` 的默认值为 true。

### Period 加载规则 {#period-load-rule}

可以使用 period 加载规则将特定时间段内的段数据分配到某个 tier。Druid 会将段的时间间隔与规则中指定的 period 进行比较，并加载匹配的数据。

period 加载规则的类型为 `loadByPeriod`。以下示例在名为 `hot` 的自定义 tier 上为一个月 period 内的数据放置一个副本，并在默认 tier 上再放置一个副本。

```json
{
  "type": "loadByPeriod",
  "period": "P1M",
  "includeFuture": true,
  "tieredReplicants": {
      "hot": 1,
      "_default_tier": 1
  }
}
```

设置以下属性：

- `period`：表示 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 时间段的 JSON 对象。该时间段从过去的某个时间点到当前时间；如果将 `includeFuture` 设为 `true`，则延伸到未来。
- `includeFuture`：一个布尔标志，指示 Druid 在以下情况下匹配段：
  - 段的时间间隔与规则的时间间隔重叠，或
  - 段的时间间隔在规则时间间隔开始之后的任意时间开始。

  可以使用该属性加载开始和结束日期位于未来的段，这里的“未来”是相对于 Coordinator 根据规则评估数据的时间而言的。默认为 `true`。
- `tieredReplicants`：从 tier 名称到该 tier 段副本数的映射。 
- `useDefaultTierForNull`：该参数决定 `tieredReplicants` 的默认值，仅在该字段不存在时生效。`useDefaultTierForNull` 的默认值为 true。

### Interval 加载规则 {#interval-load-rule}

可以使用 interval 规则将特定范围的数据分配到某个 tier。例如，分析师通常会使用上周一整周的完整数据集，而较少使用本周的数据。

interval 加载规则的类型为 `loadByInterval`。以下示例在名为 `hot` 的自定义 tier 上为匹配指定时间间隔的数据放置一个副本，并在默认 tier 上再放置一个副本。

```json
{
  "type": "loadByInterval",
  "interval": "2012-01-01/2013-01-01",
  "tieredReplicants": {
    "hot": 1,
    "_default_tier": 1
  }
}
```

设置以下属性：

- `interval`：加载的时间间隔，以字符串形式编码的 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 范围指定。
- `tieredReplicants`：从 tier 名称到该 tier 段副本数的映射。 
- `useDefaultTierForNull`：该参数决定 `tieredReplicants` 的默认值，仅在该字段不存在时生效。`useDefaultTierForNull` 的默认值为 true。

## 删除规则 {#drop-rules}

删除规则定义了 Druid 何时从集群中删除段。被删除的数据仍会保留在深度存储中。注意，如果启用了未使用段的自动清理，或者运行了 Kill 任务，Druid 会从深度存储中删除这些数据。有关删除数据的更多信息，请参阅[数据删除](../data-management/delete.md)。

如果想使用[加载规则](#load-rules)只保留特定时间段内的数据，还必须定义删除规则。如果不定义删除规则，Druid 会根据默认规则 `loadForever` 保留不在所定义时间段内的数据。

### Forever 删除规则 {#forever-drop-rule}

forever 删除规则会从集群中删除所有段数据。如果在一组规则中将 forever 删除规则作为最后一条规则，Druid 会在评估完优先级更高的规则后，删除剩余的所有段数据。

forever 删除规则的类型为 `dropForever`：

```json
{
  "type": "dropForever"
}
```

### Period 删除规则 {#period-drop-rule}

Druid 会将段的时间间隔与规则中指定的 period 进行比较，并删除匹配的数据。如果 period 包含段的时间间隔，则规则匹配。该规则总是删除近期的数据。

period 删除规则的类型为 `dropByPeriod`，JSON 结构如下：

```json
{
  "type": "dropByPeriod",
  "period": "P1M",
  "includeFuture": true
}
```

设置以下属性：

- `period`：表示 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 时间段的 JSON 对象。根据 `includeFuture` 标志的不同，该时间段从过去的某个时间点延伸到未来或当前时间。
- `includeFuture`：一个布尔标志，指示 Druid 在满足以下任一条件时匹配段：

  - 段的时间间隔与规则的时间间隔重叠
  - 段的时间间隔在规则时间间隔开始之后的任意时间开始
  
  可以使用该属性删除开始和结束日期位于未来的段，这里的“未来”是相对于 Coordinator 根据规则评估数据的时间而言的。默认为 `true`。

### Period drop before 规则 {#period-drop-before-rule}

Druid 会将段的时间间隔与规则中指定的 period 进行比较，并删除匹配的数据。如果段的时间间隔位于指定 period 之前，则规则匹配。

如果只想保留近期数据，可以使用该规则删除指定 period 之前的旧数据，并添加一条 `loadForever` 规则来保留之后的数据。注意，规则组合 `dropBeforeByPeriod` + `loadForever` 等价于 `loadByPeriod(includeFuture = true)` + `dropForever`。

该 period 删除规则的类型为 `dropBeforeByPeriod`，JSON 结构如下：

```json
{
  "type": "dropBeforeByPeriod",
  "period": "P1M"
}
```

设置以下属性：

- `period`：表示 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 时间段的 JSON 对象。

### Interval 删除规则 {#interval-drop-rule}

可以使用 interval 删除规则阻止 Druid 将指定范围的数据加载到任何 tier 上。该范围通常是最旧的数据。被删除的数据仍保存在深度存储中，并且仍然可以[从深度存储中查询](../querying/query-from-deep-storage.md)。 

interval 删除规则的类型为 `dropByInterval`，JSON 结构如下：

```json
{
  "type": "dropByInterval",
  "interval": "2012-01-01/2013-01-01"
}
```

设置以下属性：

- `interval`：删除的时间间隔，以字符串形式编码的 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 范围指定。

## 广播规则 {#broadcast-rules}

Druid 扩展使用广播规则将段数据加载到集群中的所有 Broker 上。请在测试环境中使用广播规则，不要在生产环境中使用。
要使用广播规则，请确保在 Broker 和 Historical 上都配置了 `druid.segmentCache.locations`。
这样 Druid 才能将段加载到这些服务器上。更多信息请参阅[段缓存大小](../operations/basic-cluster-tuning.md#segment-cache-size)。

### Forever 广播规则 {#forever-broadcast-rule}

forever 广播规则会将数据源中的所有段数据加载到集群中的所有 Broker 上。

forever 广播规则的类型为 `broadcastForever`：

```json
{
  "type": "broadcastForever"
}
```

### Period 广播规则 {#period-broadcast-rule}

Druid 会将段的时间间隔与规则中指定的 period 进行比较，并将匹配的数据加载到集群中的 Broker 上。

period 广播规则的类型为 `broadcastByPeriod`，JSON 结构如下：

```json
{
  "type": "broadcastByPeriod",
  "period": "P1M",
  "includeFuture": true
}
```

设置以下属性：

- `period`：表示 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 时间段的 JSON 对象。根据 `includeFuture` 标志的不同，该时间段从过去的某个时间点延伸到未来或当前时间。
- `includeFuture`：一个布尔标志，指示 Druid 在满足以下任一条件时匹配段：
  - 段的时间间隔与规则的时间间隔重叠
  - 段的时间间隔在规则时间间隔开始之后的任意时间开始。

  可以使用该属性广播开始和结束日期位于未来的段，这里的“未来”是相对于 Coordinator 根据规则评估数据的时间而言的。默认为 `true`。

### Interval 广播规则 {#interval-broadcast-rule}

interval 广播规则会将特定范围的数据加载到集群中的 Broker 上。

interval 广播规则的类型为 `broadcastByInterval`，JSON 结构如下：

```json
{
  "type": "broadcastByInterval",
  "interval": "2012-01-01/2013-01-01"
}
```

设置以下属性：

- `interval`：广播的时间间隔，以字符串形式编码的 [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) 范围指定。

## 永久删除数据 {#permanently-delete-data}

对于任何被标记为 `unused` 的段，Druid 可以将数据从集群中彻底删除、清除元数据存储中的条目，并从深度存储中移除数据。注意，被规则从集群中删除的段总会被 Druid 标记为 `unused`。要执行这一操作，可以向 [Overlord](../design/overlord.md) 提交 [Kill 任务](../ingestion/tasks.md)。

## 重新加载已删除的数据 {#reload-dropped-data}

无法仅用一条规则重新加载 Druid 已从集群中删除的数据。

要重新加载已删除的数据：

1. 设置保留期，例如将保留期从一个月改为两个月。
2. 使用 Web 控制台或 API 将该数据源的所有段标记为 `used`。

这会促使 Druid 重新运行 Coordinator 规则并加载所有缺失的段。Coordinator 会识别段的最新版本，并删除旧版本。

## 了解更多 {#learn-more}

有关在 Druid 中使用保留规则的更多信息，请参阅以下主题：

- [教程：配置数据保留](../tutorials/tutorial-retention.md)
- [为混合负载配置 Druid](../operations/mixed-workloads.md)
- [Router 进程](../design/router.md)
