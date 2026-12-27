---
title: "Microsoft Azure"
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

# Microsoft Azure

## Azure 扩展 {#azure-extension}

该扩展允许你执行以下操作：

* [摄取数据](#ingest-data-from-azure)：从 Azure Blob Storage 中存储的对象摄取数据。
* [写入段](#store-segments-in-azure)到 Azure Blob Storage 作为深度存储。
* [持久化任务日志](#persist-task-logs-in-azure)到 Azure Blob Storage 以便长期保存。

:::info

要使用该 Apache&circledR; Druid 扩展，请在扩展加载列表中[加载](../../configuration/extensions.md#loading-extensions) `druid-azure-extensions`。

:::

### 从 Azure 摄取数据 {#ingest-data-from-azure}

使用 [MSQ](../../multi-stage-query/index.md) 或原生批量[并行任务](../../ingestion/native-batch.md)，并配合 [Azure 输入源](../../ingestion/input-sources.md#azure-input-source)（`azureStorage`）进行摄取，可直接从 Azure Blob Storage 读取对象。

### 在 Azure 中存储段 {#store-segments-in-azure}

:::info

要将 Azure 用作深度存储，请设置 `druid.storage.type=azure`。

:::

#### 配置位置 {#configure-location}

使用以下属性配置段的存储位置：

| 属性 | 描述 | 默认值 |
|---|---|---|
| `druid.azure.account` | Azure 存储账户名称。 | 必须设置。 |
| `druid.azure.container` | Azure 存储容器名称。 | 必须设置。 |
| `druid.azure.prefix` | 将添加到已发布段的 blob 名称前的前缀字符串。 | "" |
| `druid.azure.maxTries` | 取消 Azure 操作前的重试次数。 | 3 |
| `druid.azure.protocol` | 连接 Azure 存储账户所使用的协议。`http` 或 `https`。 | `https` |
| `druid.azure.storageAccountEndpointSuffix` | 要使用的存储账户端点。若要连接 [Azure Government](https://learn.microsoft.com/en-us/azure/azure-government/documentation-government-get-started-connect-to-storage#getting-started-with-storage-api) 或使用 [Azure DNS 区域端点](https://learn.microsoft.com/en-us/azure/storage/common/storage-account-overview#azure-dns-zone-endpoints-preview)的存储账户，请覆盖默认值。<br/><br/>_不要_在此配置值中包含存储账户名称前缀。<br/><br/>示例：`ABCD1234.blob.storage.azure.net`、`blob.core.usgovcloudapi.net`。 | `blob.core.windows.net` |
| `druid.storage.compressionFormat` | 应用于 Azure Blob Storage 深度存储中段的压缩格式。支持的值为 `zip` 和 `none`（未压缩的 blob 目录）。以未压缩方式写入段需要具有删除段路径下 blob 的权限，以便推送时替换已存在的段。 | `zip` |
| `druid.storage.zip` | 已弃用，请改用 `druid.storage.compressionFormat`。段是以 blob 目录形式写入（`false`）还是以单个 `index.zip` blob 写入（`true`）。以未压缩方式写入段需要具有删除段路径下 blob 的权限，以便推送时替换已存在的段。 | `true` |

#### 配置认证 {#configure-authentication}

使用以下任一方式对 Azure Blob Storage 进行访问认证：

* [SAS 令牌](https://learn.microsoft.com/en-us/azure/storage/common/storage-sas-overview)
* [共享密钥（Shared Key）](https://learn.microsoft.com/en-us/rest/api/storageservices/authorize-with-shared-key)
* 默认 Azure 凭据链（[`DefaultAzureCredential`](https://learn.microsoft.com/en-us/java/api/overview/azure/identity-readme#defaultazurecredential)）。

使用以下属性配置认证：

| 属性 | 描述 | 默认值 |
|---|---|---|
| `druid.azure.sharedAccessStorageToken` | SAS（共享存储访问）令牌。 |  |
| `druid.azure.key` | 共享密钥。 |  |
| `druid.azure.useAzureCredentialsChain` | 如果为 `true`，则使用 `DefaultAzureCredential` 进行认证。 | `false` |
| `druid.azure.managedIdentityClientId` | 若要在 `DefaultAzureCredential` 中使用托管标识认证，请将 `useAzureCredentialsChain` 设置为 `true`，并在此处提供客户端 ID。 |  |

### 在 Azure 中持久化任务日志 {#persist-task-logs-in-azure}

:::info

要将任务日志持久化到 Azure Blob Storage，请设置 `druid.indexer.logs.type=azure`。

:::

Druid 使用为存储段所配置的存储账户和认证方式来存储任务日志。使用以下配置设置任务日志的存储位置：

| 属性 | 描述 | 默认值 |
|---|---|---|
| `druid.indexer.logs.container` | 用于写入日志的 Azure Blob Store 容器。 | 必须设置。 |
| `druid.indexer.logs.prefix` | 添加到日志路径前的前缀。 | 必须设置。 |

有关任务保留的通用选项，请参阅[日志保留策略](../../configuration/index.md#log-retention-policy)。
