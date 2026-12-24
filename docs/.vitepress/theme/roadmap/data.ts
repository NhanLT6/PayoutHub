// Dữ liệu lộ trình trên trang home (RoadmapTree.vue).
// Đọc từ trên xuống: mỗi chặng dựa trên chặng trước. Chặng -> chủ đề -> nhánh con.
//
// Đổi trạng thái học: sửa `status` của đúng nhánh con ('ok' | 'weak' | 'todo').
// Chủ đề có nhánh con thì trạng thái tự suy ra từ nhánh con (RoadmapTree.vue), `status` của chủ đề bị bỏ qua.
//   ok   = đã học, khá vững
//   weak = đã học nhưng hay sai (lấy từ "Chỗ yếu" trong learning log và câu hỏi lại ở roadmap)
//   todo = chưa học
// `link` bỏ trống = chưa có trang; ô hiện nét đứt và không bấm được.
// `icon`: 'si:<tên>' là logo công cụ (simple-icons), 'lu:<tên>' là icon khái niệm (lucide).
//   Chọn icon gợi cơ chế (ổ khoá = lock, cầu dao = circuit breaker), không chọn để trang trí.
//   Thêm icon mới: thêm tên vào đây rồi chạy `node scripts/build-roadmap-icons.mjs`.

export type Status = 'ok' | 'weak' | 'todo'

export interface Leaf {
  text: string
  icon: string
  status: Status
  link?: string
}

export interface Topic extends Leaf {
  kids: Leaf[]
  /** Chặng nền tảng mà chủ đề này dựa vào (chỉ dùng ở chặng bài toán senior). */
  builds?: string
}

export interface Stage {
  title: string
  icon: string
  /** Ghim chữ vàng cạnh chặng, vd "Bắt đầu ở đây". */
  pin?: string
  /** Nhánh trọng tâm: vẽ khung màu riêng. */
  focus?: 'design' | 'ai'
  /** Một dòng dưới tên chặng: chặng này dùng để làm gì. */
  note?: string
  topics: Topic[]
}

export const stages: Stage[] = [
  {
    title: 'Nền tảng C# & runtime',
    icon: 'si:dotnet',
    topics: [
      {
        text: 'Ngôn ngữ C#',
        icon: 'lu:braces',
        status: 'ok',
        link: '/dotnet/oop-fundamentals',
        kids: [
          { text: 'OOP', icon: 'lu:boxes', status: 'ok', link: '/dotnet/oop-fundamentals' },
          { text: 'SOLID, pattern', icon: 'lu:puzzle', status: 'ok', link: '/dotnet/solid-patterns' },
          { text: 'Gán là copy: value vs reference', icon: 'lu:copy', status: 'ok', link: '/dotnet/csharp-types' },
          {
            text: 'IEquatable, ctor vs init',
            icon: 'lu:equal',
            status: 'weak',
            link: '/dotnet/modern-csharp#primary-ctor',
          },
          {
            text: 'Tiền và thời gian: decimal, DateTimeOffset',
            icon: 'lu:clock-4',
            status: 'todo',
            link: '/dotnet/money-time',
          },
        ],
      },
      {
        text: 'LINQ & collections',
        icon: 'lu:list-filter',
        status: 'ok',
        link: '/dotnet/collections-linq',
        kids: [
          {
            text: 'IEnumerable vs IQueryable',
            icon: 'lu:server',
            status: 'ok',
            link: '/dotnet/collections-linq#ienumerable-vs-iqueryable',
          },
          {
            text: 'Deferred execution',
            icon: 'lu:timer',
            status: 'ok',
            link: '/dotnet/collections-linq#deferred-execution',
          },
          {
            text: 'Big-O trong code business',
            icon: 'lu:chart-spline',
            status: 'ok',
            link: '/dotnet/collections-linq#hidden-on2',
          },
        ],
      },
      {
        text: 'Runtime',
        icon: 'lu:cpu',
        status: 'weak',
        link: '/runtime/async-flow',
        kids: [
          { text: 'Memory, GC', icon: 'lu:trash-2', status: 'ok', link: '/runtime/memory#gc' },
          { text: 'await trả thread về pool', icon: 'lu:hourglass', status: 'weak', link: '/runtime/async-flow' },
          { text: '.Result: deadlock, starvation', icon: 'lu:lock', status: 'weak', link: '/runtime/async#deadlock' },
          { text: 'Task.WhenAll', icon: 'lu:git-merge', status: 'weak', link: '/runtime/async#async-exceptions' },
          {
            text: 'Race condition: lock, SemaphoreSlim, Concurrent*',
            icon: 'lu:swords',
            status: 'todo',
            link: '/runtime/async#thread-safety',
          },
          { text: 'CancellationToken', icon: 'lu:circle-stop', status: 'todo', link: '/runtime/async#cancellation' },
          {
            text: 'Channel: producer, consumer',
            icon: 'lu:arrow-right-to-line',
            status: 'todo',
            link: '/runtime/channels',
          },
        ],
      },
      {
        text: 'Web & HTTP',
        icon: 'lu:globe',
        status: 'ok',
        link: '/dotnet/framework-vs-core',
        kids: [
          {
            text: 'Framework vs .NET',
            icon: 'lu:replace',
            status: 'ok',
            link: '/dotnet/framework-vs-core#framework-vs-core',
          },
          { text: 'Kestrel, config', icon: 'lu:settings', status: 'ok', link: '/dotnet/framework-vs-core#kestrel' },
          {
            text: 'HTTP cache, ETag, CORS',
            icon: 'lu:arrow-left-right',
            status: 'todo',
            link: '/aspnet-core/middleware#routing',
          },
        ],
      },
    ],
  },
  {
    title: 'Xây một Web API',
    icon: 'lu:server',
    topics: [
      {
        text: 'Khung app',
        icon: 'lu:blocks',
        status: 'weak',
        link: '/aspnet-core/dependency-injection',
        kids: [
          { text: 'DI lifetime, scope', icon: 'lu:plug', status: 'weak', link: '/aspnet-core/dependency-injection' },
          {
            text: 'Options pattern',
            icon: 'lu:sliders-horizontal',
            status: 'weak',
            link: '/aspnet-core/options-pattern#three-interfaces',
          },
          { text: 'Middleware pipeline', icon: 'lu:workflow', status: 'ok', link: '/aspnet-core/middleware' },
          { text: 'Filter', icon: 'lu:filter', status: 'ok', link: '/aspnet-core/filters' },
        ],
      },
      {
        text: 'Lỗi & log',
        icon: 'lu:siren',
        status: 'ok',
        link: '/aspnet-core/exception-handling',
        kids: [
          {
            text: 'Exception handler, traceId',
            icon: 'lu:triangle-alert',
            status: 'ok',
            link: '/aspnet-core/exception-handling#traceid',
          },
          { text: 'Structured logging', icon: 'lu:scroll-text', status: 'ok', link: '/aspnet-core/logging' },
          { text: 'Result pattern', icon: 'lu:split', status: 'ok', link: '/aspnet-core/result-pattern' },
        ],
      },
      {
        text: 'Bảo mật',
        icon: 'si:jsonwebtokens',
        status: 'weak',
        link: '/aspnet-core/api-security',
        kids: [
          {
            text: 'JWT: access + refresh',
            icon: 'lu:key-round',
            status: 'weak',
            link: '/aspnet-core/authentication-jwt',
          },
          { text: 'Authorization', icon: 'lu:shield-check', status: 'ok', link: '/aspnet-core/authorization' },
          {
            text: 'OAuth2, OIDC, Entra ID',
            icon: 'lu:id-card',
            status: 'weak',
            link: '/aspnet-core/authentication-jwt#entra-apim',
          },
          {
            text: 'OWASP API Top 10',
            icon: 'lu:bug',
            status: 'ok',
            link: '/aspnet-core/api-security#owasp-api-top-10',
          },
          { text: 'Một request qua 13 trạm', icon: 'lu:lock', status: 'ok', link: '/aspnet-core/api-security' },
          { text: 'Rate limiting', icon: 'lu:hand', status: 'todo', link: '/aspnet-core/api-security#rate-limiting' },
        ],
      },
      {
        text: 'Hợp đồng API',
        icon: 'si:swagger',
        status: 'weak',
        link: '/aspnet-core/rest-api',
        kids: [
          {
            text: 'Status 401/403, 201, 202',
            icon: 'lu:hash',
            status: 'weak',
            link: '/aspnet-core/rest-api#status-codes',
          },
          {
            text: 'Idempotency-Key',
            icon: 'lu:fingerprint',
            status: 'weak',
            link: '/aspnet-core/rest-api#idempotency',
          },
          {
            text: 'Validation',
            icon: 'lu:badge-check',
            status: 'ok',
            link: '/aspnet-core/exception-handling#validation-errors',
          },
          {
            text: 'Phân trang, versioning',
            icon: 'lu:book-open',
            status: 'todo',
            link: '/aspnet-core/rest-api#conventions',
          },
        ],
      },
      {
        text: 'Gọi ra ngoài, việc nền',
        icon: 'lu:send',
        status: 'weak',
        link: '/aspnet-core/questions',
        kids: [
          {
            text: 'IHttpClientFactory',
            icon: 'lu:cable',
            status: 'todo',
            link: '/aspnet-core/questions#httpclientfactory',
          },
          {
            text: 'BackgroundService',
            icon: 'lu:clock',
            status: 'weak',
            link: '/aspnet-core/questions#background-service',
          },
          {
            text: 'Job định kỳ: Hangfire, Quartz',
            icon: 'lu:calendar-clock',
            status: 'todo',
            link: '/integrations/scheduled-jobs',
          },
          {
            text: 'Webhook: ký HMAC, retry',
            icon: 'lu:webhook',
            status: 'todo',
            link: '/aspnet-core/rest-api#webhook',
          },
          { text: 'Health check', icon: 'lu:heart-pulse', status: 'ok', link: '/aspnet-core/health-checks' },
        ],
      },
    ],
  },
  {
    title: 'Dữ liệu',
    icon: 'lu:database',
    topics: [
      {
        text: 'EF Core',
        icon: 'lu:database-zap',
        status: 'weak',
        link: '/data/ef-core',
        kids: [
          { text: 'N+1', icon: 'lu:copy', status: 'weak', link: '/data/ef-core#n-plus-one' },
          { text: 'Change tracking', icon: 'lu:eye', status: 'weak', link: '/data/ef-core#change-tracking' },
          { text: 'RowVersion, 409/412', icon: 'lu:git-compare', status: 'weak', link: '/data/ef-core#concurrency' },
          { text: 'Migration', icon: 'lu:arrow-up-from-line', status: 'todo', link: '/data/migrations' },
        ],
      },
      {
        text: 'SQL hiệu năng',
        icon: 'lu:gauge',
        status: 'weak',
        link: '/data/sql-performance',
        kids: [
          { text: 'Đo, đọc execution plan', icon: 'lu:map', status: 'ok', link: '/data/sql-performance#read-plan' },
          { text: 'Index, sargable', icon: 'lu:book-marked', status: 'weak', link: '/data/sql-performance#fix' },
          { text: 'Giá của index', icon: 'lu:scale', status: 'ok', link: '/data/sql-performance#index-cost' },
        ],
      },
      {
        text: 'Transaction & lock',
        icon: 'lu:lock-keyhole',
        status: 'todo',
        link: '/data/transactions',
        kids: [
          { text: 'Tất cả hoặc không gì', icon: 'lu:undo-2', status: 'todo', link: '/data/transactions#atomicity' },
          { text: 'Isolation level', icon: 'lu:eye-off', status: 'todo', link: '/data/transactions#isolation' },
          {
            text: 'Optimistic vs pessimistic',
            icon: 'lu:users',
            status: 'todo',
            link: '/data/transactions#concurrency-strategies',
          },
          {
            text: 'UPDATE ... WHERE nguyên tử',
            link: '/data/transactions#conditional-update',
            icon: 'lu:atom',
            status: 'todo',
          },
          { text: 'Deadlock trong SQL', icon: 'lu:lock', status: 'todo', link: '/data/transactions#deadlock' },
        ],
      },
      {
        text: 'Cache',
        icon: 'si:redis',
        status: 'todo',
        link: '/data/caching',
        kids: [
          {
            text: 'In-memory vs distributed',
            icon: 'lu:memory-stick',
            status: 'todo',
            link: '/data/caching#cache-layers',
          },
          {
            text: 'Hết hạn, invalidation',
            icon: 'lu:calendar-x',
            status: 'todo',
            link: '/data/caching#expiration-invalidation',
          },
        ],
      },
      {
        text: 'Dữ liệu nghiệp vụ nhạy cảm',
        icon: 'lu:shield-half',
        status: 'todo',
        kids: [
          {
            text: 'Multi-tenancy: tách dữ liệu khách',
            icon: 'lu:building-2',
            status: 'todo',
            link: '/data/multi-tenancy',
          },
          { text: 'Tiền: sổ cái, đối soát', icon: 'lu:book-open-check', status: 'todo', link: '/data/ledger' },
          {
            text: 'PII, GDPR, mã hoá',
            icon: 'lu:eye-off',
            status: 'todo',
            link: '/aspnet-core/api-security#data-security',
          },
          { text: 'Audit log', icon: 'lu:scroll-text', status: 'todo', link: '/data/audit-log' },
        ],
      },
      {
        text: 'Dữ liệu lớn dần',
        icon: 'lu:chart-no-axes-column-increasing',
        status: 'todo',
        kids: [
          { text: 'Keyset pagination', icon: 'lu:bookmark', status: 'todo', link: '/data/pagination' },
          {
            text: 'Read replica',
            icon: 'lu:copy-plus',
            status: 'todo',
            link: '/architecture/distributed-consistency#problem',
          },
          { text: 'Partition, archive', icon: 'lu:table-2', status: 'todo', link: '/data/large-tables#partition' },
          { text: 'SQL hay NoSQL', icon: 'lu:git-fork', status: 'todo', link: '/data/sql-vs-nosql' },
        ],
      },
      {
        text: 'Hệ cũ: LINQ to SQL',
        icon: 'lu:archive',
        status: 'ok',
        link: '/data/linq-to-sql',
        kids: [],
      },
    ],
  },
  {
    title: 'Tổ chức code & test',
    icon: 'lu:layout-grid',
    topics: [
      {
        text: 'Kiến trúc trong một app',
        icon: 'lu:layers',
        status: 'todo',
        link: '/architecture/app-architecture',
        kids: [
          {
            text: 'Layer khác tier',
            icon: 'lu:server',
            status: 'todo',
            link: '/architecture/app-architecture#layer-vs-tier',
          },
          {
            text: 'Layered, Clean',
            icon: 'lu:layers',
            status: 'todo',
            link: '/architecture/app-architecture#n-layer-vs-clean',
          },
          {
            text: 'Vertical slice',
            icon: 'lu:slice',
            status: 'todo',
            link: '/architecture/app-architecture#vertical-slice',
          },
          {
            text: 'Modular monolith',
            icon: 'lu:boxes',
            status: 'todo',
            link: '/architecture/app-architecture#modular-monolith',
          },
          {
            text: 'CQRS, event-driven',
            icon: 'lu:split',
            status: 'todo',
            link: '/architecture/app-architecture#add-ons',
          },
          {
            text: 'Migrate trang legacy',
            icon: 'lu:arrow-right-left',
            status: 'todo',
            link: '/architecture/app-architecture#migrate-page',
          },
          { text: 'DDD vừa đủ', icon: 'lu:shapes', status: 'ok', link: '/architecture/ddd' },
        ],
      },
      {
        text: 'Test',
        icon: 'lu:flask-conical',
        status: 'todo',
        kids: [
          {
            text: 'Unit vs integration',
            icon: 'lu:test-tube-diagonal',
            status: 'todo',
            link: '/testing/test-strategy',
          },
          {
            text: 'WebApplicationFactory',
            icon: 'lu:factory',
            status: 'todo',
            link: '/testing/integration-tests#web-application-factory',
          },
          {
            text: 'Testcontainers',
            icon: 'si:docker',
            status: 'todo',
            link: '/testing/integration-tests#testcontainers',
          },
        ],
      },
    ],
  },
  {
    title: 'Đưa lên production',
    icon: 'lu:rocket',
    topics: [
      {
        text: 'Đóng gói',
        icon: 'si:docker',
        status: 'todo',
        kids: [
          { text: 'Dockerfile, image', icon: 'lu:package', status: 'todo', link: '/devops/docker#dockerfile' },
          { text: 'Compose', icon: 'lu:container', status: 'todo', link: '/devops/docker#compose' },
        ],
      },
      {
        text: 'CI/CD',
        icon: 'si:githubactions',
        status: 'todo',
        link: '/system-design/safe-deployment',
        kids: [
          {
            text: 'Build, test chặn bản lỗi',
            icon: 'lu:octagon-x',
            status: 'todo',
            link: '/system-design/safe-deployment#gates',
          },
          {
            text: 'Deploy, secret theo môi trường',
            icon: 'lu:key-round',
            status: 'todo',
            link: '/system-design/safe-deployment#gates',
          },
          {
            text: 'Rolling, blue-green',
            icon: 'lu:arrow-right-left',
            status: 'todo',
            link: '/system-design/safe-deployment#rollout',
          },
          { text: 'Feature flag', icon: 'lu:flag', status: 'todo', link: '/system-design/safe-deployment#rollout' },
          {
            text: 'Hạ tầng bằng code: Bicep, Terraform',
            icon: 'lu:file-code',
            status: 'todo',
            link: '/system-design/safe-deployment#gates',
          },
        ],
      },
      {
        text: 'Azure',
        icon: 'lu:cloud',
        status: 'ok',
        link: '/azure/durable-functions',
        kids: [
          { text: 'Functions, Durable', icon: 'lu:zap', status: 'ok', link: '/azure/durable-functions' },
          { text: 'App Service, Key Vault', icon: 'lu:vault', status: 'todo', link: '/azure/app-service-key-vault' },
          {
            text: 'Chọn dịch vụ: Service Bus, Event Grid, Container Apps',
            icon: 'lu:list-tree',
            status: 'todo',
            link: '/azure/choose-services',
          },
        ],
      },
      {
        text: 'Quan sát',
        icon: 'si:opentelemetry',
        status: 'todo',
        link: '/architecture/observability',
        kids: [
          {
            text: 'Log, metric, trace',
            icon: 'lu:activity',
            status: 'todo',
            link: '/architecture/observability#signals',
          },
          {
            text: 'Alert, dashboard',
            icon: 'lu:bell-ring',
            status: 'todo',
            link: '/architecture/observability#alerting',
          },
          { text: 'SLO, error budget', icon: 'lu:target', status: 'todo', link: '/architecture/observability#slo' },
          {
            text: 'Profiling, load test',
            icon: 'lu:flame',
            status: 'todo',
            link: '/architecture/observability#trade-offs',
          },
        ],
      },
    ],
  },
  {
    title: 'Scale & hệ phân tán',
    icon: 'lu:network',
    topics: [
      {
        text: 'Scale ngang',
        icon: 'lu:copy-plus',
        status: 'todo',
        link: '/architecture/scale-out',
        kids: [
          { text: 'App stateless', icon: 'lu:feather', status: 'todo', link: '/architecture/scale-out#stateless' },
          {
            text: 'Load balancer, autoscale',
            icon: 'lu:split',
            status: 'todo',
            link: '/architecture/scale-out#balancer',
          },
          {
            text: 'Nhiều instance: distributed lock',
            icon: 'lu:lock',
            status: 'todo',
            link: '/architecture/scale-out#leader',
          },
          { text: 'CDN', icon: 'lu:globe', status: 'todo', link: '/architecture/scale-out#balancer' },
        ],
      },
      {
        text: 'Microservices',
        icon: 'lu:boxes',
        status: 'ok',
        link: '/architecture/microservices-basics',
        kids: [
          { text: 'Khi nào tách', icon: 'lu:scissors', status: 'ok', link: '/architecture/microservices#when-to-use' },
          {
            text: 'Sync hay async',
            icon: 'lu:arrow-left-right',
            status: 'ok',
            link: '/architecture/microservices#sync-vs-async',
          },
          {
            text: 'API gateway',
            icon: 'lu:door-open',
            status: 'todo',
            link: '/architecture/microservices#api-gateway',
          },
          { text: 'Strangler fig', icon: 'lu:route', status: 'ok', link: '/architecture/microservices#strangler-fig' },
        ],
      },
      {
        text: 'Messaging',
        icon: 'lu:mail',
        status: 'weak',
        link: '/architecture/messaging',
        kids: [
          { text: 'At-least-once', icon: 'lu:copy', status: 'weak', link: '/architecture/messaging#at-least-once' },
          { text: 'Outbox, saga', icon: 'lu:mail-check', status: 'weak', link: '/architecture/messaging#outbox' },
          { text: 'RabbitMQ', icon: 'si:rabbitmq', status: 'ok', link: '/architecture/tooling#kafka-vs-rabbitmq' },
          { text: 'Kafka', icon: 'si:apachekafka', status: 'ok', link: '/architecture/tooling#when-kafka' },
          { text: 'Service Bus', icon: 'lu:inbox', status: 'ok', link: '/architecture/messaging#peek-lock' },
        ],
      },
      {
        text: 'Resilience',
        icon: 'lu:shield-alert',
        status: 'todo',
        link: '/architecture/resilience',
        kids: [
          {
            text: 'Timeout, retry',
            icon: 'lu:rotate-ccw',
            status: 'todo',
            link: '/architecture/resilience#timeout-retry',
          },
          {
            text: 'Circuit breaker',
            icon: 'lu:zap-off',
            status: 'todo',
            link: '/architecture/resilience#circuit-breaker',
          },
        ],
      },
      {
        text: 'Nhất quán phân tán',
        icon: 'lu:scale',
        status: 'todo',
        link: '/architecture/distributed-consistency',
        kids: [
          {
            text: 'CAP, PACELC',
            icon: 'lu:triangle',
            status: 'todo',
            link: '/architecture/distributed-consistency#cap',
          },
          {
            text: 'Strong hay eventual consistency',
            icon: 'lu:clock-arrow-up',
            status: 'todo',
            link: '/architecture/distributed-consistency#read-guarantees',
          },
          {
            text: '2PC hay saga',
            icon: 'lu:git-branch',
            status: 'weak',
            link: '/architecture/distributed-consistency#trade-offs',
          },
          {
            text: 'Exactly-once không có thật',
            icon: 'lu:copy-x',
            status: 'weak',
            link: '/architecture/messaging#at-least-once',
          },
        ],
      },
      {
        text: 'Hạ tầng',
        icon: 'si:kubernetes',
        status: 'todo',
        kids: [{ text: 'Kubernetes cơ bản', icon: 'lu:ship-wheel', status: 'todo', link: '/devops/kubernetes' }],
      },
    ],
  },
  {
    title: 'System design',
    icon: 'lu:pencil-ruler',
    focus: 'design',
    pin: 'Bắt đầu ở đây',
    note: 'Ghép các khối ở chặng trên thành một hệ thống, rồi đào vào từng điểm nghẽn. Kiến thức theo Azure Architecture Center; cách làm bài là khung chung',
    topics: [
      {
        text: 'Khung làm một bài',
        link: '/system-design/framework',
        icon: 'lu:list-checks',
        status: 'todo',
        kids: [
          {
            text: 'Hỏi yêu cầu, chốt phạm vi',
            icon: 'lu:message-circle-question',
            status: 'todo',
            link: '/system-design/framework#requirements',
          },
          { text: 'Ước lượng tải', icon: 'lu:calculator', status: 'todo', link: '/system-design/framework#estimation' },
          {
            text: 'API và data model',
            icon: 'lu:file-json',
            status: 'todo',
            link: '/system-design/framework#api-data',
          },
          {
            text: 'Sơ đồ, đào sâu, trade-off',
            icon: 'lu:waypoints',
            status: 'todo',
            link: '/system-design/framework#drill-down',
          },
          { text: 'Ghi quyết định: ADR', icon: 'lu:file-text', status: 'todo', link: '/system-design/framework#adr' },
        ],
      },
      {
        text: 'Năm trụ chất lượng',
        icon: 'lu:landmark',
        status: 'todo',
        link: '/system-design/framework#trade-offs',
        kids: [
          { text: 'Reliability', icon: 'lu:life-buoy', status: 'todo', link: '/system-design/framework#trade-offs' },
          { text: 'Security', icon: 'lu:shield-check', status: 'ok', link: '/aspnet-core/api-security' },
          { text: 'Cost', icon: 'lu:circle-dollar-sign', status: 'todo', link: '/system-design/framework#trade-offs' },
          {
            text: 'Operational excellence',
            icon: 'lu:activity',
            status: 'todo',
            link: '/system-design/framework#trade-offs',
          },
          {
            text: 'Performance efficiency',
            icon: 'lu:gauge',
            status: 'todo',
            link: '/system-design/framework#trade-offs',
          },
        ],
      },
      {
        text: 'Kiểu kiến trúc',
        icon: 'lu:layout-template',
        status: 'todo',
        kids: [
          { text: 'N-tier', icon: 'lu:layers', status: 'todo', link: '/architecture/app-architecture#layer-vs-tier' },
          { text: 'Web-Queue-Worker', icon: 'lu:mails', status: 'todo', link: '/system-design/async-jobs#queue' },
          { text: 'Microservices', icon: 'lu:boxes', status: 'ok', link: '/architecture/microservices' },
          {
            text: 'Event-driven',
            icon: 'lu:radio-tower',
            status: 'todo',
            link: '/architecture/app-architecture#event-driven',
          },
          { text: 'CQRS', icon: 'lu:split', status: 'todo', link: '/system-design/read-models#cqrs' },
          {
            text: 'Event sourcing',
            icon: 'lu:history',
            status: 'todo',
            link: '/system-design/read-models#event-sourcing',
          },
        ],
      },
      {
        text: 'Nguyên tắc thiết kế',
        icon: 'lu:compass',
        status: 'todo',
        kids: [
          { text: 'Tự hồi phục khi lỗi', icon: 'lu:heart-pulse', status: 'todo', link: '/architecture/resilience' },
          {
            text: 'Thứ gì cũng có bản dự phòng',
            icon: 'lu:copy-plus',
            status: 'todo',
            link: '/architecture/redundancy',
          },
          {
            text: 'Giảm phối hợp giữa các phần',
            icon: 'lu:unlink',
            status: 'todo',
            link: '/architecture/app-architecture#event-driven',
          },
          {
            text: 'Scale out, chia theo giới hạn',
            icon: 'lu:split',
            status: 'todo',
            link: '/architecture/scale-out#trade-offs',
          },
        ],
      },
      {
        text: 'Các khối xây dựng',
        icon: 'lu:blocks',
        status: 'todo',
        kids: [
          { text: 'Load balancer', icon: 'lu:split', status: 'todo', link: '/architecture/scale-out#balancer' },
          { text: 'Cache', icon: 'si:redis', status: 'todo', link: '/data/caching' },
          { text: 'Queue', icon: 'lu:mail', status: 'weak', link: '/architecture/messaging' },
          {
            text: 'DB replica',
            icon: 'lu:copy-plus',
            status: 'todo',
            link: '/architecture/distributed-consistency#problem',
          },
          { text: 'Sharding, chọn shard key', icon: 'lu:table-2', status: 'todo', link: '/data/large-tables#sharding' },
          { text: 'CDN', icon: 'lu:globe', status: 'todo', link: '/architecture/scale-out#balancer' },
          { text: 'Rate limiter', icon: 'lu:hand', status: 'todo', link: '/system-design/async-jobs#overload' },
        ],
      },
      {
        text: 'Bài mẫu',
        icon: 'lu:drafting-compass',
        status: 'todo',
        kids: [
          { text: 'Hệ thống payout', icon: 'lu:landmark', status: 'todo', link: '/system-design/payout-system' },
          { text: 'Flash sale', link: '/system-design/flash-sale', icon: 'lu:shopping-cart', status: 'todo' },
          {
            text: 'Gửi thông báo cho triệu user',
            icon: 'lu:bell-ring',
            status: 'todo',
            link: '/system-design/notifications',
          },
          { text: 'Talksum gấp 100 lần', icon: 'lu:mic', status: 'todo', link: '/system-design/talksum-scale' },
        ],
      },
      {
        text: 'Đào sâu: nhiều người chạm một thứ',
        icon: 'lu:users',
        status: 'weak',
        builds: 'chặng 3 và 6',
        kids: [
          {
            text: '2 người sửa 1 record · optimistic concurrency',
            icon: 'lu:git-compare',
            status: 'weak',
            link: '/data/ef-core#concurrency',
          },
          {
            text: 'Kho còn 1, 1000 người mua · update nguyên tử',
            link: '/system-design/flash-sale',
            icon: 'lu:shopping-cart',
            status: 'todo',
          },
          {
            text: 'Bấm 2 lần, trả tiền 2 lần · idempotency',
            icon: 'lu:mouse-pointer-click',
            status: 'weak',
            link: '/aspnet-core/rest-api#idempotency',
          },
          {
            text: '2 instance, job chạy 2 lần · leader election',
            icon: 'lu:crown',
            status: 'todo',
            link: '/architecture/scale-out#leader',
          },
        ],
      },
      {
        text: 'Đào sâu: nhiều hơn sức chứa',
        icon: 'lu:gauge',
        status: 'todo',
        builds: 'chặng 3 và 6',
        kids: [
          {
            text: 'Traffic tăng vọt · queue-based load leveling, throttling',
            icon: 'lu:trending-up',
            status: 'todo',
            link: '/system-design/async-jobs#overload',
          },
          {
            text: 'Endpoint chậm khi data lớn · index, cache-aside',
            icon: 'lu:snail',
            status: 'weak',
            link: '/aspnet-core/questions#slow-api',
          },
          {
            text: 'Report nặng kéo chậm hệ thống · CQRS, materialized view',
            icon: 'lu:file-chart-column',
            status: 'todo',
            link: '/system-design/read-models#projection',
          },
          {
            text: 'Cache hết hạn, DB bị dội · stampede',
            icon: 'lu:footprints',
            status: 'todo',
            link: '/data/caching#stampede',
          },
        ],
      },
      {
        text: 'Đào sâu: thứ khác có thể hỏng',
        icon: 'lu:unplug',
        status: 'weak',
        builds: 'chặng 2 và 6',
        kids: [
          {
            text: 'API ngân hàng chậm, sập · retry, circuit breaker, bulkhead',
            icon: 'lu:zap-off',
            status: 'weak',
            link: '/architecture/resilience',
          },
          {
            text: 'Lưu DB xong, gửi message lỗi · outbox, saga',
            icon: 'lu:mail-x',
            status: 'weak',
            link: '/architecture/messaging#outbox',
          },
          {
            text: 'Việc dài làm request timeout · async request-reply',
            icon: 'lu:hourglass',
            status: 'todo',
            link: '/system-design/async-jobs#contract',
          },
        ],
      },
      {
        text: 'Đào sâu: thay đổi khi đang chạy',
        icon: 'lu:refresh-ccw-dot',
        status: 'todo',
        builds: 'chặng 5',
        kids: [
          {
            text: 'Deploy không downtime, cả khi đổi schema · safe deployment',
            icon: 'lu:rocket',
            status: 'todo',
            link: '/system-design/safe-deployment#schema',
          },
          {
            text: 'Lỗi prod lúc 2 giờ sáng · health endpoint, observability',
            icon: 'lu:moon',
            status: 'todo',
            link: '/architecture/observability',
          },
          {
            text: 'Migrate hệ cũ từng phần · strangler fig',
            icon: 'lu:route',
            status: 'ok',
            link: '/architecture/legacy-system',
          },
        ],
      },
    ],
  },
  {
    title: 'AI',
    icon: 'lu:sparkles',
    focus: 'ai',
    note: 'Đọc từ trên xuống: hiểu một agent là gì, nó thấy gì, gọi gì, đo bằng gì, rồi mới chọn model và giao việc thật',
    topics: [
      {
        text: 'Workflow hay agent',
        icon: 'lu:route',
        status: 'todo',
        link: '/ai/agents',
        kids: [
          {
            text: 'Bắt đầu bằng cách đơn giản nhất',
            icon: 'lu:feather',
            status: 'todo',
            link: '/ai/agents#single-call',
          },
          {
            text: 'Workflow: chain, route, chạy song song',
            icon: 'lu:workflow',
            status: 'todo',
            link: '/ai/agents#workflows',
          },
          {
            text: 'Orchestrator, evaluator',
            icon: 'lu:network',
            status: 'todo',
            link: '/ai/agents#orchestrator-workers',
          },
          { text: 'Agent: LLM + tool trong vòng lặp', icon: 'lu:repeat', status: 'ok', link: '/ai/agents#agent-loop' },
        ],
      },
      {
        text: 'Context: model thấy gì',
        icon: 'lu:scan-eye',
        status: 'todo',
        link: '/ai/context',
        kids: [
          {
            text: 'Context rot, attention budget',
            icon: 'lu:battery-low',
            status: 'todo',
            link: '/ai/context#context-rot',
          },
          { text: 'Lấy dữ liệu đúng lúc (RAG, search)', icon: 'lu:file-search', status: 'todo', link: '/ai/retrieval' },
          { text: 'Embedding, vector store', icon: 'lu:orbit', status: 'todo', link: '/ai/retrieval#vocabulary-gap' },
          {
            text: 'Compaction, ghi chú, sub-agent',
            icon: 'lu:minimize-2',
            status: 'todo',
            link: '/ai/context#compaction',
          },
        ],
      },
      {
        text: 'Tool cho agent',
        icon: 'lu:wrench',
        status: 'ok',
        link: '/ai/llm-tools',
        kids: [
          { text: 'AI hay code', icon: 'lu:git-fork', status: 'ok', link: '/ai/llm-tools#ai-vs-code' },
          { text: 'Schema chặt, server vẫn kiểm', icon: 'lu:shield-check', status: 'ok', link: '/ai/llm-tools#schema' },
          {
            text: 'Trả về gọn, tiết kiệm token',
            icon: 'lu:minimize-2',
            status: 'todo',
            link: '/ai/llm-tools#compact-tool-results',
          },
          { text: 'Prompt injection', icon: 'lu:syringe', status: 'ok', link: '/ai/llm-tools#injection' },
          { text: 'MCP: chuẩn nối tool', icon: 'lu:plug-zap', status: 'todo', link: '/ai/llm-tools#mcp' },
        ],
      },
      {
        text: 'Eval: đo trước khi tin',
        icon: 'lu:clipboard-check',
        status: 'weak',
        link: '/ai/evals',
        kids: [
          { text: '20–50 task từ lỗi thật', icon: 'lu:bug', status: 'todo', link: '/ai/evals#dataset' },
          { text: 'Chấm bằng code, model, người', icon: 'lu:scale', status: 'todo', link: '/ai/evals#graders' },
          { text: 'pass@k và pass^k', icon: 'lu:dices', status: 'todo', link: '/ai/evals#metrics' },
          { text: 'Đọc transcript', icon: 'lu:scroll-text', status: 'todo', link: '/ai/evals#transcript' },
        ],
      },
      {
        text: 'AI trong .NET',
        icon: 'si:dotnet',
        status: 'todo',
        link: '/ai/dotnet-ai',
        kids: [
          { text: 'Microsoft.Extensions.AI', icon: 'lu:package', status: 'todo', link: '/ai/dotnet-ai#client' },
          { text: 'Structured output, streaming', icon: 'lu:braces', status: 'todo', link: '/ai/dotnet-ai#output' },
          { text: 'Lọc PII trước khi gửi', icon: 'lu:eye-off', status: 'todo', link: '/ai/dotnet-ai#redaction' },
          {
            text: 'Rate limit, fallback provider',
            icon: 'lu:life-buoy',
            status: 'todo',
            link: '/ai/dotnet-ai#transport',
          },
          { text: 'Trace lời gọi LLM', icon: 'lu:activity', status: 'todo', link: '/ai/dotnet-ai#telemetry' },
        ],
      },
      {
        text: 'Chọn model và chi phí',
        icon: 'lu:receipt',
        status: 'todo',
        link: '/ai/model-selection',
        kids: [
          {
            text: 'Thông minh, tốc độ, giá',
            icon: 'lu:triangle',
            status: 'todo',
            link: '/ai/model-selection#scorecard',
          },
          {
            text: 'Giá trên mỗi task xong, không trên token',
            icon: 'lu:circle-dollar-sign',
            status: 'todo',
            link: '/ai/model-selection#cost',
          },
          {
            text: 'Chỉnh effort trước khi đổi model',
            icon: 'lu:sliders-horizontal',
            status: 'todo',
            link: '/ai/model-selection#effort',
          },
          {
            text: 'Prompt caching, batch',
            icon: 'lu:database-zap',
            status: 'todo',
            link: '/ai/model-selection#caching-batch',
          },
          { text: 'Kết hợp model', icon: 'lu:users', status: 'todo', link: '/ai/model-selection#routing' },
        ],
      },
      {
        text: 'Giao việc code cho agent',
        icon: 'lu:bot',
        status: 'todo',
        kids: [
          {
            text: 'Duyệt plan trước khi code',
            icon: 'lu:clipboard-list',
            status: 'todo',
            link: '/ai/coding-agents#plan-first',
          },
          {
            text: 'Thứ chạy được, trả pass hoặc fail',
            icon: 'lu:circle-check',
            status: 'todo',
            link: '/ai/coding-agents#checks',
          },
          {
            text: 'Luật cứng: hook, deny rule',
            icon: 'lu:octagon-x',
            status: 'todo',
            link: '/ai/coding-agents#hard-rules',
          },
          { text: 'Reviewer có context mới', icon: 'lu:eye', status: 'todo', link: '/ai/coding-agents#fresh-reviewer' },
          {
            text: 'Tự động theo rủi ro, người giữ cổng prod',
            icon: 'lu:door-closed',
            status: 'todo',
            link: '/ai/coding-agents#risk-gates',
          },
          {
            text: 'Giao hết thì hiểu code kém đi',
            icon: 'lu:user-check',
            status: 'todo',
            link: '/ai/coding-agents#skill-formation',
          },
        ],
      },
    ],
  },
]
