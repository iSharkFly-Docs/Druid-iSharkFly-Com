---
title: "Prometheus Emitter"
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

# Prometheus Emitter

要使用此 Apache Druid 扩展，请在扩展加载列表中[包含](../../configuration/extensions.md#loading-extensions) `prometheus-emitter`。

## 简介 {#introduction}

此扩展暴露 [Druid 指标](https://druid.apache.org/docs/latest/operations/metrics.html)，以供 Prometheus 服务器（https://prometheus.io/）采集。

通过设置 `druid.emitter=prometheus` [配置](https://druid.apache.org/docs/latest/configuration/index.html#enabling-metrics)，或在 composing emitter 列表中包含 `prometheus`，即可启用此 emitter。

## 配置 {#configuration}

Prometheus emitter 的所有配置参数都位于 `druid.emitter.prometheus` 下。

| 属性 | 描述 | 是否必需 | 默认值 |
|-----------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-----------|--------------------------------------|
| `druid.emitter.prometheus.strategy`           | 暴露 Prometheus 指标的策略。<br/>应为 `exporter` 和 `pushgateway` 之一。默认策略 `exporter` 会暴露指标以供抓取。Peon 任务（短生命周期作业）应使用 `pushgateway` 策略。 | 是       | exporter                             |
| `druid.emitter.prometheus.port`               | 暴露 Prometheus HTTPServer 的端口。使用 `exporter` 策略时必需。                                                                                                                                          | 否        | 无                                 |
| `druid.emitter.prometheus.namespace`          | 可选的指标命名空间。必须匹配正则表达式 `[a-zA-Z_:][a-zA-Z0-9_:]*`                                                                                                                                                             | 否        | druid                                |
| `druid.emitter.prometheus.dimensionMapPath`   | 定义每个 Druid 指标的 Prometheus 指标类型、所需维度、conversionFactor、直方图分桶及帮助文本的 JSON 文件。                                                                                                             | 否        | 提供默认映射。见下文。 |
| `druid.emitter.prometheus.addHostAsLabel`     | 是否将主机名作为 Prometheus 标签包含的标志。                                                                                                                                                                                    | 否        | false                                |
| `druid.emitter.prometheus.addServiceAsLabel`  | 是否将 Druid 服务名称（例如 `druid/broker`、`druid/coordinator` 等）作为 Prometheus 标签包含的标志。                                                                                                                         | 否        | false                                |
| `druid.emitter.prometheus.pushGatewayAddress` | Pushgateway 地址。使用 `pushgateway` 策略时必需。                                                                                                                                                                         | 否        | 无                                 |
| `druid.emitter.prometheus.flushPeriod`        | 使用 `pushgateway` 策略时，指标每隔 `flushPeriod` 秒发送一次。<br/>使用 `exporter` 策略时，此项用于配置指标的 TTL：如果指标值在 `flushPeriod` 秒内未更新，则将停止发送。请注意，TTL 适用于每个指标的每种唯一标签组合。建议将其设置为至少 3 * `scrape_interval`。 | 使用 `pushgateway` 策略时必需，否则可选。 | `pushgateway` 策略默认为 15 秒。<br/>`exporter` 策略无默认值。 |
| `druid.emitter.prometheus.extraLabels`        | 为所有指标添加额外标签的 JSON 键值对。键（标签名称）必须匹配正则表达式 `[a-zA-Z_:][a-zA-Z0-9_:]*`。示例：`{"cluster_name": "druid_cluster1", "env": "staging"}`。                                        | 否        | 无                                 |
| `druid.emitter.prometheus.deletePushGatewayMetricsOnShutdown` | 是否在任务关闭时从 Pushgateway 删除指标的标志。仅在使用 `pushgateway` 策略时生效。此功能可删除批处理任务遗留的过期指标。否则，由于 [没有生存时间机制](https://github.com/prometheus/pushgateway/issues/117)，Pushgateway 会无限期保存这些过期指标，占用本已被 Prometheus 抓取过的数据所占用的内存。 | 否 | false |
| `druid.emitter.prometheus.waitForShutdownDelay` | 关闭时等待 peon 任务从 Pushgateway 删除指标的时间（毫秒，例如 60_000）。仅在使用 `pushgateway` 策略且 `deletePushGatewayMetricsOnShutdown` 设置为 true 时适用。如果配置的延迟超过 [Peon 的 `druid.indexer.task.gracefulShutdownTimeout`](https://druid.apache.org/docs/latest/configuration/#additional-peon-configuration) 值，则无法保证 peon 任务能从网关删除指标。为获得最佳效果，建议将此值设置为 Pushgateway 配置的 Prometheus `scrape_interval` 的 1.2 倍，以确保 Druid 在清理前已抓取指标。 | 否 | 无 |

### 同一主机上共存的 Druid 进程的端口 {#ports-for-colocated-druid-processes}

在某些情况下，Druid 进程可能部署在同一主机上。例如，Broker 和 Router 可能共享同一台服务器。其他共存的进程包括 Historical 和 Middle Manager，或 Coordinator 和 Overlord。当进程共存时，请为每台主机上的每个进程分别指定 `druid.emitter.prometheus.port`。例如，即使 Broker 和 Router 共享同一主机，Broker 的运行时属性和 Router 的运行时属性也都需要列出 `druid.emitter.prometheus.port`，并且两者的端口值必须不同。

### Peon 任务的覆盖属性 {#override-properties-for-peon-tasks}

Peon 任务由 middle manager 动态创建，其主机和端口地址是动态的。由于 `exporter` 策略只允许 Prometheus 从固定地址读取，因此无法用于 peon 任务。
因此，需要将这些任务配置为使用 `pushgateway` 策略，将 Druid 的指标推送到 Prometheus gateway。

如果此 emitter 全局配置为使用 `exporter` 策略，则需要在 middle manager 中覆盖上述部分配置，以便衍生的 peon 任务仍可使用 `pushgateway` 策略。

```
#
# Override global prometheus emitter configuration for peon tasks to use `pushgateway` strategy.
# Other configurations can also be overridden by adding `druid.indexer.fork.property.` prefix to above configuration properties.
# 
druid.indexer.fork.property.druid.emitter.prometheus.strategy=pushgateway
druid.indexer.fork.property.druid.emitter.prometheus.pushGatewayAddress=http://<push-gateway-address>
```

### 指标名称 {#metric-names}

所有指标名称和标签都会被重新格式化，以符合 Prometheus 标准。
- 对于名称：所有非字母数字、下划线或冒号的字符（匹配 `[^a-zA-Z_:][^a-zA-Z0-9_:]*`）都会被替换为 `_`
- 对于标签：所有非字母数字或下划线的字符（匹配 `[^a-zA-Z0-9_][^a-zA-Z0-9_]*`）都会被替换为 `_`

### 指标映射 {#metric-mapping}

每个要由 Prometheus 采集的指标都必须指定类型，类型为 `[timer, counter, guage]` 之一。Prometheus emitter 要求此映射以 JSON 文件的形式提供。此外，该映射还指定了每个指标应包含哪些维度。Prometheus 要求直方图计时器使用秒作为基本单位。不以秒为基本单位的计时器可以使用 `conversionFactor` 来设置基本时间单位。直方图计时器还支持通过 `histogramBuckets` 参数自定义分桶配置。如果未提供自定义分桶，则使用以下默认分桶：`[0.1, 0.25, 0.5, 0.75, 1.0, 2.5, 5.0, 7.5, 10.0, 30.0, 60.0, 120.0, 300.0]`。如果用户没有指定自己的 JSON 文件，则会使用默认映射。所有指标都应该有映射。没有映射的指标将不会被跟踪。

Prometheus 指标路径使用以下格式组织：

```json
<druid metric name> : { 
  "dimensions" : <dimension list>, 
  "type" : <timer|counter|gauge>, 
  "conversionFactor": <conversionFactor>, 
  "histogramBuckets": <array of bucket values for timer metric>,
  "help" : <help text>
}
```

例如：
```json
"query/time" : { 
  "dimensions" : ["dataSource", "type"],
  "type" : "timer",
  "conversionFactor": 1000.0,
  "histogramBuckets": [0.1, 0.25, 0.5, 0.75, 1.0, 2.5, 5.0, 7.5, 10.0, 30.0, 60.0, 120.0, 300.0],
  "help": "Seconds taken to complete a query."
}
```

对于由多个服务发出且维度不同的指标，指标名称会以服务名称作为前缀。例如：

```json
"druid/coordinator-segment/count" : { "dimensions" : ["dataSource"], "type" : "gauge" },
"druid/historical-segment/count" : { "dimensions" : ["dataSource", "tier", "priority"], "type" : "gauge" }
```

对于大多数使用场景，默认映射已经足够。
