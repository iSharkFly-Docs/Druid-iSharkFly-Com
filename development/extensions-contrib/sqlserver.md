---
title: "Microsoft SQLServer"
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

# Microsoft SQLServer

要使用此 Apache Druid 扩展，请在扩展加载列表中[包含](../../configuration/extensions.md#loading-extensions) `sqlserver-metadata-storage`。

## 设置 SQLServer {#setting-up-sqlserver}

1. 安装 Microsoft SQLServer

2. 创建 druid 数据库和用户

  创建 druid 用户
  - 在 Microsoft&circledR; SQL Server Management Studio 中依次选择 Security - Logins - New Login...
  - 创建 druid 用户，在提示输入密码时输入 `diurd`。

  创建由刚才创建的用户拥有的 druid 数据库
  - Databases - New Database
  - Database Name：druid，Owner：druid

3. 将 Microsoft JDBC 库添加到 Druid 类路径中
  - 为确保加载 com.microsoft.sqlserver.jdbc.SQLServerDriver 类，你需要将相应的 Microsoft JDBC 库（sqljdbc*.jar）添加到 Druid 类路径中。
  - 例如，如果 "druid/lib" 目录中的所有 jar 文件都会自动添加到 Druid 类路径中，则请从 ( https://www.microsoft.com/en-ca/download/details.aspx?id=11774) 手动下载 Microsoft JDBC 驱动程序，并将其放入我的 druid/lib 目录中。

4. 配置你的 Druid 元数据存储扩展：

  将以下参数添加到 Druid 配置中，并将 `<host>` 替换为数据库的位置（主机名和端口）。

  ```properties
  druid.metadata.storage.type=sqlserver
  druid.metadata.storage.connector.connectURI=jdbc:sqlserver://<host>;databaseName=druid
  druid.metadata.storage.connector.user=druid
  druid.metadata.storage.connector.password=diurd
  ```
