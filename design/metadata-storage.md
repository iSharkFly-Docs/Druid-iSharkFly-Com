---
title: "元数据存储"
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

# 元数据存储

Apache&circledR; Druid 依赖一个外部组件来进行元数据存储。
Druid 使用元数据存储来保存系统的各种元数据，但不用于存储实际数据。
元数据存储保存了 Druid 集群正常运行所必需的全部元数据。

元数据存储包括以下内容：
- 段记录
- 规则记录
- 配置记录
- 任务相关的表
- 审计记录

Derby 是 Druid 默认的元数据存储，但它不适合用于生产环境。
[MySQL](../development/extensions-core/mysql.md) 和 [PostgreSQL](../development/extensions-core/postgresql.md) 是更适合生产环境的元数据存储。
有关默认配置，请参阅 [元数据存储配置](../configuration/index.md#metadata-storage)。

:::info
 我们还建议你搭建高可用环境，因为丢失的元数据是无法恢复的。
:::

## 可用的元数据存储 {#available-metadata-stores}

Druid 支持使用 Derby、MySQL 和 PostgreSQL 存储元数据。请注意，元数据存储必须符合 ACID。如果不符合 ACID，你可能会遇到各种问题，例如任务偶发性失败。

有些升级需要对大型元数据表进行 schema 变更，为了避免这类升级出现问题，请考虑使用支持即时 ADD COLUMN 语义的元数据存储版本。
有关版本方面的建议，请参阅各数据库的相关文档。

### MySQL {#mysql}

请参阅 [mysql-metadata-storage 扩展文档](../development/extensions-core/mysql.md)。

### PostgreSQL {#postgresql}

请参阅 [postgresql-metadata-storage](../development/extensions-core/postgresql.md)。


### Derby {#derby}

:::info
 对于生产集群，请考虑使用 MySQL 或 PostgreSQL 来代替 Derby。
:::

要使用 Derby 作为元数据存储，请在 Druid 配置中设置以下属性。

```properties
druid.metadata.storage.type=derby
druid.metadata.storage.connector.connectURI=jdbc:derby://localhost:1527//opt/var/druid_state/derby;create=true
```

## 添加自定义 DBCP 属性 {#adding-custom-dbcp-properties}

你可以添加自定义属性，来定制连接元数据存储时使用的数据库连接池（DBCP）。
这些属性需要以 `druid.metadata.storage.connector.dbcp.` 为前缀进行定义。
例如：

```properties
druid.metadata.storage.connector.dbcp.maxConnLifetimeMillis=1200000
druid.metadata.storage.connector.dbcp.defaultQueryTimeout=30000
```

某些属性不能通过 `druid.metadata.storage.connector.dbcp.` 设置，而必须使用前缀 `druid.metadata.storage.connector.` 来设置：
* `username`
* `password`
* `connectURI`
* `validationQuery`
* `testOnBorrow`

有关可配置属性的完整列表，请参阅 [BasicDataSource 配置](https://commons.apache.org/proper/commons-dbcp/configuration)。

## 元数据存储中的表 {#metadata-storage-tables}

本节介绍元数据存储中的各种表。

### 段表 {#segments-table}

该表由 `druid.metadata.storage.tables.segments` 属性指定。

该表存储系统中应当可用的段的元数据。（在本文档的其他地方以及整个项目中，这组段被称为
“已使用的段”（used segments）。）[Coordinator](../design/coordinator.md) 会轮询该表，以确定系统中
应当可供查询的段集合。该表有两个主要的功能列，其他列则用于索引。

`used` 列的值为 1，表示该段应当被集群“使用”（即应当被加载并可用于处理请求）；值为 0 表示该段不应被加载到集群中。
我们以这种方式将段从集群中卸载，而无需真正删除其元数据（这样一旦出现问题，回滚也会更简单）。
`used` 列有一个对应的 `used_status_last_updated` 列，用于表示该段的 `used` 状态最后一次更新的时间。
Coordinator 可以利用这一信息来判断某个段是否可以被删除（如果启用了自动删除段）。

`payload` 列存储一个 JSON blob，其中包含该段的全部元数据。
`payload` 列中的部分数据有意与段表中其他列的数据重复。
例如，`payload` 列可能是以下形式：

```json
{
 "dataSource":"wikipedia",
 "interval":"2012-05-23T00:00:00.000Z/2012-05-24T00:00:00.000Z",
 "version":"2012-05-24T00:10:00.046Z",
 "loadSpec":{
    "type":"s3_zip",
    "bucket":"bucket_for_segment",
    "key":"path/to/segment/on/s3"
 },
 "dimensions":"comma-delimited-list-of-dimension-names",
 "metrics":"comma-delimited-list-of-metric-names",
 "shardSpec":{"type":"none"},
 "binaryVersion":9,
 "size":size_of_segment,
 "identifier":"wikipedia_2012-05-23T00:00:00.000Z_2012-05-24T00:00:00.000Z_2012-05-23T00:10:00.046Z"
}
```

### 规则表 {#rule-table}

规则表存储关于段应当放置在哪里的各种规则。
[Coordinator](../design/coordinator.md) 在为集群做出段的分配（或重新分配）决策时
  会使用这些规则。

### 配置表 {#config-table}

配置表存储运行时配置对象。目前这类对象还不多，
我们也不确定今后是否会继续保留这一机制，
但它是在运行时跨集群修改部分配置参数的一种方法的雏形。

### 任务相关的表 {#task-related-tables}

任务相关的表由 [Overlord](../design/overlord.md) 和 [Middle Manager](../design/middlemanager.md) 在管理任务时创建和使用。

### 审计表 {#audit-table}

审计表存储配置变更的审计历史，
例如通过 [Coordinator](../design/coordinator.md) 进行的规则变更以及其他
配置变更。

## 元数据存储的访问 {#metadata-storage-access}

只有以下进程会访问元数据存储：

1. 索引服务进程（如果有）
2. 实时进程（如果有）
3. Coordinator 进程

因此，你只需为这些机器授予访问元数据存储的权限（例如在 AWS 安全组中进行设置）。

## 了解更多 {#learn-more}

有关更多信息，请参阅以下主题：
* [元数据存储配置](../configuration/index.md#metadata-storage)
* [元数据记录的自动清理](../operations/clean-metadata-store.md)
