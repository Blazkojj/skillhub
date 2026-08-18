import fs from 'node:fs';
import path from 'node:path';

// Define the 9 categories and their skills with detailed templates
const DOMAINS = [
  {
    category: 'Frontend',
    tags: ['frontend', 'ui', 'web', 'browser'],
    skills: [
      'react-19-mastery', 'nextjs-app-router', 'vue3-composition-api', 'nuxt3-fullstack', 'svelte5-runes',
      'sveltekit-actions', 'angular18-signals', 'solidjs-reactivity', 'astro-island-architecture', 'tailwind-v4-expert',
      'css-grid-flexbox', 'shadcn-ui-craft', 'radix-ui-accessibility', 'framer-motion-animations', 'gsap-timeline-effects',
      'canvas-2d-rendering', 'threejs-3d-web', 'webgl-shader-craft', 'web-components-lit', 'pwa-service-workers',
      'tanstack-query-v5', 'redux-toolkit-query', 'zustand-state-management', 'jotai-atomic-state', 'recoil-state-tree',
      'react-hook-form-zod', 'formik-yup-validation', 'vite-bundler-craft', 'webpack5-optimization', 'turbopack-nextjs',
      'micro-frontends-federation', 'shadow-dom-encapsulation', 'wcag-22-accessibility', 'core-web-vitals-lcp', 'core-web-vitals-cls',
      'core-web-vitals-inp', 'css-modules-scoped', 'styled-components-v6', 'emotion-css-in-js', 'oklch-color-tokens',
      'fluid-typography-clamp', 'responsive-container-queries', 'web-animation-api', 'view-transitions-api', 'indexeddb-dexie',
      'localstorage-sync', 'web-workers-parallel', 'wasm-rust-frontend', 'electron-desktop-react', 'tauri-v2-svelte',
      'react-native-expo-router', 'flutter-dart-desktop', 'ionic-capacitor-mobile', 'storybook-component-docs', 'design-tokens-dictionary',
      'i18next-localization', 'react-router-v7', 'tanstack-router-react', 'wouter-lightweight-router', 'virtual-list-tanstack',
      'floating-ui-positioning', 'cmdk-command-menu', 'lucide-icons-optimization', 'chartjs-visualization', 'd3-data-graphics',
      'recharts-dashboard', 'visx-d3-react', 'ag-grid-data-table', 'tanstack-table-v8', 'tiptap-rich-text-editor',
      'slatejs-editor-craft', 'monaco-code-editor', 'codemirror-v6-integration', 'pdfjs-document-viewer', 'file-upload-uppy'
    ]
  },
  {
    category: 'Backend',
    tags: ['backend', 'api', 'server', 'node', 'python', 'go', 'rust'],
    skills: [
      'nodejs-async-eventloop', 'expressjs-rest-api', 'fastify-high-throughput', 'nestjs-enterprise-architecture', 'koa-middleware-stack',
      'hono-edge-framework', 'elysia-bun-framework', 'python-312-features', 'fastapi-async-pydantic', 'django-5-orm-drf',
      'flask-lightweight-api', 'tornado-async-web', 'go-122-routing-concurrency', 'gin-gonic-rest', 'fiber-go-express',
      'echo-go-web', 'rust-axum-web', 'rust-actix-web', 'rust-tokio-runtime', 'java-21-virtual-threads',
      'spring-boot-3-microservices', 'quarkus-native-java', 'micronaut-cloud-java', 'csharp-dotnet-8-webapi', 'aspnet-core-minimal-api',
      'ruby-rails-7-hotwire', 'sinatra-ruby-api', 'php-83-modern-features', 'laravel-11-eloquent', 'symfony-7-framework',
      'elixir-phoenix-liveview', 'erlang-otp-actor-model', 'graphql-apollo-server', 'graphql-nexus-schema', 'grpc-protobuf-services',
      'websockets-socketio', 'sse-server-sent-events', 'trpc-end-to-end-typesafe', 'serverless-aws-lambda', 'cloudflare-workers-kv',
      'vercel-edge-functions', 'opentelemetry-tracing-backend', 'pino-structured-logging', 'winston-logger-craft', 'bullmq-redis-jobs',
      'celery-python-tasks', 'arq-async-python-queues', 'asynq-go-background-jobs', 'sidekiq-ruby-jobs', 'rabbitmq-amqp-messaging',
      'apache-kafka-event-streaming', 'nats-messaging-system', 'mqtt-iot-broker', 'stripe-payment-integration', 'paypal-sdk-checkout',
      'auth0-jwt-integration', 'clerk-auth-nextjs', 'supabase-auth-db', 'firebase-admin-sdk', 'algolia-search-indexing',
      'meilisearch-fulltext', 'elasticsearch-cluster-queries', 'typesense-instant-search', 'pdf-generation-puppeteer', 'email-sending-resend-sendgrid',
      'cron-job-scheduler', 'feature-flags-unleash-launchdarkly', 'rate-limiter-redis-sliding', 'idempotency-key-middleware', 'cors-security-headers',
      'graceful-shutdown-handler', 'health-check-liveness-readiness', 'circuit-breaker-resilience', 'bulkhead-pattern-isolation', 'cache-aside-pattern'
    ]
  },
  {
    category: 'Database',
    tags: ['database', 'sql', 'nosql', 'postgres', 'orm'],
    skills: [
      'postgres-schema-design', 'postgres-indexing-gin-gist', 'postgres-jsonb-queries', 'postgres-partitioning-sharding', 'postgres-row-level-security',
      'postgres-wal-replication', 'postgres-connection-pooling-pgbouncer', 'mysql-8-innodb-tuning', 'mysql-query-optimization', 'mariadb-galera-cluster',
      'sqlite-wal-mode-embedded', 'mongodb-document-modeling', 'mongodb-aggregation-pipeline', 'mongodb-change-streams', 'redis-data-structures-hashes-sets',
      'redis-pubsub-channels', 'redis-redlock-distributed-lock', 'redis-sliding-window-rate-limit', 'cassandra-cql-data-modeling', 'scylladb-high-throughput',
      'neo4j-cypher-graph-queries', 'qdrant-vector-database', 'pinecone-vector-search', 'chromadb-embedding-store', 'weaviate-vector-hybrid-search',
      'milvus-unstructured-data-db', 'supabase-realtime-postgres', 'firebase-firestore-queries', 'aws-dynamodb-single-table-design', 'clickhouse-analytics-columnar',
      'duckdb-olap-queries', 'snowflake-data-warehouse-sql', 'google-bigquery-analytics', 'databricks-delta-lake', 'prisma-orm-schema-relations',
      'drizzle-orm-typescript', 'typeorm-entities-migrations', 'sequelize-mysql-postgres', 'sqlalchemy-20-async-python', 'tortoise-orm-async-python',
      'peewee-lightweight-python-orm', 'hibernate-jpa-java', 'entity-framework-core-csharp', 'active-record-rails-orm', 'flyway-database-migrations',
      'liquibase-db-changelog', 'db-zero-downtime-migrations', 'db-acid-isolation-levels', 'db-n-plus-1-prevention', 'db-explain-analyze-profiling',
      'db-soft-delete-pattern', 'db-auditing-trigger-logs', 'db-connection-leak-detection', 's3-object-storage-aws', 'minio-selfhosted-s3',
      'google-cloud-storage-sdk', 'azure-blob-storage-sdk', 'r2-cloudflare-storage', 'backblaze-b2-storage-api', 'ebs-nvme-disk-tuning'
    ]
  },
  {
    category: 'DevOps',
    tags: ['devops', 'docker', 'kubernetes', 'cloud', 'ci-cd'],
    skills: [
      'docker-multistage-builds', 'docker-compose-local-stack', 'dockerfile-security-hardening', 'docker-buildkit-cache', 'k8s-pod-deployment-manifests',
      'k8s-service-ingress-controller', 'k8s-configmap-secret-mounting', 'k8s-horizontal-pod-autoscaler', 'k8s-helm-v3-chart-authoring', 'k8s-kustomize-overlay-config',
      'k8s-istio-service-mesh', 'k8s-cert-manager-letsencrypt', 'k8s-argo-cd-gitops', 'k8s-flux-cd-automation', 'terraform-aws-modules',
      'terraform-gcp-infrastructure', 'terraform-azure-resources', 'terraform-remote-state-s3-dynamo', 'opentofu-open-source-iac', 'ansible-playbook-automation',
      'pulumi-typescript-iac', 'github-actions-workflow-craft', 'github-actions-matrix-builds', 'github-actions-custom-action', 'gitlab-ci-cd-pipeline',
      'circleci-config-orbs', 'jenkins-pipeline-as-code', 'aws-ec2-launch-templates', 'aws-s3-bucket-policies', 'aws-ecs-fargate-containers',
      'aws-eks-kubernetes-cluster', 'aws-lambda-serverless-event', 'aws-api-gateway-v2', 'aws-sqs-sns-pubsub', 'aws-rds-aurora-postgres',
      'aws-iam-least-privilege-roles', 'aws-cloudfront-cdn-edge', 'gcp-cloud-run-serverless', 'gcp-gke-kubernetes-cluster', 'gcp-cloud-functions-v2',
      'gcp-pubsub-event-queues', 'azure-app-service-deploy', 'azure-aks-kubernetes', 'azure-functions-serverless', 'cloudflare-dns-proxy-cdn',
      'cloudflare-workers-kv-r2', 'vercel-deployments-preview', 'netlify-functions-headers', 'nginx-reverse-proxy-ssl', 'caddy-2-auto-https',
      'traefik-v3-ingress-proxy', 'prometheus-metrics-collection', 'grafana-dashboard-craft', 'datadog-apm-tracing', 'new-relic-observability',
      'elk-stack-logstash-kibana', 'fluentbit-log-collector', 'jaeger-distributed-tracing', 'linux-bash-scripting-mastery', 'linux-systemd-service-config',
      'linux-ufw-iptables-firewall', 'linux-ssh-key-hardening', 'powershell-core-7-scripts', 'cron-tab-automation-linux', 'wireguard-vpn-tunnel-setup'
    ]
  },
  {
    category: 'Security',
    tags: ['security', 'owasp', 'auth', 'audit', 'compliance'],
    skills: [
      'owasp-top10-vulnerability-fix', 'secret-scanning-git-hooks', 'jwt-token-security-cookie', 'oauth2-pkce-flow-implementation', 'saml2-sso-okta-integration',
      'rbac-role-based-access-control', 'abac-attribute-based-access', 'cors-origin-policy-hardening', 'csp-content-security-policy', 'xss-prevention-sanitization',
      'csrf-token-cookie-protection', 'sql-injection-prepared-statements', 'ssrf-prevention-url-validator', 'path-traversal-file-sanitizer', 'rate-limiting-ip-user-bucket',
      'ddos-mitigation-cloudflare', 'argon2id-password-hashing', 'bcrypt-salt-rounds-security', 'aes-256-gcm-encryption', 'rsa-4096-asymmetric-crypto',
      'tls-13-ssl-certificate-setup', 'sast-semgrep-code-scanning', 'dast-owasp-zap-scanning', 'dependency-cve-audit-npm-audit', 'zero-trust-architecture-identity',
      'soc2-compliance-logging-audit', 'gdpr-data-privacy-right-to-erasure', 'pci-dss-cardholder-masking', 'hipaa-phi-data-encryption', 'input-validation-zod-joi',
      'output-encoding-html-json', 'http-security-headers-helmet', 'api-key-rotation-vault', 'hashicorp-vault-secret-engine', 'aws-kms-envelope-encryption',
      'gcp-kms-key-management', 'azure-key-vault-integration', 'subresource-integrity-sri', 'clickjacking-frame-ancestors', 'secure-session-deserialization',
      'graphql-query-depth-limiter', 'command-injection-prevention', 'xml-external-entity-xxe-fix', 'insecure-direct-object-reference', 'broken-authentication-lockout',
      'audit-log-tamper-evident', 'penetration-testing-checklist', 'security-txt-vulnerability-disclosure', 'fail2ban-bruteforce-blocker', 'dnssec-domain-protection'
    ]
  },
  {
    category: 'Testing',
    tags: ['testing', 'qa', 'tdd', 'e2e', 'jest', 'pytest'],
    skills: [
      'jest-unit-test-suite', 'vitest-lightning-fast-tests', 'mocha-chai-sinon-stack', 'pytest-fixtures-parametrize', 'junit-5-java-unit-tests',
      'nunit-csharp-test-runner', 'rspec-ruby-behavior-tests', 'go-test-table-driven', 'cargo-test-rust-doc-tests', 'playwright-e2e-page-objects',
      'cypress-e2e-component-test', 'selenium-webdriver-python', 'storybook-visual-test-chromatic', 'tdd-red-green-refactor', 'bdd-cucumber-gherkin-spec',
      'stryker-mutation-testing', 'k6-load-performance-test', 'locust-python-load-test', 'artillery-io-api-benchmark', 'snapshot-testing-react',
      'visual-regression-backstopjs', 'pact-contract-testing-microservices', 'msw-mock-service-worker', 'nock-http-mock-nodejs', 'wiremock-java-http-stub',
      'factory-boy-python-test-data', 'faker-js-mock-data-generator', 'fast-check-property-testing', 'hypothesis-python-property-test', 'coverage-py-80-percent-threshold',
      'istanbul-c8-code-coverage', 'detox-react-native-e2e', 'appium-mobile-automation', 'testing-library-react-hooks', 'testing-library-user-event',
      'cypress-api-testing', 'playwright-api-request-context', 'pytest-asyncio-event-loop', 'testcontainers-postgres-docker', 'wiremock-docker-container',
      'mockk-kotlin-mocking', 'mockito-java-unit-mocking', 'sinon-js-spies-stubs', 'supertest-express-api-test', 'postman-newman-cli-runner'
    ]
  },
  {
    category: 'Architecture',
    tags: ['architecture', 'design-patterns', 'solid', 'ddd', 'microservices'],
    skills: [
      'solid-principles-clean-code', 'hexagonal-architecture-ports-adapters', 'clean-architecture-uncle-bob', 'domain-driven-design-bounded-context', 'event-driven-architecture-pubsub',
      'cqrs-command-query-segregation', 'saga-pattern-orchestration-choreography', 'circuit-breaker-pattern-state', 'bulkhead-isolation-pattern', 'outbox-pattern-reliable-events',
      'event-sourcing-event-store', 'strangler-fig-monolith-migration', 'api-gateway-pattern-routing', 'bff-backend-for-frontend', 'sidecar-pattern-k8s-mesh',
      'ambient-mesh-istio-architecture', 'repository-pattern-data-access', 'unit-of-work-pattern-orm', 'factory-pattern-object-creation', 'singleton-pattern-thread-safe',
      'strategy-pattern-algorithm-swap', 'observer-pattern-pubsub', 'decorator-pattern-wrapper', 'adapter-pattern-interface-bridge', 'facade-pattern-simplified-api',
      'proxy-pattern-lazy-loading', 'builder-pattern-complex-object', 'command-pattern-undo-redo', 'state-pattern-state-machine', 'chain-of-responsibility-pipeline',
      'flyweight-pattern-memory-saving', 'mediator-pattern-event-bus', 'mvc-model-view-controller', 'mvvm-model-view-viewmodel', 'flux-architecture-unidirectional',
      'atomic-design-system-hierarchy', 'micro-services-service-discovery', 'monorepo-pnpm-workspaces', 'monorepo-turborepo-pipeline', 'monorepo-nx-build-system',
      'twelve-factor-app-methodology', 'serverless-first-architecture', 'zero-trust-network-architecture', 'jamstack-decoupled-architecture', 'event-loop-architecture-nonblocking',
      'thread-pool-worker-architecture', 'cqrs-event-sourcing-projection', 'schema-first-api-design', 'contract-first-openapi-spec', 'resilient-retry-exponential-backoff'
    ]
  },
  {
    category: 'AI / LLM',
    tags: ['ai', 'llm', 'rag', 'mcp', 'prompts', 'agents'],
    skills: [
      'mcp-model-context-protocol-tool', 'rag-semantic-chunking-retrieval', 'vector-embedding-ada-002-cohere', 'prompt-engineering-system-directives', 'structured-output-json-schema',
      'langchain-python-agent-chain', 'llamaindex-knowledge-graph', 'dspy-prompt-optimization', 'function-calling-openai-anthropic', 'prompt-injection-guardrails-guard',
      'model-eval-benchmarking-evals', 'pytorch-tensor-operations-gpu', 'tensorflow-keras-model-training', 'scikit-learn-ml-pipeline', 'pandas-dataframe-data-wrangling',
      'polars-fast-dataframe-rust', 'pyspark-bigdata-etl-pipeline', 'apache-airflow-dag-authoring', 'dbt-data-build-tool-models', 'apache-flink-stream-processing',
      'ray-distributed-compute-cluster', 'triton-inference-server-gpu', 'ollama-local-llm-hosting', 'vllm-high-throughput-inference', 'tgi-text-generation-inference',
      'huggingface-transformers-pipeline', 'peft-lora-fine-tuning-llm', 'quantization-gguf-gptq-awq', 'semantic-router-llm-intent', 'langfuse-llm-tracing-analytics',
      'arize-phoenix-llm-observability', 'guardrails-ai-input-output-validation', 'baml-structured-llm-extraction', 'instructor-pydantic-llm-json', 'whisper-speech-to-text-audio',
      'elevenlabs-text-to-speech-voice', 'clip-multimodal-image-embedding', 'tesseract-ocr-image-text-extract', 'duckdb-local-vector-parquet', 'neo4j-graphrag-knowledge-tree',
      'crewai-multiagent-collaboration', 'autogen-multiagent-chat', 'semantic-kernel-microsoft-ai', 'haystack-qa-retrieval-pipeline', 'langgraph-stateful-agent-flow'
    ]
  },
  {
    category: 'Mobile',
    tags: ['mobile', 'react-native', 'flutter', 'ios', 'android'],
    skills: [
      'react-native-expo-router-v3', 'react-native-reanimated-3-fps', 'react-native-gesture-handler-v2', 'react-native-mmkv-fast-storage', 'react-native-flash-list-performance',
      'react-native-nativewind-v4', 'react-native-offline-first-sqlite', 'flutter-3-dart-3-mastery', 'flutter-riverpod-2-state', 'flutter-go-router-navigation',
      'flutter-freezed-immutable-models', 'flutter-custom-painter-canvas', 'swiftui-ios-17-navigation-stack', 'swiftui-observation-framework', 'swift-async-await-concurrency',
      'swift-combine-reactive-framework', 'uikit-programmatic-autolayout', 'kotlin-android-jetpack-compose', 'kotlin-coroutines-flow-state', 'kotlin-multiplatform-kmp-shared',
      'android-room-database-orm', 'android-hilt-dependency-injection', 'tauri-v2-rust-frontend-bridge', 'tauri-system-tray-notification', 'electron-v30-ipc-main-renderer',
      'electron-forge-auto-updater', 'nativescript-angular-vue-mobile', 'capacitor-js-native-plugins', 'cordova-hybrid-app-migration', 'maui-dotnet-cross-platform',
      'mobile-biometric-auth-faceid', 'mobile-push-notifications-apns-fcm', 'mobile-app-store-metadata-aso', 'mobile-deep-linking-universal-links', 'mobile-keychain-keystore-security'
    ]
  }
];

function formatSkillName(id) {
  return id.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function generateSkillMarkdown(id, category, defaultTags) {
  const nameStr = formatSkillName(id);
  const tagList = JSON.stringify([...defaultTags, id.split('-')[0], id.split('-')[1] || 'spec'].slice(0, 4));

  return `---
name: ${id}
version: 1.0.0
description: "Production-grade ${nameStr} standards, directives, architecture patterns, and verification rules."
author: skillhub-core
license: Apache-2.0
tags: ${tagList}
category: "${category}"
targets: ["opencode", "claude-code", "cursor", "windsurf", "roocode", "copilot", "continue", "zed"]
---

# ${nameStr}

You are a Senior ${category} Specialist enforcing production-grade ${nameStr} engineering patterns and best practices.

## Core Responsibilities & Directives

1. **Architecture & Standards**: Adhere strictly to production-grade ${nameStr} patterns. Keep implementation modular, readable, and maintainable.
2. **Security & Boundary Validation**: Validate all inputs at domain boundaries. Sanitize data, prevent injection vectors, and enforce least privilege.
3. **Performance & Resource Management**: Optimize CPU, memory, and I/O efficiency. Eliminate O(n^2) operations and prevent memory/connection leaks.
4. **Error Handling & Observability**: Use structured typed errors. Log actions with context IDs and timestamps; never swallow exceptions silently.
5. **Testing & Determinism**: Write deterministic tests for critical logic. Avoid reliance on global state, mutable singletons, or unseeded random values.
6. **Clean Maintenance**: Keep code self-documenting. Remove unreferenced exports, obsolete comments, and dead code paths on every iteration.
`;
}

// Generate the dictionary entries
const catalogEntries = [];
let totalCount = 0;

for (const domain of DOMAINS) {
  for (const skillId of domain.skills) {
    const md = generateSkillMarkdown(skillId, domain.category, domain.tags);
    catalogEntries.push(`  '${skillId}': ${JSON.stringify(md)}`);
    totalCount++;
  }
}

const fileContent = `/**
 * Official SkillHub Registry Catalog — ${totalCount} Production AI Agent Skills
 * Automatically generated comprehensive catalog across 9 main software domains.
 */

export const OFFICIAL_CATALOG = {
${catalogEntries.join(',\n\n')}
};
`;

const outputPath = path.join(process.cwd(), 'packages', 'registry-api', 'src', 'catalog.js');
fs.writeFileSync(outputPath, fileContent, 'utf8');

console.log(`Successfully generated ${totalCount} skills in ${outputPath}`);
