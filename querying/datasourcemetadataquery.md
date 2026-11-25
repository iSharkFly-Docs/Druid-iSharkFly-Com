---
title: "DatasourceMetadata 查询"
sidebar_label: "DatasourceMetadata"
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

# DatasourceMetadata 查询

:::info
 Apache&circledR; Druid 支持两种查询语言：[Druid SQL](sql.md) 和[原生查询](querying.md)。
 本文档介绍的查询类型
 仅在原生查询语言中可用。
:::

数据源元数据（Data Source Metadata）查询返回某个数据源的元数据信息。这类查询返回以下信息：

* `maxIngestedEventTime`：该数据源最近一次摄取的事件的时间戳。对于实时数据源，如果使用了 `queryGranularity`，该值可能晚于 `MAX(__time)`。对于非实时数据源，该值等同于 `MAX(__time)`。

这类查询的语法如下：

```json
{
    "queryType" : "dataSourceMetadata",
    "dataSource": "sample_datasource"
}
```

数据源元数据查询主要包含 2 个部分：

|属性|描述|是否必需|
|--------|-----------|---------|
|queryType|该字符串应始终为 "dataSourceMetadata"；Apache&circledR; Druid 首先根据它来确定如何解析该查询|是|
|dataSource|一个字符串或对象，定义要查询的数据源，非常类似于关系型数据库中的表。更多信息请参阅 [DataSource](../querying/datasource.md)。|是|
|context|请参阅[查询上下文参考](../querying/query-context-reference.md)|否|

结果的格式如下：

```json
[ {
  "timestamp" : "2013-05-09T18:24:00.000Z",
  "result" : {
    "maxIngestedEventTime" : "2013-05-09T18:24:09.007Z"
  }
} ]
```
