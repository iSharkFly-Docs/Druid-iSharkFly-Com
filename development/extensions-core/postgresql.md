---
title: "PostgreSQL 元数据存储"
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

# PostgreSQL 元数据存储

要使用这个 Apache&circledR; Druid 扩展，请在扩展加载列表中[加入](../../configuration/extensions.md#loading-extensions) `postgresql-metadata-storage`。

借助 PostgreSQL 扩展，你可以将 PostgreSQL 用作元数据存储，也可以从 PostgreSQL 数据库中摄取数据。

## 设置 PostgreSQL {#set-up-postgresql}

为了避免升级时需要对大型元数据表进行结构变更而引发的问题，建议选择支持即时 ADD COLUMN 语义的 PostgreSQL 版本。

1. 安装 PostgreSQL

  使用你习惯的包管理器安装 PostgreSQL，例如：
  - 在 Ubuntu/Debian 上使用 apt：`apt-get install postgresql`
  - 在 OS X 上使用 [Homebrew](http://brew.sh/)：`brew install postgresql`

2. 创建 druid 数据库和用户

  在安装了 PostgreSQL 的机器上，使用具有适当 PostgreSQL 权限的账户：

  创建一个 druid 用户，在提示输入密码时输入 `diurd`。

  ```bash
  createuser druid -P
  ```

  创建一个由刚才创建的用户拥有的 druid 数据库。

  ```bash
  createdb druid -O druid
  ```

  *注意：* 在 Ubuntu / Debian 上，你可能需要在 `createuser` 和 `createdb` 命令前加上 `sudo -u postgres`，以获得足够的权限。

3. 配置 Druid 元数据存储扩展：

  将以下参数添加到 Druid 配置中，并将 `<host>` 替换为数据库的位置（主机名和端口）。

  ```properties
  druid.extensions.loadList=["postgresql-metadata-storage"]
  druid.metadata.storage.type=postgresql
  druid.metadata.storage.connector.connectURI=jdbc:postgresql://<host>/druid
  druid.metadata.storage.connector.user=druid
  druid.metadata.storage.connector.password=diurd
  ```

## 配置属性 {#configuration-properties}

在大多数情况下，配置选项直接对应于 [PostgreSQL JDBC 连接选项](https://jdbc.postgresql.org/documentation/use/#connecting-to-the-database)。

|属性|描述|默认值|是否必需|
|--------|-----------|-------|--------|
| `druid.metadata.postgres.ssl.useSSL` | 启用 SSL | `false` | 否 |
| `druid.metadata.postgres.ssl.sslPassword` | 客户端密钥的[密码提供者](../../operations/password-provider.md)或字符串密码。 | 无 | 否 |
| `druid.metadata.postgres.ssl.sslFactory` | 用作 `SSLSocketFactory` 的类名 | 无 | 否 |
| `druid.metadata.postgres.ssl.sslFactoryArg` | 传递给 sslFactory 构造函数的可选参数 | 无 | 否 |
| `druid.metadata.postgres.ssl.sslMode` | sslMode。可选值为 "disable"、"require"、"verify-ca"、"verify-full"、"allow" 和 "prefer" | 无 | 否 |
| `druid.metadata.postgres.ssl.sslCert` | 证书文件的完整路径。 | 无 | 否 |
| `druid.metadata.postgres.ssl.sslKey` | 密钥文件的完整路径。 | 无 | 否 |
| `druid.metadata.postgres.ssl.sslRootCert` | 根证书的完整路径。 | 无 | 否 |
| `druid.metadata.postgres.ssl.sslHostNameVerifier` | 主机名校验器的类名。 | 无 | 否 |
| `druid.metadata.postgres.ssl.sslPasswordCallback` | SSL 密码提供者的类名。 | 无 | 否 |
| `druid.metadata.postgres.dbTableSchema` | Druid 元数据表的 schema | `public` | 否 |

## PostgreSQL 输入源 {#postgresql-input-source}

PostgreSQL 扩展提供了一个 SQL 输入源的实现，用于从 PostgreSQL 数据库向 Druid 摄取数据。有关输入源参数的更多信息，请参阅 [SQL 输入源](../../ingestion/input-sources.md#sql-input-source)。

```json
{
  "type": "index_parallel",
  "spec": {
    "dataSchema": {
      "dataSource": "some_datasource",
      "dimensionsSpec": {
        "dimensionExclusions": [],
        "dimensions": [
          "dim1",
          "dim2",
          "dim3"
        ]
      },
      "timestampSpec": {
        "format": "auto",
        "column": "ts"
      },
      "metricsSpec": [],
      "granularitySpec": {
        "type": "uniform",
        "segmentGranularity": "DAY",
        "queryGranularity": {
          "type": "none"
        },
        "rollup": false,
        "intervals": null
      },
      "transformSpec": {
        "filter": null,
        "transforms": []
      }
    },
    "ioConfig": {
      "type": "index_parallel",
      "inputSource": {
        "type": "sql",
        "database": {
          "type": "postgresql",
          "connectorConfig": {
            "connectURI": "jdbc:postgresql://some-rds-host.us-west-1.rds.amazonaws.com:5432/druid",
            "user": "admin",
            "password": "secret"
          }
        },
        "sqls": [
          "SELECT * FROM some_table"
        ]
      },
      "inputFormat": {
        "type": "json"
      }
    },
    "tuningConfig": {
      "type": "index_parallel"
    }
  }
}
```
