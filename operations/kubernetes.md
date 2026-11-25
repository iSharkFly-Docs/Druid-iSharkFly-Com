---
title: "Kubernetes 部署"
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

# Kubernetes 部署

Apache&circledR; Druid 发行版也以 [Docker](https://www.docker.com/) 镜像的形式发布在 [Docker Hub](https://hub.docker.com/r/apache/druid) 上。例如，可以使用下面的命令获取最新版本。

```
$ docker pull apache/druid
```

可以使用 [druid-operator](https://github.com/datainfrahq/druid-operator) 在 [Kubernetes&circledR;](https://kubernetes.io/) 上管理 Druid 集群。

借助 [druid–kubernetes-extensions](../development/extensions-core/kubernetes.md)，部署在 Kubernetes 上的 Druid 集群可以在没有 Zookeeper 的情况下运行。
