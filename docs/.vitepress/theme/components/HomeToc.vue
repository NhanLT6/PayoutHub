<script setup lang="ts">
import { withBase } from 'vitepress'

// Mục lục trang home, theo đúng trình tự học. Padding và max-width khớp với VPHero để thẳng hàng với hero.
// Mỗi nhóm là một hàng tiêu đề, card của nhóm nằm trong
// lưới tự xuống dòng bên dưới: thêm trang mới chỉ cần thêm một phần tử vào `pages` của đúng nhóm.
// `q` là 2–3 câu phỏng vấn hay bị hỏi nhất (anchor {#slug} có sẵn trên trang đó).
type Question = { text: string; link: string }
type Page = { text: string; desc: string; link?: string; q?: Question[] }
type Group = { title: string; hint: string; pages: Page[]; soon?: { text: string; link: string } }

const groups: Group[] = [
  {
    title: 'Nền tảng C#',
    hint: 'Từ Framework sang .NET hiện đại',
    pages: [
      {
        text: '.NET Framework vs .NET',
        desc: 'Khác nhau ở runtime, hosting, config. Thứ thay thế cho những gì bạn dùng hằng ngày ở Web Forms.',
        link: '/dotnet/framework-vs-core',
        q: [
          { text: 'Khác nhau', link: '/dotnet/framework-vs-core#framework-vs-core' },
          { text: 'Kestrel', link: '/dotnet/framework-vs-core#kestrel' },
          { text: 'Config', link: '/dotnet/framework-vs-core#configuration' },
        ],
      },
      {
        text: 'OOP',
        desc: '4 tính chất qua một luồng trả payout, compiler hay runtime chọn method, abstract và interface.',
        link: '/dotnet/oop-fundamentals',
        q: [
          { text: 'OOP', link: '/dotnet/oop-fundamentals#oop' },
          { text: 'Abstract vs interface', link: '/dotnet/oop-fundamentals#abstract-vs-interface' },
          { text: 'Override vs new', link: '/dotnet/oop-fundamentals#override-overload-new' },
        ],
      },
      {
        text: 'Kiểu dữ liệu C#',
        desc: 'Gán là copy biến: struct, class, record, string, ref/out/in, const và readonly.',
        link: '/dotnet/csharp-types',
        q: [
          { text: 'struct vs class vs record', link: '/dotnet/csharp-types#struct-class-record' },
          { text: 'String ==', link: '/dotnet/csharp-types#string-equality' },
          { text: 'ref vs out', link: '/dotnet/csharp-types#ref-out-in' },
        ],
      },
      {
        text: 'SOLID & pattern',
        desc: 'Năm câu hỏi khi requirement đổi, bài tập nút Approve, pattern có sẵn trong .NET.',
        link: '/dotnet/solid-patterns',
        q: [
          { text: 'SOLID', link: '/dotnet/solid-patterns#solid' },
          { text: 'Design pattern', link: '/dotnet/solid-patterns#design-patterns' },
          { text: 'DRY, KISS, YAGNI', link: '/dotnet/solid-patterns#dry-kiss-yagni' },
        ],
      },
      {
        text: 'C# hiện đại',
        desc: 'Nullable reference types, pattern matching, primary constructor, required, init.',
        link: '/dotnet/modern-csharp',
        q: [
          { text: 'Nullable', link: '/dotnet/modern-csharp#nullable' },
          { text: 'Pattern matching', link: '/dotnet/modern-csharp#pattern-matching' },
          { text: 'Primary ctor', link: '/dotnet/modern-csharp#primary-ctor' },
        ],
      },
      {
        text: 'Collections & LINQ',
        desc: 'Độ phức tạp, Dictionary bên trong, IEnumerable và IQueryable, deferred execution.',
        link: '/dotnet/collections-linq',
        q: [
          { text: 'IEnumerable vs IQueryable', link: '/dotnet/collections-linq#ienumerable-vs-iqueryable' },
          { text: 'Deferred execution', link: '/dotnet/collections-linq#deferred-execution' },
          { text: 'Dictionary', link: '/dotnet/collections-linq#dictionary' },
        ],
      },
      {
        text: 'Tiền và thời gian',
        desc: 'decimal thay double, làm tròn, DateTimeOffset, lưu UTC, ranh giới tháng theo giờ VN, TimeProvider.',
        link: '/dotnet/money-time',
        q: [
          { text: 'Vì sao không dùng double cho tiền?', link: '/dotnet/money-time#double-vs-decimal' },
          {
            text: 'DateTime và DateTimeOffset khác nhau thế nào? Lưu giờ ra sao?',
            link: '/dotnet/money-time#datetime-vs-datetimeoffset',
          },
        ],
      },
    ],
  },
  {
    title: 'Runtime',
    hint: 'Code chạy thế nào bên dưới',
    pages: [
      {
        text: 'Memory & GC',
        desc: 'CLR, IL, JIT. Value và reference type, GC, IDisposable, memory leak, Span.',
        link: '/runtime/memory',
        q: [
          { text: 'Value vs reference', link: '/runtime/memory#value-vs-reference' },
          { text: 'GC', link: '/runtime/memory#gc' },
          { text: 'IDisposable', link: '/runtime/memory#idisposable' },
        ],
      },
      {
        text: 'Async & Concurrency',
        desc: 'await chạy thế nào, Task và Thread, deadlock, ConfigureAwait, cancellation.',
        link: '/runtime/async',
        q: [
          { text: 'await chạy thế nào', link: '/runtime/async#how-await-works' },
          { text: 'Deadlock', link: '/runtime/async#deadlock' },
          { text: 'ConfigureAwait', link: '/runtime/async#configureawait' },
        ],
      },
      {
        text: 'Async: từ nút bấm tới DB',
        desc: 'Một request Approve đi qua Kestrel, await, SqlClient và quay về; mỗi keyword giải thích tại chỗ.',
        link: '/runtime/async-flow',
        q: [
          { text: 'Luồng đầy đủ', link: '/runtime/async-flow#flow' },
          { text: 'I/O hay CPU-bound', link: '/runtime/async-flow#io-vs-cpu' },
          { text: 'Thread bị chặn', link: '/runtime/async-flow#sync-vs-async' },
        ],
      },
      {
        text: 'Channel: producer, consumer',
        desc: 'Hàng đợi trong process, bounded và backpressure, worker nền, khi nào cần queue thật.',
        link: '/runtime/channels',
        q: [
          {
            text: 'Channel giải quyết vấn đề gì so với ConcurrentQueue?',
            link: '/runtime/channels#channel-vs-concurrentqueue',
          },
          { text: 'Producer nhanh hơn consumer thì làm gì?', link: '/runtime/channels#backpressure-q' },
        ],
      },
    ],
  },
  {
    title: 'ASP.NET Core',
    hint: 'Theo đường đi của một request',
    pages: [
      {
        text: 'Dependency Injection',
        desc: 'IoC, DI, DIP và container. Resolve cây object, lifetime, captive dependency.',
        link: '/aspnet-core/dependency-injection',
        q: [
          { text: 'Lifetimes', link: '/aspnet-core/dependency-injection#lifetimes' },
          { text: 'Captive dependency', link: '/aspnet-core/dependency-injection#captive-dependency' },
          { text: 'Container chạy thế nào', link: '/aspnet-core/dependency-injection#container-internals' },
        ],
      },
      {
        text: 'Options pattern',
        desc: 'Config thành class có kiểu, validate lúc start. IOptions, Snapshot, Monitor đọc giá trị lúc nào.',
        link: '/aspnet-core/options-pattern',
        q: [
          { text: 'Snapshot vs Monitor', link: '/aspnet-core/options-pattern#options-interfaces' },
          { text: 'Validate lúc start', link: '/aspnet-core/options-pattern#options-validation' },
        ],
      },
      {
        text: 'Logging',
        desc: 'Message template, JSON console, log scope, tìm log cho một lỗi 500 qua traceId.',
        link: '/aspnet-core/logging',
        q: [
          { text: 'Message template', link: '/aspnet-core/logging#logging' },
          { text: 'Tìm log lỗi 500', link: '/aspnet-core/logging#find-log-500' },
        ],
      },
      {
        text: 'Middleware pipeline',
        desc: 'Pipeline là các hàm gọi lồng nhau. Thứ tự, short-circuit, route table, ba cách viết middleware.',
        link: '/aspnet-core/middleware',
        q: [
          { text: 'Thứ tự', link: '/aspnet-core/middleware#middleware' },
          { text: 'Route table', link: '/aspnet-core/middleware#routing' },
        ],
      },
      {
        text: 'Filter',
        desc: 'Pipeline nhỏ bên trong action MVC. 5 loại filter, khi nào filter thay vì middleware, endpoint filter.',
        link: '/aspnet-core/filters',
        q: [{ text: 'Filter vs middleware', link: '/aspnet-core/filters#filters-vs-middleware' }],
      },
      {
        text: 'Exception handling',
        desc: 'IExceptionHandler, ProblemDetails, traceId, nhiều handler cho lỗi nghiệp vụ.',
        link: '/aspnet-core/exception-handling',
        q: [
          { text: 'Validation và lỗi', link: '/aspnet-core/exception-handling#validation-errors' },
          { text: 'traceId', link: '/aspnet-core/exception-handling#traceid' },
        ],
      },
      {
        text: 'Result pattern',
        desc: 'Trả lỗi như một giá trị thay vì throw. Khi nào Result, khi nào exception.',
        link: '/aspnet-core/result-pattern',
      },
      {
        text: 'Health check',
        desc: 'Liveness và readiness, vì sao không đưa DB vào liveness, Kubernetes trong 1 phút.',
        link: '/aspnet-core/health-checks',
        q: [{ text: 'Liveness vs readiness', link: '/aspnet-core/health-checks#liveness-vs-readiness' }],
      },
      {
        text: 'Bảo mật API',
        desc: 'Một request đi qua TLS, WAF, gateway, JWT, policy, IDOR, SQL injection, Key Vault. OWASP API Top 10, PII/PHI.',
        link: '/aspnet-core/api-security',
        q: [
          { text: 'IDOR', link: '/aspnet-core/api-security#idor' },
          { text: 'Checklist', link: '/aspnet-core/api-security#secure-api-checklist' },
        ],
      },
      {
        text: 'Authentication: JWT',
        desc: 'Bạn là ai: JWT chặn gì, tự phát hành hay Entra ID, mỗi request từ Bearer token tới HttpContext.User, access/refresh token, lưu token, CSRF.',
        link: '/aspnet-core/authentication-jwt',
        q: [
          { text: 'JWT bị trộm', link: '/aspnet-core/authentication-jwt#stolen-token-question' },
          { text: 'Access vs refresh', link: '/aspnet-core/authentication-jwt#access-vs-refresh' },
          { text: 'Login tới [Authorize]', link: '/aspnet-core/authentication-jwt#login-to-authorize' },
        ],
      },
      {
        text: 'Authorization',
        desc: 'Bạn được làm gì: policy = requirement + handler, 401 hay 403, nhiều [Authorize] là AND, resource-based (maker-checker), FallbackPolicy.',
        link: '/aspnet-core/authorization',
        q: [
          { text: 'AuthN vs AuthZ', link: '/aspnet-core/authorization#authn-vs-authz' },
          { text: 'Resource-based', link: '/aspnet-core/authorization#resource-based-question' },
          { text: 'AND hay OR', link: '/aspnet-core/authorization#multiple-authorize' },
        ],
      },
      {
        text: 'REST API',
        desc: 'Status code suy ra từ một luật (400, 401, 403, 404, 409, 201, 202), idempotency, Idempotency-Key và UNIQUE constraint.',
        link: '/aspnet-core/rest-api',
        q: [
          { text: 'Status code', link: '/aspnet-core/rest-api#rest-design' },
          { text: 'POST retry', link: '/aspnet-core/rest-api#idempotent-post-retry' },
        ],
      },
      {
        text: 'Câu hỏi khác',
        desc: 'Startup, Controller hay Minimal API, background job, HttpClientFactory, caching.',
        link: '/aspnet-core/questions',
        q: [
          { text: 'Controller vs Minimal', link: '/aspnet-core/questions#controllers-vs-minimal' },
          { text: 'Background job', link: '/aspnet-core/questions#background-service' },
          { text: 'HttpClientFactory', link: '/aspnet-core/questions#httpclientfactory' },
        ],
      },
    ],
  },
  {
    title: 'Data',
    hint: 'EF Core và SQL Server dưới tải thật',
    pages: [
      {
        text: 'EF Core',
        desc: 'N+1 và cách chữa, change tracking và AsNoTracking dùng sai chỗ, optimistic concurrency qua API.',
        link: '/data/ef-core',
        q: [
          { text: 'N+1', link: '/data/ef-core#n-plus-one-51-queries' },
          { text: 'Tracking', link: '/data/ef-core#tracking-vs-no-tracking' },
          { text: 'Lost update', link: '/data/ef-core#lost-update-api' },
        ],
      },
      {
        text: 'SQL chậm và index',
        desc: 'Đo logical reads, đọc execution plan, index ghép đúng thứ tự cột, INCLUDE, keyset, giá của index.',
        link: '/data/sql-performance',
        q: [
          { text: 'Điều tra query chậm', link: '/data/sql-performance#slow-query' },
          { text: 'Index cho WHERE + ORDER BY', link: '/data/sql-performance#index-where-order-by' },
          { text: 'Quá nhiều index', link: '/data/sql-performance#too-many-indexes' },
        ],
      },
      {
        text: 'Transaction và lock',
        desc: 'Hai người cùng duyệt payout: ranh giới commit, isolation, UPDATE có điều kiện và vòng chờ lock.',
        link: '/data/transactions',
        q: [
          { text: 'Vì sao duyệt hai lần?', link: '/data/transactions#why-double-approval' },
          { text: 'Vì sao dùng UPDLOCK?', link: '/data/transactions#why-updlock' },
        ],
      },
      {
        text: 'Cache trong PayoutHub',
        desc: 'Cache-aside cho báo cáo payout, Redis, HybridCache, stampede và invalidation.',
        link: '/data/caching',
        q: [
          { text: 'Nên bắt đầu ở đâu?', link: '/data/caching#caching' },
          { text: 'Chống stampede trên cả cụm?', link: '/data/caching#cache-stampede' },
        ],
      },
      {
        text: 'Phân trang',
        desc: 'OFFSET đếm vị trí, keyset neo giá trị, cursor cho API; dòng mới chen vào, cache trang, tối ưu API page=37 đang chậm.',
        link: '/data/pagination',
        q: [
          { text: 'OFFSET, keyset, cursor?', link: '/data/pagination#offset-keyset-cursor' },
          { text: 'page=37 chậm, tối ưu sao?', link: '/data/pagination#slow-deep-page' },
        ],
      },
      {
        text: 'Bảng phình to',
        desc: 'Bảng click affiliate lên vài tỷ dòng: index, bảng tổng hợp, partition, archive, sharding, và sửa khi đã lỡ thiết kế sai.',
        link: '/data/large-tables',
        q: [
          { text: 'Bảng click vài tỷ dòng?', link: '/data/large-tables#large-click-table' },
          { text: 'Partition khác sharding?', link: '/data/large-tables#partition-vs-shard' },
        ],
      },
      {
        text: 'LINQ to SQL vs EF Core',
        desc: 'ORM trước EF: .dbml, DataContext, lazy loading bật sẵn, concurrency kiểm mọi cột, và chỗ vỡ khi lên EF Core.',
        link: '/data/linq-to-sql',
        q: [
          { text: 'Giới thiệu trong 10 giây', link: '/data/linq-to-sql#what-is-linq-to-sql' },
          { text: 'Khác EF Core', link: '/data/linq-to-sql#linq-to-sql-vs-ef-core' },
          { text: 'Migrate', link: '/data/linq-to-sql#migrate-linq-to-sql' },
        ],
      },
      {
        text: 'Semantic layer',
        desc: 'Sinh SQL thống kê từ request có cấu trúc: grain, fan trap, EXISTS thay JOIN, registry + compiler, golden test.',
        link: '/data/semantic-layer',
        q: [
          { text: 'Đếm phồng sau JOIN', link: '/data/semantic-layer#inflated-count' },
          { text: 'LLM viết SQL?', link: '/data/semantic-layer#llm-text-to-sql' },
        ],
      },
      {
        text: 'EF Core migration',
        desc: 'Script idempotent, bundle, áp lúc deploy thay vì lúc khởi động, đổi tên cột không mất dữ liệu.',
        link: '/data/migrations',
        q: [
          { text: 'Bạn áp EF Core migration lên production thế nào?', link: '/data/migrations#apply-in-production' },
          {
            text: 'Đổi tên một property rồi add migration, chuyện gì có thể xảy ra?',
            link: '/data/migrations#rename-property',
          },
        ],
      },
      {
        text: 'SQL hay NoSQL',
        desc: 'Chọn theo mẫu truy cập, nhất quán và schema; partition key, RU, cross-partition.',
        link: '/data/sql-vs-nosql',
        q: [
          { text: 'Hệ thống của bạn nên dùng SQL hay NoSQL?', link: '/data/sql-vs-nosql#sql-or-nosql' },
          { text: 'Chọn partition key cho Cosmos DB thế nào?', link: '/data/sql-vs-nosql#choose-partition-key' },
        ],
      },
      {
        text: 'Multi-tenancy',
        desc: 'DB riêng, schema riêng hay cột TenantId; global query filter, RLS, noisy neighbor.',
        link: '/data/multi-tenancy',
        q: [
          {
            text: 'Thiết kế SaaS nhiều tenant, bạn tách dữ liệu khách thế nào?',
            link: '/data/multi-tenancy#choose-tenancy-model',
          },
          {
            text: 'Làm sao chắc chắn khách A không bao giờ thấy dữ liệu của khách B?',
            link: '/data/multi-tenancy#prevent-cross-tenant',
          },
        ],
      },
      {
        text: 'Sổ cái và đối soát',
        desc: 'Double-entry, số dư bằng tổng bút toán, bút toán đảo, idempotency key, đối soát với ngân hàng.',
        link: '/data/ledger',
        q: [
          { text: 'Vì sao không lưu số dư trong một cột rồi UPDATE?', link: '/data/ledger#why-not-balance-column' },
          {
            text: 'Bank báo đã chuyển tiền nhưng hệ thống ghi pending. Bạn thiết kế thế nào để không xảy ra?',
            link: '/data/ledger#reconciliation-design',
          },
        ],
      },
      {
        text: 'Audit log',
        desc: 'Ai đổi gì lúc nào: SaveChanges interceptor, bảng append-only, temporal table.',
        link: '/data/audit-log',
        q: [{ text: 'Thiết kế audit log cho hệ thống trả tiền thế nào?', link: '/data/audit-log#design-audit-log' }],
      },
    ],
  },
  {
    title: 'Kiến trúc phân tán',
    hint: 'Microservices, messaging, DDD ở mức khái niệm',
    pages: [
      {
        text: 'Scale ngang: load balancer, stateless và leader election',
        desc: 'Thêm instance để chia request, nhưng giữ session nhất quán và job chỉ được tạo một lần.',
        link: '/architecture/scale-out',
        q: [
          { text: 'Scale ngang làm mất session?', link: '/architecture/scale-out#session-q' },
          { text: 'Hai instance có chạy trùng job?', link: '/architecture/scale-out#job-q' },
        ],
      },
      {
        text: 'Nhất quán phân tán: strong, eventual và CAP',
        desc: 'Đọc replica có thể trễ, chọn hành vi khi đứt mạng và bảo vệ đường ghi.',
        link: '/architecture/distributed-consistency',
        q: [
          { text: 'CAP có phải chọn hai?', link: '/architecture/distributed-consistency#cap-q' },
          { text: 'Replica đọc cũ thì xử lý sao?', link: '/architecture/distributed-consistency#replica-q' },
        ],
      },
      {
        text: 'Observability: từ cảnh báo tới request gây lỗi',
        desc: 'Đọc log, metric và trace, rồi dùng SLO và error budget để cảnh báo theo tác động.',
        link: '/architecture/observability',
        q: [
          { text: 'Metric, log, trace dùng lúc nào?', link: '/architecture/observability#signals-q' },
          { text: 'Error budget tính ra sao?', link: '/architecture/observability#budget-q' },
        ],
      },
      {
        text: 'Kiến trúc ứng dụng',
        desc: 'Layer khác tier; N-layer, Clean, Vertical slice, modular monolith, microservices: mỗi kiểu chữa đau gì, tốn gì; migrate một trang legacy thành module.',
        link: '/architecture/app-architecture',
        q: [
          { text: 'Clean vs N-layer', link: '/architecture/app-architecture#clean-vs-n-layer' },
          { text: 'Modular monolith', link: '/architecture/app-architecture#modular-monolith-q' },
          { text: 'Migrate trang legacy', link: '/architecture/app-architecture#migrate-legacy-page' },
        ],
      },
      {
        text: 'Nhập môn microservices',
        desc: 'Từ một transaction duyệt payout đến hai service có thể deploy riêng.',
        link: '/architecture/microservices-basics',
        q: [
          { text: 'Microservices là gì?', link: '/architecture/microservices-basics#definition-q' },
          { text: 'Khi nào cần saga?', link: '/architecture/microservices-basics#saga-q' },
        ],
      },
      {
        text: 'Microservices',
        desc: 'Khi nào tách, chia ranh giới theo nghiệp vụ, DB riêng, sync hay async bằng một câu hỏi, cascading failure.',
        link: '/architecture/microservices',
        q: [
          { text: 'Khi nào dùng', link: '/architecture/microservices#when-microservices' },
          { text: 'Sync hay async', link: '/architecture/microservices#sync-async-q' },
          { text: 'Chặn cascading', link: '/architecture/microservices#stop-cascading' },
        ],
      },
      {
        text: 'Resilience khi gọi ra ngoài',
        desc: 'PayoutHub gọi FakeBank: timeout, retry an toàn, circuit breaker, bulkhead và đối soát.',
        link: '/architecture/resilience',
        q: [
          { text: 'Retry POST chuyển tiền?', link: '/architecture/resilience#retry-transfer' },
          { text: 'Vì sao cần breaker?', link: '/architecture/resilience#retry-and-breaker' },
        ],
      },
      {
        text: 'Messaging',
        desc: 'PeekLock, dead-letter, at-least-once, idempotent consumer, queue và topic, outbox, saga.',
        link: '/architecture/messaging',
        q: [
          { text: 'Idempotent consumer', link: '/architecture/messaging#make-consumer-idempotent' },
          { text: 'Outbox', link: '/architecture/messaging#outbox-why' },
          { text: 'Saga', link: '/architecture/messaging#saga-orchestration-choreography' },
        ],
      },
      {
        text: 'DDD',
        desc: 'Entity, value object, aggregate, domain event, bounded context, repository với EF Core.',
        link: '/architecture/ddd',
        q: [
          { text: 'Aggregate', link: '/architecture/ddd#what-is-aggregate' },
          { text: 'Rule xuyên aggregate', link: '/architecture/ddd#cross-aggregate-rule' },
          { text: 'Bounded context', link: '/architecture/ddd#bounded-context-microservices' },
        ],
      },
      {
        text: 'Công cụ',
        desc: 'Kafka hay RabbitMQ, MassTransit và thư viện .NET, chạy Service Bus ở local, YARP, Polly, OpenTelemetry, Aspire.',
        link: '/architecture/tooling',
        q: [
          { text: 'Kafka vs RabbitMQ', link: '/architecture/tooling#kafka-vs-rabbitmq-q' },
          { text: 'Service Bus ở local', link: '/architecture/tooling#service-bus-local' },
        ],
      },
      {
        text: 'Hệ thống legacy',
        desc: 'WebForms nhiều host, shared library, MSMQ mất message, BinaryFormatter, gia cố tại chỗ, migrate từng thành phần.',
        link: '/architecture/legacy-system',
        q: [
          { text: 'Điểm yếu, sửa gì trước', link: '/architecture/legacy-system#legacy-weaknesses' },
          { text: 'Migrate bắt đầu từ đâu', link: '/architecture/legacy-system#legacy-migration-start' },
        ],
      },
      {
        text: 'Dự phòng',
        desc: 'Bỏ điểm chết duy nhất: nhiều instance, availability zone, geo-replication, RPO/RTO, diễn tập failover.',
        link: '/architecture/redundancy',
        q: [
          { text: 'Làm sao hệ thống không sập khi một máy chết?', link: '/architecture/redundancy#no-spof' },
          { text: 'RPO và RTO là gì, áp vào hệ thống payout thế nào?', link: '/architecture/redundancy#rpo-rto-q' },
        ],
      },
    ],
  },
  {
    title: 'System design',
    hint: 'Từ đề bài tới thiết kế, rồi đào vào từng điểm nghẽn',
    pages: [
      {
        text: 'Deploy an toàn: rolling rollout và đổi schema',
        desc: 'Phát hành theo đợt, giữ app cũ và mới cùng chạy, rồi thu dọn schema sau cửa sổ rollback.',
        link: '/system-design/safe-deployment',
        q: [
          { text: 'Đổi schema khi hai bản cùng chạy?', link: '/system-design/safe-deployment#schema-q' },
          { text: 'Chọn rolling hay blue-green?', link: '/system-design/safe-deployment#rolling-q' },
        ],
      },
      {
        text: 'Việc dài qua HTTP: 202, hàng đợi và worker',
        desc: 'Tách nhận việc khỏi xử lý, trả link theo dõi và giới hạn tải để backlog rút được.',
        link: '/system-design/async-jobs',
        q: [
          { text: 'HTTP 202 bảo đảm gì?', link: '/system-design/async-jobs#accepted-q' },
          { text: 'Queue đầy thì xử lý thế nào?', link: '/system-design/async-jobs#queue-full-q' },
        ],
      },
      {
        text: 'Báo cáo nặng: CQRS, materialized view và event sourcing',
        desc: 'Giảm truy vấn báo cáo bằng dữ liệu tính sẵn, rồi cân nhắc lưu event làm nguồn gốc.',
        link: '/system-design/read-models',
        q: [
          { text: 'CQRS cần hai database?', link: '/system-design/read-models#two-stores-q' },
          { text: 'Event sourcing khác audit log?', link: '/system-design/read-models#event-source-q' },
        ],
      },
      {
        text: 'Khung làm một bài',
        desc: 'Hỏi yêu cầu, ước lượng tải, API và data model, sơ đồ, đào sâu, trade-off theo năm trụ, ADR.',
        link: '/system-design/framework',
        q: [
          { text: 'Bắt đầu thế nào', link: '/system-design/framework#how-to-start' },
          { text: 'Không trả tiền 2 lần', link: '/system-design/framework#no-double-payout' },
        ],
      },
      {
        text: 'Flash sale: kho còn 1',
        desc: 'Cái thang phương án: update có điều kiện, optimistic, khoá dòng, giữ hàng, queue, Redis.',
        link: '/system-design/flash-sale',
        q: [
          { text: 'Không bán quá', link: '/system-design/flash-sale#flash-sale-oversell' },
          { text: 'Sao không RowVersion', link: '/system-design/flash-sale#optimistic-hot-row' },
        ],
      },
      {
        text: 'Bài mẫu: hệ thống payout',
        desc: 'Duyệt, gửi bank, webhook; data model, máy trạng thái, năm điểm hỏng và cách chữa.',
        link: '/system-design/payout-system',
        q: [
          {
            text: 'Thiết kế hệ thống trả tiền cho affiliate, đi từ lúc duyệt tới lúc tiền tới nơi',
            link: '/system-design/payout-system#design-payout-system',
          },
          {
            text: 'Webhook Failed tới sau Paid. Hệ thống của bạn làm gì?',
            link: '/system-design/payout-system#late-webhook',
          },
        ],
      },
      {
        text: 'Bài mẫu: thông báo cho triệu user',
        desc: 'Fan-out qua queue, mỗi kênh một worker, opt-out, dedupe, rate limit của provider, DLQ.',
        link: '/system-design/notifications',
        q: [
          {
            text: 'Thiết kế hệ thống gửi thông báo cho 1 triệu user qua email, push, SMS',
            link: '/system-design/notifications#design-notifications',
          },
          {
            text: 'User báo nhận cùng một email 3 lần. Bạn điều tra và sửa thế nào?',
            link: '/system-design/notifications#duplicate-email',
          },
        ],
      },
      {
        text: 'Bài mẫu: Talksum gấp 100 lần',
        desc: 'App gọi LLM khi user tăng 100 lần: token mỗi phút cạn trước, hoá đơn AI, chi phí mỗi user, cái thang chữa.',
        link: '/system-design/talksum-scale',
        q: [
          { text: 'Tăng 100 lần, gãy gì trước?', link: '/system-design/talksum-scale#ai-app-100x' },
          { text: 'Provider trả 429', link: '/system-design/talksum-scale#llm-rate-limit' },
        ],
      },
    ],
  },
  {
    title: 'Web & sản phẩm',
    hint: 'Để sản phẩm được tìm thấy',
    pages: [
      {
        text: 'SEO',
        desc: 'Crawl, render, index, rank; search intent, backlink, SPA và SSR, redirect, đo bằng GSC/GA4, được AI trích dẫn.',
        link: '/web/seo',
        q: [
          { text: 'SPA có SEO được?', link: '/web/seo#spa-seo' },
          { text: 'robots.txt vs noindex', link: '/web/seo#robots-vs-noindex' },
          { text: 'SEO thời AI', link: '/web/seo#seo-ai-era' },
        ],
      },
      {
        text: 'Tracking pixel',
        desc: 'Click redirect, pixel và cookie bên thứ ba, postback, chọn ai được ghi công, chữ ký và khử trùng.',
        link: '/web/tracking-pixel',
        q: [{ text: 'Pixel hoạt động thế nào', link: '/web/tracking-pixel#how-pixel-works' }],
      },
    ],
  },
  {
    title: 'Tích hợp hệ thống ngoài',
    hint: 'Slack, Teams, CRM: webhook, queue, rate limit',
    pages: [
      {
        text: 'Notification tương tác',
        desc: 'Gửi tin có nút, lưu channel + ts, verify chữ ký webhook, trả 200 trong 3 giây, một người sửa tin, 429, debug bot Teams.',
        link: '/integrations/interactive-notifications',
        q: [
          { text: 'Callback nút Duyệt', link: '/integrations/interactive-notifications#webhook-endpoint' },
          { text: 'Xử lý 429', link: '/integrations/interactive-notifications#handle-429' },
        ],
      },
      {
        text: 'Đồng bộ sang CRM',
        desc: 'Lưu nội bộ trước, queue mang ID, giữ ID bên kia, đọc body lỗi, dropdown thiếu option, sai thứ tự, nhiều đường ghi.',
        link: '/integrations/crm-sync',
        q: [{ text: 'Thiết kế đồng bộ', link: '/integrations/crm-sync#design-sync' }],
      },
      {
        text: 'Job định kỳ',
        desc: 'PeriodicTimer, Hangfire, Quartz, timer trigger; chạy trùng khi nhiều instance, job idempotent.',
        link: '/integrations/scheduled-jobs',
        q: [
          {
            text: 'Deploy hai instance, job định kỳ chạy hai lần. Xử lý thế nào?',
            link: '/integrations/scheduled-jobs#two-instances-q',
          },
          {
            text: 'App restart đúng giờ chạy, job cuối tháng bị lỡ. Thiết kế lại thế nào?',
            link: '/integrations/scheduled-jobs#missed-run-q',
          },
        ],
      },
    ],
  },
  {
    title: 'AI trong app',
    hint: 'Workflow, công cụ và eval cho agent',
    pages: [
      {
        text: 'Context engineering: model thấy gì khi trả lời?',
        desc: 'Chọn ngữ cảnh đúng lúc, nén lịch sử và giữ trạng thái qua nhiều lượt.',
        link: '/ai/context',
        q: [
          { text: 'Vì sao context dài vẫn bỏ sót?', link: '/ai/context#long-context-q' },
          { text: 'Nén lịch sử giữ gì?', link: '/ai/context#compaction-q' },
        ],
      },
      {
        text: 'Chọn model AI theo chi phí mỗi tác vụ đạt',
        desc: 'Đo chất lượng, độ trễ và chi phí theo tác vụ, rồi chỉnh effort, caching và routing.',
        link: '/ai/model-selection',
        q: [
          { text: 'Model rẻ có tiết kiệm hơn?', link: '/ai/model-selection#cheaper-q' },
          { text: 'Khi nào dùng prompt caching?', link: '/ai/model-selection#cache-q' },
        ],
      },
      {
        text: 'Gọi LLM trong .NET với Microsoft.Extensions.AI',
        desc: 'Dùng IChatClient, xác thực output, lọc PII và đo đường gọi provider.',
        link: '/ai/dotnet-ai',
        q: [
          { text: 'Đổi provider có tự động tương đương?', link: '/ai/dotnet-ai#provider-q' },
          { text: 'Trace LLM cần ghi gì?', link: '/ai/dotnet-ai#trace-q' },
        ],
      },
      {
        text: 'Workflow hay agent',
        desc: 'Trợ lý tra cứu affiliate và merchant, từ một lượt gọi đến workflow rồi agent.',
        link: '/ai/agents',
        q: [
          { text: 'Khi nào cần agent?', link: '/ai/agents#workflow-vs-agent' },
          { text: 'Chạy song song hay chia việc?', link: '/ai/agents#parallel-vs-orchestrator' },
        ],
      },
      {
        text: 'Thiết kế tool cho LLM',
        desc: 'Vòng lặp tool có trần, scope do server gán, schema chặt, lỗi là dữ liệu, description, prompt injection, eval.',
        link: '/ai/llm-tools',
        q: [
          { text: 'Tool an toàn', link: '/ai/llm-tools#secure-tools' },
          { text: 'Tham số sai', link: '/ai/llm-tools#bad-arguments' },
        ],
      },
      {
        text: 'RAG và reranking',
        desc: 'Từ câu hỏi đến đoạn tài liệu đủ căn cứ để nhắc ý.',
        link: '/ai/retrieval',
        q: [
          { text: 'Vì sao phải lọc trước?', link: '/ai/retrieval#cost' },
          { text: 'Khi nào báo ngoài notes?', link: '/ai/retrieval#abstain' },
        ],
      },
      {
        text: 'Eval: đo trước khi tin',
        desc: 'Biến lỗi thật thành task, chấm kết quả, đọc transcript và đo độ ổn định.',
        link: '/ai/evals',
        q: [
          { text: 'Bắt đầu bộ eval', link: '/ai/evals#start-eval' },
          { text: 'pass@k và pass^k', link: '/ai/evals#compare-pass-metrics' },
        ],
      },
      {
        text: 'Giao việc code cho agent',
        desc: 'Duyệt plan, check pass/fail, hook và deny rule, reviewer context mới, cổng prod, giữ hiểu code.',
        link: '/ai/coding-agents',
        q: [
          { text: 'Bạn kiểm soát chất lượng code do AI agent viết thế nào?', link: '/ai/coding-agents#control-agent' },
          { text: 'Dùng AI có làm developer kém đi không?', link: '/ai/coding-agents#ai-skill-q' },
        ],
      },
    ],
  },
  {
    title: 'Azure',
    hint: 'Serverless và workflow dài',
    pages: [
      {
        text: 'Azure Functions & Durable Functions',
        desc: 'Trigger, isolated worker, history và replay, orchestrator deterministic, activity idempotent, pause/resume một agent run.',
        link: '/azure/durable-functions',
        q: [
          { text: 'Replay chạy thế nào', link: '/azure/durable-functions#how-replay-works' },
          { text: 'Vì sao deterministic', link: '/azure/durable-functions#why-deterministic' },
          { text: 'Pause, override agent', link: '/azure/durable-functions#control-agent-run' },
        ],
      },
      {
        text: 'App Service và Key Vault',
        desc: 'Plan, slot, scale out, app settings, Key Vault reference qua managed identity, xoay secret.',
        link: '/azure/app-service-key-vault',
        q: [
          {
            text: 'Bạn giữ connection string production ở đâu và app đọc nó thế nào?',
            link: '/azure/app-service-key-vault#where-secrets',
          },
          {
            text: 'Deploy không downtime trên App Service thế nào?',
            link: '/azure/app-service-key-vault#zero-downtime',
          },
        ],
      },
      {
        text: 'Chọn dịch vụ Azure',
        desc: 'Service Bus, Event Grid hay Event Hubs; App Service, Functions, Container Apps hay AKS.',
        link: '/azure/choose-services',
        q: [
          {
            text: 'Service Bus, Event Grid và Event Hubs khác nhau thế nào?',
            link: '/azure/choose-services#messaging-choice',
          },
          {
            text: 'Bạn chạy một .NET API và một worker trên Azure ở đâu?',
            link: '/azure/choose-services#compute-choice',
          },
        ],
      },
    ],
  },
  {
    title: 'Testing',
    hint: 'Unit, integration, SQL thật trong container',
    pages: [
      {
        text: 'Chiến lược test',
        desc: 'Unit cho rule nghiệp vụ, integration cho controller + EF + SQL, test double, vì sao không dùng EF InMemory.',
        link: '/testing/test-strategy',
        q: [
          {
            text: 'Unit test và integration test khác nhau thế nào, khi nào dùng loại nào?',
            link: '/testing/test-strategy#unit-vs-integration',
          },
          {
            text: 'Vì sao không nên test bằng EF Core InMemory provider?',
            link: '/testing/test-strategy#why-not-inmemory',
          },
        ],
      },
      {
        text: 'Integration test',
        desc: 'WebApplicationFactory thay service, Testcontainers dựng SQL Server thật, fixture, reset dữ liệu.',
        link: '/testing/integration-tests',
        q: [
          {
            text: 'Bạn viết integration test cho ASP.NET Core API thế nào?',
            link: '/testing/integration-tests#how-integration-test',
          },
        ],
      },
    ],
  },
  {
    title: 'Hệ thống',
    hint: 'Container, Kubernetes',
    soon: { text: 'Sắp học ở M8', link: '/progress/plan#m8' },
    pages: [
      {
        text: 'Docker và Compose',
        desc: 'Image và container, Dockerfile multi-stage, layer cache, compose chạy Api + FakeBank + SQL Server.',
        link: '/devops/docker',
        q: [
          {
            text: 'Image và container khác nhau thế nào? Viết Dockerfile cho app .NET ra sao?',
            link: '/devops/docker#image-container-q',
          },
        ],
      },
      {
        text: 'Kubernetes cơ bản',
        desc: 'Pod, Deployment, Service, Ingress, ConfigMap/Secret, rolling update, CrashLoopBackOff.',
        link: '/devops/kubernetes',
        q: [
          {
            text: 'Giải thích pod, deployment, service. Rolling update tránh downtime thế nào?',
            link: '/devops/kubernetes#k8s-basics-q',
          },
        ],
      },
    ],
  },
]
</script>

<template>
  <div class="home-toc">
    <section v-for="(g, i) in groups" :key="g.title" class="group" :aria-label="g.title">
      <header>
        <span class="num">{{ i + 1 }}</span>
        <h2>{{ g.title }}</h2>
        <span class="hint">{{ g.hint }}</span>
        <a v-if="g.soon" class="soon-link" :href="withBase(g.soon.link)">{{ g.soon.text }} →</a>
      </header>

      <div class="cards">
        <article v-for="p in g.pages" :key="p.text" class="card" :class="{ soon: !p.link }">
          <a v-if="p.link" class="title" :href="withBase(p.link)">{{ p.text }}</a>
          <span v-else class="title">{{ p.text }}</span>
          <p class="desc">{{ p.desc }}</p>
          <div v-if="p.q" class="qs">
            <a v-for="q in p.q" :key="q.link" class="q" :href="withBase(q.link)">{{ q.text }}</a>
          </div>
        </article>
      </div>
    </section>

    <nav class="toc-footer" aria-label="Tra cứu và tiến độ">
      <span class="label">Tra cứu</span>
      <a :href="withBase('/reference/')">Mục lục câu hỏi</a>
      <a :href="withBase('/reference/glossary')">Glossary</a>
      <span class="label">Tiến độ</span>
      <a :href="withBase('/progress/plan')">Plan M1–M8</a>
      <a :href="withBase('/progress/learning-log')">Learning log</a>
    </nav>
  </div>
</template>

<style scoped>
/* Giống VPHero: padding ở ngoài, khung 1152px ở trong, nên mép trái khớp với hero */
.home-toc {
  padding: 0 24px 64px;
}
.home-toc > * {
  max-width: 1152px;
  margin-left: auto;
  margin-right: auto;
}
@media (min-width: 640px) {
  .home-toc {
    padding: 0 48px 64px;
  }
}
@media (min-width: 960px) {
  .home-toc {
    padding: 0 64px 64px;
  }
}

.group + .group {
  margin-top: 56px;
}
@media (min-width: 960px) {
  .group + .group {
    margin-top: 64px;
  }
}

header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 10px;
  margin-bottom: 12px;
}
.num {
  align-self: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-weight: 700;
  font-size: 13px;
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}
h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  border: 0;
  padding: 0;
}
.hint {
  font-size: 13px;
  color: var(--vp-c-text-2);
}
.soon-link {
  font-size: 13px;
  font-weight: 600;
  color: var(--vp-c-brand-1);
  text-decoration: none;
}
.soon-link:hover {
  text-decoration: underline;
}

/* Lưới tự xuống dòng: thêm card không phải sửa layout */
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 12px;
}

.card {
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-bg-soft);
  border-radius: 12px;
  padding: 18px 20px;
  transition: border-color 0.25s;
}
.card:hover {
  border-color: var(--vp-c-brand-1);
}
.card.soon {
  background: transparent;
  border: 1px dashed var(--vp-c-divider);
}
.card.soon:hover {
  border-color: var(--vp-c-divider);
}

.title {
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
  color: var(--vp-c-text-1);
  text-decoration: none;
}
a.title:hover,
.card:hover a.title {
  color: var(--vp-c-brand-1);
}
/* Cả card bấm được: link tiêu đề phủ lên toàn card; chip nằm trên lớp phủ nên vẫn dẫn tới mục riêng */
a.title::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  border-radius: 12px;
}
.card.soon .title {
  color: var(--vp-c-text-2);
}

.desc {
  flex: 1;
  margin: 6px 0 0;
  font-size: 14px;
  line-height: 22px;
  color: var(--vp-c-text-2);
}

.qs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 12px;
}
.q {
  position: relative;
  z-index: 2;
  font-size: 12px;
  line-height: 20px;
  padding: 0 8px;
  border-radius: 10px;
  color: var(--vp-c-text-2);
  background: var(--vp-c-default-soft);
  text-decoration: none;
}
.q:hover {
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.toc-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 14px;
  margin-top: 36px;
  padding-top: 16px;
  border-top: 1px solid var(--vp-c-divider);
  font-size: 14px;
}
.toc-footer .label {
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--vp-c-text-3);
}
.toc-footer .label:not(:first-child) {
  margin-left: 10px;
}
.toc-footer a {
  color: var(--vp-c-brand-1);
  text-decoration: none;
}
.toc-footer a:hover {
  text-decoration: underline;
}
</style>
