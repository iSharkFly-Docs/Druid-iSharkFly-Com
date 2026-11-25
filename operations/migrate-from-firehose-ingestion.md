---
title: "从 firehose 迁移到输入源摄取（旧版）"
sidebar_label: "从 firehose 迁移"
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

# 从 firehose 迁移到输入源摄取（旧版）

Apache 在 0.17 版本中弃用了对 Druid firehose 的支持，并在 26.0 版本中移除了对 firehose 摄取的支持。

firehose 摄取在较新的 Druid 版本中无法工作，因此在升级之前，你必须改用定义了输入源的摄取规范。

## 从 firehose 摄取迁移到输入源 {#migrate-from-firehose-ingestion-to-an-input-source}

要从 firehose 摄取迁移，你可以使用 Druid 控制台更新摄取规范，也可以手动更新。

### 使用 Druid 控制台 {#use-the-druid-console}

要使用 Druid 控制台更新摄取规范，请打开控制台，将你的规范复制到数据加载器的 **Edit spec**（编辑规范）阶段。

Druid 会将该规范转换为定义了输入源的规范。例如，它会把下面的 [firehose 摄取规范示例](#example-firehose-ingestion-spec)转换为[迁移后的摄取规范示例](#example-ingestion-spec-after-migration)。

如果你无法使用控制台，或者使用控制台的方法遇到问题，也可以改为手动更新摄取规范。

### 手动更新摄取规范 {#update-your-ingestion-spec-manually}

要手动更新摄取规范，请先将现有规范复制到一个新文件中。有关 firehose 属性的说明，请参阅[使用 firehose 的原生批量摄取（已弃用）](../ingestion/native-batch-firehose.md)。

按如下方式编辑新文件：

1. 在 `ioConfig` 组件中，将 `firehose` 定义替换为所选输入源的 `inputSource` 定义。详见[原生批量输入源](../ingestion/input-sources.md)。
2. 将 `timeStampSpec` 定义从 `parser.parseSpec` 移到 `dataSchema` 组件中。
3. 将 `dimensionsSpec` 定义从 `parser.parseSpec` 移到 `dataSchema` 组件中。
4. 将 `format` 定义从 `parser.parseSpec` 移到 `ioConfig` 中的 `inputFormat` 定义。
5. 删除 `parser` 定义。
6. 保存文件。
你可以对照下面的[迁移后示例](#example-ingestion-spec-after-migration)检查新摄取文件的格式。
7. 使用一个临时数据源测试新的摄取规范。
8. 使用新规范成功摄取示例数据后，停止 firehose 摄取并切换到新规范。

迁移完成后，你就可以将 Druid 升级到最新版本。升级说明请参阅 [Druid 发行说明](https://druid.apache.org/downloads.html)。

### firehose 摄取规范示例 {#example-firehose-ingestion-spec}

firehose 摄取规范示例如下：

```json
{
  "type" : "index",
  "spec" : {
     "dataSchema" : {
        "dataSource" : "wikipedia",
        "metricsSpec" : [
           {
              "type" : "count",
              "name" : "count"
           },
           {
              "type" : "doubleSum",
              "name" : "added",
              "fieldName" : "added"
           },
           {
              "type" : "doubleSum",
              "name" : "deleted",
              "fieldName" : "deleted"
           },
           {
              "type" : "doubleSum",
              "name" : "delta",
              "fieldName" : "delta"
           }
        ],
        "granularitySpec" : {
           "type" : "uniform",
           "segmentGranularity" : "DAY",
           "queryGranularity" : "NONE",
           "intervals" : [ "2013-08-31/2013-09-01" ]
        },
        "parser": {
           "type": "string",
           "parseSpec": {
              "format": "json",
              "timestampSpec" : {
                 "column" : "timestamp",
                 "format" : "auto"
              },
              "dimensionsSpec" : {
                 "dimensions": ["country", "page","language","user","unpatrolled","newPage","robot","anonymous","namespace","continent","region","city"],
                 "dimensionExclusions" : []
              }
           }
        }
     },
     "ioConfig" : {
        "type" : "index",
        "firehose" : {
           "type" : "local",
           "baseDir" : "examples/indexing/",
           "filter" : "wikipedia_data.json"
        }
     },
     "tuningConfig" : {
        "type" : "index",
        "partitionsSpec": {
           "type": "single_dim",
           "partitionDimension": "country",
           "targetRowsPerSegment": 5000000
        }
     }
  }
}
```

### 迁移后的摄取规范示例 {#example-ingestion-spec-after-migration}

以下示例展示了将 [firehose 摄取规范示例](#example-firehose-ingestion-spec)迁移为使用输入源的规范后的结果：

```json
{
 "type" : "index",
 "spec" : {
   "dataSchema" : {
     "dataSource" : "wikipedia",
     "timestampSpec" : {
       "column" : "timestamp",
       "format" : "auto"
     },
     "dimensionsSpec" : {
       "dimensions": ["country", "page","language","user","unpatrolled","newPage","robot","anonymous","namespace","continent","region","city"],
       "dimensionExclusions" : []
     },
     "metricsSpec" : [
       {
         "type" : "count",
         "name" : "count"
       },
       {
         "type" : "doubleSum",
         "name" : "added",
         "fieldName" : "added"
       },
       {
         "type" : "doubleSum",
         "name" : "deleted",
         "fieldName" : "deleted"
       },
       {
         "type" : "doubleSum",
         "name" : "delta",
         "fieldName" : "delta"
       }
     ],
     "granularitySpec" : {
       "type" : "uniform",
       "segmentGranularity" : "DAY",
       "queryGranularity" : "NONE",
       "intervals" : [ "2013-08-31/2013-09-01" ]
     }
   },
   "ioConfig" : {
     "type" : "index",
     "inputSource" : {
       "type" : "local",
       "baseDir" : "examples/indexing/",
       "filter" : "wikipedia_data.json"
      },
      "inputFormat": {
        "type": "json"
      }
   },
   "tuningConfig" : {
     "type" : "index",
     "partitionsSpec": {
       "type": "single_dim",
       "partitionDimension": "country",
       "targetRowsPerSegment": 5000000
     }
   }
 }
}
```

## 了解更多 {#learn-more}

更多信息请参阅以下页面：

- [摄取](../ingestion/index.md)：Druid 摄取过程概述。
- [原生批量摄取](../ingestion/native-batch.md)：所支持的原生批量索引任务说明。
- [摄取规范参考](../ingestion/ingestion-spec.md)：摄取规范中各组件和属性的说明。
