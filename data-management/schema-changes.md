---
title: "Schema 变更"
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

# Schema 变更

## 针对新数据 {#for-new-data}

Apache&circledR; Druid 允许你为新数据提供新的 schema，而无需更新任何已有数据的 schema。
如果使用[流式摄取](../ingestion/index.md#streaming)，只需更新 supervisor 规范即可；如果使用[批量摄取](../ingestion/index.md#batch)，
在下一次摄取时提供新的 schema 即可。之所以能够做到这一点，是因为每个[段](../design/segments.md)在创建时都会
存储一份自身 schema 的副本。Druid 会在查询时自动协调所有这些段各自的 schema。

## 针对已有数据 {#for-existing-data}

有时需要对已有数据进行 schema 变更。例如，你可能想要更改之前已摄取数据中某一列的类型，或者完全删除某一列。Druid 通过[重新索引](update.md)来处理这类变更，
这与它处理已有数据更新时所用的方法相同。重新索引需要重写所有受影响的段，
可能是一项耗时的操作。
