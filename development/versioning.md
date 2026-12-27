---
title: "版本管理"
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

# 版本管理

本页介绍我们的版本管理方式，并提供稳定版本的相关信息。

版本策略
-------------------

我们基本遵循[语义化版本](http://semver.org/)。大致含义如下：

* “主”版本（最左边的数字）：向后不兼容，版本之间的 API 不做任何保证。
* “次”版本（中间的数字）：可以从较小的数字升级到较大的数字，但降级*可能*不兼容。
* “修订”版本（“补丁”，即最右边的数字）：可以互换。数字越大，修复的问题越多（理想情况下如此），编程接口完全兼容，你应该可以直接替换 jar 包而不会有问题。

需要注意的是，以上定义针对的是编程 API，**而不是**功能。在“修订”版本中引入一种全新的、很好的实现方式也是可能的，只要它没有增加或改变公共 API。

目前有一个例外：在主版本号为 0 期间，我们将 API 视为测试版，并且把“主”和“次”版本合并考虑，因此在主版本号为 0 的阶段，次版本号的增加也可能向后不兼容。这些变更会通过邮件组通知。

对于外部部署，我们建议运行稳定的发布标签。只有在我们将某个版本部署到生产环境并稳定运行一段时间、没有出现 Bug 之后，该版本才会被视为稳定版。

标签策略
----------------

代码库的标签相当于发布候选版本。每当我们希望将代码推进到发布流程时，就会打一个标签，该流程包括若干轮 QA 测试和部署。因此，不能想当然地认为某个标签就是稳定版本，它只是代码在经过我们的生产 QA 测试和部署过程中逐步固化的结果。标签一经创建便不会改变，但在真正将稳定版本部署到生产环境之前，我们通常会经历多次标签迭代。因此，如果你不清楚某个标签包含什么内容，建议使用[发布](https://github.com/apache/druid/releases)页面中列出的稳定版本。
