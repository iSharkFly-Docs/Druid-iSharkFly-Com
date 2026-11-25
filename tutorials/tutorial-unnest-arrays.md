---
title: "展开列中的数组"
sidebar_label: "展开数组"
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

# 展开列中的数组

:::info
 如果你想了解如何展开 `COMPLEX<json>` 列，请参阅[嵌套列](../querying/nested-columns.md)。
:::

本教程演示如何使用 unnest 数据源来展开（unnest）以数组形式存储数据的列。例如，假设有一个名为 `dim3` 的列，其值类似 `[a,b]` 或 `[c,d,f]`，unnest 数据源可以把这些数据输出到一个新列中，每行只包含单个值，例如 `a` 和 `b`。这样做时，请注意以下几点：

- 展开数据可能会大幅增加总行数。
- 无法展开数组中嵌套的数组。

你可以使用 Druid 控制台或 API 来展开数据。不过刚开始时，建议使用 Druid 控制台，这样可以更方便地查看嵌套数据和展开后的数据。

## 前提条件 {#prerequisites}

你需要一个 Druid 集群，例如[快速入门](./index.md)中的集群。集群中不需要已有数据源，本教程会加载一个简单的数据源。

## 加载包含嵌套值的数据 {#load-data-with-nested-values}

要摄取的数据包含若干行，类似下面这样：

```
t:2000-01-01, m1:1.0, m2:1.0, dim1:, dim2:[a], dim3:[a,b], dim4:[x,y], dim5:[a,b]
```

本教程重点关注 `dim3` 中的嵌套值数组。

你可以通过运行基于 SQL 的摄取查询，或者提交基于 JSON 的摄取规范来加载这些数据。示例会把数据加载到名为 `nested_data` 的表中：

<Tabs :tabs='[{"label":"基于 SQL 的摄取","value":"1"},{"label":"摄取规范","value":"2"}]'>

<TabItem value="1">


```sql
REPLACE INTO nested_data OVERWRITE ALL
SELECT
  TIME_PARSE("t") as __time,
  dim1,
  dim2,
  dim3,
  dim4,
  dim5,
  m1,
  m2
FROM TABLE(
    EXTERN(
    '{"type":"inline","data":"{\"t\":\"2000-01-01\",\"m1\":\"1.0\",\"m2\":\"1.0\",\"dim1\":\"\",\"dim2\":[\"a\"],\"dim3\":[\"a\",\"b\"],\"dim4\":[\"x\",\"y\"],\"dim5\":[\"a\",\"b\"]},\n{\"t\":\"2000-01-02\",\"m1\":\"2.0\",\"m2\":\"2.0\",\"dim1\":\"10.1\",\"dim2\":[],\"dim3\":[\"c\",\"d\"],\"dim4\":[\"e\",\"f\"],\"dim5\":[\"a\",\"b\",\"c\",\"d\"]},\n{\"t\":\"2001-01-03\",\"m1\":\"6.0\",\"m2\":\"6.0\",\"dim1\":\"abc\",\"dim2\":[\"a\"],\"dim3\":[\"k\",\"l\"]},\n{\"t\":\"2001-01-01\",\"m1\":\"4.0\",\"m2\":\"4.0\",\"dim1\":\"1\",\"dim2\":[\"a\"],\"dim3\":[\"g\",\"h\"]},\n{\"t\":\"2001-01-02\",\"m1\":\"5.0\",\"m2\":\"5.0\",\"dim1\":\"def\",\"dim2\":[\"abc\"],\"dim3\":[\"i\",\"j\"]},\n{\"t\":\"2001-01-03\",\"m1\":\"6.0\",\"m2\":\"6.0\",\"dim1\":\"abc\",\"dim2\":[\"a\"],\"dim3\":[\"k\",\"l\"]},\n{\"t\":\"2001-01-02\",\"m1\":\"5.0\",\"m2\":\"5.0\",\"dim1\":\"def\",\"dim2\":[\"abc\"],\"dim3\":[\"m\",\"n\"]}"}',
    '{"type":"json"}',
    '[{"name":"t","type":"string"},{"name":"dim1","type":"string"},{"name":"dim2","type":"string"},{"name":"dim3","type":"string"},{"name":"dim4","type":"string"},{"name":"dim5","type":"string"},{"name":"m1","type":"float"},{"name":"m2","type":"double"}]'
  )
)
PARTITIONED BY YEAR
```

</TabItem>
<TabItem value="2">


```json
{
  "type": "index_parallel",
  "spec": {
    "ioConfig": {
      "type": "index_parallel",
      "inputSource": {
        "type": "inline",
        "data":"{\"t\":\"2000-01-01\",\"m1\":\"1.0\",\"m2\":\"1.0\",\"dim1\":\"\",\"dim2\":[\"a\"],\"dim3\":[\"a\",\"b\"],\"dim4\":[\"x\",\"y\"],\"dim5\":[\"a\",\"b\"]},\n{\"t\":\"2000-01-02\",\"m1\":\"2.0\",\"m2\":\"2.0\",\"dim1\":\"10.1\",\"dim2\":[],\"dim3\":[\"c\",\"d\"],\"dim4\":[\"e\",\"f\"],\"dim5\":[\"a\",\"b\",\"c\",\"d\"]},\n{\"t\":\"2001-01-03\",\"m1\":\"6.0\",\"m2\":\"6.0\",\"dim1\":\"abc\",\"dim2\":[\"a\"],\"dim3\":[\"k\",\"l\"]},\n{\"t\":\"2001-01-01\",\"m1\":\"4.0\",\"m2\":\"4.0\",\"dim1\":\"1\",\"dim2\":[\"a\"],\"dim3\":[\"g\",\"h\"]},\n{\"t\":\"2001-01-02\",\"m1\":\"5.0\",\"m2\":\"5.0\",\"dim1\":\"def\",\"dim2\":[\"abc\"],\"dim3\":[\"i\",\"j\"]},\n{\"t\":\"2001-01-03\",\"m1\":\"6.0\",\"m2\":\"6.0\",\"dim1\":\"abc\",\"dim2\":[\"a\"],\"dim3\":[\"k\",\"l\"]},\n{\"t\":\"2001-01-02\",\"m1\":\"5.0\",\"m2\":\"5.0\",\"dim1\":\"def\",\"dim2\":[\"abc\"],\"dim3\":[\"m\",\"n\"]}"
      },
      "inputFormat": {
        "type": "json"
      }
    },
    "tuningConfig": {
      "type": "index_parallel",
      "partitionsSpec": {
        "type": "dynamic"
      }
    },
    "dataSchema": {
      "dataSource": "nested_data",
      "granularitySpec": {
        "type": "uniform",
        "queryGranularity": "NONE",
        "rollup": false,
        "segmentGranularity": "YEAR"
      },
      "timestampSpec": {
        "column": "t",
        "format": "auto"
      },
      "dimensionsSpec": {
        "dimensions": [
          "dim1",
          "dim2",
          "dim3",
          "dim4",
          "dim5"
        ]
      },
      "metricsSpec": [
        {
          "name": "m1",
          "type": "floatSum",
          "fieldName": "m1"
        },
        {
          "name": "m2",
          "type": "doubleSum",
          "fieldName": "m2"
        }
      ]
    }
  }
}
```
</TabItem>
</Tabs>

## 查看数据 {#view-the-data}

数据加载完成后，运行以下查询：

```sql
SELECT * FROM nested_data
```

在结果中可以看到，名为 `dim3` 的列包含 `["a","b"]` 这样的嵌套值。下面的示例查询会展开 `dim3`，并针对展开后的记录运行查询。根据你编写的查询类型，请参阅[使用 SQL 查询展开](#unnest-using-sql-queries)或[使用原生查询展开](#unnest-using-native-queries)。

## 使用 SQL 查询展开 {#unnest-using-sql-queries}

UNNEST 的一般语法如下：

```sql
SELECT column_alias_name FROM datasource CROSS JOIN UNNEST(source_expression) AS table_alias_name(column_alias_name)
```

有关语法的更多信息，请参阅 [UNNEST](../querying/sql.md#unnest)。

### 展开数据源中的单个源表达式 {#unnest-a-single-source-expression-in-a-datasource}

以下查询从表 `nested_data` 中返回名为 `d3` 的列。`d3` 包含源列 `dim3` 展开后的值：

```sql
SELECT d3 FROM "nested_data" CROSS JOIN UNNEST(MV_TO_ARRAY(dim3)) AS example_table(d3)
```

注意其中的辅助函数 MV_TO_ARRAY，它会把 `dim3` 中的多值记录转换为数组。由于 `dim3` 是多值字符串维度，因此必须使用该函数。

如果要展开的列不是字符串维度，则不需要使用 MV_TO_ARRAY 辅助函数。

### 展开虚拟列 {#unnest-a-virtual-column}

你可以展开到一个虚拟列中（把多个列视为一个列）。以下查询返回两个源列，以及包含展开后数据的第三个虚拟列：

```sql
SELECT dim4,dim5,d45 FROM nested_data CROSS JOIN UNNEST(ARRAY[dim4,dim5]) AS example_table(d45)
```

虚拟列 `d45` 由这两个源列生成。注意总行数增加了多少：表 `nested_data` 原本只有七行。

展开虚拟列的另一种方式是用 ARRAY_CONCAT 把各列连接起来：

```sql
SELECT dim4,dim5,d45 FROM nested_data CROSS JOIN UNNEST(ARRAY_CONCAT(dim4,dim5)) AS example_table(d45)
```

请根据你的目标决定使用哪种方式。

### 展开多个源表达式 {#unnest-multiple-source-expressions}

一条查询中可以包含多个 UNNEST 子句。每个 `UNNEST` 子句都需要以下内容：

```sql
UNNEST(source_expression) AS table_alias_name(column_alias_name)
```

每个 UNNEST 子句的 `table_alias_name` 和 `column_alias_name` 都应该是唯一的。

示例查询从 `nested_data` 数据源返回以下内容：

- 源列 `dim3`、`dim4` 和 `dim5`
- `dim3` 展开后的版本，别名为 `d3`
- 由 `dim4` 和 `dim5` 组成的虚拟列展开后的版本，别名为 `d45`

```sql
SELECT dim3,dim4,dim5,d3,d45 FROM "nested_data" CROSS JOIN UNNEST(MV_TO_ARRAY("dim3")) AS foo1(d3) CROSS JOIN UNNEST(ARRAY[dim4,dim5]) AS foo2(d45)
```


### 从表的子集中展开列 {#unnest-a-column-from-a-subset-of-a-table}

以下查询只使用 `nested_data` 表中的三列作为数据源。它从这个子集中把列 `dim3` 展开为 `d3`，并返回 `d3`。

```sql
SELECT d3 FROM (SELECT dim1, dim2, dim3 FROM "nested_data") CROSS JOIN UNNEST(MV_TO_ARRAY(dim3)) AS example_table(d3)
```

### 带过滤器的展开 {#unnest-with-a-filter}

你可以在查询中加入过滤器，指定要展开哪些行。以下查询会：

* 根据 `dim2` 过滤源表达式
* 把 `dim3` 中的记录展开为 `d3`
* 返回展开后的 `d3` 中，其 `dim2` 记录与过滤器匹配的那些记录

```sql
SELECT d3 FROM (SELECT * FROM nested_data WHERE dim2 IN ('abc')) CROSS JOIN UNNEST(MV_TO_ARRAY(dim3)) AS example_table(d3)
```

你也可以过滤 UNNEST 子句的结果。以下示例展开内联数组 `[1,2,3]`，但只返回与过滤器匹配的行：

```sql
SELECT * FROM UNNEST(ARRAY[1,2,3]) AS example_table(d1) WHERE d1 IN ('1','2')
```

这意味着你可以运行类似下面的查询，Druid 只返回满足以下条件的行：

- `dim3` 展开后的值（别名为 `d3`）匹配 `IN ('b', 'd')`
- `m1` 的值小于 2。

```sql
SELECT * FROM nested_data CROSS JOIN UNNEST(MV_TO_ARRAY("dim3")) AS foo(d3) WHERE d3 IN ('b', 'd') and m1 < 2
```

由于只有一行满足条件，该查询只返回一行。修改过滤器后，你会看到结果随之变化。

### 先展开再 GROUP BY {#unnest-and-then-group-by}

以下查询先展开 `dim3`，然后对输出的 `d3` 执行 GROUP BY。

```sql
SELECT d3 FROM nested_data CROSS JOIN UNNEST(MV_TO_ARRAY(dim3)) AS example_table(d3) GROUP BY d3
```

你还可以加入 `ORDER BY d3 DESC` 或 LIMIT 等子句，进一步转换结果。

## 使用原生查询展开 {#unnest-using-native-queries}

下面一节展示如何在查询中使用 unnest 数据源的示例。这些示例都使用本教程前面创建的 `nested_data` 表。

你可以用单个 unnest 数据源展开多个列。不过这样做时要小心，因为可能会产生大量新行。

### Scan 查询 {#scan-query}

以下原生 Scan 查询返回数据源的行，并使用 `unnest` 数据源类型展开 `dim3` 列中的值：

<details>
<summary>显示查询</summary>

```json
{
  "queryType": "scan",
  "dataSource": {
    "type": "unnest",
    "base": {
      "type": "table",
      "name": "nested_data"
    },
    "virtualColumn": {
      "type": "expression",
      "name": "unnest-dim3",
      "expression": "\"dim3\""
    }
  },
  "intervals": {
    "type": "intervals",
    "intervals": [
      "-146136543-09-08T08:23:32.096Z/146140482-04-24T15:36:27.903Z"
    ]
  },
  "limit": 100,
  "columns": [
    "__time",
    "dim1",
    "dim2",
    "dim3",
    "m1",
    "m2",
    "unnest-dim3"
  ],
  "granularity": {
    "type": "all"
  },
  "context": {
    "debug": true,
    "useCache": false
  }
}
```
</details>

在结果中可以看到，行数比之前更多，并且多了一个名为 `unnest-dim3` 的列。`unnest-dim3` 的值与 `dim3` 列相同，只是嵌套值不再嵌套，而是各自成为一条单独的记录。

你也可以使用过滤器。例如，可以在 Scan 查询中添加以下内容，只保留 `"dim2"` 中值为 `"a"` 或 `"abc"` 的行：

```json
  "filter": {
    "type": "in",
    "dimension": "dim2",
    "values": [
      "a",
      "abc",
      ]
  },
```

### groupBy 查询 {#groupby-query}

以下查询把列 `dim3` 展开后的版本作为列 `unnest-dim3` 返回，并按降序排序。

<details>
<summary>显示查询</summary>

```json
{
  "queryType": "groupBy",
  "dataSource": {
    "type": "unnest",
    "base": "nested_data",
    "virtualColumn": {
      "type": "expression",
      "name": "unnest-dim3",
      "expression": "\"dim3\""
    }
  },
  "intervals": ["-146136543-09-08T08:23:32.096Z/146140482-04-24T15:36:27.903Z"],
  "granularity": "all",
  "dimensions": [
    "unnest-dim3"
  ],
  "limitSpec": {
    "type": "default",
    "columns": [
      {
        "dimension": "unnest-dim3",
        "direction": "descending"
      }
    ],
    "limit": 1001
  },
  "context": {
    "debug": true
  }
}
```

</details>

### topN 查询 {#topn-query}

示例 topN 查询把 `dim3` 展开到列 `unnest-dim3` 中，并把展开后的列用作 topN 查询的维度。结果输出到名为 `topN-unnest-d3` 的列中，并按列 `a0` 的数值升序排序；`a0` 是一个聚合值，表示 `m1` 的最小值。

<details>
<summary>显示查询</summary>

```json
{
  "queryType": "topN",
  "dataSource": {
    "type": "unnest",
    "base": {
      "type": "table",
      "name": "nested_data"
    },
    "virtualColumn": {
      "type": "expression",
      "name": "unnest-dim3",
      "expression": "\"dim3\""
    },
  },
  "dimension": {
    "type": "default",
    "dimension": "unnest-dim3",
    "outputName": "topN-unnest-d3",
    "outputType": "STRING"
  },
  "metric": {
    "type": "inverted",
    "metric": {
      "type": "numeric",
      "metric": "a0"
    }
  },
  "threshold": 3,
  "intervals": {
    "type": "intervals",
    "intervals": [
      "-146136543-09-08T08:23:32.096Z/146140482-04-24T15:36:27.903Z"
    ]
  },
  "granularity": {
    "type": "all"
  },
  "aggregations": [
    {
      "type": "floatMin",
      "name": "a0",
      "fieldName": "m1"
    }
  ],
  "context": {
    "debug": true
  }
}
```

</details>

### 在 JOIN 查询中展开 {#unnest-with-a-join-query}

该查询将 `nested_data` 表与其自身进行连接（join），并把展开后的数据输出到名为 `unnest-dim3` 的新列中。

<details>
<summary>显示查询</summary>

```json
{
  "queryType": "scan",
  "dataSource": {
    "type": "unnest",
    "base": {
        "type": "join",
        "left": {
          "type": "table",
          "name": "nested_data"
        },
        "right": {
          "type": "query",
          "query": {
            "queryType": "scan",
            "dataSource": {
              "type": "table",
              "name": "nested_data"
            },
            "intervals": {
              "type": "intervals",
              "intervals": [
                "-146136543-09-08T08:23:32.096Z/146140482-04-24T15:36:27.903Z"
              ]
            },
            "virtualColumns": [
              {
                "type": "expression",
                "name": "v0",
                "expression": "\"m2\"",
                "outputType": "FLOAT"
              }
            ],
            "resultFormat": "compactedList",
            "columns": [
              "__time",
              "dim1",
              "dim2",
              "dim3",
              "m1",
              "m2",
              "v0"
            ],
            "context": {
              "sqlOuterLimit": 1001,
              "useNativeQueryExplain": true
            },
            "granularity": {
              "type": "all"
            }
          }
        },
        "rightPrefix": "j0.",
        "condition": "(\"m1\" == \"j0.v0\")",
        "joinType": "INNER"
      },
    "virtualColumn": {
      "type": "expression",
      "name": "unnest-dim3",
      "expression": "\"dim3\""
    }
    },
  "intervals": {
    "type": "intervals",
    "intervals": [
      "-146136543-09-08T08:23:32.096Z/146140482-04-24T15:36:27.903Z"
    ]
  },
  "resultFormat": "compactedList",
  "limit": 1001,
  "columns": [
    "__time",
    "dim1",
    "dim2",
    "dim3",
    "j0.__time",
    "j0.dim1",
    "j0.dim2",
    "j0.dim3",
    "j0.m1",
    "j0.m2",
    "m1",
    "m2",
    "unnest-dim3"
  ],
  "context": {
    "sqlOuterLimit": 1001,
    "useNativeQueryExplain": true
  },
  "granularity": {
    "type": "all"
  }
}
```

</details>

### 展开虚拟列 {#unnest-a-virtual-column-1}

`unnest` 数据源支持展开虚拟列。虚拟列是一种可查询的组合列，可以从多个源列中获取数据。

以下查询返回列 `dim45` 和 `m1`。`dim45` 列是一个虚拟列展开后的版本，该虚拟列包含由 `dim4` 和 `dim5` 列组成的数组。

<details>
<summary>显示查询</summary>

```json
{
  "queryType": "scan",
  "dataSource":{
    "type": "unnest",
    "base": {
      "type": "table",
      "name": "nested_data"
    },
    "virtualColumn": {
      "type": "expression",
      "name": "dim45",
      "expression": "array_concat(\"dim4\",\"dim5\")",
      "outputType": "ARRAY<STRING>"
    },
  }
  "intervals": {
    "type": "intervals",
    "intervals": [
      "-146136543-09-08T08:23:32.096Z/146140482-04-24T15:36:27.903Z"
    ]
  },
  "resultFormat": "compactedList",
  "limit": 1001,
  "columns": [
    "dim45",
    "m1"
  ],
  "granularity": {
    "type": "all"
  },
  "context": {
    "debug": true,
    "useCache": false
  }
}
```

</details>

### 同时展开普通列和虚拟列 {#unnest-a-column-and-a-virtual-column}

以下 Scan 查询把列 `dim3` 展开为 `d3`，并把由 `dim4` 和 `dim5` 组成的虚拟列展开为列 `d45`，然后返回这些源列及其展开后的版本。

<details>
<summary>显示查询</summary>

```json
{
  "queryType": "scan",
  "dataSource": {
    "type": "unnest",
    "base": {
      "type": "unnest",
      "base": {
        "type": "table",
        "name": "nested_data"
      },

"virtualColumn": {
        "type": "expression",
        "name": "d3",
        "expression": "\"dim3\"",
        "outputType": "STRING"
      },
    },
    "virtualColumn": {
      "type": "expression",
      "name": "d45",
      "expression": "array(\"dim4\",\"dim5\")",
      "outputType": "ARRAY<STRING>"
    },
  },
  "intervals": {
    "type": "intervals",
    "intervals": [
      "-146136543-09-08T08:23:32.096Z/146140482-04-24T15:36:27.903Z"
    ]
  },
  "resultFormat": "compactedList",
  "limit": 1001,
  "columns": [
    "dim3",
    "d3",
    "dim4",
    "dim5",
    "d45"
  ],
  "context": {
    "queryId": "2618b9ce-6c0d-414e-b88d-16fb59b9c481",
    "sqlOuterLimit": 1001,
    "sqlQueryId": "2618b9ce-6c0d-414e-b88d-16fb59b9c481",
    "useNativeQueryExplain": true
  },
  "granularity": {
    "type": "all"
  }
}
```

</details>

## 了解更多 {#learn-more}

更多信息请参阅：
-  [UNNEST SQL 函数](../querying/sql.md#unnest)
- [数据源中的 `unnest`](../querying/datasource.md#unnest)
