---
title: "级联重新索引"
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

# 级联重新索引

:::info
级联重新索引是 Druid 37 中引入的一项实验性功能，其 API 在未来版本中可能会发生变化。该功能仅适用于使用 [MSQ 任务引擎](automatic-compaction.md#use-msq-for-auto-compaction)、通过[压缩 supervisor](automatic-compaction.md#auto-compaction-using-compaction-supervisors) 进行的自动压缩。
:::

级联重新索引（cascading reindexing）是一种压缩 supervisor 模板，它允许你定义基于数据年龄的规则，随着数据变旧自动应用不同的压缩配置。你不必为整个数据源使用单一、统一的压缩配置，而是可以定义类似“对于早于 X 的数据，应用配置 Y”这样的规则。重新索引是比压缩更宽泛的概念：重新索引不仅可以合并具有相同 schema 和分区方式的段，还可以更改段的 schema、分区方式和编码。级联重新索引让你能够细粒度地控制数据随时间演变的方式。

例如，你可能希望：
- 近期数据保留为按小时划分的段，但在 90 天后粗化为按天划分的段，以减少段的数量和存储占用。
- 从早于 30 天的数据中删除一些不需要的行。
- 更改旧数据的压缩格式设置。
- 将旧数据 rollup 到更粗的查询粒度

级联重新索引会生成一条由压缩时间间隔组成的时间线，并为每个间隔应用相应的规则，从而自动完成上述所有操作。

## 前提条件 {#prerequisites}

使用级联重新索引之前，请确保集群满足以下要求：

- **MSQ 压缩引擎**：在压缩动态配置或 supervisor 规范中将 `engine` 设为 `msq`。
- **至少两个压缩任务槽**：MSQ 任务引擎至少需要两个任务（一个 controller，一个 worker）。

## 级联重新索引的工作原理 {#how-cascading-reindexing-works}

### 基于规则的配置 {#rule-based-configuration}

级联重新索引采用基于规则的机制，每条规则控制压缩的某一个特定方面，并指定其生效的年龄阈值。规则共有四种类型，每种类型控制某个时间间隔的压缩配置输出中相互独立的一个方面：

| 规则类型 | 控制内容 | 是否可叠加 |
|---|---|---|
| [分区](#partitioning-rules) | 段粒度、分区规范，以及用于范围分区的可选虚拟列 | 否 |
| [删除](#deletion-rules) | 要从段中移除的行 | 是 |
| [索引规范](#index-spec-rules) | 压缩格式和编码设置 | 否 |
| [数据 schema](#data-schema-rules) | 维度、指标、查询粒度、rollup、投影 | 否 |

每条规则都有一个 `olderThan` 字段，它是一个 [ISO 8601 时间段](https://en.wikipedia.org/wiki/ISO_8601#Durations)，用于定义年龄阈值。带有 `"olderThan": "P30D"` 的规则，适用于时间间隔结束时间早于“当前时间减去 30 天”的数据。

### 可叠加规则与不可叠加规则 {#additive-vs-non-additive-rules}

**不可叠加规则**（分区、索引规范、数据 schema）：每个时间间隔中，同一类型的规则只能有一条生效。当多条同类型规则同时匹配时，阈值最旧（时间段最长）的规则优先。

**可叠加规则**（删除）：多条删除规则可以同时作用于同一个时间间隔。此时它们会组合为 `NOT(A OR B OR C)`，其中 A、B、C 分别是各条规则中的 `deleteWhere` 过滤器。换句话说，压缩后的数据只保留不匹配任何删除过滤器的行。

### 时间线生成 {#timeline-generation}

级联重新索引模板会生成一条由互不重叠的搜索间隔组成的时间线，每个间隔都有自己适用的一组规则。时间线的构建过程如下：

1. **根据分区规则构建基础时间线。** 每条分区规则都定义了一个段粒度和一个年龄阈值。模板按阈值对规则排序（最旧的在前），并创建边界与各规则段粒度对齐的时间间隔。

2. **在非分区规则的阈值处拆分。** 如果删除、索引规范或数据 schema 规则的阈值落在某个基础间隔内部，模板会在该阈值处（按该间隔的段粒度对齐）拆分这个间隔。这样可以确保规则尽可能精确地生效。

3. **校验粒度顺序。** 模板会校验：从过去到现在，段粒度保持不变或变得更细。例如，旧数据使用 DAY、近期数据使用 HOUR 是有效的，而旧数据使用 HOUR、近期数据使用 DAY 则无效。

#### 时间线生成示例 {#timeline-generation-example}

假设当前时间为 `2026-03-26T00:00:00Z`，并且你配置了以下规则：

- **分区规则 A**：`olderThan: P7D`，`segmentGranularity: HOUR`
- **分区规则 B**：`olderThan: P90D`，`segmentGranularity: DAY`
- **删除规则 C**：`olderThan: P30D`，`deleteWhere: isRobot = true`

模板会生成以下搜索间隔：

| 搜索间隔 | 段粒度 | 来源 | 生效的规则 |
|---|---|---|---|
| `[-inf, 2025-12-26)` | DAY | 分区规则 B | B、C |
| `[2025-12-26, 2026-02-24)` | DAY | 默认值（来自模板） | C |
| `[2026-02-24, 2026-03-19)` | HOUR | 分区规则 A | A |

具体步骤如下：

1. 分区规则 B（`olderThan: P90D`）创建了 DAY 粒度的间隔 `[-inf, 2025-12-26)`。分区规则 A（`olderThan: P7D`）创建了 HOUR 粒度的间隔 `[2025-12-26, 2026-03-19)`。
2. 删除规则 C（`olderThan: P30D`）的阈值为 `2026-02-24`。该阈值落在规则 A 的间隔内，因此该间隔在 `2026-02-24` 处被拆分（该时间点本身已按 DAY 对齐）。较旧的子间隔 `[2025-12-26, 2026-02-24)` 会应用删除规则 C；较新的子间隔 `[2026-02-24, 2026-03-19)` 则不会。
3. 粒度校验通过，因为从 DAY（较旧）到 HOUR（较新）是有效的：越接近现在，粒度越细。

### 默认值的作用方式 {#how-defaults-work}

模板要求设置 `defaultSegmentGranularity` 和 `defaultPartitionsSpec`。对于没有任何分区规则匹配的时间间隔，会使用这两个默认值。这种情况出现在以下两种场景中：

1. **完全没有定义分区规则。** 如果只定义了删除、索引规范或数据 schema 规则，所有时间间隔都会使用默认的粒度和分区规范。
2. **非分区规则的阈值比最新的分区规则更近。** 例如，如果你唯一的分区规则是 `olderThan: P90D`，但有一条删除规则是 `olderThan: P30D`，那么数据年龄介于 30 天到 90 天之间的时间间隔会使用默认值。

## Supervisor 规范参考 {#supervisor-spec-reference}

要提交级联重新索引 supervisor，请将模板规范包装在压缩 supervisor 规范中：

```json
{
  "type": "autocompact",
  "spec": {
    "type": "reindexCascade",
    "dataSource": "wikipedia",
    "ruleProvider": { ... },
    "defaultSegmentGranularity": "DAY",
    "defaultPartitionsSpec": {
      "type": "dynamic",
      "maxRowsPerSegment": 5000000
    }
  }
}
```

### 模板属性 {#template-properties}

下表介绍了 `reindexCascade` 模板的属性：

| 属性 | 描述 | 是否必需 | 默认值 |
|---|---|---|---|
| `type` | 必须为 `reindexCascade`。 | 是 | |
| `dataSource` | 要压缩的数据源。 | 是 | |
| `ruleProvider` | 提供重新索引规则的[规则提供器](#rule-provider-types)配置。 | 是 | |
| `defaultSegmentGranularity` | 没有任何分区规则匹配的时间间隔所使用的段粒度。支持的值：`MINUTE`、`FIFTEEN_MINUTE`、`HOUR`、`DAY`、`MONTH`、`QUARTER`、`YEAR`。 | 是 | |
| `defaultPartitionsSpec` | 没有任何分区规则匹配的时间间隔所使用的分区规范。支持的分区类型请参阅 [MSQ 任务引擎的限制](automatic-compaction.md#msq-task-engine-limitations)。 | 是 | |
| `defaultPartitioningVirtualColumns` | 可选的虚拟列，在 `defaultPartitionsSpec` 的范围分区定义引用了虚拟列时使用 | 否 | |
| `taskPriority` | 压缩任务的优先级。 | 否 | 25 |
| `inputSegmentSizeBytes` | 每个压缩任务输入段的最大总大小（字节）。 | 否 | 100000000000000 |
| `taskContext` | 传递给压缩任务的上下文映射。可用于设置 [MSQ 上下文参数](../multi-stage-query/reference.md#context-parameters)，例如 `maxNumTasks`。 | 否 | |
| `skipOffsetFromLatest` | ISO 8601 时间段。跳过相对于最新段结束时间在该偏移量之内的较新数据。与 `skipOffsetFromNow` 互斥。 | 否 | |
| `skipOffsetFromNow` | ISO 8601 时间段。跳过相对于当前时间在该偏移量之内的较新数据。与 `skipOffsetFromLatest` 互斥。 | 否 | |
| `tuningConfig` | 压缩任务的[调优配置](../ingestion/native-batch.md#tuningconfig)。不能在 `tuningConfig` 中设置 `partitionsSpec`，分区由规则和 supervisor 默认值控制。 | 否 | |

### 规则提供器类型 {#rule-provider-types}

规则提供器（rule provider）负责向模板提供重新索引规则。Druid 支持两种提供器类型。

#### Inline 提供器 {#inline-provider}

inline 提供器（`type: inline`）直接在 supervisor 规范中定义规则。它是目前唯一的具体实现。

```json
{
  "type": "inline",
  "partitioningRules": [ ... ],
  "deletionRules": [ ... ],
  "indexSpecRules": [ ... ],
  "dataSchemaRules": [ ... ]
}
```

| 属性 | 描述 | 是否必需 | 默认值 |
|---|---|---|---|
| `type` | 必须为 `inline`。 | 是 | |
| `partitioningRules` | [分区规则](#partitioning-rules)列表。 | 否 | `[]` |
| `deletionRules` | [删除规则](#deletion-rules)列表。 | 否 | `[]` |
| `indexSpecRules` | [索引规范规则](#index-spec-rules)列表。 | 否 | `[]` |
| `dataSchemaRules` | [数据 schema 规则](#data-schema-rules)列表。 | 否 | `[]` |

所有规则列表中至少要定义一条规则。

#### Composing 提供器 {#composing-provider}

composing 提供器（`type: composing`）将多个规则提供器串联起来，采用“先到先得”的语义：对于每种规则类型，Druid 会使用第一个具有该类型非空规则的提供器中的规则。

这种规则提供器是为将来社区贡献的提供器预留的，例如从 Druid Catalog 获取规则的提供器。

```json
{
  "type": "composing",
  "providers": [
    { "type": "inline", "partitioningRules": [ ... ] },
    ...
  ]
}
```

| 属性 | 描述 | 是否必需 | 默认值 |
|---|---|---|---|
| `type` | 必须为 `composing`。 | 是 | |
| `providers` | 有序的[规则提供器](#rule-provider-types)列表。提供器的顺序决定优先级。 | 是 | |

只有当所有子提供器都准备就绪时，composing 提供器才准备就绪。

### 重新索引规则类型 {#reindexing-rule-types}

所有规则类型都具有以下公共字段：

| 属性 | 描述 | 是否必需 |
|---|---|---|
| `id` | 规则的唯一标识符。 | 是 |
| `description` | 便于阅读的描述。 | 否 |
| `olderThan` | 定义年龄阈值的 ISO 8601 时间段。规则适用于早于“当前时间减去该时间段”的数据。不能为负值。 | 是 |

#### 分区规则 {#partitioning-rules}

分区规则控制数据在段中的物理布局，包括时间分桶（段粒度）以及每个时间桶内数据的拆分方式（分区规范）。

这是一种不可叠加规则：每个时间间隔只有一条分区规则生效。

| 属性 | 描述 | 是否必需 |
|---|---|---|
| `id` | 规则标识符。 | 是 |
| `description` | 便于阅读的描述。 | 否 |
| `olderThan` | ISO 8601 时间段。 | 是 |
| `segmentGranularity` | 段分桶的时间粒度。支持的值：`MINUTE`、`FIFTEEN_MINUTE`、`HOUR`、`DAY`、`MONTH`、`QUARTER`、`YEAR`。 | 是 |
| `partitionsSpec` | 定义每个时间桶内的数据如何拆分为段。支持 `dynamic` 和 `range` 类型。 | 是 |
| `virtualColumns` | 用于按嵌套字段或派生字段进行分区的虚拟列。 | 否 |

示例：

```json
{
  "id": "daily-range-30d",
  "olderThan": "P30D",
  "segmentGranularity": "DAY",
  "partitionsSpec": {
    "type": "range",
    "targetRowsPerSegment": 5000000,
    "partitionDimensions": ["channel", "countryName"]
  },
  "description": "Compact to daily segments with range partitioning for data older than 30 days"
}
```

#### 删除规则 {#deletion-rules}

删除规则指定压缩过程中要移除的行。`deleteWhere` 字段定义一个 [Druid 过滤器](../querying/filters.md)，用于匹配要**删除**的行。处理时，Druid 会用 NOT 逻辑包装这些过滤器，压缩后的数据保留的是**不**匹配该过滤器的行。

这是一种可叠加规则：多条删除规则可以同时作用于同一个时间间隔。

| 属性 | 描述 | 是否必需 |
|---|---|---|
| `id` | 规则标识符。 | 是 |
| `description` | 便于阅读的描述。 | 否 |
| `olderThan` | ISO 8601 时间段。 | 是 |
| `deleteWhere` | 匹配要移除的行的 [Druid 过滤器](../querying/filters.md)。 | 是 |
| `virtualColumns` | 用于对嵌套字段或派生字段进行过滤的虚拟列。虚拟列的名称必须唯一，并且在各次规则评估中保持一致。 | 否 |

**你写的规则与实际执行的逻辑：**

如果你定义了两条删除规则：
- 规则 1：`deleteWhere: isRobot = true`
- 规则 2：`deleteWhere: countryName = null`

Druid 会将它们应用为：`NOT(isRobot = true OR countryName = null)`。压缩后的段只保留 `isRobot` 不为 true **且** `countryName` 不为 null 的行。

示例：

```json
{
  "id": "remove-robots-90d",
  "olderThan": "P90D",
  "deleteWhere": {
    "type": "equals",
    "column": "isRobot",
    "matchValueType": "STRING",
    "matchValue": "true"
  },
  "description": "Remove robot traffic from data older than 90 days"
}
```

#### 索引规范规则 {#index-spec-rules}

索引规范规则独立于分区，控制压缩后段的压缩格式和编码设置。

这是一种不可叠加规则：每个时间间隔只有一条索引规范规则生效。

| 属性 | 描述 | 是否必需 |
|---|---|---|
| `id` | 规则标识符。 | 是 |
| `description` | 便于阅读的描述。 | 否 |
| `olderThan` | ISO 8601 时间段。 | 是 |
| `indexSpec` | 一个 [IndexSpec](../ingestion/ingestion-spec.md#indexspec) 对象，定义位图类型、指标压缩格式以及其他编码设置。 | 是 |

示例：

```json
{
  "id": "compressed-90d",
  "olderThan": "P90D",
  "indexSpec": {
    "bitmap": { "type": "roaring" },
    "metricCompression": "lz4"
  },
  "description": "Use roaring bitmaps and lz4 compression for data older than 90 days"
}
```

#### 数据 schema 规则 {#data-schema-rules}

数据 schema 规则控制压缩后段的 schema，包括维度、指标、查询粒度、rollup 和投影。

这是一种不可叠加规则：每个时间间隔只有一条数据 schema 规则生效。可选字段中至少要有一个为非 null 值。

| 属性 | 描述 | 是否必需 |
|---|---|---|
| `id` | 规则标识符。 | 是 |
| `description` | 便于阅读的描述。 | 否 |
| `olderThan` | ISO 8601 时间段。 | 是 |
| `dimensionsSpec` | 压缩后段的[维度配置](../ingestion/ingestion-spec.md#dimensionsspec)。 | 否 |
| `metricsSpec` | 用于 rollup 指标的[聚合器工厂](../querying/aggregations.md)数组。 | 否 |
| `queryGranularity` | 压缩后段的[查询粒度](../querying/granularities.md)。 | 否 |
| `rollup` | 是否启用 rollup。仅在定义了 `metricsSpec` 时才设为 `true`。 | 否 |
| `projections` | [聚合投影](../querying/projections.md)列表。 | 否 |

示例：

```json
{
  "id": "rollup-30d",
  "olderThan": "P30D",
  "queryGranularity": "HOUR",
  "rollup": true,
  "metricsSpec": [
    { "type": "longSum", "name": "added", "fieldName": "added" },
    { "type": "longSum", "name": "deleted", "fieldName": "deleted" }
  ],
  "description": "Roll up to hourly query granularity for data older than 30 days"
}
```

## 示例 {#example}

以下示例使用 `wikipedia` 数据源，演示了一个带有一条分区规则和一条删除规则的级联重新索引 supervisor，它会执行以下操作：

- 早于 30 天的数据会被压缩为按天划分、采用范围分区的段。
- 对于早于 90 天的数据，删除 `isRobot` 列值为 `true` 的行。
- `skipOffsetFromLatest` 设置会跳过最近一天的数据。

```bash
curl --location --request POST 'http://localhost:8081/druid/indexer/v1/supervisor' \
--header 'Content-Type: application/json' \
--data-raw '{
  "type": "autocompact",
  "spec": {
    "type": "reindexCascade",
    "dataSource": "wikipedia",
    "defaultSegmentGranularity": "HOUR",
    "defaultPartitionsSpec": {
      "type": "dynamic",
      "maxRowsPerSegment": 5000000
    },
    "skipOffsetFromLatest": "P1D",
    "ruleProvider": {
      "type": "inline",
      "partitioningRules": [
        {
          "id": "daily-30d",
          "olderThan": "P30D",
          "segmentGranularity": "DAY",
          "partitionsSpec": {
            "type": "range",
            "targetRowsPerSegment": 5000000,
            "partitionDimensions": ["channel", "countryName"]
          },
          "description": "Compact to daily range-partitioned segments after 30 days"
        }
      ],
      "deletionRules": [
        {
          "id": "remove-bots-90d",
          "olderThan": "P90D",
          "deleteWhere": {
            "type": "equals",
            "column": "isRobot",
            "matchValueType": "STRING",
            "matchValue": "true"
          },
          "description": "Remove robot edits from data older than 90 days"
        }
      ]
    },
    "taskContext": {
      "maxNumTasks": 3
    }
  }
}'
```

这会创建三个时间线间隔：
- `[-inf, now - 90D)`：DAY 粒度，删除机器人编辑。
- `[now - 90D, now - 30D)`：DAY 粒度，不删除数据。
- `[now - 30D, now - 1D)`：HOUR 粒度（默认值），不删除数据。最近一天内的数据会被跳过。

## 限制 {#limitations}

- **仅支持 MSQ 任务引擎。** 级联重新索引需要使用 MSQ 任务引擎，不支持原生引擎。
- **仅支持压缩 supervisor。** 使用 Coordinator 职责的自动压缩无法使用此功能。
- **`tuningConfig` 中不能包含 `partitionsSpec`。** 分区完全由规则和默认值控制。在 `tuningConfig` 中设置 `partitionsSpec` 会导致校验错误。
- **越接近现在，粒度不能变粗。** 从较旧的数据到较新的数据，段粒度必须保持不变或变得更细。例如，从 DAY 到 HOUR 是有效的，从 HOUR 到 DAY 则无效。
- **`skipOffsetFromLatest` 与 `skipOffsetFromNow` 互斥。** 只能设置其中之一，不能同时设置。
- **不支持 `ALL` 段粒度。** 这与标准自动压缩的限制相同。

## 了解更多 {#learn-more}

更多信息请参阅以下主题：

* [自动压缩](automatic-compaction.md)：自动压缩的通用配置。
* [使用压缩 supervisor 进行自动压缩](automatic-compaction.md#auto-compaction-using-compaction-supervisors)：supervisor 的设置与管理。
* [使用 MSQ 任务引擎进行自动压缩](automatic-compaction.md#use-msq-for-auto-compaction)：MSQ 引擎的要求与限制。
* [压缩](compaction.md)：Druid 中压缩的概述。
