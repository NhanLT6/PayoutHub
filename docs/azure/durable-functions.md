---
title: "Azure Functions và Durable Functions"
---

# Azure Functions và Durable Functions

<T>Azure Functions</T> chạy code khi có một trigger, chẳng hạn HTTP, timer hoặc message. Mỗi lần thực thi chịu giới hạn của hosting plan. <T>Durable Functions</T> là phần mở rộng cho workflow nhiều bước có thể chờ hàng giờ hoặc hàng ngày, kể cả qua lần khởi động lại worker.

Một **orchestration instance** là một lượt chạy workflow có ID riêng. **Orchestrator** điều phối các bước. **Activity** thực hiện công việc như gọi API hoặc ghi DB. Runtime lưu các sự kiện của instance vào **history**, rồi dùng <T>replay</T> để dựng lại tiến độ khi có việc mới.

Nếu mới học, hãy đi từ [ví dụ payout](#evolution) đến [replay](#replay), rồi đối chiếu hai quy tắc [determinism](#determinism) và [idempotency](#activities). Các phần sau mở rộng sang pattern, điều khiển instance và versioning.

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="dfInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker><marker id="dfOk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headOk" d="M0 0L10 5L0 10z"/></marker><marker id="dfBad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headBad" d="M0 0L10 5L0 10z"/></marker><marker id="dfAcc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề {#topic-map}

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

## 1. Azure Functions: trigger, host, isolated worker {#functions-basics}

**Một function là một method gắn một trigger; Functions host nghe nguồn sự kiện, gọi method đó, và tự thêm bớt instance theo tải.** Trigger phổ biến: HTTP, Timer (cron), Queue Storage, Service Bus. <T k="function binding">Binding</T> là input/output khai báo bằng attribute (đọc blob, ghi queue) thay cho code SDK.

```csharp
public class Ping
{
    [Function("Ping")]
    public HttpResponseData Run([HttpTrigger(AuthorizationLevel.Function, "get")] HttpRequestData req)
        => req.CreateResponse(HttpStatusCode.OK);
}
```

### Isolated worker: code chạy ở process riêng {#isolated-worker}

**Ở <T>isolated worker</T> model, code của bạn chạy trong một process .NET riêng, nói chuyện với Functions host qua <T>gRPC</T>; host không còn nạp DLL của bạn vào process của nó.**

```mermaid
flowchart LR
    S["Trigger<br/>HTTP, Timer, Service Bus"] --> H["Functions host<br/>process 1"]
    H <-- "gRPC" --> W["Worker của bạn<br/>process 2: .NET 10, DI, middleware"]
    classDef acc fill:#646cff24,stroke:#646cff,stroke-width:2px
    class W acc
```

- **Vì là process riêng**, bạn chọn version .NET (không bị khoá theo version của host), dùng DI, middleware, `IOptions` như app ASP.NET Core thường: `FunctionsApplication.CreateBuilder(args)` (hoặc `HostBuilder` kiểu cũ).
- **In-process model** (DLL chạy chung process với host, `[FunctionName]`, `IDurableOrchestrationContext`) đã hết hỗ trợ ngày **10/11/2026** theo thông báo của Microsoft. Code mới và bài phỏng vấn mặc định là isolated.
- Giá phải trả: thêm một bước gọi qua gRPC giữa hai process. Thường không đáng kể so với I/O.

### Giới hạn thời gian: một function không giữ được workflow dài {#timeouts}

**Mỗi lần chạy bị cắt khi vượt `functionTimeout`, nên một function không thể "ngồi chờ" webhook 24 giờ.** Số liệu theo docs Microsoft lúc viết; đặt trong `host.json`:

| Plan | Mặc định | Tối đa |
|---|---|---|
| Consumption | 5 phút | 10 phút |
| Flex Consumption, Premium, Dedicated | 30 phút | không giới hạn cứng |

- HTTP trigger còn bị giới hạn **230 giây** để trả response (load balancer của Azure), bất kể plan. Việc lâu hơn thì trả 202 rồi làm nền ([async HTTP API](#async-http-api)).
- Consumption scale về 0 khi rảnh, nên request đầu tiên sau đó chịu <T>cold start</T> (nạp process, JIT).

## 2. Vấn đề: workflow dài tự dựng {#problem}

**Một quy trình vừa nhiều bước vừa phải chờ (webhook, người duyệt, hạn chót) cần trạng thái sống lâu hơn mọi process, nên tự dựng thì trạng thái đó bị chia ra nhiều mảnh.** Ví dụ PayoutHub: approve payout, gọi FakeBank chuyển tiền, chờ webhook xác nhận tối đa 24 giờ; quá hạn thì đánh dấu Failed. Một agent run cũng cùng hình: gọi model, gọi tool, chờ người duyệt, lặp lại.

```text
POST /approve      → ghi Payouts.Status = Approved, đẩy message "send" vào queue
Worker             → nhận message, gọi FakeBank, ghi Status = SentToBank, SentAt
Webhook /bank      → tìm payout theo BankRef, ghi Status = Paid
Timer job (5 phút) → SELECT ... WHERE Status = SentToBank AND SentAt < now - 24h → Failed
Retry              → cột Attempts, NextAttemptAt, job khác quét để gửi lại
```

- **Luồng không nằm ở đâu cả**: muốn biết "sau SentToBank là gì" phải đọc bốn chỗ code. Thêm bước "chờ người duyệt nếu > 50 triệu" là sửa cả bốn.
- **Restart giữa hai dòng là rơi bước**: worker gọi FakeBank xong, chết trước khi ghi `SentToBank`; timer job không bao giờ thấy payout này, webhook tới thì không khớp trạng thái.
- **Mọi thứ phụ phải tự viết**: retry có backoff, timeout, correlation webhook với payout, trạng thái cho UI. Đây chính là [saga orchestration](/architecture/messaging#choreography-vs-orchestration) viết tay.

## 3. Ví dụ tiến hoá: từ bảng trạng thái tới code tuần tự {#evolution}

**Mỗi bước dưới đây chữa cái đau của bước trước; bước cuối là cùng quy trình viết thành một method async, framework lo phần "nhớ đang ở đâu".**

```mermaid
flowchart TB
    A["Bước 1: tự dựng<br/>queue + worker + bảng status + timer job"] -- "đau: luồng rải 4 chỗ, rơi bước khi restart" --> B
    B["Bước 2: một orchestrator viết tay<br/>bảng SagaState + switch theo Step"] -- "đau: vẫn tự lưu Step, tự hẹn giờ, tự retry" --> C
    C["Bước 3: Durable orchestrator<br/>await CallActivity, await WaitForEvent, CreateTimer"]
    C -. "vì sao sống qua restart?" .-> D["mục 4: history + replay"]
    classDef bad fill:#f43f5e24,stroke:#e5484d,stroke-width:1.5px
    classDef ok fill:#10b98124,stroke:#10b981,stroke-width:2px
    class A,B bad
    class C ok
```

Bước 2 là [process manager](/architecture/messaging#choreography-vs-orchestration): một `switch (saga.Step)` đọc từ DB, làm một bước, ghi `Step + 1`. Luồng đã về một chỗ, nhưng code là một state machine băm nhỏ. Bước 3 giữ cùng ý (một coordinator giữ trạng thái) mà viết như code thường. Đủ bốn file, chạy được trên isolated worker:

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

- **Ba loại function**: client (`[DurableClient]`, start và điều khiển instance), <T>orchestrator function</T> (`[OrchestrationTrigger]`, chỉ điều phối), <T>activity function</T> (`[ActivityTrigger]`, làm I/O thật).
- **Webhook gọi vào một HTTP function của ứng dụng.** `BankWebhook` dùng `RaiseEventAsync` để báo sự kiện cho instance đã được `ApprovePayout` tạo trước đó. [Webhook: nhận sự kiện qua HTTP](/aspnet-core/rest-api#webhook) · [Microsoft Learn về external events](https://learn.microsoft.com/en-us/azure/azure-functions/durable/durable-functions-external-events)
- **Webhook đến sớm**: nếu instance đã tồn tại, runtime có thể đệm event cho tới khi `WaitForExternalEvent` chờ đúng tên. Event gửi sai instance ID có thể bị bỏ và cùng một event có thể được giao nhiều lần. Với workflow cần xử lý từng event một lần, truyền ID sự kiện và khử trùng theo ID đó. [Microsoft Learn](https://learn.microsoft.com/en-us/azure/azure-functions/durable/durable-functions-external-events)
- Storage mặc định là connection `AzureWebJobsStorage`; chạy local dùng Azurite. Đổi backend cấu hình trong `host.json` (`extensions.durableTask`).

### Ví dụ quen thuộc: duyệt chứng từ nhiều cấp {#approval-example}

**Quy trình duyệt mà app back-office nào cũng có (người đề xuất, mỗi bước một người duyệt, đồng ý thì sang người kế, từ chối thì quay về từ đầu) viết thành một vòng `while` với một biến `i` = đang chờ người duyệt thứ mấy.** Biến `i` chính là cột "bước hiện tại" trong bảng theo dõi tự dựng; khác ở chỗ Durable tự lưu nó qua replay.

::: code-group

```csharp [ApprovalOrchestrator.cs]
using Microsoft.Azure.Functions.Worker;
using Microsoft.DurableTask;

namespace PayoutHub.Functions;

public record ApprovalRequest(string DocId, string ProposerId, string[] ApproverIds);
public record Decision(string ApproverId, bool Approved, string? Comment);
public record NotifyInput(string DocId, string UserId, int Step, Decision? LastDecision);

public static class ApprovalOrchestrator
{
    [Function(nameof(ApprovalOrchestrator))]
    public static async Task<string> Run([OrchestrationTrigger] TaskOrchestrationContext ctx)
    {
        ApprovalRequest req = ctx.GetInput<ApprovalRequest>()!;
        string docId = req.DocId;
        int i = 0;                                                    // đang chờ người duyệt thứ i
        Decision? last = null;                                        // quyết định vừa rồi, để ghi audit

        while (i < req.ApproverIds.Length)
        {
            string approverId = req.ApproverIds[i];
            ctx.SetCustomStatus(new { step = i, waitingFor = approverId });
            await ctx.CallActivityAsync(nameof(ApprovalActivities.NotifyApprover), new NotifyInput(docId, approverId, i, last));

            Decision d = await ctx.WaitForExternalEvent<Decision>("Decision");   // chờ người bấm nút
            last = d;
            i = d.Approved ? i + 1 : 0;                               // từ chối → về người duyệt đầu tiên

            if (!d.Approved)                                          // báo người đề xuất, chờ họ sửa và nộp lại
            {
                await ctx.CallActivityAsync(nameof(ApprovalActivities.NotifyApprover), new NotifyInput(docId, req.ProposerId, -1, d));
                await ctx.WaitForExternalEvent<string>("Resubmitted");
            }
        }

        await ctx.CallActivityAsync(nameof(ApprovalActivities.MarkApproved), new NotifyInput(docId, req.ProposerId, i, last));
        return "Approved";
    }
}
```

```csharp [ApprovalActivities.cs]
using Microsoft.Azure.Functions.Worker;

namespace PayoutHub.Functions;

// DocumentStore, Mailer: class của bạn, đăng ký trong Program.cs.
public class ApprovalActivities(DocumentStore docs, Mailer mailer)
{
    [Function(nameof(NotifyApprover))]
    public async Task NotifyApprover([ActivityTrigger] NotifyInput input)
    {
        await docs.AppendAuditAsync(input.DocId, input.Step, input.LastDecision); // audit nghiệp vụ: bảng của mình
        await mailer.SendAsync(input.UserId, $"Chứng từ {input.DocId} cần bạn xử lý");
    }

    [Function(nameof(MarkApproved))]
    public async Task MarkApproved([ActivityTrigger] NotifyInput input)
    {
        await docs.AppendAuditAsync(input.DocId, input.Step, input.LastDecision);
        await docs.SetStatusAsync(input.DocId, "Approved");          // bảng nghiệp vụ, cho báo cáo và màn hình
    }
}
```

```csharp [DecisionHttp.cs]
using System.Net;
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using Microsoft.DurableTask.Client;

namespace PayoutHub.Functions;

public static class DecisionHttp
{
    [Function("Decide")]
    public static async Task<HttpResponseData> Decide(
        [HttpTrigger(AuthorizationLevel.Function, "post", Route = "documents/{docId}/decision")] HttpRequestData req,
        string docId, [DurableClient] DurableTaskClient client)
    {
        Decision d = (await req.ReadFromJsonAsync<Decision>())!;   // thật: ApproverId lấy từ token, không tin body
        await client.RaiseEventAsync($"approval-{docId}", "Decision", d);
        return req.CreateResponse(HttpStatusCode.Accepted);
    }
}
```

:::

- Nút "Duyệt" / "Từ chối" trên UI chỉ gọi `RaiseEventAsync($"approval-{docId}", "Decision", ...)`; endpoint nên kiểm người bấm đúng là `waitingFor` (đọc từ `GetInstanceAsync`) trước khi gửi.
- Bị từ chối nhiều vòng thì history dài thêm mỗi vòng; vài vòng không sao, còn vòng lặp không giới hạn thì `ContinueAsNew` ([monitor](#monitor)).
- Muốn có hạn chót cho mỗi người duyệt thì đua event với timer như [human interaction](#human-interaction).

**Ánh xạ một tính năng workflow tự dựng sang Durable:**

| Tự dựng trong DB | Durable |
|---|---|
| Bảng định nghĩa workflow (các bước, ai duyệt, chuyển trạng thái) | Code C# của orchestrator (vòng `while`, `if`) |
| Bảng liên kết chứng từ ↔ workflow đang chạy | `instanceId`; đặt theo id nghiệp vụ (`approval-DOC-17`, `payout-123`) để tìm lại không cần bảng nối |
| Bảng theo dõi tiến độ (đang ở bước nào) | Bảng **History + Instances** trong storage, **dùng chung cho mọi instance** (không phải một DB mỗi instance), cộng `SetCustomStatus` cho UI |
| Job quét hạn chót, nhắc việc | Durable timer |

Độ linh hoạt suy ra từ một điểm: **workflow của Durable là code**.

- **Vì là code**, logic linh hoạt như C#: điều kiện theo số tiền, song song, vòng lặp, retry.
- **Vì là code**, nó cứng khi **người dùng nghiệp vụ phải tự định nghĩa workflow lúc chạy** (low-code: các bước và chuyển "duyệt / từ chối" lưu trong DB, consultant cấu hình cho từng khách). Đó là một state machine data-driven bạn tự dựng; đổi workflow Durable là deploy, kèm [versioning](#versioning) cho instance đang chạy.
- **Vì History là log kỹ thuật**, nó yếu cho báo cáo nghiệp vụ ("bao nhiêu chứng từ đang kẹt ở cấp 2"). Nguyên tắc: **Durable lo chạy, bảng nghiệp vụ của mình lo xem**: activity cập nhật `Payout.Status`, bảng audit; báo cáo query các bảng đó.

## 4. Cơ chế: event sourcing và replay {#replay}

**Durable không lưu biến cục bộ hay stack của orchestrator; nó lưu một danh sách sự kiện (history), và mỗi khi có tin mới thì chạy lại orchestrator từ dòng đầu, trả kết quả cũ từ history cho các `await` đã xong.** Đây là <T>Durable Task Framework</T> bên dưới Durable Functions. Theo payout ở mục 3 qua bốn chặng:

```mermaid
sequenceDiagram
    participant C as Client (ApprovePayout)
    participant Q as Control queue
    participant O as Orchestrator
    participant H as History table
    participant W as Work-item queue
    participant A as Activity SendToBank
    C->>Q: 1. ScheduleNewOrchestrationInstanceAsync → ExecutionStarted
    Q->>O: 2. lần chạy 1: chạy tới await đầu tiên
    O->>H: ghi ExecutionStarted, TaskScheduled(SendToBank)
    O->>W: message "chạy SendToBank"
    Note over O: unload khỏi memory, không giữ thread nào
    W->>A: 3. chạy activity (có thể trên máy khác)
    A->>Q: TaskCompleted + kết quả
    Q->>O: 4. lần chạy 2: replay từ đầu
    Note over O,H: await SendToBank lấy kết quả từ history, không gọi bank lần nữa
    O->>H: ghi TaskCompleted, chờ BankConfirmed + timer
```

Hình sequence và bốn chặng dưới đây dùng **Azure Storage** để minh họa: table lưu history và trạng thái, queue chuyển message, blob quản lý lease. <T>Task hub</T> là nơi backend giữ dữ liệu và công việc của các instance. Các backend khác, như **Durable Task Scheduler** hoặc MSSQL, có cách lưu và chuyển việc riêng. [Microsoft Learn](https://learn.microsoft.com/en-us/azure/azure-functions/durable/durable-functions-storage-providers)

### Chặng 1: start ghi một message, không chạy code ngay {#stage-start}

**`ScheduleNewOrchestrationInstanceAsync` chỉ đặt message `ExecutionStarted` vào control queue rồi trả về instance id; client không chờ orchestrator chạy.** Vì vậy HTTP starter trả 202 ngay. Đặt `InstanceId` bằng id nghiệp vụ (`payout-{id}`) thì webhook và UI tìm lại được instance mà không cần bảng map.

### Chặng 2: chạy tới await đầu, ghi history, unload {#stage-checkpoint}

**Khi orchestrator nhường lượt vì đang chờ một durable task, runtime checkpoint các sự kiện và việc mới cần lên lịch. Worker có thể giải phóng trạng thái trong bộ nhớ.** Trong lần chạy đầu của ví dụ, việc mới là lên lịch `SendToBank`.

```text
History sau lần chạy 1 (rút gọn)
#  Event                 Name
0  ExecutionStarted      PayoutOrchestrator   input = {PayoutId: 42, ...}
1  TaskScheduled         SendToBank
```

- Khoảng chờ 24 giờ không giữ thread và không tính vào `functionTimeout`. Trên Consumption, thời gian chờ đó không tính phí thực thi orchestrator. Mỗi lượt thực thi và mỗi activity vẫn chịu timeout của plan.
- Process chết lúc này cũng không sao: message vẫn nằm trong queue, history vẫn trong table.

### Chặng 3: activity chạy, kết quả quay về như một message {#stage-activity}

**Activity là function thường được kích hoạt bởi message trong work-item queue; xong thì kết quả thành message `TaskCompleted` gửi về control queue của instance.** Activity có thể chạy trên bất kỳ instance nào của app, nên fan-out ra nhiều máy là tự nhiên. Activity bị `functionTimeout` giới hạn như function thường.

### Chặng 4: replay, các await đã xong trả kết quả từ history {#stage-replay}

**Khi replay, runtime chạy lại orchestrator từ đầu và dùng history để dựng lại kết quả của các durable task.** Nếu activity đã hoàn thành, lời gọi nhận lại kết quả đã lưu. Nếu activity đã được lên lịch nhưng chưa hoàn thành, instance tiếp tục chờ. Khi code đi tới một bước mới, runtime có thể lên lịch việc mới ở checkpoint tiếp theo. [Microsoft Learn](https://learn.microsoft.com/en-us/azure/durable-task/common/durable-task-orchestrations)

<div class="fig">
<svg viewBox="0 0 780 342" role="img" aria-label="Ba lần chạy của cùng một orchestrator. Lần 1 do ExecutionStarted: lên lịch SendToBank, ghi TaskScheduled, dừng; hai dòng sau chưa tới. Lần 2 do TaskCompleted: dòng 1 lấy kết quả từ history, dòng 2 đăng ký chờ BankConfirmed, dừng. Lần 3 do EventRaised: dòng 1 và 2 lấy từ history, dòng 3 schedule MarkPayout. History lớn dần bên dưới mỗi cột.">
<!-- column 1 -->
<circle cx="30" cy="22" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="30" cy="22" r="12"/><text x="30" y="26.5" font-size="13" text-anchor="middle" font-weight="700" class="accT">1</text>
<text x="50" y="20" font-size="12.5" font-weight="600">Lần chạy 1</text><text x="50" y="35" font-size="10.5" class="muted mono">← ExecutionStarted</text>
<rect class="box" x="15" y="46" width="240" height="106" rx="8"/>
<text x="27" y="72" font-size="11.5" class="mono accT" font-weight="700">await Call("SendToBank")</text>
<text x="27" y="88" font-size="10" class="accT">lên lịch activity, ghi TaskScheduled</text>
<g style="opacity:.35"><text x="27" y="112" font-size="11.5" class="mono">await WaitEvent("BankConfirmed")</text><text x="27" y="132" font-size="11.5" class="mono">await Call("MarkPayout")</text></g>
<text x="15" y="176" font-size="11" font-weight="600" class="muted">History sau lần 1</text>
<rect class="boxAcc" x="15" y="184" width="240" height="22" rx="4"/><text x="25" y="199" font-size="10.5" class="mono">ExecutionStarted</text>
<rect class="boxAcc" x="15" y="210" width="240" height="22" rx="4"/><text x="25" y="225" font-size="10.5" class="mono">TaskScheduled SendToBank</text>
<!-- column 2 -->
<circle cx="285" cy="22" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="285" cy="22" r="12"/><text x="285" y="26.5" font-size="13" text-anchor="middle" font-weight="700" class="accT">2</text>
<text x="305" y="20" font-size="12.5" font-weight="600">Lần chạy 2</text><text x="305" y="35" font-size="10.5" class="muted mono">← TaskCompleted</text>
<rect class="box" x="270" y="46" width="240" height="106" rx="8"/>
<text x="282" y="68" font-size="11.5" class="mono muted">await Call("SendToBank")</text>
<text x="282" y="82" font-size="10" class="okT">lấy từ history, không gọi bank</text>
<text x="282" y="106" font-size="11.5" class="mono accT" font-weight="700">await WaitEvent("BankConfirmed")</text>
<text x="282" y="120" font-size="10" class="accT">đăng ký chờ + timer, dừng</text>
<g style="opacity:.35"><text x="282" y="136" font-size="11.5" class="mono">await Call("MarkPayout")</text></g>
<text x="270" y="176" font-size="11" font-weight="600" class="muted">History sau lần 2</text>
<rect class="box" x="270" y="184" width="240" height="22" rx="4"/><text x="280" y="199" font-size="10.5" class="mono muted">ExecutionStarted</text>
<rect class="box" x="270" y="210" width="240" height="22" rx="4"/><text x="280" y="225" font-size="10.5" class="mono muted">TaskScheduled SendToBank</text>
<rect class="boxAcc" x="270" y="236" width="240" height="22" rx="4"/><text x="280" y="251" font-size="10.5" class="mono">TaskCompleted SendToBank</text>
<!-- column 3 -->
<circle cx="540" cy="22" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="540" cy="22" r="12"/><text x="540" y="26.5" font-size="13" text-anchor="middle" font-weight="700" class="accT">3</text>
<text x="560" y="20" font-size="12.5" font-weight="600">Lần chạy 3</text><text x="560" y="35" font-size="10.5" class="muted mono">← EventRaised BankConfirmed</text>
<rect class="box" x="525" y="46" width="240" height="106" rx="8"/>
<text x="537" y="68" font-size="11.5" class="mono muted">await Call("SendToBank")</text>
<text x="537" y="92" font-size="11.5" class="mono muted">await WaitEvent("BankConfirmed")</text>
<text x="537" y="106" font-size="10" class="okT">cả hai lấy từ history</text>
<text x="537" y="126" font-size="11.5" class="mono accT" font-weight="700">await Call("MarkPayout")</text>
<text x="537" y="138" font-size="10" class="accT">lên lịch MarkPayout</text>
<text x="525" y="176" font-size="11" font-weight="600" class="muted">History sau lần 3</text>
<rect class="box" x="525" y="184" width="240" height="22" rx="4"/><text x="535" y="199" font-size="10.5" class="mono muted">ExecutionStarted</text>
<rect class="box" x="525" y="210" width="240" height="22" rx="4"/><text x="535" y="225" font-size="10.5" class="mono muted">TaskScheduled SendToBank</text>
<rect class="box" x="525" y="236" width="240" height="22" rx="4"/><text x="535" y="251" font-size="10.5" class="mono muted">TaskCompleted SendToBank</text>
<rect class="boxAcc" x="525" y="262" width="240" height="22" rx="4"/><text x="535" y="277" font-size="10.5" class="mono">EventRaised BankConfirmed</text>
<rect class="boxAcc" x="525" y="288" width="240" height="22" rx="4"/><text x="535" y="303" font-size="10.5" class="mono">TaskScheduled MarkPayout</text>
<!-- arrows between columns -->
<line class="lnMuted dash" x1="258" y1="94" x2="266" y2="94"/><line class="lnMuted dash" x1="513" y1="94" x2="521" y2="94"/>
<text x="390" y="332" font-size="11" text-anchor="middle" class="muted">history cho phép dựng lại tiến độ qua restart</text>
</svg>
<p class="fig-caption">Đậm = bước mới trong lượt này; xám = dùng kết quả đã có; mờ = chưa tới. Code rút gọn tên method. Tự hỏi: ở lần 3, nếu dòng 1 đọc <code>DateTime.UtcNow</code> và rẽ nhánh khác lần 1 thì history còn khớp không?</p>
</div>

- **Replay chỉ đúng nếu code đi đúng đường cũ**: chuỗi thao tác durable khi replay phải khớp với các thao tác đã được ghi trong history. Đây là gốc của [luật deterministic](#determinism).
- Vì history chỉ tăng, nên instance chạy rất nhiều vòng sẽ replay chậm dần: dùng [`ContinueAsNew`](#monitor) để bắt đầu lại với history rỗng.
- `context.IsReplaying` cho biết đang replay hay chạy thật; logger tạo từ `CreateReplaySafeLogger` dựa vào đó để không in lặp log.

## 5. Hệ quả 1: orchestrator phải deterministic {#determinism}

**Vì orchestrator được chạy lại nhiều lần và mỗi lần phải ra đúng chuỗi lệnh như lần trước, nên mọi giá trị thay đổi giữa các lần chạy phải lấy từ context (được ghi vào history), còn I/O thì đẩy vào activity.**

| Đừng viết trong orchestrator | Thay bằng | Vì sao |
|---|---|---|
| `DateTime.UtcNow` | `context.CurrentUtcDateTime` | giờ máy mỗi lần replay một khác; giờ của context lấy từ history |
| `Guid.NewGuid()`, `Random` | `context.NewGuid()` cho GUID, activity cho số ngẫu nhiên | replay cần nhận lại cùng giá trị |
| HTTP, DB, đọc file, đọc config thay đổi | `CallActivityAsync` | I/O chạy lại mỗi lần replay, và kết quả có thể khác |
| `Task.Delay`, `Thread.Sleep` | `context.CreateTimer` | timer bền được ghi vào history, sống qua restart |
| `Task.Run`, `ConfigureAwait(false)`, thread riêng | chỉ await task do context tạo | orchestrator chạy trên một thread do framework điều khiển |

- Chỉ áp cho **orchestrator**. Activity là code thường: gọi HTTP, DB, `DateTime.UtcNow` thoải mái.
- Vi phạm thường không báo lỗi lúc compile: instance rẽ nhánh khác lúc replay, báo lỗi non-deterministic hoặc treo. Package analyzer `Microsoft.DurableTask.Analyzers` cảnh báo sớm một số trường hợp.

### Versioning: đổi code khi instance đang chạy {#versioning}

**History ghi theo code cũ; deploy code mới thì instance đang chờ sẽ replay bằng code mới, và nếu thứ tự `await` đổi, history không còn khớp.** Payout đang chờ webhook 24 giờ thì deploy bản thêm `await CallActivity("CheckFraud")` trước `SendToBank`: lần replay tới, lệnh thứ nhất là `CheckFraud` nhưng history ghi `SendToBank`.

- **An toàn**: sửa code bên trong activity, thêm bước **sau** điểm mọi instance đang chờ (cẩn thận), sửa log.
- **Nguy hiểm**: đổi thứ tự, thêm, bớt `await`; đổi tên activity; đổi kiểu input/output.
- **Cách xử lý**: tạo orchestrator mới với tên mới (`PayoutOrchestratorV2`) cho instance mới, để bản cũ chạy hết; hoặc deploy song song sang task hub hoặc slot khác; hoặc chờ drain hết instance rồi mới deploy. Bản extension mới có hỗ trợ version cho orchestration (cấu hình version trong `host.json`, đọc `context.Version`); kiểm tra version package trước khi dựa vào.

## 6. Hệ quả 2: activity chạy ít nhất một lần {#activities}

**Activity được kích hoạt bằng message, và framework ghi "đã xong" sau khi activity chạy; process chết ở giữa thì message được giao lại và activity chạy lần nữa, nên activity là <T>at-least-once</T> và phải <T>idempotent</T>.** Đây là đúng luật của [message broker](/architecture/messaging#at-least-once), vì bên dưới chính là queue.

- **Gọi API ngoài**: gửi idempotency key ổn định (`PayoutId`), như `SendToBank` ở mục 3. Cách làm chi tiết: [idempotent consumer](/architecture/messaging#idempotent-consumer).
- **Ghi DB**: gán trạng thái (`Status = Paid`) thay vì cộng dồn; hoặc UNIQUE trên khoá nghiệp vụ.
- Orchestrator cũng có thể chạy một "lần chạy" hai lần (message giao lại), nhưng vô hại vì nó deterministic và không làm I/O.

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

## 7. Các pattern {#patterns}

**Mọi pattern dưới đây chỉ là cách sắp xếp ba loại task mà context tạo ra: activity, timer, external event.**

### Function chaining {#chaining}

**Các bước chạy nối tiếp, output bước trước là input bước sau.** Chính là payout ở mục 3: `SendToBank` → chờ → `MarkPayout`. Lợi so với nối các queue: luồng đọc được từ trên xuống, `try/catch` bao được nhiều bước.

### Fan-out/fan-in {#fan-out-fan-in}

**Tạo nhiều activity task trước rồi mới `await Task.WhenAll`, các activity chạy song song trên nhiều instance; kết quả gom lại khi tất cả xong.**

```csharp
var tasks = payouts.Select(p => context.CallActivityAsync<decimal>("CalcCommission", p)).ToList();
decimal[] amounts = await Task.WhenAll(tasks);   // durable: replay trả lại cả mảng từ history
await context.CallActivityAsync("WriteMonthlyReport", amounts.Sum());
```

- Một activity lỗi thì `await Task.WhenAll` ném **exception đầu tiên**, các task còn lại vẫn chạy xong; muốn biết hết lỗi thì xem từng task. Cơ chế: [exception trong `Task.WhenAll`](/runtime/async#async-exceptions).
- Fan-out hàng nghìn task làm history to: chia lô, hoặc gom bằng sub-orchestration (`CallSubOrchestratorAsync`).

### Async HTTP API {#async-http-api}

**Việc lâu hơn giới hạn HTTP thì endpoint start instance rồi trả 202 Accepted cùng URL hỏi trạng thái; client poll URL đó tới khi xong.** `client.CreateCheckStatusResponseAsync(req, instanceId)` tạo sẵn response đó (header `Location`, body có `statusQueryGetUri`, `sendEventPostUri`, `terminatePostUri`...). Đây là [202 Accepted](/aspnet-core/rest-api) có sẵn, không phải tự viết bảng job.

### Monitor và eternal orchestration {#monitor}

**Vòng lặp "kiểm tra, ngủ bằng durable timer, kiểm tra lại" thay cho timer job; chạy mãi thì gọi `ContinueAsNew` để bắt đầu lần mới với history rỗng.**

```csharp
var status = await context.CallActivityAsync<string>("GetBankStatus", payoutId);
if (status == "Pending" && context.CurrentUtcDateTime < deadline)
{
    await context.CreateTimer(context.CurrentUtcDateTime.AddMinutes(10), CancellationToken.None);
    context.ContinueAsNew(new PollInput(payoutId, deadline)); // không return giá trị: instance chạy lại từ đầu
}
```

Không `ContinueAsNew` mà lặp `while (true)` thì history tăng mãi, replay chậm dần và tốn storage.

### Human interaction: chờ người, có hạn chót {#human-interaction}

**Đua một external event với một durable timer bằng `Task.WhenAny`; bên nào xong trước quyết định nhánh, rồi huỷ bên còn lại.** Ví dụ: payout trên 50 triệu cần người duyệt trong 48 giờ, hoặc agent cần người đồng ý trước khi gọi tool nguy hiểm.

```mermaid
sequenceDiagram
    participant O as Orchestrator
    participant U as Người duyệt (UI)
    participant T as Durable timer 48h
    O->>T: CreateTimer(now + 48h, cts.Token)
    O->>O: WaitForExternalEvent Approval, await Task.WhenAny
    alt người duyệt trước
        U->>O: RaiseEventAsync(id, Approval, true)
        O->>T: cts.Cancel(), huỷ timer
    else hết 48h
        T->>O: timer fired
        Note over O: escalate hoặc tự từ chối
    end
```

- Code giống hệt đoạn chờ webhook ở [mục 3](#evolution): event và timer dùng chung một `CancellationTokenSource`.
- Không huỷ timer thì instance không chuyển sang Completed tới khi timer hết hạn.
- Có overload `WaitForExternalEvent<T>(name, timeout)` ném `TaskCanceledException` khi hết hạn, gọn hơn khi không cần nhánh riêng.

### Durable entities: biết là có {#durable-entities}

**Entity là một object nhỏ có id và state bền (vd hạn mức chi tiêu của một affiliate), nhận operation tuần tự từng cái một, nên không có race condition trên state đó.** Gọi từ orchestrator hoặc client bằng `SignalEntityAsync` / `CallEntityAsync`. Dùng khi cần một bộ đếm hay khoá phân tán nhỏ; đừng dựng cả domain bằng entity.

## 8. Điều khiển instance đang chạy: runtime cho AI agent {#control-api}

**Có đúng hai cách can thiệp vào một workflow đang chạy: bật công tắc framework có sẵn, hoặc gửi thư vào hộp thư của instance.** Công tắc (Suspend, Resume, Terminate) tác động lên cả instance, nên code orchestrator không phải viết gì. Thư (`RaiseEventAsync`) chỉ là một message nằm trong hộp thư, nên chỉ có tác dụng khi orchestrator đã viết sẵn **chỗ chờ thư** (`WaitForExternalEvent`); không có chỗ chờ thì không ai đọc.

Ví dụ: một agent trả lời ticket hỗ trợ, mỗi ticket là một instance `ticket-123`.

```mermaid
flowchart TB
    SW["Công tắc có sẵn<br/>Suspend · Resume · Terminate"] -. "tác động cả instance,<br/>orchestrator không viết gì" .-> I
    subgraph I["instance ticket-123"]
        direction LR
        R["Đọc ticket"] --> D["Soạn email nháp"] --> W{{"chờ thư Review"}} --> S["Gửi email"]
    end
    UI["UI: user sửa nháp, bấm Gửi"] -- "RaiseEventAsync(Review, nháp đã sửa)" --> W
    classDef wait fill:#f59e0b24,stroke:#f59e0b,stroke-width:2px
    class W wait
```

- **Override** = thư có nội dung. Orchestrator chờ thư `"Review"` sau bước soạn nháp; user sửa nháp trên UI, API gửi bản đã sửa làm payload của event; orchestrator gửi bản đó thay cho bản của model.
- **Redirect** (đổi mục tiêu giữa chừng): cách đơn giản nhất là **Terminate + start instance mới** với mục tiêu mới. Cách khó hơn: orchestrator kiểm tra thư `"Redirect"` giữa các bước (vòng lặp agent bên dưới).
- **Suspend tạm ngừng xử lý instance khi runtime nhận lệnh.** Activity đã chạy có thể tiếp tục và hoàn thành. Vì vậy, pause một agent run vẫn có thể để lời gọi model đã bắt đầu chạy xong. [Microsoft Learn](https://learn.microsoft.com/en-us/azure/azure-functions/durable/durable-functions-instance-management)

```csharp
string draft = await ctx.CallActivityAsync<string>("DraftEmail", ticket);
ctx.SetCustomStatus(new { step = "WaitingReview", draft });                     // UI đọc bản nháp từ đây
ReviewResult review = await ctx.WaitForExternalEvent<ReviewResult>("Review");    // chỗ chờ thư
string finalText = review.EditedDraft ?? draft;                                  // override: dùng bản user sửa
await ctx.CallActivityAsync("SendEmail", new SendEmailInput(ticket.Id, finalText));
// phía API: await client.RaiseEventAsync("ticket-123", "Review", new ReviewResult(editedDraft));
```

::: tip Một câu khi phỏng vấn
"Pause/resume/stop là công tắc có sẵn; override/redirect là thư gửi vào, nên workflow phải thiết kế sẵn chỗ chờ thư."
:::

| Động từ | API trên `DurableTaskClient` | Loại | Chuyện xảy ra |
|---|---|---|---|
| pause | `SuspendInstanceAsync(id, reason)` | công tắc | status `Suspended`; không xử lý message mới tới khi resume. Activity **đang chạy vẫn chạy xong**, kết quả chờ trong queue |
| resume | `ResumeInstanceAsync(id, reason)` | công tắc | xử lý các message đã dồn, chạy tiếp |
| stop | `TerminateInstanceAsync(id, ...)` | công tắc | status `Terminated`; activity đang chạy không bị huỷ, kết quả bị bỏ |
| override, redirect | `RaiseEventAsync(id, "Review", payload)` | thư | chỉ có tác dụng nếu orchestrator **có chờ hoặc kiểm tra** event đó; không thì event nằm yên |
| xem trạng thái | `GetInstanceAsync(id, getInputsAndOutputs: true)` | | `RuntimeStatus`, input/output, custom status do `context.SetCustomStatus` đặt |

Redirect kiểu "kiểm tra thư giữa các bước": orchestrator đăng ký chờ event một lần, rồi nhìn xem thư đã tới chưa **giữa hai bước**, không đứng chờ.

```csharp
Task<string> instruction = context.WaitForExternalEvent<string>("Redirect");
for (int step = 0; step < 20; step++)                       // trần số vòng của agent
{
    if (instruction.IsCompleted)                            // có thư mới giữa hai bước
    {
        state = state with { Goal = instruction.Result };   // redirect: đổi mục tiêu
        instruction = context.WaitForExternalEvent<string>("Redirect"); // chờ thư kế
    }
    context.SetCustomStatus(new { step, state.Goal });
    AgentStep next = await context.CallActivityAsync<AgentStep>("CallModel", state);
    if (next.IsFinal) return next.Answer;
    string output = await context.CallActivityAsync<string>("RunTool", next);
    state = state.With(next, output);
}
```

- Kiểm tra `IsCompleted` là deterministic: event đã nằm ở một vị trí cố định trong history, nên replay thấy đúng như lần đầu.
- Muốn dừng nhanh hơn một bước thì activity tự kiểm tra cờ huỷ (DB, cache) giữa các chunk.
- Agent chạy hàng trăm vòng thì `ContinueAsNew` mỗi N vòng, mang state tóm tắt sang lần mới.

### Agent run ánh xạ vào Durable {#agent-run-mapping}

**Một agent run là một quy trình nhiều bước có chờ người, nên nó khớp từng mảnh với Durable**: mỗi run một instance, mỗi lời gọi model hay tool một activity, bước rủi ro là chỗ chờ thư có hạn chót.

| Agent | Durable |
|---|---|
| Một agent run | Một orchestration instance (`instanceId` = run id) |
| Một lời gọi model, một tool call | Một activity (retry, chạy lại an toàn nhờ idempotency key) |
| Bước rủi ro cần người duyệt | External event + durable timer ([human interaction](#human-interaction)) |
| Operator pause, override | `SuspendInstanceAsync`, `RaiseEventAsync` |
| Audit từng bước | Activity `WriteAudit` append-only ([audit](#audit)) |

Ví dụ agent xử lý yêu cầu hoàn tiền: đọc yêu cầu → model lập kế hoạch → tool tra đơn hàng trong ERP → số tiền vượt ngưỡng thì **chờ người duyệt** (có hạn chót, quá hạn thì từ chối) → tool hoàn tiền (idempotency key = id yêu cầu) → báo cáo. Mỗi mũi tên là một `await`; nếu process chết lúc đang chờ duyệt 2 ngày, replay đưa run về đúng chỗ đó. Luật an toàn cho bước tiền: [AI đề xuất, code chặn, người duyệt](/ai/llm-tools#high-risk-actions).

### Audit: history không phải audit log {#audit}

**History là log thực thi của framework (sự kiện kỹ thuật, input/output serialize), có thể bị purge, không ghi ai ra lệnh; <T>audit log</T> nghiệp vụ phải do bạn ghi.**

- **Bước của agent**: một activity `WriteAudit` append-only sau mỗi bước (instance id, bước, tool, tóm tắt kết quả, `context.CurrentUtcDateTime`). Activity có thể chạy lại, nên audit cần khoá chống trùng (`InstanceId + Step`).
- **Lệnh của người**: endpoint pause/override ghi "ai, lệnh gì, lý do" **trước** khi gọi `SuspendInstanceAsync` / `RaiseEventAsync`; `reason` của Suspend chỉ là chuỗi, không phải danh tính.
- History chứa input/output nguyên bản (prompt, dữ liệu khách): cân nhắc PII, đặt chính sách `PurgeInstanceAsync` sau N ngày.

## 9. Tự làm lại bản mini {#mini-replay}

**Replay chỉ cần hai thứ: một danh sách kết quả đã lưu, và một context trả kết quả theo thứ tự hoặc báo "dừng ở đây".** Pseudo-code khoảng 15 dòng:

```csharp
class MiniContext(List<object> history)
{
    int _next;                                            // await thứ mấy trong lần chạy này
    public Task<T> CallActivity<T>(Func<T> activity)
    {
        if (_next < history.Count)                        // đã có trong history: trả kết quả cũ
            return Task.FromResult((T)history[_next++]);
        throw new Suspend(() => activity()!);             // chưa có: dừng orchestrator ở đây
    }
}

while (true)                                              // driver
{
    try { var result = await orchestrator(new MiniContext(history)); Save(result); break; }
    catch (Suspend s) { history.Add(s.Run()); SaveHistory(history); } // chạy activity, lưu, replay từ đầu
}
```

Bản thật không throw: nó trả một task chưa hoàn thành để orchestrator "treo" ở `await`, rồi bỏ cả lần chạy đó; activity chạy ở máy khác qua queue thay vì gọi trực tiếp. Nhưng luật thì y hệt: đổi thứ tự `CallActivity` giữa hai lần chạy là `history[_next]` trả nhầm kết quả.

## 10. Biến thể và trade-off {#trade-offs}

**Durable đổi "tự viết state, retry, timer, status" lấy "tuân luật replay và gắn với Azure Functions".**

- **Vì history + replay lưu sẵn mọi bước**, nên state, retry có backoff, timer dài, trạng thái cho UI, pause/resume đều có sẵn; so với `Channel` + `BackgroundService` của PayoutHub (M4), mất process là mất việc đang làm dở, còn Durable thì chạy tiếp.
- **Vì code được replay**, mỗi dev phải thuộc luật deterministic, deploy phải tính [versioning](#versioning), debug khó hơn (breakpoint dừng nhiều lần cho cùng một dòng).
- **Vì backend Azure Storage poll queue và ghi table cho từng sự kiện**, chi phí storage transaction tăng theo số bước, kể cả lúc rảnh; với throughput cao, đo tải thực tế rồi so sánh các backend. Netherite kết thúc hỗ trợ ngày 31/03/2028. [Microsoft Learn](https://learn.microsoft.com/en-us/azure/azure-functions/durable/durable-functions-storage-providers)
- **Vì API gắn với Durable Task Framework**, đổi cloud nghĩa là viết lại orchestrator.

**Khi nào không dùng:**

- Việc một bước, ngắn: một Service Bus trigger + consumer [idempotent](/architecture/messaging#idempotent-consumer) là đủ, rẻ hơn và throughput cao hơn.
- Rất nhiều event đơn giản (telemetry, click): mỗi event một instance là lãng phí history.
- Cần chạy ngoài Azure Functions hoặc nhiều ngôn ngữ trên nhiều cloud: Temporal, Dapr Workflow ([engine khác](#other-engines)), hoặc **MassTransit saga** (state machine trên broker, không replay code). Talksum (API TypeScript) muốn cùng ý thì Durable Functions có SDK JavaScript/TypeScript, hoặc Temporal.

### Một câu hỏi để chọn: Durable hay queue + worker {#durable-vs-queue}

**Câu hỏi duy nhất: việc này có nhiều bước và phải nhớ đang ở bước nào qua một thời gian dài (chờ người, chờ webhook, chờ hết hạn) không?** Vì Durable bán đúng một thứ là "nhớ đang ở đâu", nên không cần nhớ thì nó chỉ thêm luật mà không thêm giá trị.

- **Không** → queue + worker. Ví dụ email xác nhận đơn hàng: một message, một handler [idempotent](/architecture/messaging#idempotent-consumer), xong là quên.
- **Có** → Durable. Ví dụ payout: gửi sang bank, chờ webhook tối đa 24 giờ không thì huỷ, user được pause giữa chừng.

Tự dựng cái "có" bằng queue nghĩa là logic của **một** quy trình rải ra 4–5 chỗ, so với một function đọc từ trên xuống:

```text
bảng Payouts.Status                ← "đang ở bước nào"
endpoint webhook                   ← tìm dòng theo BankRef, đẩy bước kế vào queue
job định kỳ                        ← quét dòng quá hạn 24h → Failed
cột Attempts, NextAttemptAt        ← retry
cột IsPaused + mọi worker kiểm nó  ← pause
```

Cái giá của Durable, cũng suy ra từ replay: luật [deterministic](#determinism); [versioning](#versioning) instance đang chạy (deploy đổi thứ tự bước trong lúc một instance chờ 2 ngày → replay không khớp history); debug khó hơn; gắn với Azure.

### Engine khác: Temporal, Dapr, tự dựng, Medusa, Cloudflare {#other-engines}

**Mọi engine workflow chọn một trong hai cách nhớ "đang ở đâu": replay code trên history (Durable, Temporal, Dapr Workflow), hoặc lưu trạng thái của một đồ thị bước khai báo trước (Medusa, state machine tự dựng).** Cách thứ nhất cho viết code thường nhưng bắt tuân luật replay; cách thứ hai dễ nhìn, dễ cho người dùng cấu hình, nhưng logic bị gò vào đồ thị.

| Engine | Mô hình | Dùng khi | Tránh khi |
|---|---|---|---|
| **Temporal** | Như Durable: workflow code + activity + history replay + deterministic. Server riêng, tự host hoặc Temporal Cloud; có SDK .NET | Quy trình dài, quan trọng, khối lượng lớn; không muốn gắn Azure; nhiều ngôn ngữ | Team nhỏ, việc đơn giản: phải vận hành một cluster |
| **Dapr Workflow** | Cùng mô hình lập trình như Durable, chạy trong sidecar Dapr (cạnh các building block state, pub/sub, service invocation) | Đã chạy Kubernetes + Dapr, đa cloud | Không có K8s hay Dapr |
| **Tự dựng trên DB** | State machine data-driven: bảng bước, bảng chuyển trạng thái | Ít bước; workflow do người dùng cấu hình; cần báo cáo nghiệp vụ mạnh | Nhiều timer, retry, pause |
| **Medusa workflows** (framework commerce JS) | Đồ thị bước khai báo trước, mỗi bước có compensation (saga) | Commerce trên Medusa | Logic rẽ nhánh phức tạp |

- **Medusa vs Durable/Temporal**: theo tài liệu Medusa, hàm dựng workflow chỉ chạy một lần để **dựng đồ thị**, nên rẽ nhánh dùng `when(...)` thay vì `if` thường; đổi lại mỗi bước khai báo sẵn compensation, lỗi thì tự chạy ngược. Durable/Temporal là code thường + replay, compensation tự viết bằng `try/catch`.
- **Cloudflare Durable Objects ≠ Azure Durable Functions**, trùng chữ "Durable". CF Durable Object là **một object có ID và storage gắn liền**, xử lý request lần lượt từng cái (phòng chat, bộ đếm, rate limiter). Azure Durable Functions là **điều phối workflow bằng replay**. Bản tương ứng của Azure Durable Functions bên Cloudflare là **Cloudflare Workflows**; thứ của Azure gần CF Durable Objects nhất là [Durable Entities](#durable-entities).
- **Giữ khả năng đổi engine**: logic nghiệp vụ nằm trong service thường (activity chỉ gọi service), orchestrator chỉ sắp thứ tự lời gọi. **Đừng** dựng một interface che mọi engine: luật replay mỗi engine khác nhau, nên abstraction đó rò rỉ và là over-engineering.

## Câu hỏi phỏng vấn {#interview}

### Isolated worker và in-process khác nhau thế nào? <Badge type="warning" text="hay bị hỏi" /> {#isolated-vs-in-process}

::: tip Trả lời nhanh
In-process: DLL của bạn chạy chung process với Functions host, phải dùng đúng version .NET host hỗ trợ. Isolated: code chạy ở process .NET riêng, nói chuyện với host qua gRPC; chọn phiên bản .NET được Azure Functions hỗ trợ, có DI, middleware, `FunctionsApplication.CreateBuilder` như ASP.NET Core. In-process đã hết hỗ trợ ngày 10/11/2026. Xem [isolated worker](#isolated-worker).
:::

::: details Câu trả lời mẫu (English)
- In-process: my assembly is loaded into the host process, so I'm tied to the host's .NET version and its dependencies.
- Isolated worker: my code runs in its own .NET process; the host talks to it over gRPC.
- Benefits: pick any supported .NET version, normal DI and middleware, no assembly conflicts with the host.
- Cost: an extra hop between processes, usually negligible next to I/O.
- In-process support ended on 10 November 2026, so isolated is the default for anything new.
:::

::: warning Bẫy & follow-up
**"Durable Functions dùng API nào ở isolated?"**

`TaskOrchestrationContext`, `DurableTaskClient`, package `Microsoft.Azure.Functions.Worker.Extensions.DurableTask`. `IDurableOrchestrationContext` là API của in-process: nói nhầm là lộ chưa dùng bản mới.

**"Function chạy được bao lâu?"**

Consumption: mặc định 5 phút, tối đa 10. HTTP còn giới hạn 230 giây cho response. Vì vậy workflow dài phải dùng Durable hoặc queue. Xem [giới hạn thời gian](#timeouts).
:::

### Durable Functions sống sót qua restart thế nào? <Badge type="warning" text="câu under the hood" /> {#how-replay-works}

::: tip Trả lời nhanh
Event sourcing + replay. Mỗi `await` trên activity, timer, event được ghi thành sự kiện trong history (mặc định Azure Storage table), rồi orchestrator bị unload. Có kết quả mới thì orchestrator chạy lại từ đầu; các `await` đã xong trả kết quả từ history thay vì chạy lại, tới chỗ chưa có thì ghi sự kiện mới và dừng. Không lưu stack hay biến cục bộ. Xem [cơ chế replay](#replay).
:::

::: details Câu trả lời mẫu (English)
- The framework never persists the call stack; it persists an append-only history of events.
- At each await on a durable task it records e.g. TaskScheduled, sends a message to run the activity, and unloads the orchestrator.
- When the result arrives, the orchestrator replays from the top; completed awaits are satisfied from history, so the bank isn't called again.
- When it reaches a task with no result yet, it records new events and suspends again.
- Waiting 24 hours costs no thread and no compute; a crash just means the next message triggers another replay.
:::

::: warning Bẫy & follow-up
**"Vậy history có lớn mãi không?"**

Có, nếu orchestrator lặp mãi. Dùng `ContinueAsNew` để bắt đầu lượt thực thi mới với cùng instance ID và history mới. Xem [monitor](#monitor).

**"Orchestrator chạy bao nhiêu lần?"**

Mỗi lần có message mới là một lần replay từ đầu, nên một dòng log thường bị in nhiều lần: dùng `CreateReplaySafeLogger`.
:::

### Vì sao code orchestrator phải deterministic? <Badge type="warning" text="câu senior" /> {#why-deterministic}

::: tip Trả lời nhanh
Vì orchestrator được replay nhiều lần và runtime đối chiếu các thao tác durable với history. Giá trị đổi giữa các lần chạy (giờ máy, `Guid.NewGuid`, kết quả HTTP) làm code rẽ nhánh khác, history không khớp. Dùng `context.CurrentUtcDateTime`, `context.NewGuid()`, `context.CreateTimer`; mọi I/O vào activity. Xem [deterministic](#determinism).
:::

::: details Câu trả lời mẫu (English)
- Replay re-executes the orchestrator from the start and matches each durable call against the recorded history, in order.
- Anything that differs between runs breaks that: DateTime.UtcNow, Guid.NewGuid, random, direct HTTP or DB calls.
- Replacements: context.CurrentUtcDateTime and context.NewGuid provide replay-safe values; CreateTimer instead of Task.Delay.
- All I/O goes into activities, which are normal code and run once per attempt, not on every replay.
- The Durable analyzers package flags some violations at build time.
:::

::: warning Bẫy & follow-up
**"Đọc config trong orchestrator được không?"**

Không an toàn nếu config đổi được lúc chạy: hai lần replay đọc hai giá trị. Đọc trong activity hoặc truyền vào input.

**"Activity có phải deterministic không?"**

Không. Activity là code thường; luật chỉ áp cho orchestrator. Activity cần **idempotent**, đó là luật khác. Xem [activity](#activities).
:::

### Activity có thể chạy hai lần không? Retry thế nào? <Badge type="warning" text="câu senior" /> {#activity-idempotency-retry}

::: tip Trả lời nhanh
Có. Activity chạy theo message, at-least-once: crash sau khi làm xong nhưng trước khi kết quả được ghi thì activity chạy lại. Nên activity phải idempotent: idempotency key khi gọi API ngoài (`PayoutId`), gán trạng thái thay vì cộng dồn, UNIQUE trên khoá nghiệp vụ. Retry khai báo bằng `TaskOptions.FromRetryPolicy(new RetryPolicy(...))` ở chỗ gọi; hết lượt thì `TaskFailedException` lên orchestrator để chạy compensation. Xem [activity](#activities), [retry](#retry).
:::

::: details Câu trả lời mẫu (English)
- Durable runs on queues, so activities are at-least-once, exactly like a message consumer.
- I make them idempotent: a stable idempotency key for external calls, set-status instead of increment, unique constraints.
- Retry is declared at the call site with a RetryPolicy: attempts, first interval, backoff coefficient.
- Waits between retries are durable timers, so a one-hour backoff holds no thread.
- When retries are exhausted the orchestrator gets a TaskFailedException and runs compensation, saga-style.
:::

::: warning Bẫy & follow-up
**"Retry policy có làm activity idempotent không?"**

Không, ngược lại: retry là thêm lý do để chạy lại. Idempotent vẫn là việc của activity.

**"Retry bằng Polly trong activity hay bằng Durable?"**

Lỗi tạm thời ngắn (vài trăm ms) trong một lời gọi HTTP: Polly / `Http.Resilience` trong activity. Chờ lâu giữa các lần thử, hoặc cần thấy lượt thử trong history: retry policy của Durable.
:::

### Làm sao để pause, resume, override một agent run đang chạy? <Badge type="warning" text="câu của vị trí" /> {#control-agent-run}

::: tip Trả lời nhanh
Pause/resume/stop là công tắc có sẵn; override/redirect là thư gửi vào, nên workflow phải thiết kế sẵn chỗ chờ thư. Agent run là một orchestrator instance. Công tắc: `SuspendInstanceAsync` / `ResumeInstanceAsync` / `TerminateInstanceAsync`, code orchestrator không viết gì. Thư: `RaiseEventAsync(id, "Review", nháp đã sửa)`, orchestrator phải có `WaitForExternalEvent` chờ hoặc kiểm tra nó giữa hai bước; redirect đơn giản nhất là Terminate rồi start instance mới. Trạng thái: `GetInstanceAsync` + `SetCustomStatus`. Audit: activity append-only mỗi bước + ghi ai ra lệnh ở endpoint điều khiển. Xem [điều khiển instance](#control-api).
:::

::: details Câu trả lời mẫu (English)
- I'd model each agent run as one orchestration; the instance id is the run id.
- Pause and resume map to SuspendInstanceAsync and ResumeInstanceAsync; messages queue up while suspended.
- Override or redirect is an external event: the orchestrator registers WaitForExternalEvent once and checks it between steps.
- Status for the UI comes from GetInstanceAsync plus SetCustomStatus with the current step.
- Audit is my own append-only table: one row per step from an activity, and one row per operator command with who and why.
- Honest framing: I haven't run Durable in production; this is how I'd map the mechanism to the requirement.
:::

::: warning Bẫy & follow-up
**"Pause có dừng ngay lời gọi model đang chạy không?"**

Suspend tạm ngừng xử lý orchestration khi runtime nhận lệnh. Activity đang chạy vẫn có thể hoàn thành. Muốn cắt nhanh hơn thì activity tự kiểm tra cờ huỷ giữa các chunk.

**"Terminate thì sao?"**

Instance thành `Terminated`, nhưng activity đang chạy không bị huỷ; tác dụng phụ (đã gọi tool) vẫn xảy ra. Cần compensation riêng.

**"Sao không đọc history làm audit?"**

History là log kỹ thuật, có thể purge, không có danh tính người ra lệnh. Xem [audit](#audit).
:::

### Chờ người duyệt nhưng có hạn chót, viết thế nào? {#human-in-the-loop-timeout}

::: tip Trả lời nhanh
`WaitForExternalEvent<T>("Approval", cts.Token)` và `CreateTimer(context.CurrentUtcDateTime.AddHours(48), cts.Token)`, rồi `await Task.WhenAny`. Bên nào thắng quyết định nhánh; gọi `cts.Cancel()` để huỷ bên còn lại, nếu không instance không Completed được tới khi timer hết. UI gửi quyết định bằng `RaiseEventAsync`. Xem [human interaction](#human-interaction).
:::

::: details Câu trả lời mẫu (English)
- Race an external event against a durable timer with Task.WhenAny.
- Both share one CancellationTokenSource; I cancel after the race so the timer doesn't keep the instance alive.
- Use context.CurrentUtcDateTime for the deadline, never DateTime.UtcNow.
- The approval UI calls RaiseEventAsync with the instance id; an event that arrives early is buffered, not lost.
- On timeout: escalate or auto-reject, and write an audit row either way.
:::

::: warning Bẫy & follow-up
**"Dùng `Task.Delay(48h)` được không?"**

Dùng `context.CreateTimer`. Timer này được runtime theo dõi qua restart. `Task.Delay` tạo task ngoài cơ chế durable và vi phạm ràng buộc của orchestrator.

**"Người duyệt bấm hai lần?"**

Lần hai là event thứ hai, không ai chờ thì nằm yên; nhưng endpoint nên kiểm tra trạng thái instance và idempotent theo id quyết định.
:::

### Durable Functions hay queue + worker tự viết? <Badge type="warning" text="câu trade-off" /> {#durable-vs-queue-worker}

::: tip Trả lời nhanh
Một câu hỏi: có nhiều bước và phải nhớ đang ở bước nào qua thời gian dài không? Không (vd email xác nhận đơn hàng): Service Bus trigger + consumer idempotent. Có (vd payout chờ webhook 24h, user được pause), nhiều bước, có chờ (webhook, người, hạn chót), cần trạng thái và retry dài: Durable, vì state, timer, retry, status API có sẵn. Giá: luật deterministic, versioning, chi phí storage, gắn với Azure. Thẳng thắn: chưa chạy Durable ở production; PayoutHub dùng `Channel` + `BackgroundService` và thấy rõ chỗ nó mất việc khi restart. Xem [một câu hỏi để chọn](#durable-vs-queue).
:::

::: details Câu trả lời mẫu (English)
- In my learning project the background work is a Channel plus a BackgroundService: simple, but a restart loses in-flight work and there's no timer or status.
- A hand-rolled multi-step flow needs a queue, a status table, a timer job and webhook correlation; state ends up in four places.
- Durable gives me that as plain sequential code: state, durable timers, retries, a status endpoint.
- Costs: determinism rules, careful versioning of in-flight instances, storage transactions per step, lock-in to the Durable Task model.
- For single-step, high-volume events I'd still use a plain Service Bus trigger with an idempotent handler.
- I haven't run Durable in production; this is the mechanism and trade-off as I understand it.
:::

::: warning Bẫy & follow-up
**"Ngoài Azure thì dùng gì?"**

Temporal (cùng ý replay), Dapr Workflow (dựng trên Durable Task), MassTransit saga (state machine trên broker).

**"Durable có thay được Service Bus không?"**

Không thay; bên dưới nó cũng là queue. Durable là lớp điều phối, Service Bus vẫn là kênh giữa các service.
:::

### Viết workflow duyệt nhiều cấp, từ chối thì quay về từ đầu, bằng Durable thế nào? <Badge type="warning" text="câu thực tế" /> {#approval-reject-to-start}

::: tip Trả lời nhanh
Một orchestrator, một vòng `while` với `int i` = đang chờ người duyệt thứ mấy. Mỗi vòng: activity `NotifyApprover` (gửi mail, ghi audit), `Decision d = await ctx.WaitForExternalEvent<Decision>("Decision")`, rồi `i = d.Approved ? i + 1 : 0`. Nút trên UI gọi `RaiseEventAsync("approval-{docId}", "Decision", ...)`. Instance id theo id chứng từ; trạng thái cho UI bằng `SetCustomStatus`; báo cáo đọc bảng nghiệp vụ do activity cập nhật. Xem [ví dụ duyệt chứng từ](#approval-example).
:::

::: details Câu trả lời mẫu (English)
- One orchestration per document, instance id derived from the document id.
- A while loop with an index of the current approver; notify via an activity, then wait for a "Decision" external event.
- Approve moves the index forward; reject resets it to zero (optionally waiting for the proposer to resubmit).
- The UI button raises the event; the endpoint takes the approver id from the token and checks it matches who we're waiting for.
- Durable runs the flow; my own tables hold status and audit for reporting.
- Many reject cycles grow history, so I'd ContinueAsNew if the loop is unbounded.
:::

::: warning Bẫy & follow-up
**"Người duyệt cần hạn chót 48 giờ?"** Đua event với durable timer bằng `Task.WhenAny`, huỷ bên thua. Xem [human interaction](#human-interaction).

**"Khách hàng muốn tự cấu hình số bước và người duyệt?"** Danh sách người duyệt là input thì vẫn được; còn tự vẽ chuyển trạng thái lúc chạy thì Durable cứng, xem câu dưới.
:::

### Workflow tự dựng (low-code) hay Durable? {#durable-vs-low-code}

::: tip Trả lời nhanh
Durable workflow là **code**: logic linh hoạt như C#, nhưng đổi workflow là deploy + versioning. Khi người dùng nghiệp vụ hay consultant phải tự định nghĩa bước và chuyển "duyệt / từ chối" lúc chạy, thì cần state machine data-driven lưu trong DB, tự dựng. Báo cáo nghiệp vụ trong cả hai trường hợp đọc bảng của mình, không đọc History. Xem [ánh xạ sang Durable](#approval-example).
:::

::: details Câu trả lời mẫu (English)
- Durable workflows are code, so they're as flexible as C# but change only through deployments, with versioning for in-flight instances.
- If business users configure steps and transitions at runtime, that's a data-driven state machine stored in the database; I'd build that, not force Durable.
- Mapping: workflow definition table ↔ orchestrator code; item-to-workflow link ↔ instance id; progress table ↔ Durable history plus custom status.
- Durable history is a technical log, so reporting stays on my own status and audit tables either way.
:::

::: warning Bẫy & follow-up
**"Kết hợp được không?"** Được: state machine đọc định nghĩa từ DB để quyết bước kế, Durable lo phần chờ, timer, retry. Nhưng đó là hai lớp phải bảo trì; chỉ làm khi thật sự cần cả hai.
:::

### Ngoài Durable Functions còn engine nào? Temporal, Dapr Workflow khác gì? {#temporal-dapr}

::: tip Trả lời nhanh
Temporal cùng mô hình (workflow code + activity + replay history + deterministic), chạy trên server riêng tự host hoặc Temporal Cloud, có SDK .NET: hợp quy trình dài, quan trọng, không gắn Azure; giá là vận hành cluster. Dapr Workflow dùng cùng mô hình lập trình, chạy trong sidecar Dapr: hợp khi đã có Kubernetes + Dapr. Tự dựng trên DB: ít bước, workflow do người dùng cấu hình. Xem [engine khác](#other-engines).
:::

::: details Câu trả lời mẫu (English)
- Same core idea in Temporal and Dapr Workflow: workflow as code, activities for I/O, history replay, determinism rules.
- Temporal: separate server, self-hosted or Temporal Cloud, polyglot SDKs including .NET; great for critical, high-volume, long-running flows, but I'd be operating a cluster.
- Dapr Workflow: runs in the Dapr sidecar alongside state, pub/sub and service invocation; fits if we're already on Kubernetes with Dapr.
- Graph-based engines (e.g. Medusa's) declare steps and compensations up front instead of replaying code.
- I keep business logic in plain services so the orchestrator is thin, but I wouldn't build one abstraction over all engines.
:::

::: warning Bẫy & follow-up
**"Viết một interface chung để đổi engine sau này?"** Không: luật replay và API khác nhau, abstraction sẽ rò rỉ. Giữ orchestrator mỏng là đủ.
:::

### Cloudflare Durable Objects có giống Azure Durable Functions không? {#cf-durable-objects}

::: tip Trả lời nhanh
Không, chỉ trùng chữ. CF Durable Object là một object có ID với storage gắn liền, xử lý request lần lượt (phòng chat, bộ đếm, rate limiter). Azure Durable Functions là điều phối workflow bằng replay. Bản tương ứng của Durable Functions bên Cloudflare là Cloudflare Workflows; thứ gần CF Durable Objects nhất bên Azure là Durable Entities. Xem [engine khác](#other-engines).
:::

::: details Câu trả lời mẫu (English)
- Cloudflare Durable Objects: a single-threaded, addressable object with its own storage; good for coordination like chat rooms, counters, rate limiters.
- Azure Durable Functions: workflow orchestration via event-sourced history and replay.
- Closest equivalents: Cloudflare Workflows for orchestration; Durable Entities on Azure for the stateful-object model.
:::

::: warning Bẫy & follow-up
**"Vậy dựng workflow bằng Durable Entities được không?"** Được về kỹ thuật nhưng sai công cụ: entity giữ state nhỏ, orchestrator mới là chỗ viết luồng nhiều bước.
:::

### Deploy code mới khi còn instance đang chạy thì sao? <Badge type="warning" text="câu senior" /> {#orchestration-versioning}

::: tip Trả lời nhanh
Instance đang chờ sẽ replay bằng code mới trên history cũ. Đổi thứ tự hoặc thêm bớt `await`, đổi tên activity, đổi kiểu input làm history không khớp, instance lỗi. Cách xử lý: orchestrator mới tên mới cho instance mới, để bản cũ chạy hết; deploy song song task hub hoặc slot khác; hoặc drain rồi deploy. Bản mới của extension có hỗ trợ version orchestration. Xem [versioning](#versioning).
:::

::: details Câu trả lời mẫu (English)
- In-flight instances replay with the new code against old history.
- Safe: changes inside activities, logging. Breaking: reordering or adding awaits, renaming activities, changing payload types.
- Options: a new orchestrator name for new instances while old ones drain; side-by-side deployment to a separate task hub or slot; or wait for drain.
- Newer extension versions add orchestration versioning support; I'd check the package version before relying on it.
- Long waits (24h webhooks, human approvals) make this a real deployment concern, so I'd plan it upfront.
:::

::: warning Bẫy & follow-up
**"Thêm một bước ở cuối có an toàn không?"**

Thường an toàn cho instance đang chờ ở bước trước: các `await` cũ vẫn khớp history, tới cuối thì chạy thêm bước mới. Rủi ro là khi bước mới chen vào chỗ mà instance đã đi qua. Cách chắc nhất: test bằng cách replay history thật của instance đang chạy.
:::

## Tự kiểm tra {#self-check}

::: details 1. Orchestrator chờ webhook 24 giờ. Trong 24 giờ đó có thread nào bị giữ không? Function timeout 10 phút có cắt nó không?
Khoảng chờ durable không giữ thread và không tính vào function timeout. Timeout áp dụng cho từng lượt thực thi orchestrator và activity.
:::

::: details 2. Vì sao orchestrator chạy lại từ đầu nhiều lần mà FakeBank không bị gọi nhiều lần?
Vì lời gọi bank nằm trong activity. Lúc replay, `await CallActivityAsync("SendToBank")` thấy `TaskCompleted` trong history và trả kết quả cũ, không gửi message chạy activity nữa.
:::

::: details 3. Vậy vì sao SendToBank vẫn phải idempotent?
Activity chạy theo message, at-least-once: crash sau khi bank đã chuyển tiền nhưng trước khi `TaskCompleted` được ghi thì activity chạy lại. Replay bảo vệ khỏi việc chạy lại *do replay*, không bảo vệ khỏi giao lại message.
:::

::: details 4. Orchestrator đọc DateTime.UtcNow: trước 12 giờ thì gọi activity A, sau đó thì gọi B. Chạy lúc 11:59, activity xong lúc 12:01. Chuyện gì xảy ra?
Lần 1 schedule A. Lần replay lúc 12:01 rẽ sang B, nhưng history ghi A: không khớp, instance lỗi non-deterministic (hoặc chạy sai). Dùng `context.CurrentUtcDateTime`.
:::

::: details 5. Webhook của bank tới trước khi orchestrator chạy tới WaitForExternalEvent. Event có mất không?
Nếu instance đã tồn tại, event đến sớm được đệm cho tới khi `WaitForExternalEvent` chờ đúng tên. Event gửi tới ID chưa tồn tại bị bỏ. Trong ví dụ, starter và webhook cùng dùng ID theo payout.
:::

::: details 6. Thắng event duyệt nhưng quên cts.Cancel(). Hậu quả?
Logic chạy đúng nhánh, nhưng timer vẫn còn: instance không Completed tới khi hết 48 giờ, status sai trên UI.
:::

::: details 7. Operator bấm Pause khi agent đang trong một lời gọi model dài 40 giây. Bao lâu sau agent dừng, và lời gọi đó có bị bỏ không?
Lời gọi model chạy xong (activity không bị dừng). Orchestrator không xử lý kết quả cho tới khi Resume; lúc resume, kết quả được dùng như thường. Độ hạt pause là một bước.
:::

::: details 8. Agent chạy 500 vòng, mỗi vòng hai activity. Vì sao càng về sau mỗi bước càng chậm, và sửa thế nào?
History có thể lên vài nghìn sự kiện, làm mỗi lần replay toàn bộ tốn thêm thời gian. `ContinueAsNew` mỗi N vòng với state tóm tắt để history về rỗng.
:::

::: details 9. Workflow duyệt 3 cấp: cấp 2 từ chối. Biến i thành bao nhiêu, và ai nhận thông báo tiếp theo?
`i = 0`. Người đề xuất được báo để sửa; sau khi nộp lại, người duyệt cấp 1 nhận thông báo lại từ đầu.
:::

::: details 10. Gửi RaiseEventAsync "Review" vào một orchestrator không có WaitForExternalEvent nào. Chuyện gì xảy ra?
Event được lưu cho instance nhưng không ai đọc: workflow chạy như không có gì. Override cần chỗ chờ thư viết sẵn; còn pause thì không, vì nó là công tắc của framework.
:::
