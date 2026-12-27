---
title: "Apache Druid 与 Redshift 的对比"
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

# Apache Druid 与 Redshift 的对比

### Druid 与 Redshift 有何不同？ {#how-does-druid-compare-to-redshift}

从区别来看，Redshift 最初源自 ParAccel（Actian），Amazon 获得了其授权，并对其进行了大量修改。

除了潜在的性能差异之外，两者在功能上也存在一些不同：

### 实时数据摄取 {#real-time-data-ingestion}

Druid 针对海量流式数据的洞察进行了优化，因此能够实时加载和聚合数据。

通常，包括列式存储在内的传统数据仓库仅支持批量摄取，并不适合定期处理流式数据。

### Druid 是面向读取的分析型数据存储 {#druid-is-a-read-oriented-analytical-data-store}

Druid 的写入语义不够灵活，并且不支持完整的 join（支持大表与小表之间的 join）。Redshift 提供完整的 SQL 支持，包括 join 以及 insert/update 语句。

### 数据分布模型 {#data-distribution-model}

Druid 的数据分布基于段，并利用了高可用的“深度”存储，例如 S3 或 HDFS。扩容（或缩容）不需要大规模的数据复制操作，也无需停机；事实上，即使丢失任意数量的 Historical 进程，也不会导致数据丢失，因为可以从“深度”存储中读取数据，随时启动新的 Historical 进程。

相比之下，ParAccel 的数据分布模型基于哈希。扩展集群需要在节点之间重新哈希数据，因此很难在不停机的情况下完成。Amazon 的 Redshift 通过以下多步流程绕过了这一问题：

* 将集群设置为只读模式
* 将数据复制到并行存在的新集群
* 将流量重定向到新集群

### 复制策略 {#replication-strategy}

Druid 采用基于段的数据分布，这意味着可以添加更多进程并进行重新均衡，而无需执行分阶段切换。复制策略还使所有副本都可用于查询。复制是自动完成的，并且不影响性能。

ParAccel 基于哈希的分布通常意味着复制依赖于热备节点。这会限制在不丢失数据的前提下可以失去的节点数量，而且这种复制策略往往无法让热备节点分担查询负载。

### 索引策略 {#indexing-strategy}

除了列式结构之外，Druid 还使用索引结构，在提供过滤条件时加快查询执行。索引结构确实会增加存储开销（并使数据变更更加困难），但它们能显著提升查询速度。

就目前所知，ParAccel 似乎并未采用索引策略。
