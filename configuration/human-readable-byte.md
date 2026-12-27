---
title: "易读字节数配置参考"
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

# 易读字节数配置参考

本页介绍与字节数相关的配置属性。

这些属性可以通过两种方式配置：
1. 以字节为单位的纯数字
2. 带单位后缀的数字

## 以字节为单位的数字 {#a-number-in-bytes}

假设缓存大小为 3G，则可以按如下方式配置：

```properties
# 3G bytes = 3_000_000_000 bytes
druid.cache.sizeInBytes=3000000000 
```


## 带单位后缀的数字 {#a-number-with-a-unit-suffix}

像上面那样配置较大的数字时，很容易多写或少写 0。Druid 支持更简便的方式，即使用带单位后缀的数字。

假设磁盘容量为 1T，则可以这样配置：

```properties
druid.segmentCache.locations=[{"path":"/segment-cache-00","maxSize":"1t"},{"path":"/segment-cache-01","maxSize":"1200g"}]
```

注意：在上面的示例中，`1t` 和 `1T` 都是可以接受的，因为单位不区分大小写。
此外，数字部分只能是整数。例如，不能将 `1200g` 替换为 `1.2t`。
负数（例如 `-1g`）不被接受。

### 支持的单位 {#supported-units}
在计算机领域，像 `K` 这样的单位存在歧义，它在不同语境下可能表示 1000 或 1024。更多信息请参阅[这里](https://en.wikipedia.org/wiki/Binary_prefix)。

为了明确起见，Druid 中各单位的进制定义如下：

| 单位 | 描述 | 进制 |
|---|---|---|
| K | 千（十进制字节） | 1_000 |
| M | 兆（十进制字节） | 1_000_000 |
| G | 吉（十进制字节） | 1_000_000_000 |
| T | 太（十进制字节） | 1_000_000_000_000 |
| P | 拍（十进制字节） | 1_000_000_000_000_000 |
| Ki | 千（二进制字节） | 1024 |
| Mi  | 兆（二进制字节） | 1024 * 1024 |
| Gi | 吉（二进制字节） | 1024 * 1024 * 1024 |
| Ti  | 太（二进制字节） | 1024 * 1024 * 1024 * 1024 |
| Pi  | 拍（二进制字节） | 1024 * 1024 * 1024 * 1024 * 1024 |
| KiB | 千（二进制字节） | 1024 |
| MiB  | 兆（二进制字节） | 1024 * 1024 |
| GiB | 吉（二进制字节） | 1024 * 1024 * 1024 |
| TiB  | 太（二进制字节） | 1024 * 1024 * 1024 * 1024 |
| PiB  | 拍（二进制字节） | 1024 * 1024 * 1024 * 1024 * 1024 |

单位不区分大小写。`k`、`kib`、`ki`、`KiB`、`Ki`、`kiB` 都是可以接受的。

单位可以紧跟在数字后面，也可以与数字之间加一个空格。例如，`1MiB` 和 `1 MiB` 都是可以接受的。

以下是一些示例：

```properties
# 1G bytes = 1_000_000_000 bytes
druid.cache.sizeInBytes=1g 
```

```properties
# 256MiB bytes = 256 * 1024 * 1024 bytes
druid.cache.sizeInBytes=256MiB 
```

```properties
# 256Mi = 256MiB = 256 * 1024 * 1024 bytes
druid.cache.sizeInBytes=256Mi
```

```properties
# 1 MiB = 1 * 1024 * 1024 bytes, with a space between the number and the unit.
# Don't put the value in quotes, such as "1 MiB", since the quotes become part of the value.
druid.cache.sizeInBytes=1 MiB
```


 
