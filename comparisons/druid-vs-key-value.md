---
title: "Apache Druid 与键值存储（HBase/Cassandra/OpenTSDB）的对比"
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

# Apache Druid 与键值存储（HBase/Cassandra/OpenTSDB）的对比

Druid 高度优化了扫描和聚合操作，支持对数据集进行任意深度的下钻分析。键值存储可以通过以下两种方式实现相同的功能：

1. 预先计算用户所有可能查询的组合
2. 对事件数据进行范围扫描

在预计算结果时，键是查询的精确参数，值是查询结果。这类查询的返回速度极快，但代价是灵活性不足，因为预先计算每一种可能的查询组合，就无法支持临时的探索性查询。对所有临时查询的组合进行预计算，会导致结果集随数据集列数呈指数级增长，而对复杂的真实数据集进行预计算，可能需要数小时的预处理时间。

另一种使用键值存储进行聚合的方法，是将事件的维度作为键，将事件的指标作为值。聚合通过对这些数据进行范围扫描来完成。OpenTSDB 等时序数据库采用的就是这种方法。
这种方法的一个局限在于，键值存储模型除了前缀范围之外，没有其他类型的过滤索引。前缀范围可以将查询过滤到某个指标和时间范围，但无法解析复杂的谓词来精确缩小需要扫描的数据。当需要扫描的行数较多时，这一局限会大幅降低性能。此外，由于大多数键值存储不支持将聚合下推到存储层，因此也更难实现良好的数据本地性。

对于数据的任意探索（灵活的数据过滤），Druid 的自定义列格式无需预计算即可支持临时查询。该格式还支持对列的快速扫描，这对良好的聚合性能非常重要。
