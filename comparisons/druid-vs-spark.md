---
title: "Apache Druid 与 Spark 的对比"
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

# Apache Druid 与 Spark 的对比

Druid 与 Spark 是互补的解决方案，Druid 可以用来加速 Spark 中的 OLAP 查询。

Spark 是一个通用的集群计算框架，最初围绕弹性分布式数据集（RDD）的概念设计。RDD 通过将中间结果持久化在内存中来实现数据复用，使 Spark 能够为迭代算法提供快速计算。
这对于某些工作流尤其有益，例如机器学习，其中同一操作可能需要反复应用，直到结果收敛。Spark 的通用性使其非常适合作为处理（清洗或转换）数据的引擎。虽然 Spark 可以通过 Spark SQL 查询数据，但与 Hadoop 类似，其查询延迟并非专门面向交互式（亚秒级）场景。

Druid 的重点是极低延迟的查询，非常适合为成千上万的用户提供支撑的应用，并且每次查询都必须足够快，以便用户能够交互式地探索数据。Druid 对所有数据进行完整索引，可以作为 Spark 与应用之间的中间层。
生产环境中常见的一种做法是：在 Spark 中处理数据，然后将处理后的数据加载到 Druid 中，以便更快地访问。

如需了解 Druid 与 Spark 配合使用的更多信息（包括两个系统的基准测试），请参阅：

https://www.linkedin.com/pulse/combining-druid-spark-interactive-flexible-analytics-scale-butani
