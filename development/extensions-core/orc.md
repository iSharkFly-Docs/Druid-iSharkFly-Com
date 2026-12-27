---
title: "ORC 扩展"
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

# ORC 扩展

## ORC 扩展 {#orc-extension-1}

这个 Apache&circledR; Druid 扩展使 Druid 能够摄取并解析 Apache ORC 数据格式。

该扩展提供了用于[原生批量摄取](../../ingestion/native-batch.md)的 [ORC 输入格式](../../ingestion/data-formats.md#orc)。

要使用此扩展，请确保在扩展加载列表中[加入](../../configuration/extensions.md#loading-extensions) `druid-orc-extensions`。
