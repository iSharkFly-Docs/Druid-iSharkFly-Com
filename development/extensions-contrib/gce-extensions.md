---
title: "GCE Extensions"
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

# GCE 扩展

要使用此 Apache Druid 扩展，请在扩展加载列表中[包含](../../configuration/extensions.md#loading-extensions) `gce-extensions`。

目前，此扩展仅使 Druid 能够在 GCE 中自动扩缩实例。

此扩展通过 GCE 的[托管实例组](https://cloud.google.com/compute/docs/instance-groups/creating-groups-of-managed-instances#resize_managed_group)（以下简称 MIG）来管理需要扩容和缩容的实例。选择这种方式是为了简化机器配置并简化其管理。

因此，要使用此扩展，用户必须先创建以下内容：
1. 一个实例模板，其中包含用于运行 Middle Manager 的合适机器类型和镜像
2. 一个 MIG，并配置为使用上一步创建的实例模板

此外，为了能够在 MIG 中重新调整机器规模，Overlord 必须使用一个服务账号运行，该账号需要保证以下两个来自 [Compute Engine API](https://developers.google.com/identity/protocols/googlescopes#computev1) 的范围：
- `https://www.googleapis.com/auth/cloud-platform`
- `https://www.googleapis.com/auth/compute`

## Overlord 动态配置 {#overlord-dynamic-configuration}

Overlord 可以动态更改 worker 的行为。

可以通过 POST 请求将 JSON 对象提交到 Overlord，地址为：

```
http://<OVERLORD_IP>:<port>/druid/indexer/v1/worker
```

还可以指定可选的请求头参数，用于对配置变更进行审计。

|请求头参数名称| 描述 | 默认值 |
|----------|-------------|---------|
|`X-Druid-Author`| 进行配置变更的作者|""|
|`X-Druid-Comment`| 描述所做变更的备注|""|

以下是一个 worker 配置规范示例：

```json
{
  "autoScaler": {
    "envConfig" : {
      "numInstances" : 1,
      "projectId" : "super-project",
      "zoneName" : "us-central-1",
      "managedInstanceGroupName" : "druid-middlemanagers"
    },
    "maxNumWorkers" : 4,
    "minNumWorkers" : 2,
    "type" : "gce"
  }
}
```

自动扩缩容器的配置非常简单，只有两层。

外层指定 `type`（在此情况下始终为 `gce`）以及两个数值，即 `maxNumWorkers` 和 `minNumWorkers`，用于定义实例数量在任何时候都必须位于其间的上下限。

内层为 `envConfig`，用于指定：

- `numInstances`：每次请求扩容 worker 时要生成的 worker 数量。保持为 `1` 即可。
- `projectId`：MIG 所在项目的名称
- `zoneName`：MIG 所在的可用区
- `managedInstanceGroupName`：指定包含被创建或删除实例的 MIG

除此处列出的参数外，其他参数（例如 `selectStrategy` 等）请参阅主[文档](../../configuration/index.md)中的 Overlord 动态配置部分。

## 已知限制 {#known-limitations}

- 该模块内部使用 API 的 [ListManagedInstances](https://cloud.google.com/compute/docs/reference/rest/v1/instanceGroupManagers/listManagedInstances) 调用。虽然 API 文档说明可以使用 `pageToken` 参数分页获取结果，但此类调用的响应不会提供任何 `nextPageToken` 来设置该参数。这意味着该扩展在任何时候都只能安全地支持最多 500 个 Middle Manager 实例（每次调用返回的最大实例数）。
