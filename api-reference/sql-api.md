---
title: "Druid SQL API"
sidebar_label: "Druid SQL"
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

# Druid SQL API

:::info
 Apache&circledR; Druid 支持两种查询语言：Druid SQL 和[原生查询](../querying/querying.md)。
 本文档介绍 SQL 语言。
:::

本文中，`http://ROUTER_IP:ROUTER_PORT` 是 Router 服务地址和端口的占位符。请将其替换为你的部署信息。例如，快速入门部署请使用 `http://localhost:8888`。

## 从 Historical 进程查询 {#query-from-historicals}

### 提交查询 {#submit-a-query}

以 JSON 或文本格式的请求体提交基于 SQL 的查询。
返回一个 JSON 对象，包含查询结果以及结果的可选元数据。你还可以使用此端点查询[元数据表](../querying/sql-metadata-tables.md)。

每个查询都有一个关联的 SQL 查询 ID。你可以通过 SQL 上下文参数 `sqlQueryId` 手动设置此 ID。如果未设置，Druid 会自动生成 `sqlQueryId`，并在响应头 `X-Druid-SQL-Query-Id` 中返回。注意，你需要 `sqlQueryId` 才能[取消查询](#cancel-a-query)。

#### URL {#url}

`POST` `/druid/v2/sql`

#### JSON 格式的请求体 {#json-format-request-body}

要以 JSON 格式发送查询，HTTP 请求的 `Content-Type` 必须为 `application/json`。
如果存在多个 `Content-Type` 头，则使用**第一个**。

请求体支持以下属性：

* `query`：SQL 查询字符串。HTTP 请求允许包含多个 `SET` 语句，以便为查询语句分配 [SQL 查询上下文参数](../querying/sql-query-context.md)的值，详见 [SET](../querying/sql.md#set)。通过 `SET` 语句设置的上下文参数优先于 `context` 中设置的值。
* `resultFormat`：指定查询结果返回格式的字符串。请选择以下格式之一：
  * `object`：返回 JSON 对象数组，HTTP 响应头为 `Content-Type: application/json`。
     对象的字段名与 SQL 查询返回的列名一致，顺序也相同。

  * `array`：返回 JSON 数组的数组，HTTP 响应头为 `Content-Type: application/json`。
     每个内层数组的元素与 SQL 查询返回的列一一对应，顺序相同。

  * `objectLines`：返回以换行符分隔的 JSON 对象，HTTP 响应头为 `Content-Type: text/plain`。
     如果没有流式 JSON 解析器，换行分隔便于将整个响应集作为流进行解析。
     此格式在末尾包含一个换行符，便于你检测响应是否被截断。

  * `arrayLines`：返回以换行符分隔的 JSON 数组，HTTP 响应头为 `Content-Type: text/plain`。
     如果没有流式 JSON 解析器，换行分隔便于将整个响应集作为流进行解析。
     此格式在末尾包含一个换行符，便于你检测响应是否被截断。

  * `csv`：返回逗号分隔值，每行一条记录。随 HTTP 响应头 `Content-Type: text/csv` 发送。
     Druid 使用双引号转义各个字段值。例如，包含逗号的值会返回为 `"A,B"`。
     如果字段值包含双引号字符，Druid 会用第二个双引号对其进行转义。
     例如，`foo"bar` 会变为 `foo""bar`。
      此格式在末尾包含一个换行符，便于你检测响应是否被截断。

* `header`：布尔值，决定是否返回列名信息。设置为 `true` 时，Druid 会将列名作为结果的第一行返回。如果还要获取列类型信息，请将 `typesHeader` 或 `sqlTypesHeader` 设置为 `true`。有关表头的数据格式和配置对比概览，请参阅 [查询输出格式](#query-output-format) 表。

* `typesHeader`：在表头中添加 Druid 运行时类型信息。需要将 `header` 设置为 `true`。对于复杂类型（如 sketch），如果已知该字段的具体复杂类型名称，则报告为 `COMPLEX<typeName>`；如果具体类型名称未知或混合，则报告为 `COMPLEX`。

* `sqlTypesHeader`：在表头中添加 SQL 类型信息。需要将 `header` 设置为 `true`。

   为了兼容性，当以下所有条件都满足时，Druid 会返回 HTTP 响应头 `X-Druid-SQL-Header-Included: yes`：
   * `header` 属性设置为 true。
   * 当前 Druid 版本支持 `typesHeader` 和 `sqlTypesHeader`，无论是否设置了其中任一属性。

* `context`：包含可选 [SQL 查询上下文参数](../querying/sql-query-context.md)的 JSON 对象，例如用于设置查询 ID、时区，以及是否对 distinct count 使用近似算法。你也可以通过 SQL 的 SET 命令设置上下文。更多信息请参阅 [Druid SQL 概览](../querying/sql.md#set)。

* `parameters`：参数化查询的查询参数列表。数组中的每个参数都应为一个 JSON 对象，包含该参数的 SQL 数据类型和参数值。有关使用动态参数的更多信息，请参阅[动态参数](../querying/sql.md#dynamic-parameters)。有关支持的 SQL 类型列表，请参阅[数据类型](../querying/sql-data-types.md)。

    例如：

    ```json
    {
        "query": "SELECT \"arrayDouble\", \"stringColumn\" FROM \"array_example\" WHERE ARRAY_CONTAINS(\"arrayDouble\", ?) AND \"stringColumn\" = ?",
        "parameters": [
            {"type": "ARRAY", "value": [999.0, null, 5.5]},
            {"type": "VARCHAR", "value": "bar"}
            ]
    }
    ```

##### 文本格式的请求体 {#text-format-request-body}

Druid 还允许以文本格式提交 SQL 查询，这比上述 JSON 格式更简单。
为此，只需将请求头 `Content-Type` 设置为 `text/plain` 或 `application/x-www-form-urlencoded`，并通过 HTTP 请求体传递 SQL。

如果使用 `application/x-www-form-urlencoded`，请确保 SQL 查询已进行 URL 编码。

如果存在多个 `Content-Type` 头，则使用**第一个**。

对于响应，`resultFormat` 始终为 `object`，HTTP 响应头为 `Content-Type: application/json`。
如果你需要更多地控制查询上下文或响应格式，请使用上述 JSON 格式的请求体。

以下示例演示如何以文本格式提交 SQL 查询：

```commandline
echo 'SELECT 1' | curl -H 'Content-Type: text/plain' http://ROUTER_IP:ROUTER_PORT/druid/v2/sql --data @- 
```

我们也可以使用 `application/x-www-form-urlencoded` 提交 URL 编码的 SQL 查询，如以下示例所示：

```commandline
echo 'SELECT%20%31' | curl http://ROUTER_IP:ROUTER_PORT/druid/v2/sql --data @-
echo 'SELECT 1' | curl http://ROUTER_IP:ROUTER_PORT/druid/v2/sql --data-urlencode @-
```

如果未指定请求头，`curl` 工具会使用 `application/x-www-form-urlencoded` 作为 Content-Type 请求头。

第一个示例将 URL 编码后的查询 `SELECT%20%31`（即 `SELECT 1`）传给 `curl`，`curl` 会直接将其发送到服务器。
而第二个示例将原始查询 `SELECT 1` 传给 `curl`，由于使用了 `--data-urlencode` 选项，`curl` 会将查询编码为 `SELECT%20%31`，然后将编码后的文本发送到服务器。

#### 响应 {#responses}

<Tabs :tabs='[{"label":"200 SUCCESS","value":"1"},{"label":"400 BAD REQUEST","value":"2"},{"label":"500 INTERNAL SERVER ERROR","value":"3"}]'>

<TabItem value="1">


*查询提交成功*

</TabItem>
<TabItem value="2">


*由于查询有误而抛出错误。返回一个 JSON 对象，格式如下，详细描述错误：*

```json
{
    "error": "A well-defined error code.",
    "errorMessage": "A message with additional details about the error.",
    "errorClass": "Class of exception that caused this error.",
    "host": "The host on which the error occurred."
}
```
</TabItem>
<TabItem value="3">


*由于意外情况，请求未发送。返回一个 JSON 对象，格式如下，详细描述错误：*

```json
{
    "error": "A well-defined error code.",
    "errorMessage": "A message with additional details about the error.",
    "errorClass": "Class of exception that caused this error.",
    "host": "The host on which the error occurred."
}
```

</TabItem>
</Tabs>

#### 客户端错误处理与截断的响应 {#client-side-error-handling-and-truncated-responses}

如果错误发生在响应体发送之前，Druid 会以 JSON 格式返回错误，HTTP 状态码为 500。错误格式与[原生 Druid 查询错误](../querying/querying.md#query-errors)相同。
如果错误发生在 Druid 发送响应体的过程中，处理请求的服务器会中途停止响应，并记录一条错误日志。

这意味着调用 SQL API 时，你必须正确处理响应被截断的情况。
对于 `object` 和 `array` 格式，被截断的响应不是有效的 JSON。
对于按行组织的格式，Druid 会在每个完整响应的最后一个字符处包含一个换行符。缺少末尾换行符表示响应被截断。

如果检测到响应被截断，请将其视为错误。

---

#### 请求示例 {#sample-request}

在以下示例中，该查询演示了以下操作：
- 检索 `wikipedia` 数据源中的所有行。
- 过滤结果，仅保留 `user` 值为 `BlueMoon2662` 的记录。
- 应用 `sqlTimeZone` 上下文参数，将结果的时区设置为 `America/Los_Angeles`。
- 返回 `header`、`typesHeader` 和 `sqlTypesHeader` 的描述信息。


<Tabs :tabs='[{"label":"cURL","value":"4"},{"label":"HTTP","value":"5"}]'>

<TabItem value="4">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/v2/sql" \
--header 'Content-Type: application/json' \
--data '{
    "query": "SELECT * FROM wikipedia WHERE user='\''BlueMoon2662'\''",
    "context" : {"sqlTimeZone" : "America/Los_Angeles"},
    "header" : true,
    "typesHeader" : true,
    "sqlTypesHeader" : true
}'
```

</TabItem>
<TabItem value="5">


```HTTP
POST /druid/v2/sql HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
Content-Length: 201

{
    "query": "SELECT * FROM wikipedia WHERE user='BlueMoon2662'",
    "context" : {"sqlTimeZone" : "America/Los_Angeles"},
    "header" : true,
    "typesHeader" : true,
    "sqlTypesHeader" : true
}
```

</TabItem>
</Tabs>

你也可以使用 `SET` 命令，直接在 SQL 查询字符串中指定查询级别的上下文参数。更多详情请参阅 [SET](../querying/sql.md#set)。

以下请求体在功能上与前面的示例等价，但使用 SET 代替了 `context` 参数：

```JSON
{
  "query": "SET sqlTimeZone='America/Los_Angeles'; SELECT * FROM wikipedia WHERE user='BlueMoon2662'",
  "header": true,
  "typesHeader": true,
  "sqlTypesHeader": true
}
```


#### 响应示例 {#sample-response}

<details>
  <summary>查看响应</summary>

```json
[
    {
        "__time": {
            "type": "LONG",
            "sqlType": "TIMESTAMP"
        },
        "channel": {
            "type": "STRING",
            "sqlType": "VARCHAR"
        },
        "cityName": {
            "type": "STRING",
            "sqlType": "VARCHAR"
        },
        "comment": {
            "type": "STRING",
            "sqlType": "VARCHAR"
        },
        "countryIsoCode": {
            "type": "STRING",
            "sqlType": "VARCHAR"
        },
        "countryName": {
            "type": "STRING",
            "sqlType": "VARCHAR"
        },
        "isAnonymous": {
            "type": "STRING",
            "sqlType": "VARCHAR"
        },
        "isMinor": {
            "type": "STRING",
            "sqlType": "VARCHAR"
        },
        "isNew": {
            "type": "STRING",
            "sqlType": "VARCHAR"
        },
        "isRobot": {
            "type": "STRING",
            "sqlType": "VARCHAR"
        },
        "isUnpatrolled": {
            "type": "STRING",
            "sqlType": "VARCHAR"
        },
        "metroCode": {
            "type": "LONG",
            "sqlType": "BIGINT"
        },
        "namespace": {
            "type": "STRING",
            "sqlType": "VARCHAR"
        },
        "page": {
            "type": "STRING",
            "sqlType": "VARCHAR"
        },
        "regionIsoCode": {
            "type": "STRING",
            "sqlType": "VARCHAR"
        },
        "regionName": {
            "type": "STRING",
            "sqlType": "VARCHAR"
        },
        "user": {
            "type": "STRING",
            "sqlType": "VARCHAR"
        },
        "delta": {
            "type": "LONG",
            "sqlType": "BIGINT"
        },
        "added": {
            "type": "LONG",
            "sqlType": "BIGINT"
        },
        "deleted": {
            "type": "LONG",
            "sqlType": "BIGINT"
        }
    },
    {
        "__time": "2015-09-11T17:47:53.259-07:00",
        "channel": "#ja.wikipedia",
        "cityName": null,
        "comment": "/* 対戦通算成績と得失点 */",
        "countryIsoCode": null,
        "countryName": null,
        "isAnonymous": "false",
        "isMinor": "true",
        "isNew": "false",
        "isRobot": "false",
        "isUnpatrolled": "false",
        "metroCode": null,
        "namespace": "Main",
        "page": "アルビレックス新潟の年度別成績一覧",
        "regionIsoCode": null,
        "regionName": null,
        "user": "BlueMoon2662",
        "delta": 14,
        "added": 14,
        "deleted": 0
    }
]
```
</details>

### 取消查询 {#cancel-a-query}

通过关联的 `sqlQueryId`，取消 Router 或 Broker 上的查询。`sqlQueryId` 可以在提交查询时通过查询上下文参数手动设置；如果未设置，Druid 会在查询成功提交后自动生成一个，并在响应头中返回。注意，Druid 不会强制查询上下文中的 `sqlQueryId` 唯一。如果你为多个查询设置了相同的 `sqlQueryId`，Druid 会取消该查询 ID 对应的所有请求。

取消查询时，Druid 以尽力而为的方式处理取消操作。Druid 会立即将查询标记为已取消，并尽快中止查询执行。但是，在你发出取消请求后，查询可能仍会继续运行一小段时间。

你可以取消自己提交的查询。如果有多个正在运行的查询共享同一个 `sqlQueryId`，你必须是提交所有这些查询的用户。若要取消其他用户的查询，你需要对 `STATE` 资源具有 WRITE 权限。

#### URL {#url-1}

`DELETE` `/druid/v2/sql/{sqlQueryId}`

#### 响应 {#responses-1}

<Tabs :tabs='[{"label":"202 SUCCESS","value":"6"},{"label":"403 FORBIDDEN","value":"7"},{"label":"404 NOT FOUND","value":"8"}]'>

<TabItem value="6">


*成功删除查询*

</TabItem>
<TabItem value="7">


*授权失败*

</TabItem>
<TabItem value="8">


*`sqlQueryId` 无效，或查询在取消请求发出之前已完成*

</TabItem>
</Tabs>

---

#### 请求示例 {#sample-request-1}

以下示例取消查询 ID 为 `request01` 的请求。

<Tabs :tabs='[{"label":"cURL","value":"9"},{"label":"HTTP","value":"10"}]'>

<TabItem value="9">


```shell
curl --request DELETE "http://ROUTER_IP:ROUTER_PORT/druid/v2/sql/request01"
```

</TabItem>
<TabItem value="10">


```HTTP
DELETE /druid/v2/sql/request01 HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 响应示例 {#sample-response-1}

成功的响应返回 `HTTP 202` 状态码，响应体为空。

### 列出正在运行的查询 {#list-running-queries}

返回服务器上当前正在运行的查询，按支持列出查询的每个查询引擎分别返回。
原生引擎和 Dart 引擎支持此 API。

尽管此 API 位于 `/druid/v2/sql/` 下，但它并不限于通过 SQL 提交的查询。原生引擎的条目既包括直接提交到 `/druid/v2` 的原生查询，也包括执行 SQL 语句的原生查询。请使用每个条目的 `engine` 字段来区分报告该查询的引擎。

对于原生引擎，列表包含在接收请求的服务器上正在运行的查询。原生引擎对每条 SQL 语句只运行一个原生查询，因此每个 SQL 查询只显示为一个条目。列表还包括直接提交到原生查询端点 `/druid/v2/` 的原生查询，以及服务器内部运行的查询，例如段元数据查询。

对 `STATE` 资源具有 READ 权限的用户可以看到所有正在运行的查询。其他用户只能看到自己的查询。

#### URL {#url-2}

`GET` `/druid/v2/sql/queries`

#### 查询参数 {#query-parameters}

* `engine`：要包含的引擎名称，以逗号分隔，例如 `native` 或 `msq-dart`。如果省略，则包含所有引擎。Broker 在向其他 Broker 请求其正在运行的查询时会使用此参数，以便运行旧版本的 Broker 只接收它所识别的引擎的条目。
* `selfOnly`：如果存在，则仅返回在此服务器上运行的查询。如果省略，每个引擎可能会联系其他服务器以生成完整列表。原生引擎始终只返回服务器本地的查询。在设置了 `selfOnly` 但未设置 `engine` 时，只查询 Dart 引擎，以便运行旧版本的 Broker 仍能读取列表。
* `includeComplete`：如果存在，则在响应中包含已完成的查询。返回的已完成查询数量由各引擎特定的保留设置决定。原生引擎不保留已完成的查询。

对于原生引擎，响应不包含查询文本。若要获取正在运行的原生查询的文本，请将其 `sqlQueryId` 或 `queryId` 与[获取正在运行查询的详细信息](#get-running-query-details) API 一起使用。来自 Dart 引擎的条目包含查询的脱敏 SQL 文本。

#### 请求示例 {#sample-request-2}

```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/v2/sql/queries"
```

#### 响应示例 {#sample-response-2}

响应为每个正在运行的查询包含一个条目。每个引擎都会包含其特定字段。对于原生引擎，`queryId` 是用于原生查询取消 API 的 ID，`sqlQueryId` 是用于 SQL 查询取消 API 的 ID。

```json
{
  "queries": [
    {
      "engine": "native",
      "queryId": "b3a4a4a1-4e39-4a01-a4d7-66f5e2f49c54",
      "sqlQueryId": "request01",
      "queryType": "timeseries",
      "datasources": ["wikipedia"],
      "identity": "user",
      "authenticator": "basic",
      "startTime": "2026-11-26T06:11:46.887Z",
      "state": "RUNNING"
    }
  ]
}
```

### 获取正在运行查询的详细信息 {#get-running-query-details}

返回单个查询的详细信息，包括查询文本，适用于每个支持查询报告的 SQL 引擎。原生引擎和 Dart 引擎支持此 API。

对于原生引擎，可以通过 `sqlQueryId` 或 `queryId` 查找查询，这两个 ID 由[列出正在运行的查询](#list-running-queries) API 返回。这也适用于直接提交到 `/druid/v2` 的原生查询，这些查询有 `queryId` 但没有 `sqlQueryId`。只有被允许查看该查询的调用方才会返回查询文本。已不再运行的查询无法通过此 API 查找。

查询 ID 在不同引擎之间并不唯一，因此当请求未指定引擎时，此 API 只会在 Dart 引擎中查找。若要获取原生查询的报告，请如下面的请求示例所示传入 `engine=native`。这样既能保持旧版调用方（早于 `engine` 参数）的行为，也能防止重复 ID 的查询被错误的引擎响应。

对 `STATE` 资源具有 READ 权限的用户可以查看任何查询。其他用户只能查找自己的查询，查找其他用户的查询时会返回 `404`。

#### URL {#url-3}

`GET` `/druid/v2/sql/queries/{queryId}/reports`

#### 查询参数 {#query-parameters-1}

* `engine`：要检查的引擎名称，以逗号分隔，例如 `native` 或 `msq-dart`。如果省略，则仅检查 Dart 引擎。Broker 在向其他 Broker 请求查询报告时会使用此参数，以便运行旧版本的 Broker 只接收它所识别的引擎的条目。
* `selfOnly`：如果存在，则仅检查此服务器。在设置了 `selfOnly` 但未设置 `engine` 时，只检查 Dart 引擎，以便运行旧版本的 Broker 仍能读取报告。

#### 请求示例 {#sample-request-3}

```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/v2/sql/queries/b3a4a4a1-4e39-4a01-a4d7-66f5e2f49c54/reports?engine=native"
```

#### 响应示例 {#sample-response-3}

对于原生引擎，响应在 `query` 中包含查询详细信息：当查询通过 SQL 层进入时包含 `sql`，同时包含 JSON 序列化后的 `nativeQuery`，以及一个空的 `report`。

```json
{
  "query": {
    "engine": "native",
    "queryId": "b3a4a4a1-4e39-4a01-a4d7-66f5e2f49c54",
    "sqlQueryId": "request01",
    "queryType": "timeseries",
    "datasources": ["wikipedia"],
    "identity": "user",
    "authenticator": "basic",
    "sql": "SELECT COUNT(*) AS c FROM wikipedia",
    "nativeQuery": "{\"queryType\":\"timeseries\",...}",
    "startTime": "2026-11-26T06:11:46.887Z",
    "state": "RUNNING"
  },
  "report": {}
}
```

### 查询输出格式 {#query-output-format}

下表展示了 Druid 如何根据结果格式和类型请求返回列名和数据类型的示例。
在所有情况下，`header` 均为 true。
示例包含结果的第一行，其中 `user` 的值为 `BlueMoon2662`。

```
| Format | typesHeader | sqlTypesHeader | Example output                                                                             |
|--------|-------------|----------------|--------------------------------------------------------------------------------------------|
| object | true        | false          | [ { "user" : { "type" : "STRING" } }, { "user" : "BlueMoon2662" } ]                        |
| object | true        | true           | [ { "user" : { "type" : "STRING", "sqlType" : "VARCHAR" } }, { "user" : "BlueMoon2662" } ] |
| object | false       | true           | [ { "user" : { "sqlType" : "VARCHAR" } }, { "user" : "BlueMoon2662" } ]                    |
| object | false       | false          | [ { "user" : null }, { "user" : "BlueMoon2662" } ]                                         |
| array  | true        | false          | [ [ "user" ], [ "STRING" ], [ "BlueMoon2662" ] ]                                           |
| array  | true        | true           | [ [ "user" ], [ "STRING" ], [ "VARCHAR" ], [ "BlueMoon2662" ] ]                            |
| array  | false       | true           | [ [ "user" ], [ "VARCHAR" ], [ "BlueMoon2662" ] ]                                          |
| array  | false       | false          | [ [ "user" ], [ "BlueMoon2662" ] ]                                                         |
| csv    | true        | false          | user STRING BlueMoon2662                                                                   |
| csv    | true        | true           | user STRING VARCHAR BlueMoon2662                                                           |
| csv    | false       | true           | user VARCHAR BlueMoon2662                                                                  |
| csv    | false       | false          | user BlueMoon2662                                                                          |
```

## 从深度存储查询 {#query-from-deep-storage}

你可以使用 `sql/statements` 端点查询仅存在于深度存储中的段。这些段未被加载到 Historical 进程上（由你的加载规则决定）。

请注意，数据源至少要有一个段在 Historical 进程上可用，Broker 才能为你的查询制定计划。快速检查方法是查看数据源是否在 Druid 控制台中可见。


更多信息请参阅[从深度存储查询](../querying/query-from-deep-storage.md)。

### 提交查询 {#submit-a-query-1}

提交针对深度存储中数据的查询。所有摄取到 Druid 的数据都存放在深度存储中。查询内容位于请求负载 JSON 对象的 "query" 字段中。

请注意，数据源至少有一部分需要在 Historical 进程上可用，以便 Druid 能够为你的查询制定计划，并且只有提交查询的用户才能看到结果。

#### URL {#url-4}

`POST` `/druid/v2/sql/statements`

#### 请求体 {#request-body}

通常，`sql` 和 `sql/statements` 端点支持相同的响应体字段，只有细微差别。有关可用字段的一般信息，请参阅[向 `sql` 端点提交查询](#submit-a-query)。

向 `sql/statements` 端点提交查询时，请注意以下事项：

- 除了[此处](../multi-stage-query/reference.md#context-parameters)提到的上下文参数外，`sql/statements` 还有以下专用上下文参数：

   - `executionMode` 决定如何获取查询结果。Druid 目前仅支持 `ASYNC`。查询完成后，你必须手动获取结果。
   - `selectDestination` 决定最终结果写入的位置。默认情况下，结果写入任务报告。将此参数设置为 `durableStorage`，可指示 Druid 将 SELECT 查询的结果写入持久存储，从而可以获取更大的结果集。对于超过 3000 行的结果集，强烈建议使用 `durableStorage`。注意，这要求你已启用 [MSQ 的持久存储](../operations/durable-storage.md)。

#### 响应 {#responses-2}

<Tabs :tabs='[{"label":"200 SUCCESS","value":"1"},{"label":"400 BAD REQUEST","value":"2"}]'>

<TabItem value="1">


*成功从深度存储查询*

</TabItem>
<TabItem value="2">


*由于查询有误而抛出错误。返回一个 JSON 对象，格式如下，详细描述错误：*

```json
{
    "error": "Summary of the encountered error.",
    "errorClass": "Class of exception that caused this error.",
    "host": "The host on which the error occurred.",
    "errorCode": "Well-defined error code.",
    "persona": "Role or persona associated with the error.",
    "category": "Classification of the error.",
    "errorMessage": "Summary of the encountered issue with expanded information.",
    "context": "Additional context about the error."
}
```

</TabItem>
</Tabs>

---

#### 请求示例 {#sample-request-4}

<Tabs :tabs='[{"label":"cURL","value":"3"},{"label":"HTTP","value":"4"}]'>

<TabItem value="3">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/v2/sql/statements" \
--header 'Content-Type: application/json' \
--data '{
    "query": "SELECT * FROM wikipedia WHERE user='\''BlueMoon2662'\''",
    "context": {
        "executionMode":"ASYNC"
    }
}'
```

</TabItem>
<TabItem value="4">


```HTTP
POST /druid/v2/sql/statements HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
Content-Length: 134

{
    "query": "SELECT * FROM wikipedia WHERE user='BlueMoon2662'",
    "context": {
        "executionMode":"ASYNC"
    }
}
```

</TabItem>
</Tabs>

#### 响应示例 {#sample-response-4}

<details>
  <summary>查看响应</summary>

  ```json
{
    "queryId": "query-b82a7049-b94f-41f2-a230-7fef94768745",
    "state": "ACCEPTED",
    "createdAt": "2023-07-26T21:16:25.324Z",
    "schema": [
        {
            "name": "__time",
            "type": "TIMESTAMP",
            "nativeType": "LONG"
        },
        {
            "name": "channel",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "cityName",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "comment",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "countryIsoCode",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "countryName",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "isAnonymous",
            "type": "BIGINT",
            "nativeType": "LONG"
        },
        {
            "name": "isMinor",
            "type": "BIGINT",
            "nativeType": "LONG"
        },
        {
            "name": "isNew",
            "type": "BIGINT",
            "nativeType": "LONG"
        },
        {
            "name": "isRobot",
            "type": "BIGINT",
            "nativeType": "LONG"
        },
        {
            "name": "isUnpatrolled",
            "type": "BIGINT",
            "nativeType": "LONG"
        },
        {
            "name": "metroCode",
            "type": "BIGINT",
            "nativeType": "LONG"
        },
        {
            "name": "namespace",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "page",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "regionIsoCode",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "regionName",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "user",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "delta",
            "type": "BIGINT",
            "nativeType": "LONG"
        },
        {
            "name": "added",
            "type": "BIGINT",
            "nativeType": "LONG"
        },
        {
            "name": "deleted",
            "type": "BIGINT",
            "nativeType": "LONG"
        }
    ],
    "durationMs": -1
}
  ```
</details>

### 获取查询状态 {#get-query-status}

获取与给定查询 ID 关联的查询信息。如果查询已被接受或正在运行，且执行模式为 `ASYNC`，则响应与 POST API 的响应一致。除了与 `POST /sql/statements` 共享的字段外，已完成查询的状态还包括以下内容：

- `result` 对象，汇总结果的信息，例如总行数和示例记录。
- `pages` 对象，包含每页结果的以下信息：
  -  `numRows`：该页结果中的行数。
  - `sizeInBytes`：该页的大小。
  - `id`：页码，可在获取查询结果时用于引用特定页。

如果提供了可选查询参数 `detail`，响应还将包括以下内容：
- `stages` 对象，汇总查询执行所使用的各个阶段的信息，例如阶段编号、阶段、开始时间、持续时间、输入和输出信息、处理方法以及分区。
- `counters` 对象，提供各个 worker 在不同通道上各阶段处理的行数、字节数和文件数的详细信息，以及排序进度。
- `warnings` 对象，提供任何警告的详细信息。

#### URL {#url-5}

`GET` `/druid/v2/sql/statements/{queryId}`

#### 查询参数 {#query-parameters-2}
* `detail`（可选）
    * 类型：Boolean
    * 默认值：false
    * 获取查询的附加详细信息，包括各阶段的信息、每个阶段的计数器以及任何警告。

#### 响应 {#responses-3}

<Tabs :tabs='[{"label":"200 SUCCESS","value":"5"},{"label":"400 BAD REQUEST","value":"6"}]'>

<TabItem value="5">


*成功获取查询状态*

</TabItem>
<TabItem value="6">


*由于查询有误而抛出错误。返回一个 JSON 对象，格式如下，详细描述错误：*

```json
{
    "error": "Summary of the encountered error.",
    "errorCode": "Well-defined error code.",
    "persona": "Role or persona associated with the error.",
    "category": "Classification of the error.",
    "errorMessage": "Summary of the encountered issue with expanded information.",
    "context": "Additional context about the error."
}
```

</TabItem>
</Tabs>

#### 请求示例 {#sample-request-5}

以下示例获取指定 ID 为 `query-9b93f6f7-ab0e-48f5-986a-3520f84f0804` 的查询的状态。

<Tabs :tabs='[{"label":"cURL","value":"7"},{"label":"HTTP","value":"8"}]'>

<TabItem value="7">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/v2/sql/statements/query-9b93f6f7-ab0e-48f5-986a-3520f84f0804?detail=true"
```

</TabItem>
<TabItem value="8">


```HTTP
GET /druid/v2/sql/statements/query-9b93f6f7-ab0e-48f5-986a-3520f84f0804?detail=true HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 响应示例 {#sample-response-5}

<details>
  <summary>查看响应</summary>

  ```json
{
    "queryId": "query-9b93f6f7-ab0e-48f5-986a-3520f84f0804",
    "state": "SUCCESS",
    "createdAt": "2023-07-26T22:57:46.620Z",
    "schema": [
        {
            "name": "__time",
            "type": "TIMESTAMP",
            "nativeType": "LONG"
        },
        {
            "name": "channel",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "cityName",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "comment",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "countryIsoCode",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "countryName",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "isAnonymous",
            "type": "BIGINT",
            "nativeType": "LONG"
        },
        {
            "name": "isMinor",
            "type": "BIGINT",
            "nativeType": "LONG"
        },
        {
            "name": "isNew",
            "type": "BIGINT",
            "nativeType": "LONG"
        },
        {
            "name": "isRobot",
            "type": "BIGINT",
            "nativeType": "LONG"
        },
        {
            "name": "isUnpatrolled",
            "type": "BIGINT",
            "nativeType": "LONG"
        },
        {
            "name": "metroCode",
            "type": "BIGINT",
            "nativeType": "LONG"
        },
        {
            "name": "namespace",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "page",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "regionIsoCode",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "regionName",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "user",
            "type": "VARCHAR",
            "nativeType": "STRING"
        },
        {
            "name": "delta",
            "type": "BIGINT",
            "nativeType": "LONG"
        },
        {
            "name": "added",
            "type": "BIGINT",
            "nativeType": "LONG"
        },
        {
            "name": "deleted",
            "type": "BIGINT",
            "nativeType": "LONG"
        }
    ],
    "durationMs": 25591,
    "result": {
        "numTotalRows": 1,
        "totalSizeInBytes": 375,
        "dataSource": "__query_select",
        "sampleRecords": [
            [
                1442018873259,
                "#ja.wikipedia",
                "",
                "/* 対戦通算成績と得失点 */",
                "",
                "",
                0,
                1,
                0,
                0,
                0,
                0,
                "Main",
                "アルビレックス新潟の年度別成績一覧",
                "",
                "",
                "BlueMoon2662",
                14,
                14,
                0
            ]
        ],
        "pages": [
            {
                "id": 0,
                "numRows": 1,
                "sizeInBytes": 375
            }
        ]
    },
    "stages": [
        {
            "stageNumber": 0,
            "definition": {
                "id": "query-9b93f6f7-ab0e-48f5-986a-3520f84f0804_0",
                "input": [
                    {
                        "type": "table",
                        "dataSource": "wikipedia",
                        "intervals": [
                            "-146136543-09-08T08:23:32.096Z/146140482-04-24T15:36:27.903Z"
                        ]
                    }
                ],
                "processor": {
                    "type": "scan",
                    "query": {
                        "queryType": "scan",
                        "dataSource": {
                            "type": "inputNumber",
                            "inputNumber": 0
                        },
                        "intervals": {
                            "type": "intervals",
                            "intervals": [
                                "-146136543-09-08T08:23:32.096Z/146140482-04-24T15:36:27.903Z"
                            ]
                        },
                        "virtualColumns": [
                            {
                                "type": "expression",
                                "name": "v0",
                                "expression": "'BlueMoon2662'",
                                "outputType": "STRING"
                            }
                        ],
                        "resultFormat": "compactedList",
                        "limit": 1001,
                        "filter": {
                            "type": "equals",
                            "column": "user",
                            "matchValueType": "STRING",
                            "matchValue": "BlueMoon2662"
                        },
                        "columns": [
                            "__time",
                            "added",
                            "channel",
                            "cityName",
                            "comment",
                            "commentLength",
                            "countryIsoCode",
                            "countryName",
                            "deleted",
                            "delta",
                            "deltaBucket",
                            "diffUrl",
                            "flags",
                            "isAnonymous",
                            "isMinor",
                            "isNew",
                            "isRobot",
                            "isUnpatrolled",
                            "metroCode",
                            "namespace",
                            "page",
                            "regionIsoCode",
                            "regionName",
                            "v0"
                        ],
                        "context": {
                            "__resultFormat": "array",
                            "__user": "allowAll",
                            "executionMode": "async",
                            "finalize": true,
                            "maxNumTasks": 2,
                            "maxParseExceptions": 0,
                            "queryId": "33b53acb-7533-4880-a81b-51c16c489eab",
                            "scanSignature": "[{\"name\":\"__time\",\"type\":\"LONG\"},{\"name\":\"added\",\"type\":\"LONG\"},{\"name\":\"channel\",\"type\":\"STRING\"},{\"name\":\"cityName\",\"type\":\"STRING\"},{\"name\":\"comment\",\"type\":\"STRING\"},{\"name\":\"commentLength\",\"type\":\"LONG\"},{\"name\":\"countryIsoCode\",\"type\":\"STRING\"},{\"name\":\"countryName\",\"type\":\"STRING\"},{\"name\":\"deleted\",\"type\":\"LONG\"},{\"name\":\"delta\",\"type\":\"LONG\"},{\"name\":\"deltaBucket\",\"type\":\"LONG\"},{\"name\":\"diffUrl\",\"type\":\"STRING\"},{\"name\":\"flags\",\"type\":\"STRING\"},{\"name\":\"isAnonymous\",\"type\":\"STRING\"},{\"name\":\"isMinor\",\"type\":\"STRING\"},{\"name\":\"isNew\",\"type\":\"STRING\"},{\"name\":\"isRobot\",\"type\":\"STRING\"},{\"name\":\"isUnpatrolled\",\"type\":\"STRING\"},{\"name\":\"metroCode\",\"type\":\"STRING\"},{\"name\":\"namespace\",\"type\":\"STRING\"},{\"name\":\"page\",\"type\":\"STRING\"},{\"name\":\"regionIsoCode\",\"type\":\"STRING\"},{\"name\":\"regionName\",\"type\":\"STRING\"},{\"name\":\"v0\",\"type\":\"STRING\"}]",
                            "sqlOuterLimit": 1001,
                            "sqlQueryId": "33b53acb-7533-4880-a81b-51c16c489eab",
                            "sqlStringifyArrays": false
                        },
                        "columnTypes": [
                            "LONG",
                            "LONG",
                            "STRING",
                            "STRING",
                            "STRING",
                            "LONG",
                            "STRING",
                            "STRING",
                            "LONG",
                            "LONG",
                            "LONG",
                            "STRING",
                            "STRING",
                            "STRING",
                            "STRING",
                            "STRING",
                            "STRING",
                            "STRING",
                            "STRING",
                            "STRING",
                            "STRING",
                            "STRING",
                            "STRING",
                            "STRING"
                        ],
                        "granularity": {
                            "type": "all"
                        },
                        "legacy": false
                    }
                },
                "signature": [
                    {
                        "name": "__boost",
                        "type": "LONG"
                    },
                    {
                        "name": "__time",
                        "type": "LONG"
                    },
                    {
                        "name": "added",
                        "type": "LONG"
                    },
                    {
                        "name": "channel",
                        "type": "STRING"
                    },
                    {
                        "name": "cityName",
                        "type": "STRING"
                    },
                    {
                        "name": "comment",
                        "type": "STRING"
                    },
                    {
                        "name": "commentLength",
                        "type": "LONG"
                    },
                    {
                        "name": "countryIsoCode",
                        "type": "STRING"
                    },
                    {
                        "name": "countryName",
                        "type": "STRING"
                    },
                    {
                        "name": "deleted",
                        "type": "LONG"
                    },
                    {
                        "name": "delta",
                        "type": "LONG"
                    },
                    {
                        "name": "deltaBucket",
                        "type": "LONG"
                    },
                    {
                        "name": "diffUrl",
                        "type": "STRING"
                    },
                    {
                        "name": "flags",
                        "type": "STRING"
                    },
                    {
                        "name": "isAnonymous",
                        "type": "STRING"
                    },
                    {
                        "name": "isMinor",
                        "type": "STRING"
                    },
                    {
                        "name": "isNew",
                        "type": "STRING"
                    },
                    {
                        "name": "isRobot",
                        "type": "STRING"
                    },
                    {
                        "name": "isUnpatrolled",
                        "type": "STRING"
                    },
                    {
                        "name": "metroCode",
                        "type": "STRING"
                    },
                    {
                        "name": "namespace",
                        "type": "STRING"
                    },
                    {
                        "name": "page",
                        "type": "STRING"
                    },
                    {
                        "name": "regionIsoCode",
                        "type": "STRING"
                    },
                    {
                        "name": "regionName",
                        "type": "STRING"
                    },
                    {
                        "name": "v0",
                        "type": "STRING"
                    }
                ],
                "shuffleSpec": {
                    "type": "mix"
                },
                "maxWorkerCount": 1
            },
            "phase": "FINISHED",
            "workerCount": 1,
            "partitionCount": 1,
            "shuffle": "mix",
            "output": "localStorage",
            "startTime": "2024-07-31T15:20:21.255Z",
            "duration": 103
        },
        {
            "stageNumber": 1,
            "definition": {
                "id": "query-9b93f6f7-ab0e-48f5-986a-3520f84f0804_1",
                "input": [
                    {
                        "type": "stage",
                        "stage": 0
                    }
                ],
                "processor": {
                    "type": "limit",
                    "limit": 1001
                },
                "signature": [
                    {
                        "name": "__boost",
                        "type": "LONG"
                    },
                    {
                        "name": "__time",
                        "type": "LONG"
                    },
                    {
                        "name": "added",
                        "type": "LONG"
                    },
                    {
                        "name": "channel",
                        "type": "STRING"
                    },
                    {
                        "name": "cityName",
                        "type": "STRING"
                    },
                    {
                        "name": "comment",
                        "type": "STRING"
                    },
                    {
                        "name": "commentLength",
                        "type": "LONG"
                    },
                    {
                        "name": "countryIsoCode",
                        "type": "STRING"
                    },
                    {
                        "name": "countryName",
                        "type": "STRING"
                    },
                    {
                        "name": "deleted",
                        "type": "LONG"
                    },
                    {
                        "name": "delta",
                        "type": "LONG"
                    },
                    {
                        "name": "deltaBucket",
                        "type": "LONG"
                    },
                    {
                        "name": "diffUrl",
                        "type": "STRING"
                    },
                    {
                        "name": "flags",
                        "type": "STRING"
                    },
                    {
                        "name": "isAnonymous",
                        "type": "STRING"
                    },
                    {
                        "name": "isMinor",
                        "type": "STRING"
                    },
                    {
                        "name": "isNew",
                        "type": "STRING"
                    },
                    {
                        "name": "isRobot",
                        "type": "STRING"
                    },
                    {
                        "name": "isUnpatrolled",
                        "type": "STRING"
                    },
                    {
                        "name": "metroCode",
                        "type": "STRING"
                    },
                    {
                        "name": "namespace",
                        "type": "STRING"
                    },
                    {
                        "name": "page",
                        "type": "STRING"
                    },
                    {
                        "name": "regionIsoCode",
                        "type": "STRING"
                    },
                    {
                        "name": "regionName",
                        "type": "STRING"
                    },
                    {
                        "name": "v0",
                        "type": "STRING"
                    }
                ],
                "shuffleSpec": {
                    "type": "maxCount",
                    "clusterBy": {
                        "columns": [
                            {
                                "columnName": "__boost",
                                "order": "ASCENDING"
                            }
                        ]
                    },
                    "partitions": 1
                },
                "maxWorkerCount": 1
            },
            "phase": "FINISHED",
            "workerCount": 1,
            "partitionCount": 1,
            "shuffle": "globalSort",
            "output": "localStorage",
            "startTime": "2024-07-31T15:20:21.355Z",
            "duration": 10,
            "sort": true
        }
    ],
    "counters": {
        "0": {
            "0": {
                "input0": {
                    "type": "channel",
                    "rows": [
                        24433
                    ],
                    "bytes": [
                        7393933
                    ],
                    "files": [
                        22
                    ],
                    "totalFiles": [
                        22
                    ]
                }
            }
        },
        "1": {
            "0": {
                "sortProgress": {
                    "type": "sortProgress",
                    "totalMergingLevels": -1,
                    "levelToTotalBatches": {},
                    "levelToMergedBatches": {},
                    "totalMergersForUltimateLevel": -1,
                    "triviallyComplete": true,
                    "progressDigest": 1
                }
            }
        }
    },
    "warnings": []
}
  ```
</details>


### 获取查询结果 {#get-query-results}

获取已完成查询的结果。结果被分成多个页面，因此你可以使用可选的 `page` 参数来筛选获取的结果。Druid 会返回每个页面的组成信息及其页码（`id`）。关于页面的信息，请参阅[获取查询状态](#get-query-status)。

如果未传入页码，所有结果会在同一个响应中按顺序返回。如果结果集很大，可能会因 `druid.router.http.readTimeout` 的配置值而超时。

获取摄取查询的查询结果时，返回空响应。

#### URL {#url-6}

`GET` `/druid/v2/sql/statements/{queryId}/results`

#### 查询参数 {#query-parameters-3}
* `page`（可选）
    * 类型：Int
    * 按页码获取结果。如果未指定，则在同一个响应中从第 0 页到第 N 页按顺序返回所有结果。
* `resultFormat`（可选）
    * 类型：String
    * 定义结果的呈现格式。支持以下选项：`arrayLines`、`objectLines`、`array`、`object` 和 `csv`。默认为 `object`。
* `filename`（可选）
    * 类型：String  
    * 如果设置，则在响应中添加 `Content-Disposition` 头，其值为 `attachment; filename={filename}`。文件名长度不得超过 255 个字符，且不得包含字符 `/`、`\`、`:`、`*`、`?`、`"`、`<`、`>`、`|`、`\0`、`\n` 或 `\r`。

#### 响应 {#responses-4}

<Tabs :tabs='[{"label":"200 SUCCESS","value":"9"},{"label":"400 BAD REQUEST","value":"10"},{"label":"404 NOT FOUND","value":"11"},{"label":"500 SERVER ERROR","value":"12"}]'>

<TabItem value="9">


*成功获取查询结果*

</TabItem>
<TabItem value="10">


*查询仍在进行中。返回一个 JSON 对象，格式如下，详细描述错误：*

```json
{
    "error": "Summary of the encountered error.",
    "errorCode": "Well-defined error code.",
    "persona": "Role or persona associated with the error.",
    "category": "Classification of the error.",
    "errorMessage": "Summary of the encountered issue with expanded information.",
    "context": "Additional context about the error."
}
```

</TabItem>
<TabItem value="11">


*查询不存在、失败或已取消*

</TabItem>
<TabItem value="12">


*由于查询有误而抛出错误。返回一个 JSON 对象，格式如下，详细描述错误：*

```json
{
    "error": "Summary of the encountered error.",
    "errorCode": "Well-defined error code.",
    "persona": "Role or persona associated with the error.",
    "category": "Classification of the error.",
    "errorMessage": "Summary of the encountered issue with expanded information.",
    "context": "Additional context about the error."
}
```

</TabItem>
</Tabs>

---

#### 请求示例 {#sample-request-6}

以下示例获取指定 ID 为 `query-f3bca219-173d-44d4-bdc7-5002e910352f` 的查询的结果。

<Tabs :tabs='[{"label":"cURL","value":"13"},{"label":"HTTP","value":"14"}]'>

<TabItem value="13">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/v2/sql/statements/query-f3bca219-173d-44d4-bdc7-5002e910352f/results"
```

</TabItem>
<TabItem value="14">


```HTTP
GET /druid/v2/sql/statements/query-f3bca219-173d-44d4-bdc7-5002e910352f/results HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 响应示例 {#sample-response-6}

<details>
  <summary>查看响应</summary>

  ```json
[
    {
        "__time": 1442018818771,
        "channel": "#en.wikipedia",
        "cityName": "",
        "comment": "added project",
        "countryIsoCode": "",
        "countryName": "",
        "isAnonymous": 0,
        "isMinor": 0,
        "isNew": 0,
        "isRobot": 0,
        "isUnpatrolled": 0,
        "metroCode": 0,
        "namespace": "Talk",
        "page": "Talk:Oswald Tilghman",
        "regionIsoCode": "",
        "regionName": "",
        "user": "GELongstreet",
        "delta": 36,
        "added": 36,
        "deleted": 0
    },
    {
        "__time": 1442018820496,
        "channel": "#ca.wikipedia",
        "cityName": "",
        "comment": "Robot inserta {{Commonscat}} que enllaça amb [[commons:category:Rallicula]]",
        "countryIsoCode": "",
        "countryName": "",
        "isAnonymous": 0,
        "isMinor": 1,
        "isNew": 0,
        "isRobot": 1,
        "isUnpatrolled": 0,
        "metroCode": 0,
        "namespace": "Main",
        "page": "Rallicula",
        "regionIsoCode": "",
        "regionName": "",
        "user": "PereBot",
        "delta": 17,
        "added": 17,
        "deleted": 0
    },
    {
        "__time": 1442018825474,
        "channel": "#en.wikipedia",
        "cityName": "Auburn",
        "comment": "/* Status of peremptory norms under international law */ fixed spelling of 'Wimbledon'",
        "countryIsoCode": "AU",
        "countryName": "Australia",
        "isAnonymous": 1,
        "isMinor": 0,
        "isNew": 0,
        "isRobot": 0,
        "isUnpatrolled": 0,
        "metroCode": 0,
        "namespace": "Main",
        "page": "Peremptory norm",
        "regionIsoCode": "NSW",
        "regionName": "New South Wales",
        "user": "60.225.66.142",
        "delta": 0,
        "added": 0,
        "deleted": 0
    },
    {
        "__time": 1442018828770,
        "channel": "#vi.wikipedia",
        "cityName": "",
        "comment": "fix Lỗi CS1: ngày tháng",
        "countryIsoCode": "",
        "countryName": "",
        "isAnonymous": 0,
        "isMinor": 1,
        "isNew": 0,
        "isRobot": 1,
        "isUnpatrolled": 0,
        "metroCode": 0,
        "namespace": "Main",
        "page": "Apamea abruzzorum",
        "regionIsoCode": "",
        "regionName": "",
        "user": "Cheers!-bot",
        "delta": 18,
        "added": 18,
        "deleted": 0
    },
    {
        "__time": 1442018831862,
        "channel": "#vi.wikipedia",
        "cityName": "",
        "comment": "clean up using [[Project:AWB|AWB]]",
        "countryIsoCode": "",
        "countryName": "",
        "isAnonymous": 0,
        "isMinor": 0,
        "isNew": 0,
        "isRobot": 1,
        "isUnpatrolled": 0,
        "metroCode": 0,
        "namespace": "Main",
        "page": "Atractus flammigerus",
        "regionIsoCode": "",
        "regionName": "",
        "user": "ThitxongkhoiAWB",
        "delta": 18,
        "added": 18,
        "deleted": 0
    },
    {
        "__time": 1442018833987,
        "channel": "#vi.wikipedia",
        "cityName": "",
        "comment": "clean up using [[Project:AWB|AWB]]",
        "countryIsoCode": "",
        "countryName": "",
        "isAnonymous": 0,
        "isMinor": 0,
        "isNew": 0,
        "isRobot": 1,
        "isUnpatrolled": 0,
        "metroCode": 0,
        "namespace": "Main",
        "page": "Agama mossambica",
        "regionIsoCode": "",
        "regionName": "",
        "user": "ThitxongkhoiAWB",
        "delta": 18,
        "added": 18,
        "deleted": 0
    },
    {
        "__time": 1442018837009,
        "channel": "#ca.wikipedia",
        "cityName": "",
        "comment": "/* Imperi Austrohongarès */",
        "countryIsoCode": "",
        "countryName": "",
        "isAnonymous": 0,
        "isMinor": 0,
        "isNew": 0,
        "isRobot": 0,
        "isUnpatrolled": 0,
        "metroCode": 0,
        "namespace": "Main",
        "page": "Campanya dels Balcans (1914-1918)",
        "regionIsoCode": "",
        "regionName": "",
        "user": "Jaumellecha",
        "delta": -20,
        "added": 0,
        "deleted": 20
    },
    {
        "__time": 1442018839591,
        "channel": "#en.wikipedia",
        "cityName": "",
        "comment": "adding comment on notability and possible COI",
        "countryIsoCode": "",
        "countryName": "",
        "isAnonymous": 0,
        "isMinor": 0,
        "isNew": 1,
        "isRobot": 0,
        "isUnpatrolled": 1,
        "metroCode": 0,
        "namespace": "Talk",
        "page": "Talk:Dani Ploeger",
        "regionIsoCode": "",
        "regionName": "",
        "user": "New Media Theorist",
        "delta": 345,
        "added": 345,
        "deleted": 0
    },
    {
        "__time": 1442018841578,
        "channel": "#en.wikipedia",
        "cityName": "",
        "comment": "Copying assessment table to wiki",
        "countryIsoCode": "",
        "countryName": "",
        "isAnonymous": 0,
        "isMinor": 0,
        "isNew": 0,
        "isRobot": 1,
        "isUnpatrolled": 0,
        "metroCode": 0,
        "namespace": "User",
        "page": "User:WP 1.0 bot/Tables/Project/Pubs",
        "regionIsoCode": "",
        "regionName": "",
        "user": "WP 1.0 bot",
        "delta": 121,
        "added": 121,
        "deleted": 0
    },
    {
        "__time": 1442018845821,
        "channel": "#vi.wikipedia",
        "cityName": "",
        "comment": "clean up using [[Project:AWB|AWB]]",
        "countryIsoCode": "",
        "countryName": "",
        "isAnonymous": 0,
        "isMinor": 0,
        "isNew": 0,
        "isRobot": 1,
        "isUnpatrolled": 0,
        "metroCode": 0,
        "namespace": "Main",
        "page": "Agama persimilis",
        "regionIsoCode": "",
        "regionName": "",
        "user": "ThitxongkhoiAWB",
        "delta": 18,
        "added": 18,
        "deleted": 0
    }
]
  ```
</details>

### 取消查询 {#cancel-a-query-1}

取消正在运行或已被接受的查询。

#### URL {#url-7}

`DELETE` `/druid/v2/sql/statements/{queryId}`

#### 响应 {#responses-5}

<Tabs :tabs='[{"label":"200 OK","value":"15"},{"label":"202 ACCEPTED","value":"16"},{"label":"404 SERVER ERROR","value":"17"}]'>

<TabItem value="15">


*无操作，因为查询当前状态不允许取消*

</TabItem>
<TabItem value="16">


*成功接受取消查询的请求*

</TabItem>
<TabItem value="17">


*查询 ID 无效。返回一个 JSON 对象，格式如下，详细描述错误：*

```json
{
    "error": "Summary of the encountered error.",
    "errorCode": "Well-defined error code.",
    "persona": "Role or persona associated with the error.",
    "category": "Classification of the error.",
    "errorMessage": "Summary of the encountered issue with expanded information.",
    "context": "Additional context about the error."
}
```

</TabItem>
</Tabs>

---

#### 请求示例 {#sample-request-7}

以下示例取消指定 ID 为 `query-945c9633-2fa2-49ab-80ae-8221c38c024da` 的查询。

<Tabs :tabs='[{"label":"cURL","value":"18"},{"label":"HTTP","value":"19"}]'>

<TabItem value="18">


```shell
curl --request DELETE "http://ROUTER_IP:ROUTER_PORT/druid/v2/sql/statements/query-945c9633-2fa2-49ab-80ae-8221c38c024da"
```

</TabItem>
<TabItem value="19">


```HTTP
DELETE /druid/v2/sql/statements/query-945c9633-2fa2-49ab-80ae-8221c38c024da HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 响应示例 {#sample-response-7}

成功的请求返回 HTTP `202 ACCEPTED` 状态码，响应体为空。
