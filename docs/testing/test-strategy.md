---
title: "Chiến lược test: unit test, integration test và test double"
---

# Chiến lược test: unit test, integration test và test double

Một bộ test tốt trả lời câu "sửa xong có dám deploy không" mà không cần bấm tay từng màn hình. Trang này đi theo một lệnh thật của PayoutHub: duyệt một conversion đi từ controller, qua rule trong `PayoutHub.Core`, qua EF Core, xuống SQL Server. Mỗi loại test che một đoạn khác nhau của đường đi đó: **unit test** che rule nghiệp vụ, **integration test** che controller cùng EF và SQL thật, còn **test double** (bản giả thay cho dependency) là cách cắt bớt một đoạn khi cần. Cuối trang là cách chia tỉ lệ (test pyramid và testing trophy) và khi nào không cần thêm test.

Liên quan: [Integration test với WebApplicationFactory và Testcontainers](/testing/integration-tests), [DIP và testability](/dotnet/solid-patterns#dip), [DI](/aspnet-core/dependency-injection#dip-arrow).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="tsInk" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: mỗi loại test che một đoạn đường {#topic-map}

**Lệnh duyệt đi qua bốn chặng, unit test chỉ che chặng rule, integration test che cả đường tới SQL thật.** Hai bản giả đỏ là chỗ hay bị hỏi: mock thay EF làm test gãy khi refactor, và EF InMemory thay SQL Server nên không bắt được lỗi query. Dòng đỏ dưới cùng là triệu chứng khi chỉ có unit test.

<div class="fig">
<svg viewBox="0 0 720 260" style="min-width:0;max-width:720px;margin:auto" role="group" aria-label="Lệnh duyệt đi Controller, Core, EF Core, SQL Server. Unit test che Core. Mock thay EF, InMemory thay SQL. Integration test che cả bốn chặng.">
<g font-size="13" text-anchor="middle">
<a :href="$withBase('/testing/test-strategy#integration')" style="text-decoration:none">
<rect class="box" x="30" y="40" width="120" height="44" rx="8"/><text x="90" y="67">Controller</text>
</a>
<a :href="$withBase('/testing/test-strategy#unit-tests')" style="text-decoration:none">
<rect class="boxAcc" x="200" y="40" width="140" height="44" rx="8"/><text x="270" y="60">Core</text><text x="270" y="76" font-size="11" class="mono">Approve()</text>
</a>
<rect class="box" x="390" y="40" width="120" height="44" rx="8"/><text x="450" y="67">EF Core</text>
<rect class="box" x="560" y="40" width="130" height="44" rx="8"/><text x="625" y="67">SQL Server</text>
<line class="ln" x1="150" y1="62" x2="198" y2="62" marker-end="url(#tsInk)"/>
<line class="ln" x1="340" y1="62" x2="388" y2="62" marker-end="url(#tsInk)"/>
<line class="ln" x1="510" y1="62" x2="558" y2="62" marker-end="url(#tsInk)"/>
<a :href="$withBase('/testing/test-strategy#test-doubles')" style="text-decoration:none">
<line class="lnBad dash" x1="450" y1="100" x2="450" y2="84"/>
<rect class="boxBad dash" x="395" y="100" width="110" height="28" rx="6"/><text x="450" y="119" font-size="12">Mock</text>
<text x="450" y="146" font-size="11.5" class="badT">40 test gãy</text>
</a>
<a :href="$withBase('/testing/test-strategy#ef-inmemory')" style="text-decoration:none">
<line class="lnBad dash" x1="625" y1="100" x2="625" y2="84"/>
<rect class="boxBad dash" x="565" y="100" width="120" height="28" rx="6"/><text x="625" y="119" font-size="12">EF InMemory</text>
<text x="625" y="146" font-size="11.5" class="badT">khác SQL thật</text>
</a>
<a :href="$withBase('/testing/test-strategy#unit-tests')" style="text-decoration:none">
<path class="lnAcc" d="M200 100 v10 h140 v-10"/>
<text x="270" y="130" font-size="12.5" class="accT">Unit test</text>
<text x="270" y="146" font-size="11" class="muted">mili giây, không DB</text>
</a>
<a :href="$withBase('/testing/test-strategy#integration')" style="text-decoration:none">
<path class="ln" d="M30 170 v10 h660 v-10"/>
<text x="360" y="202" font-size="12.5">Integration test: HTTP thật, EF thật, SQL thật</text>
</a>
<a :href="$withBase('/testing/test-strategy#problem')" style="text-decoration:none">
<text x="360" y="238" font-size="12" class="badT">Chỉ có unit test: test xanh hết mà prod vẫn lỗi query</text>
</a>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- What is the difference between unit tests and integration tests?
- Unit test và integration test khác nhau ở đâu?
- Which part of the app should each kind of test cover?
- Nên test controller, rule nghiệp vụ và query bằng loại test nào?
:::

## 1. Vấn đề: test xanh hết mà prod vẫn lỗi query {#problem}

**Một test chỉ bắt được lỗi nằm trong đoạn code mà nó thật sự chạy qua.** Giả sử PayoutHub có 200 unit test cho rule duyệt, chạy xanh trong 2 giây. Lên môi trường thật, màn hình duyệt báo 500 vì LINQ `.Where(c => c.Commission.Amount > min)` không dịch được sang SQL, hoặc vì cột `Currency` bị khai báo `nvarchar(3)` mà dữ liệu dài hơn. Không unit test nào chạy qua EF và SQL Server, nên không test nào đỏ.

Triệu chứng thứ hai đi theo hướng ngược lại: team thay `DbContext` bằng mock trong mọi test để chạy nhanh. Một ngày Nhân đổi `FirstOrDefault` thành `SingleOrDefault` trong service, hành vi đúng như cũ, nhưng **40 test mock gãy** vì chúng kiểm "đã gọi method nào", không kiểm kết quả. Hai triệu chứng này là xương sống của trang: mỗi mục dưới đây chữa một cái và lộ ra cái tiếp theo.

::: details Câu hỏi thường gặp
- Why do all tests pass but production still fails on a query?
- Test xanh hết mà prod vẫn lỗi, vì sao?
- Why do many mock-based tests break after a small refactor?
- Sửa một chỗ mà hàng chục test mock gãy là dấu hiệu gì?
:::

## 2. Unit test cho rule nghiệp vụ trong PayoutHub.Core {#unit-tests}

**Unit test chạy một đoạn logic thuần trong bộ nhớ, nên nó nhanh và chính xác nhưng không thấy gì ngoài đoạn đó.** `PayoutHub.Core` không reference EF hay ASP.NET, nên rule như `Conversion.Approve()` test được bằng cách `new` object rồi gọi method. Đây là chỗ unit test đáng giá nhất: rule có nhiều nhánh (trạng thái hợp lệ, không hợp lệ), sai thì mất tiền, và chạy hàng trăm case trong vài giây.

```csharp
using PayoutHub.Core.Domain;

namespace PayoutHub.UnitTests.Domain;

public class ConversionTests
{
    private static Conversion NewPending() =>
        new(merchantId: 1, affiliateId: 42, new Money(150_000m, "VND"), DateTime.UtcNow);

    [Fact]
    public void Approve_WhenPending_BecomesApproved()
    {
        Conversion conversion = NewPending();      // Arrange

        conversion.Approve();                      // Act

        Assert.Equal(ConversionStatus.Approved, conversion.Status);  // Assert
    }

    [Fact]
    public void Approve_WhenAlreadyDeclined_Throws()
    {
        Conversion conversion = NewPending();
        conversion.Decline();

        Assert.Throws<InvalidOperationException>(() => conversion.Approve());
    }
}
```

- Tên test theo mẫu **method, tình huống, kết quả mong đợi** (`Approve_WhenPending_BecomesApproved`), như Microsoft khuyên, để đọc danh sách test đỏ là biết rule nào hỏng.
- Thân test chia ba khối **Arrange, Act, Assert**: dựng object, gọi một hành động, kiểm một kết quả.
- Unit test không thấy query, mapping hay pipeline HTTP. Vì vậy nó không chữa được triệu chứng "test xanh mà prod lỗi query" ở [mục 1](#problem).

::: details Câu hỏi thường gặp
- What should a unit test cover in a layered .NET app?
- Unit test nên viết cho phần nào của PayoutHub?
- How do you name unit tests?
:::

### xUnit cơ bản: Fact, Theory và vòng đời test class {#xunit}

**xUnit tạo một instance mới của test class cho mỗi test, nên field trong class không bị chia sẻ giữa các test.** Hai project test của PayoutHub đang dùng `xunit` 2.9.3 (xUnit v2), đã có sẵn `<Using Include="Xunit"/>` trong `.csproj`.

- `[Fact]`: một test không tham số. `[Theory]` + `[InlineData]`: cùng một test chạy với nhiều bộ dữ liệu, mỗi bộ hiện thành một dòng kết quả.
- Muốn dùng chung một thứ đắt (DB, web host) cho cả class thì dùng **fixture** (`IClassFixture<T>`), vì constructor chạy lại ở mỗi test. Cách làm nằm ở [trang integration test](/testing/integration-tests#fixture).
- Chạy bằng `dotnet test` ở thư mục gốc hoặc bằng nút chạy test trong Rider.

::: details Câu hỏi thường gặp
- What is the difference between Fact and Theory in xUnit?
- Fact với Theory khác nhau thế nào?
- Does xUnit share the test class instance between tests?
:::

## 3. Test double: fake, stub, mock {#test-doubles}

**Test double là object thay cho dependency thật trong lúc test, và tên gọi của nó phụ thuộc vào việc test dùng nó để làm gì.** Theo định nghĩa của Microsoft: **stub** là bản thay có thể điều khiển, chỉ để trả dữ liệu cho code chạy tiếp (vd "FakeBank luôn trả 500"); **mock** là bản thay mà test assert lên nó (vd "đã gọi `SendAsync` đúng một lần"); **fake** là tên chung cho cả hai.

Chỗ đáng dùng test double nhất là ranh giới chậm hoặc không ổn định: FakeBank qua HTTP, đồng hồ (`TimeProvider`), email. Không có bản giả thì không test được nhánh "bank trả 500". PayoutHub không dùng thư viện mock (chỉ được thêm package có lý do), nên bản giả được viết tay:

```csharp
// IBankGateway: interface dự kiến ở Core (M4), FakeBankClient implement nó.
public sealed class StubBankGateway : IBankGateway
{
    public List<TransferRequest> Sent { get; } = [];
    public bool Fail { get; set; }

    public Task<TransferResult> SendAsync(TransferRequest request, CancellationToken ct)
    {
        Sent.Add(request);
        return Task.FromResult(Fail ? TransferResult.Failed("bank 500") : TransferResult.Ok());
    }
}
```

Test đọc `Fail = true` là đang dùng nó như stub; test assert `Sent.Count == 1` là đang dùng nó như mock.

::: details Câu hỏi thường gặp
- What is the difference between a mock, a stub and a fake?
- Mock, stub, fake khác nhau thế nào?
- When should you use a test double?
:::

### Mock quá tay: sửa một chỗ, 40 test gãy {#over-mocking}

**Mock kiểm cách code gọi dependency, nên mọi thay đổi cách gọi đều làm test gãy dù kết quả không đổi.** Đây là triệu chứng thứ hai ở [mục 1](#problem). Mock `DbContext` hay repository để test service thì test bị buộc vào chi tiết: gọi `FirstOrDefault` hay `SingleOrDefault`, gọi `SaveChanges` mấy lần. Refactor là sửa test hàng loạt, và test vẫn không chạy SQL thật.

- Assert lên **kết quả** (trạng thái payout, response trả về, dòng trong DB), chỉ assert lên lời gọi khi lời gọi chính là hành vi cần chứng minh (vd "không gửi tiền hai lần").
- Microsoft khuyên nếu muốn thay hẳn tầng dữ liệu thì làm repository trả `IEnumerable`, không trả `IQueryable`, vì `IQueryable` không giả được đúng. Cái giá là thêm một tầng phải viết và bảo trì.
- Với EF Core, nhiều team chọn không giả tầng dữ liệu mà test bằng DB thật ([mục 4](#integration)) (nhận định).

::: details Câu hỏi thường gặp
- Why do mock-heavy tests break on refactoring?
- Vì sao test dùng nhiều mock hay gãy khi refactor?
- Có nên mock DbContext hay repository không?
:::

## 4. Integration test cho controller, EF Core và SQL thật {#integration}

**Integration test chạy nhiều tầng thật cùng lúc, nên nó bắt được lỗi nằm ở chỗ nối giữa các tầng, đổi lại chạy chậm hơn và cần hạ tầng.** Một test gửi HTTP `POST` tới endpoint duyệt, đi qua routing, filter, model binding, controller, EF Core, xuống SQL Server thật, rồi đọc lại DB để kiểm. LINQ không dịch được, cột sai kiểu, migration thiếu, filter chặn nhầm đều lộ ra ở đây.

Hai công cụ làm việc này trong .NET: `WebApplicationFactory` dựng cả app trong process test, và Testcontainers dựng SQL Server thật trong Docker. Cách dùng nằm ở [trang integration test](/testing/integration-tests). Microsoft (trang chiến lược test của EF Core) khuyên phủ test tốt **chạy trên chính loại DB production**, và vì đằng nào cũng cần các test đó nên bắt đầu từ chúng, rồi mới thêm test double khi cần.

::: details Câu hỏi thường gặp
- What does an integration test catch that unit tests miss?
- Integration test bắt được lỗi gì mà unit test bỏ sót?
- Should integration tests use a real database?
:::

### EF Core InMemory provider không giống SQL Server thật {#ef-inmemory}

**InMemory provider lưu object trong một danh sách trong bộ nhớ, không dịch LINQ sang SQL, nên test chạy trên nó không thấy lỗi của SQL Server.** Nó không kiểm unique index hay foreign key như SQL Server, không có transaction thật, không so sánh chuỗi theo collation, và chạy được LINQ mà SQL Server sẽ từ chối. Test xanh trên InMemory vì thế không nói gì về prod.

- Trang "Choosing a testing strategy" của EF Core viết rõ: dùng InMemory để test là **highly discouraged**, chỉ còn hỗ trợ cho app cũ.
- SQLite in-memory gần hơn (có SQL thật, mỗi test một DB riêng), nhưng vẫn khác SQL Server ở kiểu dữ liệu và hàm, nên Microsoft cũng nói nó không đảm bảo cùng kết quả.
- Với PayoutHub dùng SQL Server, cách đúng là SQL Server thật: LocalDB với DB test riêng (như [M6](/progress/plan) ghi) hoặc [Testcontainers](/testing/integration-tests#testcontainers).

::: details Câu hỏi thường gặp
- Why shouldn't you use the EF Core InMemory provider for tests?
- Vì sao không nên dùng EF InMemory để test?
- Is SQLite in-memory a good substitute for SQL Server in tests?
- Test xanh trên InMemory mà lên SQL Server lỗi, vì sao?
:::

## 5. Test pyramid và testing trophy: chia bao nhiêu mỗi loại {#pyramid}

**Tỉ lệ các loại test là phép cân giữa tốc độ phản hồi và mức tin cậy, nên câu trả lời đổi theo chỗ app hay hỏng nhất.** **Test pyramid** (Mike Cohn, được Martin Fowler phổ biến) đặt nhiều unit test ở đáy, ít integration test ở giữa, rất ít end-to-end test ở đỉnh, vì test càng cao càng chậm và càng khó tìm nguyên nhân khi đỏ. Testing trophy (Kent C. Dodds) phình to ở giữa: integration test là phần chính, vì nó gần với cách người dùng chạm vào app hơn.

Hai hình không mâu thuẫn, chúng mô tả hai loại app khác nhau (nhận định):

- App có **nhiều rule tính toán** (phí, chuyển trạng thái payout) thì đáy pyramid dày là đúng, vì unit test che hết nhánh với giá rẻ.
- App chủ yếu **đọc ghi DB qua API** thì lỗi nằm ở chỗ nối, nên integration test mang lại nhiều nhất.
- PayoutHub có cả hai: unit test cho state machine trong Core, integration test cho luồng duyệt có cả case hai người duyệt cùng lúc ([Transaction](/data/transactions#why-double-approval)).

::: details Câu hỏi thường gặp
- What is the test pyramid?
- Test pyramid và testing trophy khác nhau thế nào?
- How many unit tests versus integration tests should you write?
- Nên viết nhiều unit test hay integration test?
:::

## 6. Trade-off khi chọn loại test {#trade-offs}

**Mỗi test thêm vào phải trả bằng thời gian chạy và công bảo trì, nên chỉ viết test mà nó đổi được quyết định deploy.**

- Unit test rẻ nhất nhưng chỉ đáng viết cho logic có nhánh. Getter, mapping một-một hay controller chỉ chuyển tiếp thì unit test thêm chi phí mà không bắt được lỗi thật.
- Integration test với SQL thật chậm hơn (khởi động container, migration), nên dùng chung host và DB cho cả class rồi [reset dữ liệu giữa các test](/testing/integration-tests#reset-data), không dựng lại cho từng test.
- Test double chỉ cần ở ranh giới không điều khiển được (bank, đồng hồ). Giả cả tầng dữ liệu là trả giá bảo trì để đổi lấy tốc độ, và mất khả năng thấy lỗi SQL.
- Không viết test end-to-end qua UI cho PayoutHub: API là sản phẩm, integration test qua HTTP đã che đủ.

::: details Câu hỏi thường gặp
- When is a test not worth writing?
- Khi nào không cần viết test?
- How do you keep integration tests fast?
:::

## Câu hỏi phỏng vấn về chiến lược test {#interview}

### Unit test và integration test khác nhau thế nào, khi nào dùng loại nào? {#unit-vs-integration}

::: tip Trả lời nhanh
Unit test chạy một đoạn logic trong bộ nhớ, nhanh, dùng cho rule có nhiều nhánh ([Unit test](#unit-tests)). Integration test chạy nhiều tầng thật (HTTP, EF, SQL), bắt lỗi ở chỗ nối ([Integration test](#integration)). Chia tỉ lệ theo chỗ app hay hỏng ([Pyramid và trophy](#pyramid)).
:::

::: details Câu trả lời mẫu (English)
- Unit: one piece of logic, in memory, milliseconds; best for domain rules like the payout state machine.
- Integration: real HTTP pipeline, real EF Core, real SQL Server; catches translation, mapping, constraint bugs.
- Ratio depends on where bugs live: rule-heavy → more unit, data-heavy API → more integration.
:::

::: warning Bẫy & follow-up
- "Unit test là test một class": sai trọng tâm. Đơn vị là một hành vi, có thể đi qua vài class.
- Follow-up: "Test xanh mà prod lỗi query thì thiếu gì?" Thiếu test chạy qua SQL thật.
:::

::: details Câu hỏi thường gặp
- Explain unit tests versus integration tests.
- Khi nào viết unit test, khi nào viết integration test?
:::

### Vì sao không nên test bằng EF Core InMemory provider? {#why-not-inmemory}

::: tip Trả lời nhanh
InMemory không dịch LINQ sang SQL, không có constraint, transaction hay collation của SQL Server, nên test xanh trên nó không chứng minh gì về prod. Microsoft ghi rõ là không khuyên dùng. Dùng SQL Server thật (LocalDB hoặc Testcontainers). Xem [EF InMemory](#ef-inmemory).
:::

::: details Câu trả lời mẫu (English)
- InMemory is not a relational database: no SQL translation, no constraints, no real transactions.
- EF Core docs say it is highly discouraged for testing.
- I test against real SQL Server in a container, reset data between tests.
:::

::: warning Bẫy & follow-up
- "SQLite in-memory là được": gần hơn nhưng vẫn khác SQL Server ở kiểu và hàm.
- Follow-up: "Vậy test chậm thì sao?" Dùng chung container cho cả bộ test, reset dữ liệu thay vì tạo lại DB.
:::

::: details Câu hỏi thường gặp
- Why is the EF Core in-memory database bad for testing?
- Vì sao EF InMemory không đáng tin khi test?
:::

## Tự kiểm tra về chiến lược test {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Bộ test 300 unit test xanh, nhưng màn hình duyệt lỗi 500 vì LINQ không dịch được. Vì sao không test nào bắt được?

   ::: details Đáp án
   Unit test chỉ chạy logic trong bộ nhớ, không đi qua EF Core dịch LINQ sang SQL. Lỗi nằm ở chỗ nối EF và SQL Server, nên chỉ integration test chạy SQL thật mới thấy. Xem [Vấn đề](#problem) và [Integration test](#integration).
   :::

2. Nếu chuyển các test đó sang EF InMemory thì lỗi trên có lộ ra không?

   ::: details Đáp án
   Thường là không. InMemory chạy LINQ như LINQ to Objects, không dịch sang SQL, nên câu query mà SQL Server từ chối vẫn chạy được trên InMemory. Xem [EF InMemory](#ef-inmemory).
   :::

3. Đổi `FirstOrDefault` thành `SingleOrDefault`, kết quả không đổi mà 40 test đỏ. Test đó đang kiểm cái gì?

   ::: details Đáp án
   Chúng kiểm cách service gọi dependency (mock assert lên lời gọi), không kiểm kết quả. Sửa bằng cách assert lên trạng thái hoặc response, và chỉ assert lên lời gọi khi lời gọi chính là hành vi cần chứng minh. Xem [Mock quá tay](#over-mocking).
   :::

4. Vì sao `StubBankGateway` đáng có, còn giả `DbContext` thì thường không?

   ::: details Đáp án
   Bank là ranh giới chậm, không điều khiển được và không ép được lỗi 500 theo ý, nên phải giả. DB thì chạy thật được (LocalDB, container), và giả nó làm mất đúng thứ cần kiểm là query và constraint. Xem [Test double](#test-doubles).
   :::

## Nguồn {#sources}

- [Choosing a testing strategy (EF Core)](https://learn.microsoft.com/ef/core/testing/choosing-a-testing-strategy): InMemory "highly discouraged", test trên DB production, repository trả `IEnumerable`.
- [Unit testing best practices for .NET](https://learn.microsoft.com/dotnet/core/testing/unit-testing-best-practices): định nghĩa fake, stub, mock; đặt tên test; Arrange-Act-Assert.
- [Integration tests in ASP.NET Core](https://learn.microsoft.com/aspnet/core/test/integration-tests)
- [xUnit: Shared context between tests](https://xunit.net/docs/shared-context): instance mới mỗi test, class fixture.
- [Martin Fowler: The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html)
- [Kent C. Dodds: The Testing Trophy and Testing Classifications](https://kentcdodds.com/blog/the-testing-trophy-and-testing-classifications)
