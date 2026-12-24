---
title: "Integration test: WebApplicationFactory và Testcontainers"
---

# Integration test: WebApplicationFactory và Testcontainers

Integration test của PayoutHub cần hai thứ: một app chạy thật để gửi HTTP vào, và một SQL Server thật để EF Core ghi xuống. `WebApplicationFactory` (package `Microsoft.AspNetCore.Mvc.Testing`) lo phần thứ nhất: nó chạy `Program.cs` của `PayoutHub.Api` ngay trong process test và đưa ra một `HttpClient` gọi vào. Testcontainers (package `Testcontainers.MsSql`) lo phần thứ hai: nó bật một container SQL Server trong Docker cho mỗi lần chạy test, rồi xoá đi khi xong. Trang đi qua cách dựng từng thứ, cách thay FakeBank bằng bản giả, cách giữ dữ liệu giữa các test không lẫn nhau, và cuối cùng là test bắt lỗi duyệt hai lần của [M6](/progress/plan).

Đọc trước: [Chiến lược test](/testing/test-strategy) (vì sao cần SQL thật). Liên quan: [Docker](/devops/docker) nếu chưa từng dùng container.

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="itInk" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: app trong process test, SQL trong container {#topic-map}

**Test gửi HTTP vào app chạy trong cùng process, app ghi xuống SQL Server thật nằm trong container Docker.** Bên trong app, FakeBank được thay bằng bản giả. Ba bẫy đỏ: máy không bật Docker thì test không chạy, dữ liệu của test trước còn lại làm test sau đỏ, và config đổi bằng `ConfigureAppConfiguration` chưa có khi `Program.cs` đang đăng ký service.

<div class="fig">
<svg viewBox="0 0 720 270" style="min-width:0;max-width:720px;margin:auto" role="group" aria-label="Process dotnet test chứa HttpClient và app dựng bởi WebApplicationFactory; app có stub bank; app nối tới SQL Server trong container Docker bên ngoài.">
<g font-size="13" text-anchor="middle">
<rect class="box dash" x="15" y="30" width="470" height="220" rx="10"/>
<text x="30" y="52" font-size="12" text-anchor="start" class="muted">Process dotnet test</text>
<a :href="$withBase('/testing/integration-tests#fixture')" style="text-decoration:none">
<text x="470" y="52" font-size="12" text-anchor="end" class="accT">Fixture: một app, một DB cho cả class</text>
</a>
<a :href="$withBase('/testing/integration-tests#setup')" style="text-decoration:none">
<rect class="box" x="35" y="110" width="90" height="40" rx="8"/><text x="80" y="135">HttpClient</text>
</a>
<line class="ln" x1="125" y1="130" x2="158" y2="130" marker-end="url(#itInk)"/>
<a :href="$withBase('/testing/integration-tests#web-application-factory')" style="text-decoration:none">
<rect class="boxAcc" x="160" y="70" width="300" height="130" rx="8"/>
<text x="310" y="94" font-weight="700">App thật, chạy trong bộ nhớ</text>
<text x="310" y="116" font-size="11.5" class="mono">middleware → controller → EF</text>
</a>
<a :href="$withBase('/testing/integration-tests#replace-services')" style="text-decoration:none">
<rect class="boxOk dash" x="185" y="140" width="120" height="40" rx="6"/><text x="245" y="165" font-size="12">Stub bank</text>
<text x="385" y="158" font-size="11" class="muted">thay FakeBank</text>
<text x="385" y="174" font-size="11" class="muted">qua DI</text>
</a>
<line class="ln" x1="460" y1="130" x2="538" y2="130" marker-end="url(#itInk)"/>
<text x="499" y="120" font-size="10.5" class="mono muted">conn string</text>
<a :href="$withBase('/testing/integration-tests#testcontainers')" style="text-decoration:none">
<rect class="boxOk" x="540" y="90" width="160" height="80" rx="8"/>
<text x="620" y="124" font-weight="700">SQL Server</text><text x="620" y="144" font-size="11.5" class="muted">container Docker</text>
</a>
<a :href="$withBase('/testing/integration-tests#docker-required')" style="text-decoration:none">
<text x="620" y="196" font-size="12" class="badT">Docker phải đang chạy</text>
</a>
<a :href="$withBase('/testing/integration-tests#reset-data')" style="text-decoration:none">
<text x="310" y="222" font-size="12" class="badT">Dữ liệu test trước còn lại</text>
</a>
<a :href="$withBase('/testing/integration-tests#replace-services')" style="text-decoration:none">
<text x="310" y="240" font-size="11.5" class="badT">Config đổi muộn hơn Program.cs</text>
</a>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- How do you write integration tests for an ASP.NET Core API with a real database?
- Integration test cho API ASP.NET Core với DB thật làm thế nào?
- What do WebApplicationFactory and Testcontainers each do?
- WebApplicationFactory và Testcontainers mỗi cái lo phần nào?
:::

## 1. Vấn đề: test gọi thẳng controller bỏ qua cả pipeline {#problem}

**Test `new` controller rồi gọi method chỉ chạy đúng method đó, nên không thấy routing, filter, auth hay model binding.** Endpoint duyệt có thể sai route, thiếu `[Authorize]`, hoặc bind sai body mà test vẫn xanh. Muốn kiểm những thứ đó phải gửi HTTP thật vào app thật.

Cái đau thứ hai nằm ở DB. Nếu test dùng chung DB với lúc Nhân chạy app bằng tay, dữ liệu bấm thử lẫn vào test, và test chạy lần hai đỏ vì bản ghi lần một còn đó. "Chạy trên máy tôi thì xanh, máy khác thì đỏ" thường bắt đầu từ đây.

::: details Câu hỏi thường gặp
- Why not test controllers by calling their methods directly?
- Why do integration tests pass on one machine and fail on another?
:::

## 2. WebApplicationFactory dựng cả app trong process test {#web-application-factory}

**`WebApplicationFactory<TEntryPoint>` chạy `Program.cs` của app thật trên một server trong bộ nhớ (TestServer), nên request đi qua đúng pipeline như khi chạy thật mà không mở cổng mạng nào.** `TEntryPoint` là class chứa điểm vào của app, thường là `Program`. `CreateClient()` trả về `HttpClient` gửi thẳng vào TestServer.

- Mặc định factory dựng app ở môi trường `Development` nếu app chưa tự đặt môi trường, nên `appsettings.Development.json` được đọc. Với PayoutHub, đó là connection string LocalDB.
- Factory dựng host một lần và giữ lại, nên dùng chung nó cho cả class bằng `IClassFixture` (xem [Fixture](#fixture)).

::: details Câu hỏi thường gặp
- What does WebApplicationFactory do?
- WebApplicationFactory hoạt động thế nào?
- Factory chạy app ở môi trường nào?
:::

### Cài Microsoft.AspNetCore.Mvc.Testing và trỏ tới Program {#setup}

**Từ .NET 10, source generator tự sinh `public partial class Program`, nên test project dùng được `Program` mà không phải sửa `Program.cs`.** Trước .NET 10, top-level statements sinh class `Program` dạng `internal`, nên phải tự thêm dòng `public partial class Program;` cuối file. Giờ analyzer còn nhắc bỏ dòng đó nếu bạn đã viết.

- Thêm package `Microsoft.AspNetCore.Mvc.Testing` (đúng phiên bản 10.x) vào `PayoutHub.IntegrationTests`. Project này đã reference `PayoutHub.Api`.
- Test đầu tiên chỉ cần gọi `/health` để chắc app dựng được:

```csharp
using System.Net;
using Microsoft.AspNetCore.Mvc.Testing;

namespace PayoutHub.IntegrationTests;

public class HealthTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>
{
    [Fact]
    public async Task Health_ReturnsOk()
    {
        HttpClient client = factory.CreateClient();

        HttpResponseMessage response = await client.GetAsync("/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
```

::: details Câu hỏi thường gặp
- .NET 10 còn cần thêm public partial class Program không?
- Which package provides WebApplicationFactory?
:::

### Thay FakeBank client và DbContext trong ConfigureWebHost {#replace-services}

**Callback `ConfigureTestServices` chạy sau phần đăng ký service của `Program.cs`, nên đăng ký trong đó đè được đăng ký của app.** Đây là cách thay `FakeBankClient` bằng `StubBankGateway` (bản giả viết tay ở [trang chiến lược test](/testing/test-strategy#test-doubles)) và trỏ `PayoutDbContext` sang DB của test. Nhờ Core chỉ phụ thuộc interface (DIP), việc thay không đụng code nghiệp vụ.

- Config thêm bằng `ConfigureAppConfiguration` chỉ có hiệu lực **sau** `Build()`. `AddInfrastructure` đọc connection string ngay lúc đăng ký service, nên đổi connection string theo cách đó không tới kịp. Vì vậy trang này thay hẳn đăng ký DbContext trong `ConfigureTestServices` (code ở [Fixture](#fixture)).
- Từ EF Core 9, `AddDbContext` lưu cấu hình trong `IDbContextOptionsConfiguration<T>`. Gỡ đăng ký đó trước rồi mới `AddDbContext` lại, như ví dụ của Microsoft, để không bị cộng dồn hai cấu hình.

::: details Câu hỏi thường gặp
- How do you replace a service in WebApplicationFactory?
- Thay service bằng bản giả trong integration test thế nào?
- Đổi connection string trong test mà app vẫn dùng DB cũ, vì sao?
:::

## 3. Testcontainers dựng SQL Server thật trong Docker {#testcontainers}

**Testcontainers là thư viện gọi Docker từ code test: nó tải image, bật container, chờ dịch vụ sẵn sàng, đưa connection string, rồi xoá container khi test xong.** Mỗi lần chạy test có một SQL Server mới tinh, cùng engine với prod, không đụng DB nào của Nhân. Package `Testcontainers.MsSql` có sẵn module cho SQL Server: `MsSqlBuilder` tạo container, `GetConnectionString()` trả chuỗi kết nối tới cổng ngẫu nhiên trên máy.

So với LocalDB với DB test riêng (cách [M6](/progress/plan) đang ghi): LocalDB không cần Docker và khởi động nhanh, nhưng chỉ có trên Windows và DB tồn tại qua các lần chạy. Testcontainers chạy giống nhau trên mọi máy có Docker, kể cả CI Linux.

::: details Câu hỏi thường gặp
- What is Testcontainers?
- Testcontainers dùng để làm gì?
:::

### Fixture với IAsyncLifetime: một container cho cả class test {#fixture}

**Bật container SQL Server mất vài giây đến vài chục giây, nên bật một lần trong fixture rồi cho mọi test trong class dùng chung.** `IAsyncLifetime` là interface của xUnit cho phép fixture chạy code async khi khởi tạo và khi dọn dẹp. Với xUnit v2 (bản PayoutHub đang dùng) hai method trả `Task`; xUnit v3 đổi sang `ValueTask`.

```csharp
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using PayoutHub.Infrastructure.Persistence;
using Testcontainers.MsSql;

namespace PayoutHub.IntegrationTests;

// Giả định: M2 đã đăng ký PayoutDbContext, M4 đã có IBankGateway (tên dự kiến).
public sealed class PayoutApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly MsSqlContainer _sql =
        new MsSqlBuilder("mcr.microsoft.com/mssql/server:2022-CU14-ubuntu-22.04").Build();

    public StubBankGateway Bank { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IDbContextOptionsConfiguration<PayoutDbContext>>();
            services.AddDbContext<PayoutDbContext>(o => o.UseSqlServer(_sql.GetConnectionString()));

            services.RemoveAll<IBankGateway>();
            services.AddSingleton<IBankGateway>(Bank);
        });
    }

    public async Task InitializeAsync()
    {
        await _sql.StartAsync();
        using IServiceScope scope = Services.CreateScope();
        await scope.ServiceProvider.GetRequiredService<PayoutDbContext>().Database.MigrateAsync();
    }

    Task IAsyncLifetime.DisposeAsync() => _sql.DisposeAsync().AsTask();
}
```

- Test class khai báo `IClassFixture<PayoutApiFactory>` và nhận factory qua constructor. Muốn nhiều class dùng chung một container thì dùng collection fixture (`[CollectionDefinition]` + `ICollectionFixture<T>`), đổi lại các class đó không chạy song song với nhau.
- `MigrateAsync` cần migration của M2. Chưa có migration thì tạm dùng `EnsureCreatedAsync`.

::: details Câu hỏi thường gặp
- Dùng chung container cho nhiều test trong xUnit thế nào?
- What is IAsyncLifetime?
:::

### Reset dữ liệu giữa các test {#reset-data}

**Các test dùng chung một DB thì dữ liệu test trước để lại sẽ đổi kết quả test sau, nên mỗi test phải tự dọn hoặc tự tách dữ liệu của mình.** Triệu chứng: chạy riêng một test thì xanh, chạy cả bộ thì đỏ, hoặc đỏ tuỳ thứ tự.

- Cách đơn giản nhất: mỗi test tạo dữ liệu riêng (affiliate mới, id mới) và chỉ assert trên dữ liệu đó.
- Cách sạch hơn: xoá dữ liệu các bảng trước mỗi test, giữ lại schema. Thư viện Respawn làm việc này bằng cách đọc foreign key rồi xoá theo đúng thứ tự (cần thêm package, chỉ dùng khi cách thứ nhất không đủ).
- Không bọc test trong transaction rồi rollback khi test gọi qua HTTP: request chạy trong scope DI riêng, dùng `DbContext` riêng, nên không nằm trong transaction của test.

::: details Câu hỏi thường gặp
- How do you reset the database between integration tests?
- Dọn dữ liệu giữa các integration test thế nào?
- Test chạy riêng thì xanh, chạy cả bộ thì đỏ, vì sao?
:::

### Cần Docker chạy trên máy và trên CI {#docker-required}

**Testcontainers điều khiển Docker qua API của Docker daemon, nên máy không có Docker đang chạy thì test dừng ngay ở bước bật container.** Trên Windows của Nhân, Docker Desktop phải bật và chạy ở chế độ Linux containers, vì image SQL Server ở trên là image Linux. Trên GitHub Actions, runner `ubuntu-latest` có sẵn Docker. Lần chạy đầu tải image SQL Server (vài trăm MB) nên chậm hơn các lần sau.

::: details Câu hỏi thường gặp
- Does Testcontainers require Docker?
- Testcontainers có cần cài Docker không?
:::

## 4. Test bắt lỗi duyệt hai lần cùng lúc (lab M6) {#concurrency-test}

**Lỗi race chỉ lộ ra khi hai request thật chạy đồng thời trên DB thật, nên đây là loại test chỉ integration test làm được.** Lab của M6: tạm bỏ phần sửa concurrency ở M3, viết test gửi hai lệnh duyệt cùng một payout cùng lúc, thấy test đỏ, rồi khôi phục phần sửa và thấy test xanh.

```csharp
// Route dự kiến; đổi theo controller thật của M3.
Task<HttpResponseMessage> first = client.PostAsync($"/payouts/{id}/approve", null);
Task<HttpResponseMessage> second = client.PostAsync($"/payouts/{id}/approve", null);
HttpResponseMessage[] results = await Task.WhenAll(first, second);

Assert.Single(results, r => r.IsSuccessStatusCode);
Assert.Single(factory.Bank.Sent);   // bank chỉ nhận một lệnh chuyển tiền
```

Assert thứ hai dùng `StubBankGateway` như một mock: lời gọi bank chính là hành vi cần chứng minh. Cơ chế chặn lần duyệt thứ hai nằm ở [Transaction và lock](/data/transactions#why-double-approval).

::: details Câu hỏi thường gặp
- How do you test a race condition in an API?
- Test lỗi hai người duyệt cùng lúc thế nào?
:::

## 5. Trade-off khi dựng integration test {#trade-offs}

**Integration test càng giống prod thì càng đáng tin và càng tốn thời gian chạy, nên dùng chung hạ tầng đắt và chỉ giả những gì không điều khiển được.**

- Dùng chung container cho cả class hoặc cả bộ test thì nhanh, nhưng phải [reset dữ liệu](#reset-data). Mỗi test một container thì sạch tuyệt đối nhưng chậm gấp nhiều lần.
- Giả FakeBank là đúng, vì test cần ép được lỗi 500. Giả DB thì mất đúng thứ integration test sinh ra để kiểm.
- Nếu team không cài được Docker, LocalDB với DB test riêng vẫn là SQL Server thật; chỉ mất tính "giống nhau trên mọi máy".

::: details Câu hỏi thường gặp
- One container per test or shared container?
- Mỗi test một container hay dùng chung?
:::

## Câu hỏi phỏng vấn về integration test {#interview}

### Bạn viết integration test cho ASP.NET Core API thế nào? {#how-integration-test}

::: tip Trả lời nhanh
`WebApplicationFactory<Program>` chạy app thật trong process test và cho `HttpClient` ([WebApplicationFactory](#web-application-factory)). Thay bank bằng bản giả trong `ConfigureTestServices` ([Thay service](#replace-services)). DB là SQL Server thật trong container của Testcontainers, dùng chung qua fixture và reset dữ liệu giữa các test ([Testcontainers](#testcontainers)).
:::

::: details Câu trả lời mẫu (English)
- WebApplicationFactory hosts the real app in memory; requests go through the full pipeline.
- Replace only unstable boundaries (the bank client) via ConfigureTestServices.
- Real SQL Server via Testcontainers, started once per fixture, data reset per test.
- Example: a concurrent double-approval test that asserts the bank got exactly one transfer.
:::

::: warning Bẫy & follow-up
- "Dùng EF InMemory cho nhanh": không bắt được lỗi SQL ([vì sao](/testing/test-strategy#ef-inmemory)).
- Follow-up: "Test chạy riêng xanh, cả bộ đỏ?" Dữ liệu dùng chung chưa reset.
:::

::: details Câu hỏi thường gặp
- How do you integration test an ASP.NET Core Web API?
- Kể cách bạn viết integration test cho API.
:::

## Tự kiểm tra về integration test {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Test gọi `new PayoutsController(...)` xanh, nhưng gọi qua HTTP thì 401. Test kia đã bỏ sót gì?

   ::: details Đáp án
   Nó bỏ qua cả pipeline: routing, authentication, authorization, filter, model binding. Gửi HTTP qua `WebApplicationFactory` thì request đi đúng pipeline. Xem [Vấn đề](#problem).
   :::

2. Vì sao bật container SQL trong constructor của test class là sai chỗ?

   ::: details Đáp án
   xUnit tạo instance test class mới cho mỗi test, nên constructor chạy lại mỗi test và mỗi test bật một container. Đặt container trong fixture để bật một lần. Xem [Fixture](#fixture).
   :::

3. Thêm `Assert.Single(factory.Bank.Sent)` vào test duyệt đơn lẻ, test sau trong cùng class đỏ. Vì sao?

   ::: details Đáp án
   `Bank` là singleton trong fixture, dùng chung cho mọi test của class, nên danh sách `Sent` cộng dồn lệnh của test trước. Xoá danh sách đầu mỗi test, giống như reset dữ liệu DB. Xem [Reset dữ liệu](#reset-data).
   :::

4. CI chạy trên runner Windows báo lỗi khi bật container SQL Server. Kiểm gì trước?

   ::: details Đáp án
   Image SQL Server dùng ở đây là image Linux, cần Docker chạy Linux containers. Chuyển job test sang runner `ubuntu-latest` (có sẵn Docker). Xem [Cần Docker](#docker-required).
   :::

## Nguồn {#sources}

- [Integration tests in ASP.NET Core](https://learn.microsoft.com/aspnet/core/test/integration-tests): `WebApplicationFactory`, môi trường mặc định Development, `ConfigureTestServices`, thời điểm config có hiệu lực, gỡ `IDbContextOptionsConfiguration<T>`.
- [What's new in ASP.NET Core 10: testing apps with top-level statements](https://learn.microsoft.com/aspnet/core/release-notes/aspnetcore-10.0): source generator sinh `public partial class Program`.
- [Testcontainers for .NET: MSSQL module](https://dotnet.testcontainers.org/modules/mssql)
- [Testcontainers guide: Testing an ASP.NET Core web app](https://testcontainers.com/guides/testing-an-aspnet-core-web-app): fixture `IAsyncLifetime` + factory thay DbContext.
- [xUnit: Shared context between tests](https://xunit.net/docs/shared-context): class fixture, collection fixture.
- [Respawn (GitHub)](https://github.com/jbogard/Respawn)
