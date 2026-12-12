---
title: "Filter"
---

# Filter (MVC)

[Middleware](/aspnet-core/middleware) bọc **mọi** request. Filter là một pipeline nhỏ hơn, nằm **bên trong** endpoint MVC: nó chỉ chạy khi request đã được chọn tới một action, nên biết action nào, tham số ra sao, `ModelState` hợp lệ không.

## 1. Filter nằm ở đâu trong pipeline ASP.NET Core {#where}

**Filter là một pipeline nhỏ nằm bên trong endpoint MVC: nó chỉ chạy khi request đã được chọn tới một action, nên biết action nào, tham số đã bind và `ModelState`.**

<FilterMap />

- Số trên hình khớp cột **Thứ tự** ở [bảng mục 2](#order). Nhãn tròn dưới đường đi là những gì request mang theo ở mỗi chặng: tới phòng **3** đã có `id = 42` và `ModelState`, nên action filter làm được việc mà middleware không làm được. Nhánh **4** nét đứt: Exception filter chỉ chạy khi action hoặc action filter ném lỗi; nếu nó xử lý lỗi bằng một kết quả thì kết quả đó được ghi ra luôn, Result filter không chạy.
- Request tới `/health`, file tĩnh hay một URL không khớp route thì **chỉ đi qua middleware**, không chạm filter nào.
- Filter có cùng hình củ hành với middleware: mỗi filter có code **trước** và **sau** lời gọi `next`.
- <T>Minimal API</T> không có <T>MVC</T> filter; thay vào đó là **endpoint filter** ([mục 5](#endpoint-filter)).

::: details Câu hỏi thường gặp
- Where do filters run in the ASP.NET Core pipeline?
- Filter nằm ở đâu so với middleware?
- Does a request to a static file go through MVC filters?
- Request tới `/health` có chạy filter không?
- Exception filter xử lý lỗi xong thì Result filter có chạy không?
:::

## 2. Năm loại filter, theo thứ tự chạy {#order}

**Năm loại filter chạy theo thứ tự Authorization, Resource, Action, Exception, Result (model binding nằm giữa Resource và Action); filter nào gán `context.Result` mà không gọi `next` thì các bước bên trong không chạy.**

- **1. Authorization**: chạy đầu tiên. Thường dùng cho: hiếm khi tự viết, `[Authorize]` ngày nay do middleware `UseAuthorization` kiểm.
- **2. Resource**: chạy trước model binding, và lúc ra cuối cùng. Thường dùng cho: cache response, chặn sớm trước khi tốn công bind.
- _Model binding + validation_ (không phải filter): tạo tham số action, điền `ModelState`.
- **3. Action**: chạy ngay trước và sau action. Thường dùng cho: validate, audit, đọc hoặc sửa tham số.
- **4. Exception**: chạy khi action hoặc action filter ném lỗi. Thường dùng cho: đổi exception thành response, chỉ trong phạm vi MVC.
- **5. Result**: chạy trước và sau khi ghi `IActionResult` ra response. Thường dùng cho: thêm header, bọc kết quả.

**Short-circuit:** filter gán `context.Result = ...` và không gọi `next`, các bước bên trong không chạy. Ví dụ một action filter thấy `ModelState` không hợp lệ thì trả `400` luôn, action không bao giờ được gọi.

**Phạm vi đăng ký** cũng là thứ tự bọc: filter **toàn cục** ở ngoài cùng, rồi tới filter trên **controller**, trong cùng là filter trên **action**.

::: details Câu hỏi thường gặp
- What are the types of filters in ASP.NET Core MVC and their order?
- Có mấy loại filter, chạy theo thứ tự nào?
- How does a filter short-circuit the pipeline?
- Filter global, controller, action bọc nhau theo thứ tự nào?
- Resource filter chạy trước hay sau model binding?
:::

### Khi nào thật sự cần từng loại filter {#when}

**Câu nhớ: action filter là loại chính; resource và result dùng khi cần chặn sớm trước binding hoặc sửa kết quả trước khi ghi; authorization và exception phần lớn đã chuyển sang middleware.**

Authorization và exception thì middleware đã lo phần lớn, nên trong app mới bạn **hiếm khi tự viết** hai loại này. Nhưng chính framework vẫn dùng cả 5 loại: nhiều attribute quen thuộc thật ra là filter.

- **1. Authorization**
  - Ví dụ tiêu biểu: `[ValidateAntiForgeryToken]` (chống [CSRF](/aspnet-core/authentication-jwt#csrf)) là một authorization filter có sẵn. Code cũ từ ASP.NET MVC 5 hay có class kế thừa `AuthorizeAttribute`.
  - Vì sao là filter, không phải middleware: chỉ cần chạy cho vài action POST của form, và phải chặn trước khi bind.
  - Ngày nay: kiểm quyền tự viết thì dùng **policy** + `UseAuthorization`, không viết authorization filter. Khi migrate từ MVC 5, `AuthorizeAttribute` tự viết được đổi thành policy + `AuthorizationHandler` ([Authorization: requirement và handler](/aspnet-core/authorization#requirements)).
- **2. Resource**
  - Ví dụ tiêu biểu: **Idempotency-Key** cho `POST /payouts/42/approve`: key đã xử lý rồi thì trả lại response cũ, không duyệt lần hai.
  - Vì sao là filter: chạy **trước model binding**, nên chặn được trước khi tốn công đọc body; chỉ gắn lên action có `[Idempotent]`.
  - Ngày nay: vẫn hợp lý. Cache response thì nay dùng **OutputCache middleware** (.NET 7).
- **3. Action**
  - Ví dụ tiêu biểu: `[ApiController]` tự trả `400` khi `ModelState` sai: đó là một action filter có sẵn. Audit duyệt payout ([mục 4](#write)).
  - Vì sao là filter: cần tham số **đã bind** và `ModelState`.
  - Ngày nay: loại được tự viết **nhiều nhất**.
- **4. Exception**
  - Ví dụ tiêu biểu: một controller cũ (API v1) phải trả lỗi theo định dạng riêng mà client cũ đang đọc, khác phần còn lại của app.
  - Vì sao là filter: chỉ áp cho một controller, biết action nào đang lỗi.
  - Ngày nay: lỗi toàn cục dùng `UseExceptionHandler` + `IExceptionHandler` (.NET 8), xem [Exception handling](/aspnet-core/exception-handling).
- **5. Result**
  - Ví dụ tiêu biểu: bọc kết quả của các action v1 thành `{ data, meta }`, hoặc thêm header `ETag` từ object trả về.
  - Vì sao là filter: cần `IActionResult` và object kết quả **trước khi** ghi ra response; middleware lúc đó chỉ còn thấy byte.
  - Ngày nay: vẫn hợp lý, nhưng ít gặp.

::: details Câu hỏi thường gặp
- When do you actually need to write a custom filter?
- Khi nào thật sự cần tự viết từng loại filter?
- Which built-in attributes are filters?
- Resource filter dùng cho Idempotency-Key thế nào?
- Vì sao ngày nay ít tự viết authorization filter và exception filter?
:::

## 3. Middleware hay filter: chọn theo việc có cần biết action không {#vs-middleware}

**Câu hỏi để chọn: việc này có cần biết action nào không? Cần thì filter, không cần thì middleware.**

::: info Dễ nhầm: middleware và filter
- **Chạy cho**: middleware chạy cho **mọi** request, cả health check, file tĩnh, 404. Filter chỉ chạy cho request vào **action MVC** (minimal API: endpoint filter).
- **Thấy gì**: middleware chỉ thấy `HttpContext`. Filter thấy thêm action nào (`ActionDescriptor`), tham số **đã bind** (`ActionArguments`), `ModelState`, kết quả (`IActionResult`).
- **Đăng ký**: middleware bằng `app.Use…` trong `Program.cs`, thứ tự dòng code = thứ tự chạy. Filter bằng attribute trên action/controller, hoặc toàn cục trong `AddControllers(o => o.Filters.Add<...>())`.
- **Bắt lỗi**: `UseExceptionHandler` bắt lỗi của mọi request. Exception filter chỉ bắt lỗi trong action MVC.
- **Dùng cho**: middleware cho log mọi request, correlation id, CORS, auth, bắt lỗi toàn cục. Filter cho validate `ModelState`, audit theo action, cache theo action.
:::

::: details Câu hỏi thường gặp
- Should I use middleware or a filter?
- Khi nào dùng middleware, khi nào dùng filter?
- What can a filter see that middleware cannot?
- Filter thấy được gì mà middleware không thấy?
- Exception filter khác `UseExceptionHandler` thế nào?
:::

## 4. Viết và đăng ký một filter {#write}

**Có hai bước tách biệt: viết class filter (code chạy gì), rồi đăng ký (chạy cho action nào, ai tạo object filter).** Viết xong mà chưa đăng ký thì không action nào chạy nó.

::: details Câu hỏi thường gặp
- How do you create and register a custom action filter?
- Viết và đăng ký một filter thế nào?
- Viết filter xong mà không chạy thì thiếu gì?
:::

### Viết action filter audit mỗi lần duyệt payout {#write-code}

**Audit duyệt payout bằng action filter thì gọn vì filter có sẵn `id` đã bind, `IActionResult` và thứ tự sau auth; middleware cũng làm được nhưng phải tự lọc, tự parse.**

Việc này middleware cũng làm được, nhưng phải tự làm những thứ filter có sẵn. So hai tab:

::: code-group

```cs [Filter]
public class AuditApproveFilter(ILogger<AuditApproveFilter> log) : IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext ctx, ActionExecutionDelegate next)
    {
        var id = ctx.ActionArguments["id"];   // int đã bind và validate
        var done = await next();              // chạy action (và các filter bên trong)

        log.LogInformation("{Action} payout {Id} by {User} → {Result}",
            ctx.ActionDescriptor.DisplayName, id,
            ctx.HttpContext.User.Identity?.Name,
            done.Result?.GetType().Name);     // OkResult, NotFoundResult…
    }
}

// Controller: chỉ action này chạy filter
[HttpPost("{id:int}/approve")]
[ServiceFilter(typeof(AuditApproveFilter))]
public async Task<IActionResult> Approve(int id) { ... }
```

```cs [Middleware (làm được, nhưng vòng)]
public class AuditApproveMiddleware(RequestDelegate next, ILogger<AuditApproveMiddleware> log)
{
    public async Task InvokeAsync(HttpContext ctx)
    {
        // 1. Chạy cho MỌI request, nên phải tự lọc ra đúng action
        var action = ctx.GetEndpoint()?.Metadata.GetMetadata<ControllerActionDescriptor>();
        if (action is not { ControllerName: "Payouts", ActionName: "Approve" })
        {
            await next(ctx);
            return;
        }

        // 2. Chưa có model binding: id chỉ là chuỗi thô trong URL
        var id = ctx.GetRouteValue("id");

        await next(ctx);

        // 3. Không thấy IActionResult, chỉ còn status code đã ghi
        log.LogInformation("{Action} payout {Id} by {User} → {Status}",
            action.DisplayName, id, ctx.User.Identity?.Name, ctx.Response.StatusCode);
    }
}

// Program.cs: phải đặt SAU UseAuthentication, nếu không User còn trống
app.UseAuthentication();
app.UseAuthorization();
app.UseMiddleware<AuditApproveMiddleware>();
```

:::

::: info Dễ nhầm: cùng một việc audit, hai cách
- **Chạy cho action nào**: filter gắn attribute lên đúng action. Middleware chạy cho mọi request, tự `if` theo tên controller/action (đổi tên action là quên sửa).
- **Lấy `id`**: filter dùng `ActionArguments["id"]`, `int` đã bind, đã validate. Middleware dùng `GetRouteValue("id")`, chuỗi thô, có thể là `"abc"`.
- **Thấy kết quả**: filter thấy `IActionResult` (`OkResult`, `NotFoundResult`…). Middleware chỉ thấy status code.
- **Thứ tự**: với filter, framework lo, luôn sau auth, sau binding. Với middleware, bạn lo: đặt sai dòng trong `Program.cs` là `User` trống.
:::

Đó là nghĩa của "middleware không làm gọn được": làm được, nhưng phải tự lọc, tự parse, và mất thông tin MVC đã có sẵn.

::: details Cách middleware gọn hơn: đọc metadata thay vì so tên
Gắn một attribute đánh dấu `[Audit]` lên action, rồi middleware hỏi `ctx.GetEndpoint()?.Metadata.GetMetadata<AuditAttribute>() is not null`. Hết phải so tên controller/action, nhưng `id` vẫn là chuỗi thô và vẫn không thấy `IActionResult`. Cách này hợp khi việc cần làm **không cần** tham số đã bind, ví dụ đo thời gian các endpoint có đánh dấu.
:::

::: details Câu hỏi thường gặp
- How do you write an audit action filter?
- Viết action filter audit thế nào?
- Can middleware do the same audit as a filter?
- Middleware làm audit theo action thì vướng gì?
- `ActionArguments` khác `GetRouteValue` ở chỗ nào?
:::

### Đăng ký filter: chạy cho action nào, ai tạo filter {#register}

**Đăng ký filter trả lời hai câu: filter chạy cho action nào, và ai tạo object filter (quyết định filter có inject được service qua constructor không).**

Đăng ký trả lời hai câu:

- **Chạy cho action nào?** Một action, cả controller, hay mọi action trong app.
- **Ai tạo object filter?** Quyết định filter có nhận được service qua constructor không (ví dụ `ILogger`, `DbContext`).

::: code-group

```cs [ServiceFilter (hay dùng)]
// Program.cs: DI container tạo filter, nên phải đăng ký nó
builder.Services.AddScoped<AuditApproveFilter>();

// Controller
[ServiceFilter(typeof(AuditApproveFilter))]
public async Task<IActionResult> Approve(int id) { ... }
```

```cs [TypeFilter]
// Không cần đăng ký trong DI: framework tự new, lấy tham số ctor từ DI
[TypeFilter(typeof(AuditApproveFilter))]
public async Task<IActionResult> Approve(int id) { ... }
```

```cs [Global]
// Chạy cho MỌI action MVC trong app
builder.Services.AddControllers(o => o.Filters.Add<AuditApproveFilter>());
```

```cs [Attribute tự viết]
// Filter chính là attribute: C# tạo nó, không qua DI, nên ctor không inject được
public class AuditApproveAttribute : ActionFilterAttribute
{
    public override async Task OnActionExecutionAsync(ActionExecutingContext ctx, ActionExecutionDelegate next)
    {
        // Muốn dùng service thì phải tự lấy (service locator): kém sạch
        var log = ctx.HttpContext.RequestServices.GetRequiredService<ILogger<AuditApproveAttribute>>();
        ...
    }
}

[AuditApprove]
public async Task<IActionResult> Approve(int id) { ... }
```

:::

- **`[ServiceFilter]`**: chạy cho action hoặc controller có attribute. Ai tạo filter: DI container. Inject qua ctor: có; phải `AddScoped<...>()`.
- **`[TypeFilter]`**: chạy cho action hoặc controller có attribute. Ai tạo filter: framework, lấy tham số ctor từ DI. Inject qua ctor: có; không cần đăng ký.
- **`Filters.Add<T>()`**: chạy cho **mọi** action MVC. Ai tạo filter: framework, lấy từ DI. Inject qua ctor: có.
- **Attribute tự viết**: chạy cho action hoặc controller có attribute. Ai tạo filter: C#, lúc đọc attribute. Inject qua ctor: **không**.

Gắn attribute lên **controller** thì mọi action trong controller đó đều chạy filter.

::: details Câu hỏi thường gặp
- How do you register a filter in ASP.NET Core?
- Đăng ký filter global, controller, action thế nào?
- Can a filter attribute use constructor injection?
- Attribute filter tự viết có inject service được không?
:::

### ServiceFilter và TypeFilter khác nhau ở chỗ ai tạo filter {#servicefilter-vs-typefilter}

**Cả `ServiceFilter` và `TypeFilter` đều cho filter nhận service qua constructor; khác nhau ở chỗ ai tạo object filter: `ServiceFilter` xin DI, `TypeFilter` tự `new` rồi nhờ DI điền tham số.**

::: info Dễ nhầm: ServiceFilter và TypeFilter
Cả hai đều cho filter nhận service qua constructor. Khác nhau ở chỗ **ai tạo object filter**:

```text
ServiceFilter:  request ──► "DI ơi, đưa tao AuditApproveFilter"   ──► DI tạo theo lifetime đã đăng ký
TypeFilter:     request ──► framework tự new AuditApproveFilter(…)  ──► hỏi DI từng tham số ctor
                                                         + tham số tay qua Arguments
```

- **Filter có phải là service trong DI không**: `ServiceFilter`: **có**, phải `AddScoped<AuditApproveFilter>()`, quên là lỗi lúc chạy. `TypeFilter`: **không**, không cần đăng ký.
- **Lifetime của filter**: `ServiceFilter`: theo đăng ký DI (scoped, singleton…). `TypeFilter`: tạo mới mỗi request.
- **Truyền tham số không có trong DI**: `ServiceFilter`: **không** được. `TypeFilter`: **được**, `[TypeFilter(typeof(AuditFilter), Arguments = ["approve"])]`.
- **Dùng khi**: `ServiceFilter`: filter có dependency, muốn quản lý lifetime ở một chỗ. `TypeFilter`: filter cần thêm tham số cấu hình theo từng action.

Bẫy: đăng ký filter là `AddSingleton` nhưng nó nhận `DbContext` (scoped) qua ctor là lỗi **captive dependency**, giống service thường ([DI lifetimes](/aspnet-core/dependency-injection#lifetimes)).
:::

**Vì sao có tới 2 cách cho cùng một việc?** Attribute là metadata của C#: tham số chỉ được là hằng số, C# tạo nó bằng reflection, không có DI. Muốn filter có service thì cần một "cầu nối" tạo filter giùm, gọi là `IFilterFactory`. `ServiceFilter` và `TypeFilter` chỉ là **hai cầu nối làm sẵn** của cùng cơ chế đó: một cái xin DI, một cái tự `new` rồi nhờ DI điền tham số.

::: details Câu hỏi thường gặp
- What is the difference between ServiceFilter and TypeFilter?
- ServiceFilter và TypeFilter khác nhau thế nào?
- What is IFilterFactory?
- Vì sao có tới hai cách cho filter nhận service?
- Filter singleton nhận DbContext thì lỗi gì?
:::

### Chọn cách đăng ký filter nào {#choose-registration}

**Cần cho mọi action thì dùng global `Filters.Add<T>()`; vài action cần service thì `TypeFilter` là mặc định ổn; cần DI quản lý lifetime thì `ServiceFilter`; không cần service thì attribute tự viết.**

Chọn nhanh:

- Cần cho **mọi** action: **global** `Filters.Add<T>()`.
- Cho vài action và cần service: **`TypeFilter`** là mặc định ổn. Bọc nó thành attribute tên đẹp để controller gọn:

  ```cs
  public class AuditApproveAttribute() : TypeFilterAttribute(typeof(AuditApproveFilter));

  [AuditApprove]   // vẫn có DI, không cần AddScoped
  public async Task<IActionResult> Approve(int id) { ... }
  ```

- Chọn **`ServiceFilter`** khi muốn DI quản lý lifetime (ví dụ singleton dùng lại, đỡ tạo object mỗi request), hoặc muốn lỗi thiếu dependency hiện ra lúc khởi động app (`ValidateOnBuild` chỉ kiểm được service đã đăng ký). Với `TypeFilter`, thiếu dependency thì tới lúc có request mới lỗi.
- Filter không cần service: attribute tự viết là gọn nhất.

::: details Câu hỏi thường gặp
- Which filter registration should I choose?
- Nên chọn ServiceFilter, TypeFilter hay global filter?
- When should a filter be registered globally?
- Thiếu dependency thì ServiceFilter và TypeFilter lỗi lúc nào?
:::

## 5. Minimal API: endpoint filter {#endpoint-filter}

**Minimal API chỉ có một loại filter, gắn bằng `AddEndpointFilter`.** Nó chạy sau khi tham số đã bind, có code trước và sau `next`, và đọc được giá trị trả về: gần giống action filter gộp với result filter.

```csharp
app.MapPost("/payouts/{id:int}/approve", ApprovePayout)
   .AddEndpointFilter(async (ctx, next) =>
   {
       var id = ctx.GetArgument<int>(0);           // tham số đã bind
       if (id <= 0) return Results.BadRequest();   // short-circuit

       return await next(ctx);                     // giá trị handler trả về
   });
```

::: details Câu hỏi thường gặp
- Do minimal APIs support filters?
- Minimal API có filter không?
- How does an endpoint filter short-circuit?
- Endpoint filter giống loại filter nào của MVC?
:::

### Vì sao Minimal API không có 5 loại filter như MVC {#why-one}

**5 loại filter của MVC gắn với 5 chặng trong pipeline MVC; Minimal API không có các chặng đó, nên không có chỗ để gắn.** Bảng dưới đặt từng chặng MVC cạnh thứ thay thế nó trong Minimal API:

| Chặng trong MVC | Minimal API |
|---|---|
| Authorization filter | Đã có `UseAuthorization` middleware và `.RequireAuthorization()` |
| Resource filter, trước một bước model binding riêng | Không có bước binding riêng: lúc khởi động, framework sinh sẵn một hàm vừa bind tham số vừa gọi handler |
| Action filter quanh action | **Endpoint filter** đứng đúng chỗ này |
| Exception filter | Đã có `UseExceptionHandler` |
| Result filter quanh việc ghi `IActionResult` | Handler trả `IResult`, nó tự ghi ra response; endpoint filter đã đọc được giá trị trả về |

Minimal API (.NET 6) được thiết kế nhẹ và nhanh ngay từ đầu, không mang theo `ActionDescriptor`, `ModelState` hay bước thực thi kết quả của MVC. Endpoint filter chỉ được thêm ở .NET 7, đặt đúng một chỗ còn thiếu: quanh lời gọi handler, sau khi đã bind. Hai việc auth và bắt lỗi thì từ lâu đã nằm ở middleware.

::: details Câu hỏi thường gặp
- Why do minimal APIs have only one filter type?
- Vì sao Minimal API không có 5 loại filter?
- Minimal API thay authorization filter và exception filter bằng gì?
- When were endpoint filters added?
:::

## Câu hỏi phỏng vấn về filter {#interview}

### Filter là gì? Khác middleware chỗ nào? <Badge type="warning" text="hay gặp" /> {#filters-vs-middleware}

::: tip Trả lời nhanh
Middleware chạy cho mọi request và chỉ thấy `HttpContext`. Filter chạy bên trong MVC, quanh action, nên biết action nào, tham số đã bind, `ModelState`. Việc chung cho cả app (log, correlation id, auth) dùng middleware; việc cần ngữ cảnh action (validate, audit theo action) dùng filter. Xem [bảng so sánh](#vs-middleware).
:::

::: details Câu trả lời mẫu (English)
Middleware runs for every request and only sees the `HttpContext`, so I use it for cross-cutting concerns like logging, correlation IDs, CORS and authentication. Filters run inside the MVC pipeline around a specific action, after routing and model binding, so they know which action is running, its bound arguments and the `ModelState`. I use them for action-specific concerns such as validation or auditing. The order is authorization, resource, action, exception and result filters. For minimal APIs the equivalent is an endpoint filter.
:::

::: warning Bẫy & follow-up
**"Exception filter có bắt được lỗi trong middleware không?"**

Không. Nó chỉ bắt lỗi trong phạm vi MVC. Lỗi toàn cục phải xử lý bằng `UseExceptionHandler` ([Exception handling](/aspnet-core/exception-handling)).

**"Filter cần inject service thì làm sao?"**

Dùng `ServiceFilter` (filter đăng ký trong DI), `TypeFilter`, hoặc đăng ký toàn cục `Filters.Add<T>()`. Attribute thường không inject qua constructor được. Xem [Đăng ký](#register).

**"Minimal API có filter không?"**

Có endpoint filter (`AddEndpointFilter`), một loại duy nhất, không chia 5 loại như MVC.
:::

::: details Câu hỏi thường gặp
- What is a filter and how is it different from middleware?
- Filter là gì? Khác middleware chỗ nào?
- Can an exception filter catch errors from middleware?
- Filter cần inject service thì làm sao?
:::
