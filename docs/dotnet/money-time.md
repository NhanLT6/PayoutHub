---
title: "Tiền và thời gian: decimal, làm tròn, DateTimeOffset, UTC"
---

# Tiền và thời gian: decimal, làm tròn, DateTimeOffset, UTC

PayoutHub làm hai việc mà sai một chút là có người mất tiền: cộng hoa hồng của nhiều conversion thành một payout, và gom conversion theo tháng để trả cho affiliate. Hai việc đó hỏng theo hai cách rất quen trong họp: "tổng hoa hồng lệch vài xu so với báo cáo" và "payout tháng 12 thiếu mấy đơn của sáng ngày 1". Trang này đi qua nguyên nhân của từng triệu chứng: `double` không giữ đúng số thập phân, cách làm tròn mặc định của .NET, cột `decimal(p,s)` trong SQL Server, `DateTime` không mang múi giờ, và cách test code phụ thuộc giờ hiện tại bằng `TimeProvider`.

Liên quan: [Value type và reference type](/dotnet/csharp-types#value-reference) (vì `decimal`, `DateTime` đều là struct), [EF Core](/data/ef-core) cho phần cấu hình cột, [Job định kỳ](/integrations/scheduled-jobs) cho job chốt payout cuối tháng.

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="mtInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker><marker id="mtBad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headBad" d="M0 0L10 5L0 10z"/></marker><marker id="mtOk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headOk" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: tiền và thời gian trong một payout {#topic-map}

**Bên trái là đường đi của một con số tiền (cộng, làm tròn, ghi xuống cột SQL), bên phải là đường đi của một mốc giờ (một conversion lúc 00:30 sáng 1/12 giờ Việt Nam rơi sang tháng 11 nếu cắt tháng theo UTC).** Bốn bẫy đỏ: `double` cộng ra số lẻ, C# và SQL làm tròn khác nhau, quên `HasPrecision`, và giá trị `DateTime` đọc từ DB có `Kind` là `Unspecified`.

<div class="fig">
<svg viewBox="0 0 720 260" role="img" aria-label="Bên trái: double cộng 0.1 và 0.2 ra 0.30000000000000004, decimal ra 0.3; số 2.345 làm tròn trong C# ra 2.34, trong SQL ra 2.35; cột decimal(18,2). Bên phải: hai trục thời gian UTC và giờ Việt Nam; nửa đêm 1/12 giờ Việt Nam là 17:00 ngày 30/11 UTC, nên bảy giờ đầu tháng rơi sang tháng trước nếu cắt theo UTC; ba giá trị Kind của DateTime; TimeProvider để test.">
<line class="lnMuted" x1="360" y1="16" x2="360" y2="244"/>
<a :href="$withBase('/dotnet/money-time#problem')" style="text-decoration:none"><text x="30" y="40" font-size="12" class="mono badT">double: 0.1 + 0.2 = 0.30000000000000004</text><text x="30" y="62" font-size="12" class="mono okT">decimal: 0.1m + 0.2m = 0.3m</text></a>
<a :href="$withBase('/dotnet/money-time#rounding')" style="text-decoration:none"><line class="ln" x1="60" y1="112" x2="300" y2="112"/><line class="ln" x1="80" y1="106" x2="80" y2="118"/><line class="ln" x1="180" y1="106" x2="180" y2="118"/><line class="ln" x1="280" y1="106" x2="280" y2="118"/><text x="80" y="100" font-size="11" text-anchor="middle" class="mono">2.34</text><text x="180" y="100" font-size="11" text-anchor="middle" class="mono">2.345</text><text x="280" y="100" font-size="11" text-anchor="middle" class="mono">2.35</text><circle class="boxAcc" cx="180" cy="112" r="5"/><path class="lnOk" d="M174 126 Q130 140 86 126" marker-end="url(#mtOk)"/><path class="lnBad" d="M186 126 Q230 140 274 126" marker-end="url(#mtBad)"/><text x="110" y="152" font-size="11" text-anchor="middle" class="okT">C# Math.Round</text><text x="250" y="152" font-size="11" text-anchor="middle" class="badT">SQL ROUND</text></a>
<a :href="$withBase('/dotnet/money-time#sql-precision')" style="text-decoration:none"><path class="box" d="M60 186 V218 A28 7 0 0 0 116 218 V186"/><ellipse class="boxAcc" cx="88" cy="186" rx="28" ry="7"/><text x="132" y="200" font-size="12" class="mono">decimal(18,2)</text><text x="132" y="220" font-size="11" class="badT">quên HasPrecision</text></a>
<a :href="$withBase('/dotnet/money-time#month-boundary')" style="text-decoration:none"><text x="376" y="64" font-size="11" class="mono">UTC</text><line class="ln" x1="410" y1="60" x2="700" y2="60"/><text x="376" y="124" font-size="11" class="mono">VN</text><line class="ln" x1="410" y1="120" x2="700" y2="120"/><rect class="boxBad" x="520" y="52" width="84" height="16" rx="3" opacity="0.6"/><line class="lnAcc" x1="520" y1="40" x2="520" y2="132" stroke-dasharray="4 3"/><line class="lnMuted" x1="604" y1="40" x2="604" y2="68" stroke-dasharray="4 3"/><text x="520" y="34" font-size="10" text-anchor="middle" class="mono">17:00 30/11</text><text x="604" y="34" font-size="10" text-anchor="middle" class="mono">00:00 1/12</text><text x="520" y="146" font-size="10" text-anchor="middle" class="mono accT">00:00 1/12</text><circle class="boxOk" cx="526" cy="120" r="5"/><circle class="boxOk" cx="526" cy="60" r="5"/><line class="lnOk" x1="526" y1="65" x2="526" y2="115"/><text x="562" y="90" font-size="11" text-anchor="middle" class="badT">7 giờ rơi sang tháng 11</text></a>
<a :href="$withBase('/dotnet/money-time#datetime-kind')" style="text-decoration:none"><g font-size="11" class="mono"><rect class="box" x="400" y="174" width="56" height="22" rx="4"/><text x="428" y="189" text-anchor="middle">Utc</text><rect class="box" x="466" y="174" width="60" height="22" rx="4"/><text x="496" y="189" text-anchor="middle">Local</text><rect class="boxBad" x="536" y="174" width="100" height="22" rx="4"/><text x="586" y="189" text-anchor="middle">Unspecified</text></g><text x="586" y="212" font-size="10.5" text-anchor="middle" class="badT">đọc từ DB ra</text></a>
<a :href="$withBase('/dotnet/money-time#time-provider')" style="text-decoration:none"><circle class="box" cx="414" cy="232" r="10"/><path class="ln" d="M414 225 v7 l5 3"/><text x="432" y="236" font-size="11.5">TimeProvider: test giờ giả</text></a></svg>
<p class="fig-caption">Tự hỏi: conversion lúc 00:30 sáng 1/12 giờ VN (chấm xanh) là cùng một thời điểm trên hai trục. Vì sao trên trục UTC nó lại nằm trong vùng đỏ của tháng 11?</p>
</div>

## 1. Tổng hoa hồng lệch vài xu: double không giữ đúng 0,1 {#problem}

**`double` lưu số theo cơ số 2, nên những số rất bình thường như 0,1 hay 0,2 chỉ được lưu gần đúng, và sai số cộng dồn qua mỗi phép tính.**

Giả định một affiliate có 1.000 conversion, mỗi conversion hoa hồng 0,10 USD. Cộng bằng `double` thì tổng không ra đúng 100:

```csharp
double total = 0;
for (int i = 0; i < 1000; i++) total += 0.1;
Console.WriteLine(total);          // 99.9999999999986
Console.WriteLine(0.1 + 0.2);      // 0.30000000000000004 (.NET Core 3.0+ in đủ chữ số)
```

- Sai số nhỏ, nhưng khi so `total == 100` hoặc làm tròn xuống thì payout thiếu 0,01 USD, và báo cáo SQL (cộng bằng cột `decimal`) cho ra số khác app.
- `float` cũng lưu cơ số 2 và còn kém chính xác hơn. Hai kiểu này hợp cho đo đạc, đồ hoạ, xác suất, nơi sai số nhỏ chấp nhận được.

::: details Câu hỏi thường gặp
- Why does 0.1 + 0.2 not equal 0.3 in C#?
- Vì sao tổng hoa hồng lệch vài xu so với báo cáo?
- Can I use double for money?
- Dùng double cho tiền có sao không?
:::

## 2. decimal lưu số thập phân đúng như người viết {#decimal}

**`decimal` lưu một số nguyên 96 bit kèm số chữ số sau dấu phẩy (cơ số 10), nên 0,1 được lưu đúng là 0,1 và phép cộng, trừ tiền không sinh sai số.**

```csharp
Console.WriteLine(0.1m + 0.2m == 0.3m);   // True
Console.WriteLine(1m / 3m * 3m);          // 0.9999999999999999999999999999
```

- `decimal` giữ khoảng 28–29 chữ số có nghĩa. Đổi lại, nó chậm hơn `double` vì CPU không có lệnh phần cứng cho nó; với tiền, đúng quan trọng hơn nhanh.
- `decimal` **không** chữa phép chia: chia hoa hồng 10 USD cho 3 người vẫn ra số lẻ vô hạn. Phải làm tròn và quyết định người nào nhận phần dư 0,01.
- PayoutHub đã đúng hướng: `Money(decimal Amount, string Currency)` trong `src/PayoutHub.Core/Domain/Money.cs` dùng `decimal`, và cộng hai `Money` khác tiền tệ thì ném exception.

::: details Câu hỏi thường gặp
- double vs decimal: which one for money?
- decimal khác double thế nào?
- Is decimal slower than double?
- Chia tiền cho 3 người thì phần lẻ xử lý sao?
:::

### Làm tròn: Math.Round mặc định là banker's rounding {#rounding}

**`Math.Round` mặc định dùng `MidpointRounding.ToEven`: số đứng đúng giữa (đuôi 5) được làm tròn về chữ số chẵn gần nhất, không phải luôn làm tròn lên như cách học ở trường.**

```csharp
Math.Round(2.345m, 2);                                // 2.34 (4 là chẵn)
Math.Round(2.355m, 2);                                // 2.36 (6 là chẵn)
Math.Round(2.345m, 2, MidpointRounding.AwayFromZero); // 2.35
```

- Cách này gọi là banker's rounding. Ngân hàng dùng nó vì trên nhiều số, lần làm tròn lên và lần làm tròn xuống bù nhau, nên tổng không bị kéo lệch về một phía.
- SQL Server `ROUND(2.345, 2)` trả `2.350`, tức là làm tròn ra xa số 0. Vì vậy nếu app làm tròn bằng C# còn báo cáo làm tròn bằng SQL, hai bên lệch nhau 0,01 ở đúng những dòng có đuôi 5.
- Quy tắc làm tròn là **quyết định nghiệp vụ**: hỏi bên finance hoặc hợp đồng với merchant, rồi ghi `MidpointRounding` ra rõ ở mọi chỗ, đừng dựa vào mặc định.

::: details Câu hỏi thường gặp
- What is banker's rounding?
- Math.Round(2.5) ra 2 hay 3?
- Why do C# and SQL Server round differently?
- Vì sao làm tròn trong app và trong báo cáo SQL ra khác nhau?
:::

### Làm tròn từng dòng hay làm tròn tổng {#round-where}

**Làm tròn ở bước nào quyết định tổng cuối, vì làm tròn từng dòng rồi cộng thường ra số khác với cộng đủ chữ số rồi làm tròn một lần.**

Giả định ba conversion có hoa hồng tính theo tỷ lệ 3,5%: 0,1155; 0,1155; 0,1155 USD. Làm tròn từng dòng (`AwayFromZero`) ra 0,12 × 3 = 0,36. Cộng trước rồi làm tròn ra 0,3465 → 0,35.

- Chọn một chỗ làm tròn và giữ nhất quán. Một cách hay dùng là làm tròn mỗi conversion khi lưu (số affiliate thấy trên từng dòng), rồi payout là tổng các số đã làm tròn, để tổng luôn khớp với danh sách affiliate xem được (nhận định).
- Tỷ lệ hoa hồng cần nhiều chữ số hơn tiền, ví dụ `decimal(9,4)` cho 3,5000%. Số chữ số sau dấu phẩy của tiền đi theo tiền tệ (<T>ISO 4217</T>): USD có 2, VND có 0.

::: details Câu hỏi thường gặp
- Should I round each line or the total?
- Làm tròn từng dòng hay làm tròn tổng?
- Why does the payout total not match the sum of the lines?
- Vì sao tổng payout không bằng tổng các dòng hiển thị?
:::

## 3. Cột SQL decimal(p,s) và HasPrecision trong EF Core {#sql-precision}

**Cột `decimal(p,s)` trong SQL Server chỉ giữ `p` chữ số, trong đó `s` chữ số sau dấu phẩy, nên giá trị dài hơn bị cắt khi ghi xuống, và EF Core chỉ biết `p`, `s` nếu bạn khai báo.**

- Không cấu hình gì thì provider SQL Server của EF Core map `decimal` thành `decimal(18,2)` và ghi một warning lúc build model: giá trị không vừa sẽ bị cắt âm thầm. Tỷ lệ 0,035 vẫn vừa, nhưng 0,0355 ghi xuống thành 0,04 hoặc 0,03 tuỳ đường đi, và không ai thấy lỗi.
- Khai báo bằng Fluent API `HasPrecision(18, 2)` (EF Core 5+) hoặc attribute `[Precision(18, 2)]` (EF Core 6+). PayoutHub đang để việc này ở TODO 1 trong `ConversionConfiguration.cs`.
- Đọc warning lúc chạy migration: đó là cách rẻ nhất để biết cột tiền nào chưa khai báo.

```csharp
builder.Property(p => p.CommissionRate).HasPrecision(9, 4);   // 3.5000 %
```

::: details Câu hỏi thường gặp
- What is the default precision of a decimal column in EF Core?
- EF Core map decimal sang SQL Server mặc định là gì?
- How do I configure decimal precision in EF Core?
- Cột decimal(18,2) nghĩa là gì?
:::

## 4. Payout tháng lệch một ngày ở múi giờ VN: DateTime không mang múi giờ {#datetime-kind}

**`DateTime` chỉ lưu ngày giờ cộng một cờ `Kind` (`Utc`, `Local`, `Unspecified`), không lưu múi giờ, nên cùng một giá trị có thể được hiểu thành hai thời điểm cách nhau 7 tiếng.**

Triệu chứng hay gặp: job chốt payout chạy lúc 00:05 sáng 1/12 giờ Việt Nam, đọc `DateTime.UtcNow.Month` và thấy vẫn là 11. Job tưởng tháng 12 chưa bắt đầu và chốt nhầm kỳ.

- `DateTime.Now` lấy múi giờ của **máy chạy app**. Máy dev ở VN ra giờ +7, server cloud thường để UTC, nên code đúng trên máy Nhân mà sai trên server.
- Giá trị đọc từ cột `datetime2` qua EF Core có `Kind = Unspecified`. Gọi `.ToUniversalTime()` trên giá trị `Unspecified` thì .NET coi nó là giờ máy, nên trên máy VN nó bị trừ thêm 7 tiếng dù giá trị đã là UTC.
- PayoutHub đặt tên `Conversion.OccurredAtUtc`: tên nói lên quy ước, nhưng kiểu `DateTime` không ép được quy ước đó.

::: details Câu hỏi thường gặp
- Why is my monthly payout off by one day in Vietnam time?
- Vì sao job cuối tháng chốt nhầm tháng?
- What is DateTime.Kind?
- DateTime.Now và DateTime.UtcNow khác gì khi chạy trên server?
:::

### DateTimeOffset và lưu UTC {#utc}

**`DateTimeOffset` lưu ngày giờ kèm độ lệch so với UTC, nên một giá trị luôn chỉ đúng một thời điểm, bất kể máy nào đọc.**

```csharp
var vn = new DateTimeOffset(2026, 12, 1, 0, 30, 0, TimeSpan.FromHours(7));
Console.WriteLine(vn.UtcDateTime);   // 30/11/2026 17:30:00, Kind = Utc
```

- Quy tắc an toàn: **lưu và tính toán bằng UTC, chỉ đổi sang giờ địa phương khi hiển thị**. EF Core trên SQL Server map `DateTimeOffset` sang cột `datetimeoffset`.
- `DateTimeOffset` giữ offset (+07:00), không giữ múi giờ. Việt Nam không có giờ mùa hè nên offset luôn +7; với múi giờ có giờ mùa hè, cần `TimeZoneInfo` để biết offset của từng ngày.

::: details Câu hỏi thường gặp
- DateTime vs DateTimeOffset: which should I store?
- Nên lưu DateTime hay DateTimeOffset?
- Why store timestamps in UTC?
- DateTimeOffset có lưu múi giờ không?
:::

### Ranh giới tháng tính theo múi giờ của nghiệp vụ {#month-boundary}

**"Tháng 12" là khái niệm của nghiệp vụ ở một múi giờ cụ thể, nên phải tính mốc đầu và cuối tháng theo múi giờ đó rồi mới đổi sang UTC để lọc dữ liệu.**

Nếu viết `WHERE OccurredAtUtc >= '2026-12-01'`, mốc đó là nửa đêm UTC, tức 07:00 sáng 1/12 giờ VN. Mọi conversion từ 00:00 đến 07:00 sáng ngày 1 rơi sang kỳ tháng 11.

```csharp
TimeZoneInfo vnZone = TimeZoneInfo.FindSystemTimeZoneById("Asia/Ho_Chi_Minh");
var startLocal = new DateTime(2026, 12, 1, 0, 0, 0, DateTimeKind.Unspecified);
DateTime startUtc = TimeZoneInfo.ConvertTimeToUtc(startLocal, vnZone);   // 30/11 17:00 UTC
DateTime endUtc = TimeZoneInfo.ConvertTimeToUtc(startLocal.AddMonths(1), vnZone);
```

- Múi giờ của kỳ payout nên là cấu hình (theo merchant hoặc theo hợp đồng), không phải giờ của server. ID kiểu IANA như `Asia/Ho_Chi_Minh` chạy được trên Windows từ .NET 6 khi có ICU.

::: details Câu hỏi thường gặp
- How do I calculate month boundaries in a specific time zone?
- Lọc conversion theo tháng giờ Việt Nam thế nào?
- Why are early-morning orders on the 1st counted in the previous month?
- Vì sao đơn sáng sớm ngày 1 bị tính vào tháng trước?
:::

## 5. TimeProvider: test code phụ thuộc giờ hiện tại {#time-provider}

**Code gọi thẳng `DateTime.UtcNow` không test được trường hợp "đúng nửa đêm cuối tháng", vì test không điều khiển được đồng hồ; `TimeProvider` (.NET 8+) biến đồng hồ thành một dependency inject được.**

::: code-group
```csharp [PayoutPeriodService.cs]
namespace PayoutHub.Core;

public sealed class PayoutPeriodService(TimeProvider clock, TimeZoneInfo businessZone)
{
    // Kỳ payout đang mở: tháng hiện tại theo múi giờ nghiệp vụ.
    public (DateTime StartUtc, DateTime EndUtc) CurrentPeriod()
    {
        DateTimeOffset nowLocal = TimeZoneInfo.ConvertTime(clock.GetUtcNow(), businessZone);
        var start = new DateTime(nowLocal.Year, nowLocal.Month, 1, 0, 0, 0, DateTimeKind.Unspecified);
        return (TimeZoneInfo.ConvertTimeToUtc(start, businessZone),
                TimeZoneInfo.ConvertTimeToUtc(start.AddMonths(1), businessZone));
    }
}
```
```csharp [Program.cs]
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton(TimeZoneInfo.FindSystemTimeZoneById("Asia/Ho_Chi_Minh"));
builder.Services.AddSingleton<PayoutPeriodService>();
```
```csharp [PayoutPeriodServiceTests.cs]
var clock = new FakeTimeProvider(new DateTimeOffset(2026, 11, 30, 17, 5, 0, TimeSpan.Zero));
var sut = new PayoutPeriodService(clock, TimeZoneInfo.FindSystemTimeZoneById("Asia/Ho_Chi_Minh"));
Assert.Equal(new DateTime(2026, 11, 30, 17, 0, 0), sut.CurrentPeriod().StartUtc); // đã sang tháng 12 ở VN
```
:::

- `TimeProvider.System` dùng đồng hồ thật. `FakeTimeProvider` nằm trong package `Microsoft.Extensions.TimeProvider.Testing`, cho phép đặt giờ và gọi `Advance()` để tua đồng hồ. Thêm package này vào project test là việc cần nêu lý do theo luật của repo.
- `PeriodicTimer` và `Task.Delay` có overload nhận `TimeProvider` từ .NET 8, nên job định kỳ cũng test được mà không phải chờ thật.

::: details Câu hỏi thường gặp
- How do you unit test code that uses DateTime.Now?
- Test logic cuối tháng mà không chờ tới cuối tháng thế nào?
- What is TimeProvider in .NET 8?
- FakeTimeProvider dùng thế nào?
:::

## 6. Trade-off khi chọn kiểu tiền và kiểu thời gian {#trade-offs}

**Mỗi lựa chọn ở đây đổi một chút tiện lợi lấy một bảo đảm, nên chọn theo việc dữ liệu đó dùng để trả tiền hay chỉ để xem.**

- **`decimal` hay số nguyên xu** (`long` đếm cent): số nguyên nhanh và không bao giờ có phần lẻ, nhưng mọi chỗ phải nhớ chia 100 và tiền tệ có số chữ số lẻ khác nhau. Với app .NET + SQL Server, `decimal` đi thẳng từ C# xuống cột `decimal` nên ít chỗ sai hơn (nhận định).
- **`DateTimeOffset` hay `DateTime` UTC**: `DateTimeOffset` tự mô tả nên an toàn hơn khi dữ liệu đến từ nhiều múi giờ. `DateTime` UTC gọn hơn và đủ dùng nếu cả team giữ quy ước, nhưng quy ước đó không có compiler kiểm.
- **Khi nào không cần bận tâm**: log, metric, thời gian chạy job chỉ để xem thì `double` và `DateTime.UtcNow` là đủ.

::: details Câu hỏi thường gặp
- Should I store money as decimal or as integer cents?
- Lưu tiền bằng decimal hay bằng số nguyên xu?
- When is DateTime good enough?
- Khi nào dùng DateTime thay vì DateTimeOffset vẫn ổn?
:::

## Câu hỏi phỏng vấn về tiền và thời gian {#interview}

### Vì sao không dùng double cho tiền? {#double-vs-decimal}

::: tip Trả lời nhanh
`double` lưu cơ số 2 nên 0,1 chỉ gần đúng, sai số cộng dồn làm tổng lệch vài xu. `decimal` lưu cơ số 10 nên cộng trừ tiền chính xác, đổi lại chậm hơn. Phép chia vẫn phải làm tròn có chủ đích. Xem [double](#problem) và [decimal](#decimal).
:::

::: details Câu trả lời mẫu (English)
- Binary floating point can't represent 0.1 exactly; errors accumulate over sums.
- decimal is base-10 with 28–29 significant digits, so addition of money is exact.
- Division still needs an explicit rounding rule and a remainder policy.
- In PayoutHub, Money wraps decimal plus a currency code; rounding mode is explicit.
:::

::: warning Bẫy & follow-up
- "decimal là chính xác tuyệt đối": sai, `1m / 3m` vẫn phải làm tròn.
- Follow-up: "Math.Round(2.5) ra mấy?" Ra 2, vì mặc định là banker's rounding, còn SQL `ROUND` ra xa số 0 ([Làm tròn](#rounding)).
- Follow-up: "Cột SQL thì sao?" Khai báo `HasPrecision`, đừng để mặc định `decimal(18,2)` cho tỷ lệ ([Cột SQL](#sql-precision)).
:::

::: details Câu hỏi thường gặp
- Why shouldn't you use double for money?
- Vì sao không dùng double cho tiền?
- Explain floating point errors with money.
:::

### DateTime và DateTimeOffset khác nhau thế nào? Lưu giờ ra sao? {#datetime-vs-datetimeoffset}

::: tip Trả lời nhanh
`DateTime` chỉ có cờ `Kind`, không có múi giờ, nên dễ bị hiểu sai 7 tiếng; `DateTimeOffset` mang offset nên chỉ đúng một thời điểm. Lưu UTC, đổi sang giờ địa phương khi hiển thị, và tính ranh giới tháng theo múi giờ nghiệp vụ. Inject `TimeProvider` để test. Xem [DateTime Kind](#datetime-kind) và [Ranh giới tháng](#month-boundary).
:::

::: details Câu trả lời mẫu (English)
- DateTime has a Kind flag but no time zone; values read from SQL come back Unspecified.
- DateTimeOffset carries the offset, so it identifies one instant.
- Store UTC, convert for display, compute business periods in the business time zone.
- Inject TimeProvider (.NET 8) so tests can freeze the clock at month end.
:::

::: warning Bẫy & follow-up
- "Lưu DateTimeOffset là có múi giờ": sai, nó chỉ có offset, không biết giờ mùa hè.
- Follow-up: "Payout tháng 12 thiếu đơn sáng ngày 1?" Mốc lọc đang là nửa đêm UTC.
:::

::: details Câu hỏi thường gặp
- DateTime vs DateTimeOffset in .NET?
- Lưu thời gian trong DB thế nào cho đúng?
- How do you handle time zones in a payout system?
:::

## Tự kiểm tra: tiền và thời gian {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Báo cáo SQL ra tổng hoa hồng 1.250,35 USD, app ra 1.250,34 USD. Nhân kiểm gì trước?

   ::: details Đáp án
   Kiểm hai chỗ làm tròn. C# `Math.Round` mặc định làm tròn về chữ số chẵn, SQL `ROUND` làm tròn ra xa số 0, nên các dòng có đuôi 5 lệch nhau 0,01. Kiểm thêm việc làm tròn từng dòng hay làm tròn tổng. Xem [Làm tròn](#rounding).
   :::

2. Tỷ lệ hoa hồng 3,55% (0,0355) đọc lại từ DB chỉ còn hai chữ số sau dấu phẩy. Vì sao không có exception?

   ::: details Đáp án
   Cột đang là `decimal(18,2)` mặc định của EF Core, nên giá trị 0,0355 mất hai chữ số cuối khi ghi. EF Core chỉ ghi một warning lúc build model. Khai báo `HasPrecision(9, 4)` cho cột tỷ lệ. Xem [Cột SQL](#sql-precision).
   :::

3. Test job cuối tháng chạy đúng trên máy Nhân nhưng sai trên server. Nguyên nhân có thể nằm ở dòng code nào?

   ::: details Đáp án
   Dòng gọi `DateTime.Now` hoặc `.ToUniversalTime()` trên giá trị `Unspecified`. Cả hai dựa vào múi giờ của máy: máy Nhân là +7, server thường là UTC. Tính bằng UTC, đổi theo múi giờ nghiệp vụ cấu hình sẵn, và inject `TimeProvider`. Xem [DateTime Kind](#datetime-kind).
   :::

## Nguồn {#sources}

- [Microsoft Learn · Floating-point numeric types (C# reference)](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/builtin-types/floating-point-numeric-types)
- [Microsoft Learn · Math.Round và MidpointRounding](https://learn.microsoft.com/en-us/dotnet/api/system.math.round)
- [Microsoft Learn · ROUND (Transact-SQL)](https://learn.microsoft.com/en-us/sql/t-sql/functions/round-transact-sql)
- [Microsoft Learn · decimal and numeric (Transact-SQL)](https://learn.microsoft.com/en-us/sql/t-sql/data-types/decimal-and-numeric-transact-sql)
- [Microsoft Learn · EF Core entity properties: precision and scale](https://learn.microsoft.com/en-us/ef/core/modeling/entity-properties#precision-and-scale)
- [Microsoft Learn · Choose between DateTime, DateTimeOffset, TimeSpan, and TimeZoneInfo](https://learn.microsoft.com/en-us/dotnet/standard/datetime/choosing-between-datetime)
- [Microsoft Learn · What is TimeProvider?](https://learn.microsoft.com/en-us/dotnet/standard/datetime/timeprovider-overview)
- [Microsoft Learn · Testing with FakeTimeProvider](https://learn.microsoft.com/en-us/dotnet/core/extensions/timeprovider-testing)
