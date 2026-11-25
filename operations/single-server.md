---
title: "单服务器部署"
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

# 单服务器部署

Druid 自带一个启动脚本 `bin/start-druid`，它会根据可用的处理器和内存自动设置各项与内存相关的参数。
该脚本接受一些可选参数，例如服务列表、总内存，以及一个用于覆盖默认 JVM 参数和各服务运行时属性的配置目录。

默认情况下，由 `bin/start-druid` 启动的服务：

- 使用所有处理器
- 最多可使用系统 80% 的内存
- 其他所有设置使用 `conf/druid/auto` 中的配置文件。

要了解所有可用参数的详细信息，请运行 `bin/start-druid --help`。

## 单服务器参考配置（已弃用） {#single-server-reference-configurations-deprecated}

Druid 提供了一组用于单机部署的参考配置和启动脚本。
这些启动脚本已被弃用，建议改用上文介绍的 `bin/start-druid` 脚本。
这些配置包位于 `conf/druid/single-server/` 目录下。

| 配置      |规格|启动命令|配置目录|
|--------------------|-----------|----------|------------|
| `nano-quickstart`  |1 CPU，4GiB 内存|`bin/start-nano-quickstart`|`conf/druid/single-server/nano-quickstart`|
| `micro-quickstart` |4 CPU，16GiB 内存|`bin/start-micro-quickstart`|`conf/druid/single-server/micro-quickstart`|
| `small`            |8 CPU，64GiB 内存（约 i3.2xlarge）|`bin/start-small`|`conf/druid/single-server/small`|
| `medium`           |16 CPU，128GiB 内存（约 i3.4xlarge）|`bin/start-medium`|`conf/druid/single-server/medium`|
| `large`            |32 CPU，256GiB 内存（约 i3.8xlarge）|`bin/start-large`|`conf/druid/single-server/large`|
| `xlarge`           |64 CPU，512GiB 内存（约 i3.16xlarge）|`bin/start-xlarge`|`conf/druid/single-server/xlarge`|

`micro-quickstart` 适用于笔记本电脑等小型机器，用于快速评估。

`nano-quickstart` 是更小的配置，面向 1 个 CPU、4GiB 内存的机器，适合在资源受限的环境（例如小型 Docker 容器）中进行有限的评估。

其他配置适用于一般用途的单机部署，其硬件规格大致参照 Amazon EC2 的 i3 系列实例。

这些示例配置的启动脚本会在运行 Druid 服务的同时运行一个 ZK 实例。你也可以选择单独部署 ZK。
