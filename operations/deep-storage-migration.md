---
title: "深度存储迁移"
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

# 深度存储迁移

如果你一直在使用本地深度存储运行用于评估的 Druid 集群，现在希望迁移到 S3 或 HDFS 等更适合生产环境的深度存储系统，本文介绍了所需的步骤。

从整体上看，深度存储迁移包括以下步骤：

- 将段从本地深度存储复制到新的深度存储
- 从元数据中导出 Druid 的段表
- 改写导出的段数据中的加载规范（load spec），使其指向新的深度存储位置
- 将编辑后的段重新导入元数据

## 关闭集群服务 {#shut-down-cluster-services}

为了确保迁移过程干净可靠，请关闭除 Coordinator 之外的服务，以保证迁移期间元数据状态不会发生变化。

如果从 Derby 迁移，Coordinator 进程一开始仍需保持运行，因为 Derby 数据库由它们托管。
如果从 PostgreSQL 或其他外部元数据存储迁移，则不需要运行任何 Druid 进程。

## 将段从旧深度存储复制到新深度存储 {#copy-segments-from-old-deep-storage-to-new-deep-storage}

迁移之前，你需要先将旧的段复制到新的深度存储中。

关于新深度存储应使用的路径结构，请参阅[深度存储迁移选项](../operations/export-metadata.md#deep-storage-migration)。

## 导出改写了加载规范的段 {#export-segments-with-rewritten-load-specs}

Druid 提供了[元数据导出工具](../operations/export-metadata.md)，可以将 Derby 或 PostgreSQL 中的元数据导出为 CSV 文件，之后再重新导入。

设置[深度存储迁移选项](../operations/export-metadata.md#deep-storage-migration)后，`export-metadata` 工具导出的 CSV 文件中，段的加载规范会被改写为从新的深度存储位置加载。

在现有集群上运行 `export-metadata` 工具，使用与新深度存储位置相应的迁移选项，并保存它生成的 CSV 文件。导出成功后，就可以关闭 Coordinator 了。

### 导入元数据 {#import-metadata}

生成包含修改后段数据的 CSV 导出文件后，就可以从这些 CSV 文件重新导入 Druid 段表的内容。

示例请参阅[导入命令](../operations/export-metadata.md#importing-metadata)。只需要导入 `druid_segments` 表。

### 重启集群 {#restart-cluster}

段表导入成功后，就可以重启集群了。
