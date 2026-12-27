---
title: "保留规则 API"
sidebar_label: "保留规则"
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

# 保留规则 API

本文介绍用于管理 Apache&circledR; Druid 中保留规则的 API 端点。你可以通过 Druid Web 控制台或 API 配置保留规则。

Druid 使用保留规则来决定集群中保留哪些数据。Druid 支持加载规则、删除规则和广播规则。更多信息请参阅[使用规则删除和保留数据](../operations/rule-configuration.md)。

本文中，`http://ROUTER_IP:ROUTER_PORT` 是 Router 服务地址和端口的占位符。请将其替换为你的部署信息。例如，快速入门部署可使用 `http://localhost:8888`。

## 更新数据源的保留规则 {#update-retention-rules-for-a-datasource}

更新数据源的一条或多条保留规则。请求体接收保留规则对象数组。有关定义保留规则的详细信息，请参阅以下内容：

* [加载规则](../operations/rule-configuration.md#load-rules)
* [删除规则](../operations/rule-configuration.md#drop-rules)
* [广播规则](../operations/rule-configuration.md#broadcast-rules)

此请求会覆盖该数据源已有的所有规则。
Druid 按规则的出现顺序读取规则；更多信息请参阅[规则结构](../operations/rule-configuration.md)。

请注意，即使数据源不存在，此端点也会返回 HTTP `200 OK`。

### URL {#url}

`POST` `/druid/coordinator/v1/rules/{dataSource}`

### 请求头参数 {#header-parameters}

该端点支持一组可选的请求头参数，用于填充审计历史中 `auditInfo` 属性的 `author` 和 `comment` 字段。

* `X-Druid-Author`（可选）
  * 类型：String
  * 表示进行配置变更的作者的字符串。
* `X-Druid-Comment`（可选）
  * 类型：String
  * 描述此次更新的字符串。

### 响应 {#responses}

<Tabs :tabs='[{"label":"200 成功","value":"1"}]'>

<TabItem value="1">


*成功更新指定数据源的保留规则*

</TabItem>
</Tabs>

---

### 请求示例 {#sample-request}

以下示例为 `kttm1` 数据源设置一组广播、加载和删除保留规则。

<Tabs :tabs='[{"label":"cURL","value":"2"},{"label":"HTTP","value":"3"}]'>

<TabItem value="2">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/rules/kttm1" \
--header 'X-Druid-Author: doc intern' \
--header 'X-Druid-Comment: submitted via api' \
--header 'Content-Type: application/json' \
--data '[
    {
        "type": "broadcastForever"
    },
    {
        "type": "loadForever",
        "tieredReplicants": {
            "_default_tier": 2
        },
        "useDefaultTierForNull": true
    },
    {
        "type": "dropByPeriod",
        "period": "P1M"
    }
]'
```

</TabItem>
<TabItem value="3">


```HTTP
POST /druid/coordinator/v1/rules/kttm1 HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
X-Druid-Author: doc intern
X-Druid-Comment: submitted via api
Content-Type: application/json
Content-Length: 273

[
    {
        "type": "broadcastForever"
    },
    {
        "type": "loadForever",
        "tieredReplicants": {
            "_default_tier": 1
        },
        "useDefaultTierForNull": true
    },
    {
        "type": "dropByPeriod",
        "period": "P1M"
    }
]
```

</TabItem>
</Tabs>

### 响应示例 {#sample-response}

成功的请求会返回 HTTP `200 OK` 状态码和空的响应体。

## 更新所有数据源的默认保留规则 {#update-default-retention-rules-for-all-datasources}

更新所有数据源的一条或多条默认保留规则。请在请求体中以对象数组的形式提交保留规则。有关定义保留规则的详细信息，请参阅以下内容：

* [加载规则](../operations/rule-configuration.md#load-rules)
* [删除规则](../operations/rule-configuration.md#drop-rules)
* [广播规则](../operations/rule-configuration.md#broadcast-rules)

此请求会覆盖所有数据源已有的规则。若要删除所有数据源的默认保留规则，请在请求体中提交空的规则数组。规则按其出现顺序读取；更多信息请参阅[规则结构](../operations/rule-configuration.md)。

### URL {#url-1}

`POST` `/druid/coordinator/v1/rules/_default`

### 请求头参数 {#header-parameters-1}

该端点支持一组可选的请求头参数，用于填充审计历史中 `auditInfo` 属性的 `author` 和 `comment` 字段。

* `X-Druid-Author`（可选）
  * 类型：String
  * 表示进行配置变更的作者的字符串。
* `X-Druid-Comment`（可选）
  * 类型：String
  * 描述此次更新的字符串。

### 响应 {#responses-1}

<Tabs :tabs='[{"label":"200 成功","value":"4"},{"label":"500 服务器错误","value":"5"}]'>

<TabItem value="4">


*成功更新默认保留规则*

</TabItem>
<TabItem value="5">


*请求体有误*

</TabItem>
</Tabs>

---

### 请求示例 {#sample-request-1}

以下示例将所有数据源的默认保留规则更新为 `loadByInterval` 规则。

<Tabs :tabs='[{"label":"cURL","value":"6"},{"label":"HTTP","value":"7"}]'>

<TabItem value="6">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/rules/_default" \
--header 'Content-Type: application/json' \
--data '[
    {
        "type": "loadByInterval",
        "tieredReplicants": {},
        "useDefaultTierForNull": false,
        "interval": "2010-01-01/2020-01-01"
    }
]'
```

</TabItem>
<TabItem value="7">


```HTTP
POST /druid/coordinator/v1/rules/_default HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
Content-Length: 205

[
    {
        "type": "loadByInterval",
        "tieredReplicants": {},
        "useDefaultTierForNull": false,
        "interval": "2010-01-01/2020-01-01"
    }
]
```

</TabItem>
</Tabs>

### 响应示例 {#sample-response-1}

成功的请求会返回 HTTP `200 OK` 状态码和空的响应体。

## 获取所有保留规则的数组 {#get-an-array-of-all-retention-rules}

检索集群中所有当前的保留规则，包括默认保留规则。返回一个数组，其中每个对象对应一个数据源及其关联的保留规则。

### URL {#url-2}

`GET` `/druid/coordinator/v1/rules`

### 响应 {#responses-2}

<Tabs :tabs='[{"label":"200 成功","value":"8"}]'>

<TabItem value="8">


*成功检索保留规则*

</TabItem>
</Tabs>

---

### 请求示例 {#sample-request-2}

<Tabs :tabs='[{"label":"cURL","value":"9"},{"label":"HTTP","value":"10"}]'>

<TabItem value="9">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/rules"
```

</TabItem>
<TabItem value="10">


```HTTP
GET /druid/coordinator/v1/rules HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

### 响应示例 {#sample-response-2}

<details>
  <summary>查看响应</summary>

  ```json
{
    "_default": [
        {
            "tieredReplicants": {
                "_default_tier": 2
            },
            "type": "loadForever"
        }
    ],
    "social_media": [
        {
            "interval": "2023-01-01T00:00:00.000Z/2023-02-01T00:00:00.000Z",
            "type": "dropByInterval"
        }
    ],
    "wikipedia_api": []
}
  ```
</details>

## 获取数据源的保留规则数组 {#get-an-array-of-retention-rules-for-a-datasource}

检索单个数据源的规则对象数组。如果没有保留规则，则返回空数组。

请注意，即使数据源不存在，此端点也会返回 HTTP `200 OK` 状态码。

### URL {#url-3}

`GET` `/druid/coordinator/v1/rules/{dataSource}`

### 查询参数 {#query-parameters}

* `full`（可选）
  * 在响应中包含该数据源的默认保留规则。

### 响应 {#responses-3}

<Tabs :tabs='[{"label":"200 成功","value":"11"}]'>

<TabItem value="11">


*成功检索保留规则*

</TabItem>
</Tabs>

---

### 请求示例 {#sample-request-3}

以下示例检索名为 `social_media` 的数据源的自定义保留规则和默认保留规则。

<Tabs :tabs='[{"label":"cURL","value":"12"},{"label":"HTTP","value":"13"}]'>

<TabItem value="12">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/rules/social_media?full=null"
```

</TabItem>
<TabItem value="13">


```HTTP
GET /druid/coordinator/v1/rules/social_media?full=null HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

### 响应示例 {#sample-response-3}

<details>
  <summary>查看响应</summary>

  ```json
[
    {
        "interval": "2020-01-01T00:00:00.000Z/2022-02-01T00:00:00.000Z",
        "type": "dropByInterval"
    },
    {
        "interval": "2010-01-01T00:00:00.000Z/2020-01-01T00:00:00.000Z",
        "tieredReplicants": {
            "_default_tier": 2
        },
        "type": "loadByInterval"
    },
    {
        "tieredReplicants": {
            "_default_tier": 2
        },
        "type": "loadForever"
    }
]
  ```

</details>

## 获取所有数据源的审计历史 {#get-audit-history-for-all-datasources}

检索所有数据源在一段时间间隔内的保留规则审计历史。默认间隔为 1 周。你可以在 Coordinator 的 `runtime.properties` 文件中设置 `druid.audit.manager.auditHistoryMillis` 来更改该时长。

### URL {#url-4}

`GET` `/druid/coordinator/v1/rules/history`

### 查询参数 {#query-parameters-1}

请注意，以下查询参数不能串联使用。

* `interval`（可选）
  * 类型：ISO 8601。
  * 将结果数量限制在指定的时间间隔内。使用 `/` 分隔。例如，`2023-07-13/2023-07-19`。
* `count`（可选）
  * 类型：Int
  * 将结果数量限制为最近的 `n` 条记录。

### 响应 {#responses-4}

<Tabs :tabs='[{"label":"200 成功","value":"14"},{"label":"400 错误请求","value":"15"},{"label":"404 未找到","value":"16"}]'>

<TabItem value="14">


*成功检索审计历史*

</TabItem>
<TabItem value="15">


*请求格式不正确*

</TabItem>
<TabItem value="16">


*`count` 查询参数过大*

</TabItem>
</Tabs>

---

### 请求示例 {#sample-request-4}

以下示例检索所有数据源从 `2023-07-13` 到 `2023-07-19` 的审计历史。

<Tabs :tabs='[{"label":"cURL","value":"17"},{"label":"HTTP","value":"18"}]'>

<TabItem value="17">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/rules/history?interval=2023-07-13%2F2023-07-19"
```

</TabItem>
<TabItem value="18">


```HTTP
GET /druid/coordinator/v1/rules/history?interval=2023-07-13/2023-07-19 HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

### 响应示例 {#sample-response-4}

<details>
  <summary>查看响应</summary>

  ```json
[
    {
        "key": "social_media",
        "type": "rules",
        "auditInfo": {
            "author": "console",
            "comment": "test",
            "ip": "127.0.0.1"
        },
        "payload": "[{\"interval\":\"2023-01-01T00:00:00.000Z/2023-02-01T00:00:00.000Z\",\"type\":\"dropByInterval\"}]",
        "auditTime": "2023-07-13T18:05:33.066Z"
    },
    {
        "key": "social_media",
        "type": "rules",
        "auditInfo": {
            "author": "console",
            "comment": "test",
            "ip": "127.0.0.1"
        },
        "payload": "[]",
        "auditTime": "2023-07-18T18:10:21.203Z"
    },
    {
        "key": "wikipedia_api",
        "type": "rules",
        "auditInfo": {
            "author": "console",
            "comment": "test",
            "ip": "127.0.0.1"
        },
        "payload": "[{\"tieredReplicants\":{\"_default_tier\":2},\"type\":\"loadForever\"}]",
        "auditTime": "2023-07-18T18:10:44.519Z"
    },
    {
        "key": "wikipedia_api",
        "type": "rules",
        "auditInfo": {
            "author": "console",
            "comment": "test",
            "ip": "127.0.0.1"
        },
        "payload": "[]",
        "auditTime": "2023-07-18T18:11:02.110Z"
    },
    {
        "key": "social_media",
        "type": "rules",
        "auditInfo": {
            "author": "console",
            "comment": "test",
            "ip": "127.0.0.1"
        },
        "payload": "[{\"interval\":\"2023-07-03T18:49:54.848Z/2023-07-03T18:49:55.861Z\",\"type\":\"dropByInterval\"}]",
        "auditTime": "2023-07-18T18:32:50.060Z"
    },
    {
        "key": "social_media",
        "type": "rules",
        "auditInfo": {
            "author": "console",
            "comment": "test",
            "ip": "127.0.0.1"
        },
        "payload": "[{\"interval\":\"2020-01-01T00:00:00.000Z/2022-02-01T00:00:00.000Z\",\"type\":\"dropByInterval\"}]",
        "auditTime": "2023-07-18T18:34:09.657Z"
    },
    {
        "key": "social_media",
        "type": "rules",
        "auditInfo": {
            "author": "console",
            "comment": "test",
            "ip": "127.0.0.1"
        },
        "payload": "[{\"interval\":\"2020-01-01T00:00:00.000Z/2022-02-01T00:00:00.000Z\",\"type\":\"dropByInterval\"},{\"tieredReplicants\":{\"_default_tier\":2},\"type\":\"loadForever\"}]",
        "auditTime": "2023-07-18T18:38:37.223Z"
    },
    {
        "key": "social_media",
        "type": "rules",
        "auditInfo": {
            "author": "console",
            "comment": "test",
            "ip": "127.0.0.1"
        },
        "payload": "[{\"interval\":\"2020-01-01T00:00:00.000Z/2022-02-01T00:00:00.000Z\",\"type\":\"dropByInterval\"},{\"interval\":\"2010-01-01T00:00:00.000Z/2020-01-01T00:00:00.000Z\",\"tieredReplicants\":{\"_default_tier\":2},\"type\":\"loadByInterval\"}]",
        "auditTime": "2023-07-18T18:49:43.964Z"
    }
]
  ```
</details>
