---
title: "查询过滤器"
sidebar_label: "过滤器"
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

# 查询过滤器

过滤器是一个 JSON 对象，用于指定哪些数据行应参与查询的计算，本质上相当于 SQL 中的 WHERE 子句。
过滤器通常作用于维度，但也可以作用于聚合后的指标，例如参见[过滤聚合器](./aggregations.md#filtered-aggregator)和 [Having 过滤器](./having.md)。

默认情况下，Druid 在过滤时使用与 SQL 兼容的三值逻辑。详情请参阅[布尔逻辑](./sql-data-types.md#boolean-logic)。

:::info
 Apache&circledR; Druid 支持两种查询语言：[Druid SQL](sql.md) 和[原生查询](querying.md)。
 本文介绍的是原生查询
 语言。有关 SQL 中可用聚合器的信息，请参阅
 [SQL 文档](sql-scalar.md)。
:::

本文介绍 Apache&circledR; Druid 支持的各种过滤器类型。

## Selector 过滤器 {#selector-filter}

最简单的过滤器是 selector 过滤器。selector 过滤器将指定维度与指定值进行匹配。selector 过滤器可以作为基础过滤器，组合成更复杂的布尔过滤表达式。

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `selector`。| 是 |
| `dimension` | 要过滤的输入列或虚拟列的名称。 | 是 |
| `value` | 要匹配的字符串值。 | 否。如果未指定，过滤器将匹配 NULL 值。 |
| `extractionFn` | 在匹配值之前应用于 `dimension` 的[提取函数](./dimensionspecs.md#extraction-functions)。详情请参阅[使用提取函数进行过滤](#filtering-with-extraction-functions)。 | 否 |

selector 过滤器只能匹配 `STRING`（单值和多值）、`LONG`、`FLOAT`、`DOUBLE` 类型。如需匹配 `ARRAY` 或 `COMPLEX` 类型，请使用较新的 null 过滤器和 equality 过滤器。

当 selector 过滤器匹配数值类型的输入时，字符串 `value` 会尽可能被强制转换为数值。

**示例**：等价于 `WHERE someColumn = 'hello'`

``` json
{ "type": "selector", "dimension": "someColumn", "value": "hello" }
```

**示例**：等价于 `WHERE someColumn IS NULL`

``` json
{ "type": "selector", "dimension": "someColumn", "value": null }
```

## Equality 过滤器 {#equality-filter}

equality 过滤器用于替代 selector 过滤器，能够匹配任意类型的列。equality 过滤器在设计上比 selector 过滤器更符合 SQL 的行为，因此无法匹配 null 值。要匹配 null 值，请使用 null 过滤器。

除非在 [SQL 查询上下文](./sql-query-context.md)中将 `sqlUseBoundAndSelectors` 设置为 true，否则 Druid 的 SQL 规划器默认使用 equality 过滤器而不是 selector 过滤器。

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `equals`。| 是 |
| `column` | 要过滤的输入列或虚拟列的名称。 | 是 |
| `matchValueType` | 指定要匹配的值的类型的字符串，例如 `STRING`、`LONG`、`DOUBLE`、`FLOAT`、`ARRAY<STRING>`、`ARRAY<LONG>` 或任何其他 Druid 类型。`matchValueType` 决定 Druid 如何解释 `matchValue`，以便将其转换为所匹配 `column` 的类型。 | 是 |
| `matchValue` | 要匹配的值，不能为 null。 | 是 |

**示例**：等价于 `WHERE someColumn = 'hello'`

```json
{ "type": "equals", "column": "someColumn", "matchValueType": "STRING", "matchValue": "hello" }
```

**示例**：等价于 `WHERE someNumericColumn = 1.23`

```json
{ "type": "equals", "column": "someNumericColumn", "matchValueType": "DOUBLE", "matchValue": 1.23 }
```

**示例**：等价于 `WHERE someArrayColumn = ARRAY[1, 2, 3]`

```json
{ "type": "equals", "column": "someArrayColumn", "matchValueType": "ARRAY<LONG>", "matchValue": [1, 2, 3] }
```

## Null 过滤器 {#null-filter}

null 过滤器可以部分替代 selector 过滤器，专门用于匹配 NULL 值。

除非在 [SQL 查询上下文](./sql-query-context.md)中将 `sqlUseBoundAndSelectors` 设置为 true，否则 Druid 的 SQL 规划器默认使用 null 过滤器而不是 selector 过滤器。

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `null`。| 是 |
| `column` | 要过滤的输入列或虚拟列的名称。 | 是 |

**示例**：等价于 `WHERE someColumn IS NULL`

```json
{ "type": "null", "column": "someColumn" }
```

## 列比较过滤器 {#column-comparison-filter}

列比较过滤器与 selector 过滤器类似，不同之处在于它比较的是维度与维度。例如：

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `selector`。| 是 |
| `dimensions` | 要比较的 [`DimensionSpec`](./dimensionspecs.md) 列表。 | 是 |

`dimensions` 是一个 [DimensionSpec](./dimensionspecs.md) 列表，因此可以在需要时应用提取函数。

注意，列比较过滤器在比较之前会将所有值转换为字符串。这样，不同类型的输入列无需类型转换即可进行匹配。

**示例**：等价于 `WHERE someColumn = someLongColumn`

``` json
{
  "type": "columnComparison",
  "dimensions": [
    "someColumn",
    {
      "type" : "default",
      "dimension" : someLongColumn,
      "outputType": "LONG"
    }
  ]
}
```

## 逻辑表达式过滤器 {#logical-expression-filters}

### AND {#and}

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `and`。| 是 |
| `fields` | 过滤器 JSON 对象列表，可以是本页定义的任何其他过滤器，也可以是扩展提供的过滤器。 | 是 |


**示例**：等价于 `WHERE someColumn = 'a' AND otherColumn = 1234 AND anotherColumn IS NULL`

``` json
{
  "type": "and",
  "fields": [
    { "type": "equals", "column": "someColumn", "matchValue": "a", "matchValueType": "STRING" },
    { "type": "equals", "column": "otherColumn", "matchValue": 1234, "matchValueType": "LONG" },
    { "type": "null", "column": "anotherColumn" } 
  ]
}
```

### OR {#or}

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `or`。| 是 |
| `fields` | 过滤器 JSON 对象列表，可以是本页定义的任何其他过滤器，也可以是扩展提供的过滤器。 | 是 |

**示例**：等价于 `WHERE someColumn = 'a' OR otherColumn = 1234 OR anotherColumn IS NULL`

``` json
{
  "type": "or",
  "fields": [
    { "type": "equals", "column": "someColumn", "matchValue": "a", "matchValueType": "STRING" },
    { "type": "equals", "column": "otherColumn", "matchValue": 1234, "matchValueType": "LONG" },
    { "type": "null", "column": "anotherColumn" } 
  ]
}
```

### NOT {#not}

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `not`。| 是 |
| `field` | 过滤器 JSON 对象，可以是本页定义的任何其他过滤器，也可以是扩展提供的过滤器。 | 是 |

**示例**：等价于 `WHERE someColumn IS NOT NULL`

```json
{ "type": "not", "field": { "type": "null", "column": "someColumn" }}
```

## In 过滤器 {#in-filter}
in 过滤器可以将输入行与一组值进行匹配，只要值包含在该集合中即视为匹配。

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `in`。| 是 |
| `dimension` | 要过滤的输入列或虚拟列的名称。 | 是 |
| `values` | 要匹配的字符串值列表。 | 是 |
| `extractionFn` | 在匹配值之前应用于 `dimension` 的[提取函数](./dimensionspecs.md#extraction-functions)。详情请参阅[使用提取函数进行过滤](#filtering-with-extraction-functions)。 | 否 |


如果传给 "in" 过滤器的 `values` 数组为空，它会直接返回空结果。

如果 `values` 数组中包含 `null`，"in" 过滤器会匹配 null 值。这一点与 SQL 的 IN 过滤器不同，后者
不会匹配 NULL 值。

**示例**：等价于 `WHERE `outlaw` IN ('Good', 'Bad', 'Ugly')`

```json
{
    "type": "in",
    "dimension": "outlaw",
    "values": ["Good", "Bad", "Ugly"]
}
```

## Bound 过滤器 {#bound-filter}

bound 过滤器可用于按维度值的范围进行过滤，支持大于、小于、大于等于、小于等于等比较过滤，
以及“between”（同时设置 "lower" 和
"upper" 时）。

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `bound`。 | 是 |
| `dimension` | 要过滤的输入列或虚拟列的名称。 | 是 |
| `lower` | 过滤器的下界字符串匹配值。 | 否 |
| `upper`| 过滤器的上界字符串匹配值。 | 否 |
| `lowerStrict` | 布尔值，表示是否对 `lower` 下界执行严格比较（使用 `>` 而不是 `>=`）。 | 否，默认值：`false` |
| `upperStrict` | 布尔值，表示是否对上界执行严格比较（使用 `<` 而不是 `<=`）。 | 否，默认值：`false`|
| `ordering` | 字符串，指定将值与边界比较时使用的排序顺序。可选值为：`"lexicographic"`、`"alphanumeric"`、`"numeric"`、`"strlen"`、`"version"`。详情请参阅[排序顺序](./sorting-orders.md)。 | 否，默认值：`"lexicographic"`|
| `extractionFn` | 在匹配值之前应用于 `dimension` 的[提取函数](./dimensionspecs.md#extraction-functions)。详情请参阅[使用提取函数进行过滤](#filtering-with-extraction-functions)。 | 否 |

当 bound 过滤器匹配数值类型的输入且使用 `"numeric"` 排序模式时，字符串形式的 `lower` 和 `upper` 边界值会尽可能被强制转换为数值。

bound 过滤器只能匹配 `STRING`（单值和多值）、`LONG`、`FLOAT`、`DOUBLE` 类型。如需匹配 `ARRAY` 或 `COMPLEX` 类型，请使用较新的 range 过滤器。

注意，如果不指定下界，bound 过滤器会匹配 null 值。如果需要与 SQL 兼容的行为，请使用 range 过滤器。

**示例**：等价于 `WHERE 21 <= age <= 31`

```json
{
    "type": "bound",
    "dimension": "age",
    "lower": "21",
    "upper": "31" ,
    "ordering": "numeric"
}
```

**示例**：等价于 `WHERE 'foo' <= name <= 'hoo'`，使用默认的字典序排序

```json
{
    "type": "bound",
    "dimension": "name",
    "lower": "foo",
    "upper": "hoo"
}
```

**示例**：等价于 `WHERE 21 < age < 31`

```json
{
    "type": "bound",
    "dimension": "age",
    "lower": "21",
    "lowerStrict": true,
    "upper": "31" ,
    "upperStrict": true,
    "ordering": "numeric"
}
```

**示例**：等价于 `WHERE age < 31`

```json
{
    "type": "bound",
    "dimension": "age",
    "upper": "31" ,
    "upperStrict": true,
    "ordering": "numeric"
}
```

**示例**：等价于 `WHERE age >= 18`

```json
{
    "type": "bound",
    "dimension": "age",
    "lower": "18" ,
    "ordering": "numeric"
}
```

## Range 过滤器 {#range-filter}

range 过滤器用于替代 bound 过滤器。它可以与任意类型的列进行比较，在设计上比 bound 过滤器更符合 SQL 的行为。即使不指定下界，它也不会匹配 null 值。

除非在 [SQL 查询上下文](./sql-query-context.md)中将 `sqlUseBoundAndSelectors` 设置为 true，否则 Druid 的 SQL 规划器默认使用 range 过滤器而不是 bound 过滤器。

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `range`。| 是 |
| `column` | 要过滤的输入列或虚拟列的名称。 | 是 |
| `matchValueType` | 指定要匹配的边界类型的字符串，例如 `STRING`、`LONG`、`DOUBLE`、`FLOAT`、`ARRAY<STRING>`、`ARRAY<LONG>` 或任何其他 Druid 类型。`matchValueType` 决定 Druid 如何解释 `matchValue`，以便将其转换为所匹配 `column` 的类型，同时也决定了匹配值时使用的比较类型。 | 是 |
| `lower` | 要匹配的下界值。 | 否。`lower` 和 `upper` 中至少有一个不能为 null。 |
| `upper` | 要匹配的上界值。 | 否。`lower` 和 `upper` 中至少有一个不能为 null。 |
| `lowerOpen` | 布尔值，表示在该范围定义的值区间中下界是否为开区间（使用 `>` 而不是 `>=`）。 | 否 |
| `upperOpen` | 布尔值，表示在该范围定义的值区间中上界是否为开区间（使用 `<` 而不是 `<=`）。 | 否 |

**示例**：等价于 `WHERE 21 <= age <= 31`

```json
{
    "type": "range",
    "column": "age",
    "matchValueType": "LONG",
    "lower": 21,
    "upper": 31
}
```

**示例**：等价于 `WHERE 'foo' <= name <= 'hoo'`，使用 STRING 比较

```json
{
    "type": "range",
    "column": "name",
    "matchValueType": "STRING",
    "lower": "foo",
    "upper": "hoo"
}
```

**示例**：等价于 `WHERE 21 < age < 31`

```json
{
    "type": "range",
    "column": "age",
    "matchValueType": "LONG",
    "lower": "21",
    "lowerOpen": true,
    "upper": "31" ,
    "upperOpen": true
}
```

**示例**：等价于 `WHERE age < 31`

```json
{
    "type": "range",
    "column": "age",
    "matchValueType": "LONG",
    "upper": "31" ,
    "upperOpen": true
}
```

**示例**：等价于 `WHERE age >= 18`

```json
{
    "type": "range",
    "column": "age",
    "matchValueType": "LONG",
    "lower": 18
}
```

**示例**：等价于 `WHERE ARRAY['a','b','c'] < arrayColumn < ARRAY['d','e','f']`，使用 ARRAY 比较

```json
{
    "type": "range",
    "column": "name",
    "matchValueType": "ARRAY<STRING>",
    "lower": ["a","b","c"],
    "lowerOpen": true,
    "upper": ["d","e","f"],
    "upperOpen": true
}
```


## Like 过滤器 {#like-filter}

like 过滤器可用于基本的通配符搜索，等价于 SQL 的 LIKE 运算符。支持的特殊字符
有 "%"（匹配任意数量的字符）和 "\_"（匹配任意单个字符）。

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `like`。| 是 |
| `dimension` | 要过滤的输入列或虚拟列的名称。 | 是 |
| `pattern` | 字符串形式的 LIKE 模式，例如 "foo%" 或 "___bar"。| 是 |
| `escape`| 用于转义特殊字符的字符串转义字符。 | 否 |
| `extractionFn` | 在匹配值之前应用于 `dimension` 的[提取函数](./dimensionspecs.md#extraction-functions)。详情请参阅[使用提取函数进行过滤](#filtering-with-extraction-functions)。 | 否 |

like 过滤器支持使用提取函数，详情请参阅[使用提取函数进行过滤](#filtering-with-extraction-functions)。

**示例**：等价于 `WHERE last_name LIKE "D%"`（last_name 以 "D" 开头）

```json
{
    "type": "like",
    "dimension": "last_name",
    "pattern": "D%"
}
```

## 正则表达式过滤器 {#regular-expression-filter}

正则表达式过滤器与 selector 过滤器类似，但使用的是正则表达式。它将指定维度与给定的模式进行匹配。

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `regex`。| 是 |
| `dimension` | 要过滤的输入列或虚拟列的名称。 | 是 |
| `pattern` | 要匹配的字符串模式，可以是任何标准的 [Java 正则表达式](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/regex/Pattern.html)。 | 是 |
| `extractionFn` | 在匹配值之前应用于 `dimension` 的[提取函数](./dimensionspecs.md#extraction-functions)。详情请参阅[使用提取函数进行过滤](#filtering-with-extraction-functions)。 | 否 |

注意，对于简单的前缀匹配，使用 like 过滤器通常比使用 regex 更高效。

**示例**：匹配以 `50.` 开头的值

``` json
{ "type": "regex", "dimension": "someColumn", "pattern": ^50.* }
```

## 数组包含元素过滤器 {#array-contains-element-filter}

`arrayContainsElement` 过滤器用于检查 `ARRAY` 是否包含某个特定元素，但它也可以匹配任意类型的列。匹配标量列时，标量列会被视为单元素数组。

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `arrayContainsElement`。| 是 |
| `column` | 要过滤的输入列或虚拟列的名称。 | 是 |
| `elementMatchValueType` | 指定要匹配的元素值类型的字符串，例如 `STRING`、`LONG`、`DOUBLE`、`FLOAT`、`ARRAY<STRING>`、`ARRAY<LONG>` 或任何其他 Druid 类型。`elementMatchValueType` 决定 Druid 如何解释 `elementMatchValue`，以便将其转换为所匹配 `column` 中元素的类型。 | 是 |
| `elementMatchValue` | 要匹配的数组元素值，可以为 null。 | 是 |

**示例**：等价于 `WHERE ARRAY_CONTAINS(someArrayColumn, 'hello')`

```json
{ "type": "arrayContainsElement", "column": "someArrayColumn", "elementMatchValueType": "STRING", "elementMatchValue": "hello" }
```

**示例**：等价于 `WHERE ARRAY_CONTAINS(someNumericArrayColumn, 1.23)`

```json
{ "type": "arrayContainsElement", "column": "someNumericArrayColumn", "elementMatchValueType": "DOUBLE", "elementMatchValue": 1.23 }
```

**示例**：等价于 `WHERE ARRAY_CONTAINS(someNumericArrayColumn, ARRAY[1, 2, 3])`

```json
{
  "type": "and",
  "fields": [
    { "type": "arrayContainsElement", "column": "someNumericArrayColumn", "elementMatchValueType": "LONG", "elementMatchValue": 1 },
    { "type": "arrayContainsElement", "column": "someNumericArrayColumn", "elementMatchValueType": "LONG", "elementMatchValue": 2 },
    { "type": "arrayContainsElement", "column": "someNumericArrayColumn", "elementMatchValueType": "LONG", "elementMatchValue": 3 }
  ]
}

```

**示例**：等价于 `WHERE ARRAY_OVERLAPS(someNumericArrayColumn, ARRAY[1, 2, 3])`

```json
{
 "type": "or",
 "fields": [
  { "type": "arrayContainsElement", "column": "someNumericArrayColumn", "elementMatchValueType": "LONG", "elementMatchValue": 1 },
  { "type": "arrayContainsElement", "column": "someNumericArrayColumn", "elementMatchValueType": "LONG", "elementMatchValue": 2 },
  { "type": "arrayContainsElement", "column": "someNumericArrayColumn", "elementMatchValueType": "LONG", "elementMatchValue": 3 }
 ]
}
```

## Interval 过滤器 {#interval-filter}

interval 过滤器用于对包含 long 型毫秒值的列进行范围过滤，边界以 ISO 8601 时间间隔的形式指定。它适用于 `__time` 列、long 型指标列，以及值可以解析为 long 型毫秒数的维度。

该过滤器会将 ISO 8601 时间间隔转换为 long 型毫秒的起止范围，再转换为针对这些毫秒范围、使用数值比较的多个 bound 过滤器的 OR 组合。这些 bound 过滤器采用左闭右开的匹配方式（即 start `<=` time `<` end）。

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `interval`。 | 是 |
| `dimension` | 要过滤的输入列或虚拟列的名称。 | 是 |
| `intervals` | 一个 JSON 数组，包含 ISO-8601 时间间隔字符串，定义要过滤的时间范围。 | 是 |
| `extractionFn` | 在匹配值之前应用于 `dimension` 的[提取函数](./dimensionspecs.md#extraction-functions)。详情请参阅[使用提取函数进行过滤](#filtering-with-extraction-functions)。 | 否 |

interval 过滤器支持使用提取函数，详情请参阅[使用提取函数进行过滤](#filtering-with-extraction-functions)。

如果在该过滤器中使用了提取函数，提取函数输出的值应当能够解析为 long 型毫秒数。

下面的示例按 2014 年 10 月 1 日至 7 日以及 2014 年 11 月 15 日至 16 日这两个时间范围进行过滤。

```json
{
    "type" : "interval",
    "dimension" : "__time",
    "intervals" : [
      "2014-10-01T00:00:00.000Z/2014-10-07T00:00:00.000Z",
      "2014-11-15T00:00:00.000Z/2014-11-16T00:00:00.000Z"
    ]
}
```

上面的过滤器等价于下面由 bound 过滤器组成的 OR：

```json
{
    "type": "or",
    "fields": [
      {
        "type": "bound",
        "dimension": "__time",
        "lower": "1412121600000",
        "lowerStrict": false,
        "upper": "1412640000000" ,
        "upperStrict": true,
        "ordering": "numeric"
      },
      {
         "type": "bound",
         "dimension": "__time",
         "lower": "1416009600000",
         "lowerStrict": false,
         "upper": "1416096000000" ,
         "upperStrict": true,
         "ordering": "numeric"
      }
    ]
}
```

## True 过滤器 {#true-filter}

匹配所有值的过滤器。你可以用它临时停用其他过滤器，而无需将其删除。

```json
{ "type" : "true" }
```

## False 过滤器 {#false-filter}

不匹配任何值的过滤器。你可以用它强制让查询不匹配任何值。

```json
{"type": "false" }
```

## Search 过滤器 {#search-filter}

search 过滤器可用于按部分字符串匹配进行过滤。

```json
{
    "filter": {
        "type": "search",
        "dimension": "product",
        "query": {
          "type": "insensitive_contains",
          "value": "foo"
        }
    }
}
```

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `search`。 | 是 |
| `dimension` | 要过滤的输入列或虚拟列的名称。 | 是 |
| `query`| 描述搜索类型的 JSON 对象。详情请参阅[搜索查询规范](#search-query-spec)。 | 是 |
| `extractionFn` | 在匹配值之前应用于 `dimension` 的[提取函数](./dimensionspecs.md#extraction-functions)。详情请参阅[使用提取函数进行过滤](#filtering-with-extraction-functions)。 | 否 |

### 搜索查询规范 {#search-query-spec}

#### Contains {#contains}

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `contains`。 | 是 |
| `value` | 要搜索的字符串值。 | 是 |
| `caseSensitive` | 字符串比较是否区分大小写。 | 否，默认为 false（不区分大小写） |

#### Insensitive contains {#insensitive-contains}

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `insensitive_contains`。 | 是 |
| `value` | 要搜索的字符串值。 | 是 |

注意，"insensitive_contains" 搜索等价于 "caseSensitive" 为 false（或未提供该参数）的
"contains" 搜索。

#### Fragment {#fragment}

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `fragment`。 | 是 |
| `values` | 要搜索的字符串值组成的 JSON 数组。 | 是 |
| `caseSensitive` | 字符串比较是否区分大小写。 | 否，默认为 false（不区分大小写） |

## 表达式过滤器 {#expression-filter}

表达式过滤器借助 Druid 表达式系统，可以实现任意条件。该过滤器提供了完全的灵活性，但性能可能不如本页其他过滤器的组合，因为它并不总能使用其他过滤器可用的那些优化。

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `expression`。 | 是 |
| `expression` | 求值结果为 true 或 false 的表达式字符串。详情请参阅 [Druid 表达式系统](math-expr.md)。 | 是 |

**示例**：基于表达式的匹配

```json
{ 
    "type" : "expression" ,
    "expression" : "((product_type == 42) && (!is_deleted))"
}
```

## JavaScript 过滤器 {#javascript-filter}

JavaScript 过滤器使用指定的 JavaScript 函数谓词来匹配维度，匹配函数返回 true 的值。

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `javascript`。 | 是 |
| `dimension` | 要过滤的输入列或虚拟列的名称。 | 是 |
| `function` | JavaScript 函数，接收维度值作为唯一参数，返回 true 或 false。 | 是 |
| `extractionFn` | 在匹配值之前应用于 `dimension` 的[提取函数](./dimensionspecs.md#extraction-functions)。详情请参阅[使用提取函数进行过滤](#filtering-with-extraction-functions)。 | 否 |

**示例**：匹配维度 `name` 中介于 `'bar'` 和 `'foo'` 之间的任意维度值

```json
{
  "type" : "javascript",
  "dimension" : "name",
  "function" : "function(x) { return(x >= 'bar' && x <= 'foo') }"
}
```

:::info
 基于 JavaScript 的功能默认处于禁用状态。有关使用 Druid JavaScript 功能的指导（包括如何启用该功能），请参阅 Druid [JavaScript 编程指南](../development/javascript.md)。
:::

## Extraction 过滤器 {#extraction-filter}

:::info
 extraction 过滤器现已弃用。指定了提取函数的 selector 过滤器
 能提供完全相同的功能，应改用后者。
:::

extraction 过滤器使用特定的[提取函数](./dimensionspecs.md#extraction-functions)来匹配维度。
下面的过滤器匹配这样的值：提取函数中存在转换条目 `input_key=output_value`，其中
`output_value` 等于过滤器的 `value`，且 `input_key` 作为维度值存在。

| 属性 | 描述 | 是否必需 |
| -------- | ----------- | -------- |
| `type` | 必须为 `extraction`。 | 是 |
| `dimension` | 要过滤的输入列或虚拟列的名称。 | 是 |
| `value` | 要匹配的字符串值。 | 否。如果未指定，过滤器将匹配 NULL 值。 |
| `extractionFn` | 在匹配值之前应用于 `dimension` 的[提取函数](./dimensionspecs.md#extraction-functions)。详情请参阅[使用提取函数进行过滤](#filtering-with-extraction-functions)。 | 否 |

**示例**：匹配列 `product` 中属于 `[product_1, product_3, product_5]` 的维度值

```json
{
    "filter": {
        "type": "extraction",
        "dimension": "product",
        "value": "bar_1",
        "extractionFn": {
            "type": "lookup",
            "lookup": {
                "type": "map",
                "map": {
                    "product_1": "bar_1",
                    "product_5": "bar_1",
                    "product_3": "bar_1"
                }
            }
        }
    }
}
```

## 使用提取函数进行过滤 {#filtering-with-extraction-functions}

除 "spatial" 过滤器外，所有过滤器都支持提取函数。
在过滤器上设置 "extractionFn" 字段即可定义提取函数。
有关提取函数的更多信息，请参阅[提取函数](./dimensionspecs.md#extraction-functions)。

如果指定了提取函数，会先用它转换输入值，然后再应用过滤器。
下面的示例展示了一个与提取函数结合使用的 selector 过滤器。该过滤器会根据 lookup 映射中定义的值转换输入值，
然后将转换后的值与字符串 "bar_1" 进行匹配。

**示例**：匹配列 `product` 中属于 `[product_1, product_3, product_5]` 的维度值

```json
{
    "filter": {
        "type": "selector",
        "dimension": "product",
        "value": "bar_1",
        "extractionFn": {
            "type": "lookup",
            "lookup": {
                "type": "map",
                "map": {
                    "product_1": "bar_1",
                    "product_5": "bar_1",
                    "product_3": "bar_1"
                }
            }
        }
    }
}
```

## 列类型 {#column-types}

Druid 支持对时间戳列、字符串列、long 列和 float 列进行过滤。

注意，只有字符串列，以及使用 ['auto' 摄取规范](../ingestion/ingestion-spec.md#dimension-objects)（[类型感知 schema 发现](../ingestion/schema-design.md#type-aware-schema-discovery)也使用该规范）生成的列才有 位图索引。对其他类型的列进行过滤的查询必须
扫描这些列。

### 对多值字符串列进行过滤 {#filtering-on-multi-value-string-columns}

只要维度值中有任意一个满足过滤条件，所有过滤器都会返回 true。

**示例**：多值匹配行为

假设某个多值 STRING 行的值为 `['a', 'b', 'c']`，像下面这样的过滤器

```json
{ "type": "equals", "column": "someMultiValueColumn", "matchValueType": "STRING", "matchValue": "b" }
```
会成功匹配整行。当与 Druid [GroupBy](./groupbyquery.md) 和 [TopN](./topnquery.md) 查询中隐式的 UNNEST 功能结合使用时，这有时会产生不太直观的行为。

此外，在原生查询中可以定义一些相互矛盾、但完全合法的过滤器，而这类过滤器在 SQL 中无法生效。

**示例**：SQL 中的“矛盾”

这样的查询无法直接用 SQL 表达，因为它在 SQL 中属于矛盾条件，SQL 规划器会将其优化为 false，从而什么也不匹配。

假设某个多值 STRING 行的值为 `['a', 'b', 'c']`，以及像下面这样的过滤器
```json
{
  "type": "and",
  "fields": [
    {
      "type": "equals",
      "column": "someMultiValueColumn",
      "matchValueType": "STRING",
      "matchValue": "a"
    },
    {
      "type": "equals",
      "column": "someMultiValueColumn",
      "matchValueType": "STRING",
      "matchValue": "b"
    }
  ]
}
```
它会成功匹配整行，但不会匹配值为 `['a', 'c']` 的行。

要在 SQL 中表达这种过滤器，请使用 `MV_CONTAINS` 等 [SQL 多值字符串函数](./sql-multivalue-string-functions.md)，规划器可以将其优化为相同的原生过滤器。

### 对数值列进行过滤 {#filtering-on-numeric-columns}

有些过滤器（例如 equality 过滤器和 range 过滤器）带有额外的 `matchValueType` 参数，因此可以直接接受数值类型的匹配值。

使用 selector、in 和 bound 等基于字符串的过滤器对数值列进行过滤时，可以像写字符串一样书写过滤器的匹配值。大多数情况下，过滤器会被
转换为数值谓词，并直接应用于数值列的值。在某些情况下（例如
"regex" 过滤器），数值列的值会在扫描过程中被转换为字符串。

**示例**：按特定值过滤，`myFloatColumn = 10.1`

```json
{
  "type": "equals",
  "dimension": "myFloatColumn",
  "matchValueType": "FLOAT",
  "value": 10.1
}
```

或使用 selector 过滤器：

```json
{
  "type": "selector",
  "dimension": "myFloatColumn",
  "value": "10.1"
}
```

**示例**：按值的范围过滤，`10 <= myFloatColumn < 20`

```json
{
  "type": "range",
  "column": "myFloatColumn",
  "matchvalueType": "FLOAT",
  "lower": 10.1,
  "lowerOpen": false,
  "upper": 20.9,
  "upperOpen": true
}
```

或使用 bound 过滤器：

```json
{
  "type": "bound",
  "dimension": "myFloatColumn",
  "ordering": "numeric",
  "lower": "10",
  "lowerStrict": false,
  "upper": "20",
  "upperStrict": true
}
```

### 对时间戳列进行过滤 {#filtering-on-the-timestamp-column}

查询过滤器也可以应用于时间戳列。时间戳列的值为 long 型毫秒数。要引用
时间戳列，请使用字符串 `__time` 作为维度名称。与数值维度一样，指定时间戳过滤器时
应将时间戳值当作字符串来书写。

如果想按特定的格式、时区或区域设置来解释时间戳，可以使用[时间格式提取函数](./dimensionspecs.md#time-format-extraction-function)。

**示例**：按 long 型时间戳值过滤

```json
{
  "type": "equals",
  "dimension": "__time",
  "matchValueType": "LONG",
  "value": 124457387532
}
```

或使用 selector 过滤器：

```json
{
  "type": "selector",
  "dimension": "__time",
  "value": "124457387532"
}
```

**示例**：使用提取函数按星期几过滤

```json
{
  "type": "selector",
  "dimension": "__time",
  "value": "Friday",
  "extractionFn": {
    "type": "timeFormat",
    "format": "EEEE",
    "timeZone": "America/New_York",
    "locale": "en"
  }
}
```

**示例**：按一组 ISO 8601 时间间隔过滤

```json
{
    "type" : "interval",
    "dimension" : "__time",
    "intervals" : [
      "2014-10-01T00:00:00.000Z/2014-10-07T00:00:00.000Z",
      "2014-11-15T00:00:00.000Z/2014-11-16T00:00:00.000Z"
    ]
}
```
