---
title: "元数据导出工具"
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

# 元数据导出工具

Druid 提供了一个 `export-metadata` 工具，用于协助迁移集群元数据和深度存储。

该工具会导出以下 Druid 元数据表的内容：

- segments
- rules
- config
- datasource
- supervisors

此外，该工具还可以重写 segments 表各行中的本地深度存储位置描述符，使其指向新的深度存储位置（支持 S3、HDFS 和本地重写路径）。

该工具支持从 Derby 和 PostgreSQL 元数据存储中导出。

该工具有以下限制：

- 如果为迁移深度存储而重写加载规范（load spec），目前仅支持从本地深度存储迁移。

## `export-metadata` 选项 {#export-metadata-options}

`export-metadata` 工具提供以下选项：

### 连接属性 {#connection-properties}

- `--connectURI`：元数据数据库的 URI，例如 Derby 为 `jdbc:derby://localhost:1527/var/druid/metadata.db;create=true`，PostgreSQL 为 `jdbc:postgresql://localhost:5432/druid`
- `--user`：用户名
- `--password`：密码
- `--base`：对应配置中 `druid.metadata.storage.tables.base` 的值，默认为 `druid`。

### 输出路径 {#output-path}

- `--output-path`、`-o`：工具的输出目录。Druid 的 segments、rules、config、datasource 和 supervisors 表的 CSV 文件将写入此目录。

### 导出格式选项 {#export-format-options}

- `--use-hex-blobs`、`-x`：如果设置，BLOB 类型的 payload 列将导出为十六进制字符串。如果要重新导入到 Derby，需要设置此选项。默认为 false。
- `--booleans-as-strings`、`-t`：如果设置，布尔值将写为 "true" 或 "false"，而不是 "1" 和 "0"。如果要重新导入到 Derby，需要设置此选项。默认为 false。

### 深度存储迁移 {#deep-storage-migration}

#### 迁移到 S3 深度存储 {#migration-to-s3-deep-storage}

设置以下选项后，该工具会重写段的加载规范，使其指向新的 S3 深度存储位置。

这可以帮助用户将存储在本地深度存储中的段迁移到 S3。

- `--s3bucket`、`-b`：存放迁移后段的 S3 bucket
- `--s3baseKey`、`-k`：存储迁移后段的 S3 基础 key

将本地深度存储中的段复制到 S3 时，该工具执行的重写要求段的目录结构保持不变。

例如，如果集群的本地深度存储配置如下：

```
druid.storage.type=local
druid.storage.storageDirectory=/druid/segments
```

目标 S3 bucket 为 `migration`、基础 key 为 `example`，那么 `s3://migration/example/` 的内容必须与旧本地文件系统上 `/druid/segments` 的内容完全相同。

#### 迁移到 HDFS 深度存储 {#migration-to-hdfs-deep-storage}

设置以下选项后，该工具会重写段的加载规范，使其指向新的 HDFS 深度存储位置。

这可以帮助用户将存储在本地深度存储中的段迁移到 HDFS。

`--hadoopStorageDirectory`、`-h`：存放迁移后段的 HDFS 路径

将本地深度存储中的段复制到 HDFS 时，该工具执行的重写要求段的目录结构保持不变，但包含冒号（`:`）的目录名除外。

例如，如果集群的本地深度存储配置如下：

```
druid.storage.type=local
druid.storage.storageDirectory=/druid/segments
```

目标 hadoopStorageDirectory 为 `/migration/example`，那么 `hdfs:///migration/example/` 的内容必须与旧本地文件系统上 `/druid/segments` 的内容完全相同。

此外，本地深度存储中的段路径名称包含冒号（`:`），例如：

`wikipedia/2016-06-27T02:00:00.000Z_2016-06-27T03:00:00.000Z/2019-05-03T21:57:15.950Z/1/index.zip`

HDFS 无法存储包含冒号的文件，该工具要求在 HDFS 中将冒号替换为下划线（`_`）。

在本例中，上面本地深度存储中 `/druid/segments` 下的 `wikipedia` 段需要迁移到 HDFS 中 `hdfs:///migration/example/` 下的以下路径：

`wikipedia/2016-06-27T02_00_00.000Z_2016-06-27T03_00_00.000Z/2019-05-03T21_57_15.950Z/1/index.zip`

#### 迁移到新的本地深度存储路径 {#migration-to-new-local-deep-storage-path}

设置以下选项后，该工具会重写段的加载规范，使其指向新的本地深度存储位置。

这可以帮助用户将存储在本地深度存储中的段迁移到新路径（例如新的 NFS 挂载点）。

`--newLocalPath`、`-n`：本地文件系统上存放迁移后段的新路径

将本地深度存储中的段复制到新路径时，该工具执行的重写要求段的目录结构保持不变。

例如，如果集群的本地深度存储配置如下：

```
druid.storage.type=local
druid.storage.storageDirectory=/druid/segments
```

新路径为 `/migration/example`，那么 `/migration/example/` 的内容必须与本地文件系统上 `/druid/segments` 的内容完全相同。

## 运行该工具 {#running-the-tool}

要使用该工具，可以在 Druid 软件包的根目录下运行以下命令。

### 从 Derby 导出 {#exporting-from-derby}

```bash
cd ${DRUID_ROOT}
mkdir -p /tmp/csv
java -classpath "lib/*" -Dlog4j.configurationFile=conf/druid/cluster/_common/log4j2.xml -Ddruid.extensions.directory="extensions" -Ddruid.extensions.loadList=[] org.apache.druid.cli.Main tools export-metadata --connectURI "jdbc:derby://localhost:1527/var/druid/metadata.db;" -o /tmp/csv
```

### 从 PostgreSQL 导出 {#exporting-from-postgresql}

从 PostgreSQL 导出时，必须加载 `postgresql-metadata-storage` 扩展，并将存储类型设置为 `postgresql`：

```bash
cd ${DRUID_ROOT}
mkdir -p /tmp/csv
java -classpath "lib/*" -Dlog4j.configurationFile=conf/druid/cluster/_common/log4j2.xml -Ddruid.extensions.directory="extensions" -Ddruid.extensions.loadList='["postgresql-metadata-storage"]' -Ddruid.metadata.storage.type=postgresql org.apache.druid.cli.Main tools export-metadata --connectURI "jdbc:postgresql://localhost:5432/druid" --user druid --password druid -o /tmp/csv
```

如果集群设置了 `druid.metadata.postgres.dbTableSchema`，也要传入该属性，因为该工具会在配置的 schema 中查找表，默认为 `public`。

在上面的示例命令中：

- `lib` 是 Druid 的 lib 目录
- `extensions` 是 Druid 的扩展目录
- `/tmp/csv` 是输出目录。请确保该目录已存在。

## 导入元数据 {#importing-metadata}

运行该工具后，输出目录中每个导出的表对应一个 `<table-name>.csv` 文件，其中已应用了所有深度存储重写。下面给出了 Derby、MySQL 和 PostgreSQL 的导入命令示例。这些命令要求数据库服务器能够访问 `/tmp/csv` 及其内容；其他方式（例如从客户端文件系统导入）请参阅所用数据库的文档。

### 导入之前 {#before-you-import}

#### 调整列清单 {#adjust-the-column-lists}

无论源表的物理列顺序如何，每个表都按固定的列顺序导出。对于 segments 表，顺序为 `id`、`dataSource`、`created_date`、`start`、`end`、`partitioned`、`version`、`used`、`payload`，后面依次是源表中存在的 `used_status_last_updated`、`indexing_state_fingerprint`、`upgraded_from_segment_id`、`schema_fingerprint` 和 `num_rows`。

请让下面命令中的 segments 列清单与源表完全一致：删除源表中没有的可选列；如果源表有 `schema_fingerprint,num_rows`，就把它们加到末尾。较旧 Druid 版本的 segments 表可能只有前九列。PostgreSQL 命令中的 `FORCE_NULL` 列表也要以同样的方式调整。在 MySQL 命令中，每个可选列都需要在列清单中有一个用户变量，并在 `SET` 中有一个赋值，例如 `@num_rows` 搭配 `SET num_rows=NULLIF(@num_rows,'')`。未被赋值的用户变量会丢弃该值。

#### 同时导入指纹表 {#import-the-fingerprint-tables-as-well}

`druid_segmentSchemas` 和 `druid_indexingStates` 存放段的 `schema_fingerprint` 和 `indexing_state_fingerprint` 所引用的 schema 和索引状态。当源元数据存储中有这两个表时会将其导出，并且必须与 segments 表一起导入，以免导入的段引用不存在的行。`druid_segmentSchemas` 的 `id` 是一个自动生成的标识列，没有任何地方引用它，因此不会被导出，由目标库分配新值。

在运行这两个表的导入命令之前，它们必须已经存在于目标库中。Druid 会在启动时创建它们，[元数据迁移](metadata-migration.md)中介绍的 `metadata-init` 工具也会创建它们。但除非 `druid.centralizedDatasourceSchema.enabled` 为 `true`，否则两者都不会创建 `druid_segmentSchemas`，也不会创建 `druid_segments` 的 `schema_fingerprint` 和 `num_rows` 列，而且 `metadata-init` 不会读取目标集群的运行时属性。因此，只要导出内容中包含这些内容，也就是输出目录中有 `druid_segmentSchemas.csv`，或者 segments CSV 中有这两个额外的列，就要向它传入 `-Ddruid.centralizedDatasourceSchema.enabled=true`。关闭该功能不会删除这个表或这些列，因此即使源集群目前已禁用该功能，仍然可能导出它们。

#### 填充 `used_status_last_updated` {#fill-in-usedstatuslast-updated}

在新建的 segments 表中，Druid 将该列创建为 `NOT NULL`；但对于已有的表，Druid 是将其作为可空列添加的，并且只在被标记为未使用的段上设置它。因此，无论源表没有该列，还是源表有该列但存在 NULL 行，导入都会失败。在这两种情况下，都需要先把该列改为可空，执行导入，然后再填充缺失的值：

```sql
ALTER TABLE druid_segments ALTER COLUMN used_status_last_updated NULL;
-- run the import command for your database here
-- replace <migration-time> with the current UTC time, for example 2026-09-02T19:00:00.000Z
UPDATE druid_segments SET used_status_last_updated = '<migration-time>' WHERE used_status_last_updated IS NULL;
ALTER TABLE druid_segments ALTER COLUMN used_status_last_updated NOT NULL;
```

请使用迁移时的当前 UTC 时间，格式与上面一样采用 ISO 8601，而不要使用 `created_date`。`created_date` 是段发布的时间，而 `used_status_last_updated` 是段变为未使用的时间；一旦未使用的段的未使用时长超过 Kill 任务的 `durationToRetain`，Coordinator 就会将其永久删除，包括从深度存储中删除。如果使用 `created_date`，一个最近才被标记为未使用的旧段会被立即删除。

上面的 `ALTER TABLE` 语法是 Derby 的。在 PostgreSQL 上，请使用 `ALTER COLUMN used_status_last_updated DROP NOT NULL` 和 `SET NOT NULL`；在 MySQL 上，请使用 `MODIFY used_status_last_updated VARCHAR(255) NULL` 和 `MODIFY used_status_last_updated VARCHAR(255) NOT NULL`。

#### 空字段和反斜杠 {#empty-fields-and-backslashes}

NULL 被导出为不带引号的空字段，空字符串则被导出为带引号的空字段（`""`）。需要告诉每种数据库如何读取它们：

- Derby 将不带引号的空字段读取为 NULL，将带引号的空字段读取为空字符串，因此不需要额外处理。
- PostgreSQL 的 `COPY` 会将空字段读取为空字符串，这对于 `num_rows` 等非字符串列会导致失败，因此下面的命令在 `FORCE_NULL` 中列出了可空列。该设置只作用于不带引号的空字段，因此空字符串会被保留下来。
- MySQL 的 `LOAD DATA` 同样会将空字段读取为空字符串，并且对于 `num_rows` 等数值列会将其转为 `0`，因此下面的命令将可空列读入用户变量并应用 `NULLIF`。MySQL 无法区分带引号和不带引号的空字段，因此这类列中的空字符串会变成 NULL。

导出的 CSV 遵循 RFC 4180，其中反斜杠是普通字符。MySQL 的 `LOAD DATA` 默认将其视为转义字符，这会破坏包含反斜杠的 payload 和段 ID，因此下面的命令使用 `ESCAPED BY ''` 将其关闭。

### Derby {#derby}

`SYSCS_IMPORT_DATA` 会将其插入列清单与存储的列名进行匹配，这些列名区分大小写，并且不能加引号。Derby 以大写形式存储元数据表中未加引号的列名，因此下面的列清单使用大写名称。例外是 `end`：它是保留字，Druid 将其创建为带引号的小写标识符，`"END"` 和 `END` 都会因 `XIE08 There is no column named` 而失败。

`DRUID_SUPERVISORS` 和 `DRUID_SEGMENTSCHEMAS` 的 `ID` 是 `GENERATED ALWAYS AS IDENTITY`，Derby 拒绝向其中插入值，因此下面的列清单中不包含它，由 Derby 分配新的 ID。segment schemas 的 CSV 没有 `id`，可以直接导入；supervisors 的 CSV 以 `ID` 开头，需要使用命令之后所示的暂存表。

```sql
CALL SYSCS_UTIL.SYSCS_IMPORT_DATA (null,'DRUID_SEGMENTS','ID,DATASOURCE,CREATED_DATE,START,end,PARTITIONED,VERSION,USED,PAYLOAD,USED_STATUS_LAST_UPDATED,INDEXING_STATE_FINGERPRINT,UPGRADED_FROM_SEGMENT_ID',null,'/tmp/csv/druid_segments.csv',',','"',null,0);

CALL SYSCS_UTIL.SYSCS_IMPORT_DATA (null,'DRUID_RULES','ID,DATASOURCE,VERSION,PAYLOAD',null,'/tmp/csv/druid_rules.csv',',','"',null,0);

CALL SYSCS_UTIL.SYSCS_IMPORT_DATA (null,'DRUID_CONFIG','NAME,PAYLOAD',null,'/tmp/csv/druid_config.csv',',','"',null,0);

CALL SYSCS_UTIL.SYSCS_IMPORT_DATA (null,'DRUID_DATASOURCE','DATASOURCE,CREATED_DATE,COMMIT_METADATA_PAYLOAD,COMMIT_METADATA_SHA1',null,'/tmp/csv/druid_dataSource.csv',',','"',null,0);

CALL SYSCS_UTIL.SYSCS_IMPORT_DATA (null,'DRUID_SEGMENTSCHEMAS','FINGERPRINT,CREATED_DATE,DATASOURCE,PAYLOAD,USED,USED_STATUS_LAST_UPDATED,VERSION',null,'/tmp/csv/druid_segmentSchemas.csv',',','"',null,0);

CALL SYSCS_UTIL.SYSCS_IMPORT_DATA (null,'DRUID_INDEXINGSTATES','FINGERPRINT,CREATED_DATE,DATASOURCE,PAYLOAD,USED,PENDING,USED_STATUS_LAST_UPDATED',null,'/tmp/csv/druid_indexingStates.csv',',','"',null,0);
```

通过暂存表导入 supervisors，暂存表会丢弃导出的 `ID`，由 Derby 生成新的 ID。Druid 按 `ID` 读取 supervisor 规范的最新版本，因此请按导出的 id 顺序插入这些行：

```sql
CREATE TABLE DRUID_SUPERVISORS_IMPORT (ID BIGINT, SPEC_ID VARCHAR(255), CREATED_DATE VARCHAR(255), PAYLOAD BLOB);
CALL SYSCS_UTIL.SYSCS_IMPORT_DATA (null,'DRUID_SUPERVISORS_IMPORT','ID,SPEC_ID,CREATED_DATE,PAYLOAD',null,'/tmp/csv/druid_supervisors.csv',',','"',null,0);
INSERT INTO DRUID_SUPERVISORS (SPEC_ID, CREATED_DATE, PAYLOAD) SELECT SPEC_ID, CREATED_DATE, PAYLOAD FROM DRUID_SUPERVISORS_IMPORT ORDER BY ID;
DROP TABLE DRUID_SUPERVISORS_IMPORT;
```

### MySQL {#mysql}

```sql
LOAD DATA INFILE '/tmp/csv/druid_segments.csv' INTO TABLE druid_segments FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '\"' ESCAPED BY '' (id,dataSource,created_date,start,end,partitioned,version,used,payload,@used_status_last_updated,@indexing_state_fingerprint,@upgraded_from_segment_id) SET used_status_last_updated=NULLIF(@used_status_last_updated,''), indexing_state_fingerprint=NULLIF(@indexing_state_fingerprint,''), upgraded_from_segment_id=NULLIF(@upgraded_from_segment_id,''); SHOW WARNINGS;

LOAD DATA INFILE '/tmp/csv/druid_rules.csv' INTO TABLE druid_rules FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '\"' ESCAPED BY '' (id,dataSource,version,payload); SHOW WARNINGS;

LOAD DATA INFILE '/tmp/csv/druid_config.csv' INTO TABLE druid_config FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '\"' ESCAPED BY '' (name,payload); SHOW WARNINGS;

LOAD DATA INFILE '/tmp/csv/druid_dataSource.csv' INTO TABLE druid_dataSource FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '\"' ESCAPED BY '' (dataSource,created_date,commit_metadata_payload,commit_metadata_sha1); SHOW WARNINGS;

LOAD DATA INFILE '/tmp/csv/druid_supervisors.csv' INTO TABLE druid_supervisors FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '\"' ESCAPED BY '' (id,spec_id,created_date,payload); SHOW WARNINGS;

LOAD DATA INFILE '/tmp/csv/druid_segmentSchemas.csv' INTO TABLE druid_segmentSchemas FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '\"' ESCAPED BY '' (fingerprint,created_date,datasource,payload,used,used_status_last_updated,version); SHOW WARNINGS;

LOAD DATA INFILE '/tmp/csv/druid_indexingStates.csv' INTO TABLE druid_indexingStates FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '\"' ESCAPED BY '' (fingerprint,created_date,dataSource,payload,used,pending,used_status_last_updated); SHOW WARNINGS;
```

supervisors 的导入命令会保留导出的 `id` 值；InnoDB 会将其自增计数器推进到这些值之后，因此不需要重新设置种子。

### PostgreSQL {#postgresql}

在 PostgreSQL 中，payload 列的类型是 `BYTEA`，而 `COPY` 使用 `bytea` 输入语法读取 `BYTEA` 字段，其中反斜杠表示转义序列的开始。导出的 payload 是 JSON 文本，通常包含反斜杠，例如转义的引号或 Windows 深度存储路径，因此直接将它们加载到 `BYTEA` 列中，要么失败，要么悄无声息地改变 payload。

请使用 `--use-hex-blobs`（`-x`）运行导出，使 payload 保持十六进制编码；然后将 CSV 文件加载到 payload 列为 `TEXT` 的暂存表中，再用 `decode(payload, 'hex')` 解码：

```sql
CREATE TEMP TABLE druid_segments_import(id text,dataSource text,created_date text,start text,"end" text,partitioned boolean,version text,used boolean,payload text,used_status_last_updated text,indexing_state_fingerprint text,upgraded_from_segment_id text);
COPY druid_segments_import FROM '/tmp/csv/druid_segments.csv' WITH (FORMAT csv, FORCE_NULL (used_status_last_updated,indexing_state_fingerprint,upgraded_from_segment_id));
INSERT INTO druid_segments(id,dataSource,created_date,start,"end",partitioned,version,used,payload,used_status_last_updated,indexing_state_fingerprint,upgraded_from_segment_id) SELECT id,dataSource,created_date,start,"end",partitioned,version,used,decode(payload,'hex'),used_status_last_updated,indexing_state_fingerprint,upgraded_from_segment_id FROM druid_segments_import;

CREATE TEMP TABLE druid_rules_import(id text,dataSource text,version text,payload text);
COPY druid_rules_import FROM '/tmp/csv/druid_rules.csv' WITH (FORMAT csv);
INSERT INTO druid_rules(id,dataSource,version,payload) SELECT id,dataSource,version,decode(payload,'hex') FROM druid_rules_import;

CREATE TEMP TABLE druid_config_import(name text,payload text);
COPY druid_config_import FROM '/tmp/csv/druid_config.csv' WITH (FORMAT csv);
INSERT INTO druid_config(name,payload) SELECT name,decode(payload,'hex') FROM druid_config_import;

CREATE TEMP TABLE druid_dataSource_import(dataSource text,created_date text,commit_metadata_payload text,commit_metadata_sha1 text);
COPY druid_dataSource_import FROM '/tmp/csv/druid_dataSource.csv' WITH (FORMAT csv);
INSERT INTO druid_dataSource(dataSource,created_date,commit_metadata_payload,commit_metadata_sha1) SELECT dataSource,created_date,decode(commit_metadata_payload,'hex'),commit_metadata_sha1 FROM druid_dataSource_import;

CREATE TEMP TABLE druid_supervisors_import(id text,spec_id text,created_date text,payload text);
COPY druid_supervisors_import FROM '/tmp/csv/druid_supervisors.csv' WITH (FORMAT csv);
INSERT INTO druid_supervisors(id,spec_id,created_date,payload) SELECT id::bigint,spec_id,created_date,decode(payload,'hex') FROM druid_supervisors_import;
-- druid_supervisors.id is a BIGSERIAL, whose sequence must be advanced past the imported ids
SELECT setval(pg_get_serial_sequence('druid_supervisors','id'), (SELECT MAX(id) FROM druid_supervisors));

CREATE TEMP TABLE druid_segmentSchemas_import(fingerprint text,created_date text,datasource text,payload text,used boolean,used_status_last_updated text,version integer);
COPY druid_segmentSchemas_import FROM '/tmp/csv/druid_segmentSchemas.csv' WITH (FORMAT csv);
INSERT INTO druid_segmentSchemas(fingerprint,created_date,datasource,payload,used,used_status_last_updated,version) SELECT fingerprint,created_date,datasource,decode(payload,'hex'),used,used_status_last_updated,version FROM druid_segmentSchemas_import;

CREATE TEMP TABLE druid_indexingStates_import(fingerprint text,created_date text,dataSource text,payload text,used boolean,pending boolean,used_status_last_updated text);
COPY druid_indexingStates_import FROM '/tmp/csv/druid_indexingStates.csv' WITH (FORMAT csv);
INSERT INTO druid_indexingStates(fingerprint,created_date,dataSource,payload,used,pending,used_status_last_updated) SELECT fingerprint,created_date,dataSource,decode(payload,'hex'),used,pending,used_status_last_updated FROM druid_indexingStates_import;
```

暂存表声明的是导出时写入的列；如果源表的可选列不同，请按上文所述调整 segments 的列。只要导出的值需要类型转换或解码，暂存列就使用 `text`，例如 `druid_supervisors` 的 `id`，它在目标表中是 `BIGSERIAL`。
