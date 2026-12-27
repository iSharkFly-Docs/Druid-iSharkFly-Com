---
title: "迁移指南"
sidebar_label: "迁移指南"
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

# 迁移指南

通常情况下，在 Apache&circledR; Druid 中引入新功能和新行为时，我们会尽力避免破坏现有功能。但是，有时旧行为中存在的缺陷或性能限制无法以向后兼容的方式修复。在这种情况下，为了 Druid 未来的可维护性，我们必须引入破坏性变更。

本节中的指南介绍 Druid 25.0.0 及更高版本中引入的破坏性变更。每份指南都提供了迁移到新功能的操作说明。


## 从多值维度迁移到数组 {#migrate-from-multi-value-dimensions-to-arrays}

Druid 现在支持符合 SQL 标准的数组类型。在可能的情况下，应优先使用数组类型而不是多值维度。请参阅[迁移指南：MVD 迁移到数组](./migr-mvd-array.md)。

## 迁移到前端编码字典编码 {#migrate-to-front-coded-dictionary-encoding}

Druid 会将字符串列编码为字典以获得更好的压缩率。前端编码字典编码通过针对具有相似前缀子串的字符串进行优化，减少存储空间并提升性能。更多信息请参阅[迁移指南：前端编码字典](./migr-front-coded-dict.md)。

## 从 `maxSubqueryRows` 迁移到 `maxSubqueryBytes` {#migrate-from-maxsubqueryrows-to-maxsubquerybytes}

Druid 允许你设置基于字节的子查询大小限制，以防止 Broker 在处理大型子查询时耗尽内存。基于字节的子查询限制会覆盖 Druid 基于行的子查询限制。我们建议从 Druid 30.0.0 开始使用基于字节的限制。更多信息请参阅[迁移指南：子查询限制](./migr-subquery-limit.md)。

## 迁移到符合 SQL 标准的 null 处理模式 {#migrate-to-sql-compliant-null-handling-mode}

默认情况下，Druid 的 [null 处理](../querying/sql-data-types.md#null-values)模式现已符合 ANSI SQL。本指南为依赖旧版 Druid null 处理行为的 Druid 运维人员和用户提供了迁移到符合 ANSI SQL 模式的策略。更多信息请参阅[迁移指南：SQL 兼容模式](./migr-ansi-sql-null.md
)。