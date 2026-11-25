---
title: "Avatica JDBC 驱动 API"
sidebar_label: "Avatica JDBC 驱动"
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

# Avatica JDBC 驱动 API

:::info
 Apache&circledR; Druid 支持两种查询语言：Druid SQL 和[原生查询](querying.md)。
 本文介绍的是 SQL 语言。
:::

:::info
 我们建议使用 [Druid JDBC 驱动](sql-jdbc.md)，而不是本页介绍的 Avatica 驱动程序。
 Druid JDBC 驱动查询位于 `/druid/v2/sql/` 的标准 [SQL HTTP API](../api-reference/sql-api.md)，因此
 不需要连接粘性，也不受 Avatica 连接数和语句数的限制。
:::

你可以使用 [Avatica JDBC 驱动](https://calcite.apache.org/avatica/downloads/)执行 [Druid SQL](sql.md) 查询。
建议使用 1.23.0 或更高版本的 Avatica JDBC 驱动。注意，从 Avatica 1.21.0 开始，如果发现查询间歇性失败，可能需要将 [`transparent_reconnection`](https://calcite.apache.org/avatica/docs/client_reference.html#transparent_reconnection) 属性设置为 `true`。

下载 Avatica 客户端 jar 后，将其添加到 classpath 中。

连接字符串示例：

```
jdbc:avatica:remote:url=http://localhost:8888/druid/v2/sql/avatica/;transparent_reconnection=true
```

或者，使用 protobuf 协议代替 JSON：

```
jdbc:avatica:remote:url=http://localhost:8888/druid/v2/sql/avatica-protobuf/;transparent_reconnection=true;serialization=protobuf
```

`url` 是 Router 上的 `/druid/v2/sql/avatica/` 端点，Router 会将 JDBC 连接路由到固定的 Broker。
更多信息，请参阅[连接粘性](#connection-stickiness)。

将 `transparent_reconnection` 设置为 `true`，这样当 Broker 池的成员发生变化，
或某个 Broker 重启时，连接不会中断。

如果使用 protobuf 端点，请将 `serialization` 设置为 `protobuf`。

注意，截至本文撰写时，最新版本 Avatica 1.23.0 不支持从 JDBC 连接字符串向 Druid 传递
[连接上下文参数](sql-query-context.md)。这些上下文参数
必须改为通过 `Properties` 对象传递。示例请参考下面的 Java 代码。

Java 代码示例：

```java
// Connect to /druid/v2/sql/avatica/ on your Broker.
String url = "jdbc:avatica:remote:url=http://localhost:8888/druid/v2/sql/avatica/;transparent_reconnection=true";

// Set any connection context parameters you need here.
// Any property from https://druid.apache.org/docs/latest/querying/sql-query-context.html can go here.
Properties connectionProperties = new Properties();
connectionProperties.setProperty("sqlTimeZone", "Etc/UTC");
//To connect to a Druid deployment protected by basic authentication,
//you can incorporate authentication details from https://druid.apache.org/docs/latest/operations/security-overview   
connectionProperties.setProperty("user", "admin");                
connectionProperties.setProperty("password", "password1");     

try (Connection connection = DriverManager.getConnection(url, connectionProperties)) {
  try (
      final Statement statement = connection.createStatement();
      final ResultSet resultSet = statement.executeQuery(query)
  ) {
    while (resultSet.next()) {
      // process result set
    }
  }
}
```

关于包含实际查询的可运行示例，请参阅[示例](#examples)。

Druid 也支持使用 protocol buffers JDBC 连接，它可以减少数据冗余，并可能提升
较大结果集的性能。要使用它，请改用以下连接 URL，其他部分保持不变：

```
String url = "jdbc:avatica:remote:url=http://localhost:8888/druid/v2/sql/avatica-protobuf/;transparent_reconnection=true;serialization=protobuf";
```

:::info
 已知 protobuf 端点也可以与官方的 [Golang Avatica 驱动程序](https://github.com/apache/calcite-avatica-go)配合使用。
:::

表元数据可以通过 JDBC 的 `connection.getMetaData()` 获取，也可以通过查询
[INFORMATION_SCHEMA 表](sql-metadata-tables.md)获取。相关示例请参阅[获取数据源的元数据](#get-the-metadata-for-a-datasource)。

## 连接粘性 {#connection-stickiness}

Druid 的 Avatica 服务器不会在 Broker 之间共享连接状态。这意味着，如果你使用 JDBC 并且有
多个 Druid Broker，则应该连接到某个特定的 Broker，或者使用启用了粘性会话的负载均衡器。
Druid Router 进程在均衡 JDBC 请求时提供连接粘性，即使搭配普通的非粘性负载均衡器，
也能借助它实现所需的粘性。更多详情请参阅
[Router](../design/router.md) 文档。

[Druid JDBC 驱动](sql-jdbc.md)和非 JDBC 的 [JSON over HTTP](../api-reference/sql-api.md#submit-a-query)
API 都不保存服务端连接状态，因此都不需要粘性。

## 动态参数 {#dynamic-parameters}

可以在 JDBC 代码中使用[参数化查询](sql.md#dynamic-parameters)，如下例所示：

```java
PreparedStatement statement = connection.prepareStatement("SELECT COUNT(*) AS cnt FROM druid.foo WHERE dim1 = ? OR dim1 = ?");
statement.setString(1, "abc");
statement.setString(2, "def");
final ResultSet resultSet = statement.executeQuery();
```

使用 STRING_TO_ARRAY 让动态参数替换数组的示例代码：
```java
PreparedStatement statement = connection.prepareStatement("select l1 from numfoo where SCALAR_IN_ARRAY(l1, STRING_TO_ARRAY(CAST(? as varchar),','))");
List<Integer> li = ImmutableList.of(0, 7);
String sqlArg = Joiner.on(",").join(li);
statement.setString(1, sqlArg);
statement.executeQuery();
```

使用原生数组的示例代码：
```java
PreparedStatement statement = connection.prepareStatement("select l1 from numfoo where SCALAR_IN_ARRAY(l1, ?)");
Iterable<Object> list = ImmutableList.of(0, 7);
ArrayFactoryImpl arrayFactoryImpl = new ArrayFactoryImpl(TimeZone.getDefault());
AvaticaType type = ColumnMetaData.scalar(Types.INTEGER, SqlType.INTEGER.name(), Rep.INTEGER);
Array array = arrayFactoryImpl.createArray(type, list);
statement.setArray(1, array);
statement.executeQuery();
```

## 示例 {#examples}

本节包含两个使用 JDBC 连接器的完整示例：

- [获取数据源的元数据](#get-the-metadata-for-a-datasource)演示如何查询 `INFORMATION_SCHEMA` 以获取列名等元数据。
- [查询数据](#query-data)对数据源运行 select 查询。

确认满足[前提条件](#prerequisites)后，即可尝试这些示例。

关于连接选项的更多信息，请参阅[客户端参考](https://calcite.apache.org/avatica/docs/client_reference.html)。

### 前提条件 {#prerequisites}

尝试这些示例之前，请确保满足以下要求：

- 受支持的 [Java 版本](../operations/java.md)

- [Avatica JDBC 驱动](https://calcite.apache.org/avatica/downloads/)。可以将 JAR 直接添加到 `CLASSPATH` 中，也可以通过外部方式管理，例如使用 Maven 和 `pom.xml` 文件。

- 一个可用的 Druid 实例。可以使用[快速入门（本地）](../tutorials/index.md)中介绍的 `micro-quickstart` 配置。这些示例假定你使用的是快速入门环境，因此除非特别说明，否则不需要认证或授权。

- Druid 实例中已加载快速入门中的示例数据源 `wikipedia`。如果加载的是其他数据源，也仍然可以尝试这些示例，只需将表名和列名改为与你的数据源相匹配即可。

### 获取数据源的元数据 {#get-the-metadata-for-a-datasource}

列名等元数据可以通过 [`INFORMATION_SCHEMA`](sql-metadata-tables.md) 表或 `connection.getMetaData()` 获取。下面的示例使用 `INFORMATION_SCHEMA` 表，检索并打印你在之前的教程中加载的 `wikipedia` 数据源的列名列表。

```java
import java.sql.*;
import java.util.Properties;

public class JdbcListColumns {

    public static void main(String[] args)
    {
        // Connect to /druid/v2/sql/avatica/ on your Router. 
        // You can connect to a Broker but must configure connection stickiness if you do. 
        String url = "jdbc:avatica:remote:url=http://localhost:8888/druid/v2/sql/avatica/;transparent_reconnection=true";

        String query = "SELECT COLUMN_NAME,* FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'wikipedia' and TABLE_SCHEMA='druid'";

        // Set any connection context parameters you need here.
        // Any property from https://druid.apache.org/docs/latest/querying/sql-query-context.html can go here.
        Properties connectionProperties = new Properties();

        try (Connection connection = DriverManager.getConnection(url, connectionProperties)) {
            try (
                    final Statement statement = connection.createStatement();
                    final ResultSet rs = statement.executeQuery(query)
            ) {
                while (rs.next()) {
                    String columnName = rs.getString("COLUMN_NAME");
                    System.out.println(columnName);
                }
            }
        } catch (SQLException e) {
            throw new RuntimeException(e);
        }

    }
}
```

### 查询数据 {#query-data}

知道了有哪些列之后，就可以开始查询数据了。下面的示例查询名为 `wikipedia` 的数据源，获取来自日本的时间戳和评论。它还设置了[查询上下文参数](sql-query-context.md) `sqlTimeZone`。你还可以选择使用[动态参数](#dynamic-parameters)对查询进行参数化。

```java
import java.sql.*;
import java.util.Properties;

public class JdbcCountryAndTime {

    public static void main(String[] args)
    {
        // Connect to /druid/v2/sql/avatica/ on your Router. 
        // You can connect to a Broker but must configure connection stickiness if you do. 
        String url = "jdbc:avatica:remote:url=http://localhost:8888/druid/v2/sql/avatica/;transparent_reconnection=true";

        //The query you want to run.
        String query = "SELECT __time, isRobot, countryName, comment FROM wikipedia WHERE countryName='Japan'";

        // Set any connection context parameters you need here.
        // Any property from https://druid.apache.org/docs/latest/querying/sql-query-context.html can go here.
        Properties connectionProperties = new Properties();
        connectionProperties.setProperty("sqlTimeZone", "America/Los_Angeles");

        try (Connection connection = DriverManager.getConnection(url, connectionProperties)) {
            try (
                    final Statement statement = connection.createStatement();
                    final ResultSet rs = statement.executeQuery(query)
            ) {
                while (rs.next()) {
                    Timestamp timeStamp = rs.getTimestamp("__time");
                    String comment = rs.getString("comment");
                    System.out.println(timeStamp);
                    System.out.println(comment);
                }
            }
        } catch (SQLException e) {
            throw new RuntimeException(e);
        }

    }
}
```
