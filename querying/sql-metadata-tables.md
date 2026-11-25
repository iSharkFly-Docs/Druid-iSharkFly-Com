---
title: "SQL 元数据表"
sidebar_label: "SQL 元数据表"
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

# SQL 元数据表

:::info
 Apache&circledR; Druid 支持两种查询语言：Druid SQL 和[原生查询](querying.md)。
 本文介绍的是 SQL 语言。
:::


Druid Broker 会根据集群中已加载的段推断每个数据源的表和列元数据，并据此
规划 [SQL 查询](./sql.md)。这些元数据会在 Broker 启动时缓存，并在后台通过
[SegmentMetadata 查询](segmentmetadataquery.md)定期更新。后台元数据刷新由
段进入和退出集群触发，也可以通过配置进行限流。

Druid 通过特殊的系统表公开系统信息。可用的 schema 有两个：Information Schema 和 Sys Schema。
Information Schema 提供表和列类型的详细信息；"sys" schema 提供 Druid 内部信息，例如段、任务、服务器等。

## INFORMATION SCHEMA {#information-schema}

可以通过 JDBC 使用 `connection.getMetaData()` 访问表和列元数据，也可以通过下文介绍的
INFORMATION_SCHEMA 表进行访问。例如，要获取 Druid
数据源 "foo" 的元数据，可以使用以下查询：

```sql
SELECT *
FROM INFORMATION_SCHEMA.COLUMNS
WHERE "TABLE_SCHEMA" = 'druid' AND "TABLE_NAME" = 'foo'
```

:::info
 注意：INFORMATION_SCHEMA 表目前不支持 `TIME_PARSE` 和
 `APPROX_QUANTILE_DS` 等 Druid 特有的函数，只能使用标准 SQL 函数。
:::

### SCHEMATA 表 {#schemata-table}
`INFORMATION_SCHEMA.SCHEMATA` 提供所有已知 schema 的列表，包括：用于标准 [Druid 表数据源](datasource.md#table)的 `druid`、用于 [lookup](datasource.md#lookup) 的 `lookup`、用于虚拟[系统元数据表](#system-schema)的 `sys`，以及用于这些虚拟表本身的 `INFORMATION_SCHEMA`。不同 schema 中允许存在同名的表，因此可以在 SQL 语句中带上 schema 以示区分，例如 `lookup.table` 与 `druid.table`。

|列|类型|说明|
|------|----|-----|
|CATALOG_NAME|VARCHAR|始终为 `druid`|
|SCHEMA_NAME|VARCHAR|`druid`、`lookup`、`sys` 或 `INFORMATION_SCHEMA`|
|SCHEMA_OWNER|VARCHAR|未使用|
|DEFAULT_CHARACTER_SET_CATALOG|VARCHAR|未使用|
|DEFAULT_CHARACTER_SET_SCHEMA|VARCHAR|未使用|
|DEFAULT_CHARACTER_SET_NAME|VARCHAR|未使用|
|SQL_PATH|VARCHAR|未使用|

### TABLES 表 {#tables-table}
`INFORMATION_SCHEMA.TABLES` 提供所有已知表和 schema 的列表。

|列|类型|说明|
|------|----|-----|
|TABLE_CATALOG|VARCHAR|始终为 `druid`|
|TABLE_SCHEMA|VARCHAR|表所属的 schema，详见 [SCHEMATA 表](#schemata-table)|
|TABLE_NAME|VARCHAR|表名。对于 `druid` schema，即为 `dataSource`。|
|TABLE_TYPE|VARCHAR|"TABLE" 或 "SYSTEM_TABLE"|
|IS_JOINABLE|VARCHAR|如果表位于 `JOIN` 语句的右侧时无需执行子查询即可直接连接，则该值为 `YES`，否则为 `NO`。lookup 始终可连接，因为它们会全局分发到所有 Druid 查询处理节点上；而 Druid 数据源则不然，会使用效率较低的子查询连接。|
|IS_BROADCAST|VARCHAR|如果表是“广播”表并分发到所有 Druid 查询处理节点上（例如 lookup，以及配置了 'broadcast' 加载规则的 Druid 数据源），则该值为 `YES`，否则为 `NO`。|

### COLUMNS 表 {#columns-table}
`INFORMATION_SCHEMA.COLUMNS` 提供所有表和 schema 中全部已知列的列表。

|列|类型|说明|
|------|----|-----|
|TABLE_CATALOG|VARCHAR|始终为 `druid`|
|TABLE_SCHEMA|VARCHAR|该表列所属的 schema，详见 [SCHEMATA 表](#schemata-table)|
|TABLE_NAME|VARCHAR|该列所属的表，详见 [TABLES 表](#tables-table)|
|COLUMN_NAME|VARCHAR|列名|
|ORDINAL_POSITION|BIGINT|该列在表中的存储顺序|
|COLUMN_DEFAULT|VARCHAR|未使用|
|IS_NULLABLE|VARCHAR||
|DATA_TYPE|VARCHAR||
|CHARACTER_MAXIMUM_LENGTH|BIGINT|未使用|
|CHARACTER_OCTET_LENGTH|BIGINT|未使用|
|NUMERIC_PRECISION|BIGINT||
|NUMERIC_PRECISION_RADIX|BIGINT||
|NUMERIC_SCALE|BIGINT||
|DATETIME_PRECISION|BIGINT||
|CHARACTER_SET_NAME|VARCHAR||
|COLLATION_NAME|VARCHAR||
|JDBC_TYPE|BIGINT|来自 java.sql.Types 的类型代码（Druid 扩展）|

例如，以下查询返回 `foo` 表中各列的[数据类型](sql-data-types.md)信息：

```sql
SELECT "ORDINAL_POSITION", "COLUMN_NAME", "IS_NULLABLE", "DATA_TYPE", "JDBC_TYPE"
FROM INFORMATION_SCHEMA.COLUMNS
WHERE "TABLE_NAME" = 'foo'
```
### ROUTINES 表 {#routines-table}
`INFORMATION_SCHEMA.ROUTINES` 提供所有已知函数的列表。

|列|类型| 说明|
|------|----|------|
|ROUTINE_CATALOG|VARCHAR| 包含该例程的 catalog，始终为 `druid`|
|ROUTINE_SCHEMA|VARCHAR| 包含该例程的 schema，始终为 `INFORMATION_SCHEMA`|
|ROUTINE_NAME|VARCHAR| 例程名称|
|ROUTINE_TYPE|VARCHAR| 例程类型，始终为 `FUNCTION`|
|IS_AGGREGATOR|VARCHAR| 如果例程是聚合函数，则该值为 `YES`，否则为 `NO`|
|SIGNATURES|VARCHAR| 一个或多个例程签名|

例如，以下查询返回所有聚合函数的信息：

```sql
SELECT "ROUTINE_CATALOG", "ROUTINE_SCHEMA", "ROUTINE_NAME", "ROUTINE_TYPE", "IS_AGGREGATOR", "SIGNATURES"
FROM "INFORMATION_SCHEMA"."ROUTINES"
WHERE "IS_AGGREGATOR" = 'YES'
```


## SYSTEM SCHEMA {#system-schema}

"sys" schema 用于查看 Druid 的段、服务器和任务信息。

:::info
 注意："sys" 表目前不支持 `TIME_PARSE` 和
 `APPROX_QUANTILE_DS` 等 Druid 特有的函数，只能使用标准 SQL 函数。
:::

### SEGMENTS 表 {#segments-table}

segments 表提供所有 Druid 段的详细信息，无论这些段是否已发布。

|列|类型|说明|
|------|-----|-----|
|segment_id|VARCHAR|段的唯一标识符|
|datasource|VARCHAR|数据源名称|
|start|VARCHAR|时间间隔的开始时间（ISO 8601 格式）|
|end|VARCHAR|时间间隔的结束时间（ISO 8601 格式）|
|size|BIGINT|段的大小，单位为字节|
|version|VARCHAR|版本字符串（通常是一个 ISO8601 时间戳，对应该段集合最初开始创建的时间）。版本越高，表示段创建得越晚。版本比较基于字符串比较。|
|partition_num|BIGINT|分区号（一个整数，在 数据源 + 时间间隔 + 版本 范围内唯一，不一定连续）|
|num_replicas|BIGINT|该段当前正在提供服务的副本数|
|num_rows|BIGINT|该段的行数；如果行数未知则为 0。<br /><br />该行数由 Broker 在后台收集。如果 Broker 尚未收集该段的行数，则为 0。对于从流中摄取的段，由于 Broker 上缓存的 `num_rows` 可能已过时，报告的行数可能落后于 `count(*)` 查询的结果。在该段停止写入新行后不久，这一差异就会消除。|
|is_active|BIGINT|对于代表数据源最新状态的段，该值为真。<br /><br />等价于 `(is_published = 1 AND is_overshadowed = 0) OR is_realtime = 1`。在稳定状态下，即没有进行任何摄取或数据管理操作时，`is_active` 与 `is_available` 等价。但如果最近执行过摄取或数据管理操作，二者可能会有所不同。在这种情况下，Druid 会相应地加载和卸载段，使实际可用性与 `is_active` 给出的预期状态保持一致。|
|is_published|BIGINT|以 long 类型表示的布尔值，1 = true，0 = false。如果该段已发布到元数据存储并标记为已使用，则为 1。更多详情请参阅[段生命周期文档](../design/storage.md#segment-lifecycle)。|
|is_available|BIGINT|以 long 类型表示的布尔值，1 = true，0 = false。如果该段当前正由任意数据服务进程（例如 Historical 或实时摄取任务）提供服务，则为 1。更多详情请参阅[段生命周期文档](../design/storage.md#segment-lifecycle)。|
|is_realtime|BIGINT|以 long 类型表示的布尔值，1 = true，0 = false。如果该段*仅*由实时任务提供服务，则为 1；如果有任何 Historical 进程正在为该段提供服务，则为 0。|
|is_overshadowed|BIGINT|以 long 类型表示的布尔值，1 = true，0 = false。如果该段已发布，且被其他已发布的段*完全*覆盖（overshadow），则为 1。目前，对于未发布的段，`is_overshadowed` 始终为 0，不过将来可能会有所变化。可以通过过滤 `is_published = 1 AND is_overshadowed = 0` 来筛选“应当发布”的段。如果段最近被替换但尚未取消发布，它可能会短暂地同时处于已发布和被覆盖状态。更多详情请参阅[段生命周期文档](../design/storage.md#segment-lifecycle)。|
|shard_spec|VARCHAR|段 `ShardSpec` 的 JSON 序列化形式|
|dimensions|VARCHAR|段维度的 JSON 序列化形式|
|metrics|VARCHAR|段指标的 JSON 序列化形式|
|last_compaction_state|VARCHAR|压缩任务配置（即创建该段的压缩任务）的 JSON 序列化形式。如果该段不是由压缩任务创建的，则可能为 null。|
|replication_factor|BIGINT|根据当前适用于该段的加载规则，该段需要在所有 Historical tier 中加载的副本总数。如果该值为 0，则该段不会分配给任何 Historical，也不会被加载。如果尚未对该段的加载规则进行评估，则该值为 -1。|

例如，要获取数据源 "wikipedia" 当前所有活跃的段，可以使用以下查询：

```sql
SELECT * FROM sys.segments
WHERE datasource = 'wikipedia'
AND is_active = 1
```

另一个示例，按数据源获取段的 total_size、avg_size、avg_num_rows 和 num_segments：

```sql
SELECT
    datasource,
    SUM("size") AS total_size,
    CASE WHEN SUM("size") = 0 THEN 0 ELSE SUM("size") / (COUNT(*) FILTER(WHERE "size" > 0)) END AS avg_size,
    CASE WHEN SUM(num_rows) = 0 THEN 0 ELSE SUM("num_rows") / (COUNT(*) FILTER(WHERE num_rows > 0)) END AS avg_num_rows,
    COUNT(*) AS num_segments
FROM sys.segments
WHERE is_active = 1
GROUP BY 1
ORDER BY 2 DESC
```

以下查询更进一步，以每 100 万行为一个分桶，展示 `foo` 数据源中可用的非实时段的整体概况：

```sql
SELECT ABS("num_rows" /  1000000) as "bucket",
  COUNT(*) as segments,
  SUM("size") / 1048576 as totalSizeMiB,
  MIN("size") / 1048576 as minSizeMiB,
  AVG("size") / 1048576 as averageSizeMiB,
  MAX("size") / 1048576 as maxSizeMiB,
  SUM("num_rows") as totalRows,
  MIN("num_rows") as minRows,
  AVG("num_rows") as averageRows,
  MAX("num_rows") as maxRows,
  (AVG("size") / AVG("num_rows"))  as avgRowSizeB
FROM sys.segments
WHERE is_available = 1 AND is_realtime = 0 AND "datasource" = `foo`
GROUP BY 1
ORDER BY 1
```

如果要获取经过压缩的段（任意压缩）：

```sql
SELECT * FROM sys.segments WHERE is_active = 1 AND last_compaction_state IS NOT NULL
```

或者，如果只想获取由某个特定压缩规范（例如自动压缩的规范）压缩的段：

```sql
SELECT * FROM sys.segments WHERE is_active = 1 AND last_compaction_state = 'CompactionState{partitionsSpec=DynamicPartitionsSpec{maxRowsPerSegment=5000000, maxTotalRows=9223372036854775807}, indexSpec={bitmap={type=roaring}, dimensionCompression=lz4, metricCompression=lz4, longEncoding=longs, segmentLoader=null}}'
```

### SERVERS 表 {#servers-table}

servers 表列出集群中所有已发现的服务器。

|列|类型|说明|
|------|-----|-----|
|server|VARCHAR|服务器名称，格式为 host:port|
|host|VARCHAR|服务器的主机名|
|plaintext_port|BIGINT|服务器监听的非安全端口（`druid.plaintextPort`）；如果禁用了明文通信，则为 -1。如果设置了 [`druid.advertisedPlaintextPort`](../configuration/index.md#advertised-plaintext-port)，`server` 中的端口可能与此不同。|
|tls_port|BIGINT|服务器的 TLS 端口；如果禁用了 TLS，则为 -1|
|server_type|VARCHAR|Druid 服务的类型。可能的取值包括：COORDINATOR、OVERLORD、BROKER、ROUTER、HISTORICAL、MIDDLE_MANAGER 或 PEON。|
|tier|VARCHAR|分发 tier，参见 [druid.server.tier](../configuration/index.md#historical-general-configuration)。仅对 HISTORICAL 类型有效，其他类型为 null|
|current_size|BIGINT|该服务器上段的当前大小，单位为字节。仅对 HISTORICAL 类型有效，其他类型为 0|
|max_size|BIGINT|该服务器建议分配给段的最大字节数，参见 [druid.server.maxSize](../configuration/index.md#historical-general-configuration)。仅对 HISTORICAL 类型有效，其他类型为 0|
|is_leader|BIGINT|如果服务器当前是 leader（适用于具有 leader 概念的服务），则为 1；如果服务器不是 leader，则为 0；如果该服务器类型没有 leader 概念，则为 null|
|start_time|STRING|服务器在集群中公告上线的时间戳，ISO8601 格式|
|version|VARCHAR|服务器上运行的 Druid 版本|
|build_revision|VARCHAR|构建该服务器二进制文件时所用的 git commit|
|labels|VARCHAR|通过属性 [`druid.labels`](../configuration/index.md) 为服务器配置的标签|
|available_processors|BIGINT|服务器可用的 CPU 处理器总数|
|total_memory|BIGINT|服务器可用的内存总量，单位为字节|

要获取所有服务器的信息，可以使用以下查询：

```sql
SELECT * FROM sys.servers;
```

### SERVER_SEGMENTS 表 {#server-segments-table}

SERVER_SEGMENTS 用于将 servers 表与 segments 表进行连接

|列|类型|说明|
|------|-----|-----|
|server|VARCHAR|服务器名称，格式为 host:port（[servers 表](#servers-table)的主键）|
|segment_id|VARCHAR|段标识符（[segments 表](#segments-table)的主键）|

可以通过 "servers" 与 "segments" 之间的 JOIN 查询特定数据源的段数量，
并按服务器分组，示例查询如下：

```sql
SELECT count(segments.segment_id) as num_segments from sys.segments as segments
INNER JOIN sys.server_segments as server_segments
ON segments.segment_id  = server_segments.segment_id
INNER JOIN sys.servers as servers
ON servers.server = server_segments.server
WHERE segments.datasource = 'wikipedia'
GROUP BY servers.server;
```

### TASKS 表 {#tasks-table}

tasks 表提供活跃任务和最近完成任务的信息。更多信息
请参阅[摄取任务](../ingestion/tasks.md)文档。

|列|类型|说明|
|------|-----|-----|
|task_id|VARCHAR|任务的唯一标识符|
|group_id|VARCHAR|该任务的任务组 ID，其取值取决于任务的 `type`。例如，对于原生 index 任务，它与 `task_id` 相同；对于子任务，该值为父任务的 ID|
|type|VARCHAR|任务类型，例如索引任务的该值为 "index"。参见[任务概述](../ingestion/tasks.md)|
|datasource|VARCHAR|正在索引的数据源名称|
|created_time|VARCHAR|摄取任务创建时间对应的时间戳，ISO8601 格式。注意，该值仅针对已完成和等待中的任务填充；对于运行中和挂起的任务，该值为 1970-01-01T00:00:00Z|
|queue_insertion_time|VARCHAR|该任务被加入 Overlord 队列的时间对应的时间戳，ISO8601 格式|
|status|VARCHAR|任务状态，可以是 RUNNING、FAILED、SUCCESS|
|runner_status|VARCHAR|已完成任务的运行器状态为 NONE；对于进行中的任务，可以是 RUNNING、WAITING、PENDING|
|duration|BIGINT|完成任务所花费的时间，单位为毫秒，仅对已完成的任务有值|
|location|VARCHAR|任务运行所在的服务器名称，格式为 host:port，仅对 RUNNING 状态的任务有值|
|host|VARCHAR|任务运行所在服务器的主机名|
|plaintext_port|BIGINT|服务器的非安全端口；如果禁用了明文通信，则为 -1|
|tls_port|BIGINT|服务器的 TLS 端口；如果禁用了 TLS，则为 -1|
|error_msg|VARCHAR|FAILED 任务的详细错误信息|

例如，要获取按状态过滤的任务信息，可以使用以下查询

```sql
SELECT * FROM sys.tasks WHERE status='FAILED';
```

### SUPERVISORS 表 {#supervisors-table}

supervisors 表提供有关 supervisor 的信息。

|列|类型|说明|
|------|-----|-----|
|supervisor_id|VARCHAR|supervisor 任务标识符|
|datasource|VARCHAR|supervisor 所操作的数据源|
|state|VARCHAR|supervisor 的基本状态。可用状态包括：`UNHEALTHY_SUPERVISOR`、`UNHEALTHY_TASKS`、`PENDING`、`RUNNING`、`SUSPENDED`、`STOPPING`。更多信息请参阅 [supervisor 参考](../ingestion/supervisor.md)。|
|detailed_state|VARCHAR|特定于 supervisor 的状态。详情请参阅具体 supervisor 的文档：[Kafka](../ingestion/kafka-ingestion.md) 或 [Kinesis](../ingestion/kinesis-ingestion.md)。|
|healthy|BIGINT|以 long 类型表示的布尔值，1 = true，0 = false。1 表示 supervisor 处于健康状态|
|type|VARCHAR|supervisor 的类型，例如 `kafka`、`kinesis` 或 `materialized_view`|
|source|VARCHAR|supervisor 的数据来源，例如 Kafka topic 或 Kinesis 流|
|suspended|BIGINT|以 long 类型表示的布尔值，1 = true，0 = false。1 表示 supervisor 处于暂停状态|
|spec|VARCHAR|JSON 序列化的 supervisor 规范|

例如，要获取按健康状态过滤的 supervisor 任务信息，可以使用以下查询

```sql
SELECT * FROM sys.supervisors WHERE healthy=0;
```

### SERVER_PROPERTIES 表 {#server-properties-table}

`server_properties` 表公开了每个 Druid 服务器上配置的运行时属性。每一行表示与特定服务器关联的一个属性键值对。该表支持过滤和投影下推，以实现高效查询。如果某个服务器无法访问，该表仍会为该服务器返回一行，并填充 `error_message` 列，而不会导致整个查询失败。

|列|类型|说明|
|------|-----|-----|
|server|VARCHAR|服务器的主机和端口，格式为 `host:port`|
|service_name|VARCHAR|服务器的服务名称，由 `druid.service` 定义|
|node_roles|VARCHAR|服务器所承担角色的逗号分隔列表。例如，如果服务器同时充当 Coordinator 和 Overlord，则为 `[coordinator,overlord]`。|
|property|VARCHAR|属性名称|
|value|VARCHAR|属性值|
|error_message|VARCHAR|说明无法从服务器获取属性的原因（例如连接被拒绝、HTTP 错误）。成功获取属性时为 null。|

例如，要获取特定服务器的属性，可以使用以下查询

```sql
SELECT * FROM sys.server_properties WHERE server='192.168.1.1:8081'
```

### QUERIES 表 {#queries-table}

:::info
 `sys.queries` 表是一项实验性功能。必须在 Broker 进程上设置运行时属性
 `druid.sql.planner.enableSysQueriesTable=true` 才能启用。该表之所以处于实验阶段，主要原因
  在于它只显示来自 [Dart](dart.md) 引擎的查询，而该引擎本身也处于实验阶段。
:::

queries 表提供当前正在运行和最近完成的 SQL 查询的信息。

|列|类型|说明|
|------|-----|-----|
|id|VARCHAR|查询的执行 ID。对于 Dart 查询，即为 `dartQueryId`。|
|engine|VARCHAR|执行该查询的 SQL 引擎，例如 `msq-dart`|
|state|VARCHAR|查询状态：`ACCEPTED`、`RUNNING`、`SUCCESS`、`FAILED` 或 `CANCELED`|
|info|VARCHAR|JSON 序列化的查询信息，包括 `sqlQueryId`、`sql`、`identity`、`startTime` 以及其他特定于引擎的详细信息|

例如，要获取最近完成的所有 Dart 查询：

```sql
SELECT *
FROM sys.queries
WHERE
  engine = 'msq-dart'
  AND state IN ('SUCCESS', 'FAILED', 'CANCELED')
```

:::info
 已完成查询信息的保留由 Dart controller 配置控制。
 有关已完成查询的保留时长，请参阅 `druid.msq.dart.controller.maxRetainedReportCount` 和 `druid.msq.dart.controller.maxRetainedReportDuration`。
:::
