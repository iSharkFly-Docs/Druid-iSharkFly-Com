---
title: "高可用"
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

# 高可用

建议为 Apache&circledR; ZooKeeper、元数据存储、Coordinator、Overlord 和 Broker 搭建高可用环境。

- 要实现 ZooKeeper 高可用，需要一个由 3 个或 5 个 ZooKeeper 节点组成的集群。
我们建议将 ZooKeeper 安装在独立的硬件上，或者运行 3 台或 5 台主服务器（运行 Overlord 或 Coordinator 的服务器），
并在这些服务器上相应地配置 ZooKeeper。更多详情请参阅 [ZooKeeper 管理员指南](https://zookeeper.apache.org/doc/current/zookeeperAdmin)。
- 要实现元数据存储高可用，我们建议使用启用了复制和故障转移的 MySQL 或 PostgreSQL。
更多信息请参阅 [MySQL Enterprise High Availability](https://www.mysql.com/products/enterprise/high_availability.html) 和 [PostgreSQL 的高可用、负载均衡与复制](https://www.postgresql.org/docs/current/high-availability.html)。
- 要实现 Apache&circledR; Druid Coordinator 和 Overlord 的高可用，我们建议运行多台服务器。
如果它们都配置为使用同一个 ZooKeeper 集群和元数据存储，
那么它们会在需要时自动相互进行故障转移。
同一时间只有一台处于活动状态，非活动的服务器会将请求重定向到当前处于活动状态的服务器。
- Druid Broker 可以横向扩展，所有正在运行的服务器都处于活动状态并可接受查询。
我们建议将它们部署在负载均衡器之后。
