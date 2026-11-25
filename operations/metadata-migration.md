---
title: "元数据迁移"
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

# 元数据迁移

如果你一直在使用内置 Derby 元数据存储运行一个用于评估的 Druid 集群，现在希望迁移到
MySQL 或 PostgreSQL 等更适合生产环境的元数据存储，或者需要在生产环境的元数据存储之间迁移元数据
（例如从 PostgreSQL 迁移到 MySQL），本文介绍了所需的步骤。

## 关闭集群服务 {#shut-down-cluster-services}

为确保迁移干净利落，请关闭 Coordinator 以外的服务，确保迁移过程中元数据状态不会
发生变化。

从 Derby 迁移时，Coordinator 进程一开始仍需保持运行，因为 Derby 数据库由它们托管。

## 导出元数据 {#exporting-metadata}

Druid 提供了一个[元数据导出工具](../operations/export-metadata.md)，用于将 Derby 或 PostgreSQL 中的元数据导出为 CSV 文件，
之后可以将这些文件导入新的元数据存储。

该工具还提供了改写段的深度存储位置的选项，这在
[深度存储迁移](../operations/deep-storage-migration.md)时很有用。

在现有集群上运行 `export-metadata` 工具，并保存它生成的 CSV 文件。导出成功后，就可以关闭 Coordinator 了。

## 初始化新的元数据存储 {#initializing-the-new-metadata-store}

### 创建数据库 {#create-database}

在导入现有集群的元数据之前，需要先搭建新的元数据存储。

[MySQL 扩展](../development/extensions-core/mysql.md)和 [PostgreSQL 扩展](../development/extensions-core/postgresql.md)文档中包含数据库初始设置的说明。

### 更新配置 {#update-configuration}

使用新的元数据配置更新 Druid 运行时属性。

### 创建 Druid 表 {#create-druid-tables}

**如果你已将 `druid.metadata.storage.connector.createTables` 设置为 `true`（这是默认值），并且元数据连接用户具有 DDL 权限，则可以忽略本节，因为 Druid 会在启动时自动创建元数据表。**

Druid 提供了一个 `metadata-init` 工具，用于创建 Druid 的元数据表。初始化 Druid 数据库后，可以在 Druid 安装包的根目录下运行下面的命令来初始化这些表。

在下面的示例命令中：

- `lib` 是 Druid 的 lib 目录
- `extensions` 是 Druid 的扩展目录
- `base` 对应配置中 `druid.metadata.storage.tables.base` 的值，默认为 `druid`。
- `--connectURI` 参数对应 `druid.metadata.storage.connector.connectURI` 的值。
- `--user` 参数对应 `druid.metadata.storage.connector.user` 的值。
- `--password` 参数对应 `druid.metadata.storage.connector.password` 的值。

这些命令不会读取集群的运行时属性，因此所有影响表结构的属性都必须在命令行中传入。特别是，`druid_segmentSchemas` 表以及 `druid_segments` 的 `schema_fingerprint` 和 `num_rows` 列只有在指定 `-Ddruid.centralizedDatasourceSchema.enabled=true` 时才会创建。如果集群使用了集中式数据源 schema，或者要从一个已有这些表和列的元数据存储导入数据，请传入该参数：禁用该功能并不会删除这些表和列。

#### MySQL {#mysql}

```bash
cd ${DRUID_ROOT}
java -classpath "lib/*" -Dlog4j.configurationFile=conf/druid/cluster/_common/log4j2.xml -Ddruid.extensions.directory="extensions" -Ddruid.extensions.loadList="[\"mysql-metadata-storage\"]" -Ddruid.metadata.storage.type=mysql -Ddruid.node.type=metadata-init org.apache.druid.cli.Main tools metadata-init --connectURI="<mysql-uri>" --user <user> --password <pass> --base druid
```

#### PostgreSQL {#postgresql}

```bash
cd ${DRUID_ROOT}
java -classpath "lib/*" -Dlog4j.configurationFile=conf/druid/cluster/_common/log4j2.xml -Ddruid.extensions.directory="extensions" -Ddruid.extensions.loadList="[\"postgresql-metadata-storage\"]" -Ddruid.metadata.storage.type=postgresql -Ddruid.node.type=metadata-init org.apache.druid.cli.Main tools metadata-init --connectURI="<postgresql-uri>" --user <user> --password <pass> --base druid
```

### 将 Druid 表更新到最新的兼容 schema {#update-druid-tables-to-latest-compatible-schema}

上面的命令同样可以用来将 Druid 元数据表更新到最新版本。如果某张表已经存在，则不会重新创建，但仍会执行可能需要的 ALTER 语句。

### 导入元数据 {#import-metadata}

初始化表之后，请参阅针对目标数据库的[导入命令](../operations/export-metadata.md#importing-metadata)。

### 重启集群 {#restart-cluster}

成功导入元数据后，就可以重启集群了。
