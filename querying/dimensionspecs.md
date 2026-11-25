---
title: "查询维度"
sidebar_label: "维度"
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

# 查询维度

:::info
 Apache&circledR; Druid 支持两种查询语言：[Druid SQL](sql.md) 和[原生查询](querying.md)。
 本文介绍的是原生查询
 语言。有关 SQL 中可用函数的信息，请参阅
 [SQL 文档](sql-scalar.md)。
:::

在查询中，可以使用以下 JSON 字段对维度值进行操作。

## DimensionSpec {#dimensionspec}

`DimensionSpec` 定义了在聚合之前如何转换维度值。

### 默认 DimensionSpec {#default-dimensionspec}

按原样返回维度值，并可选择对维度进行重命名。

```json
{
  "type" : "default",
  "dimension" : <dimension>,
  "outputName": <output_name>,
  "outputType": <"STRING"|"LONG"|"FLOAT">
}
```

在数值列上指定 `DimensionSpec` 时，应在 `outputType` 字段中填写该列的类型。如果未指定，`outputType` 默认为 STRING。

更多详情请参阅[输出类型](#output-types)。

### 提取 DimensionSpec {#extraction-dimensionspec}

返回使用给定[提取函数](#extraction-functions)转换后的维度值。

```json
{
  "type" : "extraction",
  "dimension" : <dimension>,
  "outputName" :  <output_name>,
  "outputType": <"STRING"|"LONG"|"FLOAT">,
  "extractionFn" : <extraction_function>
}
```

可以在 `ExtractionDimensionSpec` 中指定 `outputType`，以便在合并之前对结果进行类型转换。如果未指定，`outputType` 默认为 STRING。

更多详情请参阅[输出类型](#output-types)一节。

### 过滤型 DimensionSpec {#filtered-dimensionspecs}

过滤型 `DimensionSpec` 仅对多值维度有用。假设 Apache&circledR; Druid 中有一行数据，其多值维度的值为 ["v1", "v2", "v3"]，而你发送了一个按该维度分组的 groupBy/topN 查询，并使用[查询过滤器](filters.md)过滤值 "v1"。在响应中，你会得到 3 行，分别包含 "v1"、"v2" 和 "v3"。在某些使用场景下，这种行为可能不太直观。

出现这种情况，是因为 Druid 在内部对 bitmap 使用“查询过滤器”来匹配需要纳入查询结果处理的行。对于多值维度，“查询过滤器”的行为类似于包含检查，因此会匹配维度值为 ["v1", "v2", "v3"] 的行。 

更多详情请参阅[段](../design/segments.md)中“多值列”一节。

随后，groupBy/topN 处理管道会将所有多值维度“展开”，分别为 "v1"、"v2" 和 "v3" 各生成一行，共 3 行。

“查询过滤器”可以高效地选择要处理的行；除此之外，还可以使用过滤型 dimension spec 在多值维度的值中筛选特定的值。这类 dimension spec 接受一个委托 `DimensionSpec` 和一个过滤条件。在“展开”后的行中，只有符合给定过滤条件的行才会返回到查询结果中。

以下过滤型 dimension spec 根据 `isWhitelist` 属性的值来定义需要包含或排除的值。

```json
{ "type" : "listFiltered", "delegate" : <dimensionSpec>, "values": <array of strings>, "isWhitelist": <optional attribute for true/false, default is true> }
```

以下过滤型 dimension spec 只保留与正则表达式匹配的值。对于包含和排除的使用场景，应使用 `listFiltered` 函数，因为它的速度更快。

```json
{ "type" : "regexFiltered", "delegate" : <dimensionSpec>, "pattern": <java regex pattern> }
```

以下过滤型 dimension spec 只保留以指定前缀开头的值。

```json
{ "type" : "prefixFiltered", "delegate" : <dimensionSpec>, "prefix": <prefix string> }
```

更多详情和示例，请参阅[多值维度](multi-value-dimensions.md)。

### Lookup DimensionSpec {#lookup-dimensionspecs}

可以使用 lookup dimension spec 直接将 lookup 实现定义为 dimension spec。
lookup 实现通常分为两种。
第一种在查询时传入，例如 `map` 实现。

```json
{
  "type":"lookup",
  "dimension":"dimensionName",
  "outputName":"dimensionOutputName",
  "replaceMissingValueWith":"missing_value",
  "retainMissingValue":false,
  "lookup":{"type": "map", "map":{"key":"value"}, "isOneToOne":false}
}
```

可以在查询时指定 `retainMissingValue` 和 `replaceMissingValueWith` 属性，用于提示如何处理缺失值。将 `replaceMissingValueWith` 设置为 `""` 与将其设置为 `null` 或省略该属性的效果相同。
将 `retainMissingValue` 设置为 true 时，如果在 lookup 中找不到维度的原始值，则使用该原始值。
默认值为 `replaceMissingValueWith = null` 和 `retainMissingValue = false`，即缺失值按缺失处理。

不允许在设置 `retainMissingValue = true` 的同时指定 `replaceMissingValueWith`。

可以提供 `optimize` 属性，以允许对基于 lookup 的提取过滤器进行优化（默认 `optimize = true`）。

第二种由于规模过大而无法在查询时传入，它基于已通过配置文件和/或 Coordinator 注册的外部 lookup 表或资源。

```json
{
  "type":"lookup",
  "dimension":"dimensionName",
  "outputName":"dimensionOutputName",
  "name":"lookupName"
}
```

## 输出类型 {#output-types}

dimension spec 提供了一个选项，用于指定列值的输出类型。这是必要的，因为同名的列在不同的段中可能具有不同的值类型；结果会在合并之前转换为 `outputType` 所指定的类型。

请注意，目前并非所有 DimensionSpec 的使用场景都支持 `outputType`，下表列出了支持该选项的使用场景：

|查询类型|是否支持|
|--------|---------|
|GroupBy (v1)|否|
|GroupBy (v2)|是|
|TopN|是|
|Search|否|
|Select|否|
|Cardinality Aggregator|否|

## 提取函数 {#extraction-functions}

提取函数定义了应用于每个维度值的转换。

转换既可以应用于常规（字符串）维度，也
可以应用于特殊的 `__time` 维度，该维度表示根据查询的[聚合粒度](../querying/granularities.md)
得到的当前时间分桶。

**注意**：对于接受字符串值的函数（例如正则表达式），
`__time` 维度值会先被格式化为 [ISO-8601 格式](https://en.wikipedia.org/wiki/ISO_8601)，
然后再传递给提取函数。

### 正则表达式提取函数 {#regular-expression-extraction-function}

返回给定正则表达式的第一个匹配分组。
如果没有匹配，则按原样返回维度值。

```json
{
  "type" : "regex",
  "expr" : <regular_expression>,
  "index" : <group to extract, default 1>
  "replaceMissingValue" : true,
  "replaceMissingValueWith" : "foobar"
}
```

例如，使用 `"expr" : "(\\w\\w\\w).*"` 会将
`'Monday'`、`'Tuesday'`、`'Wednesday'` 转换为 `'Mon'`、`'Tue'`、`'Wed'`。

如果设置了 "index"，它将控制提取匹配结果中的哪个分组。index 为 0 时提取与
整个模式匹配的字符串。

如果 `replaceMissingValue` 属性为 true，提取函数会将与正则表达式不匹配的维度值转换为用户指定的字符串。默认值为 `false`。

当 `replaceMissingValue` 为 true 时，`replaceMissingValueWith` 属性用于设置替换不匹配维度值的字符串。如果未指定 `replaceMissingValueWith`，不匹配的维度值将被替换为 null。

例如，如果上面示例 JSON 中的 `expr` 为 `"(a\w+)"`（一个匹配以字母 `a` 开头的单词的正则表达式），提取函数会将 `banana` 这样的维度值转换为 `foobar`。


### 部分提取函数 {#partial-extraction-function}

如果正则表达式匹配，则原样返回维度值，否则返回 null。

```json
{ "type" : "partial", "expr" : <regular_expression> }
```

### 搜索查询提取函数 {#search-query-extraction-function}

如果给定的 [`SearchQuerySpec`](../querying/searchquery.md#searchqueryspec) 匹配，
则原样返回维度值，否则返回 null。

```json
{ "type" : "searchQuery", "query" : <search_query_spec> }
```

### 子字符串提取函数 {#substring-extraction-function}

返回维度值从给定索引开始、指定长度的子字符串。索引
和长度均以字符串按 UTF-16 编码时所含的 Unicode 代码单元数来计量。
请注意，某些 Unicode 字符可能由两个代码单元表示。这与 Java String
类的 "substring" 方法行为相同。

如果指定的长度超过维度值的长度，将返回从索引开始的剩余字符串。
如果索引大于维度值的长度，则返回 null。

```json
{ "type" : "substring", "index" : 1, "length" : 4 }
```

可以省略长度，此时 substring 返回维度值从索引开始的剩余部分；
如果索引大于维度值的长度，则返回 null。

```json
{ "type" : "substring", "index" : 3 }
```

### Strlen 提取函数 {#strlen-extraction-function}

返回维度值的长度，以字符串按 UTF-16 编码时所含的 Unicode 代码单元数来计量。
请注意，某些 Unicode 字符可能由两个代码单元表示。这与 Java String 类的 "length" 方法
行为相同。

null 字符串的长度视为 0。

```json
{ "type" : "strlen" }
```

### 时间格式提取函数 {#time-format-extraction-function}

返回按照给定的格式字符串、时区和区域设置格式化后的维度值。

对于 `__time` 维度值，会对按
[聚合粒度](../querying/granularities.md)分桶后的时间值进行格式化。

对于常规维度，假定字符串采用
[ISO-8601 日期时间格式](https://en.wikipedia.org/wiki/ISO_8601)。

* `format`：结果维度值的日期时间格式，采用 [Joda Time DateTimeFormat](http://www.joda.org/joda-time/apidocs/org/joda/time/format/DateTimeFormat.html) 格式；设置为 null 则使用默认的 ISO8601 格式。
* `locale`：要使用的区域设置（语言和国家/地区），以 [IETF BCP 47 语言标签](https://www.oracle.com/java/technologies/javase/jdk17-suported-locales.html#util-text)形式给出，例如 `en-US`、`en-GB`、`fr-FR`、`fr-CA` 等。
* `timeZone`：要使用的时区，采用 [IANA tz 数据库格式](http://en.wikipedia.org/wiki/List_of_tz_database_time_zones)，例如 `Europe/Berlin`（可以与聚合时区不同）
* `granularity`：格式化之前要应用的[粒度](granularities.md)；省略则不应用任何粒度。
* `asMillis`：布尔值，设置为 true 时将输入字符串视为毫秒数而不是 ISO8601 字符串。此外，如果 `format` 为 null 或未指定，输出也将是毫秒数而不是 ISO8601 格式。

```json
{ "type" : "timeFormat",
  "format" : <output_format> (optional),
  "timeZone" : <time_zone> (optional, default UTC),
  "locale" : <locale> (optional, default current locale),
  "granularity" : <granularity> (optional, default none) },
  "asMillis" : <true or false> (optional) }
```

例如，以下 dimension spec 以法语返回蒙特利尔当地的星期几：

```json
{
  "type" : "extraction",
  "dimension" : "__time",
  "outputName" :  "dayOfWeek",
  "extractionFn" : {
    "type" : "timeFormat",
    "format" : "EEEE",
    "timeZone" : "America/Montreal",
    "locale" : "fr"
  }
}
```

### 时间解析提取函数 {#time-parsing-extraction-function}

使用给定的输入格式将维度值解析为时间戳，
并以给定的输出格式返回格式化后的结果。

注意，如果处理的是 `__time` 维度，应考虑改用
[时间格式提取函数](#time-format-extraction-function)，
它直接作用于时间值，而不是字符串值。

如果 "joda" 为 true，时间格式参见 [Joda DateTimeFormat 文档](http://www.joda.org/joda-time/apidocs/org/joda/time/format/DateTimeFormat.html)。
如果 "joda" 为 false（或未指定），时间格式参见 [SimpleDateFormat 文档](http://icu-project.org/apiref/icu4j/com/ibm/icu/text/SimpleDateFormat.html)。
一般来说，建议将 "joda" 设置为 true，因为 Joda 格式字符串在 Druid API 中更为常见，而且 Joda 在处理某些边界情况（例如日历年开始和结束前后的周和周年）时
更符合 ISO8601 标准。

如果某个值无法使用提供的 timeFormat 解析，则按原样返回。

```json
{ "type" : "time",
  "timeFormat" : <input_format>,
  "resultFormat" : <output_format>,
  "joda" : <true, false> }
```


### JavaScript 提取函数 {#javascript-extraction-function}

返回经给定 JavaScript 函数转换后的维度值。

对于常规维度，输入值以字符串形式传入。

对于 `__time` 维度，输入值以数字形式传入，
表示自 1970 年 1 月 1 日 UTC 起经过的毫秒数。

常规维度的示例

```json
{
  "type" : "javascript",
  "function" : "function(str) { return str.substr(0, 3); }"
}
```

```json
{
  "type" : "javascript",
  "function" : "function(str) { return str + '!!!'; }",
  "injective" : true
}
```

`injective` 属性用于指定该 JavaScript 函数是否保持唯一性。默认值为 `false`，表示不保持唯一性

`__time` 维度的示例：

```json
{
  "type" : "javascript",
  "function" : "function(t) { return 'Second ' + Math.floor((t % 60000) / 1000); }"
}
```

:::info
 基于 JavaScript 的功能默认处于禁用状态。有关使用 Druid JavaScript 功能的指南（包括如何启用该功能），请参阅 Druid [JavaScript 编程指南](../development/javascript.md)。
:::

### 已注册 lookup 提取函数 {#registered-lookup-extraction-function}

lookup 是 Druid 中的一个概念，用于（可选地）将维度值替换为新值。
有关使用 lookup 的更多文档，请参阅 [lookup](../querying/lookups.md)。
"registeredLookup" 提取函数可以引用已在集群级配置中注册的
lookup。

示例：

```json
{
  "type":"registeredLookup",
  "lookup":"some_lookup_name",
  "retainMissingValue":true
}
```

可以在查询时指定 `retainMissingValue` 和 `replaceMissingValueWith` 属性，用于提示如何处理
缺失值。将 `replaceMissingValueWith` 设置为 `""` 与将其设置为 `null` 或省略该
属性的效果相同。将 `retainMissingValue` 设置为 true 时，如果在 lookup 中找不到维度的原始值，则使用该原始值。
默认值为 `replaceMissingValueWith = null` 和 `retainMissingValue = false`，即缺失值
按缺失处理。

不允许在设置 `retainMissingValue = true` 的同时指定 `replaceMissingValueWith`。

`injective` 属性可以覆盖 lookup 自身关于是否为
[单射](lookups.md#injective-lookups)的设定。如果未指定，Druid 将使用集群级注册的 lookup
配置。

可以提供 `optimize` 属性，以允许对基于 lookup 的提取过滤器进行优化（默认 `optimize = true`）。
优化层运行在 Broker 上，会将提取过滤器重写为由 selector 过滤器组成的子句。
例如，以下过滤器

```json
{
    "filter": {
        "type": "selector",
        "dimension": "product",
        "value": "bar_1",
        "extractionFn": {
            "type": "registeredLookup",
            "optimize": true,
            "lookup": "some_lookup_name"
        }
    }
}
```

假设某个 lookup 将 "product_1" 和 "product_3" 都映射为值
"bar_1"，则上述过滤器会被重写为以下更简单的查询：

```json
{
   "filter":{
      "type":"or",
      "fields":[
         {
            "filter":{
               "type":"selector",
               "dimension":"product",
               "value":"product_1"
            }
         },
         {
            "filter":{
               "type":"selector",
               "dimension":"product",
               "value":"product_3"
            }
         }
      ]
   }
}
```

在 lookup 文件中将空字符串指定为键，可以将 null 维度值映射到特定的值。
这样就能区分 null 维度与 lookup 结果为 null 的情况。
例如，指定 `{"":"bar","bat":"baz"}`，维度值为 `[null, "foo", "bat"]`，并将缺失值替换为 `"oof"`，得到的结果为 `["bar", "oof", "baz"]`。
如果省略空字符串键，则会改用缺失值替换。例如，指定 `{"bat":"baz"}`，维度值为 `[null, "foo", "bat"]`，并将缺失值替换为 `"oof"`，得到的结果为 `["oof", "oof", "baz"]`。

### 内联 lookup 提取函数 {#inline-lookup-extraction-function}

lookup 是 Druid 中的一个概念，用于（可选地）将维度值替换为新值。
有关使用 lookup 的更多文档，请参阅 [lookup](../querying/lookups.md)。
"lookup" 提取函数可以指定一个内联的 lookup 映射，而无需在集群级配置中
注册。

示例：

```json
{
  "type":"lookup",
  "lookup":{
    "type":"map",
    "map":{"foo":"bar", "baz":"bat"}
  },
  "retainMissingValue":true,
  "injective":true
}
```

```json
{
  "type":"lookup",
  "lookup":{
    "type":"map",
    "map":{"foo":"bar", "baz":"bat"}
  },
  "retainMissingValue":false,
  "injective":false,
  "replaceMissingValueWith":"MISSING"
}
```

内联 lookup 的类型应为 `map`。

`retainMissingValue`、`replaceMissingValueWith`、`injective` 和 `optimize` 属性的行为与
[已注册 lookup 提取函数](#registered-lookup-extraction-function)类似。

### 级联提取函数 {#cascade-extraction-function}

提供提取函数的链式执行。

`extractionFns` 属性包含一个由任意提取函数组成的数组，这些函数按数组下标顺序执行。

以下示例将[正则表达式提取函数](#regular-expression-extraction-function)、[JavaScript 提取函数](#javascript-extraction-function)和[子字符串提取函数](#substring-extraction-function)串联起来。

```json
{
  "type" : "cascade",
  "extractionFns": [
    {
      "type" : "regex",
      "expr" : "/([^/]+)/",
      "replaceMissingValue": false,
      "replaceMissingValueWith": null
    },
    {
      "type" : "javascript",
      "function" : "function(str) { return \"the \".concat(str) }"
    },
    {
      "type" : "substring",
      "index" : 0, "length" : 7
    }
  ]
}
```

它会按所列顺序，使用指定的提取函数依次转换维度值。
例如，`'/druid/prod/historical'` 会被转换为 `'the dru'`：首先由正则表达式提取函数将其转换为 `'druid'`，然后由 JavaScript 提取函数将其转换为 `'the druid'`，最后由子字符串提取函数将其转换为 `'the dru'`。

### 字符串格式提取函数 {#string-format-extraction-function}

返回按照给定格式字符串格式化后的维度值。

```json
{ "type" : "stringFormat", "format" : <sprintf_expression>, "nullHandling" : <optional attribute for handling null value> }
```

例如，如果要在实际维度值的前后分别拼接 "[" 和 "]"，需要将格式字符串指定为 "[%s]"。"nullHandling" 可以是 `nullString`、`emptyString` 或 `returnNull` 之一。使用 "[%s]" 格式时，这三种配置的结果分别为 `[null]`、`[]`、`null`。默认值为 `nullString`。

### 大写和小写提取函数 {#upper-and-lower-extraction-functions}

将维度值全部转换为大写或小写后返回。
用户可以选择指定执行大小写转换时所使用的语言

```json
{
  "type" : "upper",
  "locale":"fr"
}
```

也可以不设置 "locale"（此时使用当前 Java 虚拟机实例默认区域设置的当前值）。

```json
{
  "type" : "lower"
}
```

### 分桶提取函数 {#bucket-extraction-function}

分桶提取函数用于对数值进行分桶：将给定大小的每个区间内的数值转换为同一个基准值。非数值会被转换为 null。

* `size`：桶的大小（可选，默认为 1）
* `offset`：桶的偏移量（可选，默认为 0）

以下提取函数从 2 开始创建大小为 5 的桶。在这种情况下，区间 [2, 7) 内的值会被转换为 2，区间 [7, 12) 内的值会被转换为 7，以此类推。

```json
{
  "type" : "bucket",
  "size" : 5,
  "offset" : 2
}
```
