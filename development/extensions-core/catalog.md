---
title: "Catalog"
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

# Catalog

这一功能主要被视为[实验性](../experimental.md)功能，因为它尚未在大量长期运行的 Druid 集群上经过充分测试。

此扩展允许用户配置、更新、获取和管理存储在 Druid 目录（catalog）中的元数据。目前，目录中只存储表的元数据。此扩展仅支持基于 MSQ 的摄取。

## 配置 {#configuration}

要使用此扩展，请确保将 `druid-catalog` [加入](../../configuration/extensions.md#loading-extensions)扩展加载列表。

# Catalog 元数据

## 表 {#tables}

用户可以定义一张表，指定一组列名、对应的数据类型以及其他属性。向目录中定义的表摄取数据时，DML 查询会根据目录中该表的定义进行校验。这样，用户可以省略定义中已包含的表属性，使查询更简洁、更易编写。同时，这也确保写入表中某个已定义列的数据类型与该列的定义一致，从而减少意外数据被写入表中特定列的错误。

### 表定义的作用 {#effects-of-a-table-definition}

表定义在被读取时生效，而不是在写入时生效：无论是通过 SQL DDL 还是 REST API 修改表定义，本身都不会改写任何数据。它影响以下方面：

- **SELECT 查询** 会按声明的顺序，以声明的类型返回每个已声明的列。以不同物理类型存储某列的段会在查询时被转换为声明的类型。段中存在但未在目录中声明的列仍可查询，并会排在已声明的列之后，保留其物理类型。
- **INSERT 和 REPLACE**（目录仅适用于基于 SQL 的摄取）会根据定义进行校验，而不仅仅是从定义中取默认值。针对已声明列的查询列，必须能够在不改变类型的前提下转换为该声明类型：将 `BIGINT` 值插入声明为 `VARCHAR` 的列时，会以字符串形式存储；而将 `VARCHAR` 值插入声明为 `BIGINT` 的列则会报错。当表的 [`sealed`](#table-properties) 为 true 时，查询生成的、表中未声明的列会被拒绝；否则将按正常方式摄取。`segmentGranularity` 和 `clusterKeys` 等表属性充当默认值，单条语句可以覆盖它们，例如通过其自身的 `PARTITIONED BY`。
- **流式摄取和原生批量摄取** 不会查询目录，它们的规范不受任何表定义影响。
- **已有段** 只有在数据源配置了[基于目录的压缩](#catalog-based-compaction)时才会被改写以匹配定义，该功能默认关闭，需要手动设置。否则，表定义绝不会改变已存储的数据。

### SQL DDL {#sql-ddl}

表也可以通过 SQL 定义，而无需提交表规范。`CREATE TABLE` 和 `ALTER TABLE` 与其他 SQL 语句一样提交给 Broker，并写入与 REST API 相同的目录元数据。这些语句不返回任何行。

这些语句只修改目录元数据。它们本身不会创建、修改或删除段：定义表不会摄取任何数据，修改列也不会改写已有数据。修改会对后续的查询和摄取生效，如[表定义的作用](#effects-of-a-table-definition)中所述。如果数据源配置了[基于目录的压缩](#catalog-based-compaction)，压缩随后会在后台将已有段改写为与新定义一致。

这些语句默认禁用。要启用它们，请在 Broker 上将 `druid.sql.planner.enableCatalogDdl` 设置为 `true`。它们要求对数据源同时具有 `READ` 和 `WRITE` 权限，与目录 API 写操作所需的权限相同，因此启用后，任何有权摄取数据源的人也可以修改其目录定义；如果你使用自己的工具管理目录条目，请保持禁用。此设置不能针对单个查询覆盖。

`druid-catalog` 扩展必须同时加载到 Broker 和 Coordinator 上；否则，这些语句会报告该扩展不可用。

```sql
CREATE [OR REPLACE] TABLE [IF NOT EXISTS] <table>
  [ [ SEALED ] ( <table element> [, ...] ) ]
  [ PARTITIONED BY <granularity> ]
  [ CLUSTERED BY <column> [, ...] ]

<table element> ::=
    <column> <type>
  | PROJECTION <name> AS ( <select> )
```

`OR REPLACE` 会替换已有表的规范；`IF NOT EXISTS` 会保持已有表不变。两者不能同时使用。`PARTITIONED BY` 设置 [`segmentGranularity`](#table-properties)，`CLUSTERED BY` 设置 `clusterKeys`；之后的 `INSERT` 或 `REPLACE` 会继承这些设置，除非其自身另有声明。`SEALED` 设置 [`sealed`](#table-properties)，要求每个被摄取的列都必须已声明。它被写在列列表之前，是因为它描述的正是这一部分：列列表就是表的完整 schema，因此如果没有列列表，语句不接受 `SEALED`。（`sealed` 属性本身仍可通过 `SET PROPERTIES` 或 REST API 设置在任何表上。）

注意，表级别的 `CLUSTERED BY` 是应用于每次摄取的排序顺序，它与 [`__base` 投影](#the-base-table)中的 `CLUSTERED BY` 不同，后者定义段如何在物理上对行进行分组。

列类型以 SQL 类型书写，例如 `VARCHAR`、`BIGINT`、`DOUBLE` 或 `VARCHAR ARRAY`。`__time` 列以 `TIMESTAMP` 书写。没有 SQL 写法的类型（例如复杂类型）使用 `TYPE('...')`，并填入 Druid 原生类型字符串：

```sql
CREATE TABLE "druid"."visits" (
  __time TIMESTAMP,
  user_id VARCHAR,
  pages_visited BIGINT,
  sketch TYPE('COMPLEX<thetaSketch>')
)
PARTITIONED BY DAY
CLUSTERED BY user_id
```

复杂类型必须由已加载的扩展提供：如果指定的类型未注册，语句会失败。因此，拼写错误或缺失的扩展会在定义表时就暴露出来，而不是在第一次摄取或查询涉及该列时才发现。该扩展必须加载到 Coordinator 上，因为目录写入由它校验。

`ALTER TABLE` 每条语句只支持一项修改，以确保每条语句都是一次原子的目录操作：

```sql
ALTER TABLE <table> ADD COLUMN <column> <type>
ALTER TABLE <table> DROP COLUMN <column>
ALTER TABLE <table> ALTER COLUMN <column> SET DATA TYPE <type>
ALTER TABLE <table> ADD PROJECTION [IF NOT EXISTS] <name> AS ( <select> )
ALTER TABLE <table> DROP PROJECTION [IF EXISTS] <name>
ALTER TABLE <table> SET PROPERTIES ( <property> = <value> [, ...] )
```

如果列已存在，`ADD COLUMN` 会失败；如果列不存在，`ALTER COLUMN` 会失败。因此，拼写错误的列名会被报告，而不会悄悄地创建或替换列。每条语句还会对整个表定义进行检查，而不仅仅是它所修改的部分：如果修改后的表定义无效，例如段粒度比表中声明的某个投影还要粗，那么添加列、更改类型或设置属性都会被拒绝。

`DROP COLUMN` 只移除列的声明，不删除其数据。表的 SQL schema 由已声明的列加上段中存在的其他列组成，因此仍有数据的被删除列依然可查询：它会失去已声明的类型和位置，并排在已声明的列之后，与目录不认识的任何列一样。此后能否再次摄取则遵循通常规则：如果表是 sealed 的则被拒绝，否则作为未声明的列被接受。若要在不改写数据的情况下从查询结果中移除某列，请改用目录的 `hiddenColumns` 属性。该属性目前没有 SQL 写法，需通过 REST API 设置。

#### 投影 {#projections}

表可以声明[投影](../../querying/projections.md)，即存储在每个段内部的预聚合视图。投影以对表自身列的 `SELECT` 书写，且没有 `FROM` 子句：

```sql
CREATE TABLE "druid"."visits" (
  __time TIMESTAMP,
  user_id VARCHAR,
  user_agent VARCHAR,
  pages_visited BIGINT,
  PROJECTION daily_by_agent AS (
    SELECT TIME_FLOOR(__time, 'P1D'), user_agent, SUM(pages_visited) AS total_pages
    WHERE user_agent IS NOT NULL
    GROUP BY 1, 2
  )
)
PARTITIONED BY DAY
```

投影主体的规划方式与等价查询完全相同，因此投影会与其设计用于服务的查询相匹配。每个聚合都需要别名，该别名将成为存储列的名称。时间粒度使用 `TIME_FLOOR` 表示，与查询中的写法一致。

由于主体按查询方式规划，它会在语句自身的查询上下文下进行规划，包括其中的 `SET` 子句。只有影响规划的上下文参数才能改变存储的定义；只影响查询执行的参数不起作用，因为主体是被规划并存储的，而不是被运行的。上下文本身不属于定义的一部分：目录存储的是主体规划出的投影，因此语句上下文中的任何内容都不会带入之后使用该投影的查询。另请注意，投影是根据形状与查询匹配的，因此在会改变该形状的上下文下规划的定义，只会与在相同上下文下运行的查询匹配。

投影主体接受 select 列表、可选的 `WHERE` 以及可选的 `GROUP BY`。它不能使用 `ORDER BY`、`LIMIT` 或 `HAVING`：投影的排序跟随其分组列，并不由你选择。它也不能使用连接、子查询，或在聚合之上计算的表达式，例如 `SUM(x) / COUNT(x)`：应将两个聚合分别存储为独立的列，并在查询时相除。投影可以存储与[摄取时 rollup 所支持的聚合函数](../../multi-stage-query/concepts.md#rollup)相同的聚合函数。

也可以向已有表添加或移除投影：

```sql
ALTER TABLE "druid"."visits" ADD PROJECTION [IF NOT EXISTS] by_agent AS (
  SELECT user_agent, SUM(pages_visited) AS total_pages GROUP BY user_agent
)
ALTER TABLE "druid"."visits" DROP PROJECTION [IF EXISTS] by_agent
```

两者都会对之后的摄取生效。已构建的段会保留其构建时所用的投影，因此删除投影不会改写数据。

#### 基础表 {#the-base-table}

保留的投影名称 `__base` 描述的是表自身的物理布局，而不是额外的预聚合。其主体按段存储列的顺序列出列，因此必须包含每个已声明的列。主体的形状决定布局：单纯的 select 声明普通表，`GROUP BY` 声明 [rollup](../../ingestion/rollup.md) 表，`CLUSTERED BY` 声明聚簇表。无论哪种布局，`__base` 主体都不能过滤，因为基础表代表的是每一条被摄取的行。

##### 普通表 {#plain-tables}

默认情况下，表按到达顺序存储行，并按 `__time` 排序。声明普通的 `__base` 投影会使声明的列顺序成为段的排序顺序，并允许声明查询粒度。它唯一接受的表达式是选为 `__time` 的 `TIME_FLOOR(__time, <period>)`，它声明表的查询粒度（被摄取的时间戳将向下取整到该粒度）。查询粒度必须是 UTC 时区中的周期粒度，以匹配以 UTC 存储的 `__time` 列：

```sql
CREATE TABLE "druid"."visits" (
  user_id VARCHAR,
  __time TIMESTAMP,
  pages_visited BIGINT,
  PROJECTION __base AS (
    SELECT user_id, TIME_FLOOR(__time, 'PT1H') AS __time, pages_visited
  )
)
PARTITIONED BY DAY
```

##### Rollup 表 {#rollup-tables}

Rollup 表在摄取时将分组值相同的行聚合为单行，以 `GROUP BY` 查询的形式表达。该查询将表的已声明列划分为分组列和指标列。以聚合形式书写的列是指标列，其他所有列都是分组列，原样选取。时间列也可以改为以 `TIME_FLOOR(__time, <period>)` 分组，它会在分组前将行向下取整到该粒度，并声明表的查询粒度。每个聚合以它所填充的指标列命名，并读取同一列。在下面的示例中，摄取提供 `total` 值，表对它们求和：

```sql
CREATE TABLE "druid"."visits" (
  user_id VARCHAR,
  __time TIMESTAMP,
  total BIGINT,
  PROJECTION __base AS (
    SELECT user_id, TIME_FLOOR(__time, 'PT1H') AS __time, SUM(total) AS total
    GROUP BY 1, 2
  )
)
PARTITIONED BY DAY
```

指标列必须声明在分组列之后，因为声明的顺序即物理顺序。Rollup 主体接受与[摄取时 rollup 所支持的聚合函数](../../multi-stage-query/concepts.md#rollup)相同的聚合函数，并且与聚合投影一样，不能对聚合结果计算表达式。该主体描述的是对表自身列的转换（即将表自身 rollup 的查询），而不是产生这些行的原始输入。这使得表之后可以再次聚合其行，例如压缩合并段时。如果某个聚合的输出无法被再次聚合，例如 `COUNT(*)`，则会被拒绝：两个计数相加即可合并，因此应通过对计数列求和来存储计数，例如 `SUM(cnt) AS cnt`。仅分组而不含任何聚合的主体会合并重复的行。Rollup 表不能同时声明 `CLUSTERED BY`。

##### 聚簇表 {#clustered-tables}

聚簇表会在每个段内部，按聚簇列对行进行分区存储，聚簇列必须是表的前导列。以 `<expr> AS <name>` 书写的项会使该列在摄取时根据其所读取的列进行计算：

```sql
CREATE TABLE "druid"."events" SEALED (
  tenant VARCHAR,
  bucket BIGINT,
  __time TIMESTAMP,
  user_id BIGINT,
  payload TYPE('COMPLEX<json>'),
  PROJECTION __base AS (
    SELECT tenant, MOD(ABS(user_id), 128) AS bucket, __time, user_id, payload
    CLUSTERED BY tenant, bucket
  )
)
PARTITIONED BY DAY
```

计算列（如上例中的 `bucket`）是根据 `INSERT` 或 `REPLACE` 提供的输入计算得出的。就上例而言，`INSERT` 或 `REPLACE` 命令应提供 `user_id`，而不是 `bucket`。只有聚簇表会物化计算列。

每一行只存储在一个聚簇组中，因此每一行的聚簇列至多只能有一个值。对某个聚簇列有多个值的行会被视为无法解析，将不会被摄取。

除非查找表的内容永不改变，否则应避免在计算的聚簇列中使用 `LOOKUP`。该列的值是在摄取时根据查找表的内容计算的，而查询则使用其当前内容来决定跳过哪些段。摄取时与查询时的查找表内容不一致，可能导致数据被错误裁剪。

对于每种布局，`SEALED` 都是可选的：摄取查询产生但表中未声明的列，会按到达顺序存储在已声明布局之后（对于 rollup 表，则作为额外的分组列）。若要拒绝此类列，请声明 `SEALED`。

`ALTER TABLE ... ADD PROJECTION __base AS ( ... )` 为已有表赋予一种布局，`ALTER TABLE ... DROP PROJECTION __base` 则移除该布局。两者都会影响未来的段，以及之后[基于目录的压缩](#catalog-based-compaction)所改写的已有段。

其他所有以 `__` 开头的名称仍为保留名称。

#### 设置表属性 {#setting-table-properties}

`SET PROPERTIES` 会将给定的[表属性](#table-properties)合并到表中。值为 `NULL` 时会移除该属性。值必须是字面量：

```sql
ALTER TABLE "druid"."visits" SET PROPERTIES (targetSegmentRows = 3000000, sealed = TRUE)
ALTER TABLE "druid"."visits" SET PROPERTIES (sealed = NULL)
```

两条语句都要求对数据源具有 `READ` 和 `WRITE` 权限，与 REST API 检查的权限相同。表名可以不加限定，也可以以 `druid` schema 限定；其他 schema 会被拒绝。表名区分大小写。

没有 `DROP TABLE`。在不删除数据的情况下删除表的目录条目，对这条语句来说是一个令人意外的含义，因此在语义确定之前，移除表规范的操作交由[删除 API](#delete-a-table) 完成。

### 基于目录的压缩 {#catalog-based-compaction}

默认情况下，表定义只会影响数据写入时的形态，在定义更改之前写入的段则保留其写入时的内容。然而，[自动压缩](../../data-management/automatic-compaction.md)可以配置为使用目录，从而在压缩已有段时将其改写为当前定义。数据源通过类型为 `catalog` 的压缩配置来选择加入，该配置在每次压缩运行时读取实时的表定义，而不是在压缩配置中重复 schema：

```json
{
  "type": "catalog",
  "dataSource": "events",
  "engine": "msq"
}
```

配置完成后，编辑表定义就成为一次后台数据变更：下一次压缩运行会注意到已有段与定义不再匹配，并将其改写。这种修改并非立即生效，并且只会作用于压缩实际访问到的时间区间。

并非每个[表属性](#table-properties)都会驱动压缩。以下属性会：

| 属性 | 对已有段的影响 |
|---|---|
| `segmentGranularity` | 段会按时间重新分区为声明的粒度。 |
| `clusterKeys` | 段会按键列以声明的顺序进行范围分区。使用 MSQ 任务引擎时（`baseTable` 布局要求使用该引擎），每个键列都必须是 `VARCHAR`，且每行只能有一个值；压缩会拒绝其他任何情况。 |
| `targetSegmentRows` | 被改写的段会按此行数确定大小，与 `INSERT` 生成的段大小相同。 |
| `projections` | 一旦表声明了任何[投影](#projections)，声明的集合即为权威：这些投影会被构建，其他投影则被删除。未声明任何投影的表会保留段中已有的投影，除非表是 sealed 的，此时视为没有投影，已有投影会被删除。 |
| `baseTable` | 表的物理布局，在 SQL 中以 [`__base` 投影](#the-base-table)书写。存储的列顺序、聚簇、查询粒度和计算列都会被改写以与其匹配，并与其所组合的已声明列列表一起改写。 |
| `sealed` | 在 `__base` 表上，声明目录为表的完整描述：未声明的列和投影会被删除，而不是被保留，因此压缩不会为查找它们而读取段。详见下文。 |

其他所有表可声明的内容，目前压缩都会忽略，包括 `hiddenColumns`，以及在没有 `__base` 投影的表上的列列表本身。因此，普通目录表的列永远不会被裁剪：压缩会从其正在改写的段中推断 schema，目录定义中被删除的列会保留在数据中，并且仍可查询。

只有在同时具有 `__base` 投影和 `SEALED` 的表上，删除列才会从存储中裁剪它：

| 表 | 删除已声明列的效果 |
|---|---|
| 没有 `__base` 投影 | 列被保留。压缩从段中获取 schema。 |
| `__base`，未 sealed | 列被保留。对于定义中省略的列，压缩会读取段，并像摄取时一样将其追加在已声明的列之后。 |
| `__base` 且 `SEALED` | **列会被裁剪。** 声明被视为完整，被改写的段不再存储该列。 |

最后一行是需要格外小心的情况：在 sealed 的聚簇表上，`ALTER TABLE ... DROP COLUMN` 最终会删除数据，只是不会在语句运行的那一刻删除。

Sealing 对投影的决定作用也与对列相同。Sealed 表是对自身完整的描述，因此压缩不会从段中推断任何内容：它未声明的投影会以与未声明列相同的方式被删除。注意，在将一个已有从未声明过的投影的表设为 sealed 之前，这些投影会在下一次压缩时被删除；如需保留，请先使用 `ADD PROJECTION` 声明它们。

Sealing 使压缩完全不必读取段。重要的是，这还包括目录目前无法声明的一项内容：字符串列在每行中是否可以包含多个值。Sealed 表的 `VARCHAR` 列会被视为每个只包含单个值，因为目前尚无办法声明其他情况。若实际存储的数据与此不符，压缩任务会失败，而不是写入未曾要求的内容：

- [`clusterKeys`](#table-properties) 中的某个列如果结果是多值的，会在读取数据后失败，因为 MSQ 任务引擎无法按此类列进行范围分区
- [rollup 表](#rollup-tables)中的某个分组列如果结果是多值的，会在分组步骤失败，因为按此类列分组需要先将其转换为数组

这两种情况都无法在任务运行前检测到，而非 sealed 的表则通过读取段来发现，从而避免了这两种问题。

非 sealed 的[rollup 表](#rollup-tables)会将列列表中未声明的指标列作为额外的聚合器追加。任何其他布局都没有指标列，因此如果段中存储了指标而表的布局无法容纳它们，压缩会失败，而不会丢弃这些指标；若要有意删除它们，请将表设为 sealed，或声明一个 rollup 布局以保留它们。

其他列语句的行为类似——普通表上不做任何处理，`__base` 表上则在后台进行改写：

- `ADD COLUMN` 本身无论哪种情况都不做任何改变。该列在已有段中没有数据，压缩也不会凭空生成数据。
- `ALTER COLUMN ... SET DATA TYPE` 会在 `__base` 表上将该列改写为声明的类型，因为布局正是由声明的类型构建的。在普通表上，存储类型保持不变，声明的类型仅在查询时生效。
- 对 `__base` 主体重新排序，或更改其聚簇所依据的列，会对压缩所改写的每个段中的行重新排序和重新分组。

对于带有 `__base` 投影的表，基于目录的压缩要求使用 [MSQ 任务引擎](../../multi-stage-query/index.md)；原生引擎会拒绝该布局。

### API 对象 {#api-objects}

#### TableSpec {#tablespec}

tableSpec 用于定义一张表。

| 属性 | 类型 | 描述 | 是否必需 | 默认值 |
|--------------|---------------------------------|---------------------------------------------------------------------------|----------|---------|
| `type` | String | 表的类型。目前仅支持 `datasource` | 是 | null |
| `properties` | Map&lt;String, Object>             | 表定义的属性。参见[表属性](#table-properties) | 否 | null |
| `columns` | List&lt;[ColumnSpec](#columnspec)> | 表定义的列 | 否 | null |

#### 表属性 {#table-properties}

| 属性名 | 属性值类型 | 描述 | 是否必需 | 默认值 |
|----------------------|-------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------|---------|
| `segmentGranularity` | String | 决定基于时间的分区方式。参见[按时间分区](../../multi-stage-query/concepts.md#partitioning-by-time)。可以指定 [PARTITIONED BY](../../multi-stage-query/reference.md#partitioned-by) 允许的任意值。此属性值可以在查询时通过指定 PARTITIONED BY 子句覆盖。 | 否 | null |
| `targetSegmentRows` | Integer | 每个段目标包含的行数。除非查询自行设置了 `msqRowsPerSegment`，否则会应用此值。如果未设置，则使用系统默认值。 | 否 | null |
| `clusterKeys` | List&lt;Object\>      | 每个新段所依据聚簇的列，以 `{"column": "<name>", "desc": false}` 形式的对象表示。充当默认值，单条语句可以用其自身的 CLUSTERED BY 子句覆盖。仅支持升序；`"desc": true` 的键会被拒绝。 | 否 | null |
| `hiddenColumns` | List&lt;String\>      | 段中存在、需要从 SQL 层隐藏的列名，因此可以在不改写已有段的情况下，从表的 schema 中移除不需要的列。数据仍保留在存储中。`__time` 不能被隐藏。 | 否 | null |
| `sealed` | boolean | 要求在摄取数据之前，表 schema 中的所有列都已完整声明。将其设为 true 后，DML 查询尝试向表中添加未定义的列时会失败。在带有 `__base` 投影的表上，它还决定[压缩](#catalog-based-compaction)是否保留未声明的列。 | 否 | false |
| `projections` | List&lt;Object\>      | 表的[投影](#projections)，以 `{"spec": {<projection spec>}}` 形式的对象表示。通常使用 `ADD PROJECTION` 书写，而不是直接设置。 | 否 | null |
| `baseTable` | Object | 表的物理布局，在 SQL 中以 [`__base` 投影](#the-base-table)描述。与已声明的列列表组合使用，后者仍是列名、类型和顺序的权威来源。通常使用 `ADD PROJECTION __base` 书写，而不是直接设置。 | 否 | null |

#### ColumnSpec {#columnspec}

| 属性 | 类型 | 描述 | 是否必需 | 默认值 |
|--------------|---------------------|------------------------------------------------------------------------------------------------------------------------|----------|---------|
| `name` | String | 列名 | 是 | null |
| `dataType` | String | 列的类型。可以是 Druid 可用的任意列数据类型，取决于已加载的扩展。 | 否 | null |
| `properties` | Map&lt;String, Object\> | 列定义的属性。目前尚未定义任何属性。 | 否 | null |

### API {#apis}

#### 创建或更新表 {#create-or-update-a-table}

使用给定的表规范更新或创建新表。

##### URL {#url}

`POST` `/druid/coordinator/v1/catalog/schemas/{schema}/tables/{name}`

##### 请求体 {#request-body}

该请求的请求对象是一个 [TableSpec](#tablespec)。

##### 查询参数 {#query-parameters}

该端点支持一组可选的查询参数，用于强制执行乐观锁，并指定请求是要更新表还是创建新表。在默认情况下（不设置任何查询参数），如果指定 schema 中已存在同名表，此请求将返回错误。

| 参数 | 类型 | 描述 |
|---------------|---------|-------------------------------------------------------------------------------------------------------------------------------|
| `version` | Long | 已有表的预期版本。版本必须匹配。如果不匹配（或表不存在），则返回错误。 |
| `overwrite` | boolean | 若为 true，则覆盖任何已有表。否则，如果表已存在，操作失败。 |
| `ifNotExists` | boolean | 若为 true，则保持已有表不变并报告版本为 0。否则，如果表已存在，操作失败。 |

##### 响应 {#responses}

<Tabs :tabs='[{"label":"200 SUCCESS","value":"1"},{"label":"400 BAD REQUEST","value":"2"},{"label":"500 INTERNAL SERVER ERROR","value":"3"}]'>

<TabItem value="1">

*成功提交表规范。返回包含所创建或更新表版本的对象：*

```json
{
    "version": 12345687
}
```

</TabItem>
<TabItem value="2">

*因请求错误而抛出的错误。返回格式如下的 JSON 对象，详细说明错误：*

```json
{
    "error": "A well-defined error code.",
    "errorMessage": "A message with additional details about the error."
}
```
</TabItem>
<TabItem value="3">


*因意外情况而抛出的错误。返回格式如下的 JSON 对象，详细说明错误：*

```json
{
    "error": "A well-defined error code.",
    "errorMessage": "A message with additional details about the error."
}
```

</TabItem>
</Tabs>

##### 请求示例 {#sample-request}

以下示例展示如何创建一个 sealed 表，包含若干已定义的列，并定义段粒度为 `"P1D"`

```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/catalog/schemas/druid/tables/test_table" \
-X 'POST' \
--header 'Content-Type: application/json' \
--data '{
  "type": "datasource",
  "columns": [
    {
      "name": "__time",
      "dataType": "long"
    },
    {
      "name": "double_col",
      "dataType": "double"
    },
    {
      "name": "float_col",
      "dataType": "float"
    },
    {
      "name": "long_col",
      "dataType": "long"
    },
    {
      "name": "string_col",
      "dataType": "string"
    }
  ],
  "properties": {
    "segmentGranularity": "P1D",
    "sealed": true
  }
}'
```

##### 响应示例 {#sample-response}

```json
{
  "version": 1730965026295
}
```

#### 获取表 {#retrieve-a-table}

获取表

##### URL {#url-1}

`GET` `/druid/coordinator/v1/catalog/schemas/{schema}/tables/{name}`

##### 响应 {#responses-1}

<Tabs :tabs='[{"label":"200 SUCCESS","value":"1"},{"label":"400 BAD REQUEST","value":"2"},{"label":"500 INTERNAL SERVER ERROR","value":"3"}]'>

<TabItem value="1">

*成功获取对应表的 [TableSpec](#tablespec)*

</TabItem>
<TabItem value="2">

*因请求错误而抛出的错误。返回格式如下的 JSON 对象，详细说明错误：*

```json
{
    "error": "A well-defined error code.",
    "errorMessage": "A message with additional details about the error."
}
```
</TabItem>
<TabItem value="3">

*因意外情况而抛出的错误。返回格式如下的 JSON 对象，详细说明错误：*

```json
{
    "error": "A well-defined error code.",
    "errorMessage": "A message with additional details about the error."
}
```

</TabItem>
</Tabs>

##### 请求示例 {#sample-request-1}

以下示例展示如何获取 `druid` schema 中名为 `test_table` 的表：

```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/catalog/schemas/druid/tables/test_table"
```

##### 响应示例 {#sample-response-1}

<details>
  <summary>查看响应</summary>

```json
{
  "id": {
    "schema": "druid",
    "name": "test_table"
  },
  "creationTime": 1730965026295,
  "updateTime": 1730965026295,
  "state": "ACTIVE",
  "spec": {
    "type": "datasource",
    "properties": {
      "segmentGranularity": "P1D",
      "sealed": true
    },
    "columns": [
      {
        "name": "__time",
        "dataType": "long"
      },
      {
        "name": "double_col",
        "dataType": "double"
      },
      {
        "name": "float_col",
        "dataType": "float"
      },
      {
        "name": "long_col",
        "dataType": "long"
      },
      {
        "name": "string_col",
        "dataType": "string"
      }
    ]
  }
}
```
</details>

#### 删除表 {#delete-a-table}

删除表

##### URL {#url-2}

`DELETE` `/druid/coordinator/v1/catalog/schemas/{schema}/tables/{name}`

##### 响应 {#responses-2}

<Tabs :tabs='[{"label":"200 SUCCESS","value":"1"},{"label":"400 BAD REQUEST","value":"2"},{"label":"500 INTERNAL SERVER ERROR","value":"3"}]'>

<TabItem value="1">

*无响应体*

</TabItem>
<TabItem value="2">

*因请求错误而抛出的错误。返回格式如下的 JSON 对象，详细说明错误：*

```json
{
    "error": "A well-defined error code.",
    "errorMessage": "A message with additional details about the error."
}
```
</TabItem>
<TabItem value="3">

*因意外情况而抛出的错误。返回格式如下的 JSON 对象，详细说明错误：*

```json
{
    "error": "A well-defined error code.",
    "errorMessage": "A message with additional details about the error."
}
```

</TabItem>
</Tabs>

##### 请求示例 {#sample-request-2}

以下示例展示如何删除 `druid` schema 中名为 `test_table` 的表

```shell
curl -X 'DELETE' "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/catalog/schemas/druid/tables/test_table"
```

##### 响应示例 {#sample-response-2}

无响应体

#### 获取 schema 名称列表 {#retrieve-list-of-schema-names}

获取 schema 名称列表

##### URL {#url-3}

`GET` `/druid/coordinator/v1/catalog/schemas`

##### 响应 {#responses-3}

<Tabs :tabs='[{"label":"200 SUCCESS","value":"1"},{"label":"400 BAD REQUEST","value":"2"},{"label":"500 INTERNAL SERVER ERROR","value":"3"}]'>

<TabItem value="1">

*成功获取 schema 名称列表*

</TabItem>
<TabItem value="2">

*因请求错误而抛出的错误。返回格式如下的 JSON 对象，详细说明错误：*

```json
{
    "error": "A well-defined error code.",
    "errorMessage": "A message with additional details about the error."
}
```
</TabItem>
<TabItem value="3">

*因意外情况而抛出的错误。返回格式如下的 JSON 对象，详细说明错误：*

```json
{
    "error": "A well-defined error code.",
    "errorMessage": "A message with additional details about the error."
}
```

</TabItem>
</Tabs>

##### 请求示例 {#sample-request-3}

以下示例展示如何获取 schema 名称列表。

```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/catalog/schemas"
```

##### 响应示例 {#sample-response-3}

```json
[
  "INFORMATION_SCHEMA",
  "druid",
  "ext",
  "lookups",
  "sys",
  "view"
]
```

#### 获取 schema 中的表名列表 {#retrieve-list-of-table-names-in-schema}

获取 schema 中的表名列表。

##### URL {#url-4}

`GET` `/druid/coordinator/v1/catalog/schemas/{schema}/tables`

##### 响应 {#responses-4}

<Tabs :tabs='[{"label":"200 SUCCESS","value":"1"},{"label":"400 BAD REQUEST","value":"2"},{"label":"500 INTERNAL SERVER ERROR","value":"3"}]'>

<TabItem value="1">

*成功获取属于该 schema 的表名列表*

</TabItem>
<TabItem value="2">

*因请求错误而抛出的错误。返回格式如下的 JSON 对象，详细说明错误：*

```json
{
    "error": "A well-defined error code.",
    "errorMessage": "A message with additional details about the error."
}
```
</TabItem>
<TabItem value="3">

*因意外情况而抛出的错误。返回格式如下的 JSON 对象，详细说明错误：*

```json
{
    "error": "A well-defined error code.",
    "errorMessage": "A message with additional details about the error."
}
```

</TabItem>
</Tabs>

##### 请求示例 {#sample-request-4}

以下示例展示如何获取 `druid` schema 所属的全部表名。

```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/coordinator/v1/catalog/schemas/druid/tables"
```

##### 响应示例 {#sample-response-4}

```json
[
  "test_table"
]
```
