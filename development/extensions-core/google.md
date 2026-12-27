---
title: "Google Cloud Storage"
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

# Google Cloud Storage

## Google Cloud Storage 扩展 {#google-cloud-storage-extension}

该扩展可以实现以下两项功能：
* [摄取数据](#reading-data-from-google-cloud-storage)：从存储在 Google Cloud Storage 中的文件摄取数据。
* 将段写入 GCS 中的[深度存储](#deep-storage)。

要使用该 Apache&circledR; Druid 扩展，请在扩展加载列表中[加载](../../configuration/extensions.md#loading-extensions) `druid-google-extensions`。

### 必需的配置 {#required-configuration}

要配置与 Google Cloud 的连接，请在环境变量中设置 `GOOGLE_APPLICATION_CREDENTIALS=/path/to/service_account_keyfile` 后再启动 Druid 进程。

### 从 Google Cloud Storage 读取数据 {#reading-data-from-google-cloud-storage}

[Google Cloud Storage 输入源](../../ingestion/input-sources.md)由[并行任务](../../ingestion/native-batch.md)支持，可直接从 Google Cloud Storage 读取对象。

### 深度存储 {#deep-storage}

段可以通过本扩展或 [druid-hdfs-storage 扩展](../extensions-core/hdfs.md)写入 Google Cloud Storage 深度存储。

#### 配置 {#configuration}

要配置与 Google Cloud 的连接，请在环境变量中设置 `GOOGLE_APPLICATION_CREDENTIALS=/path/to/service_account_keyfile` 后再启动 Druid 进程。

|属性|描述|可选值|默认值|
|--------|---------------|-----------|-------|
|`druid.storage.type`|google||必须设置。|
|`druid.google.bucket`||Google Storage 存储桶名称。|必须设置。|
|`druid.google.prefix`|将添加到发布到 Google 深度存储的段的 blob 名称前的前缀字符串| |""|
|`druid.google.maxListingLength`|每次检索时，与给定前缀匹配的输入文件的最大数量| |1024|
|`druid.storage.compressionFormat`|应用于 Google Cloud Storage 深度存储中段的压缩格式。支持的值为 `zip` 和 `none`（未压缩的对象目录）。以未压缩方式写入段需要具有删除段路径下对象的权限，以便推送时替换已存在的段。|`zip`、`none`|`zip`|
|`druid.storage.zip`|已弃用，请改用 `druid.storage.compressionFormat`。段是以对象目录形式写入（`false`）还是以单个 `index.zip` 对象写入（`true`）。以未压缩方式写入段需要具有删除段路径下对象的权限，以便推送时替换已存在的段。|`true`、`false`|`true`|
