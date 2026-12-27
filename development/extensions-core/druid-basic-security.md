---
title: "Basic Security"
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

# Basic Security

Apache&circledR; Druid 的 Basic Security 扩展新增了以下功能：

- 一个 Authenticator，支持 [HTTP Basic 认证](https://en.wikipedia.org/wiki/Basic_access_authentication)，并以 Druid 元数据存储或 LDAP 作为凭据存储。
- 一个 Escalator，用于确定 Druid 内部进程的认证方式。
- 一个 Authorizer，为 Druid 元数据存储或 LDAP 中的用户和组实现基于角色的基本访问控制。

要加载此扩展，请在 `common.runtime.properties` 的 `druid.extensions.loadList` 中[加入](../../configuration/extensions.md#loading-extensions) `druid-basic-security`。例如：
```
druid.extensions.loadList=["postgresql-metadata-storage", "druid-hdfs-storage", "druid-basic-security"]
```

要启用 Basic 认证，请在 `common.runtime.properties` 中配置 Basic 类型的 Authenticator、Escalator 和 Authorizer。
有关 HTTP Basic 认证的配置示例，请参见 [安全概览](../../operations/security-overview.md#enable-an-authenticator)。

有关已实现的扩展接口及配置示例的更多信息，请参见 [认证与授权](../../operations/auth.md)。

## 配置 {#configuration}

本节中的示例使用以下 Authenticator 和 Authorizer 名称：
- `MyBasicMetadataAuthenticator`
- `MyBasicLDAPAuthenticator`
- `MyBasicMetadataAuthorizer`
- `MyBasicLDAPAuthorizer`

这些属性并不与特定的 Authenticator 或 Authorizer 实例绑定。

要设置配置属性的值，请将它们添加到通用运行时属性文件中。

### 通用属性 {#general-properties}

**`druid.auth.basic.common.pollingPeriod`**

以毫秒为单位，定义进程多久轮询一次 Coordinator，以获取当前 Druid 元数据存储的 Authenticator/Authorizer 状态。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：60000

**`druid.auth.basic.common.maxRandomDelay`**

以毫秒为单位，定义在 pollingPeriod 上增加的随机延迟量，以便将轮询请求分散到不同时间。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：6000

**`druid.auth.basic.common.maxSyncRetries`**

决定当认证/授权的 Druid 元数据存储状态与 Coordinator 同步失败时，服务重试的次数。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：10

**`druid.auth.basic.common.cacheDirectory`**

如果已定义，Basic Authenticator 和 Authorizer 的 Druid 元数据存储缓存快照将被存储到此目录下的磁盘中。如果定义了此属性，服务启动时，若无法通过与 Coordinator 通信来初始化其状态，则会尝试从这些磁盘快照中初始化缓存。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：null


### Authenticator {#authenticator}

要使用 Basic Authenticator，请在 authenticatorChain 中添加一个类型为 `basic` 的 authenticator。
默认的凭据验证器（`credentialsValidator`）为 `metadata`。若要使用 LDAP 验证器，请定义类型为 'ldap' 的凭据验证器。


使用以下语法配置一个命名的 authenticator：

```
druid.auth.authenticator.<authenticatorName>.<authenticatorProperty>
```

使用 Druid 元数据存储查找并验证凭据的 authenticator 配置示例：
```
# Druid basic security
druid.auth.authenticatorChain=["MyBasicMetadataAuthenticator"]
druid.auth.authenticator.MyBasicMetadataAuthenticator.type=basic

# Default password for 'admin' user, should be changed for production.
druid.auth.authenticator.MyBasicMetadataAuthenticator.initialAdminPassword=password1

# Default password for internal 'druid_system' user, should be changed for production.
druid.auth.authenticator.MyBasicMetadataAuthenticator.initialInternalClientPassword=password2

# Uses the metadata store for storing users, you can use authentication API to create new users and grant permissions
druid.auth.authenticator.MyBasicMetadataAuthenticator.credentialsValidator.type=metadata

# If true and the request credential doesn't exist in this credentials store, the request proceeds to the next Authenticator in the chain.
druid.auth.authenticator.MyBasicMetadataAuthenticator.skipOnFailure=false
druid.auth.authenticator.MyBasicMetadataAuthenticator.authorizerName=MyBasicMetadataAuthorizer
```
本节其余的 authenticator 配置示例使用 `MyBasicMetadataAuthenticator` 或 `MyBasicLDAPAuthenticator` 作为 authenticator 名称。


#### Druid 元数据存储用户认证的属性 {#properties-for-druid-metadata-store-user-authentication}

**`druid.auth.authenticator.MyBasicMetadataAuthenticator.initialAdminPassword`**

为自动创建的默认管理员用户设置的初始[密码提供者](../../operations/password-provider.md)。如果未指定密码，则不会创建默认管理员用户。如果默认管理员用户已存在，设置此属性不会影响其密码。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：null

**`druid.auth.authenticator.MyBasicMetadataAuthenticator.initialInternalClientPassword`**

为默认内部系统用户设置的初始[密码提供者](../../operations/password-provider.md)，用于内部进程通信。如果未指定密码，则不会创建默认内部系统用户。如果默认内部系统用户已存在，设置此属性不会影响其密码。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：null

**`druid.auth.authenticator.MyBasicMetadataAuthenticator.enableCacheNotifications`**

如果为 true，每当该 Authenticator 的配置发生变更时，Coordinator 都会通知 Druid 进程，使其无需等待轮询即可立即更新状态。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：True

**`druid.auth.authenticator.MyBasicMetadataAuthenticator.cacheNotificationTimeout`**

缓存通知的超时时间，单位为毫秒。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：5000

**`druid.auth.authenticator.MyBasicMetadataAuthenticator.credentialIterations`**

用于密码哈希的迭代次数。参见 [凭据迭代次数与 API 性能](#credential-iterations-and-api-performance)<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：10000

**`druid.auth.authenticator.MyBasicMetadataAuthenticator.credentialsValidator.type`**

用于验证请求凭据的凭据存储（metadata）类型。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：metadata

**`druid.auth.authenticator.MyBasicMetadataAuthenticator.skipOnFailure`**

如果为 true，且请求的凭据在凭据存储中不存在或配置不完整，则请求将继续交由链中的下一个 Authenticator 处理。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：false

**`druid.auth.authenticator.MyBasicMetadataAuthenticator.authorizerName`**

请求应转发到的 Authorizer。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：是<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：N/A


##### 凭据迭代次数与 API 性能 {#credential-iterations-and-api-performance}

如上所述，`credentialIterations` 的值决定了哈希密码所用的迭代次数。迭代次数越多，安全性越高。默认值 10,000 有意设置得较高，以防止攻击者通过暴力破解猜测密码。我们建议不要降低此值。Druid 会缓存最近一小时内使用过的至多 1000 个密码的哈希值，以确保大量的迭代次数不会对查询性能产生明显影响。 

如果 Druid 使用默认的凭据验证器（即 `credentialsValidator.type=metadata`），更改 `credentialIterations` 的值只会影响在更改之后创建的用户，或之后通过 `/druid-ext/basic-security/authentication/db/basic/users/{userName}/credentials` 端点更新密码的用户的哈希迭代次数。如果 Druid 使用 `ldap` 验证器，则此更改会在任何用户下次登录时生效（同时也适用于新用户或更新密码的用户）。

#### LDAP 用户认证的属性 {#properties-for-ldap-user-authentication}

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.initialAdminPassword`**

为自动创建的默认管理员用户设置的初始[密码提供者](../../operations/password-provider.md)。如果未指定密码，则不会创建默认管理员用户。如果默认管理员用户已存在，设置此属性不会影响其密码。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：null

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.initialInternalClientPassword`**

为默认内部系统用户设置的初始[密码提供者](../../operations/password-provider.md)，用于内部进程通信。如果未指定密码，则不会创建默认内部系统用户。如果默认内部系统用户已存在，设置此属性不会影响其密码。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：null

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.enableCacheNotifications`**

如果为 true，每当该 Authenticator 的配置发生变更时，Coordinator 都会通知 Druid 进程，使其无需等待轮询即可立即更新状态。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：true

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.cacheNotificationTimeout`**

缓存通知的超时时间，单位为毫秒。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：5000

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.credentialIterations`**

用于密码哈希的迭代次数。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：10000

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.credentialsValidator.type`**

用于验证请求凭据的凭据存储（ldap）类型。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：metadata

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.credentialsValidator.url`**

LDAP 服务器的 URL。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：是<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：null

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.credentialsValidator.bindUser`**

LDAP 绑定用户的用户名。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：是<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：null

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.credentialsValidator.bindPassword`**

LDAP 绑定用户的[密码提供者](../../operations/password-provider.md)密码。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：是<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：null

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.credentialsValidator.baseDn`**

LDAP 服务器开始搜索用户的起始点。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：是<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：null

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.credentialsValidator.userSearch`**

用于搜索的过滤器或表达式。例如，(&(sAMAccountName=%s)(objectClass=user))<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：是<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：null

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.credentialsValidator.userAttribute`**

标识属性的属性 ID，该属性将作为搜索结果的一部分返回。例如，sAMAccountName。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：是<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：null

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.credentialsValidator.credentialVerifyDuration`**

在未被请求的情况下，有效凭据在缓存中可被验证的时长，单位为秒。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：600

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.credentialsValidator.credentialMaxDuration`**

有效凭据可以留在缓存中的最长时长，单位为秒，与其被请求的频率无关。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：3600

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.credentialsValidator.credentialCacheSize`**

有效凭据缓存的大小。缓存采用 LRU 策略。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：100

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.credentialsValidator.groupBaseDn`**

搜索 LDAP 组的基础 DN。与 `groupSearch` 一起设置时，Druid 会执行反向组查找，以在认证期间填充 `memberOf` 属性。当 LDAP 服务器在用户搜索结果中不返回 `memberOf` 时需要此设置。如果未设置，Druid 依赖用户搜索直接返回 `memberOf` 属性。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：null

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.credentialsValidator.groupSearch`**

用于查找包含某用户的组的 LDAP 搜索过滤器。过滤器必须包含字面量占位符 `%s`，它会被替换为用户的完整 DN。注意，`%%s` 不算，因为它是为 `String.format` 转义的占位符。例如，对于 `groupOfUniqueNames` 使用 `(uniqueMember=%s)`，对于 `groupOfNames` 使用 `(member=%s)`。不含该占位符的过滤器会在启动时被拒绝，因为对每个用户它都会匹配 `groupBaseDn` 下的所有组。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：null

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.skipOnFailure`**

如果为 true，且请求的凭据在凭据存储中不存在或配置不完整，则请求将继续交由链中的下一个 Authenticator 处理。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：false

**`druid.auth.authenticator.MyBasicLDAPAuthenticator.authorizerName`**

请求应转发到的 Authorizer。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：是<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：N/A

### Escalator {#escalator}

Escalator 用于确定 Druid 集群内部通信所使用的认证方式，例如，在查询处理期间 Broker 服务与 Historical 服务之间的通信。

配置示例：
```
# Escalator
druid.escalator.type=basic
druid.escalator.internalClientUsername=druid_system
druid.escalator.internalClientPassword=password2
druid.escalator.authorizerName=MyBasicMetadataAuthorizer
```

#### 属性 {#properties}

**`druid.escalator.internalClientUsername`**

Escalator 在以内部系统用户身份发出请求时将使用此用户名。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：是<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：N/A

**`druid.escalator.internalClientPassword`**

Escalator 在以内部系统用户身份发出请求时将使用此[密码提供者](../../operations/password-provider.md)。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：是<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：N/A

**`druid.escalator.authorizerName`**

请求应转发到的 Authorizer。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：是<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：N/A


### Authorizer {#authorizer}

要使用 Basic Authorizer，请在 authorizers 列表中添加一个类型为 `basic` 的 authorizer。

使用以下语法配置一个命名的 authorizer：

```
druid.auth.authorizer.<authorizerName>.<authorizerProperty>
```

配置示例：
```
# Authorizer
druid.auth.authorizers=["MyBasicMetadataAuthorizer"]
druid.auth.authorizer.MyBasicMetadataAuthorizer.type=basic
```

本文其余示例使用 `MyBasicMetadataAuthorizer` 或 `MyBasicLDAPAuthorizer` 作为 authorizer 名称。

#### Druid 元数据存储用户授权的属性 {#properties-for-druid-metadata-store-user-authorization}

**`druid.auth.authorizer.MyBasicMetadataAuthorizer.enableCacheNotifications`**

如果为 true，每当该 Authorizer 的配置发生变更时，Coordinator 都会通知 Druid 进程，使其无需等待轮询即可立即更新状态。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：true

**`druid.auth.authorizer.MyBasicMetadataAuthorizer.cacheNotificationTimeout`**

缓存通知的超时时间，单位为毫秒。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：5000

**`druid.auth.authorizer.MyBasicMetadataAuthorizer.initialAdminUser`**

初始管理员用户。如果指定了 initialAdminRole 属性，则赋予其中定义的角色；否则赋予默认的管理员角色。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：admin

**`druid.auth.authorizer.MyBasicMetadataAuthorizer.initialAdminRole`**

如果初始管理员角色尚不存在，则创建该角色。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：admin

**`druid.auth.authorizer.MyBasicMetadataAuthorizer.roleProvider.type`**

用于授权请求凭据的角色提供者类型。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：metadata

#### LDAP 用户授权的属性 {#properties-for-ldap-user-authorization}

**`druid.auth.authorizer.MyBasicLDAPAuthorizer.enableCacheNotifications`**

如果为 true，每当该 Authorizer 的配置发生变更时，Coordinator 都会通知 Druid 进程，使其无需等待轮询即可立即更新状态。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：true

**`druid.auth.authorizer.MyBasicLDAPAuthorizer.cacheNotificationTimeout`**

缓存通知的超时时间，单位为毫秒。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：5000

**`druid.auth.authorizer.MyBasicLDAPAuthorizer.initialAdminUser`**

初始管理员用户。如果指定了 initialAdminRole 属性，则赋予其中定义的角色；否则赋予默认的管理员角色。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：admin

**`druid.auth.authorizer.MyBasicLDAPAuthorizer.initialAdminRole`**

如果初始管理员角色尚不存在，则创建该角色。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：admin

**`druid.auth.authorizer.MyBasicLDAPAuthorizer.initialAdminGroupMapping`**

初始管理员组映射。如果指定了 initialAdminRole 属性，则赋予其中定义的角色；否则赋予默认的管理员角色。此初始管理员组映射的名称将设置为 adminGroupMapping<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：null

**`druid.auth.authorizer.MyBasicLDAPAuthorizer.roleProvider.type`**

用于授权请求凭据的角色提供者（ldap）类型。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：metadata

**`druid.auth.authorizer.MyBasicLDAPAuthorizer.roleProvider.groupFilters`**

LDAP 组过滤器数组，用于过滤 LDAP 搜索返回的允许组集合。过滤器可以以 *开头，或以 ,* 结尾，以便灵活配置，限制或过滤 LDAP Authorizer 可用的允许组集合。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：null

#### ReadOnly Authorizer {#readonly-authorizer}

ReadOnly Authorizer 允许对**所有**类型的资源进行 READ 操作，并拒绝所有其他操作（WRITE、DELETE 等）。
在使用此 Authorizer 之前，请务必慎重考虑您是否真的打算授予如此广泛的 READ 权限。该 Authorizer 授予 READ 访问权限的一些较敏感的资源包括：

- [`CONFIG`](../../operations/security-user-auth.md#config) 和 [`STATE`](../../operations/security-user-auth.md#state) 资源，它们会暴露集群配置和状态，通常不适合低信任级别的用户访问。
- [`EXTERNAL`](../../operations/security-user-auth.md#external) 资源，它允许用户使用 `EXTERN` 函数和输入源表函数运行 SQL 查询。这些查询可以读取 Druid 服务能够访问的任何数据，例如 Druid 服务器本地文件系统上的文件、HTTP 端点以及云对象存储。

配置示例：

```
druid.auth.authenticatorChain=["basic","anonymous"]

# Basic authenticator for internal user
druid.auth.authenticator.basic.type=basic
druid.auth.authenticator.basic.initialAdminPassword=password
druid.auth.authenticator.basic.initialInternalClientPassword=password
druid.auth.authenticator.basic.credentialsValidator.type=metadata
druid.auth.authenticator.basic.authorizerName=BasicAuthorizer

# Anonymous authenticator for external users
druid.auth.authenticator.anonymous.type=anonymous
druid.auth.authenticator.anonymous.identity=defaultUser
druid.auth.authenticator.anonymous.authorizerName=ReadOnlyAuthorizer

# Escalator with Basic auth for internal communications
druid.escalator.type=basic
druid.escalator.internalClientUsername=druid_system
druid.escalator.internalClientPassword=password
druid.escalator.authorizerName=BasicAuthorizer

# Both authorizers
druid.auth.authorizers=["BasicAuthorizer","ReadOnlyAuthorizer"]

# BasicAuthorizer configuration
druid.auth.authorizer.BasicAuthorizer.type=basic

# ReadOnlyAuthorizer configuration
druid.auth.authorizer.ReadOnlyAuthorizer.type=readOnly
```

使用此配置时：
- Druid 内部通信使用 Basic 认证 → AllowAll 授权器 → 完全访问权限
- 未经认证的外部用户 → Anonymous 认证器 → ReadOnly 授权器 → 只读访问权限

#### LDAPS 的属性 {#properties-for-ldaps}

使用以下属性配置基于 TLS 的 LDAP（LDAPS）的 Druid 认证。更多信息请参见 [配置 LDAP 认证](../../operations/auth-ldap.md)。

**`druid.auth.basic.ssl.protocol`**

使用的 SSL 协议。TLS 版本为 1.2。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：是<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：tls

**`druid.auth.basic.ssl.trustStorePath`**

信任库文件的路径。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：是<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：N/A

**`druid.auth.basic.ssl.trustStorePassword`**

用于访问信任库文件的密码。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：是<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：N/A

**`druid.auth.basic.ssl.trustStoreType`**

信任库文件的格式。对于 Java，格式为 jks。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：jks

**`druid.auth.basic.ssl.trustStoreAlgorithm`**

信任管理器用于验证证书链的算法。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：N/A

**`druid.auth.basic.ssl.trustStorePassword`**

用于访问信任库的密码详情。<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**是否必需**：否<br />
&nbsp; &nbsp; &nbsp; &nbsp; &nbsp;**默认值**：N/A

LDAPS 配置示例：

```json
druid.auth.basic.ssl.protocol=tls
druid.auth.basic.ssl.trustStorePath=/usr/local/druid-path/certs/truststore.jks
druid.auth.basic.ssl.trustStorePassword=xxxxx
druid.auth.basic.ssl.trustStoreType=jks
druid.auth.basic.ssl.trustStoreAlgorithm=PKIX
```
您可以将 `druid.auth.basic.ssl.trustStorePassword` 配置为明文密码，也可以将密码设置为环境变量。更多信息请参见 [密码提供者](../../operations/password-provider.md)。

## 使用 {#usage}

### Coordinator 安全 API {#coordinator-security-api}
要使用这些 API，用户需要对名为 "security" 的 CONFIG 资源类型具有读写权限。

#### 认证 API {#authentication-api}

根路径：`/druid-ext/basic-security/authentication`

每个 API 端点都包含 \{authenticatorName}，用于指定正在配置的 Authenticator 实例。

##### 用户/凭据管理 {#user-credential-management}
`GET(/druid-ext/basic-security/authentication/db/{authenticatorName}/users)`<br />
返回所有用户名的列表。

`GET(/druid-ext/basic-security/authentication/db/{authenticatorName}/users/{userName})`<br />
返回名为 \{userName} 的用户的名称和凭据信息。

`POST(/druid-ext/basic-security/authentication/db/{authenticatorName}/users/{userName})`<br />
创建名为 \{userName} 的新用户。

`DELETE(/druid-ext/basic-security/authentication/db/{authenticatorName}/users/{userName})`<br />
删除名为 \{userName} 的用户。

`POST(/druid-ext/basic-security/authentication/db/{authenticatorName}/users/{userName}/credentials)`<br />
为 \{userName} 分配用于 HTTP Basic 认证的密码。
内容：JSON 密码请求对象

请求体示例：

```
{
  "password": "helloworld"
}
```

##### 缓存加载状态 {#cache-load-status}
`GET(/druid-ext/basic-security/authentication/loadStatus)`<br />
返回认证 Druid 元数据存储本地缓存的当前加载状态。

#### 授权 API {#authorization-api}

根路径：`/druid-ext/basic-security/authorization`<br />

每个 API 端点都包含 \{authorizerName}，用于指定正在配置的 Authorizer 实例。

##### 用户创建/删除 {#user-creation-deletion}
`GET(/druid-ext/basic-security/authorization/db/{authorizerName}/users)`<br />
返回所有用户名的列表。

`GET(/druid-ext/basic-security/authorization/db/{authorizerName}/users/{userName})`<br />
返回名为 \{userName} 的用户的名称和角色信息。

输出示例：

```json
{
  "name": "druid2",
  "roles": [
    "druidRole"
  ]
}
```

此 API 支持以下标志：

- `?full`：响应还将包含分配给该用户的每个角色的完整信息。

输出示例：

```json
{
  "name": "druid2",
  "roles": [
    {
      "name": "druidRole",
      "permissions": [
        {
          "resource": {
            "name": "A",
            "type": "DATASOURCE"
          },
          "action": "READ"
        },
        {
          "resource": {
            "name": "C",
            "type": "CONFIG"
          },
          "action": "WRITE"
        }
      ]
    }
  ]
}
```

`POST(/druid-ext/basic-security/authorization/db/{authorizerName}/users/{userName})`<br />
创建名为 \{userName} 的新用户。

`DELETE(/druid-ext/basic-security/authorization/db/{authorizerName}/users/{userName})`<br />
删除名为 \{userName} 的用户。

##### 组映射创建/删除 {#group-mapping-creation-deletion}
`GET(/druid-ext/basic-security/authorization/db/{authorizerName}/groupMappings)`<br />
返回所有组映射的列表。

`GET(/druid-ext/basic-security/authorization/db/{authorizerName}/groupMappings/{groupMappingName})`<br />
返回名为 \{groupMappingName} 的组映射及其角色信息。

`POST(/druid-ext/basic-security/authorization/db/{authorizerName}/groupMappings/{groupMappingName})`<br />
创建名为 \{groupMappingName} 的新组映射。
内容：JSON 组映射对象
请求体示例：

```
{
    "name": "user",
    "groupPattern": "CN=aaa,OU=aaa,OU=Groupings,DC=corp,DC=company,DC=com",
    "roles": [
        "user"
    ]
}
```

`DELETE(/druid-ext/basic-security/authorization/db/{authorizerName}/groupMappings/{groupMappingName})`<br />
删除名为 \{groupMappingName} 的组映射。

#### 角色创建/删除 {#role-creation-deletion}
`GET(/druid-ext/basic-security/authorization/db/{authorizerName}/roles)`<br />
返回所有角色名称的列表。

`GET(/druid-ext/basic-security/authorization/db/{authorizerName}/roles/{roleName})`<br />
返回名为 \{roleName} 的角色的名称和权限。

输出示例：

```json
{
  "name": "druidRole2",
  "permissions": [
    {
      "resource": {
        "name": "E",
        "type": "DATASOURCE"
      },
      "action": "WRITE"
    }
  ]
}
```

此 API 支持以下标志：

- `?full`：输出将包含额外的 `users` 和 `groups` 列表，分别列出当前拥有该角色的用户和组映射。

输出示例：

```json
{
  "name": "druidRole2",
  "users": [
    "druid"
  ],
  "groups": [
    "druidGroupMapping"
  ],
  "permissions": [
    {
      "resource": {
        "name": "E",
        "type": "DATASOURCE"
      },
      "action": "WRITE"
    }
  ]
}
```

`POST(/druid-ext/basic-security/authorization/db/{authorizerName}/roles/{roleName})`<br />
创建名为 \{roleName} 的新角色。
内容：用户名字符串

`DELETE(/druid-ext/basic-security/authorization/db/{authorizerName}/roles/{roleName})`<br />
删除名为 \{roleName} 的角色。


#### 角色分配 {#role-assignment}
`POST(/druid-ext/basic-security/authorization/db/{authorizerName}/users/{userName}/roles/{roleName})`<br />
将角色 \{roleName} 分配给用户 \{userName}。

`DELETE(/druid-ext/basic-security/authorization/db/{authorizerName}/users/{userName}/roles/{roleName})`<br />
取消用户 \{userName} 的角色 \{roleName}。

`POST(/druid-ext/basic-security/authorization/db/{authorizerName}/groupMappings/{groupMappingName}/roles/{roleName})`<br />
将角色 \{roleName} 分配给组映射 \{groupMappingName}。

`DELETE(/druid-ext/basic-security/authorization/db/{authorizerName}/groupMappings/{groupMappingName}/roles/{roleName})`<br />
取消组映射 \{groupMappingName} 的角色 \{roleName}。


#### 权限 {#permissions}
`POST(/druid-ext/basic-security/authorization/db/{authorizerName}/roles/{roleName}/permissions)`<br />
设置 \{roleName} 的权限。这将替换该角色之前的权限集合。

内容：JSON Resource-Action 对象列表，例如：

```
[
{
  "resource": {
    "name": "wiki.*",
    "type": "DATASOURCE"
  },
  "action": "READ"
},
{
  "resource": {
    "name": "wikiticker",
    "type": "DATASOURCE"
  },
  "action": "WRITE"
}
]
```

权限定义中资源的 "name" 字段是正则表达式，用于在授权检查时匹配资源名称。

如果列表中任一条目缺少 `resource`、资源 `type`、资源 `name` 或 `action`，将返回 400 响应，并指出第一个有问题条目的索引。

更多详情请参见[定义权限](../../operations/security-user-auth.md#defining-permissions)。

`GET(/druid-ext/basic-security/authorization/db/{authorizerName}/roles/{roleName}/permissions)`<br />
获取 \{roleName} 的权限。

此 API 的默认输出格式已弃用。每个条目都被包装为 `{"resourceAction": ..., "resourceNamePattern": ...}`，其中 `resourceNamePattern` 是编译后的正则表达式。此包装格式与该路径上 POST 接口接受的格式不一致，因此使用默认输出进行的读-改-写操作会以 400 失败（之前为 500）。在后续版本中，包装格式的输出将被移除，下面的扁平格式将成为唯一的输出格式。

附加查询参数：

- `?simplifyPermissions`：输出为扁平的 `List<ResourceAction>` 格式，与该路径上 POST 请求体的格式相同。新客户端应设置此标志。例如：

```json
[
  {
    "resource": {
      "name": "wiki.*",
      "type": "DATASOURCE"
    },
    "action": "READ"
  }
]
```

##### 缓存加载状态 {#cache-load-status-1}
`GET(/druid-ext/basic-security/authorization/loadStatus)`<br />
返回授权 Druid 元数据存储本地缓存的当前加载状态。
