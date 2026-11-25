---
title: "字符串比较器"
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

# 字符串比较器

:::info
 Apache&circledR; Druid 支持两种查询语言：[Druid SQL](sql.md) 和[原生查询](querying.md)。
 本文档介绍的是原生查询语言。
 关于 SQL 中可用的函数，请参阅
 [SQL 文档](sql-scalar.md)。
:::

这些排序顺序用于 [TopNMetricSpec](./topnmetricspec.md)、[SearchQuery](./searchquery.md)、GroupByQuery 的 [LimitSpec](./limitspec.md) 以及 [BoundFilter](./filters.md#bound-filter)。

## Lexicographic {#lexicographic}
将字符串转换为 UTF-8 字节数组表示，并逐字节按字典序比较，以此对值进行排序。

## Alphanumeric {#alphanumeric}
适用于同时包含数字和非数字内容的字符串，例如："file12 排在 file2 之后"

关于该排序顺序如何对值进行排序的更多详情，请参阅 https://github.com/amjjd/java-alphanum 。

该排序顺序不适用于带小数点的数字或负数。
* 例如，在该排序顺序中，"1.3" 排在 "1.15" 之前，因为 "15" 的有效数字位数比 "3" 多。
* 负数会排在正数之后（因为负数中的数字字符排在 "-" 之前）。

## Numeric {#numeric}
将值作为数字排序，支持整数和浮点数，也支持负数。

该排序顺序会尝试将所有字符串值解析为数字。无法解析的值被视为 null，而 null 排在数字之前。

在比较两个无法解析的值（例如 "hello" 和 "world"）时，该排序顺序会按字典序比较未解析的原始字符串。

## Strlen {#strlen}
按字符串长度对值进行排序。长度相同时，该比较器会退而使用 String 的 compareTo 方法。

## Version {#version}
将值作为版本号排序，例如："10.0 排在 9.0 之后"，"1.0.0-SNAPSHOT 排在 1.0.0 之后"。

关于该排序顺序如何对值进行排序的更多详情，请参阅 https://maven.apache.org/ref/3.6.0/maven-artifact/apidocs/org/apache/maven/artifact/versioning/ComparableVersion.html 。
