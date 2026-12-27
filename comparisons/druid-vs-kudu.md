---
title: "Apache Druid 与 Kudu 的对比"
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

# Apache Druid 与 Kudu 的对比

Kudu 的存储格式支持单行更新，而更新 Druid 中已有的段需要重新创建整个段，因此理论上 Druid 更新旧值的延迟应当更高。不过，Kudu 需要预留额外的空间来存储更新，并且按 id 而非时间组织数据，这可能会带来一定的额外延迟，并在查询时读取一些并非回答该查询所需的数据。

Druid 在摄取时对数据进行汇总（rollup），在实践中可以大幅减少需要存储的原始数据（平均可达 40 倍），并显著提高扫描原始数据的性能。Druid 的段还包含用于快速过滤的位图索引，而 Kudu 目前并不支持。
Druid 的段架构主要面向快速聚合和过滤，适用于 OLAP 工作流。在 Druid 中追加数据非常快，而更新较旧的数据延迟较高。这是有意的设计，因为 Druid 擅长处理的通常是事件数据，这类数据不需要频繁更新。Kudu 支持带唯一性约束的任意主键，并能高效地按主键范围进行查找。Kudu 没有包含执行引擎，但提供了足够的操作，使执行引擎可以在节点本地进行处理。这意味着 Kudu 可以支持同一份数据上的多种框架（例如 MR、Spark 和 SQL）。
Druid 包含自己的查询层，可以将聚合和计算直接下推到数据进程中，从而加快查询处理速度。
