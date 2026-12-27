---
title: "迁移指南：front-coded 字典"
sidebar_label: "Front-coded 字典"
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

# 迁移指南：front-coded 字典

Apache&circledR; Druid 对 STRING 列使用字典编码以获得更好的压缩率：每个字符串值都会被加入按字典序排序的字典中，实际的列只存储指向字典条目的指针。
Front coding（前缀编码）是一种可选的增量编码策略，可以进一步压缩 Druid 中的 STRING 列和 [COMPLEX&lt;json&gt;](../querying/nested-columns.md) 列，且对性能的影响很小。
Front-coded 字典通过优化具有共同前缀的值，避免存储重复数据，从而减少存储空间并提升性能。
例如，如果你在跟踪网站访问记录，大多数 URL 都以 `https://domain.xyz/` 开头，存储此类数据集时，front coding 可以利用这一模式获得更优的压缩效果。

所有类型的摄取都可以使用 front coding。

## 启用 front coding {#enable-front-coding}

要启用 front coding，请在你的[摄取规范](../ingestion/ingestion-spec.md)的 `tuningConfig` 对象中，将 `indexSpec.stringDictionaryEncoding.type` 设置为 `frontCoded`。

你可以指定以下可选属性：

* `bucketSize`：在一个桶中放置的值的数量，用于执行增量编码。设置此属性后，索引任务会使用指定桶大小的压缩字典来写入段。你可以将其设置为任意小于或等于 128 的 2 的幂。`bucketSize` 默认为 4。
* `formatVersion`：指定使用的 front coding 版本。可选值为 0 和 1（版本 1 支持 Druid 26.0.0 及更高版本）。`formatVersion` 默认为 1。

例如：

```json
"tuningConfig": {
  "indexSpec": {
    "stringDictionaryEncoding": {
      "type":"frontCoded",
      "bucketSize": 4,
      "formatVersion": 1
    }
  }
}
```

对于基于 SQL 的摄取，你可以将 `indexSpec` 添加到查询上下文中。
在 Web 控制台中，从 *Engine:* 菜单的上下文中选择 *Edit context*，然后输入 `indexSpec`。例如：

```json
{
...
"indexSpec": {
  "stringDictionaryEncoding": {
  "type": "frontCoded",
  "bucketSize": 4,
  "formatVersion": 1
  }
}
}
```

对于基于 SQL 的摄取 API 的 API 调用，请在请求负载的上下文中包含 `indexSpec`。例如：

```json
{
"query": ...
"context": {
  "maxNumTasks": 3
  "indexSpec": {
  "stringDictionaryEncoding": {
    "type": "frontCoded",
    "bucketSize": 4,
    "formatVersion": 1
   }
  }
}
```

## 从 Druid 25.0.0 升级 {#upgrade-from-druid-25-0-0}

Druid 26.0.0 引入了新版本的 front-coded 字典，即版本 1，通常读取速度更快，存储空间更小。
升级到 Druid 26.0.0 及更高版本时，Druid 会继续将 front coding 设置默认为版本 0。
这一默认值可以实现向 Druid 25.0.0 的无缝降级。

要使用较新的版本，请将 `formatVersion` 属性设置为 1：

```
"tuningConfig": {
  "indexSpec": {
    "stringDictionaryEncoding": {
      "type":"frontCoded",
      "bucketSize": 4,
      "formatVersion": 1
    }
  }
}
```

## 降级到 Druid 25.0.0 {#downgrade-to-druid-25-0-0}

升级到版本 1 之后，你将无法再无缝降级到 Druid 25.0.0。
要降级到 Druid 25.0.0，请将 `stringDictionaryEncoding.formatVersion` 属性设置为 0，然后重新摄取数据。

## 降级到 Druid 25.0.0 之前的版本 {#downgrade-to-a-version-preceding-druid-25-0-0}

Druid 25.0.0 之前的版本无法读取包含 front-coded 字典的段。要降级到更早的版本，你必须删除包含 front-coded 字典的段，或者将 `stringDictionaryEncoding.type` 设置为 `utf8` 后重新摄取这些段。
