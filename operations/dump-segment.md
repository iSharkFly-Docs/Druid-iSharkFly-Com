---
title: "dump-segment 工具"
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

# dump-segment 工具

DumpSegment 工具可以导出 Apache&circledR; Druid 段的元数据或内容，用于调试。注意，
导出的结果不一定能完全忠实地还原段。具体来说，并非所有元数据都会被包含在内，
复杂指标的值也可能不完整。

运行该工具时，需要指定一个段目录，并提供一个用于写入输出的文件：

```
java -classpath "/my/druid/lib/*" -Ddruid.extensions.loadList="[]" org.apache.druid.cli.Main \
  tools dump-segment \
  --directory /home/druid/path/to/segment/ \
  --out /home/druid/output.txt
```

如果使用 JDK 17 及以上版本，需要额外添加以下参数
```
--add-opens java.base/java.lang=ALL-UNNAMED
--add-opens java.base/sun.nio.ch=ALL-UNNAMED
```
下面是一个示例

```
java --add-opens java.base/java.lang=ALL-UNNAMED --add-opens java.base/sun.nio.ch=ALL-UNNAMED \
  -classpath "/my/druid/lib/*" \
  -Ddruid.extensions.loadList="[]" org.apache.druid.cli.Main \
  tools dump-segment \
  --directory /home/druid/path/to/segment/ \
  --out /home/druid/output.txt
```

### 输出格式 {#output-format}

#### 数据导出 {#data-dumps}

默认情况下（或者使用 `--dump rows` 时），该工具会将段中的行导出为以换行分隔的 JSON 对象，每行一个
对象，每一列都使用默认的序列化方式。通常会包含所有列，但如果需要，
也可以通过 `--column name` 将导出限制为特定的列。

例如，美化打印后，其中一行可能如下所示：

```
{
  "__time": 1442018818771,
  "added": 36,
  "channel": "#en.wikipedia",
  "cityName": null,
  "comment": "added project",
  "count": 1,
  "countryIsoCode": null,
  "countryName": null,
  "deleted": 0,
  "delta": 36,
  "isAnonymous": "false",
  "isMinor": "false",
  "isNew": "false",
  "isRobot": "false",
  "isUnpatrolled": "false",
  "iuser": "00001553",
  "metroCode": null,
  "namespace": "Talk",
  "page": "Talk:Oswald Tilghman",
  "regionIsoCode": null,
  "regionName": null,
  "user": "GELongstreet"
}
```

#### 元数据导出 {#metadata-dumps}

使用 `--dump metadata` 时，该工具会导出元数据而不是行。该工具生成的元数据导出结果，与
[SegmentMetadata 查询](../querying/segmentmetadataquery.md)返回的格式相同。

#### 位图导出 {#bitmap-dumps}

使用 `--dump bitmaps` 时，该工具会导出位图索引而不是行。该工具生成的位图导出结果只包含
字典编码的字符串列。输出中包含一个字段“bitmapSerdeFactory”，描述段中使用的位图类型；
还包含一个字段“bitmaps”，其中是每一列每个值对应的位图。这些位图默认采用 base64
编码，但你也可以使用 `--decompress-bitmaps` 将它们导出为行号列表。

通常会包含所有列，但如果需要，也可以通过 `--column name` 将导出限制为特定的列。

输出示例：

```
{
  "bitmapSerdeFactory": {
    "type": "roaring"
  },
  "bitmaps": {
    "isRobot": {
      "false": "//aExfu+Nv3X...",
      "true": "gAl7OoRByQ..."
    }
  }
}
```


#### 嵌套列导出 {#nested-column-dumps}

使用 `--dump nested` 时，该工具可用于检查 Druid 的[嵌套列](../querying/nested-columns.md)。使用
`nested` 时必须且只能指定一个 `--column name` 参数，另外还可以通过可选参数 `--nested-path $.path.to.field`，
以 [JSONPath 语法](../querying/sql-json-functions.md#jsonpath-syntax)指定某个具体的嵌套字段。
如果未指定 `--nested-path`，输出将包含嵌套字段及其类型的列表、全局
值字典，以及 null 行的列表。

输出示例：
```json
{
  "nest": {
    "fields": [
      {
        "path": "$.x",
        "types": [
          "LONG"
        ]
      },
      {
        "path": "$.y",
        "types": [
          "DOUBLE"
        ]
      },
      {
        "path": "$.z",
        "types": [
          "STRING"
        ]
      }
    ],
    "dictionaries": {
      "strings": [
        {
          "globalId": 0,
          "value": null
        },
        {
          "globalId": 1,
          "value": "a"
        },
        {
          "globalId": 2,
          "value": "b"
        }
      ],
      "longs": [
        {
          "globalId": 3,
          "value": 100
        },
        {
          "globalId": 4,
          "value": 200
        },
        {
          "globalId": 5,
          "value": 400
        }
      ],
      "doubles": [
        {
          "globalId": 6,
          "value": 1.1
        },
        {
          "globalId": 7,
          "value": 2.2
        },
        {
          "globalId": 8,
          "value": 3.3
        }
      ],
      "nullRows": []
    }
  }
}
```

如果指定了 `--nested-path`，输出则会包含该嵌套字段的类型、局部值
字典（包括“全局”字典 ID 和值）、每个值对应的未压缩位图索引（包含该值的行号
列表），以及该列本身的导出内容，其中包括行号、嵌套列本身的原始 JSON 形式、
该行中该字段的局部字典 ID，以及该行中该字段的值。

输出示例：
```json
{
  "bitmapSerdeFactory": {
    "type": "roaring"
  },
  "nest": {
    "$.x": {
      "types": [
        "LONG"
      ],
      "dictionary": [
        {
          "localId": 0,
          "globalId": 0,
          "value": null,
          "rows": [
            4
          ]
        },
        {
          "localId": 1,
          "globalId": 3,
          "value": "100",
          "rows": [
            3
          ]
        },
        {
          "localId": 2,
          "globalId": 4,
          "value": "200",
          "rows": [
            0,
            2
          ]
        },
        {
          "localId": 3,
          "globalId": 5,
          "value": "400",
          "rows": [
            1
          ]
        }
      ],
      "column": [
        {
          "row": 0,
          "raw": {
            "x": 200,
            "y": 2.2
          },
          "fieldId": 2,
          "fieldValue": "200"
        },
        {
          "row": 1,
          "raw": {
            "x": 400,
            "y": 1.1,
            "z": "a"
          },
          "fieldId": 3,
          "fieldValue": "400"
        },
        {
          "row": 2,
          "raw": {
            "x": 200,
            "z": "b"
          },
          "fieldId": 2,
          "fieldValue": "200"
        },
        {
          "row": 3,
          "raw": {
            "x": 100,
            "y": 1.1,
            "z": "a"
          },
          "fieldId": 1,
          "fieldValue": "100"
        },
        {
          "row": 4,
          "raw": {
            "y": 3.3,
            "z": "b"
          },
          "fieldId": 0,
          "fieldValue": null
        }
      ]
    }
  }
}
```

### 命令行参数 {#command-line-arguments}

|参数|描述|是否必需|
|--------|-----------|---------|
|--directory file|包含段数据的目录。可以通过解压深度存储中的“index.zip”得到。|是|
|--output file|要写入的文件；省略则写入 stdout。|是|
|--dump TYPE|导出 'rows'（默认）、'metadata'、'bitmaps'，或者用于检查嵌套列的 'nested'。|否|
|--column columnName|要包含的列。多列时可多次指定；省略则包含所有列。|否|
|--filter json|JSON 编码的[查询过滤器](../querying/filters.md)。省略则包含所有行。仅在导出行时使用。|否|
|--time-iso8601|将 __time 列格式化为 ISO8601 格式，而不是 long。仅在导出行时使用。|否|
|--decompress-bitmaps|将位图导出为数组，而不是 base64 编码的压缩位图。仅在导出位图时使用。|否|
|--nested-path|使用 [JSONPath 语法](../querying/sql-json-functions.md#jsonpath-syntax)指定某个具体的嵌套列字段。仅在导出嵌套列时使用。|否|
