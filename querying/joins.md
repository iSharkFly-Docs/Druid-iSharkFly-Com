---
title: "连接（join）"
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

# 连接（join）

Apache&circledR; Druid 提供两种与数据连接相关的功能：

1. [join](datasource.md#join) 运算符。在原生查询中可以通过 [join 数据源](datasource.md#join)使用，在 Druid SQL 中可以通过 [JOIN 运算符](sql.md)使用。关于 Druid 原生查询中 join 的工作方式，请参阅 [join 数据源](datasource.md#join)文档；关于多阶段查询任务中 join 的工作方式，请参阅[多阶段查询 join 文档](../multi-stage-query/reference.md#joins)。
2. [查询时 lookup](lookups.md)，即简单的键值映射。lookup 会预先加载到参与查询的所有服务器上，无论是否使用显式的 join 运算符都可以访问。更多详情请参阅 [lookup](lookups.md) 文档。

为了获得最佳性能，应尽可能避免在查询时进行 join。通常可以在数据加载到 Druid 之前先完成连接来做到这一点。不过，在某些情况下，尽管存在性能开销，join 或 lookup 仍是最佳的可用方案，包括：

- 事实表与维度表（星型和雪花型 schema）的场景：你需要在初次摄取之后修改维度值，但又无法通过重新摄取来实现。这种情况下，可以将 lookup 用作维度表。
- 你的工作负载需要对子查询进行 join 或过滤。
