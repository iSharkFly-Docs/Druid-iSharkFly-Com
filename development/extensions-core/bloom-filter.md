---
title: "Bloom 过滤器"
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

# Bloom 过滤器

要使用 Apache&circledR; Druid 的 Bloom 过滤器扩展，请将 `druid-bloom-filter` 添加到扩展加载列表中。更多信息请参阅[加载扩展](../../configuration/extensions.md#loading-extensions)。

该扩展新增了以下功能：根据查询结果构建 Bloom 过滤器，以及通过测试 Bloom 过滤器来过滤查询结果。Bloom 过滤器是一种用于检查集合成员关系的概率型数据结构。当无法使用显式过滤条件时（例如需要根据数百万个值的集合过滤查询），Bloom 过滤器是很好的选择。

以下是 Bloom 过滤器的一些特性：

- Bloom 过滤器的空间效率远高于 HashSet。
- 由于它是概率型的，Bloom 过滤器可能出现误报。例如，`test()` 函数可能对不在过滤器中的元素返回 `true`。
- 不会出现漏报。如果元素存在，`test()` 始终返回 `true`。
- 该实现的误报概率固定为 5%。增加过滤器可容纳的条目数可以降低误报率，但会增大整体大小。
- Bloom 过滤器对插入元素的数量很敏感。创建时必须指定预期的条目数。如果插入数量超过了指定的条目数，误报概率会相应增加。

该扩展基于 `hive-storage-api` 中的 `org.apache.hive.common.util.BloomKFilter` 实现。在内部，该实现使用 Murmur3 作为哈希算法。

以下 Java 示例展示了如何在 Druid 外部构建 BloomKFilter：

```java
BloomKFilter bloomFilter = BloomKFilter.build(1500);
bloomFilter.addString("value 1");
bloomFilter.addString("value 2");
bloomFilter.addString("value 3");
ByteArrayOutputStream byteArrayOutputStream = new ByteArrayOutputStream();
BloomKFilter.serialize(byteArrayOutputStream, bloomFilter);
String base64Serialized = Base64.encodeBase64String(byteArrayOutputStream.toByteArray());
```

之后，你可以在 Druid 的基于 JSON 或基于 SQL 的查询中使用该 Base64 编码的字符串。

## 使用 Bloom 过滤器过滤查询 {#filter-queries-with-a-bloom-filter}

### JSON 规范 {#json-specification}

```json
{
  "type" : "bloom",
  "dimension" : <dimension_name>,
  "bloomKFilter" : <serialized_bytes_for_BloomKFilter>,
  "extractionFn" : <extraction_fn>
}
```

|属性|描述|是否必需|
|--------|-----------|--------|
|`type`|过滤器类型。设置为 `bloom`。|是|
|`dimension`|要过滤的维度。|是|
|`bloomKFilter`|`org.apache.hive.common.util.BloomKFilter` 的 Base64 编码二进制表示。|是|
|`extractionFn`|应用于维度值的[提取函数](../../querying/dimensionspecs.md#extraction-functions)。|否|

### BloomKFilter 的序列化格式 {#serialized-format-for-bloomkfilter}

BloomKFilter 的序列化格式：

- 1 个字节，表示哈希函数的数量。
- 1 个大端整数，表示位集中 long 的数量。
- BloomKFilter 位集中的大端 long 值。

`org.apache.hive.common.util.BloomKFilter` 提供了将 Bloom 过滤器序列化到 `outputStream` 的方法。

### 过滤 SQL 查询 {#filter-sql-queries}

你可以在 SQL 的 `WHERE` 子句中使用 `bloom_filter_test` 运算符来使用 Bloom 过滤器：

```sql
SELECT COUNT(*) FROM druid.foo WHERE bloom_filter_test(<expr>, '<serialized_bytes_for_BloomKFilter>')
```

### 表达式与虚拟列支持 {#expression-and-virtual-column-support}

Bloom 过滤器扩展还新增了一个 Bloom 过滤器 [Druid 表达式](../../querying/math-expr.md)，其语法与该 SQL 运算符相同。

```sql
bloom_filter_test(<expr>, '<serialized_bytes_for_BloomKFilter>')
```

## Bloom 过滤器查询聚合器 {#bloom-filter-query-aggregator}

你可以通过 `bloom` 聚合器从 Druid 查询中创建 `BloomKFilter` 的输入。请务必为 `maxNumEntries` 参数设置合理的值，以指定 Bloom 过滤器在不提高误报率的情况下可以表示的最大不同条目数。可以尝试使用某个唯一计数 sketch 执行查询，以计算该参数的值，从而构建适合该查询的 Bloom 过滤器。

### JSON 规范 {#json-specification-1}

```json
{
      "type": "bloom",
      "name": <output_field_name>,
      "maxNumEntries": <maximum_number_of_elements_for_BloomKFilter>
      "field": <dimension_spec>
    }
```

|属性|描述|是否必需|
|--------|-----------|--------|
|`type`|聚合器类型。设置为 `bloom`。|是|
|`name`|输出字段名称。|是|
|`field`|要添加到 `org.apache.hive.common.util.BloomKFilter` 中的 [DimensionSpec](../../querying/dimensionspecs.md)。|是|
|`maxNumEntries`|`org.apache.hive.common.util.BloomKFilter` 支持的最大不同值数量。默认为 `1500`。|否|

### 示例 {#example}

以下示例展示了包含 `bloom` 聚合器的 timeseries 查询对象：

```json
{
  "queryType": "timeseries",
  "dataSource": "wikiticker",
  "intervals": [ "2015-09-12T00:00:00.000/2015-09-13T00:00:00.000" ],
  "granularity": "day",
  "aggregations": [
    {
      "type": "bloom",
      "name": "userBloom",
      "maxNumEntries": 100000,
      "field": {
        "type":"default",
        "dimension":"user",
        "outputType": "STRING"
      }
    }
  ]
}
```

示例响应：

```json
[
  {
    "timestamp":"2015-09-12T00:00:00.000Z",
    "result":{"userBloom":"BAAAJhAAAA..."}
  }
]
```

我们建议使用其他聚合方式对结果进行排序，而不是按 Bloom 过滤器聚合器排序。
按 Bloom 过滤器聚合器排序结果可能会消耗大量资源，因为 Druid 需要对过滤器进行开销较大的线性扫描，通过统计置位的数量来近似计算加入集合的元素数量。

### SQL Bloom 过滤器聚合器 {#sql-bloom-filter-aggregator}

你可以在 SQL 表达式中使用 BLOOM_FILTER 聚合器计算 Bloom 过滤器。例如：

```sql
SELECT BLOOM_FILTER(<expression>, <max number of entries>) FROM druid.foo WHERE dim2 = 'abc'
```

Druid 会将 SQL 响应中的 Bloom 过滤器结果序列化为 Base64 字符串。你可以在后续查询中将该字符串用作过滤器。
