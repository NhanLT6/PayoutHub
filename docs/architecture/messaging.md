---
title: "Messaging: queue, at-least-once, outbox, saga"
---

# Messaging: queue, at-least-once, outbox, saga

Message broker (Azure Service Bus, RabbitMQ) là hộp thư nằm giữa các service. Hình dưới theo một message `OrderPlaced`: Order ghi đơn cùng một dòng **outbox** trong một transaction, worker publish vào **topic**, topic chép một bản vào mỗi **subscription**, consumer nhận thì message bị **khoá** chứ chưa bị xoá. Luật trung tâm: **message chỉ bị xoá khi consumer gọi `Complete()`**. Lỗi thì message quay lại subscription để retry, quá 10 lần thì sang **dead-letter queue**; chết ngay trước `Complete()` thì message bị giao lại, nên broker chỉ hứa **at-least-once** và consumer phải **idempotent**. Quy trình nhiều bước qua nhiều service (saga) ở mục riêng. Đọc trước: [gọi đồng bộ hay gửi message](/architecture/microservices#sync-vs-async). Liên quan: [Idempotency-Key ở REST API](/aspnet-core/rest-api#idempotency-key).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="msInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker><marker id="msOk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headOk" d="M0 0L10 5L0 10z"/></marker><marker id="msBad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headBad" d="M0 0L10 5L0 10z"/></marker><marker id="msAcc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: đường đi của một message OrderPlaced {#topic-map}

**Một message `OrderPlaced` đi qua bảy chặng: Order ghi đơn cùng một dòng outbox trong một transaction, worker publish vào topic, topic chép một bản vào mỗi subscription, consumer nhận thì message chỉ bị khoá, consumer ghi việc nghiệp vụ cùng `ProcessedMessages` trong một transaction, gọi `Complete()` thì message mới bị xoá; lỗi thì message quay lại subscription, quá 10 lần thì sang dead-letter queue.** Các câu cần tự hỏi: vì sao nhận chỉ khoá mà chưa xoá, chết ngay trước `Complete()` thì sao, và vì sao outbox phải chung transaction với đơn hàng.

<div class="fig">
<svg viewBox="0 0 800 610" role="img" aria-label="Bản đồ chủ đề messaging: Order service ghi Order và Outbox chung một transaction, worker publish OrderPlaced vào topic order-placed trong message broker; topic chép một bản vào mỗi subscription; Inventory consumer nhận message bị khoá, ghi Reservation và ProcessedMessages chung transaction, gọi Complete thì message bị xoá; lỗi thì message quay lại subscription, DeliveryCount tăng, quá 10 lần thì sang dead-letter queue trong broker">
<text x="18" y="20" font-size="12" font-weight="600" class="muted">BÊN GỬI</text>
<rect class="box" x="16" y="30" width="504" height="104" rx="12"/><text x="32" y="54" font-size="13" font-weight="600">Order service</text>
<a href="#outbox" style="text-decoration:none"><rect class="box" x="36" y="70" width="88" height="36" rx="6"/><text x="80" y="93" font-size="12.5" text-anchor="middle">Order</text><rect class="boxAcc" x="134" y="70" width="96" height="36" rx="6"/><text x="182" y="93" font-size="12.5" font-weight="600" text-anchor="middle" class="accT">Outbox</text><path class="lnMuted" d="M36 114 V118 H230 V114"/><text x="133" y="128" font-size="11.5" text-anchor="middle" class="muted">một transaction</text><circle cx="36" cy="70" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="36" cy="70" r="12"/><text x="36" y="74.5" font-size="13" text-anchor="middle" font-weight="700" class="accT">1</text></a>
<line class="ln" x1="230" y1="88" x2="321" y2="88" marker-end="url(#msInk)"/><text x="276" y="80" font-size="11" text-anchor="middle" class="muted">dòng chưa gửi</text>
<a href="#outbox-table" style="text-decoration:none"><rect class="box" x="325" y="64" width="180" height="48" rx="8"/><text x="415" y="85" font-size="12.5" font-weight="600" text-anchor="middle">Outbox worker</text><text x="415" y="102" font-size="11" text-anchor="middle" class="muted">BackgroundService</text><line class="ln" x1="415" y1="112" x2="415" y2="208" marker-end="url(#msInk)"/><circle cx="415" cy="146" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="415" cy="146" r="12"/><text x="415" y="150.5" font-size="13" text-anchor="middle" font-weight="700" class="accT">2</text><text x="434" y="150" font-size="12">publish</text><text x="434" y="166" font-size="11" class="mono muted">MessageId = Outbox.Id</text></a>
<rect x="16" y="186" width="768" height="226" rx="14" style="fill:var(--vp-c-bg);stroke:var(--vp-c-brand-1);stroke-width:2.2"/>
<text x="34" y="214" font-size="15" font-weight="700" class="accT">MESSAGE BROKER</text><text x="34" y="232" font-size="11.5" class="muted">Azure Service Bus, RabbitMQ</text>
<text x="34" y="276" font-size="12" font-weight="600">Luật của cả trang:</text><text x="34" y="296" font-size="12.5">message chỉ bị xoá</text><text x="34" y="314" font-size="12.5">khi consumer gọi <tspan class="mono okT" font-weight="600">Complete()</tspan></text>
<a href="#queue-vs-topic" style="text-decoration:none"><rect class="boxAcc" x="360" y="212" width="110" height="60" rx="8"/><text x="415" y="237" font-size="13" font-weight="600" text-anchor="middle" class="accT">topic</text><text x="415" y="257" font-size="11.5" text-anchor="middle" class="mono">order-placed</text><g style="opacity:.5"><line class="ln" x1="470" y1="226" x2="536" y2="214" marker-end="url(#msInk)"/><rect class="box" x="540" y="198" width="220" height="28" rx="6"/><text x="556" y="216" font-size="11.5" class="mono">sub shipping</text><line class="ln" x1="470" y1="240" x2="536" y2="248" marker-end="url(#msInk)"/><rect class="box" x="540" y="234" width="220" height="28" rx="6"/><text x="556" y="252" font-size="11.5" class="mono">sub notification</text></g><line class="ln" x1="470" y1="256" x2="536" y2="290" marker-end="url(#msInk)"/><text x="415" y="292" font-size="11.5" text-anchor="middle" class="muted">mỗi subscription một bản</text><circle cx="360" cy="212" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="360" cy="212" r="12"/><text x="360" y="216.5" font-size="13" text-anchor="middle" font-weight="700" class="accT">3</text></a>
<rect class="box" x="540" y="276" width="220" height="96" rx="8" style="stroke:var(--vp-c-brand-1)"/><text x="556" y="296" font-size="12" font-weight="600" class="mono">sub inventory</text>
<rect class="boxAcc" x="556" y="306" width="160" height="34" rx="6"/><text x="636" y="328" font-size="12" text-anchor="middle" class="mono">OrderPlaced</text><path d="M729 316 v-4 a5 5 0 0 1 10 0 v4" style="fill:none;stroke:var(--vp-c-text-1);stroke-width:1.8"/><rect x="726" y="316" width="16" height="13" rx="2" style="fill:var(--vp-c-text-1)"/><text x="556" y="360" font-size="11.5" class="accT">đang giao: bị khoá, chưa xoá</text>
<a href="#dead-letter" style="text-decoration:none"><rect class="boxBad" x="316" y="326" width="150" height="54" rx="8"/><text x="391" y="349" font-size="13" font-weight="600" text-anchor="middle" class="badT">Dead-letter queue</text><text x="391" y="368" font-size="11.5" text-anchor="middle">chờ người xem</text><line class="lnBad dash" x1="540" y1="354" x2="470" y2="354" marker-end="url(#msBad)"/><text x="504" y="346" font-size="11" text-anchor="middle" class="badT">quá 10 lần</text></a>
<rect class="box" x="184" y="436" width="600" height="166" rx="12"/><text x="200" y="458" font-size="13" font-weight="600">Inventory service</text><text x="320" y="458" font-size="12" font-weight="600" class="muted">BÊN NHẬN</text>
<a href="#peek-lock" style="text-decoration:none"><line class="ln" x1="566" y1="372" x2="566" y2="474" marker-end="url(#msInk)"/><text x="556" y="426" font-size="12" text-anchor="end">giao + khoá</text><circle cx="566" cy="402" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="566" cy="402" r="12"/><text x="566" y="406.5" font-size="13" text-anchor="middle" font-weight="700" class="accT">4</text></a>
<rect class="boxAcc" x="430" y="478" width="170" height="54" rx="8"/><text x="515" y="501" font-size="13" font-weight="600" text-anchor="middle" class="accT">Inventory consumer</text><text x="515" y="520" font-size="11.5" text-anchor="middle">giữ hàng</text>
<a href="#idempotent-consumer" style="text-decoration:none"><line class="ln" x1="430" y1="505" x2="398" y2="505" marker-end="url(#msInk)"/><rect class="box" x="200" y="476" width="194" height="116" rx="8"/><text x="214" y="496" font-size="12" font-weight="600">Inventory DB</text><rect class="box" x="214" y="504" width="166" height="26" rx="5"/><text x="297" y="521" font-size="11.5" text-anchor="middle">Reservation</text><rect class="boxOk" x="214" y="534" width="166" height="26" rx="5"/><text x="297" y="551" font-size="11.5" font-weight="600" text-anchor="middle" class="okT">ProcessedMessages</text><text x="297" y="579" font-size="11" text-anchor="middle" class="muted">một transaction, trùng Id: bỏ qua</text><circle cx="200" cy="476" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="200" cy="476" r="12"/><text x="200" y="480.5" font-size="13" text-anchor="middle" font-weight="700" class="accT">5</text></a>
<a href="#at-least-once" style="text-decoration:none"><path class="lnOk" d="M600 492 H650 V376" marker-end="url(#msOk)"/><text x="658" y="400" font-size="12" font-weight="600" class="okT mono">Complete()</text><text x="658" y="424" font-size="11.5" class="okT">→ xoá message</text><text x="515" y="554" font-size="11.5" font-weight="600" text-anchor="middle">at-least-once</text><text x="515" y="571" font-size="11" font-weight="600" text-anchor="middle" class="badT">chết trước 6: chạy 2 lần</text><circle cx="650" cy="460" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="650" cy="460" r="12"/><text x="650" y="464.5" font-size="13" text-anchor="middle" font-weight="700" class="accT">6</text></a>
<a href="#dead-letter" style="text-decoration:none"><path class="lnBad" d="M600 518 H760 V376" marker-end="url(#msBad)"/><text x="680" y="540" font-size="12" font-weight="600" text-anchor="middle" class="badT">lỗi: quay lại, retry</text><text x="680" y="557" font-size="11" text-anchor="middle" class="mono muted">DeliveryCount + 1</text><circle cx="760" cy="480" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="760" cy="480" r="12"/><text x="760" y="484.5" font-size="13" text-anchor="middle" font-weight="700" class="accT">7</text></a>
</svg>
<p class="fig-caption">Đọc 1 đến 7. Tự hỏi: vì sao 4 chỉ khoá mà chưa xoá? Chết ngay trước 6 thì sao, và 5 cứu thế nào? Vì sao Outbox phải chung transaction với Order (1)?</p>
</div>

Các chủ đề khác ở mục riêng: [saga và compensation](#saga), [choreography hay orchestration](#choreography-vs-orchestration), [Kafka hay RabbitMQ, thư viện .NET, chạy Service Bus ở local](/architecture/tooling).

::: details Câu hỏi thường gặp
- How does a message flow from producer to consumer in a broker?
- Message đi từ Order tới consumer qua những bước nào?
- What delivery guarantee does Azure Service Bus give?
- Vì sao consumer phải idempotent khi dùng message broker?
:::

## 1. Vấn đề của receive thường: đọc là mất việc {#problem}

**Vì `Receive()` không có transaction lấy message ra khỏi queue trước khi xử lý, nên mọi thất bại sau dòng đó đều làm mất việc.**

Worker gửi email xác nhận đơn hàng, viết theo kiểu quen thuộc với MSMQ:

```csharp
var queue = new MessageQueue(@".\private$\order-confirmation");
while (!stopping)
{
    var msg = queue.Receive();                    // receive thường: message RỜI KHỎI queue ngay tại đây
    try
    {
        emailSender.SendConfirmation((OrderPlaced)msg.Body);
    }
    catch (Exception ex)
    {
        emailSender.SendError("ops@shop.local", ex);   // người trực đọc email lỗi, gửi lại bằng tay
    }
}
```

Hai kiểu mất:

- **Exception** (SMTP sập 2 phút): message đã biến mất, chỉ còn email lỗi. Người trực phải tra đơn nào, gửi lại tay.
- **Process chết** (deploy, restart máy, out of memory) giữa `Receive` và `SendConfirmation`: không có cả email lỗi. Khách không nhận được gì và không ai biết.

MSMQ có transactional queue: receive trong một `MessageQueueTransaction`, lỗi thì `Abort()` và message quay lại queue. Trang này nói về receive thường như trên. Với System.Messaging, message hỏng vĩnh viễn sẽ quay vòng mãi nếu bạn không tự đếm số lần thử; Service Bus có sẵn bộ đếm đó (mục 3).

Một hệ thống thật gặp đúng lỗi này (MSMQ express + receive rồi mới xử lý) và cách gia cố từng bước khi chưa đổi được broker: [Hàng đợi không bền](/architecture/legacy-system#queue).

::: details Câu hỏi thường gặp
- Why can a plain queue receive lose messages?
- Vì sao receive thường của MSMQ làm mất message?
- What happens if the process crashes after receiving a message?
- Process chết giữa lúc nhận và xử lý message thì sao?
:::

## 2. PeekLock: chỉ xoá message khi consumer nói Complete {#peek-lock}

**Ở chế độ PeekLock, Service Bus giao message cho consumer nhưng chỉ khoá nó, không xoá; message chỉ bị xoá khi consumer gọi `Complete`.** PeekLock là receive mode mặc định của SDK .NET (`Azure.Messaging.ServiceBus`). Chế độ còn lại, `ReceiveAndDelete`, xoá ngay khi giao, tức là giống receive thường của MSMQ.

Nhìn vào chỗ "bị xoá": chỉ có một mũi tên đi tới đó, là `Complete()`. Mọi đường khác đều vòng về queue, cho tới khi hết lượt thì sang dead-letter queue.

```mermaid
flowchart TB
    Q["Queue<br/>order-confirmation"] -- "giao + khoá" --> C["Consumer xử lý<br/>bị khoá, chưa bị xoá"]
    C -- "Complete()" --> D["Message bị xoá"]
    C -- "exception: Abandon ngay" --> R["DeliveryCount + 1<br/>vượt MaxDeliveryCount (10)?"]
    C -- "crash: lock hết hạn (1 phút)" --> R
    R -- "chưa: giao lại" --> Q
    R -- "rồi" --> DLQ["Dead-letter queue<br/>chờ người xem"]
    classDef ok fill:#10b98124,stroke:#10b981,stroke-width:2px
    classDef bad fill:#f43f5e24,stroke:#e5484d,stroke-width:2px
    class D ok
    class DLQ bad
```

Các con số là mặc định, chỉnh được trên queue: lock duration 1 phút (tối đa 5 phút), MaxDeliveryCount 10. Code với `ServiceBusProcessor`:

```csharp
var processor = client.CreateProcessor("order-confirmation", new ServiceBusProcessorOptions
{
    AutoCompleteMessages = false   // mặc định true: handler chạy xong không throw thì SDK tự Complete
});
processor.ProcessMessageAsync += async args =>
{
    await emailSender.SendConfirmationAsync(args.Message.Body.ToObjectFromJson<OrderPlaced>());
    await args.CompleteMessageAsync(args.Message);   // chỉ tới đây message mới bị xoá
};
processor.ProcessErrorAsync += args => { logger.LogError(args.Exception, "Service Bus error"); return Task.CompletedTask; };
await processor.StartProcessingAsync();
```

Hai chi tiết dễ hỏi: exception trong handler làm processor **Abandon** ngay (message giao lại liền, không chờ 1 phút); lock chỉ hết hạn khi consumer chết hoặc mất kết nối. Việc chạy lâu hơn lock duration không bị giao lại giữa chừng vì processor tự gia hạn lock, tối đa `MaxAutoLockRenewalDuration` (mặc định 5 phút).

::: details Câu hỏi thường gặp
- What is PeekLock mode in Azure Service Bus?
- PeekLock khác ReceiveAndDelete thế nào?
- When is a Service Bus message actually deleted?
- Handler throw exception thì message quay lại ngay hay chờ hết lock?
- AutoCompleteMessages là gì?
:::

## 3. Hệ quả 1 của PeekLock: không mất việc, message hỏng vào dead-letter queue {#dead-letter}

**Vì message chưa bị xoá khi đang xử lý, nên exception hay crash chỉ làm nó quay lại queue; SMTP sập 2 phút thì lần giao sau gửi được, không ai phải làm tay.** Nhưng message hỏng vĩnh viễn (JSON sai, địa chỉ email không hợp lệ) sẽ quay vòng mãi. Gọi nó là **poison message**. Bộ đếm `DeliveryCount` chặn việc đó: quá MaxDeliveryCount, broker chuyển message sang **dead-letter queue** (DLQ), một sub-queue có sẵn của mỗi queue, đường dẫn `order-confirmation/$deadletterqueue`.

DLQ chính là "người vận hành xử lý ngoại lệ" của worker MSMQ cũ, nhưng tốt hơn email lỗi ở ba chỗ:

- **Message còn nguyên** (body, properties, lý do `DeadLetterReason`), không chỉ là stack trace.
- **Không tự xử lý lại và không tự hết hạn**: nằm đó tới khi có người hoặc tool đọc nó.
- **Phát lại được**: xem và gửi lại bằng Service Bus Explorer trên Azure portal, hoặc một tool nội bộ đọc DLQ, sửa dữ liệu, gửi lại vào queue chính. Alert theo số message trong DLQ thay cho hộp thư lỗi.

Consumer biết chắc thử lại vô ích (validation sai) thì đừng đốt 10 lượt: gọi `DeadLetterMessageAsync(msg, "InvalidEmail", ...)` để chuyển thẳng sang DLQ kèm lý do.

::: details Câu hỏi thường gặp
- What is a dead-letter queue?
- Dead-letter queue dùng để làm gì?
- What is a poison message and how is it handled?
- Message lỗi mãi thì Service Bus xử lý thế nào?
- Làm sao gửi thẳng một message sang DLQ?
:::

## 4. Hệ quả 2 của PeekLock: có thể trùng, at-least-once {#at-least-once}

**Vì "làm việc" (ghi DB, gửi email) và "`Complete()`" là hai bước ở hai hệ thống khác nhau, không có transaction chung nên không thể xảy ra cùng lúc; crash giữa hai bước thì broker không biết việc đã xong, message quay lại và việc chạy lần hai.** Không mất việc ([mục 3](#dead-letter)) và có thể trùng là hai mặt của cùng một luật "chỉ xoá khi `Complete`".

Ví dụ: Report service nghe `OrderPlaced` để đếm đơn trong ngày. Theo dõi cột Report DB: một đơn, counter tăng hai lần.

```mermaid
sequenceDiagram
    participant Q as Subscription report
    participant C as Report consumer
    participant R as Report DB
    Q->>C: giao OrderPlaced (đơn 121), message bị khoá
    C->>R: UPDATE DailySales SET OrderCount += 1
    R-->>C: commit, OrderCount = 121
    Note over C: crash trước khi gọi Complete()
    Note over Q: 1 phút sau lock hết hạn, message vẫn còn
    Q->>C: giao lại (consumer đã chạy lại), DeliveryCount = 2
    C->>R: OrderCount += 1 lần 2 → 122
    C->>Q: Complete(), giờ mới xoá
    Note over R: Report 122 đơn, Order DB chỉ có 121
```

- **Mọi tác dụng không idempotent chạy hai lần**: cộng counter trong report hay read model, gửi email, trừ tiền. Counter là nạn nhân kinh điển, vì `+= 1` không biết mình đã chạy hay chưa.
- **Đoán nguyên nhân từ hướng lệch**: số dựng từ event **cao hơn** nguồn thì là **trùng** (giao lại); **thấp hơn** thì là **mất hoặc chưa tới** (message nằm DLQ, consumer đang chậm). Timeout hay request lỗi chỉ làm số thấp đi, không bao giờ làm cao lên.
- **Không có exactly-once delivery qua mạng**, vì luôn có khoảnh khắc "đã làm xong nhưng chưa kịp báo". Broker chỉ hứa <T>at-least-once</T> (giao ít nhất một lần); thứ làm được là **đúng một lần về kết quả** = at-least-once + [idempotent consumer](#idempotent-consumer). **Duplicate detection** của Service Bus (phải bật lúc tạo queue, lọc theo `MessageId`) chỉ chặn bên gửi **gửi trùng**, không chặn ca ở hình trên, vì đây là cùng một message được **giao lại**.

::: details Câu hỏi thường gặp
- What does at-least-once delivery mean?
- At-least-once delivery nghĩa là gì?
- Is exactly-once delivery possible?
- Có exactly-once delivery qua mạng không?
- Report dựng từ event cao hơn nguồn thì do đâu?
:::

## 5. Idempotent consumer: xử lý hai lần vẫn như một lần {#idempotent-consumer}

**Vì một message có thể tới hai lần, nên xử lý nó hai lần phải cho cùng kết quả như một lần (<T>idempotent</T>).** Ví dụ ở đây là Inventory nhận `OrderPlaced` và giữ hàng: giữ hai lần là trừ kho hai lần, giống report cộng counter hai lần ở [mục 4](#at-least-once).

::: details Câu hỏi thường gặp
- What is an idempotent consumer?
- Idempotent consumer là gì?
- Why must message consumers be idempotent?
- Vì sao consumer phải chịu được message tới hai lần?
:::

### Idempotent consumer cách 1: bảng ProcessedMessages, chung transaction với việc nghiệp vụ {#processed-messages}

**Bảng `ProcessedMessages` chống trùng chỉ đúng khi INSERT `MessageId` nằm chung một transaction với việc nghiệp vụ: hoặc cả hai cùng có, hoặc cả hai cùng không.**

Lưu `MessageId` đã xử lý vào bảng có khoá chính là `MessageId`. Câu hỏi quyết định đúng sai là **lưu id lúc nào so với việc nghiệp vụ**:

```text
Lưu id trước:       crash ở giữa → giao lại thấy id → bỏ qua → KHÔNG BAO GIỜ giữ hàng
Giữ hàng trước:     crash ở giữa → giao lại không thấy id → giữ hàng LẦN HAI
Chung transaction:  hoặc cả hai cùng có, hoặc cả hai cùng không → giao lại làm sạch
```

Với EF Core, một lần `SaveChangesAsync` đã là một transaction, nên chỉ cần add cả hai rồi save một lần:

```csharp
processor.ProcessMessageAsync += async args =>   // db: DbContext mới cho mỗi message (tạo scope)
{
    var evt = args.Message.Body.ToObjectFromJson<OrderPlaced>();
    db.ProcessedMessages.Add(new ProcessedMessage { MessageId = args.Message.MessageId });   // PK = MessageId
    db.Reservations.Add(new Reservation(evt.OrderId, evt.Lines));
    try { await db.SaveChangesAsync(); }                         // một transaction
    catch (DbUpdateException ex) when (IsDuplicateKey(ex)) { }   // lỗi 2627/2601: đã xử lý rồi, bỏ qua
    await args.CompleteMessageAsync(args.Message);
};
```

Report đếm dư ở [mục 4](#at-least-once) chữa y hệt: INSERT `MessageId` và `OrderCount += 1` trong một transaction; lần giao lại trùng khoá, rollback cả hai, counter đứng yên.

Hai điều kiện để cách này đúng: `MessageId` phải **ổn định** (bên gửi đặt, vd id dòng outbox ở [mục 7](#outbox-table), không để mỗi lần gửi một id mới), và chống trùng dựa vào **khoá chính/UNIQUE**, không đọc trước rồi mới ghi, vì hai instance có thể cùng đọc thấy "chưa có". Lý do chi tiết: [UNIQUE, không check-then-insert](/aspnet-core/rest-api#unique-constraint).

::: details Câu hỏi thường gặp
- How do you deduplicate messages with a processed-messages table?
- Bảng ProcessedMessages chống trùng thế nào?
- Should I save the message id before or after the business change?
- Lưu MessageId trước hay sau khi xử lý nghiệp vụ?
- Vì sao không check-then-insert mà phải dựa vào khoá chính?
:::

### Idempotent consumer cách 2: idempotent tự nhiên theo trạng thái nghiệp vụ {#natural-idempotency}

**Nếu chính dữ liệu nghiệp vụ đã cho biết việc đã làm chưa, thì không cần bảng phụ.** `Reservation` có UNIQUE trên `OrderId`: lần giao thứ hai vi phạm UNIQUE, bỏ qua. "Đặt `Status = Shipped`" vốn idempotent; "`Quantity -= 1`" thì không. Chuyển trạng thái có điều kiện (`UPDATE ... WHERE Status = 'Pending'`, kiểm số dòng bị đổi) cũng là một dạng: xem [ExecuteUpdate có điều kiện](/data/ef-core#conditional-update).

::: details Câu hỏi thường gặp
- What is natural idempotency?
- Idempotent tự nhiên theo trạng thái nghiệp vụ là gì?
- Can a UNIQUE constraint make a consumer idempotent?
- Vì sao `Status = Shipped` idempotent còn `Quantity -= 1` thì không?
:::

### Idempotent consumer cách 3: gọi API bên ngoài kèm idempotency key {#external-idempotency}

**Cổng thanh toán và hãng vận chuyển không tham gia transaction DB của bạn được, nên Cách 1 không bọc được lời gọi tới họ.** Payment consumer trừ tiền, cổng thanh toán đã trừ, rồi consumer chết trước khi ghi DB: lần giao sau trừ tiền lần hai. Cách chữa: gửi kèm <T>idempotency key</T> sinh từ dữ liệu ổn định (vd `charge-order-123`), nếu API hỗ trợ. Bên kia gặp lại key thì trả lại kết quả cũ thay vì trừ tiếp; đây chính là [Idempotency-Key](/aspnet-core/rest-api#idempotency-key) nhìn từ phía người gọi.

API không hỗ trợ key thì còn hai cách: hỏi trạng thái trước khi làm ("đơn 123 đã có giao dịch chưa?"), hoặc chấp nhận và đối soát sau. Email cũng thuộc loại này: nhà cung cấp email thường không có key, nên ghi "đã gửi" ngay sau khi gửi và chấp nhận một email trùng hiếm hoi; với email, trùng rẻ hơn mất.

::: details Câu hỏi thường gặp
- How do you make a consumer idempotent when it calls an external API?
- Consumer gọi cổng thanh toán thì chống trừ tiền hai lần thế nào?
- What if the external API does not support an idempotency key?
- Gửi email trong consumer thì chống trùng ra sao?
:::

## 6. Queue và topic/subscription: một consumer hay mỗi subscription một bản {#queue-vs-topic}

**Queue giao mỗi message cho đúng một consumer (người đang giữ lock); topic chép mỗi message vào từng subscription, và mỗi subscription là một queue riêng.**

<div class="fig">
<svg viewBox="0 0 800 256" role="img" aria-label="Trái: queue send-email với ba instance chia nhau message. Phải: topic order-placed với ba subscription, mỗi subscription nhận một bản">
<text x="10" y="18" font-size="12.5" font-weight="600" class="muted">Queue · mỗi message một người xử lý</text>
<rect class="box" x="10" y="106" width="70" height="44" rx="8"/><text x="45" y="133" font-size="12.5" text-anchor="middle">Order</text>
<line class="ln" x1="80" y1="128" x2="122" y2="128" marker-end="url(#msInk)"/>
<rect class="boxAcc" x="126" y="98" width="100" height="60" rx="8"/><text x="176" y="123" font-size="13" font-weight="600" text-anchor="middle" class="accT">queue</text><text x="176" y="142" font-size="11" text-anchor="middle" class="mono">send-email</text>
<text x="335" y="38" font-size="11" text-anchor="middle" class="muted">Notification × 3 instance</text>
<rect class="box" x="280" y="48" width="110" height="40" rx="8"/><text x="335" y="73" font-size="12" text-anchor="middle">instance 1 · M1</text>
<rect class="box" x="280" y="108" width="110" height="40" rx="8"/><text x="335" y="133" font-size="12" text-anchor="middle">instance 2 · M2</text>
<rect class="box" x="280" y="168" width="110" height="40" rx="8"/><text x="335" y="193" font-size="12" text-anchor="middle">instance 3 · M3</text>
<line class="ln" x1="226" y1="116" x2="276" y2="70" marker-end="url(#msInk)"/>
<line class="ln" x1="226" y1="128" x2="276" y2="128" marker-end="url(#msInk)"/>
<line class="ln" x1="226" y1="140" x2="276" y2="186" marker-end="url(#msInk)"/>
<text x="200" y="240" font-size="11.5" text-anchor="middle" class="muted">competing consumers: thêm instance = chia tải</text>
<text x="420" y="18" font-size="12.5" font-weight="600" class="muted">Topic · mỗi subscription một bản</text>
<rect class="box" x="420" y="106" width="70" height="44" rx="8"/><text x="455" y="133" font-size="12.5" text-anchor="middle">Order</text>
<line class="ln" x1="490" y1="128" x2="532" y2="128" marker-end="url(#msInk)"/>
<rect class="boxAcc" x="536" y="98" width="100" height="60" rx="8"/><text x="586" y="123" font-size="13" font-weight="600" text-anchor="middle" class="accT">topic</text><text x="586" y="142" font-size="11" text-anchor="middle" class="mono">order-placed</text>
<text x="790" y="38" font-size="11" text-anchor="end" class="muted">3 subscription, mỗi cái nhận M1</text>
<rect class="boxOk" x="690" y="48" width="100" height="40" rx="8"/><text x="740" y="73" font-size="11.5" text-anchor="middle" class="mono">inventory</text>
<rect class="boxOk" x="690" y="108" width="100" height="40" rx="8"/><text x="740" y="133" font-size="11.5" text-anchor="middle" class="mono">shipping</text>
<rect class="boxOk" x="690" y="168" width="100" height="40" rx="8"/><text x="740" y="193" font-size="11.5" text-anchor="middle" class="mono">notification</text>
<line class="lnOk" x1="636" y1="116" x2="686" y2="70" marker-end="url(#msOk)"/>
<line class="lnOk" x1="636" y1="128" x2="686" y2="128" marker-end="url(#msOk)"/>
<line class="lnOk" x1="636" y1="140" x2="686" y2="186" marker-end="url(#msOk)"/>
<text x="605" y="240" font-size="11.5" text-anchor="middle" class="muted">thêm nơi nghe = thêm subscription, Order không đổi</text>
</svg>
</div>

Suy ra từ đó:

- **Queue cho lệnh** ("gửi email này"): đúng một nơi phải làm. Chạy 3 instance Notification trên cùng queue thì chúng tranh nhau message (**competing consumers**), tải tự chia, một instance chết thì message của nó hết lock và sang instance khác.
- **Topic cho sự kiện** ("đơn 123 đã được đặt"): bên gửi không cần biết ai quan tâm. Inventory, Shipping, Notification mỗi bên một subscription. Thêm Analytics là thêm một subscription; code Order không đổi. Bên trong một subscription vẫn là competing consumers như queue. Subscription có thể gắn filter (vd chỉ nhận đơn quốc tế).
- **Thứ tự không được đảm bảo** khi nhiều consumer chạy song song. Cần thứ tự theo từng đơn thì dùng **session** (bật `RequiresSession` trên queue, đặt `SessionId = OrderId`): message cùng session đi tuần tự qua một consumer.

**RabbitMQ** dựng cùng ý bằng mảnh khác: bên gửi publish vào **exchange**, exchange chép message sang các **queue** theo **binding**, consumer chỉ đọc queue. Fanout exchange (mỗi queue được bind nhận một bản) tương đương topic; direct/topic exchange lọc theo routing key, tương đương subscription filter. Nhiều consumer trên một queue là competing consumers; `ack` tương đương `Complete`, message chưa ack được giao lại khi channel của consumer đóng.

Kafka không phải hộp thư mà là một cuộn log, nên các luật trên thay đổi: xem [Kafka hay RabbitMQ](/architecture/tooling#kafka-vs-rabbitmq).

::: details Câu hỏi thường gặp
- What is the difference between a queue and a topic?
- Queue và topic khác nhau thế nào?
- What are competing consumers?
- Làm sao giữ thứ tự message theo từng đơn?
- RabbitMQ exchange và binding tương đương gì trong Service Bus?
:::

## 7. Outbox: phía gửi cũng có thể mất message {#outbox}

**Phía gửi cũng có thể mất message, vì lưu đơn vào DB và publish event là hai hệ thống không chung transaction; outbox chữa bằng cách ghi event thành một dòng trong DB cùng transaction với đơn.**

::: details Câu hỏi thường gặp
- What is the outbox pattern?
- Outbox pattern là gì?
- How can a producer lose a message?
- Bên gửi có thể mất event như thế nào?
:::

### Dual write: DB và broker không chung transaction {#dual-write}

**Order phải làm hai việc, lưu đơn vào SQL Server và publish `OrderPlaced`, nhưng hai hệ thống này không có transaction chung, nên crash giữa hai bước để lại một nửa.** Đây là <T>dual write</T>; thứ tự nào cũng hỏng, chỉ hỏng kiểu khác:

```text
Commit rồi publish:  crash ở giữa → đơn có trong DB, không ai giữ hàng, gửi mail
Publish rồi commit:  commit lỗi, rollback → Shipping chuẩn bị giao đơn không tồn tại
```

Thứ tự đầu (commit rồi publish) là ca nguy hiểm nhất vì im lặng: đơn đã tạo, khách đã thấy "đặt hàng thành công", nhưng Inventory, Shipping, Notification không bao giờ biết.

::: details Câu hỏi thường gặp
- What is the dual write problem?
- Dual write là gì?
- Should I commit the database first or publish the event first?
- Commit rồi publish hay publish rồi commit thì an toàn hơn?
:::

### Outbox table: biến "publish" thành một dòng trong DB {#outbox-table}

**Vì một transaction DB thì nguyên tử, nên ghi event thành một dòng trong bảng `OutboxMessages` cùng transaction với đơn hàng: có đơn thì chắc chắn có event.** Việc publish chuyển cho một `BackgroundService` riêng. Nhìn vào Note cuối: chỗ hở còn lại nằm giữa "publish" và "ghi `SentAt`".

```mermaid
sequenceDiagram
    participant A as OrdersController
    participant DB as SQL Server
    participant W as OutboxPublisher
    participant B as Service Bus
    A->>DB: INSERT Order + OutboxMessages<br/>trong một transaction
    Note over A,DB: có đơn thì chắc chắn có dòng outbox
    loop mỗi vài giây
        W->>DB: đọc các dòng SentAt = NULL
        W->>B: publish, MessageId = Id dòng outbox
        W->>DB: ghi SentAt
    end
    Note over W,B: crash sau publish, trước khi ghi SentAt<br/>→ lần sau publish lại → consumer phải idempotent
```

Code hai phía:

::: code-group

```csharp [OrdersController (ghi)]
db.Orders.Add(order);
db.OutboxMessages.Add(new OutboxMessage
{
    Id = Guid.NewGuid(),                 // dùng làm MessageId khi publish: consumer chống trùng theo nó
    Type = nameof(OrderPlaced),
    Payload = JsonSerializer.Serialize(new OrderPlaced(order.Id, order.Lines)),
    CreatedAt = DateTime.UtcNow
});
await db.SaveChangesAsync();             // một transaction: cả đơn lẫn event, hoặc không gì cả
```

```csharp [OutboxPublisher (đọc và publish)]
// Trong ExecuteAsync của BackgroundService, chạy lại mỗi vài giây
var batch = await db.OutboxMessages.Where(m => m.SentAt == null)
    .OrderBy(m => m.CreatedAt).Take(50).ToListAsync(ct);
foreach (var row in batch)
{
    await sender.SendMessageAsync(
        new ServiceBusMessage(row.Payload) { MessageId = row.Id.ToString(), Subject = row.Type }, ct);
    row.SentAt = DateTime.UtcNow;
    await db.SaveChangesAsync(ct);       // crash ngay trước dòng này → lần sau publish lại
}
```

:::

Publisher có thể crash sau khi publish mà trước khi ghi `SentAt`, nên outbox cho **at-least-once ở phía gửi**: **outbox luôn đi cặp với [idempotent consumer](#idempotent-consumer)**. Đặt `MessageId` bằng id dòng outbox để consumer (hoặc duplicate detection của Service Bus, nếu bật) nhận ra bản trùng. Thư viện như MassTransit, NServiceBus có outbox dựng sẵn; viết tay như trên để hiểu cơ chế.

Cái giá là độ trễ: Inventory biết về đơn sau vài giây, không phải ngay khi commit. Đây là **eventual consistency** (nhất quán sau cùng): tại một thời điểm các service có thể thấy dữ liệu lệch nhau, nhưng nếu không có thay đổi mới thì cuối cùng tất cả khớp. Màn hình phải chịu được điều đó, vd hiện "đơn đang xử lý" thay vì "đã giữ hàng".

Chiều ngược lại cũng vậy: webhook "thanh toán thành công" từ cổng thanh toán hay feed trạng thái từ hãng vận chuyển cũng tới at-least-once (họ retry khi không nhận được 200). Handler nhận chúng phải idempotent theo id sự kiện của bên kia, đúng như [Cách 1](#processed-messages).

::: details Câu hỏi thường gặp
- How does an outbox table work?
- Bảng OutboxMessages và OutboxPublisher hoạt động thế nào?
- Does the outbox guarantee exactly-once publishing?
- Vì sao outbox vẫn cần idempotent consumer?
- Outbox gây ra eventual consistency thế nào?
:::

## 8. Saga: quy trình nhiều bước không có transaction chung {#saga}

**Đặt hàng đi qua nhiều hệ thống không chung transaction, nên mỗi bước commit riêng; khi bước sau hỏng hẳn, bước trước đã xảy ra rồi và không rollback được.** Saga là cách tổ chức quy trình đó: chuỗi bước local, mỗi bước có một hành động bù (compensation) nếu cần quay đầu.

Khung trên là các bước tiến; bước 3 (đỏ) hỏng hẳn. Khung dưới đọc từ phải sang trái: compensation chạy ngược, mỗi cái là một hành động nghiệp vụ mới.

```mermaid
flowchart TB
    subgraph fwd ["Bước tiến: mỗi bước commit ở hệ thống của nó"]
        direction LR
        S1["1. Giữ hàng<br/>Inventory"] --> S2["2. Trừ tiền<br/>cổng thanh toán"] --> S3["3. Đặt giao hàng<br/>hỏng hẳn"]
    end
    subgraph back ["Compensation: chạy ngược, mỗi cái là hành động mới"]
        direction RL
        C1["Hoàn tiền<br/>giao dịch mới ở cổng"] -.-> C2["Nhả hàng<br/>trả lại số lượng"] -.-> C3["Order → Cancelled<br/>giữ lại làm lịch sử<br/>+ email báo huỷ"]
    end
    fwd -. "bước 3 hỏng, không rollback được" .-> back
    classDef ok fill:#10b98124,stroke:#10b981,stroke-width:1.5px
    classDef failed fill:#f43f5e24,stroke:#e5484d,stroke-width:2px
    classDef comp fill:#646cff24,stroke:#646cff,stroke-width:1.5px
    class S1,S2 ok
    class S3 failed
    class C1,C2,C3 comp
    style fwd fill:none,stroke:#8888,stroke-dasharray:4 4
    style back fill:none,stroke:#8888,stroke-dasharray:4 4
```

Không DELETE gì: trừ tiền và hoàn tiền đều là sự thật đã xảy ra, kế toán và hỗ trợ khách hàng cần thấy cả hai.

**Saga tồn tại vì nhiều hệ thống không chung transaction, không phải vì microservices.** Một monolith gọi cổng thanh toán và hãng vận chuyển bên ngoài cũng phải chia bước kiểu saga, vì không thể `BEGIN TRAN` qua API của người khác. Microservices chỉ làm tình huống này xảy ra nhiều hơn, vì mỗi service có DB riêng ([database per service](/architecture/microservices#database-per-service)).

Tên gọi lấy từ bài báo "Sagas" (1987) của Hector Garcia-Molina và Kenneth Salem về long-lived transactions: một giao dịch dài chia thành chuỗi giao dịch nhỏ, mỗi cái có giao dịch bù. "Saga" thường hiểu là một câu chuyện dài kể theo từng chương.

::: details Câu hỏi thường gặp
- What is the saga pattern?
- Saga pattern là gì?
- Do you need a saga in a monolith?
- Vì sao saga không rollback được như transaction?
:::

### Compensation trong saga là hành động mới, không phải xoá {#compensation}

**Vì bước trước đã commit và có thể đã có người thấy (khách nhận SMS trừ tiền, kế toán đã ghi sổ), nên không thể làm như nó chưa xảy ra; chỉ có thể làm thêm một việc ngược chiều.** Từ đó:

- **Hoàn tiền** là một giao dịch mới ở cổng thanh toán, không phải xoá giao dịch trừ tiền. Sao kê của khách có cả hai dòng.
- **Đơn chuyển sang `Cancelled`** kèm lý do, không bị DELETE: hỗ trợ khách hàng cần tra "vì sao đơn 123 bị huỷ".
- **Email báo huỷ là email mới**; email đã gửi không thu hồi được.
- **Compensation cũng có thể lỗi** (cổng thanh toán đang sập), nên nó phải retry được và idempotent: hoàn tiền với idempotency key `refund-order-123`.
- **Không phải lúc nào cũng quay đầu.** Có thể đi tiếp (forward recovery): thử hãng vận chuyển khác, hoặc giữ đơn chờ hãng mở lại tuyến. Hoặc đẩy cho người xử lý (hàng chờ duyệt tay). Chọn hướng nào là **quyết định nghiệp vụ** (hoàn tiền tốn phí giao dịch, khách có chịu chờ không), dev đưa ra lựa chọn và chi phí, PO quyết.

::: details Câu hỏi thường gặp
- What is a compensating transaction?
- Compensation khác rollback thế nào?
- What if a compensation fails?
- Lúc nào nên đi tiếp thay vì compensation?
:::

### Thứ tự bước trong saga: giành cái mới trước, nhả cái cũ sau {#step-order}

**Vì mỗi bước commit riêng, nên thứ tự quyết định một lỗi giữa chừng để lại gì: đặt bước có thể hỏng (giành tài nguyên khan hiếm) trước bước khó hoàn tác (nhả, huỷ), để lỗi không bao giờ để khách trắng tay.** Ví dụ: khách đổi áo size M đang giữ sang size L, kho chỉ còn 1 cái L.

```mermaid
flowchart LR
    subgraph wrong ["Sai: nhả trước, giữ sau"]
        direction TB
        W1["1. Nhả size M<br/>người khác lấy ngay"] --> W2["2. Giữ size L<br/>hết hàng"] --> W3["Khách mất cả hai"]
    end
    subgraph right ["Đúng: giữ trước, nhả sau"]
        direction TB
        R1["1. Giữ size L<br/>bước có thể hỏng"] -- "OK" --> R2["2. Nhả size M"] --> R3["Khách có size L"]
        R1 -- "hết hàng" --> R4["Vẫn giữ size M<br/>báo khách"]
    end
    classDef ok fill:#10b98124,stroke:#10b981,stroke-width:1.5px
    classDef bad fill:#f43f5e24,stroke:#e5484d,stroke-width:2px
    class R3,R4 ok
    class W2,W3 bad
    style wrong fill:none,stroke:#8888,stroke-dasharray:4 4
    style right fill:none,stroke:#8888,stroke-dasharray:4 4
```

- **Giữ cái mới chỉ hỏng kiểu "không có"**, lúc đó cái cũ còn nguyên. Nhả trước thì compensation "giữ lại M" cũng có thể hỏng, vì M đã về kho chung.
- **Cùng một ý với chi phí bù**: bước dễ bù (giữ hàng: nhả là xong) đặt trước bước đắt để bù (trừ tiền: hoàn tiền tốn phí, mất vài ngày).
- **Thay đổi thường không cần huỷ rồi đặt lại**: giao trễ thì dời slot giao, là một bước sửa. Tái dùng "huỷ đơn + flow đặt hàng gốc" cho một thay đổi là tự tạo ra ca "Sai" ở trên.

::: details Câu hỏi thường gặp
- How do you order the steps of a saga?
- Sắp thứ tự các bước saga thế nào cho an toàn?
- Why reserve the new item before releasing the old one?
- Vì sao "huỷ rồi đặt lại" cho một thay đổi là nguy hiểm?
:::

### Choreography và orchestration: ai quyết bước tiếp theo của saga {#choreography-vs-orchestration}

**Saga cần ai đó quyết bước tiếp theo; hai cách khác nhau ở chỗ quyết định đó nằm rải trong từng service, hay nằm ở một coordinator.**

<div class="fig">
<svg viewBox="0 0 740 280" role="img" aria-label="Trái: choreography, các service nối nhau bằng event. Phải: orchestration, OrderSaga ở giữa gửi lệnh tới bốn service">
<text x="10" y="18" font-size="12.5" font-weight="600" class="muted">Choreography · service nghe event, tự làm bước mình</text>
<rect class="box" x="10" y="46" width="110" height="40" rx="8"/><text x="65" y="71" font-size="12" text-anchor="middle">Order</text>
<rect class="box" x="230" y="46" width="110" height="40" rx="8"/><text x="285" y="71" font-size="12" text-anchor="middle">Inventory</text>
<rect class="box" x="230" y="170" width="110" height="40" rx="8"/><text x="285" y="195" font-size="12" text-anchor="middle">Payment</text>
<rect class="box" x="10" y="170" width="110" height="40" rx="8"/><text x="65" y="195" font-size="12" text-anchor="middle">Shipping</text>
<line class="ln" x1="120" y1="66" x2="226" y2="66" marker-end="url(#msInk)"/><text x="175" y="58" font-size="10.5" text-anchor="middle" class="mono muted">OrderPlaced</text>
<line class="ln" x1="285" y1="86" x2="285" y2="166" marker-end="url(#msInk)"/><text x="278" y="132" font-size="10.5" text-anchor="end" class="mono muted">StockReserved</text>
<line class="ln" x1="230" y1="190" x2="124" y2="190" marker-end="url(#msInk)"/><text x="175" y="182" font-size="10.5" text-anchor="middle" class="mono muted">PaymentCharged</text>
<text x="175" y="248" font-size="11.5" text-anchor="middle" class="badT">luồng nằm rải trong 4 service</text>
<text x="175" y="266" font-size="11.5" text-anchor="middle" class="muted">"đơn 123 đang kẹt ở đâu?" phải ghép log</text>
<text x="390" y="18" font-size="12.5" font-weight="600" class="muted">Orchestration · coordinator gửi lệnh, nhận kết quả</text>
<rect class="box" x="390" y="34" width="110" height="36" rx="8"/><text x="445" y="57" font-size="12" text-anchor="middle">Inventory</text>
<rect class="box" x="620" y="34" width="110" height="36" rx="8"/><text x="675" y="57" font-size="12" text-anchor="middle">Payment</text>
<rect class="box" x="620" y="186" width="110" height="36" rx="8"/><text x="675" y="209" font-size="12" text-anchor="middle">Shipping</text>
<rect class="box" x="390" y="186" width="110" height="36" rx="8"/><text x="445" y="209" font-size="12" text-anchor="middle">Notification</text>
<rect class="boxAcc" x="490" y="103" width="140" height="50" rx="8"/><text x="560" y="124" font-size="13" font-weight="600" text-anchor="middle" class="accT">OrderSaga</text><text x="560" y="142" font-size="11" text-anchor="middle">trạng thái từng đơn</text>
<line class="lnAcc" x1="514" y1="103" x2="470" y2="74" marker-start="url(#msAcc)" marker-end="url(#msAcc)"/>
<line class="lnAcc" x1="606" y1="103" x2="650" y2="74" marker-start="url(#msAcc)" marker-end="url(#msAcc)"/>
<line class="lnAcc" x1="606" y1="153" x2="650" y2="182" marker-start="url(#msAcc)" marker-end="url(#msAcc)"/>
<line class="lnAcc" x1="514" y1="153" x2="470" y2="182" marker-start="url(#msAcc)" marker-end="url(#msAcc)"/>
<text x="560" y="248" font-size="11.5" text-anchor="middle" class="okT">một chỗ trả lời "đơn 123 đang ở bước nào"</text>
<text x="560" y="266" font-size="11.5" text-anchor="middle" class="muted">thêm một thành phần phải viết và vận hành</text>
</svg>
</div>

**Choreography**: mỗi service nghe event, làm phần mình, phát event tiếp; lỗi thì phát event lỗi và các service trước tự bù.

- **+** Không có thành phần trung tâm; với 2–3 bước thì đơn giản, các service ít biết nhau.
- **−** Vì không ai giữ cả luồng, nên luồng chỉ tồn tại trong đầu người viết: câu "đơn 123 đang kẹt ở đâu?" phải trả lời bằng cách ghép log của 4 service. Thêm hoặc đổi thứ tự một bước phải sửa nhiều service, và dễ sinh vòng event khó theo dõi.

**Orchestration**: một coordinator (gọi là **process manager**, ở đây là `OrderSaga`) giữ trạng thái từng đơn (vd bảng `OrderSagaState`: `OrderId`, `Step`, `Status`), gửi lệnh `ReserveStock`, `ChargePayment`... qua queue, nhận kết quả và quyết bước tiếp hoặc compensation.

- **+** Vì trạng thái nằm một chỗ, nên trạng thái đơn đọc được bằng một query, timeout ("Payment 10 phút chưa trả lời") và luồng bù viết ở một nơi.
- **−** Thêm một thành phần phải viết, deploy, vận hành. Dễ phình thành "god service" chứa luật nghiệp vụ của người khác: giữ nó **gầy**, chỉ điều phối (bước nào, theo thứ tự nào, bù gì), còn việc "giữ hàng thế nào" vẫn nằm ở Inventory.

**Khuyến nghị**: quy trình nhiều bước, nhiều ngoại lệ và cần compensation (đặt hàng ở trên) thì dùng orchestration; thông báo kiểu fan-out đơn giản ("đơn đã giao, ai quan tâm thì nghe") thì choreography là đủ. Trong .NET, MassTransit và NServiceBus có saga state machine dựng sẵn; tự viết thì là một bảng trạng thái cộng một consumer, và consumer đó cũng phải idempotent.

::: details Câu hỏi thường gặp
- Choreography vs orchestration: which one should I use?
- Choreography và orchestration khác nhau thế nào?
- What is a process manager?
- Làm sao biết đơn 123 đang kẹt ở bước nào?
:::

## 9. Trade-off khi dùng messaging, outbox và saga {#trade-offs}

**Mỗi cơ chế trên trang đều có giá: giao lại không có backoff, outbox publisher có thể publish trùng, broker thêm một hệ thống phải vận hành, saga thêm compensation phải thiết kế; không cần thì đừng dùng.**

- **Vì Abandon và lock hết hạn giao lại message ngay, không có <T>backoff</T>**, hệ thống phía sau sập 30 giây có thể đốt hết 10 lượt và đẩy message lành vào DLQ. Retry có backoff ngay trong handler cho lỗi tạm thời (vd `Microsoft.Extensions.Http.Resilience` cho lời gọi HTTP), hoặc tăng MaxDeliveryCount.
- **Vì `ReceiveAndDelete` xoá lúc giao**, chỉ dùng khi mất một message không sao (telemetry, cập nhật vị trí liên tục).
- **Vì outbox publisher đọc "dòng chưa gửi"**, hai instance publisher chạy song song sẽ cùng publish một dòng. Chạy một instance, hoặc khoá dòng khi đọc; consumer idempotent vẫn là lưới cuối. Bảng outbox cũng cần job dọn dòng đã gửi.
- **Vì broker thêm một hệ thống phải vận hành và thêm eventual consistency**, không dùng nó khi người gọi cần kết quả ngay (kiểm tra tồn kho trên trang sản phẩm) hoặc khi mọi thứ nằm trong một DB và một transaction làm được. Việc nền trong cùng một app mà mất khi restart cũng không sao thì `Channel` + `BackgroundService` đủ. Cách chọn: [đồng bộ hay bất đồng bộ](/architecture/microservices#sync-vs-async).
- **Vì saga đổi transaction lấy compensation**, mỗi bước thêm vào là thêm một hành động bù phải thiết kế, test và quyết định nghiệp vụ. Gộp được các bước vào một service, một DB thì dùng transaction thường.

::: details Câu hỏi thường gặp
- When should you not use a message broker?
- Khi nào không nên dùng message broker?
- Can redelivery without backoff push good messages to the DLQ?
- Chạy hai instance outbox publisher thì sao?
- Khi nào dùng ReceiveAndDelete được?
:::

## Câu hỏi phỏng vấn về messaging {#interview}

### Queue và topic khác nhau thế nào? Khi nào dùng cái nào? <Badge type="warning" text="hay bị hỏi" /> {#queue-topic-difference}

::: tip Trả lời nhanh
Queue: mỗi message được đúng một consumer xử lý; nhiều instance trên một queue là competing consumers, chia tải. Topic: mỗi subscription nhận một bản riêng, mỗi subscription như một queue. Queue cho lệnh (một nơi phải làm), topic cho sự kiện (ai quan tâm thì nghe; thêm nơi nghe không sửa bên gửi). RabbitMQ: exchange + binding + queue, fanout tương đương topic. Xem [queue và topic](#queue-vs-topic).
:::

::: details Câu trả lời mẫu (English)
A queue delivers each message to exactly one consumer. If I run three instances of the email worker on the same queue, they compete for messages, so the load is shared and if one instance dies its locked messages go to another. A topic copies each message into every subscription, and each subscription behaves like its own queue. So I use a queue for commands, where exactly one component must do the work, like "send this email", and a topic for events, like "order placed", where inventory, shipping and notifications each have their own subscription. Adding a new listener means adding a subscription; the order service doesn't change. In RabbitMQ the same idea is built from an exchange that routes into queues through bindings; a fanout exchange is the equivalent of a topic.
:::

::: warning Bẫy & follow-up
**"Ba instance đọc một subscription thì mỗi instance nhận một bản à?"**

Không: trong một subscription vẫn là competing consumers, mỗi message một instance. Muốn mỗi service một bản thì mỗi service một subscription.

**"Có giữ thứ tự không?"**

Không khi nhiều consumer chạy song song. Cần thứ tự theo đơn thì dùng session (`SessionId = OrderId`, phải bật `RequiresSession`). Xem [queue và topic](#queue-vs-topic).
:::

::: details Câu hỏi thường gặp
- What is the difference between a queue and a topic?
- Queue và topic khác nhau thế nào, khi nào dùng cái nào?
- Queue vs topic in Azure Service Bus?
- Ba instance đọc một subscription thì mỗi instance nhận một bản không?
:::

### At-least-once nghĩa là gì với code của bạn? <Badge type="warning" text="câu senior" /> {#at-least-once-meaning}

::: tip Trả lời nhanh
Message chỉ bị xoá sau khi consumer `Complete`, nên consumer có thể làm xong rồi chết trước `Complete`; message được giao lại và việc chạy hai lần. Không mất, nhưng có thể trùng. Hệ quả cho code: mọi consumer phải idempotent. Exactly-once delivery qua mạng không có; thứ làm được là at-least-once + idempotent. Duplicate detection của Service Bus chỉ chặn gửi trùng, không chặn giao lại. Xem [at-least-once](#at-least-once), [PeekLock](#peek-lock).
:::

::: details Câu trả lời mẫu (English)
It means the broker won't lose a message, but it may deliver it more than once. With Service Bus in peek-lock mode, which is the SDK default, a message is only deleted when the consumer completes it. If the consumer finishes the work and crashes before completing, the lock expires after the lock duration, one minute by default, and the message is delivered again. So for my code it means every handler must be idempotent: processing the same message twice must have the same effect as processing it once. Exactly-once delivery over a network isn't really achievable; what you get is effectively-once processing by combining at-least-once delivery with an idempotent consumer. Coming from MSMQ with plain receives, it's the opposite trade-off: there a crash lost the message, here a crash may duplicate it, which is much easier to handle.
:::

::: warning Bẫy & follow-up
**"Bật duplicate detection là xong?"**

Không: nó lọc theo `MessageId` lúc **gửi**, trong một khoảng thời gian. Message bị giao lại vì consumer crash là cùng một message, nó không chặn. Xem [at-least-once](#at-least-once).

**"Report dựng từ event đếm 123 đơn, Order DB có 120. Vì sao?"**

Số **cao hơn** nguồn nên là **trùng**, không phải timeout hay lỗi (lỗi chỉ làm số thấp đi): consumer đã cộng counter rồi chết trước `Complete`, message giao lại, cộng lần hai. Chữa bằng `ProcessedMessages` chung transaction với update counter. Xem [at-least-once](#at-least-once), [Cách 1](#processed-messages).

**"Sao không dùng ReceiveAndDelete cho khỏi trùng?"**

Thì quay lại at-most-once: crash là mất, đúng như MSMQ receive thường. Xem [vấn đề](#problem).
:::

::: details Câu hỏi thường gặp
- What does at-least-once mean for your code?
- At-least-once ảnh hưởng gì tới code consumer?
- Does duplicate detection solve redelivery?
- Bật duplicate detection là hết trùng chưa?
:::

### Làm sao để consumer idempotent? <Badge type="warning" text="câu senior" /> {#make-consumer-idempotent}

::: tip Trả lời nhanh
Ba cách. (1) Bảng `ProcessedMessages` có khoá chính `MessageId`, INSERT **cùng transaction** với thay đổi nghiệp vụ; trùng khoá thì bỏ qua. Lưu id trước thì crash làm mất việc, lưu sau thì crash làm trùng, cùng transaction thì đủ cả hai hoặc không gì. (2) Idempotent tự nhiên: UNIQUE `OrderId` trên `Reservation`, update có điều kiện theo trạng thái. (3) Gọi API ngoài không vào được transaction: gửi idempotency key nếu API hỗ trợ. Xem [idempotent consumer](#idempotent-consumer).
:::

::: details Câu trả lời mẫu (English)
The main technique is a processed-messages table whose primary key is the message id. In the handler I insert the message id and make the business change, for example creating the stock reservation, in the same database transaction, which in EF Core is a single SaveChanges. If the insert hits a duplicate key, the message was already processed and I just complete it. The ordering matters: if I saved the id first and crashed before the work, the redelivery would skip it and the work would be lost; if I did the work first and crashed before saving the id, it would run twice. Same transaction means both or neither. Sometimes the business data is enough, like a unique constraint on order id for reservations, or a conditional update on status. When the handler calls an external API like a payment gateway, which can't join my transaction, I pass an idempotency key derived from the order, if the API supports one. The message id itself must be stable, set by the sender, for example the outbox row id.
:::

::: warning Bẫy & follow-up
**"Kiểm tra bảng xem id có chưa rồi mới xử lý, được không?"**

Không đủ: hai instance có thể cùng đọc thấy "chưa có". Phải để khoá chính/UNIQUE quyết. Xem [UNIQUE](/aspnet-core/rest-api#unique-constraint).

**"Handler gửi email thì bỏ email vào transaction thế nào?"**

Không được. Ghi "đã gửi" ngay sau khi gửi và chấp nhận trùng hiếm hoi, hoặc dùng key nếu nhà cung cấp có. Xem [Cách 3](#external-idempotency).
:::

::: details Câu hỏi thường gặp
- How do you make a message consumer idempotent?
- Làm sao để consumer idempotent?
- How do you handle duplicate messages?
- Xử lý message trùng thế nào?
:::

### Outbox pattern là gì, giải quyết vấn đề gì? <Badge type="warning" text="hay bị hỏi" /> {#outbox-why}

::: tip Trả lời nhanh
Vấn đề là dual write: lưu đơn vào DB và publish event là hai hệ thống không chung transaction. Commit rồi crash trước publish thì mất event (im lặng); publish rồi DB lỗi thì có event về đơn không tồn tại. Outbox: ghi event thành một dòng trong bảng `OutboxMessages` cùng transaction với đơn; một `BackgroundService` đọc dòng chưa gửi, publish, ghi `SentAt`. Crash sau publish trước `SentAt` thì publish lại, nên outbox luôn đi cặp với idempotent consumer. Xem [dual write](#dual-write), [outbox](#outbox-table).
:::

::: details Câu trả lời mẫu (English)
It solves the dual-write problem. When the order service saves an order and publishes an OrderPlaced event, those are two systems without a shared transaction. If I commit and then crash before publishing, the order exists but inventory and shipping never hear about it, and nobody notices. If I publish first and the database save fails, other services act on an order that doesn't exist. With an outbox, I write the event as a row in an outbox table in the same transaction as the order, so either both exist or neither does. A background service polls unsent rows, publishes them and marks them sent. It can crash after publishing but before marking, so the event may be published twice. That's why the outbox always goes together with idempotent consumers, and I use the outbox row id as the message id so duplicates are easy to detect. The trade-off is a few seconds of latency, so the system is eventually consistent.
:::

::: warning Bẫy & follow-up
**"Sao không bọc DB và publish trong một TransactionScope?"**

Service Bus không tham gia distributed transaction với SQL Server như vậy; và kể cả hệ thống có hỗ trợ thì distributed transaction chậm và kéo hai hệ thống dính chặt vào nhau. Outbox chỉ cần transaction của một DB.

**"Chạy 2 instance publisher thì sao?"**

Cùng đọc "dòng chưa gửi" và publish trùng. Chạy một instance hoặc khoá dòng; consumer idempotent vẫn là lưới cuối. Xem [trade-off](#trade-offs).
:::

::: details Câu hỏi thường gặp
- What is the outbox pattern and what problem does it solve?
- Outbox pattern giải quyết vấn đề gì?
- Why not wrap the DB and the publish in a TransactionScope?
- Sao không bọc DB và publish trong một TransactionScope?
:::

### Saga: choreography hay orchestration, compensation là gì? <Badge type="warning" text="câu senior" /> {#saga-orchestration-choreography}

::: tip Trả lời nhanh
Saga là quy trình nhiều bước qua nhiều hệ thống không chung transaction: mỗi bước commit local, bước sau hỏng hẳn thì chạy compensation, là **hành động nghiệp vụ mới** (hoàn tiền, nhả hàng, đơn `Cancelled` giữ làm lịch sử, email báo huỷ), không phải xoá. Có khi đi tiếp (hãng khác) hoặc đẩy cho người; chọn gì là quyết định nghiệp vụ. Thứ tự: bước có thể hỏng (giành hàng/slot mới) trước bước khó hoàn tác (nhả, huỷ cái cũ). Choreography: service nghe event và tự làm, không coordinator, nhưng luồng rải rác, khó biết đơn đang kẹt ở đâu. Orchestration: process manager giữ trạng thái và gửi lệnh, một chỗ xem trạng thái, phải giữ gầy. Nhiều bước nhiều ngoại lệ: orchestration; fan-out đơn giản: choreography. Xem [saga](#saga), [compensation](#compensation), [choreography và orchestration](#choreography-vs-orchestration).
:::

::: details Câu trả lời mẫu (English)
I haven't run sagas in production; here is how I understand them. A saga is a multi-step process across systems that don't share a transaction, for example reserve stock, charge the payment gateway, book a shipping provider, notify the customer. Each step commits locally, so if booking shipping fails permanently I can't roll back the charge. Instead I run compensations, which are new business actions: refund the payment, release the stock, mark the order cancelled and keep it as history, and send a cancellation email. Compensations must be retryable and idempotent too. Sometimes forward recovery is better, like trying another carrier, and that choice is a business decision. For coordination, choreography means each service reacts to events and emits the next one: simple for two or three steps, but the flow is scattered and it's hard to answer where order 123 is stuck. Orchestration means a process manager keeps the state per order and sends commands: one place to see status and handle timeouts, as long as it stays a thin coordinator. I'd pick orchestration for an order flow with many failure cases and choreography for simple fan-out notifications. And this isn't specific to microservices: a monolith calling an external payment API has the same problem.
:::

::: warning Bẫy & follow-up
**"Compensation là rollback phải không?"**

Không: rollback làm như chưa xảy ra; compensation thừa nhận nó đã xảy ra và làm thêm việc ngược chiều. Khách thấy cả dòng trừ tiền lẫn dòng hoàn tiền. Xem [compensation](#compensation).

**"Monolith thì không cần saga?"**

Vẫn cần khi gọi hệ thống ngoài (cổng thanh toán, hãng vận chuyển): không có transaction chung là đủ lý do. Xem [saga](#saga).

**"Khách đổi size: huỷ món cũ rồi đặt lại qua flow đặt hàng, được không?"**

Không: huỷ trước thì món cũ về kho, đặt mới hỏng là khách mất cả hai. Giữ cái mới trước, xác nhận rồi mới nhả cái cũ; và nhiều thay đổi chỉ cần sửa một bước, không cần huỷ. Xem [thứ tự bước](#step-order).

**"Compensation lỗi thì sao?"**

Retry với idempotency key; vẫn hỏng thì vào DLQ hoặc hàng chờ cho người xử lý.
:::

::: details Câu hỏi thường gặp
- Saga: choreography or orchestration?
- Saga nên dùng choreography hay orchestration?
- What is compensation in a saga?
- Compensation có phải rollback không?
:::

### Một message cứ lỗi mãi thì chuyện gì xảy ra? Bạn xử lý thế nào? {#poison-message}

::: tip Trả lời nhanh
Mỗi lần lỗi (exception thì Abandon, crash thì lock hết hạn) message quay lại queue và `DeliveryCount` tăng; quá MaxDeliveryCount (mặc định 10) thì broker chuyển nó sang dead-letter queue. DLQ không tự xử lý lại, không tự hết hạn: alert theo số message trong DLQ, xem lý do, sửa dữ liệu hoặc code, rồi gửi lại vào queue chính (Service Bus Explorer hoặc tool nội bộ). Lỗi chắc chắn không retry được thì `DeadLetterMessageAsync` luôn. Xem [dead-letter](#dead-letter).
:::

::: details Câu trả lời mẫu (English)
That's a poison message. In Service Bus each failed attempt, either an exception that abandons it or a crash that lets the lock expire, puts it back in the queue and increments the delivery count. After the max delivery count, ten by default, the broker moves it to the dead-letter queue, a sub-queue every queue has. Messages there aren't retried and don't expire, so I'd alert on the dead-letter count, inspect the message and the dead-letter reason, fix the data or the bug, and resubmit it to the main queue, either with Service Bus Explorer in the portal or a small internal tool. If the handler knows retrying is pointless, like a validation error, it dead-letters the message immediately with a reason instead of burning ten attempts. In my MSMQ worker today we catch the exception and email the error, and someone redoes the work by hand; a dead-letter queue keeps the actual message so it can be replayed.
:::

::: warning Bẫy & follow-up
**"Hệ thống phía sau sập 30 giây thì 10 lượt có đủ không?"**

Có thể không: giao lại là ngay lập tức, không có backoff, nên 10 lượt hết trong vài giây và message lành vào DLQ. Retry có backoff trong handler hoặc tăng MaxDeliveryCount. Xem [trade-off](#trade-offs).

**"Replay từ DLQ có an toàn không?"**

Chỉ khi consumer idempotent: message có thể đã làm được một phần trước khi lỗi. Xem [idempotent consumer](#idempotent-consumer).
:::

::: details Câu hỏi thường gặp
- What happens to a message that keeps failing?
- Một message cứ lỗi mãi thì chuyện gì xảy ra?
- How do you handle poison messages?
- Replay từ dead-letter queue có an toàn không?
:::

## Tự kiểm tra: messaging, at-least-once, outbox, saga {#self-check}

**Chín câu "vì sao / nếu... thì sao" kiểm tra lại PeekLock, idempotent consumer, outbox và saga.**

1. Vì sao cùng một luật "chỉ xoá khi Complete" vừa làm hết mất việc vừa sinh ra trùng việc?

   ::: details Đáp án
   Không xoá khi đang xử lý nên lỗi hay crash chỉ làm message quay lại: không mất. Nhưng xoá *sau* khi xong nên có khoảnh khắc "xong rồi mà chưa Complete"; crash đúng lúc đó thì message quay lại và chạy lần hai.
   :::

2. Handler throw exception. Message quay lại sau 1 phút hay ngay lập tức?

   ::: details Đáp án
   Với `ServiceBusProcessor`, ngay lập tức: processor tự Abandon khi handler throw. Chờ hết lock (1 phút mặc định) chỉ xảy ra khi consumer chết hoặc mất kết nối, không kịp Abandon.
   :::

3. Nếu lưu MessageId vào bảng ProcessedMessages rồi commit, sau đó mới giữ hàng, thì crash ở giữa gây ra gì?

   ::: details Đáp án
   Lần giao lại thấy id đã có nên bỏ qua: hàng không bao giờ được giữ, và không ai biết. Phải INSERT id và giữ hàng trong cùng một transaction.
   :::

4. Bên gửi tạo MessageId mới mỗi lần gửi lại cùng một event. Idempotent consumer còn chặn được trùng không?

   ::: details Đáp án
   Không chặn được theo MessageId, vì consumer thấy mỗi bản là một message khác. Chỉ còn idempotency tự nhiên (UNIQUE `OrderId` trên `Reservation`) cứu được. Vì thế MessageId phải ổn định, vd id dòng outbox.
   :::

5. Không có outbox, Order commit đơn rồi crash trước khi publish. Ai phát hiện ra?

   ::: details Đáp án
   Thường không ai: khách thấy đặt hàng thành công, nhưng Inventory, Shipping, Notification không bao giờ nhận event. Lỗi im lặng, tới khi khách hỏi vì sao chưa giao.
   :::

6. Hãng vận chuyển từ chối đơn đã trừ tiền. Vì sao không thể "rollback" mà phải hoàn tiền, và vì sao đơn không bị xoá?

   ::: details Đáp án
   Trừ tiền đã commit ở hệ thống của cổng thanh toán, ngoài transaction của bạn; khách và kế toán có thể đã thấy nó. Chỉ làm được hành động ngược chiều: một giao dịch hoàn tiền mới. Đơn giữ lại với trạng thái `Cancelled` để còn lịch sử cho hỗ trợ khách hàng và đối soát.
   :::

7. Report dựng từ event cao hơn Order DB 3 đơn. Đồng nghiệp bảo "do timeout". Bạn phản biện thế nào?

   ::: details Đáp án
   Timeout hay lỗi làm event không tới, tức số **thấp hơn**. Cao hơn chỉ có thể do cùng một event được xử lý nhiều lần: at-least-once giao lại sau khi consumer đã cộng counter mà chưa `Complete`. Consumer report chưa idempotent.
   :::

8. Đơn đã trừ tiền, khách đổi sang ngày giao khác (slot có hạn). Vì sao "huỷ đơn rồi đặt lại" nguy hiểm?

   ::: details Đáp án
   Huỷ là bước khó hoàn tác (hoàn tiền, nhả slot cũ cho người khác), đặt lại là bước có thể hỏng (slot mới hết). Hỏng ở bước sau thì khách mất cả đơn lẫn slot cũ. Đúng: giữ slot mới trước, rồi nhả slot cũ; tiền không cần đụng tới vì chỉ là sửa đơn.
   :::

9. Sếp hỏi "đơn 123 đang kẹt ở bước nào?". Với choreography và orchestration, bạn trả lời thế nào?

   ::: details Đáp án
   Orchestration: query bảng trạng thái của `OrderSaga`. Choreography: không có chỗ nào giữ câu trả lời, phải ghép log/trace của từng service (cần <T>distributed tracing</T> mới làm nổi).
   :::
