---
title: "Rackspace Cloud Files"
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

# Rackspace Cloud Files

要使用此 Apache Druid 扩展，请在扩展加载列表中[包含](../../configuration/extensions.md#loading-extensions) `druid-cloudfiles-extensions`。

## 深度存储 {#deep-storage}

[Rackspace Cloud Files](https://docs.rackspace.com/docs/cloud-files) 是另一种深度存储选项。这需要一些额外的 Druid 配置。

|属性|可选值|描述|默认值|
|--------|---------------|-----------|-------|
|`druid.storage.type`|cloudfiles||必须设置。|
|`druid.storage.region`||Rackspace Cloud Files 的区域。|必须设置。|
|`druid.storage.container`||Rackspace Cloud Files 的容器名称。|必须设置。|
|`druid.storage.basePath`||容器中用于 Rackspace Cloud Files 的基础路径。|必须设置。|
|`druid.storage.operationMaxRetries`||取消 Rackspace 操作之前的重试次数。|10|
|`druid.cloudfiles.userName`||Rackspace Cloud 用户名|必须设置。|
|`druid.cloudfiles.apiKey`||Rackspace Cloud API 密钥。|必须设置。|
|`druid.cloudfiles.provider`|rackspace-cloudfiles-us,rackspace-cloudfiles-uk|根据区域确定的提供商名称。|必须设置。|
|`druid.cloudfiles.useServiceNet`|true,false|是否使用内部服务网络。|true|
