---
title: "Druid AWS RDS 模块"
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

# Druid AWS RDS 模块

[AWS RDS](https://aws.amazon.com/rds/) 是一项托管服务，用于运行 PostgreSQL、Mysql 等关系型数据库。访问这些数据库可以使用静态数据库密码，也可以使用 [AWS IAM](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.IAMDBAuth.html) 颁发的临时令牌。该模块提供了 AWS RDS 令牌[密码提供程序](../../operations/password-provider.md)的实现，当 MySQL 或 PostgreSQL 运行在 AWS RDS 上时，可与 [mysql-metadata-store](mysql.md) 或 [postgresql-metadata-store](postgresql.md) 配合使用。

```json
{ "type": "aws-rds-token", "user": "USER", "host": "HOST", "port": PORT, "region": "AWS_REGION" }
```

在使用该密码提供程序之前，请先确保数据库用户已完成使用令牌连接所需的全部配置。
请参阅 [AWS 指南](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/UsingWithRDS.IAMDBAuth.html)。

要使用该扩展，请在配置文件中将其与其他扩展一起[加载](../../configuration/extensions.md#loading-extensions)，例如：

```
druid.extensions.loadList=["druid-aws-rds-extensions", "postgresql-metadata-storage", ...]
```
