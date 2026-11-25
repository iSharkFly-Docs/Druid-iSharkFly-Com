---
title: "Web 控制台"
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

# Web 控制台

Druid 自带一个 Web 控制台，可用于加载数据、管理数据源和任务，以及查看服务器状态和段信息。
你还可以在控制台中运行 SQL 查询和 Druid 原生查询。

要使用 Web 控制台，需要启用以下集群设置。注意，这些设置默认都是启用的。
- 启用 Router 的[管理代理](../design/router.md#enable-the-management-proxy)。
- 为集群中的 Broker 进程启用 [Druid SQL](../configuration/index.md#sql)。

Web 控制台由 [Router](../design/router.md) 服务托管。
可以通过以下地址访问 Web 控制台：
```
http://<ROUTER_IP>:<ROUTER_PORT>
```

:::info
 **安全说明：** 如果没有配置 [Druid 用户权限](../operations/security-overview.md)，那么任何 API 或 Web 控制台的用户，
对本地文件和网络服务的访问级别实际上都与运行 Druid 的用户相同。最佳实践是避免以 root 用户运行 Druid，
并使用 Druid 权限或网络防火墙来限制哪些用户可以访问潜在的敏感资源。
:::

本文介绍 Web 控制台的主要特性和功能。

## Home {#home}

**Home**（首页）视图提供集群的整体概览。
每张卡片都可以点击，并链接到相应的视图。

**Home** 视图显示以下卡片：

* **Status**（状态）：点击这张卡片可以查看 Druid 版本以及集群上已加载的扩展。
* [Datasources](#datasources)
* [Segments](#segments)
* [Supervisors](#supervisors)
* [Tasks](#tasks)
* [Services](#services)
* [Lookups](#lookups)

你可以通过 **Home** 视图的顶部导航访问[数据加载器](#data-loader)和 [Lookups 视图](#lookups)。

![Web 控制台首页视图](../en/assets/web-console-01-home-view.png "home view")

## Query {#query}

基于 SQL 的摄取和多阶段查询任务引擎使用 **Query**（查询）视图，它提供了一个用于编辑和使用 SQL 查询的界面。

下面的截图展示了一个已填充内容的增强版 **Query** 视图，以及各个部分的说明：

![带标注的多阶段 Query 视图](../en/assets/multi-stage-query/ui-annotated.png)

1. 支持多阶段查询和标签页的 **Query** 视图用于发出查询和查看结果。
其他所有视图与非增强版相同。你仍然可以在 URL 中导航到 `#query` 来访问原来的 **Query** 视图。
如果能看到标签页（3），就说明你看到的是更新后的 **Query** 视图。
2. **druid** 面板显示可用的 schema、数据源和列。
3. 查询标签页让你可以同时管理和运行多个查询。
点击加号图标可以打开一个新标签页。
要操作现有的标签页，点击标签页名称即可。
4. 标签栏包含一些实用工具，其中包括 **Connect external data**（连接外部数据）按钮，它会对外部数据进行采样，并生成一个带有相应 `EXTERN` 定义的初始查询，你可以再根据需要编辑该查询。
5. **Recent query tasks**（最近的查询任务）面板可以查看集群中所有用户当前正在运行和之前运行过的查询。
它等同于 **Ingestion** 视图中 **Task** 视图加上过滤条件 `type='query_controller'`。
6. 点击每个查询条目，可以在新标签页中附加到该查询。
7. 你可以下载一个包含该查询所有相关细节的归档文件，用于分享。
8. **Run**（运行）按钮用于运行查询。
9. 输入 INSERT/REPLACE 查询时会出现 **Preview**（预览）按钮。它会去掉 INSERT/REPLACE 子句并额外加上 LIMIT，以内联方式运行查询，让你预览点击 **Run** 后将要摄取的数据。
添加 LIMIT 能让查询运行得更快，但返回的结果是不完整的。
10. 引擎选择器让你选择把查询发送到哪个引擎（API 端点）。默认情况下，它会根据对查询的分析自动选择要使用的端点，但你也可以显式选择某个特定引擎。你还可以在这个菜单中配置特定于引擎的上下文参数。
11. 选择 **SQL MSQ-task** 引擎时会出现 **Max tasks**（最大任务数）选择器，用于配置并行度。
12. 更多菜单（**...**）包含以下实用工具：
- **Explain SQL query**（解释 SQL 查询）显示 SQL 查询经 `EXPLAIN PLAN FOR` 返回的逻辑计划。
- **Query history**（查询历史）显示之前执行过的查询。
- **Convert ingestion spec to SQL**（将摄取规范转换为 SQL）可以把原生批量摄取规范转换为等价的 SQL 查询。
- **Attach tab from task ID**（通过任务 ID 附加标签页）可以根据在该集群上执行过的查询的任务 ID 创建一个新标签页。
- **Open query detail archive**（打开查询详情归档）可以打开在任意集群上通过（7）生成的详情归档。
13. 查询计时器显示查询已经运行了多长时间。
14. **(cancel)**（取消）链接用于取消当前正在运行的查询。
15. 主进度条显示查询的整体进度。
进度根据实时报告（16）中的各种计数器计算得出。
16. **Current stage**（当前阶段）进度条显示当前正在运行的查询阶段的进度。
如果有多个阶段同时执行，它会保守地显示最早开始执行的那个阶段的信息。
17. 实时查询报告显示所有阶段（过去、当前和未来）的详细信息。查询运行期间会显示实时报告，你也可以把报告隐藏起来。
查询结束后，你可以点击查询时间指示器，或者在 **Recent query tasks** 面板（6）中访问这些报告。
18. 点击实时查询报告中每个阶段的三角形可以展开该阶段，查看按 worker 和按分区的统计信息。


## Data loader {#data-loader}

你可以使用数据加载器（data loader），通过分步向导来构建摄取规范。

![数据加载器磁贴](../en/assets/web-console-02-data-loader-1.png)

选择数据所在的位置后，按照一系列步骤操作，每一步都会显示数据在摄取过程中的增量预览。
在每一步填写完所需信息后，点击 **Next**（下一步）即可进入下一步。
你也可以通过顶部导航在各个步骤之间自由切换。

通过顶部导航切换步骤不会修改底层的规范，而点击 **Next** 则会尝试用合适的默认值填充后续步骤。

![数据加载器摄取界面](../en/assets/web-console-03-data-loader-2.png)

## Datasources {#datasources}

**Datasources**（数据源）视图显示集群上当前加载的所有数据源，以及它们的大小和可用性。
在 **Datasources** 视图中，你可以编辑保留规则、配置自动压缩，以及删除数据源中的数据。

数据源会被分区为一个或多个按时间块组织的段。
要显示段的时间线，请打开 **Show segment timeline**（显示段时间线）选项。

与所有由 Druid SQL 查询驱动的视图一样，你可以在省略号菜单中点击 **View SQL query for table**（查看表的 SQL 查询），直接运行底层的 SQL 查询。

![Datasources](../en/assets/web-console-04-datasources.png)

你可以查看和编辑保留规则，以决定数据源的整体可用性。

![保留规则](../en/assets/web-console-05-retention.png)

## Segments {#segments}

**Segments**（段）视图显示集群中所有的[段](../design/segments.md)。
每个段都有一个详情视图，提供更多信息。
为了便于过滤和排序，段 ID 还被拆分成了 Datasource、Start、End、Version 和 Partition 这几列。

![Segments](../en/assets/web-console-06-segments.png)

## Supervisors {#supervisors}

在这个视图中，你可以查看现有 supervisor 的状态，也可以暂停、恢复和重置它们。
supervisor 负责监督索引任务的状态，以协调交接、处理故障，并确保满足可扩展性和副本要求。要手动提交 supervisor 规范，请点击省略号图标并选择 **Submit JSON supervisor**（提交 JSON supervisor）。

![Supervisors](../en/assets/web-console-07-supervisors.png)

点击任一 supervisor 的放大镜图标，可以查看其进度的详细报告。

![Supervisor 状态](../en/assets/web-console-08-supervisor-status.png)

## Tasks {#tasks}

任务表可以查看当前正在运行和最近完成的任务。
为了更方便地浏览任务，你可以按 **Type**（类型）、**Datasource**（数据源）或 **Status**（状态）对任务进行分组。
要手动提交任务，请点击省略号图标并选择 **Submit JSON task**（提交 JSON 任务）。

![Tasks](../en/assets/web-console-0.7-tasks.png)

点击任一任务的放大镜图标，可以查看该任务的更多详情。

![任务状态](../en/assets/web-console-09-task-status.png)

## Services {#services}

**Services**（服务）视图可以查看组成集群的各个节点的当前状态。
你可以按 **Type**（类型）或 **Tier** 对节点分组，以获得有意义的汇总统计信息。

![Services](../en/assets/web-console-10-servers.png)


## Lookups {#lookups}

可以通过首页视图中的 **Lookups** 卡片，或者点击顶部导航中的省略号图标来访问 **Lookups** 视图。
你可以在这里创建和编辑查询时 [lookup](../querying/lookups.md)。

![Lookups](../en/assets/web-console-13-lookups.png)
