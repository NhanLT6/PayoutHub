---
title: "Scale ngang: load balancer, stateless và leader election"
---

# Scale ngang: load balancer, stateless và leader election

PayoutHub chạy một instance thì màn hình duyệt và lịch tạo job đều ổn. Khi Nhân chạy instance thứ hai, load balancer chia request nhưng session không đi theo và lịch có thể tạo job trùng. Scale out tăng số instance. Bài này đi theo ba ranh giới thay đổi khi thêm máy là request, trạng thái dùng chung và quyền chạy lịch.

## Bản đồ chủ đề về scale ngang {#topic-map}

**Một request có thể đến hai instance, còn hai tick lịch phải hội tụ về một job theo kỳ.**

<div class="fig">
<svg style="min-width:0;max-width:680px;margin:auto" viewBox="0 0 440 220" role="group" aria-label="Một request có thể đến hai instance, còn hai tick lịch phải hội tụ về một job theo kỳ.">
<g text-anchor="middle" font-size="15">
<a style="text-decoration:none" :href="$withBase('/architecture/scale-out#balancer')">
<text x="220" y="22">Load balancer</text><path class="lnAcc" d="M220 30v20l-100 30m100-30 100 30"/>
<text x="220" y="73" class="badT">DB vẫn chung</text>
</a>
<a style="text-decoration:none" :href="$withBase('/architecture/scale-out#stateless')">
<rect class="boxAcc" x="55" y="80" width="130" height="36" rx="7"/>
<rect class="boxAcc" x="255" y="80" width="130" height="36" rx="7"/>
<text x="120" y="104">Instance A</text><text x="320" y="104">Instance B</text>
<text x="220" y="141" class="badT">Session cục bộ</text>
</a>
<a style="text-decoration:none" :href="$withBase('/architecture/scale-out#leader')">
<path class="ln" d="M120 116l80 43m120-43-80 43"/>
<rect class="box" x="157" y="159" width="126" height="35" rx="7"/>
<text x="220" y="182">Một job theo kỳ</text><text x="346" y="199" class="badT">Lease hết hạn</text>
</a>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- How do stateless instances scale out?
- Hai instance làm sao dùng chung phiên đăng nhập?
- Distributed lock nằm ở đâu khi chạy job theo lịch?
:::

## 1. Vì sao thêm instance làm lộ session cục bộ? {#problem}

**Khi request nối tiếp đến các process khác nhau, dữ liệu chỉ nằm trong bộ nhớ của một process sẽ không đi theo request.**

Nhân chọn bộ lọc payout trên A, rồi refresh và load balancer đưa request sang B. B chưa từng thấy bộ lọc đó. *Sticky session* giữ nhiều lượt của cùng client ở một backend khi cấu hình còn hiệu lực. Cách này giảm lỗi lúc đầu nhưng mất tác dụng nếu backend giữ phiên bị thay thế. Chuyển dữ liệu qua client hoặc nơi lưu dùng chung trước khi dựa vào scale out.

::: details Câu hỏi thường gặp
- Why do sessions disappear after scaling out?
- Sticky sessions giải quyết gì và mất gì?
- Scale up khác scale out thế nào?
:::

## 2. App stateless giữ trạng thái cần thiết ngoài instance {#stateless}

**App stateless cho phép bất kỳ instance nào tiếp nhận request bằng dữ liệu đi cùng request và trạng thái được truy cập qua kho chung.**

Giữ payout trong DB. Session cần dùng qua nhiều request thì chuyển sang [distributed cache](/data/caching), hoặc dùng trạng thái do client giữ nếu phù hợp với hợp đồng ứng dụng. Với ASP.NET Core dùng cookie authentication, các instance đọc cùng cookie thường cần key ring Data Protection chia sẻ và cùng cấu hình ứng dụng. Dữ liệu tạm có thể giữ cục bộ nếu bỏ mất vẫn phục hồi được.

::: details Câu hỏi thường gặp
- Does stateless mean no database or cache?
- ASP.NET Core share cookie giữa instance thế nào?
- Dữ liệu nào vẫn giữ được trong memory?
:::

## 3. Load balancer phân phối request và autoscale đổi số instance {#balancer}

**Load balancer chọn backend đủ điều kiện nhận tải, còn autoscale thay đổi số instance theo tín hiệu đã cấu hình.**

Readiness probe quyết định lúc backend sẵn sàng khi load balancer hoặc nền tảng được cấu hình dùng tín hiệu đó. Scale API theo tải và năng lực thực, có giới hạn tối đa để tránh làm quá tải DB. Với worker có [hàng đợi](/system-design/async-jobs#overload), xem backlog và tuổi job cùng tốc độ xử lý. CDN (Content Delivery Network) phục vụ nội dung cache gần người dùng. Đưa asset tĩnh dùng chung ra CDN khi cần giảm lượt gọi origin.

::: details Câu hỏi thường gặp
- How do load balancing and autoscaling work together?
- Autoscale theo CPU hay backlog?
- CDN giảm tải origin bằng cách nào?
:::

## 4. Leader election và distributed lock khi hai lịch cùng chạy {#leader}

**Leader election chọn một instance làm đầu mối, nhưng job vẫn cần ràng buộc riêng để cùng một kỳ chạy không bị tạo trùng.**

Dùng *lease*, tức quyền giữ có thời hạn, để chọn instance phát job. Nếu A tạm dừng lâu và lease hết hạn, B có thể thành leader trong lúc A chưa biết mình mất quyền. Tạo job cùng khóa duy nhất theo loại job và kỳ payout trong DB. Dùng [idempotency](/aspnet-core/rest-api#idempotency) cho bước tạo hiệu ứng bên ngoài khi job được chạy lại. Distributed lock là khóa phối hợp qua nhiều process. Khi chỉ cần một job duy nhất, ràng buộc DB có thể đủ (nhận định).

```mermaid
sequenceDiagram
    participant A as A giữ lease cũ
    participant D as DB theo kỳ payout
    participant B as B giữ lease mới
    Note over A,B: A dừng đủ lâu để lease hết hạn
    B->>D: Tạo job tuần này
    D-->>B: Đã tạo
    A->>D: Thử tạo cùng kỳ khi tỉnh lại
    D-->>A: Khóa duy nhất đã tồn tại
```

::: details Câu hỏi thường gặp
- Why does a lease not guarantee exactly-once effects?
- Leader bị dừng lâu quá thì sao?
- Distributed lock hay unique constraint cho job định kỳ?
:::

## 5. Trade-off khi app đã scale nhưng DB vẫn nghẽn {#trade-offs}

**Scale out tăng sức phục vụ ở tầng được nhân bản, nên chỉ hiệu quả khi phần dùng chung chịu được lưu lượng tăng thêm.**

Nếu DB hết khả năng đọc, kiểm query, cache hoặc [read replica](/architecture/distributed-consistency#read-guarantees) theo độ mới cần thiết. Khi một kho vượt giới hạn dung lượng hoặc throughput, có thể [chia shard](/data/large-tables#sharding) theo khóa. Chia sao cho thao tác phổ biến ở một shard để giảm phối hợp. Giữ ít instance khi chỉ DB đang nghẽn và tăng instance làm nó nhận thêm kết nối (nhận định).

::: details Câu hỏi thường gặp
- When does adding more instances make things worse?
- How do partitions reduce coordination?
- Scale app có làm SQL Server tự scale theo không?
:::

## Câu hỏi phỏng vấn về scale ngang {#interview}

**Xác định nơi giữ trạng thái, thành phần phân phối tải và ràng buộc chống lặp khi tăng số instance.**

### Scale từ một lên hai instance, làm sao không mất session? {#session-q}

**Mọi instance phải đọc được trạng thái cần cho request theo cùng cấu hình và phạm vi quyền.**

::: tip Trả lời nhanh
Đưa session ra kho chung hoặc xem xét trạng thái đủ nhỏ do client giữ. [Xem cơ chế](/architecture/scale-out#stateless).
:::

::: details Câu trả lời mẫu (English)
- Externalize shared state
- Share the key ring when using protected cookies
:::

::: warning Bẫy & follow-up
Readiness giúp phân phối request, nhưng không sửa được dữ liệu chỉ tồn tại trong process cũ.
:::

::: details Câu hỏi thường gặp
- Scaling from one to two instances, how not to lose sessions?
- Thêm instance thì session bị mất, sửa sao?
- Stateless app and shared Data Protection keys
- Lên hai instance thì user bị đăng xuất ngẫu nhiên
:::

### Hai instance cùng bật lịch, làm sao tạo một job theo kỳ? {#job-q}

**Unique key theo kỳ phòng việc tạo trùng ngay tại DB, kể cả khi các instance tranh quyền chạy lịch.**

::: tip Trả lời nhanh
Leader có thể giảm tranh chấp. Khóa duy nhất chặn cùng kỳ khi leader cũ tỉnh lại. [Xem cơ chế](/architecture/scale-out#leader).
:::

::: details Câu trả lời mẫu (English)
- Elect a scheduler if needed
- Enforce one durable job per period
:::

::: warning Bẫy & follow-up
Tạo một job và tác động bên ngoài đúng một lần là hai bài toán khác nhau.
:::

::: details Câu hỏi thường gặp
- Two instances run the same scheduler, how to create one job per period?
- Hai instance cùng chạy lịch thì tạo trùng job, chặn thế nào?
- Leader election vs unique constraint for scheduled jobs
- Mỗi kỳ bị tạo hai batch payout
:::

### Thêm instance mà p95 vẫn tăng. Nhân xem gì? {#scale-q}

**Tăng instance chỉ giúp tầng còn khả năng mở rộng, nên cần lần tới dependency đang bão hòa.**

::: tip Trả lời nhanh
So trace, tải DB và thời gian chờ kết nối rồi cân nhắc giới hạn tải. [Xem cơ chế](/architecture/scale-out#trade-offs).
:::

::: details Câu trả lời mẫu (English)
- Find the saturated dependency
- Scale and measure each tier independently
:::

::: warning Bẫy & follow-up
Đừng lấy tải web thấp để kết luận hệ thống còn dư sức.
:::

::: details Câu hỏi thường gặp
- Added instances but p95 latency still rises, what to check?
- Thêm instance mà vẫn chậm thì xem gì?
- Finding the saturated dependency when scaling out
- Scale web lên mà DB connection pool cạn
:::

## Tự kiểm tra về scale ngang {#self-check}

**Thiết kế scale ngang cần chạy đúng khi request đổi instance và khi instance giữ lịch bị gián đoạn.**

Instance A chết, B vẫn nhận request nhưng cookie đăng nhập không mở được. Kiểm gì?

::: details Đáp án
Kiểm key ring Data Protection, phạm vi application và cấu hình cookie dùng chung giữa hai instance.
:::

Giả định tải đọc tăng nhưng tải ghi thấp, query chấp nhận trễ. Có cần shard ngay không?

::: details Đáp án
Đo và sửa query trước. Xem cache hoặc read replica theo cam kết đọc trước khi chịu chi phí vận hành sharding.
:::

## Nguồn {#sources}

**Các nguồn dưới đây giải thích cơ chế được áp dụng trong ví dụ.**

- [Microsoft Learn · Share authentication cookies among ASP.NET apps](https://learn.microsoft.com/en-us/aspnet/core/security/cookie-sharing?view=aspnetcore-10.0)
- [Azure Architecture Center · Design to scale out](https://learn.microsoft.com/en-us/azure/architecture/guide/design-principles/scale-out)
- [Azure Architecture Center · Autoscaling](https://learn.microsoft.com/en-us/azure/architecture/best-practices/auto-scaling)
- [Azure Architecture Center · Leader Election](https://learn.microsoft.com/en-us/azure/architecture/patterns/leader-election)
- [Azure Architecture Center · CDN guidance](https://learn.microsoft.com/en-us/azure/architecture/best-practices/cdn)
- [Azure Architecture Center · Minimize coordination](https://learn.microsoft.com/en-us/azure/architecture/guide/design-principles/minimize-coordination)
- [Azure Architecture Center · Partition around limits](https://learn.microsoft.com/en-us/azure/architecture/guide/design-principles/partition)
