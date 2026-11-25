---
title: "加载文件"
sidebar_label: "以原生方式加载文件"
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

# 加载文件

本教程演示如何使用 Apache Druid 的原生批量摄取功能，将文件中的数据加载到 Apache&circledR; Druid 中。

在 Druid 中，你需要向 Druid Overlord 提交一个*摄取任务*规范来启动数据加载。摄取规范可以手工编写，
也可以使用 Web 控制台内置的_数据加载器_来生成。 

在生产环境中，你很可能希望将数据摄取自动化。本教程首先介绍如何直接在 Web 控制台中提交摄取规范，
然后介绍几种便于自动化的批量数据摄取方式&mdash;&mdash;即从命令行进行摄取。 

## 使用规范加载数据（通过控制台） {#loading-data-with-a-spec-via-console}

Druid 安装包中包含以下原生批量摄取任务规范示例，位于 `quickstart/tutorial/wikipedia-index.json`，为方便起见展示如下。
它已配置为读取输入文件 `quickstart/tutorial/wikiticker-2015-09-12-sampled.json.gz`：

```json
{
  "type" : "index_parallel",
  "spec" : {
    "dataSchema" : {
      "dataSource" : "wikipedia",
      "dimensionsSpec" : {
        "dimensions" : [
          "channel",
          "cityName",
          "comment",
          "countryIsoCode",
          "countryName",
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
          { "name": "added", "type": "long" },
          { "name": "deleted", "type": "long" },
          { "name": "delta", "type": "long" }
        ]
      },
      "timestampSpec": {
        "column": "time",
        "format": "iso"
      },
      "metricsSpec" : [],
      "granularitySpec" : {
        "type" : "uniform",
        "segmentGranularity" : "day",
        "queryGranularity" : "none",
        "intervals" : ["2015-09-12/2015-09-13"],
        "rollup" : false
      }
    },
    "ioConfig" : {
      "type" : "index_parallel",
      "inputSource" : {
        "type" : "local",
        "baseDir" : "quickstart/tutorial/",
        "filter" : "wikiticker-2015-09-12-sampled.json.gz"
      },
      "inputFormat" :  {
        "type": "json"
      },
      "appendToExisting" : false
    },
    "tuningConfig" : {
      "type" : "index_parallel",
      "partitionsSpec": {
        "type": "dynamic"
      },
      "maxRowsInMemory" : 25000
    }
  }
}
```

该规范会创建一个名为“wikipedia”的数据源。

在 Ingestion（摄取）视图中，点击 Tasks 旁边的省略号，然后选择 `Submit JSON task`。

![在 Tasks 视图中添加任务](../assets/tutorial-batch-submit-task-01.png "在 Tasks 视图中添加任务")

这会打开规范提交对话框，你可以把上面的规范粘贴进去。

![Query 视图](../assets/tutorial-batch-submit-task-02.png "Query 视图")

提交规范后，稍等片刻让数据完成加载，之后就可以查询数据了。


## 从命令行加载数据 {#loading-data-from-the-command-line}

要从命令行加载数据，你需要通过 Druid Overlord 的任务 API，以 POST 方式向其提交摄取规范。

在 Druid 安装包的根目录下运行以下命令：

```bash
curl -X POST http://localhost:8081/druid/indexer/v1/task \
  -H "Content-Type: application/json" \
  -d @quickstart/tutorial/wikipedia-index.json
```
如果提交成功，Druid 会输出类似如下的任务 ID：

```bash
{"task":"index_parallel_wikipedia_oiemabcp_2026-07-07T16:05:33.242Z"}
```

稍等片刻让数据完成加载，然后继续查询数据。


## 查询数据 {#querying-your-data}

数据加载完成后，请按照[查询教程](../tutorials/tutorial-query.md)对新加载的数据运行一些示例查询。


## 清理 {#cleanup}

如果你想继续学习其他摄取教程，需要先关闭集群，并删除 Druid 安装包下 `var` 目录中的内容来重置集群状态，因为其他教程也会写入同一个“wikipedia”数据源。


## 延伸阅读 {#further-reading}

有关加载批量数据的更多信息，请参阅[原生批量摄取文档](../ingestion/native-batch.md)。
