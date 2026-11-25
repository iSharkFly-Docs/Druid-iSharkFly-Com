---
title: "Having 过滤器（groupBy）"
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

# Having 过滤器（groupBy）

:::info
 Apache&circledR; Druid 支持两种查询语言：[Druid SQL](sql.md) 和[原生查询](querying.md)。
 本文档介绍的是原生查询语言。
 关于 SQL 中可用的函数，请参阅
 [SQL 文档](sql-scalar.md)。
:::

having 子句是一个 JSON 对象，它通过对聚合值指定条件，来确定 groupBy 查询应返回哪些行。

它本质上等同于 SQL 中的 HAVING 子句。

Apache&circledR; Druid 支持以下几种类型的 having 子句。

### 查询过滤器 {#query-filters}

查询过滤器类型的 HavingSpec 允许在查询的 Having 部分使用所有 [Druid 查询过滤器](filters.md)。

查询过滤器 HavingSpec 的语法如下：

```json
{
    "queryType": "groupBy",
    "dataSource": "sample_datasource",
    ...
    "having":
        {
            "type" : "filter",
            "filter" : <any Druid query filter>
        }
}
```

例如，使用 selector 过滤器：


```json
{
    "queryType": "groupBy",
    "dataSource": "sample_datasource",
    ...
    "having":
        {
            "type" : "filter",
            "filter" : {
              "type": "selector",
              "dimension" : "<dimension>",
              "value" : "<dimension_value>"
            }
        }
}
```

你可以使用 "filter" 类型的 HavingSpec，通过对 "\_\_time" 列应用过滤器，
按结果行的时间戳进行过滤。

### 数值过滤器 {#numeric-filters}

最简单的 having 子句是数值过滤器。
数值过滤器可以作为更复杂的布尔过滤器表达式的基础过滤器。

下面是一个 having 子句数值过滤器的示例：

```json
{
    "queryType": "groupBy",
    "dataSource": "sample_datasource",
    ...
    "having":
        {
            "type": "greaterThan",
            "aggregation": "<aggregate_metric>",
            "value": <numeric_value>
        }
}
```

#### 等于（Equal To） {#equal-to}

equalTo 过滤器匹配聚合值等于指定值的行。
`equalTo` 过滤器的语法如下：

```json
{
    "queryType": "groupBy",
    "dataSource": "sample_datasource",
    ...
    "having":
        {
            "type": "equalTo",
            "aggregation": "<aggregate_metric>",
            "value": <numeric_value>
        }
}
```

这等同于 `HAVING <aggregate> = <value>`。

#### 大于（Greater Than） {#greater-than}

greaterThan 过滤器匹配聚合值大于给定值的行。
`greaterThan` 过滤器的语法如下：

```json
{
    "queryType": "groupBy",
    "dataSource": "sample_datasource",
    ...
    "having":
        {
            "type": "greaterThan",
            "aggregation": "<aggregate_metric>",
            "value": <numeric_value>
        }
}
```

这等同于 `HAVING <aggregate> > <value>`。

#### 小于（Less Than） {#less-than}

lessThan 过滤器匹配聚合值小于指定值的行。
`greaterThan` 过滤器的语法如下：

```json
{
    "queryType": "groupBy",
    "dataSource": "sample_datasource",
    ...
    "having":
        {
            "type": "lessThan",
            "aggregation": "<aggregate_metric>",
            "value": <numeric_value>
        }
}
```

这等同于 `HAVING <aggregate> < <value>`。



### 维度选择过滤器 {#dimension-selector-filter}

#### dimSelector {#dimselector}

dimSelector 过滤器匹配维度值等于指定值的行。
`dimSelector` 过滤器的语法如下：

```json
{
    "queryType": "groupBy",
    "dataSource": "sample_datasource",
    ...
    "having":
       {
            "type": "dimSelector",
            "dimension": "<dimension>",
            "value": <dimension_value>
        }
}
```


### 逻辑表达式过滤器 {#logical-expression-filters}

#### AND {#and}

AND 过滤器的语法如下：

```json
{
    "queryType": "groupBy",
    "dataSource": "sample_datasource",
    ...
    "having":
        {
            "type": "and",
            "havingSpecs": [
                {
                    "type": "greaterThan",
                    "aggregation": "<aggregate_metric>",
                    "value": <numeric_value>
                },
                {
                    "type": "lessThan",
                    "aggregation": "<aggregate_metric>",
                    "value": <numeric_value>
                }
            ]
        }
}
```

#### OR {#or}

OR 过滤器的语法如下：

```json
{
    "queryType": "groupBy",
    "dataSource": "sample_datasource",
    ...
    "having":
        {
            "type": "or",
            "havingSpecs": [
                {
                    "type": "greaterThan",
                    "aggregation": "<aggregate_metric>",
                    "value": <numeric_value>
                },
                {
                    "type": "equalTo",
                    "aggregation": "<aggregate_metric>",
                    "value": <numeric_value>
                }
            ]
        }
}
```

#### NOT {#not}

NOT 过滤器的语法如下：

```json
{
    "queryType": "groupBy",
    "dataSource": "sample_datasource",
    ...
    "having":
        {
        "type": "not",
        "havingSpec":
            {
                "type": "equalTo",
                "aggregation": "<aggregate_metric>",
                "value": <numeric_value>
            }
        }
}
```
