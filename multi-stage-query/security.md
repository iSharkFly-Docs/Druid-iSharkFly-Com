---
title: "基于 SQL 的摄取的安全性"
sidebar_label: "安全性"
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

# 基于 SQL 的摄取的安全性

所有通过身份认证的用户都可以通过 UI 和 API 使用多阶段查询任务引擎（MSQ 任务引擎）。但是，
如果没有额外的权限，用户无法发起读取或写入 Druid 数据源或外部数据的查询。所需的权限取决于用户要执行的操作。

提交查询时：

- 从 Druid 数据源执行 SELECT 需要该数据源的 READ DATASOURCE 权限。
- 向 Druid 数据源执行 [INSERT](reference.md#insert) 或 [REPLACE](reference.md#replace) 需要目标数据源的 WRITE DATASOURCE
  和 READ DATASOURCE 权限。（特殊情况：如果设置了
  [`druid.sql.planner.authorizeTableVisibility = false`](../configuration/index.md#sql)，则只需要 WRITE DATASOURCE
  权限。）
- [EXTERN](reference.md#extern-function) 以及特定于输入源的表函数需要对名为 "EXTERNAL"、类型为 "EXTERNAL" 的资源
  拥有 READ 权限。没有正确权限的用户
  在运行包含 `EXTERN` 的查询时会遇到 403 错误。

查询提交后，会作为 [`query_controller`](concepts.md#execution-flow) 任务执行。用户提交给 MSQ 任务引擎的查询任务
属于 Overlord 任务，因此遵循 Overlord 的安全模型。这意味着，有权访问 Overlord API 的用户即使没有提交该查询，
也可以执行某些操作，包括获取查询状态或取消查询。有关 Overlord API 和任务 API 的更多信息，请参阅[基于
SQL 的摄取 API](../api-reference/sql-ingestion-api.md)。

:::info
 请记住，任何有权访问 Overlord API 的用户，只需具备 WRITE DATASOURCE 权限即可提交 `query_controller` 任务。
:::

根据用户要执行的操作，他们可能还需要以下权限：

- `INSERT` 或 `REPLACE` 查询：用户必须拥有输出数据源的 DATASOURCE READ 权限。
- `SELECT` 查询：用户必须拥有 `__query_select` 数据源的 READ 权限，这是一个会被自动创建的占位（stub）数据源。
  



## 持久存储的权限 {#permissions-for-durable-storage}

MSQ 任务引擎在运行查询时可以使用 Amazon S3 或 Azure Blob Storage 来存储中间文件。为了上传、读取、移动和删除这些中间文件，MSQ 任务引擎需要特定于存储提供商的某些权限。

### S3 {#s3}

MSQ 任务引擎需要以下权限，以便向 S3 推送、从 S3 获取以及删除中间阶段结果：

- `s3:GetObject`：用于获取文件。注意，`GetObject` 还需要对所获取的对象具有读取权限。
- `s3:PutObject`：用于上传文件。
- `s3:AbortMultipartUpload`：用于取消文件上传。
- `s3:DeleteObject`：用于删除不再需要的文件。

### Azure {#azure}

MSQ 任务引擎需要以下权限，以便向 Azure 推送、从 Azure 获取以及删除中间阶段结果：

- `Microsoft.Storage/storageAccounts/blobServices/containers/blobs/read`：用于读取和列出持久存储中的文件。
- `Microsoft.Storage/storageAccounts/blobServices/containers/blobs/write`：用于向持久存储写入文件。
- `Microsoft.Storage/storageAccounts/blobServices/containers/blobs/add/action`：用于在持久存储中创建文件。
- `Microsoft.Storage/storageAccounts/blobServices/containers/blobs/delete`：用于删除不再需要的文件。

<!--TBD GCS-->
