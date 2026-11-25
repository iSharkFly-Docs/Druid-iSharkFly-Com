---
title: "Druid 查询执行故障排除"
sidebar_label: "故障排除"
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

# Druid 查询执行故障排除

本文介绍可能影响 Druid 查询执行的问题、如何识别这些问题，以及解决这些问题的策略。

## 内部通信超时导致查询失败 {#query-fails-due-to-internal-communication-timeout}

在 Druid 的查询处理过程中，Broker 将查询发送给数据服务器后，数据服务器处理查询并将中间结果推送回 Broker。
由于 Broker 对数据服务器的调用是同步的，在某些情况下，数据服务器中的 Jetty 服务器可能会超时：

1. 数据服务器在达到最大空闲时间之前没有向 Broker 推送任何结果。
2. 数据服务器已开始推送数据，但暂停时间超过了最大空闲时间，例如由于 [Broker 背压](../operations/basic-cluster-tuning.md#broker-backpressure)导致的暂停。

发生此类超时时，服务器会中断 Broker 与数据服务器之间的连接，导致查询失败并报出通道断开错误。例如：

```json
{
   "error": {
      "error": "Unknown exception",
      "errorMessage": "Query[6eee73a6-a95f-4bdc-821d-981e99e39242] url[https://localhost:8283/druid/v2/] failed with exception msg [Channel disconnected] (through reference chain: org.apache.druid.query.scan.ScanResultValue[\"segmentId\"])",
      "errorClass": "com.fasterxml.jackson.databind.JsonMappingException",
      "host": "localhost:8283"
   }
}
```

通道断开可能由多种原因引起。
要确认该错误是否由 Web 服务器超时引起，请在 Historical 日志中搜索该查询 ID。
上例中的查询 ID 为 `6eee73a6-a95f-4bdc-821d-981e99e39242`。
上述错误消息中的 `"host"` 字段指出了相关 Historical 的 IP 地址。
在 Historical 日志中，你会看到抛出了一个表明 `Idle timeout expired` 的异常：

```text
2021-09-14T19:52:27,685 ERROR [qtp475526834-85[scan_[test_large_table]_6eee73a6-a95f-4bdc-821d-981e99e39242]] org.apache.druid.server.QueryResource - Unable to send query response. (java.io.IOException: java.util.concurrent.TimeoutException: Idle timeout expired: 300000/300000 ms)
2021-09-14T19:52:27,685 ERROR [qtp475526834-85] org.apache.druid.server.QueryLifecycle - Exception while processing queryId [6eee73a6-a95f-4bdc-821d-981e99e39242] (java.io.IOException: java.util.concurrent.TimeoutException: Idle timeout expired: 300000/300000 ms)
2021-09-14T19:52:27,686 WARN [qtp475526834-85] org.eclipse.jetty.server.HttpChannel - handleException /druid/v2/ java.io.IOException: java.util.concurrent.TimeoutException: Idle timeout expired: 300000/300000 ms
```

要缓解由 Web 服务器超时导致的查询失败：
* 增大 Web 服务器的最大空闲时间。
在 `historical/runtime.properties` 文件的 `druid.server.http.maxIdleTime` 属性中设置最大空闲时间。
你必须重启 Druid 集群才能使该更改生效。
关于服务器配置的更多信息，请参阅[配置参考](../configuration/index.md)。
* 如果超时是因为数据服务器没有向 Broker 推送任何结果，请考虑优化数据服务器的性能。数据服务器显著变慢，可能是由于 [groupBy 查询](groupbyquery.md#performance-tuning-for-groupby)中溢写到磁盘的数据过多、查询中包含很大的 [`IN` 过滤器](filters.md#in-filter)，或者集群规模不足。请分析 [Druid 查询指标](../operations/metrics.md#query-metrics)来确定瓶颈所在。
* 如果超时是由 Broker 背压引起的，请考虑优化 Broker 的性能。检查 Broker 与深度存储之间的连接速度是否足够快。
