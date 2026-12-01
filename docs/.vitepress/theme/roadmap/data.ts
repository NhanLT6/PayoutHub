// Dữ liệu lộ trình trên trang home (RoadmapTree.vue).
// Đọc từ trên xuống: mỗi chặng dựa trên chặng trước. Chặng -> chủ đề -> nhánh con.
//
// Đổi trạng thái học: sửa `status` của đúng dòng ('ok' | 'weak' | 'todo').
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
  /** Nhánh trọng tâm phỏng vấn: vẽ to hơn, màu riêng. */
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
          { text: 'Race condition, lock', icon: 'lu:swords', status: 'todo', link: '/runtime/async#thread-safety' },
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
          { text: 'Một request qua 13 trạm', icon: 'lu:lock', status: 'ok', link: '/aspnet-core/api-security' },
          { text: 'Rate limiting', icon: 'lu:hand', status: 'todo' },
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
          { text: 'Migration', icon: 'lu:arrow-up-from-line', status: 'todo' },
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
        kids: [
          { text: 'Tất cả hoặc không gì', icon: 'lu:undo-2', status: 'todo' },
          { text: 'Isolation level', icon: 'lu:eye-off', status: 'todo' },
          { text: 'Optimistic vs pessimistic', icon: 'lu:users', status: 'todo' },
          { text: 'UPDATE ... WHERE nguyên tử', icon: 'lu:atom', status: 'todo' },
        ],
      },
      {
        text: 'Cache',
        icon: 'si:redis',
        status: 'todo',
        link: '/aspnet-core/questions#caching',
        kids: [
          { text: 'In-memory vs distributed', icon: 'lu:memory-stick', status: 'todo' },
          { text: 'Hết hạn, invalidation', icon: 'lu:calendar-x', status: 'todo' },
        ],
      },
      {
        text: 'Dữ liệu lớn dần',
        icon: 'lu:chart-no-axes-column-increasing',
        status: 'todo',
        kids: [
          { text: 'Keyset pagination', icon: 'lu:bookmark', status: 'todo' },
          { text: 'Read replica', icon: 'lu:copy-plus', status: 'todo' },
          { text: 'Partition, archive', icon: 'lu:table-2', status: 'todo' },
          { text: 'SQL hay NoSQL', icon: 'lu:git-fork', status: 'todo' },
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
        kids: [
          { text: 'Layered, Clean', icon: 'lu:layers', status: 'todo' },
          { text: 'Vertical slice', icon: 'lu:slice', status: 'todo' },
          { text: 'DDD vừa đủ', icon: 'lu:shapes', status: 'ok', link: '/architecture/ddd' },
        ],
      },
      {
        text: 'Test',
        icon: 'lu:flask-conical',
        status: 'todo',
        kids: [
          { text: 'Unit vs integration', icon: 'lu:test-tube-diagonal', status: 'todo' },
          { text: 'WebApplicationFactory', icon: 'lu:factory', status: 'todo' },
          { text: 'Testcontainers', icon: 'si:docker', status: 'todo' },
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
          { text: 'Dockerfile, image', icon: 'lu:package', status: 'todo' },
          { text: 'Compose', icon: 'lu:container', status: 'todo' },
        ],
      },
      {
        text: 'CI/CD',
        icon: 'si:githubactions',
        status: 'todo',
        kids: [
          { text: 'Build, test chặn bản lỗi', icon: 'lu:octagon-x', status: 'todo' },
          { text: 'Deploy, secret theo môi trường', icon: 'lu:key-round', status: 'todo' },
          { text: 'Rolling, blue-green', icon: 'lu:arrow-right-left', status: 'todo' },
          { text: 'Feature flag', icon: 'lu:flag', status: 'todo' },
        ],
      },
      {
        text: 'Azure',
        icon: 'lu:cloud',
        status: 'ok',
        link: '/azure/durable-functions',
        kids: [
          { text: 'Functions, Durable', icon: 'lu:zap', status: 'ok', link: '/azure/durable-functions' },
          { text: 'App Service, Key Vault', icon: 'lu:vault', status: 'todo' },
        ],
      },
      {
        text: 'Quan sát',
        icon: 'si:opentelemetry',
        status: 'todo',
        kids: [
          { text: 'Log, metric, trace', icon: 'lu:activity', status: 'todo' },
          { text: 'Alert, dashboard', icon: 'lu:bell-ring', status: 'todo' },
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
        kids: [
          { text: 'App stateless', icon: 'lu:feather', status: 'todo' },
          { text: 'Load balancer, autoscale', icon: 'lu:split', status: 'todo' },
          { text: 'Nhiều instance: distributed lock', icon: 'lu:lock', status: 'todo' },
          { text: 'CDN', icon: 'lu:globe', status: 'todo' },
        ],
      },
      {
        text: 'Microservices',
        icon: 'lu:boxes',
        status: 'ok',
        link: '/architecture/microservices',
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
        link: '/architecture/microservices#cascading-failure',
        kids: [
          { text: 'Timeout, retry', icon: 'lu:rotate-ccw', status: 'todo' },
          { text: 'Circuit breaker', icon: 'lu:zap-off', status: 'todo' },
        ],
      },
      {
        text: 'Hạ tầng',
        icon: 'si:kubernetes',
        status: 'todo',
        kids: [{ text: 'Kubernetes cơ bản', icon: 'lu:ship-wheel', status: 'todo' }],
      },
    ],
  },
  {
    title: 'System design',
    icon: 'lu:pencil-ruler',
    focus: 'design',
    pin: 'Bắt đầu ở đây',
    note: 'Phỏng vấn đi từ trên xuống: một bài thiết kế, rồi xoáy vào từng khối, rồi tới kiến thức nền',
    topics: [
      {
        text: 'Khung làm một bài',
        icon: 'lu:list-checks',
        status: 'todo',
        kids: [
          { text: 'Hỏi yêu cầu, chốt phạm vi', icon: 'lu:message-circle-question', status: 'todo' },
          { text: 'Ước lượng tải', icon: 'lu:calculator', status: 'todo' },
          { text: 'API và data model', icon: 'lu:file-json', status: 'todo' },
          { text: 'Sơ đồ, điểm nghẽn, trade-off', icon: 'lu:waypoints', status: 'todo' },
        ],
      },
      {
        text: 'Các khối xây dựng',
        icon: 'lu:blocks',
        status: 'todo',
        kids: [
          { text: 'Load balancer', icon: 'lu:split', status: 'todo' },
          { text: 'Cache', icon: 'si:redis', status: 'todo', link: '/aspnet-core/questions#caching' },
          { text: 'Queue', icon: 'lu:mail', status: 'weak', link: '/architecture/messaging' },
          { text: 'DB replica, partition', icon: 'lu:copy-plus', status: 'todo' },
          { text: 'CDN', icon: 'lu:globe', status: 'todo' },
          { text: 'Rate limiter', icon: 'lu:hand', status: 'todo' },
        ],
      },
      {
        text: 'Bài mẫu',
        icon: 'lu:drafting-compass',
        status: 'todo',
        kids: [
          { text: 'Hệ thống payout', icon: 'lu:landmark', status: 'todo' },
          { text: 'Flash sale', icon: 'lu:shopping-cart', status: 'todo' },
          { text: 'Gửi thông báo cho triệu user', icon: 'lu:bell-ring', status: 'todo' },
          { text: 'Talksum gấp 100 lần', icon: 'lu:mic', status: 'todo' },
        ],
      },
      {
        text: 'Xoáy: nhiều người chạm một thứ',
        icon: 'lu:users',
        status: 'weak',
        builds: 'chặng 3 và 6',
        kids: [
          { text: '2 người sửa 1 record', icon: 'lu:git-compare', status: 'weak' },
          { text: 'Kho còn 1, 1000 người mua', icon: 'lu:shopping-cart', status: 'todo' },
          { text: 'Bấm 2 lần, trả tiền 2 lần', icon: 'lu:mouse-pointer-click', status: 'weak' },
          { text: 'Lên 2 instance, job chạy 2 lần', icon: 'lu:copy', status: 'todo' },
        ],
      },
      {
        text: 'Xoáy: nhiều hơn sức chứa',
        icon: 'lu:gauge',
        status: 'todo',
        builds: 'chặng 3 và 6',
        kids: [
          { text: 'Traffic tăng đột biến không sập', icon: 'lu:trending-up', status: 'todo' },
          {
            text: 'Endpoint chậm dần khi data lớn',
            icon: 'lu:snail',
            status: 'weak',
            link: '/aspnet-core/questions#slow-api',
          },
          { text: 'Report nặng kéo chậm cả hệ thống', icon: 'lu:file-chart-column', status: 'todo' },
          { text: 'Cache hết hạn, DB bị dội', icon: 'lu:footprints', status: 'todo' },
        ],
      },
      {
        text: 'Xoáy: thứ khác có thể hỏng',
        icon: 'lu:unplug',
        status: 'weak',
        builds: 'chặng 2 và 6',
        kids: [
          { text: 'API ngân hàng chậm, sập', icon: 'lu:landmark', status: 'weak' },
          { text: 'Lưu DB xong, gửi message lỗi', icon: 'lu:mail-x', status: 'weak' },
          { text: 'Việc dài làm request timeout', icon: 'lu:hourglass', status: 'todo' },
        ],
      },
      {
        text: 'Xoáy: thay đổi khi đang chạy',
        icon: 'lu:refresh-ccw-dot',
        status: 'todo',
        builds: 'chặng 5',
        kids: [
          { text: 'Deploy không downtime, cả khi đổi schema', icon: 'lu:rocket', status: 'todo' },
          { text: 'Lỗi prod lúc 2 giờ sáng', icon: 'lu:moon', status: 'todo' },
          { text: 'Migrate hệ cũ từng phần', icon: 'lu:route', status: 'ok', link: '/architecture/legacy-system' },
        ],
      },
    ],
  },
  {
    title: 'AI',
    icon: 'lu:sparkles',
    focus: 'ai',
    note: 'Gần như buổi nào cũng hỏi: AI trong sản phẩm, và AI trong cách làm phần mềm',
    topics: [
      {
        text: 'Chọn model',
        icon: 'lu:scale',
        status: 'todo',
        kids: [
          { text: 'Thông minh, giá, độ trễ', icon: 'lu:triangle', status: 'todo' },
          { text: 'Chia task cho model hợp', icon: 'lu:git-fork', status: 'todo' },
          { text: 'Chi phí trên mỗi kết quả', icon: 'lu:receipt', status: 'todo' },
        ],
      },
      {
        text: 'AI trong sản phẩm',
        icon: 'lu:brain-circuit',
        status: 'ok',
        link: '/ai/llm-tools',
        kids: [
          { text: 'AI hay code', icon: 'lu:git-fork', status: 'ok', link: '/ai/llm-tools#ai-vs-code' },
          { text: 'Tool calling', icon: 'lu:wrench', status: 'ok', link: '/ai/llm-tools#loop' },
          { text: 'RAG', icon: 'lu:file-search', status: 'todo' },
          { text: 'Prompt injection', icon: 'lu:syringe', status: 'ok', link: '/ai/llm-tools#injection' },
        ],
      },
      {
        text: 'Giao việc cho agent viết code',
        icon: 'lu:bot',
        status: 'todo',
        kids: [
          { text: 'Mức tự động theo rủi ro', icon: 'lu:sliders-horizontal', status: 'todo' },
          { text: 'Duyệt plan trước khi code', icon: 'lu:clipboard-list', status: 'todo' },
          { text: 'Test, hook: pass hoặc fail', icon: 'lu:circle-check', status: 'todo' },
          { text: 'Reviewer có context mới', icon: 'lu:eye', status: 'todo' },
          { text: 'Agent không qua cổng production', icon: 'lu:octagon-x', status: 'todo' },
        ],
      },
      {
        text: 'Eval',
        icon: 'lu:clipboard-check',
        status: 'weak',
        link: '/ai/llm-tools#testing',
        kids: [
          { text: '20–50 task từ lỗi thật', icon: 'lu:bug', status: 'todo' },
          { text: 'Chấm kết quả, không chấm đường đi', icon: 'lu:flag', status: 'todo' },
          { text: 'pass@k và pass^k', icon: 'lu:dices', status: 'todo' },
          { text: 'Đọc transcript', icon: 'lu:scroll-text', status: 'todo' },
        ],
      },
      {
        text: 'Giữ hiểu biết về hệ thống',
        icon: 'lu:map',
        status: 'todo',
        kids: [
          { text: 'ADR: vì sao chọn vậy', icon: 'lu:file-text', status: 'todo' },
          { text: 'Sơ đồ hệ thống luôn mới', icon: 'lu:network', status: 'todo' },
          { text: 'Người chủ đọc đường găng', icon: 'lu:user-check', status: 'todo' },
          { text: 'Rollout từng phần, rollback được', icon: 'lu:undo-2', status: 'todo' },
        ],
      },
    ],
  },
]
