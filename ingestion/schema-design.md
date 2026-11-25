---
title: "Schema 设计技巧"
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

# Schema 设计技巧

## Druid 的数据模型 {#druid-s-data-model}

有关一般性介绍，请参阅摄取概述中的 [Druid schema 模型](./schema-model.md)文档。本页其余部分将为从其他类型系统迁移过来的用户提供建议，同时介绍一些通用技巧和常见做法。

* Druid 的数据存储在[数据源](./schema-model.md)中，数据源类似于传统 RDBMS 中的表。
* 摄取 Druid 数据源时可以启用或不启用 [rollup](./rollup.md)。启用 rollup 后，Druid 会在摄取过程中对数据进行部分聚合，从而可能减少行数、降低存储占用并提升查询性能。禁用 rollup 时，Druid 会为输入数据中的每一行存储一行，不做任何预聚合。
* Druid 中的每一行都必须有时间戳。数据始终按时间分区，每个查询都带有时间过滤条件。查询结果还可以按分钟、小时、天等时间桶进行拆分。
* Druid 数据源中除时间戳列以外的所有列，要么是维度，要么是指标。这遵循了 OLAP 数据的[标准命名约定](https://en.wikipedia.org/wiki/Online_analytical_processing#Overview_of_OLAP_systems)。
* 典型的生产环境数据源有几十到几百列。
* [维度列](./schema-model.md#dimensions)按原样存储，因此可以在查询时对其进行过滤、分组或聚合。维度列的类型总是单个 String、[String 数组](../querying/multi-value-dimensions.md)、单个 Long、单个 Double 或单个 Float。
* [指标列](./schema-model.md#metrics)以[预聚合](../querying/aggregations.md)的形式存储，因此在查询时只能进行聚合（不能过滤或分组）。指标通常以数字（整数或浮点数）形式存储，但也可以存储为复杂对象，例如 [HyperLogLog sketch 或近似分位数 sketch](../querying/aggregations.md#approximate-aggregations)。即使禁用了 rollup，也可以在摄取时配置指标，但在启用 rollup 时指标最能发挥作用。

## 如果你之前使用的是 {#if-you-re-coming-from-a}

### 关系模型 {#relational-model}

（例如 Hive 或 PostgreSQL。）

Druid 数据源大体上相当于关系数据库中的表。Druid [lookup](../querying/lookups.md) 的作用类似于数据仓库风格的维度表，但正如下文所述，如果条件允许，通常更推荐进行反规范化。

关系数据建模的常见做法是[规范化](https://en.wikipedia.org/wiki/Database_normalization)：即把数据拆分到多张表中，以减少或消除数据冗余。例如，在一张“sales”表中，关系建模的最佳实践要求设置一个“product id”列，作为指向另一张“products”表的外键，而“products”表中又包含“product id”、“product name”和“product category”列。这样，在“sales”表中引用同一产品的不同行就不需要重复存储产品名称和类别。

而在 Druid 中，通常使用完全扁平的数据源，查询时不需要连接（join）。以“sales”表为例，在 Druid 中通常会把“product_id”、“product_name”和“product_category”作为维度直接存储在 Druid 的“sales”数据源中，而不使用单独的“products”表。完全扁平的 schema 能大幅提升性能，因为查询时不再需要连接。此外，这还能让 Druid 的查询层直接在经过压缩的字典编码数据上运行，进一步提升速度。也许有些反直觉的是，与规范化 schema 相比，这样做并*不会*显著增加存储占用，因为 Druid 使用字典编码，对于字符串列实际上每行只存储一个整数。

如有必要，可以通过 [lookup](../querying/lookups.md) 对 Druid 数据源进行部分规范化，lookup 大致相当于关系数据库中的维度表。查询时，你应使用 Druid SQL 的 `LOOKUP` 函数或原生 lookup 提取函数，而不是像在关系数据库中那样使用 JOIN 关键字。由于 lookup 表会增加内存占用，并在查询时带来更多计算开销，因此只有当你需要能够更新 lookup 表，并让更改立即反映到主表中已摄取的行上时，才建议这样做。

在 Druid 中对关系数据建模的技巧：

* Druid 数据源没有主键或唯一键，因此可以跳过它们。
* 尽可能进行反规范化。如果你需要定期更新维度表或 lookup 表，并让这些更改反映到已摄取的数据中，可以考虑使用 [lookup](../querying/lookups.md) 进行部分规范化。
* 如果需要将两张大型分布式表相互连接，必须在将数据加载到 Druid 之前完成。Druid 不支持在查询时连接两个数据源。lookup 在这里也帮不上忙，因为每个 Druid 服务器上都会存储每张 lookup 表的完整副本，所以它们不适合大表。
* 考虑是否要启用 [rollup](#rollup) 进行预聚合，还是禁用 rollup 并按原样加载现有数据。Druid 中的 rollup 类似于在关系模型中创建汇总表。

### 时间序列模型 {#time-series-model}

（例如 OpenTSDB 或 InfluxDB。）

与时间序列数据库类似，Druid 的数据模型要求有时间戳。Druid 并不是时间序列数据库，但它很适合存储时间序列数据。其灵活的数据模型使它既能存储时间序列数据，也能存储非时间序列数据，甚至可以存储在同一个数据源中。

要让 Druid 中的时间序列数据获得最佳的压缩效果和查询性能，重要的是像时间序列数据库通常做的那样，按指标名称进行分区和排序。更多详情请参阅[分区与排序](./partitioning.md)。

在 Druid 中对时间序列数据建模的技巧：

* Druid 不会把数据点视为某个“时间序列”的一部分，而是在摄取和聚合时单独处理每个数据点。
* 创建一个维度，用来表示数据点所属序列的名称。这个维度通常称为“metric”或“name”。不要把名为“metric”的维度与 Druid 指标的概念混淆。为获得最佳性能，请把它放在“dimensionsSpec”维度列表的第一位（这有助于改善数据局部性；详见下文的[分区与排序](./partitioning.md)）。
* 为数据点附带的属性创建其他维度。在时间序列数据库系统中，这些属性通常称为“tags”。
* 根据你希望查询的聚合类型创建对应的[指标](../querying/aggregations.md)。通常包括“sum”、“min”和“max”（long、float 或 double 之一的版本）。如果需要计算百分位数或分位数，请使用 Druid 的[近似聚合器](../querying/aggregations.md#approximate-aggregations)。
* 考虑启用 [rollup](./rollup.md)，这样 Druid 就有可能把多个数据点合并为 Druid 数据源中的一行。如果你希望以不同于数据自然产生时的时间粒度来存储数据，这会很有用。如果你希望在同一个数据源中合并时间序列数据和非时间序列数据，它也同样有用。
* 如果事先不知道要摄取哪些列，可以使用空的维度列表来触发[维度列的自动检测](#schema-auto-discovery-for-dimensions)。

### 日志聚合模型 {#log-aggregation-model}

（例如 Elasticsearch 或 Splunk。）

与日志聚合系统类似，Druid 提供倒排索引以实现快速搜索和过滤。Druid 的搜索能力通常不如这些系统完善，但其分析能力通常更强。Druid 与这些系统在数据建模上的主要区别在于，向 Druid 摄取数据时，你需要更加明确。Druid 的列需要预先指定类型。

在 Druid 中对日志数据建模的技巧：

* 如果事先不知道要摄取哪些列，可以让 Druid 执行 [schema 自动发现](#schema-auto-discovery-for-dimensions)。
* 如果数据是嵌套的，可以使用[嵌套列](../querying/nested-columns.md)功能来摄取，或使用 [`flattenSpec`](./data-formats.md#flattenspec) 将其扁平化。
* 如果你的日志数据主要用于分析场景，可以考虑启用 [rollup](./rollup.md)。这意味着你将无法从 Druid 中检索单个事件，但有可能获得大幅的压缩效果和查询性能提升。

## 通用技巧与最佳实践 {#general-tips-and-best-practices}

### Rollup {#rollup}

Druid 可以在摄取数据时对其进行 rollup，以尽量减少需要存储的原始数据量。这是一种汇总或预聚合的形式。更多详情请参阅摄取文档中的 [Rollup](./rollup.md) 章节。

### 分区与排序 {#partitioning-and-sorting}

对数据进行最优的分区和排序，会对存储占用和性能产生重大影响。更多详情请参阅摄取文档中的[分区](./partitioning.md)章节。

<a name="sketches"></a>

### 针对高基数列使用 sketch {#sketches-for-high-cardinality-columns}

在处理用户 ID 或其他唯一 ID 之类的高基数列时，可以考虑使用 sketch 进行近似分析，而不是直接操作实际值。使用 sketch 摄取数据时，Druid 不会存储原始数据，而是存储它的一个“sketch”，供之后在查询时参与计算。sketch 的常见用途包括去重计数和分位数计算。每种 sketch 都只针对某一种特定计算而设计。

一般来说，使用 sketch 主要有两个目的：提升 rollup 效果，以及降低查询时的内存占用。

sketch 能提高 rollup 比率，因为它允许你把多个不同的值折叠到同一个 sketch 中。例如，如果有两行数据除了用户 ID 之外完全相同（也许是两个用户在同一时间执行了相同的操作），那么把它们存储在去重计数 sketch 中而不是按原样存储，就可以只用一行而不是两行来存储数据。你将无法检索用户 ID 或计算精确的去重计数，但仍然可以计算近似的去重计数，并且能减少存储占用。

sketch 能降低查询时的内存占用，因为它限制了需要在服务器之间传输（shuffle）的数据量。例如，在分位数计算中，Druid 不需要把所有数据点发送到一个中心位置进行排序并计算分位数，而只需要发送这些数据点的 sketch。这可以把数据传输量降低到仅几 KB。

有关 Druid 中可用 sketch 的详细信息，请参阅[近似聚合器](../querying/aggregations.md#approximate-aggregations)页面。

如果你更喜欢看视频，可以观看 [Not exactly!](https://www.youtube.com/watch?v=Hpd3f_MLdXo)，这是一场关于 Druid 中 sketch 的会议演讲。

### 字符串维度与数值维度 {#string-vs-numeric-dimensions}

如果用户希望把某一列作为数值类型的维度（Long、Double 或 Float）摄取，就必须在 `dimensionsSpec` 的 `dimensions` 部分中指定该列的类型。如果省略类型，Druid 会把该列作为默认的 String 类型摄取。

字符串列和数值列之间存在性能权衡。一般来说，按数值列分组比按字符串列分组更快。但与字符串列不同，数值列没有索引，因此按数值列过滤可能会更慢。你可能需要通过试验来找到最适合自己用例的选择。

有关如何配置数值维度的详细信息，请参阅 [`dimensionsSpec`](./ingestion-spec.md#dimensionsspec) 文档。

### 辅助时间戳 {#secondary-timestamps}

Druid 的 schema 必须始终包含一个主时间戳。主时间戳用于对数据进行[分区和排序](./partitioning.md)，因此它应当是你最常用于过滤的时间戳。Druid 能够快速识别并检索与主时间戳列的时间范围相对应的数据。

如果数据中有多个时间戳，可以把其他时间戳作为辅助时间戳摄取。最好的方法是把它们以毫秒格式作为 [long 类型维度](./ingestion-spec.md#dimensionsspec)摄取。如有必要，可以使用 [`transformSpec`](./ingestion-spec.md#transformspec) 和 `timestamp_parse` 之类的[表达式](../querying/math-expr.md)将其转换为这种格式，`timestamp_parse` 会返回毫秒时间戳。

在查询时，可以使用 `MILLIS_TO_TIMESTAMP`、`TIME_FLOOR` 等 [SQL 时间函数](../querying/sql-scalar.md#date-and-time-functions)来查询辅助时间戳。如果使用的是 Druid 原生查询，可以使用[表达式](../querying/math-expr.md)。

### 嵌套维度 {#nested-dimensions}

你可以在 Druid 列中以 `COMPLEX<json>` 数据类型摄取并存储嵌套数据。更多信息请参阅[嵌套列](../querying/nested-columns.md)。

如果要摄取的嵌套数据格式不受嵌套列功能支持，则必须使用 `flattenSpec` 对象将其扁平化。例如，如果你有如下形式的数据：

```json
{ "foo": { "bar": 3 } }
```

那么在建立索引之前，应将其转换为：

```json
{ "foo_bar": 3 }
```

更多详情请参阅 [`flattenSpec`](./data-formats.md#flattenspec) 文档。

<a name="counting"></a>

### 统计已摄取的事件数 {#counting-the-number-of-ingested-events}

启用 rollup 时，查询时的 count 聚合器并不能真正告诉你已摄取了多少行。它告诉你的是 Druid 数据源中的行数，这可能少于已摄取的行数。

在这种情况下，可以在*摄取*时使用 count 聚合器来统计事件数。但需要注意的是，查询该指标时应使用 `longSum` 聚合器。查询时的 `count` 聚合器返回的是该时间间隔内 Druid 的行数，可用于确定 rollup 比率。

举例说明，如果你的摄取规范中包含：

```json
"metricsSpec": [
    { "type": "count", "name": "count" }
]
```

则应使用以下方式查询已摄取的行数：

```json
"aggregations": [
    { "type": "longSum", "name": "numIngestedEvents", "fieldName": "count" }
]
```

### 维度的 schema 自动发现 {#schema-auto-discovery-for-dimensions}

Druid 可以通过以下两种方式之一推断数据的 schema：

- [类型感知 schema 发现](#type-aware-schema-discovery)：Druid 推断数据的 schema 和类型。类型感知 schema 发现可用于原生批量摄取和流式摄取。
- [基于字符串的 schema 发现](#string-based-schema-discovery)：所有发现的列都被设为原生字符串列或多值字符串列。

#### 类型感知 schema 发现 {#type-aware-schema-discovery}

将 `dimensionsSpec.useSchemaDiscovery` 设置为 `true`，并在维度列表中定义部分维度或不定义任何维度，即可让 Druid 部分或完全地推断数据的 schema 和类型。

在使用类型感知 schema 发现之前，请注意以下几点：

- 根据下游 BI 工具处理 ARRAY 类型列的方式，可能会对其产生影响。
- 留意所有可能出现的维度。除非指定排除列表，否则 Druid 会发现所有可用的维度。如果没有排除列表，摄取的列可能会超出你的预期。例如，如果使用类型感知 schema 发现和 Kafka 输入格式，除非把 Kafka offset和分区之类的维度加入排除列表，否则 Druid 会把它们也发现出来。

执行类型感知 schema 发现时，Druid 可以发现输入数据中的所有列（排除列表中的列除外）。Druid 会自动从 `STRING`、`LONG`、`DOUBLE`、`ARRAY<STRING>`、`ARRAY<LONG>`、`ARRAY<DOUBLE>` 中选择最合适的 Druid 原生类型，对于嵌套数据则选择 `COMPLEX<json>`。对于具有原生布尔类型的输入格式，Druid 会把这些值作为 long 摄取。数组类型的列可以使用[数组函数](../querying/sql-array-functions.md)或 [UNNEST](../querying/sql.md#unnest) 进行查询。嵌套列可以使用 [JSON 函数](../querying/sql-json-functions.md)进行查询。

混合类型列遵循与段之间 schema 差异相同的规则，并呈现为能够表示该列所有值的*限制最少*的类型。例如：

- 混合数值列为 `DOUBLE`
- 只要存在字符串，该列就是 `STRING`
- 如果存在数组，该列会成为元素类型限制最少的数组
- 任何嵌套数据或嵌套数据的数组都会成为 `COMPLEX<json>` 嵌套列。

对混合类型值进行分组、过滤和聚合时，会把这些列当作所有值都以限制最少的类型表示来处理。唯一的例外是 scan 查询，它会以原始的混合类型返回值，但对这些值进行的任何下游操作仍会将其强制转换为共同类型。

如果你已经在使用基于字符串的 schema 发现并希望迁移，请参阅[迁移到类型感知 schema 发现](#migrating-to-type-aware-schema-discovery)。

#### 基于字符串的 schema 发现 {#string-based-schema-discovery}

如果没有将 `dimensionsSpec.useSchemaDiscovery` 设置为 `true`，只要满足以下任一条件，Druid 仍然可以在摄取时使用基于字符串的 schema 发现：

- 维度列表为空
- 将 `includeAllDimensions` 设置为 `true`

Druid 会把基本类型以及基本类型的数组强制转换为 Druid 原生字符串类型。嵌套数据结构以及嵌套数据结构的数组会被忽略，不会被摄取。

#### 迁移到类型感知 schema 发现 {#migrating-to-type-aware-schema-discovery}

如果你之前使用的是基于字符串的 schema 发现，并希望迁移到类型感知 schema 发现，请执行以下操作：

- 更新所有使用多值维度（MVD）的查询，改为将 UNNEST 与其他函数结合使用，从而不再依赖任何 MVD 行为。类型感知 schema 发现生成的是 ARRAY 类型的列而不是 MVD，因此使用任何 MVD 特性的查询都会失败。
- 留意混合类型的输入，并测试类型感知 schema 发现如何处理它们。Druid 会尝试把它们转换为限制最少的类型。
- 如果发现数值类型有问题，可能需要显式地进行类型转换。一般情况下，Druid 会为你处理强制类型转换。
- 更新维度排除列表，如果你想继续排除嵌套列，请将它们加入列表。基于字符串的 schema 发现会自动忽略嵌套列，而类型感知 schema 发现则会摄取它们。

### 将同一列同时作为维度和指标 {#including-the-same-column-as-a-dimension-and-a-metric}

针对唯一 ID 的一种工作方式是：既能按某个特定 ID 进行过滤，又能对该 ID 列快速进行去重计数。
如果你没有使用无 schema 维度，可以通过把指标的 `name` 设置为与维度不同的名称来支持这一用例。
如果你使用的是无 schema 维度，最佳实践是把同一列包含两次，一次作为维度，一次作为 `hyperUnique` 指标。这可能需要在 ETL 阶段做一些工作。

例如，对于无 schema 维度，重复同一列：

```json
{ "device_id_dim": 123, "device_id_met": 123 }
```

并在 `metricsSpec` 中包含：

```json
{ "type": "hyperUnique", "name": "devices", "fieldName": "device_id_met" }
```

`device_id_dim` 应该会被自动识别为维度。
