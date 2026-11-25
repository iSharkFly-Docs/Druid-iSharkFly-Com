---
title: "全局缓存 lookup"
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

# 全局缓存 lookup

要使用这个 Apache&circledR; Druid 扩展，请在扩展加载列表中[包含](../configuration/extensions.md#loading-extensions) `druid-lookups-cached-global`。

## 配置 {#configuration}
:::info
 已不再支持静态配置。lookup 可以通过
 [动态配置](./lookups.md#configuration)进行配置。
:::

全局缓存 lookup 适用于以下 lookup：由于体积太大而无法在查询时传递，
或者因为数据需要驻留在 Druid 服务器上并由其处理而不希望在查询时传递，
同时又足够小、可以合理地加载到内存中。这通常意味着每个 lookup 包含几十到几万个条目。

全局缓存 lookup 都从同一个缓存池中获取空间，因此每个进程都可以拥有一个固定的、供缓存 lookup 使用的缓存池。

全局缓存 lookup 可以作为 [lookup 集群范围配置](./lookups.md)的一部分指定，其类型为 `cachedNamespace`

 ```json
 {
    "type": "cachedNamespace",
    "extractionNamespace": {
       "type": "uri",
       "uri": "file:/tmp/prefix/",
       "namespaceParseSpec": {
         "format": "csv",
         "columns": [
             "[\"key\"",
             "\"value\"]"
      ]
       },
       "pollPeriod": "PT5M"
     },
     "firstCacheTimeout": 0
 }
 ```

 ```json
{
    "type": "cachedNamespace",
    "extractionNamespace": {
       "type": "jdbc",
       "connectorConfig": {
         "connectURI": "jdbc:mysql:\/\/localhost:3306\/druid",
         "user": "druid",
         "password": "diurd"
       },
       "table": "lookupTable",
       "keyColumn": "mykeyColumn",
       "valueColumn": "myValueColumn",
       "filter" : "myFilterSQL (Where clause statement  e.g LOOKUPTYPE=1)",
       "tsColumn": "timeColumn"
    },
    "firstCacheTimeout": 120000,
    "injective":true
}
 ```

各参数说明如下

|属性|描述|是否必需|默认值|
|--------|-----------|--------|-------|
|`extractionNamespace`|指定如何填充本地缓存。见下文|是|-|
|`firstCacheTimeout`|等待缓存首次填充完成的时长（毫秒）。0 表示不等待|否|`0`（不等待）|
|`injective`|如果底层映射是[单射的](./lookups.md#query-rewrites)（键和值都唯一），将其设置为 `true` 后可以在内部进行优化|否|`false`|

如果将 `firstCacheTimeout` 设置为非零值，它应当小于 `druid.manager.lookups.hostUpdateTimeout`。如果没有设置 `firstCacheTimeout`，管理过程实际上是异步的，无法得知 lookup 是否启动成功。在这种情况下，应监控使用 lookup 的进程的日志，留意是否反复出现失败。

要让全局缓存 lookup 正常工作，需要在 Broker、Peon 和 Historical 进程上加载以下扩展：
`druid-lookups-cached-global`

## 配置示例 {#example-configuration}

在一个简单的场景中，只存在一个 [tier](./lookups.md#dynamic-configuration)（`realtime_customer2`），其中有一个名为 `country_code` 的 `cachedNamespace` lookup，得到的配置 JSON 类似如下：

```json
{
  "realtime_customer2": {
    "country_code": {
      "version": "v0",
      "lookupExtractorFactory": {
        "type": "cachedNamespace",
        "extractionNamespace": {
          "type": "jdbc",
          "connectorConfig": {
            "connectURI": "jdbc:mysql:\/\/localhost:3306\/druid",
            "user": "druid",
            "password": "diurd"
          },
          "table": "lookupValues",
          "keyColumn": "value_id",
          "valueColumn": "value_text",
          "filter": "value_type='country'",
          "tsColumn": "timeColumn"
        },
        "firstCacheTimeout": 120000,
        "injective": true
      }
    }
  }
}
```

其中 Coordinator 端点 `/druid/coordinator/v1/lookups/realtime_customer2/country_code` 应返回

```json
{
  "version": "v0",
  "lookupExtractorFactory": {
    "type": "cachedNamespace",
    "extractionNamespace": {
      "type": "jdbc",
      "connectorConfig": {
        "connectURI": "jdbc:mysql://localhost:3306/druid",
        "user": "druid",
        "password": "diurd"
      },
      "table": "lookupValues",
      "keyColumn": "value_id",
      "valueColumn": "value_text",
      "filter": "value_type='country'",
      "tsColumn": "timeColumn"
    },
    "firstCacheTimeout": 120000,
    "injective": true
  }
}
```

## 缓存设置 {#cache-settings}

lookup 缓存在 Historical 进程本地。以下是提供查询服务的进程（Broker、Peon、Historical）
在设置命名空间时使用的配置

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.lookup.namespace.cache.type`|指定命名空间使用的缓存类型。可以是 [`offHeap`, `onHeap`] 之一。`offHeap` 使用临时文件在堆外存储命名空间（内存映射文件）。`onHeap` 将所有缓存以标准 Java map 类型存储在堆上。|`onHeap`|
|`druid.lookup.namespace.numExtractionThreads`|专用于 lookup 提取和更新的线程池中的线程数。如果 lookup 很多且提取耗时较长，可能需要调大该值以避免超时。|2|
|`druid.lookup.namespace.numBufferedEntries`|使用堆外缓存时，堆内缓冲区中存储的记录数。|100,000|

缓存的填充方式取决于下面的设置。一般来说，大多数命名空间都会使用
`pollPeriod`，每个周期结束时轮询相应的远程资源以获取更新。

`onHeap` 在 Java 堆中使用 `ConcurrentMap`，因此会影响垃圾回收和堆大小的设置。
`offHeap` 使用一个堆内缓冲区，以及基于 Java 临时目录中内存映射文件的 MapDB。
因此，如果 `cachedNamespace` 中的条目总数超过了缓冲区配置的容量，多出的部分会作为页缓存保留在内存中，并由操作系统的常规调优机制进行换入换出。
强烈建议在使用 `offHeap` 时设置 `druid.lookup.namespace.numBufferedEntries`，取值应为 lookup 条目数的 10% 到 50% 之间。

## 支持的 lookup {#supported-lookups}

更多 lookup 请参阅[扩展列表](../configuration/extensions.md)。

### URI lookup {#uri-lookup}

每个全局缓存 lookup 的重映射值可以通过 JSON 对象指定，示例如下：

```json
{
  "type":"uri",
  "uri": "s3://bucket/some/key/prefix/renames-0003.gz",
  "namespaceParseSpec":{
    "format":"csv",
    "columns":[
        "[\"key\"",
        "\"value\"]"
      ]
  },
  "pollPeriod":"PT5M"
}
```

```json
{
  "type":"uri",
  "uriPrefix": "s3://bucket/some/key/prefix/",
  "fileRegex":"renames-[0-9]*\\.gz",
  "namespaceParseSpec":{
    "format":"csv",
    "columns":[
        "[\"key\"",
        "\"value\"]"
      ]
  },
  "pollPeriod":"PT5M",
  "maxHeapPercentage": 10
}
```

|属性|描述|是否必需|默认值|
|--------|-----------|--------|-------|
|`pollPeriod`|两次轮询更新之间的周期|否|0（仅一次）|
|`uri`|lookup 文件的 URI。可以是文件、HDFS、S3 或 GCS 路径|必须设置 `uri` 或 `uriPrefix` 之一|无|
|`uriPrefix`|URI 前缀，指定 lookup 文件所在的目录或其他可搜索资源 |必须设置 `uri` 或 `uriPrefix` 之一|无|
|`fileRegex`|可选的正则表达式，用于匹配 `uriPrefix` 下的文件名。仅在使用 `uriPrefix` 时生效|否|`".*"`|
|`namespaceParseSpec`|如何解析 URI 处的数据|是||
|`maxHeapPercentage`|lookup 最多可占用的堆大小百分比。如果 lookup 增长超过该大小，相应服务的日志中会记录警告信息。|否|JVM 堆大小的 10%|

必须指定 `uri` 或 `uriPrefix` 之一，位置可以是本地文件系统（file://）、HDFS（hdfs://）、S3（s3://）或 GCS（gs://）。目前不支持 HTTP 位置。

`pollPeriod` 值以 ISO 8601 格式指定两次检查 lookup 替换数据之间的周期。如果 lookup 的数据源能够提供时间戳，那么只有在自上一个 `pollPeriod` 周期以来数据发生变化时，lookup 才会更新。值为 0、未设置该参数或为 `null`，都表示只填充一次，之后不再尝试查找新数据。每次轮询时，更新系统都会查找时间戳最新的文件，并认为它包含最新的数据集，用它替换 lookup 数据的本地缓存。

`namespaceParseSpec` 可以取多种值。下面的每个示例都会将 foo 重命名为 bar、baz 重命名为 bat、buck 重命名为 truck。所有 parseSpec 类型都假定每条输入以换行符分隔。支持的 parseSpec 类型见下文。

只会使用一个与搜索条件匹配的文件。对于大多数实现，选择 URI 的依据是哪个文件报告的修改时间戳最新。

#### csv lookupParseSpec {#csv-lookupparsespec}
|属性|描述|是否必需|默认值|
|---------|-----------|--------|-------|
|`columns`|csv 文件中的列列表|如果设置了 `hasHeaderRow` 则否|`null`|
|`keyColumn`|包含键的列名|否|第一列|
|`valueColumn`|包含值的列名|否|第二列|
|`hasHeaderRow`|标志位，表示可以从输入文件的标题行中提取列信息|否|false|
|`skipHeaderRows`|要跳过的标题行数|否|0|

如果同时设置了 `skipHeaderRows` 和 `hasHeaderRow`，会先应用 `skipHeaderRows`。例如，如果将
`skipHeaderRows` 设置为 2、`hasHeaderRow` 设置为 true，Druid 会跳过前两行，然后从第三行
提取列信息。

*输入示例*

```
bar,something,foo
bat,something2,baz
truck,something3,buck
```

*namespaceParseSpec 示例*

```json
"namespaceParseSpec": {
  "format": "csv",
  "columns": ["value","somethingElse","key"],
  "keyColumn": "key",
  "valueColumn": "value"
}
```

#### tsv lookupParseSpec {#tsv-lookupparsespec}
|属性|描述|是否必需|默认值|
|---------|-----------|--------|-------|
|`columns`|tsv 文件中的列列表|是|`null`|
|`keyColumn`|包含键的列名|否|第一列|
|`valueColumn`|包含值的列名|否|第二列|
|`delimiter`|文件中的分隔符|否|制表符（`\t`）|
|`listDelimiter`|文件中的列表分隔符|否| （`\u0001`）|
|`hasHeaderRow`|标志位，表示可以从输入文件的标题行中提取列信息|否|false|
|`skipHeaderRows`|要跳过的标题行数|否|0|

如果同时设置了 `skipHeaderRows` 和 `hasHeaderRow`，会先应用 `skipHeaderRows`。例如，如果将
`skipHeaderRows` 设置为 2、`hasHeaderRow` 设置为 true，Druid 会跳过前两行，然后从第三行
提取列信息。

*输入示例*

```
bar|something,1|foo
bat|something,2|baz
truck|something,3|buck
```

*namespaceParseSpec 示例*

```json
"namespaceParseSpec": {
  "format": "tsv",
  "columns": ["value","somethingElse","key"],
  "keyColumn": "key",
  "valueColumn": "value",
  "delimiter": "|"
}
```

#### customJson lookupParseSpec {#customjson-lookupparsespec}

|属性|描述|是否必需|默认值|
|---------|-----------|--------|-------|
|`keyFieldName`|键的字段名|是|null|
|`valueFieldName`|值的字段名|是|null|

*输入示例*

```json
{"key": "foo", "value": "bar", "somethingElse" : "something"}
{"key": "baz", "value": "bat", "somethingElse" : "something"}
{"key": "buck", "somethingElse": "something", "value": "truck"}
```

*namespaceParseSpec 示例*

```json
"namespaceParseSpec": {
  "format": "customJson",
  "keyFieldName": "key",
  "valueFieldName": "value"
}
```

使用 customJson 解析时，如果某一行的值字段缺失或为 null，该行会被跳过，
不会包含在 lookup 中。

#### simpleJson lookupParseSpec {#simplejson-lookupparsespec}
`simpleJson` lookupParseSpec 不接受任何参数。它就是一个按行分隔的 JSON 文件，其中字段名为键，字段的值为值。

*输入示例*

```json
{"foo": "bar"}
{"baz": "bat"}
{"buck": "truck"}
```

*namespaceParseSpec 示例*

```json
"namespaceParseSpec":{
  "format": "simpleJson"
}
```

### JDBC lookup {#jdbc-lookup}

JDBC lookup 会轮询数据库来填充其本地缓存。如果设置了 `tsColumn`，它必须能够接受格式为 `'2015-01-01 00:00:00'` 的比较。例如，对于该表，`SELECT * FROM some_lookup_table WHERE timestamp_column >  '2015-01-01 00:00:00'` 必须是有效的 SQL。如果设置了 `tsColumn`，缓存服务会尝试只轮询上次同步*之后*写入的值。如果没有设置 `tsColumn`，则每次都会拉取整张表。

|属性|描述|是否必需|默认值|
|---------|-----------|--------|-------|
|`connectorConfig`|要使用的连接器配置。可以设置 `connectURI`、`user` 和 `password`。可以有选择地允许 `connectURI` 中的 JDBC 属性。详情请参阅 [JDBC 连接安全配置](../configuration/index.md#jdbc-connections-to-external-databases)。|是||
|`table`|包含键值对的表|是||
|`keyColumn`|`table` 中包含键的列|是||
|`valueColumn`|`table` 中包含值的列|是||
|`filter`|选择 lookup 时使用的过滤器，用于在填充 lookup 时生成 where 子句|否|无过滤器|
|`tsColumn`| `table` 中记录键更新时间的列|否|不使用|
|`pollPeriod`|轮询数据库的频率|否|0（仅一次）|
|`jitterSeconds`| 作为延迟添加的最大抖动时间（秒）（实际值为 0 到 `jitterSeconds` 之间的随机数），用于更均匀地分散数据库负载|否|0|
|`loadTimeoutSeconds`| 查询并填充 lookup 值可用的最长时间（秒）。这在更新 lookup 时很有用：更新 lookup 时，最多等待 `loadTimeoutSeconds` 让新 lookup 就绪，在新 lookup 成功加载之前继续使用旧 lookup 提供服务。 |否|0|
|`maxHeapPercentage`|lookup 最多可占用的堆大小百分比。如果 lookup 增长超过该大小，相应服务的日志中会记录警告信息。|否|JVM 堆大小的 10%|

```json
{
  "type":"jdbc",
  "connectorConfig":{
    "connectURI":"jdbc:mysql://localhost:3306/druid",
    "user":"druid",
    "password":"diurd"
  },
  "table":"some_lookup_table",
  "keyColumn":"the_old_dim_value",
  "valueColumn":"the_new_dim_value",
  "tsColumn":"timestamp_column",
  "pollPeriod":600000,
  "jitterSeconds": 120,
  "maxHeapPercentage": 10
}
```

:::info
 如果使用 JDBC，需要将数据库的客户端 JAR 文件添加到扩展目录中。
 对于 Postgres，连接器 JAR 已经包含在内。
 关于获取 [MySQL](../development/extensions-core/mysql.md#install-mysql-connectorj) 或 [MariaDB](../development/extensions-core/mysql.md#install-mariadb-connectorj) 连接器库的说明，请参阅 MySQL 扩展文档。
 连接器 JAR 应位于 Druid 主类加载器的 classpath 中。
 要将连接器 JAR 添加到 classpath，可以将下载的文件复制到发行版根目录下的 `lib/` 中，也可以在 `lib` 目录中创建指向该连接器的符号链接。
:::

## 内省 {#introspection}

全局缓存 lookup 在 `/keys` 和 `/values` 处提供内省端点，分别以 JSON 对象的形式返回 lookup 中完整的键集合和值集合。内省 `/` 会以 JSON 对象的形式返回整个映射。内省 `/version` 会返回内部版本号，表示 lookup 缓存最后一次更新的时间。示例请参阅[内省 lookup](./lookups.md#Introspect a Lookup)。
