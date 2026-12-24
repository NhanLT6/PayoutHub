---
title: "Channel: producer, consumer và backpressure"
---

# Channel: producer, consumer và backpressure

Ở PayoutHub M4, request approve không gọi FakeBank ngay. Nó chỉ đẩy `payoutId` vào một hàng đợi rồi trả `202`, còn một worker chạy nền lấy từng id ra và chuyển tiền. Hàng đợi nằm trong cùng process đó là `Channel<T>` (namespace `System.Threading.Channels`, có sẵn trong .NET từ .NET Core 3.0). Trang này đi theo một triệu chứng hay được kể trong họp: "RAM của API tăng dần mỗi lần Finance duyệt hàng loạt, restart thì hết". Từ đó suy ra: channel giải quyết gì, vì sao phải đặt trần (bounded), đầy thì làm gì (backpressure), ghép với `BackgroundService` thế nào, và khi nào phải chuyển sang queue thật như Azure Service Bus.

Đọc trước: [BackgroundService](/aspnet-core/questions#background-service) (vòng đời job nền), [async/await](/runtime/async#why-async). Liên quan: [Messaging](/architecture/messaging), [Việc dài qua HTTP](/system-design/async-jobs#queue).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="chInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker><marker id="chBad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headBad" d="M0 0L10 5L0 10z"/></marker><marker id="chAcc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: một payoutId đi qua channel {#topic-map}

**Request approve (producer) ghi `payoutId` vào channel, `PayoutWorker` (consumer) đọc ra và gọi FakeBank; cả ba nằm trong một process, nên process tắt là channel mất.** Bốn bẫy đỏ: channel không trần làm RAM tăng, các chế độ `Drop` âm thầm bỏ payout, producer bị treo khi channel đầy, và restart làm mất mọi item đang chờ.

<div class="fig">
<svg viewBox="0 0 720 250" role="img" aria-label="Một process PayoutHub.Api chứa API approve, channel 8 ô và PayoutWorker. API ghi vào channel, worker đọc ra rồi gọi FakeBank ở ngoài process. Khi channel đầy, mũi tên quay lại báo producer phải chờ. Bốn chế độ khi đầy: Wait, DropNewest, DropOldest, DropWrite. Bên dưới: deploy hoặc restart làm mất item trong channel; queue bền như Service Bus giữ được.">
<rect class="box" x="10" y="14" width="600" height="156" rx="10" fill="none" stroke-dasharray="6 4"/>
<text x="24" y="162" font-size="10.5" class="muted">một process PayoutHub.Api</text>
<a :href="$withBase('/runtime/channels#background-service')" style="text-decoration:none"><rect class="box" x="24" y="72" width="126" height="46" rx="8"/><text x="87" y="92" font-size="12" text-anchor="middle">POST approve</text><text x="87" y="108" font-size="10" text-anchor="middle" class="mono muted">producer</text></a>
<line class="ln" x1="150" y1="95" x2="186" y2="95" marker-end="url(#chInk)"/>
<a :href="$withBase('/runtime/channels#bounded')" style="text-decoration:none"><rect class="boxAcc" x="190" y="78" width="264" height="34" rx="6"/><g class="boxOk"><rect class="boxOk" x="198" y="84" width="24" height="22" rx="3"/><rect class="boxOk" x="230" y="84" width="24" height="22" rx="3"/><rect class="boxOk" x="262" y="84" width="24" height="22" rx="3"/><rect class="boxOk" x="294" y="84" width="24" height="22" rx="3"/><rect class="boxOk" x="326" y="84" width="24" height="22" rx="3"/><rect class="boxOk" x="358" y="84" width="24" height="22" rx="3"/></g><rect class="box" x="390" y="84" width="24" height="22" rx="3"/><rect class="box" x="422" y="84" width="24" height="22" rx="3"/><text x="322" y="70" font-size="11" text-anchor="middle" class="mono">Channel&lt;int&gt; capacity 8</text></a>
<a :href="$withBase('/runtime/channels#problem')" style="text-decoration:none"><text x="322" y="128" font-size="11" text-anchor="middle" class="badT">không trần: RAM tăng dần</text></a>
<a :href="$withBase('/runtime/channels#full-mode')" style="text-decoration:none"><path class="lnBad" d="M200 78 Q150 34 92 72" marker-end="url(#chBad)"/><text x="150" y="36" font-size="10.5" text-anchor="middle" class="badT">đầy: producer chờ</text><g font-size="9.5" class="mono"><rect class="boxOk" x="190" y="138" width="46" height="18" rx="3"/><text x="213" y="151" text-anchor="middle">Wait</text><rect class="boxBad" x="242" y="138" width="70" height="18" rx="3"/><text x="277" y="151" text-anchor="middle">DropNewest</text><rect class="boxBad" x="318" y="138" width="70" height="18" rx="3"/><text x="353" y="151" text-anchor="middle">DropOldest</text><rect class="boxBad" x="394" y="138" width="62" height="18" rx="3"/><text x="425" y="151" text-anchor="middle">DropWrite</text></g></a>
<line class="ln" x1="454" y1="95" x2="472" y2="95" marker-end="url(#chInk)"/>
<a :href="$withBase('/runtime/channels#background-service')" style="text-decoration:none"><rect class="box" x="476" y="72" width="122" height="46" rx="8"/><text x="537" y="92" font-size="12" text-anchor="middle">PayoutWorker</text><text x="537" y="108" font-size="10" text-anchor="middle" class="mono muted">consumer</text></a>
<line class="ln" x1="598" y1="95" x2="630" y2="95" marker-end="url(#chInk)"/>
<rect class="box" x="634" y="76" width="76" height="38" rx="8"/><text x="672" y="99" font-size="11.5" text-anchor="middle">FakeBank</text>
<a :href="$withBase('/runtime/channels#when-queue')" style="text-decoration:none"><path class="lnBad" d="M300 186 l-10 16 h12 l-10 18" fill="none"/><text x="316" y="208" font-size="11" class="badT">deploy, restart: item trong channel mất</text><rect class="boxOk" x="560" y="190" width="150" height="34" rx="8"/><text x="635" y="211" font-size="11.5" text-anchor="middle">Service Bus, bảng DB</text></a>
</svg>
<p class="fig-caption">Tự hỏi: nếu worker gọi FakeBank mất 200 ms mỗi lần mà Finance duyệt 50 payout mỗi giây, sáu ô xanh sẽ ra sao sau một phút? Vì sao ô bên phải nằm ngoài khung nét đứt?</p>
</div>

## 1. RAM tăng dần khi producer nhanh hơn consumer {#problem}

**Hàng đợi không có trần thì mọi item producer ghi vào đều nằm trong RAM cho tới khi consumer lấy ra, nên khi producer nhanh hơn consumer, bộ nhớ và độ trễ cùng tăng không giới hạn.**

Giả định Finance bấm "duyệt tất cả" cho 20.000 payout, API ghi 50 id mỗi giây, còn worker chỉ có một luồng gọi FakeBank mất 200 ms mỗi lần, tức 5 id mỗi giây. Hàng đợi dài thêm 50 − 5 = 45 item mỗi giây.

- Nếu item chỉ là `int` thì RAM tăng chậm, nhưng payout cuối hàng phải chờ 20.000 ÷ 5 = 4.000 giây, hơn một tiếng. Nếu item là cả DTO kèm dữ liệu (giả định 2 KB mỗi item) thì 20.000 item chiếm khoảng 40 MB, và mỗi lần duyệt hàng loạt lại cộng thêm.
- Dùng `List<T>` có `lock` hay `ConcurrentQueue<T>` cũng có cùng bệnh, vì chúng cũng không có trần. Chúng còn thêm một bệnh nữa: consumer phải tự vòng lặp kiểm tra "có item chưa" (polling).

::: details Câu hỏi thường gặp
- Why does memory keep growing when the producer is faster than the consumer?
- Vì sao RAM của API tăng dần khi duyệt payout hàng loạt?
- What happens with an unbounded in-memory queue under load?
- Hàng đợi trong RAM không giới hạn có nguy hiểm gì?
:::

## 2. Channel: hàng đợi trong process mà consumer chờ không tốn thread {#channel}

**Channel là hàng đợi thread-safe có hai đầu tách rời (`Writer` và `Reader`), và cả hai đầu đều chờ bằng `await`, nên consumer ngủ không giữ thread khi chưa có item.**

```csharp
Channel<int> channel = Channel.CreateUnbounded<int>();
await channel.Writer.WriteAsync(42);                    // producer
await foreach (int id in channel.Reader.ReadAllAsync()) // consumer, chờ bằng await
    Console.WriteLine(id);
```

- So với `BlockingCollection<T>` (có từ .NET Framework 4): `Take()` của nó chặn một thread trong lúc chờ; channel trả thread về [thread pool](/runtime/async#thread-pool) trong lúc chờ.
- Tách `Writer` và `Reader` để mỗi bên chỉ nhận đúng đầu nó cần. API chỉ được ghi, worker chỉ được đọc.
- `Writer.Complete()` báo "không ghi thêm nữa". Vòng `ReadAllAsync()` kết thúc sau khi đọc hết item còn lại.

::: details Câu hỏi thường gặp
- What is System.Threading.Channels?
- Channel khác ConcurrentQueue và BlockingCollection thế nào?
- How does a consumer wait for items without blocking a thread?
- Channel Writer và Reader dùng để làm gì?
:::

## 3. Bounded channel: đặt trần để producer phải chờ {#bounded}

**Bounded channel giới hạn số item đang chờ; khi đầy, producer bị chặn lại (backpressure), nên tốc độ ghi bị kéo xuống bằng tốc độ đọc thay vì đẩy phần dư vào RAM.**

```csharp
Channel<int> channel = Channel.CreateBounded<int>(new BoundedChannelOptions(capacity: 1_000)
{
    FullMode = BoundedChannelFullMode.Wait,  // mặc định
    SingleReader = true,                     // chỉ một worker đọc: cho phép tối ưu nội bộ
});
```

- Backpressure là áp lực ngược: hàng đợi đầy thì đẩy ngược về phía người gửi, bắt họ chậm lại. Trong ví dụ trên, Finance duyệt 20.000 payout thì tối đa 1.000 id nằm trong RAM, phần còn lại phải chờ tới lượt.
- Unbounded channel thì `WriteAsync` luôn hoàn tất ngay và `TryWrite` luôn trả `true`, nên không có tín hiệu nào báo producer đang chạy quá nhanh.
- `SingleReader`, `SingleWriter` mặc định là `false`. Bật lên chỉ khi chắc chắn đúng một bên đọc hoặc ghi, vì channel sẽ bỏ bớt cơ chế đồng bộ cho bên đó.

::: details Câu hỏi thường gặp
- What is backpressure?
- Bounded và unbounded channel khác nhau thế nào?
- How do you limit an in-memory queue in .NET?
- Chọn capacity cho channel thế nào?
:::

### BoundedChannelFullMode: channel đầy thì làm gì {#full-mode}

**`FullMode` quyết định ai chịu thiệt khi channel đầy: `Wait` bắt producer chờ, còn ba chế độ `Drop` bỏ một item để producer đi tiếp.**

- `Wait` (mặc định): `WriteAsync` chờ tới khi có chỗ; `TryWrite` trả `false` ngay. Đây là chế độ duy nhất không mất dữ liệu.
- `DropNewest` bỏ item mới nhất đang nằm trong channel, `DropOldest` bỏ item cũ nhất, `DropWrite` bỏ chính item đang ghi. Ba chế độ này hợp cho dữ liệu mà bản mới thay được bản cũ (metric, vị trí GPS), **không hợp cho payout**: bỏ một id là một affiliate không được trả tiền mà không ai biết.
- Ở endpoint HTTP, `await WriteAsync` khi đầy làm request treo. Cách hay hơn là `TryWrite`: trả `false` thì trả `503 Service Unavailable` kèm `Retry-After`, để client biết hệ thống đang bận (nhận định).

::: details Câu hỏi thường gặp
- What are the BoundedChannelFullMode options?
- Channel đầy thì WriteAsync làm gì?
- DropOldest và DropNewest khác nhau thế nào?
- Should an API wait or reject when the queue is full?
:::

## 4. Dùng Channel với BackgroundService trong PayoutHub {#background-service}

**Channel được đăng ký singleton để API và worker dùng chung một instance; API ghi id rồi trả `202`, `BackgroundService` đọc id và tự tạo scope cho mỗi payout, vì worker là singleton còn `DbContext` là scoped.**

PayoutHub hiện chưa có phần này: đây là checklist M4 trong `docs/progress/plan.md`. Code dưới đây là hình dạng tham khảo để đối chiếu sau khi Nhân tự viết.

::: code-group
```csharp [PayoutQueue.cs]
using System.Threading.Channels;

namespace PayoutHub.Api;

public sealed class PayoutQueue
{
    private readonly Channel<int> _channel = Channel.CreateBounded<int>(
        new BoundedChannelOptions(1_000) { FullMode = BoundedChannelFullMode.Wait, SingleReader = true });

    public bool TryEnqueue(int payoutId) => _channel.Writer.TryWrite(payoutId);

    public IAsyncEnumerable<int> ReadAllAsync(CancellationToken ct) => _channel.Reader.ReadAllAsync(ct);
}
```
```csharp [PayoutWorker.cs]
namespace PayoutHub.Api;

public sealed class PayoutWorker(PayoutQueue queue, IServiceScopeFactory scopes, ILogger<PayoutWorker> logger)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (int payoutId in queue.ReadAllAsync(stoppingToken))
        {
            try
            {
                using IServiceScope scope = scopes.CreateScope();
                // lấy service xử lý payout từ scope, gọi FakeBank, truyền stoppingToken xuống
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogError(ex, "Payout {PayoutId} failed", payoutId);  // không để một lỗi làm dừng app
            }
        }
    }
}
```
```csharp [Program.cs]
builder.Services.AddSingleton<PayoutQueue>();
builder.Services.AddHostedService<PayoutWorker>();
```
:::

- Controller lưu trạng thái `Approved` vào DB trước, rồi mới gọi `TryEnqueue`. Trả `false` thì trả `503`, payout vẫn nằm trong DB ở trạng thái `Approved` để gửi lại sau.
- Exception lọt ra khỏi `ExecuteAsync` mặc định dừng cả app từ .NET 6 (`BackgroundServiceExceptionBehavior.StopHost`), nên phải bắt lỗi quanh từng item.
- Cần xử lý song song thì chạy vài vòng đọc trên cùng `Reader` (nhớ để `SingleReader = false`). Đổi lại, thứ tự xử lý không còn theo thứ tự ghi.

::: details Câu hỏi thường gặp
- How do you use a Channel with a BackgroundService?
- Worker đọc từ channel và dùng DbContext thế nào?
- Why register the channel as a singleton?
- Chạy nhiều consumer trên một channel được không?
- Lỗi một payout có làm dừng worker không?
:::

## 5. Restart là mất: khi nào cần queue thật như Service Bus {#when-queue}

**Channel chỉ sống trong RAM của một process, nên deploy, crash hay scale ra hai instance đều làm mất hoặc tách rời các item đang chờ; việc nào không được phép mất thì phải có bản ghi bền ở ngoài process.**

- **Mất khi restart**: process cũ tắt là mọi id còn trong channel biến mất. Vì PayoutHub lưu `Approved` vào DB trước, lúc khởi động worker có thể đọc lại các payout `Approved` chưa gửi và ghi lại vào channel. Lúc đó DB là nguồn sự thật, channel chỉ là tín hiệu "có việc".
- **Hai instance**: mỗi instance có channel riêng, và cả hai cùng quét lại payout `Approved` lúc khởi động. Phải "giành" payout bằng một câu `UPDATE ... WHERE Status = 'Approved'` nguyên tử như [bậc 1 của flash sale](/system-design/flash-sale#rung-atomic), và gọi FakeBank kèm [idempotency key](/architecture/messaging#external-idempotency).
- **Chuyển sang queue thật** (Azure Service Bus, RabbitMQ) khi cần: message sống qua restart, nhiều instance chia nhau message, retry và [dead-letter](/architecture/messaging#dead-letter) có sẵn. Cái giá là thêm một hạ tầng và hành vi [at-least-once](/architecture/messaging#at-least-once).

::: details Câu hỏi thường gặp
- What happens to items in a Channel when the app restarts?
- Deploy giữa chừng thì payout trong channel có mất không?
- Channel vs Azure Service Bus: when to use which?
- Khi nào phải dùng queue thật thay vì Channel?
:::

## 6. Trade-off khi chọn hàng đợi trong process {#trade-offs}

**Channel rẻ và nhanh vì không qua mạng và không ghi đĩa, nên nó đúng khi mất item là chấp nhận được hoặc khi đã có bản ghi bền ở chỗ khác.**

- **Dùng channel** khi producer và consumer cùng process và việc có thể làm lại từ DB: gửi payout đã lưu `Approved`, ghi log, gom metric.
- **Không cần channel** khi việc đủ nhanh để làm ngay trong request, hoặc khi chỉ cần chạy theo lịch: một [`PeriodicTimer` quét DB](/integrations/scheduled-jobs#periodic-timer) đơn giản hơn.
- **Không dùng channel** cho việc chỉ tồn tại trong RAM mà mất là mất tiền, hoặc khi producer và consumer nằm ở hai service khác nhau.

::: details Câu hỏi thường gặp
- When is an in-memory channel enough?
- Khi nào không nên dùng Channel?
- Channel hay quét DB theo lịch?
:::

## Câu hỏi phỏng vấn về Channel {#interview}

### Channel giải quyết vấn đề gì so với ConcurrentQueue? {#channel-vs-concurrentqueue}

::: tip Trả lời nhanh
Channel cho consumer chờ item bằng `await` (không polling, không giữ thread) và có bounded capacity để tạo backpressure. `ConcurrentQueue` chỉ là cấu trúc dữ liệu thread-safe, không có chờ bất đồng bộ và không có trần. Xem [Channel](#channel) và [Bounded](#bounded).
:::

::: details Câu trả lời mẫu (English)
- Channels are async producer/consumer queues with separate reader and writer ends.
- Consumers await new items instead of polling or blocking a thread.
- Bounded channels apply backpressure; FullMode decides wait or drop.
- In PayoutHub, approve writes the id, a BackgroundService reads and calls the bank.
:::

::: warning Bẫy & follow-up
- Follow-up: "Sao không dùng `BlockingCollection`?" Nó chặn thread khi chờ, phí thread pool trong app ASP.NET Core.
:::

::: details Câu hỏi thường gặp
- Channel vs ConcurrentQueue in .NET?
- Vì sao dùng Channel cho producer consumer?
- Explain System.Threading.Channels.
:::

### Producer nhanh hơn consumer thì làm gì? {#backpressure-q}

::: tip Trả lời nhanh
Đặt trần bằng bounded channel. Với dữ liệu không được mất thì dùng `FullMode = Wait` để producer chờ, hoặc `TryWrite` rồi trả `503` cho client. Đồng thời đo độ dài hàng đợi và tăng consumer nếu nghẽn kéo dài. Xem [FullMode](#full-mode).
:::

::: details Câu trả lời mẫu (English)
- Unbounded queues turn a throughput gap into memory growth and latency.
- Bound the channel; Wait mode pushes back on producers.
- Drop modes only for data that newer values replace, never for payments.
- Monitor queue length; scale consumers or reject early at the API.
:::

::: warning Bẫy & follow-up
- "Tăng capacity lên thật lớn": chỉ dời lúc đầy, không sửa chênh lệch tốc độ.
:::

::: details Câu hỏi thường gặp
- How do you handle backpressure in .NET?
- RAM tăng vì hàng đợi đầy thì xử lý sao?
- What does BoundedChannelFullMode.Wait do?
:::

### Khi nào dùng Channel, khi nào dùng Service Bus? {#channel-vs-service-bus}

::: tip Trả lời nhanh
Channel nằm trong RAM của một process: nhanh, rẻ, nhưng mất khi restart và không chia việc giữa các instance. Dùng nó khi đã có bản ghi bền trong DB để làm lại. Việc phải sống qua restart hoặc đi giữa các service thì dùng Service Bus. Xem [Restart là mất](#when-queue).
:::

::: details Câu trả lời mẫu (English)
- Channel: in-process, no durability, no cross-instance distribution.
- Make the database the source of truth and the channel just a wake-up signal.
- Use a broker when work must survive restarts or be shared across instances.
- A broker brings at-least-once delivery, so consumers must be idempotent.
:::

::: warning Bẫy & follow-up
- Follow-up: "Hai instance cùng gửi lại một payout lúc khởi động?" Giành payout bằng `UPDATE` có điều kiện, gửi kèm idempotency key.
:::

::: details Câu hỏi thường gặp
- In-memory queue vs message broker?
- Channel có thay được Service Bus không?
- What do you lose when the app restarts with a Channel?
:::

## Tự kiểm tra: Channel và backpressure {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Đổi `Channel.CreateUnbounded` sang bounded với `DropOldest` thì RAM hết tăng. Có gì sai?

   ::: details Đáp án
   RAM hết tăng vì channel bỏ id cũ nhất mỗi khi đầy, tức là có payout bị bỏ mà không ai biết. Với payout phải dùng `Wait` hoặc `TryWrite` + `503`. Xem [FullMode](#full-mode).
   :::

2. Deploy lúc channel đang có 300 id. Sau deploy, 300 payout đó có được gửi không?

   ::: details Đáp án
   Chỉ khi có bản ghi bền: payout đã lưu `Approved` trong DB và worker quét lại lúc khởi động. Nếu id chỉ nằm trong channel thì chúng mất cùng process cũ. Xem [Restart là mất](#when-queue).
   :::

3. Vì sao `PayoutWorker` không inject thẳng `PayoutDbContext` vào constructor?

   ::: details Đáp án
   Hosted service là singleton, còn `DbContext` là scoped. Inject thẳng thì một `DbContext` sống suốt đời app (captive dependency). Tạo scope mới cho mỗi payout qua `IServiceScopeFactory`. Xem [BackgroundService](#background-service).
   :::

## Nguồn {#sources}

- [Microsoft Learn · System.Threading.Channels library](https://learn.microsoft.com/en-us/dotnet/core/extensions/channels)
- [Microsoft Learn · BoundedChannelFullMode Enum](https://learn.microsoft.com/en-us/dotnet/api/system.threading.channels.boundedchannelfullmode)
- [Microsoft Learn · Create a Queue Service (BackgroundService + Channel)](https://learn.microsoft.com/en-us/dotnet/core/extensions/queue-service)
- [Microsoft Learn · Background tasks with hosted services in ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/host/hosted-services)
- [Microsoft Learn · Unhandled BackgroundService exceptions stop the host (.NET 6 breaking change)](https://learn.microsoft.com/en-us/dotnet/core/compatibility/core-libraries/6.0/hosting-exception-handling)
- [Azure Architecture Center · Queue-Based Load Leveling pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling)
