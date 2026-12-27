---
title: "任务 API"
sidebar_label: "任务"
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

# 任务 API

本文档介绍用于获取、提交和删除 Apache&circledR; Druid 任务的 API 端点。任务是 Druid 为完成摄取、查询和压缩等操作而执行的各个作业。

本文档中，`http://ROUTER_IP:ROUTER_PORT` 是 Router 服务地址和端口的占位符。例如，在快速入门配置中，请使用 `http://localhost:8888`。

## 任务信息与检索 {#task-information-and-retrieval}

### 获取任务数组 {#get-an-array-of-tasks}

检索 Druid 集群中所有任务的数组。每个任务对象包含其 ID、状态、关联的数据源以及其他元数据。有关响应属性的定义，请参阅 [Tasks 表](../querying/sql-metadata-tables.md#tasks-table)。

#### URL {#url}

`GET` `/druid/indexer/v1/tasks`

#### 查询参数 {#query-parameters}

该端点支持一组可选的查询参数，用于过滤结果。

|参数|类型|描述|
|---|---|---|
|`state`|String|按任务状态过滤任务列表，有效选项为 `running`、`complete`、`waiting` 和 `pending`。|
| `datasource`|String| 按 Druid 数据源过滤返回的任务。|
| `createdTimeInterval`|String (ISO-8601)| 返回在指定时间间隔内创建的任务。适用于所有状态的任务。时间间隔的起点包含在内，终点不包含在内。如果未设置，已完成的任务将仅限于在 [`druid.indexer.storage.recentlyFinishedThreshold`](../configuration/index.md#overlord-operations)（默认 24 小时）内创建的任务。时间间隔字符串请使用 `_` 作为分隔符，不要使用 `/`。例如，`2023-06-27_2023-06-28`。|
| `max`|Integer|返回的 `complete` 任务的最大数量。仅当 `state` 设置为 `complete` 时生效。|
| `type`|String|按任务类型过滤任务。更多详情请参阅[任务文档](../ingestion/tasks.md)。|

#### 响应 {#responses}

<Tabs :tabs='[{"label":"200 成功","value":"1"},{"label":"400 请求错误","value":"2"},{"label":"500 服务器错误","value":"3"}]'>

<TabItem value="1">


<br/>

*成功获取任务列表*

</TabItem>
<TabItem value="2">


<br/>

*`state` 查询参数的值无效*

</TabItem>
<TabItem value="3">


<br/>

*查询参数无效*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request}

以下示例演示如何使用以下查询参数检索过滤后的任务列表：
* 状态：`complete`
* 数据源：`wikipedia_api`
* 时间间隔：介于 `2015-09-12` 与 `2015-09-13` 之间
* 返回的最大条目数：`10`
* 任务类型：`query_worker`

<Tabs :tabs='[{"label":"cURL","value":"4"},{"label":"HTTP","value":"5"}]'>

<TabItem value="4">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/tasks/?state=complete&datasource=wikipedia_api&createdTimeInterval=2015-09-12_2015-09-13&max=10&type=query_worker"
```

</TabItem>
<TabItem value="5">


```HTTP
GET /druid/indexer/v1/tasks/?state=complete&datasource=wikipedia_api&createdTimeInterval=2015-09-12_2015-09-13&max=10&type=query_worker HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response}

<details>
  <summary>查看响应</summary>

  ```json
  [
    {
        "id": "query-223549f8-b993-4483-b028-1b0d54713cad-worker0_0",
        "groupId": "query-223549f8-b993-4483-b028-1b0d54713cad",
        "type": "query_worker",
        "createdTime": "2023-06-22T22:11:37.012Z",
        "queueInsertionTime": "1970-01-01T00:00:00.000Z",
        "statusCode": "SUCCESS",
        "status": "SUCCESS",
        "runnerStatusCode": "NONE",
        "duration": 17897,
        "location": {
            "host": "localhost",
            "port": 8101,
            "tlsPort": -1
        },
        "dataSource": "wikipedia_api",
        "errorMsg": null
    },
    {
        "id": "query-fa82fa40-4c8c-4777-b832-cabbee5f519f-worker0_0",
        "groupId": "query-fa82fa40-4c8c-4777-b832-cabbee5f519f",
        "type": "query_worker",
        "createdTime": "2023-06-20T22:51:21.302Z",
        "queueInsertionTime": "1970-01-01T00:00:00.000Z",
        "statusCode": "SUCCESS",
        "status": "SUCCESS",
        "runnerStatusCode": "NONE",
        "duration": 16911,
        "location": {
            "host": "localhost",
            "port": 8101,
            "tlsPort": -1
        },
        "dataSource": "wikipedia_api",
        "errorMsg": null
    },
    {
        "id": "query-5419da7a-b270-492f-90e6-920ecfba766a-worker0_0",
        "groupId": "query-5419da7a-b270-492f-90e6-920ecfba766a",
        "type": "query_worker",
        "createdTime": "2023-06-20T22:45:53.909Z",
        "queueInsertionTime": "1970-01-01T00:00:00.000Z",
        "statusCode": "SUCCESS",
        "status": "SUCCESS",
        "runnerStatusCode": "NONE",
        "duration": 17030,
        "location": {
            "host": "localhost",
            "port": 8101,
            "tlsPort": -1
        },
        "dataSource": "wikipedia_api",
        "errorMsg": null
    }
  ]
  ```

</details>

### 获取已完成任务数组 {#get-an-array-of-complete-tasks}

检索 Druid 集群中已完成任务的数组。其功能与 `/druid/indexer/v1/tasks?state=complete` 等效。有关响应属性的定义，请参阅 [Tasks 表](../querying/sql-metadata-tables.md#tasks-table)。

#### URL {#url-1}

`GET` `/druid/indexer/v1/completeTasks`

#### 查询参数 {#query-parameters-1}

该端点支持以下可选查询参数。

|参数|类型|描述|
|---|---|---|
| `n`|Integer|返回任务的最大数量。|

如需使用其他过滤条件，请改用 [`/druid/indexer/v1/tasks?state=complete`](#get-an-array-of-tasks)。

#### 响应 {#responses-1}

<Tabs :tabs='[{"label":"200 成功","value":"6"},{"label":"404 未找到","value":"7"}]'>

<TabItem value="6">


<br/>

*成功获取已完成任务列表*

</TabItem>
<TabItem value="7">


<br/>

*请求发送到了错误的服务*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-1}

<Tabs :tabs='[{"label":"cURL","value":"8"},{"label":"HTTP","value":"9"}]'>

<TabItem value="8">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/completeTasks"
```

</TabItem>
<TabItem value="9">


```HTTP
GET /druid/indexer/v1/completeTasks HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-1}

<details>
  <summary>查看响应</summary>

  ```json
  [
    {
        "id": "query-223549f8-b993-4483-b028-1b0d54713cad-worker0_0",
        "groupId": "query-223549f8-b993-4483-b028-1b0d54713cad",
        "type": "query_worker",
        "createdTime": "2023-06-22T22:11:37.012Z",
        "queueInsertionTime": "1970-01-01T00:00:00.000Z",
        "statusCode": "SUCCESS",
        "status": "SUCCESS",
        "runnerStatusCode": "NONE",
        "duration": 17897,
        "location": {
            "host": "localhost",
            "port": 8101,
            "tlsPort": -1
        },
        "dataSource": "wikipedia_api",
        "errorMsg": null
    },
    {
        "id": "query-223549f8-b993-4483-b028-1b0d54713cad",
        "groupId": "query-223549f8-b993-4483-b028-1b0d54713cad",
        "type": "query_controller",
        "createdTime": "2023-06-22T22:11:28.367Z",
        "queueInsertionTime": "1970-01-01T00:00:00.000Z",
        "statusCode": "SUCCESS",
        "status": "SUCCESS",
        "runnerStatusCode": "NONE",
        "duration": 30317,
        "location": {
            "host": "localhost",
            "port": 8100,
            "tlsPort": -1
        },
        "dataSource": "wikipedia_api",
        "errorMsg": null
    }
  ]
  ```

</details>

### 获取运行中任务数组 {#get-an-array-of-running-tasks}

检索 Druid 集群中正在运行的任务对象数组。其功能与 `/druid/indexer/v1/tasks?state=running` 等效。有关响应属性的定义，请参阅 [Tasks 表](../querying/sql-metadata-tables.md#tasks-table)。

#### URL {#url-2}

`GET` `/druid/indexer/v1/runningTasks`

#### 查询参数 {#query-parameters-2}

该端点支持以下可选查询参数。

|参数|类型|描述|
|---|---|---|
| `type`|String|按任务类型过滤任务。更多详情请参阅[任务文档](../ingestion/tasks.md)。|

如需使用其他过滤条件，请改用 [`/druid/indexer/v1/tasks?state=running`](#get-an-array-of-tasks)。

#### 响应 {#responses-2}

<Tabs :tabs='[{"label":"200 成功","value":"10"}]'>

<TabItem value="10">


<br/>

*成功获取运行中任务列表*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-2}

<Tabs :tabs='[{"label":"cURL","value":"11"},{"label":"HTTP","value":"12"}]'>

<TabItem value="11">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/runningTasks"
```

</TabItem>
<TabItem value="12">


```HTTP
GET /druid/indexer/v1/runningTasks HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>


#### 示例响应 {#sample-response-2}

<details>
  <summary>查看响应</summary>

  ```json
  [
    {
        "id": "query-32663269-ead9-405a-8eb6-0817a952ef47",
        "groupId": "query-32663269-ead9-405a-8eb6-0817a952ef47",
        "type": "query_controller",
        "createdTime": "2023-06-22T22:54:43.170Z",
        "queueInsertionTime": "2023-06-22T22:54:43.170Z",
        "statusCode": "RUNNING",
        "status": "RUNNING",
        "runnerStatusCode": "RUNNING",
        "duration": -1,
        "location": {
            "host": "localhost",
            "port": 8100,
            "tlsPort": -1
        },
        "dataSource": "wikipedia_api",
        "errorMsg": null
    }
  ]
  ```

</details>

### 获取等待中任务数组 {#get-an-array-of-waiting-tasks}

检索 Druid 集群中等待中任务的数组。其功能与 `/druid/indexer/v1/tasks?state=waiting` 等效。有关响应属性的定义，请参阅 [Tasks 表](../querying/sql-metadata-tables.md#tasks-table)。

#### URL {#url-3}

`GET` `/druid/indexer/v1/waitingTasks`

#### 查询参数 {#query-parameters-3}

该端点不支持任何查询参数。如需过滤结果，请改用 [`/druid/indexer/v1/tasks?state=waiting`](#get-an-array-of-tasks)。

#### 响应 {#responses-3}

<Tabs :tabs='[{"label":"200 成功","value":"13"}]'>

<TabItem value="13">


<br/>

*成功获取等待中任务列表*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-3}

<Tabs :tabs='[{"label":"cURL","value":"14"},{"label":"HTTP","value":"15"}]'>

<TabItem value="14">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/waitingTasks"
```

</TabItem>
<TabItem value="15">


```HTTP
GET /druid/indexer/v1/waitingTasks HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-3}

<details>
  <summary>查看响应</summary>

  ```json
  [
    {
        "id": "index_parallel_wikipedia_auto_biahcbmf_2023-06-26T21:08:05.216Z",
        "groupId": "index_parallel_wikipedia_auto_biahcbmf_2023-06-26T21:08:05.216Z",
        "type": "index_parallel",
        "createdTime": "2023-06-26T21:08:05.217Z",
        "queueInsertionTime": "1970-01-01T00:00:00.000Z",
        "statusCode": "RUNNING",
        "status": "RUNNING",
        "runnerStatusCode": "WAITING",
        "duration": -1,
        "location": {
            "host": null,
            "port": -1,
            "tlsPort": -1
        },
        "dataSource": "wikipedia_auto",
        "errorMsg": null
    },
    {
        "id": "index_parallel_wikipedia_auto_afggfiec_2023-06-26T21:08:05.546Z",
        "groupId": "index_parallel_wikipedia_auto_afggfiec_2023-06-26T21:08:05.546Z",
        "type": "index_parallel",
        "createdTime": "2023-06-26T21:08:05.548Z",
        "queueInsertionTime": "1970-01-01T00:00:00.000Z",
        "statusCode": "RUNNING",
        "status": "RUNNING",
        "runnerStatusCode": "WAITING",
        "duration": -1,
        "location": {
            "host": null,
            "port": -1,
            "tlsPort": -1
        },
        "dataSource": "wikipedia_auto",
        "errorMsg": null
    },
    {
        "id": "index_parallel_wikipedia_auto_jmmddihf_2023-06-26T21:08:06.644Z",
        "groupId": "index_parallel_wikipedia_auto_jmmddihf_2023-06-26T21:08:06.644Z",
        "type": "index_parallel",
        "createdTime": "2023-06-26T21:08:06.671Z",
        "queueInsertionTime": "1970-01-01T00:00:00.000Z",
        "statusCode": "RUNNING",
        "status": "RUNNING",
        "runnerStatusCode": "WAITING",
        "duration": -1,
        "location": {
            "host": null,
            "port": -1,
            "tlsPort": -1
        },
        "dataSource": "wikipedia_auto",
        "errorMsg": null
    }
  ]
  ```

</details>

### 获取待处理任务数组 {#get-an-array-of-pending-tasks}

检索 Druid 集群中待处理任务的数组。其功能与 `/druid/indexer/v1/tasks?state=pending` 等效。有关响应属性的定义，请参阅 [Tasks 表](../querying/sql-metadata-tables.md#tasks-table)。

#### URL {#url-4}

`GET` `/druid/indexer/v1/pendingTasks`

#### 查询参数 {#query-parameters-4}

该端点不支持任何查询参数。如需过滤结果，请改用 [`/druid/indexer/v1/tasks?state=pending`](#get-an-array-of-tasks)。

#### 响应 {#responses-4}

<Tabs :tabs='[{"label":"200 成功","value":"16"}]'>

<TabItem value="16">


<br/>

*成功获取待处理任务列表*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-4}

<Tabs :tabs='[{"label":"cURL","value":"17"},{"label":"HTTP","value":"18"}]'>

<TabItem value="17">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/pendingTasks"
```

</TabItem>
<TabItem value="18">


```HTTP
GET /druid/indexer/v1/pendingTasks HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-4}

<details>
  <summary>查看响应</summary>

  ```json
  [
    {
        "id": "query-7b37c315-50a0-4b68-aaa8-b1ef1f060e67",
        "groupId": "query-7b37c315-50a0-4b68-aaa8-b1ef1f060e67",
        "type": "query_controller",
        "createdTime": "2023-06-23T19:53:06.037Z",
        "queueInsertionTime": "2023-06-23T19:53:06.037Z",
        "statusCode": "RUNNING",
        "status": "RUNNING",
        "runnerStatusCode": "PENDING",
        "duration": -1,
        "location": {
            "host": null,
            "port": -1,
            "tlsPort": -1
        },
        "dataSource": "wikipedia_api",
        "errorMsg": null
    },
    {
        "id": "query-544f0c41-f81d-4504-b98b-f9ab8b36ef36",
        "groupId": "query-544f0c41-f81d-4504-b98b-f9ab8b36ef36",
        "type": "query_controller",
        "createdTime": "2023-06-23T19:53:06.616Z",
        "queueInsertionTime": "2023-06-23T19:53:06.616Z",
        "statusCode": "RUNNING",
        "status": "RUNNING",
        "runnerStatusCode": "PENDING",
        "duration": -1,
        "location": {
            "host": null,
            "port": -1,
            "tlsPort": -1
        },
        "dataSource": "wikipedia_api",
        "errorMsg": null
    }
  ]
  ```

</details>

### 获取任务负载 {#get-task-payload}

根据任务 ID 检索任务的负载。返回一个 JSON 对象，其中包含任务 ID 以及负载。负载包含与任务执行相关的配置详情和规范。

#### URL {#url-5}

`GET` `/druid/indexer/v1/task/{taskId}`

#### 响应 {#responses-5}

<Tabs :tabs='[{"label":"200 成功","value":"19"},{"label":"404 未找到","value":"20"}]'>

<TabItem value="19">


<br/>

*成功获取任务负载*

</TabItem>
<TabItem value="20">


<br/>

*找不到该 ID 对应的任务*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-5}

以下示例演示如何检索 ID 为 `index_parallel_wikipedia_short_iajoonnd_2023-07-07T17:53:12.174Z` 的任务的负载。

<Tabs :tabs='[{"label":"cURL","value":"21"},{"label":"HTTP","value":"22"}]'>

<TabItem value="21">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/task/index_parallel_wikipedia_short_iajoonnd_2023-07-07T17:53:12.174Z"
```

</TabItem>
<TabItem value="22">


```HTTP
GET /druid/indexer/v1/task/index_parallel_wikipedia_short_iajoonnd_2023-07-07T17:53:12.174Z HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>


#### 示例响应 {#sample-response-5}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "task": "index_parallel_wikipedia_short_iajoonnd_2023-07-07T17:53:12.174Z",
    "payload": {
        "type": "index_parallel",
        "id": "index_parallel_wikipedia_short_iajoonnd_2023-07-07T17:53:12.174Z",
        "groupId": "index_parallel_wikipedia_short_iajoonnd_2023-07-07T17:53:12.174Z",
        "resource": {
            "availabilityGroup": "index_parallel_wikipedia_short_iajoonnd_2023-07-07T17:53:12.174Z",
            "requiredCapacity": 1
        },
        "spec": {
            "dataSchema": {
                "dataSource": "wikipedia_short",
                "timestampSpec": {
                    "column": "time",
                    "format": "iso",
                    "missingValue": null
                },
                "dimensionsSpec": {
                    "dimensions": [
                        {
                            "type": "string",
                            "name": "cityName",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": true
                        },
                        {
                            "type": "string",
                            "name": "countryName",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": true
                        },
                        {
                            "type": "string",
                            "name": "regionName",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": true
                        }
                    ],
                    "dimensionExclusions": [
                        "__time",
                        "time"
                    ],
                    "includeAllDimensions": false,
                    "useSchemaDiscovery": false
                },
                "metricsSpec": [],
                "granularitySpec": {
                    "type": "uniform",
                    "segmentGranularity": "DAY",
                    "queryGranularity": {
                        "type": "none"
                    },
                    "rollup": false,
                    "intervals": [
                        "2015-09-12T00:00:00.000Z/2015-09-13T00:00:00.000Z"
                    ]
                },
                "transformSpec": {
                    "filter": null,
                    "transforms": []
                }
            },
            "ioConfig": {
                "type": "index_parallel",
                "inputSource": {
                    "type": "local",
                    "baseDir": "quickstart/tutorial",
                    "filter": "wikiticker-2015-09-12-sampled.json.gz"
                },
                "inputFormat": {
                    "type": "json"
                },
                "appendToExisting": false,
                "dropExisting": false
            },
            "tuningConfig": {
                "type": "index_parallel",
                "maxRowsPerSegment": 5000000,
                "appendableIndexSpec": {
                    "type": "onheap",
                    "preserveExistingMetrics": false
                },
                "maxRowsInMemory": 25000,
                "maxBytesInMemory": 0,
                "skipBytesInMemoryOverheadCheck": false,
                "maxTotalRows": null,
                "numShards": null,
                "splitHintSpec": null,
                "partitionsSpec": {
                    "type": "dynamic",
                    "maxRowsPerSegment": 5000000,
                    "maxTotalRows": null
                },
                "indexSpec": {
                    "bitmap": {
                        "type": "roaring"
                    },
                    "dimensionCompression": "lz4",
                    "stringDictionaryEncoding": {
                        "type": "utf8"
                    },
                    "metricCompression": "lz4",
                    "longEncoding": "longs"
                },
                "indexSpecForIntermediatePersists": {
                    "bitmap": {
                        "type": "roaring"
                    },
                    "dimensionCompression": "lz4",
                    "stringDictionaryEncoding": {
                        "type": "utf8"
                    },
                    "metricCompression": "lz4",
                    "longEncoding": "longs"
                },
                "maxPendingPersists": 0,
                "forceGuaranteedRollup": false,
                "reportParseExceptions": false,
                "pushTimeout": 0,
                "segmentWriteOutMediumFactory": null,
                "maxNumConcurrentSubTasks": 1,
                "maxRetry": 3,
                "taskStatusCheckPeriodMs": 1000,
                "chatHandlerTimeout": "PT10S",
                "chatHandlerNumRetries": 5,
                "maxNumSegmentsToMerge": 100,
                "totalNumMergeTasks": 10,
                "logParseExceptions": false,
                "maxParseExceptions": 2147483647,
                "maxSavedParseExceptions": 0,
                "maxColumnsToMerge": -1,
                "awaitSegmentAvailabilityTimeoutMillis": 0,
                "maxAllowedLockCount": -1,
                "partitionDimensions": []
            }
        },
        "context": {
            "forceTimeChunkLock": true,
            "useLineageBasedSegmentAllocation": true
        },
        "dataSource": "wikipedia_short"
    }
}
  ```

</details>

### 获取任务状态 {#get-task-status}

根据任务 ID 检索任务的状态。返回一个 JSON 对象，其中包含任务的状态码、运行器状态、任务类型、数据源以及其他相关元数据。

#### URL {#url-6}

`GET` `/druid/indexer/v1/task/{taskId}/status`

#### 响应 {#responses-6}

<Tabs :tabs='[{"label":"200 成功","value":"23"},{"label":"404 未找到","value":"24"}]'>

<TabItem value="23">


<br/>

*成功获取任务状态*

</TabItem>
<TabItem value="24">


<br/>

*找不到该 ID 对应的任务*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-6}

以下示例演示如何检索 ID 为 `query-223549f8-b993-4483-b028-1b0d54713cad` 的任务的状态。

<Tabs :tabs='[{"label":"cURL","value":"25"},{"label":"HTTP","value":"26"}]'>

<TabItem value="25">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/task/query-223549f8-b993-4483-b028-1b0d54713cad/status"
```

</TabItem>
<TabItem value="26">


```HTTP
GET /druid/indexer/v1/task/query-223549f8-b993-4483-b028-1b0d54713cad/status HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>


#### 示例响应 {#sample-response-6}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "task": "query-223549f8-b993-4483-b028-1b0d54713cad",
    "status": {
      "id": "query-223549f8-b993-4483-b028-1b0d54713cad",
      "groupId": "query-223549f8-b993-4483-b028-1b0d54713cad",
      "type": "query_controller",
      "createdTime": "2023-06-22T22:11:28.367Z",
      "queueInsertionTime": "1970-01-01T00:00:00.000Z",
      "statusCode": "RUNNING",
      "status": "RUNNING",
      "runnerStatusCode": "RUNNING",
      "duration": -1,
      "location": {"host": "localhost", "port": 8100, "tlsPort": -1},
      "dataSource": "wikipedia_api",
      "errorMsg": null
    }
  }
  ```

</details>

### 获取任务段 {#get-task-segments}

:::info
 该 API 已不再支持，始终返回 404 响应。
 请改用指标 `segment/added/bytes` 来识别任务提交的段 ID。
:::

#### URL {#url-7}

`GET` `/druid/indexer/v1/task/{taskId}/segments`

#### 响应 {#responses-7}

<Tabs :tabs='[{"label":"404 未找到","value":"27"}]'>

<TabItem value="27">


```json
{
  "error": "Segment IDs committed by a task action are not persisted anymore. Use the metric 'segment/added/bytes' to identify the segments created by a task."
}
```

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-7}

以下示例演示如何检索 ID 为 `query-52a8aafe-7265-4427-89fe-dc51275cc470` 的任务的任务段。

<Tabs :tabs='[{"label":"cURL","value":"28"},{"label":"HTTP","value":"29"}]'>

<TabItem value="28">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/task/query-52a8aafe-7265-4427-89fe-dc51275cc470/reports"
```

</TabItem>
<TabItem value="29">


```HTTP
GET /druid/indexer/v1/task/query-52a8aafe-7265-4427-89fe-dc51275cc470/reports HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-7}

成功的请求将返回 `200 OK` 响应以及任务段数组。

### 获取任务日志 {#get-task-log}

检索与任务关联的事件日志。它返回任务生命周期内记录的事件列表。该端点有助于提供任务执行情况的信息，包括引发的任何错误或警告。

任务日志会自动从 Middle Manager/Indexer 或长期存储中检索。参考信息请参阅[任务日志](../ingestion/tasks.md#task-logs)。

#### URL {#url-8}

`GET` `/druid/indexer/v1/task/{taskId}/log`

#### 查询参数 {#query-parameters-5}

* `offset`（可选）
    * 类型：Int
    * 从响应中排除前面指定数量的条目。

#### 响应 {#responses-8}

<Tabs :tabs='[{"label":"200 成功","value":"30"}]'>

<TabItem value="30">


<br/>

*成功获取任务日志*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-8}

以下示例演示如何检索 ID 为 `index_kafka_social_media_0e905aa31037879_nommnaeg` 的任务的日志。

<Tabs :tabs='[{"label":"cURL","value":"31"},{"label":"HTTP","value":"32"}]'>

<TabItem value="31">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/task/index_kafka_social_media_0e905aa31037879_nommnaeg/log"
```

</TabItem>
<TabItem value="32">


```HTTP
GET /druid/indexer/v1/task/index_kafka_social_media_0e905aa31037879_nommnaeg/log HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-8}

<details>
  <summary>查看响应</summary>

  ```json
    2023-07-03T22:11:17,891 INFO [qtp1251996697-122] org.apache.druid.indexing.seekablestream.SeekableStreamIndexTaskRunner - Sequence[index_kafka_social_media_0e905aa31037879_0] end offsets updated from [{0=9223372036854775807}] to [{0=230985}].
    2023-07-03T22:11:17,900 INFO [qtp1251996697-122] org.apache.druid.indexing.seekablestream.SeekableStreamIndexTaskRunner - Saved sequence metadata to disk: [SequenceMetadata{sequenceId=0, sequenceName='index_kafka_social_media_0e905aa31037879_0', assignments=[0], startOffsets={0=230985}, exclusiveStartPartitions=[], endOffsets={0=230985}, sentinel=false, checkpointed=true}]
    2023-07-03T22:11:17,901 INFO [task-runner-0-priority-0] org.apache.druid.indexing.seekablestream.SeekableStreamIndexTaskRunner - Received resume command, resuming ingestion.
    2023-07-03T22:11:17,901 INFO [task-runner-0-priority-0] org.apache.druid.indexing.seekablestream.SeekableStreamIndexTaskRunner - Finished reading partition[0], up to[230985].
    2023-07-03T22:11:17,902 INFO [task-runner-0-priority-0] org.apache.kafka.clients.consumer.internals.ConsumerCoordinator - [Consumer clientId=consumer-kafka-supervisor-dcanhmig-1, groupId=kafka-supervisor-dcanhmig] Resetting generation and member id due to: consumer pro-actively leaving the group
    2023-07-03T22:11:17,902 INFO [task-runner-0-priority-0] org.apache.kafka.clients.consumer.internals.ConsumerCoordinator - [Consumer clientId=consumer-kafka-supervisor-dcanhmig-1, groupId=kafka-supervisor-dcanhmig] Request joining group due to: consumer pro-actively leaving the group
    2023-07-03T22:11:17,902 INFO [task-runner-0-priority-0] org.apache.kafka.clients.consumer.KafkaConsumer - [Consumer clientId=consumer-kafka-supervisor-dcanhmig-1, groupId=kafka-supervisor-dcanhmig] Unsubscribed all topics or patterns and assigned partitions
    2023-07-03T22:11:17,912 INFO [task-runner-0-priority-0] org.apache.druid.segment.realtime.appenderator.StreamAppenderator - Persisted rows[0] and (estimated) bytes[0]
    2023-07-03T22:11:17,916 INFO [[index_kafka_social_media_0e905aa31037879_nommnaeg]-appenderator-persist] org.apache.druid.segment.realtime.appenderator.StreamAppenderator - Flushed in-memory data with commit metadata [AppenderatorDriverMetadata{segments={}, lastSegmentIds={}, callerMetadata={nextPartitions=SeekableStreamEndSequenceNumbers{stream='social_media', partitionSequenceNumberMap={0=230985}}}}] for segments:
    2023-07-03T22:11:17,917 INFO [[index_kafka_social_media_0e905aa31037879_nommnaeg]-appenderator-persist] org.apache.druid.segment.realtime.appenderator.StreamAppenderator - Persisted stats: processed rows: [0], persisted rows[0], sinks: [0], total fireHydrants (across sinks): [0], persisted fireHydrants (across sinks): [0]
    2023-07-03T22:11:17,919 INFO [task-runner-0-priority-0] org.apache.druid.segment.realtime.appenderator.BaseAppenderatorDriver - Pushing [0] segments in background
    2023-07-03T22:11:17,921 INFO [task-runner-0-priority-0] org.apache.druid.segment.realtime.appenderator.StreamAppenderator - Persisted rows[0] and (estimated) bytes[0]
    2023-07-03T22:11:17,924 INFO [[index_kafka_social_media_0e905aa31037879_nommnaeg]-appenderator-persist] org.apache.druid.segment.realtime.appenderator.StreamAppenderator - Flushed in-memory data with commit metadata [AppenderatorDriverMetadata{segments={}, lastSegmentIds={}, callerMetadata={nextPartitions=SeekableStreamStartSequenceNumbers{stream='social_media', partitionSequenceNumberMap={0=230985}, exclusivePartitions=[]}, publishPartitions=SeekableStreamEndSequenceNumbers{stream='social_media', partitionSequenceNumberMap={0=230985}}}}] for segments:
    2023-07-03T22:11:17,924 INFO [[index_kafka_social_media_0e905aa31037879_nommnaeg]-appenderator-persist] org.apache.druid.segment.realtime.appenderator.StreamAppenderator - Persisted stats: processed rows: [0], persisted rows[0], sinks: [0], total fireHydrants (across sinks): [0], persisted fireHydrants (across sinks): [0]
    2023-07-03T22:11:17,925 INFO [[index_kafka_social_media_0e905aa31037879_nommnaeg]-appenderator-merge] org.apache.druid.segment.realtime.appenderator.StreamAppenderator - Preparing to push (stats): processed rows: [0], sinks: [0], fireHydrants (across sinks): [0]
    2023-07-03T22:11:17,925 INFO [[index_kafka_social_media_0e905aa31037879_nommnaeg]-appenderator-merge] org.apache.druid.segment.realtime.appenderator.StreamAppenderator - Push complete...
    2023-07-03T22:11:17,929 INFO [[index_kafka_social_media_0e905aa31037879_nommnaeg]-publish] org.apache.druid.indexing.seekablestream.SequenceMetadata - With empty segment set, start offsets [SeekableStreamStartSequenceNumbers{stream='social_media', partitionSequenceNumberMap={0=230985}, exclusivePartitions=[]}] and end offsets [SeekableStreamEndSequenceNumbers{stream='social_media', partitionSequenceNumberMap={0=230985}}] are the same, skipping metadata commit.
    2023-07-03T22:11:17,930 INFO [[index_kafka_social_media_0e905aa31037879_nommnaeg]-publish] org.apache.druid.segment.realtime.appenderator.BaseAppenderatorDriver - Published [0] segments with commit metadata [{nextPartitions=SeekableStreamStartSequenceNumbers{stream='social_media', partitionSequenceNumberMap={0=230985}, exclusivePartitions=[]}, publishPartitions=SeekableStreamEndSequenceNumbers{stream='social_media', partitionSequenceNumberMap={0=230985}}}]
    2023-07-03T22:11:17,930 INFO [[index_kafka_social_media_0e905aa31037879_nommnaeg]-publish] org.apache.druid.indexing.seekablestream.SeekableStreamIndexTaskRunner - Published 0 segments for sequence [index_kafka_social_media_0e905aa31037879_0] with metadata [AppenderatorDriverMetadata{segments={}, lastSegmentIds={}, callerMetadata={nextPartitions=SeekableStreamStartSequenceNumbers{stream='social_media', partitionSequenceNumberMap={0=230985}, exclusivePartitions=[]}, publishPartitions=SeekableStreamEndSequenceNumbers{stream='social_media', partitionSequenceNumberMap={0=230985}}}}].
    2023-07-03T22:11:17,931 INFO [[index_kafka_social_media_0e905aa31037879_nommnaeg]-publish] org.apache.druid.indexing.seekablestream.SeekableStreamIndexTaskRunner - Saved sequence metadata to disk: []
    2023-07-03T22:11:17,932 INFO [task-runner-0-priority-0] org.apache.druid.indexing.seekablestream.SeekableStreamIndexTaskRunner - Handoff complete for segments:
    2023-07-03T22:11:17,932 INFO [task-runner-0-priority-0] org.apache.kafka.clients.consumer.internals.ConsumerCoordinator - [Consumer clientId=consumer-kafka-supervisor-dcanhmig-1, groupId=kafka-supervisor-dcanhmig] Resetting generation and member id due to: consumer pro-actively leaving the group
    2023-07-03T22:11:17,932 INFO [task-runner-0-priority-0] org.apache.kafka.clients.consumer.internals.ConsumerCoordinator - [Consumer clientId=consumer-kafka-supervisor-dcanhmig-1, groupId=kafka-supervisor-dcanhmig] Request joining group due to: consumer pro-actively leaving the group
    2023-07-03T22:11:17,933 INFO [task-runner-0-priority-0] org.apache.kafka.common.metrics.Metrics - Metrics scheduler closed
    2023-07-03T22:11:17,933 INFO [task-runner-0-priority-0] org.apache.kafka.common.metrics.Metrics - Closing reporter org.apache.kafka.common.metrics.JmxReporter
    2023-07-03T22:11:17,933 INFO [task-runner-0-priority-0] org.apache.kafka.common.metrics.Metrics - Metrics reporters closed
    2023-07-03T22:11:17,935 INFO [task-runner-0-priority-0] org.apache.kafka.common.utils.AppInfoParser - App info kafka.consumer for consumer-kafka-supervisor-dcanhmig-1 unregistered
    2023-07-03T22:11:17,936 INFO [task-runner-0-priority-0] org.apache.druid.curator.announcement.PathChildrenAnnouncer - Unannouncing [/druid/internal-discovery/PEON/localhost:8100]
    2023-07-03T22:11:17,972 INFO [task-runner-0-priority-0] org.apache.druid.curator.discovery.CuratorDruidNodeAnnouncer - Unannounced self [{"druidNode":{"service":"druid/middleManager","host":"localhost","bindOnHost":false,"plaintextPort":8100,"port":-1,"tlsPort":-1,"enablePlaintextPort":true,"enableTlsPort":false},"nodeType":"peon","services":{"dataNodeService":{"type":"dataNodeService","tier":"_default_tier","maxSize":0,"type":"indexer-executor","serverType":"indexer-executor","priority":0},"lookupNodeService":{"type":"lookupNodeService","lookupTier":"__default"}}}].
    2023-07-03T22:11:17,972 INFO [task-runner-0-priority-0] org.apache.druid.curator.announcement.PathChildrenAnnouncer - Unannouncing [/druid/announcements/localhost:8100]
    2023-07-03T22:11:17,996 INFO [task-runner-0-priority-0] org.apache.druid.indexing.worker.executor.ExecutorLifecycle - Task completed with status: {
    "id" : "index_kafka_social_media_0e905aa31037879_nommnaeg",
    "status" : "SUCCESS",
    "duration" : 3601130,
    "errorMsg" : null,
    "location" : {
        "host" : null,
        "port" : -1,
        "tlsPort" : -1
    }
    }
    2023-07-03T22:11:17,998 INFO [main] org.apache.druid.java.util.common.lifecycle.Lifecycle - Stopping lifecycle [module] stage [ANNOUNCEMENTS]
    2023-07-03T22:11:18,005 INFO [main] org.apache.druid.java.util.common.lifecycle.Lifecycle - Stopping lifecycle [module] stage [SERVER]
    2023-07-03T22:11:18,009 INFO [main] org.eclipse.jetty.server.AbstractConnector - Stopped ServerConnector@6491006{HTTP/1.1, (http/1.1)}{0.0.0.0:8100}
    2023-07-03T22:11:18,009 INFO [main] org.eclipse.jetty.server.session - node0 Stopped scavenging
    2023-07-03T22:11:18,012 INFO [main] org.eclipse.jetty.server.handler.ContextHandler - Stopped o.e.j.s.ServletContextHandler@742aa00a{/,null,STOPPED}
    2023-07-03T22:11:18,014 INFO [main] org.apache.druid.java.util.common.lifecycle.Lifecycle - Stopping lifecycle [module] stage [NORMAL]
    2023-07-03T22:11:18,014 INFO [main] org.apache.druid.server.coordination.SegmentLoadDropHandler - Stopping...
    2023-07-03T22:11:18,014 INFO [main] org.apache.druid.server.coordination.SegmentLoadDropHandler - Stopped.
    2023-07-03T22:11:18,014 INFO [main] org.apache.druid.indexing.overlord.SingleTaskBackgroundRunner - Starting graceful shutdown of task[index_kafka_social_media_0e905aa31037879_nommnaeg].
    2023-07-03T22:11:18,014 INFO [main] org.apache.druid.indexing.seekablestream.SeekableStreamIndexTaskRunner - Stopping forcefully (status: [PUBLISHING])
    2023-07-03T22:11:18,019 INFO [LookupExtractorFactoryContainerProvider-MainThread] org.apache.druid.query.lookup.LookupReferencesManager - Lookup Management loop exited. Lookup notices are not handled anymore.
    2023-07-03T22:11:18,020 INFO [main] org.apache.druid.query.lookup.LookupReferencesManager - Closed lookup [name].
    2023-07-03T22:11:18,020 INFO [Curator-Framework-0] org.apache.curator.framework.imps.CuratorFrameworkImpl - backgroundOperationsLoop exiting
    2023-07-03T22:11:18,147 INFO [main] org.apache.zookeeper.ZooKeeper - Session: 0x1000097ceaf0007 closed
    2023-07-03T22:11:18,147 INFO [main-EventThread] org.apache.zookeeper.ClientCnxn - EventThread shut down for session: 0x1000097ceaf0007
    2023-07-03T22:11:18,151 INFO [main] org.apache.druid.java.util.common.lifecycle.Lifecycle - Stopping lifecycle [module] stage [INIT]
    Finished peon task
  ```

</details>

### 获取任务完成报告 {#get-task-completion-report}

检索任务的[任务完成报告](../ingestion/tasks.md#task-reports)。返回一个 JSON 对象，其中包含摄取的行数以及 Druid 引发的任何解析异常。

#### URL {#url-9}

`GET` `/druid/indexer/v1/task/{taskId}/reports`

#### 响应 {#responses-9}

<Tabs :tabs='[{"label":"200 成功","value":"33"}]'>

<TabItem value="33">


<br/>

*成功获取任务报告*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-9}

以下示例演示如何检索 ID 为 `query-52a8aafe-7265-4427-89fe-dc51275cc470` 的任务的完成报告。

<Tabs :tabs='[{"label":"cURL","value":"34"},{"label":"HTTP","value":"35"}]'>

<TabItem value="34">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/task/query-52a8aafe-7265-4427-89fe-dc51275cc470/reports"
```

</TabItem>
<TabItem value="35">


```HTTP
GET /druid/indexer/v1/task/query-52a8aafe-7265-4427-89fe-dc51275cc470/reports HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-9}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "ingestionStatsAndErrors": {
        "type": "ingestionStatsAndErrors",
        "taskId": "query-52a8aafe-7265-4427-89fe-dc51275cc470",
        "payload": {
            "ingestionState": "COMPLETED",
            "unparseableEvents": {},
            "rowStats": {
                "determinePartitions": {
                    "processed": 0,
                    "processedBytes": 0,
                    "processedWithError": 0,
                    "thrownAway": 0,
                    "unparseable": 0
                },
                "buildSegments": {
                    "processed": 39244,
                    "processedBytes": 17106256,
                    "processedWithError": 0,
                    "thrownAway": 0,
                    "unparseable": 0
                }
            },
            "errorMsg": null,
            "segmentAvailabilityConfirmed": false,
            "segmentAvailabilityWaitTimeMs": 0
        }
    }
  }
  ```

</details>

## 任务操作 {#task-operations}

### 提交任务 {#submit-a-task}

向 Overlord 提交基于 JSON 的摄取规范或 supervisor 规范。返回所提交任务的任务 ID。有关创建摄取规范的信息，请参阅[摄取规范参考](../ingestion/ingestion-spec.md)。

请注意，对于大多数批量摄取场景，应使用 [SQL 摄取 API](./sql-ingestion-api.md)，而不是基于 JSON 的批量摄取。

#### URL {#url-10}

`POST` `/druid/indexer/v1/task`

#### 响应 {#responses-10}

<Tabs :tabs='[{"label":"200 成功","value":"36"},{"label":"400 请求错误","value":"37"},{"label":"415 不支持的媒体类型","value":"38"},{"label":"500 服务器错误","value":"39"}]'>

<TabItem value="36">


<br/>

*成功提交任务*

</TabItem>
<TabItem value="37">


<br/>

*查询中缺少信息*

</TabItem>
<TabItem value="38">


<br/>

*请求体的媒体类型不正确*

</TabItem>
<TabItem value="39">


<br/>

*请求体中包含意外的标记或字符*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-10}

以下请求是提交任务以创建名为 “wikipedia auto” 的数据源的示例。

<Tabs :tabs='[{"label":"cURL","value":"40"},{"label":"HTTP","value":"41"}]'>

<TabItem value="40">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/task" \
--header 'Content-Type: application/json' \
--data '{
  "type" : "index_parallel",
  "spec" : {
    "dataSchema" : {
      "dataSource" : "wikipedia_auto",
      "timestampSpec": {
        "column": "time",
        "format": "iso"
      },
      "dimensionsSpec" : {
        "useSchemaDiscovery": true
      },
      "metricsSpec" : [],
      "granularitySpec" : {
        "type" : "uniform",
        "segmentGranularity" : "day",
        "queryGranularity" : "none",
        "intervals" : ["2015-09-12/2015-09-13"],
        "rollup" : false
      }
    },
    "ioConfig" : {
      "type" : "index_parallel",
      "inputSource" : {
        "type" : "local",
        "baseDir" : "quickstart/tutorial/",
        "filter" : "wikiticker-2015-09-12-sampled.json.gz"
      },
      "inputFormat" : {
        "type" : "json"
      },
      "appendToExisting" : false
    },
    "tuningConfig" : {
      "type" : "index_parallel",
      "maxRowsPerSegment" : 5000000,
      "maxRowsInMemory" : 25000
    }
  }
}'

```
</TabItem>
<TabItem value="41">


```HTTP
POST /druid/indexer/v1/task HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
Content-Length: 952

{
  "type" : "index_parallel",
  "spec" : {
    "dataSchema" : {
      "dataSource" : "wikipedia_auto",
      "timestampSpec": {
        "column": "time",
        "format": "iso"
      },
      "dimensionsSpec" : {
        "useSchemaDiscovery": true
      },
      "metricsSpec" : [],
      "granularitySpec" : {
        "type" : "uniform",
        "segmentGranularity" : "day",
        "queryGranularity" : "none",
        "intervals" : ["2015-09-12/2015-09-13"],
        "rollup" : false
      }
    },
    "ioConfig" : {
      "type" : "index_parallel",
      "inputSource" : {
        "type" : "local",
        "baseDir" : "quickstart/tutorial/",
        "filter" : "wikiticker-2015-09-12-sampled.json.gz"
      },
      "inputFormat" : {
        "type" : "json"
      },
      "appendToExisting" : false
    },
    "tuningConfig" : {
      "type" : "index_parallel",
      "maxRowsPerSegment" : 5000000,
      "maxRowsInMemory" : 25000
    }
  }
}
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-10}

<details>
  <summary>查看响应</summary>

  ```json
  {
      "task": "index_parallel_wikipedia_odofhkle_2023-06-23T21:07:28.226Z"
  }
  ```

</details>

### 关闭任务 {#shut-down-a-task}

如果任务尚未完成，则关闭该任务。返回一个 JSON 对象，其中包含成功关闭的任务的 ID。

#### URL {#url-11}

`POST` `/druid/indexer/v1/task/{taskId}/shutdown`

#### 响应 {#responses-11}

<Tabs :tabs='[{"label":"200 成功","value":"42"},{"label":"404 未找到","value":"43"}]'>

<TabItem value="42">


<br/>

*成功关闭任务*

</TabItem>
<TabItem value="43">


<br/>

*找不到该 ID 对应的任务，或任务已不再运行*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-11}

以下请求演示如何关闭 ID 为 `query-52as 8aafe-7265-4427-89fe-dc51275cc470` 的任务。

<Tabs :tabs='[{"label":"cURL","value":"44"},{"label":"HTTP","value":"45"}]'>

<TabItem value="44">


```shell
curl --request POST "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/task/query-52as 8aafe-7265-4427-89fe-dc51275cc470/shutdown"
```

</TabItem>
<TabItem value="45">


```HTTP
POST /druid/indexer/v1/task/query-52as 8aafe-7265-4427-89fe-dc51275cc470/shutdown HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-11}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "task": "query-577a83dd-a14e-4380-bd01-c942b781236b"
  }
  ```

</details>

### 关闭数据源的所有任务 {#shut-down-all-tasks-for-a-datasource}

关闭指定数据源的所有任务。成功时返回一个 JSON 对象，其中包含所关闭任务所属数据源的名称。

#### URL {#url-12}

`POST` `/druid/indexer/v1/datasources/{datasource}/shutdownAllTasks`

#### 响应 {#responses-12}

<Tabs :tabs='[{"label":"200 成功","value":"46"},{"label":"404 未找到","value":"47"}]'>

<TabItem value="46">


<br/>

*成功关闭任务*

</TabItem>
<TabItem value="47">


<br/>

*发生错误，或该数据源没有正在运行的任务*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-12}

以下请求是关闭数据源 `wikipedia_auto` 的所有任务的示例。

<Tabs :tabs='[{"label":"cURL","value":"48"},{"label":"HTTP","value":"49"}]'>

<TabItem value="48">


```shell
curl --request POST "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/datasources/wikipedia_auto/shutdownAllTasks"
```

</TabItem>
<TabItem value="49">


```HTTP
POST /druid/indexer/v1/datasources/wikipedia_auto/shutdownAllTasks HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-12}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "dataSource": "wikipedia_api"
  }
  ```

</details>

### 提前交接 worker 上的流式任务 {#handoff-streaming-tasks-on-a-worker-early}

将某个 Middle Manager（`index_kafka`、`index_kinesis`、`index_rabbit`）上运行的所有流式摄取任务排入提前交接队列。`{host}` 为 `MIDDLEMANAGER_IP:MIDDLEMANAGER_PORT`，即在 Overlord 注册的 worker 标识，与启用和禁用 worker 时使用的值相同。压缩、kill 和批量索引任务会被跳过，因为它们没有提前交接路径。如需交接部分任务组，请使用[提前交接 supervisor 的任务组](supervisor-api.md#handoff-task-groups-for-a-supervisor-early)。

这是一个尽力而为的 API。它不会关闭 worker、kill 任务或终止 supervisor。如需将流式工作从此 worker 迁移出去，请先[禁用 Middle Manager](service-status-api.md#disable-middle-manager)；否则 supervisor 可能会将替代任务重新分配回该 worker。交接与 supervisor 任务组交接使用相同的 supervisor 通知路径：暂停、持久化、发布，然后等待 Historical 加载。只有在该 worker 上有正在运行任务的任务组才会被排入队列。同一 supervisor 在其他 worker 上的任务组保持运行。选定任务组在另一 worker 上的副本仍会发布，这是现有任务组交接的既有行为。

#### URL {#url-13}

`POST` `/druid/indexer/v1/worker/MIDDLEMANAGER_IP:MIDDLEMANAGER_PORT/handoff`

#### 响应 {#responses-13}

<Tabs :tabs='[{"label":"202 已接受","value":"80"},{"label":"404 未找到","value":"82"},{"label":"503 服务不可用","value":"83"}]'>

<TabItem value="80">

<br/>

*202 表示通知已被接受，并不代表交接已完成。`taskGroups` 为已排入队列的任务组集合（若无则为空）。`skipped` 列出未排入队列的 seekable-stream 任务 ID。原因包括 `missing_taskGroupId`、`missing_supervisorId`、`supervisor_not_found` 和 `handoff_unsupported`。压缩、kill 和批量任务不会出现在 `skipped` 中。*

</TabItem>
<TabItem value="82">

<br/>

*没有 worker 在该主机上注册。*

</TabItem>
<TabItem value="83">

<br/>

*此 Overlord 不是 leader。*

</TabItem>
</Tabs>

#### 示例请求 {#sample-request-13}

以下示例对 worker `MIDDLEMANAGER_IP:MIDDLEMANAGER_PORT` 上的流式任务执行交接。

<Tabs :tabs='[{"label":"cURL","value":"84"},{"label":"HTTP","value":"85"}]'>

<TabItem value="84">


```shell
curl --request POST "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/worker/MIDDLEMANAGER_IP:MIDDLEMANAGER_PORT/handoff"
```

</TabItem>
<TabItem value="85">


```HTTP
POST /druid/indexer/v1/worker/MIDDLEMANAGER_IP:MIDDLEMANAGER_PORT/handoff HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-13}

<details>
  <summary>202 已接受</summary>

  ```json
  {
    "host": "mm-0.druid.default.svc.cluster.local:8091",
    "taskGroups": {
      "wikipedia": [0, 2]
    },
    "skipped": [
      { "id": "index_kafka_legacy_abc", "reason": "missing_taskGroupId" },
      { "id": "index_kafka_manual_xyz", "reason": "missing_supervisorId" }
    ]
  }
  ```

</details>

## 任务管理 {#task-management}

### 检索任务的状态对象 {#retrieve-status-objects-for-tasks}

根据请求体中的任务 ID 字符串列表，检索任务状态对象的列表。返回一组 JSON 对象，其中包含每个任务的状态、持续时间、位置以及任何错误信息。

#### URL {#url-14}

`POST` `/druid/indexer/v1/taskStatus`

#### 响应 {#responses-14}

<Tabs :tabs='[{"label":"200 成功","value":"50"},{"label":"415 不支持的媒体类型","value":"51"}]'>

<TabItem value="50">


<br/>

*成功获取状态对象*

</TabItem>
<TabItem value="51">


<br/>

*缺少请求体或请求体类型不正确*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-14}

以下请求是检索任务 ID 为 `index_parallel_wikipedia_auto_jndhkpbo_2023-06-26T17:23:05.308Z` 和 `index_parallel_wikipedia_auto_jbgiianh_2023-06-26T23:17:56.769Z` 的状态对象的示例。

<Tabs :tabs='[{"label":"cURL","value":"52"},{"label":"HTTP","value":"53"}]'>

<TabItem value="52">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/taskStatus" \
--header 'Content-Type: application/json' \
--data '["index_parallel_wikipedia_auto_jndhkpbo_2023-06-26T17:23:05.308Z","index_parallel_wikipedia_auto_jbgiianh_2023-06-26T23:17:56.769Z"]'
```

</TabItem>
<TabItem value="53">


```HTTP
POST /druid/indexer/v1/taskStatus HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
Content-Length: 134

["index_parallel_wikipedia_auto_jndhkpbo_2023-06-26T17:23:05.308Z", "index_parallel_wikipedia_auto_jbgiianh_2023-06-26T23:17:56.769Z"]
```

</TabItem>
</Tabs>


#### 示例响应 {#sample-response-14}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "index_parallel_wikipedia_auto_jbgiianh_2023-06-26T23:17:56.769Z": {
        "id": "index_parallel_wikipedia_auto_jbgiianh_2023-06-26T23:17:56.769Z",
        "status": "SUCCESS",
        "duration": 10630,
        "errorMsg": null,
        "location": {
            "host": "localhost",
            "port": 8100,
            "tlsPort": -1
        }
    },
    "index_parallel_wikipedia_auto_jndhkpbo_2023-06-26T17:23:05.308Z": {
        "id": "index_parallel_wikipedia_auto_jndhkpbo_2023-06-26T17:23:05.308Z",
        "status": "SUCCESS",
        "duration": 11012,
        "errorMsg": null,
        "location": {
            "host": "localhost",
            "port": 8100,
            "tlsPort": -1
        }
    }
  }
  ```

</details>

### 清理数据源的待处理段 {#clean-up-pending-segments-for-a-datasource}

手动清理元数据存储中 `datasource` 的待处理段表。返回一个 JSON 对象响应，其中 
`numDeleted` 表示从待处理段表中删除的行数。该 API 由 
`druid.coordinator.kill.pendingSegments.on` [Coordinator 配置项](../configuration/index.md#data-management)使用，
该配置项会定期自动执行此操作。

#### URL {#url-15}

`DELETE` `/druid/indexer/v1/pendingSegments/{datasource}`

#### 响应 {#responses-15}

<Tabs :tabs='[{"label":"200 成功","value":"54"}]'>

<TabItem value="54">


<br/>

*成功删除待处理段*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-15}

以下请求是清理 `wikipedia_api` 数据源待处理段的示例。

<Tabs :tabs='[{"label":"cURL","value":"55"},{"label":"HTTP","value":"56"}]'>

<TabItem value="55">


```shell
curl --request DELETE "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/pendingSegments/wikipedia_api"
```

</TabItem>
<TabItem value="56">


```HTTP
DELETE /druid/indexer/v1/pendingSegments/wikipedia_api HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-15}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "numDeleted": 2
  }
  ```

</details>