import type { DefaultTheme } from 'vitepress'

// Mỗi nhóm sidebar ứng với một folder trong docs/: URL, file và menu đi cùng một cấu trúc.
// Thứ tự nhóm và trang = trình tự học, khớp với mục lục ở trang home (theme/components/HomeToc.vue).
// Mỗi chủ đề một trang: bài học ở trên, câu phỏng vấn ở dưới. Trang mới: tạo file trong đúng folder
// rồi thêm một dòng vào nhóm tương ứng ở đây.

export const nav: DefaultTheme.NavItem[] = [
  { text: 'Mục lục', link: '/reference/' },
  { text: 'Lộ trình', link: '/progress/roadmap' },
  { text: 'Plan', link: '/progress/plan' },
  { text: 'Bản đồ dự án', link: '/progress/project-map' },
  { text: 'Azure', link: '/azure/durable-functions' },
]

export const sidebar: DefaultTheme.Sidebar = [
  {
    text: '1 · Nền tảng C#',
    collapsed: false,
    items: [
      { text: '.NET Framework vs .NET', link: '/dotnet/framework-vs-core' },
      { text: 'OOP', link: '/dotnet/oop-fundamentals' },
      { text: 'Kiểu dữ liệu C#', link: '/dotnet/csharp-types' },
      { text: 'SOLID & pattern', link: '/dotnet/solid-patterns' },
      { text: 'C# hiện đại', link: '/dotnet/modern-csharp' },
      { text: 'Collections & LINQ', link: '/dotnet/collections-linq' },
      { text: 'Tiền và thời gian: decimal, DateTimeOffset', link: '/dotnet/money-time' },
    ],
  },
  {
    text: '2 · Runtime',
    collapsed: false,
    items: [
      { text: 'Memory & GC', link: '/runtime/memory' },
      { text: 'Async & Concurrency', link: '/runtime/async' },
      { text: 'Async: từ nút bấm tới DB', link: '/runtime/async-flow' },
      { text: 'Channel: producer, consumer', link: '/runtime/channels' },
    ],
  },
  {
    text: '3 · ASP.NET Core',
    collapsed: false,
    items: [
      { text: 'Dependency Injection', link: '/aspnet-core/dependency-injection' },
      { text: 'Options pattern', link: '/aspnet-core/options-pattern' },
      { text: 'Logging', link: '/aspnet-core/logging' },
      { text: 'Middleware pipeline', link: '/aspnet-core/middleware' },
      { text: 'Filter', link: '/aspnet-core/filters' },
      { text: 'Exception handling', link: '/aspnet-core/exception-handling' },
      { text: 'Result pattern', link: '/aspnet-core/result-pattern' },
      { text: 'Health check', link: '/aspnet-core/health-checks' },
      { text: 'Bảo mật API', link: '/aspnet-core/api-security' },
      { text: 'Authentication: đăng nhập và JWT', link: '/aspnet-core/authentication-jwt' },
      { text: 'Authorization: policy, resource', link: '/aspnet-core/authorization' },
      { text: 'REST API: status code, idempotency', link: '/aspnet-core/rest-api' },
      { text: 'Câu hỏi khác', link: '/aspnet-core/questions' },
    ],
  },
  {
    text: '4 · Data',
    collapsed: false,
    items: [
      { text: 'EF Core: query, tracking, concurrency', link: '/data/ef-core' },
      { text: 'EF Core migration: script, bundle, deploy', link: '/data/migrations' },
      { text: 'SQL chậm và index', link: '/data/sql-performance' },
      { text: 'Phân trang: OFFSET, keyset, cursor', link: '/data/pagination' },
      { text: 'Transaction và lock', link: '/data/transactions' },
      { text: 'Cache trong PayoutHub', link: '/data/caching' },
      { text: 'Bảng phình to: partition, sharding', link: '/data/large-tables' },
      { text: 'SQL hay NoSQL: chọn theo mẫu truy cập', link: '/data/sql-vs-nosql' },
      { text: 'Multi-tenancy: tách dữ liệu khách', link: '/data/multi-tenancy' },
      { text: 'Sổ cái và đối soát tiền', link: '/data/ledger' },
      { text: 'Audit log: ai sửa gì, lúc nào', link: '/data/audit-log' },
      { text: 'LINQ to SQL vs EF Core', link: '/data/linq-to-sql' },
      { text: 'Semantic layer: sinh SQL thống kê', link: '/data/semantic-layer' },
    ],
  },
  {
    text: '5 · Kiến trúc phân tán',
    collapsed: false,
    items: [
      { text: 'Kiến trúc ứng dụng: layer → service', link: '/architecture/app-architecture' },
      { text: 'Nhập môn microservices qua duyệt payout', link: '/architecture/microservices-basics' },
      { text: 'Microservices', link: '/architecture/microservices' },
      { text: 'Resilience khi gọi ra ngoài', link: '/architecture/resilience' },
      { text: 'Nhất quán phân tán: strong, eventual và CAP', link: '/architecture/distributed-consistency' },
      { text: 'Observability: từ cảnh báo tới request gây lỗi', link: '/architecture/observability' },
      { text: 'Messaging: queue, outbox, saga', link: '/architecture/messaging' },
      { text: 'Scale ngang: load balancer, stateless và leader election', link: '/architecture/scale-out' },
      { text: 'Dự phòng: bỏ điểm chết duy nhất', link: '/architecture/redundancy' },
      { text: 'DDD', link: '/architecture/ddd' },
      { text: 'Công cụ: broker, thư viện', link: '/architecture/tooling' },
      { text: 'Hệ thống legacy nhiều host', link: '/architecture/legacy-system' },
    ],
  },
  {
    text: 'System design',
    collapsed: false,
    items: [
      { text: 'Khung làm một bài', link: '/system-design/framework' },
      { text: 'Flash sale: kho còn 1', link: '/system-design/flash-sale' },
      { text: 'Deploy an toàn: rolling rollout và đổi schema', link: '/system-design/safe-deployment' },
      { text: 'Việc dài qua HTTP: 202, hàng đợi và worker', link: '/system-design/async-jobs' },
      { text: 'Báo cáo nặng: CQRS, materialized view và event sourcing', link: '/system-design/read-models' },
      { text: 'Bài mẫu: hệ thống payout', link: '/system-design/payout-system' },
      { text: 'Bài mẫu: gửi thông báo cho triệu user', link: '/system-design/notifications' },
      { text: 'Bài mẫu: Talksum gấp 100 lần', link: '/system-design/talksum-scale' },
    ],
  },
  {
    text: '6 · Web & sản phẩm',
    collapsed: false,
    items: [
      { text: 'SEO: từ crawl tới AI trích dẫn', link: '/web/seo' },
      { text: 'Tracking và tracking pixel', link: '/web/tracking-pixel' },
    ],
  },
  {
    text: '7 · Tích hợp hệ thống ngoài',
    collapsed: false,
    items: [
      { text: 'Notification tương tác: Slack, Teams', link: '/integrations/interactive-notifications' },
      { text: 'Đồng bộ sang CRM qua queue', link: '/integrations/crm-sync' },
      { text: 'Job định kỳ: PeriodicTimer, Hangfire, Quartz', link: '/integrations/scheduled-jobs' },
    ],
  },
  {
    text: '8 · AI trong app',
    collapsed: false,
    items: [
      { text: 'Workflow hay agent', link: '/ai/agents' },
      { text: 'Thiết kế tool cho LLM', link: '/ai/llm-tools' },
      { text: 'RAG và reranking', link: '/ai/retrieval' },
      { text: 'Context engineering: model thấy gì khi trả lời?', link: '/ai/context' },
      { text: 'Chọn model AI theo chi phí mỗi tác vụ đạt', link: '/ai/model-selection' },
      { text: 'Gọi LLM trong .NET với Microsoft.Extensions.AI', link: '/ai/dotnet-ai' },
      { text: 'Eval: đo trước khi tin', link: '/ai/evals' },
      { text: 'Giao việc code cho agent', link: '/ai/coding-agents' },
    ],
  },
  {
    text: '9 · Azure',
    collapsed: false,
    items: [
      { text: 'Azure Functions & Durable Functions', link: '/azure/durable-functions' },
      { text: 'App Service và Key Vault', link: '/azure/app-service-key-vault' },
      { text: 'Chọn dịch vụ Azure', link: '/azure/choose-services' },
    ],
  },
  {
    text: '10 · Testing',
    collapsed: false,
    items: [
      { text: 'Chiến lược test: unit hay integration', link: '/testing/test-strategy' },
      { text: 'Integration test: WebApplicationFactory, Testcontainers', link: '/testing/integration-tests' },
    ],
  },
  {
    text: '11 · DevOps',
    collapsed: false,
    items: [
      { text: 'Docker và Compose', link: '/devops/docker' },
      { text: 'Kubernetes cơ bản', link: '/devops/kubernetes' },
    ],
  },
  {
    text: 'Legacy',
    collapsed: true,
    items: [{ text: 'Hướng dẫn cũ: Teams bot', link: '/legacy/' }],
  },
  {
    text: 'Tra cứu',
    items: [
      { text: 'Mục lục câu hỏi', link: '/reference/' },
      { text: 'Mục lục theo nhóm', link: '/reference/topics' },
      { text: 'Glossary', link: '/reference/glossary' },
    ],
  },
  {
    text: 'Tiến độ',
    items: [
      { text: 'Lộ trình cốt lõi', link: '/progress/roadmap' },
      { text: 'Plan (M1–M8)', link: '/progress/plan' },
      { text: 'Bản đồ dự án', link: '/progress/project-map' },
      { text: 'Learning log', link: '/progress/learning-log' },
    ],
  },
]
