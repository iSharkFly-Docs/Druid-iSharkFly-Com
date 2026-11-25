---
title: "设置查询上下文"
sidebar_label: "设置查询上下文"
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

# 设置查询上下文

查询上下文让你可以精细地控制 Apache&circledR; Druid 如何执行每一个查询。虽然 Druid 的默认设置对大多数查询都适用，但你可以通过设置查询上下文来满足特定需求并优化性能。

查询上下文的常见用例包括：
- 为长时间运行的查询或复杂聚合覆盖默认超时时间。
- 在测试期间禁用缓存，以调试查询性能。
- 配置 SQL 特有的行为，例如设置时区，以便进行准确的基于时间的分析。
- 设置优先级，确保关键查询优先获得计算资源。
- 为处理大型数据集的查询调整内存限制。

设置查询上下文的方式取决于你向 Druid 提交查询的途径，即使用 Web 控制台还是 API。
同时也取决于你的查询是 Druid SQL 还是基于 JSON 的原生查询。
本指南介绍如何在每种场景下设置查询上下文。

开始之前，请先确定需要配置哪些上下文参数，以作为查询上下文的载体。有关可用参数及其说明，请参阅[查询上下文参考](query-context-reference.md)。

## Web 控制台 {#web-console}

你可以在 [Web 控制台](../operations/web-console.md)中为 Druid SQL 和原生查询配置查询上下文参数。

以下步骤介绍如何使用 Web 控制台设置查询上下文：

1. 在 Web 控制台中，从顶部导航栏选择 **Query**。

   ![Query 视图](../en/assets/set-query-context-query-view.png)

2. 输入要运行的查询。如果你已经按照[快速入门](../tutorials/index.md)摄取了 Wikipedia 数据集，可以使用以下查询：

    ```sql
    SELECT * FROM wikipedia WHERE user='BlueMoon2662'
    ```

   ![添加查询](../en/assets/set-query-context-insert-query.png)

3. 在引擎选择器的菜单中，点击 **Edit query context**（编辑查询上下文）。

   ![打开上下文对话框](../en/assets/set-query-context-open-context-dialog.png)

4. 在 **Edit query context** 对话框中，以 JSON 键值对的形式添加上下文参数。

   例如，你可以设置 `sqlTimeZone` 参数，确保查询结果反映指定的时区。查看数据时，该时区可能与你的本地时区不同。

   ```json
   {
     "sqlTimeZone" : "America/Los_Angeles"
   }
   ```

5. Web 控制台会校验包含查询上下文参数的 JSON 对象，并高亮显示所有语法错误。
   点击 **Save**。

   ![设置上下文参数](../en/assets/set-query-context-set-context-parameters.png)

6. 点击 **Run**，使用指定的上下文参数执行查询。

   ![运行查询](../en/assets/set-query-context-run-the-query.png)

   比较示例查询在使用和不使用查询上下文时的结果。
   * 不使用查询上下文时，查询返回的 `__time` 值为 `2015-09-12T00:47:53.259Z`。
   * 设置 `sqlTimeZone` 参数后，查询返回 `2015-09-11T17:47:53.259-07:00`。


## Druid SQL {#druid-sql}

以编程方式使用 Druid SQL 时（例如在应用程序、自动化脚本或数据库工具中），可以根据提交查询的方式，通过多种方法设置查询上下文。

### HTTP API {#http-api}

使用 HTTP API 时，需要将查询上下文参数放在 JSON 请求的 `context` 对象中。有关如何构造 Druid SQL API 请求以及处理响应的更多信息，请参阅 [Druid SQL API](../api-reference/sql-api.md)。

以下示例设置了 `sqlTimeZone` 参数：

```json
{
  "query": "SELECT * FROM wikipedia WHERE user = 'BlueMoon2662'",
  "context": {
    "sqlTimeZone": "America/Los_Angeles"
  }
}
```

你可以在一个请求中设置多个上下文参数：

```json
{
  "query": "SELECT * FROM wikipedia WHERE user = 'BlueMoon2662'",
  "context": {
    "sqlTimeZone": "America/Los_Angeles",
    "sqlQueryId": "request01"
  }
}
```


### JDBC 驱动 API {#jdbc-driver-api}

你可以通过 JDBC 连接 Druid，并使用 [Druid JDBC 驱动](./sql-jdbc.md)（推荐）或 [Avatica JDBC 驱动](./sql-jdbc-avatica.md)执行 Druid SQL 查询。
将 Druid 与 BI 工具或 Java 应用程序集成时，这种方式非常有用。

使用 Druid JDBC 驱动时，可以在连接 URL 中、连接属性对象中或通过 `SET` 语句设置查询上下文参数。有关详细信息和示例，请参阅[查询上下文参数](./sql-jdbc.md#query-context-parameters)。

使用 Avatica JDBC 驱动时，必须在连接属性对象中设置查询上下文参数。示例请参阅 [Avatica JDBC 驱动](./sql-jdbc-avatica.md)。

### SET 语句 {#set-statements}

你可以使用 SET 命令指定 SQL 查询上下文参数，以修改 Druid SQL 查询的行为。Druid 允许在主 SQL 查询之前使用一条或多条 SET 语句。SET 命令适用于 Web 控制台、Druid SQL HTTP API 以及 [Druid JDBC 驱动](./sql-jdbc.md#set-statements)。

在 Web 控制台中，可以直接先写 SET 语句，再写查询。例如：

```sql
SET sqlTimeZone = 'America/Los_Angeles';
SELECT * FROM wikipedia WHERE user = 'BlueMoon2662';
```

你也可以在 HTTP API 调用中将 SET 语句作为查询字符串的一部分。例如：

```bash
curl -X POST 'http://localhost:8888/druid/v2/sql' \
  -H 'Content-Type: application/json' \
  -d '{
    "query": "SET sqlTimeZone='\''America/Los_Angeles'\''; SELECT * FROM wikipedia WHERE user='\''BlueMoon2662'\''"
}'
```

你还可以将 SET 语句与 `context` 字段结合使用。如果两者同时存在，SET 中的参数值优先：

```bash
curl -X POST 'http://localhost:8888/druid/v2/sql' \
  -H 'Content-Type: application/json' \
  -d '{
    "query": "SET sqlTimeZone='\''America/Los_Angeles'\''; SELECT * FROM wikipedia WHERE user='\''BlueMoon2662'\''",
    "context": {
      "sqlTimeZone": "UTC"
    }
}'
```

有关在 SQL 查询中使用 SET 命令的更多详情，请参阅 [SET](sql.md#set)。

:::info
[Avatica JDBC 驱动](./sql-jdbc-avatica.md)不支持 SET 语句。请改用
[Druid JDBC 驱动](./sql-jdbc.md#set-statements)。
:::


## 原生查询 {#native-queries}

对于原生查询，可以在查询中名为 `context` 的 JSON 对象里包含查询上下文参数，也可以通过 [Web 控制台](#web-console)设置。

以下示例展示了一个原生查询，它将 `sqlTimeZone` 设置为 `America/Los_Angeles`，并将 `queryId` 设置为 `only_query_id_test`：

```json
{
  "queryType": "timeseries",
  "dataSource": "wikipedia",
  "granularity": "day",
  "descending": true,
  "filter": {
    "type": "and",
    "fields": [
      { "type": "selector", "dimension": "countryName", "value": "Australia" },
      { "type": "selector", "dimension": "isAnonymous", "value": "true" }
    ]
  },
  "aggregations": [
    { "type": "count", "name": "row_count" }
  ],
  "intervals": ["2015-09-12T00:00:00.000/2015-09-13T00:00:00.000"],
  "context": {
    "sqlTimeZone": "America/Los_Angeles",
    "queryId": "only_query_id_test",
  }
}
```


## 运行时属性 {#runtime-properties}

你可以在配置文件中添加运行时属性，从而全局配置查询上下文参数。
该属性的格式如下：

```properties
druid.query.default.context.{PARAMETER}={VALUE}
```

将 `PARAMETER` 替换为查询上下文参数名，将 `VALUE` 替换为其取值。
例如：

```properties
druid.query.default.context.debug=true
```

更多信息请参阅[配置参考](../configuration/index.md#overriding-default-query-context-values)。


## 查询上下文优先级 {#query-context-precedence}

对于给定的查询上下文，Druid 按照以下优先级顺序（从低到高）确定最终使用的查询上下文值：

1. **内置默认值**：如果你没有指定任何值，Druid 会使用文档中记载的默认值。

2. **运行时属性**：如果你在配置文件中以 `druid.query.default.context.{PARAMETER}` 的形式配置了参数，这些参数会覆盖内置默认值，作为整个系统的默认值。

3. **Broker 动态配置**：如果你在 Broker 的动态配置中配置了查询上下文参数（参见 [Broker 动态配置](../api-reference/dynamic-configuration-api.md)），这些参数会覆盖内置默认值和运行时属性。

4. **HTTP 请求中的 context 对象**：在 JSON `context` 对象中传入的参数会覆盖内置默认值、运行时属性和 Broker 动态配置。

5. **SET 语句**：在 Druid SQL 中使用 `SET key=value;` 设置的参数优先级最高，会覆盖所有其他设置。


## 了解更多 {#learn-more}

更多信息请参阅以下主题：

- [查询上下文参考](query-context-reference.md)：可用的查询上下文参数。
- [SQL 查询上下文](sql-query-context.md)：SQL 特有的上下文参数。
- [多阶段查询上下文](../multi-stage-query/reference.md#context-parameters)：基于 SQL 的摄取特有的上下文参数。
- [原生查询](querying.md)：如何构造带有上下文的原生查询。
- [SET](sql.md#set)：SET 语句的完整语法和用法。
