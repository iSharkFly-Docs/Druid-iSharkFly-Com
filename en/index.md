---
title: "Apache Druid documentation"
---

# Apache Druid 0.21.1 documentation

This is the original English documentation of Apache Druid 0.21.1, imported from the
[apache/druid](https://github.com/apache/druid/tree/druid-0.21.1/docs) repository.
The Chinese translation is available [here](/).

## Getting started

- [Introduction to Apache Druid](/en/design/)
- [Quickstart](/en/tutorials/)
- [Docker](/en/tutorials/docker)
- [Single server deployment](/en/operations/single-server)
- [Clustered deployment](/en/tutorials/cluster)

## Tutorials

- [Loading files natively](/en/tutorials/tutorial-batch)
- [Load from Apache Kafka](/en/tutorials/tutorial-kafka)
- [Load from Apache Hadoop](/en/tutorials/tutorial-batch-hadoop)
- [Querying data](/en/tutorials/tutorial-query)
- [Roll-up](/en/tutorials/tutorial-rollup)
- [Configuring data retention](/en/tutorials/tutorial-retention)
- [Updating existing data](/en/tutorials/tutorial-update-data)
- [Compacting segments](/en/tutorials/tutorial-compaction)
- [Deleting data](/en/tutorials/tutorial-delete-data)
- [Writing an ingestion spec](/en/tutorials/tutorial-ingestion-spec)
- [Transforming input data](/en/tutorials/tutorial-transform-spec)
- [Kerberized HDFS deep storage](/en/tutorials/tutorial-kerberos-hadoop)

## Design

- [Design](/en/design/architecture)
- [Segments](/en/design/segments)
- [Processes and servers](/en/design/processes)
- [Deep storage](/en/dependencies/deep-storage)
- [Metadata storage](/en/dependencies/metadata-storage)
- [ZooKeeper](/en/dependencies/zookeeper)

## Ingestion

- [Ingestion](/en/ingestion/)
- [Data formats](/en/ingestion/data-formats)
- [Schema design tips](/en/ingestion/schema-design)
- [Data management](/en/ingestion/data-management)
- Stream ingestion
  - [Apache Kafka](/en/development/extensions-core/kafka-ingestion)
  - [Amazon Kinesis](/en/development/extensions-core/kinesis-ingestion)
  - [Tranquility](/en/ingestion/tranquility)
  - [Realtime Process](/en/ingestion/standalone-realtime)
- Batch ingestion
  - [Native batch](/en/ingestion/native-batch)
  - [Hadoop-based](/en/ingestion/hadoop)
- [Task reference](/en/ingestion/tasks)
- [Troubleshooting FAQ](/en/ingestion/faq)

## Querying

- [Druid SQL](/en/querying/sql)
- [Native queries](/en/querying/querying)
- [Query execution](/en/querying/query-execution)
- Concepts
  - [Datasources](/en/querying/datasource)
  - [Joins](/en/querying/joins)
  - [Lookups](/en/querying/lookups)
  - [Multi-value dimensions](/en/querying/multi-value-dimensions)
  - [Multitenancy](/en/querying/multitenancy)
  - [Query caching](/en/querying/caching)
  - [Context parameters](/en/querying/query-context)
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
  - [Expressions](/en/misc/math-expr)
  - [Having filters (groupBy)](/en/querying/having)
  - [Sorting and limiting (groupBy)](/en/querying/limitspec)
  - [Sorting (topN)](/en/querying/topnmetricspec)
  - [String comparators](/en/querying/sorting-orders)
  - [Virtual columns](/en/querying/virtual-columns)
  - [Spatial filters](/en/development/geo)

## Configuration

- [Configuration reference](/en/configuration/)
- [Extensions](/en/development/extensions)
- [Logging](/en/configuration/logging)

## Operations

- [Web console](/en/operations/druid-console)
- [Getting started with Apache Druid](/en/operations/getting-started)
- Security
  - [Security overview](/en/operations/security-overview)
  - [User authentication and authorization](/en/operations/security-user-auth)
  - [LDAP auth](/en/operations/auth-ldap)
  - [Password providers](/en/operations/password-provider)
  - [Authentication and Authorization](/en/design/auth)
  - [TLS support](/en/operations/tls-support)
- Performance tuning
  - [Basic cluster tuning](/en/operations/basic-cluster-tuning)
  - [Segment Size Optimization](/en/operations/segment-optimization)
  - [HTTP compression](/en/operations/http-compression)
- [API reference](/en/operations/api-reference)
- [High availability](/en/operations/high-availability)
- [Rolling updates](/en/operations/rolling-updates)
- [Retaining or automatically dropping data](/en/operations/rule-configuration)
- [Metrics](/en/operations/metrics)
- [Alerts](/en/operations/alerts)
- [Working with different versions of Apache Hadoop](/en/operations/other-hadoop)
- Misc
  - [Legacy Management UIs](/en/operations/management-uis)
  - [dump-segment tool](/en/operations/dump-segment)
  - [reset-cluster tool](/en/operations/reset-cluster)
  - [insert-segment-to-db tool](/en/operations/insert-segment-to-db)
  - [pull-deps tool](/en/operations/pull-deps)
  - [Deep storage migration](/en/operations/deep-storage-migration)
  - [Export Metadata Tool](/en/operations/export-metadata)
  - [Metadata Migration](/en/operations/metadata-migration)
  - [Content for build.sbt](/en/operations/use_sbt_to_build_fat_jar)

## Development

- [Developing on Druid](/en/development/overview)
- [Creating extensions](/en/development/modules)
- [JavaScript functionality](/en/development/javascript)
- [Build from source](/en/development/build)
- [Versioning](/en/development/versioning)
- [Experimental features](/en/development/experimental)

## Misc

- [Papers](/en/misc/papers-and-talks)
