---
title: "Job định kỳ: PeriodicTimer, Hangfire, Quartz.NET, Azure Functions timer"
---

# Job định kỳ: PeriodicTimer, Hangfire, Quartz.NET, Azure Functions timer

PayoutHub cần một job chạy đầu mỗi tháng: chốt kỳ, gom conversion đã duyệt thành payout, rồi gửi email báo cho từng affiliate. Ở .NET Framework, việc này thường là một Windows Service hoặc Task Scheduler gọi một file exe, sống tách khỏi web app. Ở ASP.NET Core, cách gần nhất là một `BackgroundService` chạy chung process với API. Hai triệu chứng hay được kể trong họp đến từ chỗ đó: "deploy hai instance, affiliate nhận email hai lần" và "app restart giữa chừng, job cuối tháng không chạy lại". Trang này đi theo một cái thang: bắt đầu bằng `PeriodicTimer`, mỗi bậc chữa cái đau của bậc trước (Hangfire, Quartz.NET, Azure Functions timer trigger), và dưới cùng là thứ bậc nào cũng cần: job idempotent.

Đọc trước: [BackgroundService](/aspnet-core/questions#background-service). Liên quan: [Leader election](/architecture/scale-out#leader), [Durable Functions](/azure/durable-functions), [ranh giới tháng theo múi giờ](/dotnet/money-time#month-boundary).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="sjInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: cái thang job định kỳ {#topic-map}

**Đi từ trái dưới lên phải trên, mỗi bậc chuyển thêm một trách nhiệm ra khỏi RAM của app: bậc 1 tự đếm giờ, bậc 2 lưu job vào DB, bậc 3 thêm cron và cluster, bậc 4 giao cả lịch cho nền tảng.** Thanh dưới cùng là nền của mọi bậc: job chạy hai lần vẫn chỉ gây hậu quả một lần. Chữ đỏ là bẫy của từng bậc.

<div class="fig">
<svg viewBox="0 0 720 320" role="img" aria-label="Cái thang bốn bậc. Bậc 1 PeriodicTimer trong BackgroundService, bẫy: hai instance gửi hai email, restart thì lỡ lần chạy. Bậc 2 Hangfire lưu job vào DB, bẫy: retry gửi lại email. Bậc 3 Quartz.NET cron và cluster, bẫy: RAMJobStore mất khi restart. Bậc 4 Azure Functions timer trigger, chỉ một instance chạy, bẫy: không tự retry. Nền: job idempotent với khoá duy nhất theo kỳ.">
<g font-size="12" text-anchor="middle">
<a :href="$withBase('/integrations/scheduled-jobs#periodic-timer')" style="text-decoration:none"><rect class="box" x="20" y="190" width="150" height="56" rx="8"/><circle class="boxAcc" cx="36" cy="190" r="11"/><text x="36" y="194.5" font-weight="700" class="accT">1</text><circle class="box" cx="48" cy="218" r="10"/><path class="ln" d="M48 211 v7 l5 3"/><text x="108" y="214">PeriodicTimer</text><text x="108" y="232" font-size="10" class="muted">trong process</text></a>
<a :href="$withBase('/integrations/scheduled-jobs#two-instances')" style="text-decoration:none"><text x="95" y="264" font-size="11" class="badT">2 instance = 2 email</text></a>
<a :href="$withBase('/integrations/scheduled-jobs#missed-run')" style="text-decoration:none"><text x="95" y="280" font-size="11" class="badT">restart: lỡ lần chạy</text></a>
<line class="ln" x1="170" y1="218" x2="195" y2="168" marker-end="url(#sjInk)"/>
<a :href="$withBase('/integrations/scheduled-jobs#hangfire')" style="text-decoration:none"><rect class="box" x="195" y="140" width="150" height="56" rx="8"/><circle class="boxAcc" cx="211" cy="140" r="11"/><text x="211" y="144.5" font-weight="700" class="accT">2</text><path class="box" d="M214 158 V178 A10 3.5 0 0 0 234 178 V158"/><ellipse class="boxOk" cx="224" cy="158" rx="10" ry="3.5"/><text x="288" y="164">Hangfire</text><text x="288" y="182" font-size="10" class="muted">job nằm trong DB</text><text x="270" y="214" font-size="11" class="badT">retry = gửi lại email?</text></a>
<line class="ln" x1="345" y1="168" x2="370" y2="118" marker-end="url(#sjInk)"/>
<a :href="$withBase('/integrations/scheduled-jobs#quartz')" style="text-decoration:none"><rect class="box" x="370" y="90" width="150" height="56" rx="8"/><circle class="boxAcc" cx="386" cy="90" r="11"/><text x="386" y="94.5" font-weight="700" class="accT">3</text><rect class="box" x="390" y="106" width="22" height="22" rx="3"/><line class="ln" x1="390" y1="113" x2="412" y2="113"/><text x="462" y="114">Quartz.NET</text><text x="462" y="132" font-size="10" class="muted">cron, cluster</text><text x="445" y="164" font-size="11" class="badT">RAMJobStore mất khi restart</text></a>
<line class="ln" x1="520" y1="118" x2="545" y2="68" marker-end="url(#sjInk)"/>
<a :href="$withBase('/integrations/scheduled-jobs#azure-timer')" style="text-decoration:none"><rect class="boxAcc" x="545" y="40" width="155" height="56" rx="8"/><circle class="boxAcc" cx="561" cy="40" r="11"/><text x="561" y="44.5" font-weight="700" class="accT">4</text><text x="622" y="64" font-size="11.5">Azure Functions timer</text><text x="622" y="82" font-size="10" class="muted">một instance chạy</text><text x="622" y="114" font-size="11" class="badT">không tự retry</text></a>
<a :href="$withBase('/integrations/scheduled-jobs#idempotent-job')" style="text-decoration:none"><rect class="boxOk" x="20" y="290" width="680" height="24" rx="6"/><text x="360" y="306.5">Nền: job idempotent, khoá duy nhất theo (job, kỳ)</text></a>
</g>
</svg>
<p class="fig-caption">Tự hỏi: ở bậc 4 chỉ một instance chạy timer, vậy vì sao thanh nền idempotent vẫn kéo dài tới tận bậc 4?</p>
</div>

## 1. Vấn đề: deploy hai instance, affiliate nhận email hai lần {#problem}

**Job định kỳ viết bằng timer trong app thì mỗi process có một đồng hồ riêng và một trí nhớ riêng, nên số lần job chạy phụ thuộc vào số process đang sống, không phụ thuộc vào lịch.**

Phiên bản đầu tiên: `MonthlyPayoutJob` kế thừa `BackgroundService`, mỗi giờ thức dậy một lần, nếu là ngày 1 và chưa chạy thì chốt kỳ rồi gửi email. "Chưa chạy" được nhớ bằng một biến `_lastRunMonth` trong RAM.

- Scale ra hai instance: mỗi instance có `_lastRunMonth` riêng, cả hai đều thấy "chưa chạy", nên mỗi affiliate nhận hai email và có thể có hai payout cho cùng một kỳ.
- Deploy lúc 00:10 ngày 1: process mới bắt đầu với `_lastRunMonth` rỗng. Nếu lần thức dậy đầu tiên rơi vào ngày 2, điều kiện "ngày 1" không còn đúng và kỳ tháng đó không bao giờ được chốt.

::: details Câu hỏi thường gặp
- Why do users get duplicate emails after scaling to two instances?
- Vì sao deploy 2 instance thì affiliate nhận email 2 lần?
- Why didn't my month-end job run after a restart?
- Job cuối tháng không chạy sau khi app restart, vì sao?
:::

## 2. Bậc 1: BackgroundService với PeriodicTimer {#periodic-timer}

**`PeriodicTimer` (.NET 6+) cho một vòng lặp `await` theo nhịp đều và không bao giờ chạy chồng hai lần trong cùng process, nên nó là cách đơn giản nhất để làm việc định kỳ khi chỉ có một instance.**

```csharp
using var timer = new PeriodicTimer(TimeSpan.FromHours(1));
while (await timer.WaitForNextTickAsync(stoppingToken))
{
    await RunDuePeriodsAsync(stoppingToken);   // xem mục "lỡ lần chạy" bên dưới
}
```

- Lần xử lý kéo dài hơn một nhịp thì các nhịp bị lỡ gộp lại thành một nhịp, không dồn thành nhiều lần chạy liên tiếp. `Task.Delay` trong vòng lặp thì lệch giờ dần vì cộng thêm thời gian xử lý.
- Bậc này chữa được việc phải có Windows Service riêng: job dùng chung DI, config, logging với API. Cái đau lộ ra là cả lịch lẫn trí nhớ "đã chạy chưa" đều nằm trong RAM của từng process. Hai mục con dưới đây chữa từng cái đau đó mà vẫn ở bậc 1.

::: details Câu hỏi thường gặp
- How do you run a periodic job in ASP.NET Core without a library?
- PeriodicTimer khác Task.Delay trong vòng lặp thế nào?
- Can PeriodicTimer ticks overlap?
- BackgroundService có đủ cho job định kỳ không?
:::

### Restart giữa chừng: job cuối tháng không chạy lại {#missed-run}

**Job nên hỏi "kỳ nào đến hạn mà chưa chạy" thay vì "bây giờ có đúng giờ chạy không", vì câu hỏi thứ nhất trả lời được từ DB sau mọi lần restart, còn câu thứ hai chỉ đúng nếu process sống đúng vào giờ đó.**

- Lưu mỗi lần chạy vào bảng `JobRuns(JobName, Period, Status, StartedAt, FinishedAt)`. Mỗi nhịp, job tính các kỳ đã kết thúc theo [múi giờ nghiệp vụ](/dotnet/money-time#month-boundary), rồi chạy những kỳ chưa có dòng `Completed`.
- App tắt từ 00:00 tới 08:00 ngày 1 thì nhịp đầu tiên sau khi bật lại vẫn thấy kỳ tháng trước chưa xong và chạy bù. Job chết giữa chừng thì dòng còn ở `Running` quá lâu, nhịp sau nhận ra và chạy lại.

::: details Câu hỏi thường gặp
- How do you make sure a scheduled job catches up after downtime?
- App tắt đúng giờ chạy job thì làm sao chạy bù?
- Lưu lịch sử chạy job vào đâu?
:::

### Hai instance cùng chạy: email gửi hai lần {#two-instances}

**Hai instance có timer riêng thì cả hai đều chạy, nên phải để DB quyết định ai được chạy một kỳ, bằng một ràng buộc duy nhất mà hai process không thể cùng vượt qua.**

- Đặt `UNIQUE (JobName, Period)` trên `JobRuns`. Instance nào `INSERT` được dòng `Running` trước thì chạy, instance kia nhận lỗi trùng khoá và bỏ qua. Đây là cách [scale-out](/architecture/scale-out#leader) gợi ý: lease hay leader chỉ giảm tranh chấp, còn khoá duy nhất mới chặn được kỳ trùng.
- Khoá này chặn được hai lần *chốt kỳ*, nhưng chưa chặn được email gửi hai lần khi chính job đó bị chạy lại. Phần đó cần mục tiếp theo.

::: details Câu hỏi thường gặp
- How do you prevent a scheduled job from running on every instance?
- Hai instance cùng chạy job thì chặn thế nào?
- Distributed lock hay unique constraint cho job định kỳ?
:::

## 3. Job idempotent: chạy lại không gây hậu quả hai lần {#idempotent-job}

**Mọi bậc trên thang đều có lúc chạy lại một job (retry, failover, chạy bù), nên job phải <T>idempotent</T>: chạy hai lần vẫn để lại đúng một payout và một email cho mỗi affiliate.**

- Chia job thành từng bước nhỏ có trạng thái riêng: tạo payout theo `UNIQUE (AffiliateId, Period)`, rồi tạo dòng `Notifications(PayoutId, Type)` cũng có khoá duy nhất, rồi mới gửi email theo từng dòng chưa `Sent`. Chạy lại thì bước đã xong bị khoá duy nhất chặn, bước chưa xong làm tiếp.
- Vẫn còn một khe: email đã gửi xong mà process chết trước khi đánh dấu `Sent`, lần sau sẽ gửi lại. Khe này chỉ thu nhỏ được, ví dụ gửi qua [outbox](/architecture/messaging#outbox) và nhà cung cấp email nhận idempotency key nếu họ hỗ trợ. Với email thông báo, thỉnh thoảng gửi trùng một lần thường chấp nhận được, còn với chuyển tiền thì phải có [idempotency key](/architecture/messaging#external-idempotency) (nhận định).

::: details Câu hỏi thường gặp
- How do you make a scheduled job idempotent?
- Làm sao job chạy lại không gửi email trùng?
- What happens if the job crashes after sending an email but before saving?
- Job idempotent nghĩa là gì?
:::

## 4. Bậc 2: Hangfire lưu job vào DB, có dashboard và retry {#hangfire}

**Hangfire lưu lịch và mọi job vào storage (ví dụ SQL Server), nên các phần mục 2 phải tự viết (lịch sử chạy, chạy bù, nhiều server chia việc) trở thành có sẵn, và dashboard cho thấy job nào lỗi.**

```csharp
RecurringJob.AddOrUpdate<MonthlyPayoutJob>(
    "monthly-payout", job => job.RunAsync(CancellationToken.None), "5 0 1 * *",
    new RecurringJobOptions { TimeZone = TimeZoneInfo.FindSystemTimeZoneById("Asia/Ho_Chi_Minh") });
```

- Job lỗi được retry tự động **10 lần** mặc định với khoảng chờ tăng dần (filter `AutomaticRetry`), hết lượt thì chuyển sang `Failed` và nằm trên dashboard chờ người bấm chạy lại.
- Nhiều server dùng chung một storage và phối hợp bằng distributed lock trong storage đó. Tài liệu Hangfire vẫn yêu cầu method phải "reentrant" (bị cắt giữa chừng rồi gọi lại vẫn an toàn), vì retry chính là chạy lại: email gửi trước lỗi sẽ bị gửi lại nếu job không idempotent.
- Cái giá: thêm package, thêm các bảng của Hangfire trong DB, và dashboard phải được bảo vệ bằng authorization. Theo luật của repo, thêm package vào PayoutHub phải nêu lý do trước.

::: details Câu hỏi thường gặp
- What does Hangfire give you over a BackgroundService?
- Hangfire retry mặc định bao nhiêu lần?
- Does Hangfire run a recurring job once across multiple servers?
- Hangfire lưu job ở đâu?
:::

## 5. Bậc 3: Quartz.NET với cron, misfire và clustering {#quartz}

**Quartz.NET tách "việc gì" (job) khỏi "khi nào" (trigger), nên một job có thể gắn nhiều lịch cron phức tạp, nhưng chỉ khi dùng ADO.NET JobStore thì lịch và trạng thái mới sống qua restart và chia được giữa nhiều node.**

- JobStore mặc định là `RAMJobStore`: nhanh, nhưng restart là quên hết lần chạy. `AdoJobStore` lưu vào DB và cho phép `quartz.jobStore.clustered = true`: các node cùng DB chia nhau trigger, node chết thì node khác nhận lại job có cờ request recovery. Tài liệu yêu cầu đồng hồ các máy trong cluster lệch nhau dưới một giây.
- *Misfire* là một lần chạy bị lỡ (scheduler tắt hoặc hết thread đúng giờ). Mỗi trigger có misfire instruction quyết định chạy bù ngay hay bỏ qua lần đó.
- `[DisallowConcurrentExecution]` trên class job chặn hai lần chạy chồng nhau của cùng một job. Cron của Quartz có thêm trường giây và hỗ trợ `L` (ngày cuối tháng).

::: details Câu hỏi thường gặp
- How does Quartz.NET clustering work?
- Quartz misfire là gì?
- Hangfire vs Quartz.NET: which one should I use?
- RAMJobStore và AdoJobStore khác nhau thế nào?
:::

## 6. Bậc 4: Azure Functions timer trigger {#azure-timer}

**Timer trigger giao lịch cho nền tảng: khi function app scale ra nhiều instance, chỉ một instance chạy một timer function nhờ khoá trên blob storage, nên app không phải tự giành quyền chạy.**

- Lịch viết bằng NCRONTAB sáu trường `{giây} {phút} {giờ} {ngày} {tháng} {thứ}`, ví dụ `0 5 0 1 * *`. Múi giờ mặc định là UTC; đổi bằng app setting `WEBSITE_TIME_ZONE`, nhưng tài liệu ghi setting này chưa hỗ trợ trên Linux Consumption và Flex Consumption.
- `UseMonitor` lưu lịch sử chạy vào storage để biết lần nào bị lỡ sau restart; khi chạy trễ thì `IsPastDue = true`. Function lỗi thì timer trigger **không tự retry**, nó chờ tới lịch kế tiếp, nên vẫn cần bảng `JobRuns` hoặc chạy bù ở mục 2.
- Job nhiều bước, chờ lâu hay cần chạy lại từng bước thì chuyển phần thân sang [Durable Functions](/azure/durable-functions#activities), timer chỉ khởi động orchestration.

::: details Câu hỏi thường gặp
- Does an Azure Functions timer trigger run on every instance?
- Timer trigger chạy theo múi giờ nào?
- What happens when a timer-triggered function fails?
- Khi nào dùng Azure Functions thay vì Hangfire?
:::

## 7. Trade-off khi chọn bậc trên thang {#trade-offs}

**Leo bậc nào là đổi việc tự viết lấy thêm hạ tầng, nên chỉ leo khi cái đau của bậc hiện tại đã thật sự xảy ra.**

- **Bậc 1 + bảng `JobRuns`** đủ cho PayoutHub ở M4: một job, một lịch, chạy bù và chặn trùng bằng khoá duy nhất. Không thêm package nào (nhận định).
- **Hangfire** đáng khi có nhiều loại job, cần retry và dashboard cho người vận hành, và đã có SQL Server sẵn. **Quartz.NET** đáng khi lịch phức tạp (nhiều trigger, lịch nghỉ lễ) hoặc cần cluster với failover rõ ràng.
- **Azure Functions timer** đáng khi hệ thống đã chạy trên Azure và muốn job sống tách khỏi vòng đời deploy của API. Cái giá là thêm một đơn vị deploy và lịch theo múi giờ phụ thuộc vào plan.

::: details Câu hỏi thường gặp
- How do you choose between BackgroundService, Hangfire, Quartz and Azure Functions?
- Khi nào nên dùng Hangfire?
- Do I need a scheduling library for one monthly job?
:::

## Câu hỏi phỏng vấn về job định kỳ {#interview}

### Deploy hai instance, job định kỳ chạy hai lần. Xử lý thế nào? {#two-instances-q}

::: tip Trả lời nhanh
Mỗi instance có timer riêng nên đều chạy. Cho DB quyết định bằng `UNIQUE (JobName, Period)`: instance nào insert được thì chạy. Thêm từng bước có khoá duy nhất để chạy lại không gửi email trùng. Hoặc giao lịch cho Hangfire, Quartz cluster, hay Azure Functions timer. Xem [Hai instance](#two-instances) và [Job idempotent](#idempotent-job).
:::

::: details Câu trả lời mẫu (English)
- In-process timers fire on every instance.
- Claim the period with a unique constraint; the loser skips.
- Make each step idempotent so retries don't duplicate emails or payouts.
- A scheduler with shared storage or a platform timer reduces contention but doesn't remove the need for idempotency.
:::

::: warning Bẫy & follow-up
- "Dùng distributed lock là xong": lock hết hạn khi instance treo lâu, instance kia chạy tiếp. Khoá duy nhất trong DB mới chặn được kỳ trùng.
:::

::: details Câu hỏi thường gặp
- How do you avoid duplicate scheduled jobs when scaling out?
- Job chạy trên nhiều instance thì làm sao chỉ chạy một lần?
- Explain leader election for cron jobs.
:::

### App restart đúng giờ chạy, job cuối tháng bị lỡ. Thiết kế lại thế nào? {#missed-run-q}

::: tip Trả lời nhanh
Đổi câu hỏi của job từ "giờ này có phải giờ chạy không" sang "kỳ nào đến hạn mà chưa chạy", và lưu lịch sử chạy vào DB. Mỗi nhịp sau restart sẽ chạy bù. Hangfire, Quartz `AdoJobStore` và `UseMonitor` của Azure Functions đều làm việc này bằng storage. Xem [Lỡ lần chạy](#missed-run).
:::

::: details Câu trả lời mẫu (English)
- In-memory schedules forget missed runs on restart.
- Persist job runs per period and compute due periods on every tick.
- Compute period boundaries in the business time zone, not server time.
- Detect stuck Running rows and resume idempotently.
:::

::: warning Bẫy & follow-up
- Follow-up: "Timer trigger lỗi thì có chạy lại không?" Không, nó chờ lịch kế tiếp ([Azure timer](#azure-timer)).
:::

::: details Câu hỏi thường gặp
- How do you handle missed scheduled jobs?
- Job định kỳ bị lỡ thì chạy bù thế nào?
- What is a misfire in Quartz?
:::

### Hangfire và Quartz.NET khác nhau thế nào? {#hangfire-vs-quartz}

::: tip Trả lời nhanh
Hangfire mạnh ở background job có lưu trữ: enqueue, retry tự động, dashboard, recurring job đơn giản. Quartz.NET mạnh ở lập lịch: job tách khỏi trigger, cron có giây, misfire instruction, cluster qua `AdoJobStore`. Cả hai đều chạy lại job, nên job vẫn phải idempotent. Xem [Hangfire](#hangfire) và [Quartz](#quartz).
:::

::: details Câu trả lời mẫu (English)
- Hangfire: persistent background jobs, automatic retries, built-in dashboard.
- Quartz: rich scheduling model, triggers separate from jobs, clustering with a database job store.
- Both need persistent storage to survive restarts.
- For one monthly job, a BackgroundService plus a JobRuns table may be enough.
:::

::: warning Bẫy & follow-up
- "Quartz mặc định đã bền": sai, mặc định là `RAMJobStore`.
:::

::: details Câu hỏi thường gặp
- Hangfire vs Quartz.NET?
- Nên chọn Hangfire hay Quartz cho job định kỳ?
- Which .NET scheduler supports clustering?
:::

## Tự kiểm tra: job định kỳ {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Job đã có `UNIQUE (JobName, Period)`, vậy mà một affiliate vẫn nhận hai email. Chuyện gì đã xảy ra?

   ::: details Đáp án
   Khoá đó chỉ chặn hai lần *chốt kỳ*. Nếu job lỗi giữa chừng rồi được chạy lại (retry, chạy bù), phần gửi email chạy lại cho cả những người đã nhận. Cần khoá duy nhất cho từng thông báo và đánh dấu `Sent` theo từng dòng. Xem [Job idempotent](#idempotent-job).
   :::

2. Function timer `0 5 0 1 * *` chạy lúc 07:05 sáng giờ Việt Nam thay vì 00:05. Vì sao?

   ::: details Đáp án
   NCRONTAB mặc định theo UTC, và 00:05 UTC là 07:05 giờ Việt Nam. Đặt `WEBSITE_TIME_ZONE` nếu plan hỗ trợ, hoặc giữ UTC và tính kỳ theo múi giờ nghiệp vụ trong code. Xem [Azure timer](#azure-timer).
   :::

3. Vì sao PayoutHub ở M4 chưa cần Hangfire?

   ::: details Đáp án
   Chỉ có một job theo tháng. `PeriodicTimer` cộng bảng `JobRuns` có khoá duy nhất đã chạy bù được sau restart và chặn được kỳ trùng khi có hai instance. Hangfire đáng thêm khi có nhiều loại job và cần retry, dashboard. Xem [Trade-off](#trade-offs).
   :::

## Nguồn {#sources}

- [Microsoft Learn · Background tasks with hosted services in ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/host/hosted-services)
- [Microsoft Learn · PeriodicTimer Class](https://learn.microsoft.com/en-us/dotnet/api/system.threading.periodictimer)
- [Hangfire · Performing recurrent tasks](https://docs.hangfire.io/en/latest/background-methods/performing-recurrent-tasks.html)
- [Hangfire · Dealing with exceptions (automatic retry)](https://docs.hangfire.io/en/latest/background-processing/dealing-with-exceptions.html)
- [Hangfire · Best practices (reentrant methods)](https://docs.hangfire.io/en/latest/best-practices.html)
- [Quartz.NET · Advanced (enterprise) features: clustering](https://quartz-scheduler.net/documentation/quartz-3.x/tutorial/advanced-enterprise-features.html)
- [Quartz.NET · Configuration reference](https://www.quartz-scheduler.net/documentation/quartz-3.x/configuration/reference)
- [Microsoft Learn · Timer trigger for Azure Functions](https://learn.microsoft.com/en-us/azure/azure-functions/functions-bindings-timer)
- [Azure Architecture Center · Leader Election pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/leader-election)
