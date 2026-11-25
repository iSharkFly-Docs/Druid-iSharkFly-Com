---
title: "动态配置提供程序"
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

# 动态配置提供程序

Druid 依靠动态配置提供程序在 Druid 扩展中提供多组相关的凭据、密钥和配置。动态配置提供程序最终将取代 [PasswordProvider](./password-provider.md)。

Druid 默认包含一个环境变量动态配置提供程序，支持 [Kafka 摄取](../ingestion/kafka-ingestion.md)中的 Kafka consumer 配置。

如需开发 `DynamicConfigProvider` 接口的自定义扩展并在 Druid 进程启动时注册，请参阅[添加新的 DynamicConfigProvider 实现](../development/modules.md#adding-a-new-dynamicconfigprovider-implementation)。

## 环境变量动态配置提供程序 {#environment-variable-dynamic-config-provider}

你可以使用环境变量动态配置提供程序（`EnvironmentVariableDynamicConfigProvider`），通过系统环境变量而不是明文配置来存储密码或其他敏感信息。

环境变量动态配置提供程序使用以下语法：

```json
druid.dynamic.config.provider={"type": "environment","variables":{"secret1": "SECRET1_VAR","secret2": "SECRET2_VAR"}}
```

|属性|类型|描述|是否必需|
|-----|----|-----------|--------|
|`type`|String|动态配置提供程序类型|是：`environment`|
|`variables`|Map|存储配置信息的环境变量|是|

使用环境变量配置提供程序时，请注意以下几点：
- 如果你手动指定了某个配置键值对，同时又对同一个键使用了动态配置提供程序，Druid 会使用动态配置提供程序提供的值。
- 如果某个环境变量未设置，Druid 会在解析后的配置中省略对应的键，就像该键没有列在 `variables` 中一样。
- 若要在 supervisor 规范中使用，运行 Overlord 服务和 Peon 服务的系统用户都必须能访问这些环境变量。

下面的示例展示了如何配置环境变量来存储 Kafka 的 SSL 密钥密码和 truststore 密码。

在 Overlord 和 Peon 所在的机器上，为运行 Druid 服务的系统用户设置以下环境变量：

```
export SSL_KEY_PASSWORD=mysecretkeypassword
export SSL_KEYSTORE_PASSWORD=mysecretkeystorepassword
export SSL_TRUSTSTORE_PASSWORD=mysecrettruststorepassword
```

在 supervisor 规范中定义 consumer 属性时，使用动态配置提供程序引用这些环境变量：
```
...
   "consumerProperties": {
        "bootstrap.servers": "localhost:9092",
        "ssl.keystore.location": "/opt/kafka/config/kafka01.keystore.jks",
        "ssl.truststore.location": "/opt/kafka/config/kafka.truststore.jks",
        "druid.dynamic.config.provider": {
          "type": "environment",
          "variables": {
            "ssl.key.password": "SSL_KEY_PASSWORD",
            "ssl.keystore.password": "SSL_KEYSTORE_PASSWORD",
            "ssl.truststore.password": "SSL_TRUSTSTORE_PASSWORD"
          }
        }
      },
...
```
连接 Kafka 时，Druid 会将这些环境变量替换为对应的值。

## Kubernetes 节点标签动态配置提供程序 {#kubernetes-node-label-dynamic-config-provider}

[`druid-kubernetes-extensions`](../development/extensions-core/kubernetes.md) 扩展提供了一个动态配置提供程序（`K8sNodeLabelDynamicConfigProvider`），它从 Druid 进程所在的 Kubernetes 节点的标签中读取配置值。对于依赖 Kubernetes 运行时信息、无法事先写入规范的值（例如进程被调度到了哪里），可以使用它。

Kubernetes 节点标签动态配置提供程序使用以下语法：

```json
druid.dynamic.config.provider={"type": "k8sNodeLabel","labels":{"property1": "example.com/label-one","property2": "example.com/label-two"}}
```

|属性|类型|描述|是否必需|
|-----|----|-----------|--------|
|`type`|String|动态配置提供程序类型|是：`k8sNodeLabel`|
|`labels`|Map|要解析的配置键，每个键映射到保存其值的节点标签名称|是|
|`nodeNameVariable`|String|保存进程所在节点名称的环境变量|否（默认值：`HOST_NODE_NAME`）|

凡是 Druid 接受动态配置提供程序的地方都可以使用它，例如 Kafka 的 [`consumerProperties`](../ingestion/kafka-ingestion.md)、Iceberg 的 [`catalogProperties`](../development/extensions-contrib/iceberg.md)，以及 Schema Registry 的 [`config` 和 `headers`](../ingestion/data-formats.md)。

### 前提条件 {#prerequisites}

在每个需要解析该规范的服务的[扩展加载列表](../configuration/extensions.md#loading-extensions)中加入 `druid-kubernetes-extensions`。对于 supervisor 规范，就是 Overlord 和 Peon 服务。

每个 pod 都必须知道自己运行在哪个节点上。可以通过 downward API 将节点名称暴露为 `nodeNameVariable` 所指定的环境变量，或者把 `nodeNameVariable` 设置为 pod 模板中已经提供的某个变量：

```yaml
env:
  - name: HOST_NODE_NAME
    valueFrom:
      fieldRef:
        fieldPath: spec.nodeName
```

节点是集群范围的资源，因此 Druid pod 所使用的 service account 需要一个授予 `nodes` 的 `get` 权限的 ClusterRole：

```yaml
kind: ClusterRole
apiVersion: rbac.authorization.k8s.io/v1
metadata:
  name: druid-node-reader
rules:
- apiGroups:
  - ""
  resources:
  - nodes
  verbs:
  - get
---
kind: ClusterRoleBinding
apiVersion: rbac.authorization.k8s.io/v1
metadata:
  name: druid-node-reader
subjects:
- kind: ServiceAccount
  name: default        # the service account your Druid pods use
  namespace: druid     # their namespace
roleRef:
  kind: ClusterRole
  name: druid-node-reader
  apiGroup: rbac.authorization.k8s.io
```

### 行为 {#behavior}

- 如果节点名称变量未设置、无法访问 API server 或请求被拒绝，或者节点上没有该标签，Druid 会记录一条警告并省略该键，consumer 随后会使用它自己的默认值。值为空的标签视为缺失。与其他动态配置提供程序一样，解析得到的值优先于直接为同一个键指定的值。
- Druid 在每个进程中只读取一次节点信息，并在进程重启之前一直保留其标签。查找失败的结果不会被保留，因此下次解析配置时会重试。

### 示例 {#examples}

当 `client.rack` 与某个 broker 的 `broker.rack` 匹配时，Kafka consumer 会从最近的副本拉取数据（[KIP-392](https://cwiki.apache.org/confluence/display/KAFKA/KIP-392%3A+Allow+consumers+to+fetch+from+closest+replica)）。在 EKS 上，`topology.k8s.aws/zone-id` 保存的是 MSK 用作 `broker.rack` 的可用区 ID；在 GKE 上，`topology.kubernetes.io/zone` 保存的是 Google Cloud Managed Service for Apache Kafka 所使用的可用区名称：

```json
"consumerProperties": {
  "bootstrap.servers": "localhost:9092",
  "druid.dynamic.config.provider": {
    "type": "k8sNodeLabel",
    "labels": { "client.rack": "topology.k8s.aws/zone-id" }
  }
}
```

Iceberg REST catalog 可以从节点的区域标签中获取 `client.region`，从而读取任务所在区域的 S3：

```json
"icebergCatalog": {
  "type": "rest",
  "catalogUri": "https://iceberg-rest.example.com",
  "catalogProperties": {
    "druid.dynamic.config.provider": {
      "type": "k8sNodeLabel",
      "labels": { "client.region": "topology.kubernetes.io/region" }
    }
  }
}
```
