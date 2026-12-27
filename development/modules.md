---
title: "创建扩展"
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

# 创建扩展

Druid 使用模块系统，允许在运行时添加扩展。

## 编写你自己的扩展 {#writing-your-own-extensions}

Druid 的扩展利用 Guice 在运行时添加功能。Guice 基本上是一个依赖注入框架，而我们用它来持有 Druid 进程预期的对象图。扩展可以通过添加 Guice 绑定，对对象图做任何它们想要或需要的修改。虽然扩展确实能让你以任意方式修改几乎所有内容，但通常我们期望人们扩展以下列出的某一类内容。这意味着，对于本页列出的接口所做的更改，我们会遵循[版本策略](./versioning.md)；而其他接口都被视为“内部”接口，即使在补丁版本之间也可能以不兼容的方式进行更改。

1. 通过扩展 `org.apache.druid.segment.loading.DataSegment*` 和 `org.apache.druid.tasklogs.TaskLog*` 类，添加新的深度存储实现。
1. 通过扩展 `org.apache.druid.data.input.InputSource`，添加新的输入源。
1. 通过扩展 `org.apache.druid.data.input.InputEntity`，添加新的输入实体。
1. 如有必要，通过扩展 `org.apache.druid.data.input.InputSourceReader`，添加新的输入源读取器。大多数情况下可以使用 `org.apache.druid.data.input.impl.InputEntityIteratingReader`。
1. 通过扩展 `org.apache.druid.data.input.InputFormat`，添加新的输入格式。
1. 对于文本格式，通过扩展 `org.apache.druid.data.input.TextReader`；对于二进制格式，通过扩展 `org.apache.druid.data.input.IntermediateRowParsingReader`，添加新的输入实体读取器。
1. 通过扩展 `org.apache.druid.query.aggregation.AggregatorFactory`、`org.apache.druid.query.aggregation.Aggregator` 和 `org.apache.druid.query.aggregation.BufferAggregator`，添加聚合器。
1. 通过扩展 `org.apache.druid.query.aggregation.PostAggregator`，添加后聚合器。
1. 通过扩展 `org.apache.druid.query.extraction.ExtractionFn`，添加提取函数。
1. 通过扩展 `org.apache.druid.segment.serde.ComplexMetricSerde`，添加复杂指标。
1. 通过扩展 `org.apache.druid.query.QueryRunnerFactory`、`org.apache.druid.query.QueryToolChest` 和 `org.apache.druid.query.Query`，添加新的查询类型。
1. 通过调用 `Jerseys.addResource(binder, clazz)`，添加新的 Jersey 资源。
1. 通过扩展 `org.apache.druid.server.initialization.jetty.ServletFilterHolder`，添加新的 Jetty 过滤器。
1. 通过扩展 `org.apache.druid.metadata.PasswordProvider`，添加新的密钥提供者。
1. 通过扩展 `org.apache.druid.metadata.DynamicConfigProvider`，添加新的动态配置提供者。
1. 通过实现 `druid-processing` 包中的 `org.apache.druid.segment.transform.Transform` 接口，添加新的摄取转换。
1. 将你的扩展与其他所有 Druid 扩展一起打包。

扩展通过实现 `org.apache.druid.initialization.DruidModule` 添加到系统中。

### 创建 Druid 模块 {#creating-a-druid-module}

DruidModule 类有两个方法：

1. `configure(Binder)` 方法
2. `getJacksonModules()` 方法

`configure(Binder)` 方法与普通 Guice 模块的同名方法相同。

`getJacksonModules()` 方法提供一组 Jackson 模块，用于帮助初始化 Druid 使用的 Jackson ObjectMapper 实例。通过它，你可以向 Druid 添加由 Jackson 实例化的扩展（例如 AggregatorFactory 和 InputSource 对象）。

### 注册你的 Druid 模块 {#registering-your-druid-module}

创建好 DruidModule 后，你需要在 JAR 包的 `META-INF/services` 目录中打包一个额外的文件。对于 Maven 项目来说，最简单的方式是在 `src/main/resources` 目录中创建文件。Druid 代码中的 `cassandra-storage`、`hdfs-storage` 和 `s3-extensions` 模块都有相关示例。

JAR 包中应包含的文件是：

`META-INF/services/org.apache.druid.initialization.DruidModule`

该文件应为文本文件，内容为以换行符分隔的、实现 DruidModule 的完整包名类名列表，例如：

```txt
org.apache.druid.storage.cassandra.CassandraDruidModule
```

如果你的 JAR 包中包含此文件，那么当它被添加到类路径或作为扩展加载时，Druid 会发现该文件并实例化该模块。你的模块应具有默认构造函数；但如果你需要访问运行时配置属性，可以在某个方法上添加 @Inject 注解，以便由 Guice 将 Properties 对象注入其中。

### 添加新的深度存储实现 {#adding-a-new-deep-storage-implementation}

可以参考 `druid-azure-extensions`、`druid-google-extensions`、`druid-cassandra-storage`、`druid-hdfs-storage` 和 `druid-s3-extensions` 模块，了解具体做法。

该扩展的基本思路是，你需要为你的 [`DataSegmentPusher`](https://github.com/apache/druid/blob/master/processing/src/main/java/org/apache/druid/segment/loading/DataSegmentPusher.java) 和 [`URIDataPuller`](https://github.com/apache/druid/blob/master/processing/src/main/java/org/apache/druid/segment/loading/URIDataPuller.java) 对象添加绑定。添加方式大致如下（摘自 HdfsStorageDruidModule）：

```java
Binders.dataSegmentPullerBinder(binder)
       .addBinding("hdfs")
       .to(HdfsDataSegmentPuller.class).in(LazySingleton.class);

Binders.dataSegmentPusherBinder(binder)
       .addBinding("hdfs")
       .to(HdfsDataSegmentPusher.class).in(LazySingleton.class);
```

`Binders.dataSegment*Binder()` 是 druid-core JAR 提供的一个调用，它会设置一个 Guice [multibind](https://github.com/google/guice/wiki/Multibindings) “MapBinder”。如果你对此不理解，也不必担心；就把它当作一段固定写法即可。

Puller 绑定器调用 `addBinding("hdfs")` 会为类型为 "hdfs" 的 loadSpec 对象创建一个新的处理器。对于 Pusher 绑定器，它会创建一个新的类型值，你可以将其指定给 `druid.storage.type` 参数。

`to(...).in(...);` 是常规的 Guice 用法。

除了 `DataSegmentPusher` 和 `URIDataPuller` 之外，你还可以绑定以下接口：

* [`DataSegmentKiller`](https://github.com/apache/druid/blob/master/processing/src/main/java/org/apache/druid/segment/loading/DataSegmentKiller.java)：删除段，用于 Kill 任务中删除未使用的段，即对已被更新版本取代或已从集群中删除的段进行垃圾回收。
* [`DataSegmentMover`](https://github.com/apache/druid/blob/master/processing/src/main/java/org/apache/druid/segment/loading/DataSegmentMover.java)：允许将段从一个位置迁移到另一个位置。目前仅用于 MoveTask，将未使用的段移动到不同的 S3 存储桶或前缀下，通常是为了降低未使用数据的存储成本（例如移动到 Glacier 或更便宜的存储）。
* [`DataSegmentArchiver`](https://github.com/apache/druid/blob/master/processing/src/main/java/org/apache/druid/segment/loading/DataSegmentArchiver.java)：只是 Mover 的一层封装，但带有预先配置好的目标存储桶/路径，因此无需在 ArchiveTask 运行时指定。

### 验证你的深度存储实现 {#validating-your-deep-storage-implementation}

**警告！** 这不是一个正式的流程，而只是一组用于验证新深度存储实现能否推送、拉取和删除段的提示。

建议使用批量摄取任务来验证你的实现。
段会在约 1 分钟后自动滚动到 Historical 节点。
通过这种方式，你可以同时验证段的推送（在实时进程中）和拉取（在 Historical 进程中）。

#### DataSegmentPusher {#datasegmentpusher}

无论你的数据存储位于何处（云存储服务、分布式文件系统等），摄取任务结束后，你应该能看到一个新文件：`index.zip`（对于 HDFS 数据存储，为 `partitionNum_index.zip`）。

#### URIDataPuller {#uridatapuller}

摄取任务结束约 1 分钟后，你应该能看到 Historical 进程正在尝试加载新段。

#### DataSegmentKiller {#datasegmentkiller}

测试段删除最简单的方法是将某个段标记为未使用，然后在 [Web 控制台](../operations/web-console.md)中启动一个删除任务。

要将段标记为未使用，你需要连接到元数据存储，并将段表中相应行的 `used` 列更新为 `false`。

要启动段删除任务，请访问 Web 控制台，然后为相应的数据源选择 `issue kill task`。

删除任务结束后，数据存储中的 `index.zip`（对于 HDFS 数据存储，为 `partitionNum_index.zip`）文件应已被删除。

### 添加对新输入源的支持 {#adding-support-for-a-new-input-source}

添加对新输入源的支持需要实现三个接口，即 `InputSource`、`InputEntity` 和 `InputSourceReader`。
`InputSource` 用于定义输入数据的存储位置。`InputEntity` 用于定义在[原生并行摄取](../ingestion/native-batch.md)中如何并行读取数据。
`InputSourceReader` 定义如何读取新的输入源，大多数情况下你可以直接使用提供的 `InputEntityIteratingReader`。

`druid-s3-extensions` 模块中的 `S3InputSource` 和 `S3Entity` 提供了一个示例。

添加 InputSource 几乎完全通过 Jackson 模块完成，而不是通过 Guice。具体来说，注意以下实现：

```java
@Override
public List<? extends Module> getJacksonModules()
{
  return ImmutableList.of(
      new SimpleModule().registerSubtypes(new NamedType(S3InputSource.class, "s3"))
  );
}
```

这会将 InputSource 注册到 Jackson 的多态序列化/反序列化层。更具体地说，有了它，如果你在 IO 配置中指定 `"inputSource": { "type": "s3", ... }`，系统就会为你的 `InputSource` 实现加载此 InputSource。

需要注意的是，在 Druid 内部，我们已经让 Jackson 反序列化对象上的 `@JacksonInject` 注解实际使用基础 Guice 注入器来解析要注入的对象。因此，如果你的 InputSource 需要访问某个对象，可以在 setter 上添加 `@JacksonInject` 注解，该对象会在实例化时被设置。

### 添加对新数据格式的支持 {#adding-support-for-a-new-data-format}

添加对新数据格式的支持需要实现两个接口，即 `InputFormat` 和 `InputEntityReader`。
`InputFormat` 用于定义数据的格式。`InputEntityReader` 用于定义如何解析数据并将其转换为 Druid 的 `InputRow`。

`druid-orc-extensions` 模块中的 `OrcInputFormat` 和 `OrcReader` 提供了一个示例。

添加 InputFormat 与添加 InputSource 非常相似。它们完全通过 Jackson 工作，因此只需将其添加到 DruidModule 返回的 Jackson 模块中即可。

### 添加聚合器 {#adding-aggregators}

添加 AggregatorFactory 对象与添加 InputSource 对象非常相似。它们完全通过 Jackson 工作，因此只需将其添加到 DruidModule 返回的 Jackson 模块中即可。

### 添加复杂指标 {#adding-complex-metrics}

在当前版本中，添加 ComplexMetrics 的方式有些繁琐。获取复杂指标的方法是通过 `ComplexMetrics.registerSerde()` 方法进行注册。这里没有特殊的 Guice 用法，只需在 `configure(Binder)` 方法中注册序列化/反序列化即可。

### 添加新的查询类型 {#adding-new-query-types}

添加新的查询类型需要实现三个接口：

1. `org.apache.druid.query.Query`
1. `org.apache.druid.query.QueryToolChest`
1. `org.apache.druid.query.QueryRunnerFactory`

注册这些接口的策略与深度存储机制基本相同。你可以这样做：

```java
DruidBinders.queryToolChestBinder(binder)
            .addBinding(SegmentMetadataQuery.class)
            .to(SegmentMetadataQueryQueryToolChest.class);

DruidBinders.queryRunnerFactoryBinder(binder)
            .addBinding(SegmentMetadataQuery.class)
            .to(SegmentMetadataQueryRunnerFactory.class);
```

第一条语句将 SegmentMetadataQueryQueryToolChest 绑定到 SegmentMetadataQuery 的使用场景中。第二条语句对 QueryRunnerFactory 做同样的事情。

### 添加新的 Jersey 资源 {#adding-new-jersey-resources}

要在模块中添加新的 Jersey 资源，需要调用以下代码在模块中绑定该资源：

```java
Jerseys.addResource(binder, NewResource.class);
```

### 添加新的 Password Provider 实现 {#adding-a-new-password-provider-implementation}

你需要实现 `org.apache.druid.metadata.PasswordProvider` 接口。Druid 每使用一次 PasswordProvider，都会创建一个新的实现实例，
因此请确保在对象实例化时提供获取每个密码所需的全部信息。
在你实现的 `org.apache.druid.initialization.DruidModule` 中，`getJacksonModules` 应类似于以下写法：

```java
    return ImmutableList.of(
        new SimpleModule("SomePasswordProviderModule")
            .registerSubtypes(
                new NamedType(SomePasswordProvider.class, "some")
            )
    );
```

其中 `SomePasswordProvider` 是 `PasswordProvider` 接口的实现。例如，你可以参考 `org.apache.druid.metadata.EnvironmentVariablePasswordProvider`。

### 添加新的 DynamicConfigProvider 实现 {#adding-a-new-dynamicconfigprovider-implementation}

你需要实现 `org.apache.druid.metadata.DynamicConfigProvider` 接口。Druid 每使用一次 DynamicConfigProvider，都会创建一个新的实现实例，
因此请确保在对象实例化时提供获取全部信息所需的所有内容。
在你实现的 `org.apache.druid.initialization.DruidModule` 中，`getJacksonModules` 应类似于以下写法：

```java
    return ImmutableList.of(
        new SimpleModule("SomeDynamicConfigProviderModule")
            .registerSubtypes(
                new NamedType(SomeDynamicConfigProvider.class, "some")
            )
    );
```

其中 `SomeDynamicConfigProvider` 是 `DynamicConfigProvider` 接口的实现。例如，你可以参考 `org.apache.druid.metadata.MapStringDynamicConfigProvider`。

### 添加转换扩展 {#adding-a-transform-extension}

要创建转换扩展，请实现 `org.apache.druid.segment.transform.Transform` 接口。你需要安装 `druid-processing` 包，才能导入 `org.apache.druid.segment.transform`。

```java
import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;
import org.apache.druid.segment.transform.RowFunction;
import org.apache.druid.segment.transform.Transform;

public class MyTransform implements Transform {
    private final String name;

    @JsonCreator
    public MyTransform(
        @JsonProperty("name") final String name
    ) {
        this.name = name;
    }

    @JsonProperty
    @Override
    public String getName() {
        return name;
    }

    @Override
    public RowFunction getRowFunction() {
        return new MyRowFunction();
    }

    static class MyRowFunction implements RowFunction {
        @Override
        public Object eval(Row row) {
            return "transformed-value";
        }
    }
}
```

然后将你的转换注册为 Jackson 模块。

```java
import com.fasterxml.jackson.databind.Module;
import com.fasterxml.jackson.databind.jsontype.NamedModule;
import com.fasterxml.jackson.databind.module.SimpleModule;
import com.google.inject.Binder;
import com.google.common.collect.ImmutableList;
import org.apache.druid.initialization.DruidModule;

public class MyTransformModule implements DruidModule {
    @Override
    public List<? extends Module> getJacksonModules() {
        return return ImmutableList.of(
            new SimpleModule("MyTransformModule").registerSubtypes(
                new NamedType(MyTransform.class, "my-transform")
            )
        ):
    }

    @Override
    public void configure(Binder binder) {
    }
}
```

### 添加自定义可插拔的 Coordinator 职责 {#adding-your-own-custom-pluggable-coordinator-duty}

Coordinator 会定期运行称为 `CoordinatorDuty` 的任务，其中包括加载新段、段均衡等。
Druid 用户可以添加自定义的可插拔 Coordinator 职责，这些职责不属于 Druid 核心功能，无需修改任何 Druid 核心类。
用户可以通过编写自己的 Coordinator 职责来实现此目的，该职责需实现 `CoordinatorCustomDuty` 接口，并设置 `JsonTypeName`。
接下来，用户需要在其模块的 `DruidModule#getJacksonModules()` 中，将自定义 Coordinator 注册为子类型。
完成这些步骤后，用户即可使用以下属性加载自定义 Coordinator 职责：

```properties
druid.coordinator.dutyGroups=[<GROUP_NAME_1>, <GROUP_NAME_2>, ...]
druid.coordinator.<GROUP_NAME_1>.duties=[<DUTY_NAME_MATCHING_JSON_TYPE_NAME_1>, <DUTY_NAME_MATCHING_JSON_TYPE_NAME_2>, ...]
druid.coordinator.<GROUP_NAME_1>.period=<GROUP_NAME_1_RUN_PERIOD>

druid.coordinator.<GROUP_NAME_1>.duty.<DUTY_NAME_MATCHING_JSON_TYPE_NAME_1>.<SOME_CONFIG_1_KEY>=<SOME_CONFIG_1_VALUE>
druid.coordinator.<GROUP_NAME_1>.duty.<DUTY_NAME_MATCHING_JSON_TYPE_NAME_1>.<SOME_CONFIG_2_KEY>=<SOME_CONFIG_2_VALUE>
```

在可插拔 Coordinator 职责的新系统中，与 Coordinator 目前的做法类似，职责可以按组进行归类。
职责会根据 `druid.coordinator.dutyGroups` 列表中的元素被分到多个组中。
同一组中的所有职责都具有由 `druid.coordinator.<GROUP_NAME>.period` 配置的相同运行周期。
目前，每个组由一个线程按顺序运行其职责。

例如，可以参考 `KillSupervisorsCustomDuty` 这一自定义 Coordinator 职责实现，以及 `KillSupervisorsCustomDutyTest`，其中给出了可用于配置 `KillSupervisorsCustomDuty` 的示例属性。

### 为扩展通过 HTTP 代理路由数据 {#routing-data-through-a-http-proxy-for-your-extension}

你可以为扩展的 `HttpClient` 添加通过 HTTP 代理连接的功能。

要为扩展的 HTTP 客户端支持代理连接：

1. 将 `HttpClientProxyConfig` 作为 `@JsonProperty` 添加到扩展的 HTTP 配置类中。
2. 在扩展的模块类中，将 `HttpProxyConfig` 配置添加到 `HttpClientConfig` 中。
例如，其中 `config` 是第 1 步中扩展的 HTTP 配置，`getReadTimeout()` 返回 `java.time.Duration`：

```java
final HttpClientConfig.Builder builder = HttpClientConfig
    .builder()
    .withNumConnections(1)
    .withReadTimeout(config.getReadTimeout())
    .withHttpProxyConfig(config.getProxyConfig());
```

### 将你的扩展与所有其他 Druid 扩展一起打包 {#bundle-your-extension-with-all-the-other-druid-extensions}

执行 `mvn install` 时，Druid 扩展会被打包到 Druid 压缩包和 `extensions` 目录中，这两者都位于 `distribution/target/` 下。

如果希望你的扩展被包含进来，可以将扩展的 Maven 坐标添加为
[distribution/pom.xml](https://github.com/apache/druid/blob/master/distribution/pom.xml#L95) 中的一个参数。

在执行 `mvn install` 期间，Maven 会将你的扩展安装到本地 Maven 仓库中，然后调用 [pull-deps](../operations/pull-deps.md) 从该仓库拉取你的扩展。最终，你应该能在 `distribution/target/extensions` 目录下以及 Druid 压缩包中看到你的扩展。

### 管理依赖 {#managing-dependencies}

对于引入常用库的扩展来说，管理库冲突可能会很棘手。以下是建议以 `provided` 作用域声明的库的组 ID 列表，以避免与 Druid 所用版本发生冲突：

```txt
"org.apache.druid",
"com.metamx.druid",
"asm",
"org.ow2.asm",
"io.netty",
"com.google.guava",
"com.google.code.findbugs",
"com.google.protobuf",
"com.esotericsoftware.minlog",
"log4j",
"org.slf4j",
"commons-logging",
"org.eclipse.jetty",
"org.mortbay.jetty",
"com.sun.jersey",
"com.sun.jersey.contribs",
"common-beanutils",
"commons-codec",
"commons-lang",
"commons-cli",
"commons-io",
"javax.activation",
"org.apache.httpcomponents",
"org.apache.zookeeper",
"org.codehaus.jackson",
"com.fasterxml.jackson",
"com.fasterxml.jackson.core",
"com.fasterxml.jackson.dataformat",
"com.fasterxml.jackson.datatype",
"org.roaringbitmap",
"net.java.dev.jets3t"
```

更多信息请参阅 `org.apache.druid.cli.PullDependencies` 中的文档。
