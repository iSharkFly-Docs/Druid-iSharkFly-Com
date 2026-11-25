---
title: "使用基于 SQL 的摄取加载文件"
sidebar_label: "使用 SQL 加载文件"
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

# 使用基于 SQL 的摄取加载文件

:::info
 本页介绍使用[多阶段查询（MSQ）任务引擎](../multi-stage-query/index.md)进行基于 SQL 的批量摄取。
 请参考[摄取方法](../ingestion/index.md#batch)表格，确定哪种摄取方法适合你。
:::

本教程演示如何使用 **Connect external data**（连接外部数据）向导，生成一个引用外部托管数据的查询。

下面的示例使用 EXTERN 查询位于 https://druid.apache.org/data/wikipedia.json.gz 的 JSON 文件。

虽然你可以在 UI 中手动编写查询，但也可以让 Druid 为你生成一个基础查询，再根据需要进行修改。

要从外部数据生成查询，请执行以下操作：

1. 在 Web 控制台的 **Query**（查询）视图中，点击 **Connect external data**。
2. 在 **Select input type**（选择输入类型）页面上，选择 **HTTP(s)**，并在 **URIs** 字段中输入以下值：`https://druid.apache.org/data/wikipedia.json.gz`。HTTP 认证的用户名和密码保持为空。
3. 点击 **Connect data**（连接数据）。
4. 在 **Parse**（解析）页面上，你可以在将数据加载到 Druid 之前执行一些额外操作：
   - 展开某一行，查看它对应于源中的哪些数据。
   - 通过选择 **Input format**（输入格式）及其相关选项来自定义 Druid 处理数据的方式，例如为 JSON 文件添加 **JSON parser features**（JSON 解析器特性）。
5. 准备就绪后，点击 **Done**（完成）。你会回到 **Query** 视图，在那里可以看到一个初始查询，它会将外部源中的数据插入名为 `wikipedia` 的表中。

   <details>
   <summary>显示查询</summary>

   ```sql
   REPLACE INTO "wikipedia" OVERWRITE ALL
   WITH ext AS (SELECT *
   FROM TABLE(
     EXTERN(
       '{"type":"http","uris":["https://druid.apache.org/data/wikipedia.json.gz"]}',
       '{"type":"json"}',
       '[{"name":"isRobot","type":"string"},{"name":"channel","type":"string"},{"name":"timestamp","type":"string"},{"name":"flags","type":"string"},{"name":"isUnpatrolled","type":"string"},{"name":"page","type":"string"},{"name":"diffUrl","type":"string"},{"name":"added","type":"long"},{"name":"comment","type":"string"},{"name":"commentLength","type":"long"},{"name":"isNew","type":"string"},{"name":"isMinor","type":"string"},{"name":"delta","type":"long"},{"name":"isAnonymous","type":"string"},{"name":"user","type":"string"},{"name":"deltaBucket","type":"long"},{"name":"deleted","type":"long"},{"name":"namespace","type":"string"},{"name":"cityName","type":"string"},{"name":"countryName","type":"string"},{"name":"regionIsoCode","type":"string"},{"name":"metroCode","type":"long"},{"name":"countryIsoCode","type":"string"},{"name":"regionName","type":"string"}]'
     )
   ))
   SELECT
     TIME_PARSE("timestamp") AS __time,
     isRobot,
     channel,
     flags,
     isUnpatrolled,
     page,
     diffUrl,
     added,
     comment,
     commentLength,
     isNew,
     isMinor,
     delta,
     isAnonymous,
     user,
     deltaBucket,
     deleted,
     namespace,
     cityName,
     countryName,
     regionIsoCode,
     metroCode,
     countryIsoCode,
     regionName
   FROM ext
   PARTITIONED BY DAY
   ```
   </details>

6. 检查并根据需要修改查询。例如，你可以重命名表或更改段粒度。如果要按 ALL 以外的粒度分区，请在 SELECT 语句中包含 `TIME_PARSE("timestamp") AS __time`。

   例如，要指定按天的段粒度，请将分区方式改为 `PARTITIONED BY DAY`：

     ```sql
      INSERT INTO ...
      SELECT
        TIME_PARSE("timestamp") AS __time,
      ...
      ...
      PARTITIONED BY DAY
     ```

1. 你还可以选择点击 **Preview**（预览），在摄取之前检查数据。预览会去掉 REPLACE INTO 子句并添加 LIMIT 来运行查询。
   这样你可以在确认插入之前了解数据的大致样子。
   LIMIT 能让查询运行得更快，但可能导致结果不完整。
2. 点击 **Run**（运行）启动查询。查询会返回包括运行时长和插入表中的行数在内的信息。

## 查询数据 {#query-the-data}

摄取完成后，就可以查询 `wikipedia` 表了。
例如，你可以分析表中的数据，生成热门频道列表：

```sql
SELECT
  channel,
  COUNT(*)
FROM "wikipedia"
GROUP BY channel
ORDER BY COUNT(*) DESC
```

借助 EXTERN 函数，你也可以直接对外部数据运行同样的查询，而无需先摄取数据：

<details>
<summary>显示查询</summary>

```sql
SELECT
  channel,
  COUNT(*)
FROM TABLE(
  EXTERN(
    '{"type": "http", "uris": ["https://druid.apache.org/data/wikipedia.json.gz"]}',
    '{"type": "json"}',
    '[{"name": "added", "type": "long"}, {"name": "channel", "type": "string"}, {"name": "cityName", "type": "string"}, {"name": "comment", "type": "string"}, {"name": "commentLength", "type": "long"}, {"name": "countryIsoCode", "type": "string"}, {"name": "countryName", "type": "string"}, {"name": "deleted", "type": "long"}, {"name": "delta", "type": "long"}, {"name": "deltaBucket", "type": "string"}, {"name": "diffUrl", "type": "string"}, {"name": "flags", "type": "string"}, {"name": "isAnonymous", "type": "string"}, {"name": "isMinor", "type": "string"}, {"name": "isNew", "type": "string"}, {"name": "isRobot", "type": "string"}, {"name": "isUnpatrolled", "type": "string"}, {"name": "metroCode", "type": "string"}, {"name": "namespace", "type": "string"}, {"name": "page", "type": "string"}, {"name": "regionIsoCode", "type": "string"}, {"name": "regionName", "type": "string"}, {"name": "timestamp", "type": "string"}, {"name": "user", "type": "string"}]'
  )
)
GROUP BY channel
ORDER BY COUNT(*) DESC
```

</details>

## 延伸阅读 {#further-reading}

了解更多信息，请参阅以下主题：

* [基于 SQL 的摄取概述](../multi-stage-query/index.md)：进一步了解基于 SQL 的摄取。
* [基于 SQL 的摄取参考](../multi-stage-query/reference.md)：上下文参数、函数和错误码的参考信息。
