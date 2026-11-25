---
title: "基于 Hadoop 的摄取"
sidebar_label: "基于 Hadoop"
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

# 基于 Hadoop 的摄取

Apache&circledR; Druid 37.0.0 已移除对使用 Apache&circledR; Hadoop 进行摄取的支持。请改用
[基于 SQL 的摄取](../multi-stage-query/index.md)或[原生批量摄取](../ingestion/native-batch.md)。

相关的 `materialized-view-selection` 和 `materialized-view-maintenance` 社区贡献扩展也一并被移除，
因为它们只支持基于 Hadoop 的摄取。

请注意，Druid 仍然支持使用 [`druid-hdfs-storage`](../development/extensions-core/hdfs.md) 作为深度存储，也仍然支持其他 Hadoop 生态系统的扩展，
以及与 Hadoop 摄取无关的其他功能。
