---
title: "DDD: Domain-Driven Design"
---

# DDD: Domain-Driven Design

**Domain-Driven Design** là cách thiết kế phần mềm xoay quanh nghiệp vụ: luật của business nằm **trong** model, và model dùng đúng từ business dùng. Hình dưới zoom từ ngoài vào trong một shop online:

- **Strategic** (chia hệ thống): mỗi **bounded context** (Sales, Shipping) có model và **ubiquitous language** riêng, nên cùng chữ "Order" mà hai nghĩa. Ở ranh giới, một **ACL** dịch model bên kia sang model của mình.
- **Tactical** (bên trong một context): **aggregate** `Order` là một khối giữ luật, chỉ sửa được qua **root**. Bên trong có **entity** (`OrderLine`, có Id) và **value object** (`Money`, `Address`: không Id, so bằng giá trị). **Repository** load và lưu nguyên khối trong một transaction. **Domain event** `OrderPaid` báo việc đã xảy ra mà `Order` không cần biết ai nghe.

Đọc trước: [Encapsulation và ví dụ `Payout`](/dotnet/oop-fundamentals#oop) (DDD là encapsulation áp lên cả một nhóm object). Liên quan: [Ranh giới service](/architecture/microservices#service-boundaries), [Outbox](/architecture/messaging#outbox).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="dddInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker><marker id="dddOk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headOk" d="M0 0L10 5L0 10z"/></marker><marker id="dddBad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headBad" d="M0 0L10 5L0 10z"/></marker><marker id="dddAcc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: DDD trong một shop online {#topic-map}

**Bản đồ đọc từ ngoài vào trong theo năm bước: hai bounded context Sales và Shipping dùng cùng chữ "Order" với hai nghĩa; trong Sales, aggregate `Order` có root là cổng duy nhất; bên trong có entity `OrderLine` (có Id) và value object `Money`, `Address` (không Id); repository load và lưu nguyên khối trong một transaction; domain event `OrderPaid` rời aggregate, qua ACL thành `Shipment` bên Shipping.** Bẫy đánh dấu đỏ: sửa thẳng `line.Quantity = -5` từ ngoài bị chặn ở hàng rào aggregate, chỉ `AddLine()` và `Pay()` qua root mới đi được.

::: details Câu hỏi thường gặp
- What are the main building blocks of DDD?
- DDD gồm những khái niệm nào, strategic và tactical khác nhau ra sao?
- How do aggregate, entity, value object and repository fit together?
- Domain event và ACL nằm ở đâu trong bức tranh DDD?
:::

<div class="fig">
<svg viewBox="0 0 720 444" role="img" aria-label="Bản đồ chủ đề DDD, shop online, đọc từ ngoài vào trong: 1 hai bounded context Sales và Shipping, cùng chữ Order nhưng nghĩa khác; 2 trong Sales, aggregate Order có hàng rào, root Order là cổng duy nhất, lời gọi AddLine và Pay đi qua root, mũi tên sửa thẳng line.Quantity bị chặn ở hàng rào; 3 bên trong, entity OrderLine có Id, value object Money và Address không có Id; 4 repository load và lưu nguyên aggregate trong một transaction; 5 domain event OrderPaid rời aggregate, qua ACL ở ranh giới context, thành Shipment bên Shipping"><rect class="box" x="10" y="10" width="460" height="422" rx="14"/><rect class="box" x="540" y="10" width="170" height="422" rx="14"/><a href="#bounded-context" style="text-decoration:none"><circle cx="32" cy="34" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="32" cy="34" r="12"/><text x="32" y="38.5" font-size="13" text-anchor="middle" font-weight="700" class="accT">1</text><text x="52" y="39" font-size="14" font-weight="700">Sales</text><text x="102" y="39" font-size="11" class="muted">bounded context</text></a><a href="#bounded-context" style="text-decoration:none"><text x="556" y="39" font-size="14" font-weight="700">Shipping</text></a><a href="#ubiquitous-language" style="text-decoration:none"><text x="52" y="58" font-size="11.5" class="muted">"Order" = dòng hàng + tiền</text></a><a href="#ubiquitous-language" style="text-decoration:none"><text x="556" y="58" font-size="11.5" class="muted">"Order" = kiện hàng</text><text x="556" y="74" font-size="11.5" class="muted">+ địa chỉ giao</text></a><a href="#aggregate" style="text-decoration:none"><rect x="226" y="80" width="230" height="236" rx="12" style="fill:none;stroke:var(--vp-c-brand-1);stroke-width:2.5;stroke-dasharray:7 5"/><text x="292" y="99" font-size="12" font-weight="600" class="accT">Order aggregate</text><rect class="box" x="26" y="104" width="86" height="56" rx="8"/><text x="69" y="128" font-size="12" text-anchor="middle">Checkout</text><text x="69" y="145" font-size="12" text-anchor="middle">handler</text><rect x="176" y="106" width="100" height="56" rx="8" style="fill:var(--vp-c-bg)"/><rect class="boxAcc" x="176" y="106" width="100" height="56" rx="8"/><text x="226" y="130" font-size="13" text-anchor="middle" font-weight="700" class="mono">Order</text><text x="226" y="149" font-size="10.5" text-anchor="middle" class="muted">root = cổng</text><line class="lnOk" x1="112" y1="122" x2="172" y2="122" marker-end="url(#dddOk)"/><text x="142" y="115" font-size="10.5" text-anchor="middle" class="mono okT">AddLine()</text><line class="lnOk" x1="112" y1="144" x2="172" y2="144" marker-end="url(#dddOk)"/><text x="142" y="157" font-size="10.5" text-anchor="middle" class="mono okT">Pay()</text><path class="lnBad dash" d="M69 160 V188 H216" marker-end="url(#dddBad)"/><line class="lnBad" x1="226" y1="174" x2="226" y2="202" style="stroke-width:3.5"/><path class="lnBad" d="M190 182 L200 192 M200 182 L190 192" style="stroke-width:2.5"/><text x="26" y="208" font-size="10.5" class="mono badT">line.Quantity = -5</text><circle cx="226" cy="80" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="226" cy="80" r="12"/><text x="226" y="84.5" font-size="13" text-anchor="middle" font-weight="700" class="accT">2</text></a><a href="#entity-value-object" style="text-decoration:none"><line class="ln" x1="276" y1="124" x2="314" y2="124"/><line class="ln" x1="276" y1="150" x2="314" y2="174"/><rect class="box" x="316" y="106" width="130" height="36" rx="6"/><rect class="boxAcc" x="322" y="114" width="26" height="20" rx="4"/><text x="335" y="128" font-size="10.5" text-anchor="middle" font-weight="700" class="mono accT">#1</text><text x="356" y="129" font-size="11.5" class="mono">OrderLine</text><rect class="box" x="316" y="156" width="130" height="36" rx="6"/><rect class="boxAcc" x="322" y="164" width="26" height="20" rx="4"/><text x="335" y="178" font-size="10.5" text-anchor="middle" font-weight="700" class="mono accT">#2</text><text x="356" y="179" font-size="11.5" class="mono">OrderLine</text><line class="ln" x1="262" y1="162" x2="322" y2="214"/><rect class="box dash" x="300" y="214" width="70" height="26" rx="13"/><text x="335" y="231" font-size="11" text-anchor="middle" class="mono">Address</text><line class="ln" x1="413" y1="192" x2="413" y2="214"/><rect class="box dash" x="380" y="214" width="66" height="26" rx="13"/><text x="413" y="231" font-size="11" text-anchor="middle" class="mono">Money</text><circle cx="36" cy="262" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="36" cy="262" r="12"/><text x="36" y="266.5" font-size="13" text-anchor="middle" font-weight="700" class="accT">3</text><rect class="boxAcc" x="56" y="253" width="24" height="18" rx="4"/><text x="68" y="266" font-size="10" text-anchor="middle" font-weight="700" class="mono accT">#</text><text x="88" y="266" font-size="11">entity: có Id</text><rect class="box dash" x="56" y="280" width="24" height="18" rx="9"/><text x="88" y="293" font-size="11">value object: không Id,</text><text x="88" y="309" font-size="11">so bằng giá trị, bất biến</text></a><a href="#repository-uow" style="text-decoration:none"><line class="lnAcc" x1="336" y1="326" x2="336" y2="370" marker-start="url(#dddAcc)" marker-end="url(#dddAcc)"/><text x="318" y="345" font-size="11" text-anchor="end" class="mono accT">GetAsync(id)</text><text x="318" y="361" font-size="10.5" text-anchor="end" class="muted">load nguyên khối</text><text x="354" y="345" font-size="11" class="mono accT">SaveChanges()</text><text x="354" y="361" font-size="10.5" class="muted">1 transaction</text><rect class="box" x="236" y="374" width="200" height="36" rx="8"/><text x="336" y="397" font-size="12" text-anchor="middle" class="mono">OrderRepository</text><circle cx="214" cy="392" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="214" cy="392" r="12"/><text x="214" y="396.5" font-size="13" text-anchor="middle" font-weight="700" class="accT">4</text></a><a href="#domain-event" style="text-decoration:none"><path class="ln dash" d="M246 162 V286 H326" marker-end="url(#dddInk)"/><text x="252" y="262" font-size="10.5" class="muted">ghi event</text><rect class="boxOk" x="330" y="272" width="106" height="28" rx="14"/><text x="383" y="291" font-size="11.5" text-anchor="middle" font-weight="600" class="mono okT">OrderPaid</text><line class="lnOk" x1="436" y1="286" x2="480" y2="286" marker-end="url(#dddOk)"/><line class="lnOk" x1="534" y1="286" x2="568" y2="286" marker-end="url(#dddOk)"/><rect class="boxOk" x="572" y="256" width="122" height="64" rx="8"/><text x="633" y="278" font-size="12" text-anchor="middle" font-weight="700" class="mono okT">new Shipment</text><text x="633" y="296" font-size="10.5" text-anchor="middle" class="mono">Parcels</text><text x="633" y="311" font-size="10.5" text-anchor="middle" class="mono">Address</text><circle cx="334" cy="270" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="334" cy="270" r="12"/><text x="334" y="274.5" font-size="13" text-anchor="middle" font-weight="700" class="accT">5</text></a><a href="#context-map" style="text-decoration:none"><rect class="box" x="482" y="266" width="50" height="40" rx="6"/><text x="507" y="284" font-size="12" text-anchor="middle" font-weight="700">ACL</text><text x="507" y="299" font-size="10" text-anchor="middle" class="muted">dịch</text><text x="505" y="324" font-size="10" text-anchor="middle" class="muted">context</text><text x="505" y="337" font-size="10" text-anchor="middle" class="muted">map</text></a></svg>
<p class="fig-caption">Đọc 1 đến 5: từ vùng ngoài vào trong khối, rồi đi ra lại. Tự hỏi: vì sao mũi tên đỏ bị chặn ở hàng rào còn <code>AddLine()</code> thì qua được (2)? Vì sao có repository cho <code>Order</code> mà không có cho <code>OrderLine</code> (4)? Vì sao Shipping nhận <code>OrderPaid</code> qua ACL chứ không dùng thẳng class <code>Order</code> của Sales (5)?</p>
</div>

Các chủ đề khác ở mục riêng: [vấn đề của anemic model](#problem), [luật vượt ra ngoài một aggregate](#cross-aggregate), [integration event và outbox](#domain-event), [khi nào DDD là thừa](#when-to-use-ddd).

## 1. Vấn đề của anemic model: model chỉ chứa dữ liệu {#problem}

**Khi luật nghiệp vụ nằm ở nơi gọi chứ không nằm trong dữ liệu, mỗi đường code mới phải tự nhớ hết luật; quên một luật là dữ liệu sai mà không ai báo.** Đây là kiểu code quen thuộc: `Order` chỉ là túi property, gọi là **anemic model** (model thiếu máu).

```csharp
public class Order
{
    public int Id { get; set; }
    public string Status { get; set; } = "Draft";
    public List<OrderLine> Lines { get; set; } = [];
}

// CartService.cs: nhớ luật "tối đa 20 dòng"
if (order.Lines.Count < 20) order.Lines.Add(new OrderLine { ProductId = id, Quantity = qty });

// PaymentService.cs
if (order.Status == "Draft") order.Status = "Paid";

// AdminController.cs, viết sau 6 tháng: không biết luật nào cả
order.Lines.Add(new OrderLine { ProductId = id, Quantity = -1 });   // đơn đã Paid, quantity âm, dòng thứ 21
```

Code compile, test của `CartService` vẫn xanh, và đơn đã thanh toán bị thêm một dòng số lượng âm. Không có chỗ nào để chặn, vì `Order` cho mọi người sửa mọi thứ. **DDD kéo luật vào trong model**: `Order` tự kiểm tra trước khi đổi, nên không ai đưa được nó vào trạng thái sai, bất kể ai gọi. Ý tưởng giống hệt `Payout.Approve()` ở [Encapsulation](/dotnet/oop-fundamentals#oop); DDD mở rộng nó ra cả một nhóm object và cả hệ thống.

::: details Câu hỏi thường gặp
- What is an anemic domain model?
- Anemic model là gì, vì sao nó nguy hiểm?
- Why should business rules live inside the model?
- Luật nằm ở service gọi thì dễ bị quên thế nào?
:::

## 2. Tiến hoá từ anemic model tới bounded context {#evolution}

**Mỗi bước chữa chỗ còn đau của bước trước; tên khái niệm DDD chỉ là nhãn dán lên bước đó.**

- **Bước 0 · Anemic model**: `order.Lines.Add(line); order.Status = "Paid";`. Đau: thêm dòng vào đơn đã trả tiền, quantity âm, quá 20 dòng.
- **Bước 1 · [Value object](/architecture/ddd#entity-value-object)**: `new Money(-5, "EUR")` ném lỗi ngay. Hết: giá trị sai không tạo ra được. Còn: vẫn set thẳng `Status`, `Lines`.
- **Bước 2 · [Entity](/architecture/ddd#entity-value-object) tự giữ trạng thái**: `Status { get; private set; }`, đổi qua `order.Pay()`. Hết: không ai set `Status` bừa. Còn: `Lines` vẫn bị sửa từ ngoài.
- **Bước 3 · [Aggregate + root](/architecture/ddd#aggregate)**: `order.AddLine(productId, 2, price)`. Hết: mọi luật của đơn ở một cửa. Còn: `Pay()` phải tự gọi kho, gửi email?
- **Bước 4 · [Domain event](/architecture/ddd#domain-event)**: `_events.Add(new OrderPaid(Id, Total, paidAt))`. Hết: `Order` không biết ai quan tâm. Còn: mỗi team hiểu `Product` một kiểu.
- **Bước 5 · [Bounded context](/architecture/ddd#bounded-context)**: `Catalog.Product` khác `Inventory.Product`. Hết: mỗi context một model gọn, và đó là ranh giới service tự nhiên.

Bước 1–4 là tactical (trong một service), bước 5 là strategic (chia hệ thống).

::: details Câu hỏi thường gặp
- How does a model evolve from anemic to DDD step by step?
- Value object, entity, aggregate, domain event, bounded context lần lượt chữa cái đau gì?
- What is the difference between tactical and strategic DDD?
- DDD tactical và strategic khác nhau thế nào?
:::

## 3. Entity và value object {#entity-value-object}

**Câu hỏi phân biệt: hai object có cùng mọi giá trị thì có phải là _một_ thứ không?** Nếu có, nó là **<T>value object</T>**: chỉ là giá trị, không cần Id. Nếu không, nó là **entity**: có danh tính sống lâu hơn các field của nó.

- **Entity**: `Order #123` đổi địa chỉ giao, thêm dòng, chuyển sang Paid, vẫn là đơn #123. Hai đơn có cùng nội dung vẫn là hai đơn. Vì danh tính là thứ duy nhất không đổi nên entity **so sánh bằng Id**, và trạng thái của nó thay đổi qua method có kiểm tra (Bước 2).
- **Value object**: hai tờ 100 EUR là như nhau; `Money(100, "EUR")` không có Id. Vì không có danh tính để theo dõi nên **không sửa tại chỗ** mà tạo giá trị mới (bất biến), và **so sánh bằng giá trị**. Vì bất biến, chỉ cần kiểm tra **một lần trong constructor**: object sai không bao giờ tồn tại, mọi chỗ nhận `Money` khỏi phải kiểm tra lại.

`record` của C# hợp với value object vì nó tự sinh so sánh theo giá trị (`Equals`, `==`, `GetHashCode` trên mọi field), xem [struct, class, record](/dotnet/csharp-types#struct-class-record).

::: code-group

```csharp [Money.cs]
namespace Shop.Ordering.Domain;

public sealed record Money
{
    public decimal Amount { get; }
    public string Currency { get; }

    public Money(decimal amount, string currency)
    {
        if (amount < 0)
            throw new ArgumentOutOfRangeException(nameof(amount), "Money cannot be negative");
        if (string.IsNullOrWhiteSpace(currency) || currency.Length != 3)
            throw new ArgumentException("Currency must be a 3-letter code", nameof(currency));

        Amount = amount;
        Currency = currency.ToUpperInvariant();
    }

    public Money Add(Money other)
    {
        if (other.Currency != Currency)
            throw new InvalidOperationException($"Cannot add {other.Currency} to {Currency}");
        return new Money(Amount + other.Amount, Currency);   // trả object mới, không sửa this
    }

    public Money Multiply(int factor) => new(Amount * factor, Currency);
}
```

```csharp [DateRange.cs]
namespace Shop.Ordering.Domain;

// Ví dụ: thời gian chạy một chương trình khuyến mãi
public sealed record DateRange
{
    public DateOnly Start { get; }
    public DateOnly End { get; }

    public DateRange(DateOnly start, DateOnly end)
    {
        if (end < start)
            throw new ArgumentException("End must not be before Start", nameof(end));
        Start = start;
        End = end;
    }

    public bool Contains(DateOnly day) => day >= Start && day <= End;
    public bool Overlaps(DateRange other) => Start <= other.End && other.Start <= End;
}
```

:::

`new Money(100, "eur") == new Money(100, "EUR")` là `true`. Property chỉ có `get` (không `init`) để biểu thức `with { Amount = -5 }` không compile: `with` gán thẳng qua `init` accessor và **không chạy constructor**, nên positional record `record Money(decimal Amount, string Currency)` có validation đặt trong property initializer vẫn bị `with` đi vòng qua.

Với <T>EF Core</T>, value object được lưu thành các cột của bảng chủ (`OwnsOne`, hoặc complex type từ EF Core 8) chứ không có bảng và khoá riêng.

::: details Câu hỏi thường gặp
- What is the difference between an entity and a value object?
- Entity và value object khác nhau thế nào?
- Why are value objects immutable?
- Vì sao dùng record cho value object, và `with` có đi vòng qua constructor không?
- Value object lưu vào DB thế nào khi không có Id?
:::

## 4. Aggregate và aggregate root {#aggregate}

**Một luật chỉ được giữ khi mọi thay đổi đi qua một cửa nhìn thấy đủ dữ liệu luật đó cần.** "Tối đa 20 dòng" cần thấy cả danh sách dòng; "không thêm dòng sau khi trả tiền" cần thấy `Status`. Nên `Order` và các `OrderLine` của nó là một **aggregate**: một nhóm object phải nhất quán với nhau, có đúng một cửa vào là **aggregate root** (`Order`). Luật phải luôn đúng đó gọi là <T>invariant</T>.

<div class="fig">
<svg viewBox="0 0 720 290" role="img" aria-label="Order aggregate: caller chỉ gọi được root Order, không chạm được OrderLine; Customer và Product là aggregate khác, chỉ tham chiếu bằng Id"><rect class="box" x="10" y="64" width="120" height="48" rx="8"/><text x="70" y="84" font-size="12" text-anchor="middle">Checkout</text><text x="70" y="100" font-size="12" text-anchor="middle">handler</text><rect class="box dash" x="230" y="20" width="320" height="250" rx="12"/><text x="244" y="40" font-size="12" class="accT">Order aggregate · ranh giới nhất quán</text><rect class="boxAcc" x="260" y="56" width="250" height="60" rx="8"/><text x="385" y="80" font-size="13" text-anchor="middle" font-weight="600">Order · aggregate root</text><text x="385" y="101" font-size="11" text-anchor="middle" class="mono">AddLine · Pay · Cancel</text><rect class="box" x="260" y="160" width="110" height="44" rx="8"/><text x="315" y="187" font-size="12" text-anchor="middle" class="mono">OrderLine</text><rect class="box" x="400" y="160" width="110" height="44" rx="8"/><text x="455" y="187" font-size="12" text-anchor="middle" class="mono">OrderLine</text><rect class="box dash" x="270" y="222" width="90" height="30" rx="6"/><text x="315" y="241" font-size="11" text-anchor="middle" class="mono">Money</text><rect class="box dash" x="410" y="222" width="90" height="30" rx="6"/><text x="455" y="241" font-size="11" text-anchor="middle" class="mono">Money</text><line class="ln" x1="330" y1="116" x2="318" y2="156" marker-end="url(#dddInk)"/><line class="ln" x1="440" y1="116" x2="452" y2="156" marker-end="url(#dddInk)"/><line class="ln" x1="315" y1="204" x2="315" y2="222"/><line class="ln" x1="455" y1="204" x2="455" y2="222"/><line class="lnOk" x1="130" y1="86" x2="256" y2="86" marker-end="url(#dddOk)"/><text x="190" y="78" font-size="10.5" text-anchor="middle" class="mono okT">AddLine()</text><path class="lnBad dash" d="M70 112 V182 H256" marker-end="url(#dddBad)"/><text x="78" y="150" font-size="10" class="mono badT">line.Quantity = -5</text><path class="lnBad" d="M154 164 L166 176 M166 164 L154 176" style="stroke-width:2.5"/><rect class="box" x="566" y="56" width="148" height="44" rx="8"/><text x="640" y="76" font-size="12" text-anchor="middle" font-weight="600">Customer</text><text x="640" y="92" font-size="10" text-anchor="middle" class="muted">Order giữ CustomerId</text><rect class="box" x="566" y="170" width="148" height="44" rx="8"/><text x="640" y="190" font-size="12" text-anchor="middle" font-weight="600">Product</text><text x="640" y="206" font-size="10" text-anchor="middle" class="muted">OrderLine giữ ProductId</text><line class="ln dash" x1="510" y1="80" x2="566" y2="78"/><line class="ln dash" x1="510" y1="182" x2="566" y2="192"/></svg>
<p class="fig-caption">Mũi tên xanh là cửa duy nhất. Mũi tên đỏ không có đường đi, vì OrderLine không có setter hay constructor public. Aggregate khác (Customer, Product) chỉ được nhắc tới bằng Id.</p>
</div>

::: code-group

```csharp [Order.cs]
namespace Shop.Ordering.Domain;

public enum OrderStatus { Draft, Paid, Cancelled }

public sealed class Order
{
    public const int MaxLines = 20;

    private readonly List<OrderLine> _lines = [];
    private readonly List<IDomainEvent> _events = [];

    public Guid Id { get; private set; }
    public Guid CustomerId { get; private set; }        // aggregate khác: chỉ giữ Id
    public string Currency { get; private set; } = null!;
    public OrderStatus Status { get; private set; }
    public IReadOnlyList<OrderLine> Lines => _lines;     // đọc được, không Add được
    public IReadOnlyList<IDomainEvent> DomainEvents => _events;

    public Money Total =>
        _lines.Select(l => l.Subtotal).Aggregate(new Money(0, Currency), (sum, x) => sum.Add(x));

    private Order() { }                                   // cho EF Core khi load từ DB

    public Order(Guid customerId, string currency)
    {
        Id = Guid.NewGuid();
        CustomerId = customerId;
        Currency = currency;
        Status = OrderStatus.Draft;
    }

    public void AddLine(Guid productId, int quantity, Money unitPrice)
    {
        if (Status != OrderStatus.Draft)
            throw new InvalidOperationException($"Cannot add lines to a {Status} order");
        if (quantity <= 0)
            throw new ArgumentOutOfRangeException(nameof(quantity), "Quantity must be positive");
        if (unitPrice.Currency != Currency)
            throw new InvalidOperationException("Line currency must match order currency");

        var existing = _lines.FirstOrDefault(l => l.ProductId == productId);
        if (existing is not null) { existing.Increase(quantity); return; }

        if (_lines.Count >= MaxLines)
            throw new InvalidOperationException($"An order can have at most {MaxLines} lines");
        _lines.Add(new OrderLine(productId, quantity, unitPrice));
    }

    public void Pay(DateTimeOffset paidAt)
    {
        if (Status != OrderStatus.Draft)
            throw new InvalidOperationException($"Cannot pay a {Status} order");
        if (_lines.Count == 0)
            throw new InvalidOperationException("Cannot pay an empty order");

        Status = OrderStatus.Paid;
        _events.Add(new OrderPaid(Id, Total, paidAt));   // ghi lại sự việc, xem mục 5
    }

    public void ClearDomainEvents() => _events.Clear();
}
```

```csharp [OrderLine.cs]
namespace Shop.Ordering.Domain;

public sealed class OrderLine
{
    public Guid Id { get; private set; }
    public Guid ProductId { get; private set; }
    public int Quantity { get; private set; }
    public Money UnitPrice { get; private set; } = null!;
    public Money Subtotal => UnitPrice.Multiply(Quantity);

    private OrderLine() { }                               // cho EF Core

    // internal: chỉ code cùng assembly (Order) tạo và sửa được
    internal OrderLine(Guid productId, int quantity, Money unitPrice)
    {
        Id = Guid.NewGuid();
        ProductId = productId;
        Quantity = quantity;
        UnitPrice = unitPrice;
    }

    internal void Increase(int quantity) => Quantity += quantity;
}
```

```csharp [OrderPaid.cs]
namespace Shop.Ordering.Domain;

public interface IDomainEvent { }

public sealed record OrderPaid(Guid OrderId, Money Total, DateTimeOffset PaidAt) : IDomainEvent;
```

:::

`internal` chỉ chặn code ở assembly **khác** (Api, Infrastructure); code khác trong cùng project Domain vẫn gọi được. Đó là lý do project domain nên nhỏ và chỉ chứa model. EF Core map được field `_lines` theo quy ước backing field, và dùng constructor `private` không tham số khi load.

::: details Câu hỏi thường gặp
- What is an aggregate and an aggregate root?
- Aggregate là gì, vì sao chỉ sửa qua root?
- What is an invariant in DDD?
- Làm sao chặn code bên ngoài sửa thẳng `OrderLine`?
- Does `internal` protect entities from code in the same project?
:::

### Ba luật thiết kế aggregate suy ra từ ranh giới {#aggregate-rules}

**Cả ba luật suy ra từ một ý: aggregate là đơn vị nhất quán, được load và lưu nguyên khối.**

- **Một transaction chỉ sửa một aggregate.** Vì luật của một aggregate chỉ cần dữ liệu bên trong nó, transaction không cần khoá thêm gì khác. Muốn sửa hai aggregate cùng lúc thường là dấu hiệu ranh giới sai, hoặc phần thứ hai nên chạy sau qua [domain event](#domain-event). Đây là hướng dẫn chứ không phải luật của framework: hai aggregate cùng DB, cùng service thì nhiều team vẫn lưu chung một `SaveChanges`, biết là đang đổi lấy coupling.
- **Tham chiếu aggregate khác bằng Id.** `Order.CustomerId` chứ không phải `Order.Customer`. Vì giữ object thì code có thể `order.Customer.Email = ...`, tức sửa aggregate khác qua cửa sau, và load một Order kéo theo cả Customer.
- **Giữ aggregate nhỏ.** Vì luôn load nguyên khối và tranh chấp được phát hiện trên cả khối, aggregate to thì load chậm, và hai người sửa hai phần không liên quan cũng đụng nhau.

::: details Câu hỏi thường gặp
- What are the rules for designing aggregates?
- Vì sao một transaction chỉ nên sửa một aggregate?
- Why reference other aggregates by Id instead of object?
- Vì sao nên giữ aggregate nhỏ?
:::

### Luật vượt ra ngoài một aggregate {#cross-aggregate}

**Một aggregate chỉ bảo vệ được invariant trên dữ liệu nằm bên trong nó**, vì root chỉ thấy những gì được load cùng nó. Luật "mỗi khách tối đa 3 đơn chưa thanh toán" cần biết các đơn **khác** của khách; mỗi đơn là một aggregate riêng, nên `Order.Pay()` hay constructor của `Order` không có cách nào thấy chúng.

Cách ngây thơ là đếm trong service rồi mới tạo. Nó đúng khi chạy một mình, nhưng sai khi hai request tới cùng lúc:

```mermaid
sequenceDiagram
    participant A as Request A
    participant DB as Database
    participant B as Request B
    A->>DB: đếm đơn chưa trả của khách 7
    DB-->>A: 2
    B->>DB: đếm đơn chưa trả của khách 7
    DB-->>B: 2
    A->>DB: 2 nhỏ hơn 3, INSERT đơn mới
    B->>DB: 2 nhỏ hơn 3, INSERT đơn mới
    Note over DB: khách 7 có 4 đơn chưa trả
```

Sơ đồ trên: hai request cùng đếm thấy 2 đơn chưa trả, cùng thấy 2 nhỏ hơn 3 và cùng INSERT, nên khách có 4 đơn chưa trả.

::: details Câu hỏi thường gặp
- How do you enforce a rule that spans multiple aggregates?
- Luật "mỗi khách tối đa 3 đơn chưa trả" đặt trong Order được không?
- Why does counting in a service and then inserting cause a race condition?
- Đếm rồi insert bị race thế nào khi hai request tới cùng lúc?
:::

### Ba lựa chọn cho luật xuyên aggregate {#cross-aggregate-options}

**Câu hỏi đúng không phải "đặt `if` ở đâu" mà là "luật này phải đúng ngay sau mỗi transaction, hay được phép sai một lúc rồi sửa?".** Từ đó có ba lựa chọn:

1. **Đưa dữ liệu luật cần vào một aggregate.** Tạo aggregate cấp khách, vd `CustomerAccount`, giữ danh sách id đơn chưa trả; method `RegisterUnpaidOrder(orderId)` kiểm tra tối đa 3. Thêm <T>optimistic concurrency</T> trên aggregate đó thì hai request song song cùng sửa nó, một bên bị `DbUpdateConcurrencyException` ([cơ chế](/data/ef-core#concurrency)). Giá: đặt đơn giờ chạm hai aggregate, và `CustomerAccount` phải được cập nhật lại khi đơn được trả.
2. **Để DB chặn.** DB là nơi duy nhất thấy mọi dòng cùng lúc và tự xử lý race. Luật dạng "tối đa **1**" làm được bằng filtered unique index, vd `UNIQUE (CustomerId) WHERE Status = 'Unpaid'`: insert thứ hai lỗi, bắt `DbUpdateException` rồi trả 409. Luật "tối đa 3" thì SQL không có constraint gọn, nên quay về cách 1 hoặc 3.
3. **Chấp nhận eventual consistency** (nhất quán sau một khoảng trễ). Cho tạo đơn, rồi một handler hoặc job phát hiện khách có hơn 3 đơn chưa trả và gắn cờ, huỷ đơn mới nhất, hoặc báo người duyệt. Hợp khi business chịu được sai tạm thời; hỏi thẳng: "lỡ có 4 đơn trong vài giây thì thiệt hại gì?".

Đi ngược lại khi thiết kế: liệt kê các luật phải đúng **ngay lập tức**; dữ liệu mà một luật như vậy cần phải nằm chung một aggregate. Luật được phép trễ thì đặt giữa các aggregate và nối bằng event. Đó là nghĩa của câu **"invariants decide aggregate boundaries"**.

::: details Câu hỏi thường gặp
- What options do you have when an invariant spans aggregates?
- Luật phải đúng ngay hay được trễ thì chọn cách nào?
- Can a database constraint enforce a cross-aggregate rule?
- Optimistic concurrency giúp giữ luật xuyên aggregate thế nào?
- What does "invariants decide aggregate boundaries" mean?
:::

## 5. Domain event: ghi lại "việc đã xảy ra" {#domain-event}

**Khi đơn được trả tiền, nhiều nơi cần biết (giữ hàng, giao hàng, gửi email); nếu `Order.Pay()` gọi từng nơi thì `Order` phải biết tất cả và hỏng theo mỗi nơi.** Nên aggregate chỉ **ghi lại một sự việc ở thì quá khứ**, `OrderPaid`, vào list `_events` (xem `Pay()` ở code trên); ai quan tâm tự đăng ký handler để phản ứng.

Nhìn vào khung "Ordering service": `OrderPaid` (domain event) chỉ sống bên trong; thứ đi ra broker là integration event, đi qua bảng outbox.

```mermaid
flowchart LR
    subgraph ordering["Ordering service (một process)"]
        pay["order.Pay()"] -->|"ghi lại"| ev(["OrderPaid<br/>domain event"])
        ev --> hist["ghi lịch sử đơn<br/>cùng transaction"]
        ev --> outbox["ghi vào bảng outbox<br/>cùng transaction"]
    end
    outbox -->|"integration event"| broker["Broker"]
    broker --> inv["Inventory"]
    broker --> ship["Shipping"]
    broker --> noti["Notification"]
```

Bên trái: domain event, handler chạy trong cùng process. Bên phải: thứ rời service là integration event, đi qua outbox để không mất khi crash.

::: details Câu hỏi thường gặp
- What is a domain event?
- Domain event là gì, vì sao aggregate chỉ ghi lại sự việc?
- Why should `Order.Pay()` not call inventory and email directly?
- Domain event và integration event nằm ở đâu so với outbox?
:::

### Dispatch domain event: trước hay sau commit {#dispatch-timing}

**Ai gọi handler? Thường là một dispatcher nhỏ chạy quanh `SaveChangesAsync`: lấy `DomainEvents` của các aggregate đang được track, gọi handler đã đăng ký trong DI, rồi `ClearDomainEvents()`.** Thời điểm dispatch là một lựa chọn, không phải mặc định của EF Core:

- **Trước khi commit**: thay đổi của handler lưu chung transaction, cùng thành công hoặc cùng rollback. Handler vì vậy **không được** làm việc không rollback được như gửi email hay gọi HTTP.
- **Sau khi commit**: handler lỗi không làm hỏng đơn đã lưu, nhưng process chết giữa chừng là event mất.

::: details Câu hỏi thường gặp
- Who dispatches domain events and when?
- Dispatch domain event trước hay sau commit?
- Can a domain event handler send an email?
- Handler chạy trước commit thì được làm gì, không được làm gì?
:::

### Integration event và outbox: báo cho service khác {#integration-event}

**Muốn báo cho service khác thì không gửi thẳng lên broker trong handler (DB commit mà broker lỗi, hoặc ngược lại, là lệch).** Handler ghi một dòng vào bảng outbox **trong cùng transaction**, một worker đọc outbox và publish sau, xem [Outbox](/architecture/messaging#outbox).

**Domain event** là sự việc trong một bounded context, dùng type của domain (`Money`), đổi thoải mái vì chỉ code của service dùng. **Integration event** là hợp đồng công khai giữa các service: chỉ chứa dữ liệu cần chia sẻ, kiểu đơn giản, đổi phải giữ tương thích ngược vì service khác đang đọc.

::: details Câu hỏi thường gặp
- How do you publish an event to other services reliably?
- Vì sao không publish thẳng lên broker trong handler?
- What is the difference between a domain event and an integration event?
- Integration event phải giữ tương thích ngược vì sao?
:::

## 6. Bounded context: mỗi vùng nghiệp vụ một model {#bounded-context}

**Cùng một từ, mỗi bộ phận hiểu một nghĩa; một model cố phục vụ tất cả sẽ phình ra và khoá mọi bộ phận vào nhau.** "Product" với marketing là mô tả và ảnh, với kho là số tồn từng kho, với giao hàng là cân nặng và kích thước. Một class `Product` 40 cột thì đổi cho kho là ảnh hưởng catalog. **Bounded context** là ranh giới mà bên trong nó mỗi từ có đúng một nghĩa và có model riêng.

<div class="fig">
<svg viewBox="0 0 720 240" role="img" aria-label="Ba bounded context Catalog, Inventory, Shipping, mỗi nơi có class Product riêng với field khác nhau, nối bằng ProductId"><rect class="box" x="10" y="14" width="220" height="170" rx="10"/><text x="24" y="40" font-size="13" font-weight="600">Catalog</text><text x="24" y="58" font-size="11" class="muted">team marketing</text><rect class="boxAcc" x="24" y="70" width="192" height="100" rx="8"/><text x="36" y="90" font-size="12" font-weight="600" class="mono">Product</text><text x="36" y="112" font-size="11" class="mono">Name, Description</text><text x="36" y="132" font-size="11" class="mono">Images</text><text x="36" y="152" font-size="11" class="mono">Category, Price</text><rect class="box" x="250" y="14" width="220" height="170" rx="10"/><text x="264" y="40" font-size="13" font-weight="600">Inventory</text><text x="264" y="58" font-size="11" class="muted">team kho</text><rect class="boxAcc" x="264" y="70" width="192" height="100" rx="8"/><text x="276" y="90" font-size="12" font-weight="600" class="mono">Product</text><text x="276" y="112" font-size="11" class="mono">Sku</text><text x="276" y="132" font-size="11" class="mono">OnHandByWarehouse</text><text x="276" y="152" font-size="11" class="mono">Reserved</text><rect class="box" x="490" y="14" width="220" height="170" rx="10"/><text x="504" y="40" font-size="13" font-weight="600">Shipping</text><text x="504" y="58" font-size="11" class="muted">team giao hàng</text><rect class="boxAcc" x="504" y="70" width="192" height="100" rx="8"/><text x="516" y="90" font-size="12" font-weight="600" class="mono">Product</text><text x="516" y="112" font-size="11" class="mono">Sku</text><text x="516" y="132" font-size="11" class="mono">WeightKg, SizeCm</text><text x="516" y="152" font-size="11" class="mono">IsFragile</text><path class="ln dash" d="M120 184 V206 H600 V184 M360 184 V206"/><text x="360" y="228" font-size="11.5" text-anchor="middle">nối với nhau bằng ProductId / Sku, không dùng chung một bảng Products</text></svg>
<p class="fig-caption">Ba class cùng tên Product, mỗi class chỉ có field mà context đó cần. Kho đổi cách đếm tồn không chạm tới catalog.</p>
</div>

Vì mỗi context có model và dữ liệu riêng, nó là **ứng viên tự nhiên cho ranh giới một service**: cắt service theo bounded context thì ít phải gọi nhau và ít dùng chung bảng, xem [Ranh giới service](/architecture/microservices#service-boundaries) và [Database per service](/architecture/microservices#database-per-service). Không bắt buộc 1–1: một modular monolith có thể chứa nhiều context, miễn mỗi context giữ model riêng.

::: details Câu hỏi thường gặp
- What is a bounded context?
- Bounded context là gì, vì sao cùng chữ Product mà ba model?
- Is a bounded context the same as a microservice?
- Cắt service theo bounded context có lợi gì?
:::

### Ubiquitous language: code nói từ của business {#ubiquitous-language}

**Trong một context, dev, BA và người dùng nói cùng một bộ từ, và code dùng đúng những từ đó.** Business nói "huỷ đơn" thì code là `order.Cancel(reason)`, không phải `order.StatusId = 4`; kho nói "giữ hàng" (chưa trừ hẳn) và "xuất kho" (trừ hẳn) thì code có `Reserve()` và `Ship()`, không gộp chung thành `UpdateQty()`. Vì từ trong code khớp từ trong cuộc họp, một yêu cầu mới tìm được ngay chỗ cần sửa, và chỗ hai bên hiểu khác nhau lộ ra sớm.

::: details Câu hỏi thường gặp
- What is ubiquitous language?
- Ubiquitous language là gì, áp vào code thế nào?
- Why name methods Cancel or Reserve instead of updating a status id?
- Vì sao code nên dùng đúng từ của business?
:::

### Context map và anti-corruption layer {#context-map}

**Context map vẽ các context quan hệ với nhau thế nào: ai cung cấp (upstream), ai phụ thuộc (downstream), ai phải theo model của ai.** Các kiểu quan hệ có tên riêng (customer–supplier, conformist, shared kernel...); câu hay bị hỏi nhất là **anti-corruption layer (ACL)**: một lớp ở ranh giới **dịch model bên ngoài sang model của mình**, để mã lỗi và tên field của hệ thống ngoài không lan vào domain.

```csharp
// Payment context: chỉ lớp này biết mã của cổng thanh toán (mã ở đây là ví dụ)
public sealed class GatewayResponseTranslator
{
    public PaymentResult Translate(GatewayChargeResponse r) => r.ResultCode switch
    {
        "00"         => PaymentResult.Succeeded(r.TransactionRef),
        "05" or "51" => PaymentResult.Declined(r.Message),
        _            => PaymentResult.Unknown(r.ResultCode),
    };
}
```

Đổi cổng thanh toán thì viết translator mới; phần còn lại của Payment vẫn chỉ biết `PaymentResult`. Khi tách dần một hệ thống cũ, ACL cũng là lớp đứng giữa model cũ và model mới.

::: details Câu hỏi thường gặp
- What is an anti-corruption layer?
- Anti-corruption layer là gì, dùng khi nào?
- What is a context map in DDD?
- Upstream, downstream, conformist, shared kernel là gì?
:::

## 7. Repository và Unit of Work {#repository-uow}

**Vì aggregate được load và lưu nguyên khối qua root, repository làm việc theo aggregate root: một repository cho `Order`, không có repository cho `OrderLine`.** Method của nó nói theo nghiệp vụ (`GetAsync(orderId)` luôn load kèm các dòng), không phải CRUD cho từng bảng. **<T>Unit of work</T>** là phần ghi: gom mọi thay đổi trong một thao tác rồi commit trong một transaction.

::: code-group

```csharp [IOrderRepository.cs]
namespace Shop.Ordering.Domain;

public interface IOrderRepository
{
    Task<Order?> GetAsync(Guid id, CancellationToken ct);   // luôn load nguyên aggregate
    void Add(Order order);
}
```

```csharp [OrderRepository.cs]
using Microsoft.EntityFrameworkCore;
using Shop.Ordering.Domain;

namespace Shop.Ordering.Infrastructure;

public sealed class OrderRepository(OrderingDbContext db) : IOrderRepository
{
    public Task<Order?> GetAsync(Guid id, CancellationToken ct) =>
        db.Orders.Include(o => o.Lines).SingleOrDefaultAsync(o => o.Id == id, ct);

    public void Add(Order order) => db.Orders.Add(order);
}
```

```csharp [Program.cs]
builder.Services.AddScoped<IOrderRepository, OrderRepository>();
// handler: var order = await repo.GetAsync(id, ct); order.AddLine(...); await db.SaveChangesAsync(ct);
```

:::

EF Core đã có sẵn cả hai: **<T>DbContext</T> là unit of work** (change tracker gom thay đổi; `SaveChanges` mặc định bọc tất cả trong một transaction; nếu bạn đã mở transaction thì nó chạy trong transaction đó) và **`DbSet<Order>` gần như là repository**. Nên có hai trường phái, cả hai đều hợp lệ:

- **Viết repository riêng** khi muốn domain không biết EF, muốn ép "luôn load nguyên aggregate" ở một chỗ, hoặc muốn fake trong unit test. Giá: thêm một lớp, và dễ bị kéo thành wrapper mỏng trả `IQueryable`.
- **Dùng DbContext trực tiếp** trong handler, test bằng DB thật. Ít code hơn; giá là kỷ luật "load kèm `Lines`" phải nhớ ở mọi chỗ.

Thứ nên tránh là **generic repository** (`IRepository<T>` cho mọi bảng): nó cho `Get<OrderLine>(id)` và `Update(line)`, tức mở đúng cửa sau mà aggregate vừa đóng. PayoutHub cũng cấm generic repository vì lý do này.

::: details Câu hỏi thường gặp
- What are the Repository and Unit of Work patterns?
- Repository nên làm theo aggregate root hay theo bảng?
- Is DbContext already a unit of work?
- Vì sao generic repository bị coi là anti-pattern trong DDD?
- Có nên viết repository riêng khi dùng EF Core không?
:::

## 8. Khi nào đáng dùng DDD, khi nào thừa {#when-to-use-ddd}

**Tactical DDD tốn thêm class, constructor private, mapping EF phức tạp hơn; nó chỉ trả lại khi có nhiều luật cần bảo vệ.** Từ đó:

- **Đáng**: vùng có luật nhiều và hay đổi, sai thì mất tiền: đặt hàng, thanh toán, tính hoa hồng, chuyển trạng thái nhiều bước.
- **Thừa**: CRUD và màn admin (danh mục quốc gia, cấu hình, danh sách nhà cung cấp). Không có invariant đáng kể thì aggregate chỉ là lớp vỏ quanh setter.
- **Phía đọc** (trang list, báo cáo) không cần đi qua aggregate: query thẳng sang <T>DTO</T> bằng [projection](/data/ef-core#projection). Aggregate là cho phía **ghi**.
- **Strategic DDD** (bounded context, ngôn ngữ chung) có ích kể cả khi không dùng tactical: nó quyết định chia service và chia dữ liệu ở đâu.

Một hệ thống thường trộn: Ordering dùng aggregate đầy đủ, Catalog admin chỉ là CRUD với EF.

::: details Câu hỏi thường gặp
- When is DDD worth it and when is it overkill?
- Khi nào nên dùng DDD, khi nào là thừa?
- Should read-side queries go through aggregates?
- Strategic DDD có ích khi không dùng tactical không?
:::

## Câu hỏi phỏng vấn về DDD {#interview}

### Entity và value object khác nhau thế nào? {#entity-vs-value-object}

::: tip Trả lời nhanh
Entity có danh tính sống qua mọi thay đổi (Order #123 đổi địa chỉ vẫn là #123), so sánh bằng Id. Value object chỉ là giá trị: không Id, bất biến, so sánh bằng giá trị, tự validate trong constructor nên giá trị sai không tồn tại (`Money`, `DateRange`). Trong C# dùng `record`. Xem [Entity và value object](#entity-value-object).
:::

::: details Câu trả lời mẫu (English)
The question is whether two objects with the same values are the same thing. An entity has an identity that stays while its attributes change: order 123 can change its address and is still order 123, so we compare entities by Id. A value object is defined only by its values, like `Money(100, "EUR")` or a date range. It has no Id, it's immutable, and two instances with the same values are equal. Because it's immutable, I validate once in the constructor, so an invalid `Money` can never exist and nobody downstream has to re-check it. In C# a `record` with get-only properties fits well.
:::

::: warning Bẫy & follow-up
**"Address là entity hay value object?"**

Tuỳ context. Trong đơn hàng, địa chỉ giao là value object (đổi = thay cả địa chỉ). Trong một hệ thống quản lý địa chỉ có lịch sử và Id riêng thì là entity. Câu hỏi luôn là: hai cái giống hệt nhau có phải là một không?

**"Value object lưu DB thế nào khi không có Id?"**

Thành các cột của bảng chủ (`OwnsOne` hoặc complex type từ EF Core 8), không có bảng riêng.
:::

::: details Câu hỏi thường gặp
- Entity vs value object: what is the difference?
- Entity và value object khác nhau thế nào?
- Is Address an entity or a value object?
- Value object lưu DB thế nào?
:::

### Aggregate là gì, vì sao chỉ được sửa qua root? {#what-is-aggregate}

::: tip Trả lời nhanh
Một nhóm object phải nhất quán với nhau, có một cửa vào là root. Luật như "không thêm dòng sau khi trả", "tối đa 20 dòng" cần thấy cả nhóm; chỉ root thấy đủ, nên mọi thay đổi phải qua root thì luật mới không bị bỏ qua. Kèm ba luật: một transaction một aggregate, tham chiếu aggregate khác bằng Id, giữ nhỏ. Xem [Aggregate](#aggregate).
:::

::: details Câu trả lời mẫu (English)
An aggregate is a cluster of objects that must stay consistent together, with one entry point, the aggregate root. In a shop, `Order` is the root and `OrderLine`s live inside it. Rules like "no new lines after the order is paid" or "max 20 lines" need to see the whole order, and only the root sees everything, so all changes go through methods like `order.AddLine()`. `OrderLine` has no public constructor or setters. On top of that: one transaction should change one aggregate, other aggregates are referenced by Id, and aggregates should stay small because they are loaded and saved as a whole.
:::

::: warning Bẫy & follow-up
**"Hai request cùng thêm dòng vào một đơn thì luật tối đa 20 dòng có giữ được không?"**

Không tự động: mỗi request load một bản riêng và đều thấy 19 dòng. Cần concurrency token trên root, xem [Tự kiểm tra](#self-check) câu 3.
:::

::: details Câu hỏi thường gặp
- What is an aggregate and why only change it through the root?
- Aggregate là gì, vì sao chỉ sửa qua root?
- Does the 20-line rule hold with concurrent requests?
- Ba luật thiết kế aggregate là gì?
:::

### Một luật cần dữ liệu của nhiều aggregate thì đặt ở đâu? <Badge type="warning" text="câu senior" /> {#cross-aggregate-rule}

::: tip Trả lời nhanh
Aggregate chỉ bảo vệ được dữ liệu bên trong nó. Đếm trong service rồi insert thì bị race. Hỏi: luật phải đúng ngay hay được trễ? Ngay: gom dữ liệu luật cần vào một aggregate (kèm optimistic concurrency), hoặc để DB chặn bằng constraint. Được trễ: eventual consistency, phát hiện và xử lý sau. "Invariants decide aggregate boundaries." Xem [Luật vượt ra ngoài một aggregate](#cross-aggregate).
:::

::: details Câu trả lời mẫu (English)
An aggregate can only protect invariants over data inside it. Take "a customer may have at most 3 unpaid orders": each order is its own aggregate, so `Order` can't see the others. Counting in a service and then inserting has a race: two requests both see 2 and both insert. So I first ask the business whether the rule must hold immediately. If yes, I either move the data into one aggregate, for example a customer-level aggregate that tracks unpaid orders, with optimistic concurrency so concurrent requests conflict, or I let the database enforce it with a constraint when the rule fits one, like a filtered unique index for "at most one". If a short violation is acceptable, I accept eventual consistency and detect and fix it afterwards. In short, invariants decide aggregate boundaries.
:::

::: warning Bẫy & follow-up
**"Cho `Customer` chứa luôn list toàn bộ `Order` là xong?"**

Luật giữ được, nhưng aggregate khổng lồ: load một khách kéo cả nghìn đơn, mọi thao tác trên mọi đơn của khách đó đụng nhau. Chỉ đưa vào đúng dữ liệu luật cần (danh sách id đơn chưa trả).

**"Dùng transaction `SERIALIZABLE` cho phần đếm và insert?"**

Chặn được race trong một DB nhưng giữ khoá range, dễ chờ và deadlock khi tải cao. Là lựa chọn kỹ thuật, không thay cho câu hỏi ranh giới.
:::

::: details Câu hỏi thường gặp
- Where do you put a rule that needs data from several aggregates?
- Luật cần dữ liệu nhiều aggregate thì đặt ở đâu?
- Why not put all orders inside the Customer aggregate?
- Dùng transaction `SERIALIZABLE` có giải quyết được không?
:::

### Bounded context là gì, liên quan gì tới microservices? {#bounded-context-microservices}

::: tip Trả lời nhanh
Ranh giới mà bên trong mỗi từ có một nghĩa và có model riêng: "Product" ở Catalog, Inventory, Shipping là ba model khác nhau. Vì mỗi context có model và dữ liệu riêng, nó là ứng viên tự nhiên cho một service; không bắt buộc 1–1. Xem [Bounded context](#bounded-context).
:::

::: details Câu trả lời mẫu (English)
I haven't designed microservices in production, so here is how I understand it. A bounded context is a boundary inside which every term has one meaning and one model. "Product" means description and images in Catalog, stock per warehouse in Inventory, and weight and size in Shipping, so each context gets its own `Product` class and its own data, linked by a product Id. That makes a bounded context a natural candidate for a service boundary: services cut along contexts call each other less and don't share tables. It isn't one-to-one though; a modular monolith can host several contexts as long as each keeps its own model. At the boundary with an external system I'd use an anti-corruption layer to translate its model into ours.
:::

::: warning Bẫy & follow-up
**"Cắt service theo bảng (ProductService, OrderLineService) có được không?"**

Đó là cắt theo dữ liệu, không theo nghiệp vụ: một use case phải gọi nhiều service, luật bị xé ra nhiều nơi. Cắt theo context, xem [Ranh giới service](/architecture/microservices#service-boundaries).

**"Anti-corruption layer là gì?"**

Lớp ở ranh giới dịch model của hệ thống ngoài (cổng thanh toán, hệ thống cũ) sang model của mình, xem [Context map](#context-map).
:::

::: details Câu hỏi thường gặp
- What is a bounded context and how does it relate to microservices?
- Bounded context liên quan gì tới microservices?
- Can you split services by table?
- Anti-corruption layer là gì?
:::

### Domain event khác integration event thế nào? {#domain-vs-integration-event}

::: tip Trả lời nhanh
Domain event: sự việc trong một service (`OrderPaid`), handler chạy trong cùng process, dùng type của domain, đổi thoải mái. Integration event: hợp đồng công khai gửi qua broker cho service khác, dữ liệu tối thiểu, phải tương thích ngược, đi qua outbox để không mất. Xem [Domain event](#domain-event).
:::

::: details Câu trả lời mẫu (English)
A domain event records something that happened inside one bounded context, like `OrderPaid`, raised by the aggregate. Handlers run in the same process, often in the same transaction, and it can use domain types, so I can change it freely. An integration event is a public contract published to a broker for other services. It carries only the data others need, uses simple types, and must stay backward compatible because other teams consume it. Typically a domain event handler writes the integration event to an outbox table in the same transaction, and a worker publishes it, so the database and the broker can't drift apart.
:::

::: warning Bẫy & follow-up
**"Handler của domain event gửi email luôn được không?"**

Nếu dispatch trước commit: email đi rồi mà transaction rollback thì khách nhận email cho đơn không tồn tại. Việc không rollback được thì đi qua outbox hoặc chạy sau commit.
:::

::: details Câu hỏi thường gặp
- Domain event vs integration event: what is the difference?
- Domain event khác integration event thế nào?
- Can a domain event handler send an email right away?
- Vì sao integration event đi qua outbox?
:::

### Dùng EF Core thì có cần repository không? {#repository-with-ef-core}

::: tip Trả lời nhanh
DbContext đã là unit of work, `DbSet` gần như repository, nên không bắt buộc. Viết repository theo aggregate root khi muốn domain không biết EF, ép load nguyên aggregate ở một chỗ, hoặc fake khi test. Không dùng generic repository: nó mở lại cửa sau vào entity con. Xem [Repository và Unit of Work](#repository-uow).
:::

::: details Câu trả lời mẫu (English)
Not necessarily. `DbContext` already is a unit of work, it tracks changes and `SaveChanges` commits them in one transaction by default, and a `DbSet` is close to a repository. I'd add a repository per aggregate root when I want the domain to be independent of EF, when I want one place that always loads the whole aggregate, like an order with its lines, or when I want to fake it in unit tests. Otherwise using the `DbContext` directly in handlers and testing against a real database is fine. What I avoid is a generic repository per table: it lets anyone load and update an `OrderLine` directly, which bypasses the aggregate root.
:::

::: warning Bẫy & follow-up
**"Repository trả `IQueryable<Order>` cho linh hoạt?"**

Khi đó caller tự viết query, có thể bỏ `Include(Lines)` và nhận một aggregate thiếu dữ liệu; repository chỉ còn là lớp vỏ của `DbSet`.
:::

::: details Câu hỏi thường gặp
- Do you need a repository when using EF Core?
- Dùng EF Core có cần repository không?
- Should a repository return `IQueryable`?
- Generic repository có vấn đề gì?
:::

## Tự kiểm tra: DDD {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Nếu `Money` là `record Money(decimal Amount, string Currency)` và validation đặt trong property initializer, `money with { Amount = -5 }` có bị chặn không?

   ::: details Đáp án
   Không. `with` copy object rồi gán qua `init` accessor, không chạy constructor hay initializer. Muốn chặn thì property chỉ có `get` và validate trong constructor như `Money` ở [mục 3](#entity-value-object).
   :::

2. Vì sao không có `OrderLineRepository`?

   ::: details Đáp án
   `OrderLine` nằm trong aggregate `Order`; luật về dòng (đơn đã trả, tối đa 20 dòng) chỉ root kiểm tra được. Repository riêng cho dòng là cửa sau đi vòng qua root. Xem [Aggregate](#aggregate).
   :::

3. Hai request cùng gọi `AddLine` trên đơn đang có 19 dòng. Đơn có thể thành 21 dòng không? Thêm `[Timestamp]` trên `Order` có đủ không?

   ::: details Đáp án
   Có thể: mỗi request load một bản, đều thấy 19 và đều thêm. `[Timestamp]` trên `Order` chưa đủ, vì thêm dòng chỉ INSERT vào bảng `OrderLines`, dòng `Order` không đổi nên EF không UPDATE nó và không kiểm tra version. Phải làm root đổi theo (vd tăng một cột `Version` trong mọi method của root) để EF ghi UPDATE có kiểm tra version lên dòng `Order`. Xem [optimistic concurrency](/data/ef-core#concurrency).
   :::

4. Đặt luật "tối đa 3 đơn chưa trả" trong `Order.Pay()` hay constructor của `Order` thì sao?

   ::: details Đáp án
   Không giữ được: `Order` chỉ thấy chính nó. Muốn kiểm tra thì phải truyền số đơn hiện có vào, và con số đó cũ ngay khi request khác chen vào. Xem [ba lựa chọn](#cross-aggregate-options).
   :::

5. Catalog và Inventory dùng chung bảng `Products` thì hỏng gì?

   ::: details Đáp án
   Hai context bị khoá vào một schema: kho đổi cột là catalog phải deploy theo, và không rõ ai sở hữu dữ liệu. Mỗi context giữ dữ liệu riêng, nối bằng `ProductId`. Xem [Bounded context](#bounded-context).
   :::

6. Màn admin sửa danh mục quốc gia có cần aggregate, domain event, repository không?

   ::: details Đáp án
   Không. Không có invariant đáng kể thì chỉ là CRUD; EF và DTO là đủ. DDD tactical dành cho vùng có luật. Xem [Khi nào đáng dùng DDD](#when-to-use-ddd).
   :::
