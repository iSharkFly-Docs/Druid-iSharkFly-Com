---
title: "配置数据保留"
sidebar_label: "配置数据保留"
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

# 配置数据保留

本教程演示如何在数据源上配置保留规则，以设定哪些时间间隔内的数据会被保留、哪些会被删除。

本教程假设你已经按照[单机快速入门](index.md)下载了 Apache&circledR; Druid，
并已在本地机器上运行。

如果你已经完成了[加载文件](../tutorials/tutorial-batch.md)和[查询数据](../tutorials/tutorial-query.md)教程，会更有帮助。

## 加载示例数据 {#load-the-example-data}

本教程使用 Wikipedia 编辑示例数据，并使用一个摄取任务规范，为输入数据中的每个小时创建一个单独的段。

摄取规范位于 `quickstart/tutorial/retention-index.json`。我们调用 Druid Overlord 提交该规范，它会创建一个名为 `retention-tutorial` 的数据源：

```bash
curl -X POST http://localhost:8081/druid/indexer/v1/task \
  -H "Content-Type: application/json" \
  -d @quickstart/tutorial/retention-index.json
```

摄取完成后，在浏览器中打开 [http://localhost:8888/unified-console.html#datasources](http://localhost:8888/unified-console.html#datasources)，进入 Web 控制台的数据源视图。

该视图显示了可用的数据源，以及每个数据源保留规则的概要：

![概要](../assets/tutorial-retention-01.png "Summary")

目前 `retention-tutorial` 数据源还没有设置任何规则。注意集群有默认规则：永久加载（load forever），在 `_default_tier` 中保留 2 个副本。

这意味着无论时间戳是什么，所有数据都会被加载，并且每个段都会被复制到默认 tier 中的两个 Historical 进程上。

在本教程中，我们暂时忽略分层（tiering）和冗余的概念。

点击 “Fully Available” 旁边的 “24 Segments” 链接，查看 `retention-tutorial` 数据源的段。

段视图（[http://localhost:8888/unified-console.html#segments](http://localhost:8888/unified-console.html#segments)）展示了某个数据源包含哪些段。页面显示共有 24 个段，每个段包含 2015-09-12 某一个小时的数据：

![原始段](../assets/tutorial-retention-02.png "Original segments")

## 设置保留规则 {#set-retention-rules}

假设我们想删除 2015-09-12 前 12 个小时的数据，保留 2015-09-12 后 12 个小时的数据。

进入[数据源视图](http://localhost:8888/unified-console.html#datasources)，点击 `retention-tutorial` 数据源 `Cluster default: loadForever` 旁边的蓝色铅笔图标。

此时会弹出规则配置窗口：

![规则配置](../assets/tutorial-retention-03.png "Rule configuration")

接下来点击两次 `+ New rule` 按钮。

在上方的规则框中，选择 `Load` 和 `by interval`，然后在 `by interval` 旁边的输入框中填入 `2015-09-12T12:00:00.000Z/2015-09-13T00:00:00.000Z`。`_default_tier` 中的副本数可以保持为 2。

在下方的规则框中，选择 `Drop` 和 `forever`。

规则应如下所示：

![设置规则](../assets/tutorial-retention-04.png "Set rules")

然后点击 `Next`。为了记录变更日志，规则配置流程会要求填写用户名和注释，两者都可以填 `tutorial`。

最后点击 `Save`。你可以在数据源视图中看到新规则：

![新规则](../assets/tutorial-retention-05.png "New rules")

等待几分钟让集群应用规则变更，然后进入 Web 控制台的[段视图](http://localhost:8888/unified-console.html#segments)。
2015-09-12 前 12 个小时的段已经消失了：

![新的段](../assets/tutorial-retention-06.png "New segments")

最终得到的保留规则链如下：

1. loadByInterval 2015-09-12T12/2015-09-13（12 小时）

2. dropForever

3. loadForever（默认规则）

规则链按从上到下的顺序求值，默认规则链总是添加在最底部。

我们刚刚创建的教程规则链会在数据处于指定的 12 小时间隔内时加载数据。

如果数据不在这 12 小时间隔内，规则链接下来会对 `dropForever` 求值，从而删除这些数据。

`dropForever` 会终止规则链，实际上覆盖了默认的 `loadForever` 规则，在这个规则链中永远不会执行到该默认规则。

注意，在本教程中我们针对一个特定的间隔定义了加载规则。

如果你希望根据数据的新旧程度来保留数据（例如保留从 3 个月前到现在的数据），则应改为定义基于时间段（Period）的加载规则。

## 延伸阅读 {#further-reading}

* [加载规则](../operations/rule-configuration.md)
