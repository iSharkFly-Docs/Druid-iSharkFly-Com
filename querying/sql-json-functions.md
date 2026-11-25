---
title: "SQL JSON 函数"
sidebar_label: "JSON 函数"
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

# SQL JSON 函数

<!--
  The format of the tables that describe the functions and operators
  should not be changed without updating the script create-sql-docs
  in web-console/script/create-sql-docs, because the script detects
  patterns in this markdown file and parse it to TypeScript file for web console
-->

Druid 支持嵌套列，为嵌套数据结构提供了优化的存储和索引。详情请参阅[嵌套列](./nested-columns.md)。

你可以使用以下 JSON 函数来提取、转换和创建 `COMPLEX<json>` 对象。


| 函数 | 说明 |
| --- | --- |
|`JSON_KEYS(expr, path)`| 返回 `expr` 中指定 `path` 处的字段名数组。|
|`JSON_MERGE(expr1, expr2[, expr3 ...])`| 将两个或多个 JSON `STRING` 或 `COMPLEX<json>` 值合并为一个；当键重复时，保留最右侧的值。只要有任一参数为 `NULL`，就返回 `NULL`。始终返回 `COMPLEX<json>` 对象。|
|`JSON_OBJECT(KEY expr1 VALUE expr2[, KEY expr3 VALUE expr4, ...])` | 由一个或多个表达式构造新的 `COMPLEX<json>` 对象。`KEY` 表达式的计算结果必须是字符串类型；`VALUE` 表达式可以是任意输入类型，包括其他 `COMPLEX<json>` 对象。该函数也接受以冒号分隔的键值对，以下语法与之等价：`JSON_OBJECT(expr1:expr2[, expr3:expr4, ...])`。|
|`JSON_PATHS(expr)`| 以 JSONPath 格式返回 `expr` 中所有指向基本类型值的路径数组。 |
|`JSON_QUERY(expr, path)`| 从 `expr` 的指定 `path` 处提取 `COMPLEX<json>` 值。 |
|`JSON_QUERY_ARRAY(expr, path)`| 从 `expr` 的指定 `path` 处提取 `ARRAY<COMPLEX<json>>` 值。如果该值不是 `ARRAY`，函数会将其转换为只包含 `path` 处值的单元素 `ARRAY`。主要用于提取对象数组，作为其他[数组函数](./sql-array-functions.md)的输入。|
|`JSON_VALUE(expr, path [RETURNING sqlType])`| 从 `expr` 的指定 `path` 处提取基本类型值。如果包含 `RETURNING` 并指定了 SQL 类型（如 `VARCHAR`、`BIGINT`、`DOUBLE`），函数会按指定的类型规划查询。如果不包含 `RETURNING`，函数会尝试根据上下文推断类型；无法推断时默认为 `VARCHAR`。也可以返回基本类型数组，但前提是 `RETURNING` 指定为 `ARRAY` 类型，例如 `RETURNING VARCHAR ARRAY`。|
|`PARSE_JSON(expr)`|将 `expr` 解析为 `COMPLEX<json>` 对象。该函数在处理 JSON 值时会对其反序列化，把字符串化的 JSON 转换为嵌套结构。如果输入不是有效的 JSON 或不是 `VARCHAR`，则返回错误。|
|`TRY_PARSE_JSON(expr)`|将 `expr` 解析为 `COMPLEX<json>` 对象。该运算符在处理 JSON 值时会对其反序列化，把字符串化的 JSON 转换为嵌套结构。如果输入不是有效的 JSON 或不是 `VARCHAR`，则返回 `NULL` 值。|
|`TO_JSON_STRING(expr)`|将 `expr` 序列化为 JSON 字符串。|

### JSONPath 语法 {#jsonpath-syntax}

Druid 支持 [JSONPath 语法](https://github.com/json-path/JsonPath/blob/master/README.md)运算符的一个子集，主要用于从嵌套数据结构中提取单个值。

|运算符|描述|
| --- | --- |
|`$`| 根元素。所有 JSONPath 表达式都以此运算符开头。 |
|`.<name>`| 点号表示法的子元素。 |
|`['<name>']`| 方括号表示法的子元素。 |
|`[<number>]`| 数组索引。 |

以下面的 JSON 输入为例：

```json
{"x":1, "y":[1, 2, 3]}
```

- 返回整个 JSON 对象：<br />
  `$`      -> `{"x":1, "y":[1, 2, 3]}`
- 返回键 "x" 的值：<br />
  `$.x`    -> `1`
- 对于包含数组的键，返回整个数组：<br />
  `$['y']` -> `[1, 2, 3]`
- 对于包含数组的键，返回数组中的某一项：<br />
  `$.y[1]` -> `2`
