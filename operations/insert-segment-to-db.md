---
title: "insert-segment-to-db 工具"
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

# insert-segment-to-db 工具

在旧版本的 Apache&circledR; Druid 中，`insert-segment-to-db` 是一个可以扫描深度存储、并将其中的数据插入 Druid 元数据存储的工具。
它的用途是在手动将段从一个位置迁移到另一个位置之后，更新元数据存储中的段表；甚至可以通过告诉它段的存储位置，来恢复丢失的元数据存储。

在 Druid 0.14.x 及更早版本中，Druid 会将段元数据写入两个地方：元数据存储的 `druid_segments` 表，以及深度存储中的
`descriptor.json` 文件。作为[统一元数据管理](https://github.com/apache/druid/issues/6849)工作的一部分，Druid 0.15.0 停止了这种做法，原因如下：

1. 如果集群运维人员手动删除或重新启用了某些段，这些信息不会反映到深度存储中。
从深度存储恢复元数据会撤销这些删除或重新启用操作。
2. 乐观分配段的摄取方式（例如原生 Kafka 或 Kinesis 流式摄取，或以“追加”（'append'）模式运行的原生
批量摄取）可能会把实际上并不打算被 Druid 集群使用的段写入深度存储。仅凭深度存储，无法区分哪些段最初已经进入
元数据存储（因此*应该*被使用），哪些段没有进入（因此
*不应该*被使用）。
3. 除了 `insert-segment-to-db` 工具，Druid 中没有任何组件会读取 `descriptor.json` 文件。

这一变更之后，Druid 不再向深度存储写入 `descriptor.json` 文件，而只将段元数据写入
元数据存储。这意味着 `insert-segment-to-db` 工具已不再有用，因此在 Druid 0.15.0 中被移除。

强烈建议定期备份元数据存储，因为如果没有元数据存储，很难正确恢复 Druid
集群。
