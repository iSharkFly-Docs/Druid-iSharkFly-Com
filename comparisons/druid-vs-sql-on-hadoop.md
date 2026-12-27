---
title: "Apache Druid 与 SQL-on-Hadoop 的对比"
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

# Apache Druid 与 SQL-on-Hadoop 的对比

SQL-on-Hadoop 引擎为各种数据格式和数据存储提供执行引擎，其中许多引擎可以将计算下推到 Druid，同时为 Druid 提供 SQL 接口。

要直接比较这两类技术，以及判断何时应只使用其中一种，关键在于你的产品需求，以及这些系统的设计初衷。

Druid 的设计目标是：

1. 作为始终在线的服务
1. 实时摄取数据
1. 处理切片和切块式的临时查询

SQL-on-Hadoop 引擎通常绕开 Map/Reduce，直接从 HDFS 或其他一些存储系统中查询数据。
其中一些引擎（包括 Impala 和 Presto）可以与 HDFS 数据节点部署在一起，并与其协调，以实现查询的数据本地性。
这意味着什么？我们可以从三个大方面来讨论：

1. 查询
1. 数据摄取
1. 查询灵活性

### 查询 {#queries}

Druid 的段以自定义列格式存储数据。段在查询时直接被扫描，每个 Druid 服务器计算出一组结果，最终在 Broker 层合并。这意味着服务器之间传输的数据只有查询和结果，所有计算都在 Druid 服务器内部完成。

大多数 SQL-on-Hadoop 引擎负责底层存储层和存储格式的查询规划与执行。它们是常驻进程，即使没有查询在运行也会保持运行（从而消除了 Hadoop MapReduce 的 JVM 启动开销）。
部分（Impala/Presto）SQL-on-Hadoop 引擎拥有可以部署在数据所在位置的守护进程，几乎消除了网络传输开销。不过，从底层存储层将数据拉取到计算层仍然存在一些延迟开销（例如序列化与反序列化时间）。我们并不清楚这会对性能造成多大影响。

### 数据摄取 {#data-ingestion}

Druid 的设计允许实时摄取数据。你可以在摄取数据后立即查询，事件从发生到反映在数据中的延迟，主要取决于将事件投递到 Druid 所需的时间。

SQL-on-Hadoop 基于 HDFS 或其他后端存储中的数据，其数据摄取速率受限于后端存储提供数据的速度。通常，后端存储是数据可用速度的最大瓶颈。

### 查询灵活性 {#query-flexibility}

Druid 的查询语言较为底层，直接映射到 Druid 的内部运行方式。虽然 Druid 可以与高级查询规划器结合，以支持大多数 SQL 查询和分析型 SQL 查询（大表之间的 join 除外），但就通用处理而言，原生 Druid 的灵活性不及 SQL-on-Hadoop 解决方案。

SQL-on-Hadoop 支持带完整 join 的 SQL 风格查询。

## Druid 与 Parquet 的对比 {#druid-vs-parquet}

Parquet 是一种列式存储格式，专为与 SQL-on-Hadoop 引擎协同工作而设计。Parquet 本身没有查询执行引擎，而是依赖外部来源将数据读取出来。

Druid 的存储格式针对线性扫描进行了高度优化。虽然 Druid 支持嵌套数据，但 Parquet 的存储格式层次性更强，更多是为二进制分块而设计。理论上，这应当使 Druid 的扫描速度更快。
