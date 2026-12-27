---
title: "旧版元数据 API"
sidebar_label: "旧版元数据"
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

# 旧版元数据 API

本文档介绍从 Apache&circledR; Druid 获取数据源元数据的旧版 API 端点。如需获取数据源元数据，请改用 [SQL 元数据表](../querying/sql-metadata-tables.md)。

## 段加载 {#segment-loading}

`GET /druid/coordinator/v1/loadstatus`

返回集群中实际已加载的段占应加载段的百分比。

`GET /druid/coordinator/v1/loadstatus?simple`

返回在集群中应加载的段全部可供查询之前，仍需加载的段数量。不包括段副本计数。

`GET /druid/coordinator/v1/loadstatus?full`

返回在集群中应加载的段全部可用之前，每个 tier 中仍需加载的段数量。包括段副本计数。

`GET /druid/coordinator/v1/loadstatus?full&computeUsingClusterView`

返回在集群中加载的所有段全部可用之前，每个 tier 中尚未加载的段数量。
结果包括段副本计数。在计算剩余待加载段数时，还会考虑可加载该段的服务类型的可用节点数量。
满足以下任一条件时，段被视为已完全加载：
- Druid 已将该段复制到对应加载规则中配置的副本数。
- 段在每个配置了复制的 tier 中的副本数，等于该 tier 中当前允许加载该段的服务类型的可用节点数。

`GET /druid/coordinator/v1/loadstatus?full&queryableSegmentsOnly`

返回的结果与 `loadstatus?full` 相同，但会跳过以下段：
- 当前由实时任务提供服务、正在等待交接的段。
- 覆盖了其他已使用的段、但尚不可供查询的段。例如，在对某个时间间隔执行压缩后，在所有压缩后的段加载完成之前，查询仍会使用该时间间隔内的原始段。

其他所有段均按常规计算，包括批量摄取产生的新段以及丢失副本的段。

`GET /druid/coordinator/v1/loadqueue`

返回每个 Historical 进程需要加载和删除的段的 ID。

`GET /druid/coordinator/v1/loadqueue?simple`

返回每个 Historical 进程需要加载和删除的段数量，以及需要加载和删除的段总大小（字节）。

`GET /druid/coordinator/v1/loadqueue?full`

返回每个 Historical 进程需要加载和删除的段的序列化 JSON。

## 按数据源查看段加载 {#segment-loading-by-datasource}

请注意，所有 _interval_ 查询参数都是 ISO 8601 字符串，例如 2016-06-27/2016-06-28。
另外请注意，这些 API 仅保证调用时段是可用的。之后，由于 Historical 进程故障或其他原因，段仍可能变得不可用。

`GET /druid/coordinator/v1/datasources/{dataSourceName}/loadstatus?forceMetadataRefresh={boolean}&interval={myInterval}`

返回在给定时间间隔（如果未指定 interval，则为最近 2 周）内，给定数据源在集群中实际已加载的段占应加载段的百分比。必须设置 `forceMetadataRefresh`。
* 将 `forceMetadataRefresh` 设置为 true 会强制 Coordinator 从元数据存储拉取最新的段元数据。
（注意：`forceMetadataRefresh=true` 会刷新 Coordinator 中所有数据源的元数据缓存。这对元数据存储的负载可能较大，但为了确保核实所有最新段的加载状态，有时是必要的。）
* 将 `forceMetadataRefresh` 设置为 false 则会使用 Coordinator 上次强制刷新或定期刷新时缓存的元数据。
如果对于给定的输入未找到已使用的段，此 API 返回 `204 No Content`。

`GET /druid/coordinator/v1/datasources/{dataSourceName}/loadstatus?simple&forceMetadataRefresh={boolean}&interval={myInterval}`

返回在给定时间间隔（如果未指定 interval，则为最近 2 周）内，给定数据源中应加载的段全部可供使用之前，仍需加载的段数量。不包括段副本计数。必须设置 `forceMetadataRefresh`。
* 将 `forceMetadataRefresh` 设置为 true 会强制 Coordinator 从元数据存储拉取最新的段元数据。
（注意：`forceMetadataRefresh=true` 会刷新 Coordinator 中所有数据源的元数据缓存。这对元数据存储的负载可能较大，但为了确保核实所有最新段的加载状态，有时是必要的。）
* 将 `forceMetadataRefresh` 设置为 false 则会使用 Coordinator 上次强制刷新或定期刷新时缓存的元数据。
如果对于给定的输入未找到已使用的段，此 API 返回 `204 No Content`。

`GET /druid/coordinator/v1/datasources/{dataSourceName}/loadstatus?full&forceMetadataRefresh={boolean}&interval={myInterval}`

返回在给定时间间隔（如果未指定 interval，则为最近 2 周）内，给定数据源中应加载的段全部可用之前，每个 tier 中仍需加载的段数量。包括段副本计数。必须设置 `forceMetadataRefresh`。
* 将 `forceMetadataRefresh` 设置为 true 会强制 Coordinator 从元数据存储拉取最新的段元数据。
（注意：`forceMetadataRefresh=true` 会刷新 Coordinator 中所有数据源的元数据缓存。这对元数据存储的负载可能较大，但为了确保核实所有最新段的加载状态，有时是必要的。）
* 将 `forceMetadataRefresh` 设置为 false 则会使用 Coordinator 上次强制刷新或定期刷新时缓存的元数据。
  
你可以传入可选的查询参数 `computeUsingClusterView`，在计算剩余待加载段数时考虑集群中可用的服务。详见 [Coordinator 段加载](#segment-loading)。
如果对于给定的输入未找到已使用的段，此 API 返回 `204 No Content`。

## 元数据存储信息 {#metadata-store-information}

:::info
 注意：其中大部分信息也可以通过更简单易用的 Druid SQL [`sys.segments`](../querying/sql-metadata-tables.md#segments-table) 表获取。
:::

`GET /druid/coordinator/v1/metadata/segments`

返回集群中已启用的每个数据源的所有段列表。

`GET /druid/coordinator/v1/metadata/segments?datasources={dataSourceName1}&datasources={dataSourceName2}`

返回集群中已启用的一个或多个指定数据源的所有段列表。

`GET /druid/coordinator/v1/metadata/segments?includeOvershadowedStatus`

返回每个数据源的所有段列表，包含完整的段元数据以及额外字段 `overshadowed`。

`GET /druid/coordinator/v1/metadata/segments?includeOvershadowedStatus&includeRealtimeSegments`

返回每个数据源已发布和实时段的列表，包含完整的段元数据以及额外字段 `overshadowed`、`realtime`、`published` 和 `numRows`。仅当 Coordinator 上设置了 `druid.centralizedDatasourceSchema.enabled` 时才会返回实时段。此时，列表还会包括已不再使用、但仍由 Historical 提供服务的段。对于这些段以及实时段，`published` 为 false。

`GET /druid/coordinator/v1/metadata/segments?includeOvershadowedStatus&datasources={dataSourceName1}&datasources={dataSourceName2}`

返回一个或多个指定数据源的所有段列表，包含完整的段元数据以及额外字段 `overshadowed`。

`GET /druid/coordinator/v1/metadata/segments?includeOvershadowedStatus&includeRealtimeSegments&datasources={dataSourceName1}&datasources={dataSourceName2}`

返回指定数据源已发布和实时段的列表，包含完整的段元数据以及额外字段 `overshadowed`、`realtime`、`published` 和 `numRows`。仅当 Coordinator 上设置了 `druid.centralizedDatasourceSchema.enabled` 时才会返回实时段。此时，列表还会包括已不再使用、但仍由 Historical 提供服务的段。对于这些段以及实时段，`published` 为 false。

`GET /druid/coordinator/v1/metadata/datasources`

返回集群中至少有一个已使用段的数据源名称列表，数据来自元数据数据库。用户应调用此 API 来获取系统最终所处的状态。

`GET /druid/coordinator/v1/metadata/datasources?includeUnused`

返回数据源名称列表，无论集群中这些数据源是否存在已使用的段。

`GET /druid/coordinator/v1/metadata/datasources?includeDisabled`

返回数据源名称列表，无论数据源是否已禁用。

`GET /druid/coordinator/v1/metadata/datasources?full`

返回集群中至少有一个已使用段的所有数据源列表，并返回元数据存储中保存的这些数据源的全部元数据。

`GET /druid/coordinator/v1/metadata/datasources/{dataSourceName}`

返回元数据存储中保存的数据源的完整元数据。

`GET /druid/coordinator/v1/metadata/datasources/{dataSourceName}/segments`

返回元数据存储中保存的数据源的所有段列表。

`GET /druid/coordinator/v1/metadata/datasources/{dataSourceName}/segments?full`

返回元数据存储中保存的数据源的所有段列表，包含完整的段元数据。

`GET /druid/coordinator/v1/metadata/datasources/{dataSourceName}/segments/{segmentId}`

如果指定段已被使用，则返回元数据存储中保存的该段的完整段元数据。如果段未被使用或不存在，则返回 404 响应。

`GET /druid/coordinator/v1/metadata/datasources/{dataSourceName}/segments/{segmentId}?includeUnused=true`

返回元数据存储中保存的指定段的完整段元数据。如果段不存在，则返回 404 响应。

`GET /druid/coordinator/v1/metadata/datasources/{dataSourceName}/segments`

返回元数据存储中保存的数据源中，与任一给定时间间隔有重叠的所有段列表。请求体为 ISO 8601 时间间隔字符串数组，格式为 `[interval1, interval2,...]`，例如 `["2012-01-01T00:00:00.000/2012-01-03T00:00:00.000", "2012-01-05T00:00:00.000/2012-01-07T00:00:00.000"]`。

`GET /druid/coordinator/v1/metadata/datasources/{dataSourceName}/segments?full`

返回元数据存储中保存的数据源中，与任一给定时间间隔有重叠的所有段列表，包含完整的段元数据。请求体为 ISO 8601 时间间隔字符串数组，格式为 `[interval1, interval2,...]`，例如 `["2012-01-01T00:00:00.000/2012-01-03T00:00:00.000", "2012-01-05T00:00:00.000/2012-01-07T00:00:00.000"]`。

`POST /druid/coordinator/v1/metadata/dataSourceInformation`

返回指定数据源的信息，包括数据源 schema。

`POST /druid/coordinator/v1/metadata/bootstrapSegments`

返回所有数据源的引导段（bootstrap segments）信息。如果配置了广播规则，返回结果包括所有广播段。

<a name="coordinator-datasources"></a>

## 数据源 {#datasources}

请注意，所有 _interval_ URL 参数都是 ISO 8601 字符串，并以 `_` 而不是 `/` 作为分隔符，例如 `2016-06-27_2016-06-28`。

`GET /druid/coordinator/v1/datasources`

返回 Coordinator 所见的集群中数据源名称列表。此视图每隔 [`druid.coordinator.period`](../configuration/index.md#coordinator-operation) 更新一次。

`GET /druid/coordinator/v1/datasources?simple`

返回 JSON 对象列表，每个对象包含集群中数据源的名称和属性。属性包括段数量、段总字节大小、复制后的段总字节大小、minTime 和 maxTime。

`GET /druid/coordinator/v1/datasources?full`

返回集群中数据源名称列表，并包含这些数据源的全部元数据。

`GET /druid/coordinator/v1/datasources/{dataSourceName}`

返回包含数据源名称和属性的 JSON 对象。属性包括段数量、段总字节大小、复制后的段总字节大小、minTime 和 maxTime。

`GET /druid/coordinator/v1/datasources/{dataSourceName}?full`

返回数据源的完整元数据。

`GET /druid/coordinator/v1/datasources/{dataSourceName}/intervals`

返回一组段时间间隔。

`GET /druid/coordinator/v1/datasources/{dataSourceName}/intervals?simple`

返回一个映射，键为时间间隔，值为包含该时间间隔内段的总字节大小和段数量的 JSON 对象。

`GET /druid/coordinator/v1/datasources/{dataSourceName}/intervals?full`

返回一个映射，键为时间间隔，值为段元数据到服务器名称集合的映射，表示包含该时间间隔内段的服务器。

`GET /druid/coordinator/v1/datasources/{dataSourceName}/intervals/{interval}`

返回一个时间间隔内的段 ID 集合。

`GET /druid/coordinator/v1/datasources/{dataSourceName}/intervals/{interval}?simple`

返回一个映射，键为指定时间间隔内包含的段时间间隔，值为包含该时间间隔内段的总字节大小和段数量的 JSON 对象。

`GET /druid/coordinator/v1/datasources/{dataSourceName}/intervals/{interval}?full`

返回一个映射，键为指定时间间隔内包含的段时间间隔，值为段元数据到服务器名称集合的映射，表示包含该时间间隔内段的服务器。

`GET /druid/coordinator/v1/datasources/{dataSourceName}/intervals/{interval}/serverview`

返回一个映射，键为指定时间间隔内包含的段时间间隔，值为包含该时间间隔内段的服务器信息。

`GET /druid/coordinator/v1/datasources/{dataSourceName}/segments`

返回集群中数据源的所有段列表。

`GET /druid/coordinator/v1/datasources/{dataSourceName}/segments?full`

返回集群中数据源的所有段列表，包含完整的段元数据。

`GET /druid/coordinator/v1/datasources/{dataSourceName}/segments/{segmentId}`

返回集群中指定段的完整段元数据。

`GET /druid/coordinator/v1/datasources/{dataSourceName}/tiers`

返回数据源所在的 tier。

## 时间间隔 {#intervals}

请注意，所有 _interval_ URL 参数都是 ISO 8601 字符串，并以 `_` 而不是 `/` 作为分隔符，例如 `2016-06-27_2016-06-28`。

`GET /druid/coordinator/v1/intervals`

返回所有数据源的所有时间间隔，以及总大小和数量。

`GET /druid/coordinator/v1/intervals/{interval}`

返回与给定 ISO 时间间隔相交的所有时间间隔的汇总总大小和数量。

`GET /druid/coordinator/v1/intervals/{interval}?simple`

返回给定 ISO 时间间隔内每个时间间隔的总大小和数量。

`GET /druid/coordinator/v1/intervals/{interval}?full`

返回给定 ISO 时间间隔内每个时间间隔中，每个数据源的总大小和数量。

## 服务器信息 {#server-information}

`GET /druid/coordinator/v1/servers`

返回服务器 URL 列表，格式为 `{hostname}:{port}`。请注意，以不同类型运行的进程会以不同端口多次出现。

`GET /druid/coordinator/v1/servers?simple`
 
返回服务器数据对象列表，每个对象包含以下键：
* `host`：主机 URL，包含 `{hostname}:{port}`
* `type`：进程类型（`indexer-executor`、`historical`）
* `currSize`：当前已使用的存储大小
* `maxSize`：最大存储大小
* `priority`
* `tier`


## 查询服务器 {#query-server}

本节介绍建议的[三服务器配置](../design/architecture.md#druid-servers)中，驻留在查询服务器（Broker）上的服务的 API 端点。

### Broker {#broker}

#### 数据源信息 {#datasource-information}

请注意，所有 _interval_ URL 参数都是 ISO 8601 字符串，并以 `_` 而不是 `/` 作为分隔符，
例如 `2016-06-27_2016-06-28`。

:::info
 注意：其中大部分信息也可以通过更简单易用的 Druid SQL [`INFORMATION_SCHEMA.TABLES`](../querying/sql-metadata-tables.md#tables-table)、[`INFORMATION_SCHEMA.COLUMNS`](../querying/sql-metadata-tables.md#columns-table) 和 [`sys.segments`](../querying/sql-metadata-tables.md#segments-table) 表获取。
:::

`GET /druid/v2/datasources`

返回可查询数据源的列表。

`GET /druid/v2/datasources/{dataSourceName}`

返回数据源的维度和指标。你也可以传入请求参数 "full"，以获取已提供服务的时间间隔列表，以及这些时间间隔内提供服务的维度和指标。你还可以显式传入请求参数 "interval"，以指定某个时间间隔。

如果未指定时间间隔，将使用一个默认时间间隔，该间隔覆盖当前时间之前的一段可配置时长。该时间间隔的默认时长以 ISO 8601 持续时间格式通过 `druid.query.segmentMetadata.defaultHistory` 指定。

`GET /druid/v2/datasources/{dataSourceName}/dimensions`

:::info
 此 API 已弃用，将在未来版本中移除。请改用 [SegmentMetadataQuery](../querying/segmentmetadataquery.md)，它提供更全面的信息，并支持所有数据源类型，包括流式数据源。如果你使用 SQL，还建议使用 [INFORMATION_SCHEMA 表](../querying/sql-metadata-tables.md)。
:::

返回数据源的维度。

`GET /druid/v2/datasources/{dataSourceName}/metrics`

:::info
 此 API 已弃用，将在未来版本中移除。请改用 [SegmentMetadataQuery](../querying/segmentmetadataquery.md)，它提供更全面的信息，并支持所有数据源类型，包括流式数据源。如果你使用 SQL，还建议使用 [INFORMATION_SCHEMA 表](../querying/sql-metadata-tables.md)。
:::

返回数据源的指标。

`GET /druid/v2/datasources/{dataSourceName}/candidates?intervals={comma-separated-intervals}&numCandidates={numCandidates}`

返回给定数据源和时间间隔的段信息列表，包括服务器位置。如果未指定 "numCandidates"，将为每个时间间隔返回所有服务器。
