---
title: "Apache Druid 简介"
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

# Apache Druid 简介

Apache&circledR; Druid 是一个实时分析数据库，专为在大型数据集上进行快速的切片和切块分析（"[OLAP](http://en.wikipedia.org/wiki/Online_analytical_processing)" 查询）而设计。Druid 最常用于对实时摄取、快速查询性能和高可用性有较高要求的场景。

Druid 通常用作分析类应用程序图形界面的数据库后端，或者用于需要快速聚合的高并发 API。Druid 最适合处理面向事件的数据。

Druid 的常见应用领域包括：

|使用场景|说明|
|-----------------|-------------------|
|点击流分析|分析用户在网站和移动应用中的行为，了解导航模式、热门内容和用户参与度|
|网络遥测分析|监控和分析网络流量与性能指标，以优化网络效率、发现瓶颈并保证服务质量|
|服务器指标存储|收集并存储 CPU 使用率、内存使用率、磁盘 I/O 和网络活动等性能指标，以监控服务器健康状况并优化资源分配|
|供应链分析|利用供应链各个环节的数据来优化库存管理、简化物流、预测需求，并提升整体运营效率|
|应用性能指标|监控和分析软件应用的性能，以找出可改进之处、排查问题并确保最佳用户体验|
|数字营销/广告分析|跟踪和分析数字营销活动及广告投放在社交媒体、搜索引擎和展示广告等各种渠道上的效果|
|商业智能（BI）/OLAP（联机分析处理）|使用数据分析工具和技术从大型数据集中获取洞察、生成报表，并做出数据驱动的决策，以改进业务运营和战略|
|客户分析|分析客户数据以了解偏好、行为和购买模式，从而支持个性化营销策略、改善客户服务并提升客户留存|
|IoT（物联网）分析|处理和分析 IoT 设备产生的数据，以洞察设备性能、用户行为和环境状况，推动自动化、优化和预测性维护|
|金融分析|  评估金融数据，以衡量财务表现、管理风险、检测欺诈并做出明智的投资决策|
|医疗健康分析|分析医疗健康数据，以改善患者治疗效果、优化医疗服务、降低成本，并发现疾病和治疗方面的趋势与规律|
|社交媒体分析|监控和分析点赞、分享、评论和提及等社交媒体活动，以了解受众情绪、跟踪品牌认知并识别意见领袖|

如果你正在为 Druid 尝试新的使用场景，或者对 Druid 的能力和功能有疑问，欢迎加入 [Apache Druid Slack](http://apachedruidworkspace.slack.com/) 频道。在那里，你可以与 Druid 专家交流、提出问题并实时获得帮助。

## Druid 的主要特性 {#key-features-of-druid}

Druid 的核心架构融合了数据仓库、时序数据库和日志搜索系统的设计思想。Druid 的一些
主要特性如下：

1. **列式存储格式。** Druid 使用面向列的存储方式，这意味着它只加载某个查询所需的
那些列。对于只检索少数几列的查询，这能大幅提升速度。此外，为了支持快速扫描和聚合，Druid 会根据每一列的数据类型对其存储进行优化。
2. **可扩展的分布式系统。** 典型的 Druid 部署由几十台到几百台服务器组成集群。Druid 能以每秒数百万条记录的速率摄取数据，同时保存数万亿条记录，并将查询延迟保持在亚秒级到几秒之间。
3. **大规模并行处理。** Druid 可以在整个集群中并行处理每个查询。
4. **实时或批量摄取。** Druid 既可以实时摄取数据，也可以批量摄取数据。摄取的数据可以立即用于
查询。
5. **自愈、自平衡、易于运维。** 作为运维人员，你可以通过添加服务器来横向扩容，或者
移除服务器来缩容。Druid 集群会在后台自动重新平衡，不会造成任何停机。如果某台
Druid 服务器发生故障，系统会自动绕过故障节点路由数据，直到该服务器被替换。Druid
的设计目标是持续运行，不会因为任何原因而需要计划内停机，修改配置和升级软件时
也是如此。
6. **不会丢失数据的云原生容错架构。** 摄取完成后，Druid 会将数据的副本安全地存储在[深度存储](architecture.md#deep-storage)中。深度存储通常是云存储、HDFS 或共享文件系统。即使在所有 Druid 服务器都发生故障这种极少见的情况下，你也可以从深度存储中恢复数据。对于只影响少数 Druid 服务器的局部故障，副本机制可以确保系统恢复期间仍然能够查询。
7. **用于快速过滤的索引。** Druid 使用 [Roaring](https://roaringbitmap.org/) 或
[CONCISE](https://arxiv.org/pdf/1004.0403) 压缩位图索引来建立索引，从而支持跨多列的快速过滤和搜索。
8. **基于时间的分区。** Druid 首先按时间对数据进行分区，你还可以根据其他字段进行额外的分区。
基于时间的查询只会访问与查询时间范围匹配的分区，从而显著提升性能。
9. **近似算法。** Druid 提供了近似去重计数、近似排名，以及近似直方图和分位数
计算等算法。这些算法的内存使用量有上限，而且通常比精确计算
快得多。对于准确性比速度更重要的场景，Druid 也
提供精确去重计数和精确排名。
10. **摄取时自动汇总。** Druid 可选地支持在摄取时对数据进行汇总。这种
汇总会对数据进行部分预聚合，有可能大幅节省成本并提升性能。

## 何时使用 Druid {#when-to-use-druid}

许多不同规模的公司都在各种不同的场景中使用 Druid。更多信息请参阅
[Powered by Apache Druid](https://druid.apache.org/druid-powered)。

如果你的使用场景符合以下几点，Druid 可能是一个不错的选择：

- 插入频率非常高，但更新不太常见。
- 大多数查询是聚合查询和报表查询，例如 "group by" 查询。你也可能会有搜索和
扫描类查询。
- 你期望的查询延迟在 100 毫秒到几秒之间。
- 你的数据包含时间维度。Druid 专门针对时间做了许多优化和设计取舍。
- 你可能有多张表，但每个查询只访问一张大型分布式表。查询也可能会访问
多张较小的 "lookup" 表。
- 你的数据列基数很高（例如 URL、用户 ID），并且需要对它们进行快速计数和排名。
- 你希望从 Kafka、HDFS、平面文件或 Amazon S3 等对象存储中加载数据。

以下情况你可能*不*适合使用 Druid：

- 你需要通过主键对*已有*记录进行低延迟更新。Druid 支持流式插入，但不支持流式更新。你可以通过
后台批处理作业来执行更新。
- 你在构建一个离线报表系统，查询延迟并不是很重要。
- 你需要执行"大型"连接（join），即将一张大型事实表与另一张大型事实表进行连接，并且可以接受这些查询
需要很长时间才能完成。

## 了解更多 {#learn-more}
- 试用 Druid [快速入门](../tutorials/index.md)。
- 在[设计](../design/architecture.md)中进一步了解 Druid 的组件。
- 在 [Druid 发行版本](https://github.com/apache/druid/releases)中了解新功能和改进。
