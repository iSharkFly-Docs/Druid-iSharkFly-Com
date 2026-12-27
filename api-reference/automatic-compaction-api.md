---
title: "自动压缩 API"
sidebar_label: "自动压缩"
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

# 自动压缩 API

本文介绍在 Apache&circledR; Druid 中用于[使用 Coordinator 职责进行自动压缩](../data-management/automatic-compaction.md#auto-compaction-using-coordinator-duties)的状态和配置 API 端点。你可以在 Druid Web 控制台或 API 中配置自动压缩。

:::info[实验性功能]

除了自动压缩 API，你还可以使用 supervisor API，通过压缩 supervisor 提交自动压缩作业。更多信息请参见[使用压缩 supervisor 进行自动压缩](../data-management/automatic-compaction.md#auto-compaction-using-compaction-supervisors)。

:::

本文中，`http://ROUTER_IP:ROUTER_PORT` 是 Router 服务地址和端口的占位符。请替换为你的部署信息。例如，快速入门部署可使用 `http://localhost:8888`。

## 管理自动压缩 {#manage-automatic-compaction}

### 创建或更新自动压缩配置 {#create-or-update-automatic-compaction-configuration}

为数据源创建或更新自动压缩配置。请以 JSON 对象的形式在请求体中传入自动压缩配置。

自动压缩配置只需要 `dataSource` 属性。如果未指定其他属性，Druid 会使用默认值填充。配置详情请参见[自动压缩动态配置](../configuration/index.md#automatic-compaction-dynamic-configuration)。

注意，即使数据源名称不存在，此端点也会返回 HTTP `200 OK` 状态码。

#### URL {#url}

`POST` `/druid/coordinator/v1/config/compaction`

#### 响应 {#responses}

<Tabs :tabs='[{"label":"200 成功","value":"1"}]'>

<TabItem value="1">


*成功提交自动压缩配置*

</TabItem>
</Tabs>

---
#### 示例请求 {#sample-request}

以下示例为数据源 `wikipedia_hour` 创建自动压缩配置，该数据源以 `HOUR` 段粒度摄取。此自动压缩配置会对 `wikipedia_hour` 执行压缩，生成表示一天数据间隔的压缩段。

在此示例中：

* `wikipedia_hour` 是一个段粒度为 `HOUR` 的数据源。
* `skipOffsetFromLatest` 设置为 `PT0S`，表示不跳过任何数据。
* `partitionsSpec` 设置为默认值 `dynamic`，允许 Druid 动态确定最佳的分区策略。
* `type` 设置为 `index_parallel`，表示使用并行摄取。
* `segmentGranularity` 设置为 `DAY`，表示每个压缩段包含一天的数据。

<Tabs :tabs='[{"label":"cURL","value":"2"},{"label":"HTTP","value":"3"}]'>

<TabItem value="2">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/config/compaction"\
--header 'Content-Type: application/json' \
--data '{
    "dataSource": "wikipedia_hour",
    "skipOffsetFromLatest": "PT0S",
    "tuningConfig": {
        "partitionsSpec": {
            "type": "dynamic"
        },
        "type": "index_parallel"
    },
    "granularitySpec": {
        "segmentGranularity": "DAY"
    }
}'
```

</TabItem>
<TabItem value="3">


```HTTP
POST /druid/coordinator/v1/config/compaction HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
Content-Length: 281

{
    "dataSource": "wikipedia_hour",
    "skipOffsetFromLatest": "PT0S",
    "tuningConfig": {
        "partitionsSpec": {
            "type": "dynamic"
        },
        "type": "index_parallel"
    },
    "granularitySpec": {
        "segmentGranularity": "DAY"
    }
}
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response}

成功的请求会返回 HTTP `200 OK` 状态码和空的响应体。


### 删除自动压缩配置 {#remove-automatic-compaction-configuration}

删除数据源的自动压缩配置。这会将数据源的压缩状态更新为“未启用”。

#### URL {#url-1}

`DELETE` `/druid/coordinator/v1/config/compaction/{dataSource}`

#### 响应 {#responses-1}

<Tabs :tabs='[{"label":"200 成功","value":"4"},{"label":"404 未找到","value":"5"}]'>

<TabItem value="4">


*成功删除自动压缩配置*

</TabItem>
<TabItem value="5">


*数据源没有自动压缩或数据源名称无效*

</TabItem>
</Tabs>

---


#### 示例请求 {#sample-request-1}

<Tabs :tabs='[{"label":"cURL","value":"6"},{"label":"HTTP","value":"7"}]'>

<TabItem value="6">


```shell
curl --request DELETE "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/config/compaction/wikipedia_hour"
```

</TabItem>
<TabItem value="7">


```HTTP
DELETE /druid/coordinator/v1/config/compaction/wikipedia_hour HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-1}

成功的请求会返回 HTTP `200 OK` 状态码和空的响应体。

### 更新压缩任务容量 {#update-capacity-for-compaction-tasks}

:::info
此 API 已弃用。请改用[更新集群级压缩配置](#update-cluster-level-compaction-config)。
:::

更新压缩任务的容量。压缩任务数的最小值为 1，最大值为 2147483647。

注意，虽然压缩任务数的最大值理论上可以设置为 2147483647，但实际上限取决于可用的集群容量，并且不超过集群总容量的 10%。

#### URL {#url-2}

`POST` `/druid/coordinator/v1/config/compaction/taskslots`

#### 查询参数 {#query-parameters}

要限制压缩任务数的最大值，可以使用可选的查询参数 `ratio` 和 `max`：

* `ratio`（可选）
  * 类型：Float
  * 默认值：0.1
  * 限制任务槽总数与压缩任务槽数的比例。
* `max`（可选）
  * 类型：Int
  * 默认值：2147483647
  * 限制压缩任务可使用的任务槽数的最大值。

#### 响应 {#responses-2}

<Tabs :tabs='[{"label":"200 成功","value":"8"},{"label":"404 未找到","value":"9"}]'>

<TabItem value="8">


*成功更新压缩配置*

</TabItem>
<TabItem value="9">


*`max` 值无效*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-2}

<Tabs :tabs='[{"label":"cURL","value":"10"},{"label":"HTTP","value":"11"}]'>

<TabItem value="10">


```shell
curl --request POST "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/config/compaction/taskslots?ratio=0.2&max=250000"
```

</TabItem>
<TabItem value="11">


```HTTP
POST /druid/coordinator/v1/config/compaction/taskslots?ratio=0.2&max=250000 HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-2}

成功的请求会返回 HTTP `200 OK` 状态码和空的响应体。

## 查看自动压缩配置 {#view-automatic-compaction-configuration}

### 获取所有自动压缩配置 {#get-all-automatic-compaction-configurations}

获取所有自动压缩配置。返回一个 `compactionConfigs` 对象，其中包含所有数据源的有效自动压缩配置。

你可以使用此端点获取 `compactionTaskSlotRatio` 和 `maxCompactionTaskSlots` 的值，以管理压缩任务的资源分配。

#### URL {#url-3}

`GET` `/druid/coordinator/v1/config/compaction`

#### 响应 {#responses-3}

<Tabs :tabs='[{"label":"200 成功","value":"12"}]'>

<TabItem value="12">


*成功获取自动压缩配置*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-3}

<Tabs :tabs='[{"label":"cURL","value":"13"},{"label":"HTTP","value":"14"}]'>

<TabItem value="13">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/config/compaction"
```

</TabItem>
<TabItem value="14">


```HTTP
GET /druid/coordinator/v1/config/compaction HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-3}

<details>
  <summary>查看响应</summary>

```json
{
    "compactionConfigs": [
        {
            "dataSource": "wikipedia_hour",
            "taskPriority": 25,
            "inputSegmentSizeBytes": 100000000000000,
            "maxRowsPerSegment": null,
            "skipOffsetFromLatest": "PT0S",
            "tuningConfig": {
                "maxRowsInMemory": null,
                "appendableIndexSpec": null,
                "maxBytesInMemory": null,
                "maxTotalRows": null,
                "splitHintSpec": null,
                "partitionsSpec": {
                    "type": "dynamic",
                    "maxRowsPerSegment": 5000000,
                    "maxTotalRows": null
                },
                "indexSpec": null,
                "indexSpecForIntermediatePersists": null,
                "maxPendingPersists": null,
                "pushTimeout": null,
                "segmentWriteOutMediumFactory": null,
                "maxNumConcurrentSubTasks": null,
                "maxRetry": null,
                "taskStatusCheckPeriodMs": null,
                "chatHandlerTimeout": null,
                "chatHandlerNumRetries": null,
                "maxNumSegmentsToMerge": null,
                "totalNumMergeTasks": null,
                "maxColumnsToMerge": null,
                "type": "index_parallel",
                "forceGuaranteedRollup": false
            },
            "granularitySpec": {
                "segmentGranularity": "DAY",
                "queryGranularity": null,
                "rollup": null
            },
            "dimensionsSpec": null,
            "metricsSpec": null,
            "transformSpec": null,
            "ioConfig": null,
            "taskContext": null
        },
        {
            "dataSource": "wikipedia",
            "taskPriority": 25,
            "inputSegmentSizeBytes": 100000000000000,
            "maxRowsPerSegment": null,
            "skipOffsetFromLatest": "PT0S",
            "tuningConfig": {
                "maxRowsInMemory": null,
                "appendableIndexSpec": null,
                "maxBytesInMemory": null,
                "maxTotalRows": null,
                "splitHintSpec": null,
                "partitionsSpec": {
                    "type": "dynamic",
                    "maxRowsPerSegment": 5000000,
                    "maxTotalRows": null
                },
                "indexSpec": null,
                "indexSpecForIntermediatePersists": null,
                "maxPendingPersists": null,
                "pushTimeout": null,
                "segmentWriteOutMediumFactory": null,
                "maxNumConcurrentSubTasks": null,
                "maxRetry": null,
                "taskStatusCheckPeriodMs": null,
                "chatHandlerTimeout": null,
                "chatHandlerNumRetries": null,
                "maxNumSegmentsToMerge": null,
                "totalNumMergeTasks": null,
                "maxColumnsToMerge": null,
                "type": "index_parallel",
                "forceGuaranteedRollup": false
            },
            "granularitySpec": {
                "segmentGranularity": "DAY",
                "queryGranularity": null,
                "rollup": null
            },
            "dimensionsSpec": null,
            "metricsSpec": null,
            "transformSpec": null,
            "ioConfig": null,
            "taskContext": null
        }
    ],
    "compactionTaskSlotRatio": 0.1,
    "maxCompactionTaskSlots": 2147483647

}
```
</details>

### 获取自动压缩配置 {#get-automatic-compaction-configuration}

获取数据源的自动压缩配置。

#### URL {#url-4}

`GET` `/druid/coordinator/v1/config/compaction/{dataSource}`

#### 响应 {#responses-4}

<Tabs :tabs='[{"label":"200 成功","value":"15"},{"label":"404 未找到","value":"16"}]'>

<TabItem value="15">


*成功获取数据源的配置*

</TabItem>
<TabItem value="16">


*数据源无效或数据源未启用自动压缩*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-4}

以下示例获取数据源 `wikipedia_hour` 的自动压缩配置。

<Tabs :tabs='[{"label":"cURL","value":"17"},{"label":"HTTP","value":"18"}]'>

<TabItem value="17">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/config/compaction/wikipedia_hour"
```

</TabItem>
<TabItem value="18">


```HTTP
GET /druid/coordinator/v1/config/compaction/wikipedia_hour HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-4}

<details>
  <summary>查看响应</summary>

```json
{
    "dataSource": "wikipedia_hour",
    "taskPriority": 25,
    "inputSegmentSizeBytes": 100000000000000,
    "maxRowsPerSegment": null,
    "skipOffsetFromLatest": "PT0S",
    "tuningConfig": {
        "maxRowsInMemory": null,
        "appendableIndexSpec": null,
        "maxBytesInMemory": null,
        "maxTotalRows": null,
        "splitHintSpec": null,
        "partitionsSpec": {
            "type": "dynamic",
            "maxRowsPerSegment": 5000000,
            "maxTotalRows": null
        },
        "indexSpec": null,
        "indexSpecForIntermediatePersists": null,
        "maxPendingPersists": null,
        "pushTimeout": null,
        "segmentWriteOutMediumFactory": null,
        "maxNumConcurrentSubTasks": null,
        "maxRetry": null,
        "taskStatusCheckPeriodMs": null,
        "chatHandlerTimeout": null,
        "chatHandlerNumRetries": null,
        "maxNumSegmentsToMerge": null,
        "totalNumMergeTasks": null,
        "maxColumnsToMerge": null,
        "type": "index_parallel",
        "forceGuaranteedRollup": false
    },
    "granularitySpec": {
        "segmentGranularity": "DAY",
        "queryGranularity": null,
        "rollup": null
    },
    "dimensionsSpec": null,
    "metricsSpec": null,
    "transformSpec": null,
    "ioConfig": null,
    "taskContext": null
}
```
</details>

### 获取自动压缩配置历史 {#get-automatic-compaction-configuration-history}

获取数据源的自动压缩配置历史。如果数据源不存在，或者该数据源没有压缩历史，则返回空列表。

响应包含一个对象列表，每个对象包含以下键：
* `globalConfig`：一个 JSON 对象，包含适用于整个集群的自动压缩配置。
* `compactionConfig`：一个 JSON 对象，包含该数据源的自动压缩配置。
* `auditInfo`：一个 JSON 对象，包含所做更改的信息，例如 `author`、`comment` 或 `ip`。
* `auditTime`：做出更改的日期和时间。

#### URL {#url-5}

`GET` `/druid/coordinator/v1/config/compaction/{dataSource}/history`

#### 查询参数 {#query-parameters-1}
* `interval`（可选）
  * 类型：ISO-8601
  * 将结果限制在指定的间隔内。间隔字符串使用 `/` 作为分隔符。
* `count`（可选）
  * 类型：Int
  * 限制结果数量。

#### 响应 {#responses-5}

<Tabs :tabs='[{"label":"200 成功","value":"19"},{"label":"400 错误请求","value":"20"}]'>

<TabItem value="19">


*成功获取配置历史*

</TabItem>
<TabItem value="20">


*`count` 值无效*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-5}

<Tabs :tabs='[{"label":"cURL","value":"21"},{"label":"HTTP","value":"22"}]'>

<TabItem value="21">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/config/compaction/wikipedia_hour/history"
```

</TabItem>
<TabItem value="22">


```HTTP
GET /druid/coordinator/v1/config/compaction/wikipedia_hour/history HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-5}

<details>
  <summary>查看响应</summary>

```json
[
    {
        "globalConfig": {
            "compactionTaskSlotRatio": 0.1,
            "maxCompactionTaskSlots": 2147483647,
            "compactionPolicy": {
                "type": "newestSegmentFirst",
                "priorityDatasource": "wikipedia"
            },
            "useSupervisors": true,
            "engine": "native"
        },
        "compactionConfig": {
            "dataSource": "wikipedia_hour",
            "taskPriority": 25,
            "inputSegmentSizeBytes": 100000000000000,
            "maxRowsPerSegment": null,
            "skipOffsetFromLatest": "P1D",
            "tuningConfig": null,
            "granularitySpec": {
                "segmentGranularity": "DAY",
                "queryGranularity": null,
                "rollup": null
            },
            "dimensionsSpec": null,
            "metricsSpec": null,
            "transformSpec": null,
            "ioConfig": null,
            "taskContext": null
        },
        "auditInfo": {
            "author": "",
            "comment": "",
            "ip": "127.0.0.1"
        },
        "auditTime": "2023-07-31T18:15:19.302Z"
    },
    {
        "globalConfig": {
            "compactionTaskSlotRatio": 0.1,
            "maxCompactionTaskSlots": 2147483647,
            "compactionPolicy": {
                "type": "newestSegmentFirst"
            },
            "useSupervisors": false,
            "engine": "native"
        },
        "compactionConfig": {
            "dataSource": "wikipedia_hour",
            "taskPriority": 25,
            "inputSegmentSizeBytes": 100000000000000,
            "maxRowsPerSegment": null,
            "skipOffsetFromLatest": "PT0S",
            "tuningConfig": {
                "maxRowsInMemory": null,
                "appendableIndexSpec": null,
                "maxBytesInMemory": null,
                "maxTotalRows": null,
                "splitHintSpec": null,
                "partitionsSpec": {
                    "type": "dynamic",
                    "maxRowsPerSegment": 5000000,
                    "maxTotalRows": null
                },
                "indexSpec": null,
                "indexSpecForIntermediatePersists": null,
                "maxPendingPersists": null,
                "pushTimeout": null,
                "segmentWriteOutMediumFactory": null,
                "maxNumConcurrentSubTasks": null,
                "maxRetry": null,
                "taskStatusCheckPeriodMs": null,
                "chatHandlerTimeout": null,
                "chatHandlerNumRetries": null,
                "maxNumSegmentsToMerge": null,
                "totalNumMergeTasks": null,
                "maxColumnsToMerge": null,
                "type": "index_parallel",
                "forceGuaranteedRollup": false
            },
            "granularitySpec": {
                "segmentGranularity": "DAY",
                "queryGranularity": null,
                "rollup": null
            },
            "dimensionsSpec": null,
            "metricsSpec": null,
            "transformSpec": null,
            "ioConfig": null,
            "taskContext": null
        },
        "auditInfo": {
            "author": "",
            "comment": "",
            "ip": "127.0.0.1"
        },
        "auditTime": "2023-07-31T18:16:16.362Z"
    }
]
```
</details>

## 查看自动压缩状态 {#view-automatic-compaction-status}

### 获取等待压缩的段 {#get-segments-awaiting-compaction}

获取给定数据源等待压缩的段的总大小。如果数据源未启用自动压缩，则返回 404 响应。

#### URL {#url-6}

`GET` `/druid/coordinator/v1/compaction/progress?dataSource={dataSource}`

#### 查询参数 {#query-parameter}
* `dataSource`（必需）
  * 类型：String
  * 此状态信息所属的数据源名称。

#### 响应 {#responses-6}

<Tabs :tabs='[{"label":"200 成功","value":"23"},{"label":"404 未找到","value":"24"}]'>

<TabItem value="23">


*成功获取等待压缩的段大小*

</TabItem>
<TabItem value="24">


*数据源名称未知或数据源未启用自动压缩*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-6}

以下示例获取数据源 `wikipedia_hour` 剩余等待压缩的段。

<Tabs :tabs='[{"label":"cURL","value":"25"},{"label":"HTTP","value":"26"}]'>

<TabItem value="25">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/compaction/progress?dataSource=wikipedia_hour"
```

</TabItem>
<TabItem value="26">


```HTTP
GET /druid/coordinator/v1/compaction/progress?dataSource=wikipedia_hour HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-6}

<details>
  <summary>查看响应</summary>

```json
{
    "remainingSegmentSize": 7615837
}
```
</details>


### 获取压缩状态和统计信息 {#get-compaction-status-and-statistics}

获取一个 `latestStatus` 对象数组，其中包含所有已启用自动压缩的数据源在最近一次自动压缩运行中的状态和统计信息。

#### 压缩状态响应 {#compaction-status-response}

`latestStatus` 对象包含以下属性：
* `dataSource`：此状态信息所属的数据源名称。
* `scheduleStatus`：自动压缩调度状态。可能的值为 `NOT_ENABLED` 和 `RUNNING`。如果数据源已提交有效的自动压缩配置，则返回 `RUNNING `；否则返回 `NOT_ENABLED`。
* `bytesAwaitingCompaction`：该数据源等待自动压缩的总字节数（仅考虑符合自动压缩条件的间隔/段）。
* `bytesCompacted`：该数据源中已按自动压缩配置中的规范完成压缩的总字节数。
* `bytesSkipped`：该数据源中被自动压缩跳过（不符合自动压缩条件）的总字节数。
* `segmentCountAwaitingCompaction`：该数据源等待自动压缩的段总数（仅考虑符合自动压缩条件的间隔/段）。
* `segmentCountCompacted`：该数据源中已按自动压缩配置中的规范完成压缩的段总数。
* `segmentCountSkipped`：该数据源中被自动压缩跳过（不符合自动压缩条件）的段总数。
* `intervalCountAwaitingCompaction`：该数据源等待自动压缩的间隔总数（仅考虑符合自动压缩条件的间隔/段）。
* `intervalCountCompacted`：该数据源中已按自动压缩配置中的规范完成压缩的间隔总数。
* `intervalCountSkipped`：该数据源中被自动压缩跳过（不符合自动压缩条件）的间隔总数。

#### URL {#url-7}

`GET` `/druid/coordinator/v1/compaction/status`

#### 查询参数 {#query-parameters-2}
* `dataSource`（可选）
  * 类型：String
  * 按指定数据源名称过滤结果。

#### 响应 {#responses-7}

<Tabs :tabs='[{"label":"200 成功","value":"27"}]'>

<TabItem value="27">


*成功获取 `latestStatus` 对象*

</TabItem>
</Tabs>

---
#### 示例请求 {#sample-request-7}

<Tabs :tabs='[{"label":"cURL","value":"28"},{"label":"HTTP","value":"29"}]'>

<TabItem value="28">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/compaction/status"
```

</TabItem>
<TabItem value="29">


```HTTP
GET /druid/coordinator/v1/compaction/status HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-7}

<details>
  <summary>查看响应</summary>

```json
{
    "latestStatus": [
        {
            "dataSource": "wikipedia_api",
            "scheduleStatus": "RUNNING",
            "bytesAwaitingCompaction": 0,
            "bytesCompacted": 0,
            "bytesSkipped": 64133616,
            "segmentCountAwaitingCompaction": 0,
            "segmentCountCompacted": 0,
            "segmentCountSkipped": 8,
            "intervalCountAwaitingCompaction": 0,
            "intervalCountCompacted": 0,
            "intervalCountSkipped": 1
        },
        {
            "dataSource": "wikipedia_hour",
            "scheduleStatus": "RUNNING",
            "bytesAwaitingCompaction": 0,
            "bytesCompacted": 5998634,
            "bytesSkipped": 0,
            "segmentCountAwaitingCompaction": 0,
            "segmentCountCompacted": 1,
            "segmentCountSkipped": 0,
            "intervalCountAwaitingCompaction": 0,
            "intervalCountCompacted": 1,
            "intervalCountSkipped": 0
        }
    ]
}
```
</details>

## [实验性] 统一压缩 API {#experimental-unified-compaction-apis}

本节介绍新的统一压缩 API。无论压缩动态配置中的压缩 supervisor 是否启用（即 `useSupervisors` 是否为 `true`），都可以使用这些 API。

- 如果压缩 supervisor 已禁用，这些 API 读写压缩动态配置，与上述基于 Coordinator 的压缩 API 相同。
- 如果压缩 supervisor 已启用，这些 API 读写对应的压缩 supervisor。结合下文介绍的 API，也可以使用 supervisor API 读写压缩 supervisor，它们提供更大的灵活性，并且还能提供与 supervisor 和任务状态相关的信息。

### 更新集群级压缩配置 {#update-cluster-level-compaction-config}

更新适用于所有数据源的压缩任务集群级配置，除非在数据源压缩配置中被明确覆盖。
包括以下字段：

|配置项|描述|默认值|
|------|-----------|-------------|
|`compactionTaskSlotRatio`|压缩任务占用的任务槽数与所有 worker 上任务槽总数的比例。|0.1|
|`maxCompactionTaskSlots`|压缩任务及其子任务可占用的任务槽数的最大值。压缩可用任务槽数的最小值为 1。使用 MSQ 引擎或使用范围分区的原生引擎时，单个压缩作业会占用多个任务槽。在这种情况下，最小值为 2，以确保集群中至少能运行一个压缩作业。|2147483647（即任务槽总数）|
|`compactionPolicy`|为压缩选择间隔的策略。支持的策略包括[最新段优先](#compaction-policy-newestsegmentfirst)、[碎片最多优先](#compaction-policy-mostfragmentedfirst)和[固定间隔顺序](#compaction-policy-fixedintervalorder)。|最新段优先|
|`useSupervisors`|压缩是否应在 Overlord 上使用 supervisor 运行，而不是使用 Coordinator 职责运行。|false|
|`engine`|用于运行压缩任务的引擎，除非在数据源级压缩配置中被覆盖。可能的值为 `native` 和 `msq`。仅当 `useSupervisors` 为 `true` 时，才能使用 `msq` 引擎进行压缩。|`native`|
|`storeCompactionStatePerSegment`|**此配置仅在 `useSupervisors` 为 `true` 时生效。** 是否将完整的压缩状态持久化到段元数据中。为 `true`（默认值）时，压缩状态同时存储在段元数据和索引状态表中，这也是 Druid 过去的工作方式。为 `false` 时，段元数据中只存储指纹引用，从而减少段表的存储开销。实际的压缩状态存储在索引状态表中，可通过上述指纹引用。此配置最终会被移除，所有压缩都将只使用指纹方法。此配置供运维人员提前选择这一未来模式。**警告：如果将此项设置为 false 并随后压缩数据，回滚到早于索引状态指纹功能的 Druid 版本（< Druid 37）将导致压缩状态丢失，并可能对已压缩的段触发压缩。**|`true`|

#### 压缩策略 `newestSegmentFirst` {#compaction-policy-newestsegmentfirst}

|字段|描述|默认值|
|-----|-----------|-------------|
|`type`|必须始终为 `newestSegmentFirst`||
|`priorityDatasource`|优先进行压缩的数据源。该数据源的间隔会优先于其他任何数据源的间隔被选择进行压缩。在该数据源内部，间隔会根据所选的压缩策略确定优先级。|无|

#### 压缩策略 `mostFragmentedFirst` {#compaction-policy-mostfragmentedfirst}

此实验性策略优先压缩未压缩的小段数量最多的间隔。它通过减少段数量来提升集群稳定性，代价是较新间隔上的查询性能。

|字段|描述|默认值|
|-----|-----------|-------------|
|`type`|必须始终为 `mostFragmentedFirst`||
|`priorityDatasource`|优先进行压缩的数据源。该数据源的间隔会优先于其他任何数据源的间隔被选择进行压缩。在该数据源内部，间隔会根据所选的压缩策略确定优先级。|无|
|`minUncompactedCount`|间隔中必须存在的未压缩段的最小数量，才能使其符合压缩条件。必须大于 0。|100|
|`minUncompactedBytes`|间隔中必须存在的未压缩段的最小总字节数，才能使其符合压缩条件。使用人类可读的字节格式（例如 "10MiB"）。|10 MiB|
|`maxAverageUncompactedBytesPerSegment`|符合压缩条件的间隔中，未压缩段的平均大小上限。使用人类可读的字节格式（例如 "2GiB"）。|2 GiB|
|`minUncompactedBytesPercentForFullCompaction`|未压缩字节数占总字节数的阈值百分比（0-100）。低于该阈值时，符合条件的是小压缩而非全量压缩。|0|
|`minUncompactedRowsPercentForFullCompaction`|未压缩行数占总行数的阈值百分比（0-100）。低于该阈值时，符合条件的是小压缩而非全量压缩。|0|

#### 压缩策略 `fixedIntervalOrder` {#compaction-policy-fixedintervalorder}

此策略指定符合压缩条件的数据源和间隔及其顺序。它主要用于集成测试。

|字段|描述|默认值|
|-----|-----------|-------------|
|`type`|必须始终为 `fixedIntervalOrder`||
|`eligibleCandidates`|符合压缩条件的数据源-间隔对列表。每个条目包含 `datasource`（字符串）和 `interval`（ISO-8601 间隔）字段。压缩将按照指定的顺序处理候选项。|无|


#### URL {#url-8}

`POST` `/druid/indexer/v1/compaction/config/cluster`

#### 响应 {#responses-8}

<Tabs :tabs='[{"label":"200 成功","value":"8"},{"label":"404 未找到","value":"9"}]'>

<TabItem value="8">


*成功更新压缩配置*

</TabItem>
<TabItem value="9">


*`max` 值无效*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-8}

<Tabs :tabs='[{"label":"cURL","value":"10"},{"label":"HTTP","value":"11"}]'>

<TabItem value="10">


```shell
curl --request POST "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/config/compaction/cluster" \
--header 'Content-Type: application/json' \
--data '{
    "compactionTaskSlotRatio": 0.5,
    "maxCompactionTaskSlots": 1500,
    "compactionPolicy": {
        "type": "newestSegmentFirst",
        "priorityDatasource": "wikipedia"
    },
    "useSupervisors": true,
    "engine": "msq"
}'

```

</TabItem>
<TabItem value="11">


```HTTP
POST /druid/indexer/v1/compaction/config/cluster HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json

{
    "compactionTaskSlotRatio": 0.5,
    "maxCompactionTaskSlots": 1500,
    "compactionPolicy": {
        "type": "newestSegmentFirst",
        "priorityDatasource": "wikipedia"
    },
    "useSupervisors": true,
    "engine": "msq"
}
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-8}

成功的请求会返回 HTTP `200 OK` 状态码和空的响应体。

### 获取集群级压缩配置 {#get-cluster-level-compaction-config}

获取适用于所有数据源的压缩任务集群级配置，除非在数据源压缩配置中被明确覆盖。
包括在[更新集群级压缩配置](#update-cluster-level-compaction-config)中列出的所有字段。

#### URL {#url-9}

`GET` `/druid/indexer/v1/compaction/config/cluster`

#### 响应 {#responses-9}

<Tabs :tabs='[{"label":"200 成功","value":"8"}]'>

<TabItem value="8">

*成功获取集群压缩配置*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-9}

<Tabs :tabs='[{"label":"cURL","value":"10"},{"label":"HTTP","value":"11"}]'>

<TabItem value="10">

```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/compaction/config/cluster"
```
</TabItem>

<TabItem value="11">

```HTTP
GET /druid/indexer/v1/compaction/config/cluster HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-9}

<details>
  <summary>查看响应</summary>

```json
{
    "compactionTaskSlotRatio": 0.5,
    "maxCompactionTaskSlots": 1500,
    "compactionPolicy": {
        "type": "newestSegmentFirst",
        "priorityDatasource": "wikipedia"
    },
    "useSupervisors": true,
    "engine": "msq"
}
```

</details>

### 获取所有数据源的自动压缩配置 {#get-automatic-compaction-configurations-for-all-datasources}

获取所有数据源的压缩配置。

#### URL {#url-10}

`GET` `/druid/indexer/v1/compaction/config/datasources`

#### 响应 {#responses-10}

<Tabs :tabs='[{"label":"200 成功","value":"12"}]'>

<TabItem value="12">


*成功获取自动压缩配置*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-10}

<Tabs :tabs='[{"label":"cURL","value":"13"},{"label":"HTTP","value":"14"}]'>

<TabItem value="13">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/compaction/config/datasources"
```

</TabItem>
<TabItem value="14">


```HTTP
GET /druid/indexer/v1/compaction/config/datasources HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-10}

<details>
  <summary>查看响应</summary>

```json
{
    "compactionConfigs": [
        {
            "dataSource": "wikipedia_hour",
            "taskPriority": 25,
            "inputSegmentSizeBytes": 100000000000000,
            "maxRowsPerSegment": null,
            "skipOffsetFromLatest": "PT0S",
            "tuningConfig": {
                "maxRowsInMemory": null,
                "appendableIndexSpec": null,
                "maxBytesInMemory": null,
                "maxTotalRows": null,
                "splitHintSpec": null,
                "partitionsSpec": {
                    "type": "dynamic",
                    "maxRowsPerSegment": 5000000,
                    "maxTotalRows": null
                },
                "indexSpec": null,
                "indexSpecForIntermediatePersists": null,
                "maxPendingPersists": null,
                "pushTimeout": null,
                "segmentWriteOutMediumFactory": null,
                "maxNumConcurrentSubTasks": null,
                "maxRetry": null,
                "taskStatusCheckPeriodMs": null,
                "chatHandlerTimeout": null,
                "chatHandlerNumRetries": null,
                "maxNumSegmentsToMerge": null,
                "totalNumMergeTasks": null,
                "maxColumnsToMerge": null,
                "type": "index_parallel",
                "forceGuaranteedRollup": false
            },
            "granularitySpec": {
                "segmentGranularity": "DAY",
                "queryGranularity": null,
                "rollup": null
            },
            "dimensionsSpec": null,
            "metricsSpec": null,
            "transformSpec": null,
            "ioConfig": null,
            "taskContext": null
        },
        {
            "dataSource": "wikipedia",
            "taskPriority": 25,
            "inputSegmentSizeBytes": 100000000000000,
            "maxRowsPerSegment": null,
            "skipOffsetFromLatest": "PT0S",
            "tuningConfig": {
                "maxRowsInMemory": null,
                "appendableIndexSpec": null,
                "maxBytesInMemory": null,
                "maxTotalRows": null,
                "splitHintSpec": null,
                "partitionsSpec": {
                    "type": "dynamic",
                    "maxRowsPerSegment": 5000000,
                    "maxTotalRows": null
                },
                "indexSpec": null,
                "indexSpecForIntermediatePersists": null,
                "maxPendingPersists": null,
                "pushTimeout": null,
                "segmentWriteOutMediumFactory": null,
                "maxNumConcurrentSubTasks": null,
                "maxRetry": null,
                "taskStatusCheckPeriodMs": null,
                "chatHandlerTimeout": null,
                "chatHandlerNumRetries": null,
                "maxNumSegmentsToMerge": null,
                "totalNumMergeTasks": null,
                "maxColumnsToMerge": null,
                "type": "index_parallel",
                "forceGuaranteedRollup": false
            },
            "granularitySpec": {
                "segmentGranularity": "DAY",
                "queryGranularity": null,
                "rollup": null
            },
            "dimensionsSpec": null,
            "metricsSpec": null,
            "transformSpec": null,
            "ioConfig": null,
            "taskContext": null
        }
    ]
}
```
</details>

### 获取数据源的自动压缩配置 {#get-automatic-compaction-configuration-for-a-datasource}

获取数据源的自动压缩配置。

#### URL {#url-11}

`GET` `/druid/indexer/v1/compaction/config/datasources/{dataSource}`

#### 响应 {#responses-11}

<Tabs :tabs='[{"label":"200 成功","value":"15"},{"label":"404 未找到","value":"16"}]'>

<TabItem value="15">


*成功获取数据源的配置*

</TabItem>
<TabItem value="16">


*数据源无效或数据源未启用自动压缩*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-11}

以下示例获取数据源 `wikipedia_hour` 的自动压缩配置。

<Tabs :tabs='[{"label":"cURL","value":"17"},{"label":"HTTP","value":"18"}]'>

<TabItem value="17">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/compaction/config/datasources/wikipedia_hour"
```

</TabItem>
<TabItem value="18">


```HTTP
GET /druid/indexer/v1/compaction/config/datasources/wikipedia_hour HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-11}

<details>
  <summary>查看响应</summary>

```json
{
    "dataSource": "wikipedia_hour",
    "taskPriority": 25,
    "inputSegmentSizeBytes": 100000000000000,
    "maxRowsPerSegment": null,
    "skipOffsetFromLatest": "PT0S",
    "tuningConfig": {
        "maxRowsInMemory": null,
        "appendableIndexSpec": null,
        "maxBytesInMemory": null,
        "maxTotalRows": null,
        "splitHintSpec": null,
        "partitionsSpec": {
            "type": "dynamic",
            "maxRowsPerSegment": 5000000,
            "maxTotalRows": null
        },
        "indexSpec": null,
        "indexSpecForIntermediatePersists": null,
        "maxPendingPersists": null,
        "pushTimeout": null,
        "segmentWriteOutMediumFactory": null,
        "maxNumConcurrentSubTasks": null,
        "maxRetry": null,
        "taskStatusCheckPeriodMs": null,
        "chatHandlerTimeout": null,
        "chatHandlerNumRetries": null,
        "maxNumSegmentsToMerge": null,
        "totalNumMergeTasks": null,
        "maxColumnsToMerge": null,
        "type": "index_parallel",
        "forceGuaranteedRollup": false
    },
    "granularitySpec": {
        "segmentGranularity": "DAY",
        "queryGranularity": null,
        "rollup": null
    },
    "dimensionsSpec": null,
    "metricsSpec": null,
    "transformSpec": null,
    "ioConfig": null,
    "taskContext": null
}
```
</details>

### 为数据源创建或更新自动压缩配置 {#create-or-update-automatic-compaction-configuration-for-a-datasource}

为数据源创建或更新自动压缩配置。请以 JSON 对象的形式在请求体中传入自动压缩配置。

自动压缩配置只需要 `dataSource` 属性。如果未指定其他属性，Druid 会使用默认值填充。配置详情请参见[自动压缩动态配置](../configuration/index.md#automatic-compaction-dynamic-configuration)。

注意，即使数据源名称不存在，此端点也会返回 HTTP `200 OK` 状态码。

#### URL {#url-12}

`POST` `/druid/indexer/v1/compaction/config/datasources/wikipedia_hour`

#### 响应 {#responses-12}

<Tabs :tabs='[{"label":"200 成功","value":"1"}]'>

<TabItem value="1">


*成功提交自动压缩配置*

</TabItem>
</Tabs>

---
#### 示例请求 {#sample-request-12}

以下示例为数据源 `wikipedia_hour` 创建自动压缩配置，该数据源以 `HOUR` 段粒度摄取。此自动压缩配置会对 `wikipedia_hour` 执行压缩，生成表示一天数据间隔的压缩段。

在此示例中：

* `wikipedia_hour` 是一个段粒度为 `HOUR` 的数据源。
* `skipOffsetFromLatest` 设置为 `PT0S`，表示不跳过任何数据。
* `partitionsSpec` 设置为默认值 `dynamic`，允许 Druid 动态确定最佳的分区策略。
* `type` 设置为 `index_parallel`，表示使用并行摄取。
* `segmentGranularity` 设置为 `DAY`，表示每个压缩段包含一天的数据。

<Tabs :tabs='[{"label":"cURL","value":"2"},{"label":"HTTP","value":"3"}]'>

<TabItem value="2">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/compaction/config/datasources/wikipedia_hour"\
--header 'Content-Type: application/json' \
--data '{
    "dataSource": "wikipedia_hour",
    "skipOffsetFromLatest": "PT0S",
    "tuningConfig": {
        "partitionsSpec": {
            "type": "dynamic"
        },
        "type": "index_parallel"
    },
    "granularitySpec": {
        "segmentGranularity": "DAY"
    }
}'
```

</TabItem>
<TabItem value="3">


```HTTP
POST /druid/indexer/v1/compaction/config/datasources/wikipedia_hour HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
Content-Length: 281

{
    "dataSource": "wikipedia_hour",
    "skipOffsetFromLatest": "PT0S",
    "tuningConfig": {
        "partitionsSpec": {
            "type": "dynamic"
        },
        "type": "index_parallel"
    },
    "granularitySpec": {
        "segmentGranularity": "DAY"
    }
}
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-12}

成功的请求会返回 HTTP `200 OK` 状态码和空的响应体。


### 删除数据源的自动压缩配置 {#delete-automatic-compaction-configuration-for-a-datasource}

删除数据源的自动压缩配置。这会将数据源的压缩状态更新为“未启用”。

#### URL {#url-13}

`DELETE` `/druid/indexer/v1/compaction/config/datasources/{dataSource}`

#### 响应 {#responses-13}

<Tabs :tabs='[{"label":"200 成功","value":"4"},{"label":"404 未找到","value":"5"}]'>

<TabItem value="4">


*成功删除自动压缩配置*

</TabItem>
<TabItem value="5">


*数据源没有自动压缩或数据源名称无效*

</TabItem>
</Tabs>

---


#### 示例请求 {#sample-request-13}

<Tabs :tabs='[{"label":"cURL","value":"6"},{"label":"HTTP","value":"7"}]'>

<TabItem value="6">


```shell
curl --request DELETE "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/compaction/config/datasources/wikipedia_hour"
```

</TabItem>
<TabItem value="7">


```HTTP
DELETE /druid/indexer/v1/compaction/config/wikipedia_hour HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-13}

成功的请求会返回 HTTP `200 OK` 状态码和空的响应体。

### 获取所有数据源的压缩状态 {#get-compaction-status-for-all-datasources}

获取一个 `latestStatus` 对象数组，其中包含你有读取权限的所有数据源在最近一次自动压缩运行中的状态和统计信息。
响应负载的格式与[压缩状态响应](#compaction-status-response)相同。

#### URL {#url-14}

`GET` `/druid/indexer/v1/compaction/status/datasources`

#### 响应 {#responses-14}

<Tabs :tabs='[{"label":"200 成功","value":"27"}]'>

<TabItem value="27">


*成功获取 `latestStatus` 对象*

</TabItem>
</Tabs>

---
#### 示例请求 {#sample-request-14}

<Tabs :tabs='[{"label":"cURL","value":"28"},{"label":"HTTP","value":"29"}]'>

<TabItem value="28">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/compaction/status/datasources"
```

</TabItem>
<TabItem value="29">


```HTTP
GET /druid/indexer/v1/compaction/status/datasources HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-14}

<details>
  <summary>查看响应</summary>

```json
{
    "latestStatus": [
        {
            "dataSource": "wikipedia_api",
            "scheduleStatus": "RUNNING",
            "bytesAwaitingCompaction": 0,
            "bytesCompacted": 0,
            "bytesSkipped": 64133616,
            "segmentCountAwaitingCompaction": 0,
            "segmentCountCompacted": 0,
            "segmentCountSkipped": 8,
            "intervalCountAwaitingCompaction": 0,
            "intervalCountCompacted": 0,
            "intervalCountSkipped": 1
        },
        {
            "dataSource": "wikipedia_hour",
            "scheduleStatus": "RUNNING",
            "bytesAwaitingCompaction": 0,
            "bytesCompacted": 5998634,
            "bytesSkipped": 0,
            "segmentCountAwaitingCompaction": 0,
            "segmentCountCompacted": 1,
            "segmentCountSkipped": 0,
            "intervalCountAwaitingCompaction": 0,
            "intervalCountCompacted": 1,
            "intervalCountSkipped": 0
        }
    ]
}
```
</details>

### 获取单个数据源的压缩状态 {#get-compaction-status-for-a-single-datasource}

获取数据源在最近一次自动压缩运行中的最新状态。响应负载的格式与[压缩状态响应](#compaction-status-response)相同，包含零个或一个条目。

#### URL {#url-15}

`GET` `/druid/indexer/v1/compaction/status/datasources/{dataSource}`

#### 响应 {#responses-15}

<Tabs :tabs='[{"label":"200 成功","value":"27"}]'>

<TabItem value="27">


*成功获取 `latestStatus` 对象*

</TabItem>
</Tabs>

---
#### 示例请求 {#sample-request-15}

<Tabs :tabs='[{"label":"cURL","value":"28"},{"label":"HTTP","value":"29"}]'>

<TabItem value="28">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/compaction/status/datasources/wikipedia_hour"
```

</TabItem>
<TabItem value="29">


```HTTP
GET /druid/indexer/v1/compaction/status/datasources/wikipedia_hour HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-15}

<details>
  <summary>查看响应</summary>

```json
{
    "latestStatus": [
        {
            "dataSource": "wikipedia_hour",
            "scheduleStatus": "RUNNING",
            "bytesAwaitingCompaction": 0,
            "bytesCompacted": 5998634,
            "bytesSkipped": 0,
            "segmentCountAwaitingCompaction": 0,
            "segmentCountCompacted": 1,
            "segmentCountSkipped": 0,
            "intervalCountAwaitingCompaction": 0,
            "intervalCountCompacted": 1,
            "intervalCountSkipped": 0
        }
    ]
}
```
</details>
