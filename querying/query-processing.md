---
title: "查询处理"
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

# 查询处理

本文从整体上概述 Apache&circledR; Druid 如何分发和处理查询。

基本流程如下：

1. 查询进入 [Broker](../design/broker.md) 服务，Broker 找出可能包含该查询相关数据的段。段列表总会按时间进行裁剪，并且根据数据源的分区方式，还可能按其他属性进行裁剪。
2. Broker 确定哪些 [Historical](../design/historical.md) 和 [Middle Manager](../design/middlemanager.md) 服务正在提供这些段，并向每个服务分发一个改写后的子查询。
3. Historical 和 Middle Manager 服务执行各自的子查询，并将结果返回给 Broker。
4. Broker 合并这些部分结果得到最终答案，并将其返回给最初的调用方。

Druid 使用时间裁剪和属性裁剪来尽量减少每个查询需要扫描的数据量。

对于比 Broker 裁剪时所用条件更精确的过滤器，Historical 服务可以借助每个段内部的[索引结构](../design/storage.md#indexing-and-handoff)，在访问数据之前先找出匹配的行。一旦 Historical 服务知道哪些行与某个查询匹配，它就只访问所需的行和列。

为了最大化查询性能，Druid 使用了以下技术：

- 裁剪查询要访问的段集合。
- 在每个段内，使用索引确定必须访问哪些行。
- 在每个段内，只读取与特定查询相关的行和列。

## 了解更多 {#learn-more}

更多信息请参阅以下主题：

* [查询执行](../querying/query-execution.md)：了解 Druid 服务如何处理查询语句。