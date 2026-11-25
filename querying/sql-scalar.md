---
title: "SQL 标量函数"
sidebar_label: "标量函数"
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

# SQL 标量函数

<!--
  The format of the tables that describe the functions and operators
  should not be changed without updating the script create-sql-docs
  in web-console/script/create-sql-docs, because the script detects
  patterns in this markdown file and parse it to TypeScript file for web console
-->


:::info
 Apache&circledR; Druid 支持两种查询语言：Druid SQL 和[原生查询](querying.md)。
 本文介绍的是 SQL 语言。
:::

[Druid SQL](./sql.md) 提供了多种标量函数，包括数值函数、字符串函数、IP 地址函数、sketch 函数等，本页将逐一介绍。 


## 数值函数 {#numeric-functions}

进行数学运算时，如果表达式中的所有操作数都是整数，Druid SQL 将使用整数运算；
否则，Druid 会切换为浮点运算。你可以通过将其中一个操作数转换为 FLOAT
来强制使用浮点运算。在运行时，对于大多数表达式，Druid 会将 32 位浮点数扩展为 64 位。

|函数|说明|
|--------|-----|
|`PI`|常量 Pi。|
|`ABS(expr)`|绝对值。|
|`CEIL(expr)`|向上取整。|
|`EXP(expr)`|e 的 `expr` 次幂。|
|`FLOOR(expr)`|向下取整。|
|`LN(expr)`|自然对数（以 e 为底）。|
|`LOG10(expr)`|以 10 为底的对数。|
|`POWER(expr, power)`|`expr` 的 `power` 次幂。|
|`SQRT(expr)`|平方根。|
|`CBRT(expr)`|立方根。|
|`TRUNCATE(expr[, digits])`|将 `expr` 截断到指定的小数位数。如果 `digits` 为负数，则截断小数点左侧相应的位数。如果未指定，`digits` 默认为 0。|
|`TRUNC(expr[, digits])`|`TRUNCATE` 的别名。|
|`ROUND(expr[, digits])`|将 `expr` 四舍五入到指定的小数位数。如果 `digits` 为负数，则对小数点左侧相应的位数进行舍入。如果未指定，`digits` 默认为 0。|
|`MOD(x, y)`|取模（x 除以 y 的余数）。|
|`SIN(expr)`|角 `expr` 的三角正弦。|
|`COS(expr)`|角 `expr` 的三角余弦。|
|`TAN(expr)`|角 `expr` 的三角正切。|
|`COT(expr)`|角 `expr` 的三角余切。|
|`ASIN(expr)`|`expr` 的反正弦。|
|`ACOS(expr)`|`expr` 的反余弦。|
|`ATAN(expr)`|`expr` 的反正切。|
|`ATAN2(y, x)`|将直角坐标 (x, y) 转换为极坐标 (r, theta) 时得到的角度 theta。|
|`SINH(expr)`|`expr` 的双曲正弦。|
|`COSH(expr)`|`expr` 的双曲余弦。|
|`TANH(expr)`|`expr` 的双曲正切。|
|`DEGREES(expr)`|将以弧度表示的角转换为近似相等的以度表示的角。|
|`RADIANS(expr)`|将以度表示的角转换为近似相等的以弧度表示的角。|
|`BITWISE_AND(expr1, expr2)`|返回 `expr1 & expr2` 的结果。double 值会被隐式转换为 long；如需直接对 double 执行位运算，请使用 `BITWISE_CONVERT_DOUBLE_TO_LONG_BITS`。|
|`BITWISE_COMPLEMENT(expr)`|返回 `~expr` 的结果。double 值会被隐式转换为 long；如需直接对 double 执行位运算，请使用 `BITWISE_CONVERT_DOUBLE_TO_LONG_BITS`。|
|`BITWISE_CONVERT_DOUBLE_TO_LONG_BITS(expr)`|将 IEEE 754 浮点 double 值的位转换为 long。如果输入不是 double，会在转换前先隐式转换为 double。|
|`BITWISE_CONVERT_LONG_BITS_TO_DOUBLE(expr)`|将 long 转换为由该 long 中存储的位所表示的 IEEE 754 浮点 double。如果输入不是 long，会在转换前先隐式转换为 long。|
|`BITWISE_OR(expr1, expr2)`|返回 `expr1 [PIPE] expr2` 的结果。double 值会被隐式转换为 long；如需直接对 double 执行位运算，请使用 `BITWISE_CONVERT_DOUBLE_TO_LONG_BITS`。|
|`BITWISE_SHIFT_LEFT(expr1, expr2)`|返回 `expr1 << expr2` 的结果。double 值会被隐式转换为 long；如需直接对 double 执行位运算，请使用 `BITWISE_CONVERT_DOUBLE_TO_LONG_BITS`。|
|`BITWISE_SHIFT_RIGHT(expr1, expr2)`|返回 `expr1 >> expr2` 的结果。double 值会被隐式转换为 long；如需直接对 double 执行位运算，请使用 `BITWISE_CONVERT_DOUBLE_TO_LONG_BITS`。|
|`BITWISE_XOR(expr1, expr2)`|返回 `expr1 ^ expr2` 的结果。double 值会被隐式转换为 long；如需直接对 double 执行位运算，请使用 `BITWISE_CONVERT_DOUBLE_TO_LONG_BITS`。|
|`DIV(x, y)`|返回 x 除以 y 的整数除法结果 |
|`HUMAN_READABLE_BINARY_BYTE_FORMAT(value[, precision])`| 将数字格式化为易读的 [IEC](https://en.wikipedia.org/wiki/Binary_prefix) 格式。例如，`HUMAN_READABLE_BINARY_BYTE_FORMAT(1048576)` 返回 `1.00 MiB`。`precision` 必须在 `[0, 3]` 范围内。如果未指定，`precision` 默认为 2。 |
|`HUMAN_READABLE_DECIMAL_BYTE_FORMAT(value[, precision])`| 将数字格式化为易读的 [SI](https://en.wikipedia.org/wiki/Binary_prefix) 格式。例如，`HUMAN_READABLE_DECIMAL_BYTE_FORMAT(1048576)` 返回 `1.04 MB`。`precision` 必须在 `[0, 3]` 范围内。如果未指定，`precision` 默认为 2。 |
|`HUMAN_READABLE_DECIMAL_FORMAT(value[, precision])`| 将数字格式化为易读的 [SI](https://en.wikipedia.org/wiki/Binary_prefix) 格式。例如，`HUMAN_READABLE_DECIMAL_FORMAT(1048576)` 返回 `1.04 M`。`precision` 必须在 `[0, 3]` 范围内。如果未指定，`precision` 默认为 2。 |
|`SAFE_DIVIDE(x, y)`|返回 x 除以 y 的结果，并对除数为 0 的情况做了保护。如果 y 为 0，则返回 `null`|


## 字符串函数 {#string-functions}

字符串函数接受字符串参数，并返回与函数相应的类型。

|函数|说明|
|--------|-----|
|`CONCAT(expr[, expr, ...])`|拼接一组表达式。另请参阅[拼接运算符](sql-operators.md#concatenation-operator)。|
|`TEXTCAT(expr, expr)`|拼接两个表达式。|
|`CONTAINS_STRING(expr, str)`|如果 `str` 是 `expr` 的子串，返回 true。|
|`ICONTAINS_STRING(expr, str)`|如果 `str` 是 `expr` 的子串，返回 true。匹配不区分大小写。|
|`DECODE_BASE64_UTF8(expr)`|将 Base64 编码的字符串解码为 UTF-8 编码的字符串。|
|`LEFT(expr, N)`|返回 `expr` 最左边的 `N` 个字符，其中 `N` 为整数。 |
|`RIGHT(expr, N)`|返回 `expr` 最右边的 `N` 个字符，其中 `N` 为整数。 |
|`LENGTH(expr)`|`expr` 的长度，以 UTF-16 代码单元计。|
|`CHAR_LENGTH(expr)`|`LENGTH` 的别名。|
|`CHARACTER_LENGTH(expr)`|`LENGTH` 的别名。|
|`STRLEN(expr)`|`LENGTH` 的别名。|
|`LOOKUP(expr, lookupName[, replaceMissingValueWith])`|在名为 `lookupName` 的已注册[查询时 lookup 表](lookups.md)中查找 `expr`，并返回映射后的值。如果 `expr` 为 null 或不在 lookup 中，则在提供了 `replaceMissingValueWith` 时返回该值，否则返回 null。<br /><br />你可以使用 [`lookup` schema](sql.md#from) 直接查询 lookup。|
|`LOWER(expr)`|返回全部转换为小写的 `expr`。|
|`UPPER(expr)`|返回全部转换为大写的 `expr`。|
|`LPAD(expr, length[, chars])`|返回由 `expr` 得到的长度为 `length` 的字符串。如果 `expr` 短于 `length`，则用 `chars`（默认为空格字符）对 `expr` 进行左填充。如果 `expr` 超过 `length`，则将 `expr` 截断为 `length`。如果 `chars` 是空字符串，则不添加填充。如果 `expr` 或 `chars` 为 null，返回 `null`。|
|`RPAD(expr, length[, chars])`|返回由 `expr` 得到的长度为 `length` 的字符串。如果 `expr` 短于 `length`，则用 `chars`（默认为空格字符）对 `expr` 进行右填充。如果 `expr` 超过 `length`，则将 `expr` 截断为 `length`。如果 `chars` 是空字符串，则不添加填充。如果 `expr` 或 `chars` 为 null，返回 `null`。|
|`PARSE_LONG(string[, radix])`|按给定的基数将字符串解析为 long（BIGINT）；如果未提供基数，则按 10（十进制）解析。|
|`POSITION(substring IN expr [FROM startingIndex])`|返回 `substring` 在 `expr` 中的索引，索引从 1 开始。搜索从 `startingIndex` 开始；如果未指定 `startingIndex`，默认为 1。如果未找到 `substring`，返回 0。|
|`REGEXP_EXTRACT(expr, pattern[, index])`|将正则表达式 `pattern` 应用于 `expr` 并提取捕获组；如果没有匹配，返回 `NULL`。如果未指定 `index` 或其值为 0，则返回第一个与模式匹配的子串。模式可以匹配 `expr` 中的任意位置。如果要匹配整个字符串，请在模式的开头和结尾分别使用 `^` 和 `$` 标记。|
|`REGEXP_LIKE(expr, pattern)`|返回 `expr` 是否与正则表达式 `pattern` 匹配。模式可以匹配 `expr` 中的任意位置；如果要匹配整个字符串，请在模式的开头和结尾分别使用 `^` 和 `$` 标记。与 [`LIKE`](sql-operators.md#logical-operators) 类似，但使用的是正则表达式而不是 LIKE 模式。在 WHERE 子句中尤其有用。|
|`REGEXP_REPLACE(expr, pattern, replacement)`|将 `expr` 中所有与正则表达式 `pattern` 匹配的部分替换为 `replacement`。替换字符串可以使用 `$1`、`$2` 等引用捕获组。模式可以匹配 `expr` 中的任意位置；如果要匹配整个字符串，请在模式的开头和结尾分别使用 `^` 和 `$` 标记。|
|`REPLACE(expr, substring, replacement)`|将 `expr` 中的 `substring` 替换为 `replacement`，并返回结果。|
|`REPEAT(expr, N)`|将 `expr` 重复 `N` 次。|
|`REVERSE(expr)`|反转 `expr`。|
|`STRING_FORMAT(pattern[, args...])`|返回按照 Java [String.format](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/String.html#format(java.lang.String,java.lang.Object...)) 方式格式化的字符串。|
|`STRPOS(expr, substring)`|返回 `substring` 在 `expr` 中的索引，索引从 1 开始。如果未找到 `substring`，返回 0。|
|`SUBSTRING(expr, index[, length])`|返回 `expr` 从给定索引（从 1 开始）开始的子串。如果省略 `length`，则提取到字符串末尾；否则返回长度为 `length` 个 UTF-16 字符的子串。|
|`SUBSTR(expr, index[, length])`|`SUBSTRING` 的别名。|
|`TRIM([BOTH `<code>&#124;</code>` LEADING `<code>&#124;</code>` TRAILING] [chars FROM] expr)`|如果 `expr` 开头、结尾或两端的字符出现在 `chars` 中，则将其删除并返回 `expr`。如果未提供 `chars`，默认为 `''`（一个空格）。如果未提供方向参数，默认为 `BOTH`。|
|`BTRIM(expr[, chars])`|`TRIM(BOTH chars FROM expr)` 的另一种写法。|
|`LTRIM(expr[, chars])`|`TRIM(LEADING chars FROM expr)` 的另一种写法。|
|`RTRIM(expr[, chars])`|`TRIM(TRAILING chars FROM expr)` 的另一种写法。|


## 日期和时间函数 {#date-and-time-functions}

时间函数可用于：

- Druid 的主时间戳列 `__time`；
- 表示自纪元以来毫秒数的数值（通过 MILLIS_TO_TIMESTAMP 函数）；以及
- 字符串形式的时间戳（通过 TIME_PARSE 函数）。

默认情况下，时间运算使用 UTC 时区。你可以通过设置连接上下文参数 `sqlTimeZone`
来更改时区，可以设为其他时区的名称（如 `America/Los_Angeles`），也可以设为偏移量（如
`-08:00`）。如果需要在同一个查询中混用多个时区，或者需要使用连接时区以外的时区，
某些函数也接受时区作为参数。这些参数的优先级始终高于
连接时区。

连接时区下的时间戳字面量可以使用 `TIMESTAMP '2000-01-01 00:00:00'` 语法书写。
书写其他时区的时间戳字面量，最简单的方法是使用 TIME_PARSE，例如
`TIME_PARSE('2000-02-01 00:00:00', NULL, 'America/Los_Angeles')`。

按时间过滤的最佳方式是使用 ISO 8601 时间间隔，例如
`TIME_IN_INTERVAL(__time, '2000-01-01/2000-02-01')`，或者使用时间戳字面量配合 `>=` 和 `<` 运算符，例如
`__time >= TIMESTAMP '2000-01-01 00:00:00' AND __time < TIMESTAMP '2000-02-01 00:00:00'`。

Druid 支持标准 SQL 的 `BETWEEN` 运算符，但我们建议不要在时间过滤中使用它。`BETWEEN` 包含
上界，这使得正确书写时间过滤条件变得很别扭。例如，与
`TIME_IN_INTERVAL(__time, '2000-01-01/2000-02-01')` 等价的写法是
`__time BETWEEN TIMESTAMP '2000-01-01 00:00:00' AND TIMESTAMP '2000-01-31 23:59:59.999'`。

Druid 在内部将时间戳处理为 long（64 位整数），表示自纪元以来的毫秒数。因此，
时间函数与主时间戳列一起使用时性能最好；其次是以毫秒形式存储在 long 列中、并通过
MILLIS_TO_TIMESTAMP 访问的时间戳。其他时间戳表示形式，包括字符串时间戳和
POSIX 时间戳（自纪元以来的秒数），都需要在查询时转换为 Druid 的内部形式，这会带来额外的
开销。

|函数|说明|
|--------|-----|
|`CURRENT_TIMESTAMP`|当前时间戳，使用 UTC 时间，除非在查询上下文中指定了其他时区。|
|`CURRENT_DATE`|当前日期，使用 UTC 时间，除非在查询上下文中指定了其他时区。|
|`DATE_TRUNC(unit, timestamp_expr)`|将时间戳向下取整，并作为新的时间戳返回。unit 可以是 'milliseconds'、'second'、'minute'、'hour'、'day'、'week'、'month'、'quarter'、'year'、'decade'、'century' 或 'millennium'。|
|`TIME_CEIL(timestamp_expr, period[, origin[, timezone]])`|将时间戳向上取整，并作为新的时间戳返回。period 可以是任意 ISO 8601 周期，例如 P3M（季度）或 PT12H（半天）。可以将 `origin` 指定为一个时间戳，用来设置取整的参考时间。例如，`TIME_CEIL(__time, 'PT1H', TIMESTAMP '2016-06-27 00:30:00')` 以 00:30-01:30 而不是 00:00-01:00 作为一小时周期。关于默认的起始边界，请参阅[周期粒度](granularities.md)。如果提供时区，应为 `America/Los_Angeles` 这样的时区名称或 `-08:00` 这样的偏移量。该函数类似于 `CEIL`，但更加灵活。|
|`TIME_FLOOR(timestamp_expr, period[, origin[, timezone]])`|将时间戳向下取整，并作为新的时间戳返回。period 可以是任意 ISO 8601 周期，例如 P3M（季度）或 PT12H（半天）。可以将 `origin` 指定为一个时间戳，用来设置取整的参考时间。例如，`TIME_FLOOR(__time, 'PT1H', TIMESTAMP '2016-06-27 00:30:00')` 以 00:30-01:30 而不是 00:00-01:00 作为一小时周期。关于默认的起始边界，请参阅[周期粒度](granularities.md)。如果提供时区，应为 `America/Los_Angeles` 这样的时区名称或 `-08:00` 这样的偏移量。该函数类似于 `FLOOR`，但更加灵活。|
|`TIME_SHIFT(timestamp_expr, period, step[, timezone])`|将时间戳按周期平移 step 次，并作为新的时间戳返回。`period` 参数可以是任意 ISO 8601 周期。`step` 参数可以为负数。如果提供时区，应为 `America/Los_Angeles` 这样的时区名称或 `-08:00` 这样的偏移量。|
|`TIME_EXTRACT(timestamp_expr, unit[, timezone])`| 从 `expr` 中提取时间部分，以数字形式返回。unit 可以是 EPOCH、MILLISECOND、SECOND、MINUTE、HOUR、DAY（月中的第几天）、DOW（星期几）、DOY（年中的第几天）、WEEK（[周年](https://en.wikipedia.org/wiki/ISO_week_date)中的第几周）、MONTH（1 到 12）、QUARTER（1 到 4）或 YEAR。如果提供时区，应为 `America/Los_Angeles` 这样的时区名称或 `-08:00` 这样的偏移量。`unit` 和 `timezone` 参数必须以带引号的字面量形式提供，例如 `TIME_EXTRACT(__time, 'HOUR')` 或 `TIME_EXTRACT(__time, 'HOUR', 'America/Los_Angeles')`。该函数类似于 `EXTRACT`，但更加灵活。 |
|`TIME_PARSE(string_expr[, pattern[, timezone]])`|使用给定的 [Joda DateTimeFormat 模式](http://www.joda.org/joda-time/apidocs/org/joda/time/format/DateTimeFormat.html)将字符串解析为时间戳；如果未提供模式，则按 ISO 8601 格式（例如 `2000-01-02T03:04:05Z`）解析。`timezone` 参数用作不含时区偏移的字符串的时区。如果提供，`timezone` 应为 `America/Los_Angeles` 这样的时区名称或 `-08:00` 这样的偏移量。`pattern` 和 `timezone` 参数必须是字面量。无法解析为时间戳的字符串返回 NULL。|
|`TIME_FORMAT(timestamp_expr[, pattern[, timezone]])`|使用给定的 [Joda DateTimeFormat 模式](http://www.joda.org/joda-time/apidocs/org/joda/time/format/DateTimeFormat.html)将时间戳格式化为字符串；如果未提供模式，则使用 ISO 8601 格式（例如 `2000-01-02T03:04:05Z`）。如果提供，`timezone` 参数应为 `America/Los_Angeles` 这样的时区名称或 `-08:00` 这样的偏移量。`pattern` 和 `timezone` 参数必须是字面量。|
|`TIME_IN_INTERVAL(timestamp_expr, interval)`|返回时间戳是否位于指定的时间间隔内。interval 必须是包含任意 ISO 8601 时间间隔的字符串字面量，例如 `'2001-01-01/P1D'` 或 `'2001-01-01T01:00:00/2001-01-02T01:00:00'`。时间间隔包含起始时刻，不包含结束时刻。|
|`MILLIS_TO_TIMESTAMP(millis_expr)`|将自纪元（1970-01-01 00:00:00 UTC）以来的毫秒数转换为时间戳。|
|`TIMESTAMP_TO_MILLIS(timestamp_expr)`|将时间戳转换为自纪元以来的毫秒数。|
|`EXTRACT(unit FROM timestamp_expr)`| 从 `expr` 中提取时间部分，以数字形式返回。unit 可以是 EPOCH、MILLISECOND、SECOND、MINUTE、HOUR、DAY（月中的第几天）、DOW（星期几）、ISODOW（ISO 星期几）、DOY（年中的第几天）、WEEK（年中的第几周）、MONTH、QUARTER、YEAR、ISOYEAR、DECADE、CENTURY 或 MILLENNIUM。unit 必须不加引号，例如 `EXTRACT(HOUR FROM __time)`。                                                                                                                                                                                                                                                                                                     |
|`FLOOR(timestamp_expr TO unit)`|将时间戳向下取整，并作为新的时间戳返回。`unit` 参数必须不加引号，可以是 SECOND、MINUTE、HOUR、DAY、WEEK、MONTH、QUARTER 或 YEAR。|
|`CEIL(timestamp_expr TO unit)`|将时间戳向上取整，并作为新的时间戳返回。`unit` 参数必须不加引号，可以是 SECOND、MINUTE、HOUR、DAY、WEEK、MONTH、QUARTER 或 YEAR。|
|`TIMESTAMPADD(unit, count, timestamp)`|在时间戳上加上 `count` 个时间单位 `unit`，等价于 `timestamp + count * unit`。`unit` 参数必须不加引号，可以是 SECOND、MINUTE、HOUR、DAY、WEEK、MONTH、QUARTER 或 YEAR。|
|`TIMESTAMPDIFF(unit, timestamp1, timestamp2)`|返回 `timestamp1` 与 `timestamp2` 之间相差的 `unit` 数（带符号）。`unit` 参数必须不加引号，可以是 SECOND、MINUTE、HOUR、DAY、WEEK、MONTH、QUARTER 或 YEAR。|


## 归约函数 {#reduction-functions}

归约函数作用于零个或多个表达式，并返回单个表达式。如果没有传入任何表达式作为
参数，结果为 `NULL`。所有表达式都必须能够转换为一个共同的数据类型，该类型即为
结果的类型：
*  如果所有参数都为 `NULL`，结果为 `NULL`；否则会忽略 `NULL` 参数。
*  如果参数中既有数字又有字符串，则所有参数都按字符串解释。
*  如果所有参数都是整数，则按 long 解释。
*  如果所有参数都是数字且至少有一个是 double，则按 double 解释。 

|函数|说明|
|--------|-----|
|`GREATEST([expr1, ...])`|对零个或多个表达式求值，并按上述比较规则返回最大值。|
|`LEAST([expr1, ...])`|对零个或多个表达式求值，并按上述比较规则返回最小值。|


## IP 地址函数 {#ip-address-functions}

对于 IPv4 地址函数，`address` 参数可以是点分十进制形式的 IPv4 字符串
（例如 "192.168.0.1"），也可以是以整数表示的 IP 地址（例如 3232235521）。`subnet`
参数应为 CIDR 表示法的 IPv4 子网字符串（例如 "192.168.0.0/16"）。

对于 IPv6 地址函数，`address` 参数接受以分号分隔的字符串（例如 "75e9:efa4:29c6:85f6::232c"）。`subnet` 参数应为 CIDR 表示法的 IPv6 子网（例如 "75e9:efa4:29c6:85f6::/64"）。

|函数|说明|
|---|---|
|`IPV4_MATCH(address, subnet)`|如果 `address` 属于 `subnet` 字面量表示的子网，返回 true，否则返回 false。如果 `address` 不是有效的 IPv4 地址，返回 false。当 `address` 是整数而不是字符串时，该函数的效率更高。|
|`IPV4_PARSE(address)`|将 `address` 解析为以整数存储的 IPv4 地址。如果 `address` 是表示有效 IPv4 地址的整数，则原样返回。如果 `address` 无法表示为 IPv4 地址，返回 null。|
|`IPV4_STRINGIFY(address)`|将 `address` 转换为点分十进制形式的 IPv4 地址字符串。如果 `address` 是表示有效 IPv4 地址的字符串，则原样返回。如果 `address` 无法表示为 IPv4 地址，返回 null。|
| IPV6_MATCH(address, subnet) | 如果 IPv6 地址 `address` 属于 `subnet` 字面量表示的子网，返回 1，否则返回 0。如果 `address` 不是有效的 IPv6 地址，返回 0。|

## Sketch 函数 {#sketch-functions}

这些函数作用于返回 sketch 对象的表达式或列。
关于如何创建 sketch 对象，请参阅 [DataSketches 聚合器](sql-aggregations.md#sketch-functions)。


### HLL sketch 函数 {#hll-sketch-functions}

以下函数作用于 [DataSketches HLL sketch](../development/extensions-core/datasketches-hll.md)。
要使用以下函数，必须加载 [DataSketches 扩展](../development/extensions-core/datasketches-extension.md)。

|函数|说明|
|--------|-----|
|`HLL_SKETCH_ESTIMATE(expr[, round])`|返回 HLL sketch 的去重计数估计值。`expr` 必须是 HLL sketch。如需对估计值取整，请将 `round` 设为 true；否则 `round` 默认为 false。|
|`HLL_SKETCH_ESTIMATE_WITH_ERROR_BOUNDS(expr[, numStdDev])`|返回 HLL sketch 的去重计数估计值及误差界限。`expr` 必须是 HLL sketch。`numStdDev` 参数指定误差界限对应的标准差个数，必须为 `1`、`2` 或 `3`。 |
|`HLL_SKETCH_UNION([lgK, tgtHllType], expr0, expr1, ...)`|返回多个 HLL sketch 的并集，每个输入表达式都必须返回 HLL sketch。可以选择在最前面指定 `lgK` 和 `tgtHllType` 参数；如果提供，这两个可选参数必须同时指定。|
|`HLL_SKETCH_TO_STRING(expr)`|返回 HLL sketch 的易读字符串表示，用于调试。`expr` 必须返回 HLL sketch。|

### Theta sketch 函数 {#theta-sketch-functions}

以下函数作用于 [theta sketch](../development/extensions-core/datasketches-theta.md)。
要使用以下函数，必须加载 [DataSketches 扩展](../development/extensions-core/datasketches-extension.md)。

|函数|说明|
|--------|-----|
|`THETA_SKETCH_ESTIMATE(expr)`|返回 theta sketch 的去重计数估计值。`expr` 必须返回 theta sketch。|
|`THETA_SKETCH_ESTIMATE_WITH_ERROR_BOUNDS(expr, errorBoundsStdDev)`|返回 theta sketch 的去重计数估计值及误差界限。`expr` 必须返回 theta sketch。|
|`THETA_SKETCH_UNION([size], expr0, expr1, ...)`|返回多个 theta sketch 的并集，每个输入表达式都必须返回 theta sketch。可以选择在最前面指定 `size` 参数。|
|`THETA_SKETCH_INTERSECT([size], expr0, expr1, ...)`|返回多个 theta sketch 的交集，每个输入表达式都必须返回 theta sketch。可以选择在最前面指定 `size` 参数。|
|`THETA_SKETCH_NOT([size], expr0, expr1, ...)`|返回多个 theta sketch 的差集，每个输入表达式都必须返回 theta sketch。可以选择在最前面指定 `size` 参数。|

### Quantiles sketch 函数 {#quantiles-sketch-functions}

以下函数作用于 [quantiles sketch](../development/extensions-core/datasketches-quantiles.md)。
要使用以下函数，必须加载 [DataSketches 扩展](../development/extensions-core/datasketches-extension.md)。

|函数|说明|
|--------|-----|
|`DS_GET_QUANTILE(expr, fraction)`|从 quantiles sketch 中返回与 `fraction` 对应的分位数估计值。`expr` 必须返回 quantiles sketch。|
|`DS_GET_QUANTILES(expr, fraction0, fraction1, ...)`|从 quantiles sketch 中返回一个字符串，表示与一组分数对应的分位数估计值数组。`expr` 必须返回 quantiles sketch。|
|`DS_HISTOGRAM(expr, splitPoint0, splitPoint1, ...)`|根据一组定义直方图分箱的分割点，从 quantiles sketch 中返回一个表示近似直方图的字符串。`expr` 必须返回 quantiles sketch。|
|`DS_CDF(expr, splitPoint0, splitPoint1, ...)`|根据一组定义分箱边界的分割点，从 quantiles sketch 中返回一个表示近似累积分布函数（CDF）的字符串。`expr` 必须返回 quantiles sketch。|
|`DS_RANK(expr, value)`|从 quantiles sketch 中返回给定值的近似排名，即分布中小于该值的部分所占的比例。`expr` 必须返回 quantiles sketch。|
|`DS_QUANTILE_SUMMARY(expr)`|返回 quantiles sketch 的字符串摘要，便于调试。`expr` 必须返回 quantiles sketch。|

### Tuple sketch 函数 {#tuple-sketch-functions}

以下函数作用于 [tuple sketch](../development/extensions-core/datasketches-tuple.md)。
要使用以下函数，必须加载 [DataSketches 扩展](../development/extensions-core/datasketches-extension.md)。

|函数|说明|默认值|
|--------|-----|-------|
|`DS_TUPLE_DOUBLES_METRICS_SUM_ESTIMATE(expr)`|计算 [Tuple sketch](../development/extensions-core/datasketches-tuple.md#estimated-metrics-values-for-each-column-of-arrayofdoublessketch) 列中所含值的近似和，该列以 double 值数组作为其 Summary Object。
|`DS_TUPLE_DOUBLES_INTERSECT(expr, ...[, nominalEntries])`|返回多个 tuple sketch 的交集，每个输入表达式都必须返回以 double 值数组作为 Summary Object 的 tuple sketch。合并时，Summary Object 中的值会被求和。如果数组的最后一个值是数值字面量，Druid 会将其视为 [nominal entries](../development/extensions-core/datasketches-tuple.md) 的覆盖参数。|
|`DS_TUPLE_DOUBLES_NOT(expr, ...[, nominalEntries])`|返回多个 tuple sketch 的差集，每个输入表达式都必须返回以 double 值数组作为 Summary Object 的 tuple sketch。Summary Object 中的值保持原样。如果数组的最后一个值是数值字面量，Druid 会将其视为 [nominal entries](../development/extensions-core/datasketches-tuple.md) 的覆盖参数。|
|`DS_TUPLE_DOUBLES_UNION(expr, ...[, nominalEntries])`|返回多个 tuple sketch 的并集，每个输入表达式都必须返回以 double 值数组作为 Summary Object 的 tuple sketch。合并时，Summary Object 中的值会被求和。如果数组的最后一个值是数值字面量，Druid 会将其视为 [nominal entries](../development/extensions-core/datasketches-tuple.md) 的覆盖参数。|


## 其他标量函数 {#other-scalar-functions}

|函数|说明|
|--------|-----|
|`BLOOM_FILTER_TEST(expr, serialized-filter)`|如果 `expr` 的值包含在经 base64 序列化的 Bloom 过滤器中，返回 true。详情请参阅 [Bloom 过滤器扩展](../development/extensions-core/bloom-filter.md)文档。关于如何计算 Bloom 过滤器，请参阅 [`BLOOM_FILTER` 函数](sql-aggregations.md)。|
|`CASE expr WHEN value1 THEN result1 \[ WHEN value2 THEN result2 ... \] \[ ELSE resultN \] END`|简单 CASE。|
|`CASE WHEN boolean_expr1 THEN result1 \[ WHEN boolean_expr2 THEN result2 ... \] \[ ELSE resultN \] END`|搜索 CASE。|
|`CAST(value AS TYPE)`|将值转换为另一种类型。关于 Druid SQL 如何处理 CAST，请参阅[数据类型](sql-data-types.md)。|
|`COALESCE(value1, value2, ...)`|返回第一个非 null 的值。|
|`DECODE_BASE64_COMPLEX(dataType, expr)`| 将 Base64 编码的字符串解码为复杂数据类型，其中 `dataType` 为复杂数据类型，`expr` 为待解码的 Base64 编码字符串。默认支持 `hyperUnique` 和 `serializablePairLongString` 数据类型。加载相应的扩展后，可以支持以下复杂数据类型：<br/><ul><li>`druid-bloom-filter`: `bloom`</li><li>`druid-datasketches`: `arrayOfDoublesSketch`, `HLLSketch`, `KllDoublesSketch`, `KllFloatsSketch`, `quantilesDoublesSketch`, `thetaSketch`</li><li>`druid-histogram`: `approximateHistogram`, `fixedBucketsHistogram`</li><li>`druid-stats`: `variance`</li><li>`druid-compressed-bigdecimal`: `compressedBigDecimal`</li><li>`druid-momentsketch`: `momentSketch`</li><li>`druid-tdigestsketch`: `tDigestSketch`</li></ul>|
|`NULLIF(value1, value2)`|如果 `value1` 与 `value2` 相等，返回 NULL，否则返回 `value1`。|
|`NVL(value1, value2)`|如果 `value1` 不为 null，返回 `value1`，否则返回 `value2`。|