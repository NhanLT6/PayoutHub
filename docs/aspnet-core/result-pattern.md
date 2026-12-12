---
title: "Result pattern"
---

# Result pattern

Cách thứ hai để báo lỗi, đặt cạnh exception. Đọc sau [Exception handling](/aspnet-core/exception-handling). PayoutHub theo plan vẫn dùng exception + handler; trang này để hiểu, so sánh và trả lời được khi bị hỏi "sao không dùng Result?".

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="rAcc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker><marker id="rOk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headOk" d="M0 0L10 5L0 10z"/></marker><marker id="rBad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headBad" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## 1. Ý tưởng của Result pattern: lỗi là giá trị trả về {#idea}

**Result pattern cho method trả về một object nói thành công hoặc thất bại thay vì `throw`, nên lỗi đi theo đường `return` như mọi giá trị khác.**

**Result pattern**: method **trả về** một object nói "thành công (kèm giá trị)" hoặc "thất bại (kèm lỗi)", thay vì `throw`. Lỗi là **một giá trị bình thường**, đi theo đường `return` như mọi giá trị khác.

**Exception**: lỗi **nhảy** ra khỏi luồng, bay ngược qua các tầng cho tới chỗ có `catch`. Các tầng ở giữa không thấy gì.

Bạn đã dùng Result pattern phiên bản mini trong <T>BCL</T> rồi: `int.TryParse`, `Dictionary.TryGetValue`. Chúng trả `bool` thay vì ném exception, vì "chuỗi không phải số" là chuyện bình thường, không phải sự cố.

Hình dưới so sánh cùng một lỗi (duyệt một payout đã duyệt rồi): với exception, `Payout.Approve()` ném `InvalidStateException`, lỗi bay thẳng lên `ExceptionHandler` (map sang 409) và nhảy qua service, controller; với Result, `Payout.Approve()` trả `Error.Conflict(…)`, service thấy `IsFailure` thì `return result`, controller gọi `this.ToProblem(error)` thành HTTP 409 + ProblemDetails mà không exception nào xảy ra.

<Compare :labels="['Exception', 'Result']" caption="Cùng một lỗi: duyệt một payout đã duyệt rồi. Với exception, lỗi nhảy qua các tầng; với Result, lỗi được trả về qua từng tầng.">
<template #a>
<svg viewBox="0 0 720 330" role="img" aria-label="Exception bay từ domain thẳng lên handler, bỏ qua service và controller"><g font-size="13" class="mono" text-anchor="middle"><rect class="boxOk" x="200" y="16" width="260" height="44" rx="8"/><text x="330" y="36">ExceptionHandler</text><text x="330" y="52" font-size="11" class="okT">map InvalidStateException → 409</text><rect class="box" x="200" y="104" width="260" height="44" rx="8"/><text x="330" y="131">PayoutsController.Approve</text><rect class="box" x="200" y="186" width="260" height="44" rx="8"/><text x="330" y="213">PayoutApprovalService</text><rect class="boxBad" x="200" y="268" width="260" height="44" rx="8"/><text x="330" y="288">Payout.Approve()</text><text x="330" y="304" font-size="11" class="badT">throw InvalidStateException</text></g><path class="lnBad dash" d="M470 290 C 560 290, 560 38, 464 38" marker-end="url(#rBad)"/><g font-size="12"><text x="572" y="150" class="badT">bay thẳng lên,</text><text x="572" y="166" class="badT">nhảy qua 2 tầng</text><text x="180" y="122" text-anchor="end" class="muted">không thấy lỗi,</text><text x="180" y="138" text-anchor="end" class="muted">code sau bị bỏ qua</text><text x="180" y="204" text-anchor="end" class="muted">không thấy lỗi,</text><text x="180" y="220" text-anchor="end" class="muted">code sau bị bỏ qua</text></g></svg>
</template>
<template #b>
<svg viewBox="0 0 720 330" role="img" aria-label="Result được trả về qua từng tầng, controller map sang HTTP"><g font-size="13" class="mono" text-anchor="middle"><rect class="boxOk" x="200" y="16" width="260" height="44" rx="8"/><text x="330" y="36">HTTP 409 + ProblemDetails</text><text x="330" y="52" font-size="11" class="okT">không exception nào xảy ra</text><rect class="boxAcc" x="200" y="104" width="260" height="44" rx="8"/><text x="330" y="124">PayoutsController.Approve</text><text x="330" y="140" font-size="11" class="accT">IsFailure → this.ToProblem(error)</text><rect class="boxAcc" x="200" y="186" width="260" height="44" rx="8"/><text x="330" y="206">PayoutApprovalService</text><text x="330" y="222" font-size="11" class="accT">IsFailure → return result</text><rect class="boxAcc" x="200" y="268" width="260" height="44" rx="8"/><text x="330" y="288">Payout.Approve()</text><text x="330" y="304" font-size="11" class="accT">return Error.Conflict(…)</text></g><g class="lnAcc"><line x1="330" y1="266" x2="330" y2="234" marker-end="url(#rAcc)"/><line x1="330" y1="184" x2="330" y2="152" marker-end="url(#rAcc)"/><line x1="330" y1="102" x2="330" y2="64" marker-end="url(#rAcc)"/></g><g font-size="12"><text x="480" y="252" class="accT">Result.Failure đi lên</text><text x="480" y="268" class="accT">bằng return thường</text><text x="480" y="170" class="muted">mỗi tầng thấy lỗi,</text><text x="480" y="186" class="muted">quyết định làm gì</text><text x="480" y="88" class="muted">tầng Api đổi lỗi</text><text x="480" y="104" class="muted">nghiệp vụ sang HTTP</text></g></svg>
</template>
</Compare>

::: details Câu hỏi thường gặp
- What is the Result pattern?
- Result pattern là gì?
- How is returning a Result different from throwing an exception?
- Result khác exception ở chỗ nào?
- `TryParse` có phải là Result pattern không?
:::

## 2. Code đầy đủ của Result pattern trong PayoutHub {#full-code}

**Bộ code gồm bốn mảnh: kiểu Error, kiểu Result, domain/service trả Result, và tầng Api đổi Result thành HTTP.** Copy cả bộ là chạy.

::: code-group

```cs [Core/Error.cs]
namespace PayoutHub.Core;

public enum ErrorType { NotFound, Conflict, Validation }

// Lỗi theo ý nghĩa nghiệp vụ, không có status code: Core không biết HTTP
public sealed record Error(string Code, string Message, ErrorType Type)
{
    public static Error NotFound(string code, string message) => new(code, message, ErrorType.NotFound);
    public static Error Conflict(string code, string message) => new(code, message, ErrorType.Conflict);
    public static Error Validation(string code, string message) => new(code, message, ErrorType.Validation);
}
```

```cs [Core/Result.cs]
namespace PayoutHub.Core;

public class Result
{
    protected Result(Error? error) => Error = error;

    public Error? Error { get; }
    public bool IsSuccess => Error is null;
    public bool IsFailure => !IsSuccess;

    public static Result Success() => new(null);
    public static Result Failure(Error error) => new(error);

    // Cho phép viết "return Error.Conflict(...)" trong method trả Result
    public static implicit operator Result(Error error) => Failure(error);
}

public sealed class Result<T> : Result
{
    private readonly T? _value;

    private Result(T value) : base(null) => _value = value;
    private Result(Error error) : base(error) { }

    // Đọc Value khi đang thất bại là lỗi lập trình, nên ném exception là đúng chỗ
    public T Value => IsSuccess
        ? _value!
        : throw new InvalidOperationException("Result is a failure; check IsSuccess first.");

    public static Result<T> Success(T value) => new(value);
    public static new Result<T> Failure(Error error) => new(error);

    public static implicit operator Result<T>(T value) => Success(value);
    public static implicit operator Result<T>(Error error) => Failure(error);
}
```

```cs [Core/Payout.cs]
namespace PayoutHub.Core;

public enum PayoutStatus { Pending, Approved, Paid, Rejected }

public class Payout
{
    public int Id { get; private set; }
    public PayoutStatus Status { get; private set; } = PayoutStatus.Pending;
    public string? ApprovedBy { get; private set; }

    public Result Approve(string approvedBy)
    {
        if (Status != PayoutStatus.Pending) // [!code highlight]
            return Error.Conflict("Payout.NotPending", // [!code highlight]
                $"Payout {Id} is {Status}; only Pending payouts can be approved."); // [!code highlight]

        Status = PayoutStatus.Approved;
        ApprovedBy = approvedBy;
        return Result.Success();
    }
}
```

```cs [Core/PayoutApprovalService.cs]
namespace PayoutHub.Core;

public interface IPayoutRepository
{
    Task<Payout?> FindAsync(int id, CancellationToken ct);
    Task SaveChangesAsync(CancellationToken ct);
}

// Đăng ký: builder.Services.AddScoped<PayoutApprovalService>();
public class PayoutApprovalService(IPayoutRepository repo)
{
    public async Task<Result> ApproveAsync(int id, string approvedBy, CancellationToken ct)
    {
        Payout? payout = await repo.FindAsync(id, ct);
        if (payout is null)
            return Error.NotFound("Payout.NotFound", $"Payout {id} was not found.");

        Result result = payout.Approve(approvedBy);
        if (result.IsFailure) // [!code highlight]
            return result;    // [!code highlight]

        await repo.SaveChangesAsync(ct);
        return Result.Success();
    }
}
```

```cs [Api/ResultExtensions.cs]
using Microsoft.AspNetCore.Mvc;
using PayoutHub.Core;

namespace PayoutHub.Api;

// Chỗ duy nhất biết "loại lỗi nghiệp vụ nào thành status code nào"
public static class ResultExtensions
{
    public static IActionResult ToProblem(this ControllerBase controller, Error error)
    {
        int status = error.Type switch
        {
            ErrorType.NotFound   => StatusCodes.Status404NotFound,
            ErrorType.Conflict   => StatusCodes.Status409Conflict,
            ErrorType.Validation => StatusCodes.Status400BadRequest,
            _                    => StatusCodes.Status500InternalServerError,
        };

        return controller.Problem(statusCode: status, title: error.Code, detail: error.Message);
    }
}
```

```cs [Api/Controllers/PayoutsController.cs]
using Microsoft.AspNetCore.Mvc;
using PayoutHub.Core;

namespace PayoutHub.Api.Controllers;

[ApiController]
[Route("api/payouts")]
public class PayoutsController(PayoutApprovalService approvals) : ControllerBase
{
    [HttpPost("{id:int}/approve")]
    public async Task<IActionResult> Approve(int id, CancellationToken ct)
    {
        Result result = await approvals.ApproveAsync(id, approvedBy: "finance", ct);

        return result.IsSuccess ? NoContent() : this.ToProblem(result.Error!); // [!code highlight]
    }
}
```

:::

Bản dùng exception để so: `Approve` có kiểu trả `void` và `throw new InvalidStateException(...)`, service không cần `if`, controller chỉ một dòng `await approvals.ApproveAsync(...)`, còn việc đổi sang 409 nằm ở `IExceptionHandler`.

::: details Câu hỏi thường gặp
- How do you implement a Result type in C#?
- Viết kiểu Result và Error trong C# thế nào?
- How does the API layer turn a Result into an HTTP response?
- Tầng Api đổi Result thành ProblemDetails / status code ra sao?
- Vì sao Error không chứa status code HTTP?
:::

## 3. Khi nào dùng Result, khi nào dùng exception {#when-to-use}

**Quy tắc dễ nhớ: lỗi đoán trước được thì là Result, sự cố thì là exception.**

- **Payout không ở trạng thái Pending, không tìm thấy merchant, số tiền dưới `MinAmount`**: dùng **Result** (hoặc exception nghiệp vụ). Vì sao: chuyện bình thường của nghiệp vụ, người gọi nên xử lý.
- **DB mất kết nối, timeout gọi FakeBank, bug `NullReferenceException`**: dùng **Exception**. Vì sao: không ai ở giữa xử lý được, để global handler log và trả 500.
- **Lỗi lập trình: gọi sai thứ tự, tham số null không hợp lệ**: dùng **Exception** (`ArgumentException`, `InvalidOperationException`). Vì sao: phải sửa code, không phải xử lý lúc chạy.
- **Validate input hàng loạt (import 10.000 dòng CSV)**: dùng **Result**. Vì sao: muốn gom tất cả lỗi, và ném 10.000 exception thì chậm.

Thực tế hay **dùng cả hai**: Result cho lỗi nghiệp vụ, exception cho sự cố, global handler vẫn là lưới an toàn cuối cùng.

::: details Câu hỏi thường gặp
- When should I use Result instead of exceptions?
- Khi nào dùng Result, khi nào throw exception?
- Should a database timeout be a Result or an exception?
- Lỗi nghiệp vụ nên trả Result hay ném exception?
- Can you mix Result and exceptions in one codebase?
:::

### Được và mất: exception + handler so với Result {#trade-offs}

**Result làm lỗi hiện rõ trong chữ ký method và rẻ khi lỗi xảy ra nhiều, đổi lại mỗi tầng giữa phải tự `if` và người gọi có thể quên kiểm tra.**

- **Nhìn chữ ký method**: exception + handler: `Task Approve()`, không biết có thể lỗi gì. Result: `Task<Result> Approve()`, biết ngay có thể thất bại.
- **Code ở tầng giữa**: exception + handler: gọn, không `if`. Result: mỗi tầng phải `if (r.IsFailure) return r;`.
- **Quên xử lý lỗi**: exception + handler: vẫn an toàn, exception tự bay lên handler. Result: có thể quên kiểm tra `IsFailure` mà đi tiếp.
- **Hiệu năng khi lỗi xảy ra nhiều**: exception + handler: `throw` tốn cỡ micro giây (dựng stack trace). Result: như một lần `return`.
- **Gom nhiều lỗi một lúc**: exception + handler: khó, exception dừng ở lỗi đầu tiên. Result: dễ, `Result` có thể chứa danh sách `Error`.

::: details Câu hỏi thường gặp
- What are the pros and cons of the Result pattern?
- Result pattern được gì, mất gì so với exception?
- What happens if a caller forgets to check IsFailure?
- Quên kiểm tra lỗi thì exception hay Result an toàn hơn?
- Is throwing exceptions slower than returning a Result?
:::

## 4. Dễ nhầm: Result với ProblemDetails, TryXxx, null và Exception {#confusions}

**Result là kiểu C# mang `Error` đi giữa các tầng; nó khác ProblemDetails (format JSON cho client), khác `TryXxx` và `null` (không nói vì sao lỗi), và khác Exception (cơ chế điều khiển luồng).**

- **Result và ProblemDetails**: Result là kiểu trong code C#, đi giữa các tầng. <T>ProblemDetails</T> là format JSON trả cho client. Tầng Api đổi cái này sang cái kia.
- **Result và TryXxx(out)**: cùng ý tưởng. `TryParse` chỉ trả `bool`, không nói vì sao lỗi. Result mang theo `Error`.
- **Result và trả `null`**: `null` chỉ nói "không có", không nói vì sao, và dễ bị quên kiểm tra. Result bắt người gọi nhìn thấy lỗi.
- **Error và Exception**: `Error` là dữ liệu: code, message, loại. Exception là cơ chế điều khiển luồng, kèm <T>stack trace</T>.

::: details Câu hỏi thường gặp
- What is the difference between Result and ProblemDetails?
- Result và ProblemDetails khác nhau thế nào?
- Why not just return null instead of a Result?
- Trả `null` thay cho Result thì có vấn đề gì?
- Error khác Exception ở điểm nào?
:::

## Hỏi đáp về Result pattern {#qa}

**Các câu đào sâu: có nên dùng thư viện, railway-oriented programming, domain method nên trả Result hay throw, union trong C#, và cách trả lời phỏng vấn về exception và Result.**

### Hỏi đáp thiết kế Result: thư viện, railway, domain method, union {#qa-design}

**Nhóm câu thiết kế: thư viện Result có sẵn, cách viết kiểu railway, entity nên trả Result hay throw, và kiểu union từ C# 15.**

::: details Có nên dùng thư viện thay vì tự viết Result?
Có vài thư viện phổ biến: **ErrorOr**, **FluentResults**, **Ardalis.Result**, **OneOf**. Chúng thêm sẵn `Match`, `Map`, nhiều lỗi một lúc, map sang `IResult` của <T>Minimal API</T>. Với PayoutHub, quy ước của project là không thêm package khi chưa cần, và tự viết khoảng 40 dòng như trên là đủ hiểu bản chất. Đi làm thì theo convention của team.
:::

::: details "Railway-oriented programming" là gì?
Cách nhìn chuỗi xử lý như hai đường ray: ray thành công và ray thất bại. Mỗi bước chạy khi đang ở ray thành công; lỗi một lần là chuyển sang ray thất bại và các bước sau bị bỏ qua. Trong code là các method nối nhau như `Bind`, `Map`:

```cs
// Với thư viện hoặc tự viết thêm Bind/Map:
return await FindPayout(id)
    .Bind(p => p.Approve(user))
    .Bind(_ => Save());
```

Gọn hơn chuỗi `if (IsFailure) return`, nhưng khó đọc với người chưa quen và khó debug. Trong C# phần lớn team chọn `if` cho rõ ràng.
:::

::: details Domain method (entity) nên trả Result hay throw?
Hai trường phái đều có lý. Throw: entity tự bảo vệ <T>invariant</T>, ai gọi sai là sự cố. Result: vi phạm rule nghiệp vụ là chuyện có thể xảy ra (user bấm Approve hai lần), nên là giá trị trả về. PayoutHub chọn throw theo [plan](/progress/plan) để luyện exception handler. Trả lời phỏng vấn: nêu cả hai, nói mình chọn gì và vì sao.
:::

::: details C# có sẵn kiểu union như F# hay Rust không?
Có từ **C# 15** (.NET 11, dự kiến ra tháng 11/2026, hiện đang preview): từ khoá `union` khai báo một giá trị là đúng một trong vài kiểu, và `switch` thiếu nhánh thì compiler cảnh báo.

```cs
public record Approved(int PayoutId);
public record NotFound(int PayoutId);
public record NotPending(string CurrentStatus);

public union PayoutResult(Approved, NotFound, NotPending);

string message = result switch
{
    Approved a   => "ok",
    NotFound n   => "404",
    NotPending p => "409",   // bỏ dòng này là compiler cảnh báo
};
```

BCL chưa có sẵn kiểu `Result<T, E>` dựng trên union; hiện vẫn tự viết hoặc dùng thư viện như trên.
:::

::: details Câu hỏi thường gặp
- Should I use a library like ErrorOr or FluentResults?
- Có nên dùng thư viện Result thay vì tự viết?
- What is railway-oriented programming?
- Domain entity nên trả Result hay throw exception?
- Does C# have discriminated unions?
:::

### Hỏi đáp phỏng vấn: exception hay Result, exception có chậm không {#qa-interview}

**Hai câu phỏng vấn hay gặp: dùng exception hay Result cho lỗi nghiệp vụ, và exception có thật sự chậm không.**

::: details "Bạn dùng exception hay Result cho lỗi nghiệp vụ?" (trả lời mẫu)
"Tuỳ loại lỗi. Sự cố ngoài ý muốn như mất kết nối DB thì luôn là exception, để global handler log và trả 500. Lỗi nghiệp vụ đoán trước được, như duyệt payout đã duyệt, thì mình nghiêng về Result vì chữ ký method nói rõ là có thể thất bại, và không tốn chi phí exception khi lỗi xảy ra thường xuyên. Nếu team đã quen exception + handler thì mình theo cách đó, miễn là thống nhất trong cả codebase. Cái tệ nhất là trộn lẫn mỗi chỗ một kiểu."
:::

::: details "Exception chậm thật không?"
Chậm hơn `return` nhiều lần vì phải dựng <T>stack trace</T> và tìm `catch`, cỡ micro giây cho mỗi lần `throw`. Với một request thỉnh thoảng lỗi thì không đáng kể. Thành vấn đề khi lỗi là **luồng thường xuyên**: validate hàng chục nghìn dòng, hay endpoint bị gọi sai liên tục. Lý do chính để chọn Result vẫn là thiết kế (lỗi hiện rõ), hiệu năng chỉ là lý do phụ.
:::

::: details Câu hỏi thường gặp
- Do you use exceptions or Result for business errors?
- Bạn dùng exception hay Result cho lỗi nghiệp vụ?
- Are exceptions really slow in .NET?
- Exception chậm thật không?
:::

## Tự kiểm tra: Result pattern {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Lỗi nào dưới đây nên là Result, lỗi nào là exception: (a) merchant không tồn tại, (b) SQL Server timeout, (c) tổng payout dưới MinAmount?

   ::: details Đáp án
   (a) và (c) là lỗi nghiệp vụ đoán trước được: Result (hoặc exception nghiệp vụ, nếu team chọn cách đó). (b) là sự cố hạ tầng: exception, để global handler lo. Xem [Khi nào dùng Result, khi nào dùng exception](#when-to-use).
   :::

2. Vì sao Error không chứa status code HTTP?

   ::: details Đáp án
   Error nằm ở Core, mà Core không được biết HTTP. Tầng Api mới quyết định NotFound thành 404. Nhờ vậy cùng Core dùng được cho một background job, nơi không có HTTP. Xem [Code đầy đủ](#full-code).
   :::

3. Điểm yếu lớn nhất của Result so với exception là gì?

   ::: details Đáp án
   Người gọi có thể quên kiểm tra `IsFailure` và chạy tiếp như thể thành công. Exception thì không quên được: không ai bắt là nó bay lên handler. Xem [Được và mất](#trade-offs).
   :::
