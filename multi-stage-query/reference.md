---
title: "基于 SQL 的摄取参考"
sidebar_label: "参考"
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

# 基于 SQL 的摄取参考

## SQL 参考 {#sql-reference}

本文是 Apache&circledR; Druid 多阶段查询架构的参考指南。实际使用示例请参阅[示例](examples.md)页面。

`INSERT` 和 `REPLACE` 可以从外部输入源或另一个数据源向 Druid 数据源加载数据。从外部数据源加载时，通常需要提供输入源的类型、数据格式以及输入文件的 schema（签名）。Druid 提供了*表函数*，用于指定外部文件。表函数分为两类：`EXTERN` 使用上述三项的 JSON 序列化规范，与原生摄取中使用的 JSON 相同；另一组针对特定输入源的函数则使用 SQL 语法来指定格式和输入 schema，每种输入源对应一个函数。这些特定于输入源的函数允许你使用 SQL 查询参数来指定文件（或 URI）集合，因此每次摄取都可以复用同一条 SQL 语句，只需每次指定要使用的文件集合即可。

### `EXTERN` 函数 {#extern-function}

使用 `EXTERN` 函数读取外部数据，或将数据写入外部位置。

#### `EXTERN` 作为输入源 {#extern-as-an-input-source}

该函数有两种形式。
形式 1，以 JSON 表示输入 schema：

```sql
SELECT
 <column>
FROM TABLE(
  EXTERN(
    '<Druid input source>',
    '<Druid input format>',
    '<row signature>'
  )
)
```

`EXTERN` 由以下部分组成：

1. 任意 [Druid 输入源](../ingestion/input-sources.md)，以 JSON 编码的字符串表示。
2. 任意 [Druid 输入格式](../ingestion/data-formats.md)，以 JSON 编码的字符串表示。
3. 行签名，以 JSON 编码的列描述符数组表示。每个列描述符都必须包含 `name` 和 `type`。类型可以是 `string`、`long`、`double` 或 `float`。该行签名用于将外部数据映射到 SQL 层。

形式 2，使用 `EXTEND` 子句以 SQL 表示输入 schema。有关 `EXTEND` 的更多详细信息，请参阅下一节。这种形式还使用命名参数，使 SQL 更易读：

```sql
SELECT
 <column>
FROM TABLE(
  EXTERN(
    inputSource => '<Druid input source>',
    inputFormat => '<Druid input format>'
  )) (<columns>)

```

输入源和格式与上文相同。列的写法与 SQL `CREATE TABLE` 中相同，例如：`(timestamp VARCHAR, metricType VARCHAR, value BIGINT)`。列列表前面可以加上可选的 `EXTEND` 关键字：`EXTEND (timestamp VARCHAR...)`。

更多信息请参阅[使用 EXTERN 读取外部数据](concepts.md#read-external-data-with-extern)。

#### 使用 `EXTERN` 导出到目标位置 {#extern-to-export-to-a-destination}

你可以使用 `EXTERN` 指定导出数据的目标位置。
这种形式的 `EXTERN` 只接受目标位置的详细信息作为唯一参数，并且需要使用 `AS` 子句指定导出行的格式。

导出数据时，Druid 会在名为 `_symlink_format_manifest` 的子目录中创建元数据文件。
在 `_symlink_format_manifest/manifest` 目录中，`manifest` 文件以 symlink manifest 格式列出导出文件的绝对路径。例如：

```text
s3://export-bucket/export/query-6564a32f-2194-423a-912e-eead470a37c4-worker2-partition2.csv
s3://export-bucket/export/query-6564a32f-2194-423a-912e-eead470a37c4-worker1-partition1.csv
s3://export-bucket/export/query-6564a32f-2194-423a-912e-eead470a37c4-worker0-partition0.csv
...
s3://export-bucket/export/query-6564a32f-2194-423a-912e-eead470a37c4-worker0-partition24.csv
```

使用 EXTERN 导出行时，请注意以下几点：
- 仅支持 INSERT 语句。
- 导出格式仅支持 `CSV`。
- EXTERN 语句不支持分区（PARTITIONED BY）和聚簇（CLUSTERED BY）。
- 可以导出到 Amazon S3、Google GCS 或本地存储。
- 提供的目标位置中不应包含其他文件或目录。

导出数据时，可以使用 `rowsPerPage` 上下文参数限制导出文件的大小。
当结果集中的行数超过该参数的值时，Druid 会将输出拆分为多个文件。
以下语句展示了使用 EXTERN 导出行的 SQL 查询格式：

```sql
SET rowsPerPage=<number_of_rows>;
INSERT INTO
  EXTERN(<destination function>)
AS CSV
SELECT
  <column>
FROM <table>
```

有关使用 SET 应用上下文参数的详细信息，请参阅 [SET](../querying/sql.md#set)。


##### S3 - Amazon S3 {#s3-amazon-s3}

要将结果导出到 S3，请将 `s3()` 函数作为参数传给 `EXTERN` 函数。
导出到 S3 需要 `druid-s3-extensions` 扩展。
有关 MSQ 任务引擎执行导出所需的 S3 权限列表，请参阅[持久存储的权限](./security.md#s3)。

`s3()` 函数用于配置到 AWS 的连接。
`s3()` 的所有参数都以命名参数的形式传入，参数值用单引号括起来。例如：

```sql
INSERT INTO
  EXTERN(
    s3(bucket => 'your_bucket', prefix => 'prefix/to/files', assumeRoleArn => 'arn:aws:iam::some-role')
  )
AS CSV
SELECT
  <column>
FROM <table>
```

该函数支持的参数：

| 参数 | 是否必需 | 描述 | 默认值 |
|---|---|---|---|
| `bucket` | 是  | 导出文件的目标 S3 存储桶。必须将存储桶与前缀的组合添加到 `druid.export.storage.s3.allowedExportPaths` 允许列表中。 | n/a |
| `prefix` | 是  | 存储桶中用于创建导出文件的目标路径。导出查询要求目标路径为空；如果该位置包含其他文件，查询将失败。必须将存储桶与前缀的组合添加到 `druid.export.storage.s3.allowedExportPaths` 允许列表中。 | n/a |
| `assumeRoleArn` | 否 | 导出数据前要扮演（assume）的角色的 ARN。如果未提供，则使用为 Druid 进程配置的默认凭证。 | n/a |
| `assumeRoleExternalId` | 否 | 扮演 assumeRoleArn 中指定的角色时使用的外部 ID，为角色扮演额外提供一层安全保障。仅在设置了 assumeRoleArn 时使用。 | n/a |

要导出到 S3 目标位置，请配置以下运行时参数：

| 运行时参数 | 是否必需 | 描述 | 默认值 |
|---|---|---|---|
| `druid.export.storage.s3.allowedExportPaths` | 是 | 允许作为导出目标位置的 S3 前缀数组。如果导出目标位置不匹配任何已配置的前缀，导出查询将失败。例如：`[\"s3://bucket1/export/\", \"s3://bucket2/export/\"]` | n/a |
| `druid.export.storage.s3.tempLocalDir` | 否 | 本地存储目录，worker 在将数据上传到 S3 之前将临时文件存放在该目录中。 | n/a |
| `druid.export.storage.s3.maxRetry` | 否 | S3 API 调用的最大尝试次数，用于避免因瞬时错误导致的失败。 | 10 |
| `druid.export.storage.s3.chunkSize` | 否 | 临时存放在 `tempDir` 中的单个分块大小。分块越大，对 S3 的 API 调用次数越少，但存放临时分块所需的磁盘空间也越多。 | 100MiB |

##### GOOGLE - Google Cloud Storage {#google-google-cloud-storage}

要将查询结果导出到 Google Cloud Storage（GCS），请将 `google()` 函数作为参数传给 `EXTERN` 函数。
导出到 GCS 需要 `druid-google-extensions` 扩展。

`google()` 函数用于配置到 GCS 的连接。`google()` 的参数以命名参数的形式传入，参数值用单引号括起来。例如：

```sql
INSERT INTO
  EXTERN(
    google(bucket => 'your_bucket', prefix => 'prefix/to/files')
  )
AS CSV
SELECT
  <column>
FROM <table>
```

该函数支持的参数：

| 参数   | 是否必需 | 描述 | 默认值 |
|---|---|---|---|
| `bucket`    | 是 | 导出文件的目标 GCS 存储桶。必须将存储桶与前缀的组合添加到 `druid.export.storage.google.allowedExportPaths` 允许列表中。 | n/a |
| `prefix` | 是  | 存储桶中用于创建导出文件的目标路径。导出查询要求目标路径为空；如果该位置包含其他文件，查询将失败。必须将存储桶与前缀的组合添加到 `druid.export.storage.google.allowedExportPaths` 允许列表中。 | n/a |

要将查询结果导出到 GCS 目标位置，请配置以下运行时参数：

| 运行时参数 | 是否必需 | 描述 | 默认值 |
|---|---|---|---|
| `druid.export.storage.google.allowedExportPaths` | 是 | 允许作为导出目标位置的 GCS 前缀数组。如果导出目标位置不匹配任何已配置的前缀，导出查询将失败。例如：`[\"gs://bucket1/export/\", \"gs://bucket2/export/\"]` | n/a     |
| `druid.export.storage.google.tempLocalDir` | 否 | 本地存储目录，worker 在将数据上传到 GCS 之前将临时文件存放在该目录中。 | n/a |
| `druid.export.storage.google.maxRetry` | 否 |  GCS API 调用的最大尝试次数，用于避免因瞬时错误导致的失败。 | 10 |
| `druid.export.storage.google.chunkSize` | 否 | 临时存放在 `tempDir` 中的单个分块大小。分块越大，对 GCS 的 API 调用次数越少，但存放临时分块所需的磁盘空间也越多。 | 4 MiB |


##### LOCAL - 本地文件存储 {#local-local-file-storage}

你可以将查询导出到本地存储。此过程会将结果写入 MSQ worker 所在的文件系统。
这适用于单节点部署或测试，但不适合生产环境。

要将结果导出到本地存储，请将 `LOCAL()` 函数作为参数传给 EXTERN 函数。
要使用本地存储作为导出目标位置，必须在 Indexer 或 Middle Manager 上将运行时属性 `druid.export.storage.baseDir` 配置为绝对路径。
你可以将数据导出到以该值为前缀的路径。
`LOCAL()` 的所有参数都以命名参数的形式传入，参数值用单引号括起来。例如：

```sql
INSERT INTO
  EXTERN(
    local(exportPath => 'exportLocation/query1')
  )
AS CSV
SELECT
  <column>
FROM <table>
```

该函数支持的参数：

| 参数 | 是否必需 | 描述 | 默认值 |
|---|---|---|---|
| `exportPath`  | 是 | `druid.export.storage.baseDir` 下某个子目录的绝对路径，Druid 会将查询结果导出到该目录。目标位置必须为空；如果该位置包含其他文件或目录，查询将失败。 | n/a |

更多信息请参阅[使用 EXTERN 导出外部数据](concepts.md#write-to-an-external-destination-with-extern)。

### `INSERT` {#insert}

使用 `INSERT` 语句插入数据。

与标准 SQL 不同，`INSERT` 按列名而不是按位置将数据加载到目标表中。如有必要，请在 `SELECT` 列列表中使用 `AS` 指定正确的列名，不要依赖列在 SELECT 子句中的位置。

语句格式：

```sql
INSERT INTO <table name>
< SELECT query >
PARTITIONED BY <time frame>
[ CLUSTERED BY <column list> ]
```

INSERT 由以下部分组成：

1. 可选的[上下文参数](./reference.md#context-parameters)。
2. 位于查询开头的 `INSERT INTO <dataSource>` 子句，例如 `INSERT INTO your-table`。
3. 指定要插入数据的子句，例如 `SELECT ... FROM ...`。你可以使用 [`EXTERN`](#extern-function)，通过 `FROM TABLE(EXTERN(...))` 引用外部表。
4. [PARTITIONED BY](#partitioned-by) 子句，例如 `PARTITIONED BY DAY`。
5. 可选的 [CLUSTERED BY](#clustered-by) 子句。

更多信息请参阅[使用 INSERT 加载数据](concepts.md#load-data-with-insert)。

### `REPLACE` {#replace}

你可以使用 `REPLACE` 函数替换全部或部分数据。

与标准 SQL 不同，`REPLACE` 按列名而不是按位置将数据加载到目标表中。如有必要，请在 `SELECT` 列列表中使用 `AS` 指定正确的列名，不要依赖列在 SELECT 子句中的位置。

#### `REPLACE` 全部数据 {#replace-all-data}

替换全部数据的函数格式：

```sql
REPLACE INTO <target table>
OVERWRITE ALL
< SELECT query >
PARTITIONED BY <time granularity>
[ CLUSTERED BY <column list> ]
```

#### `REPLACE` 特定时间范围 {#replace-specific-time-ranges}

替换特定时间范围的函数格式：

```sql
REPLACE INTO <target table>
OVERWRITE WHERE __time >= TIMESTAMP '<lower bound>' AND __time < TIMESTAMP '<upper bound>'
< SELECT query >
PARTITIONED BY <time granularity>
[ CLUSTERED BY <column list> ]
```

`REPLACE` 由以下部分组成：

1. 可选的[上下文参数](./reference.md#context-parameters)。
2. 位于查询开头的 `REPLACE INTO <dataSource>` 子句，例如 `REPLACE INTO "your-table".`
3. 数据源之后的 OVERWRITE 子句，可以是 OVERWRITE ALL 或 OVERWRITE WHERE：
    - OVERWRITE ALL 用查询结果替换整个现有数据源。
    - OVERWRITE WHERE 删除与你所设条件匹配的时间段。条件基于 `__time` 列，格式为 `__time [< > = <= >=] TIMESTAMP`。多个条件之间可以使用 AND、OR 和 NOT 连接，且包含所指定的时间戳。OVERWRITE 中不允许使用其他表达式或函数。
4. 指定用于替换的实际数据的子句。
5. [PARTITIONED BY](#partitioned-by) 子句，例如 `PARTITIONED BY DAY`。
6. 可选的 [CLUSTERED BY](#clustered-by) 子句。

更多信息请参阅[使用 REPLACE 覆盖数据](concepts.md#overwrite-data-with-replace)。

### `PARTITIONED BY` {#partitioned-by}

[INSERT](#insert) 和 [REPLACE](#replace) 必须包含 `PARTITIONED BY <time granularity>` 子句。详细信息请参阅[分区](concepts.md#partitioning-by-time)。

支持以下粒度参数：

- 时间单位关键字：`HOUR`、`DAY`、`MONTH` 或 `YEAR`。等价于 `FLOOR(__time TO TimeUnit)`。
- 以 ISO 8601 周期字符串表示的时间单位：`'PT1H'`、`'P1D'` 等（Druid 26.0 及更高版本）。
- `TIME_FLOOR(__time, 'granularity_string')`，其中 granularity_string 是下面列出的 ISO 8601 周期之一。第一个参数必须是 `__time`。
- `FLOOR(__time TO TimeUnit)`，其中 `TimeUnit` 是 [FLOOR 函数](../querying/sql-scalar.md#date-and-time-functions)支持的任意单位。第一个参数必须是 `__time`。
- `ALL` 或 `ALL TIME`，它会将所有数据放入同一个时间块，从而实际上禁用了时间分区。要在 `INSERT` 或 `REPLACE` 查询的最外层使用 LIMIT 或 OFFSET，必须将 `PARTITIONED BY` 设置为 `ALL` 或 `ALL TIME`。

早期版本中，要指定关键字以外的粒度，必须使用 `TIME_FLOOR` 写法。
在当前版本中，字符串常量提供了一种更简单的等效方式。

`TIME_FLOOR` 和字符串常量支持以下 ISO 8601 周期：

- PT1S
- PT1M
- PT5M
- PT10M
- PT15M
- PT30M
- PT1H
- PT6H
- P1D
- P1W*
- P1M
- P3M
- P1Y

字符串常量也可以使用上面提到的任意关键字：

- `HOUR` - 与 `'PT1H'` 相同
- `DAY` - 与 `'P1D'` 相同
- `MONTH` - 与 `'P1M'` 相同
- `YEAR` - 与 `'P1Y'` 相同
- `ALL TIME`
- `ALL` - `ALL TIME` 的别名

示例：

```SQL
-- Keyword
PARTITIONED BY HOUR

-- String literal
PARTITIONED BY 'HOUR'

-- ISO 8601 period
PARTITIONED BY 'PT1H'

-- TIME_FLOOR function
PARTITIONED BY TIME_FLOOR(__time, 'PT1H')
```

有关分区的更多信息，请参阅[分区](concepts.md#partitioning-by-time)。<br /><br />
*请避免按周（`P1W`）分区，因为周与月、年无法整齐对齐，以后很难再按更粗的粒度进行分区。

### `CLUSTERED BY` {#clustered-by}

对于 [INSERT](#insert) 和 [REPLACE](#replace)，`CLUSTERED BY <column list>` 子句是可选的。它接受一组列名或表达式。

该列列表用于时间块内段的[二级分区](../ingestion/partitioning.md#secondary-partitioning)，以及段内行的[排序](../ingestion/partitioning.md#sorting)。在排序时，Druid 会隐式地将 `__time` 添加到 `CLUSTERED BY` 列列表的最前面，除非将 [`forceSegmentSortByTime`](#context-parameters) 设置为 `false`（这是一项实验性功能，详细信息请参阅[排序](../ingestion/partitioning.md#sorting)）。

有关聚簇的更多信息，请参阅[聚簇](concepts.md#clustering)。

<a name="context"></a>

## 上下文参数 {#context-parameters}

多阶段查询任务引擎支持 [SQL 上下文参数](../querying/sql-query-context.md)，同时也支持本节介绍的专用上下文参数。你可以使用这些参数调整 Druid 执行查询的方式。

可以在 SELECT、INSERT 或 REPLACE 语句中指定上下文参数。

有关配置查询上下文参数的详细说明，请参阅[设置查询上下文](../querying/query-context.md)。

下表列出了 MSQ 任务引擎的上下文参数：

| 参数 | 描述 | 默认值 |
|---|---|---|
| `maxNumTasks` | SELECT、INSERT、REPLACE<br /><br />要启动的任务总数上限，包括 controller 任务。该设置的最小值为 2：一个 controller 和一个 worker。所有任务都必须能够同时启动；否则，查询会在大约 10 分钟后返回 `TaskStartTimeout` 错误码。<br /><br />也可以写作 `numTasks`。如果两者同时存在，以 `maxNumTasks` 为准。 | 2 |
| `taskAssignment` | SELECT、INSERT、REPLACE<br /><br />决定使用多少个任务。可选值包括：<ul><li>`max`：在不超过 `maxNumTasks` 的前提下，使用尽可能多的任务。</li><li>`auto`：当可以通过目录列举确定文件大小时（例如本地文件、S3、GCS、HDFS），在每个任务不超过 512 MiB 或 10,000 个文件的前提下使用尽可能少的任务，除非为了不超过 `maxNumTasks` 而必须突破这些限制。计算文件大小时使用加权大小，即会考虑文件格式以及所用的压缩格式（如果有）。当无法通过目录列举确定文件大小时（例如 http），其行为与 `max` 相同。</li></ul> | `max` |
| `finalizeAggregations` | SELECT、INSERT、REPLACE<br /><br />决定返回的聚合类型。如果为 true，Druid 会对直接出现在查询结果中的复杂聚合结果进行最终化。如果为 false，Druid 返回聚合的中间类型而不是最终化类型。该参数在摄取时很有用，可以将 sketch 直接存储到 Druid 表中。有关聚合的更多信息，请参阅 [SQL 聚合函数](../querying/sql-aggregations.md)。 | `true` |
| `arrayIngestMode` | INSERT、REPLACE<br /><br /> 控制 ARRAY 类型的值在 Druid 段中的存储方式。设置为 `array`（为符合 SQL 标准，推荐使用）时，Druid 会将所有 ARRAY 类型的值存储在 [ARRAY 类型的列](../querying/arrays.md)中，并且同时支持存储 VARCHAR 数组和数值类型数组。设置为 `mvd`（默认值，用于向后兼容）时，Druid 只支持 VARCHAR 类型的数组，并将其存储为[多值字符串列](../querying/multi-value-dimensions.md)。更多详细信息请参阅[数组](../querying/arrays.md)页面中的 [`arrayIngestMode`]。 | `mvd`（用于向后兼容；为符合 SQL 标准，推荐使用 `array`）|
| `sqlJoinAlgorithm` | SELECT、INSERT、REPLACE<br /><br />JOIN 使用的算法。使用 `broadcast`（默认值）表示广播哈希连接，使用 `sortMerge` 表示排序合并连接。该参数会影响查询中的所有 JOIN 操作。它只是对 MSQ 引擎的提示，查询中的实际连接方式可能与指定的不同。更多详细信息请参阅[连接](#joins)。 | `broadcast` |
| `maxRowsInMemory` | INSERT 或 REPLACE<br /><br />生成段的过程中，刷写到磁盘之前一次在内存中存放的最大行数。非 INSERT 查询会忽略该参数。大多数情况下请使用默认值。如果遇到与内存使用相关的[已知问题](./known-issues.md)，可能需要覆盖默认值。 | 100,000 |
| `rowsInMemory` | INSERT 或 REPLACE<br /><br />`maxRowsInMemory` 的另一种写法。如果设置了 `maxRowsInMemory`，则忽略该参数。 | 100,000 |
| `segmentSortOrder` | INSERT 或 REPLACE<br /><br />通常，Druid 在单个段内先按 `__time` 对行排序，再按 [CLUSTERED BY](#clustered-by) 子句排序。设置 `segmentSortOrder` 后，Druid 改用该上下文参数指定的顺序。列列表可以用逗号分隔的值提供，也可以用字符串形式的 JSON 数组提供。<br />< br/>例如，某个 INSERT 查询使用 `CLUSTERED BY country`，并将 `segmentSortOrder` 设置为 `__time,city,country`。在每个时间块内，Druid 根据 `country` 将行分配到各个段，然后在每个段内先按 `__time`、再按 `city`、最后按 `country` 对行排序。 | 空列表 |
| `forceSegmentSortByTime` | INSERT 或 REPLACE<br /><br />设置为 `true`（默认值）时，Druid 在确定单个段的排序顺序时，会将 `__time` 添加到 [CLUSTERED BY](#clustered-by) 的最前面。如果提供了 `segmentSortOrder`，Druid 还要求它以 `__time` 开头。<br /><br />设置为 `false` 时，Druid 仅使用 [CLUSTERED BY](#clustered-by) 确定单个段的排序顺序，也不要求 `segmentSortOrder` 以 `__time` 开头。将该参数设置为 `false` 是一项实验性功能，详细信息请参阅[排序](../ingestion/partitioning.md#sorting)。 | `true` |
| `maxParseExceptions`| SELECT、INSERT、REPLACE<br /><br />执行查询时允许忽略的解析异常的最大数量，超过后查询会以 `TooManyWarningsFault` 终止。要忽略所有解析异常，请将该值设置为 -1。 | 0 |
| `rowsPerSegment` | INSERT 或 REPLACE<br /><br />每个段的目标行数。每个段的实际行数可能略高于或低于该值。大多数情况下请使用默认值。有关每个段行数大小的一般信息，请参阅[段大小优化](../operations/segment-optimization.md)。 | 3,000,000 |
| `indexSpec` | INSERT 或 REPLACE<br /><br />生成段时使用的 [`indexSpec`](../ingestion/ingestion-spec.md#indexspec)，可以是 JSON 字符串或对象。有关为 `indexSpec` 配置前缀编码的详细信息，请参阅[前缀编码](../ingestion/ingestion-spec.md#front-coding)。 | 请参阅 [`indexSpec`](../ingestion/ingestion-spec.md#indexspec)。 |
| `durableShuffleStorage` | SELECT、INSERT、REPLACE <br /><br />是否为 shuffle 网格使用持久存储。要使用该功能，请在服务器级别通过 `druid.msq.intermediate.storage.enable=true` 配置持久存储。如果未配置这些属性，任何上下文变量 `durableShuffleStorage=true` 的查询都会因配置错误而失败。 <br /><br /> | `false` |
| `faultTolerance` | SELECT、INSERT、REPLACE<br /><br /> 是否开启容错模式。失败的 worker 会根据[限制](#limits)进行重试。当 `durableShuffleStorage` 显式设置为 false 时不能使用。 | `false` |
| `selectDestination` | SELECT<br /><br /> 控制 SELECT 查询最终结果的写入位置。<br />使用 `taskReport`（默认值）将 SELECT 结果写入任务报告。<b> 这种方式不具备可扩展性，因为结果很大时任务报告的体积会急剧膨胀。</b> <br/>使用 `durableStorage` 将结果写入持久存储位置。<b>对于较大的结果集，建议使用 `durableStorage`。</b>要配置持久存储，请参阅[持久存储](#durable-storage)一节。 | `taskReport` |
| `waitUntilSegmentsLoad` | INSERT、REPLACE<br /><br /> 如果设置该参数，摄取查询会等待生成的段加载完成后再退出；否则摄取查询不等待直接退出。设置该标志后，任务报告和实时报告中会包含段加载状态的信息。这可以确保摄取退出后发起的任何查询都包含本次摄取的结果。缺点是 controller 任务会一直等待，直到段加载完成。 | `false` |
| `includeSegmentSource` | SELECT、INSERT、REPLACE<br /><br /> 控制除深度存储中的段以外，还要从哪些来源查询结果。可以是 `NONE` 或 `REALTIME`。如果该值为 `NONE`，则只从深度存储下载非实时（已发布且已使用）的段。如果该值为 `REALTIME`，结果中还会包含来自实时任务的数据。如果写入的数据源与读取的数据源相同，则不能使用 `REALTIME`。| `NONE` |
| `rowsPerPage` | SELECT<br /><br />每页的目标行数。每页的实际行数可能略高于或低于该值。大多数情况下请使用默认值。<br /> 仅当 `selectDestination` 设置为 `durableStorage` 时，该属性才会生效。 | 100000 |
| `skipTypeVerification` | INSERT 或 REPLACE<br /><br />在查询校验期间，Druid 会校验同一列中没有混用[字符串数组](../querying/arrays.md)和[多值维度](../querying/multi-value-dimensions.md)。如果你有意从其中一种迁移到另一种，可以使用该上下文参数禁用类型校验。<br /><br />列列表可以用逗号分隔的值提供，也可以用字符串形式的 JSON 数组提供。| 空列表 |
| `failOnEmptyInsert` | INSERT 或 REPLACE<br /><br /> 设置为 false（默认值）时，没有生成任何输出行的 INSERT 查询不执行任何操作，而没有生成任何输出行的 REPLACE 查询会删除与 OVERWRITE 子句匹配的所有数据。设置为 true 时，没有生成任何输出行的摄取查询会抛出 `InsertCannotBeEmpty` 错误。 | `false` |
| `storeCompactionState` | REPLACE<br /><br /> 设置为 true 时，REPLACE 查询会在每个段的元数据中存储一个 `lastCompactionState` 字段，记录创建该段时使用的各种规范。之后的压缩作业会跳过 `lastCompactionState` 与期望压缩状态相匹配的段。其作用与任务上下文标志 [`storeCompactionState`](../ingestion/tasks.md#context-parameters) 相同。 | `false` |
| `removeNullBytes` | SELECT、INSERT 或 REPLACE<br /><br /> MSQ 引擎无法处理字符串中的空字节，如果在源数据中遇到空字节，会抛出 `InvalidNullByteFault`。如果将该参数设置为 true，MSQ 引擎在读取数据时会移除字符串字段中的空字节。 | `false` |
| `includeAllCounters` | SELECT、INSERT 或 REPLACE<br /><br />是否包含 Druid 31 及更高版本中新增的计数器。这是一个向后兼容选项，在从 Druid 31 之前的版本进行滚动升级期间必须设置为 `false`。 | `true` |
| `maxFrameSize` | SELECT、INSERT 或 REPLACE<br /><br />MSQ 引擎内部用于数据传输的帧（frame）大小。除非行非常大，否则通常无需修改。 | `1000000` (1 MB) |
| `maxInputFilesPerWorker` | SELECT、INSERT、REPLACE<br /><br />每个 worker 的输入文件或段的最大数量。如果单个 worker 需要读取的文件数超过该值，查询会以 `TooManyInputFiles` 错误失败。此时，如果任务有足够的内存处理更多文件，可以提高该限制；也可以通过增大 `maxNumTasks` 增加 worker，或将查询拆分为处理较少文件的多个小查询。 | 10,000 |
| `backgroundFetchExternalFiles` | SELECT、INSERT、REPLACE<br /><br />控制 worker 如何读取 [`EXTERN`](#extern-function) 引用的云存储文件（例如 `s3`、`gs`、`azure`）。为 `true`（默认值）时，每个 worker 会在可能的情况下先异步获取输入文件再读取。这样下载与处理可以重叠进行，在读取大量文件时通常能提高吞吐量。否则，worker 会在处理每个文件时直接从云存储流式读取该文件。<br /><br />对于使用 `prefix` 的输入源，或请求了[系统字段](../ingestion/input-sources.md)的输入源，该设置不起作用。 | `true` |
| `maxPartitions` | SELECT、INSERT、REPLACE<br /><br />任意单个阶段的最大输出分区数。对于 INSERT 或 REPLACE 查询，该参数控制可生成的最大段数。如果查询会超过该限制，则以 `TooManyPartitions` 错误失败。如有需要，可以提高该限制、将查询拆分为多个小查询，或者（通过 `rowsPerSegment`）使用更大的目标段大小。 | 25,000 |
| `maxThreads` | SELECT、INSERT 或 REPLACE<br /><br />用于处理的最大线程数。仅当该值大于零且小于根据系统配置得出的默认线程数时才生效；否则会被忽略，worker 使用默认线程数。 | 未设置（使用默认线程数） |

## 连接 {#joins}

多阶段查询中的连接根据[上下文参数](#context-parameters) `sqlJoinAlgorithm` 的设置，使用以下两种算法之一：

- [`broadcast`](#broadcast)（默认）
- [`sortMerge`](#sort-merge)。

如果省略该上下文参数，MSQ 任务引擎将使用广播连接，因为它是默认的连接算法。该上下文参数作用于整条 SQL 语句，因此不能在同一个查询中混用不同的连接算法。

`sqlJoinAlgorithm` 是给规划器的提示，要求以指定方式执行连接。如果规划器事先推断出指定的算法会损害连接性能，可以决定忽略该提示。不过目前这种智能判断非常有限，大多数情况下都会遵循所设置的 `sqlJoinAlgorithm`，因此用户应当合理设置该参数。请事先参考[广播](#broadcast)连接和[排序合并](#sort-merge)连接各自的优缺点，确定使用哪种连接。

### 广播 {#broadcast}

多阶段查询的默认连接算法是广播哈希连接，它与[原生查询执行连接](../querying/query-execution.md#join)的方式类似。

要使用广播连接，可以省略 `sqlJoinAlgorithm`，或将其设置为 `broadcast`。

在广播连接中，所有相邻的连接都会被扁平化为一种结构：其中有一个“基础”输入（最左下方的那个）和其他叶子输入（其余的输入）。接着，作为连接输入的所有子查询（无论是基础输入还是其他叶子输入）都会被规划为独立的阶段。然后，所有非基础叶子输入都作为广播输入连接到“基础”阶段。

所有这些非基础叶子输入加在一起，不得超过[广播表占用的限制](#limits)。基础（最左侧）输入的大小则没有限制。

`broadcast` 仅支持 LEFT JOIN、INNER JOIN 和 CROSS JOIN。

如果存在连接条件，则必须是等值条件。连接条件不是必需的，例如 `CROSS JOIN` 和逗号连接就不需要连接条件。

下面的示例包含一条连接链，其中 `orders` 是基础输入，而 `products` 和 `customers` 是非基础叶子输入。广播输入（`products` 和 `customers`）必须在广播表占用的限制之内，而基础输入 `orders` 的大小可以不受限制。

该查询读取 `products` 和 `customers`，然后将两者都广播到读取 `orders` 的阶段。该阶段将广播输入（`products` 和 `customers`）加载到内存中，并逐行遍历 `orders`。结果经过聚合后写入表 `orders_enriched`。

```sql
REPLACE INTO orders_enriched
OVERWRITE ALL
SELECT
  orders.__time,
  products.name AS product_name,
  customers.name AS customer_name,
  SUM(orders.amount) AS amount
FROM orders
LEFT JOIN products ON orders.product_id = products.id
LEFT JOIN customers ON orders.customer_id = customers.id
GROUP BY 1, 2
PARTITIONED BY HOUR
CLUSTERED BY product_name
```

### 排序合并 {#sort-merge}

你可以使用排序合并连接算法，以牺牲性能为代价提高查询的可扩展性。如果你的目标是性能，请考虑使用[广播连接](#broadcast)。在很多场景下，广播连接会返回 [`BroadcastTablesTooLarge`](#error-codes) 错误，而排序合并连接却能成功执行。

要使用排序合并连接算法，请将上下文参数 `sqlJoinAlgorithm` 设置为 `sortMerge`。

在排序合并连接中，每个两两连接都会被规划为一个独立的阶段，该阶段有两个输入。这两个输入会基于相同的键使用哈希分区进行分区和排序。

使用排序合并算法时，请注意以下几点：

- 两个输入的总大小都没有限制，因此排序合并非常适合连接两个大型输入，或对一个大型输入进行自连接。

- 每个键关联的数据量有限制。如果连接的*两侧*都超过了该限制，查询会返回 [`TooManyRowsWithSameKey`](#error-codes) 错误。如果只有一侧超过限制，则不会返回该错误。

- 连接条件是可选的，但如果存在，则必须是等值条件。例如，`CROSS JOIN` 和逗号连接不需要连接条件。

- `sortMerge` 支持所有连接类型：LEFT、RIGHT、INNER、FULL 和 CROSS。

下面的查询运行一个排序合并连接阶段，该阶段接受以下输入：
* 按 `user_id` 分区的 `eventstream`
* 按 `id` 分区的 `users`

两个输入的大小都没有限制。
SET 命令为 `sqlJoinAlgorithm` 上下文参数赋值，使 Druid 对该查询使用排序合并连接算法。

```sql
SET sqlJoinAlgorithm='sortMerge';
REPLACE INTO eventstream_enriched
OVERWRITE ALL
SELECT
  eventstream.__time,
  eventstream.user_id,
  eventstream.event_type,
  eventstream.event_details,
  users.signup_date AS user_signup_date
FROM eventstream
LEFT JOIN users ON eventstream.user_id = users.id
PARTITIONED BY HOUR
CLUSTERED BY user
```

## 持久存储 {#durable-storage}

基于 SQL 的摄取支持使用持久存储临时存放中间文件。启用持久存储可以提高可靠性。更多信息请参阅[持久存储](../operations/durable-storage.md)。

### 持久存储配置 {#durable-storage-configurations}

Amazon S3 存储、Microsoft&circledR; Azure Blob Storage 和 Google Cloud Storage 都支持持久存储。
有一些通用配置，无论使用哪种存储服务都会控制持久存储的行为。除这些通用配置外，还有一些 S3 和 Azure 专用的属性。

用于配置持久存储行为的通用属性

|参数          | 是否必需 | 描述          | 默认值 | 
|--|--|--|--|
|`druid.msq.intermediate.storage.enable`  | 是 |  是否为集群启用持久存储。设置为 true 即可启用持久存储。有关启用持久存储的更多信息，请参阅[持久存储](../operations/durable-storage.md)。 | false | 
|`druid.msq.intermediate.storage.type` |  是 | 要使用的存储类型。S3 设置为 `s3`，Azure 设置为 `azure`，Google 设置为 `google` | n/a |
|`druid.msq.intermediate.storage.tempDir`| 是 |  本地磁盘上的目录路径，用于存放上传和下载数据时所需的临时文件。如果 Indexer 或 MiddleManager 上未配置该属性，则默认使用任务临时目录。 | n/a |
|`druid.msq.intermediate.storage.maxRetry` |  否 | S3 API 调用的最大尝试次数，用于避免因瞬时错误导致的失败。 | 10 |
|`druid.msq.intermediate.storage.chunkSize` | 否 | 临时存放在 `druid.msq.intermediate.storage.tempDir` 中的每个分块的大小。分块大小必须介于 5 MiB 和 5 GiB 之间。分块越大，对持久存储的 API 调用次数越少，但存放临时分块所需的磁盘空间也越多。如果未提供该值，Druid 默认使用 100MiB。| 100MiB | 

要使用 S3 或 Google 作为持久存储，还需要配置以下属性：

|参数          | 是否必需 | 描述  | 默认值 |
|-------------------|----------------------------------------|----------------------| --|
|`druid.msq.intermediate.storage.bucket` | 是 | 上传和下载文件所用的 S3 或 Google 存储桶 | n/a |
|`druid.msq.intermediate.storage.prefix` | 是 | 添加在所有上传到存储桶的路径之前的路径，用于为连接器的文件划分命名空间。请为前缀提供唯一值，不要在不同集群之间共用同一个前缀。如果该位置包含其他文件或目录，它们也可能会被清理掉。  | n/a | 

要使用 Azure 作为持久存储，还需要配置以下属性：

|参数          | 是否必需  | 描述          | 默认值 |
|-------------------|----------------------------------------|----------------------| - |
|`druid.msq.intermediate.storage.container` | 是 | 上传和下载文件所用的 Azure 容器。  | n/a |
|`druid.msq.intermediate.storage.prefix` | 是 | 添加在所有上传到容器的路径之前的路径，用于为连接器的文件划分命名空间。请为前缀提供唯一值，不要在不同集群之间共用同一个前缀。如果该位置包含其他文件或目录，它们也可能会被清理掉。 | n/a |

### 持久存储清理器配置 {#durable-storage-cleaner-configurations}

持久存储会在远程存储上创建文件，当作业不再需要这些文件时，它们会被清理。但是，如果因故障导致任务意外退出，这些文件可能不会被清理。
你可以配置 Overlord，使其在任务完成且不再需要这些中间文件后定期清理它们。要清理哪些文件由你配置的存储前缀决定。任何与存储前缀路径匹配的文件都可能被清理，而不仅仅是不再需要的中间文件。

使用以下配置控制清理器：

|参数  | 是否必需  | 描述 | 默认值 | 
|--|--|--|--|
|`druid.msq.intermediate.storage.cleaner.enabled`|  否 | 是否为集群启用持久存储清理器。  | false |
|`druid.msq.intermediate.storage.cleaner.delaySeconds`| 否 | 持久存储清理器在上一次运行之后，间隔多久（以秒为单位）再清理文件。  | 86400 | 


## 限制 {#limits}

了解 MSQ 任务引擎的各项限制，有助于排查遇到的[错误](#error-codes)。许多错误都是因为达到了某项限制而产生的。

下表列出了查询限制：

| 限制 | 值 | 超出时的错误 |
|---|---|---|
| 写入帧的单行大小。行写入帧后的大小可能与原始行大小不同。可通过 [`maxFrameSize`](#context) 配置。 | 1 MB | `RowTooLarge` |
| 摄取期间遇到的段粒度时间块数量。 | 5,000 | `TooManyBuckets`|
| 每个 worker 的输入文件/段数量。可通过 [`maxInputFilesPerWorker`](#context) 配置。 | 10,000 | `TooManyInputFiles`|
| 任意单个阶段的输出分区数量，即摄取期间生成的段数量。可通过 [`maxPartitions`](#context) 配置。 | 25,000 | `TooManyPartitions`|
| 任意单个阶段的输出列数量。 | 2,000 | `TooManyColumns`|
| 一个阶段中可以出现的聚簇列（cluster by 列）数量 | 1,500 | `TooManyClusteredByColumns` |
| 任意单个阶段的 worker 数量。 | 硬限制为 1,000。取决于内存的软限制可能更低。 | `TooManyWorkers`|
| 广播表占用的最大内存。 | 每个[处理器内存包](concepts.md#memory-usage)的 30%。 | `BroadcastTablesTooLarge` |
| 排序合并连接期间缓冲数据占用的最大内存。仅当 `sqlJoinAlgorithm` 为 `sortMerge` 时适用。 | 10 MB | `TooManyRowsWithSameKey` |
| 单个窗口分区中物化的行数。可通过 `maxRowsMaterializedInWindow` 配置。 | 100,000 | `TooManyRowsInAWindow` |
| 每个 worker 的最大重新启动尝试次数。初次运行不算重新启动。在作业失败之前，worker 最多会被启动 1 + `workerRelaunchLimit` 次。 | 2 | `TooManyAttemptsForWorker` |
| 一个作业在所有 worker 上的最大重新启动尝试次数。 | 100 | `TooManyAttemptsForJob` |
<a name="errors"></a>

## 错误码 {#error-codes}

下表介绍了你可能在 `multiStageQuery.payload.status.errorReport.error.errorCode` 字段中遇到的错误码：

| 代码 | 含义 | 附加字段 |
|---|---|---|
| `BroadcastTablesTooLarge` | 连接右侧使用的广播表大小超过了 worker 任务中为其预留的内存。<br /><br />请尝试增加 Peon 内存，或减小广播表的大小。 | `maxBroadcastTablesSize`：为广播表预留的内存，以字节为单位。 |
| `Canceled`| 查询已被取消。常见的取消原因：<br /><br /><ul><li>用户通过 `/druid/indexer/v1/task/{taskId}/shutdown` API 主动关闭了 controller 任务。</li><li>运行 controller 任务的服务器进程重启或发生故障。</li></ul>| |
| `CannotParseExternalData`| worker 任务无法解析来自外部数据源的数据。 | `errorMessage`：解析失败原因的更多详细信息。 |
| `ColumnNameRestricted`| 查询使用了受限的列名。 | `columnName`：受限的列名。 |
| `ColumnTypeNotSupported` | 不支持该列类型。可能的原因：<br /> <br /><ul><li>不支持写入或读取某种特定的列类型。</li><li>查询尝试使用帧格式不支持的列类型。ARRAY 类型会出现这种情况，因为帧尚未实现对 ARRAY 类型的支持。</li></ul> | `columnName`：类型不受支持的列名。<br /> <br />`columnType`：未知的列类型。 |
| `DruidException` | 发生了带有结构化信息（例如代码、角色和类别）的错误，且不属于其他任何类别。 | `druidErrorCode`：更具体的错误码。<br /><br />`persona`：目标角色。<br /><br />`category`：错误类别。<br /><br />`context`：附加上下文。 |
| `DurableStorageConfiguration` | 启用了持久存储模式，但配置不正确。请查阅有关如何启用持久存储模式的文档。 | `message`：配置错误的详细信息。 |
|`InsertCannotAllocateSegment`| 由于与现有段或待处理段冲突，controller 任务无法分配新的段 ID。此类冲突的常见原因：<br /> <br /><ul><li>尝试在同一数据源的相同时间间隔内混用不同的粒度。</li><li>之前的摄取使用了不可扩展的分片规范。</li></ul> <br /> <br /> 请使用 REPLACE 覆盖现有数据；或者，如果错误中包含 `allocatedInterval`，也可以使用其中提到的粒度重新运行 INSERT 作业，以追加到现有数据。请注意，使用 INSERT 追加到现有数据并非总是可行，只有在存在 `allocatedInterval` 时才能这样做。 | `dataSource`<br /> <br />`interval`：尝试分配新段的时间间隔。<br /> <br /> `allocatedInterval`：Overlord 分配的错误时间间隔，可能为 null |
|`InsertCannotBeEmpty`| 当 `failOnEmptyInsert` 查询上下文设置为 true 时，INSERT 或 REPLACE 查询没有生成任何输出行。`failOnEmptyInsert` 默认为 false，此时没有生成任何输出行的 INSERT 查询不执行任何操作，而没有生成任何输出行的 REPLACE 查询会删除与 OVERWRITE 子句匹配的所有数据。 | `dataSource` |
| `InsertLockPreempted` | INSERT 或 REPLACE 查询被优先级更高的摄取作业（例如实时摄取任务）取消。 | |
| `InsertTimeNull` | INSERT 或 REPLACE 查询在 `__time` 字段中遇到了 null 时间戳。<br /><br />如果对无法解析的时间戳使用 `TIME_PARSE(timestamp) AS __time` 之类的表达式，就可能出现这种情况（[`TIME_PARSE`](../querying/sql-scalar.md#date-and-time-functions) 在无法解析时间戳时返回 null）。此时，请尝试使用其他函数或模式解析时间戳。或者，如果时间戳确实可能为 null，可以考虑使用 [`COALESCE`](../querying/sql-scalar.md#other-scalar-functions) 提供默认值。一种选择是 [`CURRENT_TIMESTAMP`](../querying/sql-scalar.md#date-and-time-functions)，它表示作业的开始时间。|
| `InsertTimeOutOfBounds`| REPLACE 查询生成的时间戳超出了 OVERWRITE WHERE 子句中 TIMESTAMP 参数的范围。<br /> <br />为避免该错误，请确认你指定的范围有效。 | `interval`：越界时间戳所对应的时间块间隔 |
| `InvalidField`| 写入字段时遇到错误。 | `error`：遇到的错误。<br /><br /> `source`：错误的来源。<br /><br /> `rowNumber`：发生错误的行号（从 1 开始）。<br /><br /> `column`：发生错误的列。 |
| `InvalidNullByte`| 字符串列中包含空字节。字符串中不允许出现空字节。 |`source`：包含空字节的来源 <br /><br /> `rowNumber`：包含空字节的行号（从 1 开始） <br /><br /> `column`：包含空字节的列 <br /><br /> `value`：包含空字节的实际字符串 <br /><br /> `position`：空字节出现的位置（从 1 开始）|
| `QueryNotSupported`| QueryKit 无法将提供的原生查询转换为多阶段查询。<br /> <br />如果查询使用了不受支持的功能（例如 GROUPING SETS），就可能出现这种情况。 | |
| `RowTooLarge`| 查询尝试处理的行过大，无法写入单个帧。有关帧大小的具体限制，请参阅[限制](#limits)表。请注意，由于写入帧时需要考虑对齐，实际有效的最大行大小比最大帧大小要小。 | `maxFrameSize`：帧大小的限制。 |
| `TaskStartTimeout` | 在最后一次成功启动 worker 之后的 `timeout` 秒内，`totalTasks` 个 worker 任务中有 `pendingTasks` 个无法启动。<br /><br />可能是可用的槽不足，无法同时启动所有 worker 任务。请尝试使用较小的 [`maxNumTasks`](#context-parameters) 值将查询拆分为较小的部分。另一种方法是增加容量。 | `pendingTasks`：尚未启动的任务数。<br /><br />`totalTasks`：尝试启动的任务数。<br /><br />`timeout`：被超出的超时时间，以毫秒为单位。 |
| `TooManyAttemptsForJob` | 所有 worker 的重新启动尝试总次数超过了最大重新启动尝试次数限制。具体限制请参阅[限制](#limits)表。 | `maxRelaunchCount`：[限制](#limits)一节中定义的所有 worker 的最大重新启动次数。<br /><br /> `currentRelaunchCount`：该作业在所有 worker 上的当前重新启动计数。<br /><br /> `taskId`：最近一个失败任务的 ID <br /> <br /> `rootErrorMessage`：最近一个失败任务的错误消息。|
| `TooManyAttemptsForWorker`| worker 超过了[限制](#limits)一节中定义的最大重新启动尝试次数。 |`maxPerWorkerRelaunchCount`：[限制](#limits)一节中定义的每个 worker 允许的最大重新启动次数。<br /><br /> `workerNumber`：任务失败的 worker 编号 <br /><br /> `taskId`：最近一个失败任务的 ID <br /> <br /> `rootErrorMessage`：最近一个失败任务的错误消息。|
| `TooManyBuckets` | 超过了一个阶段的最大分区桶数量（5,000 个分区桶）。<br />< br />对于 INSERT 和 REPLACE 查询，每个 [`PARTITIONED BY`](#partitioned-by) 时间块都会创建分区桶。出现该错误最常见的原因是 `PARTITIONED BY` 相对于你的数据而言过于细碎。 | `maxBuckets`：分区桶数量的限制。 |
| `TooManyInputFiles` | 超过了每个 worker 的最大输入文件或段数量（10,000 个文件或段）。<br /><br />如果达到该限制，请考虑增加 worker，或将查询拆分为多个小查询，使每个查询处理较少的文件或段。 | `numInputFiles`：该阶段的输入文件/段总数。<br /><br />`maxInputFiles`：每个阶段中每个 worker 的最大输入文件/段数量。<br /><br />`minNumWorker`：成功运行所需的最少 worker 数量。 |
| `TooManyPartitions`| 超过了一个阶段的最大分区数量（25,000 个分区）。<br /><br />生成大量段的 INSERT 或 REPLACE 语句可能会出现这种情况，因为每个段都与一个分区相关联。如果达到该限制，请考虑将 INSERT 或 REPLACE 语句拆分为多个较小的语句，使每条语句处理的数据更少。 | `maxPartitions`：被超出的分区数量限制 |
| `TooManyClusteredByColumns` | 超过了一个阶段的最大聚簇列数量（1,500 列）。<br /><br />在 `CLUSTERED BY`、`ORDER BY` 或 `GROUP BY` 中使用大量列时可能会出现这种情况。 | `numColumns`：请求的列数。<br /><br />`maxColumns`：被超出的列数限制。`stage`：超出限制的阶段编号<br /><br /> |
| `TooManyRowsWithSameKey` | 某个键对应的行数在连接两侧都超过了最大缓冲字节数。具体限制请参阅[限制](#limits)表。仅在使用排序合并连接算法执行连接时出现。 | `key`：行数很多的键。<br /><br />`numBytes`：已缓冲的字节数，可能包含其他键。<br /><br />`maxBytes`：最大缓冲字节数。 |
| `TooManyRowsInAWindow` | 单个窗口分区中物化的行数过多。请尝试使用基数更高的 `PARTITION BY` 列作为窗口、改变查询结构，或通过 `maxRowsMaterializedInWindow` 查询上下文参数提高限制。 | `numRows`：遇到的行数。<br /><br />`maxRows`：允许的最大行数。 |
| `TooManySegmentsInTimeChunk` | 在单个时间块中请求生成的段过多。请尝试拆分查询，或通过 `maxNumSegments` 查询上下文参数提高限制。 | `timeChunk`：超出限制的时间块。<br /><br />`numSegments`：请求的段数。<br /><br />`maxNumSegments`：允许的最大段数。<br /><br />`segmentGranularity`：段粒度。 |
| `TooManyColumns` | 超过了一个阶段的最大列数（2,000 列）。 | `numColumns`：请求的列数。<br /><br />`maxColumns`：被超出的列数限制。 |
| `TooManyWarnings` | 超过了某一类型警告的最大允许数量。 | `rootErrorCode`：超出限制的异常所对应的错误码。<br /><br />`maxWarnings`：对应 `rootErrorCode` 允许的最大警告数量。 |
| `TooManyWorkers`| 超过了同时运行的 worker 的最大数量。更多详细信息请参阅[限制](#limits)表。 | `workers`：超出硬限制或软限制的同时运行的 worker 数量。如果有多个阶段同时运行，该值可能大于任意单个阶段的 worker 数量。<br /><br />`maxWorkers`：被超出的 worker 硬限制或软限制。如果该值低于硬限制（1,000 个 worker），可以通过为每个任务增加内存来提高该限制。 |
| `NotEnoughMemory` | 内存不足，无法启动阶段。 | `suggestedServerMemory`：建议为指定进程分配的内存字节数。<br /><br />`serverMemory`：单个进程可用的内存字节数。<br /><br />`usableMemory`：单个进程实际可使用的内存字节数。<br /><br />`serverWorkers`：单个进程中运行的 worker 数量。<br /><br />`serverThreads`：单个进程中的线程数。 |
| `NotEnoughTemporaryStorage` | 配置的临时存储不足，无法启动阶段。该限制由属性 `druid.indexer.task.tmpStorageBytesPerTask` 设置。要解决该问题，请将该属性提高到建议的最小值。| `suggestedMinimumStorage`：建议为指定进程分配的临时存储空间字节数。<br /><br />`configuredTemporaryStorage`：当前配置的存储字节数。 |
| `WorkerFailed` | worker 任务意外失败。 | `errorMsg`<br /><br />`workerTaskId`：worker 任务的 ID。 |
| `WorkerRpcFailed` | 对 worker 任务的远程过程调用失败，且无法恢复。 | `workerTaskId`：worker 任务的 ID |
| `UnknownError` | 所有其他错误。 | `message` |
