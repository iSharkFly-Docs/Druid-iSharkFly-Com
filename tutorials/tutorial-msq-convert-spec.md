---
title: "将摄取规范转换为基于 SQL 的摄取"
sidebar_label: "将摄取规范转换为 SQL"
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

# 将摄取规范转换为基于 SQL 的摄取

:::info
 本页介绍使用[多阶段查询（MSQ）任务引擎](../multi-stage-query/index.md)进行基于 SQL 的批量摄取。
 请参考[摄取方法](../ingestion/index.md#batch)表格，确定哪种摄取方法适合你。
:::

如果你已经在使用[原生批量摄取](../ingestion/native-batch.md)摄取数据，可以通过 [Web 控制台](../operations/web-console.md)将摄取规范转换为 SQL 查询，供多阶段查询任务引擎用来摄取数据。

本教程演示如何在 Web 控制台中将摄取规范转换为查询任务。

要将摄取规范转换为查询任务，请执行以下操作：

1. 在 Web 控制台的 **Query**（查询）视图中，找到包含 **Run**（运行）按钮的菜单栏。
2. 点击省略号图标，选择 **Convert ingestion spec to SQL**（将摄取规范转换为 SQL）。
  ![将摄取规范转换为 SQL](../en/assets/multi-stage-query/tutorial-msq-convert.png "Convert ingestion spec to SQL")
3. 在 **Ingestion spec to covert** 窗口中插入你的摄取规范。你可以使用自己的规范，也可以使用本教程提供的示例摄取规范。示例规范使用托管在 `https://druid.apache.org/data/wikipedia.json.gz` 的数据，并将其加载到名为 `wikipedia` 的表中：

   <details>
   <summary>显示规范</summary>

   ```json
   {
     "type": "index_parallel",
     "spec": {
       "ioConfig": {
         "type": "index_parallel",
         "inputSource": {
           "type": "http",
           "uris": [
             "https://druid.apache.org/data/wikipedia.json.gz"
           ]
         },
         "inputFormat": {
           "type": "json"
         }
       },
       "tuningConfig": {
         "type": "index_parallel",
         "partitionsSpec": {
           "type": "dynamic"
         }
       },
       "dataSchema": {
         "dataSource": "wikipedia",
         "timestampSpec": {
           "column": "timestamp",
           "format": "iso"
         },
         "dimensionsSpec": {
           "dimensions": [
             "isRobot",
             "channel",
             "flags",
             "isUnpatrolled",
             "page",
             "diffUrl",
             {
               "type": "long",
               "name": "added"
             },
             "comment",
             {
               "type": "long",
               "name": "commentLength"
             },
             "isNew",
             "isMinor",
             {
               "type": "long",
               "name": "delta"
             },
             "isAnonymous",
             "user",
             {
               "type": "long",
               "name": "deltaBucket"
             },
             {
               "type": "long",
               "name": "deleted"
             },
             "namespace",
             "cityName",
             "countryName",
             "regionIsoCode",
             "metroCode",
             "countryIsoCode",
             "regionName"
           ]
         },
         "granularitySpec": {
           "queryGranularity": "none",
           "rollup": false,
           "segmentGranularity": "day"
         }
       }
     }
   }
   ```

   </details>

4. 点击 **Submit**（提交）提交规范。Web 控制台会根据基于 JSON 的摄取规范生成一个可以替代它使用的 SQL 查询。对于示例摄取规范，生成的查询如下：

   <details>
   <summary>显示查询</summary>

   ```sql
   -- This SQL query was auto generated from an ingestion spec
   REPLACE INTO wikipedia OVERWRITE ALL
   WITH source AS (SELECT * FROM TABLE(
     EXTERN(
       '{"type":"http","uris":["https://druid.apache.org/data/wikipedia.json.gz"]}',
       '{"type":"json"}',
       '[{"name":"timestamp","type":"string"},{"name":"isRobot","type":"string"},{"name":"channel","type":"string"},{"name":"flags","type":"string"},{"name":"isUnpatrolled","type":"string"},{"name":"page","type":"string"},{"name":"diffUrl","type":"string"},{"name":"added","type":"long"},{"name":"comment","type":"string"},{"name":"commentLength","type":"long"},{"name":"isNew","type":"string"},{"name":"isMinor","type":"string"},{"name":"delta","type":"long"},{"name":"isAnonymous","type":"string"},{"name":"user","type":"string"},{"name":"deltaBucket","type":"long"},{"name":"deleted","type":"long"},{"name":"namespace","type":"string"},{"name":"cityName","type":"string"},{"name":"countryName","type":"string"},{"name":"regionIsoCode","type":"string"},{"name":"metroCode","type":"string"},{"name":"countryIsoCode","type":"string"},{"name":"regionName","type":"string"}]'
     )
   ))
   SELECT
     TIME_PARSE("timestamp") AS __time,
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
   FROM source
   PARTITIONED BY DAY
   ```

   </details>

4. 检查生成的 SQL 查询，确保它符合你的需求并能按预期工作。
5. 点击 **Run** 开始摄取。
