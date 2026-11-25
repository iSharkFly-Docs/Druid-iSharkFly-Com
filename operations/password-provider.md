---
title: "密码提供程序"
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

# 密码提供程序

密码用于保护 Apache&circledR; Druid 系统中的元数据存储、包含服务器证书的密钥库等组件。

这些密码都有对应的运行时属性，例如 `druid.metadata.storage.connector.password` 对应元数据存储的密码。

默认情况下，用户可以直接在运行时属性中以明文设置密码。例如，`druid.metadata.storage.connector.password=pwd` 会将 Druid 连接元数据存储时使用的密码设置为 `pwd`。此外，用户也可以通过环境变量设置密码。

使用环境变量密码，可以避免在 `runtime.properties` 文件中暴露密码。

你可以像下面的示例一样设置环境变量密码：

```json
druid.metadata.storage.connector.password={ "type": "environment", "variable": "METADATA_STORAGE_PASSWORD" }
```

各字段说明如下。

|属性|类型|描述|是否必需|
|-----|----|-----------|--------|
|`type`|String|密码提供程序类型|是：`environment`|
|`variable`|String|从中读取密码的环境变量|是|

另一种可以提供更强控制能力的方式是：通过 `PasswordProvider` 接口的自定义扩展，在运行时安全地获取密码，该扩展需要在 Druid 进程启动时注册。

更多信息请参阅[添加新的密码提供程序实现](../development/modules.md#adding-a-new-password-provider-implementation)。

要使用这种实现，只需像前面设置环境变量密码那样，设置相应的密码运行时属性即可：

```json
druid.metadata.storage.connector.password={ "type": "<registered_password_provider_name>", "<jackson_property>": "<value>", ... }
```
