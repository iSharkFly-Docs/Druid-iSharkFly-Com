---
title: "Java 运行时"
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

# Java 运行时

Apache&circledR; Druid 使用 Java 编写，需要 Java 运行时。本页介绍如何为 Druid 获取和配置
Java 运行时。

## 选择 Java 运行时 {#selecting-a-java-runtime}

Druid 官方支持 Java 25。

项目团队建议使用基于 OpenJDK 的 Java 发行版。有许多免费且持续维护的
发行版可供选择，包括
[Amazon Corretto](https://aws.amazon.com/corretto/)、
[Azul Zulu](https://www.azul.com/downloads/) 和
[Eclipse Temurin](https://adoptium.net/temurin/releases/)。
项目团队不偏向推荐任何特定的发行版。

Druid 依靠环境变量 `JAVA_HOME` 或 `DRUID_JAVA_HOME` 在机器上查找 Java。如果机器上装有多个 Java，
可以设置 `DRUID_JAVA_HOME`。要验证你的环境是否满足 Java 要求，请运行
`bin/verify-java` 脚本。

## 垃圾回收 {#garbage-collection}

一般来说，项目团队建议使用默认设置的 G1 收集器。它是所支持的 Java 版本中的
默认收集器。

在 Java 社区，垃圾收集器的选择和调优几乎是一项竞技运动。在某些情况下，调整
垃圾回收配置可能会提升性能，也可能会降低性能。项目团队的建议是：大多数人
无需偏离默认设置的 G1。

## 强封装 {#strong-encapsulation}

所支持的 Java 版本具备对 JDK 内部 API 进行
[强封装](https://dev.java/learn/strong-encapsulation-\(of-jdk-internals\)/)的能力。Druid
使用了某些 JDK 内部 API，必须在 Java 命令行中通过 `--add-exports` 和 `--add-opens` 将其加入。

如果没有加入这些参数，启动时会看到类似下面的错误：

```
Exception in thread "main" java.lang.ExceptionInInitializerError
```

使用自带的 `bin/start-druid` 或类似命令时，Druid 的开箱即用配置会自动添加这些参数，
此时无需做任何特殊操作即可正常运行。但是，
如果你自定义了 Druid 服务的启动方式，就需要确保加入了所需的 Java 参数。
实现方式有很多种，选择最适合你的一种即可。

1. 最简单的方法：使用 Druid 自带的 `bin/start-druid` 脚本启动 Druid。

2. 如果使用 `bin/supervise -c <config>` 启动 Druid，请确保配置文件使用的是 `bin/run-druid`。该
   脚本内部使用 `bin/run-java`，会自动添加正确的参数。

3. 如果使用 `java` 命令启动 Druid，请将 `java` 替换为 `bin/run-java`。Druid 自带的
   `bin/run-java` 脚本会自动添加正确的参数。

4. 如果不使用 Druid 自带的脚本启动 Druid，请确保在 Java 命令行中加入以下
   参数：

```
--add-exports=java.base/jdk.internal.misc=ALL-UNNAMED \
--add-exports=java.base/jdk.internal.ref=ALL-UNNAMED \
--add-opens=java.base/java.nio=ALL-UNNAMED \
--add-opens=java.base/sun.nio.ch=ALL-UNNAMED \
--add-opens=java.base/jdk.internal.ref=ALL-UNNAMED \
--add-opens=java.base/java.io=ALL-UNNAMED \
--add-opens=java.base/java.lang=ALL-UNNAMED \
--add-opens=jdk.management/com.sun.management.internal=ALL-UNNAMED \
--add-modules=jdk.incubator.vector
```

`--add-modules=jdk.incubator.vector` 参数是可选的，但加上它可以让 Druid 使用 JDK 的孵化版 Vector API，
以支持 `druid.expressions.useVectorApi=true`。
