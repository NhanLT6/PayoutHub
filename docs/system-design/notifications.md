---
title: "Gửi thông báo cho triệu user: fan-out, rate limit, dedupe"
---

# Gửi thông báo cho triệu user: fan-out, rate limit, dedupe

Gửi một email thì dễ; gửi một triệu email, push và SMS mà không ai nhận hai lần, không ai nhận khi đã tắt, và provider không chặn mình, thì là một bài system design riêng. Trang này đi theo một ví dụ: mạng affiliate của PayoutHub lớn lên 1 triệu affiliate, và finance muốn báo "kỳ payout tháng 12 đã chạy" qua kênh mỗi người chọn. Ta bắt đầu từ một vòng `foreach` trong request, rồi lần lượt thêm **fan-out qua queue**, **preference và opt-out**, **mỗi kênh một worker**, **rate limit**, **dedupe**, **retry và DLQ**, **template**.

Liên quan: [Messaging](/architecture/messaging) (queue, at-least-once, outbox), [Notification tương tác Slack và Teams](/integrations/interactive-notifications) (một tin, có nút bấm), [Việc dài qua HTTP](/system-design/async-jobs).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="ntInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker><marker id="ntBad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headBad" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: một chiến dịch toả thành triệu message {#topic-map}

**Một chiến dịch đi qua bốn chặng có thứ tự: fan-out thành một message cho mỗi người, lọc theo preference, chia vào queue của từng kênh, rồi worker của kênh gửi với tốc độ provider cho phép.** Bốn bẫy đỏ là bốn triệu chứng hay gặp: gửi cho người đã opt-out, user nhận cùng email 3 lần, provider trả 429, và một message hỏng bị thử mãi.

<div class="fig">
<svg viewBox="0 0 720 320" role="img" aria-label="Chiến dịch tháng 12 đi vào fan-out job sinh một message mỗi người, qua cổng preference lọc người đã tắt, chia vào ba queue email, push, SMS, mỗi queue có worker gửi sang provider với rate limit. Template v3 gắn vào fan-out. Message lỗi mãi đi vào DLQ. Bẫy đỏ: gửi cho người đã opt-out, nhận 3 lần, 429, thử mãi.">
<a :href="$withBase('/system-design/notifications#problem')" style="text-decoration:none"><rect class="box" x="20" y="117" width="120" height="56" rx="8"/><text x="80" y="141" font-size="12" text-anchor="middle">Chiến dịch</text><text x="80" y="158" font-size="10.5" text-anchor="middle" class="muted">tháng 12</text></a>
<line class="ln" x1="140" y1="145" x2="167" y2="145" marker-end="url(#ntInk)"/>
<a :href="$withBase('/system-design/notifications#fan-out')" style="text-decoration:none"><rect class="box" x="170" y="117" width="110" height="56" rx="8"/><circle class="boxAcc" cx="184" cy="117" r="11"/><text x="184" y="121.5" font-size="12" font-weight="700" text-anchor="middle" class="accT">1</text><rect class="boxAcc" x="190" y="132" width="12" height="9" rx="2"/><rect class="boxAcc" x="206" y="132" width="12" height="9" rx="2"/><rect class="boxAcc" x="222" y="132" width="12" height="9" rx="2"/><rect class="boxAcc" x="238" y="132" width="12" height="9" rx="2"/><text x="258" y="141" font-size="10" class="muted">…</text><text x="225" y="162" font-size="10.5" text-anchor="middle">1 triệu message</text></a>
<a :href="$withBase('/system-design/notifications#templates')" style="text-decoration:none"><line class="lnMuted dash" x1="225" y1="173" x2="225" y2="250"/><rect class="box dash" x="170" y="250" width="110" height="40" rx="6"/><text x="225" y="274" font-size="11" text-anchor="middle" class="mono">Template v3</text></a>
<line class="ln" x1="280" y1="145" x2="307" y2="145" marker-end="url(#ntInk)"/>
<a :href="$withBase('/system-design/notifications#preferences')" style="text-decoration:none"><rect class="box" x="310" y="117" width="90" height="56" rx="8"/><circle class="boxAcc" cx="324" cy="117" r="11"/><text x="324" y="121.5" font-size="12" font-weight="700" text-anchor="middle" class="accT">2</text><path class="lnOk" d="M335 135 h40 l-14 14 v12 h-12 v-12 z" fill="none"/><text x="355" y="187" font-size="10.5" text-anchor="middle" class="muted">preference</text><circle class="dotBad" cx="296" cy="226" r="4"/><text x="304" y="230" font-size="11" class="badT">gửi cho người đã tắt</text></a>
<a :href="$withBase('/system-design/notifications#per-channel')" style="text-decoration:none"><line class="ln" x1="400" y1="132" x2="437" y2="54" marker-end="url(#ntInk)"/><line class="ln" x1="400" y1="145" x2="437" y2="145" marker-end="url(#ntInk)"/><line class="ln" x1="400" y1="158" x2="437" y2="238" marker-end="url(#ntInk)"/><g font-size="11.5" text-anchor="middle"><rect class="box" x="440" y="30" width="110" height="44" rx="6"/><text x="495" y="57">Queue email</text><rect class="box" x="440" y="123" width="110" height="44" rx="6"/><text x="495" y="150">Queue push</text><rect class="box" x="440" y="216" width="110" height="44" rx="6"/><text x="495" y="243">Queue SMS</text></g><circle class="boxAcc" cx="452" cy="30" r="11"/><text x="452" y="34.5" font-size="12" font-weight="700" text-anchor="middle" class="accT">3</text></a>
<a :href="$withBase('/system-design/notifications#dedupe')" style="text-decoration:none"><circle class="dotBad" cx="446" cy="92" r="4"/><text x="454" y="96" font-size="11" class="badT">nhận 3 lần</text></a>
<a :href="$withBase('/system-design/notifications#rate-limit')" style="text-decoration:none"><g font-size="11.5" text-anchor="middle"><rect class="box" x="600" y="30" width="100" height="44" rx="6"/><text x="650" y="57">Email provider</text><rect class="box" x="600" y="123" width="100" height="44" rx="6"/><text x="650" y="150">Push (FCM)</text><rect class="box" x="600" y="216" width="100" height="44" rx="6"/><text x="650" y="243">SMS provider</text></g><line class="ln" x1="550" y1="52" x2="597" y2="52" marker-end="url(#ntInk)"/><line class="ln" x1="550" y1="145" x2="597" y2="145" marker-end="url(#ntInk)"/><line class="ln" x1="550" y1="238" x2="597" y2="238" marker-end="url(#ntInk)"/><circle class="boxAcc" cx="573" cy="30" r="11"/><text x="573" y="34.5" font-size="12" font-weight="700" text-anchor="middle" class="accT">4</text><circle class="dotBad" cx="604" cy="92" r="4"/><text x="612" y="96" font-size="11" class="badT">429</text><text x="573" y="112" font-size="10" text-anchor="middle" class="muted">token bucket</text></a>
<a :href="$withBase('/system-design/notifications#retry-dlq')" style="text-decoration:none"><path class="lnBad" d="M495 260 V295 H597" fill="none" marker-end="url(#ntBad)"/><rect class="boxBad" x="600" y="280" width="100" height="30" rx="6"/><text x="650" y="300" font-size="11.5" text-anchor="middle" class="badT">DLQ</text><circle class="dotBad" cx="504" cy="282" r="4"/><text x="512" y="286" font-size="11" class="badT">thử mãi</text></a>
</svg>
<p class="fig-caption">Đánh số theo thứ tự một message đi qua. Tự hỏi: nếu fan-out job chết ở message thứ 600.000 rồi chạy lại từ đầu, 600.000 người đầu sẽ nhận mấy email, và chặng nào chặn được?</p>
</div>

## 1. Vấn đề: vòng foreach gửi email trong request {#problem}

**Gửi một triệu thông báo trong một request thì request chết giữa chừng, và người bấm lại sẽ gửi lại cho những người đã nhận.**

Phiên bản đầu: admin bấm "Gửi", controller chạy `foreach (var a in affiliates) await email.SendAsync(...)`. Giả định mỗi lần gửi mất 100 ms, một triệu lần là 100.000 giây, khoảng 28 giờ (giả định, chưa đo). Ba triệu chứng xuất hiện ngay:

- Request timeout sau vài phút, admin thấy lỗi và bấm lại: **user nhận cùng một email 3 lần**.
- Khoảng vài trăm lần gửi đầu chạy nhanh, rồi **provider trả 429 khi gửi chiến dịch**, vòng lặp ném exception và dừng.
- Người đã bấm "huỷ đăng ký" hôm qua vẫn nhận, vì danh sách lấy từ bảng `Affiliates`, không từ preference.

::: details Câu hỏi thường gặp
- Why can't I send a million emails in one HTTP request?
- Gửi email cho cả triệu user trong một request thì sai ở đâu?
- Users received the same email three times. What went wrong?
- Vì sao user nhận cùng email 3 lần?
:::

## 2. Fan-out qua queue: một chiến dịch thành một message cho mỗi người {#fan-out}

**Request chỉ ghi chiến dịch và trả 202; một job nền chia chiến dịch thành một message nhỏ cho mỗi người và kênh, nên mỗi message hỏng hay thành công độc lập với các message khác.** Đây là kiểu "một sự kiện toả thành nhiều bản" (fan-out).

- **API**: `POST /api/campaigns` kèm `Idempotency-Key`, ghi dòng `Campaigns` rồi trả `202` và link trạng thái. Bấm lại nhận đúng chiến dịch cũ ([HTTP 202](/system-design/async-jobs#contract), [Idempotency-Key](/aspnet-core/rest-api#idempotency-key)).
- **Fan-out job** đọc người nhận theo trang bằng keyset ([Keyset pagination](/data/pagination)), mỗi trang 1.000 người, đẩy một lô message vào queue rồi ghi lại vị trí trang cuối. Job chết thì chạy tiếp từ trang đó, không từ đầu.
- **Queue hay topic**: một message cần đúng một worker xử lý thì dùng queue; một sự kiện ("payout đã trả") cần nhiều bên nghe thì dùng topic ([Queue và topic](/architecture/messaging#queue-vs-topic)).

::: details Câu hỏi thường gặp
- What is fan-out in a notification system?
- Fan-out là gì trong hệ thống gửi thông báo?
- How do you split a campaign into per-user messages?
- Fan-out job chết giữa chừng thì chạy lại thế nào?
- Khi nào dùng queue, khi nào dùng topic cho thông báo?
:::

## 3. Preference và opt-out: lọc trước khi xếp hàng, kiểm lại trước khi gửi {#preferences}

**Mỗi người có quyền chọn kênh và loại thông báo mình nhận, nên lọc theo preference phải nằm trước queue, và kiểm lại ngay trước khi gửi vì người dùng có thể tắt trong lúc chiến dịch đang chạy.**

```sql
NotificationPreferences (UserId, Category, Channel, Enabled, UpdatedAt)
    PRIMARY KEY (UserId, Category, Channel)
    -- Category: 'transactional' (payout đã trả) hoặc 'marketing' (chương trình mới)
```

- **Transactional và marketing khác luật.** Email "payout 42 đã trả" là giao dịch; email "chương trình thưởng tháng 1" là marketing. Gmail yêu cầu người gửi số lượng lớn đặt nút huỷ một chạm theo RFC 8058 cho email marketing, xử lý huỷ trong 48 giờ, và giữ tỷ lệ bị báo spam dưới 0,3%.
- **Huỷ là ghi preference, không xoá user**: link huỷ trong email gọi một endpoint ghi `Enabled = 0` cho đúng `Category` và kênh đó.
- **Danh sách chặn (suppression list)** của provider: địa chỉ bounce hoặc bị báo spam phải được đồng bộ về để không gửi tiếp (nhận định: mỗi provider một cách lấy danh sách).

::: details Câu hỏi thường gặp
- How do you handle user notification preferences and unsubscribe?
- Lưu preference và opt-out của user thế nào?
- What does Gmail require for one-click unsubscribe?
- Email giao dịch và email marketing khác nhau ở luật nào?
- User tắt thông báo giữa lúc chiến dịch đang chạy thì sao?
:::

## 4. Mỗi kênh một queue, một worker {#per-channel}

**Email, push và SMS có giới hạn tốc độ, độ trễ và kiểu lỗi khác nhau, nên mỗi kênh một queue và một nhóm worker riêng để kênh chậm không giữ chân kênh nhanh.**

- **Vì SMS đắt và chậm**, nếu chung một queue thì một triệu push phải chờ sau hàng SMS. Tách queue là một dạng [bulkhead](/architecture/resilience#bulkhead): mỗi kênh có tài nguyên riêng.
- **Vì mỗi queue chỉ một loại việc**, scale từng kênh riêng: thêm worker email khi queue email dài, không đụng push. Nhiều worker cùng đọc một queue là competing consumers.
- **Vì lỗi mỗi kênh mỗi kiểu** (email bounce, push token hết hạn, SMS sai số), mỗi worker tự phân loại lỗi của provider mình ([mục 7](#retry-dlq)).

::: details Câu hỏi thường gặp
- Why use a separate queue per notification channel?
- Vì sao mỗi kênh email, push, SMS cần queue riêng?
- How do you scale email sending independently of push?
:::

## 5. Provider trả 429 khi gửi chiến dịch: rate limit phía mình {#rate-limit}

**Provider đặt trần số request mỗi khoảng thời gian, nên worker phải tự gửi dưới trần đó; chờ 429 rồi mới retry thì tốn gấp nhiều lần lượt gọi và chậm hơn.** Azure Architecture Center gọi đây là Rate Limiting pattern: đưa việc vào queue bền, rồi rút ra với tốc độ có kiểm soát.

- **Trần mỗi provider mỗi khác, phải đọc tài liệu.** FCM mặc định 600.000 message mỗi phút cho mỗi project, vượt thì trả `429 RESOURCE_EXHAUSTED`. SendGrid trả `429` kèm `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`.
- **Gặp 429 vẫn phải xử lý**: đọc `Retry-After` hoặc header reset, chờ đúng chừng đó, retry có giới hạn ([Bạn gặp 429](/integrations/interactive-notifications#handle-429)).
- **Limiter trong process chỉ biết process đó.** Ba instance worker, mỗi cái cho 100 request/s, là 300 request/s tới provider. Chia trần cho số instance, hoặc dùng limiter chung qua Redis (nhận định: chia trần đơn giản hơn khi số instance cố định).

`TokenBucketRateLimiter` có trong `System.Threading.RateLimiting` (từ .NET 7). Worker email xin một "vé" trước mỗi lần gửi:

```csharp
using System.Threading.RateLimiting;

namespace PayoutHub.Infrastructure.Notifications;

public sealed class RateLimitedEmailSender : IAsyncDisposable
{
    private readonly IEmailProvider _provider;
    private readonly TokenBucketRateLimiter _limiter = new(new TokenBucketRateLimiterOptions
    {
        TokenLimit = 100,                          // tối đa 100 lần gửi dồn một lúc
        TokensPerPeriod = 100,                     // nạp 100 vé mỗi giây (giả định trần provider / số instance)
        ReplenishmentPeriod = TimeSpan.FromSeconds(1),
        QueueLimit = 1_000,
        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
        AutoReplenishment = true,
    });

    public RateLimitedEmailSender(IEmailProvider provider) => _provider = provider;

    public async Task SendAsync(EmailMessage message, CancellationToken ct)
    {
        using var lease = await _limiter.AcquireAsync(1, ct);
        if (!lease.IsAcquired)
            throw new InvalidOperationException("Rate limiter queue is full");

        await _provider.SendAsync(message, ct);
    }

    public ValueTask DisposeAsync() => _limiter.DisposeAsync();
}

// Program.cs
// builder.Services.AddSingleton<RateLimitedEmailSender>();
```

::: details Câu hỏi thường gặp
- The email provider returns 429 during a campaign. What do you do?
- Provider trả 429 khi gửi chiến dịch thì xử lý sao?
- How do you rate limit outgoing requests in .NET?
- Nhiều instance worker thì rate limit chung thế nào?
:::

## 6. User nhận cùng một email 3 lần: dedupe theo notification ID {#dedupe}

**Queue giao message ít nhất một lần và job có thể chạy lại, nên mỗi thông báo cần một ID cố định sinh từ nghiệp vụ, và worker ghi nhận ID đó vào DB trước khi gửi để lần sau thấy là bỏ qua.**

Bốn đường dẫn tới gửi trùng, mỗi đường một chốt:

- **Admin bấm lại**: idempotency key trên `POST /campaigns` ([mục 2](#fan-out)).
- **Fan-out job chạy lại** đẩy lại cùng người: ID message là `campaignId:userId:channel`, không phải GUID mới, nên bản đẩy lại có cùng ID.
- **Worker chết sau khi gửi, trước khi Complete**, message được giao lại ([At-least-once](/architecture/messaging#at-least-once)). Worker `INSERT Deliveries (NotificationId, Status)` với `UNIQUE (NotificationId)` trước khi gọi provider; trùng khoá thì bỏ qua ([Idempotent consumer](/architecture/messaging#idempotent-consumer)).
- **Cửa sổ còn lại**: worker gửi xong rồi chết trước khi đánh `Sent`, lần sau thấy `Sending` chưa xong. Gửi lại thì có thể trùng một lần; không gửi thì có thể mất. Với thông báo, trùng một lần thường chấp nhận được hơn mất (nhận định); provider nào nhận khoá khử trùng thì gửi kèm.

::: details Câu hỏi thường gặp
- How do you avoid sending the same notification twice?
- Làm sao để user không nhận cùng một email 3 lần?
- What should the notification ID be made of?
- Vì sao không dùng Guid.NewGuid() làm ID thông báo?
- Exactly-once delivery có làm được không?
:::

## 7. Retry, backoff và DLQ: phân loại lỗi trước khi thử lại {#retry-dlq}

**Chỉ lỗi tạm thời mới đáng thử lại, nên worker phân loại lỗi của provider trước: lỗi tạm thì retry có backoff, lỗi vĩnh viễn thì đánh dấu và dừng, message thử quá số lần thì vào DLQ.**

- **Tạm thời**: `429`, `5xx`, timeout. Retry với <T>backoff</T> có jitter (độ trễ ngẫu nhiên để các worker không thử lại cùng lúc), tối đa vài lần.
- **Vĩnh viễn**: email không tồn tại, push token đã huỷ, số điện thoại sai. Không retry; đánh dấu kênh đó của user là hỏng để chiến dịch sau không gửi nữa.
- **Thử quá `MaxDeliveryCount`**: message vào <T>DLQ</T> để người xem, không chặn hàng đợi phía sau ([Dead-letter queue](/architecture/messaging#dead-letter)).

::: details Câu hỏi thường gặp
- Which notification errors should be retried?
- Lỗi nào khi gửi thông báo thì nên retry?
- What is a dead-letter queue used for in a notification system?
- Push token hết hạn thì xử lý thế nào?
:::

## 8. Template: nội dung có phiên bản, render ở worker {#templates}

**Chiến dịch tham chiếu một phiên bản template cố định, nên message retry ba giờ sau vẫn render ra đúng nội dung như lúc bấm Gửi, dù ai đó đã sửa template.**

- Lưu `Templates (Id, Version, Channel, Locale, Subject, Body)`; message chỉ mang `TemplateId`, `Version` và dữ liệu riêng của người nhận, không mang HTML đã render, để message nhỏ.
- Render ở worker theo locale của người nhận (tiếng Việt, tiếng Anh); dữ liệu người dùng phải được escape vì tên affiliate có thể chứa HTML.
- Bắt buộc gửi thử cho một nhóm nội bộ trước khi fan-out (nhận định): sửa lỗi chính tả sau khi đã gửi một triệu bản thì không còn cách nào.

::: details Câu hỏi thường gặp
- How do you manage notification templates?
- Quản lý template thông báo thế nào?
- Why version templates?
- Render template ở đâu: lúc fan-out hay lúc gửi?
:::

## 9. Trade-off khi dựng hệ thống thông báo {#trade-offs}

**Mỗi chặng trên bản đồ chữa một triệu chứng chỉ xuất hiện ở quy mô lớn, nên với vài nghìn người nhận thì phần lớn chặng là thừa.**

- **Vài nghìn người**: một `BackgroundService` đọc bảng, một limiter, một bảng `Deliveries` có `UNIQUE` là đủ; chưa cần broker hay queue theo kênh (nhận định).
- **Thêm queue theo kênh** khi một kênh chậm bắt đầu làm kênh khác chờ. Thêm limiter chung qua Redis khi số instance worker thay đổi theo tải.
- **Mua hay tự làm**: dịch vụ gửi thông báo có sẵn lo phần provider, nhưng preference, dedupe theo nghiệp vụ và luật opt-out vẫn là việc của mình.

::: details Câu hỏi thường gặp
- When is a full notification pipeline overkill?
- Khi nào không cần queue cho từng kênh?
- Should you build or buy a notification system?
:::

## Câu hỏi phỏng vấn về gửi thông báo {#interview}

### Thiết kế hệ thống gửi thông báo cho 1 triệu user qua email, push, SMS <Badge type="warning" text="bài system design" /> {#design-notifications}

::: tip Trả lời nhanh
API ghi chiến dịch, trả 202. Fan-out job chia thành một message mỗi người và kênh, lọc theo preference, đẩy vào queue riêng từng kênh. Worker mỗi kênh gửi dưới trần provider bằng token bucket, khử trùng bằng notification ID cố định, retry lỗi tạm, đưa message lỗi mãi vào DLQ. Xem [Fan-out](#fan-out), [Rate limit](#rate-limit), [Dedupe](#dedupe).
:::

::: details Câu trả lời mẫu (English)
- Accept the campaign with an idempotency key and return 202; never send inside the request.
- A fan-out job pages through recipients with keyset pagination, filters by preferences, and enqueues one message per user and channel.
- Separate queues and workers per channel act as bulkheads; each worker throttles below the provider's limit.
- Deterministic notification IDs plus a unique constraint dedupe at-least-once deliveries; transient errors retry with jitter, poison messages go to the DLQ.
:::

::: warning Bẫy & follow-up
- "Exactly-once": không có; nói rõ cửa sổ gửi xong rồi chết trước khi ghi `Sent`.
- Follow-up: "Provider trả 429 thì sao?" Đã gửi dưới trần mà vẫn 429 thì đọc `Retry-After`, giảm tốc độ, không retry dồn dập.
:::

::: details Câu hỏi thường gặp
- Design a notification system for a million users.
- Thiết kế hệ thống notification cho triệu user.
- How would you send a marketing campaign to all users?
:::

### User báo nhận cùng một email 3 lần. Bạn điều tra và sửa thế nào? {#duplicate-email}

::: tip Trả lời nhanh
Tìm xem ba bản có cùng notification ID không. Khác ID: chiến dịch hoặc fan-out bị chạy lại với ID mới, sửa bằng idempotency key và ID cố định. Cùng ID: queue giao lại mà worker không khử trùng, sửa bằng bảng `Deliveries` có `UNIQUE` ghi trước khi gửi. Xem [Dedupe](#dedupe).
:::

::: details Câu trả lời mẫu (English)
- First check whether the three copies share a notification ID; that tells me which layer duplicated.
- Different IDs: the campaign or fan-out ran twice, so I add an idempotency key and derive IDs from campaign, user and channel.
- Same ID: redelivery without dedupe, so the worker records the ID under a unique constraint before calling the provider.
:::

::: warning Bẫy & follow-up
- Sửa bằng "kiểm đã gửi chưa" bằng `SELECT` rồi mới gửi: hai worker cùng lúc vẫn lọt; phải là `UNIQUE`.
- Follow-up: "Còn trùng một lần thì sao?" Cửa sổ sau khi gửi, trước khi ghi `Sent` là đánh đổi có chủ ý.
:::

::: details Câu hỏi thường gặp
- Users get duplicate notifications. How do you debug it?
- User nhận email trùng thì điều tra từ đâu?
- How do you dedupe notifications?
:::

## Tự kiểm tra: gửi thông báo cho triệu user {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Ba instance worker email, mỗi instance cấu hình limiter 100 request/s, provider cho 150 request/s. Chuyện gì xảy ra?

   ::: details Đáp án
   Tổng là 300 request/s, gấp đôi trần, nên khoảng một nửa lượt gọi nhận 429. Limiter trong process không biết instance khác. Chia trần: mỗi instance 50 request/s, hoặc dùng limiter chung. Xem [Rate limit](#rate-limit).
   :::

2. Vì sao lọc preference ở fan-out rồi mà worker vẫn phải kiểm lại?

   ::: details Đáp án
   Fan-out một triệu người mất thời gian, và message có thể nằm trong queue hàng giờ. Người tắt thông báo sau lúc fan-out mà trước lúc gửi vẫn nhận nếu worker không kiểm lại. Xem [Preference](#preferences).
   :::

3. Push trả lỗi "token không còn đăng ký". Retry 5 lần có giúp không?

   ::: details Đáp án
   Không, đó là lỗi vĩnh viễn: thiết bị đã gỡ app hoặc token đã đổi. Retry chỉ tốn quota. Đánh dấu token hỏng và dừng. Xem [Retry và DLQ](#retry-dlq).
   :::

## Nguồn {#sources}

- Microsoft Learn, Azure Architecture Center: [Rate Limiting pattern](https://learn.microsoft.com/azure/architecture/patterns/rate-limiting-pattern), [Publisher-Subscriber pattern](https://learn.microsoft.com/azure/architecture/patterns/publisher-subscriber), [Competing Consumers pattern](https://learn.microsoft.com/azure/architecture/patterns/competing-consumers).
- Microsoft Learn: [TokenBucketRateLimiterOptions](https://learn.microsoft.com/dotnet/api/system.threading.ratelimiting.tokenbucketratelimiteroptions).
- Firebase: [FCM Throttling and Quotas](https://firebase.google.com/docs/cloud-messaging/throttling-and-quotas) (600.000 message mỗi phút mỗi project, 429 `RESOURCE_EXHAUSTED`).
- Twilio SendGrid: [Rate Limits](https://twilio.com/docs/sendgrid/api-reference/how-to-use-the-sendgrid-v3-api/rate-limits) (429 và các header `X-RateLimit-*`).
- Google: [Email sender guidelines FAQ](https://support.google.com/mail/answer/14229414) (huỷ một chạm RFC 8058 cho email marketing, xử lý trong 48 giờ, tỷ lệ spam dưới 0,3%).
- Chia trần cho số instance, chấp nhận trùng một lần thay vì mất, gửi thử nội bộ trước fan-out, và ngưỡng "vài nghìn người" là nhận định.
