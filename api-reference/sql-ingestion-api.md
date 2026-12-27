---
title: "基于 SQL 的摄取 API"
sidebar_label: "基于 SQL 的摄取"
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

# 基于 SQL 的摄取 API

:::info
 本页介绍使用[多阶段查询（MSQ）任务引擎](../multi-stage-query/index.md)进行的基于 SQL 的批量摄取。
 请参阅[摄取方法](../ingestion/index.md#batch)表，以确定哪种摄取方法适合你。
:::

Web 控制台中的 **Query** 视图为多阶段查询任务引擎（MSQ 任务引擎）和多阶段查询架构提供了友好的使用体验。如果你不需要编程接口，我们建议使用 Web 控制台。

在使用 MSQ 任务引擎的 API 时，你要执行的操作决定了所使用的端点：

- `/druid/v2/sql/task`：提交用于摄取的查询。
- `/druid/indexer/v1/task`：与查询交互，包括获取查询的状态或详细信息，或取消查询。本页介绍可与 MSQ 任务引擎配合使用的若干 Overlord 任务 API。有关 Druid API 的信息，请参阅 [Druid API 参考](../ingestion/tasks.md)。

本文中，`http://ROUTER_IP:ROUTER_PORT` 是 Router 服务地址和端口的占位符。请将其替换为你的部署信息。例如，快速入门部署请使用 `http://localhost:8888`。

## 提交查询 {#submit-a-query}

将查询提交给 MSQ 任务引擎。

`/druid/v2/sql/task` 端点接受以下内容：

- 使用 `query`、`context` 和 `parameters` 字段的 [JSON over HTTP 形式的 SQL 请求](sql-api.md#request-body)。该端点会忽略 `resultFormat`、`header`、`typesHeader` 和 `sqlTypesHeader` 字段。
- [INSERT](../multi-stage-query/reference.md#insert) 和 [REPLACE](../multi-stage-query/reference.md#replace) 语句。
- 作为批量任务运行的 SELECT 查询。SELECT 查询结果由 controller 从 worker 收集，并以数组的数组形式写入[任务报告](#get-the-report-for-a-query-task)。

### URL {#url}

`POST` `/druid/v2/sql/task`

### 响应 {#responses}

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

---

### 请求示例 {#sample-request}

以下示例展示了一个从外部 JSON 源获取数据并将其插入名为 `wikipedia` 的表中的查询。
该示例指定了两个查询上下文参数：

- `maxNumTasks=3`：将最大并行任务数限制为 3。
- `finalizeAggregations=false`：确保 Druid 在摄取期间保存聚合的中间类型。更多信息请参阅 [Rollup](../multi-stage-query/concepts.md#rollup)。


<Tabs :tabs='[{"label":"HTTP","value":"4"},{"label":"cURL","value":"5"},{"label":"Python","value":"6"}]'>

<TabItem value="4">

```HTTP
POST /druid/v2/sql/task HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json

{
  "query": "SET maxNumTasks=3;\nSET finalizeAggregations=false;\nINSERT INTO wikipedia\nSELECT\n  TIME_PARSE(\"timestamp\") AS __time,\n  *\nFROM TABLE(\n  EXTERN(\n    '{\"type\": \"http\", \"uris\": [\"https://druid.apache.org/data/wikipedia.json.gz\"]}',\n    '{\"type\": \"json\"}',\n    '[{\"name\": \"added\", \"type\": \"long\"}, {\"name\": \"channel\", \"type\": \"string\"}, {\"name\": \"cityName\", \"type\": \"string\"}, {\"name\": \"comment\", \"type\": \"string\"}, {\"name\": \"commentLength\", \"type\": \"long\"}, {\"name\": \"countryIsoCode\", \"type\": \"string\"}, {\"name\": \"countryName\", \"type\": \"string\"}, {\"name\": \"deleted\", \"type\": \"long\"}, {\"name\": \"delta\", \"type\": \"long\"}, {\"name\": \"deltaBucket\", \"type\": \"string\"}, {\"name\": \"diffUrl\", \"type\": \"string\"}, {\"name\": \"flags\", \"type\": \"string\"}, {\"name\": \"isAnonymous\", \"type\": \"string\"}, {\"name\": \"isMinor\", \"type\": \"string\"}, {\"name\": \"isNew\", \"type\": \"string\"}, {\"name\": \"isRobot\", \"type\": \"string\"}, {\"name\": \"isUnpatrolled\", \"type\": \"string\"}, {\"name\": \"metroCode\", \"type\": \"string\"}, {\"name\": \"namespace\", \"type\": \"string\"}, {\"name\": \"page\", \"type\": \"string\"}, {\"name\": \"regionIsoCode\", \"type\": \"string\"}, {\"name\": \"regionName\", \"type\": \"string\"}, {\"name\": \"timestamp\", \"type\": \"string\"}, {\"name\": \"user\", \"type\": \"string\"}]'\n  )\n)\nPARTITIONED BY DAY"
}
```

</TabItem>

<TabItem value="5">


```shell
curl --location --request POST 'http://ROUTER_IP:ROUTER_PORT/druid/v2/sql/task' \
  --header 'Content-Type: application/json' \
  --data '{
  "query": "SET maxNumTasks=3;\nSET finalizeAggregations=false;\nINSERT INTO wikipedia\nSELECT\n  TIME_PARSE(\"timestamp\") AS __time,\n  *\nFROM TABLE(\n  EXTERN(\n    '\''{\"type\": \"http\", \"uris\": [\"https://druid.apache.org/data/wikipedia.json.gz\"]}'\'',\n    '\''{\"type\": \"json\"}'\'',\n    '\''[{\"name\": \"added\", \"type\": \"long\"}, {\"name\": \"channel\", \"type\": \"string\"}, {\"name\": \"cityName\", \"type\": \"string\"}, {\"name\": \"comment\", \"type\": \"string\"}, {\"name\": \"commentLength\", \"type\": \"long\"}, {\"name\": \"countryIsoCode\", \"type\": \"string\"}, {\"name\": \"countryName\", \"type\": \"string\"}, {\"name\": \"deleted\", \"type\": \"long\"}, {\"name\": \"delta\", \"type\": \"long\"}, {\"name\": \"deltaBucket\", \"type\": \"string\"}, {\"name\": \"diffUrl\", \"type\": \"string\"}, {\"name\": \"flags\", \"type\": \"string\"}, {\"name\": \"isAnonymous\", \"type\": \"string\"}, {\"name\": \"isMinor\", \"type\": \"string\"}, {\"name\": \"isNew\", \"type\": \"string\"}, {\"name\": \"isRobot\", \"type\": \"string\"}, {\"name\": \"isUnpatrolled\", \"type\": \"string\"}, {\"name\": \"metroCode\", \"type\": \"string\"}, {\"name\": \"namespace\", \"type\": \"string\"}, {\"name\": \"page\", \"type\": \"string\"}, {\"name\": \"regionIsoCode\", \"type\": \"string\"}, {\"name\": \"regionName\", \"type\": \"string\"}, {\"name\": \"timestamp\", \"type\": \"string\"}, {\"name\": \"user\", \"type\": \"string\"}]'\''\n  )\n)\nPARTITIONED BY DAY"
}'
```

</TabItem>

<TabItem value="6">


```python
import json
import requests

url = "http://ROUTER_IP:ROUTER_PORT/druid/v2/sql/task"

payload = json.dumps({
  "query": "SET maxNumTasks=3;\nSET finalizeAggregations=false;\nINSERT INTO wikipedia\nSELECT\n  TIME_PARSE(\"timestamp\") AS __time,\n  *\nFROM TABLE(\n  EXTERN(\n    '{\"type\": \"http\", \"uris\": [\"https://druid.apache.org/data/wikipedia.json.gz\"]}',\n    '{\"type\": \"json\"}',\n    '[{\"name\": \"added\", \"type\": \"long\"}, {\"name\": \"channel\", \"type\": \"string\"}, {\"name\": \"cityName\", \"type\": \"string\"}, {\"name\": \"comment\", \"type\": \"string\"}, {\"name\": \"commentLength\", \"type\": \"long\"}, {\"name\": \"countryIsoCode\", \"type\": \"string\"}, {\"name\": \"countryName\", \"type\": \"string\"}, {\"name\": \"deleted\", \"type\": \"long\"}, {\"name\": \"delta\", \"type\": \"long\"}, {\"name\": \"deltaBucket\", \"type\": \"string\"}, {\"name\": \"diffUrl\", \"type\": \"string\"}, {\"name\": \"flags\", \"type\": \"string\"}, {\"name\": \"isAnonymous\", \"type\": \"string\"}, {\"name\": \"isMinor\", \"type\": \"string\"}, {\"name\": \"isNew\", \"type\": \"string\"}, {\"name\": \"isRobot\", \"type\": \"string\"}, {\"name\": \"isUnpatrolled\", \"type\": \"string\"}, {\"name\": \"metroCode\", \"type\": \"string\"}, {\"name\": \"namespace\", \"type\": \"string\"}, {\"name\": \"page\", \"type\": \"string\"}, {\"name\": \"regionIsoCode\", \"type\": \"string\"}, {\"name\": \"regionName\", \"type\": \"string\"}, {\"name\": \"timestamp\", \"type\": \"string\"}, {\"name\": \"user\", \"type\": \"string\"}]'\n  )\n)\nPARTITIONED BY DAY"
})
headers = {
  'Content-Type': 'application/json'
}

response = requests.post(url, headers=headers, data=payload)

print(response.text)

```

</TabItem>

</Tabs>

### 响应示例 {#sample-response}

<details>
  <summary>查看响应</summary>

```json
{
    "taskId": "query-431c4a18-9dde-4ec8-ab82-ec7fd17d5a4e",
    "state": "RUNNING"
}
```
</details>

**响应字段**

| 字段 | 描述 |
|---|---|
| `taskId` | Controller 任务 ID。你可以使用 Druid 标准的[任务 API](./tasks-api.md) 与该 controller 任务交互。 |
| `state` | 查询的初始状态。 |

## 获取查询任务的状态 {#get-the-status-for-a-query-task}

获取查询任务的状态。返回一个 JSON 对象，包含任务的状态码、运行器状态、任务类型、数据源以及其他相关元数据。

### URL {#url-1}

`GET` `/druid/indexer/v1/task/{taskId}/status`

### 响应 {#responses-1}

<Tabs :tabs='[{"label":"200 SUCCESS","value":"7"},{"label":"404 NOT FOUND","value":"8"}]'>

<TabItem value="7">


<br/>

*成功获取任务状态*

</TabItem>
<TabItem value="8">


<br/>

*找不到该 ID 对应的任务*

</TabItem>
</Tabs>

---

### 请求示例 {#sample-request-1}

以下示例展示如何获取 ID 为 `query-3dc0c45d-34d7-4b15-86c9-cdb2d3ebfc4e` 的任务的状态。

<Tabs :tabs='[{"label":"HTTP","value":"9"},{"label":"cURL","value":"10"},{"label":"Python","value":"11"}]'>

<TabItem value="9">

```HTTP
GET /druid/indexer/v1/task/query-3dc0c45d-34d7-4b15-86c9-cdb2d3ebfc4e/status HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>

<TabItem value="10">


```shell
curl --location --request GET 'http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/task/query-3dc0c45d-34d7-4b15-86c9-cdb2d3ebfc4e/status'
```

</TabItem>

<TabItem value="11">


```python
import requests

url = "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/task/query-3dc0c45d-34d7-4b15-86c9-cdb2d3ebfc4e/status"

payload={}
headers = {}

response = requests.post(url, headers=headers, data=payload)

print(response.text)
print(response.text)
```

</TabItem>

</Tabs>

### 响应示例 {#sample-response-1}

<details>
  <summary>查看响应</summary>

```json
{
  "task": "query-3dc0c45d-34d7-4b15-86c9-cdb2d3ebfc4e",
  "status": {
    "id": "query-3dc0c45d-34d7-4b15-86c9-cdb2d3ebfc4e",
    "groupId": "query-3dc0c45d-34d7-4b15-86c9-cdb2d3ebfc4e",
    "type": "query_controller",
    "createdTime": "2022-09-14T22:12:00.183Z",
    "queueInsertionTime": "1970-01-01T00:00:00.000Z",
    "statusCode": "RUNNING",
    "status": "RUNNING",
    "runnerStatusCode": "RUNNING",
    "duration": -1,
    "location": {
      "host": "localhost",
      "port": 8100,
      "tlsPort": -1
    },
    "dataSource": "kttm_simple",
    "errorMsg": null
  }
}
```
</details>

## 获取查询任务的报告 {#get-the-report-for-a-query-task}

获取查询的任务报告。
报告提供有关查询任务的详细信息，包括阶段、警告和错误等内容。

使用任务 API 查看报告时，请注意以下事项：

- 整个作业的任务报告与 `query_controller` 任务相关联。`query_worker` 任务没有自己的报告；它们的信息已合并到 controller 报告中。
- 任务启动过程中，任务报告 API 可能会暂时返回 `404 Not Found`。
- MSQ 任务引擎支持运行 SELECT 查询。SELECT 查询结果会以数组的数组形式写入任务报告的 `multiStageQuery.payload.results.results` 键中。普通 SELECT 查询（不含 INSERT 或 REPLACE）的行为和结果格式可能会发生变化。
- `multiStageQuery.payload.results.resultsTruncated` 表示报告结果是否已被截断，以防止报告体积过大。

有关报告中各字段的说明，请参阅[报告响应字段](#report-response-fields)。

### URL {#url-2}


`GET` `/druid/indexer/v1/task/{taskId}/reports`

### 响应 {#responses-2}

<Tabs :tabs='[{"label":"200 SUCCESS","value":"12"}]'>

<TabItem value="12">


<br/>

*成功获取任务报告*

</TabItem>
</Tabs>

---

### 请求示例 {#sample-request-2}

以下示例展示如何获取任务 ID 为 `query-3dc0c45d-34d7-4b15-86c9-cdb2d3ebfc4e` 的查询的报告。

<Tabs :tabs='[{"label":"HTTP","value":"13"},{"label":"cURL","value":"14"},{"label":"Python","value":"15"}]'>

<TabItem value="13">

```HTTP
GET /druid/indexer/v1/task/query-3dc0c45d-34d7-4b15-86c9-cdb2d3ebfc4e/reports HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>

<TabItem value="14">


```shell
curl --location --request GET 'http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/task/query-3dc0c45d-34d7-4b15-86c9-cdb2d3ebfc4e/reports'
```

</TabItem>

<TabItem value="15">


```python
import requests

url = "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/task/query-3dc0c45d-34d7-4b15-86c9-cdb2d3ebfc4e/reports"

headers = {}

response = requests.post(url, headers=headers, data=payload)

print(response.text)
print(response.text)
```

</TabItem>

</Tabs>

### 响应示例 {#sample-response-2}

以下响应展示了一个查询的报告示例。

<details>
<summary>查看响应</summary>

```json
{
  "multiStageQuery": {
    "type": "multiStageQuery",
    "taskId": "query-3dc0c45d-34d7-4b15-86c9-cdb2d3ebfc4e",
    "payload": {
      "status": {
        "status": "SUCCESS",
        "startTime": "2022-09-14T22:12:09.266Z",
        "durationMs": 28227,
        "workers": {
          "0": [
            {
              "workerId": "query-3dc0c45d-34d7-4b15-86c9-cdb2d3ebfc4e-worker0_0",
              "state": "SUCCESS",
              "durationMs": 15511,
              "pendingMs": 137
            }
          ]
        },
        "pendingTasks": 0,
        "runningTasks": 2,
        "segmentLoadWaiterStatus": {
          "state": "SUCCESS",
          "dataSource": "kttm_simple",
          "startTime": "2022-09-14T23:12:09.266Z",
          "duration": 15,
          "totalSegments": 1,
          "usedSegments": 1,
          "precachedSegments": 0,
          "onDemandSegments": 0,
          "pendingSegments": 0,
          "unknownSegments": 0
        },
        "segmentReport": {
          "shardSpec": "NumberedShardSpec",
          "details": "Cannot use RangeShardSpec, RangedShardSpec only supports string CLUSTER BY keys. Using NumberedShardSpec instead."
        }
      },
      "stages": [
        {
          "stageNumber": 0,
          "definition": {
            "id": "71ecb11e-09d7-42f8-9225-1662c8e7e121_0",
            "input": [
              {
                "type": "external",
                "inputSource": {
                  "type": "http",
                  "uris": [
                    "https://static.imply.io/example-data/kttm-v2/kttm-v2-2019-08-25.json.gz"
                  ],
                  "httpAuthenticationUsername": null,
                  "httpAuthenticationPassword": null
                },
                "inputFormat": {
                  "type": "json",
                  "flattenSpec": null,
                  "featureSpec": {},
                  "keepNullColumns": false
                },
                "signature": [
                  {
                    "name": "timestamp",
                    "type": "STRING"
                  },
                  {
                    "name": "agent_category",
                    "type": "STRING"
                  },
                  {
                    "name": "agent_type",
                    "type": "STRING"
                  }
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
                "resultFormat": "compactedList",
                "columns": [
                  "agent_category",
                  "agent_type",
                  "timestamp"
                ],
                "context": {
                  "finalize": false,
                  "finalizeAggregations": false,
                  "groupByEnableMultiValueUnnesting": false,
                  "scanSignature": "[{\"name\":\"agent_category\",\"type\":\"STRING\"},{\"name\":\"agent_type\",\"type\":\"STRING\"},{\"name\":\"timestamp\",\"type\":\"STRING\"}]",
                  "sqlInsertSegmentGranularity": "{\"type\":\"all\"}",
                  "sqlQueryId": "3dc0c45d-34d7-4b15-86c9-cdb2d3ebfc4e",
                  "sqlReplaceTimeChunks": "all"
                },
                "granularity": {
                  "type": "all"
                }
              }
            },
            "signature": [
              {
                "name": "__boost",
                "type": "LONG"
              },
              {
                "name": "agent_category",
                "type": "STRING"
              },
              {
                "name": "agent_type",
                "type": "STRING"
              },
              {
                "name": "timestamp",
                "type": "STRING"
              }
            ],
            "shuffleSpec": {
              "type": "targetSize",
              "clusterBy": {
                "columns": [
                  {
                    "columnName": "__boost"
                  }
                ]
              },
              "targetSize": 3000000
            },
            "maxWorkerCount": 1,
            "shuffleCheckHasMultipleValues": true
          },
          "phase": "FINISHED",
          "workerCount": 1,
          "partitionCount": 1,
          "startTime": "2022-09-14T22:12:11.663Z",
          "duration": 19965,
          "sort": true
        },
        {
          "stageNumber": 1,
          "definition": {
            "id": "71ecb11e-09d7-42f8-9225-1662c8e7e121_1",
            "input": [
              {
                "type": "stage",
                "stage": 0
              }
            ],
            "processor": {
              "type": "segmentGenerator",
              "dataSchema": {
                "dataSource": "kttm_simple",
                "timestampSpec": {
                  "column": "__time",
                  "format": "millis",
                  "missingValue": null
                },
                "dimensionsSpec": {
                  "dimensions": [
                    {
                      "type": "string",
                      "name": "timestamp",
                      "multiValueHandling": "SORTED_ARRAY",
                      "createBitmapIndex": true
                    },
                    {
                      "type": "string",
                      "name": "agent_category",
                      "multiValueHandling": "SORTED_ARRAY",
                      "createBitmapIndex": true
                    },
                    {
                      "type": "string",
                      "name": "agent_type",
                      "multiValueHandling": "SORTED_ARRAY",
                      "createBitmapIndex": true
                    }
                  ],
                  "dimensionExclusions": [
                    "__time"
                  ],
                  "includeAllDimensions": false
                },
                "metricsSpec": [],
                "granularitySpec": {
                  "type": "arbitrary",
                  "queryGranularity": {
                    "type": "none"
                  },
                  "rollup": false,
                  "intervals": [
                    "-146136543-09-08T08:23:32.096Z/146140482-04-24T15:36:27.903Z"
                  ]
                },
                "transformSpec": {
                  "filter": null,
                  "transforms": []
                }
              },
              "columnMappings": [
                {
                  "queryColumn": "timestamp",
                  "outputColumn": "timestamp"
                },
                {
                  "queryColumn": "agent_category",
                  "outputColumn": "agent_category"
                },
                {
                  "queryColumn": "agent_type",
                  "outputColumn": "agent_type"
                }
              ],
              "tuningConfig": {
                "maxNumWorkers": 1,
                "maxRowsInMemory": 100000,
                "rowsPerSegment": 3000000
              }
            },
            "signature": [],
            "maxWorkerCount": 1
          },
          "phase": "FINISHED",
          "workerCount": 1,
          "partitionCount": 1,
          "startTime": "2022-09-14T22:12:31.602Z",
          "duration": 5891
        }
      ],
      "counters": {
        "0": {
          "0": {
            "input0": {
              "type": "channel",
              "rows": [
                465346
              ],
              "files": [
                1
              ],
              "totalFiles": [
                1
              ]
            },
            "output": {
              "type": "channel",
              "rows": [
                465346
              ],
              "bytes": [
                43694447
              ],
              "frames": [
                7
              ]
            },
            "shuffle": {
              "type": "channel",
              "rows": [
                465346
              ],
              "bytes": [
                41835307
              ],
              "frames": [
                73
              ]
            },
            "sortProgress": {
              "type": "sortProgress",
              "totalMergingLevels": 3,
              "levelToTotalBatches": {
                "0": 1,
                "1": 1,
                "2": 1
              },
              "levelToMergedBatches": {
                "0": 1,
                "1": 1,
                "2": 1
              },
              "totalMergersForUltimateLevel": 1,
              "progressDigest": 1
            }
          }
        },
        "1": {
          "0": {
            "input0": {
              "type": "channel",
              "rows": [
                465346
              ],
              "bytes": [
                41835307
              ],
              "frames": [
                73
              ]
            },
            "segmentGenerationProgress": {
              "type": "segmentGenerationProgress",
              "rowsProcessed": 465346,
              "rowsPersisted": 465346,
              "rowsMerged": 465346
            }
          }
        }
      }
    }
  }
}
```

</details>

### 报告响应字段 {#report-response-fields}

下表描述了使用 `/druid/indexer/v1/task/{taskId}/reports` 端点获取 MSQ 任务引擎报告时的响应字段：

| 字段 | 描述 |
|---|---|
| `multiStageQuery.taskId` | Controller 任务 ID。 |
| `multiStageQuery.payload.status` | 查询状态容器。 |
| `multiStageQuery.payload.status.status` | RUNNING、SUCCESS 或 FAILED。 |
| `multiStageQuery.payload.status.startTime` | 查询的开始时间，ISO 格式。仅在查询已开始运行后存在。 |
| `multiStageQuery.payload.status.durationMs` | 查询开始运行后经过的毫秒数。-1 表示查询尚未开始运行。 |
| `multiStageQuery.payload.status.workers` | Controller 任务的 worker。|
| `multiStageQuery.payload.status.workers.<workerNumber>` | worker 任务数组，包括重试。 |
| `multiStageQuery.payload.status.workers.<workerNumber>[].workerId` | worker 任务的 ID。| |
| `multiStageQuery.payload.status.workers.<workerNumber>[].status` | RUNNING、SUCCESS 或 FAILED。|
| `multiStageQuery.payload.status.workers.<workerNumber>[].durationMs` | 从首次请求 worker 任务到其完成之间经过的毫秒数。对于状态为 RUNNING 的 worker 任务，该值为 -1。|
| `multiStageQuery.payload.status.workers.<workerNumber>[].pendingMs` | 从首次请求 worker 任务到其完全开始 RUNNING 之间经过的毫秒数。实际工作时间可以通过 `actualWorkTimeMS = durationMs - pendingMs` 计算。|
| `multiStageQuery.payload.status.pendingTasks` | 尚未完全启动的任务数。-1 表示该数字当前未知。 |
| `multiStageQuery.payload.status.runningTasks` | 当前正在运行的任务数。由于包含 controller，该值至少为 1。 |
| `multiStageQuery.payload.status.segmentLoadStatus` | 段加载容器。仅在段发布后存在。 |
| `multiStageQuery.payload.status.segmentLoadStatus.state` | INIT、WAITING、SUCCESS、FAILED 或 TIMED_OUT 之一。 |
| `multiStageQuery.payload.status.segmentLoadStatus.startTime` | controller 开始等待段加载完成的时间。 |
| `multiStageQuery.payload.status.segmentLoadStatus.duration` | controller 等待段加载的时长，单位为毫秒。 |
| `multiStageQuery.payload.status.segmentLoadStatus.totalSegments` | 作业生成的段总数。包括墓碑段（如有）。 |
| `multiStageQuery.payload.status.segmentLoadStatus.usedSegments` | 根据加载规则被标记为已使用的段数。未使用的段可以随时被清理。 |
| `multiStageQuery.payload.status.segmentLoadStatus.precachedSegments` | 根据加载规则被标记为预缓存并由 Historical 提供服务的段数。 |
| `multiStageQuery.payload.status.segmentLoadStatus.onDemandSegments` | 根据加载规则，未加载到任何 Historical 上的段数。 |
| `multiStageQuery.payload.status.segmentLoadStatus.pendingSegments` | 仍待加载的段数。 |
| `multiStageQuery.payload.status.segmentLoadStatus.unknownSegments` | 状态未知的段数。 |
| `multiStageQuery.payload.status.segmentReport` | 段报告。仅当查询为摄取时存在。 |
| `multiStageQuery.payload.status.segmentReport.shardSpec` | 包含所选的分片规范。 |
| `multiStageQuery.payload.status.segmentReport.details` | 包含所选分片规范的进一步说明。 |
| `multiStageQuery.payload.status.errorReport` | 错误对象。仅在出错时存在。 |
| `multiStageQuery.payload.status.errorReport.taskId` | 报告错误的任务（如已知）。可能是 controller 任务或 worker 任务。 |
| `multiStageQuery.payload.status.errorReport.host` | 报告错误的任务的主机名和端口（如已知）。 |
| `multiStageQuery.payload.status.errorReport.stageNumber` | 如果错误发生在某个特定阶段的执行过程中，则为报告错误的阶段编号。 |
| `multiStageQuery.payload.status.errorReport.error` | 错误对象。至少包含 `errorCode`，并可能包含[错误码表](../multi-stage-query/reference.md#error-codes)中描述的其他字段。出错时始终存在。 |
| `multiStageQuery.payload.status.errorReport.error.errorCode` | [错误码表](../multi-stage-query/reference.md#error-codes)中的一个错误码。出错时始终存在。 |
| `multiStageQuery.payload.status.errorReport.error.errorMessage` | 面向用户的错误消息。即使出错，也不一定存在。 |
| `multiStageQuery.payload.status.errorReport.exceptionStackTrace` | 如果错误由服务端异常引起，则为字符串形式的 Java 堆栈跟踪。 |
| `multiStageQuery.payload.stages` | 查询阶段数组。 |
| `multiStageQuery.payload.stages[].stageNumber` | 每个阶段都有一个编号，用于与其他阶段区分。 |
| `multiStageQuery.payload.stages[].phase` | NEW、READING_INPUT、POST_READING、RESULTS_COMPLETE 或 FAILED 之一。仅在阶段已开始后存在。 |
| `multiStageQuery.payload.stages[].workerCount` | 该阶段运行所在的并行任务数。仅在阶段已开始后存在。 |
| `multiStageQuery.payload.stages[].partitionCount` | 该阶段生成的输出分区数。仅在阶段已开始并已计算其输出分区数后存在。 |
| `multiStageQuery.payload.stages[].startTime` | 该阶段的开始时间。仅在阶段已开始后存在。 |
| `multiStageQuery.payload.stages[].duration` | 该阶段已运行的毫秒数。仅在阶段已开始后存在。 |
| `multiStageQuery.payload.stages[].sort` | 若该阶段在执行中包含排序，则为 `true` 的布尔值。 |
| `multiStageQuery.payload.stages[].definition` | 定义该阶段执行内容的对象。 |
| `multiStageQuery.payload.stages[].definition.id` | 该阶段的唯一标识符。 |
| `multiStageQuery.payload.stages[].definition.input` | 该阶段拥有的输入数组。 |
| `multiStageQuery.payload.stages[].definition.broadcast` | 被广播的输入索引数组。仅在存在被广播的输入时存在。 |
| `multiStageQuery.payload.stages[].definition.processor` | 定义处理器逻辑的对象。 |
| `multiStageQuery.payload.stages[].definition.signature` | 该阶段的输出签名。 |

## 取消查询任务 {#cancel-a-query-task}

取消查询任务。
返回一个 JSON 对象，其中包含成功取消的任务 ID。

### URL {#url-3}

`POST` `/druid/indexer/v1/task/{taskId}/shutdown`

### 响应 {#responses-3}

<Tabs :tabs='[{"label":"200 SUCCESS","value":"16"},{"label":"404 NOT FOUND","value":"17"}]'>

<TabItem value="16">


<br/>

*成功关闭任务*

</TabItem>
<TabItem value="17">


<br/>

*找不到该 ID 对应的任务，或任务已不再运行*

</TabItem>
</Tabs>

---

### 请求示例 {#sample-request-3}

以下示例展示如何取消 ID 为 `query-655efe33-781a-4c50-ae84-c2911b42d63c` 的查询任务。

<Tabs :tabs='[{"label":"HTTP","value":"18"},{"label":"cURL","value":"19"},{"label":"Python","value":"20"}]'>

<TabItem value="18">


```HTTP
POST /druid/indexer/v1/task/query-655efe33-781a-4c50-ae84-c2911b42d63c/shutdown HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>

<TabItem value="19">


```shell
curl --location --request POST 'http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/task/query-655efe33-781a-4c50-ae84-c2911b42d63c/shutdown'
```

</TabItem>

<TabItem value="20">


```python
import requests

url = "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/task/query-655efe33-781a-4c50-ae84-c2911b42d63c/shutdown"

payload = {}
headers = {}

response = requests.post(url, headers=headers, data=payload)

print(response.text)
print(response.text)
```

</TabItem>

</Tabs>

### 响应示例 {#sample-response-3}

以下响应展示了被取消任务的 ID。

```json
{
    "task": "query-655efe33-781a-4c50-ae84-c2911b42d63c"
}
```
