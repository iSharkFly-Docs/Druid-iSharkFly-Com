---
title: "缓存 Lookup 模块"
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

# 缓存 Lookup 模块

## 描述 {#description}
该 Apache&circledR; Druid 模块为 JDBC 数据源提供按 lookup 划分的缓存机制。
该缓存的主要目标是加速对高延迟 lookup 数据源的访问，并为每个 lookup 数据源提供缓存隔离。
因此，即使数据源相同，用户也可以为每个 lookup 定义不同的缓存策略或实现。
该模块可以与其他 lookup 模块（例如全局缓存 lookup 模块）并行使用。

要使用该 Apache Druid 扩展，请在扩展加载列表中[加载](../../configuration/extensions.md#loading-extensions) `druid-lookups-cached-single`。

:::info
要使用 JDBC，你必须将数据库客户端 JAR 文件添加到扩展目录中。
 对于 Postgres，连接器 JAR 已包含在内。
 有关获取 [MySQL](./mysql.md#install-mysql-connectorj) 或 [MariaDB](./mysql.md#install-mariadb-connectorj) 连接器库的说明，请参阅 MySQL 扩展文档。
 将下载的文件复制或符号链接到发行版根目录下的 `extensions/druid-lookups-cached-single`。
:::

## 架构 {#architecture}
一般来说，该模块可以分为两个主要组件：数据获取层和缓存层。

### 数据获取层 {#data-fetcher-layer}

第一部分是数据获取层 API `DataFetcher`，它提供了一组获取方法，用于从实际的 Lookup 维度数据源中获取数据。
例如，`JdbcDataFetcher` 提供了 `DataFetcher` 的一种实现，可通过 JDBC 驱动从 RDBMS 中获取键/值。
如果你需要新类型的数据获取器，只需实现 `DataFetcher` 接口，并通过另一个 Druid 模块加载它即可。
### 缓存层 {#caching-layer}

该扩展提供两种不同的缓存策略。第一种是基于轮询的，第二种是基于加载的。
#### 轮询 lookup 缓存 {#poll-lookup-cache}

轮询缓存策略会定期从 lookup 数据源中获取所有键/值对并进行替换。
因此，用户应确保缓存能够容纳全部数据。
当前实现提供两种轮询缓存：第一种是堆内缓存（使用不可变 Map），第二种是基于 MapDB 的堆外 Map。
用户也可以通过实现 `PollingCacheFactory` 和 `PollingCache` 接口来实现其他轮询缓存。

#### 加载式 lookup {#loading-lookup}
加载式缓存策略会在请求某个键时按需加载该键的键/值对，其通用算法是：如果键不存在则加载。
键/值对加载后，会根据缓存淘汰策略进行淘汰。
该模块提供两种加载式 lookup 实现：第一种是基于 Guava 缓存实现的堆内缓存，第二种是 MapDB 堆外实现。
两种实现都提供多种淘汰策略。
同样，开发者可以通过实现 `LookupLoadingCache` 接口来实现新类型的加载式缓存。

## 配置与运行： {#configuration-and-operation}


### 轮询 Lookup {#polling-lookup}

**注意，`offHeapPolling` 和 `onHeapPolling` 的当前实现会创建两个缓存：一个用于根据键查找值，另一个用于根据值反向查找键**

|字段|类型|描述|是否必需|默认值|
|-----|----|-----------|--------|-------|
|dataFetcher|JSON 对象|指定用于获取数据的 lookup 数据获取器类型|是|null|
|cacheFactory|JSON 对象|缓存工厂实现|否 |onHeapPolling|
|pollPeriod|Period|轮询周期 |否 |null（只轮询一次）|


#####   堆内轮询 Lookup 示例 {#example-of-polling-on-heap-lookup}
该示例演示了一个轮询缓存，每 10 分钟更新一次其堆内缓存

```json
{
    "type": "pollingLookup",
    "pollPeriod": "PT10M",
    "dataFetcher": {
       "type": "jdbcDataFetcher",
       "connectorConfig": {
          "connectURI": "jdbc://mysql://localhost:3306/my_data_base",
          "user": "druid",
          "password": "druid"
       },
       "table": "lookup_table_name",
       "keyColumn": "key_column_name",
       "valueColumn": "value_column_name"
    },
    "cacheFactory": {
       "type": "onHeapPolling"
    }
}

```

#####   堆外轮询 Lookup 示例 {#example-polling-off-heap-lookup}
该示例演示了一个堆外 lookup，它只缓存一次，且永不替换 `(pollPeriod == null)`

```json
{
   "type": "pollingLookup",
   "dataFetcher": {
      "type": "jdbcDataFetcher",
      "connectorConfig": {
         "connectURI": "jdbc://mysql://localhost:3306/my_data_base",
         "user": "druid",
         "password": "druid"
      },
      "table": "lookup_table_name",
      "keyColumn": "key_column_name",
      "valueColumn": "value_column_name"
   },
   "cacheFactory": {
      "type": "offHeapPolling"
   }
}

```


### 加载式 lookup {#loading-lookup-1}

|字段|类型|描述|是否必需|默认值|
|-----|----|-----------|--------|-------|
|dataFetcher|JSON 对象|指定用于获取数据的 lookup 数据获取器类型|是|null|
|loadingCacheSpec|JSON 对象|Lookup 缓存规范实现|是 |null|
|reverseLoadingCacheSpec|JSON 对象| 反向 lookup 缓存实现|是 |null|


##### 堆内 Guava 加载式示例 {#example-loading-on-heap-guava}

Guava 缓存配置规范。

|字段|类型|描述|是否必需|默认值|
|-----|----|-----------|--------|-------|
|concurrencyLevel|int|更新操作之间允许的并发级别|否|4|
|initialCapacity|int|初始容量大小|否 |null|
|maximumSize|long| 指定缓存可包含的最大条目数。|否 |null（无限容量）|
|expireAfterAccess|long| 指定上次读取后的淘汰时间，单位为毫秒。|否 |null（设置为 null 时不基于读取时间淘汰）|
|expireAfterWrite|long| 指定上次写入后的淘汰时间，单位为毫秒。|否 |null（设置为 null 时不基于写入时间淘汰）|

```json
{
   "type": "loadingLookup",
   "dataFetcher": {
      "type": "jdbcDataFetcher",
      "connectorConfig": {
         "connectURI": "jdbc://mysql://localhost:3306/my_data_base",
         "user": "druid",
         "password": "druid"
      },
      "table": "lookup_table_name",
      "keyColumn": "key_column_name",
      "valueColumn": "value_column_name"
   },
   "loadingCacheSpec": {
      "type": "guava"
   },
   "reverseLoadingCacheSpec": {
      "type": "guava",
      "maximumSize": 500000,
      "expireAfterAccess": 100000,
      "expireAfterWrite": 10000
   }
}
```

##### 堆外 MapDB 加载式示例 {#example-loading-off-heap-mapdb}

堆外缓存由 [MapDB](http://www.mapdb.org/) 实现提供支持。MapDB 使用直接内存作为内存池，因此在限制 JVM 直接内存设置时请考虑这一点。

|字段|类型|描述|是否必需|默认值|
|-----|----|-----------|--------|-------|
|maxStoreSize|double|存储的最大大小（单位为 GiB），如果存储超过该大小，条目将开始过期|否 |0|
|maxEntriesSize|long| 指定缓存可包含的最大条目数。|否 |0（无限容量）|
|expireAfterAccess|long| 指定上次读取后的淘汰时间，单位为毫秒。|否 |0（设置为 null 时不基于读取时间淘汰）|
|expireAfterWrite|long| 指定上次写入后的淘汰时间，单位为毫秒。|否 |0（设置为 null 时不基于写入时间淘汰）|


```json
{
   "type": "loadingLookup",
   "dataFetcher": {
      "type": "jdbcDataFetcher",
      "connectorConfig": {
         "connectURI": "jdbc://mysql://localhost:3306/my_data_base",
         "user": "druid",
         "password": "druid"
      },
      "table": "lookup_table_name",
      "keyColumn": "key_column_name",
      "valueColumn": "value_column_name"
   },
   "loadingCacheSpec": {
      "type": "mapDb",
      "maxEntriesSize": 100000
   },
   "reverseLoadingCacheSpec": {
      "type": "mapDb",
      "maxStoreSize": 5,
      "expireAfterAccess": 100000,
      "expireAfterWrite": 10000
   }
}
```

### JDBC 数据获取器 {#jdbc-data-fetcher}

|字段|类型|描述|是否必需|默认值|
|-----|----|-----------|--------|-------|
|`connectorConfig`|JSON 对象|指定数据库连接详情。可以设置 `connectURI`、`user` 和 `password`。可以有选择地允许 `connectURI` 中的 JDBC 属性。更多详情请参阅 [JDBC 连接安全配置](../../configuration/index.md#jdbc-connections-to-external-databases)。|是||
|`table`|string|要读取的表名。|是||
|`keyColumn`|string|包含 lookup 键的列名。|是||
|`valueColumn`|string|包含 lookup 值的列名。|是||
|`streamingFetchSize`|int|JDBC 连接中使用的获取大小。|否|1000|
