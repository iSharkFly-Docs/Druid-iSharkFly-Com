---
title: "JavaScript 编程指南"
sidebar_label: "JavaScript 功能"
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

# JavaScript 编程指南

本页介绍如何使用 JavaScript 扩展 Apache&circledR; Druid。

## 示例 {#examples}

JavaScript 可以通过多种方式扩展 Druid：

- [聚合器](../querying/aggregations.md#javascript-aggregator)
- [提取函数](../querying/dimensionspecs.md#javascript-extraction-function)
- [过滤器](../querying/filters.md#javascript-filter)
- [后聚合器](../querying/post-aggregations.md#javascript-post-aggregator)
- [Router 策略](../design/router.md#javascript)
- [Worker 选择策略](../configuration/index.md#javascript-1)

JavaScript 可以在运行时动态注入，便于快速原型化新功能，而无需编写和部署 Druid 扩展。

Druid 使用优化级别为 9 的 Mozilla Rhino 引擎来编译和执行 JavaScript。

## 安全 {#security}

Druid 不会在沙箱中执行 JavaScript 函数，因此它们可以完全访问机器。这意味着 JavaScript 函数允许用户在 Druid 进程内执行任意代码。因此，JavaScript 默认是禁用的。但是，在开发/预发布环境或受保护的生产环境中，你可以通过设置[配置属性](../configuration/index.md#javascript)`druid.javascript.enabled = true` 来启用它。

## 全局变量 {#global-variables}

避免使用全局变量。Druid 可能会在多个线程之间共享全局作用域，如果使用全局变量，可能会导致不可预测的结果。

## 性能 {#performance}

简单的 JavaScript 函数通常比原生速度有轻微的性能损耗，更复杂的 JavaScript 函数的性能损耗可能更大。Druid 会在每个查询的每个数据进程上编译一次 JavaScript 函数。

在大量使用 JavaScript 函数时，需要特别注意垃圾回收，尤其是编译后的类本身的垃圾回收。请务必使用支持及时回收未使用类的垃圾回收器配置（在 JDK8 上使用 Metaspace 通常比在 JDK7 上更容易做到这一点）。

## JavaScript 与原生扩展对比 {#javascript-vs-native-extensions}

一般而言，当安全不是问题，并且开发速度比性能或内存占用更重要时，我们建议使用 JavaScript。如果安全是个问题，或者性能和内存占用至关重要，我们建议开发原生 Druid 扩展。

此外，原生 Druid 扩展比 JavaScript 函数更加灵活。某些类型的扩展（例如 sketch）因需要自定义数据格式，必须以原生 Druid 扩展的形式编写。
