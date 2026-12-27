---
title: "Sampler API"
sidebar_label: "Sampler"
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

# Sampler API

在提交摄取任务之前，可以使用 Sampler 预览 Druid 如何解析输入行。
采样结果在响应中返回。它不会发布段，也不会创建数据源。

## 采样输入行 {#sample-input-rows}

`POST` `/druid/indexer/v1/sampler`

在 `spec` 字段中发送 JSON 格式的[摄取规范](../ingestion/ingestion-spec.md)。
对于批量输入，将顶层的 `type` 设置为 `index`。
可以设置 `samplerConfig.numRows` 来限制样本大小。
默认为 200 行，最大为 5,000 行。如果输入已结束或采样超时，Sampler 返回的行数可能少于指定值。
如需为采样留出更多时间，可以将 `samplerConfig.timeoutMs` 从默认的 10,000 毫秒调大。

在启用了授权的集群上，请求需要 `STATE WRITE` 权限。如果启用了输入源安全，还需要对输入源类型具有读取权限。

### 示例 {#example}

此请求使用[内联输入源](../ingestion/input-sources.md#inline-input-source)预览一行 JSON 数据。
在本地快速入门环境中，将其发送到 Router：

```bash
curl -X POST 'http://localhost:8888/druid/indexer/v1/sampler' \
  -H 'Content-Type: application/json' \
  --data-binary @- <<'JSON'
{
  "type": "index",
  "spec": {
    "dataSchema": {
      "dataSource": "sample",
      "timestampSpec": { "column": "observed", "format": "iso" },
      "dimensionsSpec": { "dimensions": ["city"] }
    },
    "ioConfig": {
      "type": "index",
      "inputSource": {
        "type": "inline",
        "data": "{\"observed\":\"2026-01-15T09:00:00Z\",\"city\":\"Denver\"}"
      },
      "inputFormat": { "type": "json" }
    }
  },
  "samplerConfig": { "numRows": 1 }
}
JSON
```

将响应中的 `data[0].input` 与 `data[0].parsed` 进行比较。对于这一行，input 包含原始的 `observed` 字符串。
解析后的行包含 `city` 以及以 Unix 纪元以来的毫秒数表示的 `__time` 值。如果某行无法解析，请改为检查其 `unparseable` 和 `error` 字段。

顶层的 `numRowsRead` 和 `numRowsIndexed` 计数指的是样本，而不是存储在 Druid 中的行。
