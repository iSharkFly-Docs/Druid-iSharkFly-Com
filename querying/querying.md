---
title: "原生查询"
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

# 原生查询

:::info
 Apache&circledR; Druid 支持两种查询语言：[Druid SQL](sql.md) 和[原生查询](querying.md)。
 本文介绍原生查询语言。关于 Druid SQL 在运行 SQL 查询时如何选择要使用的原生查询类型，
 请参阅 [SQL 文档](sql-translation.md#query-types)。
:::

Druid 中的原生查询是 JSON 对象，通常发送给 Broker 或 Router 进程。可以像下面这样提交查询：

```bash
curl -X POST '<queryable_host>:<port>/druid/v2/?pretty' -H 'Content-Type:application/json' -H 'Accept:application/json' -d @<query_json_file>
```

:::info
 请将 `<queryable_host>:<port>` 替换为你系统中相应的地址和端口。例如，如果运行的是快速入门配置，请将 `<queryable_host>:<port>` 替换为 localhost:8888。
:::

你也可以直接在 Web 控制台的 Query 视图中输入原生查询。只需将原生查询粘贴到控制台中，编辑器就会切换到 JSON 模式。

![原生查询](../assets/native-queries-01.png "Native query")

Druid 的原生查询语言是基于 HTTP 的 JSON，不过社区的许多成员也贡献了其他语言的[客户端库](https://druid.apache.org/libraries.html)，可用来查询 Druid。

Content-Type/Accept 请求头也可以使用 'application/x-jackson-smile'。

```bash
curl -X POST '<queryable_host>:<port>/druid/v2/?pretty' -H 'Content-Type:application/json' -H 'Accept:application/x-jackson-smile' -d @<query_json_file>
```

:::info
 如果未提供 Accept 请求头，则默认使用 'Content-Type' 请求头的值。
:::

Druid 的原生查询相对底层，与内部执行计算的方式紧密对应。Druid 查询的设计目标是轻量且能非常快速地完成。
这意味着进行更复杂的分析或构建更复杂的可视化时，可能需要多个 Druid 查询。

尽管查询通常发送给 Broker 或 Router，但 [Historical](../design/historical.md) 进程以及正在运行流式摄取任务的
[Peon（任务 JVM）](../design/peons.md) 也可以接收查询。如果你想查询由特定进程提供服务的特定段的结果，这一点可能会很有用。

## 可用的查询 {#available-queries}

Druid 提供了多种查询类型，适用于各种用例。查询由各种 JSON 属性组成，Druid 针对不同用例提供不同类型的查询。各查询类型的文档介绍了可以设置的全部 JSON 属性。

### 聚合查询 {#aggregation-queries}

* [Timeseries](../querying/timeseriesquery.md)
* [TopN](../querying/topnquery.md)
* [GroupBy](../querying/groupbyquery.md)

### 元数据查询 {#metadata-queries}

* [TimeBoundary](../querying/timeboundaryquery.md)
* [SegmentMetadata](../querying/segmentmetadataquery.md)
* [DatasourceMetadata](../querying/datasourcemetadataquery.md)

### 其他查询 {#other-queries}

* [Scan](../querying/scan-query.md)
* [Search](../querying/searchquery.md)

## 应该使用哪种查询类型？ {#which-query-type-should-i-use}

对于聚合查询，如果有多种查询都能满足需求，我们通常建议尽可能使用 Timeseries 或 TopN，因为它们专门针对各自的用例做了优化。
如果两者都不合适，则应使用最灵活的 GroupBy 查询。

## 取消查询 {#query-cancellation}

可以使用查询的唯一标识符显式取消查询。如果在发起查询时设置了查询标识符，或者通过其他方式得知了该标识符，
就可以在 Broker 或 Router 上使用以下端点取消查询。

```sh
DELETE /druid/v2/{queryId}
```

例如，如果查询 ID 为 `abc123`，可以按如下方式取消查询：

```sh
curl -X DELETE "http://host:port/druid/v2/abc123"
```

## 查询错误 {#query-errors}

### 身份认证和授权失败 {#authentication-and-authorization-failures}

对于[启用了安全机制](../operations/auth.md)的 Druid 集群，如果身份认证失败，查询请求会返回 HTTP 401 响应码；如果授权失败，则返回 HTTP 403 响应码。

### 查询执行失败 {#query-execution-failures}

如果查询失败，Druid 会返回一个带有 HTTP 响应码的响应，以及一个结构如下的 JSON 对象：

```json
{
  "error" : "Query timeout",
  "errorMessage" : "Timeout waiting for task.",
  "errorClass" : "java.util.concurrent.TimeoutException",
  "host" : "druid1.example.com:8083"
}
```

响应中的字段如下：

|字段|描述|
|-----|-----------|
|error|定义明确的错误码（见下文）。|
|errorMessage|包含该错误更多信息的自由格式消息。可能为 null。|
|errorClass|导致该错误的异常类。可能为 null。|
|host|发生该错误的主机。可能为 null。|

`error` 字段可能出现的 Druid 错误码包括：

|错误码|HTTP 响应码|描述|
|----|-----------|-----------|
|`SQL parse failed`|400|仅适用于 SQL 查询。SQL 查询解析失败。|
|`Plan validation failed`|400|仅适用于 SQL 查询。SQL 查询校验失败。|
|`Resource limit exceeded`|400|查询超出了配置的资源限制（例如 groupBy 的 maxResults）。|
|`Query capacity exceeded`|429|由于提交查询时可用资源不足，查询执行失败。这里的资源可以是任何运行时资源，例如[查询调度器 lane 容量](../configuration/index.md#query-prioritization-and-laning)、合并缓冲区等。错误消息中应包含有关失败的更多详情。|
|`Unsupported operation`|501|查询尝试执行不受支持的操作。使用未记录在文档中的功能或未完整实现的扩展时，可能会出现这种情况。|
|`Query timeout`|504|查询超时。|
|`Query interrupted`|500|查询被中断，可能是由于 JVM 关闭。|
|`Query cancelled`|500|查询已通过取消查询 API 被取消。|
|`Truncated response context`|500|查询的中间响应上下文超出了 7KiB 的内置限制。<br/><br/>响应上下文是一种内部数据结构，Druid 服务器在相互发送查询结果时，用它来共享带外信息。它会被序列化到一个最大长度为 7KiB 的 HTTP 请求头中。当数据服务器（例如 Historical）发送给 Broker 的中间响应上下文超出该限制时，就会出现此错误。<br/><br/>响应上下文有多种用途，其中最可能产生较大上下文的是共享查询期间发生移动的段的详细信息。这意味着该错误可能表明，在 Broker 发出查询到 Historical 处理查询的这段时间内，有非常多的段发生了移动。在正常运行期间，这种情况应该极少发生，甚至根本不会发生。|
|`Unknown exception`|500|发生了其他异常。请查看 errorMessage 和 errorClass 了解详情，但请注意，这些字段的内容是自由格式的，可能会随版本变化。|

## 了解更多 {#learn-more}

要了解如何使用查询上下文参数，请参阅[设置查询上下文](./query-context.md)。
