---
title: "Health check"
---

# Health check

Đọc trước khi làm bước cuối của M1. Liên quan: [Middleware](/aspnet-core/middleware), [Service lifetime](/aspnet-core/dependency-injection#lifetimes), [Exception handling](/aspnet-core/exception-handling).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="hAcc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker><marker id="hInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker><marker id="hOk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headOk" d="M0 0L10 5L0 10z"/></marker><marker id="hBad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headBad" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## 1. Health check là gì và vì sao cần {#what-is-health-check}

**Health check là một URL (thường là `/health`) mà máy khác gọi định kỳ để hỏi app "còn làm việc được không?"; app trả `200` là ổn, `503` là đang có vấn đề.**

**Ai gọi:** <T>load balancer</T>, <T>Kubernetes</T>, công cụ giám sát. Không phải người dùng.

**Vì sao cần:** app vẫn đang chạy chưa có nghĩa là dùng được. Ví dụ app chạy nhưng mất kết nối DB, hoặc đang khởi động dở. Health check giúp phát hiện những lúc đó để ngừng gửi request vào app, hoặc khởi động lại app.

**So với Web Forms:** giống trang `ping.aspx` tự viết trả về "OK". Khác ở chỗ ASP.NET Core có sẵn: kiểm tra được nhiều thứ cùng lúc (DB, API bên ngoài...) và tách được thành nhiều URL, mỗi URL cho một mục đích.

::: details Câu hỏi thường gặp
- What is a health check endpoint and who calls it?
- Health check là gì, ai gọi nó?
- Why do you need a health check if the app is already running?
- App đang chạy rồi thì cần health check để làm gì?
- Health check trong ASP.NET Core khác trang ping.aspx tự viết thế nào?
:::

## 2. Liveness, readiness, startup: ba loại probe {#probes}

**Liveness, readiness và startup là ba câu hỏi khác nhau; khác nhau quan trọng nhất là orchestrator làm gì khi câu trả lời là "không".** Bên hỏi là <T>orchestrator</T>, phổ biến nhất là Kubernetes. Bạn không cần đã chạy Kubernetes để hiểu phần này, chỉ cần hình dưới. Phần probe này sẽ được làm thật trên Kubernetes local ở [M8](/progress/plan#m8).

::: details Câu hỏi thường gặp
- What are liveness, readiness and startup probes?
- Liveness, readiness, startup khác nhau thế nào?
- What happens when each probe fails?
- Probe fail thì orchestrator làm gì?
:::

### Kubernetes trong 1 phút: pod, Service và probe {#kubernetes-trong-1-phut}

**Trong Kubernetes, app chạy thành nhiều <T>pod</T>, một <T>deployment</T> giữ đủ số pod, và một <T k="k8s service">Service</T> chia traffic chỉ cho pod đang ready.** Việc hỏi "pod còn ổn không" do <T>probe</T> làm: nó gọi `/health/...` của từng pod theo chu kỳ, và chỉ hành động sau vài lần fail liên tiếp (khoảng 30 giây với cấu hình mặc định).

<div class="fig">
<svg viewBox="0 0 720 250" role="img" aria-label="Service chỉ chia traffic cho pod ready; pod fail readiness bị gỡ khỏi Service; pod fail liveness bị restart"><g font-size="13" font-weight="600" text-anchor="middle"><rect class="box" x="20" y="100" width="120" height="50" rx="8"/><text x="80" y="122">Client</text><text x="80" y="139" font-size="11" font-weight="400" class="muted">request</text><rect class="boxAcc" x="190" y="100" width="130" height="50" rx="8"/><text x="255" y="122">Service</text><text x="255" y="139" font-size="11" font-weight="400" class="accT">chỉ chia cho pod ready</text><rect class="boxOk" x="400" y="20" width="160" height="50" rx="8"/><text x="480" y="42">Pod 1</text><text x="480" y="60" font-size="11" font-weight="400" class="okT">live ✓ · ready ✓</text><rect class="box" x="400" y="100" width="160" height="50" rx="8"/><text x="480" y="122">Pod 2</text><text x="480" y="140" font-size="11" font-weight="400" class="muted">live ✓ · ready ✗</text><rect class="boxBad" x="400" y="180" width="160" height="50" rx="8"/><text x="480" y="202">Pod 3</text><text x="480" y="220" font-size="11" font-weight="400" class="badT">live ✗ (3 lần liền)</text></g><line class="ln" x1="140" y1="125" x2="186" y2="125" marker-end="url(#hInk)"/><line class="lnOk" x1="320" y1="115" x2="396" y2="48" marker-end="url(#hOk)"/><line class="lnMuted dash" x1="320" y1="125" x2="396" y2="125"/><g font-size="12"><text x="578" y="50" class="okT">nhận traffic</text><text x="578" y="122">bị gỡ khỏi Service,</text><text x="578" y="138">không restart; ready lại</text><text x="578" y="154">→ tự được thêm vào</text><text x="578" y="202" class="badT">container bị kill</text><text x="578" y="218" class="badT">và chạy lại</text></g></svg>
<p class="fig-caption">Ai gọi probe: Kubernetes, không phải load balancer bên ngoài và không phải người dùng. App chỉ cần trả 200 hoặc 503 đúng lúc.</p>
</div>

Hình trên: pod live và ready thì nhận traffic; pod live nhưng không ready bị gỡ khỏi Service, không restart, ready lại thì tự được thêm vào; pod fail liveness 3 lần liền thì container bị kill và chạy lại.

::: details Câu hỏi thường gặp
- How does Kubernetes use health checks?
- Kubernetes dùng health check thế nào?
- What is a pod, a deployment and a Service in Kubernetes?
- Ai gọi probe: Kubernetes hay load balancer?
- Pod không ready thì có bị restart không?
:::

### Ba loại probe và hành động khi fail {#probe-types}

**Quy tắc ngắn: liveness chỉ hỏi về chính process; readiness mới hỏi về dependency.** Liveness fail thì restart, readiness fail thì rút khỏi load balancer, startup chưa xong thì chờ và chưa chạy hai probe kia.

<div class="fig">
<svg viewBox="0 0 720 260" role="img" aria-label="Ba loại probe và hành động khi fail"><g font-size="13" font-weight="600" text-anchor="middle"><rect class="box" x="20" y="90" width="130" height="80" rx="8"/><text x="85" y="125">Kubernetes /</text><text x="85" y="143">load balancer</text><rect class="boxAcc" x="250" y="20" width="200" height="56" rx="8"/><text x="350" y="43" class="mono">liveness</text><text x="350" y="62" font-weight="400" font-size="12">process còn sống, không treo?</text><rect class="boxAcc" x="250" y="102" width="200" height="56" rx="8"/><text x="350" y="125" class="mono">readiness</text><text x="350" y="144" font-weight="400" font-size="12">lúc này phục vụ được không?</text><rect class="boxAcc" x="250" y="184" width="200" height="56" rx="8"/><text x="350" y="207" class="mono">startup</text><text x="350" y="226" font-weight="400" font-size="12">khởi động xong chưa?</text><rect class="boxBad" x="530" y="20" width="170" height="56" rx="8"/><text x="615" y="43" class="badT">fail → RESTART</text><text x="615" y="62" font-weight="400" font-size="12">tắt container, tạo cái mới</text><rect class="box" x="530" y="102" width="170" height="56" rx="8"/><text x="615" y="125">fail → rút khỏi LB</text><text x="615" y="144" font-weight="400" font-size="12" class="muted">không restart</text><rect class="box" x="530" y="184" width="170" height="56" rx="8"/><text x="615" y="207">chưa xong → chờ</text><text x="615" y="226" font-weight="400" font-size="12" class="muted">chưa chạy 2 probe kia</text></g><line class="ln" x1="150" y1="115" x2="246" y2="50" marker-end="url(#hInk)"/><line class="ln" x1="150" y1="130" x2="246" y2="130" marker-end="url(#hInk)"/><line class="ln" x1="150" y1="145" x2="246" y2="210" marker-end="url(#hInk)"/><line class="lnBad" x1="450" y1="48" x2="526" y2="48" marker-end="url(#hBad)"/><line class="ln" x1="450" y1="130" x2="526" y2="130" marker-end="url(#hInk)"/><line class="ln" x1="450" y1="212" x2="526" y2="212" marker-end="url(#hInk)"/></svg>
<p class="fig-caption">Quy tắc ngắn: liveness chỉ hỏi về chính process; readiness mới hỏi về dependency.</p>
</div>

**Liveness**: process có bị hỏng mà không tự hồi phục được không. Fail thì bị **restart**. Gần như không kiểm tra gì: trả lời được là sống.

**Readiness**: lúc này có phục vụ được request không. Fail thì **ngừng nhận traffic**, không restart. Đây là chỗ kiểm tra dependency bắt buộc như DB.

**Startup**: đã khởi động xong chưa (migration, warm-up). Chưa xong thì orchestrator chờ.

::: details Câu hỏi thường gặp
- What should a liveness probe check?
- Liveness probe nên kiểm tra gì?
- Where do you check dependencies like the database?
- Startup probe dùng để làm gì?
:::

### Bẫy kinh điển: đặt check DB trong liveness {#db-in-liveness}

**Restart không sửa được DB, nên lỗi của dependency phải làm instance ngừng nhận traffic, không phải bị tắt rồi khởi động lại.** Hình so sánh: DB chập chờn 30s mà nằm trong liveness thì cả 3 pod fail liveness, bị restart cùng lúc, app sập hoàn toàn kể cả khi DB đã hồi; nằm trong readiness thì các pod chỉ tạm rút khỏi load balancer, vẫn sống, DB hồi thì ready lại và tự nhận traffic.

<Compare :labels="['DB trong liveness', 'DB trong readiness']" caption="Restart không sửa được DB. Lỗi của dependency phải làm instance ngừng nhận traffic, không phải bị tắt rồi khởi động lại.">
<template #a>
<svg viewBox="0 0 720 230" role="img" aria-label="DB chập chờn làm mọi pod fail liveness và bị restart đồng loạt"><g font-size="13" font-weight="600" text-anchor="middle"><rect class="boxBad" x="20" y="90" width="120" height="50" rx="8"/><text x="80" y="112">DB</text><text x="80" y="129" font-weight="400" font-size="12" class="badT">chập chờn 30s</text><rect class="boxBad" x="230" y="20" width="150" height="44" rx="8"/><text x="305" y="47">Pod 1: live ✗</text><rect class="boxBad" x="230" y="93" width="150" height="44" rx="8"/><text x="305" y="120">Pod 2: live ✗</text><rect class="boxBad" x="230" y="166" width="150" height="44" rx="8"/><text x="305" y="193">Pod 3: live ✗</text><rect class="boxBad" x="490" y="80" width="210" height="70" rx="8"/><text x="595" y="105" class="badT">restart cả 3 cùng lúc</text><text x="595" y="125" font-weight="400" font-size="12">app sập hoàn toàn,</text><text x="595" y="141" font-weight="400" font-size="12">kể cả khi DB đã hồi</text></g><line class="lnBad dash" x1="140" y1="110" x2="226" y2="42"/><line class="lnBad dash" x1="140" y1="115" x2="226" y2="115"/><line class="lnBad dash" x1="140" y1="120" x2="226" y2="188"/><line class="lnBad" x1="380" y1="42" x2="486" y2="100" marker-end="url(#hBad)"/><line class="lnBad" x1="380" y1="115" x2="486" y2="115" marker-end="url(#hBad)"/><line class="lnBad" x1="380" y1="188" x2="486" y2="130" marker-end="url(#hBad)"/></svg>
</template>
<template #b>
<svg viewBox="0 0 720 230" role="img" aria-label="DB chập chờn làm pod fail readiness, bị rút khỏi LB rồi tự vào lại"><g font-size="13" font-weight="600" text-anchor="middle"><rect class="boxBad" x="20" y="90" width="120" height="50" rx="8"/><text x="80" y="112">DB</text><text x="80" y="129" font-weight="400" font-size="12" class="badT">chập chờn 30s</text><rect class="boxAcc" x="230" y="20" width="150" height="44" rx="8"/><text x="305" y="47">Pod 1: ready ✗</text><rect class="boxAcc" x="230" y="93" width="150" height="44" rx="8"/><text x="305" y="120">Pod 2: ready ✗</text><rect class="boxAcc" x="230" y="166" width="150" height="44" rx="8"/><text x="305" y="193">Pod 3: ready ✗</text><rect class="boxOk" x="490" y="80" width="210" height="70" rx="8"/><text x="595" y="105" class="okT">tạm rút khỏi LB, vẫn sống</text><text x="595" y="125" font-weight="400" font-size="12">DB hồi → ready ✓</text><text x="595" y="141" font-weight="400" font-size="12">→ tự nhận traffic lại</text></g><line class="lnBad dash" x1="140" y1="110" x2="226" y2="42"/><line class="lnBad dash" x1="140" y1="115" x2="226" y2="115"/><line class="lnBad dash" x1="140" y1="120" x2="226" y2="188"/><line class="lnOk" x1="380" y1="42" x2="486" y2="100" marker-end="url(#hOk)"/><line class="lnOk" x1="380" y1="115" x2="486" y2="115" marker-end="url(#hOk)"/><line class="lnOk" x1="380" y1="188" x2="486" y2="130" marker-end="url(#hOk)"/></svg>
</template>
</Compare>

::: details Câu hỏi thường gặp
- Should you check the database in a liveness probe?
- Có nên check DB trong liveness không?
- What happens if all pods fail liveness because the DB is flaky?
- DB chập chờn mà nằm trong liveness thì chuyện gì xảy ra?
:::

## 3. Health check trong ASP.NET Core {#aspnet-core-health-checks}

**Endpoint `MapHealthChecks` gọi `HealthCheckService`, service chạy song song các check, lấy trạng thái tệ nhất rồi map ra HTTP status: `Healthy` và `Degraded` trả `200`, `Unhealthy` trả `503`.** Không cần package nào: tất cả có sẵn trong Microsoft.AspNetCore.App.

<div class="fig">
<svg viewBox="0 0 720 230" role="img" aria-label="Endpoint gọi HealthCheckService, chạy song song các check, lấy trạng thái tệ nhất và map ra HTTP status"><g font-size="13" font-weight="600" text-anchor="middle"><rect class="box" x="10" y="85" width="120" height="56" rx="8"/><text x="70" y="109" class="mono">GET /health</text><text x="70" y="127" font-size="12" font-weight="400" class="muted">MapHealthChecks</text><rect class="boxAcc" x="170" y="85" width="150" height="56" rx="8"/><text x="245" y="109" class="mono">HealthCheck-</text><text x="245" y="127" class="mono">Service</text><rect class="box" x="370" y="14" width="150" height="40" rx="8"/><text x="445" y="39" class="mono">self</text><rect class="box" x="370" y="93" width="150" height="40" rx="8"/><text x="445" y="118" class="mono">database</text><rect class="box" x="370" y="172" width="150" height="40" rx="8"/><text x="445" y="197" class="mono">…</text></g><line class="ln" x1="130" y1="113" x2="166" y2="113" marker-end="url(#hInk)"/><line class="ln" x1="320" y1="105" x2="366" y2="38" marker-end="url(#hInk)"/><line class="ln" x1="320" y1="113" x2="366" y2="113" marker-end="url(#hInk)"/><line class="ln" x1="320" y1="121" x2="366" y2="190" marker-end="url(#hInk)"/><text x="300" y="165" font-size="11" class="muted" text-anchor="middle">chạy song song</text><g font-size="12"><text x="545" y="30" font-weight="600">lấy trạng thái tệ nhất</text><rect class="boxOk" x="545" y="44" width="165" height="34" rx="6"/><text x="556" y="66">Healthy → <tspan class="mono" font-weight="600">200</tspan></text><rect class="boxOk" x="545" y="94" width="165" height="34" rx="6"/><text x="556" y="116">Degraded → <tspan class="mono" font-weight="600">200</tspan></text><rect class="boxBad" x="545" y="144" width="165" height="34" rx="6"/><text x="556" y="166">Unhealthy → <tspan class="mono" font-weight="600">503</tspan></text></g></svg>
<p class="fig-caption">Không cần package nào: tất cả có sẵn trong Microsoft.AspNetCore.App.</p>
</div>

::: details Câu hỏi thường gặp
- How do health checks work in ASP.NET Core?
- Health check trong ASP.NET Core chạy thế nào?
- Which HTTP status does Degraded return?
- Nhiều check cùng lúc thì kết quả cuối lấy theo gì?
- Có cần cài package để dùng health check không?
:::

### Các thành phần: AddHealthChecks, IHealthCheck, MapHealthChecks {#components}

**Health check trong ASP.NET Core gồm ba mảnh: `AddHealthChecks()` đăng ký service, `IHealthCheck` là một check, `MapHealthChecks` là endpoint gọi service.**

**`AddHealthChecks()`**: đăng ký `HealthCheckService`, trả về builder để thêm check.

**`IHealthCheck`**: một check, trả `HealthCheckResult` (`Healthy` / `Degraded` / `Unhealthy`). Thêm bằng `.AddCheck<T>(...)` hoặc lambda `.AddCheck("name", () => ...)`.

**`MapHealthChecks("/health")`**: một **endpoint** (giống `MapControllers`, không phải middleware chen vào giữa), gọi service rồi ghi status code.

::: details Câu hỏi thường gặp
- What are the building blocks of ASP.NET Core health checks?
- AddHealthChecks, IHealthCheck, MapHealthChecks làm gì?
- Is MapHealthChecks a middleware or an endpoint?
- MapHealthChecks là middleware hay endpoint?
:::

### Tách liveness và readiness bằng Tag và Predicate {#tag-predicate}

**Gắn tag khi đăng ký check rồi lọc bằng `Predicate` khi map là cách tách liveness và readiness trên cùng một app:**

```csharp
// Program.cs (M2, khi đã có DatabaseHealthCheck)
builder.Services.AddHealthChecks()
    .AddCheck<DatabaseHealthCheck>("database", tags: ["ready"]);

// live: không chạy check nào. Trả lời được là process còn sống → 200
app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false });

// ready: chỉ chạy check có tag "ready"
app.MapHealthChecks("/health/ready", new HealthCheckOptions { Predicate = c => c.Tags.Contains("ready") });
```

`HealthCheckOptions` nằm trong namespace `Microsoft.AspNetCore.Diagnostics.HealthChecks`. `Predicate = _ => false` là cách gọn nhất cho liveness: không có check nào chạy, kết quả là `Healthy`, nên endpoint chỉ còn đo "process có trả lời HTTP được không".

<div class="fig">
<svg viewBox="0 0 720 170" role="img" aria-label="Hai endpoint lọc check theo tag"><g font-size="13" font-weight="600" text-anchor="middle"><rect class="boxAcc" x="20" y="20" width="200" height="44" rx="8"/><text x="120" y="47" class="mono">/health/live</text><rect class="boxAcc" x="20" y="106" width="200" height="44" rx="8"/><text x="120" y="133" class="mono">/health/ready</text><rect class="box" x="400" y="20" width="300" height="44" rx="8"/><text x="550" y="47"><tspan font-weight="400" class="muted">không chạy check nào → Healthy</tspan></text><rect class="box" x="400" y="106" width="300" height="44" rx="8"/><text x="550" y="133"><tspan class="mono">database</tspan> <tspan font-weight="400" class="muted">tag: ready (M2)</tspan></text></g><line class="ln" x1="220" y1="42" x2="396" y2="42" marker-end="url(#hInk)"/><line class="ln" x1="220" y1="128" x2="396" y2="128" marker-end="url(#hInk)"/><text x="308" y="34" font-size="12" text-anchor="middle" class="muted mono">Predicate = _ =&gt; false</text><text x="308" y="120" font-size="12" text-anchor="middle" class="muted">Predicate: tag "ready"</text></svg>
<p class="fig-caption">Biến thể khác: template ServiceDefaults của .NET Aspire đăng ký một check "self" có tag live, /alive chỉ chạy tag đó, /health chạy tất cả. Cùng ý: liveness không đụng dependency.</p>
</div>

::: details Câu hỏi thường gặp
- How do you separate liveness and readiness endpoints in ASP.NET Core?
- Tách /health/live và /health/ready trên cùng một app thế nào?
- What does Predicate = _ => false do?
- `Predicate = _ => false` nghĩa là gì?
- Tag "ready" dùng để làm gì?
:::

### Hành vi mặc định của health check trong ASP.NET Core {#default-behavior}

**Mặc định health check trả chữ trạng thái dạng `text/plain`, chống cache, chạy lại tất cả check song song mỗi lần gọi, và mỗi lần chạy check có DI scope riêng.** Bảng dưới liệt kê từng hành vi kèm điều kiện.

| Hành vi mặc định | Điều kiện |
|---|---|
| Chưa đăng ký check nào | Trả `200 Healthy` (`text/plain`) |
| Body | Chỉ có chữ trạng thái, không có chi tiết từng check. Muốn JSON phải tự viết `ResponseWriter` |
| Cache | Có header chống cache (`AllowCachingResponses = false`) |
| Mỗi lần gọi | Chạy lại **tất cả** check, song song, không cache kết quả |
| Exception trong check | Không làm sập endpoint: check đó tính là `failureStatus` (mặc định `Unhealthy`) |
| Lifetime | Mỗi lần chạy check có **<T>DI</T> scope riêng**, inject <T>DbContext</T> được |

::: details Câu hỏi thường gặp
- What does the default health check response look like?
- Response mặc định của health check trả gì?
- What happens if a health check throws an exception?
- Check ném exception thì endpoint có sập không?
- Can you inject DbContext into a health check?
:::

### Status health check đổi theo thời gian: warm-up, Degraded, timeout {#status-over-time}

**Status không đo bằng độ chậm mà là thứ code check của bạn trả về.** Bên gọi không tự đoán "app chậm nên chưa ready" hay "app chậm nên Degraded". Một vòng đời điển hình:

```
                 app vừa start ──► đang warm-up ──► sẵn sàng ──► FakeBank chậm
/health/live          200              200            200           200
/health/ready         503              503            200           200 (Degraded)
```

- **Live** không check gì bên ngoài, nên kể cả lúc warm-up vẫn trả 200 rất nhanh.
- **Ready** trả `Unhealthy` cho tới khi warm-up xong, ví dụ một cờ được bật sau khi load cache và kết nối được DB. Load balancer thấy 503 nên chưa gửi traffic vào.
- **Degraded** là lúc app đã ready nhưng một phần phụ đang yếu, ví dụ check FakeBank thấy phản hồi quá 2s. Vẫn trả 200 nên traffic vẫn vào.

Còn "chậm" thật sự là chuyện **timeout của bên gọi**. Nếu live probe bị timeout (quá `timeoutSeconds`) đủ `failureThreshold` lần lúc cold start, orchestrator như Kubernetes sẽ khởi động lại app. Đó là lý do có **startup probe** (hoặc `initialDelaySeconds`): cho app thời gian khởi động trước khi bắt đầu check live.

::: details Câu hỏi thường gặp
- Does a slow app automatically become Degraded or not ready?
- App chậm thì health check tự thành Degraded không?
- What does /health/ready return during warm-up?
- Lúc warm-up thì /health/ready trả gì?
- Why do you need a startup probe or initialDelaySeconds?
:::

### Dễ nhầm trong health check: liveness, Degraded, IHealthCheck, monitoring {#common-confusions}

**Bốn cặp hay nhầm: liveness và readiness, Degraded và Unhealthy, `IHealthCheck` và `IExceptionHandler`, health check và monitoring.**

- **Liveness và readiness**: fail thì bị restart, hay chỉ bị rút khỏi load balancer.
- **Degraded và Unhealthy**: vẫn phục vụ được dù thiếu phần phụ (200), hay không phục vụ được (503). Cả hai do check của bạn trả về, không phải do bên gọi đo độ chậm.
- **`IHealthCheck` và `IExceptionHandler`**: đều là class bạn đăng ký, nhưng health check chạy trong scope riêng, exception handler là singleton.
- **Health check và monitoring**: health check trả lời có/không cho máy ra quyết định; monitoring (metrics, log) giúp người tìm nguyên nhân.

::: details Câu hỏi thường gặp
- What is the difference between Degraded and Unhealthy?
- Degraded và Unhealthy khác nhau thế nào?
- Health check khác monitoring ở đâu?
- Is a health check scoped or singleton compared to an exception handler?
:::

## 4. Áp dụng health check vào PayoutHub {#payouthub}

**PayoutHub làm health check theo hai bước: M1 chưa có DB nên chỉ cần app tự trả lời, M2 có DbContext thì thêm `DatabaseHealthCheck` và tách live/ready.**

::: details Câu hỏi thường gặp
- How is the health check implemented in PayoutHub?
- PayoutHub làm health check thế nào?
- What changes in the health check once there is a database?
:::

### M1: endpoint /health đầu tiên {#m1}

**M1 (bây giờ): chưa có DB, nên chỉ cần app tự trả lời.**

1. Đăng ký health checks trong `Program.cs`.
2. Map endpoint `/health`, gọi thử bằng `PayoutHub.Api.http` hoặc browser, thấy `200 Healthy`.
3. Tự trả lời: endpoint này đang đóng vai liveness hay readiness? Vì sao lúc này hai cái là một?

::: details Câu hỏi thường gặp
- How do you add a basic health check endpoint?
- Thêm endpoint /health đơn giản thế nào?
- Khi chưa có DB thì liveness và readiness có khác nhau không?
:::

### M2: DatabaseHealthCheck khi có DbContext {#m2}

**M2 (khi có DbContext): viết `DatabaseHealthCheck` gọi `db.Database.CanConnectAsync(ct)`, gắn tag `ready`, tách `/health/live` và `/health/ready`.** Có package `AddDbContextCheck<T>()` làm sẵn việc này, nhưng theo quy ước project thì viết tay trước.

::: warning Nên tránh
- Check DB hay FakeBank trong liveness.
- Check nặng (`COUNT(*)` trên 100.000 dòng) hoặc không có timeout. Check bị gọi vài giây một lần, nhân với số instance.
- Trả JSON chi tiết (tên DB, exception message) ra ngoài mà không giới hạn truy cập.
:::

::: details Câu hỏi thường gặp
- How do you write a database health check?
- Viết health check cho DB thế nào?
- Why not use AddDbContextCheck directly?
- Những lỗi nên tránh khi viết health check là gì?
:::

## Câu hỏi phỏng vấn về health check {#interview}

**Ôn nhanh trước khi đi phỏng vấn: mỗi câu có trả lời nhanh, bản chất, ví dụ thật và bẫy.**

### Liveness và readiness khác nhau thế nào? Check DB đặt ở đâu? <Badge type="warning" text="hay bị hỏi" /> {#liveness-vs-readiness}

::: tip Trả lời nhanh
Liveness hỏi "process còn sống không", fail thì orchestrator **restart**. Readiness hỏi "lúc này phục vụ được không", fail thì instance bị **gỡ khỏi traffic**, không restart, khỏe lại thì tự được đưa vào lại. Check DB đặt ở readiness, không bao giờ ở liveness: restart không sửa được DB.
:::

::: info Bản chất
- **DB sập → readiness fail**: sau khoảng `periodSeconds × failureThreshold` (mặc định 10s × 3 ≈ 30s) pod bị gỡ khỏi Service, process vẫn chạy, connection pool và cache còn nguyên. DB hồi → probe pass → pod nhận traffic lại, không ai phải làm gì.
- **Code**: `MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false })` (không chạy check nào) và `/health/ready` lọc check có tag `"ready"`. Xem [Tag và Predicate](#tag-predicate).
- **Thời gian phản ứng** là trade-off: `periodSeconds` ngắn, `failureThreshold` thấp thì phát hiện nhanh nhưng dễ "rút nhầm" khi DB chỉ chậm một nhịp.
:::

::: details Ở dự án thật
PayoutHub M1: chưa có DB nên `/health` chỉ là liveness, và lúc này liveness với readiness là một. M2: thêm `DatabaseHealthCheck` gắn tag `ready`, tách `/health/live` và `/health/ready`. FakeBank **không** vào readiness: thiếu nó PayoutHub vẫn xem và duyệt payout được.

**Nói trung thực khi chưa từng chạy Kubernetes:** "Tôi chưa vận hành Kubernetes trên production, nhưng tôi hiểu probe hoạt động thế này: …" rồi trả lời như trên, kèm ví dụ PayoutHub. Interviewer chấm hiểu biết và sự trung thực; bịa kinh nghiệm thì follow-up thứ hai là lộ. Nối được với kinh nghiệm thật càng tốt: "ở công ty hiện tại, web farm IIS sau load balancer cũng có trang ping, và tôi thấy vấn đề tương tự khi…".
:::

::: warning Bẫy & follow-up
**"DB sập thì mọi pod cùng not-ready. Vậy khác gì app sập?"**

Với user thì giống: Service không còn pod nào ready, request nhận lỗi. Khác ở chỗ **phục hồi**: pod không bị restart nên DB hồi là cả hệ thống tự quay lại trong một chu kỳ probe, không có <T>cold start</T> đồng loạt, không có vòng restart liên tục. Trung thực về trade-off: nếu check DB chập chờn thì cả fleet cùng chập chờn ra vào, nên check phải nhẹ, có timeout, và chỉ đưa dependency mà thiếu nó instance vô dụng hoàn toàn.

**"Sao không bỏ hẳn readiness, để request tự lỗi?"**

Lúc khởi động (<T>warm-up</T>, chưa có connection) và lúc tắt (<T>graceful shutdown</T>), readiness là cách duy nhất báo "đừng gửi request vào tôi" mà không bị restart.
:::

::: details Câu hỏi thường gặp
- What is the difference between liveness and readiness probes?
- Liveness và readiness khác nhau thế nào?
- Where should the database check go: liveness or readiness?
- Check DB đặt ở liveness hay readiness?
- If the DB is down and all pods are not ready, how is that different from the app crashing?
:::

## Hỏi đáp về health check {#qa}

**Các câu đào sâu: có nên đưa FakeBank vào readiness, vì sao Degraded vẫn trả 200, exception trong check, bảo mật endpoint health check và timeout cho check gọi ra ngoài.**

::: details Có nên đưa FakeBank vào readiness check không?
**Không.** Thiếu FakeBank thì PayoutHub vẫn xem payout, vẫn duyệt được, và worker ở M4 có retry/<T>circuit breaker</T> lo phần chuyển tiền. Đưa vào readiness thì FakeBank sập kéo theo PayoutHub ngừng nhận **mọi** request. Chỉ check dependency mà thiếu nó thì instance vô dụng hoàn toàn. Đây là câu hỏi thiết kế hay khi phỏng vấn.
:::

::: details Vì sao Degraded vẫn trả 200?
Degraded nghĩa là vẫn phục vụ được dù chậm hoặc thiếu phần phụ. Trả 503 sẽ làm load balancer rút instance và dồn tải sang instance khác, dễ làm tình hình tệ hơn. Muốn đổi thì cấu hình `HealthCheckOptions.ResultStatusCodes`.
:::

::: details Check ném exception thì GlobalExceptionHandler có chạy không?
**Không.** `HealthCheckService` tự bắt exception trong check và ghi nhận check đó là `Unhealthy`, nên endpoint trả 503 bình thường. Exception không bao giờ bay tới middleware.
:::

::: details Bảo mật: endpoint health check có cần giới hạn không?
Response mặc định chỉ có chữ trạng thái nên an toàn. Nếu trả JSON chi tiết thì coi như công khai tên DB, host, lỗi nội bộ, cùng lý do với việc không đưa `exception.Message` vào ProblemDetails. Endpoint trả về `IEndpointConventionBuilder` nên giới hạn được như mọi endpoint: `.RequireHost("*:8081")` (chỉ trả lời trên port nội bộ) hoặc `.RequireAuthorization(...)`. Probe của Kubernetes không gửi token, nên thường chọn port nội bộ.

Thêm một bẫy ở M3: khi có fallback policy "mọi endpoint đều cần đăng nhập", health check bắt đầu trả 401 cho probe. Cần `.AllowAnonymous()` cho nó.
:::

::: details Timeout cho check gọi ra ngoài đặt thế nào?
`AddCheck<T>(name, tags: ..., timeout: TimeSpan.FromSeconds(2))` và truyền `CancellationToken` xuống. Probe của orchestrator có timeout riêng; check treo lâu hơn thế thì probe coi là fail mà bạn không biết vì sao.
:::

## Tự kiểm tra: health check {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Liveness và readiness khác nhau ở hành động của orchestrator khi fail như thế nào?

   ::: details Đáp án
   Liveness fail thì container bị restart. Readiness fail thì chỉ bị rút khỏi danh sách nhận traffic, hồi lại thì được đưa vào lại. Xem [Ba loại probe](#probe-types).
   :::

2. Vì sao đặt check DB vào liveness là nguy hiểm?

   ::: details Đáp án
   Dependency chập chờn làm mọi instance fail cùng lúc, bị restart đồng loạt, nên một sự cố nhỏ ở DB thành sập toàn bộ app. Restart cũng không sửa được DB. Xem [Bẫy kinh điển: đặt check DB trong liveness](#db-in-liveness).
   :::

3. Inject DbContext vào một IHealthCheck có bị captive dependency như với IExceptionHandler không?

   ::: details Đáp án
   Không. Mỗi lần chạy check được tạo trong scope riêng, `DbContext` được tạo mới và dispose sau mỗi lần check. Xem [Hành vi mặc định](#default-behavior).
   :::
