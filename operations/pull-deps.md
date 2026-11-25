---
title: "pull-deps 工具"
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

# pull-deps 工具

`pull-deps` 是 Apache&circledR; Druid 的一个工具，它可以将依赖下载到本地仓库，并按需将依赖布置到扩展目录中。

`pull-deps` 有以下命令行选项：

`-c` 或 `--coordinate`（可多次指定）

要下载的扩展坐标，后面跟一个 Maven 坐标，例如 org.apache.druid.extensions:mysql-metadata-storage

`--clean`

在下载依赖之前删除已有的扩展目录。

`-l` 或 `--localRepository`

Maven 用来存放所下载文件的本地仓库。之后 pull-deps 会按需将这些文件布置到扩展目录中。

`-r` 或 `--remoteRepository`

添加一个远程仓库。除非指定了 `--no-default-remote-repositories`，否则这些仓库会排在 https://repo1.maven.org/maven2/ 之后使用。

`--no-default-remote-repositories`

不使用默认远程仓库 https://repo1.maven.org/maven2/，只使用通过 --remoteRepository 直接提供的仓库。

`-d` 或 `--defaultVersion`

用于未包含版本信息的扩展坐标的版本。例如，如果扩展坐标为 `org.apache.druid.extensions:mysql-metadata-storage`，默认版本为 `39.0.0`，那么该坐标将被视为 `org.apache.druid.extensions:mysql-metadata-storage:39.0.0`

`--use-proxy`

使用 http/https 代理向远程仓库服务器发送请求。启用此选项时，必须显式设置 `--proxy-host` 和 `--proxy-port`。

`--proxy-type`

设置代理类型，取值应为 *http* 或 *https*，默认值为 *https*。

`--proxy-host`

设置代理主机，例如 proxy.com。

`--proxy-port`

设置代理端口号，例如 8080。

`--proxy-username`

设置连接代理所用的用户名。只有当代理服务器启用了身份验证时才需要此选项。

`--proxy-password`

设置连接代理所用的密码。只有当代理服务器启用了身份验证时才需要此选项。

要运行 `pull-deps`，你需要：

1) 指定 `druid.extensions.directory`，告诉 `pull-deps` 将扩展放在哪里。如果不指定，将使用默认值，参见[配置](../configuration/index.md)。

2) 通过 `-c` 选项告诉 `pull-deps` 要下载什么，选项后面跟一个 Maven 坐标。

示例：

假设你想下载特定版本的 ```mysql-metadata-storage```，可以使用 `-c org.apache.druid.extensions:mysql-metadata-storage:39.0.0` 运行 `pull-deps` 命令，示例命令如下：

```
java -classpath "/my/druid/lib/*" org.apache.druid.cli.Main tools pull-deps --clean -c org.apache.druid.extensions:mysql-metadata-storage:39.0.0
```

由于指定了 `--clean`，该命令会先删除 `druid.extensions.directory` 指定的目录，然后重新创建这些目录，并开始将扩展下载到其中。下载完成后，进入你指定的扩展目录，可以看到：

```
tree extensions
extensions
└── mysql-metadata-storage
    └── mysql-metadata-storage-39.0.0.jar
```

请注意，如果指定了 `--defaultVersion`，就不必在坐标中写版本信息。例如，如果希望 `mysql-metadata-storage` 使用 `39.0.0` 版本，可以将上面的命令改为：

```
java -classpath "/my/druid/lib/*" org.apache.druid.cli.Main tools pull-deps --defaultVersion 39.0.0 --clean -c org.apache.druid.extensions:mysql-metadata-storage
```

:::info
 请注意，要使用 pull-deps 工具，你必须知道扩展的 Maven groupId、artifactId 和版本。

 对于[这里](../configuration/extensions.md)列出的 Druid 社区扩展，groupId 为 "org.apache.druid.extensions.contrib"，artifactId 为扩展的名称。
:::
