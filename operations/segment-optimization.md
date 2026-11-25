---
title: "段大小优化"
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

# 段大小优化

在 Apache&circledR; Druid 中，优化段大小非常重要，原因如下：

  1. Druid 将数据存储在段中。如果你使用的是[尽力而为 rollup](../ingestion/rollup.md) 模式，
  增大段大小可能会带来进一步的聚合，从而减小数据源的大小。
  2. 提交查询后，查询会被分发到所有持有该查询输入段的 Historical 和实时任务上。
  每个进程和任务都会从自己的处理线程池中取出一个线程来处理单个段。
  如果段太大，数据可能无法在数据服务器之间均匀分布，从而降低查询处理时可达到的并行度。
  而在另一个极端，如果段太小，每个查询需要处理更多的段，调度开销会降低性能，
  因为处理各个段的线程要争夺处理池中固定数量的槽位。

最好能在摄取时就优化段大小，但有时这并不容易，
尤其是在流式摄取中，摄取的数据量可能会随时间变化。在这种情况下，
你可以先创建大小不够理想的段，之后再通过[压缩](../data-management/compaction.md)对其进行优化。

优化段时，你可能需要考虑以下几点：

  - 每个段的行数：通常建议每个段包含约 500 万行。
  这项设置通常比下面的“段字节大小”*更*重要。
  这是因为 Druid 使用单个线程处理每个段，
  因此这项设置可以直接控制每个线程处理多少行，
  进而决定查询执行的并行化程度。
  - 段字节大小：建议设置为 300 ~ 700MB。如果这个值
  与“每个段的行数”不一致，请优先优化每个段的行数，
  而不是这个值。请注意，某些深度存储实现
  还会对段大小设置上限。例如，S3 深度
  存储的上限为 5 GB。

:::info
 上述建议在一般情况下适用，但最优设置可能因工作负载而异。
 例如，如果你的大多数查询都很重，处理每一行都需要很长时间，
 你可能希望把段设置得更小，以便更好地并行处理查询。
 如果优化段大小后仍然存在性能问题，
 你可能需要为自己的工作负载寻找最优设置。
:::

检查是否需要压缩的方法可能有好几种。其中一种
是使用[系统 schema](../querying/sql-metadata-tables.md#system-schema)。
系统 schema 提供了多张关于当前系统状态的表，其中包括 `segments` 表。
运行下面的查询，可以得到已发布段的平均行数和平均大小。

```sql
SELECT
  "start",
  "end",
  version,
  COUNT(*) AS num_segments,
  AVG("num_rows") AS avg_num_rows,
  SUM("num_rows") AS total_num_rows,
  AVG("size") AS avg_size,
  SUM("size") AS total_size
FROM
  sys.segments A
WHERE
  datasource = 'your_dataSource' AND
  is_published = 1
GROUP BY 1, 2, 3
ORDER BY 1, 2, 3 DESC
```

请注意，查询结果中可能包含被覆盖的段。
这种情况下，你可能只想查看每个时间间隔（`start` 和 `end` 组成的一对值）中最大版本的行。

一旦确定段需要压缩，可以考虑以下两种方案：

  - 启用 [Coordinator 的自动压缩](../design/coordinator.md#automatic-compaction)。
  Coordinator 会定期提交[压缩任务](../ingestion/tasks.md#compact)来重新索引小段。
  要启用自动压缩，需要通过 Coordinator 的动态配置为每个数据源进行配置。
  更多信息请参阅[自动压缩](../data-management/automatic-compaction.md)。
  - 定期运行批量摄取作业，并使用 `dataSource`
  inputSpec 读取由 Kafka 索引任务生成的段。如果你想并行压缩大量段，这种方式可能会有帮助。
  具体做法请参阅数据管理页面中的
  [更新现有数据](../data-management/update.md)一节。

## 了解更多 {#learn-more}
* 有关压缩的概述以及如何提交手动压缩任务，请参阅[压缩](../data-management/compaction.md)。
* 要了解如何启用和配置自动压缩，请参阅[自动压缩](../data-management/automatic-compaction.md)。
