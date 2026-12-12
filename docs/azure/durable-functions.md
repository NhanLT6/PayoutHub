---
title: "Azure Functions và Durable Functions"
---

# Azure Functions và Durable Functions

<T>Azure Functions</T> chạy code khi có một trigger, chẳng hạn HTTP, timer hoặc message. Mỗi lần thực thi chịu giới hạn của hosting plan. <T>Durable Functions</T> là phần mở rộng cho workflow nhiều bước có thể chờ hàng giờ hoặc hàng ngày, kể cả qua lần khởi động lại worker.

Một **orchestration instance** là một lượt chạy workflow có ID riêng. **Orchestrator** điều phối các bước. **Activity** thực hiện công việc như gọi API hoặc ghi DB. Runtime lưu các sự kiện của instance vào **history**, rồi dùng <T>replay</T> để dựng lại tiến độ khi có việc mới.

Nếu mới học, hãy đi từ [ví dụ payout](#evolution) đến [replay](#replay), rồi đối chiếu hai quy tắc [determinism](#determinism) và [idempotency](#activities). Các phần sau mở rộng sang pattern, điều khiển instance và versioning.

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="dfInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker><marker id="dfOk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headOk" d="M0 0L10 5L0 10z"/></marker><marker id="dfBad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headBad" d="M0 0L10 5L0 10z"/></marker><marker id="dfAcc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: Durable Functions và một lượt payout {#topic-map}

**Một lượt payout là một instance Durable: HTTP function `ApprovePayout` khởi động instance, Orchestrator (code workflow) lên lịch activity `SendToBank` gọi FakeBank rồi activity `MarkPayout` ghi Paid hoặc Failed, còn History lưu kết quả để runtime replay Orchestrator từ đầu.** FakeBank gửi webhook về `BankWebhook`, endpoint này dùng `RaiseEvent` đưa `BankConfirmed` vào đúng instance; timer hết hạn hoặc `BankConfirmed`, tín hiệu nào tới trước sẽ đánh thức Orchestrator. Các điểm hay bị hỏi: orchestrator phải deterministic vì bị replay, activity có thể chạy lại nên cần khóa idempotency `PayoutId`, và đổi code khi instance đang chạy cần versioning.

<div class="fig">
<svg viewBox="0 0 720 468" role="img" aria-labelledby="dfMapTitle dfMapDesc">
<title id="dfMapTitle">Azure Durable Functions: một instance, runtime replay, tín hiệu đầu tiên</title>
<desc id="dfMapDesc">HTTP function ApprovePayout khởi động một instance Durable. Instance gồm Orchestrator (code), History (sổ ghi kết quả) và Durable timer. Runtime replay Orchestrator từ đầu bằng History. Orchestrator lên lịch activity SendToBank để gọi FakeBank và activity MarkPayout để ghi Paid hoặc Failed. FakeBank gửi webhook về BankWebhook, endpoint này dùng RaiseEvent để đưa BankConfirmed vào instance. Timer hết hạn hoặc BankConfirmed, tín hiệu nào tới trước sẽ đánh thức Orchestrator.</desc>
  <rect class="box" x="8" y="8" width="704" height="452" rx="12"/>
  <rect class="boxAcc" x="24" y="128" width="536" height="302" rx="12" fill-opacity="0.42" stroke-opacity="0.55"/>
  <text x="28" y="37" font-size="17" font-weight="700">Azure Durable Functions · Một lượt payout</text>
  <g transform="translate(347 58) scale(1)" aria-hidden="true"><rect class="box" x="0" y="0" width="70" height="48" rx="6"/><path class="lnMuted" d="M0 12h70"/><circle class="dotBad" cx="8" cy="6" r="2"/><path class="boxAcc" d="M37 16 23 32h12l-4 12 17-19H36z"/></g>
  <text x="432" y="78" font-size="15" font-weight="700">HTTP function</text>
  <text x="432" y="96" font-size="12" class="muted">ApprovePayout</text>
  <path class="lnAcc" d="M382 110 V198" marker-end="url(#dfAcc)"/>
  <text x="394" y="165" font-size="13" class="accT">Khởi động instance</text>
  <text x="42" y="156" font-size="17" font-weight="700" class="accT">Instance · PayoutOrchestrator</text>
  <text x="42" y="176" font-size="13" class="muted">Một lượt payout, có ID riêng</text>
  <g transform="translate(89 205) scale(1)" aria-hidden="true"><path class="boxAcc" d="M7 4h51v58H7z"/><path class="box" d="M0 10h51v58H0z"/><path class="lnMuted" d="M9 22h32M9 32h32M9 42h32M9 52h24"/><circle class="boxOk" cx="49" cy="53" r="13"/><path class="lnOk" d="m43 53 4 4 7-9"/></g>
  <text x="120" y="292" text-anchor="middle" font-size="16" font-weight="700">History</text>
  <text x="120" y="310" text-anchor="middle" font-size="13" class="muted">Lưu kết quả SendToBank</text>
  <path class="lnAcc" d="M160 240 H344" marker-end="url(#dfAcc)"/>
  <text x="252" y="228" text-anchor="middle" font-size="13" class="accT">Runtime replay từ đầu</text>
  <g transform="translate(346 205) scale(1.08)" aria-hidden="true"><rect class="boxAcc" x="6" y="5" width="55" height="57" rx="7"/><rect class="box" x="21" y="0" width="25" height="13" rx="5"/><path class="lnAcc" d="m16 25 4 4 7-8m-11 18 4 4 7-8m-11 18 4 4 7-8"/><path class="lnMuted" d="M33 26h19M33 40h19M33 54h19"/></g>
  <text x="382" y="292" text-anchor="middle" font-size="16" font-weight="700">Orchestrator</text>
  <text x="382" y="310" text-anchor="middle" font-size="13" class="muted">Code workflow</text>
  <path class="lnAcc" d="M420 215 H578" marker-end="url(#dfAcc)"/>
  <text x="480" y="187" text-anchor="middle" font-size="13" class="accT">Activity</text>
  <text x="480" y="202" text-anchor="middle" font-size="13" class="accT">SendToBank</text>
  <path class="lnAcc" d="M420 262 H472" marker-end="url(#dfAcc)"/>
  <g transform="translate(476 236) scale(0.85)" aria-hidden="true"><path class="box" d="M8 1h59v66l-10-6-10 6-10-6-10 6-10-6-9 6z"/><path class="lnMuted" d="M18 13h38M18 19h23"/><path class="lnOk" d="m18 31 4 4 8-8m7 5h19"/><path class="lnBad" d="m19 44 9 9m0-9-9 9m18-5h19"/></g>
  <text x="508" y="316" text-anchor="middle" font-size="14" font-weight="700">MarkPayout</text>
  <text x="508" y="333" text-anchor="middle" font-size="13" class="muted">Paid / Failed</text>
  <g transform="translate(585 190) scale(1)" aria-hidden="true"><path class="boxOk" d="M0 19 36 0l36 19zM6 52h60v8H6z"/><path class="lnOk" d="M16 24v24m13-24v24m14-24v24m13-24v24"/><circle class="box" cx="67" cy="51" r="14"/><path class="lnOk" d="m61 51 4 4 8-9"/></g>
  <g transform="translate(658 184) scale(0.56)" aria-hidden="true"><rect class="boxOk" x="0" y="6" width="57" height="40" rx="5"/><path class="lnOk" d="m1 8 27 21L56 8M2 43l17-17m36 17L38 26"/></g>
  <text x="621" y="283" text-anchor="middle" font-size="15" font-weight="700">FakeBank</text>
  <path class="lnOk" d="M621 292 V344" marker-end="url(#dfOk)"/>
  <text x="633" y="322" font-size="12" class="okT">Webhook</text>
  <g transform="translate(586 350) scale(1)" aria-hidden="true"><rect class="box" x="0" y="0" width="70" height="48" rx="6"/><path class="lnMuted" d="M0 12h70"/><circle class="dotBad" cx="8" cy="6" r="2"/><path class="boxOk" d="M37 16 23 32h12l-4 12 17-19H36z"/></g>
  <text x="621" y="420" text-anchor="middle" font-size="15" font-weight="700" class="okT">BankWebhook</text>
  <text x="621" y="437" text-anchor="middle" font-size="12" class="muted">Endpoint nhận webhook</text>
  <path class="lnOk" d="M582 374 H390" marker-end="url(#dfOk)"/>
  <text x="475" y="397" text-anchor="middle" font-size="12" class="okT">RaiseEvent</text>
  <text x="475" y="412" text-anchor="middle" font-size="12" class="okT">BankConfirmed</text>
  <g transform="translate(40 359) scale(0.55)" aria-hidden="true"><circle class="boxBad" cx="27" cy="27" r="23"/><path class="lnBad" d="M27 11v16l10 6M22 0h10"/><circle class="dotBad" cx="27" cy="27" r="2"/></g>
  <text x="78" y="379" font-size="13" font-weight="700">Timer hết hạn</text>
  <path class="lnBad" d="M190 374 H376"/>
  <circle class="boxAcc" cx="382" cy="374" r="5"/>
  <path class="lnAcc" d="M382 369 V324" marker-end="url(#dfAcc)"/>
  <text x="372" y="352" text-anchor="end" font-size="13" class="accT">Tín hiệu đầu tiên</text>
</svg>
<p class="fig-caption">ApprovePayout khởi động một instance. Instance gồm Orchestrator (code, bảng checklist), History (cuốn sổ ghi kết quả) và Timer; runtime là bên chạy và replay chúng, dùng chung cho mọi instance. Khi replay, lần gọi SendToBank đã hoàn thành lấy kết quả từ sổ. BankWebhook đưa BankConfirmed vào đúng instance qua RaiseEvent; timer hết hạn hoặc BankConfirmed, tín hiệu nào tới trước sẽ đánh thức Orchestrator. Nếu activity bị giao lại trước khi runtime lưu kết quả, FakeBank cần nhận ra cùng khóa PayoutId để tránh chuyển tiền hai lần.</p>
</div>

[History và replay](#replay) · [Orchestrator và determinism](#determinism) · [Activity và idempotency](#activities) · [Chờ event và timer](#human-interaction)

[Trigger và worker](#functions-basics) · [Ví dụ payout](#evolution)

[Workflow tự dựng](#problem) · [Các pattern](#patterns) · [Điều khiển instance](#control-api) · [Audit](#audit) · [Versioning](#versioning) · [Trade-off](#trade-offs)

::: details Câu hỏi thường gặp
- What are Azure Durable Functions and how do they work?
- Durable Functions là gì, gồm những thành phần nào?
- What is the difference between an orchestrator, an activity and the history?
- Orchestrator, activity và history khác nhau thế nào?
- Một lượt payout chạy trên Durable Functions đi qua những bước nào?
:::

## 1. Azure Functions: trigger, host và worker {#functions-basics}

**Một function chạy khi có trigger, chẳng hạn HTTP, timer hoặc message.** Functions host nhận trigger và gọi function. Binding khai báo dữ liệu vào hoặc ra, chẳng hạn blob hoặc queue.

::: details Câu hỏi thường gặp
- What triggers an Azure Function?
- Azure Functions chạy khi nào, trigger là gì?
- What is a binding in Azure Functions?
- Functions host làm gì?
:::

### .NET isolated worker trong Azure Functions {#isolated-worker}

**Với isolated worker, code .NET chạy trong process riêng và giao tiếp với host qua gRPC.** Bạn cấu hình DI và middleware trong `Program.cs`. Với mô hình in-process, code chạy trong cùng process với host. Ví dụ bên dưới dùng isolated worker. [Các mô hình thực thi .NET](https://learn.microsoft.com/en-us/azure/azure-functions/functions-versions)

::: details Câu hỏi thường gặp
- What is the .NET isolated worker model?
- Isolated worker là gì?
- Cấu hình DI và middleware trong Azure Functions isolated ở đâu?
- How does the isolated worker talk to the Functions host?
:::

### Timeout áp dụng cho từng lượt thực thi {#timeouts}

**`functionTimeout` áp dụng cho từng lượt thực thi và phụ thuộc hosting plan.** Trên Consumption, mặc định là 5 phút và tối đa 10 phút. HTTP trigger còn có giới hạn khoảng 230 giây để trả response. Với việc dài, HTTP starter có thể trả `202 Accepted` cùng URL tra cứu trạng thái. [Giới hạn Azure Functions](https://learn.microsoft.com/en-us/azure/azure-functions/functions-scale#timeout)

::: details Câu hỏi thường gặp
- What is the default timeout of an Azure Function on the Consumption plan?
- Function timeout trên Consumption plan là bao lâu?
- How do you handle long-running work behind an HTTP trigger?
- HTTP trigger có giới hạn thời gian trả response không?
:::

## 2. Vì sao dùng Durable cho payout? {#problem}

**Durable gom logic điều phối vào một orchestrator và lưu tiến độ qua restart, thay cho việc tự ghép queue, bảng trạng thái, webhook và timer job.**

Payout gồm gửi yêu cầu chuyển tiền, chờ FakeBank xác nhận và chốt kết quả. Khi tự ghép queue, bảng trạng thái, endpoint webhook và timer job, bạn phải tự phối hợp các bước. Ví dụ, nếu worker chết sau khi gọi ngân hàng nhưng trước khi lưu trạng thái, lần chạy sau cần biết yêu cầu đã được gửi hay chưa.

Durable gom logic điều phối vào một orchestrator và lưu tiến độ qua restart. Activity vẫn cần khóa idempotency để lần thử lại không tạo thêm giao dịch.

::: details Câu hỏi thường gặp
- Why use Durable Functions for a payout workflow?
- Vì sao dùng Durable cho payout thay vì tự ghép queue và bảng trạng thái?
- What goes wrong if a worker dies after calling the bank but before saving state?
- Worker chết giữa chừng thì workflow tự dựng gặp vấn đề gì?
:::

## 3. Ví dụ payout trên .NET isolated worker {#evolution}

**Ví dụ payout gồm starter `ApprovePayout`, orchestrator gọi `SendToBank` rồi đợi `BankConfirmed` hoặc timer 24 giờ, và `MarkPayout` ghi kết quả.**

1. `ApprovePayout` khởi động instance theo ID payout và trả `202`.
2. Orchestrator lên lịch `SendToBank`, rồi đợi `BankConfirmed` hoặc timer 24 giờ. `BankWebhook` dùng `RaiseEventAsync` để đưa xác nhận vào đúng instance.
3. Tín hiệu đến trước quyết định nhánh. Orchestrator hủy phần còn chờ và gọi `MarkPayout` để ghi kết quả.

Các file dưới đây minh họa cách nối Durable với `FakeBankClient` và `PayoutStore` của ứng dụng.

::: code-group

```csharp [PayoutOrchestrator.cs]
using Microsoft.Azure.Functions.Worker;
using Microsoft.DurableTask;
using Microsoft.Extensions.Logging;

namespace PayoutHub.Functions;

public record PayoutRequest(Guid PayoutId, decimal Amount, string BankAccount);
public record BankConfirmation(string BankRef, bool Success);
public record MarkPayoutInput(Guid PayoutId, string Status);

public static class PayoutOrchestrator
{
    [Function(nameof(PayoutOrchestrator))]
    public static async Task<string> Run([OrchestrationTrigger] TaskOrchestrationContext context)
    {
        var logger = context.CreateReplaySafeLogger(nameof(PayoutOrchestrator)); // không log lặp khi replay
        var request = context.GetInput<PayoutRequest>()!;
        var retry = TaskOptions.FromRetryPolicy(new RetryPolicy(
            maxNumberOfAttempts: 3, firstRetryInterval: TimeSpan.FromSeconds(5)));

        context.SetCustomStatus(new { step = "SendingToBank" });
        await context.CallActivityAsync(nameof(PayoutActivities.SendToBank), request, retry);

        context.SetCustomStatus(new { step = "WaitingForBank" });
        using var cts = new CancellationTokenSource();
        Task<BankConfirmation> confirmation = context.WaitForExternalEvent<BankConfirmation>("BankConfirmed", cts.Token);
        Task deadline = context.CreateTimer(context.CurrentUtcDateTime.AddHours(24), cts.Token);

        Task winner = await Task.WhenAny(confirmation, deadline);
        cts.Cancel(); // huỷ cái còn chờ; timer không huỷ thì instance treo tới hết 24h mới xong

        var status = winner == confirmation && confirmation.Result.Success ? "Paid" : "Failed";
        await context.CallActivityAsync(nameof(PayoutActivities.MarkPayout), new MarkPayoutInput(request.PayoutId, status), retry);

        logger.LogInformation("Payout {PayoutId} kết thúc: {Status}", request.PayoutId, status);
        return status;
    }
}
```

```csharp [PayoutActivities.cs]
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace PayoutHub.Functions;

// FakeBankClient, PayoutStore: class của bạn, đăng ký trong Program.cs.
public class PayoutActivities(FakeBankClient bank, PayoutStore store, ILogger<PayoutActivities> logger)
{
    [Function(nameof(SendToBank))]
    public async Task SendToBank([ActivityTrigger] PayoutRequest request)
    {
        // Activity có thể chạy lại: PayoutId làm idempotency key để FakeBank không chuyển tiền hai lần.
        await bank.TransferAsync(idempotencyKey: request.PayoutId, request.Amount, request.BankAccount);
        logger.LogInformation("Đã gửi payout {PayoutId} sang bank", request.PayoutId);
    }

    [Function(nameof(MarkPayout))]
    public Task MarkPayout([ActivityTrigger] MarkPayoutInput input)
        => store.SetStatusAsync(input.PayoutId, input.Status); // gán trạng thái: chạy hai lần vẫn cùng kết quả
}
```

```csharp [PayoutHttp.cs]
using System.Net;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.DurableTask.Client;

namespace PayoutHub.Functions;

public record BankWebhookBody(Guid PayoutId, string BankRef, bool Success);

public static class PayoutHttp
{
    [Function("ApprovePayout")]
    public static async Task<HttpResponseData> Approve(
        [HttpTrigger(AuthorizationLevel.Function, "post", Route = "payouts/approve")] HttpRequestData req,
        [DurableClient] DurableTaskClient client)
    {
        var input = (await req.ReadFromJsonAsync<PayoutRequest>())!;
        string instanceId = await client.ScheduleNewOrchestrationInstanceAsync(
            nameof(PayoutOrchestrator), input,
            new StartOrchestrationOptions { InstanceId = $"payout-{input.PayoutId}" }); // id do mình đặt: webhook tìm lại được

        return await client.CreateCheckStatusResponseAsync(req, instanceId); // 202 + các URL hỏi trạng thái
    }

    [Function("BankWebhook")]
    public static async Task<HttpResponseData> BankWebhook(
        [HttpTrigger(AuthorizationLevel.Function, "post", Route = "webhooks/bank")] HttpRequestData req,
        [DurableClient] DurableTaskClient client)
    {
        var body = (await req.ReadFromJsonAsync<BankWebhookBody>())!; // thật: verify chữ ký trước
        await client.RaiseEventAsync($"payout-{body.PayoutId}", "BankConfirmed",
            new BankConfirmation(body.BankRef, body.Success));
        return req.CreateResponse(HttpStatusCode.OK);
    }
}
```

```csharp [Program.cs]
using Microsoft.Azure.Functions.Worker.Builder;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

var builder = FunctionsApplication.CreateBuilder(args);
builder.ConfigureFunctionsWebApplication(); // HTTP qua ASP.NET Core integration (package ...Worker.Extensions.Http.AspNetCore)

// Durable không cần dòng đăng ký: package Microsoft.Azure.Functions.Worker.Extensions.DurableTask tự gắn extension.
builder.Services.AddHttpClient<FakeBankClient>(c => c.BaseAddress = new Uri(builder.Configuration["FakeBank:Url"]!));
builder.Services.AddScoped<PayoutStore>();

builder.Build().Run();
```

:::

> Ví dụ gán `Failed` khi hết 24 giờ để minh họa nhánh timeout. Trong hệ thống thanh toán thật, hết hạn chỉ có nghĩa là chưa nhận được xác nhận. Cần đối soát kết quả với ngân hàng trước khi kết luận giao dịch thất bại hoặc gửi lại. Nếu workflow trả về chuỗi `Failed` bình thường, runtime status của instance vẫn là `Completed`.

Event đến sớm có thể được đệm nếu instance đã tồn tại. Event gửi sai instance ID có thể bị bỏ, và một event có thể được giao nhiều lần. Dùng ID sự kiện nếu cần khử trùng. [Webhook nhập môn](/aspnet-core/rest-api#webhook) · [External events](https://learn.microsoft.com/en-us/azure/azure-functions/durable/durable-functions-external-events)

::: details Câu hỏi thường gặp
- How do you implement a payout workflow with Durable Functions in .NET?
- Viết orchestrator payout chờ webhook ngân hàng thế nào?
- How does a webhook send an event to the right orchestration instance?
- Event đến sớm hoặc gửi sai instance ID thì sao?
- Hết 24 giờ chưa có xác nhận thì có nên coi là thất bại không?
:::

### Duyệt chứng từ nhiều cấp bằng Durable {#approval-example}

**Workflow duyệt nhiều cấp dùng biến `i` làm chỉ số cấp duyệt và chờ event `Decision` cho từng cấp.** Orchestrator gọi activity thông báo, rồi chờ event `Decision` cho cấp hiện tại. Duyệt thì tăng `i`. Từ chối thì báo người đề xuất và về cấp đầu sau khi họ nộp lại. Endpoint phải kiểm quyền người duyệt và gắn quyết định với đúng vòng duyệt. Khi replay, history giúp dựng lại giá trị `i`.

::: details Câu hỏi thường gặp
- How do you build a multi-level approval workflow with Durable Functions?
- Duyệt chứng từ nhiều cấp bằng Durable viết thế nào?
- What happens when an approver rejects and the request must start over?
- Từ chối thì quay về cấp đầu thế nào?
:::

## 4. History và replay {#replay}

**Runtime lưu sự kiện của từng instance, chẳng hạn activity đã lên lịch hoặc đã hoàn thành, rồi replay orchestrator từ đầu bằng history đó.** Khi replay, runtime chạy lại orchestrator từ đầu và dùng history để dựng lại biến cục bộ và kết quả các durable task. [Durable orchestrations](https://learn.microsoft.com/en-us/azure/durable-task/common/durable-task-orchestrations)

::: details Câu hỏi thường gặp
- How does replay work in Durable Functions?
- History và replay trong Durable hoạt động thế nào?
- What is stored in the orchestration history?
- Replay dựng lại biến cục bộ bằng cách nào?
:::

### Chặng 1 của replay: khởi động instance {#stage-start}

**`ScheduleNewOrchestrationInstanceAsync` lên lịch chạy orchestration và trả về instance ID.** Trong mẫu payout, cả starter và webhook dùng `payout-{id}`.

::: details Câu hỏi thường gặp
- How do you start a Durable orchestration instance?
- Khởi động một orchestration instance thế nào?
- Why set a custom instance ID like payout-{id}?
- Vì sao starter và webhook dùng chung instance ID?
:::

### Chặng 2 của replay: lên lịch và checkpoint {#stage-checkpoint}

**Orchestrator lên lịch `SendToBank` rồi chờ; runtime checkpoint tiến độ và worker có thể xử lý việc khác.** Khoảng chờ durable không giữ thread, kể cả khi phải chờ webhook 24 giờ.

::: details Câu hỏi thường gặp
- Does a Durable orchestrator hold a thread while waiting?
- Orchestrator chờ webhook 24 giờ có giữ thread không?
- What is a checkpoint in Durable Functions?
- Runtime checkpoint tiến độ lúc nào?
:::

### Chặng 3 của replay: activity chạy {#stage-activity}

**`SendToBank` thực hiện lời gọi HTTP, và kết quả activity trở về runtime để tiếp tục xử lý instance.** Trong backend Azure Storage, hàng đợi vận chuyển việc và bảng giữ history. Các backend khác có cách triển khai riêng. [Storage providers](https://learn.microsoft.com/en-us/azure/azure-functions/durable/durable-functions-storage-providers)

::: details Câu hỏi thường gặp
- Where does Durable Functions store its history?
- History của Durable lưu ở đâu?
- How does the Azure Storage backend move work between orchestrator and activities?
- Backend Azure Storage dùng queue và table thế nào?
:::

### Chặng 4 của replay: dùng kết quả cũ và đi tiếp {#stage-replay}

**Khi replay, bước đã hoàn thành dùng kết quả đã lưu, task còn chờ thì tiếp tục chờ, và bước mới thì được lên lịch.** Bảng dưới tóm ba trường hợp đó.

| Runtime gặp gì khi replay? | Chuyện xảy ra |
|---|---|
| `SendToBank` đã hoàn thành | Dùng kết quả đã lưu. |
| Một durable task đã lên lịch và còn chờ | Tiếp tục chờ task đó. |
| Code đi tới bước mới | Lên lịch công việc mới, chẳng hạn `MarkPayout`. |

Dùng `CreateReplaySafeLogger` để tránh in lặp log do replay. Instance lặp nhiều vòng có thể dùng [ContinueAsNew](#monitor) để giới hạn history.

::: details Câu hỏi thường gặp
- What happens to a completed activity during replay?
- Khi replay, activity đã xong có chạy lại không?
- How do you avoid duplicate logs during replay?
- Tránh log lặp khi replay thế nào?
- Làm sao giới hạn history của instance lặp nhiều vòng?
:::

## 5. Hệ quả 1: orchestrator phải deterministic {#determinism}

**Vì orchestrator được chạy lại nhiều lần và mỗi lần phải ra đúng chuỗi lệnh như lần trước, nên mọi giá trị thay đổi giữa các lần chạy phải lấy từ context (được ghi vào history), còn I/O thì đẩy vào activity.**

Những thứ đừng viết trong orchestrator và cách thay:

- **`DateTime.UtcNow`**: thay bằng `context.CurrentUtcDateTime`. Vì sao: giờ máy mỗi lần replay một khác; giờ của context lấy từ history.
- **`Guid.NewGuid()`, `Random`**: thay bằng `context.NewGuid()` cho GUID, activity cho số ngẫu nhiên. Vì sao: replay cần nhận lại cùng giá trị.
- **HTTP, DB, đọc file, đọc config thay đổi**: thay bằng `CallActivityAsync`. Vì sao: I/O chạy lại mỗi lần replay, và kết quả có thể khác.
- **`Task.Delay`, `Thread.Sleep`**: thay bằng `context.CreateTimer`. Vì sao: timer bền được ghi vào history, sống qua restart.
- **`Task.Run`, `ConfigureAwait(false)`, thread riêng**: chỉ await task do context tạo. Vì sao: orchestrator chạy trên một thread do framework điều khiển.

- Chỉ áp cho **orchestrator**. Activity là code thường: gọi HTTP, DB, `DateTime.UtcNow` thoải mái.
- Vi phạm thường không báo lỗi lúc compile: instance rẽ nhánh khác lúc replay, báo lỗi non-deterministic hoặc treo. Package analyzer `Microsoft.DurableTask.Analyzers` cảnh báo sớm một số trường hợp.

::: details Câu hỏi thường gặp
- Why must Durable orchestrator code be deterministic?
- Vì sao orchestrator phải deterministic?
- Can I use DateTime.UtcNow or Guid.NewGuid in an orchestrator?
- Trong orchestrator có được gọi HTTP hay Task.Delay không?
- Vi phạm determinism thì chuyện gì xảy ra?
:::

### Versioning: đổi code khi instance đang chạy {#versioning}

**History ghi theo code cũ; deploy code mới thì instance đang chờ sẽ replay bằng code mới, và nếu thứ tự `await` đổi, history không còn khớp.** Payout đang chờ webhook 24 giờ thì deploy bản thêm `await CallActivity("CheckFraud")` trước `SendToBank`: lần replay tới, lệnh thứ nhất là `CheckFraud` nhưng history ghi `SendToBank`.

- **An toàn**: sửa code bên trong activity, thêm bước **sau** điểm mọi instance đang chờ (cẩn thận), sửa log.
- **Nguy hiểm**: đổi thứ tự, thêm, bớt `await`; đổi tên activity; đổi kiểu input/output.
- **Cách xử lý**: tạo orchestrator mới với tên mới (`PayoutOrchestratorV2`) cho instance mới, để bản cũ chạy hết; hoặc deploy song song sang task hub hoặc slot khác; hoặc chờ drain hết instance rồi mới deploy. Bản extension mới có hỗ trợ version cho orchestration (cấu hình version trong `host.json`, đọc `context.Version`); kiểm tra version package trước khi dựa vào.

::: details Câu hỏi thường gặp
- How do you version Durable orchestrations when instances are still running?
- Deploy code mới khi còn instance đang chạy thì sao?
- Which orchestrator changes are safe to deploy?
- Đổi thứ tự await trong orchestrator có nguy hiểm không?
:::

## 6. Hệ quả 2: activity chạy ít nhất một lần {#activities}

**Activity được kích hoạt bằng message, và framework ghi "đã xong" sau khi activity chạy; process chết ở giữa thì message được giao lại và activity chạy lần nữa, nên activity là <T>at-least-once</T> và phải <T>idempotent</T>.** Đây là đúng luật của [message broker](/architecture/messaging#at-least-once), vì bên dưới chính là queue.

- **Gọi API ngoài**: gửi idempotency key ổn định (`PayoutId`), như `SendToBank` ở mục 3. Cách làm chi tiết: [idempotent consumer](/architecture/messaging#idempotent-consumer).
- **Ghi DB**: gán trạng thái (`Status = Paid`) thay vì cộng dồn; hoặc UNIQUE trên khoá nghiệp vụ.
- Orchestrator cũng có thể chạy một "lần chạy" hai lần (message giao lại), nhưng vô hại vì nó deterministic và không làm I/O.

::: details Câu hỏi thường gặp
- Can a Durable activity run more than once?
- Activity có thể chạy hai lần không?
- Why must Durable activities be idempotent?
- Làm activity idempotent thế nào khi gọi API ngoài hoặc ghi DB?
:::

### Retry: khai báo ở chỗ gọi {#retry}

**Activity throw thì `await CallActivityAsync` throw `TaskFailedException` trong orchestrator; truyền retry policy thì framework tự gọi lại, mỗi lần chờ là một durable timer.**

```csharp
var retry = TaskOptions.FromRetryPolicy(new RetryPolicy(
    maxNumberOfAttempts: 3,
    firstRetryInterval: TimeSpan.FromSeconds(5),
    backoffCoefficient: 2.0));               // 5s, 10s: exponential backoff
await context.CallActivityAsync(nameof(PayoutActivities.SendToBank), request, retry);
```

- Hết lượt thì exception lên orchestrator: `try/catch` để chạy compensation (vd đánh dấu Failed, hoàn lại hạn mức), đúng như [saga](/architecture/messaging#compensation).
- Vì retry chờ bằng durable timer, nên chờ 1 giờ giữa hai lần thử cũng không giữ thread nào. Retry ngắn trong một lần gọi HTTP thì vẫn để `Microsoft.Extensions.Http.Resilience` trong activity lo.

::: details Câu hỏi thường gặp
- How do you configure retries for a Durable activity?
- Retry activity trong Durable khai báo thế nào?
- What happens when all retry attempts fail?
- Hết lượt retry thì xử lý compensation ra sao?
- Retry policy của Durable khác retry HTTP trong activity thế nào?
:::

## 7. Các pattern của Durable Functions {#patterns}

**Mục này đi qua sáu pattern của Durable Functions: chaining, fan-out/fan-in, async HTTP API, monitor, chờ người duyệt có hạn chót, và durable entities.**

::: details Câu hỏi thường gặp
- What are the common Durable Functions patterns?
- Durable Functions có những pattern nào?
- Which Durable pattern fits a payout waiting for a bank webhook?
- Khi nào dùng fan-out/fan-in, khi nào dùng monitor?
:::

### Pattern chaining: các bước nối tiếp {#chaining}

**Với chaining, orchestrator chạy các bước nối tiếp, kết quả bước trước có thể làm đầu vào cho bước sau.**

::: details Câu hỏi thường gặp
- What is function chaining in Durable Functions?
- Pattern chaining là gì?
- Truyền kết quả bước trước sang bước sau thế nào?
:::

### Pattern fan-out/fan-in: chạy song song rồi gom kết quả {#fan-out-fan-in}

**Fan-out/fan-in lên lịch nhiều activity rồi dùng `Task.WhenAll` để chờ kết quả, chẳng hạn đối soát nhiều payout song song.**

::: details Câu hỏi thường gặp
- What is fan-out/fan-in in Durable Functions?
- Fan-out/fan-in là gì?
- Chạy nhiều activity song song rồi gom kết quả thế nào?
:::

### Pattern async HTTP API: trả 202 và URL trạng thái {#async-http-api}

**Với async HTTP API, starter trả `202 Accepted` và URL tra trạng thái.** Client dùng URL đó để theo dõi tiến độ và đọc kết quả khi instance hoàn thành.

::: details Câu hỏi thường gặp
- How does the async HTTP API pattern work?
- Pattern async HTTP API hoạt động thế nào?
- Why return 202 Accepted for a long-running operation?
- Client theo dõi tiến độ instance bằng gì?
:::

### Pattern monitor và eternal orchestration {#monitor}

**Monitor dùng durable timer giữa các lần kiểm tra, còn vòng lặp chạy lâu dùng `ContinueAsNew` để bắt đầu lại với history mới.** Với vòng lặp chạy lâu, `ContinueAsNew` mở lượt thực thi mới với cùng instance ID và bộ history mới. Truyền trạng thái cần giữ qua input.

::: details Câu hỏi thường gặp
- What is the monitor pattern in Durable Functions?
- Eternal orchestration là gì?
- What does ContinueAsNew do?
- ContinueAsNew giúp giới hạn history thế nào?
:::

### Pattern chờ người duyệt hoặc hết hạn {#human-interaction}

**Chờ người duyệt có hạn chót bằng cách đua `WaitForExternalEvent` với `CreateTimer` qua `Task.WhenAny`, rồi hủy task còn chờ.** Cách này giống ví dụ payout. Hủy task còn chờ sau khi chọn nhánh, đặc biệt là timer nếu event đến trước. [Durable timers](https://learn.microsoft.com/en-us/azure/azure-functions/durable/durable-functions-timers)

::: details Câu hỏi thường gặp
- How do you implement human approval with a timeout in Durable Functions?
- Chờ người duyệt có hạn chót viết thế nào?
- Why cancel the timer after the event arrives?
- Quên hủy timer thì chuyện gì xảy ra?
:::

### Durable entities: trạng thái nhỏ có ID riêng {#durable-entities}

**Durable entity giữ trạng thái nhỏ có ID riêng và xử lý tuần tự các thao tác trên trạng thái đó.** Ví dụ: bộ đếm theo tài khoản.

::: details Câu hỏi thường gặp
- What are Durable Entities?
- Durable entity là gì, dùng khi nào?
- How do entities handle concurrent operations?
- Entity có xử lý song song các thao tác không?
:::

## 8. Điều khiển instance đang chạy {#control-api}

**Client điều khiển instance đang chạy bằng bốn nhóm API: suspend/resume, terminate, raise event và đọc trạng thái.**

- **Tạm dừng hoặc chạy tiếp**: `SuspendInstanceAsync` / `ResumeInstanceAsync`. Tạm dừng hoặc tiếp tục xử lý orchestration.
- **Kết thúc**: `TerminateInstanceAsync`. Kết thúc instance. Activity đang chạy vẫn có thể hoàn thành.
- **Gửi chỉ dẫn**: `RaiseEventAsync`. Orchestrator cần chờ hoặc kiểm tra event tương ứng.
- **Xem trạng thái**: `GetInstanceAsync`. Đọc runtime status và custom status do `SetCustomStatus` đặt.

Suspend cũng để activity đang chạy tiếp tục. [Quản lý instance](https://learn.microsoft.com/en-us/azure/azure-functions/durable/durable-functions-instance-management)

::: details Câu hỏi thường gặp
- How do you suspend, resume or terminate a Durable instance?
- Tạm dừng hoặc kết thúc một instance đang chạy thế nào?
- Does terminating an instance stop running activities?
- Đọc trạng thái và custom status của instance bằng API nào?
:::

### Ánh xạ một lượt chạy AI agent lên Durable {#agent-run-mapping}

**Một agent run có thể là một instance, với activity gọi model và tool.** Giữa các bước, kiểm tra chỉ dẫn mới giữa các bước, và cập nhật custom status cho UI.

::: details Câu hỏi thường gặp
- How would you run an AI agent loop on Durable Functions?
- Ánh xạ một agent run lên Durable thế nào?
- Where do model and tool calls go in a Durable agent?
- Hiển thị tiến độ agent run lên UI bằng gì?
:::

### Audit nghiệp vụ khi dùng Durable {#audit}

**History phục vụ replay, nên audit nghiệp vụ (ai ra lệnh, lúc nào, vì sao) phải ghi riêng từ endpoint điều khiển hoặc activity.** Dùng khóa ổn định để tránh ghi trùng khi activity được chạy lại.

::: details Câu hỏi thường gặp
- Can Durable history be used as an audit log?
- History của Durable có dùng làm audit log được không?
- Where should business audit records be written?
- Tránh ghi trùng audit khi activity chạy lại thế nào?
:::

## 9. Mô hình replay tối giản {#mini-replay}

**Mô hình replay tối giản là một danh sách kết quả đã lưu: chạy lại code từ đầu, bước đã xong lấy kết quả cũ, bước mới thì được lên lịch.** Khi chạy lại code từ đầu, context trả các kết quả cũ cho bước đã xong. Khi gặp việc mới, runtime lên lịch và checkpoint. Durable thực tế đối chiếu thao tác với history của instance.

::: details Câu hỏi thường gặp
- Can you explain Durable replay with a simple model?
- Giải thích replay bằng mô hình đơn giản thế nào?
- How does the context return results of steps that already finished?
:::

## 10. Khi nào chọn Durable? {#trade-offs}

**Durable hữu ích khi workflow có nhiều bước, phải đợi lâu hoặc cần tiếp tục qua restart.** Đổi lại, orchestrator phải deterministic, deploy cần tính versioning, và nhiều bước làm tăng lượng dữ liệu history.

::: details Câu hỏi thường gặp
- When should you use Durable Functions?
- Khi nào nên chọn Durable Functions?
- What are the downsides of Durable Functions?
- Trade-off của Durable là gì?
:::

### Durable hay queue + worker? {#durable-vs-queue}

**Việc độc lập như gửi email thường chỉ cần queue và consumer idempotent; payout cần chờ xác nhận và hạn chót nên hợp Durable.** Payout còn phải theo dõi nhiều bước.

::: details Câu hỏi thường gặp
- Durable Functions or a plain queue and worker?
- Chọn Durable hay queue + worker?
- When is a queue consumer enough?
- Khi nào không cần Durable?
:::

### Các lựa chọn khác ngoài Durable: Temporal, Dapr Workflow, state machine {#other-engines}

**Temporal và Dapr Workflow cũng hỗ trợ workflow viết bằng code với replay.** Khi người dùng nghiệp vụ cần tự cấu hình bước và điều kiện chuyển ngay lúc chạy, cân nhắc state machine đọc định nghĩa từ dữ liệu.

::: details Câu hỏi thường gặp
- What are the alternatives to Durable Functions?
- Ngoài Durable còn engine workflow nào?
- Temporal và Dapr Workflow giống Durable ở điểm nào?
- When should business users configure workflows at runtime?
:::

## Câu hỏi phỏng vấn về Durable Functions {#interview}

### Isolated worker khác in-process thế nào? {#isolated-vs-in-process}

**Isolated chạy code trong process riêng. In-process nạp code vào Functions host.** [Mô hình worker](#isolated-worker)

::: details Câu hỏi thường gặp
- What is the difference between isolated worker and in-process in Azure Functions?
- Isolated worker khác in-process thế nào?
- How does the isolated worker communicate with the Functions host?
- Code .NET chạy cùng process với Functions host hay process riêng?
:::

### Durable sống sót qua restart thế nào? {#how-replay-works}

**Runtime lưu sự kiện rồi dùng history để chạy lại orchestrator và dựng lại tiến độ.** [History và replay](#replay)

::: details Câu hỏi thường gặp
- How do Durable Functions survive a restart?
- Durable sống sót qua restart thế nào?
- How does Durable Functions persist workflow progress?
- Worker restart giữa chừng thì orchestration có mất tiến độ không?
:::

### Vì sao orchestrator phải deterministic? {#why-deterministic}

**Cùng input và history phải dẫn code qua cùng chuỗi thao tác durable đã ghi.** [Quy tắc determinism](#determinism)

::: details Câu hỏi thường gặp
- Why must orchestrator code be deterministic?
- Vì sao code orchestrator phải deterministic?
- What happens if an orchestrator uses DateTime.Now?
- Orchestrator không deterministic thì lỗi gì?
:::

### Khi nào activity chạy lại? {#activity-idempotency-retry}

**Runtime có thể giao lại nếu chưa lưu kết quả. Retry policy cũng có thể tạo lần thử mới.** [Idempotency và retry](#activities)

::: details Câu hỏi thường gặp
- Can a Durable activity run twice?
- Activity có thể chạy hai lần không?
- How do retries work for Durable activities?
- Khi nào activity bị chạy lại, cần làm gì để an toàn?
:::

### Pause hoặc đổi hướng agent run thế nào? {#control-agent-run}

**Dùng Suspend và Resume để tạm dừng hoặc tiếp tục. Đổi hướng bằng một event mà orchestrator có đọc.** [Điều khiển instance](#control-api)

::: details Câu hỏi thường gặp
- How do you pause, resume or override a running agent workflow?
- Làm sao pause, resume một agent run đang chạy?
- How do you send new instructions to a running orchestration?
- Đổi hướng agent run giữa chừng thế nào?
:::

### Chờ người duyệt có hạn chót thế nào? {#human-in-the-loop-timeout}

**Chờ external event và timer, rồi chọn tín hiệu đến trước.** [Mẫu chờ có hạn](#human-interaction)

::: details Câu hỏi thường gặp
- How do you wait for human approval with a deadline in Durable Functions?
- Chờ người duyệt có hạn chót viết thế nào?
- How do you race an external event against a timer?
- Hết hạn mà chưa ai duyệt thì workflow làm gì?
:::

### Khi nào queue + worker là đủ? {#durable-vs-queue-worker}

**Khi một handler xử lý trọn công việc và không cần giữ tiến độ qua nhiều bước.** [Chọn Durable hay queue](#durable-vs-queue)

::: details Câu hỏi thường gặp
- When is a queue and worker enough instead of Durable Functions?
- Khi nào queue + worker là đủ?
- Durable Functions or a custom queue worker?
- Khi nào không nên dùng Durable?
:::

### Duyệt nhiều cấp và quay lại từ đầu thế nào? {#approval-reject-to-start}

**Lưu chỉ số cấp duyệt trong logic orchestrator. Khi từ chối, quay về cấp đầu sau khi nộp lại.** [Ví dụ duyệt chứng từ](#approval-example)

::: details Câu hỏi thường gặp
- How do you build a multi-level approval workflow that restarts on rejection?
- Duyệt nhiều cấp, từ chối thì quay về từ đầu viết thế nào?
- How does the orchestrator remember the current approval level?
- Chỉ số cấp duyệt được dựng lại khi replay thế nào?
:::

### Khi nào cần workflow cấu hình lúc chạy? {#durable-vs-low-code}

**Khi người dùng cần thay đổi bước và điều kiện chuyển qua cấu hình, cân nhắc state machine đọc định nghĩa từ dữ liệu.** [Các lựa chọn khác](#other-engines)

::: details Câu hỏi thường gặp
- When do you need a workflow configurable at runtime?
- Khi nào cần workflow cấu hình lúc chạy?
- Durable Functions or a data-driven state machine?
- Người dùng nghiệp vụ muốn tự đổi bước duyệt thì dùng gì?
:::

### Temporal và Dapr Workflow khác gì? {#temporal-dapr}

**Temporal có dịch vụ workflow riêng hoặc dịch vụ quản lý. Dapr Workflow phù hợp khi ứng dụng đã dùng Dapr.** [Các lựa chọn khác](#other-engines)

::: details Câu hỏi thường gặp
- How do Temporal and Dapr Workflow compare to Durable Functions?
- Temporal và Dapr Workflow khác gì Durable?
- When would you pick Dapr Workflow?
- Temporal có cần dịch vụ riêng không?
:::

### Cloudflare Durable Objects có vai trò gì? {#cf-durable-objects}

**Durable Objects cung cấp object có ID và storage gắn liền. Vai trò gần Durable Entities hơn. Cloudflare Workflows dùng để điều phối nhiều bước.**

::: details Câu hỏi thường gặp
- What are Cloudflare Durable Objects and how do they compare to Durable Functions?
- Cloudflare Durable Objects có vai trò gì?
- Are Durable Objects closer to Durable Entities or orchestrations?
- Cloudflare dùng gì để điều phối workflow nhiều bước?
:::

### Deploy khi còn instance đang chạy thì sao? {#orchestration-versioning}

**Thay đổi chuỗi thao tác durable có thể làm code mới lệch history cũ. Giữ phiên bản phù hợp cho các instance chưa hoàn thành.** [Versioning](#versioning)

::: details Câu hỏi thường gặp
- What happens when you deploy while orchestrations are still running?
- Deploy khi còn instance đang chạy thì sao?
- How do you version Durable orchestrations safely?
- Code mới lệch history cũ thì xử lý thế nào?
:::

## Tự kiểm tra: Durable Functions {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Orchestrator chờ webhook 24 giờ. Trong 24 giờ đó có thread nào bị giữ không? Function timeout 10 phút có cắt nó không?

   ::: details Đáp án
   Khoảng chờ durable không giữ thread và không tính vào function timeout. Timeout áp dụng cho từng lượt thực thi orchestrator và activity. Xem [Timeout](#timeouts) và [Chặng 2](#stage-checkpoint).
   :::

2. Vì sao orchestrator chạy lại từ đầu nhiều lần mà FakeBank không bị gọi nhiều lần?

   ::: details Đáp án
   Vì lời gọi bank nằm trong activity. Lúc replay, `await CallActivityAsync("SendToBank")` thấy `TaskCompleted` trong history và trả kết quả cũ, không gửi message chạy activity nữa. Xem [History và replay](#replay).
   :::

3. Vậy vì sao SendToBank vẫn phải idempotent?

   ::: details Đáp án
   Activity chạy theo message, at-least-once: crash sau khi bank đã chuyển tiền nhưng trước khi `TaskCompleted` được ghi thì activity chạy lại. Replay bảo vệ khỏi việc chạy lại *do replay*, không bảo vệ khỏi giao lại message. Xem [Activity chạy ít nhất một lần](#activities).
   :::

4. Orchestrator đọc DateTime.UtcNow: trước 12 giờ thì gọi activity A, sau đó thì gọi B. Chạy lúc 11:59, activity xong lúc 12:01. Chuyện gì xảy ra?

   ::: details Đáp án
   Lần 1 schedule A. Lần replay lúc 12:01 rẽ sang B, nhưng history ghi A: không khớp, instance lỗi non-deterministic (hoặc chạy sai). Dùng `context.CurrentUtcDateTime`. Xem [Determinism](#determinism).
   :::

5. Webhook của bank tới trước khi orchestrator chạy tới WaitForExternalEvent. Event có mất không?

   ::: details Đáp án
   Nếu instance đã tồn tại, event đến sớm được đệm cho tới khi `WaitForExternalEvent` chờ đúng tên. Event gửi tới ID chưa tồn tại bị bỏ. Trong ví dụ, starter và webhook cùng dùng ID theo payout. Xem [Ví dụ payout](#evolution).
   :::

6. Thắng event duyệt nhưng quên cts.Cancel(). Hậu quả?

   ::: details Đáp án
   Logic chạy đúng nhánh, nhưng timer vẫn còn: instance không Completed tới khi hết 48 giờ, status sai trên UI. Xem [Chờ người duyệt hoặc hết hạn](#human-interaction).
   :::
