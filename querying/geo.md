---
title: "空间过滤器"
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

# 空间过滤器

:::info
 Apache&circledR; Druid 支持两种查询语言：[Druid SQL](../querying/sql.md) 和[原生查询](../querying/querying.md)。
 本文档介绍的功能仅在原生查询语言中可用。
:::

Apache&circledR; Druid 支持基于原点和边界，对建立了空间索引的列进行过滤。

本文介绍如何摄取空间数据以及如何使用空间过滤器进行查询。
关于 Druid 支持的其他过滤器，请参阅[查询过滤器](../querying/filters.md)。

## 空间索引 {#spatial-indexing}

空间索引是指将空间数据类型（例如 geometry 或 geography）的数据摄取到 Druid 中。

空间维度是包含以逗号分隔的坐标的字符串列。
在摄取规范中，你需要在 `dataSchema` 组件的 `dimensionsSpec` 对象中配置空间维度。

你可以使用 Druid 支持的任何[数据格式](../ingestion/data-formats.md)来提供空间维度。
以下示例展示了一个包含名为 `coordinates` 的空间维度的维度规范，该空间维度由输入字段 `x` 和 `y` 构成：

```json
{
 "dimensions": [
  {
   "type": "double",
   "name": "x"
  },
  {
   "type": "double",
   "name": "y"
  }
 ],
 "spatialDimensions": [
  {
   "dimName": "coordinates",
   "dims": [
    "x",
    "y"
   ]
  }
 ]
}
```

`spatialDimensions` 数组中的每个空间维度对象由以下字段定义：

|属性|描述|是否必需|
|--------|-----------|--------|
|`dimName`|空间维度的名称。你可以由其他维度构建空间维度，也可以使用事件中已存在的空间维度。如果空间维度已经存在，它必须是一个坐标值数组。|是|
|`dims`|构成该空间维度的维度名称列表。|否|

关于如何使用摄取规范配置摄取，请参阅[摄取规范参考](../ingestion/ingestion-spec.md)。
关于在 Druid 中加载数据的一般信息，请参阅[摄取](../ingestion/index.md)。

## 空间过滤器 {#spatial-filters-1}

[过滤器](../querying/filters.md)是一个 JSON 对象，用于指明哪些数据行应当参与查询的计算。
你可以使用空间过滤器对矩形、多边形等空间结构进行过滤。

空间过滤器的结构如下：

```json
"filter": {
  "type": "spatial",
  "dimension": <name_of_spatial_dimension>,
  "bound": <bound_type>
}
```

以下示例展示了一个使用矩形边界类型的空间过滤器：

```json
"filter" : {
    "type": "spatial",
    "dimension": "spatialDim",
    "bound": {
        "type": "rectangular",
        "minCoords": [10.0, 20.0],
        "maxCoords": [30.0, 40.0]
    }
```

空间过滤器中维度坐标的顺序必须与 `spatialDimensions` 数组中维度坐标的顺序一致。

### 边界类型 {#bound-types}

空间过滤器对象的 `bound` 属性用于按维度值的范围进行过滤。
你可以定义矩形（rectangular）、半径（radius）和多边形（polygon）三种过滤边界。

#### 矩形 {#rectangular}

`rectangular` 边界包含以下元素：

|属性|描述|是否必需|
|--------|-----------|--------|
|`minCoords`|最小维度坐标列表，格式为 [x, y]|是|
|`maxCoords`|最大维度坐标列表，格式为 [x, y]|是|

#### 半径 {#radius}

`radius` 边界包含以下元素：

|属性|描述|是否必需|
|--------|-----------|--------|
|`coords`|中心坐标，格式为 [x, y]|是|
|`radius`|按指定单位表示的浮点半径值|是|
|`radiusUnit`|半径单位的小写字符串值，默认值为 'euclidean'。允许的单位有 euclidean、meters、miles、kilometers。|否|

#### 多边形 {#polygon}

`polygon` 边界包含以下元素：

|属性|描述|是否必需|
|--------|-----------|--------|
|`abscissa`|多边形各顶点的横坐标|是|
|`ordinate`|多边形各顶点的纵坐标|是|
