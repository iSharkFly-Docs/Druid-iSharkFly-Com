---
title: "HDFS"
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

# HDFS

要使用该 Apache&circledR; Druid 扩展，请在扩展加载列表中[加载](../../configuration/extensions.md#loading-extensions) `druid-hdfs-storage`，并在环境变量中设置 `GOOGLE_APPLICATION_CREDENTIALS=/path/to/service_account_keyfile` 后再启动 Druid 进程。

## 深度存储 {#deep-storage}

### HDFS 配置 {#configuration-for-hdfs}

|属性|可选值|描述|默认值|
|--------|---------------|-----------|-------|
|`druid.storage.type`|hdfs||必须设置。|
|`druid.storage.storageDirectory`||用于存储段的目录。|必须设置。|
|`druid.storage.compressionFormat`|`zip`、`lz4`、`none`|应用于 HDFS 深度存储中段的压缩格式。支持的值为 `zip`（ZIP 压缩的段归档）、`lz4`（LZ4 压缩的段归档）以及 `none`（直接以目录形式存储段文件，不创建归档）。|`zip`|
|`druid.hadoop.security.kerberos.principal`|`druid@EXAMPLE.COM`| 主体用户名 |空|
|`druid.hadoop.security.kerberos.keytab`|`/etc/security/keytabs/druid.headlessUser.keytab`|keytab 文件的路径|空|

除上述设置外，还需要将所有 Hadoop 配置文件（如 `core-site.xml`、`hdfs-site.xml`）包含在 Druid 的类路径中。一种方法是将这些文件全部复制到 `${DRUID_HOME}/conf/_common` 目录下。

如果你希望对受安全保护的 hadoop/hdfs 集群进行主动认证，必须设置 `druid.hadoop.security.kerberos.principal` 和 `druid.hadoop.security.kerberos.keytab`。这是定期运行 `kinit` 命令的 cron 任务方式的替代方案。
