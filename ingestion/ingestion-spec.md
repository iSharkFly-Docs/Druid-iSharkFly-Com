---
title: "摄取规范参考"
sidebar_label: "摄取规范参考"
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

# 摄取规范参考

所有摄取方式都通过摄取任务把数据加载到 Druid 中。流式摄取使用持续运行的 supervisor，在一段时间内运行并监管一组任务。原生批量摄取使用一次性的[任务](tasks.md)。除了基于 SQL 的摄取之外，其他方式都使用 _摄取规范_ 来配置摄取。

摄取规范由三个主要部分组成：

- [`dataSchema`](#dataschema)：配置[数据源名称](#datasource)、
   [主时间戳](#timestampspec)、[维度](#dimensionsspec)、[指标](#metricsspec)以及（如有需要）[转换和过滤器](#transformspec)。
- [`ioConfig`](#ioconfig)：告诉 Druid 如何连接源系统以及如何解析数据。更多信息请参阅
   各[摄取方式](./index.md#ingestion-methods)的文档。
- [`tuningConfig`](#tuningconfig)：控制各[摄取方式](./index.md#ingestion-methods)
  特有的各种调优参数。

任务类型 `index_parallel`（原生批量）的摄取规范示例：

```
{
  "type": "index_parallel",
  "spec": {
    "dataSchema": {
      "dataSource": "wikipedia",
      "timestampSpec": {
        "column": "timestamp",
        "format": "auto"
      },
      "dimensionsSpec": {
        "dimensions": [
          "page",
          "language",
          { "type": "long", "name": "userId" }
        ]
      },
      "metricsSpec": [
        { "type": "count", "name": "count" },
        { "type": "doubleSum", "name": "bytes_added_sum", "fieldName": "bytes_added" },
        { "type": "doubleSum", "name": "bytes_deleted_sum", "fieldName": "bytes_deleted" }
      ],
      "granularitySpec": {
        "segmentGranularity": "day",
        "queryGranularity": "none",
        "intervals": [
          "2013-08-31/2013-09-01"
        ]
      }
    },
    "ioConfig": {
      "type": "index_parallel",
      "inputSource": {
        "type": "local",
        "baseDir": "examples/indexing/",
        "filter": "wikipedia_data.json"
      },
      "inputFormat": {
        "type": "json",
        "flattenSpec": {
          "useFieldDiscovery": true,
          "fields": [
            { "type": "path", "name": "userId", "expr": "$.user.id" }
          ]
        }
      }
    },
    "tuningConfig": {
      "type": "index_parallel"
    }
  }
}
```

这些部分具体支持哪些选项，取决于你选择的[摄取方式](./index.md#ingestion-methods)。
更多示例请参阅各摄取方式的文档。

你也可以使用 Druid [Web 控制台](../operations/web-console.md)中的“Load data”功能以可视化方式加载数据，
无需编写摄取规范。Druid 的可视化数据加载器支持
[Kafka](../ingestion/kafka-ingestion.md)、
[Kinesis](../ingestion/kinesis-ingestion.md) 和
[原生批量](native-batch.md)模式。

## `dataSchema` {#dataschema}


`dataSchema` 用于容纳以下组成部分：

- [数据源名称](#datasource)
- [主时间戳](#timestampspec)
- [维度](#dimensionsspec)
- [指标](#metricsspec)
- （如有需要）[转换和过滤器](#transformspec)。

`dataSchema` 示例：

```
"dataSchema": {
  "dataSource": "wikipedia",
  "timestampSpec": {
    "column": "timestamp",
    "format": "auto"
  },
  "dimensionsSpec": {
    "dimensions": [
      "page",
      "language",
      { "type": "long", "name": "userId" }
    ]
  },
  "metricsSpec": [
    { "type": "count", "name": "count" },
    { "type": "doubleSum", "name": "bytes_added_sum", "fieldName": "bytes_added" },
    { "type": "doubleSum", "name": "bytes_deleted_sum", "fieldName": "bytes_deleted" }
  ],
  "granularitySpec": {
    "segmentGranularity": "day",
    "queryGranularity": "none",
    "intervals": [
      "2013-08-31/2013-09-01"
    ]
  }
}
```

### `dataSource` {#datasource}

`dataSource` 位于 `dataSchema` → `dataSource`，就是数据将要写入的
[数据源](../design/storage.md)的名称。
`dataSource` 示例：

```
"dataSource": "my-first-datasource"
```

### `timestampSpec` {#timestampspec}

`timestampSpec` 位于 `dataSchema` → `timestampSpec`，负责
配置[主时间戳](./schema-model.md#primary-timestamp)。`timestampSpec` 示例：

```
"timestampSpec": {
  "column": "timestamp",
  "format": "auto"
}
```

:::info
 从概念上讲，读取输入数据记录之后，Druid 会按特定顺序应用摄取规范的各个组成部分：
 首先是 [`flattenSpec`](data-formats.md#flattenspec)（如果有），然后是 [`timestampSpec`](#timestampspec)，接着是 [`transformSpec`](#transformspec)，
 最后是 [`dimensionsSpec`](#dimensionsspec) 和 [`metricsSpec`](#metricsspec)。编写摄取规范时
 请牢记这一点。
:::

`timestampSpec` 可以包含以下组成部分：

|字段|描述|默认值|
|-----|-----------|-------|
|column|读取主时间戳的输入行字段。<br /><br />无论这个输入字段叫什么名字，主时间戳在 Druid 数据源中始终存储为名为 `__time` 的列。|timestamp|
|format|时间戳格式。可选值：<ul><li>`iso`：使用 'T' 分隔符的 ISO8601，例如 "2000-01-01T01:02:03.456"</li><li>`posix`：自 epoch 起的秒数</li><li>`millis`：自 epoch 起的毫秒数</li><li>`micro`：自 epoch 起的微秒数</li><li>`nano`：自 epoch 起的纳秒数</li><li>`auto`：自动检测 ISO（'T' 或空格分隔符）或 millis 格式</li><li>任意 [Joda DateTimeFormat 字符串](http://joda-time.sourceforge.net/apidocs/org/joda/time/format/DateTimeFormat.html)</li></ul>|auto|
|missingValue|当输入记录的时间戳 `column` 为 null 或缺失时使用的时间戳。即使 `format` 指定了其他格式，这里也应使用 ISO8601 格式，例如 `"2000-01-01T01:02:03.456"`。由于 Druid 要求必须有主时间戳，这个设置在摄取完全没有逐条记录时间戳的数据集时会很有用。|none|

由于 Druid 会在应用[转换](#transforms)之前解析 `timestampSpec`，你可以在表达式中以 `__time` 使用时间戳。你也可以把表达式的 `name` 设为 `__time`，以替换时间戳的值。

请把 `__time` 当作毫秒时间戳：即自 UTC 1970 年 1 月 1 日午夜起的毫秒数。

### `dimensionsSpec` {#dimensionsspec}

`dimensionsSpec` 位于 `dataSchema` → `dimensionsSpec`，负责
配置[维度](./schema-model.md#dimensions)。

你可以手动指定维度，也可以利用类型感知的 schema 自动发现，让 Druid 推断数据的全部或部分 schema。这样你就不必显式指定维度及其类型。

:::warning
使用类型感知的 schema 自动发现时，Druid 会发现所有维度的类型，除非你使用 `dimensionExclusions` 字段显式指定要忽略的维度。这可以防止 Druid 无意中摄取不需要的维度，帮助你控制存储成本。
:::

要使用类型感知的 schema 自动发现，请将 `useSchemaDiscovery` 设为 `true`。

或者，你也可以使用基于字符串的无 schema 摄取，此时所有发现的维度都被视为字符串。为此，请保持 `useSchemaDiscovery` 为 `false`（默认值），然后将维度列表设为空，或将 `includeAllDimensions` 属性设为 `true`。

下面的 `dimensionsSpec` 示例将 schema 自动发现（`"useSchemaDiscovery": true`）与显式定义的维度结合使用，让 Druid 推断数据的部分 schema：



```json
"dimensionsSpec" : {
  "dimensions": [
    "page",
    "language",
    { "type": "long", "name": "userId" }
  ],
  "dimensionExclusions" : [],
  "spatialDimensions" : [],
  "useSchemaDiscovery": true
}
```


:::info
 从概念上讲，读取输入数据记录之后，Druid 会按特定顺序应用摄取规范的各个组成部分：
 首先是 [`flattenSpec`](data-formats.md#flattenspec)（如果有），然后是 [`timestampSpec`](#timestampspec)，接着是 [`transformSpec`](#transformspec)，
 最后是 [`dimensionsSpec`](#dimensionsspec) 和 [`metricsSpec`](#metricsspec)。编写摄取规范时
 请牢记这一点。
:::

`dimensionsSpec` 可以包含以下组成部分：

| 字段                  | 描述                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 默认值 |
|------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|---------|
| `dimensions`           | [维度名称或维度对象](#dimension-objects)的列表。同一列不能同时出现在 `dimensions` 和 `dimensionExclusions` 中。<br /><br />如果 `dimensions` 和 `spatialDimensions` 都为 null 或空数组，Druid 会把除时间戳和指标之外、且未出现在 `dimensionExclusions` 中的所有列都当作 String 类型的维度列。详见[包含与排除](#inclusions-and-exclusions)。<br /><br />最佳实践是把最常用于过滤的维度放在维度列表的开头。这种情况下，也可以考虑按这些维度进行 [`partitioning`](partitioning.md)（分区）。 | `[]`    |
| `dimensionExclusions`  | 要从摄取中排除的维度名称。这里只支持名称，不支持对象。<br /><br />只有当 `dimensions` 和 `spatialDimensions` 列表都为 null 或空数组时才会使用这个列表，否则会被忽略。详见下文的[包含与排除](#inclusions-and-exclusions)。 | `[]`    |
| `spatialDimensions`    | [空间维度](../querying/geo.md)数组。 | `[]`    |
| `includeAllDimensions` | 注意，此字段仅适用于基于字符串的 schema 发现，即 Druid 把发现的维度作为字符串摄取。这与 Druid 推断数据类型的 schema 自动发现不同。你可以将 `includeAllDimensions` 设为 true，同时摄取 `dimensions` 字段中的显式维度以及摄取任务从输入数据中发现的其他维度。此时，显式维度按你指定的顺序排在前面，动态发现的维度排在后面。这个标志在配合 [`flattenSpec`](./data-formats.md#flattenspec) 使用自动 schema 发现时尤其有用。如果未设置此项且 `dimensions` 字段不为空，Druid 只会摄取显式维度。如果未设置此项且 `dimensions` 字段为空，则会摄取所有发现的维度。 | false   |
| `useSchemaDiscovery` | 配置 Druid 使用 schema 自动发现来发现数据的部分或全部维度及其类型。对于类型不统一的维度，Druid 会以 JSON 形式摄取。原生批量摄取和流式摄取均可使用。 | false  | 
| `forceSegmentSortByTime` | 设为 true（默认值）时，摄取作业创建的段按 `{__time, dimensions[0], dimensions[1], ...}` 排序。设为 false 时，摄取作业创建的段按 `{dimensions[0], dimensions[1], ...}` 排序。当此参数设为 `false` 时，如果要让 `__time` 参与排序，必须在 `dimensions` 列表中显式包含一个名为 `__time`、类型为 `long` 的维度。<br /><br />将此项设为 `false` 是一项实验性功能，详见[排序](partitioning.md#sorting)。 | `true` |

#### 维度对象 {#dimension-objects}

`dimensions` 列表中的每个维度既可以是名称，也可以是对象。提供名称等同于提供一个
具有该名称的 `string` 类型维度对象，例如 `"page"` 等同于 `{"name": "page", "type": "string"}`。

维度对象可以包含以下组成部分：

| 字段 | 描述 | 默认值 |
|-------|-------------|---------|
| type | `auto`、`string`、`long`、`float`、`double` 或 `json` 之一。对于 `auto` 类型，Druid 会为维度确定最合适的类型，并分配以下列类型之一：STRING、ARRAY\&lt;String\&gt;、LONG、ARRAY\&lt;LONG\&gt;、DOUBLE、ARRAY\&lt;DOUBLE\&gt; 或 COMPLEX\&lt;json\&gt;，它们都共用一种“嵌套”格式。当 Druid 通过 schema 自动发现推断 schema 时，类型为 `auto`。 | `string` |
| name | 维度的名称。它既用作从输入记录中读取的字段名，也用作生成的段中存储的列名。<br /><br />注意，如果想在摄取时重命名列，可以使用 [`transformSpec`](#transformspec)。 | none（必填） |
| createBitmapIndex | 对于 `string` 类型的维度，是否在生成的段中为该列创建 bitmap 索引。创建 bitmap 索引需要更多存储空间，但能加快某些类型的过滤（尤其是等值过滤和前缀过滤）。仅支持 `string` 类型的维度。 | `true` |
| multiValueHandling | 对于 `string` 类型的维度，指定[多值字段](../querying/multi-value-dimensions.md)的处理方式。可选值为 `array`（按原样摄取字符串数组）、`sorted_array`（摄取时对字符串数组排序）和 `sorted_set`（摄取时对字符串数组排序并去重）。对于 `string` 以外的类型，此参数会被忽略。 | `sorted_array` |
| maxStringLength | 对于 `string` 类型的维度，每个值最多存储的字符数。更长的值会在摄取时被截断。不适用于多值字符串维度。会覆盖全局属性 [`druid.indexing.formats.maxStringLength`](../configuration/index.md#additional-peon-configuration)。取值必须 >= 0。 | `null`（不截断） |

#### 包含与排除 {#inclusions-and-exclusions}

Druid 对 `dimensionsSpec` 有两种可能的解释方式：_常规_ 或 _无 schema_。

当 `dimensions` 或 `spatialDimensions` 不为空时，采用常规解释。此时，两个列表合并后作为要摄取的维度集合，`dimensionExclusions` 列表会被忽略。

:::info
 下面对无 schema 的描述指的是基于字符串的无 schema 摄取，即 Druid 把发现的维度视为字符串。我们建议改用 schema 自动发现，让 Druid 推断维度的类型。更多信息请参阅 [`dimensionsSpec`](#dimensionsspec)。
:::

当 `dimensions` 和 `spatialDimensions` 都为空或 null 时，采用无 schema 解释。此时，维度集合按以下方式确定：

1. 首先，从输入记录的所有根级字段集合开始，根级字段由 [`inputFormat`](./data-formats.md) 决定。“根级”包括数据结构顶层的所有字段，但不包括嵌套在 map 或列表中的字段。要提取这些嵌套字段，必须使用 [`flattenSpec`](./data-formats.md#flattenspec)。对于非嵌套的数据格式（如 CSV 和分隔文本），所有字段都被视为根级字段。
2. 如果使用了 [`flattenSpec`](./data-formats.md#flattenspec)，根级字段集合还包括 `flattenSpec` 生成的所有字段。`useFieldDiscovery` 参数决定是保留还是丢弃原有的根级字段。
3. 排除 `dimensionExclusions` 中列出的所有字段。
4. 排除 [`timestampSpec`](#timestampspec) 中作为 `column` 列出的字段。
5. 排除被 [metricsSpec](#metricsspec) 中的聚合器用作输入的所有字段。
6. 排除与 [metricsSpec](#metricsspec) 中聚合器同名的所有字段。
7. 其余所有字段都以[默认设置](#dimension-objects)作为 `string` 类型维度摄取。

此外，如果有空列需要包含在基于字符串的无 schema 摄取中，你需要加入上下文参数 `storeEmptyColumns` 并将其设为 `true`。

:::info
 注意：[`transformSpec`](#transformspec) 生成的字段目前不会被视为
 无 schema 维度解释的候选字段。
:::

### `metricsSpec` {#metricsspec}

`metricsSpec` 位于 `dataSchema` → `metricsSpec`，是摄取时要应用的[聚合器](../querying/aggregations.md)列表。
它在启用 [rollup](./rollup.md) 时最为有用，因为摄取时聚合正是通过它来配置的。

`metricsSpec` 示例：

```
"metricsSpec": [
  { "type": "count", "name": "count" },
  { "type": "doubleSum", "name": "bytes_added_sum", "fieldName": "bytes_added" },
  { "type": "doubleSum", "name": "bytes_deleted_sum", "fieldName": "bytes_deleted" }
]
```

:::info
 通常，禁用 [rollup](./rollup.md) 时，`metricsSpec` 应为空（因为没有 rollup 时，
 Druid 不做任何摄取时聚合，所以没什么理由加入摄取时聚合器）。不过，
 在某些情况下定义指标仍然有意义：例如，如果你想创建一个复杂列，
 用于预先计算[近似聚合](../querying/aggregations.md#approximate-aggregations)的一部分，就只能
 通过在 `metricsSpec` 中定义指标来实现。
:::

### `granularitySpec` {#granularityspec}

`granularitySpec` 位于 `dataSchema` → `granularitySpec`，用于指定以下内容：

1. `segmentGranularity`：把数据源划分为[时间块](../design/storage.md)。
2. `queryGranularity`：可选，用于截断时间戳。
3. `intervals`：定义批量摄取时要创建的段的时间块。
4.  `rollup`：是否启用摄取时 [rollup](./rollup.md)。

除了 `rollup` 之外，这些操作都基于[主时间戳](./schema-model.md#primary-timestamp)。
请使用 [Query granularities] 中的格式来指定 `segmentGranualarity` 和 `queryGranularity`。

`granularitySpec` 示例：

```
"granularitySpec": {
  "segmentGranularity": "day",
  "queryGranularity": "none",
  "intervals": [
    "2013-08-31/2013-09-01"
  ],
  "rollup": true
}
```

`granularitySpec` 可以包含以下组成部分：

| 字段 | 描述 | 默认值 |
|-------|-------------|---------|
| type |`uniform`| `uniform` |
| segmentGranularity | 该数据源的[时间分块](../design/storage.md)粒度。每个时间块可以创建多个段。例如，设为 `day` 时，同一天的事件会落入同一个时间块，并可根据其他配置和输入大小进一步划分为多个段。这里可以使用任意[粒度](../querying/granularities.md)。注意，同一时间块中的所有段应具有相同的段粒度。<br /><br />避免使用 `WEEK` 粒度对数据分区，因为周与月和年无法整齐对齐，之后很难改为按更粗的粒度分区。请改用 `DAY` 或 `MONTH` 等其他分区选项，它们更加灵活。| `day` |
| queryGranularity | 每个段内时间戳存储的精度。它必须等于或细于 `segmentGranularity`。这是你能查询并仍得到合理结果的最细粒度，不过你仍然可以按比它更粗的任意粒度进行查询。例如，取值 `minute` 表示记录以分钟粒度存储，可以按分钟的任意倍数（包括每分钟、每 5 分钟、每小时等）合理地查询。<br /><br />这里可以使用任意[粒度](../querying/granularities.md)。使用 `none` 可按原样存储时间戳，不做任何截断。注意，即使 `queryGranularity` 设为 `none`，只要设置了 `rollup`，就会应用 rollup。 | `none` |
| rollup | 是否使用摄取时 [rollup](./rollup.md)。注意，即使 `queryGranularity` 设为 `none`，rollup 仍然有效。时间戳完全相同的数据会被 rollup。 | `true` |
| intervals | 定义段的时间块的时间间隔列表。时间间隔使用 ISO8601 格式指定，例如 `["2021-12-06T21:27:10+00:00/2021-12-07T00:00:00+00:00"]`。如果省略时间部分，时间默认为 "00:00:00"。<br /><br />Druid 会根据 `segmentGranularity` 拆分该列表并对列表值取整。<br /><br />如果为 `null` 或未提供，批量摄取任务通常会根据输入数据中的时间戳来决定输出哪些时间块。<br /><br />如果指定了该值，批量摄取任务可能可以跳过确定分区阶段，从而加快摄取速度。批量摄取任务还可能一次性预先申请所有锁，而不是逐个申请。批量摄取任务会丢弃时间戳不在指定时间间隔内的所有记录。<br /><br />对任何形式的流式摄取都会被忽略。 | `null` |

### `transformSpec` {#transformspec}

`transformSpec` 位于 `dataSchema` → `transformSpec`，负责在摄取时转换和过滤
记录。它是可选的。`transformSpec` 示例：

```
"transformSpec": {
  "transforms": [
    { "type": "expression", "name": "countryUpper", "expression": "upper(country)" }
  ],
  "filter": {
    "type": "selector",
    "dimension": "country",
    "value": "San Serriffe"
  }
}
```

:::info
 从概念上讲，读取输入数据记录之后，Druid 会按特定顺序应用摄取规范的各个组成部分：
 首先是 [`flattenSpec`](data-formats.md#flattenspec)（如果有），然后是 [`timestampSpec`](#timestampspec)，接着是 [`transformSpec`](#transformspec)，
 最后是 [`dimensionsSpec`](#dimensionsspec) 和 [`metricsSpec`](#metricsspec)。编写摄取规范时
 请牢记这一点。
:::

#### 转换 {#transforms}

`transforms` 列表用于指定一组在输入数据之上求值的表达式。每个转换都有一个
“name”，可以在 `dimensionsSpec`、`metricsSpec` 等中引用。

如果某个转换与输入行中的某个字段同名，它会遮蔽（shadow）原字段。遮蔽字段的转换
仍然可以引用被它遮蔽的字段。这可以用来“就地”转换字段。

转换确实存在一些限制。它们只能引用实际输入行中存在的字段，尤其是，
不能引用其他转换。而且它们不能删除字段，只能添加字段。不过，可以用一个全为 null 的字段
遮蔽某个字段，效果类似于删除该字段。

Druid 目前内置了一种转换，即表达式转换（expression transform）。其语法如下：

```
{
  "type": "expression",
  "name": "<output name>",
  "expression": "<expr>"
}
```

`expression` 是一个 [Druid 查询表达式](../querying/math-expr.md)。

:::info
 从概念上讲，读取输入数据记录之后，Druid 会按特定顺序应用摄取规范的各个组成部分：
 首先是 [`flattenSpec`](data-formats.md#flattenspec)（如果有），然后是 [`timestampSpec`](#timestampspec)，接着是 [`transformSpec`](#transformspec)，
 最后是 [`dimensionsSpec`](#dimensionsspec) 和 [`metricsSpec`](#metricsspec)。编写摄取规范时
 请牢记这一点。
:::

#### 过滤器 {#filter}

`filter` 在摄取过程中有条件地过滤输入行。只有通过过滤器的行才会被
摄取。可以使用 Druid 的任意标准[查询过滤器](../querying/filters.md)。注意，在
`transformSpec` 中，`transforms` 会先于 `filter` 应用，因此过滤器可以引用转换。

### 投影 {#projections}

投影（projection）是 Druid 在摄取或压缩时，针对段的部分维度和指标计算出的聚合。它们存储在段内。这些预聚合数据减少了查询引擎在执行查询时需要处理的行数，从而可以加快与投影形态相匹配的查询。

为新数据源定义投影时，请在摄取时的 `projectionsSpec` 块中定义。要为已有数据源添加投影，请参阅[事后创建投影](../querying/projections.md#manually-add-a-projection)。

:::info
你定义的投影会成为数据源的一个维度。要从数据源中移除某个投影，需要在去掉该投影后重新摄取数据。或者，你也可以使用查询上下文参数，让特定查询不使用投影。
:::

```json
"projectionsSpec": {
  "projections": [
    {
      "name": "daily_channel_summary",
      "dimensions": [
        "channel"
        ],
      "granularity": "DAY",
      "metrics": [
        { 
          "type": "longSum", 
          "name": "total_added", 
          "fieldName": "added" 
          },
        { "type": "longSum", 
        "name": "total_deleted", 
        "fieldName": "deleted" 
        },
        { "type": "longSum", 
        "name": "total_delta", 
        "fieldName": "delta" 
        },
        { 
          "type": "cardinality", 
          "name": "distinct_users", 
          "fieldName": "user" 
          }
      ]
    }
  ]
}
```

## `ioConfig` {#ioconfig}

`ioConfig` 决定如何从源系统读取数据，源系统可以是 Apache Kafka&circledR;、Amazon S3、挂载的
文件系统或其他任何受支持的源系统。`inputFormat` 属性适用于所有
[摄取方式](./index.md#ingestion-methods)。
`ioConfig` 的其余部分则因摄取方式而异。
读取 JSON 数据的 `ioConfig` 示例：

```json
"ioConfig": {
    "type": "<ingestion-method-specific type code>",
    "inputFormat": {
      "type": "json"
    },
    ...
}
```

详情请参阅各[摄取方式](./index.md#ingestion-methods)的文档。

## `tuningConfig` {#tuningconfig}

调优属性在 `tuningConfig` 对象中指定，该对象位于摄取规范的顶层。
有些属性适用于所有[摄取方式](./index.md#ingestion-methods)，但大多数属性是各摄取方式特有的。

下表列出了各摄取方式共用的通用调优属性：

|字段|描述|默认值|
|-----|-----------|-------|
|type|每种摄取方式都有自己的调优类型代码。你必须指定与所用摄取方式相匹配的类型代码。常见选项有 `index`、`kafka` 和 `kinesis`。||
|maxRowsInMemory|持久化到磁盘之前在内存中存储的最大记录数。注意，这是 rollup 之后的行数，因此可能不等于输入记录数。当达到 `maxRowsInMemory` 或 `maxBytesInMemory`（以先达到者为准）时，已摄取的记录会被持久化到磁盘。|`1000000`|
|maxBytesInMemory|持久化之前在 JVM 堆中存储的记录的最大总字节数。该值基于对内存使用量的粗略估算。当达到 `maxRowsInMemory` 或 `maxBytesInMemory`（以先达到者为准）时，已摄取的记录会被持久化到磁盘。`maxBytesInMemory` 还包括中间持久化所创建的产物占用的堆内存。这意味着每次持久化之后，距下一次持久化可用的 `maxBytesInMemory` 额度会减少。如果所有中间持久化产物的字节总和超过 `maxBytesInMemory`，任务就会失败。<br /><br />将 `maxBytesInMemory` 设为 -1 会禁用此检查，即 Druid 完全依赖 `maxRowsInMemory` 来控制内存使用。设为 0 表示使用默认值（JVM 堆大小的六分之一）。<br /><br />注意，内存使用量的估算有意偏高，使用复杂的摄取时聚合器（包括 sketch）时可能会特别高。如果这导致索引任务过于频繁地持久化到磁盘，你可以将 `maxBytesInMemory` 设为 -1，改为依赖 `maxRowsInMemory`。|JVM 最大堆大小的六分之一|
|skipBytesInMemoryOverheadCheck|maxBytesInMemory 的计算会考虑摄取过程中以及每次中间持久化时创建的开销对象。将此项设为 true 可以把这些开销对象的字节数排除在 maxBytesInMemory 检查之外。|false|
|indexSpec|定义索引时使用的段存储格式选项。|更多信息请参阅 [`indexSpec`](#indexspec)。|
|indexSpecForIntermediatePersists|定义索引时中间持久化的临时段所使用的段存储格式选项。|更多信息请参阅 [`indexSpec`](#indexspec)。|
|其他属性|每种摄取方式都有自己的额外调优属性列表。完整列表请参阅各方式的文档：[Kafka 索引服务](../ingestion/kafka-ingestion.md#tuning-configuration)、[Kinesis 索引服务](../ingestion/kinesis-ingestion.md#tuning-configuration)和[原生批量](native-batch.md#tuningconfig)。||

下面的示例展示了一个把所有通用属性都设为默认值的 `tuningConfig` 对象：

```plaintext
"tuningConfig": {
  "type": "<ingestion-method-specific type code>",
  "maxRowsInMemory": 1000000,
  "maxBytesInMemory": <one-sixth of JVM memory>,
  "indexSpec": {
    "bitmap": { "type": "roaring" },
    "dimensionCompression": "lz4",
    "metricCompression": "lz4",
    "longEncoding": "longs"
  },
  <other ingestion-method-specific properties>
}
```

### `indexSpec` {#indexspec}

`indexSpec` 对象可以包含以下属性。
关于如何在查询上下文中定义 `indexSpec`，请参阅[基于 SQL 的摄取参考](../multi-stage-query/reference.md#context-parameters)。

|字段|描述|默认值|
|-----|-----------|-------|
|bitmap|bitmap 索引的压缩格式。应为一个 JSON 对象，其中 `type` 设为 `roaring` 或 `concise`。|`{"type": "roaring"}`|
|dimensionCompression|维度列的压缩格式。取值为 `lz4`、`lzf`、`zstd` 或 `uncompressed` 之一。|`lz4`|
|stringDictionaryEncoding|STRING 列和 [COMPLEX&lt;json&gt;](../querying/nested-columns.md) 列所用字符串值字典的编码格式。要启用前缀编码（front coding），请将 `stringDictionaryEncoding.type` 设为 `frontCoded`。你还可以选择指定 `bucketSize` 和 `formatVersion` 属性。更多信息请参阅[前缀编码](#front-coding)。|`{"type":"utf8"}`|
|metricCompression|基本类型指标列的压缩格式。可选值为 `lz4`、`lzf`、`zstd`、`uncompressed` 或 `none`（比 `uncompressed` 更高效，但旧版本 Druid 不支持）。|`lz4`|
|longEncoding|long 类型列的编码格式。无论是维度还是指标都适用。可选值为 `auto` 或 `longs`。`auto` 会根据列的基数使用偏移量或查找表对值进行编码，并以可变长度存储。`longs` 按原样存储值，每个值占 8 字节。|`longs`|
|complexMetricCompression|复杂类型指标列的压缩格式。可选值为 `lz4`、`lzf`、`zstd`、`uncompressed`。`uncompressed` 以外的选项与 31 之前的 Druid 版本不兼容，并且只适用于没有专门列格式的复杂指标。|`uncompressed`|
|jsonCompression|嵌套列原始数据使用的压缩格式。可选值为 `lz4`、`lzf`、`zstd` 或 `uncompressed`。|`lz4`|

#### 前缀编码 {#front-coding}

Druid 使用字典编码存储 STRING 列以获得更好的压缩效果：每个字符串值都会加入一个按字典序排序的字典，实际的列只存储指向字典条目的指针。
前缀编码（front coding）是一种可选的增量编码策略，可以在对性能影响极小的情况下，进一步压缩 Druid 中的 STRING 列和 [COMPLEX&lt;json&gt;](../querying/nested-columns.md) 列。
前缀编码的字典通过优化具有共同前缀的值来避免存储重复数据，从而减少存储空间并提升性能。
例如，如果你在跟踪网站访问，大多数 URL 都以 `https://domain.xyz/` 开头，前缀编码能够利用这种模式，在存储此类数据集时实现更优的压缩。

所有类型的摄取都可以使用前缀编码。

##### 启用前缀编码 {#enable-front-coding}

在为集群启用前缀编码之前，请先阅读[前缀编码字典迁移指南](../release-info/migr-front-coded-dict.md)。
其中包含与 25.0.0 之前的 Druid 版本兼容性相关的重要信息。

要启用前缀编码，请在摄取规范的 `tuningConfig` 对象中将 `indexSpec.stringDictionaryEncoding.type` 设为 `frontCoded`。

你可以指定以下可选属性：

* `bucketSize`：执行增量编码时每个 bucket 中放入的值的数量。设置此属性后，索引任务会使用指定 bucket 大小的压缩字典来写段。可以设为小于或等于 128 的任意 2 的幂。`bucketSize` 默认为 4。
* `formatVersion`：指定使用哪个前缀编码版本。可选值为 0 和 1（Druid 26.0.0 及更高版本支持）。`formatVersion` 默认为 1。

例如：

```
"tuningConfig": {
  "indexSpec": {
    "stringDictionaryEncoding": {
      "type":"frontCoded",
      "bucketSize": 4,
      "formatVersion": 1
    }
  }
}
```
