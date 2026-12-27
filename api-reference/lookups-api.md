---
title: "Lookups API"
sidebar_label: "Lookups"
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

# Lookups API

本文档介绍用于配置、更新、获取和管理 Apache&circledR; Druid 中 lookup 的 API 端点。

## 配置 lookup {#configure-lookups}

### 批量更新 {#bulk-update}

通过向 `/druid/coordinator/v1/lookups/config` 发送 JSON 对象，可以批量更新 lookup。该 JSON 对象的格式如下：

```json
{
    "<tierName>": {
        "<lookupName>": {
          "version": "<version>",
          "lookupExtractorFactory": {
            "type": "<someExtractorFactoryType>",
            "<someExtractorField>": "<someExtractorValue>"
          }
        }
    }
}
```

注意，"version" 是用户指定的任意字符串。在更新已有的 lookup 时，用户需要指定一个字典序更大的 version。

例如，配置可能如下所示：

```json
{
  "__default": {
    "country_code": {
      "version": "v0",
      "lookupExtractorFactory": {
        "type": "map",
        "map": {
          "77483": "United States"
        }
      }
    },
    "site_id": {
      "version": "v0",
      "lookupExtractorFactory": {
        "type": "cachedNamespace",
        "extractionNamespace": {
          "type": "jdbc",
          "connectorConfig": {
            "createTables": true,
            "connectURI": "jdbc:mysql:\/\/localhost:3306\/druid",
            "user": "druid",
            "password": "diurd"
          },
          "table": "lookupTable",
          "keyColumn": "country_id",
          "valueColumn": "country_name",
          "tsColumn": "timeColumn"
        },
        "firstCacheTimeout": 120000,
        "injective": true
      }
    },
    "site_id_customer1": {
      "version": "v0",
      "lookupExtractorFactory": {
        "type": "map",
        "map": {
          "847632": "Internal Use Only"
        }
      }
    },
    "site_id_customer2": {
      "version": "v0",
      "lookupExtractorFactory": {
        "type": "map",
        "map": {
          "AHF77": "Home"
        }
      }
    }
  },
  "realtime_customer1": {
    "country_code": {
      "version": "v0",
      "lookupExtractorFactory": {
        "type": "map",
        "map": {
          "77483": "United States"
        }
      }
    },
    "site_id_customer1": {
      "version": "v0",
      "lookupExtractorFactory": {
        "type": "map",
        "map": {
          "847632": "Internal Use Only"
        }
      }
    }
  },
  "realtime_customer2": {
    "country_code": {
      "version": "v0",
      "lookupExtractorFactory": {
        "type": "map",
        "map": {
          "77483": "United States"
        }
      }
    },
    "site_id_customer2": {
      "version": "v0",
      "lookupExtractorFactory": {
        "type": "map",
        "map": {
          "AHF77": "Home"
        }
      }
    }
  }
}
```

映射中的所有条目都会更新已有条目，不会删除任何条目。

### 更新 lookup {#update-lookup}

向 `/druid/coordinator/v1/lookups/config/{tier}/{id}` 发送 `POST` 请求，可以创建或更新特定的 lookup extractor factory。

例如，向 `/druid/coordinator/v1/lookups/config/realtime_customer1/site_id_customer1` 发送的 POST 请求可能包含以下内容：

```json
{
  "version": "v1",
  "lookupExtractorFactory": {
    "type": "map",
    "map": {
      "847632": "Internal Use Only"
    }
  }
}
```

这会使用上述定义替换 `realtime_customer1` 中的 `site_id_customer1` lookup。

每次更新 lookup extractor factory 时，都要分配一个唯一的版本标识符。否则，调用将失败。

### 获取所有 lookup {#get-all-lookups}

向 `/druid/coordinator/v1/lookups/config/all` 发送 `GET` 请求，将返回所有层级中所有已知的 lookup 规范。

### 获取 lookup {#get-lookup}

向 `/druid/coordinator/v1/lookups/config/{tier}/{id}` 发送 `GET` 请求，可以获取特定的 lookup extractor factory。

沿用上面的示例，向 `/druid/coordinator/v1/lookups/config/realtime_customer2/site_id_customer2` 发送 `GET` 请求应返回：

```json
{
  "version": "v1",
  "lookupExtractorFactory": {
    "type": "map",
    "map": {
      "AHF77": "Home"
    }
  }
}
```

### 删除 lookup {#delete-lookup}

向 `/druid/coordinator/v1/lookups/config/{tier}/{id}` 发送 `DELETE` 请求，将从集群中移除该 lookup。如果它是该层级中的最后一个 lookup，则该层级也会被一并删除。

### 删除层级 {#delete-tier}

向 `/druid/coordinator/v1/lookups/config/{tier}` 发送 `DELETE` 请求，将从集群中移除该层级。

### 列出层级名称 {#list-tier-names}

向 `/druid/coordinator/v1/lookups/config` 发送 `GET` 请求，将返回动态配置中已知的层级名称列表。
要发现集群中当前活动的层级（除动态配置中已知的层级外），可以添加参数 `discover=true`，例如 `/druid/coordinator/v1/lookups/config?discover=true`。

### 列出 lookup 名称 {#list-lookup-names}

向 `/druid/coordinator/v1/lookups/config/{tier}` 发送 `GET` 请求，将返回该层级中已知的 lookup 名称列表。

这些端点可用于获取已配置的 lookup 在使用 lookup 的进程（例如 Historical）上的传播状态。

## Lookup 状态 {#lookup-status}

### 列出所有 lookup 的加载状态 {#list-load-status-of-all-lookups}

`GET` `/druid/coordinator/v1/lookups/status`，可选查询参数 `detailed`。

### 列出层级中 lookup 的加载状态 {#list-load-status-of-lookups-in-a-tier}

`GET` `/druid/coordinator/v1/lookups/status/{tier}`，可选查询参数 `detailed`。

### 列出单个 lookup 的加载状态 {#list-load-status-of-single-lookup}

`GET` `/druid/coordinator/v1/lookups/status/{tier}/{lookup}`，可选查询参数 `detailed`。

### 列出所有进程的 lookup 状态 {#list-lookup-state-of-all-processes}

`GET` `/druid/coordinator/v1/lookups/nodeStatus`，可选查询参数 `discover`，用于发现其他 Druid 节点所公布的层级；默认情况下返回所有已配置的 lookup 层级。默认响应还会包括每个节点、每个层级上已加载、正在加载或正在删除的 lookup，并包含完整的 lookup 规范。添加可选查询参数 `detailed=false`，则只包含 lookup 的 "version"，而不包含完整规范。

### 列出层级中进程的 lookup 状态 {#list-lookup-state-of-processes-in-a-tier}

`GET` `/druid/coordinator/v1/lookups/nodeStatus/{tier}`

### 列出单个进程的 lookup 状态 {#list-lookup-state-of-single-process}

`GET` `/druid/coordinator/v1/lookups/nodeStatus/{tier}/{host:port}`

## 内部 API {#internal-api}

Peon、Router、Broker 和 Historical 进程都能够使用 lookup 配置。
这些进程使用一个内部 API 来列出、加载和删除其 lookup，路径从 `/druid/listen/v1/lookups` 开始。
这些接口的返回值约定与集群范围的动态配置相同。以下端点仅用于调试，不应用于其他用途。

### 获取 lookup {#get-lookups}

向进程的 `/druid/listen/v1/lookups` 发送 `GET` 请求，将返回一个 JSON 映射，包含该进程上当前活动的所有 lookup。
返回值是一个将 lookup 名称映射到其 extractor factory 的 JSON 映射。

```json
{
  "site_id_customer2": {
    "version": "v1",
    "lookupExtractorFactory": {
      "type": "map",
      "map": {
        "AHF77": "Home"
      }
    }
  }
}
```

### 获取单个 lookup {#get-lookup-1}

向进程的 `/druid/listen/v1/lookups/some_lookup_name` 发送 `GET` 请求，将返回由 `some_lookup_name` 标识的 lookup 的 LookupExtractorFactory。
返回值为该 factory 的 JSON 表示。

```json
{
  "version": "v1",
  "lookupExtractorFactory": {
    "type": "map",
    "map": {
      "AHF77": "Home"
    }
  }
}
```
