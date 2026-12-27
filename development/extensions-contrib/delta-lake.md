---
title: "Delta Lake extension"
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

# Delta Lake 扩展

Delta Lake 是一个开源存储框架，可以结合多种计算引擎构建湖仓一体（Lakehouse）架构。[DeltaLakeInputSource](../../ingestion/input-sources.md#delta-lake-input-source) 允许你将存储在 Delta Lake 表中的数据摄取到 Apache Druid 中。要使用 Delta Lake 扩展，请将 `druid-deltalake-extensions` 添加到已加载扩展的列表中。更多信息请参阅[加载扩展](../../configuration/extensions.md#loading-extensions)。

Delta 输入源会读取已配置的 Delta Lake 表，并根据可选的 Delta 过滤器，提取该表最新快照中的底层 Delta 文件。这些 Delta Lake 文件是带版本的 Parquet 文件。

## 版本支持 {#version-support}

Delta Lake 扩展使用 Delta Lake 3.0.0 中引入的 Delta Kernel，该内核与 Apache Spark 3.5.x 兼容。不支持更早的版本，因此如需使用此扩展，请考虑升级到 Delta Lake 3.0.x 或更高版本。

## 下载 Delta Lake 扩展 {#downloading-delta-lake-extension}

要下载 `druid-deltalake-extensions`，请将 `<VERSION>` 替换为所需的 Druid 版本，然后运行以下命令：

```shell
java \
  -cp "lib/*" \
  -Ddruid.extensions.directory="extensions" \
  org.apache.druid.cli.Main tools pull-deps \
  -c "org.apache.druid.extensions.contrib:druid-deltalake-extensions:<VERSION>"
```

更多信息请参阅[加载社区扩展](../../configuration/extensions.md#loading-community-extensions)。
