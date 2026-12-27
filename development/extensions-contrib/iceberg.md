---
title: "Iceberg 扩展"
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

# Iceberg 扩展

<!-- If the URL changes for this topic, make modifications
to Apache Iceberg docs: https://github.com/apache/iceberg/blob/main/docs/mkdocs.yml -->

## Iceberg 摄取扩展 {#iceberg-ingest-extension}

Apache&circledR; Iceberg 是一种面向大型分析数据集的开放表格式。[IcebergInputSource](../../ingestion/input-sources.md#iceberg-input-source) 可以让你将以 Iceberg 表格式存储的数据摄取到 Apache Druid 中。要使用 Iceberg 扩展，请将 `druid-iceberg-extensions` 添加到已加载的扩展列表中。更多信息请参阅[加载扩展](../../configuration/extensions.md#loading-extensions)。

Iceberg 将其大部分元数据保存在对象存储中的元数据文件里。不过，它仍然需要依赖元存储（metastore）来管理一部分元数据。
Iceberg 将这些元存储称为目录（catalog）。Iceberg 扩展支持连接以下类型的 Iceberg 目录：

* Glue 目录
* 基于 REST 的目录
* Hive 元存储目录
* 本地目录

对于给定的目录，Iceberg 输入源会从目录中读取表名，应用过滤条件，并提取直至最新快照为止的所有底层有效数据文件。
数据文件可以是 Parquet、ORC 或 Avro 格式。数据文件通常位于仓库（warehouse）路径中，该路径可以位于 HDFS、S3 或本地文件系统上。
`druid-iceberg-extensions` 扩展依赖 Druid 中已有的输入源连接器从仓库中读取数据文件。因此，Iceberg 输入源可以视为一个中间输入源，它为其他输入源实现提供文件路径。
当表格式为 Parquet 时，会自动支持带有行级删除文件（位置删除和等值删除）的 Iceberg V2 表。

## Hive 元存储目录 {#hive-metastore-catalog}

为了让 Druid 与 Hive 元存储无缝通信，请确保 Hive 配置文件（如 `hive-site.xml` 和 `core-site.xml`）可在 peon 进程的 Druid 类路径中访问。
你也可以在摄取规范的 `catalogProperties` 对象下指定 Hive 属性。

`druid-iceberg-extensions` 扩展目前支持 HDFS、S3、GCS 和本地仓库目录。

### 从 HDFS 仓库读取 {#read-from-hdfs-warehouse}

要从 HDFS 仓库读取数据，请加载 `druid-hdfs-storage` 扩展。Druid 从 Hive 元存储目录中提取数据文件路径，并使用 [HDFS 输入源](../../ingestion/input-sources.md#hdfs-input-source)摄取这些文件。
摄取规范中 `warehouseSource` 的类型应为 `hdfs`。

对于启用了 Kerberos 的集群，请在 `catalogProperties` 对象中添加 `principal` 和 `keytab` 属性：

```json
"catalogProperties": {
  "principal": "krb_principal",
  "keytab": "/path/to/keytab"
}
```
目前仅支持基于 Kerberos 的认证。

### 从 S3 仓库读取 {#read-from-s3-warehouse}

要从 S3 仓库读取数据，请加载 `druid-s3-extensions` 扩展。Druid 从 Hive 元存储目录中提取数据文件路径，并使用 `S3InputSource` 摄取这些文件。
在摄取规范中，将 `warehouseSource` 对象的 `type` 属性设置为 `s3`。如果仓库的 S3 端点与配置为深度存储的端点不同，请在 `warehouseSource` 对象中添加以下属性以定义 S3 端点设置：

```json
"warehouseSource": {
  "type": "s3",
  "endpointConfig": {
    "url": "S3_ENDPOINT_URL",
    "signingRegion": "us-east-1"
  },
  "clientConfig": {
    "protocol": "http",
    "disableChunkedEncoding": true,
    "enablePathStyleAccess": true,
    "crossRegionAccessEnabled": false
  },
  "properties": {
    "accessKeyId": {
      "type": "default",
      "password": "<ACCESS_KEY_ID"
    },
    "secretAccessKey": {
      "type": "default",
      "password": "<SECRET_ACCESS_KEY>"
    }
  }
}
```

该扩展使用 [Hadoop AWS 模块](https://hadoop.apache.org/docs/stable/hadoop-aws/tools/hadoop-aws/)连接 S3，以获取元数据和数据文件路径。
`catalogProperties` 中需要以下属性：

```json
"catalogProperties": {
  "fs.s3a.access.key" : "S3_ACCESS_KEY",
  "fs.s3a.secret.key" : "S3_SECRET_KEY",
  "fs.s3a.endpoint" : "S3_API_ENDPOINT"
}
```
由于 Hadoop AWS 连接器使用 `s3a` 文件系统客户端，请使用 `s3a://` 协议而非 `s3://` 来指定仓库路径。

### 从 GCS 仓库读取 {#read-from-gcs-warehouse}

要从 GCS 仓库读取数据，请加载 `druid-google-extensions` 扩展。Druid 从目录中提取数据文件路径，并使用 `GoogleCloudStorageInputSource` 摄取这些文件。
在摄取规范中，将 `warehouseSource` 对象的 `type` 属性设置为 `google`：

```json
"warehouseSource": {
  "type": "google"
}
```

为了让 Iceberg 目录能够从 GCS 读取其自身的元数据文件，请在 `catalogProperties` 中将 `io-impl` 设置为 `org.apache.iceberg.gcp.gcs.GCSFileIO`：

```json
"catalogProperties": {
  "io-impl": "org.apache.iceberg.gcp.gcs.GCSFileIO",
  "gcs.project-id": "my-gcp-project",
  "warehouse": "gs://my-bucket/warehouse"
}
```

认证使用应用默认凭据（ADC）。请确保 Druid 进程能够访问有效的 GCP 凭据（例如通过服务账号密钥文件、工作负载身份或元数据服务器）。

## 本地目录 {#local-catalog}

本地目录类型可用于配置在本地文件系统上的目录。将 `icebergCatalog` 类型设置为 `local`。你可以将该目录用于演示或本地化测试，不建议用于生产环境。
由于该目录仅支持从本地文件系统读取，因此 `warehouseSource` 设置为 `local`。

## REST 目录 {#rest-catalog}

要连接 Iceberg REST 目录服务器，请将 `icebergCatalog` 类型配置为 `rest`。Iceberg REST Open API 规范让目录在实现上拥有更大的控制权，在大多数情况下，客户端无需提供 `warehousePath`。
安全凭据可以在 `catalogProperties` 对象中提供。

## Glue 目录 {#glue-catalog}

将 `icebergCatalog` 类型配置为 `glue`。`warehousePath` 和属性必须在 `catalogProperties` 对象中提供。
属性的设置方法请参阅 [Iceberg Glue 目录文档](https://iceberg.apache.org/docs/1.7.2/aws/#glue-catalog)。


## 下载 Iceberg 扩展 {#downloading-iceberg-extension}

要下载 `druid-iceberg-extensions`，请将 `<VERSION>` 替换为所需的 Druid 版本，然后运行以下命令：

```shell
java \
  -cp "lib/*" \
  -Ddruid.extensions.directory="extensions" \
  org.apache.druid.cli.Main tools pull-deps \
  -c "org.apache.druid.extensions.contrib:druid-iceberg-extensions:<VERSION>"
```

更多信息请参阅[加载社区扩展](../../configuration/extensions.md#loading-community-extensions)。

## 残留过滤器处理 {#residual-filter-handling}

当对非分区列应用 Iceberg 过滤器时，过滤仅在文件元数据层面进行（使用列统计信息）。可能包含匹配行的文件会被返回，但这些文件中可能包含并不真正符合过滤条件的“残留”行。除非在 Druid 端通过 `transformSpec` 过滤器将其过滤掉，否则这些残留行会被摄取。

要控制此行为，你可以在 Iceberg 输入源上设置 `residualFilterMode` 属性：

| 模式 | 描述 |
|------|-------------|
| `ignore` | 默认值。残留行会被摄取并记录警告日志，除非通过 `transformSpec` 过滤掉。 |
| `fail` | 检测到残留过滤器时使摄取作业失败。用于确保过滤器只针对分区列。 |

示例：
```json
{
  "type": "iceberg",
  "tableName": "events",
  "namespace": "analytics",
  "icebergCatalog": { ... },
  "icebergFilter": {
    "type": "timeWindow",
    "filterColumn": "event_time",
    "lookbackDuration": "P1D"
  },
  "residualFilterMode": "fail",
  "warehouseSource": { ... }
}
```

当 `residualFilterMode` 设置为 `fail` 且检测到残留过滤器时，作业将失败，并给出错误信息，指明是哪个过滤表达式产生了残留行。这有助于防止非预期的行被摄取，从而保证数据质量。

## Iceberg V2 删除文件支持 {#iceberg-v2-delete-file-support}

Iceberg V2 表通过两种类型的删除文件支持行级删除：

| 删除文件类型 | 描述 |
|---|---|
| 位置删除 | 按文件路径和行位置删除特定的行 |
| 等值删除 | 删除指定列值与一组键匹配的任意行 |

Iceberg 扩展会在表扫描规划期间自动检测删除文件，同一份摄取规范同时适用于 V1 和 V2 表。当扫描的快照中任一文件存在删除文件时，扫描中的每个文件（包括没有删除文件的文件）都会通过下文所述的原生读取器读取。在该路径下，非本地存储通过目录的 `FileIO` 及其凭据访问，而不是通过 `warehouseSource`，并且不会应用 `splitHintSpec`：每个数据文件各自成为一个分片。

**工作原理：**

- **V1 路径（无删除文件）：** 提取数据文件路径，并通过配置的 `warehouseSource` 读取。支持全部三种格式（Parquet、ORC、Avro）。
- **V2 路径（存在删除文件）：** 扩展直接使用 Iceberg 原生的 Parquet 读取器读取数据文件和删除文件，在生成 Druid 行之前逐行应用删除。规范中仍然需要 `warehouseSource` 字段，但读取时并不使用它。对于在没有 Parquet 字段 ID 的情况下添加到表中的数据文件（例如通过 `migrate`、`snapshot` 或 `add_files` 添加的文件），将使用表的 `schema.name-mapping.default` 属性进行读取。

:::info
Iceberg V2 删除文件支持目前要求数据文件和删除文件都为 **Parquet** 格式。暂不支持 ORC 和 Avro 格式的 V2 表。
:::

由于 V2 路径通过 Iceberg 原生读取器读取，而不是通过配置的 `inputFormat`，因此大多数 `inputFormat` 选项不适用于 V2 表的感知删除读取：

- `binaryAsString`（`parquet` 的 `inputFormat` 选项）会生效：设置为 `true` 时，二进制列和定长列会被解码为 UTF-8 字符串，与 V1 的行为保持一致。
- 对于存在删除文件的 V2 表，不支持非默认的 `flattenSpec`，因为原生读取器没有针对 Iceberg 记录的通用扁平化层。这包括带有一个或多个 `fields` 的 `flattenSpec`，或将 `useFieldDiscovery` 设置为 `false` 的 `flattenSpec`。摄取会以明确的错误失败，而不会悄悄地读取与 V1 路径不同的维度。若要摄取此类表，请从 `inputFormat` 中移除该自定义配置。
- 当 `dimensionsSpec` 没有显式指定维度且 `useSchemaDiscovery` 为 `false` 时，与 V1 一样，只会将顶层的基本类型列发现为维度。结构体、列表和映射列不会被自动发现，但你仍可在 `dimensions` 中显式列出它们。将 `useSchemaDiscovery` 设置为 `true` 即可自动发现这些列。
- 时间类型的列会被转换为与 Iceberg Arrow 读取器相同的单位。`timestamp`、`timestamptz` 及其纳秒变体会转换为 epoch 毫秒，`date` 会转换为 UTC 午夜的 epoch 毫秒，`time` 会转换为自午夜起的毫秒数。这与 V1 路径所使用的 Parquet `inputFormat` 不同，后者以微秒返回 `time`，并将 `uuid` 以 16 字节的原始字节返回。原生读取器将 `uuid` 返回为字符串，因此当表首次出现删除文件时，这些值会发生变化。

V2 表的摄取规范示例（与 V1 规范完全相同，无需额外配置）：

```json
{
  "type": "iceberg",
  "tableName": "events",
  "namespace": "analytics",
  "icebergCatalog": {
    "type": "hive",
    "warehousePath": "hdfs://namenode/warehouse",
    "catalogUri": "thrift://metastore:9083"
  },
  "warehouseSource": {
    "type": "hdfs"
  }
}
```

## Arrow 向量化读取器 {#arrow-vectorized-reader}

默认情况下，Iceberg 输入源会将快照解析为数据文件路径列表，并通过 `warehouseSource` 读取这些文件。将 `useArrowReader` 设置为 `true` 后，将改为使用 Iceberg 的向量化 Arrow 读取器直接读取表扫描结果，从而避开了逐文件的输入格式层。

| 属性 | 描述 | 默认值 |
|----------|-------------|---------|
| `useArrowReader` | 使用 Iceberg 的向量化 Arrow 读取器读取表。 | `false` |
| `arrowBatchSize` | 每个 Arrow 批次的行数。仅在 `useArrowReader` 为 `true` 时生效。 | `1024` |

示例：
```json
{
  "type": "iceberg",
  "tableName": "events",
  "namespace": "analytics",
  "icebergCatalog": { ... },
  "useArrowReader": true,
  "arrowBatchSize": 2048
}
```

当 `useArrowReader` 为 `true` 时，请注意以下事项：

- 表必须以 Parquet 格式存储数据文件。如果发现任何其他格式的数据文件，摄取会失败并报错。
- `warehouseSource` 不是必需的，且不会被使用。当 `useArrowReader` 为 `false` 时它仍然是必需的。
- 不需要 `inputFormat`，因为读取器直接基于 Iceberg 元数据工作。
- 该输入源不可切分，因此即使在并行摄取中，表也只会由单个任务读取。如果你依赖并行批量摄取来提升吞吐量，请保持 `useArrowReader` 为 `false`。
- Arrow 读取器不支持 Iceberg V2 删除文件。如果快照中包含删除文件，摄取会失败并报错；对于带有删除的 V2 表，请使用默认的（非 Arrow）读取器。

## 已知限制 {#known-limitations}

本节列出适用于 Iceberg 扩展的已知限制。

- 该扩展没有充分利用 Iceberg 的快照和 schema 演进等功能。
- Iceberg 输入源会读取截至最新快照的 Iceberg 表中的每一个有效文件，这使得表扫描的性能较低。建议在摄取规范中对分区列使用 Iceberg 过滤器，以限制需要获取的数据文件数量。由于 Druid 不会存储上一次摄取的 Iceberg 快照 ID，因此它无法识别该快照与 Iceberg 最新快照之间新建的文件。
- 目前尚不支持 Iceberg [schema 演进](https://iceberg.apache.org/docs/latest/evolution/)。如果某个已存在的 Iceberg 表列被删除后又以相同名称重新创建，将该表摄取到 Druid 中时，该列可能会带回删除之前的数据。
- Hive 目录未在 Hadoop 2.x.x 上测试，也不保证能在 Hadoop 2 上正常工作。
- Iceberg V2 删除文件支持（位置删除和等值删除）仅适用于 **Parquet** 格式的表。目前不支持 ORC 和 Avro 格式的 V2 表。
- 对于存在删除文件的 V2 表，如果配置了非默认的 `flattenSpec`（包含 `fields`，或将 `useFieldDiscovery` 设置为 `false`），摄取时会被拒绝，因为支持删除的原生读取器无法应用该配置。在此路径下，`inputFormat` 中只有 `binaryAsString` 会生效。
