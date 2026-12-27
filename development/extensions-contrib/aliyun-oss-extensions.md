---
title: "Aliyun OSS"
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

# Aliyun OSS

[阿里云](https://www.aliyun.com) 是全球第三大云基础设施提供商。它提供了名为 OSS 的存储解决方案，即 [对象存储服务](https://www.aliyun.com/product/oss)。
本文档介绍如何将 OSS 用作 Druid 的深度存储。

## 安装 {#installation}

按照[此处](../../configuration/extensions.md#community-extensions)的说明，使用 Druid 随附的 [pull-deps](../../operations/pull-deps.md) 工具，在 middle manager 和 historical 节点上安装 `aliyun-oss-extensions` 扩展。

```bash
java -classpath "{YOUR_DRUID_DIR}/lib/*" org.apache.druid.cli.Main tools pull-deps -c org.apache.druid.extensions.contrib:aliyun-oss-extensions:{YOUR_DRUID_VERSION}
```

## 启用 {#enabling}

安装完成后，请将 `aliyun-oss-extensions` 扩展添加到 common.runtime.properties 中的 `druid.extensions.loadList`，然后重启 middle manager 和 historical 节点。

## 配置 {#configuration}

首先，将以下 OSS 配置添加到 common.runtime.properties 中

|属性|描述|是否必需|
|--------|---------------|-----------|
|`druid.oss.accessKey`|用于访问 OSS 存储桶的账户的 `AccessKey ID`|是|
|`druid.oss.secretKey`|用于访问 OSS 存储桶的账户的 `AccessKey Secret`|是|
|`druid.oss.endpoint`|OSS 存储的端点 URL。<br/>如果你的 Druid 集群与 OSS 存储桶位于阿里云的同一地域，建议使用内网端点 URL，这样发往 OSS 存储桶和从 OSS 存储桶发出的所有流量均免费。| 是|

要将 OSS 用作深度存储，请添加以下配置：

|属性|描述|是否必需|
|--------|---------------|-----------|
|`druid.storage.type`| 全局深度存储提供者。必须设置为 `oss` 才能使用此扩展。|是|
|`druid.storage.oss.bucket`|存储桶名称。| 是 |
|`druid.storage.oss.prefix`| 段将被发布到的文件夹。推荐使用 `druid/segments`。| 否 |

如果将 OSS 用作段文件的深度存储，还建议将索引日志也保存在 OSS 中。
要做到这一点，请添加以下配置：

|属性|描述|是否必需|
|--------|---------------|-----------|
|`druid.indexer.logs.type`| 全局深度存储提供者。必须设置为 `oss` 才能使用此扩展。 | 是 |
|`druid.indexer.logs.oss.bucket`|用于保存日志的存储桶。可以与 `druid.storage.oss.bucket` 相同| 是 |
|`druid.indexer.logs.oss.prefix`|日志文件将被发布到的文件夹。推荐使用 `druid/logs`。 | 否 |


## 从 OSS 读取数据 {#reading-data-from-oss}

目前，Web 控制台不支持从 OSS 摄取数据，但可以通过提交带有 OSS 输入源配置的摄取任务来实现。

下面展示了 OSS 输入源的配置。

### OSS 输入源 {#oss-input-source}

|属性|描述|是否必需|
|--------|-----------|-------|
|type|应为 `oss`。|是|
|uris|OSS 对象所在位置的 URI 的 JSON 数组，这些对象将被摄取。<br/>例如，`oss://{your_bucket}/{source_file_path}`|必须设置 `uris`、`prefixes` 或 `objects` 之一|
|prefixes|OSS 对象所在位置的 URI 前缀的 JSON 数组，这些对象将被摄取。以任一给定前缀开头的空对象将被跳过。|必须设置 `uris`、`prefixes` 或 `objects` 之一|
|objects|要摄取的 [OSS 对象](#oss-object)的 JSON 数组。 |必须设置 `uris`、`prefixes` 或 `objects` 之一|
|properties|用于覆盖默认 OSS 配置的 [Properties 对象](#properties-object)。详见下文。|否（未提供时将使用默认值）|

#### OSS 对象 {#oss-object}

|属性|描述|默认值|是否必需|
|--------|-----------|-------|---------|
|bucket|OSS 存储桶的名称|无|是|
|path|数据所在的路径。|无|是|

#### Properties 对象 {#properties-object}

|属性|描述|默认值|是否必需|
|--------|-----------|-------|---------|
|accessKey|此 OSS 输入源的访问密钥，可以是 [Password Provider](../../operations/password-provider.md) 或明文字符串|无|是|
|secretKey|此 OSS 输入源的私有密钥，可以是 [Password Provider](../../operations/password-provider.md) 或明文字符串|无|是|
|endpoint|此 OSS 输入源的端点|无|否|

### 从文件读取 {#reading-from-a-file}

假设文件 `rollup-data.json` 位于 Druid 的 `quickstart/tutorial` 目录下，并已上传到你的 Druid 所配置的 OSS 存储桶中的 `druid` 文件夹内。
在这种情况下，可以使用 OSS 输入源的 `uris` 属性进行读取，如下所示：

```json
{
  "type" : "index_parallel",
  "spec" : {
    "dataSchema" : {
      "dataSource" : "rollup-tutorial-from-oss",
      "timestampSpec": {
        "column": "timestamp",
        "format": "iso"
      },
      "dimensionsSpec" : {
        "dimensions" : [
          "srcIP",
          "dstIP"
        ]
      },
      "metricsSpec" : [
        { "type" : "count", "name" : "count" },
        { "type" : "longSum", "name" : "packets", "fieldName" : "packets" },
        { "type" : "longSum", "name" : "bytes", "fieldName" : "bytes" }
      ],
      "granularitySpec" : {
        "type" : "uniform",
        "segmentGranularity" : "week",
        "queryGranularity" : "minute",
        "intervals" : ["2018-01-01/2018-01-03"],
        "rollup" : true
      }
    },
    "ioConfig" : {
      "type" : "index_parallel",
      "inputSource" : {
        "type" : "oss",
        "uris" : [
          "oss://{YOUR_BUCKET_NAME}/druid/rollup-data.json"
        ]
      },
      "inputFormat" : {
        "type" : "json"
      },
      "appendToExisting" : false
    },
    "tuningConfig" : {
      "type" : "index_parallel",
      "maxRowsPerSegment" : 5000000,
      "maxRowsInMemory" : 25000
    }
  }
}
```

将上述摄取任务规范提交到 `http://{YOUR_ROUTER_IP}:8888/druid/indexer/v1/task`，索引服务就会创建一个摄取任务来执行摄取。

### 读取文件夹中的文件 {#reading-files-in-folders}

如果要读取同一文件夹中的文件，可以使用 `prefixes` 属性指定 Druid 查找输入文件的文件夹名称，而无需逐个指定文件 URI。

```json
...
    "ioConfig" : {
      "type" : "index_parallel",
      "inputSource" : {
        "type" : "oss",
        "prefixes" : [
          "oss://{YOUR_BUCKET_NAME}/2020", "oss://{YOUR_BUCKET_NAME}/2021"
        ]
      },
      "inputFormat" : {
        "type" : "json"
      },
      "appendToExisting" : false
    }
...
```

上述规范会告诉摄取任务读取 `2020` 和 `2021` 文件夹下的所有文件。

### 从其他存储桶读取 {#reading-from-other-buckets}

如果要从与 Druid 所配置的存储桶不同的存储桶中的文件读取数据，请在提交任务时使用 OSS 输入源的 `objects` 属性，如下所示：

```json
...
    "ioConfig" : {
      "type" : "index_parallel",
      "inputSource" : {
        "type" : "oss",
        "objects" : [
          {"bucket": "YOUR_BUCKET_NAME", "path": "druid/rollup-data.json"}
        ]
      },
      "inputFormat" : {
        "type" : "json"
      },
      "appendToExisting" : false
    }
...
```

### 使用自定义 accessKey 读取 {#reading-with-customized-accesskey}

如果默认的 `druid.oss.accessKey` 无法访问某个存储桶，可以使用 `properties` 自定义这些密钥信息，如下所示：

```json
...
    "ioConfig" : {
      "type" : "index_parallel",
      "inputSource" : {
        "type" : "oss",
        "objects" : [
          {"bucket": "YOUR_BUCKET_NAME", "path": "druid/rollup-data.json"}
        ],
        "properties": {
          "endpoint": "YOUR_ENDPOINT_OF_BUCKET",
          "accessKey": "YOUR_ACCESS_KEY",
          "secretKey": "YOUR_SECRET_KEY"
        }
      },
      "inputFormat" : {
        "type" : "json"
      },
      "appendToExisting" : false
    }
...
```

此 `properties` 可以应用于上面的任一 `uris`、`objects` 或 `prefixes` 属性。


## 故障排除 {#troubleshooting}

在将 OSS 用作深度存储或从 OSS 读取数据时，用户遇到的大多数问题都与 OSS 权限有关。
请参阅官方的 [OSS 权限故障排除文档](https://www.alibabacloud.com/help/doc-detail/42777.htm)以找到解决方案。
