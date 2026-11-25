---
title: "段"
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

# 段

Apache&circledR; Druid 将数据和索引存储在按时间分区的*段文件*中。Druid 会为每个包含数据的段时间间隔创建一个段。如果某个时间间隔为空（即不包含任何行），则该时间间隔不存在段。如果你通过不同的摄取作业摄取同一时间段的数据，Druid 可能会为同一时间间隔创建多个段。[压缩（compaction）](../data-management/compaction.md)是 Druid 中尝试将这些段合并为每个时间间隔一个段的过程，以获得最佳性能。

时间间隔可以通过 [`granularitySpec`](../ingestion/ingestion-spec.md#granularityspec) 中的 `segmentGranularity` 参数进行配置。

为了让 Druid 在高查询负载下良好运行，段文件的大小应当保持在
推荐的 300-700 MB 范围内。如果你的
段文件大于这个范围，可以考虑
更改段时间间隔的粒度，或者对数据进行分区，
和/或调整 `partitionsSpec` 中的 `targetRowsPerSegment`。
该参数的一个不错的初始值是 500 万行。
更多指导请参阅下文的“分片”一节，以及
[批量摄取](../ingestion/native-batch.md#partitionsspec)文档中的“分区规范”一节。

## 段文件结构 {#segment-file-structure}

段文件是*列式*的：每一列的数据都存放在
独立的数据结构中。通过分别存储每一列，Druid 在查询时只扫描实际需要的列，从而降低查询延迟。基本的列类型有三种：时间戳、维度和指标：

![Druid 列类型](../assets/druid-column-types.png "Druid 列类型")

时间戳和指标类型的列是经过
[LZ4](https://github.com/lz4/lz4-java) 压缩的整数或浮点数数组。一旦查询确定了要选择哪些行，就会将它们解压，取出相关的行，然后应用
所需的聚合运算。如果查询不需要某一列，Druid 会跳过该列的数据。

维度列有所不同，因为它们支持过滤和
group-by 操作，因此每个维度都需要以下
三种数据结构：

- __字典（Dictionary）__：将值（始终视为字符串）映射为整数 ID，从而可以紧凑地表示列表和位图中的值。
- __列表（List）__：使用字典编码后的列值。GroupBy 和 TopN 查询需要用到它。这些运算使得只根据过滤器聚合指标的查询无需访问值列表即可运行。
- __位图（Bitmap）__：列中每个不同的值对应一个位图，用于表示哪些行包含该值。位图便于快速执行 AND 和 OR 运算，因此可以实现快速的过滤操作。位图也称为倒排索引。

为了更好地理解这些数据结构，以上文示例数据中的 "Page" 列为例，它由以下数据结构表示：

```
1: Dictionary
   {
    "Justin Bieber": 0,
    "Ke$ha":         1
   }

2: List of column data
   [0,
   0,
   1,
   1]

3: Bitmaps
   value="Justin Bieber": [1,1,0,0]
   value="Ke$ha":         [0,0,1,1]
```

请注意，位图与字典和列表这两种数据结构不同：字典和列表的大小随数据量线性增长，而位图部分的大小是数据量与列基数的乘积。也就是说，每个不同的列值对应一个位图。值相同的列共享同一个位图。

对于列数据列表中的每一行，只有一个位图在该行上有非零项。这意味着高基数列的位图极其稀疏，因此压缩率很高。Druid 利用了这一点，使用专门适用于位图的压缩算法，例如 [Roaring 位图压缩](https://github.com/RoaringBitmap/RoaringBitmap)。

## 空值处理 {#handling-null-values}

如果任何一行中存在空值（null），字符串列始终将其以 id 0 存储，即值字典中的第一个位置，并在用于过滤空值的位图值索引中有一个对应的条目。数值列同样会存储一个空值位图索引来标识值为空的行，用于聚合时的空值检查以及匹配空值的过滤器。

## 具有不同 schema 的段 {#segments-with-different-schemas}

同一个数据源的 Druid 段可能具有不同的 schema。如果某个字符串列（维度）存在于一个段中而不存在于另一个段中，涉及这两个段的查询仍然可以正常工作。在默认模式下，对不包含该维度的段进行查询时，表现得就像该维度只包含空白值一样。在 SQL 兼容模式下，对不包含该维度的段进行查询时，表现得就像该维度只包含空值（null）一样。同样，如果一个段有某个数值列（指标）而另一个段没有，对不包含该指标的段进行查询通常也能按预期工作。对缺失指标的聚合会按该指标不存在的情况进行处理。

## 列格式 {#column-format}

每一列都由两部分存储：

- 一个经过 Jackson 序列化的 `ColumnDescriptor`。
- 该列的二进制数据。

`ColumnDescriptor` 是 Druid 内部 `ColumnDescriptor` 类经过 Jackson 序列化后的实例。它使得可以利用 Jackson 的多态反序列化机制，以对代码影响最小的方式添加新颖有趣的序列化方法。它由一些关于该列的元数据（例如类型、是否为多值列）和一组序列化/反序列化逻辑组成，这些逻辑能够反序列化其余的二进制数据。

### 多值列 {#multi-value-columns}

多值列允许单行的某一列包含多个字符串，你可以把它看作一个字符串数组。如果数据源使用了多值列，段文件中的数据结构会稍有不同。假设在上面的示例中，第二行同时被标记了 `Ke$ha` *和* `Justin Bieber` 两个主题，如下所示：

```
1: Dictionary
   {
    "Justin Bieber": 0,
    "Ke$ha":         1
   }

2: List of column data
   [0,
   [0,1],  <--Row value in a multi-value column can contain an array of values
   1,
   1]

3: Bitmaps
   value="Justin Bieber": [1,1,0,0]
   value="Ke$ha":         [0,1,1,1]
                            ^
                            |
                            |
   Multi-value column contains multiple non-zero entries
```

请注意列数据列表中第二行以及 `Ke$ha`
位图的变化。如果某一行在某列上有多个值，那么它在
列表中的条目就是一个值数组。此外，列表中有 *n* 个值的行，在位图中会有 *n* 个非零项。

## 压缩 {#compression}

Druid 默认使用 LZ4 压缩字符串、long、float 和 double 列的值块，并使用 Roaring 压缩字符串列的位图以及数值空值的位图。我们建议你使用这些默认设置，除非你已经用自己的数据做过试验，并且查询模式表明非默认选项在你的特定场景下性能更好。

Druid 还支持 Concise 位图压缩。对于字符串列的位图，使用 Roaring 与 Concise 的差异在高基数列上最为明显。在这种情况下，Roaring 在匹配大量值的过滤器上要快得多，但在某些情况下，由于 Roaring 格式本身的开销，Concise 的空间占用可能更小（不过在匹配大量值时仍然更慢）。压缩是在段级别配置的，而不是针对单个列。更多详细信息请参阅 [IndexSpec](../ingestion/ingestion-spec.md#indexspec)。

## 段标识 {#segment-identification}

段标识符通常包含段所属的数据源、时间间隔开始时间（ISO 8601 格式）、时间间隔结束时间（ISO 8601 格式）以及版本信息。如果数据在时间范围之外还进行了分片，段标识符还会包含一个分区号：

`datasource_intervalStart_intervalEnd_version_partitionNum`

### 段 ID 示例 {#segment-id-examples}

下列段中递增的分区号表示同一时间间隔存在多个段：

```
foo_2015-01-01/2015-01-02_v1_0
foo_2015-01-01/2015-01-02_v1_1
foo_2015-01-01/2015-01-02_v1_2
```

如果你使用新的 schema 重新索引数据，Druid 会为新创建的段分配一个新的版本 ID：

```
foo_2015-01-01/2015-01-02_v2_0
foo_2015-01-01/2015-01-02_v2_1
foo_2015-01-01/2015-01-02_v2_2
```

## 分片 {#sharding}

同一个时间间隔和数据源可以存在多个段，这些段构成该时间间隔的一个 `block`。根据用于分片数据的 `shardSpec` 类型，Druid 查询可能只有在 `block` 完整时才能完成。例如，如果一个 block 由以下三个段组成：

```
sampleData_2011-01-01T02:00:00:00Z_2011-01-01T03:00:00:00Z_v1_0
sampleData_2011-01-01T02:00:00:00Z_2011-01-01T03:00:00:00Z_v1_1
sampleData_2011-01-01T02:00:00:00Z_2011-01-01T03:00:00:00Z_v1_2
```

那么必须加载完全部三个段，针对时间间隔 `2011-01-01T02:00:00:00Z_2011-01-01T03:00:00:00Z` 的查询才能完成。

线性分片规范（linear shard spec）是这条规则的例外。线性分片规范不强制要求“完整性”，因此即使分片没有全部加载，查询也可以完成。

例如，如果一次实时摄取创建了三个使用线性分片规范进行分片的段，而其中只有两个段已加载，那么查询会返回这两个段的结果。

## 段的组成 {#segment-components}

一个段包含以下几个文件：

* `version.bin`

    4 个字节，以整数表示当前的段版本。例如，对于 v9 段，版本为 0x0, 0x0, 0x0, 0x9。

* `meta.smoosh`

    一个包含其他 `smoosh` 文件内容的元数据（文件名和偏移量）的文件。

* `XXXXX.smoosh`

    Smoosh（`.smoosh`）文件包含拼接在一起的二进制数据。这种文件合并减少了访问数据时需要打开的文件描述符数量。为了不超过 Java 中内存映射 `ByteBuffer` 的大小限制，这些文件的大小不超过 2 GB。
    Smoosh 文件包含以下内容：
    - 数据中每一列各自的文件，其中包括对应段时间戳的 `__time` 列文件。
    - 一个包含额外段元数据的 `index.drd` 文件。

在代码库中，段有一个内部格式版本。当前的段格式版本是 `v9`。

## 更新段的影响 {#implications-of-updating-segments}

Druid 通过版本控制来管理更新，形成一种多版本并发控制（MVCC）机制。这些 MVCC 版本与上文讨论的段格式版本不是一回事。

请注意，跨越多个段时间间隔的更新只在每个时间间隔内是原子的，在整个更新范围内并不是原子的。例如，假设你有以下段：

```
foo_2015-01-01/2015-01-02_v1_0
foo_2015-01-02/2015-01-03_v1_1
foo_2015-01-03/2015-01-04_v1_2
```

`v2` 段一旦构建完成就会被加载到集群中，并在与 `v1` 段重叠的时间段内替换 `v1` 段。在 `v2` 段完全加载之前，集群中可能同时存在 `v1` 和 `v2` 段。

```
foo_2015-01-01/2015-01-02_v1_0
foo_2015-01-02/2015-01-03_v2_1
foo_2015-01-03/2015-01-04_v1_2
```

在这种情况下，查询可能会同时命中 `v1` 和 `v2` 段。
