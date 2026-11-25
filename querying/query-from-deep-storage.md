---
title: "从深度存储查询"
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

# 从深度存储查询

Druid 可以查询仅存储在深度存储中的段。从深度存储查询比查询已加载到 Historical 进程上的段要慢，但对于访问频率较低、或者不需要 Druid 常规查询那样低延迟结果的数据来说，它是一个很好的工具。从深度存储查询可以扩大可供查询的数据范围，而无需为了容纳更多段而扩容 Historical 进程。

## 前提条件 {#prerequisites}

要能够被查询，数据源必须满足以下条件之一：

- 数据源中至少有一个段已加载到 Historical 服务上，以便 Druid 规划查询。这个段可以是该数据源中的任意段。如果数据源在 Druid 控制台中可见，就说明它至少有一个段位于 Historical 服务上。
- 你已启用集中式数据源 schema 功能。更多信息参见[集中式数据源 schema](../configuration/index.md#centralized-datasource-schema-experimental)。

如果你使用集中式数据源 schema，那么对于在启用该功能之前创建的数据源，还需要一个额外步骤才能让它支持从深度存储查询：需要把段从深度存储加载到 Historical 上，以便在元数据数据库中回填 schema。你可以加载仅存在于深度存储中的部分或全部段。如果没有加载全部段，那些只存在于未加载段中的维度就不会出现在可查询的数据源 schema 中，也就无法从深度存储查询。也就是说，只有元数据数据库中段 schema 里存在的维度才可以查询。该过程完成后，你可以从 Historical 上卸载所有段，只在深度存储中保留数据。

## 仅在深度存储中保留段 {#keep-segments-in-deep-storage-only}

摄取到 Druid 中的任何数据都已经存储在深度存储中，因此从这个角度来说无需任何额外配置。不过，要享受从深度存储查询带来的成本节省，需要确保并非所有段都被加载到 Historical 进程上。如果你使用集中式数据源 schema，数据源可以只保留在深度存储中，同时仍然可以查询。

要管理哪些段仅保留在深度存储中、哪些段加载到 Historical 进程上，请配置[加载规则](../operations/rule-configuration.md#load-rules)。

让段仅保留在深度存储中最简单的方法，是显式配置不加载到 Historical 进程上的段。将 `tieredReplicants` 设置为空数组，并将 `useDefaultTierForNull` 设置为 `false`。例如，为某个数据源配置如下规则：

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

那么落在指定时间间隔内的任何段都只存在于深度存储中。不在该时间间隔内的段将使用集群默认的加载规则或你配置的其他加载规则。

要通过 Druid 控制台配置加载规则，请进入 **Datasources > Actions 列中的 ... > Edit retention rules**，然后将上面的 JSON 粘贴到 JSON 选项卡中：

![Druid 控制台中编辑保留规则的 JSON 选项卡](../en/assets/tutorial-query-deepstorage-retention-rule.png)


你可以通过查询 Druid 元数据表来确认某个段没有加载到任何 Historical tier 上：

```sql
SELECT "segment_id", "replication_factor" FROM sys."segments" WHERE "replication_factor" = 0 AND "datasource" = YOUR_DATASOURCE
```

`replication_factor` 为 `0` 的段没有分配给任何 Historical tier。针对这些段的查询会直接在深度存储中的段上运行。

你也可以通过 Druid 控制台确认这一点：在 **Segments** 页面查看 **Replication factor** 列。

注意，在 Druid 处理加载规则期间，实际副本数可能会暂时与副本因子不一致。

## 运行从深度存储查询 {#run-a-query-from-deep-storage}

### 提交查询 {#submit-a-query}

你可以通过 `POST /sql/statements` API 或 Druid 控制台提交查询，从深度存储查询数据。Druid 使用多阶段查询（MSQ）任务引擎执行该查询。

要运行从深度存储查询，请使用 POST 方法将查询发送给 Router：

```
POST https://ROUTER:8888/druid/v2/sql/statements
```

提交从深度存储查询使用的语法与其他 Druid SQL 查询相同，查询语句放在请求负载 JSON 对象的 "query" 字段中。例如：

```json
{"query" : "SELECT COUNT(*) FROM data_source WHERE foo = 'bar'"}
```  

一般来说，`sql` 端点和 `sql/statements` 端点的请求体字段相同。

除了[这里](../multi-stage-query/reference.md#context-parameters)提到的上下文参数之外，`sql/statements` 还有以下额外的上下文参数：

   - `executionMode`（必需）决定如何获取查询结果。请将其设置为 `ASYNC`。
   - `selectDestination`（可选）设置为 `durableStorage` 时，Druid 会将 SELECT 查询的结果写入持久存储。对于超过 3000 行的结果集，强烈建议使用 `durableStorage`。注意，这要求你已[为 MSQ 启用持久存储](../operations/durable-storage.md)。

以下示例查询包含了从深度存储查询所支持的这两个额外上下文参数：

```
curl --location 'http://localhost:8888/druid/v2/sql/statements' \
--header 'Content-Type: application/json' \
--data '{
    "query":"SELECT * FROM \"YOUR_DATASOURCE\" where \"__time\" >TIMESTAMP'\''2017-09-01'\'' and \"__time\" <= TIMESTAMP'\''2017-09-02'\''",
    "context":{
        "executionMode":"ASYNC",
        "selectDestination": "durableStorage"

    }  
}'
```

注意，你也可以使用 [SET](../querying/sql.md#set) 提交上下文参数。例如：

```
  "query": "SET executionMode = '\''ASYNC'\''; SET selectDestination = '\''durableStorage'\''; SELECT * FROM \"YOUR_DATASOURCE\" WHERE \"__time\" > TIMESTAMP '\''2017-09-01'\'' AND \"__time\" <= TIMESTAMP '\''2017-09-02'\''"
```

提交查询后的响应包含查询 ID 以及一些基本信息，例如提交查询的时间和结果的 schema：

```json
{
  "queryId": "query-ALPHANUMBERIC-STRING",
  "state": "ACCEPTED",
  "createdAt": CREATION_TIMESTAMP,
"schema": [
  {
    "name": COLUMN_NAME,
    "type": COLUMN_TYPE,
    "nativeType": COLUMN_TYPE
  },
  ...
],
"durationMs": DURATION_IN_MS,
}
```

### 获取查询状态 {#get-query-status}

你可以使用以下 API 调用检查查询状态：

```
GET https://ROUTER:8888/druid/v2/sql/statements/QUERYID
```

该调用会返回查询的状态，例如 `ACCEPTED` 或 `RUNNING`。在尝试获取结果之前，请确保状态为 `SUCCESS`。

对于成功的查询，检查状态时会返回有关查询结果的有用信息，包括一条示例记录，以及结果如何按 `pages` 组织的信息。每个页面的信息包括：

- `numRows`：该结果页中的行数
- `sizeInBytes`：该页的大小
- `id`：页的索引编号，获取查询结果时可用它引用特定页

你可以使用 `page` 参数来细化要获取的结果。

以下片段展示了 `result` 对象的结构：

```json
{
  ...
  "result": {
    "numTotalRows": INTEGER,
    "totalSizeInBytes": INTEGER,
    "dataSource": "__query_select",
    "sampleRecords": [
      [
        RECORD_1,
        RECORD_2,
        ...
      ]
    ],
    "pages": [
      {
        "numRows": INTEGER,
        "sizeInBytes": INTEGER,
        "id": INTEGER_PAGE_NUMBER
      }
      ...
    ]
}
}
```

### 获取查询结果 {#get-query-results}

只有提交查询的用户才能获取该查询的结果。

使用以下端点获取结果：

```
GET https://ROUTER:8888/druid/v2/sql/statements/QUERYID/results?page=PAGENUMBER&resultFormat=FORMAT
```

结果以 JSON 格式返回。

你可以使用可选的 `page` 参数细化结果，并使用 `resultFormat` 参数指定结果的呈现格式。
* 通过获取已完成查询的状态，可以得到结果的 `page` 信息。
* `resultFormat` 支持以下选项：`arrayLines`、`objectLines`、`array`、`object` 和 `csv`。默认值为 `object`。更多说明参见[这里](../api-reference/sql-api.md#request-body)。

当你尝试获取从深度存储查询的结果时，可能会收到查询仍在运行的错误。请等待查询完成后再重试。

## 延伸阅读 {#further-reading}

* [从深度存储查询教程](../tutorials/tutorial-query-deep-storage.md)
* [从深度存储查询 API 参考](../api-reference/sql-api.md#query-from-deep-storage)
