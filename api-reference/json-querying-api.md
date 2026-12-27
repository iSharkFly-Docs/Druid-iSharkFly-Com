---
title: "JSON 查询 API"
sidebar_label: "JSON 查询"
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

# JSON 查询 API

本文介绍向 Apache&circledR; Druid 提交基于 JSON 的[原生查询](../querying/querying.md)的 API 端点。

本文中，`http://SERVICE_IP:SERVICE_PORT` 是部署的服务器地址和服务端口的占位符。例如，在快速入门配置中，请将 `http://ROUTER_IP:ROUTER_PORT` 替换为 `http://localhost:8888`。


## 提交查询 {#submit-a-query}

提交基于 JSON 的原生查询。请求体即为原生查询本身。

Druid 针对不同的使用场景支持多种类型的查询。所有查询都需要以下属性：
* `queryType`：表示查询类型的字符串。Druid 支持以下原生查询类型：`timeseries`、`topN`、`groupBy`、`timeBoundaries`、`segmentMetadata`、`datasourceMetadata`、`scan` 和 `search`。
* `dataSource`：定义查询数据来源的字符串或对象。最常见的值是要查询的数据源名称。更多信息请参阅[数据源](../querying/datasource.md)。

有关根据查询类型或使用场景所需的其他属性，请参阅[可用的原生查询](../querying/querying.md#available-queries)。

### URL {#url}

`POST` `/druid/v2`

### 查询参数 {#query-parameters}

* `pretty`（可选）
  * Druid 以缩进和换行的美化格式返回响应。

### 响应 {#responses}

<Tabs :tabs='[{"label":"200 成功","value":"1"},{"label":"400 错误请求","value":"2"}]'>

<TabItem value="1">


*成功提交查询*

</TabItem>
<TabItem value="2">


*因查询有误而抛出的错误。返回一个描述错误的 JSON 对象，格式如下：*

```json
{
    "error": "A well-defined error code.",
    "errorMessage": "A message with additional details about the error.",
    "errorClass": "Class of exception that caused this error.",
    "host": "The host on which the error occurred."
}
```
有关可能的错误信息，请参阅[查询执行失败](../querying/querying.md#query-execution-failures)。

</TabItem>
</Tabs>

---

### 示例查询：`topN` {#example-query-topn}

以下示例展示了一个 `topN` 查询。该查询分析 `social_media` 数据源，从 `username` 维度中返回按 `views` 指标计算浏览量最高的前五名用户。

<Tabs :tabs='[{"label":"cURL","value":"3"},{"label":"HTTP","value":"4"}]'>

<TabItem value="3">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/v2?pretty=null" \
--header 'Content-Type: application/json' \
--data '{
  "queryType": "topN",
  "dataSource": "social_media",
  "dimension": "username",
  "threshold": 5,
  "metric": "views",
  "granularity": "all",
  "aggregations": [
    {
      "type": "longSum",
      "name": "views",
      "fieldName": "views"
    }
  ],
  "intervals": [
    "2022-01-01T00:00:00.000/2024-01-01T00:00:00.000"
  ]
}'
```
</TabItem>
<TabItem value="4">


```HTTP
POST /druid/v2?pretty=null HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
Content-Length: 336

{
  "queryType": "topN",
  "dataSource": "social_media",
  "dimension": "username",
  "threshold": 5,
  "metric": "views",
  "granularity": "all",
  "aggregations": [
    {
      "type": "longSum",
      "name": "views",
      "fieldName": "views"
    }
  ],
  "intervals": [
    "2022-01-01T00:00:00.000/2024-01-01T00:00:00.000"
  ]
}
```

</TabItem>
</Tabs>

#### 示例响应：`topN` {#example-response-topn}

<details>
  <summary>查看响应</summary>

  ```json
[
    {
        "timestamp": "2023-07-03T18:49:54.848Z",
        "result": [
            {
                "views": 11591218026,
                "username": "gus"
            },
            {
                "views": 11578638578,
                "username": "miette"
            },
            {
                "views": 11561618880,
                "username": "leon"
            },
            {
                "views": 11552609824,
                "username": "mia"
            },
            {
                "views": 11551537517,
                "username": "milton"
            }
        ]
    }
]
  ```
</details>

### 示例查询：`groupBy` {#example-query-groupby}

以下示例提交一个 `groupBy` 类型的 JSON 查询，从 `social_media` 数据源中检索帖子投票比率最高的 `username`。

在此查询中：
* `upvoteSum` 聚合器计算每个用户的 `upvotes` 总和。
* `postCount` 聚合器计算每个用户的帖子总数。
* `upvoteToPostRatio` 是对 `upvoteSum` 和 `postCount` 进行的后聚合，通过相除计算出比率。
* 结果按 `upvoteToPostRatio` 降序排序。

<Tabs :tabs='[{"label":"cURL","value":"5"},{"label":"HTTP","value":"6"}]'>

<TabItem value="5">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/v2" \
--header 'Content-Type: application/json' \
--data '{
  "queryType": "groupBy",
  "dataSource": "social_media",
  "dimensions": ["username"],
  "granularity": "all",
  "aggregations": [
    { "type": "doubleSum", "name": "upvoteSum", "fieldName": "upvotes" },
    { "type": "count", "name": "postCount", "fieldName": "post_title" }
  ],
  "postAggregations": [
    {
      "type": "arithmetic",
      "name": "upvoteToPostRatio",
      "fn": "/",
      "fields": [
        { "type": "fieldAccess", "name": "upvoteSum", "fieldName": "upvoteSum" },
        { "type": "fieldAccess", "name": "postCount", "fieldName": "postCount" }
      ]
    }
  ],
  "intervals": ["2022-01-01T00:00:00.000/2024-01-01T00:00:00.000"],
  "limitSpec": {
    "type": "default",
    "limit": 1,
    "columns": [
      { "dimension": "upvoteToPostRatio", "direction": "descending" }
    ]
  }
}'
```

</TabItem>

<TabItem value="6">

```HTTP
POST /druid/v2?pretty=null HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
Content-Length: 817

{
  "queryType": "groupBy",
  "dataSource": "social_media",
  "dimensions": ["username"],
  "granularity": "all",
  "aggregations": [
    { "type": "doubleSum", "name": "upvoteSum", "fieldName": "upvotes" },
    { "type": "count", "name": "postCount", "fieldName": "post_title" }
  ],
  "postAggregations": [
    {
      "type": "arithmetic",
      "name": "upvoteToPostRatio",
      "fn": "/",
      "fields": [
        { "type": "fieldAccess", "name": "upvoteSum", "fieldName": "upvoteSum" },
        { "type": "fieldAccess", "name": "postCount", "fieldName": "postCount" }
      ]
    }
  ],
  "intervals": ["2022-01-01T00:00:00.000/2024-01-01T00:00:00.000"],
  "limitSpec": {
    "type": "default",
    "limit": 1,
    "columns": [
      { "dimension": "upvoteToPostRatio", "direction": "descending" }
    ]
  }
}
```

</TabItem>
</Tabs>

#### 示例响应：`groupBy` {#example-response-groupby}

<details>
  <summary>查看响应</summary>

```json
[
    {
        "version": "v1",
        "timestamp": "2022-01-01T00:00:00.000Z",
        "event": {
            "upvoteSum": 8.0419541E7,
            "upvoteToPostRatio": 69.53014661762697,
            "postCount": 1156614,
            "username": "miette"
        }
    }
]
```
</details>

## 查看正在运行的查询 {#observe-running-queries}

原生查询运行期间，你可以在正在运行的查询列表 `GET /druid/v2/sql/queries` 中找到它。该列表由 Broker 提供，涵盖 Broker 正在执行的所有查询，包括提交到 `/druid/v2` 的原生查询。提交到 `/druid/v2` 的原生查询带有 `"engine": "native"` 和 `queryId`，但没有 `sqlQueryId`；执行 SQL 语句的原生查询还会携带该语句的 `sqlQueryId`。

你可以通过 `GET /druid/v2/sql/queries/{queryId}/reports?engine=native` 并使用 `queryId` 获取正在运行的查询文本。由于查询 ID 在不同引擎之间并不唯一，因此原生查询必须提供 `engine` 参数。只有有权查看该查询的用户才能获取其文本：对 `STATE` 资源具有 READ 权限的用户可以查看所有查询，其他用户只能查看自己的查询。

完整的 API 说明，请参阅[列出正在运行的查询](sql-api.md#list-running-queries)和[获取正在运行查询的详细信息](sql-api.md#get-running-query-details)。

## 获取查询的段信息 {#get-segment-information-for-query}

检索一个数组，其中包含段信息对象，包括与请求体中提供的查询相关联的服务器位置。

### URL {#url-1}

`POST` `/druid/v2/candidates`

### 查询参数 {#query-parameters-1}

* `pretty`（可选）
  *  Druid 以缩进和换行的美化格式返回响应。

### 响应 {#responses-1}

<Tabs :tabs='[{"label":"200 成功","value":"7"},{"label":"400 错误请求","value":"8"}]'>

<TabItem value="7">


*成功检索段信息*

</TabItem>
<TabItem value="8">


*因查询有误而抛出的错误。返回一个描述错误的 JSON 对象，格式如下：*

```json
{
    "error": "A well-defined error code.",
    "errorMessage": "A message with additional details about the error.",
    "errorClass": "Class of exception that caused this error.",
    "host": "The host on which the error occurred."
}
```

有关可能的错误信息，请参阅[查询执行失败](../querying/querying.md#query-execution-failures)。

</TabItem>
</Tabs>

---

### 请求示例 {#sample-request}

<Tabs :tabs='[{"label":"cURL","value":"9"},{"label":"HTTP","value":"10"}]'>

<TabItem value="9">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/v2/candidates" \
--header 'Content-Type: application/json' \
--data '{
  "queryType": "topN",
  "dataSource": "social_media",
  "dimension": "username",
  "threshold": 5,
  "metric": "views",
  "granularity": "all",
  "aggregations": [
    {
      "type": "longSum",
      "name": "views",
      "fieldName": "views"
    }
  ],
  "intervals": [
    "2022-01-01T00:00:00.000/2024-01-01T00:00:00.000"
  ]
}'
```

</TabItem>
<TabItem value="10">


```HTTP
POST /druid/v2/candidates HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
Content-Length: 336

{
  "queryType": "topN",
  "dataSource": "social_media",
  "dimension": "username",
  "threshold": 5,
  "metric": "views",
  "granularity": "all",

  "aggregations": [
    {
      "type": "longSum",
      "name": "views",
      "fieldName": "views"
    }
  ],
  "intervals": [
    "2020-01-01T00:00:00.000/2024-01-01T00:00:00.000"
  ]
}
```

</TabItem>
</Tabs>

### 响应示例 {#sample-response}

<details>
  <summary>查看响应</summary>

  ```json
[
    {
        "interval": "2023-07-03T18:00:00.000Z/2023-07-03T19:00:00.000Z",
        "version": "2023-07-03T18:51:18.905Z",
        "partitionNumber": 0,
        "size": 21563693,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-03T19:00:00.000Z/2023-07-03T20:00:00.000Z",
        "version": "2023-07-03T19:00:00.657Z",
        "partitionNumber": 0,
        "size": 6057236,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-05T21:00:00.000Z/2023-07-05T22:00:00.000Z",
        "version": "2023-07-05T21:09:58.102Z",
        "partitionNumber": 0,
        "size": 223926186,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-05T21:00:00.000Z/2023-07-05T22:00:00.000Z",
        "version": "2023-07-05T21:09:58.102Z",
        "partitionNumber": 1,
        "size": 20244827,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-05T22:00:00.000Z/2023-07-05T23:00:00.000Z",
        "version": "2023-07-05T22:00:00.524Z",
        "partitionNumber": 0,
        "size": 104628051,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-05T22:00:00.000Z/2023-07-05T23:00:00.000Z",
        "version": "2023-07-05T22:00:00.524Z",
        "partitionNumber": 1,
        "size": 1603995,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-05T23:00:00.000Z/2023-07-06T00:00:00.000Z",
        "version": "2023-07-05T23:21:55.242Z",
        "partitionNumber": 0,
        "size": 181506843,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T00:00:00.000Z/2023-07-06T01:00:00.000Z",
        "version": "2023-07-06T00:02:08.498Z",
        "partitionNumber": 0,
        "size": 9170974,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T00:00:00.000Z/2023-07-06T01:00:00.000Z",
        "version": "2023-07-06T00:02:08.498Z",
        "partitionNumber": 1,
        "size": 23969632,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T01:00:00.000Z/2023-07-06T02:00:00.000Z",
        "version": "2023-07-06T01:13:53.982Z",
        "partitionNumber": 0,
        "size": 599895,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T01:00:00.000Z/2023-07-06T02:00:00.000Z",
        "version": "2023-07-06T01:13:53.982Z",
        "partitionNumber": 1,
        "size": 1627041,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T02:00:00.000Z/2023-07-06T03:00:00.000Z",
        "version": "2023-07-06T02:55:50.701Z",
        "partitionNumber": 0,
        "size": 629753,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T02:00:00.000Z/2023-07-06T03:00:00.000Z",
        "version": "2023-07-06T02:55:50.701Z",
        "partitionNumber": 1,
        "size": 1342360,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T04:00:00.000Z/2023-07-06T05:00:00.000Z",
        "version": "2023-07-06T04:02:36.562Z",
        "partitionNumber": 0,
        "size": 2131434,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T05:00:00.000Z/2023-07-06T06:00:00.000Z",
        "version": "2023-07-06T05:23:27.856Z",
        "partitionNumber": 0,
        "size": 797161,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T05:00:00.000Z/2023-07-06T06:00:00.000Z",
        "version": "2023-07-06T05:23:27.856Z",
        "partitionNumber": 1,
        "size": 1176858,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T06:00:00.000Z/2023-07-06T07:00:00.000Z",
        "version": "2023-07-06T06:46:34.638Z",
        "partitionNumber": 0,
        "size": 2148760,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T07:00:00.000Z/2023-07-06T08:00:00.000Z",
        "version": "2023-07-06T07:38:28.050Z",
        "partitionNumber": 0,
        "size": 2040748,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T08:00:00.000Z/2023-07-06T09:00:00.000Z",
        "version": "2023-07-06T08:27:31.407Z",
        "partitionNumber": 0,
        "size": 678723,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T08:00:00.000Z/2023-07-06T09:00:00.000Z",
        "version": "2023-07-06T08:27:31.407Z",
        "partitionNumber": 1,
        "size": 1437866,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T10:00:00.000Z/2023-07-06T11:00:00.000Z",
        "version": "2023-07-06T10:02:42.079Z",
        "partitionNumber": 0,
        "size": 1671296,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T11:00:00.000Z/2023-07-06T12:00:00.000Z",
        "version": "2023-07-06T11:27:23.902Z",
        "partitionNumber": 0,
        "size": 574893,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T11:00:00.000Z/2023-07-06T12:00:00.000Z",
        "version": "2023-07-06T11:27:23.902Z",
        "partitionNumber": 1,
        "size": 1427384,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T12:00:00.000Z/2023-07-06T13:00:00.000Z",
        "version": "2023-07-06T12:52:00.846Z",
        "partitionNumber": 0,
        "size": 2115172,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T14:00:00.000Z/2023-07-06T15:00:00.000Z",
        "version": "2023-07-06T14:32:33.926Z",
        "partitionNumber": 0,
        "size": 589108,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T14:00:00.000Z/2023-07-06T15:00:00.000Z",
        "version": "2023-07-06T14:32:33.926Z",
        "partitionNumber": 1,
        "size": 1392649,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T15:00:00.000Z/2023-07-06T16:00:00.000Z",
        "version": "2023-07-06T15:53:25.467Z",
        "partitionNumber": 0,
        "size": 2037851,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T16:00:00.000Z/2023-07-06T17:00:00.000Z",
        "version": "2023-07-06T16:02:26.568Z",
        "partitionNumber": 0,
        "size": 230400650,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T16:00:00.000Z/2023-07-06T17:00:00.000Z",
        "version": "2023-07-06T16:02:26.568Z",
        "partitionNumber": 1,
        "size": 38209056,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    },
    {
        "interval": "2023-07-06T17:00:00.000Z/2023-07-06T18:00:00.000Z",
        "version": "2023-07-06T17:00:02.391Z",
        "partitionNumber": 0,
        "size": 211099463,
        "locations": [
            {
                "name": "localhost:8083",
                "host": "localhost:8083",
                "hostAndTlsPort": null,
                "maxSize": 300000000000,
                "type": "historical",
                "tier": "_default_tier",
                "priority": 0
            }
        ]
    }
]
  ```
</details>
