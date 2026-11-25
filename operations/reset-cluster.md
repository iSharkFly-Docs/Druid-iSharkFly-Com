---
title: "reset-cluster 工具"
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

# reset-cluster 工具

在旧版本的 Apache&circledR; Druid 中，`reset-cluster` 是一个可以清除存储在元数据和深度存储中的 Apache Druid 集群状态的工具，
主要用于开发和测试环境。然而，由于它在实际开发和测试中并未被使用，很容易与代码库脱节；而且在涉及扩展时，
它也无法覆盖所有的清理场景。该工具已在 Druid 35.0.0 中移除。
