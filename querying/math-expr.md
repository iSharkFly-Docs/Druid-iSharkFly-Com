---
title: "表达式"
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

# 表达式

:::info
 Apache&circledR; Druid 支持两种查询语言：[原生查询](../querying/querying.md)和 [Druid SQL](../querying/sql.md)。
 本文介绍的是原生查询语言。关于 SQL 中可用的函数，请参阅
 [SQL 文档](../querying/sql-scalar.md)。
:::

表达式用于原生查询语言的多个地方，包括
[虚拟列](../querying/virtual-columns.md)和[连接条件](../querying/datasource.md#join)。此外，大多数
[Druid SQL 函数](../querying/sql-scalar.md)在
[查询转换](../querying/sql-translation.md)过程中也会生成表达式。

在摄取阶段，[转换（transformation）](../ingestion/ingestion-spec.md#transforms)中同样会用到表达式。

该表达式语言支持以下运算符（按优先级从高到低排列）。

|运算符|描述|
|---------|-----------|
|!, -|一元非（NOT）和取负|
|^|二元幂运算|
|*, /, %|二元乘法类运算|
|+, -|二元加法类运算|
|&lt;, &le;, &gt;, &ge;, ==, !=|二元比较运算|
|&&, &#124;&#124;|二元逻辑与（AND）、或（OR）|

支持 long、double 和 string 数据类型。如果数字中包含小数点，则解释为 double，否则解释为 long。也就是说，如果希望某个数字被解释为 double 值，请始终在数字中加上 '.'。字符串字面量应使用单引号括起来。

此外，表达式语言还支持 long、double 和 string 数组。数组字面量的写法是用方括号把一组以逗号或空格分隔的标量字面量值括起来。数组字面量中的所有值必须是同一类型，但允许出现 null 值。带类型的空数组可以通过在前面加上用尖括号括起的类型来定义：`<STRING>[]`、`<DOUBLE>[]` 或 `<LONG>[]`。

表达式中可以包含变量。变量名可以包含字母、数字、'\_' 和 '$'，但不能以数字开头。如果需要转义其他特殊字符，可以用双引号将变量名括起来。

对于逻辑运算符，数字当且仅当为正数时为真（0 或负值表示假）。对于字符串类型，其真假取决于 'Boolean.valueOf(string)' 的求值结果。

表达式支持[多值字符串维度](../querying/multi-value-dimensions.md)，它们既可以作为标量类型处理，也可以作为数组类型处理，具体如下：  
* 作为标量类型处理时，表达式会被自动转换，使标量运算应用于多值类型的所有值，从而模拟 Druid 的原生行为。 
* 对于结果为数组的值，Druid 会将其强制转换回 Druid 原生的字符串类型，以便进行分组和聚合。在 Druid 中对多值字符串维度进行分组时，是按各个单独的值分组，而不是按“数组”分组。这种行为产生的结果类似于隐式的 SQL `UNNEST` 操作。另外，你也可以使用 `array_to_string` 函数，在完整数组的*字符串化*版本上执行聚合，从而保留完整的行。如果要把字符串化的维度转换回真正的原生数组类型，可以在表达式后聚合器中使用 `string_to_array`。


可用的内置函数如下。

## 通用函数 {#general-functions}

|名称|描述|
|----|-----------|
|cast|cast(expr,LONG or DOUBLE or STRING or ARRAY\&lt;LONG\&gt;, or ARRAY\&lt;DOUBLE\&gt; or ARRAY\&lt;STRING\&gt;) 返回转换为指定类型的 expr，可能抛出异常。标量类型可以转换为数组类型，结果为只含单个元素的列表（null 仍为 null）。 |
|coalesce|coalesce(exprs) 返回第一个非 null 的表达式；如果所有表达式都为 null，则返回 null。 |
|if|if(predicate,then,else) 如果 'predicate' 的求值结果为正数，则返回 'then'，否则返回 'else' |
|nvl|nvl(expr,expr-for-null) 如果 'expr' 为 null，则返回 'expr-for-null'。 |
|like|like(expr, pattern[, escape]) 等价于 SQL 的 `expr LIKE pattern`|
|case_searched|case_searched(expr1, result1, \[\[expr2, result2, ...\], else-result\]) 类似于 SQL 中的 `CASE WHEN expr1 THEN result1 [ELSE else_result] END`|
|case_simple|case_simple(expr, value1, result1, \[\[value2, result2, ...\], else-result\]) 类似于 SQL 中的 `CASE expr WHEN value THEN result [ELSE else_result] END`|
|isnull|isnull(expr) 如果值为 null 则返回 1，否则返回 0|
|notnull|notnull(expr) 如果值不为 null 则返回 1，否则返回 0|
|bloom_filter_test|bloom_filter_test(expr, filter) 用 'filter'（一个序列化为 base64 字符串的 Bloom 过滤器）测试 'expr' 的值。详情请参阅 [Bloom 过滤器扩展](../development/extensions-core/bloom-filter.md)文档。|

## 字符串函数 {#string-functions}

|名称|描述|
|----|-----------|
|concat|concat(expr, expr...) 拼接一组字符串|
|format|format(pattern[, args...]) 返回按照 Java [String.format](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/String.html#format(java.lang.String,java.lang.Object...)) 方式格式化的字符串。|
|like|like(expr, pattern[, escape]) 等价于 SQL 的 `expr LIKE pattern`|
|lookup|lookup(expr, lookup-name[,replaceMissingValueWith]) 在已注册的 [查询时 lookup](../querying/lookups.md) 中查找 expr，`replaceMissingValueWith` 是可选的常量字符串|
|parse_long|parse_long(string[, radix]) 按给定的基数将字符串解析为 long；如果未提供基数，则按 10（十进制）解析。|
|regexp_extract|regexp_extract(expr, pattern[, index]) 应用正则表达式模式并提取指定索引的捕获组；如果没有匹配，则返回 null。如果未指定 index 或 index 为 0，则返回与模式匹配的子串。模式可以匹配 `expr` 中的任意位置；如果要匹配整个字符串，请在模式的开头和结尾分别使用 `^` 和 `$` 标记。|
|regexp_like|regexp_like(expr, pattern) 返回 `expr` 是否与正则表达式 `pattern` 匹配。模式可以匹配 `expr` 中的任意位置；如果要匹配整个字符串，请在模式的开头和结尾分别使用 `^` 和 `$` 标记。 |
|regexp_replace|regexp_replace(expr, pattern, replacement) 将正则表达式模式的所有匹配项替换为给定的替换字符串。模式可以匹配 `expr` 中的任意位置；如果要匹配整个字符串，请在模式的开头和结尾分别使用 `^` 和 `$` 标记。|
|contains_string|contains_string(expr, string) 返回 `expr` 是否包含子串 `string`。该方法区分大小写。|
|icontains_string|contains_string(expr, string) 返回 `expr` 是否包含子串 `string`。该方法不区分大小写。|
|replace|replace(expr, pattern, replacement) 将 pattern 替换为 replacement|
|substring|substring(expr, index, length) 行为与 java.lang.String 的 substring 相同|
|right|right(expr, length) 返回字符串最右边的 length 个字符|
|left|left(expr, length) 返回字符串最左边的 length 个字符|
|strlen|strlen(expr) 返回字符串的长度，以 UTF-16 代码单元计|
|strpos|strpos(haystack, needle[, fromIndex]) 返回 needle 在 haystack 中的位置，索引从 0 开始。搜索从 fromIndex 开始；如果未指定 fromIndex，则从 0 开始。如果未找到 needle，函数返回 -1。|
|trim|trim(expr[, chars]) 如果 `expr` 开头和结尾的字符出现在 `chars` 中，则将其删除。如果未提供 `chars`，默认为 ' '（空格）。|
|ltrim|ltrim(expr[, chars]) 如果 `expr` 开头的字符出现在 `chars` 中，则将其删除。如果未提供 `chars`，默认为 ' '（空格）。|
|rtrim|rtrim(expr[, chars]) 如果 `expr` 结尾的字符出现在 `chars` 中，则将其删除。如果未提供 `chars`，默认为 ' '（空格）。|
|lower|lower(expr) 将字符串转换为小写|
|upper|upper(expr) 将字符串转换为大写|
|reverse|reverse(expr) 反转字符串|
|repeat|repeat(expr, N) 将字符串重复 N 次|
|lpad|lpad(expr, length, chars) 返回由 `expr` 用 `chars` 左填充得到的长度为 `length` 的字符串。如果 `length` 小于 `expr` 的长度，结果为截断到 `length` 的 `expr`。如果 `expr` 或 `chars` 为 null，结果为 null。如果 `chars` 是空字符串，则不添加填充，但必要时仍可能截断 `expr`。|
|rpad|rpad(expr, length, chars) 返回由 `expr` 用 `chars` 右填充得到的长度为 `length` 的字符串。如果 `length` 小于 `expr` 的长度，结果为截断到 `length` 的 `expr`。如果 `expr` 或 `chars` 为 null，结果为 null。如果 `chars` 是空字符串，则不添加填充，但必要时仍可能截断 `expr`。|

## 时间函数 {#time-functions}

|名称|描述|
|----|-----------|
|now|now() 返回当前系统时间戳，即自纪元（1970-01-01 00:00:00 UTC）以来的毫秒数。该函数在处理时对每一行分别求值。建议仅在排查问题时使用，参见[在摄取中使用 now()](#using-now-in-ingestion)。|
|timestamp|timestamp(expr[,format-string]) 将字符串 expr 解析为日期，然后返回自 Java 纪元以来的毫秒数。如果没有 'format-string'，则按 ISO 日期时间格式解析 |
|unix_timestamp|unix_timestamp(expr[,format-string]) 与 'timestamp' 函数相同，但返回的是秒数 |
|timestamp_ceil|timestamp_ceil(expr, period, \[origin, \[timezone\]\]) 将时间戳向上取整，并作为新的时间戳返回。period 可以是任意 ISO8601 周期，例如 P3M（季度）或 PT12H（半天）。如果提供时区，应为 "America/Los_Angeles" 这样的时区名称或 "-08:00" 这样的偏移量。|
|timestamp_floor|timestamp_floor(expr, period, \[origin, [timezone\]\]) 将时间戳向下取整，并作为新的时间戳返回。period 可以是任意 ISO8601 周期，例如 P3M（季度）或 PT12H（半天）。如果提供时区，应为 "America/Los_Angeles" 这样的时区名称或 "-08:00" 这样的偏移量。|
|timestamp_shift|timestamp_shift(expr, period, step, \[timezone\]) 将时间戳按周期平移 step 次，并作为新的时间戳返回。period 可以是任意 ISO8601 周期，step 可以为负数。如果提供时区，应为 "America/Los_Angeles" 这样的时区名称或 "-08:00" 这样的偏移量。|
|timestamp_extract|timestamp_extract(expr, unit, \[timezone\]) 从 expr 中提取时间部分，以数字形式返回。unit 可以是 EPOCH（自 1970-01-01 00:00:00 UTC 以来的秒数）、SECOND、MINUTE、HOUR、DAY（月中的第几天）、DOW（星期几）、DOY（年中的第几天）、WEEK（[周年](https://en.wikipedia.org/wiki/ISO_week_date)中的第几周）、MONTH（1 到 12）、QUARTER（1 到 4）或 YEAR。如果提供时区，应为 "America/Los_Angeles" 这样的时区名称或 "-08:00" 这样的偏移量|
|timestamp_parse|timestamp_parse(string expr, \[pattern, [timezone\]\]) 使用给定的 [Joda DateTimeFormat 模式](http://www.joda.org/joda-time/apidocs/org/joda/time/format/DateTimeFormat)将字符串解析为时间戳。如果未提供模式，则按 ISO8601 或 SQL 格式解析时间字符串。如果提供时区，应为 "America/Los_Angeles" 这样的时区名称或 "-08:00" 这样的偏移量，它将作为不含时区偏移的字符串的时区。模式和时区必须是字面量。无法解析为时间戳的字符串将返回 null。|
|timestamp_format|timestamp_format(expr, \[pattern, \[timezone\]\]) 使用给定的 [Joda DateTimeFormat 模式](http://www.joda.org/joda-time/apidocs/org/joda/time/format/DateTimeFormat)将时间戳格式化为字符串；如果未提供模式，则使用 ISO8601 格式。如果提供时区，应为 "America/Los_Angeles" 这样的时区名称或 "-08:00" 这样的偏移量。模式和时区必须是字面量。|

### 在摄取中使用 `now()` {#using-now-in-ingestion}

:::warning
`now()` 是非确定性的：副本流式任务和任务重放会在不同的挂钟时间对其求值，
导致各副本之间的结果不一致。可以用 `now()` 填充普通列（例如摄取时间、延迟指标），
但 Druid 不允许将 `__time` 映射为 `now()`。对于 Kafka，建议使用
[`kafka.timestamp`](../ingestion/data-formats.md#kafka) 作为 `__time` 的来源。
:::

如果要排查端到端的管道延迟，可以通过 [`transformSpec`](../ingestion/ingestion-spec.md#transformspec)
将 `now()` 或 `now() - __time` 存储为单独的维度：

```json
"transformSpec": {
  "transforms": [
    { "type": "expression", "name": "druid_ingestion_time", "expression": "now()" },
    { "type": "expression", "name": "ingestion_lag_ms", "expression": "now() - __time" }
  ]
}
```

## 数学函数 {#math-functions}

各函数的详细说明请参阅 java.lang.Math 的 javadoc。

|名称|描述|
|----|-----------|
|abs|abs(x) 返回 x 的绝对值|
|acos|acos(x) 返回 x 的反余弦|
|asin|asin(x) 返回 x 的反正弦|
|atan|atan(x) 返回 x 的反正切|
|bitwiseAnd|bitwiseAnd(x,y) 返回 x & y 的结果。double 值会被隐式转换为 long；如需直接对 double 执行位运算，请使用 `bitwiseConvertDoubleToLongBits`|
|bitwiseComplement|bitwiseComplement(x) 返回 ~x 的结果。double 值会被隐式转换为 long；如需直接对 double 执行位运算，请使用 `bitwiseConvertDoubleToLongBits`|
|bitwiseConvertDoubleToLongBits|bitwiseConvertDoubleToLongBits(x) 将 IEEE 754 浮点 double 值的位转换为 long。如果输入不是 double，会在转换前先隐式转换为 double|
|bitwiseConvertLongBitsToDouble|bitwiseConvertLongBitsToDouble(x) 将 long 转换为由该 long 中存储的位所表示的 IEEE 754 浮点 double。如果输入不是 long，会在转换前先隐式转换为 long|
|bitwiseOr|bitwiseOr(x,y) 返回 x [PIPE] y 的结果。double 值会被隐式转换为 long；如需直接对 double 执行位运算，请使用 `bitwiseConvertDoubleToLongBits`|
|bitwiseShiftLeft|bitwiseShiftLeft(x,y) 返回 x `<<` y 的结果。double 值会被隐式转换为 long；如需直接对 double 执行位运算，请使用 `bitwiseConvertDoubleToLongBits`|
|bitwiseShiftRight|bitwiseShiftRight(x,y) 返回 x `>>` y 的结果。double 值会被隐式转换为 long；如需直接对 double 执行位运算，请使用 `bitwiseConvertDoubleToLongBits`|
|bitwiseXor|bitwiseXor(x,y) 返回 x ^ y 的结果。double 值会被隐式转换为 long；如需直接对 double 执行位运算，请使用 `bitwiseConvertDoubleToLongBits`|
|atan2|atan2(y, x) 返回将直角坐标 (x, y) 转换为极坐标 (r, theta) 时得到的角度 theta|
|cbrt|cbrt(x) 返回 x 的立方根|
|ceil|ceil(x) 返回大于或等于 x 且等于某个数学整数的最小（最接近负无穷）double 值|
|copysign|copysign(x) 返回带有第二个浮点参数符号的第一个浮点参数|
|cos|cos(x) 返回 x 的三角余弦|
|cosh|cosh(x) 返回 x 的双曲余弦|
|cot|cot(x) 返回角 x 的三角余切|
|div|div(x,y) 计算 x 除以 y 的整数除法|
|exp|exp(x) 返回欧拉数 e 的 x 次幂|
|expm1|expm1(x) 返回 e^x-1|
|floor|floor(x) 返回小于或等于 x 且等于某个数学整数的最大（最接近正无穷）double 值|
|getExponent|getExponent(x) 返回表示 x 时所用的无偏指数|
|hypot|hypot(x, y) 返回 sqrt(x^2+y^2)，计算过程中不会发生中间上溢或下溢|
|log|log(x) 返回 x 的自然对数|
|log10|log10(x) 返回 x 以 10 为底的对数|
|log1p|log1p(x) 返回 x + 1 的自然对数|
|max|max(x, y) 返回两个值中较大的一个|
|min|min(x, y) 返回两个值中较小的一个|
|nextafter|nextafter(x, y) 返回在 y 方向上与 x 相邻的浮点数|
|nextUp|nextUp(x) 返回在正无穷方向上与 x 相邻的浮点值|
|pi|pi 返回常量 π 的值 |
|pow|pow(x, y) 返回 x 的 y 次幂|
|remainder|remainder(x, y) 按 IEEE 754 标准的规定对两个参数执行求余运算并返回结果|
|rint|rint(x) 返回与 x 最接近且等于某个数学整数的值|
|round|round(x, y) 返回将 x 四舍五入到 y 位小数的值。x 可以是整数或浮点数，但 y 必须是整数。返回值的类型由 x 的类型决定。省略 y 时默认为 0。当 y 为负数时，对 x 小数点左侧的 y 位进行舍入。如果 x 为 `NaN`，返回 0。如果 x 为无穷大，则会被转换为最接近的有限 double 值。 |
|safe_divide|safe_divide(x,y) 如果 y 不等于 0，返回 x 除以 y 的结果；如果 y 为 0，返回 `null`。|
|scalb|scalb(d, sf) 返回 d * 2^sf，其舍入方式如同执行一次正确舍入的浮点乘法，结果属于 double 值集合|
|signum|signum(x) 返回参数 x 的符号函数值|
|sin|sin(x) 返回角 x 的三角正弦|
|sinh|sinh(x) 返回 x 的双曲正弦|
|sqrt|sqrt(x) 返回 x 经过正确舍入的正平方根|
|tan|tan(x) 返回角 x 的三角正切|
|tanh|tanh(x) 返回 x 的双曲正切|
|todegrees|todegrees(x) 将以弧度表示的角转换为近似相等的以度表示的角|
|toradians|toradians(x) 将以度表示的角转换为近似相等的以弧度表示的角|
|ulp|ulp(x) 返回参数 x 的 ulp 大小|

## 数组函数 {#array-functions}

| 函数 | 描述 |
| --- | --- |
| array(expr1,expr ...) | 根据表达式参数构造数组，输出数组的类型取决于第一个参数的类型 |
| array_length(arr) | 返回数组表达式的长度 |
| array_offset(arr,long) | 返回位于给定索引（从 0 开始）处的数组元素；索引越界时返回 null|
| array_ordinal(arr,long) | 返回位于给定索引（从 1 开始）处的数组元素；索引越界时返回 null |
| array_contains(arr,expr) | 如果数组包含 expr 指定的元素（当 expr 为数组时，需包含 expr 中的所有元素），返回 1，否则返回 0 |
| array_overlap(arr1,arr2) | 如果 arr1 和 arr2 有任何共同元素，返回 1，否则返回 0 |
| scalar_in_array(expr, arr) | 如果标量存在于数组中，返回 1；否则，当 expr 不为 null 时返回 0，为 null 时返回 null |
| array_offset_of(arr,expr) | 返回 expr 在数组中第一次出现的索引（从 0 开始）；如果数组中没有匹配的元素，返回 `null`。 |
| array_ordinal_of(arr,expr) | 返回 expr 在数组中第一次出现的索引（从 1 开始）；如果数组中没有匹配的元素，返回 `null`。 |
| array_prepend(expr,arr) | 将 expr 添加到 arr 的开头，结果数组的类型由该数组的类型决定 |
| array_append(arr,expr) | 将 expr 追加到 arr 末尾，结果数组的类型由第一个数组的类型决定 |
| array_concat(arr1,arr2) | 拼接两个数组，结果数组的类型由第一个数组的类型决定 |
| array_set_add(arr,expr) | 将 expr 添加到 arr，并将数组转换为由不重复元素组成的新数组。结果数组的类型由该数组的类型决定 |
| array_set_add_all(arr1,arr2) | 合并两个数组中的不重复元素，结果数组的类型由第一个数组的类型决定 |
| array_slice(arr,start,end) | 返回 arr 中从索引 start（包含）到 end（不包含）的子数组，索引从 0 开始；如果 start 小于 0、大于 arr 的长度或小于 end，则返回 `null`|
| array_to_string(arr,str) | 使用 str 指定的分隔符连接 arr 的所有元素 |
| string_to_array(str1,str2) | 按 str2 指定的分隔符（一个正则表达式）将 str1 拆分为数组 |


## Apply 函数 {#apply-functions}
Apply 函数允许定义特殊的“lambda”表达式并将其应用于数组输入，从而实现自由形式的转换。

| 函数 | 描述 |
| --- | --- |
| map(lambda,arr) | 将单参数 lambda 表达式指定的转换应用于 arr 的所有元素，返回一个新数组 |
| cartesian_map(lambda,arr1,arr2,...) | 将多参数 lambda 表达式指定的转换应用于所有输入数组笛卡尔积中的所有元素，返回一个新数组；lambda 参数的数量必须与输入数组的数量相同 |
| filter(lambda,arr) | 用单参数 lambda 过滤 arr，返回包含所有匹配元素的新数组；如果没有元素匹配，则返回 null |
| fold(lambda,arr,acc) | 以 acc 作为初始输入值，在 arr 上折叠一个双参数 lambda。lambda 的第一个参数是数组元素，第二个参数是累加器，最终返回单个累加值。 |
| cartesian_fold(lambda,arr1,arr2,...,acc) | 以 acc 作为初始输入值，在所有输入数组的笛卡尔积上折叠一个多参数 lambda。lambda 的前几个参数依次是各数组的元素，最后一个参数是累加器，最终返回单个累加值。 |
| any(lambda,arr) | 如果数组中有任一元素与 lambda 表达式匹配，返回 1，否则返回 0 |
| all(lambda,arr) | 如果数组中所有元素都与 lambda 表达式匹配，返回 1，否则返回 0 |


### Lambda 表达式语法 {#lambda-expressions-syntax}
Lambda 表达式是一种函数定义，可以在其中定义新的标识符，并将其作为输入传给表达式主体
```
(identifier1 ...) -> expr
```
例如：
```
(x, y) -> x + y 
```
Lambda 表达式的标识符参数对应于它所应用的数组中的元素。例如：
```
map((x) -> x + 1, some_multi_value_column)
```
会将 `some_multi_value_column` 的每个元素映射到标识符 `x`，从而针对每个 `x` 对 lambda 表达式主体求值。作用域规则是：lambda 参数会覆盖在 lambda 表达式主体之外定义的同名标识符。仍以同一个例子说明：

```
map((x) -> x + 1, x)
```
在这种情况下，计算 `x + 1` 时的 `x` 是 lambda 参数，即多值列 `x` 中的一个元素，而不是列 `x` 本身。


## JSON 函数 {#json-functions}
JSON 函数提供了提取、转换和创建 `COMPLEX<json>` 值的能力。 

| 函数 | 描述 |
|---|---|
| json_value(expr, path[, type]) | 使用 `path` 的 JSONPath 语法从 `expr` 中提取 Druid 字面量（`STRING`、`LONG`、`DOUBLE`、`ARRAY<STRING>`、`ARRAY<LONG>` 或 `ARRAY<DOUBLE>`）值。可选的 `type` 参数可以设置为 `'LONG'`、`'DOUBLE'`、`'STRING'`、`'ARRAY<LONG>'`、`'ARRAY<DOUBLE>'` 或 `'ARRAY<STRING>'`，以将值转换为该类型。 |
| json_query(expr, path) | 使用 `path` 的 JSONPath 语法从 `expr` 中提取 `COMPLEX<json>` 值 |
| json_query_array(expr, path) | 使用 `path` 的 JSONPath 语法从 `expr` 中提取 `ARRAY<COMPLEX<json>>` 值。如果该值不是 `ARRAY`，则会被转换为只包含 `path` 处的值的单元素 `ARRAY`。该函数主要用于提取对象数组，作为其他[数组函数](#array-functions)的输入。 |
| json_object(expr1, expr2[, expr3, expr4 ...]) | 用交替出现的“键”和“值”参数构造一个 `COMPLEX<json>`|
| parse_json(expr) | 将 JSON `STRING` 反序列化为 `COMPLEX<json>`。如果输入不是 `STRING` 或不是有效的 JSON，该函数会报错。|
| try_parse_json(expr) | 将 JSON `STRING` 反序列化为 `COMPLEX<json>`。如果输入不是 `STRING` 或不是有效的 JSON，该函数返回 `NULL` 值。 |
| to_json_string(expr) | 将 `expr` 转换为 JSON `STRING` 值 |
| json_keys(expr, path) | 获取 `expr` 中指定 JSONPath `path` 处的字段名数组；如果数据不存在或没有任何字段，则返回 null |
| json_paths(expr) | 获取 `expr` 中所有可用 JSONPath 路径组成的数组 |
| json_merge(expr1, expr2[, expr3 ...]) | 将两个或多个 JSON `STRING` 或 `COMPLEX<json>` 合并为一个。键重复时保留最右边的值。 |

### JSONPath 语法 {#jsonpath-syntax}

Druid 支持 [JSONPath 语法](https://github.com/json-path/JsonPath/blob/master/README.md)运算符中一个小而简化的子集，主要用于从嵌套数据结构中提取单个值。

|运算符|描述|
| --- | --- |
|`$`| 根元素。所有 JSONPath 表达式都以该运算符开头。 |
|`.<name>`| 点表示法的子元素。 |
|`['<name>']`| 方括号表示法的子元素。 |
|`[<number>]`| 数组索引。 |

示例请参阅 [SQL JSON 文档](../querying/sql-json-functions.md#jsonpath-syntax)；关于摄取和存储嵌套数据的更多信息，请参阅[嵌套列](../querying/nested-columns.md)。

## 归约函数 {#reduction-functions}

归约函数作用于零个或多个表达式，并返回单个表达式。如果没有传入任何表达式作为
参数，结果为 `NULL`。所有表达式都必须能够转换为一个共同的数据类型，该类型即为
结果的类型：
*  如果所有参数都为 `NULL`，结果为 `NULL`；否则会忽略 `NULL` 参数。
*  如果参数中既有数字又有字符串，则所有参数都按字符串解释。
*  如果所有参数都是整数，则按 long 解释。
*  如果所有参数都是数字且至少有一个是 double，则按 double 解释。 

| 函数 | 描述 |
| --- | --- |
| greatest([expr1, ...]) | 对零个或多个表达式求值，并按上述比较规则返回最大值。 |
| least([expr1, ...]) | 对零个或多个表达式求值，并按上述比较规则返回最小值。 |


## IP 地址函数 {#ip-address-functions}

对于 IPv4 地址函数，`address` 参数可以是点分十进制形式的 IPv4 字符串（例如 "192.168.0.1"），也可以是以 long 表示的 IP 地址（例如 3232235521）。`subnet` 参数应为 CIDR 表示法的 IPv4 子网（例如 "192.168.0.0/16"）。

对于 IPv6 地址函数，`address` 参数接受以分号分隔的字符串（例如 "75e9:efa4:29c6:85f6::232c"）。`subnet` 参数应为 CIDR 表示法的 IPv6 子网（例如 "75e9:efa4:29c6:85f6::/64"）。

| 函数 | 描述 |
| --- | --- |
| ipv4_match(address, subnet) | 如果 IPv4 地址 `address` 属于 `subnet` 字面量表示的子网，返回 1，否则返回 0。如果 `address` 不是有效的 IPv4 地址，返回 0。当 `address` 是 long 而不是字符串时，该函数的效率更高。|
| ipv4_parse(address) | 将 `address` 解析为以 long 存储的 IPv4 地址。如果 `address` 已经是有效的 IPv4 整数地址，则直接返回 `address`。如果 `address` 无法表示为 IPv4 地址，返回 null。 |
| ipv4_stringify(address) | 将 `address` 转换为点分十进制形式的 IPv4 地址字符串。如果 `address` 已经是有效的点分十进制 IPv4 字符串，则直接返回 `address`。如果 `address` 无法表示为 IPv4 地址，返回 null。|
| ipv6_match(address, subnet) | 如果 IPv6 地址 `address` 属于 `subnet` 字面量表示的子网，返回 1，否则返回 0。如果 `address` 不是有效的 IPv6 地址，返回 0。|

## 其他函数 {#other-functions}

| 函数 | 描述 |
| --- | --- |
| human_readable_binary_byte_format(value[, precision]) | 将数字格式化为易读的 [IEC](https://en.wikipedia.org/wiki/Binary_prefix) 格式。`precision` 必须在 [0,3] 范围内（默认值：2）。例如：<li> human_readable_binary_byte_format(1048576) 返回 `1.00 MiB`</li><li>human_readable_binary_byte_format(1048576, 3) 返回 `1.000 MiB`</li> |
| human_readable_decimal_byte_format(value[, precision]) | 将数字格式化为易读的 [SI](https://en.wikipedia.org/wiki/Binary_prefix) 格式。`precision` 必须在 [0,3] 范围内（默认值：2）。例如：<li> human_readable_decimal_byte_format(1000000) 返回 `1.00 MB`</li><li>human_readable_decimal_byte_format(1000000, 3) 返回 `1.000 MB`</li> |
| human_readable_decimal_format(value[, precision]) | 将数字格式化为易读的 SI 格式。`precision` 必须在 [0,3] 范围内（默认值：2）。例如：<li>human_readable_decimal_format(1000000) 返回 `1.00 M`</li><li>human_readable_decimal_format(1000000, 3) 返回 `1.000 M`</li>  |


## 向量化支持 {#vectorization-support}
许多表达式支持[“向量化”查询引擎](../querying/query-context-reference.md#vectorization-parameters)

支持的功能：
* 常量和标识符支持任意列类型
* `cast` 支持数值类型和字符串类型
* 数学运算符：`+`、`-`、`*`、`/`、`%`、`^` 支持数值类型
* 逻辑运算符：`!`、`&&`、`||` 支持字符串类型和数值类型
* 比较运算符：`=`、`!=`、`>`、`>=`、`<`、`<=` 支持字符串类型和数值类型
* 数学函数：`abs`、`acos`、`asin`、`atan`、`cbrt`、`ceil`、`cos`、`cosh`、`cot`、`exp`、`expm1`、`floor`、`getExponent`、`log`、`log10`、`log1p`、`nextUp`、`rint`、`signum`、`sin`、`sinh`、`sqrt`、`tan`、`tanh`、`toDegrees`、`toRadians`、`ulp`、`atan2`、`copySign`、`div`、`hypot`、`max`、`min`、`nextAfter`、`pow`、`remainder`、`scalb` 支持数值类型
* 时间函数：`timestamp_floor`（粒度参数为常量时）支持数值类型
* 布尔函数：`isnull`、`notnull` 支持字符串类型和数值类型
* 条件函数：`nvl` 支持字符串类型和数值类型
* 字符串函数：拼接运算符（`+`）和 `concat` 函数支持字符串类型和数值类型
* 其他：`parse_long` 支持数值类型和字符串类型

## 逻辑运算符的行为 {#logical-operator-behavior}
为了与 SQL 行为兼容，逻辑运算将 `null` 值视为“未知”。*所有输出布尔值的函数*都输出 `LONG` 类型的布尔值：`1` 表示 `true`，`0` 表示 `false`。 

对于“或”运算符：
* `true || null`, `null || true`, -> `1`
* `false || null`, `null || false`, `null || null`-> `null`

对于“与”运算符：
* `true && null`, `null && true`, `null && null` -> `null`
* `false && null`, `null && false` -> `0`

Druid 允许将 `LONG`、`DOUBLE` 和 `STRING` 类型隐式转换为布尔值： 
* `LONG` 或 `DOUBLE`：任何大于 0 的值都视为 `true`，否则为 `false`。
* `STRING`：值 `'true'`（不区分大小写）视为 `true`，其他所有值都为 `false`。

行为示例：
* `100 && 11` -> `1`
* `0.7 || 0.3` -> `1`
* `100 && 0` -> `0`
* `'troo' && 'true'` -> `0`
* `'troo' || 'true'` -> `1`

