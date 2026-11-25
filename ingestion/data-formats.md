---
title: "源输入格式"
sidebar_label: "源输入格式"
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

# 源输入格式

Apache&circledR; Druid 可以摄取 JSON、CSV、TSV 等分隔格式或任意自定义格式的非规范化数据。虽然文档中的大多数示例使用 JSON 格式的数据，但配置 Druid 摄取其他任何分隔格式的数据也并不困难。
我们欢迎大家贡献对新格式的支持。

本页列出了 Druid 默认支持以及核心扩展支持的所有数据格式。
有关社区扩展支持的其他数据格式，
请参阅[社区扩展列表](../configuration/extensions.md#community-extensions)。

## 数据格式示例 {#formatting-data}

以下示例展示了 Druid 原生支持的数据格式：

_JSON_

```json
{"timestamp": "2013-08-31T01:02:33Z", "page": "Gypsy Danger", "language" : "en", "user" : "nuclear", "unpatrolled" : "true", "newPage" : "true", "robot": "false", "anonymous": "false", "namespace":"article", "continent":"North America", "country":"United States", "region":"Bay Area", "city":"San Francisco", "added": 57, "deleted": 200, "delta": -143}
{"timestamp": "2013-08-31T03:32:45Z", "page": "Striker Eureka", "language" : "en", "user" : "speed", "unpatrolled" : "false", "newPage" : "true", "robot": "true", "anonymous": "false", "namespace":"wikipedia", "continent":"Australia", "country":"Australia", "region":"Cantebury", "city":"Syndey", "added": 459, "deleted": 129, "delta": 330}
{"timestamp": "2013-08-31T07:11:21Z", "page": "Cherno Alpha", "language" : "ru", "user" : "masterYi", "unpatrolled" : "false", "newPage" : "true", "robot": "true", "anonymous": "false", "namespace":"article", "continent":"Asia", "country":"Russia", "region":"Oblast", "city":"Moscow", "added": 123, "deleted": 12, "delta": 111}
{"timestamp": "2013-08-31T11:58:39Z", "page": "Crimson Typhoon", "language" : "zh", "user" : "triplets", "unpatrolled" : "true", "newPage" : "false", "robot": "true", "anonymous": "false", "namespace":"wikipedia", "continent":"Asia", "country":"China", "region":"Shanxi", "city":"Taiyuan", "added": 905, "deleted": 5, "delta": 900}
{"timestamp": "2013-08-31T12:41:27Z", "page": "Coyote Tango", "language" : "ja", "user" : "cancer", "unpatrolled" : "true", "newPage" : "false", "robot": "true", "anonymous": "false", "namespace":"wikipedia", "continent":"Asia", "country":"Japan", "region":"Kanto", "city":"Tokyo", "added": 1, "deleted": 10, "delta": -9}
```

_CSV_

```
2013-08-31T01:02:33Z,"Gypsy Danger","en","nuclear","true","true","false","false","article","North America","United States","Bay Area","San Francisco",57,200,-143
2013-08-31T03:32:45Z,"Striker Eureka","en","speed","false","true","true","false","wikipedia","Australia","Australia","Cantebury","Syndey",459,129,330
2013-08-31T07:11:21Z,"Cherno Alpha","ru","masterYi","false","true","true","false","article","Asia","Russia","Oblast","Moscow",123,12,111
2013-08-31T11:58:39Z,"Crimson Typhoon","zh","triplets","true","false","true","false","wikipedia","Asia","China","Shanxi","Taiyuan",905,5,900
2013-08-31T12:41:27Z,"Coyote Tango","ja","cancer","true","false","true","false","wikipedia","Asia","Japan","Kanto","Tokyo",1,10,-9
```

_TSV（分隔格式）_

```
2013-08-31T01:02:33Z  "Gypsy Danger"  "en"  "nuclear" "true"  "true"  "false" "false" "article" "North America" "United States" "Bay Area"  "San Francisco" 57  200 -143
2013-08-31T03:32:45Z  "Striker Eureka"  "en"  "speed" "false" "true"  "true"  "false" "wikipedia" "Australia" "Australia" "Cantebury" "Syndey"  459 129 330
2013-08-31T07:11:21Z  "Cherno Alpha"  "ru"  "masterYi"  "false" "true"  "true"  "false" "article" "Asia"  "Russia"  "Oblast"  "Moscow"  123 12  111
2013-08-31T11:58:39Z  "Crimson Typhoon" "zh"  "triplets"  "true"  "false" "true"  "false" "wikipedia" "Asia"  "China" "Shanxi"  "Taiyuan" 905 5 900
2013-08-31T12:41:27Z  "Coyote Tango"  "ja"  "cancer"  "true"  "false" "true"  "false" "wikipedia" "Asia"  "Japan" "Kanto" "Tokyo" 1 10  -9
```

请注意，CSV 和 TSV 数据中不包含列标题。在指定要摄取的数据时，这一点非常重要。

除文本格式外，Druid 还支持 [Orc](#orc) 和 [Parquet](#parquet) 等二进制格式。

## 自定义格式 {#custom-formats}

Druid 支持自定义文本数据格式，并且可以使用 Regex 输入格式来解析这些数据。但请注意，用这种方式
解析数据的效率低于编写原生 Java `InputFormat` 扩展或使用外部流处理器。我们欢迎大家贡献新的输入格式。

## 正则表达式引擎配置 {#regex-engine-configuration}

`regex` 输入格式支持通过以下运行时属性配置正则表达式引擎：

```properties
druid.regex.engine=JAVA
```

支持的值：

| 值    | 说明                                                              |
|----------|--------------------------------------------------------------------------|
| `JAVA`   | 使用 Java 内置的 `java.util.regex.Pattern` 引擎。                   |
| `RE2J`   | 使用 `Google's RE2/J` 正则表达式引擎，保证线性时间匹配。 |

默认值：

```properties
druid.regex.engine=JAVA
```

### RE2/J 引擎 {#re2-j-engine}

设置：

```properties
druid.regex.engine=RE2J
```

会为摄取任务的 `regex` 输入格式启用 RE2/J 正则表达式引擎。

RE2/J 保证正则表达式在线性时间内完成求值，有助于防范灾难性回溯以及正则表达式拒绝服务（ReDoS）攻击。

### 兼容性差异 {#compatibility-differences}

RE2/J 并不支持 Java 正则表达式的全部特性。

不支持或仅部分支持的特性包括：
- 反向引用
- 后行断言（look behind）
- 某些高级回溯行为

使用了不受支持结构的模式会在正则表达式编译时失败。

### 灾难性回溯示例 {#example-of-catastrophic-backtracking}

以下 Java 正则表达式可能导致灾难性回溯：

```regex
^(.*a){20}$
```

当输入类似以下内容时：

```text
aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaX
```

使用 `RE2J` 可以避免这个问题。

### 性能考量 {#performance-considerations}

- `JAVA` 可能支持更高级的正则表达式语法和行为。
- `RE2J` 提供更安全、更可预测的运行时特性。
- 对于可信的内部摄取规范，出于兼容性考虑，可以优先选择 `JAVA`。
- 对于由外部提供的正则表达式模式，建议使用 `RE2J`。


## 输入格式 {#input-format}

你可以使用 `inputFormat` 字段指定输入数据的格式。

所有形式的 Druid 摄取都需要某种形式的模式对象。要摄取的数据格式通过 [`ioConfig`](ingestion-spec.md#ioconfig) 中的 `inputFormat` 项指定。

### JSON {#json}

按如下方式配置 JSON `inputFormat` 以加载 JSON 数据：

| 字段 | 类型 | 说明 | 是否必需 |
|-------|------|-------------|----------|
| type | String | 设置为 `json`。 | 是 |
| flattenSpec | JSON Object | 指定嵌套 JSON 数据的扁平化配置。更多信息请参阅 [`flattenSpec`](#flattenspec)。 | 否 |
| featureSpec | JSON Object | Jackson（一种 Java JSON 处理器）支持的 [JSON 解析器特性](https://github.com/FasterXML/jackson-core/wiki/JsonParser-Features)。这些特性控制输入 JSON 数据的解析方式。要启用某个特性，请将特性名称映射为布尔值 "true"。例如：`"featureSpec": {"ALLOW_SINGLE_QUOTES": true, "ALLOW_UNQUOTED_FIELD_NAMES": true}` | 否 |

以下是专用属性，仅在流式摄取中使用 JSON `inputFormat` 时适用，与解析异常的处理方式有关。在流式摄取中，可以摄取多行 JSON 事件（即单个 JSON 事件跨越多行）。但是，如果发生解析异常，同一条流记录中的所有 JSON 事件都会被丢弃。

| 字段 | 类型 | 说明 | 是否必需 |
|-------|------|-------------|----------|
| assumeNewlineDelimited | Boolean | 如果已知输入是以换行符分隔的 JSON（每个 JSON 事件都位于单独一行，以换行符分隔），将此选项设置为 true 可以更灵活地处理解析异常。只有 JSON 语法无效的行会被丢弃，包含有效 JSON 事件的行仍会被摄取。 | 否（默认为 false） |
| useJsonNodeReader | Boolean | 摄取多行 JSON 事件时，启用此选项将使用一种 JSON 解析器，它会保留流记录中在发生解析异常之前遇到的所有有效 JSON 事件。 | 否（默认为 false） |

例如：

```json
"ioConfig": {
  "inputFormat": {
    "type": "json"
  },
  ...
}
```

### CSV {#csv}

按如下方式配置 CSV `inputFormat` 以加载 CSV 数据：

| 字段 | 类型 | 说明 | 是否必需 |
|-------|------|-------------|----------|
| type | String | 设置为 `csv`。 | 是 |
| listDelimiter | String | 多值维度的自定义分隔符。 | 否（默认为 ctrl+A） |
| columns | JSON array | 指定数据的列。列的顺序应与数据中列的顺序一致。 | 如果 `findColumnsFromHeader` 为 false 或未设置，则为是 |
| findColumnsFromHeader | Boolean | 如果设置了此项，任务将从标题行中查找列名。请注意，`skipHeaderRows` 会在从标题中查找列名之前生效。例如，如果将 `skipHeaderRows` 设置为 2，并将 `findColumnsFromHeader` 设置为 true，任务将跳过前两行，然后从第三行中提取列信息。如果此项设置为 true，`columns` 将被忽略。 | 否（如果设置了 `columns`，默认为 false；否则为 null） |
| skipHeaderRows | Integer | 如果设置了此项，任务将跳过前 `skipHeaderRows` 行。 | 否（默认为 0） |
| tryParseNumbers| Boolean| 如果设置了此项，任务将尝试依次把数值字符串解析为 long 或 double 数据类型。这种解析也适用于用 `listDelimiter` 分隔的值。如果值无法解析为数字，则保留为字符串。 | 否（默认为 false） |

例如：

```json
"ioConfig": {
  "inputFormat": {
    "type": "csv",
    "columns" : ["timestamp","page","language","user","unpatrolled","newPage","robot","anonymous","namespace","continent","country","region","city","added","deleted","delta"]
  },
  ...
}
```

### TSV（分隔格式） {#tsv-delimited}

按如下方式配置 TSV `inputFormat` 以加载 TSV 数据：

| 字段 | 类型 | 说明 | 是否必需 |
|-------|------|-------------|----------|
| type | String | 设置为 `tsv`。 | 是 |
| delimiter | String | 数据值的自定义分隔符。 | 否（默认为 `\t`） |
| listDelimiter | String | 多值维度的自定义分隔符。 | 否（默认为 ctrl+A） |
| columns | JSON array | 指定数据的列。列的顺序应与数据中列的顺序一致。 | 如果 `findColumnsFromHeader` 为 false 或未设置，则为是 |
| findColumnsFromHeader | Boolean | 如果设置了此项，任务将从标题行中查找列名。请注意，`skipHeaderRows` 会在从标题中查找列名之前生效。例如，如果将 `skipHeaderRows` 设置为 2，并将 `findColumnsFromHeader` 设置为 true，任务将跳过前两行，然后从第三行中提取列信息。如果此项设置为 true，`columns` 将被忽略。 | 否（如果设置了 `columns`，默认为 false；否则为 null） |
| skipHeaderRows | Integer | 如果设置了此项，任务将跳过前 `skipHeaderRows` 行。 | 否（默认为 0） |
| tryParseNumbers| Boolean| 如果设置了此项，任务将尝试依次把数值字符串解析为 long 或 double 数据类型。这种解析也适用于用 `listDelimiter` 分隔的值。如果值无法解析为数字，则保留为字符串。 | 否（默认为 false） |

请务必将 `delimiter` 修改为与数据相符的分隔符。与 CSV 一样，你必须指定列，以及要索引的列子集。

例如：

```json
"ioConfig": {
  "inputFormat": {
    "type": "tsv",
    "columns" : ["timestamp","page","language","user","unpatrolled","newPage","robot","anonymous","namespace","continent","country","region","city","added","deleted","delta"],
    "delimiter":"|"
  },
  ...
}
```

### Lines {#lines}

按如下方式配置 Lines `inputFormat`，以加载面向行的数据，其中每一行被视为单个字段：

| 字段 | 类型 | 说明 | 是否必需 |
|-------|------|-------------|----------|
| type | String | 设置为 `lines`。 | 是 |

Lines 输入格式将输入中的每一行作为 UTF-8 文本读取，并创建一个名为 `line` 的列，以字符串形式包含整行内容。
这适用于以简单形式读取面向行的数据，以便后续处理。

例如：

```json
"ioConfig": {
  "inputFormat": {
    "type": "lines"
  },
  ...
}
```

### ORC {#orc}

要使用 ORC 输入格式，请加载 Druid Orc 扩展（ [`druid-orc-extensions`](../development/extensions-core/orc.md)）。

按如下方式配置 ORC `inputFormat` 以加载 ORC 数据：

| 字段 | 类型 | 说明 | 是否必需 |
|-------|------|-------------|----------|
| type | String | 设置为 `orc`。 | 是 |
| flattenSpec | JSON Object | 指定嵌套 ORC 数据的扁平化配置。仅支持 'path' 表达式（'jq' 和 'tree' 不可用）。更多信息请参阅 [`flattenSpec`](#flattenspec)。 | 否 |
| binaryAsString | Boolean | 指定未在逻辑上标记为字符串的二进制 orc 列是否应被视为 UTF-8 编码的字符串。 | 否（默认为 false） |

例如：

```json
"ioConfig": {
  "inputFormat": {
    "type": "orc",
    "flattenSpec": {
      "useFieldDiscovery": true,
      "fields": [
        {
          "type": "path",
          "name": "nested",
          "expr": "$.path.to.nested"
        }
      ]
    },
    "binaryAsString": false
  },
  ...
}
```

### Parquet {#parquet}

要使用 Parquet 输入格式，请加载 Druid Parquet 扩展（[`druid-parquet-extensions`](../development/extensions-core/parquet.md)）。

按如下方式配置 Parquet `inputFormat` 以加载 Parquet 数据：

| 字段 | 类型 | 说明 | 是否必需 |
|---|---|---|---|
| `type` | String | 设置为 `parquet`。 | 是 |
| `flattenSpec` | JSON Object | 定义 [`flattenSpec`](#flattenspec)，以从 Parquet 文件中提取嵌套值。仅支持 'path' 表达式（'jq' 和 'tree' 不可用）。 | 否（默认会自动发现 'root' 级别的属性） |
| `binaryAsString` | Boolean | 指定未在逻辑上标记为字符串或枚举类型的 bytes parquet 列是否应被视为 UTF-8 编码的字符串。 | 否（默认为 false） |

例如：

```json
"ioConfig": {
  "inputFormat": {
    "type": "parquet",
    "flattenSpec": {
      "useFieldDiscovery": true,
      "fields": [
        {
          "type": "path",
          "name": "nested",
          "expr": "$.path.to.nested"
        }
      ]
    },
    "binaryAsString": false
  },
  ...
}
```

### Avro Stream {#avro-stream}

要使用 Avro Stream 输入格式，请加载 Druid Avro 扩展（[`druid-avro-extensions`](../development/extensions-core/avro.md)）。

有关 Druid 如何处理 Avro 类型的更多信息，请参阅 [Avro 类型](../development/extensions-core/avro.md#avro-types)一节。

按如下方式配置 Avro `inputFormat` 以加载 Avro 数据：

| 字段 | 类型 | 说明 | 是否必需 |
|-------|------|-------------|----------|
|type| String| 设置为 `avro_stream`。 | 是 |
|flattenSpec| JSON Object |定义 [`flattenSpec`](#flattenspec)，以从 Avro 记录中提取嵌套值。仅支持 'path' 表达式（'jq' 不可用）。| 否（默认会自动发现 'root' 级别的属性） |
|`avroBytesDecoder`| JSON Object |指定如何将字节解码为 Avro 记录。 | 是 |
| binaryAsString | Boolean | 指定未在逻辑上标记为字符串或枚举类型的 bytes Avro 列是否应被视为 UTF-8 编码的字符串。 | 否（默认为 false） |

例如：

```json
"ioConfig": {
  "inputFormat": {
    "type": "avro_stream",
    "avroBytesDecoder": {
      "type": "schema_inline",
      "schema": {
        //your schema goes here, for example
        "namespace": "org.apache.druid.data",
        "name": "User",
        "type": "record",
        "fields": [
          { "name": "FullName", "type": "string" },
          { "name": "Country", "type": "string" }
        ]
      }
    },
    "flattenSpec": {
      "useFieldDiscovery": true,
      "fields": [
        {
          "type": "path",
          "name": "someRecord_subInt",
          "expr": "$.someRecord.subInt"
        }
      ]
    },
    "binaryAsString": false
  },
  ...
}
```

##### Avro 字节解码器 {#avro-bytes-decoder}

如果未指定 `type`，avroBytesDecoder 默认为 `schema_repo`。

###### 基于内联 schema 的 Avro 字节解码器 {#inline-schema-based-avro-bytes-decoder}

:::info
 "schema_inline" 解码器使用固定的 schema 读取 Avro 记录，不支持 schema 迁移。如果将来
 可能需要迁移 schema，请考虑使用其他解码器。其他解码器都会使用消息头，
 使解析器能够识别出读取记录所需的正确 Avro schema。
:::

如果所有输入事件都可以使用同一个 schema 读取，就可以使用此解码器。这种情况下，请按如下所述直接在输入任务 JSON 中指定 schema。

```
...
"avroBytesDecoder": {
  "type": "schema_inline",
  "schema": {
    //your schema goes here, for example
    "namespace": "org.apache.druid.data",
    "name": "User",
    "type": "record",
    "fields": [
      { "name": "FullName", "type": "string" },
      { "name": "Country", "type": "string" }
    ]
  }
}
...
```

###### 基于多个内联 schema 的 Avro 字节解码器 {#multiple-inline-schemas-based-avro-bytes-decoder}

如果不同的输入事件可能使用不同的读取 schema，请使用此解码器。这种情况下，请按如下所述直接在输入任务 JSON 中指定 schema。

```
...
"avroBytesDecoder": {
  "type": "multiple_schemas_inline",
  "schemas": {
    //your id -> schema map goes here, for example
    "1": {
      "namespace": "org.apache.druid.data",
      "name": "User",
      "type": "record",
      "fields": [
        { "name": "FullName", "type": "string" },
        { "name": "Country", "type": "string" }
      ]
    },
    "2": {
      "namespace": "org.apache.druid.otherdata",
      "name": "UserIdentity",
      "type": "record",
      "fields": [
        { "name": "Name", "type": "string" },
        { "name": "Location", "type": "string" }
      ]
    },
    ...
    ...
  }
}
...
```

请注意，它本质上是一个从整数 schema ID 到 avro schema 对象的映射。此解析器假定记录采用以下格式：
  第 1 个字节是版本号，必须始终为 1。
  接下来的 4 个字节是使用大端字节序序列化的整数 schema ID。
  其余字节包含序列化的 avro 消息。

##### 基于 SchemaRepo 的 Avro 字节解码器 {#schemarepo-based-avro-bytes-decoder}

此 Avro 字节解码器首先从输入消息字节中提取 `subject` 和 `id`，然后使用它们查找用于从字节中解码 Avro 记录的 Avro schema。详情请参阅 [schema repo](https://github.com/schema-repo/schema-repo)。你需要一个类似 schema repo 的 HTTP 服务来保存 Avro schema。有关在消息生产者端注册 schema 的信息，请参阅 `org.apache.druid.data.input.avro.AvroStreamInputFormatTest#testParse()`。

| 字段 | 类型 | 说明 | 是否必需 |
|-------|------|-------------|----------|
| type | String | 设置为 `schema_repo`。 | 否 |
| subjectAndIdConverter | JSON Object | 指定如何从消息字节中提取 subject 和 id。 | 是 |
| schemaRepository | JSON Object | 指定如何根据 subject 和 id 查找 Avro schema。 | 是 |

###### Avro-1124 Subject 和 Id 转换器 {#avro-1124-subject-and-id-converter}

本节介绍 `schema_repo` Avro 字节解码器中 `subjectAndIdConverter` 对象的格式。

| 字段 | 类型 | 说明 | 是否必需 |
|-------|------|-------------|----------|
| type | String | 设置为 `avro_1124`。 | 否 |
| topic | String | 指定 Kafka 流的 topic。 | 是 |

###### Avro-1124 Schema 仓库 {#avro-1124-schema-repository}

本节介绍 `schema_repo` Avro 字节解码器中 `schemaRepository` 对象的格式。

| 字段 | 类型 | 说明 | 是否必需 |
|-------|------|-------------|----------|
| type | String | 设置为 `avro_1124_rest_client`。 | 否 |
| url | String | 指定 Avro-1124 schema 仓库的端点 URL。 | 是 |

###### 基于 Confluent Schema Registry 的 Avro 字节解码器 {#confluent-schema-registry-based-avro-bytes-decoder}

此 Avro 字节解码器首先从输入消息字节中提取唯一的 `id`，然后使用它在 Schema Registry 中查找用于从字节中解码 Avro 记录的 schema。
详情请参阅 Schema Registry 的[文档](http://docs.confluent.io/current/schema-registry/docs/)和[代码仓库](https://github.com/confluentinc/schema-registry)。

| 字段 | 类型 | 说明 | 是否必需 |
|-------|------|-------------|----------|
| type | String | 设置为 `schema_registry`。 | 否 |
| url | String | 指定 Schema Registry 的 URL 端点。 | 是 |
| capacity | Integer | 指定缓存的最大大小（默认为 Integer.MAX_VALUE）。 | 否 |
| urls | ARRAY\&lt;String\&gt; | 指定多个 Schema Registry 实例的 URL 端点。 | 是（如果未提供 `url`） |
| config | Json | 用于发送为 Schema Registry 配置的其他配置项。可以通过 [DynamicConfigProvider](../operations/dynamic-config-provider.md) 提供。 | 否 |
| headers | Json | 用于向 Schema Registry 发送请求头。可以通过 [DynamicConfigProvider](../operations/dynamic-config-provider.md) 提供。 | 否 |

对于单个 Schema Registry 实例，请使用字段 `url`；对于多个实例，请使用 `urls`。

单个实例：

```json
...
"avroBytesDecoder" : {
   "type" : "schema_registry",
   "url" : <schema-registry-url>
}
...
```

多个实例：

```json
...
"avroBytesDecoder" : {
   "type" : "schema_registry",
   "urls" : [<schema-registry-url-1>, <schema-registry-url-2>, ...],
   "config" : {
        "basic.auth.credentials.source": "USER_INFO",
        "basic.auth.user.info": "fred:letmein",
        "schema.registry.ssl.truststore.location": "/some/secrets/kafka.client.truststore.jks",
        "schema.registry.ssl.truststore.password": "<password>",
        "schema.registry.ssl.keystore.location": "/some/secrets/kafka.client.keystore.jks",
        "schema.registry.ssl.keystore.password": "<password>",
        "schema.registry.ssl.key.password": "<password>",
        "schema.registry.ssl.key.password",
       ... 
   },
   "headers": {
       "traceID" : "b29c5de2-0db4-490b-b421",
       "timeStamp" : "1577191871865",
       "druid.dynamic.config.provider":{
            "type":"mapString", 
            "config":{
                 "registry.header.prop.1":"value.1", 
                 "registry.header.prop.2":"value.2"
                 }
            }
       ...
    }
}
...
```

###### 解析异常 {#parse-exceptions}

读取记录时出现的以下错误会被视为解析异常，可以通过 `maxParseExceptions` 和 `maxSavedParseExceptions` 等摄取任务配置对其进行限制和记录：

- 由于配置错误或记录损坏（schema ID 无效）而无法获取 schema
- 无法解码 Avro 消息

### Avro OCF {#avro-ocf}

要加载 Avro OCF 输入格式，请加载 Druid Avro 扩展（[`druid-avro-extensions`](../development/extensions-core/avro.md)）。

有关 Druid 如何处理 Avro 类型，请参阅 [Avro 类型](../development/extensions-core/avro.md#avro-types)一节。

按如下方式配置 Avro OCF `inputFormat` 以加载 Avro OCF 数据：

| 字段 | 类型 | 说明                                                                                                                                                 | 是否必需 |
|-------|------|-------------------------------------------------------------------------------------------------------------------------------------------------------------|----------|
|type| String| 设置为 `avro_ocf`。                                                                                                                                    | 是 |
|flattenSpec| JSON Object | 定义 [`flattenSpec`](#flattenspec)，以从 Avro 记录中提取嵌套值。仅支持 'path' 表达式（'jq' 和 'tree' 不可用）。 | 否（默认会自动发现 'root' 级别的属性） |
|schema| JSON Object | 定义解析 Avro 记录时使用的读取 schema。在解析多个版本的 Avro OCF 文件数据时非常有用。                           | 否（默认使用 OCF 文件中包含的写入 schema 进行解码） |
| binaryAsString | Boolean | 指定未在逻辑上标记为字符串或枚举类型的 bytes parquet 列是否应被视为 UTF-8 编码的字符串。                   | 否（默认为 false） |

例如：

```json
"ioConfig": {
  "inputFormat": {
    "type": "avro_ocf",
    "flattenSpec": {
      "useFieldDiscovery": true,
      "fields": [
        {
          "type": "path",
          "name": "someRecord_subInt",
          "expr": "$.someRecord.subInt"
        }
      ]
    },
    "schema": {
      "namespace": "org.apache.druid.data.input",
      "name": "SomeDatum",
      "type": "record",
      "fields" : [
        { "name": "timestamp", "type": "long" },
        { "name": "eventType", "type": "string" },
        { "name": "id", "type": "long" },
        { "name": "someRecord", "type": {
          "type": "record", "name": "MySubRecord", "fields": [
            { "name": "subInt", "type": "int"},
            { "name": "subLong", "type": "long"}
          ]
        }}]
    },
    "binaryAsString": false
  },
  ...
}
```

### Protobuf {#protobuf}

:::info
 要使用 Protobuf 输入格式，需要引入 [`druid-protobuf-extensions`](../development/extensions-core/protobuf.md) 扩展。
:::

按如下方式配置 Protobuf `inputFormat` 以加载 Protobuf 数据：

| 字段 | 类型 | 说明 | 是否必需 |
|---|---|---|---|
| `type` | String | 设置为 `protobuf`。 | 是 |
| `flattenSpec` | JSON Object | 定义 [`flattenSpec`](#flattenspec)，以从 Protobuf 记录中提取嵌套值。请注意，仅支持 'path' 表达式（'jq' 和 'tree' 不可用）。 | 否（默认会自动发现 'root' 级别的属性） |
| `protoBytesDecoder` | JSON Object | 指定如何将字节解码为 Protobuf 记录。 | 是 |

例如：

```json
"ioConfig": {
  "inputFormat": {
    "type": "protobuf",
    "protoBytesDecoder": {
      "type": "file",
      "descriptor": "file:///tmp/metrics.desc",
      "protoMessageType": "Metrics"
    }
    "flattenSpec": {
      "useFieldDiscovery": true,
      "fields": [
        {
          "type": "path",
          "name": "someRecord_subInt",
          "expr": "$.someRecord.subInt"
        }
      ]
    }
  },
  ...
}
```

### Kafka {#kafka}

`kafka` 输入格式除了可以解析 Kafka 消息值（payload）的内容外，还可以解析 Kafka 元数据字段。
该格式只应在从 Apache Kafka 摄取数据时使用。

`kafka` 输入格式包装了用于解析消息值的输入格式，并在其输出的数据中补充 Kafka 事件时间戳、topic 名称、事件头，以及 key 字段，key 字段本身也可以使用任意可用的输入格式进行解析。

如果消息值中的列名与根据元数据创建的列名发生冲突，以消息值为准。
这样可以确保在将 Kafka 摄取升级为使用 Kafka 输入格式时（将原有的输入格式设置为 `valueFormat`），不会丢失任何消息值数据。

按如下方式配置 Kafka `inputFormat`：

| 字段 | 类型 | 说明 | 是否必需 | 默认值 |
|-------|------|-------------|----------|---------|
| `type` | String | 设置为 `kafka`。 | 是 ||
| `valueFormat` | [InputFormat](#input-format) | 用于解析 Kafka 消息值的[输入格式](#input-format)。 | 是 ||
| `timestampColumnName` | String | Kafka 时间戳列的名称。| 否 |`kafka.timestamp`|
| `topicColumnName` | String |Kafka topic 列的名称。将多个 topic 的数据摄取到同一个数据源时，此字段非常有用。| 否 |`kafka.topic`|
| `headerColumnPrefix` | String | 所有消息头列的自定义前缀。 | 否 | `kafka.header`|
| `headerFormat` | Object | 指定如何解析 Kafka 消息头。支持 String 类型。由于 Kafka 消息头的值是字节，解析器会将其解码为 UTF-8 编码的字符串。要改变这一行为，请根据编码方式实现自己的解析器，并将 `KafkaStringHeaderFormat` 中的 `encoding` 类型修改为与自定义实现相匹配。有关支持的编码格式，请参阅[消息头格式](#header-format)。| 否 ||
| `keyFormat` | [InputFormat](#input-format) | 用于解析 Kafka key 的[输入格式](#input-format)。它只处理 `inputFormat` 字段的第一项。如果 key 值是简单字符串，可以使用 `tsv` 格式来解析。请注意，对于 `tsv`、`csv` 和 `regex` 格式，需要提供 `columns` 数组才能构成有效的输入格式。只会使用其中的第一列，并且其名称会被忽略，改用 `keyColumnName`。 | 否 ||
| `keyColumnName` | String | Kafka key 列的名称。| 否 |`kafka.key`|
| `partitionColumnName` | String | Kafka 分区号列的名称。 | 否 | `kafka.partition` |
| `offsetColumnName` | String | Kafka 记录offset列的名称。摄取此列后，可以在 `transformSpec` 中按offset进行过滤，这对于从特定offset范围恢复数据非常有用。 | 否 | `kafka.offset` |

#### 消息头格式 {#header-format}

`headerFormat` 支持以下编码格式：
   - `ISO-8859-1`：ISO 拉丁字母表 1 号，即 ISO-LATIN-1。
   - `US-ASCII`：7 位 ASCII，也称为 ISO646-US，即 Unicode 字符集中的基本拉丁字母区块。
   - `UTF-8`：8 位 UCS 转换格式。
   - `UTF-16`：16 位 UCS 转换格式，字节序由可选的字节顺序标记确定。
   - `UTF-16BE`：16 位 UCS 转换格式，大端字节序。
   - `UTF-16LE`：16 位 UCS 转换格式，小端字节序。
- `headerColumnPrefix`：为 Kafka 消息头指定前缀，以避免与消息值中的列发生冲突。默认值为 `kafka.header.`。

#### 示例 {#example}

使用 `{ "type": "json" }` 作为输入格式时，只会解析消息值。
如果除了消息值之外还要解析 Kafka 元数据，请使用 `kafka` 输入格式。

例如，假设有一条表示开发环境中一次编辑操作的 Kafka 消息，其结构如下：

- **Kafka 时间戳**：`1680795276351`
- **Kafka topic**：`wiki-edits`
- **Kafka 分区**：`0`
- **Kafka offset**：`12345`
- **Kafka 消息头**：
  - `env=development`
  - `zone=z1`
- **Kafka key**：`wiki-edit`
- **Kafka 消息值**：`{"channel":"#sv.wikipedia","timestamp":"2016-06-27T00:00:11.080Z","page":"Salo Toraut","delta":31,"namespace":"Main"}`

你可以按如下方式进行配置：

```json
"ioConfig": {
  "inputFormat": {
    "type": "kafka",
    "valueFormat": {
      "type": "json"
    },
    "timestampColumnName": "kafka.timestamp",
    "topicColumnName": "kafka.topic",
    "headerFormat": {
      "type": "string",
      "encoding": "UTF-8"
    },
    "headerColumnPrefix": "kafka.header.",
    "keyFormat": {
      "type": "tsv",
      "findColumnsFromHeader": false,
      "columns": ["x"]
    },
    "keyColumnName": "kafka.key",
    "partitionColumnName": "kafka.partition",
    "offsetColumnName": "kafka.offset"
  }
}
```

示例消息的解析结果如下：

```json
{
  "channel": "#sv.wikipedia",
  "timestamp": "2016-06-27T00:00:11.080Z",
  "page": "Salo Toraut",
  "delta": 31,
  "namespace": "Main",
  "kafka.timestamp": 1680795276351,
  "kafka.topic": "wiki-edits",
  "kafka.header.env": "development",
  "kafka.header.zone": "z1",
  "kafka.key": "wiki-edit",
  "kafka.partition": 0,
  "kafka.offset": 12345
}
```

如果希望使用 `kafka.timestamp` 作为 Druid 的主时间戳（`__time`），请在 `timestampSpec` 中将其指定为 `column` 的值：

```json
"timestampSpec": {
  "column": "kafka.timestamp",
  "format": "millis"
}
```

同样，如果希望使用从 Kafka 消息头中提取的时间戳：

```json
"timestampSpec": {
  "column": "kafka.header.myTimestampHeader",
  "format": "millis"
}
```

最后，将这些 Kafka 元数据列添加到 `dimensionsSpec` 中，或者将 `dimensionsSpec` 设置为自动检测列。

以下 supervisor 规范演示了如何将 Kafka 消息头、key、时间戳和 topic 摄取为 Druid 维度：

<details>
<summary>点击查看示例</summary>

```json
{
  "type": "kafka",
  "spec": {
    "ioConfig": {
      "type": "kafka",
      "consumerProperties": {
        "bootstrap.servers": "localhost:9092"
      },
      "topic": "wiki-edits",
      "inputFormat": {
        "type": "kafka",
        "valueFormat": {
          "type": "json"
        },
        "headerFormat": {
          "type": "string"
        },
        "keyFormat": {
          "type": "tsv",
          "findColumnsFromHeader": false,
          "columns": ["x"]
        }
      },
      "useEarliestOffset": true
    },
    "dataSchema": {
      "dataSource": "wikiticker",
      "timestampSpec": {
        "column": "timestamp",
        "format": "posix"
      },
      "dimensionsSpec":  "dimensionsSpec": {
        "useSchemaDiscovery": true,
        "includeAllDimensions": true
      },
      "granularitySpec": {
        "queryGranularity": "none",
        "rollup": false,
        "segmentGranularity": "day"
      }
    },
    "tuningConfig": {
      "type": "kafka"
    }
  }
}
```
</details>

Druid 摄取数据后，你可以按如下方式查询 Kafka 元数据列：

```sql
SELECT
  "kafka.header.env",
  "kafka.key",
  "kafka.partition",
  "kafka.offset",
  "kafka.timestamp",
  "kafka.topic"
FROM "wikiticker"
```

该查询返回：

| `kafka.header.env` | `kafka.key` | `kafka.partition` | `kafka.offset` | `kafka.timestamp` | `kafka.topic` |
|--------------------|-----------|-------------------|----------------|---------------|---------------|
| `development`      |`wiki-edit`|`0`|`12345`| `1680795276351`| `wiki-edits`  |

### Kinesis {#kinesis}

`kinesis` 输入格式除了可以解析 Kinesis 记录值（payload）的内容外，还可以解析 Kinesis 元数据字段。
该格式只应在从 Kinesis 摄取数据时使用。

`kinesis` 输入格式包装了用于解析记录值的输入格式，并在其输出的数据中补充 Kinesis 事件时间戳和分区键，即 Kinesis 记录中的 `ApproximateArrivalTimestamp ` 和 `PartitionKey` 字段。

如果记录值中的列名与根据元数据创建的列名发生冲突，以记录值为准。
这样可以确保在将 Kinesis 摄取升级为使用 Kinesis 输入格式时（将原有的输入格式设置为 `valueFormat`），不会丢失任何记录值数据。

按如下方式配置 Kinesis `inputFormat`：

| 字段 | 类型 | 说明                                                                                                                                       | 是否必需 | 默认值             |
|-------|------|---------------------------------------------------------------------------------------------------------------------------------------------------|----------|---------------------|
| `type` | String | 设置为 `kinesis`。 | 是 ||
| `valueFormat` | [InputFormat](#input-format) | 用于解析 Kinesis 记录值的[输入格式](#input-format)。 | 是 ||
| `partitionKeyColumnName` | String | Kinesis 分区键列的名称。将多个分区的数据摄取到同一个数据源时，此字段非常有用。 | 否 | `kinesis.partitionKey` |
| `timestampColumnName` | String | Kinesis 时间戳列的名称。 | 否 | `kinesis.timestamp` |

#### 示例 {#example-1}

使用 `{ "type": "json" }` 作为输入格式时，只会解析记录值。
如果除了记录值之外还要解析 Kinesis 元数据，请使用 `kinesis` 输入格式。

例如，假设有一条表示开发环境中一次编辑操作的 Kinesis 记录，其结构如下：

- **Kinesis 时间戳**：`1680795276351`
- **Kinesis 分区键**：`partition-1`
- **Kinesis 记录值**：`{"channel":"#sv.wikipedia","timestamp":"2016-06-27T00:00:11.080Z","page":"Salo Toraut","delta":31,"namespace":"Main"}`

你可以按如下方式进行配置：

```json
{
  "ioConfig": {
    "inputFormat": {
      "type": "kinesis",
      "valueFormat": {
        "type": "json"
      },
      "timestampColumnName": "kinesis.timestamp",
      "partitionKeyColumnName": "kinesis.partitionKey"
    }
  }
}
```

示例记录的解析结果如下：

```json
{
  "channel": "#sv.wikipedia",
  "timestamp": "2016-06-27T00:00:11.080Z",
  "page": "Salo Toraut",
  "delta": 31,
  "namespace": "Main",
  "kinesis.timestamp": 1680795276351,
  "kinesis.partitionKey": "partition-1"
}
```

如果希望使用 `kinesis.timestamp` 作为 Druid 的主时间戳（`__time`），请在 `timestampSpec` 中将其指定为 `column` 的值：

```json
"timestampSpec": {
  "column": "kinesis.timestamp",
  "format": "millis"
}
```

最后，将这些 Kinesis 元数据列添加到 `dimensionsSpec` 中，或者将 `dimensionsSpec` 设置为自动检测列。

以下 supervisor 规范演示了如何将 Kinesis 时间戳和分区键摄取为 Druid 维度：

<details>
<summary>点击查看示例</summary>

```json
{
  "type": "kinesis",
  "spec": {
    "ioConfig": {
      "type": "kinesis",
      "consumerProperties": {
        "bootstrap.servers": "localhost:9092"
      },
      "topic": "wiki-edits",
      "inputFormat": {
        "type": "kinesis",
        "valueFormat": {
          "type": "json"
        },
        "headerFormat": {
          "type": "string"
        },
        "keyFormat": {
          "type": "tsv",
          "findColumnsFromHeader": false,
          "columns": ["x"]
        }
      },
      "useEarliestOffset": true
    },
    "dataSchema": {
      "dataSource": "wikiticker",
      "timestampSpec": {
        "column": "timestamp",
        "format": "posix"
      },
      "dimensionsSpec": {
        "useSchemaDiscovery": true,
        "includeAllDimensions": true
      },
      "granularitySpec": {
        "queryGranularity": "none",
        "rollup": false,
        "segmentGranularity": "day"
      }
    },
    "tuningConfig": {
      "type": "kinesis"
    }
  }
}
```
</details>

Druid 摄取数据后，你可以按如下方式查询 Kinesis 元数据列：

```sql
SELECT
  "kinesis.timestamp",
  "kinesis.partitionKey"
FROM "wikiticker"
```

该查询返回：

| `kinesis.timestamp` | `kinesis.topic` |
|---------------------|-----------------|
| `1680795276351`     | `partition-1`   |

## FlattenSpec {#flattenspec}

你可以使用 `flattenSpec` 对象来扁平化嵌套数据，作为 Druid [嵌套列](../querying/nested-columns.md)功能的替代方案，也可以用于该功能不支持的嵌套输入格式。它是 `inputFormat` 对象中的一个对象。

有关在 Apache Druid 列中以 `COMPLEX<json>` 数据类型摄取和存储嵌套数据的信息，请参阅[嵌套列](../querying/nested-columns.md)。

按如下方式配置 `flattenSpec`：

| 字段 | 说明 | 默认值 |
|-------|-------------|---------|
| useFieldDiscovery | 如果为 true，则将所有根级字段都视为可供 [`timestampSpec`](./ingestion-spec.md#timestampspec)、[`transformSpec`](./ingestion-spec.md#transformspec)、[`dimensionsSpec`](./ingestion-spec.md#dimensionsspec) 和 [`metricsSpec`](./ingestion-spec.md#metricsspec) 使用的字段。<br /><br />如果为 false，则只有显式指定的字段（参见 `fields`）可供使用。 | `true` |
| fields | 指定需要的字段以及访问这些字段的方式。更多详情请参阅[字段扁平化规范](#field-flattening-specifications)。 | `[]` |

例如：

```json
"flattenSpec": {
  "useFieldDiscovery": true,
  "fields": [
    { "name": "baz", "type": "root" },
    { "name": "foo_bar", "type": "path", "expr": "$.foo.bar" },
    { "name": "foo_other_bar", "type": "tree", "nodes": ["foo", "other", "bar"] },
    { "name": "first_food", "type": "jq", "expr": ".thing.food[1]" }
  ]
}
```

Druid 读取输入数据记录后，会先应用 flattenSpec，然后再应用 [`timestampSpec`](./ingestion-spec.md#timestampspec)、[`transformSpec`](./ingestion-spec.md#transformspec)、[`dimensionsSpec`](./ingestion-spec.md#dimensionsspec) 或 [`metricsSpec`](./ingestion-spec.md#metricsspec) 等其他规范。  这样一来，就可以从扁平化后的数据中提取时间戳，也可以在转换、维度列表以及生成指标时引用扁平化后的数据。

只有支持嵌套的[数据格式](data-formats.md)才支持扁平化，包括 `avro`、`json`、`orc` 和 `parquet`。

### 字段扁平化规范 {#field-flattening-specifications}

`fields` 列表中的每一项可以包含以下组成部分：

| 字段 | 说明 | 默认值 |
|-------|-------------|---------|
| type | 可选值如下：<br /><br /><ul><li>`root`：引用记录根级别的字段。只有在 `useFieldDiscovery` 为 false 时才真正有用。</li><li>`path`：使用 [JsonPath](https://github.com/jayway/JsonPath) 表示法引用字段。大多数支持嵌套的数据格式都支持该类型，包括 `avro`、`json`、`orc` 和 `parquet`。</li><li>`jq`：使用 [jackson-jq](https://github.com/eiiches/jackson-jq) 表示法引用字段。仅 `json` 格式支持。</li><li>`tree`：从记录根级别开始引用嵌套字段。如果只需要简单的层级读取，它比 `path` 或 `jq` 更实用、更高效。仅 `json` 格式支持。</li></ul> | 无（必需） |
| name | 扁平化后的字段名称。[`timestampSpec`](./ingestion-spec.md#timestampspec)、[`transformSpec`](./ingestion-spec.md#transformspec)、[`dimensionsSpec`](./ingestion-spec.md#dimensionsspec) 和 [`metricsSpec`](./ingestion-spec.md#metricsspec) 可以引用该名称。| 无（必需） |
| expr | 扁平化时用于访问字段的表达式。对于 `path` 类型，应为 [JsonPath](https://github.com/jayway/JsonPath)。对于 `jq` 类型，应为 [jackson-jq](https://github.com/eiiches/jackson-jq) 表示法。对于其他类型，此参数会被忽略。 | 无（`path` 和 `jq` 类型必需） |
| nodes | 仅适用于 `tree` 类型。扁平化时用于访问字段的多表达式字段，表示要读取的字段名层级。对于其他类型，不得提供此参数。 | 无（`tree` 类型必需） |

### 扁平化注意事项 {#notes-on-flattening}

- 为方便起见，定义根级字段时，可以只用字符串定义字段名，而不必使用 JSON 对象。例如，`{"name": "baz", "type": "root"}` 等价于 `"baz"`。
- 启用 `useFieldDiscovery` 时，只会自动检测根级别中与 Druid 支持的数据类型相对应的“简单”字段，包括字符串、数字，以及字符串或数字的列表。其他类型不会被自动检测，必须在 `fields` 列表中显式指定。
- 不允许出现重复的字段 `name`，否则会抛出异常。
- 如果启用了 `useFieldDiscovery`，那么与 `fields` 列表中已定义字段同名的已发现字段会被跳过，而不会被重复添加。
- [JSONPath evaluator](https://jsonpath.com/) 可用于测试 `path` 类型的表达式。
- jackson-jq 支持完整 [jq](https://stedolan.github.io/jq/) 语法的一个子集。  详情请参阅 [jackson-jq 文档](https://github.com/eiiches/jackson-jq)。
- [JsonPath](https://github.com/jayway/JsonPath) 支持许多函数，但目前 Druid 并不支持其中的所有函数。下表列出了当前支持的 JsonPath 函数及其对应的数据格式。另请注意这些函数的输出数据类型。

  | 函数   | 说明                                                         | 输出类型 | json | orc | avro | parquet |
  | :----------| :------------------------------------------------------------------ |:----------- |:-----|:----|:-----|:-----|
  | min()      | 返回数字数组中的最小值                       | Double      | &#10003;  |  &#10003;   |   &#10003;   |  &#10003;   |
  | max()      | 返回数字数组中的最大值                       | Double      | &#10003;  |  &#10003;   |   &#10003;   |  &#10003;   |
  | avg()      | 返回数字数组的平均值                   | Double      | &#10003;  |  &#10003;   |   &#10003;   |  &#10003;   |
  | stddev()   | 返回数字数组的标准差        | Double      | &#10003;  |  &#10003;   |   &#10003;   |  &#10003;   |
  | length()   | 返回数组的长度                                     | Integer     | &#10003;  |  &#10003;   |   &#10003;   |  &#10003;   |
  | sum()      | 返回数字数组的总和                       | Double      | &#10003;  |  &#10003;   |   &#10003;   |  &#10003;   |
  | concat(X)  | 返回路径输出与新元素拼接后的结果  | 与输入相同  | &#10003;  |  &#10007;   |   &#10007;   | &#10007;   |
  | append(X)  | 向 json path 输出数组中添加一个元素                           | 与输入相同  | &#10003;  |  &#10007;   |   &#10007;   | &#10007;   |
  | keys()     | 返回属性键（可替代末尾的波浪号 ~）    | Set\&lt;E\&gt;      | &#10007;  |  &#10007;   |   &#10007;   | &#10007;   |
