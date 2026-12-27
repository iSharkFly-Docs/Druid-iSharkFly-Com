---
title: "MySQL 元数据存储"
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

# MySQL 元数据存储

要使用这个 Apache&circledR; Druid 扩展，请在扩展加载列表中[加入](../../configuration/extensions.md#loading-extensions) `mysql-metadata-storage`。

借助 MySQL 扩展，你可以将 MySQL 用作元数据存储，也可以从 MySQL 数据库中摄取数据。

该扩展需要一个 Druid 未内置的连接器库。
安装说明请参阅[前提条件](#prerequisites)。

## 前提条件 {#prerequisites}

要使用 MySQL 扩展，你需要安装以下库之一：
* [MySQL Connector/J](#install-mysql-connectorj)
* [MariaDB Connector/J](#install-mariadb-connectorj)

### 安装 MySQL Connector/J {#install-mysql-connector-j}

MySQL 扩展使用 Oracle 的 MySQL JDBC 驱动。
当前版本的 Druid 使用 8.2.0 版本。
其他版本可能无法与该扩展配合使用。

你可以从以下任一来源下载该库：

- [MySQL 官网](https://dev.mysql.com/downloads/connector/j/)  
  访问归档页面可获取旧版本。
- [Maven Central（直接下载）](https://repo1.maven.org/maven2/com/mysql/mysql-connector-j/8.2.0/mysql-connector-j-8.2.0.jar)
- 你的包管理器。例如，基于 Debian 的系统可通过 APT 安装 `libmysql-java`。

下载内容包含名称类似 `mysql-connector-j-8.2.0.jar` 的 MySQL 连接器 JAR 文件。
将该文件复制到发行版根目录下的 `lib` 文件夹中，或在该文件夹中为其创建符号链接。

### 安装 MariaDB Connector/J {#install-mariadb-connector-j}

该扩展也支持使用 MariaDB 连接器 jar。
当前版本的 Druid 使用 4.0.0 版本。
其他版本可能无法与该扩展配合使用。

你可以从以下任一来源下载该库：

- [MariaDB 官网](https://mariadb.com/downloads/connectors/java8-connector/)  
  点击 **Show All Files** 可访问旧版本。
- [Maven Central（直接下载）](https://repo1.maven.org/maven2/org/mariadb/jdbc/mariadb-java-client/4.0.0/mariadb-java-client-4.0.0.jar)

下载内容包含名称类似 `mariadb-java-client-4.0.0.jar` 的 MariaDB 连接器 JAR 文件。
将该文件复制到发行版根目录下的 `lib` 文件夹中，或在该文件夹中为其创建符号链接。

要让 `mysql-metadata-storage` 扩展使用 MariaDB 连接器库而不是 MySQL 连接器，请设置 `druid.metadata.mysql.driver.driverClassName=org.mariadb.jdbc.Driver`。

MariaDB Connector/J 3.x 及更高版本默认接受 `jdbc:mariadb:` 形式的连接字符串。
如需使用 `jdbc:mysql:` 形式的连接字符串，请在 URL 中添加 `permitMysqlScheme` 选项。
有关配置连接参数的更多信息，请根据你使用的连接器版本，参阅
[MariaDB 文档](https://mariadb.com/docs/connectors/mariadb-connector-j/about-mariadb-connector-j#connection-strings)。

MariaDB Connector/J 4.x 默认启用 TLS（`sslMode=verify-full`）。
元数据存储连接会根据 `druid.metadata.mysql.ssl.useSSL` 设置 `useSSL`，该项默认为 `false`，因此除非你启用 SSL，否则连接不会加密。
JDBC 查找和 SQL 输入源会按原样使用连接 URI。
如果要连接到未启用 TLS 的服务器，请在 URI 中添加 `sslMode=disable`。


## 设置 MySQL {#set-up-mysql}

为了避免升级时需要对大型元数据表进行结构变更而引发的问题，建议选择支持即时 ADD COLUMN 语义的 MySQL 版本，例如 MySQL 8。

1. 安装 MySQL

  使用你习惯的包管理器安装 mysql，例如：
  - 在 Ubuntu/Debian 上使用 apt：`apt-get install mysql-server`
  - 在 OS X 上使用 [Homebrew](http://brew.sh/)：`brew install mysql`

  或者，请从这里下载 MySQL 社区版服务器并按照其安装说明操作：
  [http://dev.mysql.com/downloads/mysql/](http://dev.mysql.com/downloads/mysql/)。

该扩展也支持使用 MariaDB 服务器，下载地址为 https://mariadb.org/download/。在以下说明中，请在适当的地方将 MySQL 替换为 MariaDB。

2. 创建 druid 数据库和用户

  连接到安装了 MySQL 的机器上的 MySQL。

  ```bash
  mysql -u root
  ```

  将以下代码片段粘贴到 mysql 提示符下：

  ```sql
  -- create a druid database, make sure to use utf8mb4 as encoding
  CREATE DATABASE druid DEFAULT CHARACTER SET utf8mb4;

  -- create a druid user
  CREATE USER 'druid'@'localhost' IDENTIFIED BY 'password';

  -- grant the user all the permissions on the database we just created
  GRANT ALL PRIVILEGES ON druid.* TO 'druid'@'localhost';
  ```

3. 配置 Druid 元数据存储扩展：

  将以下参数添加到 Druid 配置中，并将 `<host>` 替换为数据库的位置（主机名和端口）。

  ```properties
  druid.extensions.loadList=["mysql-metadata-storage"]
  druid.metadata.storage.type=mysql
  druid.metadata.storage.connector.connectURI=jdbc:mysql://<host>/druid
  druid.metadata.storage.connector.user=druid
  druid.metadata.storage.connector.password=diurd
  ```

如果使用 MariaDB 连接器库，请设置 `druid.metadata.mysql.driver.driverClassName=org.mariadb.jdbc.Driver`。

## 加密 MySQL 连接 {#encrypt-mysql-connections}

该扩展支持对 MySQL 连接进行加密。要了解使用 TLS/SSL 加密 MySQL 连接的一般信息，请参阅这份[指南](https://dev.mysql.com/doc/refman/5.7/en/using-encrypted-connections.html)。

## 配置属性 {#configuration-properties}

|属性|描述|默认值|是否必需|
|--------|-----------|-------|--------|
|`druid.metadata.mysql.ssl.useSSL`|启用 SSL|`false`|否|
|`druid.metadata.mysql.ssl.clientCertificateKeyStoreUrl`|客户端证书密钥库的文件路径 URL。|无|否|
|`druid.metadata.mysql.ssl.clientCertificateKeyStoreType`|存储客户端证书的密钥库类型。|无|否|
|`druid.metadata.mysql.ssl.clientCertificateKeyStorePassword`|客户端密钥库的[密码提供者](../../operations/password-provider.md)或字符串密码。|无|否|
|`druid.metadata.mysql.ssl.verifyServerCertificate`|启用服务器证书校验。|false|否|
|`druid.metadata.mysql.ssl.trustCertificateKeyStoreUrl`|受信任根证书密钥库的文件路径。|MySQL 提供的默认信任库|如果 `verifyServerCertificate` 设为 true 且使用自定义信任库，则为是|
|`druid.metadata.mysql.ssl.trustCertificateKeyStoreType`|存储受信任根证书的密钥库类型。|JKS|如果 `verifyServerCertificate` 设为 true 且密钥库类型不是 JKS，则为是|
|`druid.metadata.mysql.ssl.trustCertificateKeyStorePassword`|信任库的[密码提供者](../../operations/password-provider.md)或字符串密码。|无|如果 `verifyServerCertificate` 设为 true 且密码不为空，则为是|
|`druid.metadata.mysql.ssl.enabledSSLCipherSuites`|用这些密码套件覆盖现有的密码套件。|无|否|
|`druid.metadata.mysql.ssl.enabledTLSProtocols`|用这些协议覆盖 TLS 协议。|无|否|

## MySQL 输入源 {#mysql-input-source}

MySQL 扩展提供了一个 SQL 输入源的实现，用于从 MySQL 数据库向 Druid 摄取数据。有关输入源参数的更多信息，请参阅 [SQL 输入源](../../ingestion/input-sources.md#sql-input-source)。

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
          "type": "mysql",
          "connectorConfig": {
            "connectURI": "jdbc:mysql://some-rds-host.us-west-1.rds.amazonaws.com:3306/druid",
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
