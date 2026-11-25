---
title: "基于 SQL 的摄取概念"
sidebar_label: "关键概念"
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

# 基于 SQL 的摄取概念

本页介绍使用[多阶段查询（MSQ）任务引擎](../multi-stage-query/index.md)进行基于 SQL 的批量摄取。请参考[摄取方法](../ingestion/index.md#batch)表格，确定哪种摄取方法适合你。

## 多阶段查询任务引擎 {#multi-stage-query-task-engine}

MSQ 任务引擎在索引服务中以批量任务的形式执行 SQL 语句，这些任务运行在 [Middle Manager](../design/architecture.md#druid-services) 上。[INSERT](reference.md#insert) 和 [REPLACE](reference.md#replace) 任务发布[段](../design/storage.md)的方式与[其他所有形式的批量摄取](../ingestion/index.md#batch)相同。每个查询在运行期间至少占用两个任务槽：一个 controller 任务，以及至少一个 worker 任务。MSQ 任务引擎也支持以批量任务的形式运行 SELECT 查询。普通 SELECT（不带 INSERT 或 REPLACE）的行为和结果格式可能会发生变化。

你可以通过 [Web 控制台](../operations/web-console.md)的 **Query** 视图，或通过 [`/druid/v2/sql/task` API](../api-reference/sql-ingestion-api.md)，使用 MSQ 任务引擎执行 SQL 语句。

有关 MSQ 任务引擎如何执行 SQL 查询的更多详情，请参阅[多阶段查询任务](#multi-stage-query-tasks)。

## SQL 扩展 {#sql-extensions}

为了支持摄取，MSQ 任务引擎提供了额外的 SQL 功能。

<a name="extern"></a>

### 使用 `EXTERN` 读取外部数据 {#read-external-data-with-extern}

查询任务可以通过 `EXTERN` 函数访问外部数据，并可使用任意原生批量[输入源](../ingestion/input-sources.md)和[输入格式](../ingestion/data-formats.md#input-format)。

`EXTERN` 可以在不同的 worker 任务之间并行读取多个文件。但是，`EXTERN` 不会把单个文件拆分到多个 worker 任务上处理。如果你的输入文件数量少但单个文件很大，可以通过拆分输入文件来提高查询并行度。

有关语法的更多信息，请参阅 [`EXTERN`](./reference.md#extern-function)。

另请参阅一组针对特定输入源、对 SQL 更友好的表函数，它们可能比 `EXTERN` 更方便。

<a name="insert"></a>

### 使用 `INSERT` 加载数据 {#load-data-with-insert}

`INSERT` 语句可以创建新的数据源，也可以向已有数据源追加数据。与标准 SQL 不同，在 Druid SQL 中，创建表和向表中追加数据在语法上没有区别。Druid 不提供 `CREATE TABLE` 语句。

`INSERT ... SELECT` 查询几乎支持 `SELECT` 的所有功能。部分例外情况列在[已知问题](./known-issues.md#select-statement)页面中。

`INSERT` 语句会获取目标数据源的共享锁。只要集群有足够的任务槽，针对同一数据源的多个 `INSERT` 语句可以同时运行。

与其他所有形式的[批量摄取](../ingestion/index.md#batch)一样，每条 `INSERT` 语句都会生成新的段，并在运行结束时发布它们。因此，它最适合以较大的批次加载数据。不要使用 `INSERT` 语句以一连串微批次的方式加载数据；这种场景请改用[流式摄取](../ingestion/index.md#streaming)。

在选择使用 `REPLACE` 还是 `INSERT` 时请注意：由 `REPLACE` 生成的段可以进行基于维度的裁剪，而由 `INSERT` 生成的段则不能。有关基于维度裁剪的要求的更多信息，请参阅[聚簇](#clustering)。

有关语法的更多信息，请参阅 [INSERT](./reference.md#insert)。

<a name="replace"></a>

### 使用 REPLACE 覆盖数据 {#overwrite-data-with-replace}

`REPLACE` 语句可以创建新的数据源，也可以覆盖已有数据源中的数据。与标准 SQL 不同，在 Druid SQL 中，创建表和覆盖表中的数据在语法上没有区别。Druid 不提供 `CREATE TABLE` 语句。

`REPLACE` 使用 [OVERWRITE 子句](reference.md#replace-specific-time-ranges)来确定要覆盖哪些数据。你可以覆盖整张表，也可以只覆盖表中的某个特定时间范围。覆盖特定时间范围时，该时间范围必须与 `PARTITIONED BY` 子句中指定的粒度对齐。

`REPLACE` 语句会获取目标数据源中目标时间范围的独占写锁。在任务运行期间，该时间范围内不能进行其他摄取或压缩操作。不过，其他时间范围内的摄取和压缩操作仍可以继续进行。

`REPLACE ... SELECT` 查询几乎支持 `SELECT` 的所有功能。部分例外情况列在[已知问题](./known-issues.md#select-statement)页面中。

有关语法的更多信息，请参阅 [REPLACE](./reference.md#replace)。

在选择使用 `REPLACE` 还是 `INSERT` 时请注意：由 `REPLACE` 生成的段可以进行基于维度的裁剪，而由 `INSERT` 生成的段则不能。有关基于维度裁剪的要求的更多信息，请参阅[聚簇](#clustering)。

### 使用 `EXTERN` 写入外部目标 {#write-to-an-external-destination-with-extern}

当 `EXTERN` 函数与 `INTO` 子句一起使用时（例如 `INSERT INTO EXTERN(...)`），查询任务可以通过它将数据写入外部目标。EXTERN 函数接受用于指定文件写入位置的参数。可以使用 `AS` 子句指定格式。

有关语法的更多信息，请参阅 [`EXTERN`](./reference.md#extern-function)。

### 主时间戳 {#primary-timestamp}

Druid 表始终包含一个名为 `__time` 的主时间戳。

通常使用[日期和时间函数](../querying/sql-scalar.md#date-and-time-functions)来设置主时间戳，例如：`TIME_FORMAT("timestamp", 'yyyy-MM-dd HH:mm:ss') AS __time`。

`__time` 列用于[按时间分区](#partitioning-by-time)。如果使用 `PARTITIONED BY ALL` 或 `PARTITIONED BY ALL TIME`，则会禁用按时间分区。在这些情况下，`INSERT` 语句中不需要包含 `__time` 列。不过，Druid 仍会在 Druid 表中创建 `__time` 列，并将所有时间戳设置为 1970-01-01 00:00:00。

有关更多信息，请参阅[主时间戳](../ingestion/schema-model.md#primary-timestamp)。

<a name="partitioning"></a>

### 按时间分区 {#partitioning-by-time}

`INSERT` 和 `REPLACE` 语句都必须带有 `PARTITIONED BY` 子句，它决定了如何按时间进行分区。在 Druid 中，每个时间块的数据会被拆分为一个或多个段，时间块由 PARTITIONED BY 的粒度定义。

按时间分区之所以重要，有以下三个原因：

1. 按 `__time`（SQL）或 `intervals`（原生查询）过滤的查询可以利用时间分区来裁剪需要考虑的段。
2. 某些数据管理操作（例如覆盖和压缩已有数据）会获取时间分区上的独占写锁。分区粒度越细，独占写锁的粒度也就越细。
3. 每个段文件都完整地包含在一个时间分区内。分区粒度过细可能会产生大量小段，从而导致性能下降。

`PARTITIONED BY HOUR` 和 `PARTITIONED BY DAY` 是兼顾上述因素时最常见的选择。如果数据集没有[主时间戳](#primary-timestamp)，则适合使用 `PARTITIONED BY ALL`。

有关语法的更多信息，请参阅 [PARTITIONED BY](./reference.md#partitioned-by)。

### 聚簇 {#clustering}

在[时间分区](#partitioning-by-time)定义的每个时间块内，可以通过可选的 [CLUSTERED BY](reference.md#clustered-by) 子句进一步拆分数据。

例如，假设你使用 `PARTITIONED BY HOUR` 和 `CLUSTERED BY hostName` 每小时摄取 1 亿行数据。摄取任务会生成大约每个 300 万行的段（即 [`rowsPerSegment`](reference.md#context-parameters) 的默认值），并按 `hostName` 的字典序范围将数据分组到各个段中。

聚簇之所以重要，有以下两个原因：

1. 数据局部性更好，可压缩性随之提高，从而降低存储占用。
2. 基于维度的段裁剪可以提升查询性能：当某些段不可能包含与查询过滤条件匹配的数据时，这些段会被排除在外。这可以加快 `x = 'foo'` 和 `x IN ('foo', 'bar')` 这类过滤器的执行。

要启用基于维度的裁剪，必须满足以下要求：

- 段由 `REPLACE` 语句生成，而不是由 `INSERT` 语句生成。
- `CLUSTERED BY` 以单值字符串列开头。这些单值字符串列会用于裁剪。

如果*不*满足这些要求，Druid 在摄取时仍会对数据进行聚簇，但在查询时无法执行基于维度的段裁剪。你可以通过 `sys.segments` 表检查摄取查询所生成段的 `shard_spec`，来判断是否能够进行基于维度的段裁剪。如果其类型为 `range` 或 `single`，则可以进行基于维度的段裁剪；否则不能。分片规范的类型也可以在 **Segments** 视图的 **Partitioning** 列中查看。

有关语法的更多信息，请参阅 [`CLUSTERED BY`](./reference.md#clustered-by)。

有关聚簇机制的更多信息，请参阅[二级分区](../ingestion/partitioning.md#secondary-partitioning)和[排序](../ingestion/partitioning.md#sorting)。

### Rollup {#rollup}

[Rollup](../ingestion/rollup.md) 是一种在摄取期间对数据进行预聚合、以减少存储数据量的技术。中间聚合结果存储在生成的段中，并在查询时进一步聚合。这可以减少存储占用并提升性能，效果往往非常显著。

要执行带 rollup 的摄取：

1. 使用 `GROUP BY`。`GROUP BY` 子句中的列会成为维度，聚合函数会成为指标。
2. 在上下文中设置 [`finalizeAggregations: false`](reference.md#context-parameters)。这会让聚合函数将其内部状态（而不是最终化的结果）写入生成的段，从而能够在查询时进一步聚合。
3. 有关摄取 `ARRAY` 列的信息，请参阅 [ARRAY 类型](../querying/arrays.md#sql-based-ingestion)
4. 有关摄取多值 VARCHAR 列的信息，请参阅[多值维度](../querying/multi-value-dimensions.md#sql-based-ingestion)

完成上述所有操作后，Druid 会识别出你打算执行带 rollup 的摄取，并将 rollup 相关的元数据写入生成的段中。其他应用随后可以使用 [`segmentMetadata` 查询](../querying/segmentmetadataquery.md)来获取 rollup 相关的信息。

摄取时的 rollup 支持以下[聚合函数](../querying/sql-aggregations.md)：`COUNT`（但查询时要改用 `SUM`）、`SUM`、`MIN`、`MAX`、`EARLIEST` 和 `EARLIEST_BY`、`LATEST` 和 `LATEST_BY`、`APPROX_COUNT_DISTINCT`、`APPROX_COUNT_DISTINCT_BUILTIN`、`APPROX_COUNT_DISTINCT_DS_HLL`、`APPROX_COUNT_DISTINCT_DS_THETA`，以及 `DS_QUANTILES_SKETCH`（但查询时要改用 `APPROX_QUANTILE_DS`）。不要使用 `AVG`；而应在摄取时使用 `SUM` 和 `COUNT`，并在查询时计算二者的商。

示例请参阅[带 rollup 的 INSERT 示例](examples.md#insert-with-rollup)。

## 多阶段查询任务 {#multi-stage-query-tasks}

### 执行流程 {#execution-flow}

当你使用任务端点 [`/druid/v2/sql/task`](../api-reference/sql-ingestion-api.md#submit-a-query) 执行 SQL 语句时，会发生以下过程：

1. Broker 像往常一样将 SQL 查询规划为原生查询。

2. Broker 将原生查询包装为一个类型为 `query_controller` 的任务，并将其提交给索引服务。

3. Broker 将任务 ID 返回给你，然后退出。

4. controller 任务启动若干 worker 任务，其数量由 `maxNumTasks` 和 `taskAssignment` [上下文参数](./reference.md#context-parameters)决定。你可以为每个查询单独设置这些参数。

5. 类型为 `query_worker` 的 worker 任务执行查询。

6. 如果是 `SELECT` 查询，worker 任务会将结果发回 controller 任务，由后者将结果写入其任务报告。如果是 INSERT 或 REPLACE 查询，worker 任务会生成新的 Druid 段，并将其发布到指定的数据源。

### 并行度 {#parallelism}

[`maxNumTasks`](./reference.md#context-parameters) 查询参数决定了查询最多使用多少个任务，其中包括一个 `query_controller` 任务。一般来说，worker 越多，查询性能越好。`maxNumTasks` 的最小值为 2（一个 worker 和一个 controller）。不要将它设置得高于集群中可用的空闲槽数量，否则会导致 [TaskStartTimeout](./reference.md#error-codes) 错误。

在[读取外部数据](#read-external-data-with-extern)时，EXTERN 可以在不同的 worker 任务之间并行读取多个文件。但是，EXTERN 不会把单个文件拆分到多个 worker 任务上处理。如果你的输入文件数量少但单个文件很大，可以通过拆分输入文件来提高查询并行度。

每个 [Middle Manager](../design/architecture.md#druid-services) 上的 `druid.worker.capacity` 服务器属性决定了每台服务器上可以同时运行的 worker 任务的最大数量。worker 任务以单线程方式运行，因此该属性也决定了服务器上最多有多少个处理器可以参与多阶段查询。

### 内存使用 {#memory-usage}

在某些情况下，增加可用内存可以提升性能：

- 当数据不那么频繁地溢写到磁盘时，段生成的效率会更高。
- 对阶段输出数据排序的效率会更高，因为可用内存会影响所需的排序轮数。

worker 任务同时使用 JVM 堆内存和堆外（“直接”）内存。

在由 Middle Manager 启动的 Peon 上，JVM 堆的大部分（75%，减去 [lookup](../querying/lookups.md) 占用的空间）会被拆分为两个大小相等的内存包：一个处理器内存包和一个 worker 内存包。每个内存包各占可用 JVM 堆的 37.5%，同样要减去 [lookup](../querying/lookups.md) 占用的空间。

根据查询类型的不同，controller 和 worker 任务可能会使用 sketch 来确定分区边界。这些 sketch 占用的堆内存上限为可用内存的 10% 或 300 MB，以较小者为准。

处理器内存包用于查询处理和段生成。每个处理器内存包还必须为阶段之间的 I/O 提供缓冲空间。具体来说，每个下游阶段针对每个上游 worker 都需要 1 MB 的缓冲空间。例如，如果阶段 0 中运行着 100 个 worker，而阶段 1 从阶段 0 读取数据，那么阶段 1 中的每个 worker 都需要 1M * 100 = 100 MB 的内存用作帧缓冲区。

worker 内存包用于在 shuffle 之前对阶段输出数据进行排序。worker 能够排序的数据量可以超过内存容量；在这种情况下，它们会转而使用磁盘。

worker 任务还会使用堆外（“直接”）内存。将可用的直接内存大小（`-XX:MaxDirectMemorySize`）设置为至少 `(druid.processing.numThreads + 1) * druid.processing.buffer.sizeBytes`。将可用的直接内存增加到超过该最小值，并不会加快处理速度。

### 磁盘使用 {#disk-usage}

worker 任务将本地磁盘用于以下四个用途：

- 输入数据的临时副本。每个临时文件都会在读取下一个文件之前被删除。每个任务只需要足以同时存储一个输入文件的临时磁盘空间。
- 与段生成相关的临时数据。每个任务只需要足以同时存储一个段的数据量的临时磁盘空间。通常每个任务不到 2 GB。
- 在 shuffle 之前对数据进行外部排序。需要足够的空间来存储任务整个输出数据集的压缩副本。
- 在 shuffle 期间存储阶段输出数据。需要足够的空间来存储任务整个输出数据集的压缩副本。

worker 使用由 [`druid.indexer.task.baseDir`](../configuration/index.md#additional-peon-configuration) 指定的任务工作目录来存放这些内容。务必确保该目录有足够的可用空间来满足这些用途。
