---
title: "Kubernetes 中无 MM 的 Druid"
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

# Kubernetes 中无 MM 的 Druid

Apache&circledR; Druid 扩展，用于使用 Kubernetes&circledR; 启动和管理任务，而不是使用 Middle Manager。此扩展允许你将任务作为 Kubernetes Job 启动，从而无需 Middle Manager。  

## 工作原理 {#how-it-works}

K8s 扩展会使用指定的 Pod 适配器为每个任务构建 Pod 规范。所有 Job 都可以原生恢复，它们与 Druid 部署相互解耦，因此重启 Pod 或进行升级不会影响正在运行的任务。这些任务会继续运行，当 Overlord 重新启动后，它会再次开始跟踪它们。  

## Kubernetes 客户端模式 {#kubernetes-client-mode}

### 每个任务“直接”调用 K8s API（默认） {#direct-k8s-api-interaction-per-task-default}

Druid 中的任务生命周期代码会直接与 Kubernetes API 服务器通信，以完成所有需要与 Kubernetes 集群交互的操作。

### `SharedInformer` “缓存”模式（实验性） {#sharedinformer-caching-experimental}

通过设置 `druid.indexer.runner.useK8sSharedInformers=true` 启用此模式。该模式使用 `Fabric8` 的 `SharedInformer` 对象来监控远程 K8s 集群中的状态变化，从而减少对 Kubernetes API 服务器的直接 API 调用次数。这可以大幅降低 API 服务器的负载，在任务量较大的环境中尤其有效。

此模式处于实验阶段，在社区进行更充分的验证之前，用于生产环境时应谨慎使用。

其核心思路是使用两个 `SharedInformer`，一个用于 Job，一个用于 Pod，以监听远程 K8s 集群中的变化。这些 Informer 会维护一份 Job 和 Pod 的本地缓存，任务可以直接查询该缓存。当变化发生时，Informer 还可以通知监听器，使任务能够响应状态变化，而无需轮询 API 服务器，也无需在 K8s 集群上为每个任务创建单独的监听。

#### 架构：直接模式与缓存模式的对比 {#architecture-direct-vs-caching-mode}

**主要区别：**

- `DirectKubernetesPeonClient`（默认）：每一次读取操作都会直接向 K8s API 服务器发起 HTTP 调用。如果有 100 个并发任务，就会产生 100 多个活动的 API 连接，并持续轮询。

- `CachingKubernetesPeonClient`（实验性）：所有读取操作都会查询由 `SharedInformer` 维护的内存缓存。如果有 100 个并发任务，只需使用 2 个持久的监听连接（一个用于 Job，一个用于 Pod），即可大幅减少 API 调用次数。

**共享操作**：

两种实现共享相同的写入操作（创建、删除 Job）以及日志读取代码，这些操作始终直接调用 API。

## 配置 {#configuration}

要使用此扩展，请确保在 Overlord 进程的扩展加载列表中[加入](../../configuration/extensions.md#loading-extensions) `druid-kubernetes-overlord-extensions`。

扩展使用 `druid.indexer.runner.capacity` 来限制同时运行的 k8s Job 数量。一个较好的初始值是你切换到基于 K8s 的摄取之前所运行的所有 Middle Manager 的任务槽总数。K8s 任务运行器会为每个创建的 Job 使用一个线程，因此将该数值设置得过大可能会导致 Overlord 出现内存问题。此外，请将变量 `druid.indexer.runner.namespace` 设置为运行 Druid 的命名空间。

其他必需的配置包括：
`druid.indexer.runner.type: k8s` 和 `druid.indexer.task.encapsulatedTask: true`

### 动态配置 {#dynamic-config}

Druid 管理员可以动态调整此扩展中的某些功能。这些更改无需重启 Overlord 服务即可生效。

Druid 可以动态调整 [Pod 模板选择](#pod-template-selection)和[容量](#properties)。其中容量指的是 `druid.indexer.runner.capacity`。

Pod 模板选择允许你根据要运行的任务配置 Pod 模板。要启用动态 Pod 模板选择，请先配置[自定义模板 Pod 适配器](#custom-template-pod-adapter)。

使用以下 API 查看和更新 Kubernetes 任务运行器的动态配置。

要使用这些 API，请确保对资源类型为 CONFIG、资源名称为 "CONFIG" 的资源具有读写权限。有关权限的更多信息，请参见 
[用户认证与授权](../../operations/security-user-auth.md#config)。

#### 获取动态配置 {#get-dynamic-configuration}

获取 Kubernetes 任务运行器当前的动态执行配置。
返回包含动态配置属性的 JSON 对象。

##### URL {#url}

`GET` `/druid/indexer/v1/k8s/taskrunner/executionconfig`

##### 响应 {#responses}

<Tabs :tabs='[{"label":"200 成功","value":"1"}]'>

<TabItem value="1">


*成功获取动态配置*

</TabItem>
</Tabs>

---

##### 请求示例 {#sample-request}

<Tabs :tabs='[{"label":"cURL","value":"2"},{"label":"HTTP","value":"3"}]'>

<TabItem value="2">

```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/k8s/taskrunner/executionconfig"
```
</TabItem>

<TabItem value="3">

```HTTP
GET /druid/indexer/v1/k8s/taskrunner/executionconfig HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

##### 响应示例 {#sample-response}

<details>
<summary>查看响应</summary>

```json
{
  "type": "default",
  "podTemplateSelectStrategy":
  {
    "type": "selectorBased",
    "selectors": [
      {
        "selectionKey": "podSpec1",
        "context.tags": {
          "userProvidedTag": ["tag1", "tag2"]
        },
        "dataSource": ["wikipedia"]
      },
      {
        "selectionKey": "podSpec2",
        "type": ["index_kafka"]
      }
    ]
  },
  "capacity": 12
}
```
</details>

#### 更新动态配置 {#update-dynamic-configuration}

更新 Kubernetes 任务运行器的动态配置

注意：`podTemplateSelectStrategy` 和 `capacity` 均为可选字段。POST 请求可以包含其中任意一个、两个，或都不包含。

##### URL {#url-1}

`POST` `/druid/indexer/v1/k8s/taskrunner/executionconfig`

##### 请求头参数 {#header-parameters}

该端点支持以下可选的请求头参数，用于填充配置历史中的 `author` 和 `comment` 字段。

* `X-Druid-Author`
  * 类型：String
  * 配置变更的作者。
* `X-Druid-Comment`
  * 类型：String
  * 本次更新的说明。

##### 响应 {#responses-1}

<Tabs :tabs='[{"label":"200 成功","value":"4"}]'>

<TabItem value="4">


*成功更新动态配置*

</TabItem>
</Tabs>

---

##### 请求示例 {#sample-request-1}

<Tabs :tabs='[{"label":"cURL","value":"5"},{"label":"HTTP","value":"6"}]'>

<TabItem value="5">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/k8s/taskrunner/executionconfig" \
--header 'Content-Type: application/json' \
--data '{
  "type": "default",
  "podTemplateSelectStrategy":
  {
    "type": "selectorBased",
    "selectors": [
      {
        "selectionKey": "podSpec1",
        "context.tags":
        {
          "userProvidedTag": ["tag1", "tag2"]
        },
        "dataSource": ["wikipedia"]
      },
      {
        "selectionKey": "podSpec2",
        "type": ["index_kafka"]
      }
    ]
  },
  "capacity": 6
}'
```

</TabItem>
<TabItem value="6">


```HTTP
POST /druid/indexer/v1/k8s/taskrunner/executionconfig HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
Content-Type: application/json

{
  "type": "default",
  "podTemplateSelectStrategy":
  {
    "type": "selectorBased",
    "selectors": [
      {
        "selectionKey": "podSpec1",
        "context.tags":
        {
          "userProvidedTag": ["tag1", "tag2"]
        },
        "dataSource": ["wikipedia"]
      },
      {
        "selectionKey": "podSpec2",
        "type": ["index_kafka"]
      }
    ]
  },
  "capacity": 6
}
```

</TabItem>
</Tabs>

##### 响应示例 {#sample-response-1}

请求成功时返回 HTTP `200 OK` 状态码，且响应体为空。

#### 获取动态配置历史 {#get-dynamic-configuration-history}

获取 Kubernetes 任务运行器动态执行配置在一段时间内的变更历史。如果没有可用的历史记录，则返回
空数组。

##### URL {#url-2}

`GET` `/druid/indexer/v1/k8s/taskrunner/executionconfig/history`

##### 查询参数 {#query-parameters}

该端点支持以下可选的查询参数，用于过滤结果。

* `interval`
  * 类型：String
  * 将结果限制在指定的时间间隔内，采用 ISO 8601 格式，并以 `/` 分隔。例如，`2023-07-13/2023-07-19`。默认间隔为一周。你可以通过在 Coordinator 的 `runtime.properties` 文件中设置 `druid.audit.manager.auditHistoryMillis` 来更改此时长。

* `count`
  * 类型：Integer
  * 将结果数量限制为最近的 `n` 条记录。

##### 响应 {#responses-2}

<Tabs :tabs='[{"label":"200 成功","value":"1"}]'>

<TabItem value="1">


*成功获取动态配置*

</TabItem>
</Tabs>

---

##### 请求示例 {#sample-request-2}

<Tabs :tabs='[{"label":"cURL","value":"2"},{"label":"HTTP","value":"3"}]'>

<TabItem value="2">


```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/k8s/taskrunner/executionconfig/history"
```

</TabItem>
<TabItem value="3">


```HTTP
GET /druid/indexer/v1/k8s/taskrunner/executionconfig/history HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

##### 响应示例 {#sample-response-2}

<details>
<summary>查看响应</summary>

```json
[
  {
    "key": "k8s.taskrunner.config",
    "type": "k8s.taskrunner.config",
    "auditInfo": {
      "author": "",
      "comment": "",
      "ip": "127.0.0.1"
    },
    "payload": "{\"type\": \"default\",\"podTemplateSelectStrategy\":{\"type\": \"taskType\"},\"capacity\":6",
    "auditTime": "2024-06-13T20:59:51.622Z"
  }
]
```
</details>

#### 获取 Pod 模板名称 {#get-pod-template-names}

获取 Overlord 上为 Kubernetes 任务运行器当前配置的 peon Pod 模板名称。返回已配置模板名称组成的 JSON 数组（即 `druid.indexer.runner.k8s.podTemplate.*` 运行时属性的键，例如 `base` 以及各任务类型的名称）。

此端点仅在配置了[自定义模板 Pod 适配器](#custom-template-pod-adapter)（`druid.indexer.runner.k8s.adapter.type: customTemplateAdapter`）时可用。对于其他任何适配器，它都会返回 `404` 响应。

##### URL {#url-3}

`GET` `/druid/indexer/v1/k8s/taskrunner/podTemplates`

##### 响应 {#responses-3}

<Tabs :tabs='[{"label":"200 成功","value":"13"},{"label":"404 未找到","value":"14"}]'>

<TabItem value="13">


*成功获取 Pod 模板名称*

</TabItem>

<TabItem value="14">


*已配置的 Pod 适配器不是自定义模板 Pod 适配器*

</TabItem>
</Tabs>

---

##### 请求示例 {#sample-request-3}

<Tabs :tabs='[{"label":"cURL","value":"15"},{"label":"HTTP","value":"16"}]'>

<TabItem value="15">

```shell
curl "http://ROUTER_IP:ROUTER_PORT/druid/indexer/v1/k8s/taskrunner/podTemplates"
```
</TabItem>

<TabItem value="16">

```HTTP
GET /druid/indexer/v1/k8s/taskrunner/podTemplates HTTP/1.1
Host: http://ROUTER_IP:ROUTER_PORT
```

</TabItem>
</Tabs>

##### 响应示例 {#sample-response-3}

<details>
<summary>查看响应</summary>

```json
[
  "base",
  "index_kafka"
]
```
</details>

## Pod 适配器 {#pod-adapters}
为 Kubernetes Job 构建 Pod 模板的逻辑取决于你指定的 Pod 适配器。

### Overlord 单容器 Pod 适配器 / Overlord 多容器 Pod 适配器 {#overlord-single-container-pod-adapter-overlord-multi-container-pod-adapter}
Overlord 单容器 Pod 适配器会获取 `Overlord` Pod 的 podSpec，并基于该 podSpec 创建 Kubernetes Job。这是默认的 Pod 适配器实现，若要显式启用它，可以指定运行时属性 `druid.indexer.runner.k8s.adapter.type: overlordSingleContainer`。

Overlord 多容器 Pod 适配器使用 Overlord Pod 的规范来创建 Kubernetes Job。它使用 kubexit 来管理运行 Druid peon 的主容器与 Overlord Pod 规范中定义的其他 sidecar 之间的依赖顺序。这使得该适配器能够处理 Splunk&circledR; 或 Istio 等 sidecar。要启用此 Pod 适配器，请设置运行时属性 `druid.indexer.runner.k8s.adapter.type: overlordMultiContainer`。

要让多容器 Pod 适配器的 sidecar 支持生效，必须在 Pod 规范中显式定义 Docker 的入口点或命令。

你不能这样写：
Dockerfile：
``` ENTRYPOINT: ["foo.sh"] ```

并且在 sidecar 规范中写：
``` container:
        name: foo
        args: 
           - arg1
           - arg2 
```

这样是行不通的，因为我们无法解析你的命令是什么，扩展需要显式地知道它。
**即使对于由服务网格动态创建的 sidecar（如 Istio），也必须这样做。**

应改为如下操作：
你可以保持 Dockerfile 不变，但必须添加如下 sidecar 规范：
``` container:
        name: foo
        command: foo.sh
        args: 
           - arg1
           - arg2 
```

对于这两种适配器，如果需要，你可以使用以下配置为 K8s Job / Pod 添加可选标签：
`druid.indexer.runner.labels: '{"key":"value"}'`
注解的设置方式相同：
`druid.indexer.runner.annotations: '{"key":"value"}'`

你为 Middle Manager 任务设置的其他所有配置都必须移到 Overlord 下，但有一点需要注意：你必须将 javaOpts 指定为数组：
`druid.indexer.runner.javaOptsArray`，`druid.indexer.runner.javaOpts` 已不再支持。

如果你在没有 Middle Manager 的情况下运行，还需要使用 `druid.processing.intermediaryData.storage.type=deepstore`。

### 自定义模板 Pod 适配器 {#custom-template-pod-adapter}
自定义模板 Pod 适配器允许你为每种任务类型指定一个 Pod 模板文件，从而更灵活地定义 Pod。此适配器要求 [Pod 模板](https://kubernetes.io/docs/concepts/workloads/pods/#pod-templates)存在于 Overlord 的文件系统中。该 Pod 模板用作 Kubernetes Job 的 Pod 规范基础。你可以通过此模板覆盖标签、环境变量、资源、注解，甚至基础镜像。要启用此 Pod 适配器，请指定运行时属性 `druid.indexer.runner.k8s.adapter.type: customTemplateAdapter`。

必须将基础 Pod 模板指定为运行时属性 `druid.indexer.runner.k8s.podTemplate.base: /path/to/basePodSpec.yaml`。

以下运行时属性需要传递给 Job 的 peon 进程。

```
druid.port=8100 (what port the peon should run on)
druid.peon.mode=remote
druid.service=druid/peon (for metrics reporting)
druid.indexer.runner.type=k8s
druid.indexer.task.encapsulatedTask=true
```

**注意**：在 Druid 35.0.0 之前，你需要 `druid.indexer.task.baseTaskDir` 运行时属性，以及传给 `/peon.sh` 的 `TASK_DIR` 和 `attemptId` 参数才能运行任务。现在已不再需要这些，因为 Druid 会自动配置任务目录。你仍可以通过调整 Overlord 服务上的 `druid.indexer.task.baseTaskDir` 来自定义目标任务目录。

#### 示例 1：使用从 ConfigMap 获取值的 Pod 模板 {#example-1-using-a-pod-template-that-retrieves-values-from-a-configmap}

<details>
<summary>使用常规 Druid Docker 镜像的 Pod 模板示例</summary>

```yaml
apiVersion: "v1"
kind: "PodTemplate"
template:
  metadata:
    annotations:
      sidecar.istio.io/proxyCPU: "512m" # to handle an injected istio sidecar
    labels:
      app.kubernetes.io/name: "druid-realtime-backend"
  spec:
    affinity: {}
    containers:
    - command:
        - sh
        - -c
        - |
          /peon.sh
      env:
      - name: CUSTOM_ENV_VARIABLE
        value: "hello"
      image: apache/druid:39.0.0
      name: main
      ports:
      - containerPort: 8091
        name: druid-tls-port
        protocol: TCP
      - containerPort: 8100
        name: druid-port
        protocol: TCP
      resources:
        limits:
          cpu: "1"
          memory: 2400M
        requests:
          cpu: "1"
          memory: 2400M
      volumeMounts:
      - mountPath: /opt/druid/conf/druid/cluster/master/coordinator-overlord # runtime props are still mounted in this location because that's where peon.sh looks for configs
        name: nodetype-config-volume
        readOnly: true
      - mountPath: /druid/data
        name: data-volume
      - mountPath: /druid/deepstorage
        name: deepstorage-volume
    restartPolicy: "Never"
    securityContext:
      fsGroup: 1000
      runAsGroup: 1000
      runAsUser: 1000
    tolerations:
    - effect: NoExecute
      key: node.kubernetes.io/not-ready
      operator: Exists
      tolerationSeconds: 300
    - effect: NoExecute
      key: node.kubernetes.io/unreachable
      operator: Exists
      tolerationSeconds: 300
    volumes:
    - configMap:
        defaultMode: 420
        name: druid-tiny-cluster-peons-config
      name: nodetype-config-volume
    - emptyDir: {}
      name: data-volume
    - emptyDir: {}
      name: deepstorage-volume
```
</details>

peon 进程使用的任何运行时属性或 JVM 配置也都可以传递。例如，下面是一个 ConfigMap 示例，可用于生成上述模板中的 `nodetype-config-volume` 挂载。

peon 容器的启动脚本（`peon.sh`）会读取挂载为 `nodetype-config-volume` 的目录中的 `jvm.config`，并在启动 JVM 之前将其内容添加到 peon 的 `JAVA_OPTS` 之前。如果某个选项同时在 `jvm.config` 和 `JAVA_OPTS` 中设置（例如，在使用 `overlordSingleContainer` 或 `overlordMultiContainer` 适配器时，通过 `druid.indexer.runner.javaOptsArray` 将 `JAVA_OPTS` 注入为容器环境变量），则在 OpenJDK 下以 `JAVA_OPTS` 的值为准。

<details>
<summary>ConfigMap 示例</summary>

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
    name: druid-tiny-cluster-peons-config
    namespace: default
data:
    jvm.config: |-
        -server
        -XX:MaxDirectMemorySize=1000M
        -Duser.timezone=UTC
        -Dfile.encoding=UTF-8
        -Dlog4j.debug
        -Djava.util.logging.manager=org.apache.logging.log4j.jul.LogManager
        -Djava.io.tmpdir=/druid/data
        -Xmx1024M
        -Xms1024M
    log4j2.xml: |-
        <?xml version="1.0" encoding="UTF-8" ?>
        <Configuration status="WARN">
            <Appenders>
                <Console name="Console" target="SYSTEM_OUT">
                    <PatternLayout pattern="%d{ISO8601} %p [%t] %c - %m%n"/>
                </Console>
            </Appenders>
            <Loggers>
                <Root level="info">
                    <AppenderRef ref="Console"/>
                </Root>
            </Loggers>
        </Configuration>
    runtime.properties: |
        druid.port=8100
        druid.service=druid/peon
        druid.server.http.numThreads=5
        druid.indexer.runner.type=k8s
        druid.peon.mode=remote
        druid.indexer.task.encapsulatedTask=true
```
</details>

#### 示例 2：使用 ConfigMap 上传 Pod 模板文件 {#example-2-using-a-configmap-to-upload-the-pod-template-file}

另外，我们也可以将 ConfigMap 挂载到 Overlord 服务上，并使用该 ConfigMap 生成所需的 Pod 模板文件。

<details>
<summary>挂载到 Overlord 部署</summary>

```yaml
  volumeMounts:
    - name: druid-pod-templates
      mountPath: /path/to/podTemplate/directory

  volumes:
    - name: druid-pod-templates
      configMap:
        name: druid-pod-templates
```
</details>

<details>
<summary>生成基础 Pod 模板的 ConfigMap 示例</summary>

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: druid-pod-templates
data:
  basePodSpec.yaml: |-
    apiVersion: "v1"
    kind: "PodTemplate"
    template:
      metadata:
        labels:
          app.kubernetes.io/name: "druid-realtime-backend"
        annotations:
          sidecar.istio.io/proxyCPU: "512m"
      spec:
        containers:
        - name: main
          image: apache/druid:39.0.0
          command:
            - sh
            - -c
            - |
              /peon.sh
          env:
            - name: druid_port
              value: 8100
            - name: druid_plaintextPort
              value: 8100
            - name: druid_tlsPort
              value: 8091
            - name: druid_peon_mode
              value: remote
            - name: druid_service
              value: "druid/peon"
            - name: druid_indexer_runner_type
              value: k8s
            - name: druid_indexer_task_encapsulatedTask
              value: true
          ports:
            - containerPort: 8091
              name: druid-tls-port
              protocol: TCP
            - containerPort: 8100
              name: druid-port
              protocol: TCP
          resources:
            limits:
              cpu: "1"
              memory: 2400M
            requests:
              cpu: "1"
              memory: 2400M
          restartPolicy: "Never"
          securityContext:
            fsGroup: 1000
            runAsGroup: 1000
            runAsUser: 1000
          tolerations:
            - effect: NoExecute
              key: node.kubernetes.io/not-ready
              operator: Exists
              tolerationSeconds: 300
            - effect: NoExecute
              key: node.kubernetes.io/unreachable
              operator: Exists
              tolerationSeconds: 300

```
</details>

#### 延迟加载 Pod 模板 {#lazy-loading-of-pod-templates}

每当 Overlord 需要启动一个 Kubernetes 任务 Pod 时，它都会先读取相关的 Pod 模板文件，然后根据 Pod 模板文件的规范创建任务 Pod。当你希望调整任务 Pod 的配置（例如增加或减少 CPU 限制或资源）时，这一机制非常有用。你可以直接编辑 Pod 模板文件，Overlord 下次启动的任务 Pod 将反映这些配置更改。

#### Pod 模板选择 {#pod-template-selection}

自定义模板 Pod 适配器可以通过[任务运行器执行配置](#dynamic-config)为任务选择应使用的 Pod 模板。

##### 基于任务类型选择 {#select-based-on-task-type}

`TaskTypePodTemplateSelectStrategy` 策略根据任务类型选择 Pod 模板，用于执行，即将模板映射到特定任务类型。这是默认的 Pod 模板选择策略。若要显式选择此策略，请在动态执行配置中将 `podTemplateSelectStrategy` 设置为

```json
{ "type": "default" }
```

可以通过运行时属性指定特定任务的 Pod 模板：
`druid.indexer.runner.k8s.podTemplate.{taskType}: /path/to/taskSpecificPodSpec.yaml`，其中 `{taskType}` 为任务类型的名称。例如 `index_parallel`。

如果你希望使用默认镜像的环境变量解析功能来设置运行时属性，则在指定 Pod 模板时需要额外转义一个下划线。
例如，当你要设置运行时属性 `druid.indexer.runner.k8s.podTemplate.index_kafka` 时，应设置环境变量 `druid_indexer_runner_k8s_podTemplate_index__kafka`。


以下示例展示了基于任务的 Pod 模板选择配置：

```properties
druid.indexer.runner.k8s.podTemplate.base=/path/to/basePodSpec.yaml
druid.indexer.runner.k8s.podTemplate.index_kafka=/path/to/kafkaPodSpec.yaml
```

##### 基于一个或多个条件选择 {#select-based-on-one-or-more-conditions}

`SelectorBasedPodTemplateSelectStrategy` 策略会评估 `selectors` 中的一系列条件，以确定运行任务时使用哪个 Pod 模板。Pod 模板在运行时属性中配置，形式如 
`druid.indexer.runner.k8s.podTemplate.<selectionKey>=...`。

```json
{
  "type": "selectorBased",
  "selectors": [
    {
      "selectionKey": "podSpec1", 
      "context.tags":
      {
        "userProvidedTag": ["tag1", "tag2"]
      },
      "dataSource": ["wikipedia"]
    },
    {
      "selectionKey": "podSpec2",
      "type": ["index_kafka"]
    }
  ]
}
```

选择器按顺序处理。Druid 会根据第一个匹配的选择器选择模板。如果任务与列表中的任何选择器都不匹配，则使用 `base` Pod 模板。

任务要匹配某个选择器，该选择器中的所有条件都必须满足。选择器可以匹配以下内容：
- `type`：任务的类型
- `dataSource`：任务的目标数据源。
- `context.tags`：任务上下文中传递的标签。

##### 示例 {#example}

设置以下运行时属性，以定义 Druid 可以使用的 Pod 规范。

```properties
druid.indexer.runner.k8s.podTemplate.base=/path/to/basePodSpec.yaml
druid.indexer.runner.k8s.podTemplate.podSpec1=/path/to/podSpecWithHighMemRequests.yaml
druid.indexer.runner.k8s.podTemplate.podSpec2=/path/to/podSpecWithLowCpuRequests.yaml
```

设置动态执行配置，以定义 Pod 模板选择策略。

```json
{
  "type": "default",
  "podTemplateSelectStrategy": {
    "type": "selectorBased",
    "selectors": [
      {
        "selectionKey": "podSpec1",
        "context.tags": { "userProvidedTag": ["tag1", "tag2"] },
        "dataSource": ["wikipedia"]
      },
      {
        "selectionKey": "podSpec2",
        "type": ["index_kafka"]
      }
    ]
  }
}
```

Druid 按如下方式选择 Pod 模板：
1. 当以下两个条件同时满足时，使用 `podSpecWithHighMemRequests.yaml`：
   1. 任务上下文中包含键为 `userProvidedTag`、值为 `tag1` 或 `tag2` 的标签。
   2. 任务的目标是 `wikipedia` 数据源。
2. 当任务类型为 `index_kafka` 时，使用 `podSpecWithLowCpuRequests.yaml`。
3. 对所有其他任务，使用 `basePodSpec.yaml`。

在此示例中，如果有一个针对 `wikipedia` 数据源的 `index_kafka` 任务，并带有标签 `userProvidedTag: tag1`，Druid 会选择 Pod 模板 `podSpecWithHighMemRequests.yaml`。

在上述示例中，对于选择键 `podSpec1`，我们没有指定任务 `type`。这等同于将 `type` 设置为 `null` 或空数组。
下面三个示例是等价的。

- 不设置 `type`
    ```json
    {
      "selectionKey": "podSpec1",
      "context.tags": { "userProvidedTag": ["tag1", "tag2"] },
      "dataSource": ["wikipedia"]
    }
    ```

- 将 `type` 设置为 `null`
    ```json
    {
      "selectionKey": "podSpec1",
      "context.tags": { "userProvidedTag": ["tag1", "tag2"] },
      "dataSource": ["wikipedia"],
      "type": null
    }
    ```

- 将 `type` 设置为空数组
    ```json
    {
      "selectionKey": "podSpec1",
      "context.tags": { "userProvidedTag": ["tag1", "tag2"] },
      "dataSource": ["wikipedia"],
      "type": []
    }
    ```

在以上所有情况下，Druid 都会将该选择器匹配到任意任务类型。对于 `dataSource`，Druid 采用类似的逻辑。对于 `context.tags`，设置为 `null` 或空对象 `{}` 是等价的。

##### 通过上下文覆盖 Pod 模板 {#override-pod-template-via-context}

在任务的上下文中设置 `podTemplateSelectionKey` 键，即可直接选择已配置的 Pod 模板，绕过选择策略。该值与 `selectorBased` 策略使用的 `selectionKey` 相同（即 `druid.indexer.runner.k8s.podTemplate.<selectionKey>` 的后缀）。

```json
"context": { "podTemplateSelectionKey": "podSpec1" }
```

此功能受运行时属性 `druid.indexer.runner.allowTaskPodTemplateSelection` 控制，其默认值为 `false`。如果该键与任何已配置的模板都不匹配，任务将无法启动。

##### 通过上下文设置最低镜像标签 {#set-a-minimum-image-tag-via-context}

在任务上下文中设置 `minPodImageTag` 键，可以设置 Pod 模板中第一个容器的最低镜像标签。借此，你可以在比 Overlord 更新的 Druid 构建版本上运行某些任务，例如包含某个修复的构建。无需重启 Overlord。

```json
"context": { "minPodImageTag": "34.0.1" }
```

要启用此功能，请将运行时属性 `druid.indexer.runner.allowTaskImageTagOverride` 设置为 `true`。默认值为 `false`。此功能仅适用于自定义模板 Pod 适配器（`customTemplateAdapter`）。

只有当上下文键中的标签比 Pod 模板中的标签更新时，Druid 才会使用该标签。如果标签相同或更旧，Druid 将使用 Pod 模板中的镜像。此规则与[滚动升级](../../operations/rolling-updates.md)的顺序保持一致：任务必须与 Overlord 运行相同版本，或更新的版本。

Druid 将标签作为版本进行比较。例如：

- `34.0.1` 比 `34.0.0` 更新。
- `34.0.0-hotfix1` 比 `34.0.0` 更新。
- `34.0.0-rc1` 比 `34.0.0` 更旧。

Druid 只会更改标签，镜像仓库地址、仓库名称以及其他容器均不会改变。例如，标签 `34.0.1` 会将镜像 `registry:5000/apache/druid:34.0.0` 更改为 `registry:5000/apache/druid:34.0.1`。

在以下情况下，Druid 会忽略该键并记录警告：

- 属性 `druid.indexer.runner.allowTaskImageTagOverride` 为 `false`。
- 第一个容器的镜像带有摘要（`@sha256:...`），或没有标签。

##### Pod 模板指标维度 {#pod-template-metrics-dimension}

任务 Pod 发出的每个指标都带有一个 `podTemplate` 维度，用于标明该 Pod 运行所用的 Pod 模板，同时还包含已有的 `taskType`、`dataSource`、`taskId` 和 `groupId` 维度。你可以用它按任务类型和 Pod 模板对指标进行分组，例如查看哪些任务类型运行在哪些模板上。

该维度反映的是实际应用到 Pod 上的模板，无论是哪种选择策略或上下文覆盖选中了它。Druid 通过 `DRUID_POD_TEMPLATE` 环境变量将名称传递给 Pod，该变量来源于 Pod 自身的 `task.jobTemplate` 注解；你无需在 Pod 模板中声明它。

该维度要求任务 Pod 的 `druid.extensions.loadList` 中包含 `druid-kubernetes-overlord-extensions`。没有 Pod 模板的任务 Pod（例如由其他任务适配器启动的 Pod）会省略该维度。

#### 在其他命名空间中运行任务 Pod {#running-task-pods-in-another-namespace}

可以将任务 Pod 运行在与 Druid 集群其余部分不同的命名空间中。

如果你运行多个 Druid 集群，并希望为所有任务 Pod 设置专用命名空间，可以对 Overlord 部署的运行时属性进行如下更改：

- `druid.indexer.runner.namespace`：任务 Pod 运行的命名空间。它可以与 Druid 集群的部署命名空间相同，也可以不同。在后一种情况下，你需要定义下面的 `overlordNamespace`。
- `druid.indexer.runner.overlordNamespace`：Overlord 所在的命名空间。当任务调度到不同命名空间时必须定义。
- `druid.indexer.runner.k8sTaskPodNamePrefix`（可选）：自定义字段，用于区分任务 Pod 是由哪个命名空间创建的。更多信息请参见[区分从多个命名空间创建的任务 Pod](#differentiating-task-pods-created-from-multiple-namespaces)。

警告：配置 `druid.indexer.runner.overlordNamespace` 和 `druid.indexer.runner.k8sTaskPodNamePrefix` 时，用户应确保在更改这些值之前停止所有正在运行的任务。否则，Overlord 将丢失对正在运行任务的跟踪，并会重新启动它们。这可能导致数据重复，以及可能出现的元数据不一致问题。

使用自定义模板 Pod 适配器时，Druid 会为 Kubernetes Job 添加 `druid.overlord.namespace` 标签。该标签可帮助 Druid 过滤出属于其他命名空间的 Kubernetes Job。如果你需要在已经运行着来自另一命名空间 `N2` 的任务的命名空间 `N1` 上部署 Druid 集群，请注意将 `druid.indexer.runner.overlordNamespace` 设置为 `druid.indexer.runner.namespace`（即 `N1`）。否则，`N1` 中的集群将会检测到由 `N1` 和 `N2` 两者创建的任务 Pod。

##### 区分从多个命名空间创建的任务 Pod {#differentiating-task-pods-created-from-multiple-namespaces}

当不同 Druid 集群的 Overlord 服务器在不同的 K8S 命名空间中启动任务 Pod 时，很难分辨哪些任务 Pod 是由哪个 Overlord 或 Druid 集群启动的。你可以指定任务名称前缀 `druid.indexer.runner.k8sTaskPodNamePrefix`，将指定的前缀应用于你的集群创建的所有任务 Pod。

配置完成后，你可以通过执行 `kubectl get pods`，或在 Web 控制台的 "Location" 列中查看，观察到名称从 `coordinatorissuedcompactdataso-0e74d5132781cc950eecf04--1-vbx6t` 变为 `yourtaskprefix-0e74d5132781cc950eecf04--1-vbx6t`。

配置 `druid.indexer.runner.k8sTaskPodNamePrefix` 时，请注意以下事项：
- 前缀最多保留 30 个字符，因为 Kubernetes 中任务 Pod 名称的字符上限为 63。
- 特殊字符 `: - . _` 会被忽略。
- 前缀会被转换为小写。
- 配置期间必须停止所有正在运行的任务。否则，Overlord 将丢失对正在运行任务的跟踪，并会重新启动它们。这可能导致数据重复，以及可能出现的元数据不一致问题。

##### 处理 ZooKeeper 问题 {#dealing-with-zookeeper-problems}

在其他命名空间中运行任务 Pod 时，请确保任务 Pod 能够与 ZooKeeper 通信，ZooKeeper 可能与 Overlord 部署在同一命名空间中。如果你使用下文所述的自定义 Pod 模板，可以为任务配置 `druid.zk.service.host`。

##### 处理权限问题 {#dealing-with-permissions}

如果需要在 Kubernetes 命名空间之间进行交互所需的权限，你可以指定一个 kubeconfig 文件，并授予必要的权限。然后可以使用 `KUBECONFIG` 环境变量，让 Overlord 部署找到你的 kubeconfig 文件。更多信息请参见 [Kubernetes 文档](https://kubernetes.io/docs/concepts/configuration/organize-cluster-access-kubeconfig/)。


### 在多个 Kubernetes 集群上运行任务 {#running-tasks-on-multiple-kubernetes-clusters}

你可以配置 Kubernetes 任务运行器，使其跨多个 Kubernetes 集群启动任务。当你希望一个 Druid Overlord 将任务调度到多个 Kubernetes 集群中，同时保持一个 Druid 元数据存储和一个 Druid 摄取控制平面时，这非常有用。

要启用多集群调度，请将 `druid.indexer.runner.type` 设置为 `multik8s`，并至少配置一个 `druid.indexer.runner.clusters` 条目。多集群运行器与单集群 Kubernetes 任务运行器使用相同的任务 Pod 适配器、动态配置、
容量、标签、注解、共享 Informer 模式以及 Pod 模板选择设置。

```properties
druid.indexer.runner.type=multik8s
druid.indexer.task.encapsulatedTask=true

druid.indexer.runner.capacity=20
druid.indexer.runner.namespace=druid-overlord
druid.indexer.runner.clusterSelector.type=leastTask

druid.indexer.runner.clusters[0].name=cluster-a
druid.indexer.runner.clusters[0].taskNamespace=druid-tasks-a
druid.indexer.runner.clusters[0].kubeconfigPath=/etc/druid/kubeconfigs/cluster-a.yaml

druid.indexer.runner.clusters[1].name=cluster-b
druid.indexer.runner.clusters[1].taskNamespace=druid-tasks-b
druid.indexer.runner.clusters[1].kubeconfigPath=/etc/druid/kubeconfigs/cluster-b.yaml
```

运行器会为每个已配置的集群分别创建一个 Kubernetes 客户端和一个底层 Kubernetes 任务运行器。配置的 `capacity` 是所有集群合计的全局上限，而不是每个集群的上限。

使用默认的 `overlordSingleContainer` 适配器或 `overlordMultiContainer` 适配器时，Druid 会从 Overlord 所在的 Kubernetes 集群中读取本地 Overlord Pod 规范，然后在所选目标集群的 `taskNamespace` 中创建任务 Job。请将 `druid.indexer.runner.overlordNamespace`（或 `druid.indexer.runner.namespace`）设置为包含 Overlord Pod 的命名空间。如果两者都未设置，只有在仅存在一个启用的集群条目且该条目未指定 `kubeconfigPath` 时，Druid 才会回退到 `clusters[0].taskNamespace`。如果目标集群与本地 Overlord Pod 所引用的服务账户、Secret、ConfigMap、卷、镜像或 sidecar 不相同，请改用 `customTemplateAdapter`，并为每个目标集群提供有效的 Pod 模板。

如果你使用自定义模板 Pod 适配器，并需要显式的 Job 所有者标签，请为属于同一 Druid 部署的每个集群条目将 `overlordIdentifier` 设置为相同的稳定值：

```properties
druid.indexer.runner.clusters[0].overlordIdentifier=druid-overlord-prod
druid.indexer.runner.clusters[1].overlordIdentifier=druid-overlord-prod
```

#### 集群配置 {#cluster-configuration}

每个 `druid.indexer.runner.clusters[N]` 条目支持以下属性：

| 属性 | 类型 | 描述 | 默认值 | 是否必需 |
| --- | --- | --- | --- | --- |
| `name` | `String` | 集群的可读名称。设置后，Druid 会将此值以 `k8s_cluster` 的形式添加到任务上下文标签中。请使用唯一的名称，以确保 Pod 模板选择和运维日志不产生歧义。 | `null` | 否 |
| `taskNamespace` | `String` | 该集群中任务 Pod 和 Job 运行所在的 Kubernetes 命名空间。 | - | 是 |
| `kubeconfigPath` | `String` | Druid 用于连接该集群的 kubeconfig 文件路径。若省略，Druid 将使用 Overlord 进程可用的默认 Kubernetes 客户端配置。 | `null` | 否 |
| `overlordIdentifier` | 有效的 Kubernetes 标签值 | 通过自定义模板 Pod 适配器创建的 Job 的逻辑所有者标识符。Druid 会将其写入 `druid.overlord.namespace` Kubernetes Job 标签，并在列出 Job 时使用它，因此底层运行器只能看到具有相同标识符的 Job。当多个 Druid 集群或多个已配置的运行器可能共享同一个 Kubernetes 任务命名空间时，请设置此项。 | `null` | 否 |
| `disabled` | `boolean` | 阻止 Druid 在该集群上调度新任务。Druid 仍会启动底层运行器，以便监控集群中已存在的任务。至少必须有一个已配置的集群处于启用状态。 | `false` | 否 |

`overlordIdentifier` 是用户定义的值。它不是 Kubernetes 集群名称，也无需与 Overlord 服务名称一致。请将其视为任务 Job 的稳定所有者标签。由于 Druid 会将该值直接写入 Kubernetes 标签，因此它必须符合 Kubernetes 标签值规则：最多 63 个字符，以字母数字字符开头和结尾，中间只能包含字母数字字符、`-`、`_` 和 `.`。当每个已配置的集群使用独立的 Kubernetes 集群或独立的 `taskNamespace` 时，通常可以省略此项。如果来自不同 Druid 部署或不同多集群运行器条目的 Job 可能会出现在同一命名空间中并带有相同的 `druid.k8s.peons` 标签，则应配置此项。对于跨多个 Kubernetes 集群的单个 Druid 部署，请为每个集群条目使用相同的 `overlordIdentifier` 值。

#### 集群选择 {#cluster-selection}

多集群运行器使用 `druid.indexer.runner.clusterSelector.type` 在已启用的集群中进行选择。

| 值 | 描述 |
| --- | --- |
| `roundrobin` | 按顺序选择已启用的集群。这是默认值。 |
| `random` | 随机选择一个已启用的集群。 |
| `leastTask` | 从已知任务数最少的已启用集群中进行选择。如果多个集群的任务数相同，Druid 会随机选择其中一个。 |

#### 按集群选择 Pod 模板 {#pod-template-selection-by-cluster}

当所选集群配置了 `name` 时，Druid 会将集群名称以 `k8s_cluster` 的形式添加到任务上下文标签中。你可以将此标签与 `selectorBased` [Pod 模板选择](#pod-template-selection)策略结合使用，为每个 Kubernetes 集群选择不同的 Pod 模板。

```json
{
  "type": "default",
  "podTemplateSelectStrategy": {
    "type": "selectorBased",
    "selectors": [
      {
        "selectionKey": "cluster-a-template",
        "context.tags": { "k8s_cluster": ["cluster-a"] }
      },
      {
        "selectionKey": "cluster-b-template",
        "context.tags": { "k8s_cluster": ["cluster-b"] }
      }
    ]
  }
}
```

使用相同的 `selectionKey` 值配置对应的 Pod 模板：

```properties
druid.indexer.runner.k8s.podTemplate.base=/path/to/basePodSpec.yaml
druid.indexer.runner.k8s.podTemplate.cluster-a-template=/path/to/cluster-a-podSpec.yaml
druid.indexer.runner.k8s.podTemplate.cluster-b-template=/path/to/cluster-b-podSpec.yaml
```

#### 权限 {#permissions}

Overlord 进程必须能够读取每个已配置的 kubeconfig 文件。每个 kubeconfig 都必须授予对该集群 `taskNamespace` 中 Job 和 Pod 的创建、列出、监听、获取和删除权限。如果你使用 `overlordSingleContainer` 或 `overlordMultiContainer`，Overlord 进程可用的本地 Kubernetes 凭据还必须能够从 `druid.indexer.runner.overlordNamespace` 或 `druid.indexer.runner.namespace` 获取 Overlord Pod。如果你启用了 `druid.indexer.runner.useK8sSharedInformers`，每个已配置的集群还会针对其 `taskNamespace` 启动共享 Informer。

### 属性 {#properties}
| 属性 | 类型 | 描述 | 默认值 | 是否必需 |
| --- | --- | --- | --- | --- |
| `druid.indexer.runner.namespace` | `String` | 对于单集群 `k8s` 运行器，即任务 Pod 运行的命名空间。对于 `multik8s`，`clusters[N].taskNamespace` 控制任务 Job 的运行位置，此属性仅在使用 `overlordSingleContainer` 或 `overlordMultiContainer` 读取本地 Overlord Pod 规范时作为回退命名空间使用。 | - | `k8s` 时为是；`multik8s` 时为否 |
| `druid.indexer.runner.overlordNamespace` | `String` | 如果 Overlord 和任务 Pod 运行在不同的命名空间中，请指定 Overlord 所在的命名空间。对于使用 `overlordSingleContainer` 或 `overlordMultiContainer` 的 `multik8s`，Druid 使用此命名空间读取本地 Overlord Pod 规范。使用自定义模板 Pod 适配器时，Druid 使用此命名空间进行 Job 所有权标签和过滤。 <br /> 警告：更改此属性前需要停止 Druid 中所有正在运行的任务。否则将导致数据重复和元数据不一致。 | `""` | 否 |
| `druid.indexer.runner.k8sTaskPodNamePrefix` | `String` |  如果你希望任务名称包含更易读的前缀，请使用此属性。最多 30 个字符。特殊字符 `: - . _` 会被忽略。 <br /> 警告：更改此属性前需要停止 Druid 中所有正在运行的任务。否则将导致数据重复和元数据不一致。 | `""` | 否 |
| `druid.indexer.runner.debugJobs` | `boolean` | 布尔标志，用于禁止在任务完成后清理 K8s Job。 | False | 否 |
| `druid.indexer.runner.sidecarSupport` | `boolean` | 已弃用，请改为通过运行时属性 `druid.indexer.runner.k8s.adapter.type: overlordMultiContainer` 指定适配器类型。如果你的 Overlord Pod 带有 sidecar，此设置会尝试以与 Overlord Pod 相同的 sidecar 启动任务。 | False | 否 |
| `druid.indexer.runner.primaryContainerName` | `String` | 如果使用 sidecar 运行，`primaryContainerName` 应为 Druid 容器的名称，例如 `druid-overlord`。 | `podSpec` 列表中的第一个容器 | 否 |
| `druid.indexer.runner.kubexitImage` | `String` | 使用 kubexit 项目在主 Pod 完成时帮助关闭 sidecar。否则，带有 sidecar 的 Job 将永远不会终止。 | karlkfi/kubexit:latest | 否 |
| `druid.indexer.runner.disableClientProxy` | `boolean` | 如果你有全局 http(s) 代理并希望绕过它，请使用此属性。 | false | 否 |
| `druid.indexer.runner.maxTaskDuration` | `Duration` | 任务在被终止前允许运行的最长时间。 | `PT4H` | 否 |
| `druid.indexer.runner.taskCleanupDelay` | `Duration` | Job 在从 K8s 中被回收之前保留的时长。 | `P2D` | 否 |
| `druid.indexer.runner.taskCleanupInterval` | `Duration` | 检查待回收 Job 的频率。 | `PT10M` | 否 |
| `druid.indexer.runner.taskJoinTimeout` | `Duration` | 启动时收集已有任务元数据的超时时间。 | `PT1M` | 否 |
| `druid.indexer.runner.k8sjobLaunchTimeout` | `Duration` | 等待启动 K8s 任务的时长，超时后将该任务标记为失败。在资源受限的集群上，启动可能需要一些时间。 | `PT1H` | 否 |
| `druid.indexer.runner.javaOptsArray` | `JsonArray` | 任务的 Java 选项。 | `-Xmx1g` | 否 |
| `druid.indexer.runner.labels` | `JsonObject` | 要添加到 peon Pod 的额外标签。 | `{}` | 否 |
| `druid.indexer.runner.annotations` | `JsonObject` | 要添加到 peon Pod 的额外注解。 | `{}` | 否 |
| `druid.indexer.runner.peonMonitors` | `JsonArray` | 覆盖 `druid.monitoring.monitors`。如果不希望从 Overlord 继承监控器，请使用此属性。 | `[]` | 否 |
| `druid.indexer.runner.graceTerminationPeriodSeconds` | `Long` | 收到 SIGTERM 后，等待容器生命周期钩子完成的秒数。如果希望任务持有锁的时间更短，请设置较小的值。 | `PT30S`（K8s 默认值） | 否 |
| `druid.indexer.runner.capacity` | `Integer` | 可以发送到 Kubernetes 的并发 Job 数量。如果已设置动态配置值，则会覆盖此值。 | `2147483647` | 否 |
| `druid.indexer.runner.cpuCoreInMicro` | `Integer` | 任务的 CPU 微核数。 | `1000` | 否 |
| `druid.indexer.runner.logSaveTimeout` | `Duration` | 执行摄取任务的 peon 会尽力将 Pod 日志从 `k8s` 持久化到持久化任务日志存储中。该超时可确保 `k8s` 连接问题不会导致 Pod 无限期挂起，从而阻塞 Overlord 操作。如果在日志保存之前超时，这些日志将无法在 Druid 中查看。 | `PT300S` | 否 |
| `druid.indexer.runner.useK8sSharedInformers` | `boolean` | 是否使用共享 Informer 监听 Pod/Job 的变化。这对 Kubernetes API 服务器更高效，但可能会在 Overlord 中占用更多内存。 | `false` | 否 |
| `druid.indexer.runner.k8sSharedInformerResyncPeriod` | `Duration` | 使用共享 Informer 时，控制 Informer 与 Kubernetes API 服务器重新同步的频率。这可以防止遗漏变更事件，使 Informer 缓存保持整洁和准确。 | `PT300S` | 否 |
| `druid.indexer.runner.advertisedPlaintextPort` | `Integer` | 在任务位置中上报的明文端口，适用于其他服务必须访问任务 Pod 上非 peon 监听端口的情况，例如任务 Pod 中的 sidecar 代理位于 peon 前面进行监听。任务 Pod 不通过服务发现访问，因此 `druid.advertisedPlaintextPort` 对它们不适用。未设置或非正数时，使用 peon 自身的端口。 | `8100` | 否 |
| `druid.indexer.runner.allowTaskImageTagOverride` | `boolean` | 允许任务使用 `minPodImageTag` 任务上下文键中的较新标签，替换 Pod 模板中第一个容器的镜像标签。仅适用于自定义模板 Pod 适配器。 | `false` | 否 |
| `druid.indexer.runner.clusterSelector.type` | `String`（`roundrobin`、`random`、`leastTask`） | 仅当 `druid.indexer.runner.type` 为 `multik8s` 时适用。用于选择由哪个已启用的 Kubernetes 集群接收下一个任务的策略。 | `roundrobin` | 否 |
| `druid.indexer.runner.clusters[N].name` | `String` | 仅当 `druid.indexer.runner.type` 为 `multik8s` 时适用。集群 `N` 的可读名称。设置后，Druid 会将此值以 `k8s_cluster` 的形式添加到任务上下文标签中。 | `null` | 否 |
| `druid.indexer.runner.clusters[N].taskNamespace` | `String` | 仅当 `druid.indexer.runner.type` 为 `multik8s` 时适用。集群 `N` 中任务 Pod 和 Job 运行所在的 Kubernetes 命名空间。 | - | 是 |
| `druid.indexer.runner.clusters[N].kubeconfigPath` | `String` | 仅当 `druid.indexer.runner.type` 为 `multik8s` 时适用。集群 `N` 的 kubeconfig 文件路径。若省略，Druid 将使用 Overlord 进程可用的默认 Kubernetes 客户端配置。 | `null` | 否 |
| `druid.indexer.runner.clusters[N].overlordIdentifier` | 有效的 Kubernetes 标签值 | 仅当 `druid.indexer.runner.type` 为 `multik8s` 时适用。通过自定义模板 Pod 适配器创建的 Job 的逻辑所有者标识符。Druid 会将其写入 `druid.overlord.namespace` Kubernetes Job 标签，并在列出 Job 时使用它。对于属于同一 Druid 部署的集群条目，请使用相同的值。当多个 Druid 集群或多个已配置的运行器可能共享同一个 Kubernetes 任务命名空间时，请设置此项。 | `null` | 否 |
| `druid.indexer.runner.clusters[N].disabled` | `boolean` | 仅当 `druid.indexer.runner.type` 为 `multik8s` 时适用。阻止 Druid 在集群 `N` 上调度新任务，同时继续监控该集群上已有的任务。 | `false` | 否 |

### 新增指标 {#metrics-added}

|指标|描述|维度|正常值|
|------|-----------|----------|------------|
| `k8s/peon/startup/time` | 表示 peon Pod 启动所用的毫秒数。 | `dataSource`、`taskId`、`taskType`、`groupId`、`taskStatus`、`tags` |视情况而定|

### 注意事项 {#gotchas}

- 除任务 Pod 外，属于同一 Druid 集群的所有 Druid Pod 必须位于同一个 Kubernetes 命名空间中。

- 必须为 Overlord 的服务账户配置角色绑定，以提供与 Kubernetes 交互所需的权限。示例规范如下：

```yaml
kind: Role
apiVersion: rbac.authorization.k8s.io/v1
metadata:
  namespace: <druid-namespace>
  name: druid-k8s-task-scheduler
rules:
  - apiGroups: ["batch"]
    resources: ["jobs"]
    verbs: ["get", "watch", "list", "delete", "create"]
  - apiGroups: [""]
    resources: ["events", "pods", "pods/log"]
    verbs: ["get", "watch", "list", "delete", "create"]
---
kind: RoleBinding
apiVersion: rbac.authorization.k8s.io/v1
metadata:
  name: druid-k8s-binding
  namespace: <druid-namespace>
subjects:
  - kind: ServiceAccount
    name: <druid-overlord-k8s-service-account>
    namespace: <druid-namespace>
roleRef:
  kind: Role
  name: druid-k8s-task-scheduler
  apiGroup: rbac.authorization.k8s.io
```

## 从 Middle Manager/Kubernetes 迁移，以及 Worker 任务运行器 {#migration-kubernetes-and-worker-task-runner}
:::info
此功能仅从 Druid 28 开始提供。如果你需要滚动升级以启用基于 Kubernetes 的摄取，请先将集群升级到 Druid 28，然后再应用本节中提到的 Overlord 配置。
:::

如果你的集群中任务运行在 Middle Manager 或 Indexer 上，并且希望零停机迁移到无 MM 的摄取，无 MM 摄取系统能够以迁移模式运行：它会读取 Middle Manager/Indexer 和 Kubernetes 上的任务，并将任务写入 Middle Manager 或 Kubernetes。

为此，请设置以下属性。
`druid.indexer.runner.type: k8sAndWorker`（而不是 `druid.indexer.runner.type: k8s`）

### 其他配置 {#additional-configurations}

|属性| 类型 |描述|默认值|是否必需|
|--------|-----------------|-----------|-------|--------|
|`druid.indexer.runner.k8sAndWorker.runnerStrategy.type`| `String`（例如 `k8s`、`worker`、`taskType`）| 定义任务运行器选择的策略。 |`k8s`|否|
|`druid.indexer.runner.k8sAndWorker.runnerStrategy.workerType`| `String`（例如 `httpRemote`）| 指定要使用的 Worker 任务运行器的变体。|`httpRemote`|否|
| **对于 `taskType` 运行器策略：**|||||
|`druid.indexer.runner.k8sAndWorker.runnerStrategy.taskType.default`| `String`（例如 `k8s`、`worker`） | 指定在没有任何覆盖规则适用时使用的默认运行器。此设置可确保始终有可用的回退运行器。|无|否|
|`druid.indexer.runner.k8sAndWorker.runnerStrategy.taskType.overrides`| `JsonObject`（例如 `{"index_kafka": "worker"}`）| 为任务类型定义运行器类型的特定覆盖规则。每个条目将一个任务类型设置为特定的运行器，可以精细控制。 |`{}`|否|

### 实验性 Fabric8 HTTP 客户端配置 {#experimental-fabric8-http-client-configurations}

:::warning

本节为实验性内容，可能会发生变化。Druid 开发者社区计划在未来选定一个稳定的默认 HTTP 客户端及其配置，以简化配置和分发打包。这意味着并非所有暴露的 HTTP 客户端及其配置都将获得长期支持。如果你选择使用此实验性配置，请向 Druid 开发者社区（[GitHub Issue](https://github.com/apache/druid/issues/18629) ... Apache 邮件列表：`dev@druid.apache.org`）反馈你的使用体验，以帮助指导我们的长期决策。

:::

该扩展使用 [fabric8 KubernetesClient](https://github.com/fabric8io/kubernetes-client) 与 Kubernetes API 服务器通信。该客户端会使用可插拔的 HTTP 客户端库创建底层 HTTP 客户端。默认情况下，客户端为 [vert.x](https://github.com/fabric8io/kubernetes-client/tree/main/httpclient-vertx)。旧的默认值为 [okhttp](https://github.com/fabric8io/kubernetes-client/tree/main/httpclient-okhttp)。

|属性| 类型 |描述| 默认值 |是否必需|
|--------|-----------------|-----------|---------|--------|
|`druid.indexer.runner.k8sAndWorker.http.httpClientType`|`String`（例如 `okhttp`、`vertx`、`javaStandardHttp`）|指定 Worker 任务运行器用于与 Worker 节点通信的 HTTP 客户端库。|`vertx`|否|

#### vert.x HTTP 客户端 {#vert-x-http-client}

|属性| 类型 |描述| 默认值 |是否必需|
|--------|-----------------|-----------|---------|--------|
|`druid.indexer.runner.k8sAndWorker.http.vertx.workerPoolSize`|`Integer`|...|20|否|
|`druid.indexer.runner.k8sAndWorker.http.vertx.eventLoopPoolSize`|`Integer`|...|`2 * CPU 核数`|否|
|`druid.indexer.runner.k8sAndWorker.http.vertx.internalBlockingPoolSize`|`Integer`|...|20|否|

##### `WebClientOptions` 透传 {#webclientoptions-pass-through}

vert.x HTTP 客户端还支持对底层 Vert.x [`WebClientOptions`](https://vertx.io/docs/apidocs/io/vertx/ext/web/client/WebClientOptions.html) 对象（它继承自 [`HttpClientOptions`](https://vertx.io/docs/apidocs/io/vertx/core/http/HttpClientOptions.html)）上的任意属性进行通用透传。这让运维人员无需新增 Druid 配置项，即可完全控制连接池行为、超时以及其他底层 HTTP 客户端设置。

使用前缀 `druid.indexer.runner.k8sAndWorker.http.vertx.webClientOptions.<propertyName>` 设置属性，其中 `<propertyName>` 与 `WebClientOptions` 上对应的 setter 相匹配（例如，`setMaxPoolSize` 对应 `maxPoolSize`）。

**调整 keep-alive 超时**

这种透传在以下环境中特别有用：中间网络组件（例如 AWS ALB 或服务网格 sidecar）会在客户端预期之前关闭空闲连接。发生这种情况时，客户端可能会尝试复用服务器已经关闭的连接，从而导致意外的连接错误。

为缓解此问题，请将客户端的 keep-alive 和空闲超时设置为**低于**网络路径中最短服务端超时的值。例如，如果你的 AWS ALB 空闲超时为 60 秒（默认值），将客户端设置为 30 秒可确保客户端在服务端之前淘汰空闲连接：

```properties
druid.indexer.runner.k8sAndWorker.http.vertx.webClientOptions.keepAliveTimeout=30
druid.indexer.runner.k8sAndWorker.http.vertx.webClientOptions.idleTimeout=30
```

**常用属性**

|属性|类型|描述|默认值|
|--------|----|-----------|-------|
|`keepAliveTimeout`|`Integer`|空闲 HTTP keep-alive 连接在被客户端关闭前保留的秒数。|`60`|
|`idleTimeout`|`Integer`|连接可保持空闲而不被关闭的秒数。与 `keepAliveTimeout` 配合使用，作为通用的安全兜底。|`0`（禁用）|
|`maxPoolSize`|`Integer`|每个端点在连接池中的最大连接数。|`5`|
|`connectTimeout`|`Integer`|建立新连接时等待的毫秒数。|`60000`|
|`poolCleanerPeriod`|`Integer`|连接池清理扫描之间的毫秒数，用于淘汰超过上述超时的连接。|`1000`|

任何在 `WebClientOptions` 或其父类（`HttpClientOptions`、`ClientOptionsBase`、`TCPSSLOptions`、`NetworkOptions`）上具有公开 setter 的属性，都可以通过此机制进行设置。

#### OkHttp 客户端 {#okhttp-client}

|属性| 类型 |描述| 默认值 |是否必需|
|--------|-----------------|-----------|---------|--------|
|`druid.indexer.runner.k8sAndWorker.http.okhttp.useCustomDispatcherExecutor`|`Boolean`|指示 okhttp 客户端是否使用自定义线程池来分派 HTTP 请求的标志|false|否|
|`druid.indexer.runner.k8sAndWorker.http.okhttp.coreWorkerThreads`|`Integer`|即使处于空闲状态，线程池中也保留的线程数。仅当 `useCustomDispatcherExecutor` 为 true 时适用。|50|否|
|`druid.indexer.runner.k8sAndWorker.http.okhttp.maxWorkerThreads`|`Integer`|okhttp 客户端请求分派器自定义线程池中的最大线程数。必须大于或等于 `druid.indexer.runner.k8sAndWorker.http.okhttp.coreWorkerThreads`。仅当 `useCustomDispatcherExecutor` 为 true 时适用。|`druid.indexer.runner.k8sAndWorker.http.okhttp.coreWorkerThreads`|否|
|`druid.indexer.runner.k8sAndWorker.http.okhttp.workerThreadKeepAliveTime`|`Long`|工作线程池中非核心线程的空闲超时时间，单位为秒。仅当 `useCustomDispatcherExecutor` 为 true 时适用。|60|否|

#### 原生 Java HTTP 客户端 {#native-java-http-client}

|属性| 类型 |描述| 默认值 |是否必需|
|--------|-----------------|-----------|---------|--------|
|`druid.indexer.runner.k8sAndWorker.http.javaStandardHttp.coreWorkerThreads`|`Integer`|即使处于空闲状态，线程池中也保留的线程数。|20|否|
|`druid.indexer.runner.k8sAndWorker.http.javaStandardHttp.maxWorkerThreads`|`Integer`|工作线程池中的最大线程数。|20|否|
|`druid.indexer.runner.k8sAndWorker.http.javaStandardHttp.workerThreadKeepAliveTime`|`Long`|工作线程池中非核心线程的空闲超时时间，单位为秒。|60|否|
