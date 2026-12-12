---
title: "Dependency Injection"
---

# Dependency Injection

**Dependency Injection** là cách để class chỉ *dùng* dependency, còn việc *tạo* dependency nào thì dồn về một chỗ. Nhờ vậy logic nghiệp vụ test được không cần DB thật, và hạ tầng thay được mà không đụng nghiệp vụ. Trang này đi từ cái đau khi chưa có DI, suy ra các khái niệm, rồi mở container ra xem bên trong và tự viết lại một bản nhỏ. Liên quan: <T>SOLID</T> (chữ D).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="dAcc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker><marker id="dInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker><marker id="dOk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headOk" d="M0 0L10 5L0 10z"/></marker><marker id="dBad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headBad" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: Dependency Injection {#topic-map}

**Bản đồ có ba phần: bậc thang vì sao cần DI (class tự `new` dính chặt, DI tiêm dependency vào, DIP để Core đặt ổ cắm, composition root ghép cả cây ở một gốc), hành trình 7 chặng của request 42 qua container (register, build root giữ singleton, tạo scope giữ scoped, framework xin controller, resolve từ lá lên gốc, action chạy, dispose ngược thứ tự), và hai thẻ so sánh lifetime với cách inject.** Bẫy đánh dấu đỏ: đăng ký trùng thì bản cuối thắng, captive dependency (root đừng giữ đồ của scope), và `GetService` rải rác khắp code (service locator); property injection chỉ có ở Autofac.

<div class="fig">
<svg viewBox="0 0 720 690" role="img" aria-label="Bản đồ chủ đề DI: bậc thang vì sao cần DI, hành trình request qua container, hai thẻ so sánh"><text x="10" y="22" font-size="13" text-anchor="start" font-weight="600" class="muted">Vì sao cần DI · một câu chuyện leo bậc</text><a href="#why" style="text-decoration:none"><rect class="boxBad" x="10" y="112" width="170" height="138" rx="8"/><text x="18" y="127" font-size="10" text-anchor="start" font-weight="600" class="muted">mục 1</text><rect class="box" x="23" y="154" width="54" height="30" rx="4"/><text x="50" y="173" font-size="10" text-anchor="middle">Service</text><ellipse class="lnBad" cx="87" cy="169" rx="9" ry="5" fill="none"/><ellipse class="lnBad" cx="101" cy="169" rx="9" ry="5" fill="none"/><text x="94" y="154" font-size="10" text-anchor="middle" class="mono badT">new</text><path class="boxBad" d="M115 153 L115 185 A23.0 5 0 0 0 161 185 L161 153 A23.0 5 0 0 0 115 153 Z"/><ellipse class="boxBad" cx="138.0" cy="153" rx="23.0" ry="5"/><text x="138" y="178" font-size="10" text-anchor="middle">SQL</text><text x="95.0" y="228" font-size="13" text-anchor="middle" font-weight="600" class="badT">Vấn đề</text><text x="95.0" y="245" font-size="11" text-anchor="middle">class tự new, dính chặt</text></a><a href="#concepts" style="text-decoration:none"><rect class="boxAcc" x="187" y="88" width="170" height="162" rx="8"/><text x="195" y="103" font-size="10" text-anchor="start" font-weight="600" class="muted">mục 2</text><rect class="box" x="210" y="139" width="44" height="14" rx="3"/><line class="ln" x1="202" y1="146" x2="210" y2="146"/><line class="ln" x1="202" y1="140" x2="202" y2="152"/><rect class="boxAcc" x="214" y="142" width="20" height="8" rx="2"/><line class="lnAcc" x1="254" y1="146" x2="280" y2="146"/><rect class="boxAcc" x="284" y="128" width="58" height="36" rx="4"/><text x="313" y="150" font-size="10" text-anchor="middle">Service</text><text x="238" y="132" font-size="9" text-anchor="middle" class="muted">repo</text><text x="272.0" y="204" font-size="13" text-anchor="middle" font-weight="600" class="accT">DI</text><text x="272.0" y="221" font-size="11" text-anchor="middle">dependency được tiêm vào</text></a><a href="#dip-arrow" style="text-decoration:none"><rect class="boxOk" x="364" y="64" width="170" height="186" rx="8"/><text x="372" y="79" font-size="10" text-anchor="start" font-weight="600" class="muted">mục 2</text><rect class="boxOk" x="393" y="88" width="96" height="28" rx="4"/><text x="441" y="107" font-size="11" text-anchor="middle" font-weight="600" class="okT">Core</text><path class="boxOk" d="M429 116 h24 v10 h-6 v-5 h-12 v5 h-6 z"/><rect class="box" x="393" y="136" width="96" height="24" rx="4"/><text x="441" y="153" font-size="11" text-anchor="middle">Infra</text><rect class="box" x="435" y="128" width="12" height="8" rx="1"/><line class="lnOk" x1="505" y1="152" x2="505" y2="98" marker-end="url(#dOk)"/><text x="515" y="128" font-size="9" text-anchor="start" class="okT">biết</text><text x="449.0" y="180" font-size="13" text-anchor="middle" font-weight="600" class="okT">DIP</text><text x="449.0" y="197" font-size="11" text-anchor="middle">Core đặt ổ cắm</text></a><a href="#pure-di" style="text-decoration:none"><rect class="box" x="541" y="40" width="170" height="210" rx="8"/><text x="549" y="55" font-size="10" text-anchor="start" font-weight="600" class="muted">mục 2</text><line class="ln" x1="626" y1="110" x2="582" y2="73"/><line class="ln" x1="626" y1="110" x2="626" y2="69"/><line class="ln" x1="626" y1="110" x2="670" y2="73"/><circle class="boxAcc" cx="582" cy="73" r="8"/><circle class="boxAcc" cx="626" cy="69" r="8"/><circle class="boxAcc" cx="670" cy="73" r="8"/><line class="ln" x1="626" y1="86" x2="626" y2="110"/><rect class="box" x="584" y="110" width="84" height="24" rx="4"/><text x="626" y="126" font-size="10" text-anchor="middle" class="mono">Program.cs</text><text x="626.0" y="156" font-size="13" text-anchor="middle" font-weight="600">Composition root</text><text x="626.0" y="173" font-size="11" text-anchor="middle">một gốc ghép cả cây</text></a><text x="10" y="290" font-size="13" text-anchor="start" font-weight="600" class="muted">Container làm gì · hành trình của request 42 (chặng như bản đồ ở mục 3)</text><rect class="box dash" x="14" y="304" width="206" height="208" rx="10"/><text x="24" y="322" font-size="10.5" text-anchor="start" class="muted">lúc khởi động</text><rect class="boxAcc dash" x="232" y="304" width="476" height="208" rx="10"/><text x="242" y="322" font-size="10.5" text-anchor="start" class="accT">mỗi request</text><line class="ln" x1="30" y1="400" x2="700" y2="400"/><a href="#register" style="text-decoration:none"><rect class="box" x="44" y="330" width="36" height="44" rx="4"/><line class="ln" x1="51" y1="342" x2="73" y2="342"/><line class="ln" x1="51" y1="351" x2="73" y2="351"/><rect class="boxAcc" x="49" y="359" width="26" height="8" rx="2"/><circle cx="62" cy="400" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="62" cy="400" r="12"/><text x="62" y="405" font-size="12" text-anchor="middle" font-weight="700" class="accT">1</text><text x="62" y="430" font-size="11.5" text-anchor="middle" font-weight="600">Register</text><text x="62" y="446" font-size="10" text-anchor="middle" class="badT">trùng: bản cuối thắng</text></a><a href="#lifetime-cache" style="text-decoration:none"><rect class="boxOk" x="135" y="332" width="60" height="42" rx="6"/><circle class="boxAcc" cx="165" cy="353" r="9"/><text x="165" y="357" font-size="10" text-anchor="middle" font-weight="700" class="accT">1</text><text x="185" y="346" font-size="12" text-anchor="middle" class="okT">∞</text><circle cx="165" cy="400" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="165" cy="400" r="12"/><text x="165" y="405" font-size="12" text-anchor="middle" font-weight="700" class="accT">2</text><text x="165" y="430" font-size="11.5" text-anchor="middle" font-weight="600">Build → root</text><text x="165" y="446" font-size="10" text-anchor="middle" class="muted">giữ singleton</text></a><a href="#lifetime-cache" style="text-decoration:none"><rect class="boxAcc" x="274" y="332" width="52" height="42" rx="6"/><circle class="box" cx="300" cy="348" r="7"/><text x="300" y="368" font-size="9" text-anchor="middle" class="accT">#42</text><circle cx="300" cy="400" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="300" cy="400" r="12"/><text x="300" y="405" font-size="12" text-anchor="middle" font-weight="700" class="accT">3</text><text x="300" y="430" font-size="11.5" text-anchor="middle" font-weight="600">Tạo scope</text><text x="300" y="446" font-size="10" text-anchor="middle" class="muted">giữ scoped</text></a><a href="#who-calls" style="text-decoration:none"><rect class="box" x="372" y="334" width="56" height="20" rx="4"/><text x="400" y="348" font-size="9" text-anchor="middle">ASP.NET</text><line class="ln" x1="400" y1="354" x2="400" y2="372" marker-end="url(#dInk)"/><circle cx="400" cy="400" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="400" cy="400" r="12"/><text x="400" y="405" font-size="12" text-anchor="middle" font-weight="700" class="accT">4</text><text x="400" y="430" font-size="11.5" text-anchor="middle" font-weight="600">Xin controller</text><text x="400" y="446" font-size="10" text-anchor="middle" class="muted">framework gọi</text></a><a href="#resolve" style="text-decoration:none"><line class="ln" x1="500" y1="336" x2="486" y2="354"/><line class="ln" x1="500" y1="336" x2="514" y2="354"/><line class="ln" x1="486" y1="354" x2="486" y2="370"/><circle class="box" cx="500" cy="336" r="6"/><circle class="box" cx="486" cy="354" r="6"/><circle class="box" cx="514" cy="354" r="6"/><circle class="boxAcc" cx="486" cy="370" r="6"/><circle cx="500" cy="400" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="500" cy="400" r="12"/><text x="500" y="405" font-size="12" text-anchor="middle" font-weight="700" class="accT">5</text><text x="500" y="430" font-size="11.5" text-anchor="middle" font-weight="600">Resolve</text><text x="500" y="446" font-size="10" text-anchor="middle" class="muted">lá trước, lên gốc</text></a><a href="#how-container-works" style="text-decoration:none"><circle class="boxOk" cx="595" cy="352" r="18"/><path class="boxAcc" d="M589 342 L604 352 L589 362 Z"/><circle cx="595" cy="400" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="595" cy="400" r="12"/><text x="595" y="405" font-size="12" text-anchor="middle" font-weight="700" class="accT">6</text><text x="595" y="430" font-size="11.5" text-anchor="middle" font-weight="600">Action chạy</text></a><a href="#dispose" style="text-decoration:none"><path class="boxBad" d="M656 342 h32 l-4 32 h-24 z"/><line class="lnBad" x1="652" y1="339" x2="692" y2="339"/><text x="672" y="360" font-size="9" text-anchor="middle">3→1</text><circle cx="672" cy="400" r="12" style="fill:var(--vp-c-bg)"/><circle class="boxAcc" cx="672" cy="400" r="12"/><text x="672" y="405" font-size="12" text-anchor="middle" font-weight="700" class="accT">7</text><text x="672" y="430" font-size="11.5" text-anchor="middle" font-weight="600">Dispose</text><text x="672" y="446" font-size="10" text-anchor="middle" class="muted">ngược thứ tự</text></a><a href="#captive-rule" style="text-decoration:none"><rect class="boxBad" x="157" y="460" width="150" height="44" rx="6"/><line class="lnBad" x1="167" y1="466" x2="167" y2="498"/><line class="lnBad" x1="173" y1="466" x2="173" y2="498"/><line class="lnBad" x1="179" y1="466" x2="179" y2="498"/><line class="lnBad" x1="185" y1="466" x2="185" y2="498"/><circle class="boxAcc" cx="176" cy="482" r="5"/><text x="244" y="478" font-size="11.5" text-anchor="middle" font-weight="700" class="badT">Captive</text><text x="244" y="494" font-size="9.5" text-anchor="middle" class="badT">root đừng giữ đồ scope</text></a><line class="lnBad dash" x1="232" y1="460" x2="232" y2="414"/><text x="10" y="540" font-size="13" text-anchor="start" font-weight="600" class="muted">Đứng riêng · so sánh</text><a href="#lifetime-cache" style="text-decoration:none"><rect class="box" x="14" y="552" width="340" height="130" rx="10"/><text x="24" y="568" font-size="10" text-anchor="start" font-weight="600" class="muted">mục 3</text><text x="184" y="570" font-size="13" text-anchor="middle" font-weight="600">Lifetime</text><text x="30" y="596" font-size="10.5" text-anchor="start">Singleton</text><rect class="boxOk" x="110" y="586" width="230" height="12" rx="3"/><text x="30" y="622" font-size="10.5" text-anchor="start">Scoped</text><rect class="boxAcc" x="110" y="612" width="74" height="12" rx="3"/><rect class="boxAcc" x="188" y="612" width="74" height="12" rx="3"/><rect class="boxAcc" x="266" y="612" width="74" height="12" rx="3"/><text x="30" y="648" font-size="10.5" text-anchor="start">Transient</text><rect class="box" x="110.0" y="638" width="19" height="12" rx="2"/><rect class="box" x="133.3" y="638" width="19" height="12" rx="2"/><rect class="box" x="156.6" y="638" width="19" height="12" rx="2"/><rect class="box" x="179.9" y="638" width="19" height="12" rx="2"/><rect class="box" x="203.2" y="638" width="19" height="12" rx="2"/><rect class="box" x="226.5" y="638" width="19" height="12" rx="2"/><rect class="box" x="249.8" y="638" width="19" height="12" rx="2"/><rect class="box" x="273.1" y="638" width="19" height="12" rx="2"/><rect class="box" x="296.4" y="638" width="19" height="12" rx="2"/><rect class="box" x="319.70000000000005" y="638" width="19" height="12" rx="2"/><text x="184" y="672" font-size="10" text-anchor="middle" class="muted">cả app · mỗi request · mỗi lần resolve</text></a><a href="#injection-types" style="text-decoration:none"><rect class="box" x="366" y="552" width="340" height="130" rx="10"/><text x="376" y="568" font-size="10" text-anchor="start" font-weight="600" class="muted">mục 5</text><text x="536" y="570" font-size="13" text-anchor="middle" font-weight="600">Inject cách nào</text><rect class="boxOk" x="380" y="582" width="312" height="24" rx="4"/><text x="392" y="598" font-size="10.5" text-anchor="start" class="mono">constructor(repo, clock)</text><text x="680" y="599" font-size="13" text-anchor="middle" font-weight="700" class="okT">✓</text><rect class="box" x="380" y="612" width="312" height="24" rx="4"/><text x="392" y="628" font-size="10.5" text-anchor="start" class="mono">property (chỉ Autofac)</text><text x="680" y="629" font-size="12" text-anchor="middle" font-weight="700" class="muted">△</text><rect class="boxBad" x="380" y="642" width="312" height="24" rx="4"/><text x="392" y="658" font-size="10.5" text-anchor="start" class="mono">sp.GetService&lt;T&gt;() rải rác</text><text x="680" y="659" font-size="13" text-anchor="middle" font-weight="700" class="badT">✗</text></a></svg>
<p class="fig-caption">Ôn lại: leo bậc thang, đi hết con đường, rồi xem 2 thẻ; tự giải thích từng chỗ. Chỗ nào không nói được thì bấm vào để đọc mục đó.</p>
</div>

::: details Câu hỏi thường gặp
- What is dependency injection and why do we need it?
- Dependency Injection là gì, giải quyết vấn đề gì?
- How does the ASP.NET Core DI container work end to end?
- Tổng quan DI trong ASP.NET Core gồm những phần nào?
:::

## 1. DI giải quyết vấn đề gì: class tự new dependency {#why}

**Khi class vừa dùng dependency vừa tự quyết định tạo dependency nào, nó không test riêng được, đổi hạ tầng là phải sửa nghiệp vụ, và không ai điều phối việc dùng chung; DI tách hai việc đó ra.**

Bắt đầu từ code chưa có DI. `PayoutService` cần đọc payout từ DB nên tự `new` repository:

```csharp
public class PayoutService
{
    private readonly SqlPayoutRepository _repo = new(); // [!code highlight]

    public decimal TotalPending(int merchantId) =>
        _repo.GetPending(merchantId).Sum(p => p.Amount);
}
```

Một dòng `new` này gây ra 3 cái đau:

- **Không test riêng được**: muốn test phép `Sum` thì phải có SQL Server thật, vì không có cách nào thay repository bằng bản giả.
- **Đổi hạ tầng là sửa nghiệp vụ**: chuyển sang Dapper hay gọi API thì phải mở `PayoutService` ra sửa, dù cách tính tiền không đổi.
- **Không ai điều phối việc dùng chung**: mỗi class tự `new` thì mỗi class một `DbContext`, không chung transaction; connection string và cấu hình rải khắp nơi.

Gốc chung của cả 3: **class vừa dùng dependency, vừa tự quyết định tạo dependency nào**. DI tách hai việc đó ra: class chỉ dùng, việc tạo dồn về một chỗ.

<Compare :labels="['Class tự new', 'Được inject']" caption="Tự new: PayoutService vừa dùng vừa tạo dependency. Được inject: chỉ dùng; việc tạo dồn về một chỗ là Program.cs.">
<template #a>
<svg viewBox="0 0 720 300" role="img" aria-label="PayoutService tự tạo repository và connection"><g font-size="13" class="mono" text-anchor="middle"><rect class="box" x="220" y="24" width="240" height="44" rx="8"/><text x="340" y="51">PayoutService</text><rect class="boxBad" x="220" y="128" width="240" height="44" rx="8"/><text x="340" y="155">SqlPayoutRepository</text><rect class="boxBad" x="220" y="232" width="240" height="44" rx="8"/><text x="340" y="259">SqlConnection("Server=…")</text></g><line class="lnBad" x1="340" y1="68" x2="340" y2="124" marker-end="url(#dBad)"/><line class="lnBad" x1="340" y1="172" x2="340" y2="228" marker-end="url(#dBad)"/><g font-size="12"><text x="352" y="96" class="mono badT">new SqlPayoutRepository()</text><text x="352" y="200" class="mono badT">new SqlConnection(…)</text><text x="480" y="146" class="badT">✗ test phải có DB thật</text><text x="480" y="162" class="badT">✗ đổi sang Dapper = sửa PayoutService</text><text x="200" y="146" text-anchor="end" class="muted">biết và tạo</text><text x="200" y="162" text-anchor="end" class="muted">class cụ thể</text></g></svg>
</template>
<template #b>
<svg viewBox="0 0 720 300" role="img" aria-label="PayoutService phụ thuộc interface, Program.cs tạo và đưa vào"><g font-size="13" class="mono" text-anchor="middle"><rect class="boxAcc" x="20" y="24" width="190" height="44" rx="8"/><text x="115" y="44">Program.cs</text><text x="115" y="60" font-size="11" class="muted">composition root</text><rect class="box" x="260" y="24" width="220" height="44" rx="8"/><text x="370" y="51">PayoutService</text><rect class="boxOk" x="260" y="138" width="220" height="44" rx="8"/><text x="370" y="165">IPayoutRepository</text><rect class="box" x="520" y="138" width="180" height="44" rx="8"/><text x="610" y="165">SqlPayoutRepository</text><rect class="box dash" x="520" y="232" width="180" height="44" rx="8"/><text x="610" y="259">FakeRepository</text></g><line class="lnAcc dash" x1="210" y1="46" x2="256" y2="46" marker-end="url(#dAcc)"/><line class="ln" x1="370" y1="68" x2="370" y2="134" marker-end="url(#dInk)"/><line class="lnOk" x1="520" y1="160" x2="484" y2="160" marker-end="url(#dOk)"/><path class="lnOk dash" d="M520 254 C 500 254, 500 186, 484 176" marker-end="url(#dOk)"/><g font-size="12"><text x="115" y="96" text-anchor="middle" class="accT">tạo object và truyền vào</text><text x="115" y="112" text-anchor="middle" class="accT">(nơi duy nhất biết class cụ thể)</text><text x="382" y="106">chỉ biết interface</text><text x="610" y="128" text-anchor="middle" class="okT">implement</text><text x="610" y="296" text-anchor="middle" class="muted">trong unit test</text></g></svg>
</template>
</Compare>

::: details Câu hỏi thường gặp
- What problem does dependency injection solve?
- DI giải quyết vấn đề gì, sao không tự new?
- Why is newing up dependencies inside a class bad?
- Class tự new repository thì khó test thế nào?
:::

## 2. Từ một đoạn code tới bốn khái niệm: DI, DIP, composition root, container {#concepts}

**DI, DIP, composition root và DI container là bốn nấc lần lượt chữa cái đau của `PayoutService` tự `new`.**

Không cần thuộc định nghĩa. Lấy `PayoutService` ở trên, chữa từng cái đau một; chữa xong nấc nào thì nấc đó được dán một cái tên.

<div class="fig">
<svg viewBox="0 0 720 400" role="img" aria-label="Năm bước tiến hoá của PayoutService: tự new, DI, DIP, composition root, container">
<rect class="boxBad" x="20" y="10" width="680" height="62" rx="8"/>
<text x="36" y="34" font-size="14" font-weight="600" class="badT">Nấc 0 · Tự new</text>
<text x="36" y="57" font-size="11.5" class="mono">_repo = new SqlPayoutRepository();</text>
<text x="470" y="36" font-size="12">đau: unit test cần DB thật</text>
<text x="470" y="56" font-size="12" class="muted">đau: đổi sang Dapper = sửa class này</text>
<line class="ln" x1="560" y1="72" x2="560" y2="85" marker-end="url(#dInk)"/>
<rect class="boxAcc" x="20" y="88" width="680" height="62" rx="8"/>
<text x="36" y="112" font-size="14" font-weight="600" class="accT">Nấc 1 · DI: nhận từ ngoài vào</text>
<text x="36" y="135" font-size="11.5" class="mono">PayoutService(SqlPayoutRepository repo)</text>
<text x="470" y="114" font-size="12">hết: không còn tự new bên trong</text>
<text x="470" y="134" font-size="12" class="muted">còn: Core vẫn biết class SQL</text>
<line class="ln" x1="560" y1="150" x2="560" y2="163" marker-end="url(#dInk)"/>
<rect class="boxOk" x="20" y="166" width="680" height="62" rx="8"/>
<text x="36" y="190" font-size="14" font-weight="600" class="okT">Nấc 2 · DIP: phụ thuộc interface của Core</text>
<text x="36" y="213" font-size="11.5" class="mono">PayoutService(IPayoutRepository repo)</text>
<text x="470" y="192" font-size="12">hết: Core không biết gì về SQL</text>
<text x="470" y="212" font-size="12" class="muted">còn: vậy ai new cả cây object?</text>
<line class="ln" x1="560" y1="228" x2="560" y2="241" marker-end="url(#dInk)"/>
<rect class="box" x="20" y="244" width="680" height="62" rx="8"/>
<text x="36" y="268" font-size="14" font-weight="600">Nấc 3 · Composition root (Pure DI)</text>
<text x="36" y="291" font-size="11.5" class="mono">new PayoutService(new SqlPayoutRepository(db), clock)</text>
<text x="470" y="270" font-size="12">hết: chỉ một chỗ biết class cụ thể</text>
<text x="470" y="290" font-size="12" class="muted">còn: 200 class, lifetime, dispose</text>
<line class="ln" x1="560" y1="306" x2="560" y2="319" marker-end="url(#dInk)"/>
<rect class="boxAcc" x="20" y="322" width="680" height="62" rx="8"/>
<text x="36" y="346" font-size="14" font-weight="600" class="accT">Nấc 4 · DI container</text>
<text x="36" y="369" font-size="11.5" class="mono">AddScoped&lt;IPayoutRepository, SqlPayoutRepository&gt;()</text>
<text x="470" y="348" font-size="12">hết: công cụ tự new, giữ, dispose</text>
<text x="470" y="368" font-size="12" class="muted">IoC: từ giờ framework gọi code bạn</text>
</svg>
<p class="fig-caption">Đọc từ trên xuống: mỗi nấc sinh ra để chữa cái "còn đau" của nấc trước. Tên khái niệm chỉ là nhãn dán lên từng bước.</p>
</div>

Đọc lại hình là suy ra được từng khái niệm:

- **DI** (Nấc 1) chỉ trả lời _ai tạo dependency_: không phải class. Chưa nói gì tới interface.
- **<T>DIP</T>** (Nấc 2) trả lời _class biết tới cái gì_: chỉ biết interface do Core định nghĩa, mũi tên phụ thuộc giữa project bị lật ngược, xem [cách đọc mũi tên](#dip-arrow). Nấc 1 đã có DI mà chưa có DIP, nên hai thứ độc lập với nhau.
- **Composition root** (Nấc 3) trả lời _ghép object **ở đâu**_: một chỗ duy nhất viết `new` cho class cụ thể, gần điểm khởi động; ở PayoutHub là `Program.cs` của Api. "Root" ở đây là gốc của code: chỗ bắt đầu ghép cả cây (khác với _root provider_ ở [mục 3](#lifetime-cache)). Làm tay như vậy gọi là <T>Pure DI</T>.
- **DI container** (Nấc 4) trả lời _ghép **bằng gì**_: công cụ làm hộ Nấc 3. Ngoài thực tế hai nấc này gộp làm một: `Program.cs` có `builder.Services.Add…` chính là composition root dùng container. Tách ra để thấy hai trường hợp lệch nhau: **có nấc 3 mà không có nấc 4** là unit test tự viết `new PayoutService(fakeRepo, fakeClock)`; **có nấc 4 mà mất nấc 3** là `GetService` rải khắp code, tức service locator.

::: details Câu hỏi thường gặp
- What is the difference between DI, DIP and a DI container?
- DI, DIP, composition root khác nhau thế nào?
- What is a composition root?
- Có DI mà không có DIP được không?
:::

### IoC và service locator so với bốn nấc DI {#ioc-and-locator}

**IoC không phải một nấc riêng mà là hệ quả của DI, còn service locator là đi ngược nấc 1: có container nhưng class lại tự đi lấy dependency.**

- **IoC** không phải một bước riêng mà là hệ quả: khi container tạo object thì bạn cũng không tự gọi controller nữa, framework gọi. IoC là ý tưởng "framework gọi bạn"; DI là IoC áp vào việc tạo object.
- **Service locator** là đi ngược Nấc 1: class nhận `IServiceProvider` rồi tự `GetService`, tức là lại tự đi lấy dependency. Có container nhưng không còn là DI, xem [Service locator](#service-locator).

::: details Câu hỏi thường gặp
- How do IoC and service locator relate to dependency injection?
- IoC có phải là DI không?
- Is service locator still dependency injection?
- Inject IServiceProvider có phải DI không?
:::

### DIP: đọc mũi tên phụ thuộc thế nào {#dip-arrow}

**Mũi tên phụ thuộc `A ──► B` nghĩa là A biết B tồn tại trong source code, không phải chiều gọi hàm lúc chạy; DIP lật chiều mũi tên đó bằng cách đặt interface trong Core.**

Mũi tên `A ──► B` nghĩa là **A biết B tồn tại**: trong code A có `using` tới B, project A reference project B. Hệ quả: **B đổi thì A có thể phải sửa và build lại**. Mũi tên này **không phải chiều gọi hàm lúc chạy**.

<div class="fig">
<svg viewBox="0 0 720 300" role="img" aria-label="Không DIP: Core trỏ xuống Infrastructure. Có DIP: interface nằm trong Core, Infrastructure trỏ lên Core, nhưng lúc chạy Core vẫn gọi xuống"><g font-size="14" font-weight="600" text-anchor="middle"><text x="185" y="28">Không DIP</text><text x="535" y="28">Có DIP</text></g><rect class="box" x="40" y="50" width="290" height="70" rx="8"/><text x="56" y="74" font-size="13" font-weight="600">Core</text><text x="56" y="102" font-size="12" class="mono">PayoutService</text><rect class="boxBad" x="40" y="180" width="290" height="60" rx="8"/><text x="56" y="204" font-size="13" font-weight="600">Infrastructure</text><text x="56" y="228" font-size="12" class="mono">SqlPayoutRepository</text><line class="lnBad" x1="185" y1="120" x2="185" y2="176" marker-end="url(#dBad)"/><text x="196" y="144" font-size="11.5" class="mono badT">using Infrastructure;</text><text x="196" y="162" font-size="12" class="badT">Core biết class SQL</text><text x="185" y="270" font-size="12" text-anchor="middle" class="badT">SqlPayoutRepository đổi → PayoutService bị ảnh hưởng</text><rect class="boxOk" x="390" y="50" width="290" height="100" rx="8"/><text x="406" y="74" font-size="13" font-weight="600" class="okT">Core</text><text x="406" y="98" font-size="12" class="mono">PayoutService</text><rect class="boxOk dash" x="406" y="108" width="258" height="30" rx="6"/><text x="535" y="128" font-size="12" class="mono" text-anchor="middle">IPayoutRepository (Core đặt ra)</text><rect class="box" x="390" y="200" width="290" height="60" rx="8"/><text x="406" y="224" font-size="13" font-weight="600">Infrastructure</text><text x="406" y="248" font-size="11.5" class="mono">SqlPayoutRepository : IPayoutRepository</text><line class="lnOk" x1="620" y1="198" x2="620" y2="142" marker-end="url(#dOk)"/><text x="628" y="176" font-size="11.5" class="mono okT">using Core;</text><line class="lnAcc dash" x1="440" y1="140" x2="440" y2="196" marker-end="url(#dAcc)"/><text x="450" y="176" font-size="11.5" class="accT">lúc chạy vẫn gọi xuống</text><text x="535" y="286" font-size="12" text-anchor="middle" class="okT">Core không biết Infrastructure tồn tại</text></svg>
<p class="fig-caption">Chiều gọi hàm lúc chạy không đổi (nét đứt): PayoutService vẫn gọi SqlPayoutRepository. Chỉ chiều "ai biết ai" trong source code bị lật lên: đó là chữ Inversion.</p>
</div>

Điểm chính không phải "có interface" mà là **interface nằm ở đâu, do ai đặt ra**: nó nằm trong Core và mang hình dạng Core cần, nên Infrastructure phải chạy theo Core. Nếu đặt `IPayoutRepository` trong Infrastructure thì mũi tên vẫn trỏ xuống như bên trái, có interface mà vẫn không có DIP.

::: info Nếu hệ thống dính chặt SQL Server thì có cần interface không?
"Sau này đổi DB" là lý do **yếu nhất** cho DIP: gần như không ai đổi DB. Cái giá thật khi Core gọi thẳng SQL/EF là **test logic tiền phải có DB thật** và rule nghiệp vụ trộn với chi tiết SQL. Nhiều team cố ý không làm repository interface trên EF Core: coi `DbContext` là lớp trừu tượng và test bằng DB thật (SQLite, Testcontainers). Hợp lệ. Chỗ DIP thật sự đáng làm là ranh giới **chậm hoặc không ổn định**: gọi FakeBank qua HTTP, `TimeProvider`, message bus, email; không có bản giả thì không test được "bank trả 500".
:::

::: details Câu hỏi thường gặp
- What does the Dependency Inversion Principle actually invert?
- DIP đảo ngược cái gì, chiều gọi hàm hay chiều phụ thuộc?
- Where should the repository interface live, Core or Infrastructure?
- Hệ thống dính chặt SQL Server thì có cần interface không?
:::

### Composition root viết tay (Pure DI) trông thế nào {#pure-di}

**Composition root viết tay (Pure DI) là chỗ khởi động tự `new` cả cây object từ lá lên gốc, đủ cho vài class nhưng không đủ khi có hàng trăm class.**

```csharp
// Composition root viết tay: Main tự new cả cây, từ lá lên gốc
var db      = new PayoutDbContext(options);
var repo    = new SqlPayoutRepository(db);
var service = new PayoutService(repo, TimeProvider.System);
var job     = new GeneratePayoutsJob(service);
await job.RunAsync();
```

Với 5 class thì viết tay được. Với 200 class, lifetime khác nhau và phải dispose đúng lúc, thì cần container: đó là mục tiếp theo.

::: details Câu hỏi thường gặp
- What is Pure DI?
- DI không dùng container viết thế nào?
- Can you do dependency injection without a container?
- Composition root viết tay trông ra sao?
:::

## 3. DI container hoạt động thế nào {#how-container-works}

**Container có một root provider cho cả app giữ singleton và một scope con cho mỗi request giữ scoped, còn `IServiceCollection` chỉ là bảng công thức dùng chung.**

Bản đồ dưới đây cho thấy các thành phần liên quan nhau thế nào, theo một request `GET /payouts/42`. Các mục con bên dưới phóng to từng chặng.

<div class="fig">
<svg viewBox="0 0 720 440" role="img" aria-label="Bản đồ thành phần DI container: IServiceCollection, root provider, scope của request, controller"><line class="ln dash" x1="262" y1="10" x2="262" y2="430"/><text x="135" y="28" font-size="13" font-weight="600" text-anchor="middle" class="muted">Lúc khởi động · Program.cs</text><text x="492" y="28" font-size="13" font-weight="600" text-anchor="middle" class="muted">Mỗi request · ví dụ request 42</text><rect class="box" x="26" y="50" width="226" height="104" rx="8"/><text x="48" y="74" font-size="13" font-weight="600" class="mono">IServiceCollection</text><text x="48" y="94" font-size="11.5" class="muted">list ServiceDescriptor (công thức)</text><text x="40" y="116" font-size="11" class="mono">IPayoutRepo → SqlRepo · Scoped</text><text x="40" y="136" font-size="11" class="mono">TimeProvider → System · Singleton</text><circle class="boxAcc" cx="30" cy="50" r="12"/><text x="30" y="55" font-size="14" font-weight="700" text-anchor="middle" class="accT">1</text><line class="ln" x1="135" y1="154" x2="135" y2="204" marker-end="url(#dInk)"/><text x="145" y="184" font-size="12" class="mono">Build()</text><rect class="boxOk" x="26" y="208" width="226" height="206" rx="8"/><text x="48" y="232" font-size="13" font-weight="600" class="okT">Root provider</text><text x="48" y="250" font-size="11" class="muted">IServiceProvider gốc · cả đời app</text><rect class="boxOk dash" x="44" y="262" width="182" height="40" rx="6"/><text x="135" y="287" font-size="12" text-anchor="middle">bảng công thức (đã khoá)</text><rect class="boxOk dash" x="44" y="316" width="182" height="54" rx="6"/><text x="135" y="338" font-size="12" text-anchor="middle">kho singleton</text><text x="135" y="358" font-size="11" text-anchor="middle" class="mono">TimeProvider, ILogger</text><text x="135" y="398" font-size="11" text-anchor="middle" class="muted">dispose singleton khi app tắt</text><circle class="boxAcc" cx="30" cy="208" r="12"/><text x="30" y="213" font-size="14" font-weight="700" text-anchor="middle" class="accT">2</text><rect class="box" x="400" y="44" width="290" height="40" rx="8"/><text x="545" y="69" font-size="12.5" text-anchor="middle">ASP.NET Core nhận request 42</text><path class="lnAcc" d="M252 236 C 320 236, 330 150, 396 150" fill="none" marker-end="url(#dAcc)"/><text x="272" y="196" font-size="11.5" class="mono accT">CreateScope()</text><circle class="boxAcc" cx="282" cy="226" r="12"/><text x="282" y="231" font-size="14" font-weight="700" text-anchor="middle" class="accT">3</text><line class="ln" x1="545" y1="84" x2="545" y2="118" marker-end="url(#dInk)"/><text x="580" y="106" font-size="11.5">xin PayoutsController</text><circle class="boxAcc" cx="562" cy="101" r="12"/><text x="562" y="106" font-size="14" font-weight="700" text-anchor="middle" class="accT">4</text><rect class="boxAcc" x="400" y="122" width="290" height="150" rx="8"/><text x="416" y="146" font-size="13" font-weight="600" class="accT">Scope của request 42</text><text x="416" y="164" font-size="11" class="mono">= HttpContext.RequestServices</text><rect class="boxAcc dash" x="414" y="176" width="262" height="40" rx="6"/><text x="545" y="194" font-size="12" text-anchor="middle">kho scoped</text><text x="545" y="209" font-size="11" text-anchor="middle" class="mono">DbContext#42, PayoutService#42</text><rect class="boxAcc dash" x="414" y="224" width="262" height="34" rx="6"/><text x="545" y="246" font-size="12" text-anchor="middle">danh sách object cần Dispose</text><line class="lnAcc dash" x1="398" y1="286" x2="230" y2="286" marker-end="url(#dAcc)"/><text x="270" y="279" font-size="11" class="accT">tra công thức</text><line class="lnAcc dash" x1="398" y1="340" x2="230" y2="340" marker-end="url(#dAcc)"/><text x="270" y="333" font-size="11" class="accT">hỏi singleton</text><path class="lnAcc dash" d="M440 272 L440 340 L398 340" fill="none"/><path class="lnAcc dash" d="M420 272 L420 286 L398 286" fill="none"/><line class="ln" x1="600" y1="272" x2="600" y2="306" marker-end="url(#dInk)"/><text x="612" y="294" font-size="11.5">tạo cây đệ quy</text><circle class="boxAcc" cx="584" cy="289" r="12"/><text x="584" y="294" font-size="14" font-weight="700" text-anchor="middle" class="accT">5</text><rect class="boxOk" x="460" y="310" width="230" height="46" rx="8"/><text x="575" y="331" font-size="12" text-anchor="middle" class="mono">PayoutsController + cả cây</text><text x="575" y="348" font-size="11" text-anchor="middle" class="muted">action chạy</text><circle class="boxAcc" cx="460" cy="310" r="12"/><text x="460" y="315" font-size="14" font-weight="700" text-anchor="middle" class="accT">6</text><rect class="box dash" x="460" y="372" width="230" height="42" rx="8"/><text x="575" y="398" font-size="12" text-anchor="middle">hết request: <tspan class="mono">scope.Dispose()</tspan></text><circle class="boxAcc" cx="460" cy="372" r="12"/><text x="460" y="377" font-size="14" font-weight="700" text-anchor="middle" class="accT">7</text></svg>
<p class="fig-caption">Trái: dựng một lần lúc khởi động. Phải: lặp lại cho mỗi request. Scope không có bảng công thức riêng, nó dùng chung bảng của root; singleton cũng luôn lấy ở root.</p>
</div>

1. **Program.cs** ghi công thức (`ServiceDescriptor`: hỏi type nào, trả class nào, sống bao lâu) vào `IServiceCollection`. Chưa object nào được tạo.
2. **`Build()`** biến list đó thành **root provider**: khoá bảng công thức lại, và mở một kho để giữ singleton.
3. **Request 42 vào**: ASP.NET Core nhờ root tạo một **scope** con, gắn vào `HttpContext.RequestServices`. Scope có kho scoped riêng và danh sách cần dispose riêng, nhưng **dùng chung bảng công thức** của root.
4. **Framework xin `PayoutsController`** từ scope. Trong code bạn không có dòng nào làm việc này: đó là IoC.
5. **Scope tạo cả cây đệ quy**: tra công thức; gặp scoped thì giữ trong kho của mình, gặp singleton thì hỏi root, gặp transient thì tạo mới và không giữ.
6. **Action chạy** với cây object đó.
7. **Hết request**: scope dispose những gì nó tạo, ngược thứ tự tạo. Request 43 lặp lại từ chặng 3 với một scope mới.

Gói lại thành một câu: **`IServiceCollection` là bảng công thức, provider là thứ làm ra và giữ object; có một provider gốc cho cả app (giữ singleton) và một provider con cho mỗi request (giữ scoped)**. Mọi lần "xin một object" đều là xin một trong hai provider đó.

::: details Câu hỏi thường gặp
- How does a DI container work internally?
- DI container hoạt động bên trong thế nào?
- What is the root provider and what is a scope?
- IServiceCollection và IServiceProvider khác nhau gì?
- Một request đi qua container thế nào?
:::

### Đăng ký service: `IServiceCollection` là một list công thức {#register}

**Đăng ký service chỉ là thêm công thức vào một list, nên đăng ký trùng không ghi đè: inject `T` nhận bản cuối, inject `IEnumerable<T>` nhận tất cả.**

**ServiceDescriptor**: một dòng đăng ký, gồm 3 thứ: _hỏi type nào_ (`IPayoutRepository`), _trả gì_ (class, factory hoặc instance có sẵn), _sống bao lâu_ (lifetime). **`IServiceCollection`** chỉ là một list các dòng này.

<div class="fig">
<svg viewBox="0 0 720 230" role="img" aria-label="IServiceCollection là một list ServiceDescriptor; đăng ký trùng thì inject T lấy bản cuối, IEnumerable lấy tất cả"><g font-size="12"><rect class="box" x="20" y="16" width="420" height="30" rx="4"/><text x="30" y="36" font-weight="600">Service type</text><text x="190" y="36" font-weight="600">Implementation</text><text x="350" y="36" font-weight="600">Lifetime</text><g class="mono"><text x="30" y="68">IClock</text><text x="190" y="68">SystemClock</text><text x="350" y="68">Singleton</text><text x="30" y="100">IPayoutRepository</text><text x="190" y="100">SqlPayoutRepository</text><text x="350" y="100">Scoped</text><text x="30" y="132">IPayoutMethod</text><text x="190" y="132">BankTransferPayout</text><text x="350" y="132">Scoped</text><text x="30" y="164">IPayoutMethod</text><text x="190" y="164">PayPalPayout</text><text x="350" y="164">Scoped</text><text x="30" y="196">ILogger&lt;&gt;</text><text x="190" y="196">Logger&lt;&gt;</text><text x="350" y="196">Singleton</text></g></g><rect class="boxAcc dash" x="20" y="114" width="420" height="64" rx="4"/><rect class="boxOk dash" x="20" y="180" width="420" height="26" rx="4"/><g font-size="12"><text x="456" y="128" class="accT">inject IPayoutMethod</text><text x="456" y="144" class="accT">→ PayPalPayout (bản cuối)</text><text x="456" y="164" class="accT">inject IEnumerable&lt;IPayoutMethod&gt;</text><text x="456" y="180" class="accT">→ cả hai</text><text x="456" y="198" class="okT">open generic: hỏi ILogger&lt;X&gt;</text><text x="456" y="214" class="okT">→ container đóng thành Logger&lt;X&gt;</text></g></svg>
<p class="fig-caption">Mỗi dòng là một ServiceDescriptor. Đây là danh sách công thức, chưa có object nào được tạo.</p>
</div>

- **Là list, không phải dictionary**: đăng ký trùng không ghi đè. Inject `T` nhận **bản cuối**, inject `IEnumerable<T>` nhận **tất cả**. `TryAdd…` chỉ thêm nếu chưa ai đăng ký type đó (thư viện dùng để app vẫn ghi đè được).
- **Open generic**: một dòng `typeof(ILogger<>) → typeof(Logger<>)` phục vụ mọi `ILogger<X>`; container đóng generic lúc resolve.
- **Build** (`builder.Build()`) chụp lại list thành **`IServiceProvider`**, sau đó list bị khoá: thêm đăng ký sau `Build()` thì ASP.NET Core ném lỗi. Ở Development, `ValidateOnBuild` + `ValidateScopes` kiểm tra luôn: thiếu đăng ký, [captive dependency](#captive-rule).

::: details Câu hỏi thường gặp
- What happens when you register the same interface twice?
- Đăng ký trùng interface thì inject nhận bản nào?
- What is a ServiceDescriptor?
- TryAdd khác Add thế nào?
- Thêm đăng ký sau Build() thì sao?
:::

### Resolve dependency là đệ quy {#resolve}

**Resolve là đệ quy: muốn tạo một class thì phải resolve từng tham số constructor của nó trước, nên object được tạo từ lá ngược lên gốc.**

Muốn tạo `PayoutsController` thì đọc constructor, thấy cần `IPayoutService`, đi resolve cái đó, cứ thế xuống tới lá. **Tạo object từ lá ngược lên gốc.** Container dùng <T>reflection</T> để đọc constructor ở lần resolve đầu, các lần sau dùng công thức đã biên dịch và cache (call site), gần bằng tự `new`.

<div class="fig">
<svg viewBox="0 0 720 350" role="img" aria-label="Cây resolve PayoutsController, số là thứ tự tạo object"><g font-size="13" class="mono" text-anchor="middle"><rect class="box" x="250" y="16" width="220" height="48" rx="8"/><text x="360" y="37">PayoutsController</text><text x="360" y="55" font-size="11" class="muted">mỗi request</text><rect class="boxAcc" x="90" y="106" width="230" height="48" rx="8"/><text x="205" y="127">PayoutService</text><text x="205" y="145" font-size="11" class="accT">scoped · giữ trong scope</text><rect class="boxOk" x="400" y="106" width="230" height="48" rx="8"/><text x="515" y="127">ILogger&lt;PayoutsController&gt;</text><text x="515" y="145" font-size="11" class="okT">singleton · giữ ở root</text><rect class="boxAcc" x="20" y="196" width="220" height="48" rx="8"/><text x="130" y="217">SqlPayoutRepository</text><text x="130" y="235" font-size="11" class="accT">scoped</text><rect class="boxOk" x="260" y="196" width="170" height="48" rx="8"/><text x="345" y="217">TimeProvider</text><text x="345" y="235" font-size="11" class="okT">singleton</text><rect class="boxAcc" x="20" y="286" width="220" height="48" rx="8"/><text x="130" y="307">PayoutDbContext</text><text x="130" y="325" font-size="11" class="accT">scoped</text></g><g class="ln"><line x1="320" y1="64" x2="230" y2="102" marker-end="url(#dInk)"/><line x1="400" y1="64" x2="490" y2="102" marker-end="url(#dInk)"/><line x1="170" y1="154" x2="140" y2="192" marker-end="url(#dInk)"/><line x1="240" y1="154" x2="320" y2="192" marker-end="url(#dInk)"/><line x1="130" y1="244" x2="130" y2="282" marker-end="url(#dInk)"/></g><g font-size="12" font-weight="600" text-anchor="middle"><circle class="boxAcc" cx="252" cy="310" r="11"/><text x="252" y="314">1</text><circle class="boxAcc" cx="252" cy="220" r="11"/><text x="252" y="224">2</text><circle class="boxAcc" cx="442" cy="220" r="11"/><text x="442" y="224">3</text><circle class="boxAcc" cx="332" cy="130" r="11"/><text x="332" y="134">4</text><circle class="boxAcc" cx="642" cy="130" r="11"/><text x="642" y="134">5</text><circle class="boxAcc" cx="482" cy="40" r="11"/><text x="482" y="44">6</text></g><g font-size="12"><text x="470" y="270">Đi xuống: đọc constructor,</text><text x="470" y="286">hỏi tiếp từng tham số.</text><text x="470" y="310">Đi lên: đủ tham số thì new.</text><text x="470" y="326" class="muted">Số tròn = thứ tự object được tạo.</text></g></svg>
<p class="fig-caption">Nếu PayoutService đã có trong scope (request này đã tạo rồi) thì container trả lại luôn, không đi xuống nhánh đó nữa.</p>
</div>

Ba luật của bước này:

- **Nhiều constructor**: chọn cái có **nhiều tham số nhất mà resolve được hết**; hai cái ngang nhau thì ném lỗi vì mơ hồ. Nên mỗi service chỉ một constructor public.
- **Vòng tròn** (A cần B, B cần A): ném `InvalidOperationException` "A circular dependency was detected". Sửa bằng cách tách phần dùng chung ra class thứ ba; `Lazy<T>` hay inject `IServiceProvider` chỉ là giấu vấn đề.
- **Chỉ constructor injection**: container của Microsoft chỉ tự làm constructor injection, xem [Ba cách đưa dependency vào](#injection-types).

::: details Câu hỏi thường gặp
- How does the container resolve a dependency tree?
- Container chọn constructor nào khi có nhiều constructor?
- What happens with a circular dependency in DI?
- Object nào được tạo đầu tiên khi resolve?
- Container dùng reflection có chậm không?
:::

### Lifetime quyết định object được dùng lại ở đâu {#lifetime-cache}

**Lifetime trả lời: container tạo bao nhiêu object, và giữ lại để dùng lại trong phạm vi nào.**

```
Singleton : [ 1 object ]──────────── dùng chung cho cả app ────────────
Scoped    : [obj A] request 1   [obj B] request 2   [obj C] request 3
Transient : mỗi lần xin là 1 object mới, kể cả trong cùng 1 request
```

**Root provider**: provider gốc do `Build()` tạo ra, mọi scope là con của nó; sống cả đời app, giữ **singleton**. (Không liên quan tới _composition root_: đó là chỗ trong code, còn đây là một object lúc chạy.) **Scope**: provider con, trong web là một scope cho mỗi request (`HttpContext.RequestServices`), giữ **scoped**. **Transient** không được giữ.

<div class="fig">
<svg viewBox="0 0 720 300" role="img" aria-label="Root provider giữ singleton, mỗi request có scope riêng giữ scoped"><rect class="boxOk" x="20" y="16" width="680" height="84" rx="10"/><text x="38" y="42" font-size="14" font-weight="600" class="okT">Root provider · sống cả đời app</text><g font-size="12" class="mono" text-anchor="middle"><rect class="box" x="38" y="56" width="150" height="30" rx="6"/><text x="113" y="76">IMemoryCache</text><rect class="box" x="200" y="56" width="150" height="30" rx="6"/><text x="275" y="76">TimeProvider</text><rect class="box" x="362" y="56" width="150" height="30" rx="6"/><text x="437" y="76">ILogger&lt;T&gt;</text></g><text x="528" y="76" font-size="12" class="muted">singleton: dùng chung</text><g><rect class="boxAcc" x="20" y="140" width="320" height="140" rx="10"/><text x="36" y="164" font-size="13" font-weight="600" class="accT">Scope của request A</text><rect class="boxAcc" x="380" y="140" width="320" height="140" rx="10"/><text x="396" y="164" font-size="13" font-weight="600" class="accT">Scope của request B</text></g><g font-size="12" class="mono" text-anchor="middle"><rect class="box" x="36" y="176" width="140" height="28" rx="6"/><text x="106" y="195">DbContext #A</text><rect class="box" x="186" y="176" width="140" height="28" rx="6"/><text x="256" y="195">PayoutService #A</text><rect class="box" x="396" y="176" width="140" height="28" rx="6"/><text x="466" y="195">DbContext #B</text><rect class="box" x="546" y="176" width="140" height="28" rx="6"/><text x="616" y="195">PayoutService #B</text><rect class="box dash" x="36" y="214" width="290" height="28" rx="6"/><text x="181" y="233">transient: mới mỗi lần hỏi</text><rect class="box dash" x="396" y="214" width="290" height="28" rx="6"/><text x="541" y="233">transient: mới mỗi lần hỏi</text></g><g font-size="12"><text x="36" y="266" class="muted">hết request: Dispose ngược thứ tự tạo</text><text x="396" y="266" class="muted">hết request: Dispose ngược thứ tự tạo</text></g><line class="lnAcc dash" x1="180" y1="138" x2="180" y2="104" marker-end="url(#dAcc)"/><line class="lnAcc dash" x1="540" y1="138" x2="540" y2="104" marker-end="url(#dAcc)"/><text x="190" y="126" font-size="12" class="accT">hỏi singleton → lấy ở root</text><text x="550" y="126" font-size="12" class="accT">hỏi singleton → lấy ở root</text></svg>
<p class="fig-caption">Hai request không bao giờ thấy DbContext của nhau. Singleton giữ một scoped service là kéo nó ra khỏi hộp của nó: đó là captive dependency.</p>
</div>

Mỗi lifetime hợp với một kiểu object:

- **Transient**: hợp với validator, mapper: nhỏ, không state, rẻ để tạo. Lưu ý: cùng một request có thể có nhiều instance khác nhau.
- **Scoped**: hợp với `DbContext`, <T>unit of work</T>, user hiện tại. Lưu ý: mọi service trong request dùng chung một `DbContext`, nên `SaveChanges` một lần là ghi hết trong một transaction. Để transient thì mỗi repository một context, mất <T>atomic</T>.
- **Singleton**: hợp với cache, config đã nạp, `IHttpClientFactory`, `ILogger<T>`. Lưu ý: có state thì phải <T>thread-safe</T>; không được giữ service scoped.

**Chọn lifetime theo câu hỏi "object có giữ dữ liệu riêng của request không?"**, không theo "nó chạy lúc nào". `GlobalExceptionHandler` chỉ chạy trong request nhưng nhận `httpContext` qua tham số, không lưu lại, nên singleton vẫn an toàn (`AddExceptionHandler<T>()` đăng ký nó là singleton). `DbContext` giữ change tracker và connection của request nên phải scoped.

::: details Câu hỏi thường gặp
- What are Transient, Scoped and Singleton lifetimes?
- Transient, Scoped, Singleton khác nhau thế nào?
- How do I choose a service lifetime?
- Vì sao DbContext phải là scoped?
- Root provider là gì?
:::

### Captive dependency: sống lâu không được giữ sống ngắn {#captive-rule}

**Object được tạo ra sống theo chỗ giữ nó, nên service sống lâu không được giữ service sống ngắn.** Singleton giữ một scoped service thì service đó bị kéo ra khỏi scope và sống suốt đời app: một `DbContext` dùng chung cho mọi request, sai dữ liệu và không thread-safe. Đó là <T>captive dependency</T>.

Inject lifetime nào vào lifetime nào được:

- **Transient inject vào**: transient OK, scoped OK. Vào singleton thì chạy được nhưng bị kéo dài thành singleton; chỉ ổn nếu không state và thread-safe.
- **Scoped inject vào**: transient OK, scoped OK. Vào singleton là **sai**, bị chặn khi bật `ValidateScopes`.
- **Singleton inject vào**: transient, scoped, singleton đều OK.

Singleton (hoặc `BackgroundService`) cần scoped thì **tự tạo scope**, không resolve từ root:

```csharp
public class DailyReportJob(IServiceScopeFactory scopes) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        using var scope = scopes.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        // ... dùng db; scope dispose thì db dispose theo
    }
}
```

Config cũng vậy: singleton cần giá trị mới nhất thì dùng `IOptionsMonitor` (singleton), không dùng `IOptionsSnapshot` (scoped), xem [Options pattern](/aspnet-core/options-pattern#three-interfaces).

::: details Câu hỏi thường gặp
- What is a captive dependency?
- Singleton inject scoped service thì sao?
- How do I use DbContext inside a singleton or BackgroundService?
- Lifetime nào được inject vào lifetime nào?
:::

### Container dispose service: ai tạo thì người đó dispose {#dispose}

**Container chỉ dispose object nó tự tạo, ngược thứ tự tạo, khi scope chứa chúng kết thúc (singleton thì khi app tắt).**

```
tạo:      1 DbContext   2 Repository   3 PayoutService   4 Controller
dispose:  4 → 3 → 2 → 1        (ngược thứ tự tạo, lúc scope kết thúc)
```

- Container chỉ dispose object **nó tự tạo**: scoped và transient khi scope của chúng kết thúc, singleton khi app tắt.
- Object bạn tự `new` rồi đăng ký bằng instance (`AddSingleton(myObj)`) thì container **không** dispose.
- Transient `IDisposable` resolve từ **root** bị root giữ tham chiếu tới lúc app tắt: mỗi lần resolve lại giữ thêm một object, thành <T>memory leak</T>. Luôn resolve trong scope.

::: details Câu hỏi thường gặp
- How does the DI container dispose services?
- Container dispose object theo thứ tự nào?
- Does the container dispose instances I registered myself?
- Resolve transient IDisposable từ root có sao không?
:::

## 4. Tự viết một mini DI container {#mini-container}

**Một mini container khoảng 80 dòng là đủ đi qua các chặng: đăng ký vào list, build root, tạo scope, resolve đệ quy, cache theo lifetime và dispose ngược thứ tự.**

Khoảng 80 dòng là đủ các chặng trên [bản đồ](#how-container-works). Đọc theo số chặng trong comment.

::: code-group

```csharp [MiniContainer.cs]
namespace MiniDi;

public enum Lifetime { Transient, Scoped, Singleton }

// Một dòng đăng ký: ServiceDescriptor thu nhỏ
public sealed record Registration(Type ServiceType, Type ImplType, Lifetime Lifetime);

// Chặng 1: IServiceCollection thu nhỏ, chỉ là một list
public sealed class MiniServices
{
    private readonly List<Registration> _list = [];

    public MiniServices Add<TService, TImpl>(Lifetime lifetime) where TImpl : TService
    {
        _list.Add(new Registration(typeof(TService), typeof(TImpl), lifetime));
        return this;
    }

    // Chặng 2: chụp lại list, tạo root provider
    public MiniProvider Build() => new([.. _list], root: null);
}

// IServiceProvider thu nhỏ: root và scope dùng chung một class
public sealed class MiniProvider : IDisposable
{
    private readonly List<Registration> _registrations;
    private readonly MiniProvider _root;
    private readonly Dictionary<Type, object> _cache = [];   // root: singleton, scope: scoped
    private readonly List<IDisposable> _disposables = [];
    private readonly HashSet<Type> _resolving = [];          // phát hiện vòng tròn

    internal MiniProvider(List<Registration> registrations, MiniProvider? root)
    {
        _registrations = registrations;
        _root = root ?? this;
    }

    public MiniProvider CreateScope() => new(_registrations, _root);

    public T Get<T>() => (T)Get(typeof(T));

    // Chặng 4–5: resolve
    public object Get(Type serviceType)
    {
        var reg = _registrations.LastOrDefault(r => r.ServiceType == serviceType)   // trùng: lấy bản cuối
            ?? throw new InvalidOperationException($"Chưa đăng ký {serviceType.Name}");

        return reg.Lifetime switch
        {
            Lifetime.Singleton => _root.GetOrCreate(reg),             // luôn cache ở root
            Lifetime.Scoped when this == _root =>                     // giống ValidateScopes
                throw new InvalidOperationException($"Resolve scoped {serviceType.Name} từ root"),
            Lifetime.Scoped => GetOrCreate(reg),                      // cache ở scope này
            _ => Create(reg),                                         // transient: không cache
        };
    }

    private object GetOrCreate(Registration reg)
    {
        if (!_cache.TryGetValue(reg.ServiceType, out var obj))
        {
            obj = Create(reg);
            _cache[reg.ServiceType] = obj;
        }
        return obj;
    }

    private object Create(Registration reg)
    {
        if (!_resolving.Add(reg.ImplType))
            throw new InvalidOperationException($"Vòng tròn tại {reg.ImplType.Name}");
        try
        {
            var ctor = reg.ImplType.GetConstructors()
                .OrderByDescending(c => c.GetParameters().Length)
                .First();
            // ĐỆ QUY: resolve từng tham số trước, rồi mới new
            var args = ctor.GetParameters().Select(p => Get(p.ParameterType)).ToArray();
            var obj = ctor.Invoke(args);
            if (obj is IDisposable d) _disposables.Add(d);            // ai tạo thì người đó dispose
            return obj;
        }
        finally
        {
            _resolving.Remove(reg.ImplType);
        }
    }

    // Chặng 7: dispose ngược thứ tự tạo
    public void Dispose()
    {
        for (var i = _disposables.Count - 1; i >= 0; i--)
            _disposables[i].Dispose();
    }
}
```

```csharp [Program.cs]
using MiniDi;

var services = new MiniServices()
    .Add<IClock, SystemClock>(Lifetime.Singleton)
    .Add<AppDb, AppDb>(Lifetime.Scoped)
    .Add<IPayoutRepository, SqlPayoutRepository>(Lifetime.Scoped)
    .Add<PayoutService, PayoutService>(Lifetime.Scoped);

using var root = services.Build();

using (var scopeA = root.CreateScope())          // request A
{
    var s1 = scopeA.Get<PayoutService>();
    var s2 = scopeA.Get<PayoutService>();
    Console.WriteLine(ReferenceEquals(s1, s2));  // True: scoped, cùng scope
}                                                // in "AppDb disposed"

using var scopeB = root.CreateScope();           // request B
Console.WriteLine(ReferenceEquals(
    scopeB.Get<IClock>(), root.Get<IClock>()));  // True: singleton dùng chung

// root.Get<AppDb>();  → lỗi "Resolve scoped AppDb từ root"

public interface IClock { DateTime UtcNow { get; } }
public class SystemClock : IClock { public DateTime UtcNow => DateTime.UtcNow; }
public class AppDb : IDisposable { public void Dispose() => Console.WriteLine("AppDb disposed"); }
public interface IPayoutRepository { }
public class SqlPayoutRepository(AppDb db) : IPayoutRepository { }
public class PayoutService(IPayoutRepository repo, IClock clock) { }
```

:::

Bản thật khác bản mini ở năm chỗ: descriptor có thêm factory, instance và keyed service; có `IEnumerable<T>` và open generic; dùng call site đã biên dịch thay cho reflection mỗi lần; thread-safe; và `ValidateOnBuild` kiểm tra cả cây lúc start.

| Mini | `Microsoft.Extensions.DependencyInjection` |
|---|---|
| `Registration` chỉ có type | `ServiceDescriptor` còn có factory (`sp => …`) và instance có sẵn, keyed service |
| `LastOrDefault` | Cũng lấy bản cuối cho `T`, thêm `IEnumerable<T>` và open generic |
| Reflection mỗi lần tạo | Reflection lần đầu, sau đó dùng call site đã biên dịch |
| Không lock | Thread-safe: hai request cùng tạo một singleton vẫn chỉ ra một object |
| Kiểm tra lúc resolve | `ValidateOnBuild` kiểm tra cả cây ngay lúc start |

::: details Câu hỏi thường gặp
- How would you write a simple DI container yourself?
- Tự viết một DI container nhỏ thế nào?
- What does the real Microsoft container add over a mini one?
- Mini container cache singleton ở đâu, scoped ở đâu?
:::

## 5. Ba cách đưa dependency vào: constructor, method, property {#injection-types}

**Ba cách khác nhau ở một điểm: lúc object vừa được tạo xong, nó đã có đủ dependency chưa.**

::: code-group

```csharp [Constructor (mặc định)]
public class PayoutService(IPayoutRepository repo)   // thiếu repo thì không new được
{
    public Task<decimal> TotalPendingAsync(int merchantId) => repo.SumPendingAsync(merchantId);
}
```

```csharp [Method]
// Middleware convention là singleton; DbContext là scoped nên đi vào tham số của lần gọi
public class AuditMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext ctx, PayoutDbContext db)   // db chỉ sống trong lần gọi này
    {
        await next(ctx);
        db.AuditLogs.Add(new AuditLog(ctx.Request.Path));
        await db.SaveChangesAsync();
    }
}
```

```csharp [Property (Autofac)]
public class PayoutService
{
    public IPayoutRepository Repo { get; set; } = null!;   // null cho tới khi container gán

    public Task<decimal> TotalPendingAsync(int merchantId) => Repo.SumPendingAsync(merchantId);
}
```

:::

```
Constructor:  new PayoutService(repo) ──────────────────── đủ đồ ngay, suốt đời
Method:       new() ── InvokeAsync(ctx, db) ── db chỉ có trong lần gọi đó
Property:     new() ── [ Repo == null ] ── container gán Repo ── dùng được
                         └ khoảng hở: ai gọi method lúc này → NullReferenceException
```

Container của Microsoft chỉ tự làm **constructor injection**; method injection chỉ có ở chỗ framework gọi (`InvokeAsync`, `[FromServices]` trong action, tham số lambda Minimal API).

::: details Câu hỏi thường gặp
- What types of dependency injection are there?
- Có mấy cách inject dependency?
- Constructor, method and property injection: what is the difference?
- Method injection dùng ở đâu trong ASP.NET Core?
:::

### Vì sao Microsoft không làm property injection {#why-no-property-injection}

**Microsoft không làm property injection vì nó để object có lúc thiếu dependency, giấu dependency khỏi constructor, và container mặc định cố tình tối giản.**

Cả ba lý do đều suy ra từ cái khoảng hở ở hình trên:

1. **Object có lúc thiếu đồ**: unit test `new PayoutService()` mà quên gán `Repo` thì compile vẫn qua, chạy mới nổ `NullReferenceException`. Thiếu tham số constructor thì compile báo lỗi ngay.
2. **Dependency bị giấu**: đọc constructor không biết class cần gì; property public thì ai cũng gán lại được.
3. **Container mặc định cố tình tối giản**: nó là mẫu số chung để Autofac, Lamar... cắm vào thay thế (`builder.Host.UseServiceProviderFactory(...)`). Cần thêm tính năng thì cắm container khác.

::: details Câu hỏi thường gặp
- Why does the built-in .NET container not support property injection?
- Sao container của Microsoft không có property injection?
- What are the downsides of property injection?
- Property injection gây lỗi gì khi test?
:::

## 6. Autofac: thay container có sẵn bằng container khác {#autofac}

**Framework chỉ nói chuyện với `IServiceProvider`, nên có thể thay container có sẵn bằng Autofac; chỉ cần khi container có sẵn thiếu thứ mình cần.**

Nguyên lý: ở [bản đồ](#how-container-works), framework chỉ nói chuyện với `IServiceProvider` (chặng 3–5). Ai đứng sau interface đó cũng được, nên có thể rút container có sẵn ra và cắm Autofac vào:

```csharp
builder.Host.UseServiceProviderFactory(new AutofacServiceProviderFactory());
```

Vậy câu hỏi "có cần Autofac không" chỉ là: **container có sẵn có thiếu thứ mình cần không?**

- **.NET Framework (MVC 5, Web API 2, Web Forms)**: không có container có sẵn. MVC 5 tự `new` controller bằng constructor rỗng, nên controller có tham số sẽ lỗi "No parameterless constructor defined". Framework chỉ chừa một chỗ cắm (`DependencyResolver` cho MVC 5, `HttpRuntime.WebObjectActivator` cho Web Forms 4.7.2+), và chỗ đó trống. Muốn DI thì phải cắm một container: đây là lý do Autofac, Unity, Ninject có mặt trong hầu hết code cũ.
- **.NET 8**: container có sẵn đủ cho đa số app. Autofac chỉ đáng thêm khi cần thứ nó không có: đăng ký hàng loạt theo quy ước, decorator, interceptor, property injection.

Property injection của Autofac **không tự động**. Nó chỉ chạy khi bạn bật `PropertiesAutowired()`, hoặc khi property có `required` (Autofac 7+; thiếu đăng ký thì báo lỗi như tham số constructor, không để null). Dùng cho object mà container không được gọi constructor (page Web Forms do ASP.NET tự `new`) hoặc dependency tuỳ chọn; không dùng để giấu constructor quá dài.

::: details Câu hỏi thường gặp
- Do I still need Autofac in ASP.NET Core?
- Khi nào cần thay container mặc định bằng Autofac?
- How do you plug Autofac into ASP.NET Core?
- Vì sao code .NET Framework cũ hay dùng Autofac, Unity, Ninject?
- Property injection của Autofac có tự động không?
:::

## 7. Ai gọi container: IoC trong ASP.NET Core {#who-calls}

**Trong code của bạn không có chỗ nào gọi `GetService`: framework tự tạo scope và dựng controller, đó là IoC.** Khi request vào, framework tạo scope (`HttpContext.RequestServices`), tìm controller, dựng controller kèm toàn bộ dependency, gọi action, rồi dispose scope. Đó là <T>IoC</T>: bạn chỉ khai báo "tôi cần gì" ở constructor.

Controller mặc định **không** nằm trong container: controller activator dùng `ActivatorUtilities` gọi constructor và lấy từng tham số từ `RequestServices`. Vì vậy controller không cần `AddScoped` mà vẫn được inject. Muốn controller thật sự nằm trong container (vd để decorate) thì gọi `AddControllersAsServices()`.

<Compare :labels="['DI: được đưa vào', 'Service locator: tự đi xin']" caption="Cùng dùng container, khác nhau ở chỗ ai chủ động. Service locator đảo ngược lại IoC.">
<template #a>
<svg viewBox="0 0 720 240" role="img" aria-label="Container đưa dependency vào constructor"><g font-size="13" class="mono" text-anchor="middle"><rect class="boxOk" x="40" y="30" width="200" height="44" rx="8"/><text x="140" y="57">Container (scope)</text><rect class="box" x="40" y="150" width="200" height="44" rx="8"/><text x="140" y="177">PayoutsController</text></g><line class="lnOk" x1="140" y1="74" x2="140" y2="146" marker-end="url(#dOk)"/><text x="152" y="116" font-size="12" class="okT">đưa vào lúc tạo</text><g font-size="12"><text x="280" y="52" class="mono">PayoutsController(IPayoutService svc)</text><text x="280" y="90" class="okT">✓ nhìn constructor là biết class cần gì</text><text x="280" y="112" class="okT">✓ thiếu đăng ký → lỗi ngay lúc start (ValidateOnBuild)</text><text x="280" y="134" class="okT">✓ test: new PayoutsController(fake)</text></g></svg>
</template>
<template #b>
<svg viewBox="0 0 720 240" role="img" aria-label="Controller tự xin dependency từ container"><g font-size="13" class="mono" text-anchor="middle"><rect class="boxOk" x="40" y="30" width="200" height="44" rx="8"/><text x="140" y="57">Container (scope)</text><rect class="boxBad" x="40" y="150" width="200" height="44" rx="8"/><text x="140" y="177">PayoutsController</text></g><line class="lnBad" x1="140" y1="146" x2="140" y2="78" marker-end="url(#dBad)"/><text x="152" y="116" font-size="12" class="badT">tự xin khi chạy tới</text><g font-size="12"><text x="280" y="52" class="mono">PayoutsController(IServiceProvider sp)</text><text x="280" y="70" class="mono muted">sp.GetRequiredService&lt;IPayoutService&gt;()</text><text x="280" y="100" class="badT">✗ dependency thật bị giấu trong thân method</text><text x="280" y="122" class="badT">✗ thiếu đăng ký → lỗi lúc chạy tới đúng dòng đó</text><text x="280" y="144" class="badT">✗ test phải dựng cả container</text></g></svg>
</template>
</Compare>

::: details Câu hỏi thường gặp
- Who calls the DI container in ASP.NET Core?
- Controller có cần đăng ký vào container không?
- How is IoC applied in ASP.NET Core?
- AddControllersAsServices dùng khi nào?
:::

### Service locator là gì, sao không nên dùng {#service-locator}

**Service locator là khi class nhận "cái kho" (`IServiceProvider`) rồi tự lấy thứ nó cần khi chạy tới, thay vì khai báo thứ nó cần ở constructor.**

```csharp
public class PayoutService(IServiceProvider sp)        // constructor không nói gì về nhu cầu thật
{
    public async Task ApproveAsync(int id)
    {
        var repo  = sp.GetRequiredService<IPayoutRepository>();   // nhu cầu thật nằm rải trong method
        var clock = sp.GetRequiredService<TimeProvider>();
        // ...
    }
}
```

Bốn cái giá, đều do dependency bị giấu khỏi constructor:

1. **Đọc không biết class cần gì**: phải đọc hết thân method.
2. **Lỗi thiếu đăng ký nổ muộn**: `ValidateOnBuild` không thấy nhu cầu nằm trong method, nên lỗi chỉ hiện khi chạy tới đúng dòng đó, có khi là trên production.
3. **Test khó**: không `new PayoutService(fakeRepo, fakeClock)` được, phải dựng cả container giả.
4. **Dễ dính captive**: `sp` trong một singleton là root provider, lấy service scoped từ đó chính là [captive dependency](#captive-rule).

Chấp nhận được khi **chính framework không inject được** hoặc **chỉ biết cần gì lúc chạy**: factory chọn implementation theo key (`GetRequiredKeyedService`), `IServiceScopeFactory` trong `BackgroundService`. Giữ những chỗ này ở tầng hạ tầng, không rải trong nghiệp vụ.

::: details Câu hỏi thường gặp
- What is the service locator anti-pattern?
- Service locator là gì, sao không nên dùng?
- When is calling GetService acceptable?
- Inject IServiceProvider rồi GetService có vấn đề gì?
:::


## 8. Nhiều implementation cho một interface: keyed services, decorator {#multiple-registrations}

**Vì đăng ký là list và bản cuối thắng, có ba cách dùng nhiều implementation: lấy tất cả qua `IEnumerable<T>`, chọn theo key bằng keyed services, và bọc bằng decorator qua factory.**

Từ luật "list, bản cuối thắng" ở [Đăng ký](#register) có ba cách dùng nhiều implementation:

```csharp
// 1. Lấy tất cả: chạy mọi rule
public class PayoutValidator(IEnumerable<IPayoutRule> rules) { }

// 2. Keyed services (.NET 8): Strategy theo phương thức payout
builder.Services.AddKeyedScoped<IPayoutMethod, BankTransferPayout>("bank");
builder.Services.AddKeyedScoped<IPayoutMethod, PayPalPayout>("paypal");

public class PayoutRunner(IServiceProvider sp)
{
    public Task RunAsync(Payout p) => sp.GetRequiredKeyedService<IPayoutMethod>(p.Method).SendAsync(p);
}

// 3. Decorator không cần thư viện: bọc cache quanh repository bằng factory
builder.Services.AddScoped<MerchantRepository>();
builder.Services.AddScoped<IMerchantRepository>(sp =>
    new CachedMerchantRepository(
        sp.GetRequiredService<MerchantRepository>(),
        sp.GetRequiredService<IMemoryCache>()));
```

Container có sẵn không có API decorator; cách factory ở trên đủ dùng và không thêm package, hoặc dùng thư viện như <T>Scrutor</T>.

::: details Câu hỏi thường gặp
- How do I register multiple implementations of one interface?
- Một interface nhiều implementation thì inject thế nào?
- What are keyed services in .NET 8?
- Làm decorator với container mặc định thế nào?
:::

## Câu hỏi phỏng vấn {#interview}

### DI container hoạt động thế nào? Tự viết thì sao? <Badge type="warning" text="câu &quot;under the hood&quot;" /> {#container-internals}

::: tip Trả lời nhanh
Bốn bước: **register** công thức vào một list (type, implementation, lifetime) → **build** thành provider và kiểm tra → **resolve** đệ quy: đọc constructor, resolve từng tham số, new từ lá lên gốc, giữ lại object theo lifetime (singleton ở root, scoped ở scope) → **dispose** object nó tạo khi scope kết thúc. Xem [Container hoạt động thế nào](#how-container-works) và [mini container](#mini-container).
:::

::: details Câu trả lời mẫu (English)
At startup we register services into `IServiceCollection`, which is just a list of descriptors: service type, implementation and lifetime. `Build()` turns it into an `IServiceProvider`, and in Development it validates missing registrations and captive dependencies. When a request comes in, the framework creates a scope and asks it for the controller. The container reads the constructor, resolves each parameter recursively, and creates objects from the leaves up. Singletons are cached in the root provider, scoped services in the request scope, and transients are never cached. When the scope ends, it disposes what it created in reverse order. If I wrote one myself, it would be a list of registrations, a cache dictionary per scope, a recursive resolve using reflection on the constructor, cycle detection, and a list of disposables.
:::

::: warning Bẫy & follow-up
**"Vậy container là một dictionary interface → implementation?"**

Chỉ đúng phần đăng ký, và nó là list chứ không phải dictionary: đăng ký trùng thì `T` nhận bản cuối, `IEnumerable<T>` nhận tất cả. Phần quan trọng hơn là resolve đệ quy, cache theo lifetime và dispose. Xem [Đăng ký](#register).

**"Dùng reflection thì có chậm không?"**

Chỉ lần đầu. Sau đó container dùng call site đã biên dịch, gần bằng tự `new`. Xem [Resolve](#resolve).

**"A cần B, B cần A thì sao?"**

Container ném lỗi circular dependency lúc resolve. Sửa thiết kế, tách phần chung ra class thứ ba.
:::

::: details Câu hỏi thường gặp
- How does a DI container work under the hood?
- DI container hoạt động thế nào, tự viết thì sao?
- Is a DI container just a dictionary?
- Explain register, build, resolve and dispose in DI.
:::

### IoC và DI khác nhau thế nào? {#ioc-vs-di}

::: tip Trả lời nhanh
IoC là nguyên lý: framework gọi code của mình. DI là một cách làm IoC cho việc tạo dependency: class nhận dependency từ ngoài thay vì tự `new`. Container chỉ là công cụ tự động hoá DI. Xem [Bốn khái niệm](#concepts).
:::

::: details Câu trả lời mẫu (English)
Inversion of Control is the general idea that the framework calls my code, for example ASP.NET Core calling a controller action or Web Forms calling `Page_Load`. Dependency Injection is one specific form of IoC applied to object creation: a class receives its dependencies through the constructor instead of creating them. A DI container just automates that wiring, so I can do DI without a container. And DI is different from the Dependency Inversion Principle, which is about depending on abstractions.
:::

::: warning Bẫy & follow-up
**"Ví dụ IoC mà không phải DI?"** Event handler, template method (`BackgroundService.ExecuteAsync` do framework gọi), middleware `InvokeAsync`.

**"Không có container thì có DI không?"** Có, đó là [Pure DI](#pure-di).
:::

::: details Câu hỏi thường gặp
- What is the difference between IoC and DI?
- IoC và DI khác nhau thế nào?
- Give an example of IoC that is not DI.
- Không có container thì có DI không?
:::

### Transient, Scoped, Singleton <Badge type="warning" text="gần như chắc chắn bị hỏi" /> {#lifetimes}

::: tip Trả lời nhanh
**Transient**: object mới mỗi lần resolve. **Scoped**: một object cho mỗi scope, trong web là mỗi request. **Singleton**: một object cho cả app, nên phải thread-safe. Chọn theo "object có giữ dữ liệu riêng của request không". Xem [Lifetime](#lifetime-cache).
:::

::: details Câu trả lời mẫu (English)
Lifetime decides how many instances the container creates and where it reuses them. Transient means a new instance every time it is resolved, good for small stateless services like validators. Scoped means one instance per scope, which in ASP.NET Core is one per request, so `DbContext` is scoped and all repositories in a request share the same context and transaction. Singleton is one instance for the whole app, like a cache or `IHttpClientFactory`, so it must be thread-safe and must not hold scoped services.
:::

::: warning Bẫy & follow-up
**"Transient là trả giá trị mới mỗi lần gọi method?"**

Không. Transient là **object mới mỗi lần resolve**, không liên quan gì tới giá trị method trả về.

**"`GlobalExceptionHandler` chỉ chạy trong request, vậy nó là scoped?"**

Không. "Chạy lúc nào" không quyết định lifetime; nó không giữ dữ liệu của request nên singleton. Xem [Lifetime](#lifetime-cache).
:::

::: details Câu hỏi thường gặp
- Explain Transient, Scoped and Singleton.
- Transient, Scoped, Singleton khác nhau thế nào?
- Which lifetime should a DbContext have?
- Chọn lifetime cho service theo tiêu chí nào?
:::

### Captive dependency: inject lifetime nào vào lifetime nào được? {#captive-dependency}

::: tip Trả lời nhanh
Service sống lâu không được giữ service sống ngắn hơn. Singleton giữ `DbContext` scoped thì nó bị giam suốt đời app, dùng chung cho mọi request. Singleton cần scoped thì inject `IServiceScopeFactory` và tự `CreateScope()`. Xem [bảng và code](#captive-rule).
:::

::: details Câu trả lời mẫu (English)
A captive dependency is when a longer-lived service holds a shorter-lived one, like a singleton holding a scoped `DbContext`. The `DbContext` then lives for the whole app and is shared across requests, which gives wrong data and is not thread-safe. In Development, scope validation throws at startup, so you catch it early. If a singleton or a `BackgroundService` needs a scoped service, I inject `IServiceScopeFactory`, create a scope for each unit of work and resolve from `scope.ServiceProvider`.
:::

::: warning Bẫy & follow-up
**"Gọi `GetRequiredService` trong singleton là được?"**

Không, nếu gọi trên root provider thì vẫn là resolve scoped từ root. Phải tạo scope trước.

**"Scoped inject transient có sao không?"**

Không sao: transient sống theo scoped đã giữ nó.

**"Singleton cần config mới nhất thì inject `IOptionsSnapshot`?"**

Không, Snapshot là scoped. Dùng `IOptionsMonitor`, xem [Options pattern](/aspnet-core/options-pattern#options-interfaces).
:::

::: details Câu hỏi thường gặp
- What is a captive dependency and how do you fix it?
- Inject lifetime nào vào lifetime nào được?
- Can a singleton depend on a scoped service?
- Singleton cần DbContext thì làm sao?
:::

### Container dispose service thế nào? {#disposal}

::: tip Trả lời nhanh
Ai tạo thì người đó dispose: container dispose object nó tạo khi scope chứa object đó kết thúc, ngược thứ tự tạo; singleton khi app tắt. Instance bạn tự `new` rồi đăng ký thì container không dispose. Xem [Dispose](#dispose).
:::

::: warning Bẫy & follow-up
**"Resolve transient `IDisposable` từ root provider thì sao?"**

Root giữ tham chiếu tới lúc app tắt, mỗi lần resolve thêm một object: memory leak. Luôn resolve trong scope.
:::

::: details Câu hỏi thường gặp
- How does the container dispose services?
- Container dispose service thế nào?
- Who disposes a service registered as an instance?
- Transient IDisposable từ root provider gây memory leak thế nào?
:::

### Nhiều implementation cho một interface, keyed services, decorator {#multiple-implementations}

::: tip Trả lời nhanh
Inject `T` nhận bản đăng ký **cuối cùng**, `IEnumerable<T>` nhận tất cả. .NET 8 có **keyed services** để chọn theo key. Decorator không có sẵn: tự đăng ký bằng factory hoặc dùng Scrutor. Xem [mục 5](#multiple-registrations).
:::

::: warning Bẫy & follow-up
**"Inject `IServiceProvider` rồi tự `GetService` có ổn không?"**

Đó là service locator, che giấu dependency thật. Chấp nhận ở tầng hạ tầng (factory, chọn theo key lúc runtime), không rải trong business logic.
:::

::: details Câu hỏi thường gặp
- How do you handle multiple implementations of an interface?
- Nhiều implementation cho một interface thì inject thế nào?
- What are keyed services?
- Decorator trong DI của .NET làm thế nào?
:::

### Có mấy cách inject? Sao container của Microsoft không có property injection? {#injection-types-q}

::: tip Trả lời nhanh
Ba cách: constructor (mặc định), method (tham số `InvokeAsync`, `[FromServices]`, lambda Minimal API), property. Microsoft bỏ property injection vì object có khoảng thời gian thiếu dependency (null), dependency bị giấu, và container mặc định cố tình tối giản để container khác cắm vào được. Xem [Ba cách đưa dependency vào](#injection-types).
:::

::: details Câu trả lời mẫu (English)
There are three kinds: constructor, method and property injection. Constructor injection is the default because the object is complete the moment it is created, the dependencies are visible in the signature and can be readonly. Method injection is for things the framework calls, like a middleware's `InvokeAsync`, when the object lives longer than the dependency. Microsoft's container leaves out property injection on purpose: a property can be null until someone sets it, it hides required dependencies, and the built-in container is kept minimal so Autofac or others can replace it. I'd use Autofac's property injection only where the framework creates the object for me, like Web Forms pages or attributes, or for optional dependencies with a safe default.
:::

::: warning Bẫy & follow-up
**"Vậy property injection của Autofac dùng cho gì?"**

Object không do container gọi constructor (page Web Forms, attribute) và dependency tuỳ chọn có mặc định. Không dùng để giấu constructor dài hay lách vòng tròn. Xem [Autofac](#autofac).
:::

::: details Câu hỏi thường gặp
- How many ways are there to inject dependencies?
- Có mấy cách inject?
- Why doesn't Microsoft's container support property injection?
- Property injection của Autofac dùng cho gì?
:::

### Constructor có quá nhiều dependency {#too-many-dependencies}

::: tip Trả lời nhanh
Khoảng 5–6 dependency trở lên thường là dấu hiệu class làm quá nhiều việc (<T>SRP</T>). Theo thứ tự: tách class theo trách nhiệm; dependency chỉ một action dùng thì inject vào tham số action; gom vào một service có nghiệp vụ thật (`PayoutApprovalService`), không phải class "bao tải".
:::

::: warning Bẫy & follow-up
**"Thêm constructor overload cho mỗi action?"**

Vô dụng: container chọn constructor **trước khi** action chạy, không biết request gọi action nào. Xem luật chọn constructor ở [Resolve](#resolve).

**"Dùng property injection hoặc `HttpContext.RequestServices` cho gọn constructor?"**

Container mặc định không có property injection; còn `RequestServices` là service locator. Dependency bị giấu chứ không mất đi.

**"Chuyển sang Minimal API, mỗi handler chỉ inject thứ nó cần?"**

Chỉ giấu triệu chứng. Một feature cần 10 dependency vẫn là thiết kế có vấn đề.
:::

::: details Câu hỏi thường gặp
- What do you do when a constructor has too many dependencies?
- Constructor có quá nhiều dependency thì xử lý sao?
- Is constructor over-injection a code smell?
- Có nên dùng property injection cho gọn constructor không?
:::

## Hỏi đáp về Dependency Injection {#qa}

**Hai câu đào sâu: có cần interface cho mọi class không, và Web Forms có IoC, có DI không.**

::: details "Interface cho mọi class có cần không?"
Không. Container đăng ký class cụ thể được (`AddScoped<PayoutCalculator>()`). Tạo interface khi có lý do: ranh giới với hạ tầng (DB, HTTP, clock), cần thay bằng fake khi test, hoặc có nhiều implementation. Interface chỉ có một implementation và không bao giờ bị thay là chi phí không có lợi.
:::

::: details "Web Forms có IoC không? Có DI không?"
Có IoC: ASP.NET tạo page và gọi `Page_Load`, `Button_Click`, bạn không gọi chúng. Nhưng gần như không có DI: page được tạo bằng constructor không tham số, nên code tự `new` service. Từ .NET Framework 4.7.2 có `HttpRuntime.WebObjectActivator` để cắm container vào. Đưa logic về các service được inject trước là bước đệm tốt cho migration: sau này mang sang .NET mới gần như nguyên vẹn.
:::

## Tự kiểm tra: Dependency Injection {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Một câu phân biệt IoC, DI, DIP.

   ::: details Đáp án
   IoC: framework gọi code mình. DI: dependency được đưa vào thay vì tự `new`. DIP: code nghiệp vụ phụ thuộc interface, không phụ thuộc class hạ tầng. Xem [Bốn khái niệm](#concepts) và [DIP](#dip-arrow).
   :::

2. "Container là dictionary interface → implementation + lifetime." Thiếu gì?

   ::: details Đáp án
   Đó mới là phần đăng ký (và là list, không phải dictionary). Thiếu: resolve đệ quy theo constructor, giữ object theo lifetime ở root/scope, dispose khi scope kết thúc, kiểm tra thiếu đăng ký / vòng tròn / captive. Xem [Đăng ký service](#register) và [DI container hoạt động thế nào](#how-container-works).
   :::

3. Resolve PayoutsController thì object nào được tạo đầu tiên? Vì sao?

   ::: details Đáp án
   Lá sâu nhất của cây, ở đây là `PayoutDbContext`: muốn new một class thì mọi tham số constructor của nó phải có trước. Xem [Resolve](#resolve).
   :::

4. Hai request song song có dùng chung PayoutService (scoped) không? ILogger thì sao?

   ::: details Đáp án
   PayoutService: không, mỗi request một scope, mỗi scope một bản. ILogger singleton: có, cả app dùng chung một bản ở root. Xem [Lifetime](#lifetime-cache).
   :::

5. Trong mini container, vì sao singleton phải gọi `_root.GetOrCreate` chứ không phải `GetOrCreate` của scope hiện tại?

   ::: details Đáp án
   Nếu cache ở scope thì mỗi request có một bản riêng, thành scoped. Cache ở root mới là một bản cho cả app; và vì nó được tạo ở root, tham số scoped của nó sẽ bị chặn, đúng như captive check. Xem [Mini container](#mini-container) và [Captive dependency](#captive-rule).
   :::

6. Inject IServiceProvider vào service rồi gọi GetService có phải DI không?

   ::: details Đáp án
   Không, đó là service locator. Container vẫn dùng nhưng class tự đi xin, dependency bị giấu và lỗi thiếu đăng ký chỉ lộ lúc chạy. Xem [Service locator](#service-locator).
   :::
