---
title: "DataSketches 扩展"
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

# DataSketches 扩展

Apache&circledR; Druid 的聚合器，基于 [Apache DataSketches](https://datasketches.apache.org/) 库实现。Sketch 是一类实现近似、流式、可合并算法的数据结构。Sketch 可以从 Druid 外部摄取，也可以在摄取时由原始数据构建。Sketch 可以作为可累加的指标存储在 Druid 段中。

要使用 DataSketches 聚合器，请确保在配置文件中[加载](../../configuration/extensions.md#loading-extensions)该扩展：

```
druid.extensions.loadList=["druid-datasketches"]
```

可用的模块如下：

* [Theta sketch](datasketches-theta.md) - 基于近似去重计数，并支持集合运算（并集、交集和差集）。
* [Tuple sketch](datasketches-tuple.md) - Theta sketch 的扩展，支持与去重键关联的值（在此特定实现中为数值数组）。
* [Quantiles sketch](datasketches-quantiles.md) - 对可比较值的近似分布，用于获取秩、分位数和直方图。这是针对数值的专用实现。
* [KLL Quantiles sketch](datasketches-kll.md) - 对可比较值的近似分布，用于获取秩、分位数和直方图。这是针对数值的专用实现。与上面的经典 quantiles 算法相比，这是一种更先进的算法：在相同精度下 sketch 更紧凑，或在相同大小下更精确。
* [HLL sketch](datasketches-hll.md) - 使用非常紧凑的 HLL sketch 进行近似去重计数。
