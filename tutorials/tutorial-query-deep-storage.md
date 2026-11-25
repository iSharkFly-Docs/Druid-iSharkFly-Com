---
title: "教程：从深度存储查询"
sidebar_label: "从深度存储查询"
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

# 教程：从深度存储查询

从深度存储查询（query from deep storage）功能允许你查询只存储在深度存储中的段，与把所有数据都加载到 Historical 进程上相比，成本更低。代价是从深度存储查询可能需要更长的时间才能完成。

本教程将引导你加载示例数据、配置加载规则使并非所有段都加载到 Historical 服务上，然后从深度存储查询数据。如果你[启用了集中式数据源 schema](../configuration/index.md#centralized-datasource-schema-experimental)，即使 Historical 上没有任何可用的段，也可以查询只存在于深度存储中的数据源。

运行本教程中的查询时，请把 `ROUTER:PORT` 替换为 Router 进程的地址及其端口号。例如，在快速入门部署中使用 `localhost:8888`。

更多通用信息请参阅[从深度存储查询](../querying/query-from-deep-storage.md)。

如果你要在现有集群上试用此功能，请确保满足从深度存储查询的[前提条件](../querying/query-from-deep-storage.md#prerequisites)。

## 加载示例数据 {#load-example-data}

使用 **Load data**（加载数据）向导或以下 SQL 查询，摄取 Druid 自带的 `wikipedia` 示例数据源。如果使用向导，请确保把分区方式改为按小时分区。

按小时分区可以提供更细的段粒度，这样你就可以有选择地把段加载到 Historical 上，或者把它们保留在深度存储中。

<details>
<summary>显示查询</summary>

```sql
REPLACE INTO "wikipedia" OVERWRITE ALL
WITH "ext" AS (SELECT *
FROM TABLE(
  EXTERN(
    '{"type":"http","uris":["https://druid.apache.org/data/wikipedia.json.gz"]}',
    '{"type":"json"}'
  )
) EXTEND ("isRobot" VARCHAR, "channel" VARCHAR, "timestamp" VARCHAR, "flags" VARCHAR, "isUnpatrolled" VARCHAR, "page" VARCHAR, "diffUrl" VARCHAR, "added" BIGINT, "comment" VARCHAR, "commentLength" BIGINT, "isNew" VARCHAR, "isMinor" VARCHAR, "delta" BIGINT, "isAnonymous" VARCHAR, "user" VARCHAR, "deltaBucket" BIGINT, "deleted" BIGINT, "namespace" VARCHAR, "cityName" VARCHAR, "countryName" VARCHAR, "regionIsoCode" VARCHAR, "metroCode" BIGINT, "countryIsoCode" VARCHAR, "regionName" VARCHAR))
SELECT
  TIME_PARSE("timestamp") AS "__time",
  "isRobot",
  "channel",
  "flags",
  "isUnpatrolled",
  "page",
  "diffUrl",
  "added",
  "comment",
  "commentLength",
  "isNew",
  "isMinor",
  "delta",
  "isAnonymous",
  "user",
  "deltaBucket",
  "deleted",
  "namespace",
  "cityName",
  "countryName",
  "regionIsoCode",
  "metroCode",
  "countryIsoCode",
  "regionName"
FROM "ext"
PARTITIONED BY HOUR
```

</details>

## 配置加载规则 {#configure-a-load-rule}

该加载规则让 Druid 把落在以下时间间隔内的所有段只保留在深度存储中：

```
2016-06-27T00:00:00.000Z/2016-06-27T02:59:00.000Z
```

该规则的 JSON 形式如下：

```json
[
  {
    "interval": "2016-06-27T00:00:00.000Z/2016-06-27T02:59:00.000Z",
    "tieredReplicants": {},
    "useDefaultTierForNull": false,
    "type": "loadByInterval"
  }
]
```

其余的段使用集群的默认加载规则。对于快速入门来说，这意味着其他所有段都会加载到 Historical 进程上。

你可以通过 API 或 Druid 控制台配置加载规则。要通过 Druid 控制台配置，请依次进入 **Datasources > Actions 列中的 ... > Edit retention rules**，然后把上面提供的 JSON 粘贴到 JSON 标签页中：

![](../en/assets/tutorial-query-deepstorage-retention-rule.png)


### 验证副本因子 {#verify-the-replication-factor}

只能从深度存储获取的段，在 Druid 系统表中的 `replication_factor` 为 0。你可以使用以下查询验证加载规则是否按预期生效：

```sql
SELECT "segment_id", "replication_factor", "num_replicas"  FROM sys."segments" WHERE datasource = 'wikipedia'
```

你也可以在 Druid 控制台的 **Segments** 视图中查看 **Replication factor** 列进行验证。

注意，在 Druid 处理保留规则期间，副本数和副本因子可能会暂时不一致。

## 从深度存储查询 {#query-from-deep-storage}

现在已经有一些段只能从深度存储获取，运行以下查询：

```sql
SELECT page FROM wikipedia WHERE __time <  TIMESTAMP'2016-06-27 00:10:00' LIMIT 10
```

要异步运行此查询，请通过查询上下文指定 `ASYNC` 执行模式。
在查询之前使用 SET 语句设置该查询上下文参数。

例如，运行以下 curl 命令：

```
curl --location 'http://localhost:8888/druid/v2/sql/statements' \
--header 'Content-Type: application/json' \
--data '{
  "query": "SET executionMode = '\''ASYNC'\''; SELECT page FROM wikipedia WHERE __time < TIMESTAMP '\''2016-06-27 00:10:00'\'' LIMIT 10"
}'
```

该查询查找时间戳早于 `00:10:00` 的记录。根据之前配置的加载规则，这些数据只能从深度存储获取。

通过 API 提交从深度存储查询的请求后，你会得到以下响应：

<details>
<summary>显示响应</summary>

```json
{
    "queryId": "query-6888b6f6-e597-456c-9004-222b05b97051",
    "state": "ACCEPTED",
    "createdAt": "2023-07-28T21:59:02.334Z",
    "schema": [
        {
            "name": "page",
            "type": "VARCHAR",
            "nativeType": "STRING"
        }
    ],
    "durationMs": -1
}
```

请务必记下 `queryID`，后续与该查询交互时需要用到它。

</details>

作为对比，如果把该查询提交到 Druid SQL 的常规端点 `POST /sql`：

```
curl --location 'http://localhost:8888/druid/v2/sql/' \
--header 'Content-Type: application/json' \
--data '{
  "query": "SET executionMode = '\''ASYNC'\''; SELECT page FROM wikipedia WHERE __time < TIMESTAMP '\''2016-06-27 00:10:00'\'' LIMIT 10"
}'
```

返回的响应为空，因为 Historical 上没有与该查询匹配的记录。

## 获取查询状态 {#get-query-status}

把 `:queryId` 替换为你的查询 ID，然后运行以下 curl 命令获取查询状态：

```
curl --location --request GET 'http://localhost:8888/druid/v2/sql/statements/:queryId' \
--header 'Content-Type: application/json' \
```


### 运行中查询的响应 {#response-for-a-running-query}

运行中查询的响应与提交查询时的响应相同，只是 `state` 为 `RUNNING` 而不是 `ACCEPTED`。

### 已完成查询的响应 {#response-for-a-completed-query}

成功的查询还会返回一个 `pages` 对象，其中包括页码（`id`）、每页行数（`numRows`）以及页大小（`sizeInBytes`）。获取结果时，你可以把页码作为参数传入，以缩小返回结果的范围。

注意，为简洁起见，`sampleRecords` 已被截断。

<details>
<summary>显示响应</summary>

```json
{
    "queryId": "query-6888b6f6-e597-456c-9004-222b05b97051",
    "state": "SUCCESS",
    "createdAt": "2023-07-28T21:59:02.334Z",
    "schema": [
        {
            "name": "page",
            "type": "VARCHAR",
            "nativeType": "STRING"
        }
    ],
    "durationMs": 87351,
    "result": {
        "numTotalRows": 152,
        "totalSizeInBytes": 9036,
        "dataSource": "__query_select",
        "sampleRecords": [
            [
                "Salo Toraut"
            ],
            [
                "利用者:ワーナー成増/放送ウーマン賞"
            ],
            [
                "Bailando 2015"
            ],
            ...
            ...
            ...
        ],
        "pages": [
            {
                "id": 0,
                "numRows": 152,
                "sizeInBytes": 9036
            }
        ]
    }
}
```

</details>

## 获取查询结果 {#get-query-results}

把 `:queryId` 替换为你的查询 ID，然后运行以下 curl 命令获取查询结果：

```
curl --location 'http://ROUTER:PORT/druid/v2/sql/statements/:queryId'
```

注意，为简洁起见，响应已被截断。

<details>
<summary>显示响应</summary>

```json
[
    {
        "page": "Salo Toraut"
    },
    {
        "page": "利用者:ワーナー成増/放送ウーマン賞"
    },
    {
        "page": "Bailando 2015"
    },
    ...
    ...
    ...
]
```

</details>

## 延伸阅读 {#further-reading}

* [从深度存储查询](../querying/query-from-deep-storage.md)
* [从深度存储查询 API 参考](../api-reference/sql-api.md#query-from-deep-storage)
