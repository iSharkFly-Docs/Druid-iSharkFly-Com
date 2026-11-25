---
title: "追加数据"
sidebar_label: "追加数据"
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

# 追加数据

本教程介绍如何使用 Apache&circledR; Druid SQL 的 [INSERT](../multi-stage-query/reference.md#insert) 函数向[数据源](../design/storage.md)追加数据，而不改变已有数据。
本教程中的示例使用[多阶段查询（MSQ）](../multi-stage-query/index.md)任务引擎来执行 SQL 语句。

## 前提条件 {#prerequisites}

在按照本教程的步骤操作之前，请按照[快速入门（本地）](index.md)下载 Druid，并在本地机器上运行。你不需要向 Druid 集群加载任何数据。

你应当熟悉在 Druid 中查询数据。如果还没有，请先完成[查询数据](../tutorials/tutorial-query.md)教程。

## 加载示例数据 {#load-sample-data}

使用 [INSERT](../multi-stage-query/reference.md#insert) 和 [EXTERN](../multi-stage-query/reference.md#extern-function) 函数加载示例数据集。EXTERN 函数可以读取外部数据，或者写入外部位置。

在 Druid [Web 控制台](../operations/web-console.md)中，进入 **Query**（查询）视图并运行以下查询：

```sql
INSERT INTO "append_tutorial"
SELECT
  TIME_PARSE("timestamp") AS "__time",
  "animal",
  "number"
FROM TABLE(
  EXTERN(
    '{"type":"inline","data":"{\"timestamp\":\"2024-01-01T07:01:35Z\",\"animal\":\"octopus\", \"number\":115}\n{\"timestamp\":\"2024-01-01T05:01:35Z\",\"animal\":\"mongoose\", \"number\":737}\n{\"timestamp\":\"2024-01-01T06:01:35Z\",\"animal\":\"snake\", \"number\":1234}\n{\"timestamp\":\"2024-01-01T01:01:35Z\",\"animal\":\"lion\", \"number\":300}\n{\"timestamp\":\"2024-01-02T07:01:35Z\",\"animal\":\"seahorse\", \"number\":115}\n{\"timestamp\":\"2024-01-02T05:01:35Z\",\"animal\":\"skunk\", \"number\":737}\n{\"timestamp\":\"2024-01-02T06:01:35Z\",\"animal\":\"iguana\", \"number\":1234}\n{\"timestamp\":\"2024-01-02T01:01:35Z\",\"animal\":\"opossum\", \"number\":300}"}',
      '{"type":"json"}'
    )
  ) EXTEND ("timestamp" VARCHAR, "animal" VARCHAR, "number" BIGINT)
PARTITIONED BY DAY
```

生成的 `append_tutorial` 数据源包含两天内八种动物的记录。
要查看结果，请打开一个新标签页并运行以下查询：

```sql
SELECT * FROM "append_tutorial"
```

<details>
<summary> 查看结果</summary>

| `__time` | `animal` | `number`|
| -- | -- | -- |
| `2024-01-01T01:01:35.000Z`| `lion`| 300 |
| `2024-01-01T05:01:35.000Z`| `mongoose`| 737 |
| `2024-01-01T06:01:35.000Z`| `snake`| 1234 |
| `2024-01-01T07:01:35.000Z`| `octopus`| 115 |
| `2024-01-02T01:01:35.000Z`| `opossum`| 300 |
| `2024-01-02T05:01:35.000Z`| `skunk`| 737 |
| `2024-01-02T06:01:35.000Z`| `iguana`| 1234 |
| `2024-01-02T07:01:35.000Z`| `seahorse`| 115 |

</details>

## 追加数据 {#append-data-1}

你可以使用 INSERT 函数向数据源追加数据，而不改变已有数据。
在新标签页中运行以下查询，摄取数据并将其追加到 `append_tutorial` 数据源：

```sql
INSERT INTO "append_tutorial"
SELECT
  TIME_PARSE("timestamp") AS "__time",
  "animal",
  "number"
FROM TABLE(
  EXTERN(
    '{"type":"inline","data":"{\"timestamp\":\"2024-01-03T01:09:35Z\",\"animal\":\"zebra\", \"number\":233}\n{\"timestamp\":\"2024-01-04T07:01:35Z\",\"animal\":\"bear\", \"number\":577}\n{\"timestamp\":\"2024-01-04T05:01:35Z\",\"animal\":\"falcon\", \"number\":848}\n{\"timestamp\":\"2024-01-04T06:01:35Z\",\"animal\":\"giraffe\", \"number\":113}\n{\"timestamp\":\"2024-01-04T01:01:35Z\",\"animal\":\"rhino\", \"number\":473}"}',
    '{"type":"json"}'
    )
  ) EXTEND ("timestamp" VARCHAR, "animal" VARCHAR, "number" BIGINT)
PARTITIONED BY DAY
```

Druid 会在 `seahorse` 之后添加后续日期的行。
任务完成后，打开一个新标签页并运行以下查询查看结果：

```sql
SELECT * FROM "append_tutorial"
```

<details>
<summary> 查看结果</summary>

| `__time` | `animal` | `number`|
| -- | -- | -- |
| `2024-01-01T01:01:35.000Z`| `lion`| 300 |
| `2024-01-01T05:01:35.000Z`| `mongoose`| 737 |
| `2024-01-01T06:01:35.000Z`| `snake`| 1234 |
| `2024-01-01T07:01:35.000Z`| `octopus`| 115 |
| `2024-01-02T01:01:35.000Z`| `opossum`| 300 |
| `2024-01-02T05:01:35.000Z`| `skunk`| 737 |
| `2024-01-02T06:01:35.000Z`| `iguana`| 1234 |
| `2024-01-02T07:01:35.000Z`| `seahorse`| 115 |
| `2024-01-03T01:09:35.000Z`| `zebra`| 233 |
| `2024-01-04T01:01:35.000Z`| `rhino`| 473 |
| `2024-01-04T05:01:35.000Z`| `falcon`| 848 |
| `2024-01-04T06:01:35.000Z`| `giraffe`| 113 |
| `2024-01-04T07:01:35.000Z`| `bear`| 577 |

</details>

## 了解更多 {#learn-more}

更多信息请参阅以下主题：

* [基于 SQL 的摄取参考](../multi-stage-query/reference.md)：MSQ 架构的参考文档。
* [基于 SQL 的摄取查询示例](../multi-stage-query/examples.md)：使用 MSQ 任务引擎的示例查询。
