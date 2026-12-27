---
title: "Apache Druid documentation"
---

# Apache Druid documentation (development version)

This is the original English documentation from the development branch of Apache Druid, at commit
[2b45387ff7](https://github.com/apache/druid/tree/2b45387ff7ffd9f79101d88d170f70c54aff9f26/docs) (2026-12-27).
It may describe features that are not in the latest release, 39.0.0.
The Chinese translation is available [here](/).

- [Introduction to Apache Druid](/en/design/)

## [Getting started](/en/tutorials/)

- [Single server deployment](/en/operations/single-server)
- [Run with Docker](/en/tutorials/docker)
- [Clustered deployment](/en/tutorials/cluster)
- Ingestion tutorials
  - [Load files using SQL](/en/tutorials/tutorial-msq-extern)
  - [Load from Apache Kafka](/en/tutorials/tutorial-kafka)
  - [Aggregate data with rollup](/en/tutorials/tutorial-rollup)
  - [Write an ingestion spec](/en/tutorials/tutorial-ingestion-spec)
  - [Transform input data](/en/tutorials/tutorial-transform)
  - [Convert ingestion spec to SQL](/en/tutorials/tutorial-msq-convert-spec)
- Data management tutorials
  - [Configure data retention](/en/tutorials/tutorial-retention)
  - [Append data](/en/tutorials/tutorial-append-data)
  - [Update data](/en/tutorials/tutorial-update-data)
  - [Compact segments](/en/tutorials/tutorial-compaction)
  - [Deleting data](/en/tutorials/tutorial-delete-data)
  - [Query for latest data](/en/tutorials/tutorial-latest-by)
- Querying tutorials
  - [Query data](/en/tutorials/tutorial-query)
  - [Get to know Query view](/en/tutorials/tutorial-sql-query-view)
  - [Unnesting arrays](/en/tutorials/tutorial-unnest-arrays)
  - [Query from deep storage](/en/tutorials/tutorial-query-deep-storage)
  - [Query for latest data](/en/tutorials/tutorial-latest-by)
  - [Export results](/en/tutorials/tutorial-extern)
- [Theta sketches tutorial](/en/tutorials/tutorial-sketches-theta)
- [JDBC connector tutorial](/en/tutorials/tutorial-jdbc)
- Other tutorials
  - [Kerberized HDFS deep storage](/en/tutorials/tutorial-kerberos-hadoop)

## Design

- [Architecture](/en/design/architecture)
- Services
  - [Coordinator](/en/design/coordinator)
  - [Overlord](/en/design/overlord)
  - [Broker](/en/design/broker)
  - [Router](/en/design/router)
  - [Historical](/en/design/historical)
  - [Middle Manager](/en/design/middlemanager)
  - [Peon](/en/design/peons)
  - [Indexer](/en/design/indexer)
- [Storage](/en/design/storage)
- [Segments](/en/design/segments)
- [Deep storage](/en/design/deep-storage)
- [Metadata storage](/en/design/metadata-storage)
- [ZooKeeper](/en/design/zookeeper)

## [Ingestion](/en/ingestion/)

- Ingestion concepts
  - [Source input formats](/en/ingestion/data-formats)
  - [Input sources](/en/ingestion/input-sources)
  - [Schema model](/en/ingestion/schema-model)
  - [Rollup](/en/ingestion/rollup)
  - [Partitioning](/en/ingestion/partitioning)
  - [Task reference](/en/ingestion/tasks)
- SQL-based batch
  - [SQL-based ingestion](/en/multi-stage-query/)
  - [Key concepts](/en/multi-stage-query/concepts)
  - [Security](/en/multi-stage-query/security)
  - [Examples](/en/multi-stage-query/examples)
  - [Reference](/en/multi-stage-query/reference)
  - [Known issues](/en/multi-stage-query/known-issues)
- Streaming
  - [Streaming ingestion](/en/ingestion/streaming)
  - [Supervisor](/en/ingestion/supervisor)
  - [Apache Kafka ingestion](/en/ingestion/kafka-ingestion)
  - [Amazon Kinesis ingestion](/en/ingestion/kinesis-ingestion)
- Classic batch
  - [JSON-based batch](/en/ingestion/native-batch)
- [Ingestion spec reference](/en/ingestion/ingestion-spec)
- [Schema design tips](/en/ingestion/schema-design)
- [Concurrent append and replace](/en/ingestion/concurrent-append-replace)
- [Troubleshooting FAQ](/en/ingestion/faq)

## [Data management](/en/data-management/)

- [Data updates](/en/data-management/update)
- [Data deletion](/en/data-management/delete)
- [Schema changes](/en/data-management/schema-changes)
- [Compaction](/en/data-management/compaction)
  - [Automatic compaction](/en/data-management/automatic-compaction)
  - [Manual compaction](/en/data-management/manual-compaction)
  - [Cascading reindexing](/en/data-management/cascading-reindexing)

## Querying

- Druid SQL
  - [Overview and syntax](/en/querying/sql)
  - [All functions](/en/querying/sql-functions)
  - [Tips for writing good queries](/en/querying/tips-good-queries)
  - [Query from deep storage](/en/querying/query-from-deep-storage)
  - [SQL data types](/en/querying/sql-data-types)
  - [Operators](/en/querying/sql-operators)
  - [Scalar functions](/en/querying/sql-scalar)
  - [Aggregation functions](/en/querying/sql-aggregations)
  - [Window functions](/en/querying/sql-window-functions)
  - [Array functions](/en/querying/sql-array-functions)
  - [Multi-value string functions](/en/querying/sql-multivalue-string-functions)
  - [JSON functions](/en/querying/sql-json-functions)
  - [SQL query context](/en/querying/sql-query-context)
  - [SQL metadata tables](/en/querying/sql-metadata-tables)
  - [SQL query translation](/en/querying/sql-translation)
  - [JDBC driver](/en/querying/sql-jdbc)
  - [Avatica JDBC driver](/en/querying/sql-jdbc-avatica)
- [Native queries](/en/querying/querying)
- [Query processing](/en/querying/query-processing)
- [Projections](/en/querying/projections)
- [Query execution](/en/querying/query-execution)
- [Dart engine](/en/querying/dart)
- [Troubleshooting](/en/querying/troubleshooting)
- Concepts
  - [Datasources](/en/querying/datasource)
  - [Joins](/en/querying/joins)
  - [Lookups](/en/querying/lookups)
    - [Globally Cached Lookups](/en/querying/lookups-cached-global)
    - [Apache Kafka Lookups](/en/querying/kafka-extraction-namespace)
  - [Multi-value dimensions](/en/querying/multi-value-dimensions)
  - [Arrays](/en/querying/arrays)
  - [Nested columns](/en/querying/nested-columns)
  - [Multitenancy](/en/querying/multitenancy)
  - [Query caching](/en/querying/caching)
  - [Using query caching](/en/querying/using-caching)
  - [Set query context](/en/querying/query-context)
  - [Query context reference](/en/querying/query-context-reference)
  - [Vectorization](/en/querying/vectorization)
- Native query types
  - [Timeseries](/en/querying/timeseriesquery)
  - [TopN](/en/querying/topnquery)
  - [GroupBy](/en/querying/groupbyquery)
  - [Scan](/en/querying/scan-query)
  - [Search](/en/querying/searchquery)
  - [TimeBoundary](/en/querying/timeboundaryquery)
  - [SegmentMetadata](/en/querying/segmentmetadataquery)
  - [DatasourceMetadata](/en/querying/datasourcemetadataquery)
- Native query components
  - [Filters](/en/querying/filters)
  - [Granularities](/en/querying/granularities)
  - [Dimensions](/en/querying/dimensionspecs)
  - [Aggregations](/en/querying/aggregations)
  - [Post-aggregations](/en/querying/post-aggregations)
  - [Expressions](/en/querying/math-expr)
  - [Having filters (groupBy)](/en/querying/having)
  - [Sorting and limiting (groupBy)](/en/querying/limitspec)
  - [Sorting (topN)](/en/querying/topnmetricspec)
  - [String comparators](/en/querying/sorting-orders)
  - [Virtual columns](/en/querying/virtual-columns)
  - [Spatial filters](/en/querying/geo)

## [API reference](/en/api-reference/api-reference)

- HTTP APIs
  - [Druid SQL](/en/api-reference/sql-api)
  - [SQL-based ingestion](/en/api-reference/sql-ingestion-api)
  - [JSON querying](/en/api-reference/json-querying-api)
  - [Sampler](/en/api-reference/sampler-api)
  - [Tasks](/en/api-reference/tasks-api)
  - [Supervisors](/en/api-reference/supervisor-api)
  - [Retention rules](/en/api-reference/retention-rules-api)
  - [Data management](/en/api-reference/data-management-api)
  - [Automatic compaction](/en/api-reference/automatic-compaction-api)
  - [Lookups](/en/api-reference/lookups-api)
  - [Service status](/en/api-reference/service-status-api)
  - [Dynamic configuration](/en/api-reference/dynamic-configuration-api)
  - [Legacy metadata](/en/api-reference/legacy-metadata-api)

## [Configuration](/en/configuration/)

- [Extensions](/en/configuration/extensions)
- [Logging](/en/configuration/logging)

## Operations

- [Automatic compaction](/en/api-reference/automatic-compaction-api)
- [Web console](/en/operations/web-console)
- [Java runtime](/en/operations/java)
- [Durable storage](/en/operations/durable-storage)
- Security
  - [Security overview](/en/operations/security-overview)
  - [User authentication and authorization](/en/operations/security-user-auth)
  - [LDAP auth](/en/operations/auth-ldap)
  - [Password providers](/en/operations/password-provider)
  - [Dynamic Config Providers](/en/operations/dynamic-config-provider)
  - [TLS support](/en/operations/tls-support)
- Performance tuning
  - [Basic cluster tuning](/en/operations/basic-cluster-tuning)
  - [Segment size optimization](/en/operations/segment-optimization)
  - [Mixed workloads](/en/operations/mixed-workloads)
  - [HTTP compression](/en/operations/http-compression)
  - [Automated metadata cleanup](/en/operations/clean-metadata-store)
- Monitoring
  - [Request logging](/en/operations/request-logging)
  - [Metrics](/en/operations/metrics)
  - [Alerts](/en/operations/alerts)
- [High availability](/en/operations/high-availability)
- [Rolling updates](/en/operations/rolling-updates)
- [Using rules to drop and retain data](/en/operations/rule-configuration)
- [Migrate from firehose](/en/operations/migrate-from-firehose-ingestion)
- Misc
  - [dump-segment tool](/en/operations/dump-segment)
  - [reset-cluster tool](/en/operations/reset-cluster)
  - [insert-segment-to-db tool](/en/operations/insert-segment-to-db)
  - [pull-deps tool](/en/operations/pull-deps)
  - [Deep storage migration](/en/operations/deep-storage-migration)
  - [Export Metadata Tool](/en/operations/export-metadata)
  - [Metadata Migration](/en/operations/metadata-migration)

## [Development](/en/development/overview)

- [Creating extensions](/en/development/modules)
- [JavaScript functionality](/en/development/javascript)
- [Build from source](/en/development/build)
- [Versioning](/en/development/versioning)
- [Contribute to Druid docs](/en/development/docs-contribute)
- [Experimental features](/en/development/experimental)

## Release info

- [Release notes](/en/release-info/release-notes)
- [Upgrade notes](/en/release-info/upgrade-notes)
- [Migration guides](/en/release-info/migration-guide)
  - [MVDs to arrays](/en/release-info/migr-mvd-array)
  - [Front-coded dictionaries](/en/release-info/migr-front-coded-dict)
  - [Subquery limit](/en/release-info/migr-subquery-limit)
  - [SQL compliant mode](/en/release-info/migr-ansi-sql-null)

- [Papers](/en/misc/papers-and-talks)
