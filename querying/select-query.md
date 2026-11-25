---
title: "Select 查询"
sidebar_label: "Select"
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

# Select 查询

早期版本的 Apache&circledR; Druid 包含一种 Select 查询类型。自 Druid 0.17.0 起，该查询类型已被移除，并由 [Scan 查询](../querying/scan-query.md)取代。Scan 查询在内存使用和性能方面都有所改进，解决了用户以往使用 Select 查询时导致 Druid 内存耗尽或运行变慢的问题。
