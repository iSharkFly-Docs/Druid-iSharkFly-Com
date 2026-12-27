---
title: "Kubernetes"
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

# Kubernetes

主要因为该功能尚未在各种长期运行的 Druid 集群上经过充分测试，所以请将其视为[实验性](../experimental.md)功能。

这是一个 Apache&circledR; Druid 扩展，用于借助 Kubernetes&circledR; API Server 实现节点发现和 Leader 选举。该扩展允许你在 Kubernetes 上部署 Druid 集群，无需 Zookeeper，并且可以在同一个 Kubernetes 集群内运行多个 Druid 集群。更多信息请参阅下面的 `clusterIdentifier` 配置。

该扩展还提供了 `k8sNodeLabel` [动态配置提供者](../../operations/dynamic-config-provider.md#kubernetes-node-label-dynamic-config-provider)，它会根据 Druid 进程所在 Kubernetes 节点的标签解析配置值。你可以仅为该提供者加载此扩展。上述发现和 Leader 选举相关的绑定仅在 `druid.discovery.type` 设置为 `k8s` 时才会实例化。


## 配置 {#configuration}

要使用此扩展，请确保在扩展加载列表中[加入](../../configuration/extensions.md#loading-extensions) `druid-kubernetes-extensions`。

该扩展与 Druid 中基于 HTTP 的段和任务管理协同工作。因此，以下配置必须在所有 Druid 节点上设置。

`druid.zk.service.enabled=false`
`druid.serverview.type=http`
`druid.indexer.runner.type=httpRemote`
`druid.discovery.type=k8s`

对于节点发现，运行在 Pod 中的每个 Druid 进程都会通过向 Pod 规范中添加标签和注解来“声明”自己。当某个 Pod 具有所需的标签和注解，并且 Kubernetes 认为其容器已就绪时，其他 Druid 进程即可发现该 Pod。如果没有就绪探针，Kubernetes 会在进程启动的那一刻就将容器标记为就绪，关于为何应配置就绪探针，请参阅[就绪探针](#readiness-probes)。

每个 Druid 进程都需要知道自己的 Pod 名称和命名空间，它从环境变量 `POD_NAME` 和 `POD_NAMESPACE` 中读取这些信息。这些变量名可以修改（参见下面的配置），但每个 Pod 都必须将其自身的名称和命名空间以环境变量的形式提供。

此外，该扩展还有以下配置。

### 属性 {#properties}
|属性|可选值|描述|默认值|是否必需|
|--------|---------------|-----------|-------|--------|
|`druid.discovery.k8s.clusterIdentifier`|`匹配 [a-z0-9][a-z0-9-]*[a-z0-9] 的字符串`|该 Druid 集群在 Kubernetes 中的唯一标识符，例如 us-west-prod-druid。|无|是|
|`druid.discovery.k8s.podNameEnvKey`|`Pod 环境变量`|其值为该 Pod 名称的 Pod 环境变量。|POD_NAME|否|
|`druid.discovery.k8s.podNamespaceEnvKey`|`Pod 环境变量`|其值为该 Pod 所在 Kubernetes 命名空间的 Pod 环境变量。|POD_NAMESPACE|否|
|`druid.discovery.k8s.leaseDuration`|`Duration`|Leader 选举算法使用的租约时长。候选者需等待该时长，才能接管先前的 Leader。|PT60S|否|
|`druid.discovery.k8s.renewDeadline`|`Duration`|Leader 使用的租约续期周期。|PT17S|否|
|`druid.discovery.k8s.retryPeriod`|`Duration`|Leader 选举算法在操作失败时使用的重试等待时间。|PT5S|否|

### 就绪探针 {#readiness-probes}

:::info
就绪探针的配置直接影响发现行为。如果探针过于激进（超时时间短、失败阈值低），在高负载下的 Pod 可能会暂时探测失败，被移出发现列表，并将其负载转移到其他 Pod 上，从而可能引发级联故障。为避免这种情况，请调整探针参数，使其能够容忍短暂的高负载。
:::

除了标签和注解之外，该扩展还使用 Kubernetes 容器的就绪状态来决定某个 Pod 是否可用于服务发现。

你应当在所有 Druid Pod 上配置[就绪探针](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/)。如果没有就绪探针，Kubernetes 会在进程启动的那一刻就将容器标记为就绪，而这可能早于 Druid 服务完全初始化并能够处理请求的时间。

在以下情况下，容器可能变为未就绪：
* 进程被终止或崩溃。容器会立即被标记为未就绪，而无需等待就绪探针达到其失败阈值。
* 进程存活但不健康。在其就绪探针失败达到配置的次数（`failureThreshold`）后，容器会被标记为未就绪。

容器一旦被标记为未就绪，必须连续通过 `successThreshold` 次就绪探针（默认值：1），才会被重新视为就绪并重新进入发现列表。

#### 建议 {#recommendations}

`/status/ready` 端点是就绪检查的良好选择，因为它表明 Druid 节点是否已准备好处理请求。服务使用该端点来判断是否应当声明自身，因此它是就绪探针的自然选择。不过，如果其他端点更符合你的需求，你也可以选择不同的端点。

对于启动时间较长的 Druid 进程，可以考虑使用[启动探针](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/#define-startup-probes)，以免就绪探针在初始化期间运行并失败。

Druid 的基础就绪探针配置可能如下所示。请将端口值替换为你的 Druid 进程所监听的端口（例如，Router 为 `8888`，Broker 为 `8081`）：

```yaml
readinessProbe:
  httpGet:
    path: /status/ready
    port: 8888
  periodSeconds: 10
  failureThreshold: 3
  timeoutSeconds: 10
```

使用此配置时，Pod 必须连续 3 次（共 30 秒）未通过就绪检查，才会被标记为未就绪。请根据你的工作负载以及对路由到暂时不健康 Pod 的容忍度调整这些值。

### 注意事项 {#gotchas}

- 每个 Pod 规范中的标签/注解路径必须存在，只要 Pod 规范中已经至少有一个标签或注解，通常即可满足这一要求。
- 属于同一个 Druid 集群的所有 Druid Pod 必须位于同一个 Kubernetes 命名空间中。
- 所有 Druid Pod 都需要具备以下权限：为自身 Pod 添加标签、列出和监听其他 Pod，以及为 Leader 选举创建和读取 ConfigMap。假设 Druid Pod 使用 `default` 服务账户，你可能需要添加以下（或类似的）Kubernetes Role 和 RoleBinding。

```
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: druid-cluster
rules:
- apiGroups:
  - ""
  resources:
  - pods
  - configmaps
  verbs:
  - '*'
---
kind: RoleBinding
apiVersion: rbac.authorization.k8s.io/v1
metadata:
  name: druid-cluster
subjects:
- kind: ServiceAccount
  name: default
roleRef:
  kind: Role
  name: druid-cluster
  apiGroup: rbac.authorization.k8s.io
```
