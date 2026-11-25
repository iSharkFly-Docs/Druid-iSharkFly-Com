---
title: "导出查询结果"
sidebar_label: "导出结果"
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

# 导出查询结果

本教程演示如何使用 Apache&circledR; Druid SQL 的 [EXTERN](../multi-stage-query/reference.md#extern-function) 函数导出数据。

## 前提条件 {#prerequisites}

在按照本教程操作之前，请先按照[本地快速入门](index.md)中的说明下载 Druid。
先不要启动 Druid，本教程中会进行这一步。

你应该熟悉在 Druid 中摄取和查询数据。
如果还不熟悉，请先完成[查询数据](../tutorials/tutorial-query.md)教程。

## 将查询结果导出到本地文件系统 {#export-query-results-to-the-local-file-system}

本示例演示如何配置 Druid，把数据导出到本地文件系统。
虽然可以借助这种方式学习导出数据的 EXTERN 语法，但它不适用于生产环境。

### 配置 Druid 本地导出目录 {#configure-druid-local-export-directory}

以下命令把 Druid 导出的基础路径设置为 `/tmp/druid/`。
如果运行 Druid 的账户无权访问 `/tmp/druid/`，请修改该路径，
例如改为 `/Users/Example/druid`。
如果在这一步修改了路径，后续所有步骤都要使用修改后的路径。

在 Druid 发行包的根目录下运行以下命令：

```bash
export export_path="/tmp/druid"
sed -i -e $'$a\\\n\\\n\\\n#\\\n###Local export\\\n#\\\ndruid.export.storage.baseDir='$export_path' conf/druid/auto/_common/common.runtime.properties
```

这会在位于 `conf/druid/auto/_common` 的 Druid 配置文件 `common.runtime.properties` 中添加以下内容：

```
#
###Local export
#
druid.export.storage.baseDir=/tmp/druid/
```

### 启动 Druid 并加载示例数据 {#start-druid-and-load-sample-data}

1. 在 Druid 发行包的根目录下，按如下方式启动 Druid：

     ```bash
    ./bin/start-druid
     ```
1. Druid 启动后，在浏览器中打开 [http://localhost:8888/](http://localhost:8888/) 访问 Web 控制台。
1. 在 [Query 视图](http://localhost:8888/unified-console.html#workbench)中运行以下命令，加载 Wikipedia 示例数据集：
     ```sql
     REPLACE INTO "wikipedia" OVERWRITE ALL
     WITH "ext" AS (
       SELECT *
       FROM TABLE(
         EXTERN(
           '{"type":"http","uris":["https://druid.apache.org/data/wikipedia.json.gz"]}',
           '{"type":"json"}'
         )
       ) EXTEND ("isRobot" VARCHAR, "channel" VARCHAR, "timestamp" VARCHAR, "flags" VARCHAR, "isUnpatrolled" VARCHAR, "page" VARCHAR, "diffUrl" VARCHAR, "added" BIGINT, "comment" VARCHAR, "commentLength" BIGINT, "isNew" VARCHAR, "isMinor" VARCHAR, "delta" BIGINT, "isAnonymous" VARCHAR, "user" VARCHAR, "deltaBucket" BIGINT, "deleted" BIGINT, "namespace" VARCHAR, "cityName" VARCHAR, "countryName" VARCHAR, "regionIsoCode" VARCHAR, "metroCode" BIGINT, "countryIsoCode" VARCHAR, "regionName" VARCHAR)
     )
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
     PARTITIONED BY DAY
     ```

### 用查询导出数据 {#query-to-export-data}

打开一个新标签页，运行以下查询，把查询结果导出到路径
`/tmp/druid/wiki_example`。
该路径必须是 `druid.export.storage.baseDir` 的子目录。


```sql
INSERT INTO
  EXTERN(
    local(exportPath => '/tmp/druid/wiki_example')
        )
AS CSV
SELECT "channel",
  SUM("delta") AS "changes"
FROM "wikipedia"
GROUP BY 1
LIMIT 10
```

Druid 会把查询结果导出到 `/tmp/druid/wiki_example` 目录。
运行以下命令列出该目录的内容：

```bash
ls /tmp/druid/wiki_example
```

结果包括一个导出数据的 CSV 文件和一个目录。

## 将查询结果导出到云存储 {#export-query-results-to-cloud-storage}

导出到云存储的步骤与导出到本地文件系统类似。
Druid 支持将 Amazon S3 或 Google Cloud Storage（GCS）作为云存储目标。

1. 为你的云存储目标启用相应的扩展。请参阅[加载核心扩展](../configuration/extensions.md#loading-core-extensions)。
   - **Amazon S3**：`druid-s3-extensions`
   - **GCS**：`google-extensions`
  更多信息请参阅[加载核心扩展](../configuration/extensions.md#loading-core-extensions)。
1. 为你的云存储目标配置以下附加属性，并根据情况把 `{CLOUD}` 替换为 `s3` 或 `google`：
   - `druid.export.storage.{CLOUD}.tempLocalDir`：查询引擎暂存待导出文件的本地临时目录。
   - `druid.export.storage.{CLOUD}.allowedExportPaths`：允许作为 Druid 导出位置的 S3 或 GS 前缀。例如 `[\"s3://bucket1/export/\",\"s3://bucket2/export/\"]` 或 `[\"gs://bucket1/export/\", \"gs://bucket2/export/\"]`。
   - `druid.export.storage.{CLOUD}.maxRetry`：调用云 API 的最大尝试次数，用于避免因瞬时错误导致失败。
   - `druid.export.storage.s3.chunkSize`：存储在临时目录中的单个数据块的最大大小。
1. 确认实例角色对存储桶和文件夹拥有正确的权限：读取、写入、创建和删除。请参阅[持久存储的权限](../multi-stage-query/security.md#permissions-for-durable-storage)。
1. 根据你的云存储类型使用相应的查询语法。例如：

   <Tabs :tabs='[{"label":"S3","value":"1"},{"label":"GCS","value":"2"}]'>

   <TabItem value="1">

    ```sql
    INSERT INTO
    EXTERN(
      s3(bucket => 'your_bucket', prefix => 'prefix/to/files', assumeRoleArn => 'arn:aws:iam::some-role'))
    AS CSV
    SELECT "channel",
    SUM("delta") AS "changes"
    FROM "wikipedia"
    GROUP BY 1
    LIMIT 10
    ```

   </TabItem>

   <TabItem value="2">

   ```sql
   INSERT INTO
   EXTERN
    google(bucket => 'your_bucket', prefix => 'prefix/to/files')
   AS CSV
   SELECT "channel",
   SUM("delta") AS "changes"
   FROM "wikipedia"
   GROUP BY 1
   LIMIT 10
   ``` 

   </TabItem>

   </Tabs>

1. 查询时，使用查询上下文参数 `rowsPerPage` 来限制输出文件的大小。虽然可以在查询末尾加上一个非常大的 LIMIT 来强制 Druid 只生成单个文件，但我们不推荐这种做法。

## 了解更多 {#learn-more}

更多信息请参阅以下主题：

* [导出到目标位置](../multi-stage-query/reference.md#extern-to-export-to-a-destination)：EXTERN 的参考文档。
* [基于 SQL 的摄取安全](../multi-stage-query/security.md#permissions-for-durable-storage)：MSQ 对云存储权限的要求。
