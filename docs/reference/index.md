---
title: Mục lục câu hỏi
---

# Mục lục câu hỏi

Mọi câu hỏi kiểu phỏng vấn trên site, chia theo chủ đề. Trang nào có bài học thì câu hỏi nằm ở cuối trang đó. Mỗi câu có 4 phần: **Trả lời nhanh**, **Bản chất**, **Ở dự án thật** (thu gọn), **Bẫy & follow-up**.

::: tip Công thức cho câu hỏi trả bài
Nói định nghĩa trong 1 câu (Trả lời nhanh), rồi nối ngay sang 1 case bạn từng làm (Ở dự án thật), kết bằng 1 trade-off hoặc trường hợp không nên dùng. Interviewer gần như luôn đi theo hướng bạn mở ra, và phần thứ hai mới là chỗ senior được chấm điểm.
:::

## C# & .NET

### [.NET Framework vs .NET](/dotnet/framework-vs-core)

- [Bản đồ phiên bản](/dotnet/framework-vs-core#version-map)
- [Bảng đối chiếu: thứ bạn dùng hằng ngày → thứ thay thế](/dotnet/framework-vs-core#framework-to-core-map)
- [.NET Framework và .NET (Core) khác nhau thế nào?](/dotnet/framework-vs-core#framework-vs-core)
- [Kestrel là gì? Có còn cần IIS không?](/dotnet/framework-vs-core#kestrel)
- [Tại sao không còn HttpContext.Current?](/dotnet/framework-vs-core#httpcontext-current)
- [Config hoạt động thế nào? Thay Web.config bằng gì?](/dotnet/framework-vs-core#configuration)
- [Migrate một app .NET Framework lên .NET 8 thế nào?](/dotnet/framework-vs-core#migration-strategy)
- [Walk me through your migration: verify data, cutover DB đang chạy](/dotnet/framework-vs-core#migration-walkthrough)

### [OOP](/dotnet/oop-fundamentals)

- [4 tính chất của OOP](/dotnet/oop-fundamentals#oop)
- [Abstract class vs interface](/dotnet/oop-fundamentals#abstract-vs-interface)
- [Overriding vs overloading vs new (method hiding)](/dotnet/oop-fundamentals#override-overload-new)

### [Kiểu dữ liệu C#](/dotnet/csharp-types)

- [const vs readonly vs static readonly](/dotnet/csharp-types#const-readonly)
- [struct vs class vs record](/dotnet/csharp-types#struct-class-record)
- [String immutable nghĩa là gì? == vs Equals vs ReferenceEquals](/dotnet/csharp-types#string-equality)
- [ref vs out vs in](/dotnet/csharp-types#ref-out-in)

### [SOLID & pattern](/dotnet/solid-patterns)

- [SOLID](/dotnet/solid-patterns#solid)
- [Design pattern hay bị hỏi (và chỗ chúng có sẵn trong .NET)](/dotnet/solid-patterns#design-patterns)
- [DRY, KISS, YAGNI](/dotnet/solid-patterns#dry-kiss-yagni)

### [C# hiện đại](/dotnet/modern-csharp)

- [Bản đồ theo version](/dotnet/modern-csharp#csharp-versions)
- [Nullable reference types](/dotnet/modern-csharp#nullable)
- [Pattern matching và switch expression](/dotnet/modern-csharp#pattern-matching)
- [Primary constructor, required, init](/dotnet/modern-csharp#primary-ctor)
- [Mấy cú pháp nhỏ hay gặp trong code mẫu](/dotnet/modern-csharp#small-syntax)

### [Collections & LINQ](/dotnet/collections-linq)

- [Độ phức tạp cần thuộc](/dotnet/collections-linq#complexity)
- [Dictionary hoạt động bên trong thế nào?](/dotnet/collections-linq#dictionary)
- [Nên nhận và trả về kiểu collection nào?](/dotnet/collections-linq#collection-types)
- [IEnumerable vs IQueryable](/dotnet/collections-linq#ienumerable-vs-iqueryable)
- [Deferred execution và multiple enumeration](/dotnet/collections-linq#deferred-execution)
- [Các cặp toán tử LINQ hay bị hỏi](/dotnet/collections-linq#linq-pairs)
- [Big-O và các bẫy O(n²) ẩn trong code business](/dotnet/collections-linq#hidden-on2)

### [Tiền và thời gian](/dotnet/money-time#interview)

- [Vì sao không dùng double cho tiền?](/dotnet/money-time#double-vs-decimal)
- [DateTime và DateTimeOffset khác nhau thế nào? Lưu giờ ra sao?](/dotnet/money-time#datetime-vs-datetimeoffset)

## Runtime & Async

### [Runtime & Memory](/runtime/memory)

- [Code C# chạy như thế nào? CLR, IL, JIT](/runtime/memory#clr-il-jit)
- [Value type vs reference type, stack vs heap](/runtime/memory#value-vs-reference)
- [Boxing / unboxing](/runtime/memory#boxing)
- [GC hoạt động thế nào?](/runtime/memory#gc)
- [GC chạy khi nào? Làm sao biết nó đang chạy và có vấn đề?](/runtime/memory#gc-diagnostics)
- [IDisposable, using, finalizer](/runtime/memory#idisposable)
- [Có GC rồi sao vẫn bị memory leak?](/runtime/memory#memory-leak)
- [`Span<T>`, `Memory<T>`, ArrayPool](/runtime/memory#span-memory)

### [Async & Concurrency](/runtime/async)

- [Async/await giải quyết vấn đề gì?](/runtime/async#why-async)
- [await thực sự chạy thế nào?](/runtime/async#how-await-works)
- [Task vs Thread. Khi nào dùng Task.Run?](/runtime/async#task-vs-thread)
- [Concurrency vs parallelism](/runtime/async#concurrency-vs-parallelism)
- [SynchronizationContext và ConfigureAwait(false)](/runtime/async#configureawait)
- [Deadlock xảy ra khi nào?](/runtime/async#deadlock)
- [async void có vấn đề gì?](/runtime/async#async-void)
- [Exception trong async và Task.WhenAll](/runtime/async#async-exceptions)
- [CancellationToken](/runtime/async#cancellation)
- [ValueTask vs Task](/runtime/async#valuetask)
- [Thread safety: race condition và các công cụ đồng bộ](/runtime/async#thread-safety)
- [Task.Yield() dùng để làm gì?](/runtime/async#task-yield)

### [Channel: producer, consumer](/runtime/channels#interview)

- [Channel giải quyết vấn đề gì so với ConcurrentQueue?](/runtime/channels#channel-vs-concurrentqueue)
- [Producer nhanh hơn consumer thì làm gì?](/runtime/channels#backpressure-q)
- [Khi nào dùng Channel, khi nào dùng Service Bus?](/runtime/channels#channel-vs-service-bus)

## ASP.NET Core

### [Dependency Injection](/aspnet-core/dependency-injection#interview)

- [Transient, Scoped, Singleton](/aspnet-core/dependency-injection#lifetimes)
- [Captive dependency: inject lifetime nào vào lifetime nào được?](/aspnet-core/dependency-injection#captive-dependency)
- [Container dispose service thế nào?](/aspnet-core/dependency-injection#disposal)
- [Nhiều implementation cho một interface, keyed services, decorator](/aspnet-core/dependency-injection#multiple-implementations)
- [Constructor có quá nhiều dependency](/aspnet-core/dependency-injection#too-many-dependencies)

### [Options pattern](/aspnet-core/options-pattern#interview)

- [Validate config khi khởi động thế nào?](/aspnet-core/options-pattern#options-validation)
- [IOptions vs IOptionsSnapshot vs IOptionsMonitor](/aspnet-core/options-pattern#options-interfaces)
- [Finance muốn đổi MinAmount mà không restart](/aspnet-core/options-pattern#options-runtime-change)

### [Logging](/aspnet-core/logging#interview)

- [Logging đúng cách: message template hay string interpolation?](/aspnet-core/logging#logging)
- [User báo lỗi 500, tìm log tương ứng thế nào?](/aspnet-core/logging#find-log-500)

### [Middleware](/aspnet-core/middleware#interview)

- [Middleware là gì? Thứ tự có quan trọng không?](/aspnet-core/middleware#middleware)
- [Filter là gì? Khác middleware chỗ nào?](/aspnet-core/filters#filters-vs-middleware)

### [Exception handling](/aspnet-core/exception-handling#interview)

- [Model binding, validation và xử lý lỗi](/aspnet-core/exception-handling#validation-errors)

### [Health check](/aspnet-core/health-checks#interview)

- [Liveness và readiness khác nhau thế nào? Check DB đặt ở đâu?](/aspnet-core/health-checks#liveness-vs-readiness)

### [Bảo mật API](/aspnet-core/api-security#interview)

- [IDOR / BOLA là gì? Bạn chặn thế nào?](/aspnet-core/api-security#idor)
- [CORS có bảo vệ API không?](/aspnet-core/api-security#cors)
- [SQL injection xảy ra thế nào và chặn ra sao?](/aspnet-core/api-security#sql-injection)
- [Thiết kế một API an toàn: checklist của bạn?](/aspnet-core/api-security#secure-api-checklist)

### [Authentication: đăng nhập và JWT](/aspnet-core/authentication-jwt#interview)

- [JWT là gì? Có an toàn để chứa dữ liệu nhạy cảm không?](/aspnet-core/authentication-jwt#jwt)
- [Đi từ lúc login tới lúc `[Authorize]` cho qua: chuyện gì xảy ra?](/aspnet-core/authentication-jwt#login-to-authorize)
- [JWT bị trộm thì sao?](/aspnet-core/authentication-jwt#stolen-token-question)
- [Access token và refresh token khác nhau thế nào? Hết hạn thì sao?](/aspnet-core/authentication-jwt#access-vs-refresh)
- [Vì sao dùng RS256 thay vì HS256 khi có nhiều service?](/aspnet-core/authentication-jwt#rs256-vs-hs256)
- [CSRF là gì? Chặn thế nào?](/aspnet-core/authentication-jwt#csrf-question)
- [SPA nên lưu token ở đâu?](/aspnet-core/authentication-jwt#token-storage-question)
- [Refresh token rotation là gì, vì sao cần?](/aspnet-core/authentication-jwt#refresh-token-rotation)
- [API key hay OAuth2 client credentials cho service gọi service?](/aspnet-core/authentication-jwt#api-key-vs-client-credentials)
- [Azure API Management làm gì? Có nó rồi API còn phải kiểm token không?](/aspnet-core/authentication-jwt#apim-role)

### [Authorization: policy, requirement, resource](/aspnet-core/authorization#interview)

- [Authentication và authorization khác nhau thế nào?](/aspnet-core/authorization#authn-vs-authz)
- [Role-based, claims-based và policy-based authorization khác nhau thế nào?](/aspnet-core/authorization#role-vs-policy)
- [Hai `[Authorize]` trên một action là AND hay OR?](/aspnet-core/authorization#multiple-authorize)
- [Làm sao chặn "chỉ duyệt payout của công ty mình, không tự duyệt payout mình tạo"?](/aspnet-core/authorization#resource-based-question)
- [Làm sao bảo đảm không endpoint nào quên `[Authorize]`?](/aspnet-core/authorization#deny-by-default-question)
- [App Web Forms phân quyền bằng `if` rải khắp page. Bạn migrate sang .NET Core thế nào?](/aspnet-core/authorization#webforms-authz-migration)

### [REST API: status code và idempotency](/aspnet-core/rest-api#interview)

- [Thiết kế REST API: status code và các quy ước](/aspnet-core/rest-api#rest-design)
- [POST tạo payout bị timeout, client retry. Làm sao không tạo trùng?](/aspnet-core/rest-api#idempotent-post-retry)

### Chưa có câu phỏng vấn riêng

- [Result pattern](/aspnet-core/result-pattern)

### [Câu hỏi khác](/aspnet-core/questions)

- [App ASP.NET Core khởi động thế nào?](/aspnet-core/questions#startup)
- [Controller hay Minimal API? Dùng cho app lớn được không?](/aspnet-core/questions#controllers-vs-minimal)
- [Gọi API bên ngoài: IHttpClientFactory và resilience](/aspnet-core/questions#httpclientfactory)
- ["API chậm dần khi traffic tăng, bạn xử lý thế nào?"](/aspnet-core/questions#slow-api)

## Data

### [EF Core](/data/ef-core#interview)

- [Trang list có 50 dòng mà chạy 51 query. Vì sao, sửa thế nào?](/data/ef-core#n-plus-one-51-queries)
- [Tracking và AsNoTracking khác nhau thế nào? Dùng sai chỗ thì hỏng gì?](/data/ef-core#tracking-vs-no-tracking)
- [Hai user cùng sửa một payout qua API. Chặn lost update thế nào?](/data/ef-core#lost-update-api)
- [Dùng EF Core thì entity có giữ được encapsulation không?](/data/ef-core#ef-core-encapsulation)

### [SQL chậm và index](/data/sql-performance#interview)

- [Một query chậm trên production. Bạn điều tra thế nào?](/data/sql-performance#slow-query)
- [`WHERE Status = 'Pending' ORDER BY CreatedAt`: tạo index gì?](/data/sql-performance#index-where-order-by)
- [Sao không index hết các cột cho nhanh?](/data/sql-performance#too-many-indexes)
- [Vì sao `WHERE YEAR(CheckIn) = 2026` chậm?](/data/sql-performance#sargable-question)

### [Phân trang](/data/pagination#interview)

- [OFFSET, keyset và cursor khác nhau thế nào?](/data/pagination#offset-keyset-cursor)
- [API có `page=37` đang chậm, tối ưu thế nào?](/data/pagination#slow-deep-page)

### [Transaction và lock](/data/transactions#interview)

- [SaveChanges đã atomic, vì sao vẫn có hai lần duyệt?](/data/transactions#why-double-approval)
- [READ COMMITTED giữ được gì khi bật RCSI?](/data/transactions#read-committed-vs-rcsi)
- [Khi nào check version, khi nào dùng UPDLOCK?](/data/transactions#choose-concurrency-control)
- [Vì sao UPDLOCK tránh vòng chờ S sang X?](/data/transactions#why-updlock)

### [Cache trong PayoutHub](/data/caching#interview)

- [Caching trong ASP.NET Core nên bắt đầu ở đâu?](/data/caching#caching)
- [Khi cache hết hạn, HybridCache có bảo đảm chỉ một query trên cả cụm?](/data/caching#cache-stampede)
- [Đã xoá cache sau khi commit, tại sao vẫn đọc bản cũ?](/data/caching#stale-after-write)

### [Bảng phình to](/data/large-tables#interview)

- [Bảng tracking click lên vài tỷ dòng, bạn xử lý thế nào?](/data/large-tables#large-click-table)
- [Partition khác sharding ở đâu?](/data/large-tables#partition-vs-shard)
- [Lúc đầu không tính tới bảng lớn, giờ sửa sao mà không downtime?](/data/large-tables#fix-wrong-design)

### [LINQ to SQL vs EF Core](/data/linq-to-sql#interview)

- ["Hệ thống bạn dùng ORM gì?" Giới thiệu LINQ to SQL cho người chưa nghe tên](/data/linq-to-sql#what-is-linq-to-sql)
- [LINQ to SQL khác EF Core thế nào?](/data/linq-to-sql#linq-to-sql-vs-ef-core)
- [Migrate từ LINQ to SQL sang EF Core cần chú ý gì?](/data/linq-to-sql#migrate-linq-to-sql)

### [Semantic layer](/data/semantic-layer#interview)

- [Query thống kê trả số lớn hơn thực tế sau khi thêm JOIN. Vì sao?](/data/semantic-layer#inflated-count)
- [Cho LLM trả lời câu hỏi thống kê: có để nó viết SQL không?](/data/semantic-layer#llm-text-to-sql)

### [EF Core migration](/data/migrations#interview)

- [Bạn áp EF Core migration lên production thế nào?](/data/migrations#apply-in-production)
- [Đổi tên một property rồi add migration, chuyện gì có thể xảy ra?](/data/migrations#rename-property)

### [SQL hay NoSQL](/data/sql-vs-nosql#interview)

- [Hệ thống của bạn nên dùng SQL hay NoSQL?](/data/sql-vs-nosql#sql-or-nosql)
- [Chọn partition key cho Cosmos DB thế nào?](/data/sql-vs-nosql#choose-partition-key)

### [Multi-tenancy](/data/multi-tenancy#interview)

- [Thiết kế SaaS nhiều tenant, bạn tách dữ liệu khách thế nào?](/data/multi-tenancy#choose-tenancy-model)
- [Làm sao chắc chắn khách A không bao giờ thấy dữ liệu của khách B?](/data/multi-tenancy#prevent-cross-tenant)

### [Sổ cái và đối soát](/data/ledger#interview)

- [Vì sao không lưu số dư trong một cột rồi UPDATE?](/data/ledger#why-not-balance-column)
- [Bank báo đã chuyển tiền nhưng hệ thống ghi pending. Bạn thiết kế thế nào để không xảy ra?](/data/ledger#reconciliation-design)

### [Audit log](/data/audit-log#interview)

- [Thiết kế audit log cho hệ thống trả tiền thế nào?](/data/audit-log#design-audit-log)

## Kiến trúc phân tán

### [Nhất quán phân tán: strong, eventual và CAP](/architecture/distributed-consistency#interview)

- [CAP có phải cứ chọn hai trong ba thuộc tính không?](/architecture/distributed-consistency#cap-q)
- [Vừa duyệt payout mà màn hình vẫn hiện chờ duyệt. Sửa ở đâu?](/architecture/distributed-consistency#replica-q)
- [PACELC có ích gì khi cả hai node đều khỏe?](/architecture/distributed-consistency#pacelc-q)

### [Observability: từ cảnh báo tới request gây lỗi](/architecture/observability#interview)

- [Khi API chậm, metric, trace và log dùng ở bước nào?](/architecture/observability#signals-q)
- [Error budget giúp quyết định khi nào cần làm reliability thế nào?](/architecture/observability#budget-q)
- [Vì sao alert theo burn rate thay vì mọi lúc CPU cao?](/architecture/observability#alert-q)


### [Scale ngang: load balancer, stateless và leader election](/architecture/scale-out#interview)

- [Scale từ một lên hai instance, làm sao không mất session?](/architecture/scale-out#session-q)
- [Hai instance cùng bật lịch, làm sao tạo một job theo kỳ?](/architecture/scale-out#job-q)
- [Thêm instance mà p95 vẫn tăng. Nhân xem gì?](/architecture/scale-out#scale-q)

### [Kiến trúc ứng dụng](/architecture/app-architecture#interview)

- [Layer và tier khác nhau thế nào?](/architecture/app-architecture#layer-vs-tier-q)
- [Clean architecture khác N-layer ở đâu, khi nào không nên dùng?](/architecture/app-architecture#clean-vs-n-layer)
- [Vertical slice là gì, chọn nó thay Clean khi nào?](/architecture/app-architecture#vertical-slice-q)
- [Modular monolith là gì, vì sao không lên microservices luôn?](/architecture/app-architecture#modular-monolith-q)
- [CQRS là gì, có cần hai database không?](/architecture/app-architecture#cqrs-q)
- [Dự án mới bạn chọn kiến trúc nào?](/architecture/app-architecture#choose-architecture)
- [Migrate một trang legacy thế nào?](/architecture/app-architecture#migrate-legacy-page)

### [Nhập môn microservices qua duyệt payout](/architecture/microservices-basics#interview)

- [Microservices là gì? Khác monolith ở đâu?](/architecture/microservices-basics#definition-q)
- [Distributed monolith là gì? Nhận ra bằng cách nào?](/architecture/microservices-basics#distributed-monolith-q)
- [Transaction qua nhiều service làm thế nào? Khi nào cần saga?](/architecture/microservices-basics#saga-q)
- [Kiểm thử microservices thế nào khi mỗi bên deploy riêng?](/architecture/microservices-basics#contract-q)

### [Microservices](/architecture/microservices#interview)

- [API gateway, load balancer và service discovery khác nhau thế nào?](/architecture/microservices#gateway-q)
- [Gọi HTTP bằng async/await có phải giao tiếp bất đồng bộ giữa service?](/architecture/microservices#async-await-q)
- [REST, gRPC hay message broker cho giao tiếp giữa các service?](/architecture/microservices#protocol-q)
- [Khi nào nên và không nên dùng microservices?](/architecture/microservices#when-microservices)
- [Chia ranh giới service thế nào?](/architecture/microservices#define-boundaries)
- [Vì sao mỗi service một database? Query xuyên service thế nào?](/architecture/microservices#db-per-service-q)
- [Giữa các service, gọi sync hay gửi message?](/architecture/microservices#sync-async-q)
- [Làm sao để một service chậm không kéo sập service khác?](/architecture/microservices#stop-cascading)
- [Bạn sẽ tách một monolith thế nào?](/architecture/microservices#split-monolith)

### [Resilience khi gọi ra ngoài](/architecture/resilience#interview)

- [Timeout sau POST chuyển tiền thì có gửi lại không?](/architecture/resilience#retry-transfer)
- [Vì sao đã retry còn cần circuit breaker?](/architecture/resilience#retry-and-breaker)
- [Vì sao cần cả total timeout và attempt timeout?](/architecture/resilience#two-timeouts)

### [Messaging](/architecture/messaging#interview)

- [Queue và topic khác nhau thế nào?](/architecture/messaging#queue-topic-difference)
- [At-least-once nghĩa là gì với code của bạn?](/architecture/messaging#at-least-once-meaning)
- [Làm sao để consumer idempotent?](/architecture/messaging#make-consumer-idempotent)
- [Outbox pattern là gì, giải quyết vấn đề gì?](/architecture/messaging#outbox-why)
- [Saga: choreography hay orchestration, compensation là gì?](/architecture/messaging#saga-orchestration-choreography)
- [Một message cứ lỗi mãi thì chuyện gì xảy ra?](/architecture/messaging#poison-message)

### [DDD](/architecture/ddd#interview)

- [Entity và value object khác nhau thế nào?](/architecture/ddd#entity-vs-value-object)
- [Aggregate là gì, vì sao chỉ được sửa qua root?](/architecture/ddd#what-is-aggregate)
- [Một luật cần dữ liệu của nhiều aggregate thì đặt ở đâu?](/architecture/ddd#cross-aggregate-rule)
- [Bounded context là gì, liên quan gì tới microservices?](/architecture/ddd#bounded-context-microservices)
- [Domain event khác integration event thế nào?](/architecture/ddd#domain-vs-integration-event)
- [Dùng EF Core thì có cần repository không?](/architecture/ddd#repository-with-ef-core)

### [Công cụ](/architecture/tooling#interview)

- [Kafka và RabbitMQ khác nhau thế nào? Khi nào chọn cái nào?](/architecture/tooling#kafka-vs-rabbitmq-q)

### [Hệ thống legacy nhiều host](/architecture/legacy-system#interview)

- [Hệ thống của bạn có điểm yếu kiến trúc nào, và bạn sẽ cải thiện gì trước?](/architecture/legacy-system#legacy-weaknesses)
- [Migrate một hệ thống WebForms nhiều host lên .NET 10: bắt đầu từ đâu?](/architecture/legacy-system#legacy-migration-start)

### [Dự phòng: bỏ điểm chết duy nhất](/architecture/redundancy#interview)

- [Làm sao hệ thống không sập khi một máy chết?](/architecture/redundancy#no-spof)
- [RPO và RTO là gì, áp vào hệ thống payout thế nào?](/architecture/redundancy#rpo-rto-q)
- [Active-active hay active-passive?](/architecture/redundancy#active-active-q)

## System design

### [Việc dài qua HTTP: 202, hàng đợi và worker](/system-design/async-jobs#interview)

- [HTTP 202 bảo đảm gì trong API xuất báo cáo?](/system-design/async-jobs#accepted-q)
- [Worker lưu file xong rồi chết trước khi ACK thì sao?](/system-design/async-jobs#deliver-again-q)
- [Queue ngày càng dài thì thêm worker có đủ không?](/system-design/async-jobs#queue-full-q)

### [Báo cáo nặng: CQRS, materialized view và event sourcing](/system-design/read-models#interview)

- [CQRS có bắt buộc tách hai database không?](/system-design/read-models#two-stores-q)
- [Làm sao cập nhật bảng tổng mà không cộng cùng một payout hai lần?](/system-design/read-models#projection-q)
- [Event sourcing khác audit log bên cạnh bảng thế nào?](/system-design/read-models#event-source-q)


### [Deploy an toàn: rolling rollout và đổi schema](/system-design/safe-deployment#interview)

- [Đổi tên cột đang dùng mà vẫn giữ app chạy thế nào?](/system-design/safe-deployment#schema-q)
- [Khi nào chọn rolling thay vì blue-green?](/system-design/safe-deployment#rolling-q)
- [Canary lỗi sau khi dữ liệu mới đã ghi, làm gì?](/system-design/safe-deployment#rollback-q)

### [Khung làm một bài](/system-design/framework#interview)

- ["Thiết kế hệ thống X": bạn bắt đầu thế nào?](/system-design/framework#how-to-start)
- [Vì sao phải ước lượng tải?](/system-design/framework#why-estimate)
- [Làm sao bảo đảm không trả tiền hai lần?](/system-design/framework#no-double-payout)
- [Sao không dùng microservices, Kafka ngay từ đầu?](/system-design/framework#why-not-start-complex)

### [Flash sale: kho còn 1](/system-design/flash-sale#interview)

- [Kho còn 1, 1.000 người bấm Mua cùng lúc](/system-design/flash-sale#flash-sale-oversell)
- [Sao không dùng RowVersion như khi hai người sửa một record?](/system-design/flash-sale#optimistic-hot-row)
- [Đưa tồn kho lên Redis được không?](/system-design/flash-sale#redis-stock)
- [Làm sao để hệ thống không sập lúc 12:00?](/system-design/flash-sale#flash-sale-spike)

### [Bài mẫu: hệ thống payout](/system-design/payout-system#interview)

- [Thiết kế hệ thống trả tiền cho affiliate, đi từ lúc duyệt tới lúc tiền tới nơi](/system-design/payout-system#design-payout-system)
- [Webhook Failed tới sau Paid. Hệ thống của bạn làm gì?](/system-design/payout-system#late-webhook)

### [Bài mẫu: gửi thông báo cho triệu user](/system-design/notifications#interview)

- [Thiết kế hệ thống gửi thông báo cho 1 triệu user qua email, push, SMS](/system-design/notifications#design-notifications)
- [User báo nhận cùng một email 3 lần. Bạn điều tra và sửa thế nào?](/system-design/notifications#duplicate-email)

### [Bài mẫu: Talksum gấp 100 lần](/system-design/talksum-scale#interview)

- [App dùng LLM của bạn tăng 100 lần user. Cái gì gãy trước?](/system-design/talksum-scale#ai-app-100x)
- [Provider LLM trả 429 vào giờ cao điểm. Bạn làm gì?](/system-design/talksum-scale#llm-rate-limit)

## Web & sản phẩm

### [SEO](/web/seo#interview)

- [App Vue/React (SPA) có làm SEO được không?](/web/seo#spa-seo)
- [robots.txt và noindex khác nhau thế nào?](/web/seo#robots-vs-noindex)
- [301 và 302 khác nhau thế nào, khi nào dùng cái nào?](/web/seo#redirect-301-302)
- [Canonical dùng khi nào?](/web/seo#canonical-when)
- [AI Overview làm click giảm. Với tư cách developer bạn làm gì?](/web/seo#seo-ai-era)

### [Tracking pixel](/web/tracking-pixel#interview)

- [Tracking pixel hoạt động thế nào, và vì sao nó kém chính xác dần?](/web/tracking-pixel#how-pixel-works)

## Tích hợp hệ thống ngoài

### [Notification tương tác: Slack, Teams](/integrations/interactive-notifications#interview)

- [Xử lý callback từ nút Duyệt trong Slack hoặc Teams thế nào?](/integrations/interactive-notifications#webhook-endpoint)
- [Bạn gặp 429 khi gọi API bên ngoài. Xử lý thế nào?](/integrations/interactive-notifications#handle-429)

### [Đồng bộ sang CRM](/integrations/crm-sync#interview)

- [Đồng bộ dữ liệu sang một hệ thống bên ngoài, bạn thiết kế thế nào?](/integrations/crm-sync#design-sync)

### [Job định kỳ](/integrations/scheduled-jobs#interview)

- [Deploy hai instance, job định kỳ chạy hai lần. Xử lý thế nào?](/integrations/scheduled-jobs#two-instances-q)
- [App restart đúng giờ chạy, job cuối tháng bị lỡ. Thiết kế lại thế nào?](/integrations/scheduled-jobs#missed-run-q)
- [Hangfire và Quartz.NET khác nhau thế nào?](/integrations/scheduled-jobs#hangfire-vs-quartz)

## AI trong app

### [Workflow hay agent](/ai/agents#interview)

- [Khi nào workflow đủ, khi nào cần agent?](/ai/agents#workflow-vs-agent)
- [Parallelization khác orchestrator-workers ở đâu?](/ai/agents#parallel-vs-orchestrator)
- [Khi nào framework đáng dùng?](/ai/agents#framework-or-direct)

### [Thiết kế tool cho LLM](/ai/llm-tools#interview)

- [Thêm function calling cho chatbot: làm sao để an toàn?](/ai/llm-tools#secure-tools)
- [Model gọi tool với tham số sai. App nên làm gì?](/ai/llm-tools#bad-arguments)
- [Việc nào nên giao cho AI, việc nào phải là code?](/ai/llm-tools#ai-vs-code-question)
- [Làm sao đánh giá một feature tool calling ở quy mô lớn?](/ai/llm-tools#eval-at-scale)
- [Làm sao để agent an toàn khi chạm tới tiền?](/ai/llm-tools#agent-money-safety)

### [RAG và reranking](/ai/retrieval#interview)

- [Vì sao không chạy cross-encoder trên cả kho?](/ai/retrieval#cost)
- [Reranker có sửa được mọi lỗi tìm kiếm?](/ai/retrieval#limits)
- [Vì sao phải có nhánh ngoài notes?](/ai/retrieval#abstain)

### [Context engineering: model thấy gì khi trả lời?](/ai/context#interview)

- [Vì sao model vẫn bỏ sót dữ kiện dù context window còn chỗ?](/ai/context#long-context-q)
- [Khi nào đưa sẵn dữ liệu và khi nào lấy đúng lúc?](/ai/context#retrieval-q)
- [Compaction cần giữ gì để lượt sau không trả lời sai?](/ai/context#compaction-q)

### [Chọn model AI theo chi phí mỗi tác vụ đạt](/ai/model-selection#interview)

- [Model có giá token thấp hơn có chắc tiết kiệm hơn không?](/ai/model-selection#cheaper-q)
- [Prompt caching giảm chi phí ở bước nào?](/ai/model-selection#cache-q)
- [Làm sao chứng minh route qua hai model tốt hơn một model?](/ai/model-selection#route-q)

### [Gọi LLM trong .NET với Microsoft.Extensions.AI](/ai/dotnet-ai#interview)

- [Dùng IChatClient thì đổi provider có trong suốt không?](/ai/dotnet-ai#provider-q)
- [Có thể dùng dữ liệu cấu trúc ngay khi bắt đầu streaming không?](/ai/dotnet-ai#stream-q)
- [Trace LLM cần thu gì khi prompt chứa PII?](/ai/dotnet-ai#trace-q)


### [Eval: đo trước khi tin](/ai/evals#interview)

- [Bắt đầu bộ eval từ đâu?](/ai/evals#start-eval)
- [Vì sao chấm kết quả thay vì chấm đúng đường đi?](/ai/evals#grade-outcomes)
- [Khi nào dùng pass@k, khi nào dùng pass^k?](/ai/evals#compare-pass-metrics)

### [Giao việc code cho agent](/ai/coding-agents#interview)

- [Bạn kiểm soát chất lượng code do AI agent viết thế nào?](/ai/coding-agents#control-agent)
- [Dùng AI có làm developer kém đi không?](/ai/coding-agents#ai-skill-q)

## Azure

### [Azure Functions và Durable Functions](/azure/durable-functions#interview)

- [Isolated worker và in-process khác nhau thế nào?](/azure/durable-functions#isolated-vs-in-process)
- [Durable Functions sống sót qua restart thế nào?](/azure/durable-functions#how-replay-works)
- [Vì sao code orchestrator phải deterministic?](/azure/durable-functions#why-deterministic)
- [Activity có thể chạy hai lần không? Retry thế nào?](/azure/durable-functions#activity-idempotency-retry)
- [Làm sao để pause, resume, override một agent run đang chạy?](/azure/durable-functions#control-agent-run)
- [Chờ người duyệt nhưng có hạn chót, viết thế nào?](/azure/durable-functions#human-in-the-loop-timeout)
- [Durable Functions hay queue + worker tự viết?](/azure/durable-functions#durable-vs-queue-worker)
- [Viết workflow duyệt nhiều cấp, từ chối thì quay về từ đầu, bằng Durable thế nào?](/azure/durable-functions#approval-reject-to-start)
- [Workflow tự dựng (low-code) hay Durable?](/azure/durable-functions#durable-vs-low-code)
- [Ngoài Durable Functions còn engine nào? Temporal, Dapr Workflow khác gì?](/azure/durable-functions#temporal-dapr)
- [Cloudflare Durable Objects có giống Azure Durable Functions không?](/azure/durable-functions#cf-durable-objects)
- [Deploy code mới khi còn instance đang chạy thì sao?](/azure/durable-functions#orchestration-versioning)

### [App Service và Key Vault](/azure/app-service-key-vault#interview)

- [Bạn giữ connection string production ở đâu và app đọc nó thế nào?](/azure/app-service-key-vault#where-secrets)
- [Deploy không downtime trên App Service thế nào?](/azure/app-service-key-vault#zero-downtime)
- [App settings trên portal và appsettings.json, cái nào thắng?](/azure/app-service-key-vault#config-precedence)

### [Chọn dịch vụ Azure](/azure/choose-services#interview)

- [Service Bus, Event Grid và Event Hubs khác nhau thế nào?](/azure/choose-services#messaging-choice)
- [Bạn chạy một .NET API và một worker trên Azure ở đâu?](/azure/choose-services#compute-choice)

## Testing

### [Chiến lược test](/testing/test-strategy#interview)

- [Unit test và integration test khác nhau thế nào, khi nào dùng loại nào?](/testing/test-strategy#unit-vs-integration)
- [Vì sao không nên test bằng EF Core InMemory provider?](/testing/test-strategy#why-not-inmemory)

### [Integration test](/testing/integration-tests#interview)

- [Bạn viết integration test cho ASP.NET Core API thế nào?](/testing/integration-tests#how-integration-test)

## DevOps

### [Docker và Compose](/devops/docker#interview)

- [Image và container khác nhau thế nào? Viết Dockerfile cho app .NET ra sao?](/devops/docker#image-container-q)

### [Kubernetes cơ bản](/devops/kubernetes#interview)

- [Giải thích pod, deployment, service. Rolling update tránh downtime thế nào?](/devops/kubernetes#k8s-basics-q)

## Chưa viết

AuthN/AuthZ · Migration Framework → .NET · Kiến trúc mức senior · Question bank
