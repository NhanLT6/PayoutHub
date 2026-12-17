---
title: "Nhập môn microservices qua một lần duyệt payout"
---

# Nhập môn microservices qua một lần duyệt payout

**Microservices là kiến trúc chia ứng dụng thành các service theo năng lực nghiệp vụ, mỗi service có thể triển khai độc lập và làm chủ dữ liệu của mình.** Các service giao tiếp qua hợp đồng như HTTP API hoặc message. Đổi lại, một luồng trước đây chạy trong một transaction giờ có thể thành công ở bên này và thất bại ở bên kia.

Nhân thử bắt đầu từ tính năng quen thuộc bên dưới. Khi ôn phỏng vấn, đọc [bốn câu nền tảng](/architecture/microservices-basics#interview) rồi sang [các câu đào sâu](/architecture/microservices#interview).

## Bản đồ chủ đề qua lần duyệt payout 42 {#topic-map}

**Payout chốt quyết định duyệt trước, còn Notification tự quản lý việc gửi tin sau đó.**

<div class="fig">
<svg style="min-width:0;max-width:660px;margin:auto" viewBox="0 0 420 244" role="group" aria-label="Hai vùng triển khai, một transaction ghi quyết định và sự kiện, một bên nhận có thể xử lý lại.">
<g text-anchor="middle" font-size="14">
<a :href="$withBase('/architecture/microservices-basics#boundary')" style="text-decoration:none">
<rect class="boxAcc" x="4" y="8" width="218" height="220" rx="14"/>
<rect class="box" x="278" y="8" width="138" height="220" rx="14"/>
<text x="113" y="33" font-weight="bold">Payout</text>
<text x="347" y="33" font-weight="bold">Notification</text>
<text x="113" y="54" class="badT">Tách từng bảng?</text>
</a>
<a :href="$withBase('/architecture/microservices-basics#transaction')" style="text-decoration:none">
<path class="ln" d="M28 74h-9v105h9 M198 74h9v105h-9"/>
<text x="113" y="88">Payouts → Approved</text>
<text x="113" y="114">Audit → ai duyệt?</text>
<text x="113" y="140">Outbox → E42</text>
<text class="accT" x="113" y="170">Một lần commit</text>
</a>
<a :href="$withBase('/architecture/microservices-basics#delivery')" style="text-decoration:none">
<path class="lnAcc" d="M222 118H278m-8-5 8 5-8 5"/>
<text x="250" y="106">E42</text>
<path class="ln" stroke-dasharray="4 3" d="M222 138H278"/>
<text x="347" y="90">Nhận E42</text>
<text class="badT" x="347" y="122">Lại E42?</text>
<text x="347" y="156">Một việc gửi</text>
</a>
<a :href="$withBase('/architecture/microservices-basics#contract')" style="text-decoration:none">
<text x="113" y="209">Bản mới phát event</text>
<text class="badT" x="347" y="209">Bản cũ đọc được?</text>
</a>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- What changes when a module becomes a microservice?
- Tách thông báo ra thì transaction kết thúc ở đâu?
- Một event có thể được nhận hai lần không?
:::

## 1. Một tính năng nhiều bảng cần mấy service? {#transaction}

**Các thay đổi phải cùng thành công hoặc cùng thất bại là điểm bắt đầu để vẽ ranh giới transaction.**

Trong ví dụ giả định, Nhân duyệt payout 42. Quy định yêu cầu lưu được người duyệt thì mới được đổi trạng thái. Thông báo cho affiliate được phép đến muộn. Bản đầu chạy trong một ứng dụng, cùng một DB.

```text
BEGIN
  Đổi Payouts từ Pending sang Approved nếu còn Pending
  Nếu không đổi được dòng nào → dừng và rollback
  Thêm PayoutAudit ghi ai duyệt
  Thêm NotificationJobs để worker gửi tin sau
COMMIT
```

Nếu ghi audit lỗi, cả ba thay đổi bị hủy. Nếu gửi tin lỗi sau commit, worker thử lại việc gửi. Ngay trong monolith, Nhân đã tách được hai thời điểm thất bại. [Transaction và lock](/data/transactions).

::: details Câu hỏi thường gặp
- Should each database table become a microservice?
- Một chức năng ghi ba bảng có cần ba service?
- Gửi email lỗi có rollback nghiệp vụ đã duyệt không?
:::

## 2. Từ class service đến microservice có gì thay đổi? {#boundary}

**Ranh giới microservice xuất hiện khi một phần nghiệp vụ có thể chạy và phát hành riêng qua một hợp đồng rõ ràng.**

Trong modular monolith, `PayoutService` gọi `NotificationService` bằng method trong cùng process. Hai module có thể tách project C# và vẫn đi cùng một bản deploy.

Giờ nhóm thông báo muốn đổi nhà cung cấp và phát hành riêng. Thử tách theo **quyết định mỗi bên sở hữu** (nhận định).

- Payout quyết định lệnh nào được duyệt và ghi audit bắt buộc. Hai bảng đó ở cùng nhau.
- Notification quyết định gửi qua kênh nào, thử lại khi nào và lưu lịch sử gửi. Chỉ nó ghi `NotificationJobs`.

Nếu Payout vẫn phải biết schema của bảng gửi tin, lần đổi schema tiếp theo sẽ kéo cả hai nhóm vào cùng một đợt deploy. [Cách kiểm ranh giới bằng use case](/architecture/microservices#boundaries-check).

::: details Câu hỏi thường gặp
- Is a C# service class a microservice?
- Một solution nhiều project có phải microservices?
- Business capability là gì trong ví dụ payout?
:::

## 3. Tách database rồi, làm sao tránh mất hoặc tạo trùng việc gửi? {#delivery}

**Outbox giữ ý định phát event cùng transaction với quyết định duyệt, còn consumer phải xử lý được event giao lại.**

Payout thay dòng `NotificationJobs` bằng dòng outbox, tức bản ghi event chờ phát. `PayoutApproved` báo việc đã xảy ra. `E42` là mã event minh họa, giữ nguyên qua các lần phát lại.

```mermaid
sequenceDiagram
    participant P as Payout
    participant B as Broker
    participant N as Notification
    P->>P: Commit duyệt + audit + outbox E42
    Note over P: Worker dừng rồi chạy lại
    P->>B: Phát E42 từ outbox
    B->>N: Giao E42
    N->>N: Lưu E42 và việc gửi cùng transaction
    N--xB: Mất xác nhận
    B->>N: Giao lại E42
    N-->>B: Đã có E42, xác nhận
```

Broker là thành phần trung chuyển message. Ở Notification, khóa duy nhất trên mã event đã xử lý chặn hai lượt tạo cùng việc gửi. Nếu nhà cung cấp đã gửi email rồi mất phản hồi, cần cơ chế chống trùng ở lần gọi đó nữa. [Outbox](/architecture/messaging#outbox) · [Idempotent consumer](/architecture/messaging#idempotent-consumer).

::: details Câu hỏi thường gặp
- What if the database commits but publishing fails?
- Outbox có bảo đảm email chỉ được gửi một lần?
- Mất ACK sau khi consumer commit thì xử lý sao?
:::

## 4. Deploy độc lập khi event đổi cấu trúc thế nào? {#contract}

**Deploy độc lập đòi hỏi bên phát mới vẫn giao tiếp được với các phiên bản bên nhận đang chạy.**

Notification đang đọc `payoutId`. Nếu Payout đổi thẳng tên trường thành `id`, hai bên phải nâng cấp cùng lúc. Với consumer chấp nhận trường lạ, có thể chuyển dần.

```text
Bản đầu        { "payoutId": 42 }
Chuyển tiếp    { "payoutId": 42, "id": 42 }
Sau chuyển đổi { "id": 42 }
```

Cho consumer đọc cả hai dạng, rồi mới bỏ trường cũ khi mọi consumer đã chuyển. Còn message cũ trong hàng đợi hoặc cần replay thì vẫn cần đường đọc dạng cũ. **Contract test** kiểm hai bên có hiểu cùng cấu trúc và ý nghĩa đã thỏa thuận qua các ví dụ cụ thể. Test thêm ca giao lại để kiểm luật tạo việc gửi.

::: details Câu hỏi thường gặp
- How do you version integration events?
- Thêm field có luôn backward compatible không?
- Contract test kiểm được gì khi deploy riêng?
:::

## 5. Trade-off khi tách Notification thành service riêng {#trade-offs}

**Tách service đáng giá khi lợi ích phát hành hoặc vận hành độc lập đủ bù chi phí phối hợp qua mạng.**

Nếu vấn đề duy nhất là email chậm, worker cùng ứng dụng và bảng việc gửi ở [bản đầu](/architecture/microservices-basics#transaction) đã tách thời gian chờ. Khi Notification phục vụ nhiều luồng và cần phát hành riêng, có lý do thử tách. Lúc đó phải theo dõi cả event bị kẹt, tuổi việc gửi và lỗi của từng phiên bản.

Khi được hỏi về kinh nghiệm, Nhân có thể nói rõ phần đã làm là thiết kế transaction và luồng dữ liệu. Với phương án tách service, dùng “nếu cần tách, tôi sẽ…” rồi chỉ ra tình huống lỗi mới và cách kiểm chứng.

::: details Câu hỏi thường gặp
- When is a modular monolith enough?
- Gửi email chậm thì có cần microservice không?
- Chưa vận hành microservices thì trình bày phương án thiết kế thế nào?
:::

## Câu hỏi phỏng vấn nhập môn microservices {#interview}

**Bắt đầu bằng định nghĩa, nối với một quyết định trong luồng duyệt rồi nêu cái giá của quyết định đó.**

### Microservices là gì? Khác monolith ở đâu? {#definition-q}

**Microservices chia hệ thống theo năng lực nghiệp vụ thành các service có thể triển khai độc lập, giao tiếp qua hợp đồng và làm chủ dữ liệu của mình.**

::: tip Trả lời nhanh
Trong monolith, Payout và Notification cùng lên một bản. Khi tách, Notification đổi nhà cung cấp và deploy riêng nếu hợp đồng nhận event vẫn tương thích. Đổi lại, phải xử lý tin đến muộn hoặc trùng. [Xem ví dụ](/architecture/microservices-basics#boundary).
:::

::: details Câu trả lời mẫu (English)
- Business capabilities and data ownership
- Independent deployment through stable contracts
- Network failures and consistency costs
:::

::: warning Bẫy & follow-up
Một API chạy nhiều replica vẫn có thể là một monolith. Docker và Kubernetes giúp đóng gói và vận hành. Hãy xem phần nghiệp vụ nào có thể phát hành độc lập.
:::

::: details Câu hỏi thường gặp
- What makes a service a microservice?
- Web API có phải microservice không?
- Microservices có bắt buộc Docker hay Kubernetes không?
:::

### Distributed monolith là gì? Nhận ra bằng cách nào? {#distributed-monolith-q}

**Distributed monolith là hệ thống đã tách process nhưng các phần vẫn phụ thuộc chặt đến mức thay đổi thường phải đi cùng nhau.**

::: tip Trả lời nhanh
Payout ghi thẳng bảng việc gửi của Notification. Khi đổi schema, cả hai phải sửa và deploy đồng thời. Chuyển quyền ghi về Notification và thỏa thuận event. [Xem ví dụ](/architecture/microservices-basics#boundary).
:::

::: details Câu trả lời mẫu (English)
- Separate processes, tightly coupled releases
- Look for shared writes and coordinated changes
:::

::: warning Bẫy & follow-up
Một lời gọi HTTP đồng bộ chưa đủ kết luận. Hãy hỏi thay đổi nào buộc các bên phát hành cùng nhau.
:::

::: details Câu hỏi thường gặp
- What are signs of a distributed monolith?
- Tách API rồi sao vẫn phải deploy cả hệ?
- Gọi sync có phải luôn sai không?
:::

### Transaction qua nhiều service làm thế nào? Khi nào cần saga? {#saga-q}

**Saga phối hợp nhiều transaction cục bộ và dùng hành động bù cho những bước đã commit cần được đảo về mặt nghiệp vụ.**

::: tip Trả lời nhanh
Email đến muộn vẫn hợp lệ nên chỉ cần giao việc tin cậy. Nếu phải giữ số dư trước khi lập payout, một lần lập bị từ chối dứt khoát có thể cần bước giải phóng khoản đã giữ. [Xem ví dụ](/architecture/microservices-basics#delivery).
:::

::: details Câu trả lời mẫu (English)
- Local transactions and business compensation
- Retry notification independently
- Release a reservation after definitive rejection
:::

::: warning Bẫy & follow-up
Timeout chưa xác nhận giao dịch thất bại. Tra lại kết quả trước khi bù. [Saga và compensation](/architecture/messaging#compensation).
:::

::: details Câu hỏi thường gặp
- How do you handle distributed transactions?
- Outbox và saga giải quyết cùng một lỗi không?
- Khi nào cần compensating transaction?
:::

### Kiểm thử microservices thế nào khi mỗi bên deploy riêng? {#contract-q}

**Contract test kiểm tương thích giữa consumer và provider, còn integration test kiểm service với dependency thật trong môi trường thử.**

::: tip Trả lời nhanh
Kiểm consumer cũ đọc được event mới. Dùng DB thử để giao E42 hai lần và kiểm chỉ tạo một việc. Chạy một luồng end-to-end từ duyệt đến ghi nhận kết quả gửi để kiểm kết nối toàn hệ thống. [Xem ví dụ](/architecture/microservices-basics#contract).
:::

::: details Câu trả lời mẫu (English)
- Verify message contracts
- Test persistence and duplicate delivery
- Exercise a critical end-to-end path
:::

::: warning Bẫy & follow-up
Hai phía cùng hiểu JSON chưa chứng minh xử lý đúng khi worker chết sau commit.
:::

::: details Câu hỏi thường gặp
- What is consumer-driven contract testing?
- Test event đổi schema bằng cách nào?
- Contract test có thay được end-to-end test không?
:::

## Tự kiểm tra về ranh giới microservice {#self-check}

**Thử thay đổi một bên rồi tìm xem bên kia có buộc phải đổi theo hay không.**

Notification dừng đến sáng hôm sau. Payout có tiếp tục duyệt được không?

::: details Đáp án
Có theo yêu cầu ví dụ, nếu Payout vẫn ghi được transaction cục bộ và đủ chỗ lưu việc chờ phát. Theo dõi tồn đọng và thời hạn gửi tin.
:::

Một event có hai người nhận email. Dùng duy nhất event ID làm khóa của từng việc gửi có ổn không?

::: details Đáp án
Khóa đó sẽ chặn người nhận thứ hai. Có thể đánh dấu đã xử lý event một lần và tạo đủ hai việc trong cùng transaction, mỗi việc có khóa theo event và người nhận.
:::

## Nguồn {#sources}

**Ví dụ duyệt payout áp dụng các nguyên tắc về ranh giới, quyền sở hữu dữ liệu và hợp đồng giữa service.**

- [Azure Architecture Center · Microservices architecture style](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/microservices)
- [Azure · Identify microservice boundaries](https://learn.microsoft.com/en-us/azure/architecture/microservices/model/microservice-boundaries)
- [Azure · Data considerations](https://learn.microsoft.com/en-us/azure/architecture/microservices/design/data-considerations)
- [Azure · API design](https://learn.microsoft.com/en-us/azure/architecture/microservices/design/api-design)
- [Microsoft Learn · Subscribing to events và transaction log](https://learn.microsoft.com/en-us/dotnet/architecture/microservices/multi-container-microservice-net-applications/subscribe-events)
- [Azure · Saga distributed transactions](https://learn.microsoft.com/en-us/azure/architecture/patterns/saga)
- [Pact · Contract testing](https://docs.pact.io/)
