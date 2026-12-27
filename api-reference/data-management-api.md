---
title: "数据管理 API"
sidebar_label: "数据管理"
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

# 数据管理 API

本文介绍 Apache&circledR; Druid 的数据管理 API 端点。
内容包括如何将段标记为已使用或未使用，以及如何从 Druid 中删除段。

本文中，`http://ROUTER_IP:ROUTER_PORT` 是 Router 服务地址和端口的占位符。
请将其替换为你的部署信息。
例如，快速入门部署可使用 `http://localhost:8888`。

:::info
- 当同一数据源和间隔上有摄取任务或 kill 任务正在运行时，请勿使用这些 API。
:::

## 段管理 {#segment-management}

你可以向数据源发送 POST 请求将段标记为已使用，但如果段符合任何已配置的[删除规则](../operations/rule-configuration.md#drop-rules)，Coordinator 随后可能会将其标记为未使用。
即使这些 API 请求将段更新为已使用，你仍然需要配置[加载规则](../operations/rule-configuration.md#load-rules)，才能将这些段加载到 Historical 进程上。

当你同时使用这些 API 和摄取任务或 kill 任务时，其行为是未定义的。
Druid 可能会终止部分段，同时将其他段标记为已使用。
此外，可能出现所有段都被标记为未使用的情况，但摄取任务仍能从这些段读取数据并成功完成。

除[段删除](#segment-deletion)之外，以下所有 API 均由 Overlord 提供服务，因为它负责代表摄取任务对段元数据执行操作。
这使其成为段元数据的唯一可信来源，从而确保整个 Druid 集群视图的一致性，并允许 Overlord 缓存元数据以提高性能。

### 段 ID {#segment-ids}

使用本文介绍的许多端点时，必须提供段 ID。
有关段 ID 的信息，请参阅[段标识](../design/segments.md#segment-identification)。
有关在 Web 控制台中查找段 ID 的信息，请参阅[段](../operations/web-console.md#segments)。

### 将单个段标记为未使用 {#mark-a-single-segment-unused}

使用段 ID 将段的状态标记为未使用。
这是从 Historical 上对段进行的“软删除”。
若要撤销此操作，请[将该段标记为已使用](#mark-a-single-segment-as-used)。

请注意，即使段 ID 或数据源不存在，此端点也会返回 HTTP `200 OK` 响应码。
请检查响应负载，以确认是否确实更新了任何段。

#### URL {#url}

`DELETE` `/druid/indexer/v1/datasources/{datasource}/segments/{segmentId}`

#### 请求头 {#header}

此请求需要以下请求头：

```json
Content-Type: application/json
Accept: application/json, text/plain
```

#### 响应 {#responses}

<Tabs :tabs='[{"label":"200 成功","value":"1"}]'>

<TabItem value="1">


*成功更新段*

</TabItem>
</Tabs>

---

#### 请求示例 {#sample-request}

以下示例将数据源 `wikipedia_hour` 中的段 `wikipedia_hour_2015-09-12T16:00:00.000Z_2015-09-12T17:00:00.000Z_2023-08-10T04:12:03.860Z` 更新为 `unused`（未使用）。

<Tabs :tabs='[{"label":"cURL","value":"2"},{"label":"HTTP","value":"3"}]'>

<TabItem value="2">


```shell
curl --request DELETE "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/datasources/wikipedia_hour/segments/wikipedia_hour_2015-09-12T16:00:00.000Z_2015-09-12T17:00:00.000Z_2023-08-10T04:12:03.860Z" \
--header 'Content-Type: application/json' \
--header 'Accept: application/json, text/plain'
```

</TabItem>
<TabItem value="3">


```HTTP
DELETE /druid/indexer/v1/datasources/wikipedia_hour/segments/wikipedia_hour_2015-09-12T16:00:00.000Z_2015-09-12T17:00:00.000Z_2023-08-10T04:12:03.860Z HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
Accept: application/json, text/plain
```

</TabItem>
</Tabs>

#### 响应示例 {#sample-response}

<details>
  <summary>查看响应</summary>

```json
{
    "segmentStateChanged": true,
    "numChangedSegments": 1
}
```
</details>

### 将单个段标记为已使用 {#mark-a-single-segment-as-used}

使用段 ID 将段的状态标记为已使用。

#### URL {#url-1}

`POST` `/druid/indexer/v1/datasources/{datasource}/segments/{segmentId}`

#### 请求头 {#header-1}

此请求需要以下请求头：

```json
Content-Type: application/json
Accept: application/json, text/plain
```

#### 响应 {#responses-1}

<Tabs :tabs='[{"label":"200 成功","value":"4"}]'>

<TabItem value="4">


*成功更新段*

</TabItem>
</Tabs>

---

#### 请求示例 {#sample-request-1}

以下示例将 ID 为 `wikipedia_hour_2015-09-12T18:00:00.000Z_2015-09-12T19:00:00.000Z_2023-08-10T04:12:03.860Z` 的段更新为已使用。

<Tabs :tabs='[{"label":"cURL","value":"5"},{"label":"HTTP","value":"6"}]'>

<TabItem value="5">


```shell
curl --request POST "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/datasources/wikipedia_hour/segments/wikipedia_hour_2015-09-12T18:00:00.000Z_2015-09-12T19:00:00.000Z_2023-08-10T04:12:03.860Z" \
--header 'Content-Type: application/json' \
--header 'Accept: application/json, text/plain'
```

</TabItem>
<TabItem value="6">


```HTTP
POST /druid/indexer/v1/datasources/wikipedia_hour/segments/wikipedia_hour_2015-09-12T18:00:00.000Z_2015-09-12T19:00:00.000Z_2023-08-10T04:12:03.860Z HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
Accept: application/json, text/plain
```

</TabItem>
</Tabs>

#### 响应示例 {#sample-response-1}

<details>
  <summary>查看响应</summary>

```json
{
    "segmentStateChanged": true,
    "numChangedSegments": 1
}
```
</details>

### 将一组段标记为未使用 {#mark-a-group-of-segments-unused}

使用段 ID 数组或间隔，将一组段的状态标记为未使用。
将段 ID 数组或间隔以 JSON 对象的形式放在请求体中传递。

对于间隔，请以 ISO 8601 字符串指定开始和结束时间，以识别包含开始时间、不包含结束时间的段。
你还可以选择在间隔的同时指定段版本数组。Druid 仅更新完全包含在指定间隔内且与可选版本列表匹配的段；部分重叠的段不受影响。

#### URL {#url-2}

`POST` `/druid/indexer/v1/datasources/{datasource}/markUnused`

#### 请求体 {#request-body}

这组段以 JSON 请求负载的形式发送，接受以下属性：

|属性|描述|是否必需|示例|
|--------|-----------|--------|-------|
|`interval`|ISO 8601 段间隔。|如果未指定 `segmentIds`，则为是。|`"2015-09-12T03:00:00.000Z/2015-09-12T05:00:00.000Z"`|
|`segmentIds`|段 ID 列表。|如果未指定 `interval`，则为是。|`["segmentId1", "segmentId2"]`|
|`versions`|段版本列表。必须与 `interval` 一起提供。|否。|`["2024-03-14T16:00:04.086Z", ""2024-03-12T16:00:04.086Z"]`|

#### 响应 {#responses-2}

<Tabs :tabs='[{"label":"200 成功","value":"7"},{"label":"204 无内容","value":"8"},{"label":"400 错误请求","value":"9"}]'>

<TabItem value="7">


*成功更新段*

</TabItem>
<TabItem value="8">


*数据源名称无效*

</TabItem>
<TabItem value="9">


*请求负载无效*

</TabItem>
</Tabs>

---

#### 请求示例 {#sample-request-2}

以下示例根据段 ID 将 `wikipedia_hour` 数据源中的两个段标记为未使用。

<Tabs :tabs='[{"label":"cURL","value":"10"},{"label":"HTTP","value":"11"}]'>

<TabItem value="10">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/datasources/wikipedia_hour/markUnused" \
--header 'Content-Type: application/json' \
--data '{
    "segmentIds": [
        "wikipedia_hour_2015-09-12T14:00:00.000Z_2015-09-12T15:00:00.000Z_2023-08-10T04:12:03.860Z",
        "wikipedia_hour_2015-09-12T04:00:00.000Z_2015-09-12T05:00:00.000Z_2023-08-10T04:12:03.860Z"
    ]
}'
```

</TabItem>
<TabItem value="11">


```HTTP
POST /druid/indexer/v1/datasources/wikipedia_hour/markUnused HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
Content-Length: 230

{
    "segmentIds": [
        "wikipedia_hour_2015-09-12T14:00:00.000Z_2015-09-12T15:00:00.000Z_2023-08-10T04:12:03.860Z",
        "wikipedia_hour_2015-09-12T04:00:00.000Z_2015-09-12T05:00:00.000Z_2023-08-10T04:12:03.860Z"
    ]
}
```

</TabItem>
</Tabs>

#### 响应示例 {#sample-response-2}

<details>
  <summary>查看响应</summary>

```json
{
    "numChangedSegments": 2
}
```
</details>

### 将一组段标记为已使用 {#mark-a-group-of-segments-used}

使用段 ID 数组或间隔，将一组段的状态标记为已使用。
将段 ID 数组或间隔以 JSON 对象的形式放在请求体中传递。

对于间隔，请以 ISO 8601 字符串指定开始和结束时间，以识别包含开始时间、不包含结束时间的段。
你还可以选择在间隔的同时指定段版本数组。Druid 仅更新完全包含在指定间隔内且与可选版本列表匹配的段；部分重叠的段不受影响。

#### URL {#url-3}

`POST` `/druid/indexer/v1/datasources/{datasource}/markUsed`

#### 请求体 {#request-body-1}

这组段以 JSON 请求负载的形式发送，接受以下属性：

|属性|描述|是否必需|示例|
|--------|-----------|--------|-------|
|`interval`|ISO 8601 段间隔。|如果未指定 `segmentIds`，则为是。|`"2015-09-12T03:00:00.000Z/2015-09-12T05:00:00.000Z"`|
|`segmentIds`|段 ID 列表。|如果未指定 `interval`，则为是。|`["segmentId1", "segmentId2"]`|
|`versions`|段版本列表。必须与 `interval` 一起提供。|否。|`["2024-03-14T16:00:04.086Z", ""2024-03-12T16:00:04.086Z"]`|

#### 响应 {#responses-3}

<Tabs :tabs='[{"label":"200 成功","value":"12"},{"label":"204 无内容","value":"13"},{"label":"400 错误请求","value":"14"}]'>

<TabItem value="12">


*成功更新段*

</TabItem>
<TabItem value="13">


*数据源名称无效*

</TabItem>
<TabItem value="14">


*请求负载无效*

</TabItem>
</Tabs>

---

#### 请求示例 {#sample-request-3}

以下示例根据段 ID 将 `wikipedia_hour` 数据源中的两个段标记为已使用。

<Tabs :tabs='[{"label":"cURL","value":"15"},{"label":"HTTP","value":"16"}]'>

<TabItem value="15">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/datasources/wikipedia_hour/markUsed" \
--header 'Content-Type: application/json' \
--data '{
    "segmentIds": [
        "wikipedia_hour_2015-09-12T14:00:00.000Z_2015-09-12T15:00:00.000Z_2023-08-10T04:12:03.860Z",
        "wikipedia_hour_2015-09-12T04:00:00.000Z_2015-09-12T05:00:00.000Z_2023-08-10T04:12:03.860Z"
    ]
}'
```

</TabItem>
<TabItem value="16">


```HTTP
POST /druid/indexer/v1/datasources/wikipedia_hour/markUsed HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
Content-Length: 230

{
    "segmentIds": [
        "wikipedia_hour_2015-09-12T14:00:00.000Z_2015-09-12T15:00:00.000Z_2023-08-10T04:12:03.860Z",
        "wikipedia_hour_2015-09-12T04:00:00.000Z_2015-09-12T05:00:00.000Z_2023-08-10T04:12:03.860Z"
    ]
}
```

</TabItem>
</Tabs>

#### 响应示例 {#sample-response-3}

<details>
  <summary>查看响应</summary>

```json
{
    "numChangedSegments": 2
}
```
</details>

### 将所有段标记为未使用 {#mark-all-segments-unused}

将数据源的所有段的状态标记为未使用。
此操作会从 Historical 上对段执行“软删除”。

请注意，即使数据源不存在，此端点也会返回 HTTP `200 OK` 响应码。
请检查响应负载，以确认是否确实更新了任何段。

#### URL {#url-4}

`DELETE` `/druid/indexer/v1/datasources/{datasource}`

#### 响应 {#responses-4}

<Tabs :tabs='[{"label":"200 成功","value":"17"}]'>

<TabItem value="17">


*成功更新段*

</TabItem>
</Tabs>

---

#### 请求示例 {#sample-request-4}

<Tabs :tabs='[{"label":"cURL","value":"18"},{"label":"HTTP","value":"19"}]'>

<TabItem value="18">


```shell
curl --request DELETE "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/datasources/wikipedia_hour"
```

</TabItem>
<TabItem value="19">


```HTTP
DELETE /druid/indexer/v1/datasources/wikipedia_hour HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 响应示例 {#sample-response-4}

<details>
  <summary>查看响应</summary>

```json
{
    "numChangedSegments": 24
}
```
</details>

### 将所有未被覆盖的段标记为已使用 {#mark-all-non-overshadowed-segments-used}

在段未被其他段覆盖的前提下，将数据源中所有未使用段的状态标记为已使用。
该端点会返回已更改段的数量。

请注意，即使数据源不存在，此端点也会返回 HTTP `200 OK` 响应码。
请检查响应负载，以获取实际更新的段数量。

#### URL {#url-5}

`POST` `/druid/indexer/v1/datasources/{datasource}`

#### 请求头 {#header-2}

此请求需要以下请求头：

```json
Content-Type: application/json
Accept: application/json, text/plain
```

#### 响应 {#responses-5}

<Tabs :tabs='[{"label":"200 成功","value":"20"}]'>

<TabItem value="20">


*成功更新段*

</TabItem>
</Tabs>

---

#### 请求示例 {#sample-request-5}

以下示例将 `wikipedia_hour` 的所有未使用段更新为已使用。
`wikipedia_hour` 包含一个可被标记为已使用的未使用段。

<Tabs :tabs='[{"label":"cURL","value":"21"},{"label":"HTTP","value":"22"}]'>

<TabItem value="21">


```shell
curl --request POST "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/datasources/wikipedia_hour" \
--header 'Content-Type: application/json' \
--header 'Accept: application/json, text/plain'
```

</TabItem>
<TabItem value="22">


```HTTP
POST /druid/indexer/v1/datasources/wikipedia_hour HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
Accept: application/json, text/plain
```

</TabItem>
</Tabs>

#### 响应示例 {#sample-response-5}

<details>
  <summary>查看响应</summary>

```json
{
    "numChangedSegments": 1
}
```
</details>

## 段删除 {#segment-deletion}

### 永久删除段 {#permanently-delete-segments}

DELETE 端点会为指定的间隔和数据源发送一个 [kill 任务](../ingestion/tasks.md)。间隔值是以 `_` 分隔的 ISO 8601 字符串。此请求会永久删除所有未使用段的元数据，并将其从深度存储中移除。

请注意，即使数据源不存在，此端点也会返回 HTTP `200 OK` 响应码。

#### URL {#url-6}

`DELETE` `/druid/coordinator/v1/datasources/{datasource}/intervals/{interval}`

#### 响应 {#responses-6}

<Tabs :tabs='[{"label":"200 成功","value":"23"}]'>

<TabItem value="23">


*成功发送 kill 任务*

</TabItem>
</Tabs>

---

#### 请求示例 {#sample-request-6}

以下示例发送一个 kill 任务，用于永久删除数据源 `wikipedia_hour` 中时间间隔为 `2015-09-12` 至 `2015-09-13` 的段。

<Tabs :tabs='[{"label":"cURL","value":"24"},{"label":"HTTP","value":"25"}]'>

<TabItem value="24">


```shell
curl --request DELETE "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/datasources/wikipedia_hour/intervals/2015-09-12_2015-09-13"
```

</TabItem>
<TabItem value="25">


```HTTP
DELETE /druid/coordinator/v1/datasources/wikipedia_hour/intervals/2015-09-12_2015-09-13 HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 响应示例 {#sample-response-6}

成功的请求会返回 HTTP `200 OK` 和空的响应体。
