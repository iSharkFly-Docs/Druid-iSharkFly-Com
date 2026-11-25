---
title: "嵌套列"
sidebar_label: "嵌套列"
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

# 嵌套列

Apache&circledR; Druid 支持将嵌套数据结构直接存储在 `COMPLEX<json>` 列中。`COMPLEX<json>` 列会以 JSON 格式保存一份结构化数据的副本，同时为嵌套的基本类型值&mdash;&mdash;STRING、LONG 和 DOUBLE 类型，以及由 STRING、LONG 和 DOUBLE 值组成的 ARRAY&mdash;&mdash;建立专门的内部列和索引。借助经过优化的[虚拟列](./virtual-columns.md#nested-field-virtual-column)，Druid 读取和过滤这些值的速度可以与标准的 Druid LONG、DOUBLE 和 STRING 列相当。

借助 Druid 的 [SQL JSON 函数](./sql-json-functions.md)，你可以在 SQL 查询中提取、转换和创建 `COMPLEX<json>` 值，并在合适的场景下使用专门的虚拟列。你也可以通过[表达式虚拟列](./virtual-columns.md#expression-virtual-column)在[原生查询](./querying.md)中使用 [JSON 嵌套列函数](math-expr.md#json-functions)，或者在原生摄取中通过 [`transformSpec`](../ingestion/ingestion-spec.md#transformspec) 使用这些函数。

在基于 SQL 的摄取中，你可以在 INSERT 和 REPLACE 语句里使用 JSON 函数；在原生摄取中，则可以在 `transformSpec` 里使用它们，以此替代通过 [`flattenSpec`](../ingestion/data-formats.md#flattenspec) 对象“扁平化”嵌套数据的做法。

以 `COMPLEX<json>` 摄取的列会根据实际处理的数据自动优化，存储为最合适的物理列。例如，如果处理的数据只有 LONG 值，Druid 会存储为 LONG 列；如果数据由数组组成，则存储为 ARRAY 列；一般情况下，如果数据确实是嵌套结构，则存储为 `COMPLEX<json>`。[“类型感知”schema 发现](../ingestion/schema-design.md#type-aware-schema-discovery)也基于同样的功能实现。

Druid 支持直接摄取以下格式的嵌套数据：JSON、Parquet、Avro、ORC、Protobuf。

## 嵌套数据示例 {#example-nested-data}

本文中的示例使用 [`nested_example_data.json`](https://static.imply.io/data/nested_example_data.json) 中的 JSON 数据。该文件是一个简单的模拟订单跟踪与发货表。

格式化输出后，`nested_example_data` 中的一行示例数据如下所示：

```json
{
    "time":"2022-6-14T10:32:08Z",
    "product":"Keyboard",
    "department":"Computers",
    "shipTo":{
        "firstName": "Sandra",
        "lastName": "Beatty",
        "address": {
            "street": "293 Grant Well",
            "city": "Loischester",
            "state": "FL",
            "country": "TV",
            "postalCode": "88845-0066"
        },
        "phoneNumbers": [
            {"type":"primary","number":"1-788-771-7028 x8627" },
            {"type":"secondary","number":"1-460-496-4884 x887"}
        ]
    },
    "details"{"color":"plum","price":"40.00"}
}
```

## 原生批量摄取 {#native-batch-ingestion}

在原生批量摄取中，你可以使用 [SQL JSON 函数](./sql-json-functions.md)提取嵌套数据，以此替代 [`flattenSpec`](../ingestion/data-formats.md#flattenspec) 输入格式。

要将某个维度配置为嵌套数据类型，请在摄取规范的 `dimensionsSpec` 属性中，为 `dimensions` 列表里的该维度指定 `json` 类型。

例如，下面的摄取规范让 Druid 将 `shipTo` 和 `details` 作为 JSON 类型的嵌套维度进行摄取：

```json
{
  "type": "index_parallel",
  "spec": {
    "ioConfig": {
      "type": "index_parallel",
      "inputSource": {
        "type": "http",
        "uris": [
          "https://static.imply.io/data/nested_example_data.json"
        ]
      },
      "inputFormat": {
        "type": "json"
      }
    },
    "dataSchema": {
      "granularitySpec": {
        "segmentGranularity": "day",
        "queryGranularity": "none",
        "rollup": false
      },
      "dataSource": "nested_data_example",
      "timestampSpec": {
        "column": "time",
        "format": "auto"
      },
      "dimensionsSpec": {
        "dimensions": [
          "product",
          "department",
          {
            "type": "json",
            "name": "shipTo"
          },
          {
            "type": "json",
            "name": "details"
          }
        ]
      },
      "transformSpec": {}
    },
    "tuningConfig": {
      "type": "index_parallel",
      "partitionsSpec": {
        "type": "dynamic"
      }
    }
  }
}
```

### 在批量摄取期间转换数据 {#transform-data-during-batch-ingestion}

你可以使用 [SQL JSON 函数](./sql-json-functions.md)转换嵌套数据，并在摄取规范中引用转换后的数据。

为此，需要在摄取规范 `transformSpec` 对象的 `transforms` 列表中定义输出名称和表达式。

例如，下面的摄取规范从 `shipTo` 中提取 `firstName`、`lastName` 和 `address`，并创建一个包含 `product`、`details` 和 `department` 的组合 JSON 对象。

```json
{
  "type": "index_parallel",
  "spec": {
    "ioConfig": {
      "type": "index_parallel",
      "inputSource": {
        "type": "http",
        "uris": [
          "https://static.imply.io/data/nested_example_data.json"
        ]
      },
      "inputFormat": {
        "type": "json"
      }
    },
    "dataSchema": {
      "granularitySpec": {
        "segmentGranularity": "day",
        "queryGranularity": "none",
        "rollup": false
      },
      "dataSource": "nested_data_transform_example",
      "timestampSpec": {
        "column": "time",
        "format": "auto"
      },
      "dimensionsSpec": {
        "dimensions": [
          "firstName",
          "lastName",
          {
            "type": "json",
            "name": "address"
          },
          {
            "type": "json",
            "name": "productDetails"
          }
        ]
      },
      "transformSpec": {
        "transforms":[
            { "type":"expression", "name":"firstName", "expression":"json_value(shipTo, '$.firstName')"},
            { "type":"expression", "name":"lastName", "expression":"json_value(shipTo, '$.lastName')"},
            { "type":"expression", "name":"address", "expression":"json_query(shipTo, '$.address')"},
            { "type":"expression", "name":"productDetails", "expression":"json_object('product', product, 'details', details, 'department', department)"}
        ]
      }
    },
    "tuningConfig": {
      "type": "index_parallel",
      "partitionsSpec": {
        "type": "dynamic"
      }
    }
  }
}
```

## 基于 SQL 的摄取 {#sql-based-ingestion}

要通过基于 SQL 的摄取来摄取嵌套数据，请在定义行签名时将 `type` 的值指定为 `COMPLEX<json>`&mdash;&mdash;如下面示例摄取规范中的 `shipTo` 和 `details`：

![基于 SQL 的摄取](../en/assets/nested-msq-ingestion.png)

```sql
REPLACE INTO msq_nested_data_example OVERWRITE ALL
SELECT
  TIME_PARSE("time") as __time,
  product,
  department,
  shipTo,
  details
FROM (
  SELECT * FROM
  TABLE(
    EXTERN(
      '{"type":"http","uris":["https://static.imply.io/data/nested_example_data.json"]}',
      '{"type":"json"}',
      '[{"name":"time","type":"string"},{"name":"product","type":"string"},{"name":"department","type":"string"},{"name":"shipTo","type":"COMPLEX<json>"},{"name":"details","type":"COMPLEX<json>"}]'
    )
  )
)
PARTITIONED BY ALL
```

## 流式摄取 {#streaming-ingestion}

你可以使用[流式方式](../ingestion/index.md#streaming)将嵌套数据摄取到 Druid 中&mdash;&mdash;例如从 Kafka topic 摄取。

在[定义 supervisor 规范](../ingestion/supervisor.md#start-a-supervisor)时，为每个嵌套列添加一个类型为 `json` 的维度。例如，下面这个来自 [Kafka 摄取教程](../tutorials/tutorial-kafka.md)的 supervisor 规范，为数据源 `kttm-kafka` 中的嵌套列 `event`、`agent` 和 `geo_ip` 定义了维度。

```json
{
   "type": "kafka",
   "spec": {
      "ioConfig": {
         "type": "kafka",
         "consumerProperties": {
           "bootstrap.servers": "localhost:9092"
      },
      "topic": "kttm",
      "inputFormat": {
         "type": "json"
      },
      "useEarliestOffset": true
   },
   "tuningConfig": {
     "type": "kafka"
   },
   "dataSchema": {
      "dataSource": "kttm-kafka",
      "timestampSpec": {
         "column": "timestamp",
         "format": "iso"
      },
      "dimensionsSpec": {
         "dimensions": [
            "session",
             "number",
             "client_ip",
             "language",
             "adblock_list",
             "app_version",
             "path",
             "loaded_image",
             "referrer",
             "referrer_host",
             "server_ip",
             "screen",
             "window",
             {
               "type": "long",
               "name": "session_length"
             },
             "timezone",
             "timezone_offset",
             {
               "type": "json",
               "name": "event"
             },
             {
               "type": "json",
               "name": "agent"
             },
             {
               "type": "json",
               "name": "geo_ip"
             }
           ]
         },
      "granularitySpec": {
         "queryGranularity": "none",
         "rollup": false,
         "segmentGranularity": "day"
      }
    }
  }
}
```


[Kafka 教程](../tutorials/tutorial-kafka.md)会逐步引导你将示例嵌套数据加载到 Kafka topic 中，然后再将这些数据摄取到 Druid。

### 在基于 SQL 的摄取期间转换数据 {#transform-data-during-sql-based-ingestion}

你可以在摄取查询中使用 [SQL JSON 函数](./sql-json-functions.md)转换嵌套数据。

例如，下面的摄取查询是[前面批量示例](#transform-data-during-batch-ingestion)的 SQL 版本&mdash;&mdash;它从 `shipTo` 中提取 `firstName`、`lastName` 和 `address`，并创建一个包含 `product`、`details` 和 `department` 的组合 JSON 对象。

![基于 SQL 的摄取](../en/assets/nested-msq-ingestion-transform.png)

```sql
REPLACE INTO msq_nested_data_transform_example OVERWRITE ALL
SELECT
  TIME_PARSE("time") as __time,
  JSON_VALUE(shipTo, '$.firstName') as firstName,
  JSON_VALUE(shipTo, '$.lastName') as lastName,
  JSON_QUERY(shipTo, '$.address') as address,
  JSON_OBJECT('product':product,'details':details, 'department':department) as productDetails
FROM (
  SELECT * FROM
  TABLE(
    EXTERN(
      '{"type":"http","uris":["https://static.imply.io/data/nested_example_data.json"]}',
      '{"type":"json"}',
      '[{"name":"time","type":"string"},{"name":"product","type":"string"},{"name":"department","type":"string"},{"name":"shipTo","type":"COMPLEX<json>"},{"name":"details","type":"COMPLEX<json>"}]'
    )
  )
)
PARTITIONED BY ALL
```

## 将 JSON 字符串摄取为 COMPLEX\&lt;json\&gt; {#ingest-a-json-string-as-complex-json}

如果源数据中包含序列化的 JSON 字符串，可以按以下方式将其摄取为 `COMPLEX<JSON>`：
- 在原生批量摄取中，在 `transformSpec` 的 `transform` 对象里调用 `parse_json` 函数。
- 在基于 SQL 的摄取中，在 SELECT 语句里使用 PARSE_JSON 关键字将字符串值转换为 JSON。
- 如果担心数据中可能包含无效的 JSON，原生批量摄取可以使用 `try_parse_json`，基于 SQL 的摄取可以使用 `TRY_PARSE_JSON`。当列中不是有效的 JSON 时，Druid 会插入 null 值。

如果使用的是 `tsv` 这类文本输入格式，则必须用这种方法将数据摄取到 `COMPLEX<json>` 列中。

例如，来看示例数据集中下面这一行反序列化后的数据：

```
{"time": "2022-06-13T10:10:35Z", "product": "Bike", "department":"Sports", "shipTo":"{\"firstName\": \"Henry\",\"lastName\": \"Wuckert\",\"address\": {\"street\": \"5643 Jan Walk\",\"city\": \"Lake Bridget\",\"state\": \"HI\",\"country\":\"ME\",\"postalCode\": \"70204-2939\"},\"phoneNumbers\": [{\"type\":\"primary\",\"number\":\"593.475.0449 x86733\" },{\"type\":\"secondary\",\"number\":\"638-372-1210\"}]}", "details":"{\"color\":\"ivory\", \"price\":955.00}"}
```

下面的示例演示了如何将 `shipTo` 和 `details` 列既以字符串类型摄取，又以 `COMPLEX<json>` 类型摄取到 `shipTo_parsed` 和 `details_parsed` 列中。

<Tabs :tabs='[{"label":"SQL","value":"1"},{"label":"原生批量","value":"2"}]'>
<TabItem value="1">

```
REPLACE INTO deserialized_example OVERWRITE ALL
WITH source AS (SELECT * FROM TABLE(
  EXTERN(
    '{"type":"inline","data":"{\"time\": \"2022-06-13T10:10:35Z\", \"product\": \"Bike\", \"department\":\"Sports\", \"shipTo\":\"{\\\"firstName\\\": \\\"Henry\\\",\\\"lastName\\\": \\\"Wuckert\\\",\\\"address\\\": {\\\"street\\\": \\\"5643 Jan Walk\\\",\\\"city\\\": \\\"Lake Bridget\\\",\\\"state\\\": \\\"HI\\\",\\\"country\\\":\\\"ME\\\",\\\"postalCode\\\": \\\"70204-2939\\\"},\\\"phoneNumbers\\\": [{\\\"type\\\":\\\"primary\\\",\\\"number\\\":\\\"593.475.0449 x86733\\\" },{\\\"type\\\":\\\"secondary\\\",\\\"number\\\":\\\"638-372-1210\\\"}]}\", \"details\":\"{\\\"color\\\":\\\"ivory\\\", \\\"price\\\":955.00}\"}\n"}',
    '{"type":"json"}',
    '[{"name":"time","type":"string"},{"name":"product","type":"string"},{"name":"department","type":"string"},{"name":"shipTo","type":"string"},{"name":"details","type":"string"}]'
  )
))
SELECT
  TIME_PARSE("time") AS __time,
  "product",
  "department",
  "shipTo",
  "details",
  PARSE_JSON("shipTo") as "shipTo_parsed",
  PARSE_JSON("details") as "details_parsed"
FROM source
PARTITIONED BY DAY
```
</TabItem>
<TabItem value="2">

```
{
  "type": "index_parallel",
  "spec": {
    "ioConfig": {
      "type": "index_parallel",
      "inputSource": {
        "type": "inline",
        "data": "{\"time\": \"2022-06-13T10:10:35Z\", \"product\": \"Bike\", \"department\":\"Sports\", \"shipTo\":\"{\\\"firstName\\\": \\\"Henry\\\",\\\"lastName\\\": \\\"Wuckert\\\",\\\"address\\\": {\\\"street\\\": \\\"5643 Jan Walk\\\",\\\"city\\\": \\\"Lake Bridget\\\",\\\"state\\\": \\\"HI\\\",\\\"country\\\":\\\"ME\\\",\\\"postalCode\\\": \\\"70204-2939\\\"},\\\"phoneNumbers\\\": [{\\\"type\\\":\\\"primary\\\",\\\"number\\\":\\\"593.475.0449 x86733\\\" },{\\\"type\\\":\\\"secondary\\\",\\\"number\\\":\\\"638-372-1210\\\"}]}\", \"details\":\"{\\\"color\\\":\\\"ivory\\\", \\\"price\\\":955.00}\"}\n"
      },
      "inputFormat": {
        "type": "json"
      }
    },
    "tuningConfig": {
      "type": "index_parallel",
      "partitionsSpec": {
        "type": "dynamic"
      }
    },
    "dataSchema": {
      "dataSource": "deserialized_example",
      "timestampSpec": {
        "column": "time",
        "format": "iso"
      },
      "transformSpec": {
        "transforms": [
          {
            "type": "expression",
            "name": "shipTo_parsed",
            "expression": "parse_json(shipTo)"
          },
          {
            "type": "expression",
            "name": "details_parsed",
            "expression": "parse_json(details)"
          }
        ]
      },
      "dimensionsSpec": {
        "dimensions": [
          "product",
          "department",
          "shipTo",
          "details",
          "shipTo_parsed",
          "details_parsed"
        ]
      },
      "granularitySpec": {
        "queryGranularity": "none",
        "rollup": false,
        "segmentGranularity": "day"
      }
    }
  }
}
```
</TabItem>
</Tabs>

## 查询嵌套列 {#querying-nested-columns}

摄取完成后，Druid 会将 JSON 类型的列存储为原生 JSON 对象，并以 `COMPLEX<json>` 的形式呈现。

有关下列示例中所用函数的信息，请参阅[嵌套列函数参考](./sql-json-functions.md)。

Druid 支持 [JSONPath 语法](https://github.com/json-path/JsonPath/blob/master/README.md)运算符中一个精简的小子集，主要用于从嵌套数据结构中提取单个值。详情请参阅 [SQL JSON 函数](./sql-json-functions.md#jsonpath-syntax)页面。

### 显示数据类型 {#displaying-data-types}

下面的示例演示了如何显示各列的数据类型。注意 `details` 和 `shipTo` 显示为 `COMPLEX<json>`。

#### 示例查询：显示数据类型 {#example-query-display-data-types}

![显示数据类型](../en/assets/nested-display-data-types.png)

```sql
SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME = 'nested_data_example'
```

示例查询结果：

```json
[["TABLE_NAME","COLUMN_NAME","DATA_TYPE"],["STRING","STRING","STRING"],["VARCHAR","VARCHAR","VARCHAR"],["nested_data_example","__time","TIMESTAMP"],["nested_data_example","department","VARCHAR"],["nested_data_example","details","COMPLEX<json>"],["nested_data_example","product","VARCHAR"],["nested_data_example","shipTo","COMPLEX<json>"]]
```

### 检索 JSON 数据 {#retrieving-json-data}

你可以直接从表中检索 JSON 数据。Druid 会以 JSON 对象的形式返回结果，因此无法对其使用分组、聚合或过滤运算符。

#### 示例查询：检索 JSON 数据 {#example-query-retrieve-json-data}

下面的示例查询提取 `nested_data_example` 中的全部数据：

![检索 JSON 数据](../en/assets/nested-retrieve-json.png)

```sql
SELECT * FROM nested_data_example
```

示例查询结果：

```json
[["__time","department","details","product","shipTo"],["LONG","STRING","COMPLEX<json>","STRING","COMPLEX<json>"],["TIMESTAMP","VARCHAR","OTHER","VARCHAR","OTHER"],["2022-06-13T07:52:29.000Z","Sports","{\"color\":\"sky blue\",\"price\":542.0}","Bike","{\"firstName\":\"Russ\",\"lastName\":\"Cole\",\"address\":{\"street\":\"77173 Rusty Station\",\"city\":\"South Yeseniabury\",\"state\":\"WA\",\"country\":\"BL\",\"postalCode\":\"01893\"},\"phoneNumbers\":[{\"type\":\"primary\",\"number\":\"891-374-6188 x74568\"},{\"type\":\"secondary\",\"number\":\"1-248-998-4426 x33037\"}]}"],["2022-06-13T10:10:35.000Z","Sports","{\"color\":\"ivory\",\"price\":955.0}","Bike","{\"firstName\":\"Henry\",\"lastName\":\"Wuckert\",\"address\":{\"street\":\"5643 Jan Walk\",\"city\":\"Lake Bridget\",\"state\":\"HI\",\"country\":\"ME\",\"postalCode\":\"70204-2939\"},\"phoneNumbers\":[{\"type\":\"primary\",\"number\":\"593.475.0449 x86733\"},{\"type\":\"secondary\",\"number\":\"638-372-1210\"}]}"],["2022-06-13T13:57:38.000Z","Grocery","{\"price\":8.0}","Sausages","{\"firstName\":\"Forrest\",\"lastName\":\"Brekke\",\"address\":{\"street\":\"41548 Collier Divide\",\"city\":\"Wintheiserborough\",\"state\":\"WA\",\"country\":\"AD\",\"postalCode\":\"27577-6784\"},\"phoneNumbers\":[{\"type\":\"primary\",\"number\":\"(904) 890-0696 x581\"},{\"type\":\"secondary\",\"number\":\"676.895.6759\"}]}"],["2022-06-13T21:37:06.000Z","Computers","{\"color\":\"olive\",\"price\":90.0}","Mouse","{\"firstName\":\"Rickey\",\"lastName\":\"Rempel\",\"address\":{\"street\":\"6232 Green Glens\",\"city\":\"New Fermin\",\"state\":\"HI\",\"country\":\"CW\",\"postalCode\":\"98912-1195\"},\"phoneNumbers\":[{\"type\":\"primary\",\"number\":\"(689) 766-4272 x60778\"},{\"type\":\"secondary\",\"number\":\"375.662.4737 x24707\"}]}"],["2022-06-14T10:32:08.000Z","Computers","{\"color\":\"plum\",\"price\":40.0}","Keyboard","{\"firstName\":\"Sandra\",\"lastName\":\"Beatty\",\"address\":{\"street\":\"293 Grant Well\",\"city\":\"Loischester\",\"state\":\"FL\",\"country\":\"TV\",\"postalCode\":\"88845-0066\"},\"phoneNumbers\":[{\"type\":\"primary\",\"number\":\"1-788-771-7028 x8627\"},{\"type\":\"secondary\",\"number\":\"1-460-496-4884 x887\"}]}"]]
```

### 提取嵌套数据元素 {#extracting-nested-data-elements}

`JSON_VALUE` 函数经过专门优化，在处理嵌套的基本类型值时，能提供与 Druid 原生列相当的性能，就好像这些值是扁平化后的传统 Druid 列类型一样。它的实现方式是读取 Druid 创建段时在 JSON 对象中构建并存储的专用嵌套列和索引。

某些使用 `JSON_VALUE` 的操作甚至比使用 Druid 原生列更快。例如，过滤数值类型时会用到为嵌套数值列构建的索引，而 Druid 的 DOUBLE、FLOAT 或 LONG 列并没有这些索引。

`JSON_VALUE` 只返回 `STRING`、`LONG`、`DOUBLE` 这些基本类型；如果使用 `RETURNING` 语法，还可以返回 `ARRAY<STRING>`、`ARRAY<LONG>` 或 `ARRAY<DOUBLE>`。任何引用 JSON 对象或数组类型（未在 `RETURNING` 子句中指定数组类型时）的路径都会返回 null。

:::info
 为获得最佳性能，查询 JSON 对象时请尽量使用 `JSON_VALUE` 函数。
:::

#### 示例查询：提取嵌套数据元素 {#example-query-extract-nested-data-elements}

下面的示例查询演示了如何使用 `JSON_VALUE` 从 `COMPLEX<json>` 对象中提取指定元素。注意返回值默认为 VARCHAR 类型。

![提取嵌套数据元素](../en/assets/nested-extract-elements.png)

```sql
SELECT
  product,
  department,
  JSON_VALUE(shipTo, '$.address.country') as country,
  JSON_VALUE(shipTo, '$.phoneNumbers[0].number') as primaryPhone,
  JSON_VALUE(details, '$.price') as price
FROM nested_data_example
```

示例查询结果：

```json
[["product","department","country","primaryPhone","price"],["STRING","STRING","STRING","STRING","STRING"],["VARCHAR","VARCHAR","VARCHAR","VARCHAR","VARCHAR"],["Bike","Sports","BL","891-374-6188 x74568","542.0"],["Bike","Sports","ME","593.475.0449 x86733","955.0"],["Sausages","Grocery","AD","(904) 890-0696 x581","8.0"],["Mouse","Computers","CW","(689) 766-4272 x60778","90.0"],["Keyboard","Computers","TV","1-788-771-7028 x8627","40.0"]]
```

### 按建议类型提取嵌套数据元素 {#extracting-nested-data-elements-as-a-suggested-type}

你可以使用 `RETURNING` 关键字为 `JSON_VALUE` 函数提供类型提示。这样 SQL 规划器就能生成正确的 Druid 原生查询，从而得到预期的结果。该关键字允许你为 `path` 值指定一个 SQL 类型。

#### 示例查询：按建议类型提取嵌套数据元素 {#example-query-extract-nested-data-elements-as-suggested-types}

下面的示例查询演示了如何结合使用 `JSON_VALUE` 和 `RETURNING` 关键字，提取嵌套数据中的某个元素并以指定类型返回。

![按建议类型提取嵌套数据元素](../en/assets/nested-extract-as-type.png)

```sql
SELECT
  product,
  department,
  JSON_VALUE(shipTo, '$.address.country') as country,
  JSON_VALUE(details, '$.price' RETURNING BIGINT) as price_int,
  JSON_VALUE(details, '$.price' RETURNING DECIMAL) as price_decimal,
  JSON_VALUE(details, '$.price' RETURNING VARCHAR) as price_varchar
FROM nested_data_example
```

查询结果：

```json
[["product","department","country","price_int","price_decimal","price_varchar"],["STRING","STRING","STRING","LONG","DOUBLE","STRING"],["VARCHAR","VARCHAR","VARCHAR","BIGINT","DECIMAL","VARCHAR"],["Bike","Sports","BL",542,542.0,"542.0"],["Bike","Sports","ME",955,955.0,"955.0"],["Sausages","Grocery","AD",8,8.0,"8.0"],["Mouse","Computers","CW",90,90.0,"90.0"],["Keyboard","Computers","TV",40,40.0,"40.0"]]
```

### 分组、聚合与过滤 {#grouping-aggregating-and-filtering}

凡是可以使用传统 Druid 列的场景，例如分组、聚合和过滤，都可以使用 `JSON_VALUE` 表达式。

#### 示例查询：分组与过滤 {#example-query-grouping-and-filtering}

下面的示例查询演示了如何将 SUM、WHERE、GROUP BY 和 ORDER BY 运算符与 `JSON_VALUE` 一起使用。

![分组、聚合与过滤](../en/assets/nested-group-aggregate.png)

```sql
SELECT
  product,
  JSON_VALUE(shipTo, '$.address.country'),
  SUM(JSON_VALUE(details, '$.price' RETURNING BIGINT))
FROM nested_data_example
WHERE JSON_VALUE(shipTo, '$.address.country') in ('BL', 'CW')
GROUP BY 1,2
ORDER BY 3 DESC
```

示例查询结果：

```json
[["product","EXPR$1","EXPR$2"],["STRING","STRING","LONG"],["VARCHAR","VARCHAR","BIGINT"],["Bike","BL",542],["Mouse","CW",90]]
```

### 转换 JSON 对象数据 {#transforming-json-object-data}

除 `JSON_VALUE` 外，Druid 还提供了一些专门用于转换 JSON 对象数据的运算符：

- `JSON_QUERY`
- `JSON_OBJECT`
- `PARSE_JSON`
- `TO_JSON_STRING`

这些函数主要用于基于 SQL 的摄取，在插入数据时进行转换，但它们同样适用于传统的 Druid SQL 查询。由于这些函数大多输出 JSON 对象，因此在传统 Druid 查询中使用它们时，与直接操作 JSON 对象有着相同的限制。

#### 示例查询：以 JSON 对象返回结果 {#example-query-return-results-in-a-json-object}

你可以使用 `JSON_QUERY` 函数从任意 JSON 输入中提取部分结构，并以 JSON 对象的形式返回结果。与 `JSON_VALUE` 不同，它可以提取对象和数组。

下面的示例查询展示了 `JSON_VALUE` 与 `JSON_QUERY` 在输出上的差异。`JSON_VALUE` 的两个输出列只包含 null 值，因为 `JSON_VALUE` 只返回基本类型。

![以 JSON 对象返回结果](../en/assets/nested-return-json.png)

```sql
SELECT
  JSON_VALUE(shipTo, '$.address'),
  JSON_QUERY(shipTo, '$.address'),
  JSON_VALUE(shipTo, '$.phoneNumbers'),
  JSON_QUERY(shipTo, '$.phoneNumbers')
FROM nested_data_example
```

示例查询结果：

```json
[["EXPR$0","EXPR$1","EXPR$2","EXPR$3"],["STRING","COMPLEX<json>","STRING","COMPLEX<json>"],["VARCHAR","OTHER","VARCHAR","OTHER"],["","{\"street\":\"77173 Rusty Station\",\"city\":\"South Yeseniabury\",\"state\":\"WA\",\"country\":\"BL\",\"postalCode\":\"01893\"}","","[{\"type\":\"primary\",\"number\":\"891-374-6188 x74568\"},{\"type\":\"secondary\",\"number\":\"1-248-998-4426 x33037\"}]"],["","{\"street\":\"5643 Jan Walk\",\"city\":\"Lake Bridget\",\"state\":\"HI\",\"country\":\"ME\",\"postalCode\":\"70204-2939\"}","","[{\"type\":\"primary\",\"number\":\"593.475.0449 x86733\"},{\"type\":\"secondary\",\"number\":\"638-372-1210\"}]"],["","{\"street\":\"41548 Collier Divide\",\"city\":\"Wintheiserborough\",\"state\":\"WA\",\"country\":\"AD\",\"postalCode\":\"27577-6784\"}","","[{\"type\":\"primary\",\"number\":\"(904) 890-0696 x581\"},{\"type\":\"secondary\",\"number\":\"676.895.6759\"}]"],["","{\"street\":\"6232 Green Glens\",\"city\":\"New Fermin\",\"state\":\"HI\",\"country\":\"CW\",\"postalCode\":\"98912-1195\"}","","[{\"type\":\"primary\",\"number\":\"(689) 766-4272 x60778\"},{\"type\":\"secondary\",\"number\":\"375.662.4737 x24707\"}]"],["","{\"street\":\"293 Grant Well\",\"city\":\"Loischester\",\"state\":\"FL\",\"country\":\"TV\",\"postalCode\":\"88845-0066\"}","","[{\"type\":\"primary\",\"number\":\"1-788-771-7028 x8627\"},{\"type\":\"secondary\",\"number\":\"1-460-496-4884 x887\"}]"]]
```

#### 示例查询：将多个 JSON 输入合并为单个 JSON 对象值 {#example-query-combine-multiple-json-inputs-into-a-single-json-object-value}

 下面的查询演示了如何使用 `JSON_OBJECT` 将嵌套数据元素合并为一个新对象。

![合并 JSON 输入](../en/assets/nested-combined-json.png)

```sql
SELECT
  JSON_OBJECT(KEY 'shipTo' VALUE JSON_QUERY(shipTo, '$'), KEY 'details' VALUE JSON_QUERY(details, '$')) as combinedJson
FROM nested_data_example
```

示例查询结果：

```json
[["combinedJson"],["COMPLEX<json>"],["OTHER"],["{\"details\":{\"color\":\"sky blue\",\"price\":542.0},\"shipTo\":{\"firstName\":\"Russ\",\"lastName\":\"Cole\",\"address\":{\"street\":\"77173 Rusty Station\",\"city\":\"South Yeseniabury\",\"state\":\"WA\",\"country\":\"BL\",\"postalCode\":\"01893\"},\"phoneNumbers\":[{\"type\":\"primary\",\"number\":\"891-374-6188 x74568\"},{\"type\":\"secondary\",\"number\":\"1-248-998-4426 x33037\"}]}}"],["{\"details\":{\"color\":\"ivory\",\"price\":955.0},\"shipTo\":{\"firstName\":\"Henry\",\"lastName\":\"Wuckert\",\"address\":{\"street\":\"5643 Jan Walk\",\"city\":\"Lake Bridget\",\"state\":\"HI\",\"country\":\"ME\",\"postalCode\":\"70204-2939\"},\"phoneNumbers\":[{\"type\":\"primary\",\"number\":\"593.475.0449 x86733\"},{\"type\":\"secondary\",\"number\":\"638-372-1210\"}]}}"],["{\"details\":{\"price\":8.0},\"shipTo\":{\"firstName\":\"Forrest\",\"lastName\":\"Brekke\",\"address\":{\"street\":\"41548 Collier Divide\",\"city\":\"Wintheiserborough\",\"state\":\"WA\",\"country\":\"AD\",\"postalCode\":\"27577-6784\"},\"phoneNumbers\":[{\"type\":\"primary\",\"number\":\"(904) 890-0696 x581\"},{\"type\":\"secondary\",\"number\":\"676.895.6759\"}]}}"],["{\"details\":{\"color\":\"olive\",\"price\":90.0},\"shipTo\":{\"firstName\":\"Rickey\",\"lastName\":\"Rempel\",\"address\":{\"street\":\"6232 Green Glens\",\"city\":\"New Fermin\",\"state\":\"HI\",\"country\":\"CW\",\"postalCode\":\"98912-1195\"},\"phoneNumbers\":[{\"type\":\"primary\",\"number\":\"(689) 766-4272 x60778\"},{\"type\":\"secondary\",\"number\":\"375.662.4737 x24707\"}]}}"],["{\"details\":{\"color\":\"plum\",\"price\":40.0},\"shipTo\":{\"firstName\":\"Sandra\",\"lastName\":\"Beatty\",\"address\":{\"street\":\"293 Grant Well\",\"city\":\"Loischester\",\"state\":\"FL\",\"country\":\"TV\",\"postalCode\":\"88845-0066\"},\"phoneNumbers\":[{\"type\":\"primary\",\"number\":\"1-788-771-7028 x8627\"},{\"type\":\"secondary\",\"number\":\"1-460-496-4884 x887\"}]}}"]]
```

### 使用其他转换函数 {#using-other-transform-functions}

Druid 还提供了以下转换函数：

- `PARSE_JSON`：将字符串值反序列化为 JSON 对象。
- `TO_JSON_STRING`：先执行 `TO_JSON` 操作，再将值序列化为字符串。

#### 示例查询：解析并反序列化数据 {#example-query-parse-and-deserialize-data}

 下面的查询演示了如何使用转换函数解析并反序列化数据。

![解析并反序列化数据](../en/assets/nested-parse-deserialize.png)

```sql
SELECT
  PARSE_JSON('{"x":"y"}'),
  TO_JSON_STRING('{"x":"y"}'),
  TO_JSON_STRING(PARSE_JSON('{"x":"y"}'))
```

示例查询结果：

```json
[["EXPR$0","EXPR$2","EXPR$3"],["COMPLEX<json>","STRING","STRING"],["OTHER","VARCHAR","VARCHAR"],["{\"x\":\"y\"}","\"{\\\"x\\\":\\\"y\\\"}\"","{\"x\":\"y\"}"]]
```

### 使用辅助运算符 {#using-helper-operators}

`JSON_KEYS` 和 `JSON_PATHS` 函数是辅助运算符，可用于查看 JSON 对象的 schema。你可以借助它们来规划查询，例如确定在 `JSON_VALUE` 中应使用哪些路径。

#### 示例查询：查看 JSON 对象 schema {#example-query-examine-json-object-schema}

 下面的查询演示了如何使用辅助运算符查看嵌套数据对象。

![查看 JSON 对象 schema](../en/assets/nested-examine-schema.png)

```sql
SELECT
  ARRAY_CONCAT_AGG(DISTINCT JSON_KEYS(shipTo, '$.')),
  ARRAY_CONCAT_AGG(DISTINCT JSON_KEYS(shipTo, '$.address')),
  ARRAY_CONCAT_AGG(DISTINCT JSON_PATHS(shipTo))
FROM nested_data_example
```

示例查询结果：

```json
[["EXPR$0","EXPR$1","EXPR$2","EXPR$3"],["COMPLEX<json>","COMPLEX<json>","STRING","STRING"],["OTHER","OTHER","VARCHAR","VARCHAR"],["{\"x\":\"y\"}","\"{\\\"x\\\":\\\"y\\\"}\"","\"{\\\"x\\\":\\\"y\\\"}\"","{\"x\":\"y\"}"]]
```

## 已知问题 {#known-issues}

在开始使用嵌套列功能之前，请注意以下已知问题：

- 直接使用 `COMPLEX<json>` 列和表达式的方式尚未与 Druid 查询引擎很好地集成。在分组和过滤时，以及将 `COMPLEX<json>` 对象作为聚合器的输入时，可能会导致错误或未定义的行为。作为变通办法，可以考虑在执行这些操作之前，先用 `TO_JSON_STRING` 将值强制转换为字符串。
- Druid 查询引擎对直接使用 `JSON_KEYS` 和 `JSON_PATHS` 输出的数组类型结果提供了一定程度的支持。你可以对这些输出进行分组，也有不少数组表达式可以处理这些值，例如 `ARRAY_CONCAT_AGG`。但在数组专用函数之外，有些操作的行为并没有明确定义，例如使用 `=` 或 `IS NULL` 进行过滤。
- JSON SQL 运算符的输入校验目前还不完善，有时会导致未定义的行为或没有帮助的错误信息。
- 摄取嵌套结构非常复杂的数据可能开销很大，你可能需要调优摄取任务和/或集群参数，以应对增加的内存占用或更长的任务总运行时间。在调优摄取配置时，应将对象内的每个嵌套基本类型字段视为一个扁平化后的顶层 Druid 列。

## 延伸阅读 {#further-reading}

更多信息请参阅以下页面：

- [嵌套列函数参考](./sql-json-functions.md)：本页示例中所用函数的详细说明。
- [多阶段查询架构概述](../multi-stage-query/index.md)：如何设置和使用该功能。
- [摄取规范参考](../ingestion/ingestion-spec.md)：原生摄取及 [`transformSpec`](../ingestion/ingestion-spec.md#transformspec) 的相关信息。
- [数据格式](../ingestion/data-formats.md)：[`flattenSpec`](../ingestion/data-formats.md#flattenspec) 的相关信息。
