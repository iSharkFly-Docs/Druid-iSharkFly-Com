---
title: "使用原生批量摄取加载数据"
sidebar_label: "使用原生批量摄取加载数据"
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

# 使用原生批量摄取加载数据

本主题介绍如何使用 Apache&circledR; Druid 的原生批量摄取功能来加载和查询数据文件。 

## 前提条件 {#prerequisites}

按照 [Druid 快速入门](index.md)中的说明安装 Druid、启动 Druid 服务并打开 Web 控制台。

## 加载数据 {#load-data}

摄取规范定义了 Druid 读取和存储的数据的 schema。摄取规范可以手工编写，也可以使用_数据加载器_生成，
本教程就是使用数据加载器，通过 Druid 的原生批量摄取来批量加载文件。

Druid 发行版自带了可供使用的示例数据。该示例数据位于 Druid 根目录下的 `quickstart/tutorial/wikiticker-2015-09-12-sampled.json.gz`，
内容是某一天的 Wikipedia 页面编辑记录。 

1. 在 Web 控制台顶部点击 **Load data**（加载数据）（![Load data](../assets/tutorial-batch-data-loader-00.png)）。

2. 选择 **Local disk**（本地磁盘）图块，然后点击 **Connect data**。

   ![数据加载器初始界面](../assets/tutorial-batch-data-loader-01.png "数据加载器初始界面")

3. 输入以下值： 

   - **Base directory**：`quickstart/tutorial/`

   - **File filter**：`wikiticker-2015-09-12-sampled.json.gz` 

   ![数据位置](../assets/tutorial-batch-data-loader-015.png "数据位置")

   UI 允许分别输入基础目录和[通配符文件过滤器](https://commons.apache.org/proper/commons-io/apidocs/org/apache/commons/io/filefilter/WildcardFileFilter.html)，这样你就可以一次指定多个要摄取的文件。

4. 点击 **Apply**。 

   数据加载器会显示原始数据，让你有机会确认数据
   是否符合预期。 

   ![数据加载器示例数据](../assets/tutorial-batch-data-loader-02.png "数据加载器示例数据")

   注意，你当前在数据加载步骤序列中所处的位置（本例中是 **Connect**）会显示在控制台顶部，如下图所示。 
   你可以随时点击其他步骤，在序列中前进或后退。

   ![Load data](../assets/tutorial-batch-data-loader-12.png)  


5. 点击 **Next: Parse data**。 

   数据加载器会尝试自动确定适合该数据格式的解析器。在本例中，
   它将数据格式识别为 `json`，如右下角的 **Input format** 字段所示。

   ![数据加载器解析数据](../assets/tutorial-batch-data-loader-03.png "数据加载器解析数据")

   你可以随意选择其他 **Input format** 选项，了解它们的配置项
   以及 Druid 如何解析其他类型的数据。  

6. 选中 JSON 输入格式后，点击 **Next: Parse time**。你可以在 **Parse time** 设置中查看和调整数据的
   主时间戳列。

   ![数据加载器解析时间](../assets/tutorial-batch-data-loader-04.png "数据加载器解析时间")

   Druid 要求数据具有一个主时间戳列（内部存储在名为 `__time` 的列中）。
   如果你的数据中没有时间戳，请选择 `Constant value`。在本例中，数据加载器
   判断 `time` 列是唯一可以用作主时间列的候选列。

7. 依次点击 **Next: Transform**、**Next: Filter** 和 **Next: Configure schema**，跳过几个步骤。

   你不需要调整转换或过滤设置，因为在摄取时应用转换和
   过滤器超出了本教程的范围。

8. 你可以在 Configure schema 设置中配置要摄取哪些[维度](../ingestion/schema-model.md#dimensions)
   和[指标](../ingestion/schema-model.md#metrics)。这里配置的结果就是数据在摄取后
   在 Druid 中呈现的确切样子。 

   由于我们的数据集非常小，你可以关闭 **Rollup** 开关来禁用 [rollup](../ingestion/rollup.md)，
   并在出现提示时确认更改。

   ![数据加载器 schema](../assets/tutorial-batch-data-loader-05.png "数据加载器 schema")


9. 点击 **Next: Partition**，配置如何将数据拆分为段。在本例中，将 **Segment granularity** 选为 `DAY`。 

    ![数据加载器分区](../assets/tutorial-batch-data-loader-06.png "数据加载器分区")

    由于这是一个小数据集，只需要一个段就够了，将段粒度选为 `DAY`
    正好可以做到这一点。 

10. 依次点击 **Next: Tune** 和 **Next: Publish**。

11. 你可以在 Publish 设置中指定 Druid 中的数据源名称。我们将默认名称从 `wikiticker-2015-09-12-sampled` 改为 `wikipedia`。 

    ![数据加载器发布](../assets/tutorial-batch-data-loader-07.png "数据加载器发布")

12. 点击 **Next: Edit spec**，查看我们用数据加载器构建的摄取规范。 

    ![数据加载器规范](../assets/tutorial-batch-data-loader-08.png "数据加载器规范")

    你可以随意返回之前的步骤修改设置，看看规范会如何随之更新。
    同样，你也可以直接编辑规范，并在之前的步骤中看到相应的变化。 

    有关在 Druid 中加载摄取规范的其他方式，请参阅[教程：加载文件](./tutorial-batch.md)。 
13. 对规范满意后，点击 **Submit**。


    wikipedia 数据源的新任务现在会出现在 Ingestion 视图中。 

    ![Tasks 视图](../assets/tutorial-batch-data-loader-09.png "Tasks 视图")

    任务可能需要一两分钟才能完成。完成后，任务状态应为“SUCCESS”，并显示
    任务的运行时长。注意，该视图设置为自动
    刷新，因此你无需刷新浏览器即可看到状态变化。

    任务成功表示已经构建了一个或多个段，并且这些段现在已被数据服务器获取。


## 查询数据 {#query-the-data}

现在，你可以在控制台中看到作为数据源的数据，并按以下步骤尝试查询： 

1. 在控制台顶部点击 **Datasources**（数据源）。 

   如果 wikipedia 数据源没有出现，请稍等片刻，等待段完成加载。当数据源在 **Availability** 列中
   显示为“Fully available”时，就可以查询了。 

2. 数据源可用后，打开该数据源的 Actions 菜单（![Actions](../assets/datasources-action-button.png)），
   然后选择 **Query with SQL**。

   ![Datasources 视图](../assets/tutorial-batch-data-loader-10.png "Datasources 视图")

:::info
 注意数据源还支持其他操作，包括配置保留规则、压缩等。
:::

3. 运行预先填好的查询 `SELECT * FROM "wikipedia"` 查看结果。

   ![Query 视图](../assets/tutorial-batch-data-loader-11.png "Query 视图")
