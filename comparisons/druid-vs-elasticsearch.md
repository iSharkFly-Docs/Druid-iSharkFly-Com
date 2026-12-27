---
title: "Apache Druid 与 Elasticsearch 的对比"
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

# Apache Druid 与 Elasticsearch 的对比

我们并不是搜索系统方面的专家。如果对我们的描述有任何不准确之处，欢迎通过邮件列表或其他方式告诉我们。

Elasticsearch 是一个基于 Apache Lucene 的搜索系统。它为无 schema 的文档提供全文搜索，并支持访问原始的事件级数据。Elasticsearch 也在不断增强对分析和聚合的支持。
[社区中的一些成员](https://groups.google.com/forum/#!msg/druid-development/nlpwTHNclj8/sOuWlKOzPpYJ)指出，Elasticsearch 在数据摄取和聚合方面的资源需求远高于 Druid。

Elasticsearch 也不支持在摄取时进行数据汇总（rollup）。在实际数据集上，rollup 可以将需要存储的数据压缩至原来的 100 倍。因此，Elasticsearch 的存储需求更高。

Druid 专注于 OLAP 工作流。Druid 针对低成本下的高性能（快速聚合和摄取）进行了优化，并支持多种分析操作。Druid 对结构化事件数据提供一些基本的搜索支持，但不支持全文搜索。Druid 也不支持完全非结构化的数据。指标必须在 Druid 的 schema 中定义，才能进行汇总（rollup）。
