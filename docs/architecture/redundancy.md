---
title: "Thứ gì cũng có bản dự phòng: bỏ single point of failure, zone, failover và RPO/RTO"
---

# Thứ gì cũng có bản dự phòng

"Make all things redundant" là một nguyên tắc thiết kế của Azure Architecture Center: mỗi thành phần mà khi chết kéo cả hệ thống chết theo phải có bản thứ hai sẵn sàng thay thế. Trang này đi theo một cái thang trên PayoutHub, từ một máy và một DB lên tới hai region. Mỗi bậc chữa một kiểu sập và lộ ra một cái giá mới: dữ liệu có thể mất bao nhiêu (RPO), phải chết bao lâu (RTO), tốn thêm bao nhiêu tiền. Bậc cuối là thứ hay bị bỏ qua nhất: bản dự phòng chưa từng được thử thì chưa chắc chạy.

Liên quan: [Scale ngang](/architecture/scale-out) (nhiều instance, stateless), [Tự hồi phục khi lỗi](/architecture/resilience) (retry, circuit breaker), [Health check](/aspnet-core/health-checks#probes), [Replica và độ mới khi đọc](/architecture/distributed-consistency#read-guarantees).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="rdAcc" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: PayoutHub có bản dự phòng ở từng tầng {#topic-map}

**Request vào region chính có hai zone, DB chép đồng bộ trong region và chép async sang region dự phòng, còn đường sang region dự phòng phải được diễn tập.**

<div class="fig">
<svg viewBox="0 0 640 312" style="min-width:0;max-width:720px;margin:auto" role="group" aria-label="Định tuyến toàn cầu đưa request vào region A có zone 1 và zone 2, mỗi zone một instance API và một bản SQL đồng bộ với nhau. SQL chính chép async sang region B dự phòng. Bẫy đỏ: request đang chạy bị cắt khi mất zone, failover ép mất dữ liệu gần nhất, failback tự động nguy hiểm, chưa diễn tập thì chưa có dự phòng.">
<g font-size="12" text-anchor="middle">
<a :href="$withBase('/architecture/redundancy#multi-region')" style="text-decoration:none">
<rect class="boxAcc" x="240" y="8" width="160" height="34" rx="7"/>
<text x="320" y="30">Định tuyến toàn cầu</text>
</a>
<line class="lnAcc" x1="300" y1="42" x2="202" y2="58" marker-end="url(#rdAcc)"/>
<line class="lnAcc" x1="340" y1="42" x2="518" y2="58" stroke-dasharray="5 4" marker-end="url(#rdAcc)"/>
<rect class="box" x="20" y="60" width="360" height="225" rx="10"/>
<text x="200" y="80" font-weight="700">Region A (chính)</text>
<a :href="$withBase('/architecture/redundancy#zones')" style="text-decoration:none">
<rect class="box" x="40" y="92" width="150" height="110" rx="8" stroke-dasharray="4 3"/>
<rect class="box" x="210" y="92" width="150" height="110" rx="8" stroke-dasharray="4 3"/>
<text x="115" y="110" font-size="11" class="muted">Zone 1</text>
<text x="285" y="110" font-size="11" class="muted">Zone 2</text>
<text x="255" y="222" font-size="11" class="badT">mất zone: request đang chạy bị cắt</text>
</a>
<a :href="$withBase('/architecture/redundancy#instances')" style="text-decoration:none">
<rect class="boxOk" x="75" y="122" width="80" height="30" rx="5"/><text x="115" y="141">API 1</text>
<rect class="boxOk" x="245" y="122" width="80" height="30" rx="5"/><text x="285" y="141">API 2</text>
</a>
<a :href="$withBase('/architecture/redundancy#db-replication')" style="text-decoration:none">
<rect class="boxAcc" x="75" y="162" width="80" height="30" rx="5"/><text x="115" y="181">SQL chính</text>
<rect class="box" x="245" y="162" width="80" height="30" rx="5"/><text x="285" y="181">SQL bản sao</text>
<line class="lnOk" x1="155" y1="177" x2="245" y2="177"/>
<text x="300" y="256" font-size="10.5" class="muted">geo-replication, async</text>
<text x="280" y="272" font-size="11" class="badT">failover ép: mất dữ liệu gần nhất</text>
</a>
<a :href="$withBase('/architecture/redundancy#multi-region')" style="text-decoration:none">
<rect class="box" x="440" y="60" width="180" height="225" rx="10" stroke-dasharray="6 4"/>
<text x="530" y="80" font-weight="700">Region B (dự phòng)</text>
<rect class="box" x="490" y="122" width="80" height="30" rx="5"/><text x="530" y="141" class="muted">API (warm)</text>
<rect class="box" x="490" y="162" width="80" height="30" rx="5"/><text x="530" y="181" class="muted">SQL geo</text>
<text x="530" y="106" font-size="10.5" class="badT">failback tự động: nguy hiểm</text>
</a>
<a :href="$withBase('/architecture/redundancy#db-replication')" style="text-decoration:none">
<path class="lnAcc" d="M115 192 V240 H530 V194" fill="none" stroke-dasharray="5 4" marker-end="url(#rdAcc)"/>
</a>
<a :href="$withBase('/architecture/redundancy#drill')" style="text-decoration:none">
<text x="530" y="304" font-size="11" class="badT">chưa diễn tập = chưa có</text>
</a>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- What does "make all things redundant" mean?
- Thiết kế dự phòng cho một hệ thống gồm những tầng nào?
- How do availability zones and regions differ for redundancy?
- Mỗi tầng của PayoutHub cần bản dự phòng thế nào?
:::

## 1. Một VM chết, cả hệ thống sập: single point of failure {#problem}

**Một thành phần chỉ có một bản là single point of failure: khi nó chết thì mọi thứ phụ thuộc vào nó chết theo, dù phần còn lại vẫn khoẻ.**

Phiên bản 1 của PayoutHub là một instance API và một SQL Server. Máy chủ bị bảo trì, ổ đĩa hỏng hay process treo đều cho cùng một kết quả: màn hình duyệt payout không mở được, worker không gửi được tiền. Đây là triệu chứng hay được kể nhất: "một VM chết, cả hệ thống sập".

Cách tìm single point of failure là đi dọc đường của một request và hỏi ở mỗi chặng: chặng này có mấy bản? Với PayoutHub đó là DNS và định tuyến, instance API, DB, secret store, và FakeBank. FakeBank là bên ngoài nên PayoutHub không nhân bản được nó; với chặng đó chỉ có [resilience](/architecture/resilience#circuit-breaker) giúp được.

Các bậc sau thêm bản dự phòng cho từng chặng, đi từ rẻ tới đắt.

::: details Câu hỏi thường gặp
- What is a single point of failure?
- Một VM chết làm cả hệ thống sập, sửa thế nào?
- How do you find single points of failure in a system?
- Thành phần bên ngoài không nhân bản được thì làm gì?
:::

### Monolith không có nghĩa là chỉ một bản {#monolith-not-spof}

**Single point of failure là chuyện mỗi chặng có mấy bản, không phải chuyện app là monolith hay microservices, nên một monolith chạy hai bản sau load balancer đã hết là điểm chết ở tầng app.** Ở các công ty Nhân từng làm, app là monolith chạy trên một máy, nên máy đó chết là cả hệ thống ngừng. Nguyên nhân là chỉ có một máy, không phải vì app là monolith.

- Monolith chạy được nhiều instance nếu nó [stateless](/architecture/scale-out#stateless). Ở Web Forms, thứ hay chặn việc này là session lưu trong bộ nhớ của process (`InProc`): request sau rơi sang máy khác thì mất session. Chuyển session sang SQL Server hoặc Redis là gỡ được.
- Microservices không tự cho bản dự phòng. Mỗi service chạy một bản thì hệ thống còn nhiều điểm chết hơn, vì một request đi qua nhiều service, service nào chết cũng làm request hỏng.
- "Tự phục hồi" cũng không cần microservices. Health check cộng với cơ chế tự khởi động lại process (IIS app pool recycle, App Service, Kubernetes) áp dụng cho monolith y như cho service nhỏ.

::: details Câu hỏi thường gặp
- Can a monolith be highly available?
- App monolith chạy một máy, máy chết là sập hết, có phải do monolith?
- Có cần microservices mới chạy được nhiều instance không?
- Web Forms chạy hai máy IIS sau load balancer thì vướng gì?
:::

## 2. Nhiều instance sau load balancer: instance chết thì instance khác nhận {#instances}

**Đặt từ hai instance sau load balancer thì một instance chết chỉ làm giảm sức chứa, vì load balancer ngừng gửi request vào instance không còn khoẻ.**

Azure Architecture Center nói thẳng: đừng dùng một VM cho workload quan trọng, đặt nhiều VM sau load balancer. Điều kiện để cách này chạy là app [stateless](/architecture/scale-out#stateless): request sau sang instance khác vẫn xử lý được.

Load balancer chỉ biết instance nào hỏng nếu có tín hiệu. Trên App Service đó là tính năng Health check: ping một đường dẫn (vd `/health` của PayoutHub) mỗi phút, chỉ mã 200–299 là khoẻ. Mặc định phải lỗi 10 lần liên tiếp mới gỡ instance, nên có thể mất khoảng 10 phút; `WEBSITE_HEALTHCHECK_MAXPINGFAILURES` hạ được xuống 2. Chỉ có một instance thì không gỡ được nó, vì không còn chỗ nào khác để gửi request.

- Chọn số instance sao cho mất một cái, phần còn lại vẫn chịu được tải (nhận định).
- Nội dung `/health` quyết định chất lượng tín hiệu; [liveness và readiness](/aspnet-core/health-checks#probe-types) khác nhau ở chỗ có kiểm DB hay không.

::: details Câu hỏi thường gặp
- Why put multiple instances behind a load balancer?
- Load balancer biết instance chết bằng cách nào?
- How long does App Service health check take to remove a bad instance?
- Một instance có dùng health check được không?
:::

## 3. Availability zone: một datacenter mất điện không kéo theo app {#zones}

**Availability zone là các datacenter tách biệt về điện, làm mát và mạng trong cùng một region, nên rải bản dự phòng qua nhiều zone thì một zone sập vẫn còn bản ở zone khác.**

Hai instance nằm cùng một datacenter vẫn chết cùng nhau khi datacenter đó mất điện. Azure khuyên: với nhiều workload, kiến trúc zone-redundant là điểm cân bằng tốt nhất giữa độ sẵn sàng, chi phí và độ phức tạp.

- App Service zone-redundant cần tier Premium v2 trở lên và tối thiểu 2 instance; Azure tự rải instance qua các zone.
- Khi một zone sập, nền tảng tự chuyển, không cần failover tay. Nhưng request đang chạy trên instance ở zone đó bị cắt, nên client phải [retry](/architecture/resilience#retry), và việc gửi tiền phải [idempotent](/aspnet-core/rest-api#idempotency).
- Azure SQL tự chép dữ liệu trong region và có tuỳ chọn zone-redundant để đặt các bản sao ở nhiều zone, nên DB không còn là chặng một bản khi mất một zone.

::: details Câu hỏi thường gặp
- What is an availability zone?
- Zone-redundant khác nhiều instance thường thế nào?
- What happens to in-flight requests when a zone fails?
- App Service zone redundancy cần tier nào?
:::

## 4. Failover xong mất 10 phút dữ liệu: replication đồng bộ và async {#db-replication}

**Bản sao DB ở region khác được chép async, nên lúc ép failover, mọi transaction đã commit ở bản chính mà chưa kịp chép sang sẽ mất.**

Zone chỉ che được sự cố trong một region. Muốn sống qua cả region sập thì DB cần bản sao ở region khác. Azure SQL làm việc này bằng *geo-replication* và *failover group*: một nhóm DB chép sang region thứ hai, có tên kết nối đọc ghi `<tên-nhóm>.database.windows.net` giữ nguyên sau failover nên app không phải đổi connection string.

Vì chép giữa hai region xa nhau mà chờ xác nhận thì mỗi lần ghi chậm hẳn, replication ở đây là async. Từ đó suy ra hai kiểu failover:

- **Planned failover**: đồng bộ hết rồi mới đổi vai, không mất dữ liệu, nhưng chỉ làm được khi bản chính còn truy cập được (vd diễn tập).
- **Forced failover**: đổi vai ngay, không chờ. Dữ liệu chưa sang được bản phụ là mất. "Mất 10 phút dữ liệu" là triệu chứng của khoảng chênh đó, hoặc của việc phục hồi từ backup cách nhau 10 phút.

Microsoft khuyên để failover policy là customer managed, tức người quyết định lúc nào failover, thay vì giao cho Microsoft.

::: details Câu hỏi thường gặp
- Why did we lose data after a database failover?
- Failover xong mất dữ liệu mấy phút gần nhất, vì sao?
- Planned failover khác forced failover thế nào?
- What is an Azure SQL failover group?
:::

### RPO và RTO: được mất bao nhiêu dữ liệu, được chết bao lâu {#rpo-rto}

**RPO là lượng dữ liệu tối đa được phép mất, đo bằng thời gian; RTO là thời gian tối đa được phép chết trước khi chạy lại.**

Hai con số này do nghiệp vụ đặt, kiến trúc chỉ chọn cách đáp ứng. Với PayoutHub: nếu payout đã duyệt mà mất khỏi DB, affiliate có thể không được trả hoặc bị trả hai lần khi duyệt lại. Vì vậy RPO cho bảng payout nên gần 0, còn báo cáo tuần chịu RPO vài giờ vẫn được (nhận định).

- RPO thấp đòi replication gần hơn hoặc đồng bộ, đổi lại ghi chậm hơn và tốn hơn.
- RTO thấp đòi bản dự phòng đã chạy sẵn và failover tự động. Bản dự phòng phải khởi động từ đầu thì RTO dài.
- Sau một forced failover, đối soát với FakeBank theo mã tham chiếu tìm ra payout đã gửi tiền mà DB mới không biết ([đối soát](/architecture/resilience#fallback)).

::: details Câu hỏi thường gặp
- What is the difference between RPO and RTO?
- RPO và RTO là gì, ai đặt con số?
- How do you choose RPO for payment data?
- RTO thấp cần gì?
:::

## 5. Nhiều region: active-passive hay active-active {#multi-region}

**Active-passive để một region nhận toàn bộ traffic còn region kia chờ sẵn; active-active cho cả hai cùng nhận traffic, nên failover gần như tức thì nhưng phải đồng bộ dữ liệu ghi ở cả hai nơi.**

App Service là dịch vụ trong một region: region sập thì app sập. Muốn sống qua region sập phải deploy thêm ở region thứ hai, đặt một lớp định tuyến toàn cầu phía trước, và chép dữ liệu sang.

- **Active-passive, warm spare**: region B chạy cỡ nhỏ nhất, không nhận tải, failover xong mới scale lên. Khôi phục nhanh nhất trong nhóm passive, tốn nhất trong nhóm passive.
- **Active-passive, cold spare**: region B có sẵn cấu hình nhưng tắt compute. Rẻ hơn, nhưng phải bật lên trước khi nhận tải nên RTO dài hơn.
- **Active-active**: hai region cùng phục vụ. Với SQL quan hệ thì chỉ một bản nhận ghi, region kia dùng bản sao chỉ đọc; ghi ở nhiều region thì cần store như Cosmos DB và chấp nhận xử lý xung đột.

Hai nguyên tắc đi kèm: chuyển front-end và back-end cùng nhau (API ở B mà DB vẫn trỏ A thì vô ích), và failover tự động nhưng **failback làm tay**, vì tự quay về có thể chuyển sang region chính khi nó chưa khoẻ hẳn.

::: details Câu hỏi thường gặp
- Active-active vs active-passive, which one?
- Warm standby khác cold standby thế nào?
- Why should failback be manual?
- Multi-region có cần cho mọi hệ thống không?
- Active-active với SQL Server ghi ở đâu?
:::

## 6. Bản dự phòng phải được thử: failover drill {#drill}

**Bản dự phòng chưa từng chạy thật thì chưa chắc chạy, nên phải diễn tập failover định kỳ để biết RTO và RPO thật thay vì RTO và RPO trên giấy.**

Lỗi hay gặp nằm ở chỗ không ai nhìn thấy khi mọi thứ bình thường: slot dự phòng thiếu quyền Key Vault, firewall DB ở region B chưa mở cho app, script failover có bước tay không ai còn nhớ. Hướng dẫn của Azure tách hai mức:

- **Tabletop drill**: cả nhóm đi qua kịch bản trên giấy để mỗi người biết vai của mình.
- **Production drill**: failover thật, là cách duy nhất kiểm RTO và RPO trong điều kiện thật. Làm ở môi trường không phải production trước, vì diễn tập trên production cũng có thể gây sự cố.

Ngoài ra kiểm từng thành phần: hệ thống có phát hiện instance hỏng không, scale ra vào có ổn không. Azure gợi ý xem lại kế hoạch dự phòng ít nhất sáu tháng một lần.

::: details Câu hỏi thường gặp
- Why test disaster recovery?
- Failover drill là gì, làm thế nào?
- Tabletop drill khác production drill ở đâu?
- How often should you review a DR plan?
:::

## 7. Trade-off: dự phòng tới mức nào là đủ {#trade-offs}

**Mỗi bậc dự phòng thêm tốn tiền và độ phức tạp, nên chọn bậc theo RPO và RTO nghiệp vụ cần, không theo bậc cao nhất có thể.**

- Hai instance và zone-redundant là bậc đầu tiên đáng làm cho hầu hết API; multi-region chỉ cho workload thật sự quan trọng, vì nó kéo theo quy trình failover, failback và diễn tập.
- Thêm bản dự phòng ở xa thì thêm độ trễ giữa các bản, nên replication đồng bộ qua region thường không đáng.
- PayoutHub là project học: một instance là đủ để code, nhưng nói được bậc nào chữa lỗi gì là thứ được hỏi trong phỏng vấn (nhận định).

::: details Câu hỏi thường gặp
- How much redundancy is enough?
- Khi nào multi-region là quá tay?
- Does redundancy add latency?
- Chọn mức dự phòng dựa vào đâu?
:::

## Câu hỏi phỏng vấn về thiết kế dự phòng {#interview}

**Các câu dưới hỏi cách bỏ single point of failure và cách nói về RPO, RTO.**

### Làm sao hệ thống không sập khi một máy chết? {#no-spof}

::: tip Trả lời nhanh
Nhiều instance stateless sau load balancer có health check, rải qua [availability zone](#zones), DB có bản sao đồng bộ. Xem [Nhiều instance](#instances).
:::

::: details Câu trả lời mẫu (English)
- Walk the request path and count copies at each hop.
- At least two stateless instances behind a load balancer with health checks.
- Spread them across availability zones.
- Use a zone-redundant database.
:::

::: warning Bẫy & follow-up
Health check mặc định của App Service cần 10 lần ping lỗi mới gỡ instance. Dịch vụ bên ngoài như FakeBank không nhân bản được, phải dùng resilience.
:::

::: details Câu hỏi thường gặp
- How do you remove single points of failure?
- Một máy chết mà hệ thống vẫn chạy thế nào?
- What does a load balancer need to detect failures?
:::

### RPO và RTO là gì, áp vào hệ thống payout thế nào? {#rpo-rto-q}

::: tip Trả lời nhanh
RPO là dữ liệu được phép mất, RTO là thời gian được phép chết. Geo-replication async nên forced failover mất phần chưa chép. Xem [RPO và RTO](#rpo-rto).
:::

::: details Câu trả lời mẫu (English)
- RPO: maximum acceptable data loss, measured in time.
- RTO: maximum acceptable downtime.
- Cross-region replication is async, so a forced failover can lose recent commits.
- For payouts, reconcile with the provider after failover.
:::

::: warning Bẫy & follow-up
"Sao không chép đồng bộ sang region khác?" Vì mỗi lần ghi phải chờ xác nhận qua khoảng cách xa, ghi chậm hẳn.
:::

::: details Câu hỏi thường gặp
- Explain RPO and RTO.
- RPO, RTO cho dữ liệu thanh toán chọn thế nào?
- Why is cross-region replication async?
:::

### Active-active hay active-passive? {#active-active-q}

::: tip Trả lời nhanh
Active-passive rẻ và đơn giản hơn nhưng RTO dài hơn; active-active failover gần như tức thì nhưng phải đồng bộ dữ liệu ghi. Xem [Nhiều region](#multi-region).
:::

::: details Câu trả lời mẫu (English)
- Active-passive: one region serves, the other waits warm or cold.
- Active-active: both serve; data sync and conflicts become the hard part.
- Automate failover, keep failback manual.
:::

::: warning Bẫy & follow-up
Chưa diễn tập thì RTO chỉ là con số trên giấy. Xem [Failover drill](#drill).
:::

::: details Câu hỏi thường gặp
- Active-active vs active-passive trade-offs?
- Chọn active-active hay active-passive dựa vào đâu?
- Why keep failback manual?
:::

## Tự kiểm tra: thiết kế dự phòng {#self-check}

**Mỗi câu dưới có đáp án suy ra từ các mục trên trang.**

PayoutHub chạy 2 instance trên App Service nhưng không bật Health check. Một instance treo. Người dùng thấy gì?

::: details Đáp án
Khoảng một nửa request vào instance treo và lỗi, vì load balancer không có tín hiệu để ngừng gửi vào đó. Bật Health check trỏ `/health`. Xem [Nhiều instance](#instances).
:::

Region A sập, nhóm ép failover DB sang region B nhưng API vẫn chạy ở A. Chuyện gì xảy ra?

::: details Đáp án
DB đã sang B nhưng định tuyến vẫn đưa người dùng vào A, nên họ vẫn thấy lỗi. Nếu API ở A còn sống một phần thì mọi lần gọi DB đi xuyên region và chậm hẳn. Front-end và back-end phải failover cùng nhau. Xem [Nhiều region](#multi-region).
:::

Sau forced failover, một payout đã gửi tiền sang FakeBank không còn trong DB mới. Làm gì?

::: details Đáp án
Đối soát với FakeBank theo mã tham chiếu để khôi phục trạng thái, không duyệt lại từ đầu, vì duyệt lại có thể trả hai lần. Xem [RPO và RTO](#rpo-rto).
:::

## Nguồn {#sources}

- [Azure Architecture Center · Make all things redundant](https://learn.microsoft.com/azure/architecture/guide/design-principles/redundancy): RPO/RTO dẫn kiến trúc, zone-redundant là cân bằng tốt, VM sau load balancer, replicate DB, kiểm chứng phần dự phòng, failover tự động và failback tay.
- [Azure Well-Architected · Disaster recovery](https://learn.microsoft.com/azure/well-architected/reliability/disaster-recovery): định nghĩa RTO, RPO, warm và cold standby, tabletop và production drill, xem lại sáu tháng một lần.
- [Azure Well-Architected · Highly available multi-region design](https://learn.microsoft.com/azure/well-architected/reliability/highly-available-multi-region-design): active-active và active-passive, warm và cold spare, ghi nhiều region.
- [Azure · What are availability zones?](https://learn.microsoft.com/azure/reliability/availability-zones-overview): zone là nhóm datacenter có điện, làm mát và mạng độc lập trong một region.
- [Azure SQL · Failover groups overview](https://learn.microsoft.com/azure/azure-sql/database/failover-group-sql-db): replication async, planned và forced failover, listener giữ tên, nên dùng customer managed.
- [Azure · Reliability in App Service](https://learn.microsoft.com/azure/reliability/reliability-app-service): zone redundancy cần Premium v2 trở lên và 2 instance, request đang chạy bị cắt khi mất zone, App Service là dịch vụ một region.
- [App Service · Health check](https://learn.microsoft.com/azure/app-service/monitor-instances-health-check): ping mỗi phút, 10 lần lỗi mới gỡ, cần từ 2 instance.
