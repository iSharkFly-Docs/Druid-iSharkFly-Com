---
title: "HTTP 压缩"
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

# HTTP 压缩

Apache&circledR; Druid 支持 HTTP 请求解压缩和响应压缩。要使用此功能，需要设置 HTTP 请求头 `Content-Encoding:gzip` 和 `Accept-Encoding:gzip`。

|属性|描述|默认值|
|--------|-----------|-------|
|`druid.server.http.compressionLevel`|压缩级别。取值范围为 [-1,9]，-1 表示默认级别，0 表示不压缩。|-1（默认压缩级别）|
|`druid.server.http.inflateBufferSize`|gzip 解码器使用的缓冲区大小。设置为 0 可禁用请求解压缩。|4096|
