---
title: "SQL 查询转换"
sidebar_label: "SQL 查询转换"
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

# SQL 查询转换

:::info
 Apache&circledR; Druid 支持两种查询语言：Druid SQL 和[原生查询](querying.md)。
 本文介绍的是 Druid SQL 语言。
:::

Druid 使用 [Apache Calcite](https://calcite.apache.org/) 解析和规划 SQL 查询。
Druid 会将 SQL 语句转换为其[基于 JSON 的原生查询语言](querying.md)。
一般来说，与原生查询相比，使用 Druid SQL 唯一的轻微性能损失，就是在 Broker 上转换 SQL 带来的少量开销。

本文介绍一些最佳实践和工具，帮助你获得良好的性能，并尽量减少转换带来的影响。

## 最佳实践 {#best-practices}

在研究 Druid SQL 查询转换为原生查询对性能的影响时，可以参考以下最佳实践（并非完整
列表）。

1. 如果你在主时间列 `__time` 上编写了过滤条件，请确保它被正确转换为
`"intervals"` 过滤器，详见下文[时间过滤器](#time-filters)一节。如果没有，你可能需要修改
过滤条件的写法。

2. 尽量避免在连接（join）下使用子查询：子查询会影响性能和可扩展性。这包括由类型不匹配的条件
生成的隐式子查询，以及由使用表达式引用右侧的条件所生成的
隐式子查询。

3. 目前，Druid 不支持将谓词（条件和过滤器）下推到 Join 之后（即下推到
Join 的子节点中）。Druid 只支持将来自 join 上方的谓词下推到
join 中。因此，谓词和过滤器在 Druid SQL 中的位置非常重要。
同样由于这个原因，应避免使用逗号连接。

4. 阅读[查询执行](query-execution.md)页面，了解各种类型的原生查询
是如何执行的。

5. 解读 EXPLAIN PLAN 输出时要谨慎，如有疑问，请使用请求日志。请求日志会显示
实际运行的原生查询。详见[下一节](#interpreting-explain-plan-output)。

6. 如果遇到某个查询本可以规划得更好，欢迎
[在 GitHub 上提交 issue](https://github.com/apache/druid/issues/new/choose)。如果能附上可复现的测试用例，
我们将不胜感激。

## 解读 EXPLAIN PLAN 输出 {#interpreting-explain-plan-output}

[EXPLAIN PLAN](sql.md#explain-plan) 功能可以帮助你了解给定的 SQL 查询
会如何转换为原生查询。
EXPLAIN PLAN 语句返回：
- `PLAN` 列，包含 Druid 将要运行的原生查询组成的 JSON 数组
- `RESOURCES` 列，描述查询所使用的资源
- `ATTRIBUTES` 列，描述查询的属性，包括：
  - `statementType`：SQL 语句类型
  - `targetDataSource`：INSERT 或 REPLACE 语句中的目标数据源
  - `partitionedBy`：INSERT 或 REPLACE 语句中基于时间的分区粒度
  - `clusteredBy`：INSERT 或 REPLACE 语句中的聚簇列
  - `replaceTimeChunks`：REPLACE 语句中的时间块

示例 1：对 `wikipedia` 数据源执行 `SELECT` 查询的 EXPLAIN PLAN：

<details>
<summary>显示查询</summary>

```sql
EXPLAIN PLAN FOR
SELECT
  channel,
  COUNT(*)
FROM wikipedia
WHERE channel IN (SELECT page FROM wikipedia GROUP BY page ORDER BY COUNT(*) DESC LIMIT 10)
GROUP BY channel
```
</details>

上面的 EXPLAIN PLAN 查询返回以下结果：

<details>
<summary>显示结果</summary>

```json
[
  [
    {
      "query": {
        "queryType": "topN",
        "dataSource": {
          "type": "join",
          "left": {
            "type": "table",
            "name": "wikipedia"
          },
          "right": {
            "type": "query",
            "query": {
              "queryType": "groupBy",
              "dataSource": {
                "type": "table",
                "name": "wikipedia"
              },
              "intervals": {
                "type": "intervals",
                "intervals": [
                  "-146136543-09-08T08:23:32.096Z/146140482-04-24T15:36:27.903Z"
                ]
              },
              "granularity": {
                "type": "all"
              },
              "dimensions": [
                {
                  "type": "default",
                  "dimension": "page",
                  "outputName": "d0",
                  "outputType": "STRING"
                }
              ],
              "aggregations": [
                {
                  "type": "count",
                  "name": "a0"
                }
              ],
              "limitSpec": {
                "type": "default",
                "columns": [
                  {
                    "dimension": "a0",
                    "direction": "descending",
                    "dimensionOrder": {
                      "type": "numeric"
                    }
                  }
                ],
                "limit": 10
              },
              "context": {
                "sqlOuterLimit": 101,
                "sqlQueryId": "ee616a36-c30c-4eae-af00-245127956e42",
                "useApproximateCountDistinct": false,
                "useApproximateTopN": false
              }
            }
          },
          "rightPrefix": "j0.",
          "condition": "(\"channel\" == \"j0.d0\")",
          "joinType": "INNER"
        },
        "dimension": {
          "type": "default",
          "dimension": "channel",
          "outputName": "d0",
          "outputType": "STRING"
        },
        "metric": {
          "type": "dimension",
          "ordering": {
            "type": "lexicographic"
          }
        },
        "threshold": 101,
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
            "type": "count",
            "name": "a0"
          }
        ],
        "context": {
          "sqlOuterLimit": 101,
          "sqlQueryId": "ee616a36-c30c-4eae-af00-245127956e42",
          "useApproximateCountDistinct": false,
          "useApproximateTopN": false
        }
      },
      "signature": [
        {
          "name": "d0",
          "type": "STRING"
        },
        {
          "name": "a0",
          "type": "LONG"
        }
      ],
      "columnMappings": [
        {
          "queryColumn": "d0",
          "outputColumn": "channel"
        },
        {
          "queryColumn": "a0",
          "outputColumn": "EXPR$1"
        }
      ]
    }
  ],
  [
    {
      "name": "wikipedia",
      "type": "DATASOURCE"
    }
  ],
  {
    "statementType": "SELECT"
  }
]
```
</details>

示例 2：向 `wikipedia` 数据源插入数据的 `INSERT` 查询的 EXPLAIN PLAN：

<details>
<summary>显示查询</summary>

```sql
EXPLAIN PLAN FOR
INSERT INTO wikipedia2
SELECT
  TIME_PARSE("timestamp") AS __time,
  namespace,
  cityName,
  countryName,
  regionIsoCode,
  metroCode,
  countryIsoCode,
  regionName
FROM TABLE(
    EXTERN(
      '{"type":"http","uris":["https://druid.apache.org/data/wikipedia.json.gz"]}',
      '{"type":"json"}',
      '[{"name":"timestamp","type":"string"},{"name":"namespace","type":"string"},{"name":"cityName","type":"string"},{"name":"countryName","type":"string"},{"name":"regionIsoCode","type":"string"},{"name":"metroCode","type":"long"},{"name":"countryIsoCode","type":"string"},{"name":"regionName","type":"string"}]'
    )
  )
PARTITIONED BY ALL
```
</details>


上面的 EXPLAIN PLAN 返回以下结果：

<details>
<summary>显示结果</summary>

```json
[
  [
    {
      "query": {
        "queryType": "scan",
        "dataSource": {
          "type": "external",
          "inputSource": {
            "type": "http",
            "uris": [
              "https://druid.apache.org/data/wikipedia.json.gz"
            ]
          },
          "inputFormat": {
            "type": "json"
          },
          "signature": [
            {
              "name": "timestamp",
              "type": "STRING"
            },
            {
              "name": "namespace",
              "type": "STRING"
            },
            {
              "name": "cityName",
              "type": "STRING"
            },
            {
              "name": "countryName",
              "type": "STRING"
            },
            {
              "name": "regionIsoCode",
              "type": "STRING"
            },
            {
              "name": "metroCode",
              "type": "LONG"
            },
            {
              "name": "countryIsoCode",
              "type": "STRING"
            },
            {
              "name": "regionName",
              "type": "STRING"
            }
          ]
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
            "expression": "timestamp_parse(\"timestamp\",null,'UTC')",
            "outputType": "LONG"
          }
        ],
        "resultFormat": "compactedList",
        "columns": [
          "cityName",
          "countryIsoCode",
          "countryName",
          "metroCode",
          "namespace",
          "regionIsoCode",
          "regionName",
          "v0"
        ],
        "context": {
          "finalizeAggregations": false,
          "forceExpressionVirtualColumns": true,
          "groupByEnableMultiValueUnnesting": false,
          "maxNumTasks": 5,
          "multiStageQuery": true,
          "queryId": "42e3de2b-daaf-40f9-a0e7-2c6184529ea3",
          "scanSignature": "[{\"name\":\"cityName\",\"type\":\"STRING\"},{\"name\":\"countryIsoCode\",\"type\":\"STRING\"},{\"name\":\"countryName\",\"type\":\"STRING\"},{\"name\":\"metroCode\",\"type\":\"LONG\"},{\"name\":\"namespace\",\"type\":\"STRING\"},{\"name\":\"regionIsoCode\",\"type\":\"STRING\"},{\"name\":\"regionName\",\"type\":\"STRING\"},{\"name\":\"v0\",\"type\":\"LONG\"}]",
          "sqlInsertSegmentGranularity": "{\"type\":\"all\"}",
          "sqlQueryId": "42e3de2b-daaf-40f9-a0e7-2c6184529ea3",
          "useNativeQueryExplain": true
        },
        "granularity": {
          "type": "all"
        }
      },
      "signature": [
        {
          "name": "v0",
          "type": "LONG"
        },
        {
          "name": "namespace",
          "type": "STRING"
        },
        {
          "name": "cityName",
          "type": "STRING"
        },
        {
          "name": "countryName",
          "type": "STRING"
        },
        {
          "name": "regionIsoCode",
          "type": "STRING"
        },
        {
          "name": "metroCode",
          "type": "LONG"
        },
        {
          "name": "countryIsoCode",
          "type": "STRING"
        },
        {
          "name": "regionName",
          "type": "STRING"
        }
      ],
      "columnMappings": [
        {
          "queryColumn": "v0",
          "outputColumn": "__time"
        },
        {
          "queryColumn": "namespace",
          "outputColumn": "namespace"
        },
        {
          "queryColumn": "cityName",
          "outputColumn": "cityName"
        },
        {
          "queryColumn": "countryName",
          "outputColumn": "countryName"
        },
        {
          "queryColumn": "regionIsoCode",
          "outputColumn": "regionIsoCode"
        },
        {
          "queryColumn": "metroCode",
          "outputColumn": "metroCode"
        },
        {
          "queryColumn": "countryIsoCode",
          "outputColumn": "countryIsoCode"
        },
        {
          "queryColumn": "regionName",
          "outputColumn": "regionName"
        }
      ]
    }
  ],
  [
    {
      "name": "EXTERNAL",
      "type": "EXTERNAL"
    },
    {
      "name": "wikipedia",
      "type": "DATASOURCE"
    }
  ],
  {
    "statementType": "INSERT",
    "targetDataSource": "wikipedia",
    "partitionedBy": {
      "type": "all"
    }
  }
]
```
</details>

示例 3：`REPLACE` 查询的 EXPLAIN PLAN，该查询以 `DAY` 时间分区替换 `wikipedia` 数据源中的全部数据，
并以 `cityName` 和 `countryName` 作为聚簇列：

<details>
<summary>显示查询</summary>

```sql
EXPLAIN PLAN FOR
REPLACE INTO wikipedia
OVERWRITE ALL
SELECT
  TIME_PARSE("timestamp") AS __time,
  namespace,
  cityName,
  countryName,
  regionIsoCode,
  metroCode,
  countryIsoCode,
  regionName
FROM TABLE(
    EXTERN(
      '{"type":"http","uris":["https://druid.apache.org/data/wikipedia.json.gz"]}',
      '{"type":"json"}',
      '[{"name":"timestamp","type":"string"},{"name":"namespace","type":"string"},{"name":"cityName","type":"string"},{"name":"countryName","type":"string"},{"name":"regionIsoCode","type":"string"},{"name":"metroCode","type":"long"},{"name":"countryIsoCode","type":"string"},{"name":"regionName","type":"string"}]'
    )
  )
PARTITIONED BY DAY
CLUSTERED BY cityName, countryName
```
</details>


上面的 EXPLAIN PLAN 查询返回以下结果：

<details>
<summary>显示结果</summary>

```json
[
  [
    {
      "query": {
        "queryType": "scan",
        "dataSource": {
          "type": "external",
          "inputSource": {
            "type": "http",
            "uris": [
              "https://druid.apache.org/data/wikipedia.json.gz"
            ]
          },
          "inputFormat": {
            "type": "json"
          },
          "signature": [
            {
              "name": "timestamp",
              "type": "STRING"
            },
            {
              "name": "namespace",
              "type": "STRING"
            },
            {
              "name": "cityName",
              "type": "STRING"
            },
            {
              "name": "countryName",
              "type": "STRING"
            },
            {
              "name": "regionIsoCode",
              "type": "STRING"
            },
            {
              "name": "metroCode",
              "type": "LONG"
            },
            {
              "name": "countryIsoCode",
              "type": "STRING"
            },
            {
              "name": "regionName",
              "type": "STRING"
            }
          ]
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
            "expression": "timestamp_parse(\"timestamp\",null,'UTC')",
            "outputType": "LONG"
          }
        ],
        "resultFormat": "compactedList",
        "columns": [
          "cityName",
          "countryIsoCode",
          "countryName",
          "metroCode",
          "namespace",
          "regionIsoCode",
          "regionName",
          "v0"
        ],
        "context": {
          "finalizeAggregations": false,
          "groupByEnableMultiValueUnnesting": false,
          "maxNumTasks": 5,
          "queryId": "d88e0823-76d4-40d9-a1a7-695c8577b79f",
          "scanSignature": "[{\"name\":\"cityName\",\"type\":\"STRING\"},{\"name\":\"countryIsoCode\",\"type\":\"STRING\"},{\"name\":\"countryName\",\"type\":\"STRING\"},{\"name\":\"metroCode\",\"type\":\"LONG\"},{\"name\":\"namespace\",\"type\":\"STRING\"},{\"name\":\"regionIsoCode\",\"type\":\"STRING\"},{\"name\":\"regionName\",\"type\":\"STRING\"},{\"name\":\"v0\",\"type\":\"LONG\"}]",
          "sqlInsertSegmentGranularity": "\"DAY\"",
          "sqlQueryId": "d88e0823-76d4-40d9-a1a7-695c8577b79f",
          "sqlReplaceTimeChunks": "all"
        },
        "granularity": {
          "type": "all"
        }
      },
      "signature": [
        {
          "name": "v0",
          "type": "LONG"
        },
        {
          "name": "namespace",
          "type": "STRING"
        },
        {
          "name": "cityName",
          "type": "STRING"
        },
        {
          "name": "countryName",
          "type": "STRING"
        },
        {
          "name": "regionIsoCode",
          "type": "STRING"
        },
        {
          "name": "metroCode",
          "type": "LONG"
        },
        {
          "name": "countryIsoCode",
          "type": "STRING"
        },
        {
          "name": "regionName",
          "type": "STRING"
        }
      ],
      "columnMappings": [
        {
          "queryColumn": "v0",
          "outputColumn": "__time"
        },
        {
          "queryColumn": "namespace",
          "outputColumn": "namespace"
        },
        {
          "queryColumn": "cityName",
          "outputColumn": "cityName"
        },
        {
          "queryColumn": "countryName",
          "outputColumn": "countryName"
        },
        {
          "queryColumn": "regionIsoCode",
          "outputColumn": "regionIsoCode"
        },
        {
          "queryColumn": "metroCode",
          "outputColumn": "metroCode"
        },
        {
          "queryColumn": "countryIsoCode",
          "outputColumn": "countryIsoCode"
        },
        {
          "queryColumn": "regionName",
          "outputColumn": "regionName"
        }
      ]
    }
  ],
  [
    {
      "name": "EXTERNAL",
      "type": "EXTERNAL"
    },
    {
      "name": "wikipedia",
      "type": "DATASOURCE"
    }
  ],
  {
    "statementType": "REPLACE",
    "targetDataSource": "wikipedia",
    "partitionedBy": "DAY",
    "clusteredBy": ["cityName","countryName"],
    "replaceTimeChunks": "all"
  }
]
```

</details>


在这个例子中，JOIN 运算符被转换为 `join` 数据源。有关其工作原理的更多信息，请参阅
[Join 转换](#joins)一节。

我们可以使用 Druid 的[请求日志](../configuration/index.md#request-logging)功能亲自验证这一点。启用
日志并运行该查询后，可以看到它实际上是以如下原生查询运行的。

```json
{
  "queryType": "groupBy",
  "dataSource": {
    "type": "join",
    "left": "wikipedia",
    "right": {
      "type": "query",
      "query": {
        "queryType": "topN",
        "dataSource": "wikipedia",
        "dimension": {"type": "default", "dimension": "page", "outputName": "d0"},
        "metric": {"type": "numeric", "metric": "a0"},
        "threshold": 10,
        "intervals": "-146136543-09-08T08:23:32.096Z/146140482-04-24T15:36:27.903Z",
        "granularity": "all",
        "aggregations": [
          { "type": "count", "name": "a0"}
        ]
      }
    },
    "rightPrefix": "j0.",
    "condition": "(\"page\" == \"j0.d0\")",
    "joinType": "INNER"
  },
  "intervals": "-146136543-09-08T08:23:32.096Z/146140482-04-24T15:36:27.903Z",
  "granularity": "all",
  "dimensions": [
    {"type": "default", "dimension": "channel", "outputName": "d0"}
  ],
  "aggregations": [
    { "type": "count", "name": "a0"}
  ]
}
```

## 查询类型 {#query-types}

Druid SQL 使用四种不同的原生查询类型。

- [Scan](scan-query.md) 用于不进行聚合的查询，即没有 GROUP BY，也没有 DISTINCT。

- [Timeseries](timeseriesquery.md) 用于按 `FLOOR(__time TO unit)` 或 `TIME_FLOOR(__time, period)` 进行 GROUP BY、没有其他分组表达式、没有 HAVING 子句、没有嵌套，并且要么没有 ORDER BY，要么
ORDER BY 的表达式与 GROUP BY 中的表达式相同的查询。对于有聚合函数但没有 GROUP BY 的“总计”查询，
也会使用 Timeseries。这种查询类型利用了 Druid 段按时间排序
这一特性。

- [TopN](topnquery.md) 默认用于按单个表达式分组、带有 ORDER BY 和 LIMIT
子句、没有 HAVING 子句且没有嵌套的查询。不过，TopN 查询类型在某些情况下会给出近似的排名
和结果；如果想避免这种情况，请将 "useApproximateTopN" 设置为 "false"。此外，还可以通过将 "useLexicographicTopN" 设置为 "false"，
禁用按字典序排序（按维度值排序）的 TopN 查询。
TopN 结果始终在内存中计算。详见 TopN 文档。

- [GroupBy](groupbyquery.md) 用于所有其他聚合，包括任何嵌套的聚合查询。Druid 的
GroupBy 是一种传统的聚合引擎：它提供精确的结果和排名，并支持多种
功能。GroupBy 会尽可能在内存中进行聚合，但如果内存不足以完成
查询，则可能溢写到磁盘。如果 ORDER BY 的表达式与
GROUP BY 子句中的相同，或者根本没有 ORDER BY，结果会从数据进程经由 Broker 以流式方式返回。如果查询的 ORDER BY 引用了
GROUP BY 子句中没有的表达式（例如聚合函数），Broker 就会在内存中物化结果列表，
其大小最多为 LIMIT 所指定的数量（如果有 LIMIT）。有关性能和内存使用调优的详细信息，请参阅 GroupBy
文档。

## 时间过滤器 {#time-filters}

对于所有原生查询类型，只要可能，`__time` 列上的过滤条件都会被转换为顶层查询的 "intervals"，
这使 Druid 可以利用其全局时间索引，快速裁剪需要扫描的数据集。
以下是会被识别并转换为 "intervals" 的时间过滤条件（并非完整列表）：

- `__time >= TIMESTAMP '2000-01-01 00:00:00'`（与绝对时间比较）
- `__time >= CURRENT_TIMESTAMP - INTERVAL '8' HOUR`（与相对时间比较）
- `FLOOR(__time TO DAY) = TIMESTAMP '2000-01-01 00:00:00'`（特定的某一天）

有关如何确认时间过滤条件是否按预期转换的详细信息，请参阅[解读 EXPLAIN PLAN 输出](#interpreting-explain-plan-output)
一节。

## 连接 {#joins}

SQL 连接运算符按以下方式转换为原生 join 数据源：

1. 原生层能够直接处理的连接会按字面转换为 [join 数据源](datasource.md#join)，
其 `left`、`right` 和 `condition` 是对原始 SQL 的忠实转换。这包括所有满足以下条件的 SQL 连接：
右侧是 lookup 或子查询，且连接条件是一个等式，等式一侧是基于左表的表达式，
另一侧是对右表的简单列引用，并且等式两侧的
数据类型相同。

2. 如果按原写法无法由原生 [join 数据源](datasource.md#join)直接处理，Druid SQL
会插入子查询使其可以运行。例如，`foo INNER JOIN bar ON foo.abc = LOWER(bar.def)` 无法
直接转换，因为右侧是一个表达式，而不是简单的列访问。Druid SQL 会插入一个子查询，
实际上将该子句转换为
`foo INNER JOIN (SELECT LOWER(def) AS def FROM bar) t ON foo.abc = t.def`。

3. Druid SQL 目前不会为了优化查询而对连接重新排序。

有关如何确认连接是否按预期转换的详细信息，请参阅[解读 EXPLAIN PLAN 输出](#interpreting-explain-plan-output)
一节。

有关连接如何执行的信息，请参阅[查询执行](query-execution.md#join)页面。

## 子查询 {#subqueries}

SQL 中的子查询通常会被转换为原生的 query 数据源。有关子查询如何执行的信息，请参阅
[查询执行](query-execution.md#query)页面。

:::info
 注意：WHERE 子句中的子查询（例如 `WHERE col1 IN (SELECT foo FROM ...)`）会被转换为内连接。
:::

## 近似算法 {#approximations}

在某些情况下，Druid SQL 会使用近似算法：

- `COUNT(DISTINCT col)` 聚合函数默认使用
[HyperLogLog](http://algo.inria.fr/flajolet/Publications/FlFuGaMe07.pdf) 的一种变体，这是一种快速的近似去重计数
算法。如果通过查询上下文或 Broker 配置将 "useApproximateCountDistinct" 设置为 "false"，
Druid SQL 将改为使用精确去重计数。

- 对单列进行 GROUP BY 并带有 ORDER BY 和 LIMIT 的查询，可能会使用 TopN 引擎执行，该引擎使用
近似算法。如果通过查询上下文或 Broker 配置将 "useApproximateTopN" 设置为 "false"，
Druid SQL 将改为使用精确的分组算法。

- 标明使用 sketch 或近似算法的聚合函数（例如 APPROX_COUNT_DISTINCT）无论如何配置，
始终是近似的。

**基于 data sketch 的近似函数的一个已知问题**

如果查询中的某个 sketch 达到 `maxStreamLength`（每个 sketch 中可存储的最大条目数），`APPROX_QUANTILE_DS` 和 `DS_QUANTILES_SKETCH` 函数可能会
失败并抛出 `IllegalStateException`。
详见 [GitHub issue 11544](https://github.com/apache/druid/issues/11544)。
要绕过该问题，可以通过查询上下文中的 `approxQuantileDsMaxStreamLength` 参数
增大最大流长度。由于该参数默认设置为 1,000,000,000，大多数情况下无需覆盖它。
有关每个流长度需要多少字节，请参阅 DataSketches 文档中的[准确度信息](https://datasketches.apache.org/docs/Quantiles/ClassicQuantilesSketch.html)。
该查询上下文参数只是规避这一已知问题的临时方案，在问题修复后的未来版本中可能会被移除。

## 不支持的功能 {#unsupported-features}

Druid 并不支持所有 SQL 功能。特别是，以下功能不受支持。

- 原生数据源（表、lookup、子查询）与[系统表](sql-metadata-tables.md)之间的 JOIN。
- 不是左右两侧表达式之间等式的 JOIN 条件。
- 条件中包含常量值的 JOIN 条件。
- 基于包含多值维度的列的 JOIN 条件。
- 非聚合查询中的 ORDER BY，但支持 `ORDER BY __time` 或 `ORDER BY __time DESC`。
  此限制仅适用于非聚合查询；在聚合查询中可以对任意列使用 ORDER BY。
- DDL 和 DML。
- 在[系统表](sql-metadata-tables.md)上使用 `TIME_PARSE`、`APPROX_QUANTILE_DS` 等 Druid 特有函数。

此外，SQL 语言并不支持 Druid 原生查询的部分功能。不受支持的 Druid 功能
包括：

- [Inline 数据源](datasource.md#inline)。
- [空间过滤器](geo.md)。
- [多值维度](sql-data-types.md#multi-value-strings)在 Druid SQL 中只实现了一部分。由于 SQL 规划器目前处理多值维度的方式，
它们在 SQL 查询和原生查询中的行为存在已知的
不一致。


