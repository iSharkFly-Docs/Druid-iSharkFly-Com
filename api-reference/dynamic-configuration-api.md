---
title: "动态配置 API"
sidebar_label: "动态配置"
---




<!--

  ~ Licensed to the Apache Software Foundation (ASF) under one
  ~ or more contributor license agreements. See the NOTICE file
  ~ distributed with this work for additional information
  ~ regarding copyright ownership. The ASF licenses this file
  ~ to you under the Apache License, Version 2.0 (the
  ~ "License"); you may not use this file except in compliance
  ~ with the License. You may obtain a copy of the License at
  ~
  ~   http://www.apache.org/licenses/LICENSE-2.0
  ~
  ~ Unless required by applicable law or agreed to in writing,
  ~ software distributed under the License is distributed on an
  ~ "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
  ~ KIND, either express or implied. See the License for the
  ~ specific language governing permissions and limitations
  ~ under the License.
  -->

# 动态配置 API

本文档介绍用于获取和管理 Apache&circledR; Druid 中 [Coordinator](../design/coordinator.md) 和 [Overlord](../design/overlord.md) 动态配置的 API 端点。

本文中，`http://ROUTER_IP:ROUTER_PORT` 是 Router 服务地址和端口的占位符。
请替换为你的部署信息。
例如，快速入门部署可使用 `http://localhost:8888`。

## Coordinator 动态配置 {#coordinator-dynamic-configuration}

Coordinator 提供动态配置，可在不重启服务的情况下实时调整某些行为。
有关支持的属性，请参见 [Coordinator 动态配置](../configuration/index.md#dynamic-configuration)。

### 获取动态配置 {#get-dynamic-configuration}

获取当前的 Coordinator 动态配置。返回一个包含动态配置属性的 JSON 对象。

#### URL {#url}

`GET` `/druid/coordinator/v1/config`

#### 响应 {#responses}

<Tabs :tabs='[{"label":"200 成功","value":"1"}]'>

<TabItem value="1">


*成功获取动态配置*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request}

<Tabs :tabs='[{"label":"cURL","value":"2"},{"label":"HTTP","value":"3"}]'>

<TabItem value="2">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/config"
```

</TabItem>
<TabItem value="3">


```HTTP
GET /druid/coordinator/v1/config HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response}

<details>
<summary>查看响应</summary>

```json
{
    "millisToWaitBeforeDeleting": 900000,
    "maxOvershadowedSegmentsToMarkUnusedPerRun": 50000,
    "maxSegmentsToMove": 100,
    "replicantLifetime": 15,
    "replicationThrottleLimit": 500,
    "balancerComputeThreads": 1,
    "killDataSourceWhitelist": [],
    "killPendingSegmentsSkipList": [],
    "maxSegmentsInNodeLoadingQueue": 500,
    "decommissioningNodes": [],
    "decommissioningMaxPercentOfMaxSegmentsToMove": 70,
    "pauseCoordination": false,
    "maxNonPrimaryReplicantsToLoad": 2147483647,
    "useRoundRobinSegmentAssignment": true,
    "smartSegmentLoading": true,
    "debugDimensions": null,
    "turboLoadingNodes": [],
    "cloneServers": {},
    "cloneSyncCriteria": {},
    "historicalTierAliases": {
        "hot": ["hot_1", "hot_2"]
    }

}
```

</details>

### 更新动态配置 {#update-dynamic-configuration}

向 Coordinator 提交基于 JSON 的动态配置规范。
有关支持的属性，请参见[动态配置](../configuration/index.md#dynamic-configuration)。

#### URL {#url-1}

`POST` `/druid/coordinator/v1/config`

#### 请求头参数 {#header-parameters}

该端点支持一组可选的请求头参数，用于填充配置历史中的 `author` 和 `comment` 字段。

* `X-Druid-Author`
  * 类型：String
  * 配置变更的作者。
* `X-Druid-Comment`
  * 类型：String
  * 本次更新的描述。

#### 响应 {#responses-1}

<Tabs :tabs='[{"label":"200 成功","value":"4"}]'>

<TabItem value="4">


*成功更新动态配置*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-1}

<Tabs :tabs='[{"label":"cURL","value":"5"},{"label":"HTTP","value":"6"}]'>

<TabItem value="5">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/config" \
--header 'Content-Type: application/json' \
--data '{
  "millisToWaitBeforeDeleting": 900000,
  "maxSegmentsToMove": 5,
  "percentOfSegmentsToConsiderPerMove": 100,
  "useBatchedSegmentSampler": true,
  "replicantLifetime": 15,
  "replicationThrottleLimit": 10,
  "balancerComputeThreads": 1,
  "emitBalancingStats": true,
  "killDataSourceWhitelist": [],
  "killPendingSegmentsSkipList": [],
  "maxSegmentsInNodeLoadingQueue": 100,
  "decommissioningNodes": [],
  "decommissioningMaxPercentOfMaxSegmentsToMove": 70,
  "pauseCoordination": false,
  "maxNonPrimaryReplicantsToLoad": 2147483647,
  "useRoundRobinSegmentAssignment": true,
  "turboLoadingNodes": [],
  "cloneServers": {},
  "cloneSyncCriteria": {}
}'
```

</TabItem>
<TabItem value="6">


```HTTP
POST /druid/coordinator/v1/config HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
Content-Length: 683

{
  "millisToWaitBeforeDeleting": 900000,
  "maxSegmentsToMove": 5,
  "percentOfSegmentsToConsiderPerMove": 100,
  "useBatchedSegmentSampler": true,
  "replicantLifetime": 15,
  "replicationThrottleLimit": 10,
  "balancerComputeThreads": 1,
  "emitBalancingStats": true,
  "killDataSourceWhitelist": [],
  "killPendingSegmentsSkipList": [],
  "maxSegmentsInNodeLoadingQueue": 100,
  "decommissioningNodes": [],
  "decommissioningMaxPercentOfMaxSegmentsToMove": 70,
  "pauseCoordination": false,
  "maxNonPrimaryReplicantsToLoad": 2147483647,
  "useRoundRobinSegmentAssignment": true,
  "turboLoadingNodes": [],
  "cloneServers": {},
  "cloneSyncCriteria": {}
}
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-1}

成功的请求会返回 HTTP `200 OK` 状态码和空的响应体。

### 获取动态配置历史 {#get-dynamic-configuration-history}

获取一段时间内 Coordinator 动态配置的变更历史。如果没有可用的历史记录，则返回空数组。

#### URL {#url-2}

`GET` `/druid/coordinator/v1/config/history`

#### 查询参数 {#query-parameters}

该端点支持一组可选的查询参数，用于过滤结果。

* `interval`
  * 类型：String
  * 将结果限制在指定的时间间隔内，间隔使用 ISO 8601 格式并以 `/` 分隔。例如，`2023-07-13/2023-07-19`。默认间隔为一周。你可以在 Coordinator 的 `runtime.properties` 文件中设置 `druid.audit.manager.auditHistoryMillis` 来更改此时长。

* `count`
  * 类型：Integer
  * 将结果数量限制为最后 `n` 条记录。

#### 响应 {#responses-2}

<Tabs :tabs='[{"label":"200 成功","value":"7"}]'>

<TabItem value="7">


*成功获取历史记录*


</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-2}

以下示例获取 `2022-07-13` 至 `2024-07-19` 之间的动态配置历史。响应限制为 10 条记录。

<Tabs :tabs='[{"label":"cURL","value":"8"},{"label":"HTTP","value":"9"}]'>

<TabItem value="8">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/config/history?interval=2022-07-13%2F2024-07-19&count=10"
```

</TabItem>
<TabItem value="9">


```HTTP
GET /druid/coordinator/v1/config/history?interval=2022-07-13/2024-07-19&count=10 HTTP/1.1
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
        "key": "coordinator.config",
        "type": "coordinator.config",
        "auditInfo": {
            "author": "",
            "comment": "",
            "ip": "127.0.0.1"
        },
        "payload": "{\"millisToWaitBeforeDeleting\":900000,\"maxSegmentsToMove\":5,\"replicantLifetime\":15,\"replicationThrottleLimit\":10,\"balancerComputeThreads\":1,\"killDataSourceWhitelist\":[],\"killPendingSegmentsSkipList\":[],\"maxSegmentsInNodeLoadingQueue\":100,\"decommissioningNodes\":[],\"decommissioningMaxPercentOfMaxSegmentsToMove\":70,\"pauseCoordination\":false,\"maxNonPrimaryReplicantsToLoad\":2147483647,\"useRoundRobinSegmentAssignment\":true,\"smartSegmentLoading\":true,\"debugDimensions\":null,\"decommissioningNodes\":[]}",
        "auditTime": "2023-10-03T20:59:51.622Z"
    }
]
```
</details>

## Broker 动态配置 {#broker-dynamic-configuration}

Broker 动态配置由 Coordinator 管理，但由 Broker 使用。
这些设置控制 Broker 的行为，例如查询阻止规则和默认查询上下文值。

> **注意：** Broker 动态配置采用尽力而为的方式。在某些情况下设置可能不会生效，例如 Broker 刚启动、尚未收到配置，或者 Broker 无法联系 Coordinator。Broker 会定期轮询配置（默认每 1 分钟一次），同时也会接收 Coordinator 的推送更新，以便立即生效。如果某项设置至关重要且必须始终生效，请改用等效的静态运行时属性。

### 获取 Broker 动态配置 {#get-broker-dynamic-configuration}

获取当前的 Broker 动态配置。返回一个包含动态配置属性的 JSON 对象。

#### URL {#url-3}

`GET` `/druid/coordinator/v1/broker/config`

#### 响应 {#responses-3}

<Tabs :tabs='[{"label":"200 成功","value":"25"}]'>

<TabItem value="25">


*成功获取 Broker 动态配置*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-3}

<Tabs :tabs='[{"label":"cURL","value":"26"},{"label":"HTTP","value":"27"}]'>

<TabItem value="26">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/broker/config"
```

</TabItem>
<TabItem value="27">


```HTTP
GET /druid/coordinator/v1/broker/config HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-3}

<details>
<summary>查看响应</summary>

```json
{
  "queryBlocklist": [
    {
      "type": "default",
      "ruleName": "block-expensive-scans",
      "dataSources": ["large_table"],
      "queryTypes": ["scan"]
    }
  ],
  "queryContext": {
    "priority": 0,
    "timeout": 300000
  },
  "perSegmentTimeoutConfig": {
    "large_table": {
      "perSegmentTimeoutMs": 10000,
      "monitorOnly": false
    }
  }
}
```

</details>

### 更新 Broker 动态配置 {#update-broker-dynamic-configuration}

更新 Broker 动态配置。

#### URL {#url-4}

`POST` `/druid/coordinator/v1/broker/config`

#### 请求头参数 {#header-parameters-1}

该端点支持一组可选的请求头参数，用于填充审计日志信息。

* `X-Druid-Author`
  * 类型：String
  * 进行配置变更的作者。

* `X-Druid-Comment`
  * 类型：String
  * 描述此次变更的注释。

#### 响应 {#responses-4}

<Tabs :tabs='[{"label":"200 成功","value":"28"}]'>

<TabItem value="28">


*成功更新配置*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-4}

<Tabs :tabs='[{"label":"cURL","value":"29"},{"label":"HTTP","value":"30"}]'>

<TabItem value="29">


```shell
curl -X POST "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/broker/config" \
-H "Content-Type: application/json" \
-H "X-Druid-Author: admin" \
-H "X-Druid-Comment: Add query blocklist rules and set default context" \
-d '{
  "queryBlocklist": [
    {
      "type": "default",
      "ruleName": "block-expensive-scans",
      "dataSources": ["large_table", "huge_dataset"],
      "queryTypes": ["scan"]
    },
    {
      "type": "default",
      "ruleName": "block-debug-queries",
      "contextMatches": {
        "debug": "true"
      }
    }
  ],
  "queryContext": {
    "priority": 0,
    "timeout": 300000
  },
  "perSegmentTimeoutConfig": {
    "large_table": {
      "perSegmentTimeoutMs": 10000
    },
    "huge_dataset": {
      "perSegmentTimeoutMs": 5000,
      "monitorOnly": true
    }
  }
}'
```

</TabItem>
<TabItem value="30">


```HTTP
POST /druid/coordinator/v1/broker/config HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
X-Druid-Author: admin
X-Druid-Comment: Add query blocklist rules and set default context

{
  "queryBlocklist": [
    {
      "type": "default",
      "ruleName": "block-expensive-scans",
      "dataSources": ["large_table", "huge_dataset"],
      "queryTypes": ["scan"]
    },
    {
      "type": "default",
      "ruleName": "block-debug-queries",
      "contextMatches": {
        "debug": "true"
      }
    }
  ],
  "queryContext": {
    "priority": 0,
    "timeout": 300000
  },
  "perSegmentTimeoutConfig": {
    "large_table": {
      "perSegmentTimeoutMs": 10000
    },
    "huge_dataset": {
      "perSegmentTimeoutMs": 5000,
      "monitorOnly": true
    }
  }
}
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-4}

成功的请求会返回 HTTP `200 OK` 状态码和空的响应体。

### Broker 动态配置属性 {#broker-dynamic-configuration-properties}

下表列出了 Broker 的动态配置属性。

|属性|描述|默认值|
|--------|-----------|-------|
|`queryBlocklist`| 基于数据源、查询类型和/或查询上下文参数阻止查询的规则列表。每条规则定义的条件之间使用 AND 逻辑组合。被阻止的查询会返回 HTTP 403 错误。详情请参见[查询阻止规则](#query-blocklist-rules)。|无|
|`queryContext`| 默认查询上下文键值对的映射，应用于该 Broker 上的所有查询。这些值会覆盖通过运行时属性（`druid.query.default.context.*`）设置的静态默认值，但会被各个查询负载中提供的上下文值覆盖。适用于在不重启的情况下设置集群范围的默认值，例如 `priority` 或 `timeout`。可用的键请参见[查询上下文参考](../querying/query-context-reference.md)。|无|
|`perSegmentTimeoutConfig`| 数据源名称到每段超时配置的映射。当查询的目标数据源在此映射中时，Broker 会在将查询转发给 Historical 之前，将已配置的 `perSegmentTimeout` 注入查询上下文。详情请参见[每段超时配置](#per-segment-timeout-configuration)。|无|

#### 查询阻止规则 {#query-blocklist-rules}

查询阻止规则允许你基于数据源、查询类型和/或查询上下文参数阻止特定查询。此功能有助于防止开销高昂或存在问题的查询影响集群性能。

`queryBlocklist` 数组中的每条规则都是一个 JSON 对象。`type` 字段用于选择规则实现。如果省略，则默认为 `"default"`。只要查询匹配阻止列表中的任意一条规则，就会被阻止（规则之间为 OR 逻辑）。

> **注意：** 对于 `"default"` 规则，`"type"` 字段不是必需的（不包含该字段的现有配置仍可正常工作），但建议显式包含该字段以提高可读性。

##### `default` 类型 {#default-type}

内置的规则类型。通过匹配数据源、查询类型和/或查询上下文参数来阻止查询。

|属性|描述|是否必需|默认值|
|--------|-----------|--------|-------|
|`type`|规则类型标识符。非必需，没有 `"type"` 字段的规则会被视为 `"default"`，以兼容现有配置。|否|`"default"`|
|`ruleName`|标识此阻止规则的唯一名称。查询被阻止时会在错误信息中使用。|是|不适用|
|`dataSources`|要匹配的数据源名称列表。只要查询引用了此列表中的任意数据源，即视为匹配。|否|匹配所有数据源|
|`queryTypes`|要匹配的查询类型列表（例如 `scan`、`timeseries`、`groupBy`、`topN`）。如果查询的类型在此列表中，即视为匹配。|否|匹配所有查询类型|
|`contextMatches`|要匹配的查询上下文参数键值对映射。只有当所有指定的上下文参数与给定值匹配时，查询才视为匹配（区分大小写的字符串比较）。|否|匹配所有上下文|

**匹配行为：**

- 查询必须匹配某条规则中指定的所有条件（AND 逻辑）才会被该规则阻止
- 如果某个条件被省略、为空或为 null，则它匹配所有情况（例如，省略 `queryTypes` 或将其设置为 null 会匹配所有查询类型）
- 对于上下文匹配：如果规则指定了上下文参数，则缺少这些键或其值为 null 的查询不会匹配
- 每条规则必须至少指定一个条件，以防止意外阻止所有查询

##### 自定义类型（扩展） {#custom-types-extensions}

扩展可以通过向 `QueryBlocklistRule` 接口添加 Jackson 子类型来注册其他规则类型。将 `"type"` 设置为已注册的名称即可选择自定义规则：

```json
{
  "type": "myCustomRule",
  "ruleName": "rate-limit-heavy-users",
  ...
}
```

自定义类型定义了自己的匹配语义，它们可以使用与上述 `default` 类型不同的条件和逻辑。如果规则引用的类型所属的扩展未加载，反序列化会失败并报错，而不会静默回退到 default 类型。

**错误响应：**

查询被阻止时，Broker 会返回 HTTP 403 错误，并附带说明查询 ID 和阻止该查询的规则的消息：

```json
{
  "error": "Forbidden",
  "errorMessage": "Query[abc-123-def] blocked by rule[block-expensive-scans]",
  "persona": "USER",
  "category": "FORBIDDEN"
}
```

#### 每段超时配置 {#per-segment-timeout-configuration}

每段超时配置允许运维人员在不重启集群的情况下，为每个数据源设置段处理超时。当不同数据源具有不同的性能特征时这很有用，例如为较大的数据集允许更长的超时时间。

`perSegmentTimeoutConfig` 映射中的每个条目都以数据源名称为键，并包含以下属性：

|属性|描述|是否必需|默认值|
|--------|-----------|--------|-------|
|`perSegmentTimeoutMs`|每段处理超时时间，单位为毫秒。必须大于 0。|是|不适用|
|`monitorOnly`|为 `true` 时，超时值会被记录但不会强制执行。适用于在启用强制执行之前观察超时的影响。|否|`false`|

**优先级顺序**（从高到低）：

1. 查询上下文中用户提供的 `perSegmentTimeout`
2. `perSegmentTimeoutConfig` 中的每数据源值
3. 来自 `druid.query.default.context.perSegmentTimeout` 的集群范围默认值

> **注意：** 对于涉及多个数据源的查询（例如 join 或 union），将应用第一个匹配数据源的超时时间。匹配顺序是不确定的。
> 为避免这种情况，请为此类查询涉及的所有数据源配置相同的超时时间，或在查询上下文中显式设置 `perSegmentTimeout`。

**配置示例：**

```json
{
  "perSegmentTimeoutConfig": {
    "large_datasource": {
      "perSegmentTimeoutMs": 10000
    },
    "critical_datasource": {
      "perSegmentTimeoutMs": 5000,
      "monitorOnly": true
    }
  }
}
```

要清除所有每数据源超时配置，请 POST 一个空映射：

```json
{
  "perSegmentTimeoutConfig": {}
}
```

### 获取 Broker 动态配置历史 {#get-broker-dynamic-configuration-history}

获取一段时间内 Broker 动态配置的变更历史。如果没有可用的历史记录，则返回空数组。

#### URL {#url-5}

`GET` `/druid/coordinator/v1/broker/config/history`

#### 查询参数 {#query-parameters-1}

该端点支持一组可选的查询参数，用于过滤结果。

* `interval`
  * 类型：String
  * 将结果限制在指定的时间间隔内，间隔使用 ISO 8601 格式并以 `/` 分隔。例如，`2023-07-13/2023-07-19`。默认间隔为一周。你可以在 Coordinator 的 `runtime.properties` 文件中设置 `druid.audit.manager.auditHistoryMillis` 来更改此时长。

* `count`
  * 类型：Integer
  * 将结果数量限制为最后 `n` 条记录。

#### 响应 {#responses-5}

<Tabs :tabs='[{"label":"200 成功","value":"31"}]'>

<TabItem value="31">


*成功获取历史记录*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-5}

<Tabs :tabs='[{"label":"cURL","value":"32"},{"label":"HTTP","value":"33"}]'>

<TabItem value="32">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/broker/config/history?count=10"
```

</TabItem>
<TabItem value="33">


```HTTP
GET /druid/coordinator/v1/broker/config/history?count=10 HTTP/1.1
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
    "key": "broker.config",
    "type": "broker.config",
    "auditInfo": {
      "author": "admin",
      "comment": "Add query blocklist rules",
      "ip": "127.0.0.1"
    },
    "payload": "{\"queryBlocklist\":[{\"type\":\"default\",\"ruleName\":\"block-expensive-scans\",\"dataSources\":[\"large_table\"],\"queryTypes\":[\"scan\"]}],\"queryContext\":{\"priority\":0,\"timeout\":300000},\"perSegmentTimeoutConfig\":{\"large_table\":{\"perSegmentTimeoutMs\":10000,\"monitorOnly\":false}}}",
    "auditTime": "2024-03-06T12:00:00.000Z"
  }
]
```

</details>

## Overlord 动态配置 {#overlord-dynamic-configuration}

Overlord 提供动态配置，用于调整 Druid 如何将任务分配给 worker。
有关支持的属性，请参见[Overlord 动态配置](../configuration/index.md#overlord-dynamic-configuration)。

### 获取动态配置 {#get-dynamic-configuration-1}

获取当前的 Overlord 动态配置。
返回一个包含动态配置属性的 JSON 对象。
如果当前没有 Overlord 动态配置，则返回空的响应体。

#### URL {#url-6}

`GET` `/druid/indexer/v1/worker`

#### 响应 {#responses-6}

<Tabs :tabs='[{"label":"200 成功","value":"10"}]'>

<TabItem value="10">


*成功获取动态配置*

</TabItem>
</Tabs>

#### 示例请求 {#sample-request-6}

<Tabs :tabs='[{"label":"cURL","value":"11"},{"label":"HTTP","value":"12"}]'>

<TabItem value="11">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/worker"
```

</TabItem>
<TabItem value="12">


```HTTP
GET /druid/indexer/v1/worker HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-6}

<details>
  <summary>查看响应</summary>

```json
{
    "type": "default",
    "selectStrategy": {
        "type": "fillCapacityWithCategorySpec",
        "workerCategorySpec": {
            "categoryMap": {},
            "strong": true
        }
    },
    "autoScaler": null
}
```

</details>

### 更新动态配置 {#update-dynamic-configuration-1}

向 Overlord 提交基于 JSON 的动态配置规范。
有关支持的属性，请参见[Overlord 动态配置](../configuration/index.md#overlord-dynamic-configuration)。

#### URL {#url-7}

`POST` `/druid/indexer/v1/worker`

#### 请求头参数 {#header-parameters-2}

该端点支持一组可选的请求头参数，用于填充配置历史中的 `author` 和 `comment` 字段。

* `X-Druid-Author`
  * 类型：String
  * 配置变更的作者。
* `X-Druid-Comment`
  * 类型：String
  * 本次更新的描述。

#### 响应 {#responses-7}

<Tabs :tabs='[{"label":"200 成功","value":"13"}]'>

<TabItem value="13">


*成功更新动态配置*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-7}

<Tabs :tabs='[{"label":"cURL","value":"14"},{"label":"HTTP","value":"15"}]'>

<TabItem value="14">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/worker" \
--header 'Content-Type: application/json' \
--data '{
  "type": "default",
  "selectStrategy": {
    "type": "fillCapacityWithCategorySpec",
    "workerCategorySpec": {
      "categoryMap": {},
      "strong": true
    }
  },
  "autoScaler": null
}'
```

</TabItem>
<TabItem value="15">


```HTTP
POST /druid/indexer/v1/worker HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json
Content-Length: 196

{
  "type": "default",
  "selectStrategy": {
    "type": "fillCapacityWithCategorySpec",
    "workerCategorySpec": {
      "categoryMap": {},
      "strong": true
    }
  },
  "autoScaler": null
}
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-7}

成功的请求会返回 HTTP `200 OK` 状态码和空的响应体。

### 获取动态配置历史 {#get-dynamic-configuration-history-1}

获取一段时间内 Overlord 动态配置的变更历史。如果没有可用的历史记录，则返回空数组。

#### URL {#url-8}

`GET` `/druid/indexer/v1/worker/history`

#### 查询参数 {#query-parameters-2}

该端点支持一组可选的查询参数，用于过滤结果。

* `interval`
  * 类型：String
  * 将结果限制在指定的时间间隔内，间隔使用 ISO 8601 格式并以 `/` 分隔。例如，`2023-07-13/2023-07-19`。默认间隔为一周。你可以在 Overlord 的 `runtime.properties` 文件中设置 `druid.audit.manager.auditHistoryMillis` 来更改此时长。

* `count`
  * 类型：Integer
  * 将结果数量限制为最后 `n` 条记录。

#### 响应 {#responses-8}

<Tabs :tabs='[{"label":"200 成功","value":"16"}]'>

<TabItem value="16">


*成功获取历史记录*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-8}

以下示例获取 `2022-07-13` 至 `2024-07-19` 之间的动态配置历史。响应限制为 10 条记录。

<Tabs :tabs='[{"label":"cURL","value":"17"},{"label":"HTTP","value":"18"}]'>

<TabItem value="17">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/worker/history?interval=2022-07-13%2F2024-07-19&count=10"
```

</TabItem>
<TabItem value="18">


```HTTP
GET /druid/indexer/v1/worker/history?interval=2022-07-13%2F2024-07-19&count=10 HTTP/1.1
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
        "key": "worker.config",
        "type": "worker.config",
        "auditInfo": {
            "author": "",
            "comment": "",
            "ip": "127.0.0.1"
        },
        "payload": "{\"type\":\"default\",\"selectStrategy\":{\"type\":\"fillCapacityWithCategorySpec\",\"workerCategorySpec\":{\"categoryMap\":{},\"strong\":true}},\"autoScaler\":null}",
        "auditTime": "2023-10-03T21:49:49.991Z"
    }
]
```

</details>

### 获取集群中的 worker 节点数组 {#get-an-array-of-worker-nodes-in-the-cluster}

返回集群中所有 worker 节点及其对应元数据组成的数组。

`GET` `/druid/indexer/v1/workers`

#### 响应 {#responses-9}

<Tabs :tabs='[{"label":"200 成功","value":"19"}]'>

<TabItem value="19">


*成功获取 worker 节点*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-9}

<Tabs :tabs='[{"label":"cURL","value":"20"},{"label":"HTTP","value":"21"}]'>

<TabItem value="20">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/workers"
```

</TabItem>
<TabItem value="21">


```HTTP
GET /druid/indexer/v1/workers HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-9}

<details>
  <summary>查看响应</summary>

```json
[
    {
        "worker": {
            "scheme": "http",
            "host": "localhost:8091",
            "ip": "198.51.100.0",
            "capacity": 2,
            "version": "0",
            "category": "_default_worker_category"
        },
        "currCapacityUsed": 0,
        "currParallelIndexCapacityUsed": 0,
        "availabilityGroups": [],
        "runningTasks": [],
        "lastCompletedTaskTime": "2023-09-29T19:13:05.505Z",
        "blacklistedUntil": null
    }
]
```

</details>

### 获取扩缩容事件 {#get-scaling-events}

如果使用了自动扩缩容 runner，则返回 Overlord 的扩缩容事件。
如果没有 Overlord 扩缩容事件，则返回空的响应体。

#### URL {#url-9}

`GET` `/druid/indexer/v1/scaling`

#### 响应 {#responses-10}

<Tabs :tabs='[{"label":"200 成功","value":"22"}]'>

<TabItem value="22">


*成功获取扩缩容事件*

</TabItem>
</Tabs>

---

#### 示例请求 {#sample-request-10}

<Tabs :tabs='[{"label":"cURL","value":"23"},{"label":"HTTP","value":"24"}]'>

<TabItem value="23">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/scaling"
```

</TabItem>
<TabItem value="24">


```HTTP
GET /druid/indexer/v1/scaling HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

#### 示例响应 {#sample-response-10}

成功的请求会返回 `200 OK` 响应和一个扩缩容事件数组。
