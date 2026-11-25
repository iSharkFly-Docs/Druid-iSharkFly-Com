---
title: "多租户注意事项"
sidebar_label: "多租户"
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

# 多租户注意事项

Apache&circledR; Druid 经常被用来支撑面向用户的数据应用，而多租户是这类应用的一项重要需求。本文概述 Druid 在多租户存储和查询方面的功能。

## 共享数据源，还是每个租户一个数据源？ {#shared-datasources-or-datasource-per-tenant}

数据源在 Druid 中相当于数据库中的表。多租户工作负载既可以为每个租户使用单独的数据源，也可以借助一个“tenant_id”维度让多个租户共享一个或多个数据源。在决定选择哪种方式时，请注意每种方式都有各自的优缺点。

每个租户一个数据源的优点：

- 每个数据源可以拥有自己的 schema、自己的回填（backfill）、自己的分区规则，以及自己的数据加载和过期规则。
- 查询可能更快，因为一个典型租户的查询需要检查的段更少。
- 灵活性最高。

共享数据源的优点：

- 每个数据源都需要自己的 JVM 来进行实时索引。
- 每个数据源都需要在磁盘上有自己的段文件。
- 因此，拥有大量的小数据源可能会造成浪费。

一种折中方案是使用多个数据源，但数量少于租户数。例如，一部分租户使用分区规则 A，另一部分使用分区规则 B，那么可以使用两个数据源，把租户分配到这两个数据源中。

## 对共享数据源进行分区 {#partitioning-shared-datasources}

如果你的多租户集群使用共享数据源，那么大部分查询很可能会对“tenant_id”维度进行过滤。当数据按租户进行了良好分区时，这类查询的性能最好。有几种方法可以做到这一点。

对于批量索引，可以使用[多维度分区](../ingestion/native-batch.md#multi-dimension-range-partitioning)按 tenant_id 对数据进行分区。Druid 总是先按时间分区，而每个时间桶内的二级分区则按 tenant_id 进行。

对于实时索引，可以通过调整发送给 Druid 的数据流来实现。例如，如果你使用 Kafka，可以让 Kafka producer 按 tenant_id 的哈希值对 topic 进行分区。

## 自定义数据分布 {#customizing-data-distribution}

Druid 还通过提供可配置的数据分布方式来支持多租户。Druid 的 Historical 进程可以配置成不同的 [tier](../operations/rule-configuration.md)，并且可以设置[规则](../operations/rule-configuration.md)来决定哪些段进入哪些 tier。其中一个用例是：近期数据往往比旧数据访问得更频繁。分层（tiering）使得较新的段可以托管在性能更强的硬件上，从而获得更好的性能。近期段的第二个副本可以复制到较便宜的硬件上（另一个 tier），旧的段也可以存储在这个 tier 上。

## 支持高查询并发 {#supporting-high-query-concurrency}

Druid 以[段](../design/segments.md)作为基本计算单元。进程并行扫描段，单个进程可以同时扫描 `druid.processing.numThreads` 个段。你可以为集群增加更多核心，以并行处理更多数据并提升性能。调整 Druid 段的大小，使针对任意一个段的计算都能在 500ms 以内完成。可以使用 [`query/segment/time`](../operations/metrics.md#historical) 指标来监控计算时间。

Druid 在内部将扫描段的请求存放在一个优先级队列中。如果某个查询需要扫描的段数多于集群中可用处理器的总数，并且同时有许多开销相近的查询在运行，我们不希望任何查询被饿死。Druid 的内部处理逻辑会扫描某个查询的一组段，并在扫描完成后立即释放资源。这样，另一个查询的第二组段就能得到扫描。通过让段的计算时间保持在很短的范围内，可以确保资源不断被让出，并且属于不同查询的段都能得到处理。

Druid 查询可以选择在[查询上下文参考](../querying/query-context-reference.md)中设置 `priority` 标志。已知较慢的查询（下载类或报表类查询）可以降低优先级，而交互性更强的查询可以拥有更高的优先级。

Broker 进程也可以专门服务于某个 tier。例如，一组 Broker 进程可以专门处理快速的交互式查询，另一组 Broker 进程则专门处理较慢的报表查询。Druid 还提供了 [Router](../design/router.md) 进程，可以根据各种查询参数（数据源、时间间隔等）将查询路由到不同的 Broker。
