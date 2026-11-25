---
title: "查询数据"
sidebar_label: "查询数据"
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

# 查询数据

本教程演示如何在 Apache&circledR; Druid 中使用 SQL 查询数据。

本教程假定你已经完成了[快速入门](../tutorials/index.md)或以下某个教程，因为我们要查询的数据源正是按照这些教程创建的：

* [加载文件](../tutorials/tutorial-batch.md)
* [从 Kafka 加载流数据](../tutorials/tutorial-kafka.md)

运行 Druid SQL 查询的方式有多种：通过 Web 控制台、使用命令行工具，以及通过 HTTP 提交查询。下面逐一介绍。


## 在 Web 控制台中执行 SQL 查询 {#query-sql-from-the-web-console}

Web 控制台提供了一个视图，可以更方便地构建和测试查询，并查看查询结果。

1. 如果 Druid 集群尚未运行，请先启动集群，然后在 Web 浏览器中打开 Web 控制台。

2. 在页面顶部点击 **Query**（查询），打开 Query 视图：

   ![Query 视图](../en/assets/tutorial-query-01.png "Query view")

   你随时可以直接在编辑窗格中编写查询，不过 Query 视图也提供了一些辅助构建 SQL 查询的功能，我们将用它来生成一个初始查询。

3. 在左侧窗格中展开 wikipedia 数据源树。我们将为 page 维度创建一个查询。

4. 点击 `page`，然后在菜单中选择 **Show:page**：

   ![在 Query 中选择 page](../en/assets/tutorial-query-02.png "Query select page")

   查询编辑窗格中会出现一条 SELECT 查询，并立即运行。不过此时查询不会返回任何数据，因为默认情况下查询只过滤出最近一天的数据，而我们的数据要比这早得多。下面移除这个过滤条件。

5. 点击 **Run**（运行）执行查询。

   现在你应该能看到两列数据：页面名称和计数：

   ![查询结果](../en/assets/tutorial-query-03.png "Query results")

   注意，由于 **Smart query limit**（智能查询限制）功能，控制台默认只显示大约一百条结果。这可以帮助用户避免无意中运行返回过多数据的查询，以免拖垮系统。

6. 接下来直接编辑查询，看看编辑器中的更多查询构建功能。
   点击查询编辑窗格并做以下修改：

   1.  在第一列 `"page"` 之后添加一行，开始输入新列的名称 `"countryName"`。注意自动补全菜单会提示列名、函数、关键字等内容。选择 "countryName"，
并把这个新列也添加到 GROUP BY 子句中，可以用列名，也可以用它的位置序号 `2` 来引用。

   2. 为了便于阅读，把列名 `Count` 替换为 `Edits`，因为 `COUNT()` 函数实际返回的是该页面的编辑次数。在 ORDER BY 子句中也做同样的列名修改。

      `COUNT()` 函数是 Druid SQL 查询中可用的众多函数之一。把鼠标悬停在自动补全菜单中的函数名上，可以看到该函数的简要说明。你也可以在 Druid 文档中找到更多信息，例如 `COUNT()` 函数的说明位于[聚合函数](../querying/sql-aggregations.md)。

   现在的查询应为：

   ```sql
   SELECT
     "page",
     "countryName",
     COUNT(*) AS "Edits"
   FROM "wikipedia"
   GROUP BY 1, 2
   ORDER BY "Edits" DESC
   ``` 

   再次运行查询，你会发现结果中多了新维度 `countryName`，但大多数行中它的值为 null。下面只显示有 `countryName` 值的行。

7. 在左侧窗格中点击 `countryName` 维度，选择第一个过滤选项。它并不完全符合我们的需要，不过我们会手动修改。查询中应该会出现新的 WHERE 子句。

8. 修改 WHERE 子句，排除 countryName 没有值的结果：

   ```sql
   WHERE "countryName" IS NOT NULL
   ``` 
   再次运行查询。现在你应该能看到按国家统计的编辑次数排行：

   ![完成后的查询](../en/assets/tutorial-query-04.png "Finished query")

9. 在底层，每条 Druid SQL 查询在数据节点上运行之前，都会被转换为基于 JSON 的 _Druid 原生查询_ 格式。点击 `...` 并选择 **Explain SQL Query**，即可查看这条查询对应的原生查询。

   虽然大多数场景下都可以使用 Druid SQL，但熟悉原生查询有助于编写复杂查询以及排查性能问题。更多信息请参阅[原生查询](../querying/querying.md)。

   ![解释查询](../en/assets/tutorial-query-05.png "Explain query")

:::info
 查看执行计划的另一种方式是在查询前面加上 EXPLAIN PLAN FOR，如下所示：

```sql
EXPLAIN PLAN FOR
SELECT
  "page",
  "countryName",
  COUNT(*) AS "Edits"
FROM "wikipedia"
WHERE "countryName" IS NOT NULL
GROUP BY 1, 2
ORDER BY "Edits" DESC
```
这种方式在通过命令行或 HTTP 运行查询时特别有用。
:::


9. 最后，点击 `...` 并选择 **Edit context**（编辑上下文），了解如何添加额外参数来控制查询的执行。在输入框中以 JSON 键值对的形式输入查询上下文选项，具体请参阅[设置查询上下文](../querying/query-context.md#web-console)。

就这样！我们使用 Web 控制台内置的部分查询构建功能完成了一个简单的查询。下面几节提供了更多可以尝试的查询示例。

有关如何使用 Druid SQL HTTP API 的示例，请参阅[通过 HTTP 执行 SQL 查询](#query-sql-over-http)。

## 更多 Druid SQL 示例 {#more-druid-sql-examples}

尝试以下查询，学习更多 Druid SQL 技巧：

### 按时间查询 {#query-over-time}

```sql
SELECT FLOOR(__time to HOUR) AS HourTime, SUM(deleted) AS LinesDeleted
FROM wikipedia WHERE TIME_IN_INTERVAL("__time", '2016-06-27/2016-06-28')
GROUP BY 1
```

![查询示例](../en/assets/tutorial-query-06.png "Query example")

### 常规 group by {#general-group-by}

```sql
SELECT channel, page, SUM(added)
FROM wikipedia WHERE TIME_IN_INTERVAL("__time", '2016-06-27/2016-06-28')
GROUP BY channel, page
ORDER BY SUM(added) DESC
```

![查询示例](../en/assets/tutorial-query-07.png "Query example")

## 通过 HTTP 执行 SQL 查询 {#query-sql-over-http}


你可以[通过 HTTP 直接向 Druid Broker 提交](../api-reference/sql-api.md#submit-a-query)原生查询。请求体应为一个 JSON 对象，其中键 `query` 的值为查询文本：

```json
{
  "query": "SELECT page, COUNT(*) AS Edits FROM wikipedia WHERE TIME_IN_INTERVAL(\"__time\", '2016-06-27/2016-06-28') GROUP BY page ORDER BY Edits DESC LIMIT 10"
}
```

教程包中提供了一个包含上述 SQL 查询的示例文件，位于 `quickstart/tutorial/wikipedia-top-pages-sql.json`。下面将该查询提交给 Druid Broker：

```bash
curl -X 'POST' -H 'Content-Type:application/json' -d @quickstart/tutorial/wikipedia-top-pages-sql.json http://localhost:8888/druid/v2/sql
```

应该返回如下结果：

```json
[
    {
        "page": "Copa América Centenario",
        "Edits": 29
    },
    {
        "page": "User:Cyde/List of candidates for speedy deletion/Subpage",
        "Edits": 16
    },
    {
        "page": "Wikipedia:Administrators' noticeboard/Incidents",
        "Edits": 16
    },
    {
        "page": "2016 Wimbledon Championships – Men's Singles",
        "Edits": 15
    },
    {
        "page": "Wikipedia:Administrator intervention against vandalism",
        "Edits": 15
    },
    {
        "page": "Wikipedia:Vandalismusmeldung",
        "Edits": 15
    },
    {
        "page": "The Winds of Winter (Game of Thrones)",
        "Edits": 12
    },
    {
        "page": "ولاية الجزائر",
        "Edits": 12
    },
    {
        "page": "Copa América",
        "Edits": 10
    },
    {
        "page": "Lionel Messi",
        "Edits": 10
    }
]
```

## 延伸阅读 {#further-reading}

有关使用 Druid SQL 查询的更多信息，请参阅 [Druid SQL 文档](../querying/sql.md)。

有关 Druid 原生查询的更多信息，请参阅[查询文档](../querying/querying.md)。
