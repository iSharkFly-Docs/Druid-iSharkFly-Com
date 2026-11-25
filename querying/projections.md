---
title: "查询投影"
sidebar_label: "投影"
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

# 查询投影

:::info[实验性功能]

投影（projection）是实验性功能，不建议在生产环境中使用。

  :::

投影是一种聚合，它在段中作为数据源的一部分进行计算和存储。当使用 rollup 按特定粒度对行进行预聚合时，源行将不再可用。而投影不会影响源维度：源维度仍然是数据源的一部分，并且可以查询。

对于与投影相匹配的任何查询形态，预聚合的数据可以减少需要处理的行数，从而加快查询。因此，我们建议为常用查询构建投影。例如，你在数据源中定义了如下投影：


<details>
<summary>显示投影</summary>

```json

     "projections": [
        {
          "type": "aggregate",
          "name": "channel_page_hourly_distinct_user_added_deleted",
          "groupingColumns": [
            {
              "type": "long",
              "name": "__gran"
            },
            {
              "type": "string",
              "name": "channel"
            },
            {
              "type": "string",
              "name": "page"
            }
          ],
          "virtualColumns": [
            {
              "type": "expression",
              "expression": "timestamp_floor(__time, 'PT1H')",
              "name": "__gran",
              "outputType": "LONG"
            }
          ],
          "aggregators": [
            {
              "type": "HLLSketchBuild",
              "name": "distinct_users",
              "fieldName": "user"
            },
            {
              "type": "longSum",
              "name": "sum_added",
              "fieldName": "added"
            },
            {
              "type": "longSum",
              "name": "sum_deleted",
              "fieldName": "deleted"
            }
          ]
        }
     ]
```

</details>

以相同方式分组、针对这些聚合维度的查询就会使用该投影，例如：

<details>
<summary>显示查询</summary>

```sql
SELECT
  TIME_FLOOR(__time, 'PT1H') AS __gran,
  channel,
  page,
  APPROX_COUNT_DISTINCT_DS(user) AS distinct_users,
  SUM(added) AS sum_added,
  SUM(deleted) AS sum_deleted
FROM your_datasource
GROUP BY
  TIME_FLOOR(__time, 'PT1H'),
  channel,
  page
```

</details>

## 创建投影 {#create-a-projection}

你可以在摄取过程中创建投影，也可以手动将投影添加到现有数据源。

你可以在以下位置创建投影：

- 数据源的摄取规范或查询中
- 现有数据源的 catalog 中
- 现有数据源的压缩规范中

除了数据源中的列之外，投影还包含三个组成部分：

- 虚拟列（`spec.projections.virtualColumns`），由数据源中的多个现有列组合而成。投影可以引用数据源中的现有列，也可以引用在此块中定义的虚拟列。
- 分组列（`spec.projections.groupingColumns`），用于对投影进行排序。分组列必须已存在于数据源中，或者在摄取规范的 `virtualColumns` 中定义。分组列的定义顺序决定了投影中的排序顺序。排序始终为升序。
- 聚合器（`spec.projections.aggregators`），定义要为哪些列创建投影以及对这些列使用的聚合器。这些列必须已存在于数据源中，或者在 `virtualColumns` 中定义。

注意，你创建的任何投影维度都会成为数据源的一部分。要从数据源中移除投影，需要重新摄取数据。或者，你也可以使用查询上下文参数让特定查询不使用投影。

### 限制 {#limitations}

创建投影时，请注意以下限制：

- 如果投影包含类型为 `float` 的源列，则需要在投影中使用 double 聚合，例如 `doubleSum`。
- 投影中的聚合器必须与查询中的聚合器相匹配，投影才会被使用。例如，`cardinality` 聚合器的输出类型在摄取时（string）和查询时（long）是不同的。
- 由于投影不会影响其源列，存储需求可能会增加。
- 

### 在摄取时创建 {#as-part-of-your-ingestion}

要在摄取时创建投影，请使用[摄取规范中的 `projectionsSpec` 块](../ingestion/ingestion-spec.md#projections)。

<details>
<summary>显示摄取规范</summary>

```json

```

</details>

要为基于 SQL 的摄取创建投影，还需要加载 [`druid-catalog`](../development/extensions-core/catalog.md) 扩展。

### 手动添加投影 {#manually-add-a-projection}

你可以为现有数据源定义投影。我们建议使用 [`druid-catalog`](../development/extensions-core/catalog.md) 扩展，不过你也可以在压缩规范中定义投影。

以下 API 调用的负载中包含定义投影的 `properties.projections` 块：

<details>
<summary>查看负载</summary>

```json {11,19,39} showLineNumbers
{
  "type": "datasource",
  "columns": [],
  "properties": {
    "segmentGranularity": "PT1H",
    "projections": [
      {
        "spec": {
          "name": "channel_page_hourly_distinct_user_added_deleted",
          "type": "aggregate",
          "virtualColumns": [
            {
              "type": "expression",
              "name": "__gran",
              "expression": "timestamp_floor(__time, 'PT1H')",
              "outputType": "LONG"
            }
          ],
          "groupingColumns": [
            {
              "type": "long",
              "name": "__gran",
              "multiValueHandling": "SORTED_ARRAY",
              "createBitmapIndex": false
            },
            {
              "type": "string",
              "name": "channel",
              "multiValueHandling": "SORTED_ARRAY",
              "createBitmapIndex": true
            },
            {
              "type": "string",
              "name": "page",
              "multiValueHandling": "SORTED_ARRAY",
              "createBitmapIndex": true
            }
          ],
          "aggregators": [
            {
              "type": "HLLSketchBuild",
              "name": "distinct_users",
              "fieldName": "user",
              "lgK": 12,
              "tgtHllType": "HLL_4"
            },
            {
              "type": "longSum",
              "name": "sum_added",
              "fieldName": "added"
            },
            {
              "type": "longSum",
              "name": "sum_deleted",
              "fieldName": "deleted"
            }
          ]
        }
      }
    ]
  }
}
```

</details>

在这个示例中，Druid 根据指定的聚合器和源维度，将数据聚合到 `distinct_user`、`sum_added` 和 `sum_deleted` 维度中。这些聚合按照你在 `groupingColumns` 中定义的列进行分组。

## 使用投影 {#use-a-projection}

如果查询与你定义的投影相匹配，Druid 会自动使用该投影。你可以使用以下查询上下文参数覆盖投影的默认行为：

- `useProjection`：你定义的某个投影的名称。查询引擎必须使用这个指定的投影。如果该投影与查询不匹配，查询将失败。
- `forceProjections`：设置为 `true` 或 `false`。要求查询引擎必须使用投影。如果没有与查询匹配的投影，查询将失败。默认为 `false`，即如果存在与查询匹配的投影，Druid 就使用它；如果不存在，Druid 照常处理查询。
-  `noProjections`：设置为 `true` 或 `false`。查询引擎不会使用任何投影。

## 压缩 {#compaction}

要对包含投影的数据源进行压缩，需要将规范类型设置为 catalog：`spec.type: catalog`：

<Tabs :tabs='[{"label":"Coordinator 职责","value":"Coordinator duties"},{"label":"Supervisor","value":"Supervisors"}]'>
  <TabItem value="Coordinator duties">

  ```json
  {
      "type": "catalog",
      "dataSource": YOUR_DATASOURCE,
      "engine": "native",
      "skipOffsetFromLatest": "PT0H",
      "taskPriority": 25,
      "inputSegmentSizeBytes": 100000000000000,
      "taskContext": null
  }
  ```

  </TabItem>
  <TabItem value="Supervisors">

  ```json
  {
      "type": "autocompact",
      "spec": {
        "type": "catalog",
        "dataSource": YOUR_DATASOURCE,
        "engine": "native",
        "skipOffsetFromLatest": "PT0H",
        "taskPriority": 25,
        "inputSegmentSizeBytes": 100000000000000,
        "taskContext": null
      },
      "suspended": true
  }
  ```

  </TabItem>
</Tabs>
