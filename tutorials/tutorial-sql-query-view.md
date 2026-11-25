---
title: "了解 Query 视图"
sidebar_label: "了解 Query 视图"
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

# 了解 Query 视图

本教程演示 Apache&circledR; Druid 的 Query 视图中内置的一些实用功能。

在 Query 视图中，你可以针对已摄取的数据运行 [Druid SQL 查询](../querying/sql.md)和[原生（基于 JSON 的）查询](../querying/querying.md)。

在把查询用于 API 请求之前（例如执行[基于 SQL 的摄取](../api-reference/sql-ingestion-api.md)），你可以先用 Query 视图测试和调优查询。你也可以直接在 Query 视图中摄取数据。

本教程将引导你摄取示例数据，并使用 Query 视图的部分功能查询这些数据。

## 前提条件 {#prerequisites}

在按照本教程操作之前，请先按照[快速入门](./index.md)中的说明下载 Druid，并在本地机器上运行。你不需要事先加载任何数据。

## 运行演示查询以摄取数据 {#run-a-demo-query-to-ingest-data}

Druid 自带一组演示查询，每个查询演示一项不同的 Druid 功能，例如在摄取期间转换数据、对摄取的数据进行排序等。每个查询都带有详细的注释，帮助你深入了解。

在本节中，你将加载演示查询，并运行一个 SQL 任务，把示例数据摄取到一个[表数据源](../querying/datasource.md#table)中。

1. 打开 Druid 控制台 [http://localhost:8888](http://localhost:8888)，然后点击 **Query**。

2. 点击查询窗口底部的省略号，选择 **Load demo queries**（加载演示查询）。注意，加载演示查询会替换你当前所有的查询标签页。演示查询会加载到多个标签页中：

   ![演示查询](../en/assets/tutorial-sql-demo-queries.png)

3. 点击 **Demo 1** 标签页。该查询会把示例数据摄取到名为 **kttm_simple** 的数据源中。再次点击 **Demo 1** 标签页的标题，留意其中的选项：你可以重命名、复制和克隆标签页。

4. 点击 **Run** 摄取数据。

5. 摄取完成后，Druid 会显示完成插入查询所用的时间，新的数据源 **kttm_simple** 也会出现在左侧窗格中。

## 查看和过滤查询结果 {#view-and-filter-query-results}

在本节中，你将针对新数据源运行一些查询，并对查询结果执行一些操作。

1. 点击现有标签页右侧的 **+**，打开一个新的查询标签页。

2. 在左侧窗格中点击数据源名称 **kttm_simple**，会显示一些自动生成的查询：

   ![自动生成的查询](../en/assets/tutorial-sql-auto-queries.png)

3. 点击 **SELECT * FROM kttm_simple** 并运行查询。

4. 在查询结果窗格中，点击 **browser** 列中任意一处 **Chrome**，然后点击 **Filter on: browser = 'Chrome'** 过滤结果。

## 运行聚合查询 {#run-aggregate-queries}

[聚合函数](../querying/sql-aggregations.md)可以对一组值进行计算并返回单个值。

在本节中，你将运行一些使用聚合函数的查询，并借助专为构建查询而设计的快捷功能，对结果执行一些操作。

1. 打开一个新的查询标签页。

2. 在左侧窗格中点击 **kttm_simple**，显示自动生成的查询。

3. 点击 **SELECT COUNT(*) AS "Count" FROM kttm_simple** 并运行查询。

4. 运行包含聚合函数的查询后，Query 视图会提供更多选项。

   点击 **kttm_simple** 数据源左侧的箭头以显示各列，然后点击 **country** 列。此时会出现若干选项，可以向查询添加基于 country 的过滤器和聚合函数：

   ![count distinct](../en/assets/tutorial-sql-count-distinct.png)

5. 点击 **Aggregate > COUNT(DISTINCT "country")**，把该子句添加到查询中。查询现在如下所示：
   
   ```sql
   SELECT COUNT(*) AS "Count",
      COUNT(DISTINCT "country") AS "dist_country"
   FROM "kttm_simple"
   GROUP BY ()
   ```
   注意，在构建查询时，可以把本例中的 `dist_country` 之类的列名用作快捷引用。

6. 运行更新后的查询：

   ![聚合查询](../en/assets/tutorial-sql-aggregate-query.png)

7. 点击 **Engine: Auto (SQL native)** 显示引擎选项：**Native** 用于原生（基于 JSON 的）查询，**SQL native** 用于 Druid SQL 查询，**SQL MSQ-task** 用于基于 SQL 的摄取。

   选择 **Auto**，让 Druid 根据你输入的查询自动选择最高效的引擎。

8. 你还可以在引擎菜单中编辑查询上下文，并关闭一些查询默认设置。

   取消勾选 **Use approximate COUNT(DISTINCT)** 并重新运行查询。结果中的国家数量会变少，因为计算变得更加精确了。更多信息请参阅 [SQL 聚合函数](../querying/sql-aggregations.md)。

9.  如果你不确定某个函数的具体作用，Query 视图可以提供该函数的相关信息。

    删除查询行 `COUNT(DISTINCT country) AS dist_country` 的内容，改为输入 `COUNT(DISTINCT)`。此时会显示该函数的帮助对话框：
    
    ![count distinct 帮助](../en/assets/tutorial-sql-count-distinct-help.png)

    点击帮助窗口外部即可关闭它。

10. 你可以在结果窗格中对计算列执行操作。

    点击结果列标题 **dist_country COUNT(DISTINCT "country")** 查看可用选项：
    
    ![结果列操作](../en/assets/tutorial-sql-result-column-actions.png)

11.  选择 **Edit column**（编辑列），把 **Output name**（输出名称）改为 **Distinct countries**。

## 生成执行计划 {#generate-an-explain-plan}

在本节中，你将为查询生成执行计划（explain plan）。执行计划会展示完整的查询细节，以及 Druid 执行该查询所进行的全部操作。

Druid 会对特定[类型](../querying/sql-translation.md#query-types)的查询进行优化。关于如何解读执行计划，并利用其中的细节提升查询性能，请参阅 [SQL 查询转换](../querying/sql-translation.md)。

1. 打开一个新的查询标签页。

2. 在左侧窗格中点击 **kttm_simple**，显示自动生成的查询。

3. 点击 **SELECT * FROM kttm_simple** 并运行查询。

4. 点击查询窗口底部的省略号，选择 **Explain SQL query**。查询计划会在新窗口中打开：

   ![查询计划](../en/assets/tutorial-sql-query-plan.png)

5. 点击 **Open in new tab**（在新标签页中打开）。你可以查看查询细节，并根据需要修改查询。

6. 把 limit 从 1001 改为 2001：
   
   ```sql
   "Limit": 2001,
   ```
   
   然后运行查询，确认更新后的查询返回 2,001 条结果。

## 试用更多功能 {#try-out-a-few-more-features}

在本节中，你将试用 Query 视图的更多实用功能。

### 使用计算器模式 {#use-calculator-mode}

不带 FROM 子句的查询会以计算器模式运行，这有助于你理解函数的工作方式。更多信息请参阅 [Druid SQL 函数](../querying/sql-functions.md)参考。

1. 打开一个新的查询标签页，输入以下内容：
   ```sql
   SELECT SQRT(49)
   ```

2. 运行查询，得到结果 `7`。

### 下载查询结果 {#download-query-results}

你可以以 CSV、TSV 或换行分隔的 JSON 格式下载查询结果。

1. 打开一个新的查询标签页并运行一条查询，例如：
   
   ```sql
   SELECT DISTINCT platform
   FROM kttm_simple
   ```

2. 在结果窗格上方点击向下箭头，选择 **Download results as… CSV**。

### 查看查询历史 {#view-query-history}

在任意查询标签页中，点击查询窗口底部的省略号，选择 **Query history**（查询历史）。

你可以点击左侧的链接，查看在某个日期和时间运行过的查询，也可以在新的查询标签页中打开以前运行过的查询。

## 延伸阅读 {#further-reading}

有关摄取和查询数据的更多信息，请参阅以下主题：

- [快速入门](./index.md)：介绍如何开始使用 Druid。
- [教程：查询数据](tutorial-query.md)：提供可在 Druid 数据上运行的查询示例。
- [摄取](../ingestion/index.md)：概述摄取以及 Druid 中可用的摄取方式。
- [基于 SQL 的摄取](../multi-stage-query/index.md)：概述基于 SQL 的摄取。
- [基于 SQL 的摄取查询示例](../multi-stage-query/examples.md)：提供适用于各种用例的基于 SQL 的摄取示例。
- [Druid SQL 入门](https://github.com/implydata/learn-druid/tree/main/notebooks)：深入了解 Druid SQL。
