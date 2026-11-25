---
title: "数据管理"
sidebar_label: "概述"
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

# 数据管理

Apache&circledR; Druid 将数据[按时间块分区](../design/storage.md)，存储在称为[段](../design/segments.md)的不可变文件中。涉及替换或删除这些段的数据管理操作包括：

- 对已有数据的[更新](update.md)。
- 对已有数据的[删除](delete.md)。
- 针对新数据和已有数据的 [schema 变更](schema-changes.md)。
- [压缩](compaction.md)与[自动压缩](automatic-compaction.md)，它们会对已有数据进行重新索引，以优化存储占用和性能。
