---
title: "日志"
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

# 日志

Apache Druid 服务会输出日志，用于帮助你排查问题。
这些服务还会定期输出关于其运行状态的[指标](../configuration/index.md#metrics-monitors)。
如需禁用指标信息日志，请设置以下运行时属性：`-Ddruid.emitter.logging.logLevel=debug`。

Druid 使用 [log4j2](http://logging.apache.org/log4j/2.x/) 进行日志记录。
默认的配置文件 log4j2.xml 随 Druid 一同提供，路径为：`conf/druid/{config}/_common/log4j2.xml`。

默认情况下，Druid 使用 `RollingRandomAccessFile` 每天滚动日志，并保留最多 7 天的日志文件。
如果这不适合你的场景，请相应修改 `log4j2.xml`。

以下示例 log4j2.xml 基于 micro quickstart：

```
<?xml version="1.0" encoding="UTF-8" ?>
<Configuration status="WARN">
  <Properties>
    <!-- to change log directory, set DRUID_LOG_DIR environment variable to your directory before launching Druid -->
    <Property name="druid.log.path" value="log" />
  </Properties>

  <Appenders>
    <Console name="Console" target="SYSTEM_OUT">
      <PatternLayout pattern="%d{ISO8601} %p [%t] %c -%notEmpty{ [%markerSimpleName]} %m%n"/>
    </Console>

    <!-- Rolling Files-->
    <RollingRandomAccessFile name="FileAppender"
                             fileName="${sys:druid.log.path}/${sys:druid.node.type}.log"
                             filePattern="${sys:druid.log.path}/${sys:druid.node.type}.%d{yyyyMMdd}.log">
      <PatternLayout pattern="%d{ISO8601} %p [%t] %c -%notEmpty{ [%markerSimpleName]} %m%n"/>
      <Policies>
        <TimeBasedTriggeringPolicy interval="1" modulate="true"/>
      </Policies>
      <DefaultRolloverStrategy>
        <Delete basePath="${sys:druid.log.path}/" maxDepth="1">
          <IfFileName glob="*.log" />
          <IfLastModified age="7d" />
        </Delete>
      </DefaultRolloverStrategy>
    </RollingRandomAccessFile>

  </Appenders>

  <Loggers>
    <Root level="info">
      <AppenderRef ref="FileAppender"/>
    </Root>

    <!-- Set level="debug" to see stack traces for query errors -->
    <Logger name="org.apache.druid.server.QueryResource" level="info" additivity="false">
      <AppenderRef ref="FileAppender"/>
    </Logger>
    <Logger name="org.apache.druid.server.QueryLifecycle" level="info" additivity="false">
      <AppenderRef ref="FileAppender"/>
    </Logger>

    <!-- Set level="debug" or "trace" to see more Coordinator details (segment balancing, load/drop rules, etc) -->
    <Logger name="org.apache.druid.server.coordinator" level="info" additivity="false">
      <AppenderRef ref="FileAppender"/>
    </Logger>

    <!-- Set level="debug" to see low-level details about segments and ingestion -->
    <Logger name="org.apache.druid.segment" level="info" additivity="false">
      <AppenderRef ref="FileAppender"/>
    </Logger>

    <!-- Set level="debug" to see more information about extension initialization -->
    <Logger name="org.apache.druid.initialization" level="info" additivity="false">
      <AppenderRef ref="FileAppender"/>
    </Logger>

    <!-- Quieter logging at startup -->
    <Logger name="com.sun.jersey.guice" level="warn" additivity="false">
      <AppenderRef ref="FileAppender"/>
    </Logger>
  </Loggers>
</Configuration>
```

Peon 始终将日志输出到标准输出。Middle Manager 会将任务日志从标准输出重定向到[长期存储](index.md#log-long-term-storage)。

:::info

 Druid 所有服务（包括任务 Peon 进程）共享同一个 log4j 配置文件。
 但是，你必须在 Peon 进程的 logger 中定义一个 console appender。
 如果没有定义 console appender，Druid 会创建并配置一个新的 console appender，
 它会保留 `info` 或 `warn` 等日志级别，但不会保留其他 appender 的配置，包括非 console 类型的 appender。
:::

## 日志目录 {#log-directory}
随 Druid 和 ZooKeeper 提供的 log4j2.xml 配置会将日志写入发行版根目录下的 `log` 目录。

如需更改日志目录，请在启动 Druid 之前将环境变量 `DRUID_LOG_DIR` 设置为目标目录。

## 一体化启动命令 {#all-in-one-start-commands}

如果你使用某个一体化启动命令，例如 `bin/start-micro-quickstart`，则每个服务的默认配置会生成两类日志文件。
Log4j2 会写入主日志文件，并定期对其进行滚动。
例如 `log/historical.log`。

次要日志文件包含组件直接写入标准输出或标准错误、未经过 log4j2 的内容。
例如 `log/historical.stdout.log`。
该文件主要包含 Java 运行时本身输出的消息。
此文件不会滚动，但由于消息量很少，通常文件较小。
如有必要，可以使用 Linux 命令 `truncate --size 0 log/historical.stdout.log` 将其清空。
