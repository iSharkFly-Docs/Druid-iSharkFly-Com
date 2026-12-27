---
title: "Supervisor API"
sidebar_label: "Supervisors"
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

# Supervisor API

本文介绍用于管理和监控 Apache&circledR; Druid 中 supervisor 的 API 端点。
本文使用 Apache Kafka&circledR; 术语 offset 表示分区中记录的标识符。如果使用 Amazon Kinesis，对应的术语是序列号（sequence number）。

本文中，`http://ROUTER_IP:ROUTER_PORT` 是 Router 服务地址和端口的占位符，请替换为你的部署信息。例如，快速入门部署可使用 `http://localhost:8888`。

## Supervisor 信息 {#supervisor-information}

下表列出了 supervisor 对象的属性：

|属性|类型|描述|
|---|---|---|
|`id`|String|唯一标识符。|
|`state`|String|supervisor 的通用状态。可用状态：`UNHEALTHY_SUPERVISOR`、`UNHEALTHY_TASKS`、`PENDING`、`RUNNING`、`SUSPENDED`、`STOPPING`。更多信息请参见 [supervisor 参考](../ingestion/supervisor.md#status-report)。|
|`detailedState`|String|supervisor 的详细状态。该属性包含更具描述性的、与具体实现相关的状态，相比 `state` 属性能更清楚地反映 supervisor 的运行情况。supervisor 专用的状态请参见 [Apache Kafka 摄取](../ingestion/kafka-ingestion.md) 和 [Amazon Kinesis 摄取](../ingestion/kinesis-ingestion.md)。|
|`healthy`|Boolean|supervisor 的健康指示器。|
|`spec`|Object|supervisor 配置的容器对象。|
|`suspended`|Boolean|表示 supervisor 是否处于暂停状态。|

### 获取活跃 supervisor ID 数组 {#get-an-array-of-active-supervisor-ids}

返回一个字符串数组，表示活跃 supervisor 的名称。如果没有活跃的 supervisor，则返回空数组。

#### URL {#url}

`GET` `/druid/indexer/v1/supervisor`

#### 响应 {#responses}

<Tabs :tabs='[{"label":"200 成功","value":"1"}]'>

<TabItem value="1">


*成功获取活跃 supervisor ID 数组*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request}

<Tabs :tabs='[{"label":"cURL","value":"2"},{"label":"HTTP","value":"3"}]'>

<TabItem value="2">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor"
```

</TabItem>
<TabItem value="3">


```HTTP
GET /druid/indexer/v1/supervisor HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response}

<details>
  <summary>查看响应</summary>

  ```json
  [
    "wikipedia_stream",
    "social_media"
  ]
  ```
</details>

### 获取活跃 supervisor 对象数组 {#get-an-array-of-active-supervisor-objects}

获取活跃 supervisor 对象数组。如果没有活跃的 supervisor，则返回空数组。有关 supervisor 对象属性的说明，请参见前面的[表格](#supervisor-information)。

对于流式 supervisor，每个返回的 supervisor 规范中顶层的 `dataSchema`、`ioConfig` 和 `tuningConfig` 属性已被弃用，它们是 `spec.dataSchema`、`spec.ioConfig` 和 `spec.tuningConfig` 的重复项。
这些顶层属性将在未来版本中移除。请改用 `spec.dataSchema`、`spec.ioConfig` 和 `spec.tuningConfig`。

#### URL {#url-1}

`GET` `/druid/indexer/v1/supervisor?full`

#### 响应 {#responses-1}

<Tabs :tabs='[{"label":"200 成功","value":"4"}]'>

<TabItem value="4">


*成功获取 supervisor 对象*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-1}

<Tabs :tabs='[{"label":"cURL","value":"5"},{"label":"HTTP","value":"6"}]'>

<TabItem value="5">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor?full=null"
```

</TabItem>
<TabItem value="6">


```HTTP
GET /druid/indexer/v1/supervisor?full=null HTTP/1.1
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
        "id": "wikipedia_stream",
        "state": "RUNNING",
        "detailedState": "CONNECTING_TO_STREAM",
        "healthy": true,
        "spec": {
            "type": "kafka",
            "spec": {
                "dataSchema": {
                    "dataSource": "wikipedia_stream",
                    "timestampSpec": {
                        "column": "__time",
                        "format": "iso",
                        "missingValue": null
                    },
                    "dimensionsSpec": {
                        "dimensions": [
                            {
                                "type": "string",
                                "name": "username",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": true
                            },
                            {
                                "type": "string",
                                "name": "post_title",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": true
                            },
                            {
                                "type": "long",
                                "name": "views",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": false
                            },
                            {
                                "type": "long",
                                "name": "upvotes",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": false
                            },
                            {
                                "type": "long",
                                "name": "comments",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": false
                            },
                            {
                                "type": "string",
                                "name": "edited",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": true
                            }
                        ],
                        "dimensionExclusions": [
                            "__time"
                        ],
                        "includeAllDimensions": false,
                        "useSchemaDiscovery": false
                    },
                    "metricsSpec": [],
                    "granularitySpec": {
                        "type": "uniform",
                        "segmentGranularity": "HOUR",
                        "queryGranularity": {
                            "type": "none"
                        },
                        "rollup": false,
                        "intervals": []
                    },
                    "transformSpec": {
                        "filter": null,
                        "transforms": []
                    }
                },
                "ioConfig": {
                    "topic": "social_media",
                    "inputFormat": {
                        "type": "json"
                    },
                    "replicas": 1,
                    "taskCount": 1,
                    "taskDuration": "PT3600S",
                    "consumerProperties": {
                        "bootstrap.servers": "localhost:9042"
                    },
                    "autoScalerConfig": null,
                    "pollTimeout": 100,
                    "startDelay": "PT5S",
                    "period": "PT30S",
                    "useEarliestOffset": true,
                    "completionTimeout": "PT1800S",
                    "lateMessageRejectionPeriod": null,
                    "earlyMessageRejectionPeriod": null,
                    "lateMessageRejectionStartDateTime": null,
                    "configOverrides": null,
                    "idleConfig": null,
                    "stream": "social_media",
                    "useEarliestSequenceNumber": true
                },
                "tuningConfig": {
                    "type": "kafka",
                    "appendableIndexSpec": {
                        "type": "onheap",
                        "preserveExistingMetrics": false
                    },
                    "maxRowsInMemory": 150000,
                    "maxBytesInMemory": 0,
                    "skipBytesInMemoryOverheadCheck": false,
                    "maxRowsPerSegment": 5000000,
                    "maxTotalRows": null,
                    "intermediatePersistPeriod": "PT10M",
                    "maxPendingPersists": 0,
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
                    "reportParseExceptions": false,
                    "handoffConditionTimeout": 0,
                    "resetOffsetAutomatically": false,
                    "segmentWriteOutMediumFactory": null,
                    "workerThreads": null,
                    "chatRetries": 8,
                    "httpTimeout": "PT10S",
                    "shutdownTimeout": "PT80S",
                    "offsetFetchPeriod": "PT30S",
                    "intermediateHandoffPeriod": "P2147483647D",
                    "logParseExceptions": false,
                    "maxParseExceptions": 2147483647,
                    "maxSavedParseExceptions": 0,
                    "skipSequenceNumberAvailabilityCheck": false,
                    "repartitionTransitionDuration": "PT120S"
                }
            },
            "dataSchema": {
                "dataSource": "wikipedia_stream",
                "timestampSpec": {
                    "column": "__time",
                    "format": "iso",
                    "missingValue": null
                },
                "dimensionsSpec": {
                    "dimensions": [
                        {
                            "type": "string",
                            "name": "username",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": true
                        },
                        {
                            "type": "string",
                            "name": "post_title",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": true
                        },
                        {
                            "type": "long",
                            "name": "views",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": false
                        },
                        {
                            "type": "long",
                            "name": "upvotes",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": false
                        },
                        {
                            "type": "long",
                            "name": "comments",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": false
                        },
                        {
                            "type": "string",
                            "name": "edited",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": true
                        }
                    ],
                    "dimensionExclusions": [
                        "__time"
                    ],
                    "includeAllDimensions": false,
                    "useSchemaDiscovery": false
                },
                "metricsSpec": [],
                "granularitySpec": {
                    "type": "uniform",
                    "segmentGranularity": "HOUR",
                    "queryGranularity": {
                        "type": "none"
                    },
                    "rollup": false,
                    "intervals": []
                },
                "transformSpec": {
                    "filter": null,
                    "transforms": []
                }
            },
            "tuningConfig": {
                "type": "kafka",
                "appendableIndexSpec": {
                    "type": "onheap",
                    "preserveExistingMetrics": false
                },
                "maxRowsInMemory": 150000,
                "maxBytesInMemory": 0,
                "skipBytesInMemoryOverheadCheck": false,
                "maxRowsPerSegment": 5000000,
                "maxTotalRows": null,
                "intermediatePersistPeriod": "PT10M",
                "maxPendingPersists": 0,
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
                "reportParseExceptions": false,
                "handoffConditionTimeout": 0,
                "resetOffsetAutomatically": false,
                "segmentWriteOutMediumFactory": null,
                "workerThreads": null,
                "chatRetries": 8,
                "httpTimeout": "PT10S",
                "shutdownTimeout": "PT80S",
                "offsetFetchPeriod": "PT30S",
                "intermediateHandoffPeriod": "P2147483647D",
                "logParseExceptions": false,
                "maxParseExceptions": 2147483647,
                "maxSavedParseExceptions": 0,
                "skipSequenceNumberAvailabilityCheck": false,
                "repartitionTransitionDuration": "PT120S"
            },
            "ioConfig": {
                "topic": "social_media",
                "inputFormat": {
                    "type": "json"
                },
                "replicas": 1,
                "taskCount": 1,
                "taskDuration": "PT3600S",
                "consumerProperties": {
                    "bootstrap.servers": "localhost:9042"
                },
                "autoScalerConfig": null,
                "pollTimeout": 100,
                "startDelay": "PT5S",
                "period": "PT30S",
                "useEarliestOffset": true,
                "completionTimeout": "PT1800S",
                "lateMessageRejectionPeriod": null,
                "earlyMessageRejectionPeriod": null,
                "lateMessageRejectionStartDateTime": null,
                "configOverrides": null,
                "idleConfig": null,
                "stream": "social_media",
                "useEarliestSequenceNumber": true
            },
            "context": null,
            "suspended": false
        },
        "suspended": false
    },
    {
        "id": "social_media",
        "state": "RUNNING",
        "detailedState": "RUNNING",
        "healthy": true,
        "spec": {
            "type": "kafka",
            "spec": {
                "dataSchema": {
                    "dataSource": "social_media",
                    "timestampSpec": {
                        "column": "__time",
                        "format": "iso",
                        "missingValue": null
                    },
                    "dimensionsSpec": {
                        "dimensions": [
                            {
                                "type": "string",
                                "name": "username",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": true
                            },
                            {
                                "type": "string",
                                "name": "post_title",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": true
                            },
                            {
                                "type": "long",
                                "name": "views",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": false
                            },
                            {
                                "type": "long",
                                "name": "upvotes",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": false
                            },
                            {
                                "type": "long",
                                "name": "comments",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": false
                            },
                            {
                                "type": "string",
                                "name": "edited",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": true
                            }
                        ],
                        "dimensionExclusions": [
                            "__time"
                        ],
                        "includeAllDimensions": false,
                        "useSchemaDiscovery": false
                    },
                    "metricsSpec": [],
                    "granularitySpec": {
                        "type": "uniform",
                        "segmentGranularity": "HOUR",
                        "queryGranularity": {
                            "type": "none"
                        },
                        "rollup": false,
                        "intervals": []
                    },
                    "transformSpec": {
                        "filter": null,
                        "transforms": []
                    }
                },
                "ioConfig": {
                    "topic": "social_media",
                    "inputFormat": {
                        "type": "json"
                    },
                    "replicas": 1,
                    "taskCount": 1,
                    "taskDuration": "PT3600S",
                    "consumerProperties": {
                        "bootstrap.servers": "localhost:9094"
                    },
                    "autoScalerConfig": null,
                    "pollTimeout": 100,
                    "startDelay": "PT5S",
                    "period": "PT30S",
                    "useEarliestOffset": true,
                    "completionTimeout": "PT1800S",
                    "lateMessageRejectionPeriod": null,
                    "earlyMessageRejectionPeriod": null,
                    "lateMessageRejectionStartDateTime": null,
                    "configOverrides": null,
                    "idleConfig": null,
                    "stream": "social_media",
                    "useEarliestSequenceNumber": true
                },
                "tuningConfig": {
                    "type": "kafka",
                    "appendableIndexSpec": {
                        "type": "onheap",
                        "preserveExistingMetrics": false
                    },
                    "maxRowsInMemory": 150000,
                    "maxBytesInMemory": 0,
                    "skipBytesInMemoryOverheadCheck": false,
                    "maxRowsPerSegment": 5000000,
                    "maxTotalRows": null,
                    "intermediatePersistPeriod": "PT10M",
                    "maxPendingPersists": 0,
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
                    "reportParseExceptions": false,
                    "handoffConditionTimeout": 0,
                    "resetOffsetAutomatically": false,
                    "segmentWriteOutMediumFactory": null,
                    "workerThreads": null,
                    "chatRetries": 8,
                    "httpTimeout": "PT10S",
                    "shutdownTimeout": "PT80S",
                    "offsetFetchPeriod": "PT30S",
                    "intermediateHandoffPeriod": "P2147483647D",
                    "logParseExceptions": false,
                    "maxParseExceptions": 2147483647,
                    "maxSavedParseExceptions": 0,
                    "skipSequenceNumberAvailabilityCheck": false,
                    "repartitionTransitionDuration": "PT120S"
                }
            },
            "dataSchema": {
                "dataSource": "social_media",
                "timestampSpec": {
                    "column": "__time",
                    "format": "iso",
                    "missingValue": null
                },
                "dimensionsSpec": {
                    "dimensions": [
                        {
                            "type": "string",
                            "name": "username",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": true
                        },
                        {
                            "type": "string",
                            "name": "post_title",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": true
                        },
                        {
                            "type": "long",
                            "name": "views",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": false
                        },
                        {
                            "type": "long",
                            "name": "upvotes",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": false
                        },
                        {
                            "type": "long",
                            "name": "comments",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": false
                        },
                        {
                            "type": "string",
                            "name": "edited",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": true
                        }
                    ],
                    "dimensionExclusions": [
                        "__time"
                    ],
                    "includeAllDimensions": false,
                    "useSchemaDiscovery": false
                },
                "metricsSpec": [],
                "granularitySpec": {
                    "type": "uniform",
                    "segmentGranularity": "HOUR",
                    "queryGranularity": {
                        "type": "none"
                    },
                    "rollup": false,
                    "intervals": []
                },
                "transformSpec": {
                    "filter": null,
                    "transforms": []
                }
            },
            "tuningConfig": {
                "type": "kafka",
                "appendableIndexSpec": {
                    "type": "onheap",
                    "preserveExistingMetrics": false
                },
                "maxRowsInMemory": 150000,
                "maxBytesInMemory": 0,
                "skipBytesInMemoryOverheadCheck": false,
                "maxRowsPerSegment": 5000000,
                "maxTotalRows": null,
                "intermediatePersistPeriod": "PT10M",
                "maxPendingPersists": 0,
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
                "reportParseExceptions": false,
                "handoffConditionTimeout": 0,
                "resetOffsetAutomatically": false,
                "segmentWriteOutMediumFactory": null,
                "workerThreads": null,
                "chatRetries": 8,
                "httpTimeout": "PT10S",
                "shutdownTimeout": "PT80S",
                "offsetFetchPeriod": "PT30S",
                "intermediateHandoffPeriod": "P2147483647D",
                "logParseExceptions": false,
                "maxParseExceptions": 2147483647,
                "maxSavedParseExceptions": 0,
                "skipSequenceNumberAvailabilityCheck": false,
                "repartitionTransitionDuration": "PT120S"
            },
            "ioConfig": {
                "topic": "social_media",
                "inputFormat": {
                    "type": "json"
                },
                "replicas": 1,
                "taskCount": 1,
                "taskDuration": "PT3600S",
                "consumerProperties": {
                    "bootstrap.servers": "localhost:9094"
                },
                "autoScalerConfig": null,
                "pollTimeout": 100,
                "startDelay": "PT5S",
                "period": "PT30S",
                "useEarliestOffset": true,
                "completionTimeout": "PT1800S",
                "lateMessageRejectionPeriod": null,
                "earlyMessageRejectionPeriod": null,
                "lateMessageRejectionStartDateTime": null,
                "configOverrides": null,
                "idleConfig": null,
                "stream": "social_media",
                "useEarliestSequenceNumber": true
            },
            "context": null,
            "suspended": false
        },
        "suspended": false
    }
  ]
  ```
</details>

### 获取 supervisor 状态数组 {#get-an-array-of-supervisor-states}

获取表示活跃 supervisor 及其当前状态的对象数组。如果没有活跃的 supervisor，则返回空数组。有关 supervisor 对象属性的说明，请参见前面的[表格](#supervisor-information)。

#### URL {#url-2}

`GET` `/druid/indexer/v1/supervisor?state=true`

#### 响应 {#responses-2}

<Tabs :tabs='[{"label":"200 成功","value":"7"}]'>

<TabItem value="7">


*成功获取 supervisor 状态对象*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-2}

<Tabs :tabs='[{"label":"cURL","value":"8"},{"label":"HTTP","value":"9"}]'>

<TabItem value="8">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor?state=true"
```

</TabItem>
<TabItem value="9">


```HTTP
GET /druid/indexer/v1/supervisor?state=true HTTP/1.1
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
        "id": "wikipedia_stream",
        "state": "UNHEALTHY_SUPERVISOR",
        "detailedState": "UNABLE_TO_CONNECT_TO_STREAM",
        "healthy": false,
        "suspended": false
    },
    {
        "id": "social_media",
        "state": "RUNNING",
        "detailedState": "RUNNING",
        "healthy": true,
        "suspended": false
    }
  ]
  ```

</details>

### 获取 supervisor 规范 {#get-supervisor-specification}

获取单个 supervisor 的规范。返回的规范包括 `dataSchema`、`ioConfig` 和 `tuningConfig` 对象。

对于流式 supervisor，顶层的 `dataSchema`、`ioConfig` 和 `tuningConfig` 属性已被弃用，它们是 `spec.dataSchema`、`spec.ioConfig` 和 `spec.tuningConfig` 的重复项。
这些顶层属性将在未来版本中移除。请改用 `spec.dataSchema`、`spec.ioConfig` 和 `spec.tuningConfig`。

#### URL {#url-3}

`GET` `/druid/indexer/v1/supervisor/{supervisorId}`

#### 响应 {#responses-3}

<Tabs :tabs='[{"label":"200 成功","value":"10"},{"label":"404 未找到","value":"11"}]'>

<TabItem value="10">


*成功获取 supervisor 规范*

</TabItem>
<TabItem value="11">


*supervisor ID 无效*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-3}

以下示例演示如何获取名为 `wikipedia_stream` 的 supervisor 的规范。

<Tabs :tabs='[{"label":"cURL","value":"12"},{"label":"HTTP","value":"13"}]'>

<TabItem value="12">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor/wikipedia_stream"
```

</TabItem>
<TabItem value="13">


```HTTP
GET /druid/indexer/v1/supervisor/wikipedia_stream HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>


#### 示例响应 {#sample-response-3}

<details>
  <summary>查看响应</summary>

  ```json
{
    "type": "kafka",
    "spec": {
        "dataSchema": {
            "dataSource": "social_media",
            "timestampSpec": {
                "column": "__time",
                "format": "iso",
                "missingValue": null
            },
            "dimensionsSpec": {
                "dimensions": [
                    {
                        "type": "string",
                        "name": "username",
                        "multiValueHandling": "SORTED_ARRAY",
                        "createBitmapIndex": true
                    },
                    {
                        "type": "string",
                        "name": "post_title",
                        "multiValueHandling": "SORTED_ARRAY",
                        "createBitmapIndex": true
                    },
                    {
                        "type": "long",
                        "name": "views",
                        "multiValueHandling": "SORTED_ARRAY",
                        "createBitmapIndex": false
                    },
                    {
                        "type": "long",
                        "name": "upvotes",
                        "multiValueHandling": "SORTED_ARRAY",
                        "createBitmapIndex": false
                    },
                    {
                        "type": "long",
                        "name": "comments",
                        "multiValueHandling": "SORTED_ARRAY",
                        "createBitmapIndex": false
                    },
                    {
                        "type": "string",
                        "name": "edited",
                        "multiValueHandling": "SORTED_ARRAY",
                        "createBitmapIndex": true
                    }
                ],
                "dimensionExclusions": [
                    "__time"
                ],
                "includeAllDimensions": false,
                "useSchemaDiscovery": false
            },
            "metricsSpec": [],
            "granularitySpec": {
                "type": "uniform",
                "segmentGranularity": "HOUR",
                "queryGranularity": {
                    "type": "none"
                },
                "rollup": false,
                "intervals": []
            },
            "transformSpec": {
                "filter": null,
                "transforms": []
            }
        },
        "ioConfig": {
            "topic": "social_media",
            "inputFormat": {
                "type": "json"
            },
            "replicas": 1,
            "taskCount": 1,
            "taskDuration": "PT3600S",
            "consumerProperties": {
                "bootstrap.servers": "localhost:9094"
            },
            "autoScalerConfig": null,
            "pollTimeout": 100,
            "startDelay": "PT5S",
            "period": "PT30S",
            "useEarliestOffset": true,
            "completionTimeout": "PT1800S",
            "lateMessageRejectionPeriod": null,
            "earlyMessageRejectionPeriod": null,
            "lateMessageRejectionStartDateTime": null,
            "configOverrides": null,
            "idleConfig": null,
            "stream": "social_media",
            "useEarliestSequenceNumber": true
        },
        "tuningConfig": {
            "type": "kafka",
            "appendableIndexSpec": {
                "type": "onheap",
                "preserveExistingMetrics": false
            },
            "maxRowsInMemory": 150000,
            "maxBytesInMemory": 0,
            "skipBytesInMemoryOverheadCheck": false,
            "maxRowsPerSegment": 5000000,
            "maxTotalRows": null,
            "intermediatePersistPeriod": "PT10M",
            "maxPendingPersists": 0,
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
            "reportParseExceptions": false,
            "handoffConditionTimeout": 0,
            "resetOffsetAutomatically": false,
            "segmentWriteOutMediumFactory": null,
            "workerThreads": null,
            "chatRetries": 8,
            "httpTimeout": "PT10S",
            "shutdownTimeout": "PT80S",
            "offsetFetchPeriod": "PT30S",
            "intermediateHandoffPeriod": "P2147483647D",
            "logParseExceptions": false,
            "maxParseExceptions": 2147483647,
            "maxSavedParseExceptions": 0,
            "skipSequenceNumberAvailabilityCheck": false,
            "repartitionTransitionDuration": "PT120S"
        }
    },
    "dataSchema": {
        "dataSource": "social_media",
        "timestampSpec": {
            "column": "__time",
            "format": "iso",
            "missingValue": null
        },
        "dimensionsSpec": {
            "dimensions": [
                {
                    "type": "string",
                    "name": "username",
                    "multiValueHandling": "SORTED_ARRAY",
                    "createBitmapIndex": true
                },
                {
                    "type": "string",
                    "name": "post_title",
                    "multiValueHandling": "SORTED_ARRAY",
                    "createBitmapIndex": true
                },
                {
                    "type": "long",
                    "name": "views",
                    "multiValueHandling": "SORTED_ARRAY",
                    "createBitmapIndex": false
                },
                {
                    "type": "long",
                    "name": "upvotes",
                    "multiValueHandling": "SORTED_ARRAY",
                    "createBitmapIndex": false
                },
                {
                    "type": "long",
                    "name": "comments",
                    "multiValueHandling": "SORTED_ARRAY",
                    "createBitmapIndex": false
                },
                {
                    "type": "string",
                    "name": "edited",
                    "multiValueHandling": "SORTED_ARRAY",
                    "createBitmapIndex": true
                }
            ],
            "dimensionExclusions": [
                "__time"
            ],
            "includeAllDimensions": false,
            "useSchemaDiscovery": false
        },
        "metricsSpec": [],
        "granularitySpec": {
            "type": "uniform",
            "segmentGranularity": "HOUR",
            "queryGranularity": {
                "type": "none"
            },
            "rollup": false,
            "intervals": []
        },
        "transformSpec": {
            "filter": null,
            "transforms": []
        }
    },
    "tuningConfig": {
        "type": "kafka",
        "appendableIndexSpec": {
            "type": "onheap",
            "preserveExistingMetrics": false
        },
        "maxRowsInMemory": 150000,
        "maxBytesInMemory": 0,
        "skipBytesInMemoryOverheadCheck": false,
        "maxRowsPerSegment": 5000000,
        "maxTotalRows": null,
        "intermediatePersistPeriod": "PT10M",
        "maxPendingPersists": 0,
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
        "reportParseExceptions": false,
        "handoffConditionTimeout": 0,
        "resetOffsetAutomatically": false,
        "segmentWriteOutMediumFactory": null,
        "workerThreads": null,
        "chatRetries": 8,
        "httpTimeout": "PT10S",
        "shutdownTimeout": "PT80S",
        "offsetFetchPeriod": "PT30S",
        "intermediateHandoffPeriod": "P2147483647D",
        "logParseExceptions": false,
        "maxParseExceptions": 2147483647,
        "maxSavedParseExceptions": 0,
        "skipSequenceNumberAvailabilityCheck": false,
        "repartitionTransitionDuration": "PT120S"
    },
    "ioConfig": {
        "topic": "social_media",
        "inputFormat": {
            "type": "json"
        },
        "replicas": 1,
        "taskCount": 1,
        "taskDuration": "PT3600S",
        "consumerProperties": {
            "bootstrap.servers": "localhost:9094"
        },
        "autoScalerConfig": null,
        "pollTimeout": 100,
        "startDelay": "PT5S",
        "period": "PT30S",
        "useEarliestOffset": true,
        "completionTimeout": "PT1800S",
        "lateMessageRejectionPeriod": null,
        "earlyMessageRejectionPeriod": null,
        "lateMessageRejectionStartDateTime": null,
        "configOverrides": null,
        "idleConfig": null,
        "stream": "social_media",
        "useEarliestSequenceNumber": true
    },
    "context": null,
    "suspended": false
}
  ```
</details>

### 获取 supervisor 状态 {#get-supervisor-status}

获取单个 supervisor 的当前状态报告。报告包含 supervisor 任务的状态以及最近抛出的异常数组。

有关状态报告的更多信息，请参见 [supervisor 参考](../ingestion/supervisor.md#status-report)。

#### URL {#url-4}

`GET` `/druid/indexer/v1/supervisor/{supervisorId}/status`

#### 响应 {#responses-4}

<Tabs :tabs='[{"label":"200 成功","value":"14"},{"label":"404 未找到","value":"15"}]'>

<TabItem value="14">


*成功获取 supervisor 状态*

</TabItem>
<TabItem value="15">


*supervisor ID 无效*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-4}

以下示例演示如何获取名为 `social_media` 的 supervisor 的状态。

<Tabs :tabs='[{"label":"cURL","value":"16"},{"label":"HTTP","value":"17"}]'>

<TabItem value="16">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor/social_media/status"
```

</TabItem>
<TabItem value="17">


```HTTP
GET /druid/indexer/v1/supervisor/social_media/status HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-4}

<details>
  <summary>查看响应</summary>

  ```json
  {
      "id": "social_media",
      "generationTime": "2023-07-05T23:24:43.934Z",
      "payload": {
          "dataSource": "social_media",
          "stream": "social_media",
          "partitions": 1,
          "replicas": 1,
          "durationSeconds": 3600,
          "activeTasks": [
              {
                  "id": "index_kafka_social_media_ab72ae4127c591c_flcbhdlh",
                  "startingOffsets": {
                      "0": 3176381
                  },
                  "startTime": "2023-07-05T23:21:39.321Z",
                  "remainingSeconds": 3415,
                  "type": "ACTIVE",
                  "currentOffsets": {
                      "0": 3296632
                  },
                  "lag": {
                      "0": 3
                  }
              }
          ],
          "publishingTasks": [],
          "latestOffsets": {
              "0": 3296635
          },
          "minimumLag": {
              "0": 3
          },
          "aggregateLag": 3,
          "offsetsLastUpdated": "2023-07-05T23:24:30.212Z",
          "suspended": false,
          "healthy": true,
          "state": "RUNNING",
          "detailedState": "RUNNING",
          "recentErrors": []
      }
  }
  ```
</details>

### 获取 supervisor 健康状况 {#get-supervisor-health}

获取单个 supervisor 的当前健康报告。supervisor 的健康状况由其 `state`（由 `/status` 端点返回）以及 Overlord 的 `druid.supervisor.*` 配置阈值共同决定。

#### URL {#url-5}

`GET` `/druid/indexer/v1/supervisor/{supervisorId}/health`

#### 响应 {#responses-5}

<Tabs :tabs='[{"label":"200 成功","value":"18"},{"label":"404 未找到","value":"19"},{"label":"503 服务不可用","value":"20"}]'>

<TabItem value="18">

*supervisor 健康*

</TabItem>

<TabItem value="19">

*supervisor ID 无效*

</TabItem>

<TabItem value="20">

*supervisor 不健康*

</TabItem>

</Tabs>

---

#### 示例请求 {#sample-request-5}

以下示例演示如何获取名为 `social_media` 的 supervisor 的健康报告。

<Tabs :tabs='[{"label":"cURL","value":"21"},{"label":"HTTP","value":"22"}]'>

<TabItem value="21">

```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor/social_media/health"
```
</TabItem>

<TabItem value="22">

```HTTP
GET /druid/indexer/v1/supervisor/social_media/health HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```
</TabItem>

</Tabs>

#### 示例响应 {#sample-response-5}

<details>
  <summary>查看响应</summary>

  ```json
  {
    "healthy": false
  }
  ```
</details>

### 获取 supervisor 摄取统计信息 {#get-supervisor-ingestion-stats}

返回 supervisor 所管理的每个任务当前摄取行计数器的快照，以及行计数器的移动平均值。更多信息请参见 [行统计信息](../ingestion/tasks.md#row-stats)。

#### 响应结构 {#response-schema}

响应是一个嵌套映射，依次为任务组 ID、任务 ID 和行统计信息：

```json
{
  "<taskGroupId>": {
    "<taskId>": {
      "movingAverages": { ... },
      "totals": { ... }
    }
  }
}
```

- **taskGroupId**（string）：supervisor 任务组标识符
- **taskId**（string）：该任务组内的 Druid 索引任务标识符
- **movingAverages** / **totals**：每个任务的行统计信息；字段定义请参见 [行统计信息](../ingestion/tasks.md#row-stats)

例如，一个包含两个任务组的 supervisor：

```json
{
  "0": {
    "index_kafka_my_datasource_abc123": {
      "movingAverages": {
        "buildSegments": {
          "5m": { "processed": 10.0, "unparseable": 0.0, "thrownAway": 0.0, "processedWithError": 0.0 },
          "15m": { "processed": 5.0, "unparseable": 0.0, "thrownAway": 0.0, "processedWithError": 0.0 },
          "1m": { "processed": 12.0, "unparseable": 0.0, "thrownAway": 0.0, "processedWithError": 0.0 }
        }
      },
      "totals": {
        "buildSegments": { "processed": 2000, "processedWithError": 0, "thrownAway": 0, "unparseable": 0 }
      }
    }
  },
  "1": {
    "index_kafka_my_datasource_def456": {
      "movingAverages": {
        "buildSegments": {
          "5m": { "processed": 8.0, "unparseable": 0.0, "thrownAway": 0.0, "processedWithError": 0.0 },
          "15m": { "processed": 4.0, "unparseable": 0.0, "thrownAway": 0.0, "processedWithError": 0.0 },
          "1m": { "processed": 9.0, "unparseable": 0.0, "thrownAway": 0.0, "processedWithError": 0.0 }
        }
      },
      "totals": {
        "buildSegments": { "processed": 1500, "processedWithError": 0, "thrownAway": 0, "unparseable": 0 }
      }
    }
  }
}
```

在此示例中，`"0"` 和 `"1"` 是任务组 ID，`index_kafka_my_datasource_abc123` 和 `index_kafka_my_datasource_def456` 是任务 ID。

#### URL {#url-6}

`GET` `/druid/indexer/v1/supervisor/{supervisorId}/stats`

#### 响应 {#responses-6}

<Tabs :tabs='[{"label":"200 成功","value":"23"},{"label":"404 未找到","value":"24"}]'>

<TabItem value="23">

*成功获取 supervisor 统计信息*

</TabItem>

<TabItem value="24">

*supervisor ID 无效*

</TabItem>

</Tabs>

---

#### 示例请求 {#sample-request-6}

以下示例演示如何获取名为 `custom_data` 的 supervisor 当前的摄取行计数器。

<Tabs :tabs='[{"label":"cURL","value":"25"},{"label":"HTTP","value":"26"}]'>

<TabItem value="25">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor/custom_data/stats"
```

</TabItem>
<TabItem value="26">


```HTTP
GET /druid/indexer/v1/supervisor/custom_data/stats HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-6}

在下面的示例中，外层键（`"0"`）是**任务组 ID**；内层键（例如 `index_kafka_custom_data_881d621078f6b7c_ccplchbi`）是**任务 ID**。

<details>
  <summary>查看响应</summary>

  ```json
  {
    "0": {
        "index_kafka_custom_data_881d621078f6b7c_ccplchbi": {
            "movingAverages": {
                "buildSegments": {
                    "5m": {
                        "processed": 53.401225142603316,
                        "processedBytes": 5226.400757148808,
                        "unparseable": 0.0,
                        "thrownAway": 0.0,
                        "processedWithError": 0.0
                    },
                    "15m": {
                        "processed": 56.92994990102502,
                        "processedBytes": 5571.772059828217,
                        "unparseable": 0.0,
                        "thrownAway": 0.0,
                        "processedWithError": 0.0
                    },
                    "1m": {
                        "processed": 37.134921285556636,
                        "processedBytes": 3634.2766230628677,
                        "unparseable": 0.0,
                        "thrownAway": 0.0,
                        "processedWithError": 0.0
                    }
                }
            },
            "totals": {
                "buildSegments": {
                    "processed": 665,
                    "processedBytes": 65079,
                    "processedWithError": 0,
                    "thrownAway": 0,
                    "unparseable": 0
                    }
                }
            }
        }
    }
  ```
</details>

**自动化客户端：**如果需要将任务 ID 映射到任务组 ID（用于交接、排空或可观测性），请直接使用 `/stats` 响应中的键，而不是从分区数据重新推导任务组 ID。这样可以避免与 supervisor 内部分配逻辑耦合。

## 审计历史 {#audit-history}

审计历史提供全面的事件日志，包括 supervisor 的配置、创建、暂停和修改历史。

### 获取所有 supervisor 的审计历史 {#get-audit-history-for-all-supervisors}

获取所有 supervisor 规范的审计历史。

对于流式 supervisor，审计历史中每个 supervisor 规范顶层的 `dataSchema`、`ioConfig` 和 `tuningConfig` 属性已被弃用，它们是 `spec.dataSchema`、`spec.ioConfig` 和 `spec.tuningConfig` 的重复项。
这些顶层属性将在未来版本中移除。请改用 `spec.dataSchema`、`spec.ioConfig` 和 `spec.tuningConfig`。

#### URL {#url-7}

`GET` `/druid/indexer/v1/supervisor/history`

#### 响应 {#responses-7}

<Tabs :tabs='[{"label":"200 成功","value":"27"}]'>

<TabItem value="27">


*成功获取审计历史*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-7}

<Tabs :tabs='[{"label":"cURL","value":"28"},{"label":"HTTP","value":"29"}]'>

<TabItem value="28">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor/history"
```

</TabItem>
<TabItem value="29">


```HTTP
GET /druid/indexer/v1/supervisor/history HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-7}

<details>
  <summary>查看响应</summary>

  ```json
{
    "social_media": [
        {
            "spec": {
                "type": "kafka",
                "spec": {
                    "dataSchema": {
                        "dataSource": "social_media",
                        "timestampSpec": {
                            "column": "__time",
                            "format": "iso",
                            "missingValue": null
                        },
                        "dimensionsSpec": {
                            "dimensions": [
                                {
                                    "type": "string",
                                    "name": "username",
                                    "multiValueHandling": "SORTED_ARRAY",
                                    "createBitmapIndex": true
                                },
                                {
                                    "type": "string",
                                    "name": "post_title",
                                    "multiValueHandling": "SORTED_ARRAY",
                                    "createBitmapIndex": true
                                },
                                {
                                    "type": "long",
                                    "name": "views",
                                    "multiValueHandling": "SORTED_ARRAY",
                                    "createBitmapIndex": false
                                },
                                {
                                    "type": "long",
                                    "name": "upvotes",
                                    "multiValueHandling": "SORTED_ARRAY",
                                    "createBitmapIndex": false
                                },
                                {
                                    "type": "long",
                                    "name": "comments",
                                    "multiValueHandling": "SORTED_ARRAY",
                                    "createBitmapIndex": false
                                },
                                {
                                    "type": "string",
                                    "name": "edited",
                                    "multiValueHandling": "SORTED_ARRAY",
                                    "createBitmapIndex": true
                                }
                            ],
                            "dimensionExclusions": [
                                "__time"
                            ],
                            "includeAllDimensions": false,
                            "useSchemaDiscovery": false
                        },
                        "metricsSpec": [],
                        "granularitySpec": {
                            "type": "uniform",
                            "segmentGranularity": "HOUR",
                            "queryGranularity": {
                                "type": "none"
                            },
                            "rollup": false,
                            "intervals": []
                        },
                        "transformSpec": {
                            "filter": null,
                            "transforms": []
                        }
                    },
                    "ioConfig": {
                        "topic": "social_media",
                        "inputFormat": {
                            "type": "json"
                        },
                        "replicas": 1,
                        "taskCount": 1,
                        "taskDuration": "PT3600S",
                        "consumerProperties": {
                            "bootstrap.servers": "localhost:9094"
                        },
                        "autoScalerConfig": null,
                        "pollTimeout": 100,
                        "startDelay": "PT5S",
                        "period": "PT30S",
                        "useEarliestOffset": true,
                        "completionTimeout": "PT1800S",
                        "lateMessageRejectionPeriod": null,
                        "earlyMessageRejectionPeriod": null,
                        "lateMessageRejectionStartDateTime": null,
                        "configOverrides": null,
                        "idleConfig": null,
                        "stream": "social_media",
                        "useEarliestSequenceNumber": true
                    },
                    "tuningConfig": {
                        "type": "kafka",
                        "appendableIndexSpec": {
                            "type": "onheap",
                            "preserveExistingMetrics": false
                        },
                        "maxRowsInMemory": 150000,
                        "maxBytesInMemory": 0,
                        "skipBytesInMemoryOverheadCheck": false,
                        "maxRowsPerSegment": 5000000,
                        "maxTotalRows": null,
                        "intermediatePersistPeriod": "PT10M",
                        "maxPendingPersists": 0,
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
                        "reportParseExceptions": false,
                        "handoffConditionTimeout": 0,
                        "resetOffsetAutomatically": false,
                        "segmentWriteOutMediumFactory": null,
                        "workerThreads": null,
                        "chatRetries": 8,
                        "httpTimeout": "PT10S",
                        "shutdownTimeout": "PT80S",
                        "offsetFetchPeriod": "PT30S",
                        "intermediateHandoffPeriod": "P2147483647D",
                        "logParseExceptions": false,
                        "maxParseExceptions": 2147483647,
                        "maxSavedParseExceptions": 0,
                        "skipSequenceNumberAvailabilityCheck": false,
                        "repartitionTransitionDuration": "PT120S"
                    }
                },
                "dataSchema": {
                    "dataSource": "social_media",
                    "timestampSpec": {
                        "column": "__time",
                        "format": "iso",
                        "missingValue": null
                    },
                    "dimensionsSpec": {
                        "dimensions": [
                            {
                                "type": "string",
                                "name": "username",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": true
                            },
                            {
                                "type": "string",
                                "name": "post_title",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": true
                            },
                            {
                                "type": "long",
                                "name": "views",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": false
                            },
                            {
                                "type": "long",
                                "name": "upvotes",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": false
                            },
                            {
                                "type": "long",
                                "name": "comments",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": false
                            },
                            {
                                "type": "string",
                                "name": "edited",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": true
                            }
                        ],
                        "dimensionExclusions": [
                            "__time"
                        ],
                        "includeAllDimensions": false,
                        "useSchemaDiscovery": false
                    },
                    "metricsSpec": [],
                    "granularitySpec": {
                        "type": "uniform",
                        "segmentGranularity": "HOUR",
                        "queryGranularity": {
                            "type": "none"
                        },
                        "rollup": false,
                        "intervals": []
                    },
                    "transformSpec": {
                        "filter": null,
                        "transforms": []
                    }
                },
                "tuningConfig": {
                    "type": "kafka",
                    "appendableIndexSpec": {
                        "type": "onheap",
                        "preserveExistingMetrics": false
                    },
                    "maxRowsInMemory": 150000,
                    "maxBytesInMemory": 0,
                    "skipBytesInMemoryOverheadCheck": false,
                    "maxRowsPerSegment": 5000000,
                    "maxTotalRows": null,
                    "intermediatePersistPeriod": "PT10M",
                    "maxPendingPersists": 0,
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
                    "reportParseExceptions": false,
                    "handoffConditionTimeout": 0,
                    "resetOffsetAutomatically": false,
                    "segmentWriteOutMediumFactory": null,
                    "workerThreads": null,
                    "chatRetries": 8,
                    "httpTimeout": "PT10S",
                    "shutdownTimeout": "PT80S",
                    "offsetFetchPeriod": "PT30S",
                    "intermediateHandoffPeriod": "P2147483647D",
                    "logParseExceptions": false,
                    "maxParseExceptions": 2147483647,
                    "maxSavedParseExceptions": 0,
                    "skipSequenceNumberAvailabilityCheck": false,
                    "repartitionTransitionDuration": "PT120S"
                },
                "ioConfig": {
                    "topic": "social_media",
                    "inputFormat": {
                        "type": "json"
                    },
                    "replicas": 1,
                    "taskCount": 1,
                    "taskDuration": "PT3600S",
                    "consumerProperties": {
                        "bootstrap.servers": "localhost:9094"
                    },
                    "autoScalerConfig": null,
                    "pollTimeout": 100,
                    "startDelay": "PT5S",
                    "period": "PT30S",
                    "useEarliestOffset": true,
                    "completionTimeout": "PT1800S",
                    "lateMessageRejectionPeriod": null,
                    "earlyMessageRejectionPeriod": null,
                    "lateMessageRejectionStartDateTime": null,
                    "configOverrides": null,
                    "idleConfig": null,
                    "stream": "social_media",
                    "useEarliestSequenceNumber": true
                },
                "context": null,
                "suspended": false
            },
            "version": "2023-07-03T18:51:02.970Z"
        }
    ]
}
  ```
</details>

### 获取特定 supervisor 的审计历史 {#get-audit-history-for-a-specific-supervisor}

获取单个 supervisor 规范的审计历史。

对于流式 supervisor，审计历史中每个 supervisor 规范顶层的 `dataSchema`、`ioConfig` 和 `tuningConfig` 属性已被弃用，它们是 `spec.dataSchema`、`spec.ioConfig` 和 `spec.tuningConfig` 的重复项。
这些顶层属性将在未来版本中移除。请改用 `spec.dataSchema`、`spec.ioConfig` 和 `spec.tuningConfig`。

#### URL {#url-8}

`GET` `/druid/indexer/v1/supervisor/{supervisorId}/history`

#### 查询参数 {#query-parameters}

* `count`（可选）
  * 类型：Integer
  * 将结果数量限制为最后 `n` 条记录。指定时必须大于 0。

#### 响应 {#responses-8}

<Tabs :tabs='[{"label":"200 成功","value":"30"},{"label":"404 未找到","value":"31"}]'>

<TabItem value="30">


*成功获取 supervisor 审计历史*

</TabItem>
<TabItem value="31">


*supervisor ID 无效*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-8}

以下示例演示如何获取名为 `wikipedia_stream` 的 supervisor 的审计历史。

**获取所有历史记录：**

<Tabs :tabs='[{"label":"cURL","value":"23"},{"label":"HTTP","value":"32"}]'>

<TabItem value="23">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor/wikipedia_stream/history"
```

</TabItem>
<TabItem value="32">


```HTTP
GET /druid/indexer/v1/supervisor/wikipedia_stream/history HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

**获取最近 10 条历史记录：**

<Tabs :tabs='[{"label":"cURL","value":"33"},{"label":"HTTP","value":"34"}]'>

<TabItem value="33">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor/wikipedia_stream/history?count=10"
```

</TabItem>
<TabItem value="34">


```HTTP
GET /druid/indexer/v1/supervisor/wikipedia_stream/history?count=10 HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-8}

<details>
  <summary>查看响应</summary>

  ```json
[
    {
        "spec": {
            "type": "kafka",
            "spec": {
                "dataSchema": {
                    "dataSource": "wikipedia_stream",
                    "timestampSpec": {
                        "column": "__time",
                        "format": "iso",
                        "missingValue": null
                    },
                    "dimensionsSpec": {
                        "dimensions": [
                            {
                                "type": "string",
                                "name": "username",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": true
                            },
                            {
                                "type": "string",
                                "name": "post_title",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": true
                            },
                            {
                                "type": "long",
                                "name": "views",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": false
                            },
                            {
                                "type": "long",
                                "name": "upvotes",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": false
                            },
                            {
                                "type": "long",
                                "name": "comments",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": false
                            },
                            {
                                "type": "string",
                                "name": "edited",
                                "multiValueHandling": "SORTED_ARRAY",
                                "createBitmapIndex": true
                            }
                        ],
                        "dimensionExclusions": [
                            "__time"
                        ],
                        "includeAllDimensions": false,
                        "useSchemaDiscovery": false
                    },
                    "metricsSpec": [],
                    "granularitySpec": {
                        "type": "uniform",
                        "segmentGranularity": "HOUR",
                        "queryGranularity": {
                            "type": "none"
                        },
                        "rollup": false,
                        "intervals": []
                    },
                    "transformSpec": {
                        "filter": null,
                        "transforms": []
                    }
                },
                "ioConfig": {
                    "topic": "social_media",
                    "inputFormat": {
                        "type": "json"
                    },
                    "replicas": 1,
                    "taskCount": 1,
                    "taskDuration": "PT3600S",
                    "consumerProperties": {
                        "bootstrap.servers": "localhost:9042"
                    },
                    "autoScalerConfig": null,
                    "pollTimeout": 100,
                    "startDelay": "PT5S",
                    "period": "PT30S",
                    "useEarliestOffset": true,
                    "completionTimeout": "PT1800S",
                    "lateMessageRejectionPeriod": null,
                    "earlyMessageRejectionPeriod": null,
                    "lateMessageRejectionStartDateTime": null,
                    "configOverrides": null,
                    "idleConfig": null,
                    "stream": "social_media",
                    "useEarliestSequenceNumber": true
                },
                "tuningConfig": {
                    "type": "kafka",
                    "appendableIndexSpec": {
                        "type": "onheap",
                        "preserveExistingMetrics": false
                    },
                    "maxRowsInMemory": 150000,
                    "maxBytesInMemory": 0,
                    "skipBytesInMemoryOverheadCheck": false,
                    "maxRowsPerSegment": 5000000,
                    "maxTotalRows": null,
                    "intermediatePersistPeriod": "PT10M",
                    "maxPendingPersists": 0,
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
                    "reportParseExceptions": false,
                    "handoffConditionTimeout": 0,
                    "resetOffsetAutomatically": false,
                    "segmentWriteOutMediumFactory": null,
                    "workerThreads": null,
                    "chatRetries": 8,
                    "httpTimeout": "PT10S",
                    "shutdownTimeout": "PT80S",
                    "offsetFetchPeriod": "PT30S",
                    "intermediateHandoffPeriod": "P2147483647D",
                    "logParseExceptions": false,
                    "maxParseExceptions": 2147483647,
                    "maxSavedParseExceptions": 0,
                    "skipSequenceNumberAvailabilityCheck": false,
                    "repartitionTransitionDuration": "PT120S"
                }
            },
            "dataSchema": {
                "dataSource": "wikipedia_stream",
                "timestampSpec": {
                    "column": "__time",
                    "format": "iso",
                    "missingValue": null
                },
                "dimensionsSpec": {
                    "dimensions": [
                        {
                            "type": "string",
                            "name": "username",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": true
                        },
                        {
                            "type": "string",
                            "name": "post_title",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": true
                        },
                        {
                            "type": "long",
                            "name": "views",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": false
                        },
                        {
                            "type": "long",
                            "name": "upvotes",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": false
                        },
                        {
                            "type": "long",
                            "name": "comments",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": false
                        },
                        {
                            "type": "string",
                            "name": "edited",
                            "multiValueHandling": "SORTED_ARRAY",
                            "createBitmapIndex": true
                        }
                    ],
                    "dimensionExclusions": [
                        "__time"
                    ],
                    "includeAllDimensions": false,
                    "useSchemaDiscovery": false
                },
                "metricsSpec": [],
                "granularitySpec": {
                    "type": "uniform",
                    "segmentGranularity": "HOUR",
                    "queryGranularity": {
                        "type": "none"
                    },
                    "rollup": false,
                    "intervals": []
                },
                "transformSpec": {
                    "filter": null,
                    "transforms": []
                }
            },
            "tuningConfig": {
                "type": "kafka",
                "appendableIndexSpec": {
                    "type": "onheap",
                    "preserveExistingMetrics": false
                },
                "maxRowsInMemory": 150000,
                "maxBytesInMemory": 0,
                "skipBytesInMemoryOverheadCheck": false,
                "maxRowsPerSegment": 5000000,
                "maxTotalRows": null,
                "intermediatePersistPeriod": "PT10M",
                "maxPendingPersists": 0,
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
                "reportParseExceptions": false,
                "handoffConditionTimeout": 0,
                "resetOffsetAutomatically": false,
                "segmentWriteOutMediumFactory": null,
                "workerThreads": null,
                "chatRetries": 8,
                "httpTimeout": "PT10S",
                "shutdownTimeout": "PT80S",
                "offsetFetchPeriod": "PT30S",
                "intermediateHandoffPeriod": "P2147483647D",
                "logParseExceptions": false,
                "maxParseExceptions": 2147483647,
                "maxSavedParseExceptions": 0,
                "skipSequenceNumberAvailabilityCheck": false,
                "repartitionTransitionDuration": "PT120S"
            },
            "ioConfig": {
                "topic": "social_media",
                "inputFormat": {
                    "type": "json"
                },
                "replicas": 1,
                "taskCount": 1,
                "taskDuration": "PT3600S",
                "consumerProperties": {
                    "bootstrap.servers": "localhost:9042"
                },
                "autoScalerConfig": null,
                "pollTimeout": 100,
                "startDelay": "PT5S",
                "period": "PT30S",
                "useEarliestOffset": true,
                "completionTimeout": "PT1800S",
                "lateMessageRejectionPeriod": null,
                "earlyMessageRejectionPeriod": null,
                "lateMessageRejectionStartDateTime": null,
                "configOverrides": null,
                "idleConfig": null,
                "stream": "social_media",
                "useEarliestSequenceNumber": true
            },
            "context": null,
            "suspended": false
        },
        "version": "2023-07-05T20:59:16.872Z"
    }
]
  ```
</details>

## 管理 supervisor {#manage-supervisors}

### 创建或更新 supervisor {#create-or-update-a-supervisor}

使用新的配置和 schema 信息创建新的 supervisor 规范，或更新现有规范。更新 supervisor 规范时，数据源必须与之前的 supervisor 保持一致。

可为 [Apache Kafka](../ingestion/kafka-ingestion.md) 或 [Amazon Kinesis](../ingestion/kinesis-ingestion.md) 流式摄取方式定义 supervisor 规范。

下表列出了 supervisor 规范的属性：

|属性|类型|描述|是否必需|
|--------|----|-----------|--------|
|`type`|String|supervisor 类型。可选值为 `kafka` 或 `kinesis`。|是|
|`spec`|Object|supervisor 配置的容器对象。|是|
|`ioConfig`|Object|I/O 配置对象，用于定义 supervisor 和索引任务的连接及 I/O 相关设置。|是|
|`dataSchema`|Object|摄取期间索引任务使用的 schema。更多信息请参见 [`dataSchema`](../ingestion/ingestion-spec.md#dataschema)。|是|
|`tuningConfig`|Object|调优配置对象，用于定义 supervisor 和索引任务的性能相关设置。|否|

顶层包含 `dataSchema`、`ioConfig` 和 `tuningConfig` 的扁平提交格式已被弃用，并将在未来版本中移除。
Druid 目前仍接受此格式。对于新提交的规范，请将这些属性放在 `spec` 对象内。

对现有 supervisor 调用此接口时，Druid 会将提交的规范与正在运行的规范进行比较。如果变更需要重启，supervisor 会通知其任务停止读取并开始发布，然后退出。Druid 随后使用提交的规范创建新的 supervisor，保留正在发布的任务，并从之前的任务 offset 开始启动新任务。这样可以在不中断数据处理的情况下修改配置。

否则，Druid 不会重启 supervisor。如果规范未变，则此次调用不执行任何操作。如果启用了任务自动扩缩容，且唯一的差异是 `taskCount`，Druid 会持久化更新后的 `taskCount`，而不会重启 supervisor。

将 `skipRestartIfUnmodified` 设为 false，即可始终重启 supervisor 及其任务，即使规范实际上未发生变化。

#### URL {#url-9}

`POST` `/druid/indexer/v1/supervisor`

#### 查询参数 {#query-parameters-1}

|属性|类型|描述|默认值|
|--------|----|-----------|-------|
|`skipRestartIfUnmodified`|Boolean|若提交的规范未变，或仅包含无需重启即可应用的差异，则是否跳过重启 supervisor。设为 `false` 可始终重启 supervisor。|`true`|

#### 响应 {#responses-9}

<Tabs :tabs='[{"label":"200 成功","value":"33"},{"label":"415 不支持的媒体类型","value":"34"}]'>

<TabItem value="33">


*成功创建新 supervisor 或更新现有 supervisor*

</TabItem>
<TabItem value="34">


*请求体的内容类型不是 JSON 格式*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-9}

以下示例使用 JSON 输入格式，为 Kafka 创建一个数据源为 `social_media`、topic 为 `social_media` 的 supervisor 规范。

<Tabs :tabs='[{"label":"cURL","value":"35"},{"label":"HTTP","value":"36"}]'>

<TabItem value="35">

```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor" \
--header 'Content-Type: application/json' \
--data '{
    "type": "kafka",
    "spec": {
        "ioConfig": {
            "type": "kafka",
            "consumerProperties": {
                "bootstrap.servers": "localhost:9094"
            },
            "topic": "social_media",
            "inputFormat": {
                "type": "json"
            },
            "useEarliestOffset": true
        },
        "tuningConfig": {
            "type": "kafka"
        },
        "dataSchema": {
            "dataSource": "social_media",
            "timestampSpec": {
                "column": "__time",
                "format": "iso"
            },
            "dimensionsSpec": {
                "dimensions": [
                    "username",
                    "post_title",
                    {
                        "type": "long",
                        "name": "views"
                    },
                    {
                        "type": "long",
                        "name": "upvotes"
                    },
                    {
                        "type": "long",
                        "name": "comments"
                    },
                    "edited"
                ]
            },
            "granularitySpec": {
                "queryGranularity": "none",
                "rollup": false,
                "segmentGranularity": "hour"
            }
        }
    }
}'
```

</TabItem>

<TabItem value="36">

```HTTP
POST /druid/indexer/v1/supervisor HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
Content-Length: 1359

{
    "type": "kafka",
    "spec": {
        "ioConfig": {
            "type": "kafka",
            "consumerProperties": {
                "bootstrap.servers": "localhost:9094"
            },
            "topic": "social_media",
            "inputFormat": {
                "type": "json"
            },
            "useEarliestOffset": true
        },
        "tuningConfig": {
            "type": "kafka"
        },
        "dataSchema": {
            "dataSource": "social_media",
            "timestampSpec": {
                "column": "__time",
                "format": "iso"
            },
            "dimensionsSpec": {
                "dimensions": [
                    "username",
                    "post_title",
                    {
                        "type": "long",
                        "name": "views"
                    },
                    {
                        "type": "long",
                        "name": "upvotes"
                    },
                    {
                        "type": "long",
                        "name": "comments"
                    },
                    "edited"
                ]
            },
            "granularitySpec": {
                "queryGranularity": "none",
                "rollup": false,
                "segmentGranularity": "hour"
            }
        }
    }
}
```

</TabItem>
</Tabs>

#### 带 `skipRestartIfUnmodified` 的示例请求 {#sample-request-with-skiprestartifunmodified}

默认情况下，`skipRestartIfUnmodified` 为 `true`，因此 Druid 仅在变更需要时才重启 supervisor。设置 `skipRestartIfUnmodified=false` 可使本次调用始终重启 supervisor。

以下示例将 `skipRestartIfUnmodified` 设为 `false`，因此即使规范未变，本次调用也会始终重启 supervisor。
```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor?skipRestartIfUnmodified=false" \
--header 'Content-Type: application/json' \
--data '{
    "type": "kafka",
    "spec": {
        "ioConfig": {
            "type": "kafka",
            "consumerProperties": {
                "bootstrap.servers": "localhost:9094"
            },
            "topic": "social_media",
            "inputFormat": {
                "type": "json"
            },
            "useEarliestOffset": true
        },
        "tuningConfig": {
            "type": "kafka"
        },
        "dataSchema": {
            "dataSource": "social_media",
            "timestampSpec": {
                "column": "__time",
                "format": "iso"
            },
            "dimensionsSpec": {
                "dimensions": [
                    "username",
                    "post_title",
                    {
                        "type": "long",
                        "name": "views"
                    },
                    {
                        "type": "long",
                        "name": "upvotes"
                    },
                    {
                        "type": "long",
                        "name": "comments"
                    },
                    "edited"
                ]
            },
            "granularitySpec": {
                "queryGranularity": "none",
                "rollup": false,
                "segmentGranularity": "hour"
            }
        }
    }
}'
```

#### 示例响应 {#sample-response-9}

<details>
  <summary>查看响应</summary>

  ```json
{
    "id": "social_media",
    "restarted": true
}
  ```
</details>

响应包含以下字段：
- `id`：supervisor ID。
- `modified`：布尔值，表示提交的规范是否与现有规范不同，并已作为新版本持久化。
- `restarted`：布尔值，表示 supervisor 是否已重启。当 `skipRestartIfUnmodified` 设为 `true` 且 supervisor 规范未变时，该字段为 `false`；否则为 `true`。

### 暂停正在运行的 supervisor {#suspend-a-running-supervisor}

暂停单个正在运行的 supervisor。返回更新后的 supervisor 规范，其中 `suspended` 属性设为 `true`。已暂停的 supervisor 仍会继续输出日志和指标。
索引任务将保持暂停，直到[恢复该 supervisor](#resume-a-supervisor)为止。

#### URL {#url-10}

`POST` `/druid/indexer/v1/supervisor/{supervisorId}/suspend`

#### 响应 {#responses-10}

<Tabs :tabs='[{"label":"200 成功","value":"37"},{"label":"400 错误请求","value":"38"},{"label":"404 未找到","value":"39"}]'>

<TabItem value="37">


*成功关闭 supervisor*

</TabItem>
<TabItem value="38">


*supervisor 已暂停*

</TabItem>
<TabItem value="39">


*supervisor ID 无效*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-10}

以下示例演示如何暂停名为 `social_media` 的正在运行的 supervisor。

<Tabs :tabs='[{"label":"cURL","value":"40"},{"label":"HTTP","value":"41"}]'>

<TabItem value="40">


```shell
curl --request POST "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor/social_media/suspend"
```

</TabItem>
<TabItem value="41">


```HTTP
POST /druid/indexer/v1/supervisor/social_media/suspend HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-10}

<details>
  <summary>查看响应</summary>

  ```json
{
    "type": "kafka",
    "spec": {
        "dataSchema": {
            "dataSource": "social_media",
            "timestampSpec": {
                "column": "__time",
                "format": "iso",
                "missingValue": null
            },
            "dimensionsSpec": {
                "dimensions": [
                    {
                        "type": "string",
                        "name": "username",
                        "multiValueHandling": "SORTED_ARRAY",
                        "createBitmapIndex": true
                    },
                    {
                        "type": "string",
                        "name": "post_title",
                        "multiValueHandling": "SORTED_ARRAY",
                        "createBitmapIndex": true
                    },
                    {
                        "type": "long",
                        "name": "views",
                        "multiValueHandling": "SORTED_ARRAY",
                        "createBitmapIndex": false
                    },
                    {
                        "type": "long",
                        "name": "upvotes",
                        "multiValueHandling": "SORTED_ARRAY",
                        "createBitmapIndex": false
                    },
                    {
                        "type": "long",
                        "name": "comments",
                        "multiValueHandling": "SORTED_ARRAY",
                        "createBitmapIndex": false
                    },
                    {
                        "type": "string",
                        "name": "edited",
                        "multiValueHandling": "SORTED_ARRAY",
                        "createBitmapIndex": true
                    }
                ],
                "dimensionExclusions": [
                    "__time"
                ],
                "includeAllDimensions": false,
                "useSchemaDiscovery": false
            },
            "metricsSpec": [],
            "granularitySpec": {
                "type": "uniform",
                "segmentGranularity": "HOUR",
                "queryGranularity": {
                    "type": "none"
                },
                "rollup": false,
                "intervals": []
            },
            "transformSpec": {
                "filter": null,
                "transforms": []
            }
        },
        "ioConfig": {
            "topic": "social_media",
            "inputFormat": {
                "type": "json"
            },
            "replicas": 1,
            "taskCount": 1,
            "taskDuration": "PT3600S",
            "consumerProperties": {
                "bootstrap.servers": "localhost:9094"
            },
            "autoScalerConfig": null,
            "pollTimeout": 100,
            "startDelay": "PT5S",
            "period": "PT30S",
            "useEarliestOffset": true,
            "completionTimeout": "PT1800S",
            "lateMessageRejectionPeriod": null,
            "earlyMessageRejectionPeriod": null,
            "lateMessageRejectionStartDateTime": null,
            "configOverrides": null,
            "idleConfig": null,
            "stream": "social_media",
            "useEarliestSequenceNumber": true
        },
        "tuningConfig": {
            "type": "kafka",
            "appendableIndexSpec": {
                "type": "onheap",
                "preserveExistingMetrics": false
            },
            "maxRowsInMemory": 150000,
            "maxBytesInMemory": 0,
            "skipBytesInMemoryOverheadCheck": false,
            "maxRowsPerSegment": 5000000,
            "maxTotalRows": null,
            "intermediatePersistPeriod": "PT10M",
            "maxPendingPersists": 0,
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
            "reportParseExceptions": false,
            "handoffConditionTimeout": 0,
            "resetOffsetAutomatically": false,
            "segmentWriteOutMediumFactory": null,
            "workerThreads": null,
            "chatRetries": 8,
            "httpTimeout": "PT10S",
            "shutdownTimeout": "PT80S",
            "offsetFetchPeriod": "PT30S",
            "intermediateHandoffPeriod": "P2147483647D",
            "logParseExceptions": false,
            "maxParseExceptions": 2147483647,
            "maxSavedParseExceptions": 0,
            "skipSequenceNumberAvailabilityCheck": false,
            "repartitionTransitionDuration": "PT120S"
        }
    },
    "dataSchema": {
        "dataSource": "social_media",
        "timestampSpec": {
            "column": "__time",
            "format": "iso",
            "missingValue": null
        },
        "dimensionsSpec": {
            "dimensions": [
                {
                    "type": "string",
                    "name": "username",
                    "multiValueHandling": "SORTED_ARRAY",
                    "createBitmapIndex": true
                },
                {
                    "type": "string",
                    "name": "post_title",
                    "multiValueHandling": "SORTED_ARRAY",
                    "createBitmapIndex": true
                },
                {
                    "type": "long",
                    "name": "views",
                    "multiValueHandling": "SORTED_ARRAY",
                    "createBitmapIndex": false
                },
                {
                    "type": "long",
                    "name": "upvotes",
                    "multiValueHandling": "SORTED_ARRAY",
                    "createBitmapIndex": false
                },
                {
                    "type": "long",
                    "name": "comments",
                    "multiValueHandling": "SORTED_ARRAY",
                    "createBitmapIndex": false
                },
                {
                    "type": "string",
                    "name": "edited",
                    "multiValueHandling": "SORTED_ARRAY",
                    "createBitmapIndex": true
                }
            ],
            "dimensionExclusions": [
                "__time"
            ],
            "includeAllDimensions": false,
            "useSchemaDiscovery": false
        },
        "metricsSpec": [],
        "granularitySpec": {
            "type": "uniform",
            "segmentGranularity": "HOUR",
            "queryGranularity": {
                "type": "none"
            },
            "rollup": false,
            "intervals": []
        },
        "transformSpec": {
            "filter": null,
            "transforms": []
        }
    },
    "tuningConfig": {
        "type": "kafka",
        "appendableIndexSpec": {
            "type": "onheap",
            "preserveExistingMetrics": false
        },
        "maxRowsInMemory": 150000,
        "maxBytesInMemory": 0,
        "skipBytesInMemoryOverheadCheck": false,
        "maxRowsPerSegment": 5000000,
        "maxTotalRows": null,
        "intermediatePersistPeriod": "PT10M",
        "maxPendingPersists": 0,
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
        "reportParseExceptions": false,
        "handoffConditionTimeout": 0,
        "resetOffsetAutomatically": false,
        "segmentWriteOutMediumFactory": null,
        "workerThreads": null,
        "chatRetries": 8,
        "httpTimeout": "PT10S",
        "shutdownTimeout": "PT80S",
        "offsetFetchPeriod": "PT30S",
        "intermediateHandoffPeriod": "P2147483647D",
        "logParseExceptions": false,
        "maxParseExceptions": 2147483647,
        "maxSavedParseExceptions": 0,
        "skipSequenceNumberAvailabilityCheck": false,
        "repartitionTransitionDuration": "PT120S"
    },
    "ioConfig": {
        "topic": "social_media",
        "inputFormat": {
            "type": "json"
        },
        "replicas": 1,
        "taskCount": 1,
        "taskDuration": "PT3600S",
        "consumerProperties": {
            "bootstrap.servers": "localhost:9094"
        },
        "autoScalerConfig": null,
        "pollTimeout": 100,
        "startDelay": "PT5S",
        "period": "PT30S",
        "useEarliestOffset": true,
        "completionTimeout": "PT1800S",
        "lateMessageRejectionPeriod": null,
        "earlyMessageRejectionPeriod": null,
        "lateMessageRejectionStartDateTime": null,
        "configOverrides": null,
        "idleConfig": null,
        "stream": "social_media",
        "useEarliestSequenceNumber": true
    },
    "context": null,
    "suspended": true
}
  ```
</details>

### 暂停所有 supervisor {#suspend-all-supervisors}

暂停所有 supervisor。注意，即使没有可暂停的 supervisor 或正在运行的 supervisor，此端点也会返回 HTTP `200 Success` 状态码。

#### URL {#url-11}

`POST` `/druid/indexer/v1/supervisor/suspendAll`

#### 响应 {#responses-11}

<Tabs :tabs='[{"label":"200 成功","value":"42"}]'>

<TabItem value="42">


*成功暂停所有 supervisor*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-11}

<Tabs :tabs='[{"label":"cURL","value":"43"},{"label":"HTTP","value":"44"}]'>

<TabItem value="43">


```shell
curl --request POST "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor/suspendAll"
```

</TabItem>
<TabItem value="44">


```HTTP
POST /druid/indexer/v1/supervisor/suspendAll HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-11}

<details>
  <summary>查看响应</summary>

  ```json
{
    "status": "success"
}
  ```
</details>

### 恢复 supervisor {#resume-a-supervisor}

恢复 supervisor 的索引任务。返回更新后的 supervisor 规范，其中 `suspended` 属性设为 `false`。

#### URL {#url-12}

`POST` `/druid/indexer/v1/supervisor/{supervisorId}/resume`

#### 响应 {#responses-12}

<Tabs :tabs='[{"label":"200 成功","value":"45"},{"label":"400 错误请求","value":"46"},{"label":"404 未找到","value":"47"}]'>

<TabItem value="45">


*成功恢复 supervisor*

</TabItem>
<TabItem value="46">


*supervisor 已在运行*

</TabItem>
<TabItem value="47">


*supervisor ID 无效*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-12}

以下示例恢复名为 `social_media` 的已暂停 supervisor。

<Tabs :tabs='[{"label":"cURL","value":"48"},{"label":"HTTP","value":"49"}]'>

<TabItem value="48">


```shell
curl --request POST "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor/social_media/resume"
```

</TabItem>
<TabItem value="49">


```HTTP
POST /druid/indexer/v1/supervisor/social_media/resume HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-12}

<details>
  <summary>查看响应</summary>

  ```json
{
    "type": "kafka",
    "spec": {
        "dataSchema": {
            "dataSource": "social_media",
            "timestampSpec": {
                "column": "__time",
                "format": "iso",
                "missingValue": null
            },
            "dimensionsSpec": {
                "dimensions": [
                    {
                        "type": "string",
                        "name": "username",
                        "multiValueHandling": "SORTED_ARRAY",
                        "createBitmapIndex": true
                    },
                    {
                        "type": "string",
                        "name": "post_title",
                        "multiValueHandling": "SORTED_ARRAY",
                        "createBitmapIndex": true
                    },
                    {
                        "type": "long",
                        "name": "views",
                        "multiValueHandling": "SORTED_ARRAY",
                        "createBitmapIndex": false
                    },
                    {
                        "type": "long",
                        "name": "upvotes",
                        "multiValueHandling": "SORTED_ARRAY",
                        "createBitmapIndex": false
                    },
                    {
                        "type": "long",
                        "name": "comments",
                        "multiValueHandling": "SORTED_ARRAY",
                        "createBitmapIndex": false
                    },
                    {
                        "type": "string",
                        "name": "edited",
                        "multiValueHandling": "SORTED_ARRAY",
                        "createBitmapIndex": true
                    }
                ],
                "dimensionExclusions": [
                    "__time"
                ],
                "includeAllDimensions": false,
                "useSchemaDiscovery": false
            },
            "metricsSpec": [],
            "granularitySpec": {
                "type": "uniform",
                "segmentGranularity": "HOUR",
                "queryGranularity": {
                    "type": "none"
                },
                "rollup": false,
                "intervals": []
            },
            "transformSpec": {
                "filter": null,
                "transforms": []
            }
        },
        "ioConfig": {
            "topic": "social_media",
            "inputFormat": {
                "type": "json"
            },
            "replicas": 1,
            "taskCount": 1,
            "taskDuration": "PT3600S",
            "consumerProperties": {
                "bootstrap.servers": "localhost:9094"
            },
            "autoScalerConfig": null,
            "pollTimeout": 100,
            "startDelay": "PT5S",
            "period": "PT30S",
            "useEarliestOffset": true,
            "completionTimeout": "PT1800S",
            "lateMessageRejectionPeriod": null,
            "earlyMessageRejectionPeriod": null,
            "lateMessageRejectionStartDateTime": null,
            "configOverrides": null,
            "idleConfig": null,
            "stream": "social_media",
            "useEarliestSequenceNumber": true
        },
        "tuningConfig": {
            "type": "kafka",
            "appendableIndexSpec": {
                "type": "onheap",
                "preserveExistingMetrics": false
            },
            "maxRowsInMemory": 150000,
            "maxBytesInMemory": 0,
            "skipBytesInMemoryOverheadCheck": false,
            "maxRowsPerSegment": 5000000,
            "maxTotalRows": null,
            "intermediatePersistPeriod": "PT10M",
            "maxPendingPersists": 0,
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
            "reportParseExceptions": false,
            "handoffConditionTimeout": 0,
            "resetOffsetAutomatically": false,
            "segmentWriteOutMediumFactory": null,
            "workerThreads": null,
            "chatRetries": 8,
            "httpTimeout": "PT10S",
            "shutdownTimeout": "PT80S",
            "offsetFetchPeriod": "PT30S",
            "intermediateHandoffPeriod": "P2147483647D",
            "logParseExceptions": false,
            "maxParseExceptions": 2147483647,
            "maxSavedParseExceptions": 0,
            "skipSequenceNumberAvailabilityCheck": false,
            "repartitionTransitionDuration": "PT120S"
        }
    },
    "dataSchema": {
        "dataSource": "social_media",
        "timestampSpec": {
            "column": "__time",
            "format": "iso",
            "missingValue": null
        },
        "dimensionsSpec": {
            "dimensions": [
                {
                    "type": "string",
                    "name": "username",
                    "multiValueHandling": "SORTED_ARRAY",
                    "createBitmapIndex": true
                },
                {
                    "type": "string",
                    "name": "post_title",
                    "multiValueHandling": "SORTED_ARRAY",
                    "createBitmapIndex": true
                },
                {
                    "type": "long",
                    "name": "views",
                    "multiValueHandling": "SORTED_ARRAY",
                    "createBitmapIndex": false
                },
                {
                    "type": "long",
                    "name": "upvotes",
                    "multiValueHandling": "SORTED_ARRAY",
                    "createBitmapIndex": false
                },
                {
                    "type": "long",
                    "name": "comments",
                    "multiValueHandling": "SORTED_ARRAY",
                    "createBitmapIndex": false
                },
                {
                    "type": "string",
                    "name": "edited",
                    "multiValueHandling": "SORTED_ARRAY",
                    "createBitmapIndex": true
                }
            ],
            "dimensionExclusions": [
                "__time"
            ],
            "includeAllDimensions": false,
            "useSchemaDiscovery": false
        },
        "metricsSpec": [],
        "granularitySpec": {
            "type": "uniform",
            "segmentGranularity": "HOUR",
            "queryGranularity": {
                "type": "none"
            },
            "rollup": false,
            "intervals": []
        },
        "transformSpec": {
            "filter": null,
            "transforms": []
        }
    },
    "tuningConfig": {
        "type": "kafka",
        "appendableIndexSpec": {
            "type": "onheap",
            "preserveExistingMetrics": false
        },
        "maxRowsInMemory": 150000,
        "maxBytesInMemory": 0,
        "skipBytesInMemoryOverheadCheck": false,
        "maxRowsPerSegment": 5000000,
        "maxTotalRows": null,
        "intermediatePersistPeriod": "PT10M",
        "maxPendingPersists": 0,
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
        "reportParseExceptions": false,
        "handoffConditionTimeout": 0,
        "resetOffsetAutomatically": false,
        "segmentWriteOutMediumFactory": null,
        "workerThreads": null,
        "chatRetries": 8,
        "httpTimeout": "PT10S",
        "shutdownTimeout": "PT80S",
        "offsetFetchPeriod": "PT30S",
        "intermediateHandoffPeriod": "P2147483647D",
        "logParseExceptions": false,
        "maxParseExceptions": 2147483647,
        "maxSavedParseExceptions": 0,
        "skipSequenceNumberAvailabilityCheck": false,
        "repartitionTransitionDuration": "PT120S"
    },
    "ioConfig": {
        "topic": "social_media",
        "inputFormat": {
            "type": "json"
        },
        "replicas": 1,
        "taskCount": 1,
        "taskDuration": "PT3600S",
        "consumerProperties": {
            "bootstrap.servers": "localhost:9094"
        },
        "autoScalerConfig": null,
        "pollTimeout": 100,
        "startDelay": "PT5S",
        "period": "PT30S",
        "useEarliestOffset": true,
        "completionTimeout": "PT1800S",
        "lateMessageRejectionPeriod": null,
        "earlyMessageRejectionPeriod": null,
        "lateMessageRejectionStartDateTime": null,
        "configOverrides": null,
        "idleConfig": null,
        "stream": "social_media",
        "useEarliestSequenceNumber": true
    },
    "context": null,
    "suspended": false
}
  ```
</details>

### 恢复所有 supervisor {#resume-all-supervisors}

恢复所有 supervisor。注意，即使没有可恢复的 supervisor 或已暂停的 supervisor，此端点也会返回 HTTP `200 Success` 状态码。

#### URL {#url-13}

`POST` `/druid/indexer/v1/supervisor/resumeAll`

#### 响应 {#responses-13}

<Tabs :tabs='[{"label":"200 成功","value":"50"}]'>

<TabItem value="50">


*成功恢复所有 supervisor*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-13}

<Tabs :tabs='[{"label":"cURL","value":"51"},{"label":"HTTP","value":"52"}]'>

<TabItem value="51">


```shell
curl --request POST "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor/resumeAll"
```

</TabItem>
<TabItem value="52">


```HTTP
POST /druid/indexer/v1/supervisor/resumeAll HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-13}

<details>
  <summary>查看响应</summary>

  ```json
{
    "status": "success"
}
  ```
</details>

### 重置 supervisor {#reset-a-supervisor}

supervisor 必须处于运行状态，才能使用此端点。

重置指定的 supervisor。此端点会清除 supervisor 元数据，使 supervisor 重新开始读取数据。supervisor 将从最早或最新的可用位置重新启动，具体取决于 `useEarliestOffset` 属性的值。
清除所有已存储的 offset 后，supervisor 会终止并重新创建活跃任务，
使任务从有效位置开始读取。

当 supervisor 因 offset 缺失而停止时，可使用此端点进行恢复。请谨慎使用此端点，因为它可能导致消息被跳过，进而造成数据丢失或数据重复。

索引服务会跟踪最新持久化的 offset，以便在任务之间提供精确一次（exactly-once）的摄取保证。后续任务必须从上一个任务结束的位置开始读取，Druid 才会接受生成的段。如果预期起始 offset 处的消息已不可用，supervisor 将拒绝启动，正在运行的任务也会失败。消息缺失的可能原因包括消息保留期已过，或 topic 被删除后重新创建。请使用 `reset` 端点从此情况中恢复。

#### URL {#url-14}

`POST` `/druid/indexer/v1/supervisor/{supervisorId}/reset`

#### 响应 {#responses-14}

<Tabs :tabs='[{"label":"200 成功","value":"53"},{"label":"404 未找到","value":"54"}]'>

<TabItem value="53">


*成功重置 supervisor*

</TabItem>
<TabItem value="54">


*supervisor ID 无效*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-14}

以下示例演示如何重置名为 `social_media` 的 supervisor。

<Tabs :tabs='[{"label":"cURL","value":"55"},{"label":"HTTP","value":"56"}]'>

<TabItem value="55">


```shell
curl --request POST "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor/social_media/reset"
```

</TabItem>
<TabItem value="56">


```HTTP
POST /druid/indexer/v1/supervisor/social_media/reset HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-14}

<details>
  <summary>查看响应</summary>

  ```json
{
    "id": "social_media"
}
  ```
</details>

### 重置 supervisor 的 offset {#reset-offsets-for-a-supervisor}

supervisor 必须处于运行状态，才能使用此端点。

重置指定分区的 offset，而不重置整个集合。

此端点仅清除已存储的 offset，使 supervisor 从指定的 offset 恢复读取数据。
如果没有已存储的 offset，则将指定的 offset 写入元数据存储。

重置已存储的 offset 后，supervisor 会终止并重新创建与指定分区相关的任何活跃任务，
使任务从指定的 offset 开始读取。对于未在本次操作中指定的分区，supervisor 将从最后一个已存储的 offset 恢复。

请谨慎使用此端点。它可能导致消息被跳过，从而造成数据丢失或数据重复。

#### URL {#url-15}

`POST` `/druid/indexer/v1/supervisor/{supervisorId}/resetOffsets`

#### 响应 {#responses-15}

<Tabs :tabs='[{"label":"200 成功","value":"1"},{"label":"404 未找到","value":"2"}]'>

<TabItem value="1">


*成功重置 offset*

</TabItem>
<TabItem value="2">


*supervisor ID 无效*

</TabItem>
</Tabs>

---
#### 重置 offset 元数据 {#reset-offsets-metadata}

本节介绍重置 offset 元数据负载的结构和详细信息。

| 字段 | 类型 | 描述 | 是否必需 |
|---------|---------|---------|---------|
| `type` | String | 重置 offset 元数据负载的类型，必须与 supervisor 的 `type` 一致。可选值：`kafka` 或 `kinesis`。 | 是 |
| `partitions` | Object | 表示重置元数据的对象，详见下文。 | 是 |

#### 分区 {#partitions}

下表定义了重置 offset 元数据负载中 `partitions` 对象的字段。

| 字段 | 类型 | 描述 | 是否必需 |
|---------|---------|---------|---------|
| `type` | String | 必须设为 `end`，表示重置 offset 的结束序列号。 | 是 |
| `stream` | String | 要重置的流。必须是 supervisor 正在消费的有效流。 | 是 |
| `partitionOffsetMap` | Object | 要重置的流中，分区到对应 offset 的映射。 | 是 |

#### 示例请求 {#sample-request-15}

以下示例演示如何重置名为 `social_media` 的 Kafka supervisor 的 offset。例如，该 supervisor 正在读取 Kafka topic `ads_media_stream`，且已存储的 offset 为：`{"0": 0, "1": 10, "2": 20, "3": 40}`。

<Tabs :tabs='[{"label":"cURL","value":"3"},{"label":"HTTP","value":"4"}]'>

<TabItem value="3">


```shell
curl --request POST "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor/social_media/resetOffsets"
--header 'Content-Type: application/json'
--data-raw '{"type":"kafka","partitions":{"type":"end","stream":"ads_media_stream","partitionOffsetMap":{"0":100, "2": 650}}}'
```

</TabItem>
<TabItem value="4">


```HTTP
POST /druid/indexer/v1/supervisor/social_media/resetOffsets HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json

{
  "type": "kafka",
  "partitions": {
    "type": "end",
    "stream": "ads_media_stream",
    "partitionOffsetMap": {
      "0": 100,
      "2": 650
    }
  }
}
```

该示例操作仅将分区 `0` 和 `2` 的 offset 分别重置为 100 和 650。重置成功后，
supervisor 的任务重启后，将从 `{"0": 100, "1": 10, "2": 650, "3": 40}` 处恢复读取。

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-15}

<details>
  <summary>查看响应</summary>

  ```json
{
    "id": "social_media"
}
  ```
</details>

### 将 offset 重置到最新并启动回填 supervisor {#reset-offsets-to-latest-and-start-a-backfill-supervisor}

此端点支持 Apache Kafka 和 RabbitMQ Stream supervisor，暂不支持 Amazon Kinesis。

将 supervisor 重置到最新的可用流 offset，并启动一个新的有界回填 supervisor，以摄取被跳过范围内的数据。

当 supervisor 落后，且希望将其追赶到最新 offset 而不丢失被跳过的数据时，此端点很有用。主 supervisor 从最新 offset 开始继续摄取，而回填 supervisor 则处理从先前检查点 offset 到重置时最新 offset 之间的范围。

**重复摄取提示：**重置前不会先暂停主 supervisor 的活动，这意味着重复数据可能以两种方式出现：
- **回填重叠：**重置时正在运行的任务可能会在关闭前发布覆盖部分回填范围的段。
- **重置竞争：**如果在此端点获取当前 offset 与应用重置之间，任务检查点被写入元数据存储，该检查点可能被覆盖，导致主 supervisor 重新摄取已处理的数据。

实际上这两个时间窗口都很短，但若不在调用此端点前手动暂停主 supervisor 并等待所有待处理任务完成，则无法完全消除。

调用此端点前必须满足以下要求：

- supervisor 必须是[流式 supervisor](../ingestion/supervisor.md)。
- supervisor 的 `useEarliestSequenceNumber` 属性必须为 `false`。
- supervisor 上下文中必须将 `useConcurrentLocks` 设为 `true`，以允许回填 supervisor 的任务与主 supervisor 的任务并发写入。
- supervisor 必须处于 `RUNNING` 状态。

回填 supervisor 的配置与源 supervisor 相同，但 ID 的格式为 `{supervisorId}_backfill_{randomSuffix}`，且其 `boundedStreamConfig` 设为被跳过的 offset 范围。若指定了 `backfillTaskCount`，则仅对回填 supervisor 覆盖 `taskCount`。

#### URL {#url-16}

`POST` `/druid/indexer/v1/supervisor/{supervisorId}/resetToLatestAndBackfill`

#### 查询参数 {#query-parameters-2}

| 参数 | 类型 | 描述 | 默认值 |
|---------|---------|---------|---------|
| `backfillTaskCount` | Integer | 回填 supervisor 的并行任务数。 | 未指定时默认为源 supervisor 的 `taskCount` |

#### 响应 {#responses-16}

<Tabs :tabs='[{"label":"200 成功","value":"5"},{"label":"400 错误请求","value":"6"},{"label":"404 未找到","value":"7"},{"label":"500 服务器错误","value":"8"}]'>

<TabItem value="5">


*成功重置并启动回填 supervisor*

</TabItem>
<TabItem value="6">


*supervisor 不满足要求（类型错误、`useEarliestSequenceNumber` 为 true、未启用 `useConcurrentLocks`，或 supervisor 未处于 RUNNING 状态）*

</TabItem>
<TabItem value="7">


*supervisor ID 无效*

</TabItem>
<TabItem value="8">


*获取流 offset 或序列化回填规范失败*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-16}

以下示例重置名为 `social_media` 的 supervisor，并启动一个包含 2 个任务的回填 supervisor。

<Tabs :tabs='[{"label":"cURL","value":"9"},{"label":"HTTP","value":"10"}]'>

<TabItem value="9">


```shell
curl --request POST "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor/social_media/resetToLatestAndBackfill?backfillTaskCount=2"
```

</TabItem>
<TabItem value="10">


```HTTP
POST /druid/indexer/v1/supervisor/social_media/resetToLatestAndBackfill?backfillTaskCount=2 HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-16}

<details>
  <summary>查看响应</summary>

  ```json
{
    "id": "social_media",
    "backfillSupervisorId": "social_media_backfill_abcdefgh"
}
  ```
</details>

### 终止 supervisor {#terminate-a-supervisor}

终止 supervisor 及其关联的索引任务，并触发其段的发布。终止 supervisor 时，Druid 会在元数据存储中放置一个 tombstone 标记，以防止其在重启时被重新加载。

已终止的 supervisor 仍保留在元数据存储中，其历史记录仍可获取。

#### URL {#url-17}

`POST` `/druid/indexer/v1/supervisor/{supervisorId}/terminate`

#### 响应 {#responses-17}

<Tabs :tabs='[{"label":"200 成功","value":"49"},{"label":"404 未找到","value":"50"}]'>

<TabItem value="49">


*成功终止 supervisor*

</TabItem>
<TabItem value="50">


*supervisor ID 无效或 supervisor 未在运行*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-17}

<Tabs :tabs='[{"label":"cURL","value":"51"},{"label":"HTTP","value":"52"}]'>

<TabItem value="51">


```shell
curl --request POST "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor/social_media/terminate"
```

</TabItem>
<TabItem value="52">


```HTTP
POST /druid/indexer/v1/supervisor/social_media/terminate HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-17}

<details>
  <summary>查看响应</summary>

  ```json
{
    "id": "social_media"
}
  ```
</details>

### 终止所有 supervisor {#terminate-all-supervisors}

终止所有 supervisor。已终止的 supervisor 仍保留在元数据存储中，其历史记录仍可获取。注意，即使没有可终止的 supervisor 或正在运行的 supervisor，此端点也会返回 HTTP `200 Success` 状态码。

#### URL {#url-18}

`POST` `/druid/indexer/v1/supervisor/terminateAll`

#### 响应 {#responses-18}

<Tabs :tabs='[{"label":"200 成功","value":"53"}]'>

<TabItem value="53">


*成功终止所有 supervisor*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-18}

<Tabs :tabs='[{"label":"cURL","value":"54"},{"label":"HTTP","value":"55"}]'>

<TabItem value="54">


```shell
curl --request POST "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor/terminateAll"
```

</TabItem>
<TabItem value="55">


```HTTP
POST /druid/indexer/v1/supervisor/terminateAll HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-18}

<details>
  <summary>查看响应</summary>

  ```json
{
    "status": "success"
}
  ```
</details>

### 提前交接 supervisor 的任务组 {#handoff-task-groups-for-a-supervisor-early}

提前触发 supervisor 指定任务组的交接。这是一个尽力而为的 API，不保证交接一定会执行。

#### URL {#url-19}

`POST` `/druid/indexer/v1/supervisor/{supervisorId}/taskGroups/handoff`

#### 响应 {#responses-19}

<Tabs :tabs='[{"label":"202 已接受","value":"1"},{"label":"404 未找到","value":"2"},{"label":"400 错误请求","value":"3"}]'>

<TabItem value="1">

*请求已接受，交接将在后台启动。*

</TabItem>
<TabItem value="2">

*supervisor ID 无效或 supervisor 未在运行。*

</TabItem>
<TabItem value="3">

*supervisor 不支持提前交接。*

</TabItem>
</Tabs>

#### 示例请求 {#sample-request-19}

以下示例演示如何为名为 `social_media` 的 supervisor 交接任务组，其任务组为：`1,2,3`。

<Tabs :tabs='[{"label":"cURL","value":"3"},{"label":"HTTP","value":"4"}]'>

<TabItem value="3">


```shell
curl --request POST "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/supervisor/social_media/taskGroups/handoff"
--header 'Content-Type: application/json'
--data-raw '{"taskGroupIds": [1, 2, 3]}'
```

</TabItem>
<TabItem value="4">


```HTTP
POST /druid/indexer/v1/supervisor/social_media/taskGroups/handoff HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json

{
  "taskGroupIds": [1, 2, 3],
}
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-19}

<details>
  <summary>202 Accepted</summary>

*空响应*

</details>

### 关闭 supervisor {#shut-down-a-supervisor}

关闭 supervisor。此端点已弃用，并将在未来版本中移除，请改用等效的[终止](#terminate-a-supervisor)端点。

#### URL {#url-20}

`POST` `/druid/indexer/v1/supervisor/{supervisorId}/shutdown`
