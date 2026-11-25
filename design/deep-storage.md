---
title: "深度存储"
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

# 深度存储

深度存储是存放段的地方。它是一种存储机制，但并不由 Apache&circledR; Druid 提供。这一深度存储基础设施决定了数据的持久性级别。只要 Druid 进程能够访问这一存储基础设施并读取其中存储的段，那么无论丢失多少个 Druid 节点，都不会丢失数据。如果段从这一存储层中消失，那么这些段所代表的数据也就丢失了。

除了作为段的后备存储外，你还可以使用 [从深度存储查询](#querying-from-deep-storage) 功能，对主要存储在深度存储中的段运行查询。你所配置的 [加载规则](../operations/rule-configuration.md#load-rules) 决定了段是主要存在于深度存储中，还是同时存在于深度存储和 Historical 进程中。

## 深度存储选项 {#deep-storage-options}

Druid 支持多种深度存储选项，包括各大云服务商提供的 blob 存储。请选择适合你环境的一种。

### 本地存储 {#local}

本地存储适用于以下场景：

- 你只有一台服务器。
- 或者，你有多台服务器，并且它们都能访问同一个共享文件系统（例如 NFS）。

在多服务器的生产集群中，不建议使用基于共享文件系统的本地存储，而是推荐
使用基于云的深度存储（[Amazon S3](#amazon-s3-or-s3-compatible)、[Google Cloud Storage](#google-cloud-storage)
或 [Azure Blob Storage](#azure-blob-storage)）、兼容 S3 的存储（如 Minio）或 [HDFS](#hdfs)。与搭建共享文件系统相比，这些选项
通常更方便、更易扩展，也更加健壮。

`common.runtime.properties` 中的以下配置适用于本地存储：

|属性|可选值|描述|默认值|
|--------|---------------|-----------|-------|
|`druid.storage.type`|`local`||必须设置。|
|`druid.storage.storageDirectory`|任意本地目录|用于存储段的目录。必须与 `druid.segmentCache.locations` 和 `druid.segmentCache.infoDir` 不同。|`/tmp/druid/localStorage`|
|`druid.storage.zip`|`true`、`false`|`druid.storage.storageDirectory` 中的段是以目录（`false`）还是 zip 文件（`true`）的形式写入。|`false`|

例如：

```
druid.storage.type=local
druid.storage.storageDirectory=/tmp/druid/localStorage
```

`druid.storage.storageDirectory` 必须设置为与 `druid.segmentCache.locations` 或
`druid.segmentCache.infoDir` 不同的路径。

### Amazon S3 或兼容 S3 的存储 {#amazon-s3-or-s3-compatible}

请参阅 [`druid-s3-extensions`](../development/extensions-core/s3.md)。

### Google Cloud Storage {#google-cloud-storage}

请参阅 [`druid-google-extensions`](../development/extensions-core/google.md)。

### Azure Blob Storage {#azure-blob-storage}

请参阅 [`druid-azure-extensions`](../development/extensions-core/azure.md)。

### HDFS {#hdfs}

请参阅 [druid-hdfs-storage 扩展文档](../development/extensions-core/hdfs.md)。

### 其他选项 {#additional-options}

有关更多深度存储选项，请参阅我们的 [扩展列表](../configuration/extensions.md)。

## 从深度存储查询 {#querying-from-deep-storage}

虽然从深度存储查询的性能不如查询 Historical 进程磁盘上存储的段，但你可以通过从深度存储查询来访问那些不常用、或者不需要 Druid 传统上提供的极低延迟的段。这是用一部分性能换取更低的总存储成本：你无需增加 Historical 进程的数量或容量，就能访问更多的数据。

有关如何运行查询，请参阅 [从深度存储查询](../querying/query-from-deep-storage.md)。
