---
title: "Druid JDBC 驱动"
sidebar_label: "JDBC 驱动"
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

# Druid JDBC 驱动

<!-- docs/tutorials/tutorial-jdbc.md redirects here -->

Druid JDBC 驱动通过位于 `/druid/v2/sql/` 的
[SQL HTTP API](../api-reference/sql-api.md) 连接 Apache Druid。你可以在 Java 代码中使用它，也可以在任何
支持第三方 JDBC 驱动的 BI 或 SQL 工具中使用它。

## 安装 {#install}

该驱动程序以单个 JAR 的形式发布到 Maven Central，并已将其依赖打包在内：

```xml
<dependency>
  <groupId>org.apache.druid</groupId>
  <artifactId>druid-jdbc-driver</artifactId>
  <version>${druid.version}</version>
</dependency>
```

该驱动程序至少需要 Java 17。它不包含在 Druid 发行版的 tarball 中。

对于第三方工具，请从
[Maven Central](https://repo1.maven.org/maven2/org/apache/druid/druid-jdbc-driver/) 下载 JAR 并在工具中注册。
如果工具要求提供驱动程序类，请使用 `org.apache.druid.jdbc.DruidJdbcDriver`。

## 连接 URL {#connection-url}

该驱动程序接受以下形式的 URL：

```
jdbc:druid:https://host:port/druid/v2/sql/?param=value&param=value
```

| 组成部分 | 描述 |
|---|---|
| 前缀 | `jdbc:druid:` 后跟一个 HTTP 或 HTTPS URL。 |
| Scheme | `http` 或 `https`。必需。 |
| 主机 | Druid Router 或 Broker 的主机名或 IP 地址。必需。 |
| 端口 | Router 或 Broker 的端口。`http` 默认为 80，`https` 默认为 443。 |
| 路径 | SQL 端点的路径，通常为 `/druid/v2/sql/`。 |
| 参数 | 可选的[驱动程序参数](#driver-parameters)和[查询上下文参数](#query-context-parameters)，采用标准的 URL 查询字符串形式。对包含 `&`、`=` 或 `#` 等保留字符的值进行 URL 编码。 |

不接受 `user:password@host` 形式的凭据。请改为通过[驱动程序参数](#driver-parameters)
传递凭据。

一些示例：

```
# Router on the default quickstart port.
jdbc:druid:http://localhost:8888/druid/v2/sql/

# HTTPS on the default port (443).
jdbc:druid:https://druid.example.com/druid/v2/sql/

# Basic authentication.
jdbc:druid:http://localhost:8888/druid/v2/sql/?authentication=basic&user=admin&password=secret

# Setting query context parameters.
jdbc:druid:http://localhost:8888/druid/v2/sql/?timeout=60000&sqlTimeZone=Etc/UTC
```

## 连接参数 {#connection-parameters}

连接参数既可以通过 JDBC URL 中的查询字符串提供，也可以通过连接属性提供。编写
Java 代码时，可以使用传给 `DriverManager.getConnection` 的 `Properties` 指定连接属性。
如果两处出现同名参数，以 URL 中的为准。

### 驱动程序参数 {#driver-parameters}

驱动程序会自行解析某些连接参数。其他所有连接参数都会作为
[查询上下文参数](#query-context-parameters)发送给 Druid。

| 参数 | 描述 | 默认值 |
|---|---|---|
| `authentication` | 认证方案：`basic` 或 `basicRaw`。参见[认证](#authentication)。取值区分大小写。 | 如果设置了 `user` 或 `password`，则为 `basic`；否则不发送凭据 |
| `user` | 用户名。仅在 `authentication` 为 `basic` 时使用。 | 无 |
| `password` | 密码；当 `authentication` 为 `basicRaw` 时，为凭据令牌。 | 无 |
| `verifyTls` | 在 HTTPS 连接上是否校验服务器的 TLS 证书链。 | `true` |

### 查询上下文参数 {#query-context-parameters}

不在上表中的任何参数，都会在该连接发出的每个查询中作为[查询上下文参数](sql-query-context.md)
传给 Druid。例如，`?timeout=60000&sqlTimeZone=America/Los_Angeles` 会将服务端查询超时设置为 60
秒，并让 Druid 在 `America/Los_Angeles` 时区中计算时间值。

查询上下文参数也可以通过 [`SET` 语句](#set-statements)提供，其优先级
高于 JDBC URL 或连接属性中提供的值。

## 认证 {#authentication}

配置了认证后，驱动程序会在每个请求中以 HTTP `Authorization` 头的形式发送凭据。
如果 `authentication`、`user` 和 `password` 均未设置，则完全不发送该头。

`authentication=basic` 执行标准的 HTTP 基本认证：驱动程序用冒号连接 `user` 和 `password`，
再对结果进行 base64 编码。请将其与 Druid 的
[basic security](../development/extensions-core/druid-basic-security.md) 扩展配合使用。在未设置 `authentication`
而设置了 `user` 或 `password` 时，这也是默认方案。

`authentication=basicRaw` 发送 `Authorization: Basic <password>`，即把 `password` 的值原样作为
已编码的凭据使用，并忽略 `user`。此时 `password` 为必需。如果你已经持有编码后的凭据，
或持有由自定义认证器签发的令牌，请使用此方案。

请尽可能通过连接属性而不是 JDBC URL 提供凭据。这有助于避免凭据
被记录到日志或存储在配置文件中。

## SET 语句 {#set-statements}

驱动程序接受 `SET` 语句，用于为同一连接上的所有后续查询设置[查询上下文参数](sql-query-context.md)。
`SET` 语句完全在驱动程序内部处理，不会向
Druid 发送任何请求。

```sql
SET timeout = 60000;
SET sqlTimeZone = 'America/Los_Angeles';
SET engine = 'msq-dart';
```

取值使用 SQL 字面量语法：字符串使用单引号，数字不加引号，`true`、`false`、`null` 或
`unknown` 不区分大小写。

可以在一次 JDBC 调用中发送多条 `SET` 语句，后面还可以选择跟一条普通查询，语句之间用
分号分隔。每次调用只允许一条非 `SET` 语句，并且它必须位于最后，例如：

```sql
SET timeout = 60000;
SET sqlTimeZone = 'Etc/UTC';
SELECT COUNT(*) FROM wikipedia
```

将某个参数设置为 `NULL`，会撤销此前在同一连接上对该参数执行的任何 `SET`。
随后该值将回退为 JDBC URL 或连接属性中提供的值（如果有）。

预编译语句（prepared statement）不能用于 `SET`。

## 驱动程序行为 {#driver-behavior}

### 连接只存在于驱动程序中 {#connections-exist-only-in-the-driver}

Druid 不在服务端维护每个连接的状态。JDBC `Connection` 是一个客户端对象，它持有
URL、凭据、一个 HTTP 客户端，以及通过 `SET` 语句设置的所有上下文参数。每个查询都是一个独立的
HTTP 请求。

这带来了一些实际影响：

- 不需要连接粘性（connection stickiness），也不需要粘性负载均衡器。
- Broker 重启不会使连接失效。正在执行的查询会失败，但之后的查询可以成功。
- 空闲连接不消耗服务器资源。不过在客户端并非没有开销：每个 `Connection` 都拥有
  一个 HTTP 客户端，因此也拥有自己的套接字池和线程。请复用连接，而不是为每个查询都打开一个连接。

`DriverManager.getConnection` 确实会发出一次 `SELECT 1` 查询，以检查端点是否可达以及
凭据是否有效，因此主机不可达或凭据错误会在建立连接时就失败，而不是等到第一次查询时才失败。
`Connection.isValid` 也会运行同样的查询。

### 预编译语句在执行时才预编译 {#prepared-statements-are-prepared-at-execution}

`Connection.prepareStatement` 不执行任何网络 I/O。驱动程序会在执行语句时，将 SQL 和绑定的参数值
一起发送。Druid 在每次执行时都会规划查询。

因此，你可能期望由 `prepareStatement` 报告的错误（例如语法错误，或未知的表名和列名），
会在语句首次执行时才出现。使用新的参数值重新执行 `PreparedStatement`，
并不比执行一个全新的 `Statement` 开销更低。

### 语句可以并发运行 {#statements-can-run-concurrently}

由于每个查询都是一个独立的 HTTP 请求，从同一连接创建的语句彼此独立，可以
在不同线程中并发执行。

单个 `Statement` 最多持有一个打开的 `ResultSet`。再次执行语句会关闭其上一次执行产生的
`ResultSet`，因此在重新执行某条语句之前，请先读完它产生的结果集。

`Statement.close`、`Statement.isClosed`、`Statement.cancel`、`ResultSet.close` 和 `ResultSet.isClosed` 可以
在任何线程中安全调用。语句或结果集上的其他所有方法，同一时间只能由一个线程调用。

### 流式结果 {#streaming-results}

在调用 `ResultSet.next` 时，驱动程序才从 HTTP 响应中解析行，因此大型结果集不必全部放入
内存。`Statement.setFetchSize` 会被接受但被忽略，`getFetchSize` 返回 `0`；不存在分批
获取。

由于 `ResultSet` 持有一个打开的 HTTP 响应，使用完毕后务必将其关闭。
关闭 `Statement` 会关闭其当前的 `ResultSet`，关闭 `Connection` 会关闭它的所有语句。

### 超时与取消 {#timeouts-and-cancellation}

`Statement.setQueryTimeout(seconds)` 设置 Druid 的 `timeout` 上下文参数，`Statement.setMaxRows(n)` 设置
`sqlOuterLimit`。这些调用会覆盖你在 JDBC URL 中或通过 `SET` 语句显式设置的值。
按照 JDBC 的约定，`0` 表示“无限制”，因此它会移除来自其他来源的值，而不是恢复这些值。

这两者都是服务端限制。唯一的客户端限制是 `Connection.setNetworkTimeout`，它限定了
驱动程序等待响应的时长。它没有默认值，也没有对应的连接参数，因此必须在已持有的
`Connection` 上设置。连接超时固定为 10 秒，取消请求会在 5 秒后
超时。

`Statement.cancel` 通过针对查询的 `sqlQueryId` 发出 HTTP `DELETE` 请求，在服务器上取消该查询。
必要时，驱动程序会为每个查询生成一个新的 `sqlQueryId`。

### 元数据 {#metadata}

描述 schema、表和列的 `DatabaseMetaData` 方法会对
[`INFORMATION_SCHEMA` 表](sql-metadata-tables.md)运行查询。你也可以直接查询这些表。描述
Druid 不具备的功能（例如存储过程、主键和外键以及索引）的方法，会返回
空结果集。

`getDatabaseProductVersion`、`getDatabaseMajorVersion` 和 `getDatabaseMinorVersion` 会查询
[`sys.servers` 表](sql-metadata-tables.md#servers-table)，这可能需要 `sys` 权限。如果该查询
未获授权，则报告未知版本。

### 不支持的功能 {#unsupported-features}

驱动程序会以 `SQLFeatureNotSupportedException` 拒绝以下操作：

- 写入。`executeUpdate`、`addBatch` 和 `executeBatch` 会被拒绝，`ResultSet` 的更新方法会抛出异常。
- 事务。自动提交始终开启，唯一支持的隔离级别是 `TRANSACTION_NONE`，保存点
  会被拒绝。
- 可滚动和可更新的结果集。结果集始终为 `TYPE_FORWARD_ONLY` 和 `CONCUR_READ_ONLY`，因此
  `previous`、`absolute`、`first` 和 `last` 会抛出异常。
- 存储过程、`Blob`、`Clob`、`Ref`、`RowId`、`SQLXML`，以及以流为值的 getter 和 setter。

## 示例 {#example}

要运行查询并读取结果，可以使用类似下面的代码。注意，在生产环境中建议复用
`Connection`，因为每个 `Connection` 都有自己的 HTTP 客户端。

```java
final String url = "jdbc:druid:http://localhost:8888/druid/v2/sql/";

try (
    Connection connection = DriverManager.getConnection(url);
    Statement statement = connection.createStatement();
    ResultSet resultSet = statement.executeQuery(
        "SELECT page, COUNT(*) AS edits FROM wikipedia GROUP BY 1 ORDER BY 2 DESC LIMIT 10")
) {
  while (resultSet.next()) {
    System.out.println(resultSet.getString("page") + ": " + resultSet.getLong("edits"));
  }
}
```
