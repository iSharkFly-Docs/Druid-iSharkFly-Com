---
title: "从源代码构建"
sidebar_label: "从源代码构建"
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

# 从源代码构建

你可以直接从源代码构建 Apache&circledR; Druid。请使用与你要构建的版本相对应的本页面版本。
如需构建 master 分支中的最新代码，请按照[此处](https://github.com/apache/druid/blob/master/docs/development/build.md)的最新版本页面操作：
确保 URL 中包含 `/master/`。

## 前提条件 {#prerequisites}

### 安装 Java 和 Maven {#installing-java-and-maven}

- 请参阅 [Java 文档](../operations/java.md)，了解如何获取受支持的 JDK
- [Maven 3.9 或更高版本](http://maven.apache.org/download.cgi)，也可以使用代码仓库根目录中的 Maven 包装器（`./mvnw`），它会下载 CI 所使用的 Maven 版本

### 其他依赖 {#other-dependencies}

- 发行版构建需要 Python 3.x 和 `pyyaml` 模块。
- 集成测试需要 `pyyaml` 5.1 或更高版本。

## 下载源代码 {#downloading-the-source-code}

```bash
git clone git@github.com:apache/druid.git
cd druid
```

## 从源代码构建 {#building-from-source}

从源代码构建 Druid 的基本命令是：

```bash
mvn clean install
```

该命令会运行静态分析、单元测试、编译类，并将项目打包为 JAR。它**不会**生成源代码或二进制发行版 tar 包。请注意，此次构建可能需要一些时间。

除基本阶段外，你可能还需要添加以下配置文件（profile）和属性：

- **-Pdist**：发行版配置文件，通过引入核心扩展和依赖并将文件打包，生成二进制发行版 tar 包，路径为 `distribution/target/apache-druid-x.x.x-bin.tar.gz`
- **-Papache-release**：Apache 发布配置文件，生成 GPG 签名和校验和，并构建源代码发行版 tar 包，路径为 `distribution/target/apache-druid-x.x.x-src.tar.gz`
- **-Prat**：Apache Rat 配置文件，运行 Apache Rat 许可证审计工具
- **-DskipTests**：跳过单元测试（可以缩短构建时间）
- **-Dweb.console.skip=true**：跳过前端项目

将这些参数组合起来，如果你希望构建带签名和校验和的源代码及二进制发行版、审计许可证，并跳过单元测试，可以运行：

```bash
mvn clean install -Papache-release,dist,rat -DskipTests
```

### 面向开发的构建 {#building-for-development}

开发时，只需使用 dist 配置文件，并跳过 Apache 发布和 Apache Rat 配置文件。

```bash
mvn clean install -Pdist -DskipTests
```

如果希望进一步加快构建速度，可以使用 `-T1C` 选项启用并行构建，并跳过部分静态分析检查。

```bash
mvn clean install -Pdist -T1C -DskipTests -Dforbiddenapis.skip=true -Dcheckstyle.skip=true -Dpmd.skip=true -Dmaven.javadoc.skip=true -Denforcer.skip=true
```

构建完成后，发行版 tar 包位于 `distribution/target` 目录下。

## 常见问题 {#potential-issues}

### 缺少 `pyyaml` {#missing-pyyaml}

你按照本页面的说明从源代码构建 Druid 时，可能会遇到以下错误：
```
[ERROR] Failed to execute goal org.codehaus.mojo:exec-maven-plugin:1.6.0:exec (generate-binary-license) on project distribution: Command execution failed.: Process exited with an error: 1 (Exit value: 1) -> [Help 1]
```

解决方法：确保已安装 Python 以及 `yaml` 模块：

```bash
pip install pyyaml
```

在某些系统上，请确保使用 Python 3.x 版本的 `pip`：

```bash
pip3 install pyyaml
```
