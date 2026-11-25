---
title: "配置 Apache Druid 使用启用 Kerberos 的 Apache Hadoop 作为深度存储"
sidebar_label: "启用 Kerberos 的 HDFS 深度存储"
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

# 配置 Apache Druid 使用启用 Kerberos 的 Apache Hadoop 作为深度存储

## 准备工作 {#setup}

需要将以下配置文件复制到 Druid 的 conf 文件夹中：

1. hdfs-site.xml
2. core-site.xml

### HDFS 文件夹和权限 {#hdfs-folders-and-permissions}

1. 为 Druid 深度存储任意选择一个文件夹名称，例如 'druid'
2. 在 HDFS 中所需的父文件夹下创建该文件夹。例如：
`hdfs dfs -mkdir /druid`
或
`hdfs dfs -mkdir /apps/druid`

3. 为 Druid 进程授予访问该文件夹的相应权限。这样可以确保 Druid 能够在 HDFS 中创建 data 和 indexing_log 等必要的文件夹。
例如，如果 Druid 进程以用户 'root' 身份运行，则执行

    `hdfs dfs -chown root:root /apps/druid`

    或

    `hdfs dfs -chmod 777 /apps/druid`

Druid 会在这个新建的文件夹下创建存储数据和索引所需的子文件夹。

## Druid 设置 {#druid-setup}

编辑 conf/druid/_common/common.runtime.properties 中的 common.runtime.properties，加入 HDFS 相关属性。存储位置所用的文件夹与上面示例中使用的相同。

### common.runtime.properties {#common-runtime-properties}

```properties
# Deep storage
#
# For HDFS:
druid.storage.type=hdfs
druid.storage.storageDirectory=/druid/segments
# OR
# druid.storage.storageDirectory=/apps/druid/segments

```

注意：请在该文件中注释掉本地存储和 S3 存储的参数。

另外，还需要在 `conf/druid/_common/common.runtime.properties` 中加入 hdfs-storage 核心扩展：

```properties
#
# Extensions
#

druid.extensions.directory=dist/druid/extensions
druid.extensions.loadList=["mysql-metadata-storage", "druid-hdfs-storage", "druid-kerberos"]
```

### Kerberos 设置 {#kerberos-setup}

创建一个能够访问 Druid 数据的 headless keytab。

编辑 conf/druid/_common/common.runtime.properties，添加以下属性：

```properties
druid.hadoop.security.kerberos.principal
druid.hadoop.security.kerberos.keytab
```

例如：

```properties
druid.hadoop.security.kerberos.principal=hdfs-test@EXAMPLE.IO
druid.hadoop.security.kerberos.keytab=/etc/security/keytabs/hdfs.headless.keytab
```

### 重启 Druid 服务 {#restart-druid-services}

完成上述修改后，重启 Druid。这样可以确保 Druid 能够与启用 Kerberos 的 Hadoop 协同工作。
