---
title: "请求日志"
sidebar_label: "请求日志"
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

# 请求日志

所有能够处理查询的 Apache&circledR; Druid 服务，都可以记录它们所处理的查询请求。
请求日志包含查询指标的相关信息，包括执行时间和内存使用情况。
你可以利用请求日志中的信息监控查询性能、定位瓶颈，并分析和改进慢查询。

请求日志默认是禁用的。
本文介绍如何配置 Druid 生成请求日志，以跟踪查询指标。

## 配置请求日志 {#configure-request-logging}

要启用请求日志，先确定要使用的请求日志记录器（request logger）类型，然后设置该类型特有的配置。

可用的请求日志记录器类型如下：

- `noop`：禁用请求日志，这是默认行为。
- [`file`](../configuration/index.md#file-request-logging)：将日志存储到磁盘。
- [`emitter`](../configuration/index.md#emitter-request-logging)：将请求记录到外部位置，该位置通过 emitter 进行配置。
- [`slf4j`](../configuration/index.md#slf4j-request-logging)：通过 SLF4J Java 日志 API 记录查询。
- [`filtered`](../configuration/index.md#filtered-request-logging)：按查询类型或执行时间过滤请求，再由委托的请求日志记录器记录过滤后的查询。
- [`composing`](../configuration/index.md#composing-request-logging)：将所有请求记录到多个请求日志记录器。
- [`switching`](../configuration/index.md#switching-request-logging)：将原生查询和 SQL 查询分别记录到不同的请求日志记录器。

在 `druid.request.logging.type` 中定义请求日志记录器的类型。
各类型请求日志记录器需要设置的属性，请参阅[请求日志配置](../configuration/index.md#request-logging)。
在 `common.runtime.properties` 文件中指定这些属性。
必须重启 Druid 才能使更改生效。

除非请求日志类型为 `emitter`，否则 Druid 会将结果存储在 Broker 日志中。
如果使用 emitter 请求日志，还必须配置指标发送（metrics emission）。

## 配置指标发送 {#configure-metrics-emission}

Druid 内置了多种 emitter，用于发送指标和告警。
要发送查询指标，请设置 `druid.request.logging.feed=emitter`，并在 `druid.emitter` 属性中定义 emitter 类型。

Druid 中可以使用以下任意一种 emitter：

- `noop`：禁用指标发送，这是默认行为。
- [`logging`](../configuration/index.md#logging-emitter-module)：将指标发送到 Log4j 2。关于如何为 Druid 配置 Log4j 2，请参阅[日志](../configuration/logging.md)。
- [`http`](../configuration/index.md#http-emitter-module)：向用户定义的端点发送 HTTP `POST` 请求，请求中包含 JSON 格式的指标。
- [`parametrized`](../configuration/index.md#parametrized-http-emitter-module)：工作方式与 `http` emitter 类似，但会根据事件 feed 微调接收方 URL。
- [`composing`](../configuration/index.md#composing-emitter-module)：将指标发送到多种类型的 emitter。
- [`graphite`](../configuration/index.md#graphite-emitter)：将指标发送到 [Graphite](https://graphiteapp.org/) Carbon 服务。

在 `common.runtime.properties` 文件中指定这些属性。
各类型指标 emitter 需要设置的属性，请参阅[指标 emitter 配置](../configuration/index.md#metrics-emitters)。
必须重启 Druid 才能使更改生效。


## 示例 {#example}

以下配置展示了如何启用请求日志，并将查询指标发送到端点 `http://example.com:8080/path`。
```
# Enable request logging and configure the emitter request logger
druid.request.logging.type=emitter
druid.request.logging.feed=myRequestLogFeed

# Enable metrics emission and tell Druid where to emit messages
druid.emitter=http
druid.emitter.http.recipientBaseUrl=http://example.com:8080/path

# Authenticate to the base URL, if needed
druid.emitter.http.basicAuthentication=username:password
```

下面是一个日志 emitter 输出示例：
```
[
    {
        "feed": "metrics",
        "timestamp": "2022-01-06T20:32:06.628Z",
        "service": "druid/broker",
        "host": "localhost:8082",
        "version": "2022.01.0-iap-SNAPSHOT",
        "metric": "sqlQuery/bytes",
        "value": 9351,
        "dataSource": "[wikipedia]",
        "id": "56e8317b-31cc-443d-b109-47f51b21d4c3",
        "nativeQueryIds": "[2b9cbced-11fc-4d78-a58c-c42863dff3c8]",
        "remoteAddress": "127.0.0.1",
        "success": "true"
    },
    {
        "feed": "myRequestLogFeed",
        "timestamp": "2022-01-06T20:32:06.585Z",
        "remoteAddr": "127.0.0.1",
        "service": "druid/broker",
        "sqlQueryContext":
        {
            "useApproximateCountDistinct": false,
            "sqlQueryId": "56e8317b-31cc-443d-b109-47f51b21d4c3",
            "useApproximateTopN": false,
            "useCache": false,
            "sqlOuterLimit": 101,
            "populateCache": false,
            "nativeQueryIds": "[2b9cbced-11fc-4d78-a58c-c42863dff3c8]"
        },
        "queryStats":
        {
            "sqlQuery/time": 43,
            "sqlQuery/planningTimeMs": 5,
            "sqlQuery/bytes": 9351,
            "success": true,
            "context":
            {
                "useApproximateCountDistinct": false,
                "sqlQueryId": "56e8317b-31cc-443d-b109-47f51b21d4c3",
                "useApproximateTopN": false,
                "useCache": false,
                "sqlOuterLimit": 101,
                "populateCache": false,
                "nativeQueryIds": "[2b9cbced-11fc-4d78-a58c-c42863dff3c8]"
            },
            "identity": "allowAll"
        },
        "query": null,
        "host": "localhost:8082",
        "sql": "SELECT * FROM wikipedia WHERE cityName = 'Buenos Aires'"
    },
    {
        "feed": "myRequestLogFeed",
        "timestamp": "2022-01-06T20:32:07.652Z",
        "remoteAddr": "",
        "service": "druid/broker",
        "sqlQueryContext":
        {},
        "queryStats":
        {
            "query/time": 16,
            "query/bytes": -1,
            "success": true,
            "identity": "allowAll"
        },
        "query":
        {
            "queryType": "scan",
            "dataSource":
            {
                "type": "table",
                "name": "wikipedia"
            },
            "intervals":
            {
                "type": "intervals",
                "intervals":
                [
                    "-146136543-09-08T08:23:32.096Z/146140482-04-24T15:36:27.903Z"
                ]
            },
            "virtualColumns":
            [
                {
                    "type": "expression",
                    "name": "v0",
                    "expression": "'Buenos Aires'",
                    "outputType": "STRING"
                }
            ],
            "resultFormat": "compactedList",
            "batchSize": 20480,
            "limit": 101,
            "filter":
            {
                "type": "selector",
                "dimension": "cityName",
                "value": "Buenos Aires",
                "extractionFn": null
            },
            "columns":
            [
                "__time",
                "added",
                "channel",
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
                "user",
                "v0"
            ],
            "context":
            {
                "populateCache": false,
                "queryId": "62e3d373-6e50-41b4-873b-1e56347c2950",
                "sqlOuterLimit": 101,
                "sqlQueryId": "cbb3d519-aee9-4566-8920-dbbeab6269f5",
                "useApproximateCountDistinct": false,
                "useApproximateTopN": false,
                "useCache": false
            },
            "descending": false,
            "granularity":
            {
                "type": "all"
            }
        },
        "host": "localhost:8082",
        "sql": null
    },
    ...
]
``` 

## 了解更多 {#learn-more}

更多信息请参阅以下主题。
* [查询指标](metrics.md#query-metrics)
* [请求日志配置](../configuration/index.md#request-logging)
* [指标 emitter 配置](../configuration/index.md#metrics-emitters)
