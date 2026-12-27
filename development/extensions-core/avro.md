---
title: "Apache Avro"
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

# Apache Avro

该 Apache&circledR; Druid 扩展使 Druid 能够摄取并解析 Apache Avro 数据格式，具体如下：
- 用于 Kafka 和 Kinesis 的 [Avro 流式输入格式](../../ingestion/data-formats.md#avro-stream)。
- 用于原生批量摄取的 [Avro OCF 输入格式](../../ingestion/data-formats.md#avro-ocf)。

## 加载 Avro 扩展 {#load-the-avro-extension}

要使用 Avro 扩展，请将 `druid-avro-extensions` 添加到已加载扩展的列表中。更多信息请参阅[加载扩展](../../configuration/extensions.md#loading-extensions)。

## Avro 类型 {#avro-types}

Druid 原生支持大多数 Avro 类型。本节介绍其中的一些例外情况。

### Union 类型 {#unions}
Druid 支持两种模式来处理 `union` 类型。

默认模式将 union 视为单个值，无论该 union 中实际存放的是哪种类型的数据。

如果你需要单独操作 union 中的各个成员，请在 Avro 输入格式上设置 `extractUnionsByType`。此配置会按照以下规则将 union 值展开为嵌套对象：
- 基本类型和未命名的复杂类型以其类型名作为键，例如 `int` 和 `string`。
- 复杂的命名类型以其名称作为键，包括 `record`、`fixed` 和 `enum`。
- Avro 的 null 类型会被省略，因为其值只可能是 null。

这种方式是安全的，因为 Avro 的 union 中每种未命名类型只能包含一个成员，且同一命名类型不允许重复。例如，只允许一个数组，而多个 record（或其他命名类型）则可以存在，前提是每个名称都是唯一的。

之后，你可以像访问其他嵌套类型一样，通过 [flattenSpec](../../ingestion/data-formats.md#flattenspec) 访问 union 的成员。

### 二进制类型 {#binary-types}
默认情况下，该扩展将 `bytes` 和 `fixed` 类型的 Avro 值返回为 base64 编码的字符串。若要将这些类型解码为 UTF-8 字符串，请在 Avro 输入格式上启用 `binaryAsString` 选项。

### 枚举 {#enums}
该扩展将 `enum` 类型返回为枚举符号对应的 `string`。

### 复杂类型 {#complex-types}
你可以通过在输入格式上设置 [flattenSpec](../../ingestion/data-formats.md#flattenspec)，摄取表示嵌套数据的 `record` 和 `map` 类型。

### 逻辑类型 {#logical-types}
Druid 目前不支持 Avro 逻辑类型。它会忽略这些类型，并按底层的基本类型处理字段。
