---
title: "教程：删除数据"
sidebar_label: "删除数据"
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

# 教程：删除数据

本教程演示如何删除现有数据。

本教程需要以下条件：
* 一个正在运行的 Apache&circledR; Druid 实例。如果你还没有 Druid，请参阅[单机快速入门](index.md)开始使用。
* 命令行 JSON 处理工具 [jq](https://stedolan.github.io/jq/download/)。

## 加载初始数据 {#load-initial-data}

在本教程中，我们将使用 Wikipedia 编辑数据，以及一个按小时创建段的索引规范。该规范位于 `quickstart/tutorial/deletion-index.json`，它会创建一个名为 `deletion-tutorial` 的数据源。

我们调用 Druid Overlord API 来加载初始数据：

```bash
curl -X POST http://localhost:8081/druid/indexer/v1/task \
  -H "Content-Type: application/json" \
  -d @quickstart/tutorial/deletion-index.json
```

加载完成后，在浏览器中打开 [http://localhost:8888/unified-console.md#datasources](http://localhost:8888/unified-console.html#datasources)。

## 如何永久删除数据 {#how-to-permanently-delete-data}

永久删除一个 Druid 段分为两步：

1. 首先必须将段标记为“未使用”（unused）。当用户通过 Coordinator API 手动禁用某个段时，就会发生这一步。
2. 段被标记为“未使用”之后，Kill 任务（Kill Task）会将所有“未使用”的段从 Druid 的元数据存储和深度存储中删除。

现在我们通过 Coordinator API，按时间间隔和 segmentIds 删除一些段。

## 按时间间隔禁用段 {#disable-segments-by-interval}

我们先禁用指定时间间隔内的段。这会将该间隔内的所有段标记为“未使用”，但不会将它们从深度存储中移除。
我们禁用 `2015-09-12T18:00:00.000Z/2015-09-12T20:00:00.000Z` 间隔内的段，即第 18 到 20 小时之间的段。

```bash
curl -X 'POST' -H 'Content-Type:application/json' -d '{ "interval" : "2015-09-12T18:00:00.000Z/2015-09-12T20:00:00.000Z" }' http://localhost:8081/druid/coordinator/v1/datasources/deletion-tutorial/markUnused
```

请求完成后，Web 控制台的 Segments 视图中将不再显示第 18 和 19 小时的段。
![段 1](../en/assets/tutorial-deletion-01.png "Segments 1")

注意，第 18 和 19 小时的段仍然存在于深度存储中：

```bash
$ ls -l1 var/druid/segments/deletion-tutorial/
2015-09-12T00:00:00.000Z_2015-09-12T01:00:00.000Z
2015-09-12T01:00:00.000Z_2015-09-12T02:00:00.000Z
2015-09-12T02:00:00.000Z_2015-09-12T03:00:00.000Z
2015-09-12T03:00:00.000Z_2015-09-12T04:00:00.000Z
2015-09-12T04:00:00.000Z_2015-09-12T05:00:00.000Z
2015-09-12T05:00:00.000Z_2015-09-12T06:00:00.000Z
2015-09-12T06:00:00.000Z_2015-09-12T07:00:00.000Z
2015-09-12T07:00:00.000Z_2015-09-12T08:00:00.000Z
2015-09-12T08:00:00.000Z_2015-09-12T09:00:00.000Z
2015-09-12T09:00:00.000Z_2015-09-12T10:00:00.000Z
2015-09-12T10:00:00.000Z_2015-09-12T11:00:00.000Z
2015-09-12T11:00:00.000Z_2015-09-12T12:00:00.000Z
2015-09-12T12:00:00.000Z_2015-09-12T13:00:00.000Z
2015-09-12T13:00:00.000Z_2015-09-12T14:00:00.000Z
2015-09-12T14:00:00.000Z_2015-09-12T15:00:00.000Z
2015-09-12T15:00:00.000Z_2015-09-12T16:00:00.000Z
2015-09-12T16:00:00.000Z_2015-09-12T17:00:00.000Z
2015-09-12T17:00:00.000Z_2015-09-12T18:00:00.000Z
2015-09-12T18:00:00.000Z_2015-09-12T19:00:00.000Z
2015-09-12T19:00:00.000Z_2015-09-12T20:00:00.000Z
2015-09-12T20:00:00.000Z_2015-09-12T21:00:00.000Z
2015-09-12T21:00:00.000Z_2015-09-12T22:00:00.000Z
2015-09-12T22:00:00.000Z_2015-09-12T23:00:00.000Z
2015-09-12T23:00:00.000Z_2015-09-13T00:00:00.000Z
```

## 按段 ID 禁用段 {#disable-segments-by-segment-ids}

接下来按 segmentID 禁用一些段。这同样会将这些段标记为“未使用”，但不会将它们从深度存储中移除。你可以在 Web 控制台中查看某个段的完整 segmentID。

在[段视图](http://localhost:8888/unified-console.html#segments)中，点击任意一行段，打开段元数据对话框：

![段 2](../en/assets/tutorial-deletion-02.png "Segments 2")

元数据对话框中的 `identifier` 字段显示了完整的段 ID。例如，第 23 小时的段的 ID 为 `deletion-tutorial_2015-09-12T23:00:00.000Z_2015-09-13T00:00:00.000Z_2023-05-16T00:04:12.091Z`。

向 Coordinator 发送带有相应段 ID 的 POST 请求，禁用最后两个段，即第 22 和 23 小时的段。
下面的命令向 Coordinator 查询段 ID，并使用 `jq` 解析并提取最后两个段的 ID。
这些段 ID 会保存在名为 `unusedSegmentIds` 的环境变量中。
```bash
unusedSegmentIds=$(curl -X 'GET' -H 'Content-Type:application/json' http://localhost:8081/druid/coordinator/v1/datasources/deletion-tutorial/segments | jq '.[-2:]')
```

下面的请求会将这些段标记为未使用：
```bash
curl -X 'POST' -H 'Content-Type:application/json' -d "{\"segmentIds\": $unusedSegmentIds}" http://localhost:8081/druid/coordinator/v1/datasources/deletion-tutorial/markUnused
```

请求完成后，Web 控制台的 Segments 视图中将不再显示第 22 和 23 小时的段。

![段 3](../en/assets/tutorial-deletion-03.png "Segments 3")

注意，第 22 和 23 小时的段仍然存在于深度存储中：

```bash
$ ls -l1 var/druid/segments/deletion-tutorial/
2015-09-12T00:00:00.000Z_2015-09-12T01:00:00.000Z
2015-09-12T01:00:00.000Z_2015-09-12T02:00:00.000Z
2015-09-12T02:00:00.000Z_2015-09-12T03:00:00.000Z
2015-09-12T03:00:00.000Z_2015-09-12T04:00:00.000Z
2015-09-12T04:00:00.000Z_2015-09-12T05:00:00.000Z
2015-09-12T05:00:00.000Z_2015-09-12T06:00:00.000Z
2015-09-12T06:00:00.000Z_2015-09-12T07:00:00.000Z
2015-09-12T07:00:00.000Z_2015-09-12T08:00:00.000Z
2015-09-12T08:00:00.000Z_2015-09-12T09:00:00.000Z
2015-09-12T09:00:00.000Z_2015-09-12T10:00:00.000Z
2015-09-12T10:00:00.000Z_2015-09-12T11:00:00.000Z
2015-09-12T11:00:00.000Z_2015-09-12T12:00:00.000Z
2015-09-12T12:00:00.000Z_2015-09-12T13:00:00.000Z
2015-09-12T13:00:00.000Z_2015-09-12T14:00:00.000Z
2015-09-12T14:00:00.000Z_2015-09-12T15:00:00.000Z
2015-09-12T15:00:00.000Z_2015-09-12T16:00:00.000Z
2015-09-12T16:00:00.000Z_2015-09-12T17:00:00.000Z
2015-09-12T17:00:00.000Z_2015-09-12T18:00:00.000Z
2015-09-12T18:00:00.000Z_2015-09-12T19:00:00.000Z
2015-09-12T19:00:00.000Z_2015-09-12T20:00:00.000Z
2015-09-12T20:00:00.000Z_2015-09-12T21:00:00.000Z
2015-09-12T21:00:00.000Z_2015-09-12T22:00:00.000Z
2015-09-12T22:00:00.000Z_2015-09-12T23:00:00.000Z
2015-09-12T23:00:00.000Z_2015-09-13T00:00:00.000Z
```

## 运行 Kill 任务 {#run-a-kill-task}

既然已经禁用了一些段，我们就可以提交一个 Kill 任务，将这些已禁用的段从元数据和深度存储中删除。

`quickstart/tutorial/deletion-kill.json` 中提供了一个 Kill 任务规范。使用以下命令将该任务提交给 Overlord：

```bash
curl -X 'POST' -H 'Content-Type:application/json' -d @quickstart/tutorial/deletion-kill.json http://localhost:8081/druid/indexer/v1/task
```

任务完成后，可以看到 Druid 已将这些被禁用的段从深度存储中删除。


```bash
$ ls -l1 var/druid/segments/deletion-tutorial/
2015-09-12T00:00:00.000Z_2015-09-12T01:00:00.000Z
2015-09-12T01:00:00.000Z_2015-09-12T02:00:00.000Z
2015-09-12T02:00:00.000Z_2015-09-12T03:00:00.000Z
2015-09-12T03:00:00.000Z_2015-09-12T04:00:00.000Z
2015-09-12T04:00:00.000Z_2015-09-12T05:00:00.000Z
2015-09-12T05:00:00.000Z_2015-09-12T06:00:00.000Z
2015-09-12T06:00:00.000Z_2015-09-12T07:00:00.000Z
2015-09-12T07:00:00.000Z_2015-09-12T08:00:00.000Z
2015-09-12T08:00:00.000Z_2015-09-12T09:00:00.000Z
2015-09-12T09:00:00.000Z_2015-09-12T10:00:00.000Z
2015-09-12T10:00:00.000Z_2015-09-12T11:00:00.000Z
2015-09-12T11:00:00.000Z_2015-09-12T12:00:00.000Z
2015-09-12T12:00:00.000Z_2015-09-12T13:00:00.000Z
2015-09-12T13:00:00.000Z_2015-09-12T14:00:00.000Z
2015-09-12T14:00:00.000Z_2015-09-12T15:00:00.000Z
2015-09-12T15:00:00.000Z_2015-09-12T16:00:00.000Z
2015-09-12T16:00:00.000Z_2015-09-12T17:00:00.000Z
2015-09-12T17:00:00.000Z_2015-09-12T18:00:00.000Z
2015-09-12T20:00:00.000Z_2015-09-12T21:00:00.000Z
2015-09-12T21:00:00.000Z_2015-09-12T22:00:00.000Z
```
