---
title: "Authorization: policy, requirement, resource"
description: "Authorization trong ASP.NET Core: vì sao không viết if trong action, policy gồm requirement và handler, nhiều [Authorize] là AND hay OR, resource-based authorization, deny by default bằng FallbackPolicy."
---

# Authorization: bạn được làm gì

<T>Authorization</T> trả lời câu "**bạn được làm gì**", sau khi <T>authentication</T> đã trả lời "bạn là ai". Trang này đi qua: vì sao không tự viết `if` trong action, ASP.NET Core quyết định cho qua, 401 hay 403 như thế nào, luật "requirement và handler" đánh giá một policy ra sao, khi luật cần chính object (payout 43 của ai) thì làm gì, và cách chặn mặc định mọi endpoint quên gắn `[Authorize]`.

Đọc trước: [Authentication: mỗi request từ Bearer token tới `HttpContext.User`](/aspnet-core/authentication-jwt#per-request), vì authorization chỉ đọc `User` mà bước đó dựng ra. Bức tranh bảo mật cả request: [Bảo mật API](/aspnet-core/api-security#flow).

PayoutHub hiện **chưa có** authentication và authorization trong `Program.cs` (việc của M3). Code trong trang là cái sẽ viết. Ví dụ xuyên suốt: chị Lan (role `Finance`, công ty A) gọi `POST /payouts/42/approve`.

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="zInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker><marker id="zOk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headOk" d="M0 0L10 5L0 10z"/></marker><marker id="zBad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headBad" d="M0 0L10 5L0 10z"/></marker><marker id="zAcc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: authorization trong ASP.NET Core {#topic-map}

**Authorization gồm bảy mảnh: luật quyền rải khắp action, bậc thang từ `if` tới policy, luồng một request qua authorization (401, 403 hay vào action), requirement và handler, resource-based khi luật cần chính object, deny by default bằng FallbackPolicy, và chuyển từ Web Forms sang Core.** Các bẫy hay bị hỏi: quên `if` ở một action là hở, 401 là chưa biết bạn còn 403 là không cho, một `Fail()` thắng mọi `Succeed`, hai `[Authorize]` là AND còn `Roles = "A,B"` là OR, attribute chạy trước khi có object, mặc định endpoint không tag là public, và Web Forms thiếu quyền thì về trang login chứ không 403.

<div class="fig">
<svg viewBox="0 0 720 560" role="img" aria-label="Bản đồ chủ đề authorization: bảy ô, mỗi ô một mục của trang">
<a href="#problem" style="text-decoration:none"><g transform="translate(10,10)">
<rect class="box" x="0" y="0" width="228" height="196" rx="10"/>
<text x="14" y="26" font-size="14" font-weight="600">Luật quyền rải khắp action</text>
<rect class="box" x="14" y="42" width="200" height="30" rx="6"/><text x="24" y="62" font-size="11" class="mono">Approve(): if (!IsInRole…)</text>
<rect class="box" x="14" y="80" width="200" height="30" rx="6"/><text x="24" y="100" font-size="11" class="mono">Reject(): if (!IsInRole…)</text>
<rect class="box dash" x="14" y="118" width="200" height="30" rx="6"/><text x="24" y="138" font-size="11" class="mono muted">Export(): …</text><text x="200" y="138" font-size="12" font-weight="700" text-anchor="end" class="badT">quên!</text>
<text x="14" y="178" font-size="12" class="muted">đổi luật = sửa N chỗ</text>
</g></a>
<a href="#evolution" style="text-decoration:none"><g transform="translate(246,10)">
<rect class="box" x="0" y="0" width="228" height="196" rx="10"/>
<text x="14" y="26" font-size="14" font-weight="600">Bậc thang: if → policy</text>
<line class="ln" x1="34" y1="40" x2="34" y2="178"/><line class="ln" x1="62" y1="40" x2="62" y2="178"/>
<line class="lnAcc" x1="34" y1="166" x2="62" y2="166"/><line class="lnAcc" x1="34" y1="138" x2="62" y2="138"/><line class="lnAcc" x1="34" y1="110" x2="62" y2="110"/><line class="lnAcc" x1="34" y1="82" x2="62" y2="82"/><line class="lnAcc" x1="34" y1="54" x2="62" y2="54"/>
<line class="lnAcc" x1="18" y1="176" x2="18" y2="48" marker-end="url(#zAcc)"/>
<g font-size="11.5"><text x="72" y="170">if trong action</text><text x="72" y="142" class="mono">[Authorize(Roles)]</text><text x="72" y="114">Policy có tên</text><text x="72" y="86">Requirement + Handler</text><text x="72" y="58">Resource-based</text></g>
</g></a>
<a href="#flow" style="text-decoration:none"><g transform="translate(482,10)">
<rect class="box" x="0" y="0" width="228" height="196" rx="10"/>
<text x="14" y="26" font-size="14" font-weight="600">Một request qua AuthZ</text>
<path class="boxAcc" d="M14 46 h82 l8 12 l-8 12 h-82 z"/><text x="57" y="62" font-size="11" text-anchor="middle" class="mono accT">[Authorize]</text>
<line class="ln" x1="106" y1="58" x2="126" y2="58" marker-end="url(#zInk)"/>
<rect class="boxOk" x="130" y="44" width="84" height="28" rx="6"/><text x="172" y="63" font-size="12" text-anchor="middle" class="okT" font-weight="600">policy</text>
<line class="ln" x1="154" y1="72" x2="44" y2="104" marker-end="url(#zInk)"/><line class="ln" x1="172" y1="72" x2="114" y2="104" marker-end="url(#zInk)"/><line class="ln" x1="186" y1="72" x2="184" y2="104" marker-end="url(#zInk)"/>
<rect class="boxBad" x="14" y="108" width="60" height="26" rx="6"/><text x="44" y="126" font-size="13" text-anchor="middle" font-weight="700" class="badT">401</text>
<rect class="boxBad" x="84" y="108" width="60" height="26" rx="6"/><text x="114" y="126" font-size="13" text-anchor="middle" font-weight="700" class="badT">403</text>
<rect class="boxOk" x="154" y="108" width="60" height="26" rx="6"/><text x="184" y="126" font-size="13" text-anchor="middle" font-weight="700" class="okT">✓</text>
<g font-size="11" text-anchor="middle" class="muted"><text x="44" y="150">ẩn danh</text><text x="114" y="150">thiếu quyền</text><text x="184" y="150">action</text></g>
<text x="14" y="180" font-size="12" class="badT" font-weight="600">401 chưa biết bạn · 403 không cho</text>
</g></a>
<a href="#requirements" style="text-decoration:none"><g transform="translate(10,216)">
<rect class="box" x="0" y="0" width="228" height="196" rx="10"/>
<text x="14" y="26" font-size="14" font-weight="600">Requirement × handler</text>
<g font-size="11" text-anchor="middle" class="muted"><text x="114" y="46">H1</text><text x="150" y="46">H2</text></g>
<text x="14" y="68" font-size="11.5">R1 role</text><rect class="box" x="98" y="54" width="32" height="22" rx="4"/><text x="114" y="70" font-size="13" text-anchor="middle" class="okT" font-weight="700">✓</text><rect class="box" x="134" y="54" width="32" height="22" rx="4"/><text x="150" y="70" font-size="12" text-anchor="middle" class="muted">–</text><text x="196" y="70" font-size="13" text-anchor="middle" class="okT" font-weight="700">✓</text>
<text x="14" y="98" font-size="11.5">R2 active</text><rect class="box" x="98" y="84" width="32" height="22" rx="4"/><text x="114" y="100" font-size="12" text-anchor="middle" class="muted">–</text><rect class="box" x="134" y="84" width="32" height="22" rx="4"/><text x="150" y="100" font-size="13" text-anchor="middle" class="okT" font-weight="700">✓</text><text x="196" y="100" font-size="13" text-anchor="middle" class="okT" font-weight="700">✓</text>
<line class="lnMuted" x1="14" y1="114" x2="214" y2="114"/>
<text x="14" y="132" font-size="11.5" class="okT">mọi requirement ✓ → qua</text>
<text x="14" y="158" font-size="11.5" class="badT" font-weight="600">1 Fail() thắng mọi Succeed</text>
<text x="14" y="180" font-size="11.5" class="badT" font-weight="600">2 [Authorize] = AND · "A,B" = OR</text>
</g></a>
<a href="#resource-based" style="text-decoration:none"><g transform="translate(246,216)">
<rect class="box" x="0" y="0" width="228" height="196" rx="10"/>
<text x="14" y="26" font-size="14" font-weight="600">Resource-based: cần object</text>
<path class="boxAcc" d="M14 48 h84 l8 12 l-8 12 h-84 z"/><text x="56" y="64" font-size="11" text-anchor="middle" class="mono accT">[Authorize]</text>
<line class="lnBad dash" x1="108" y1="60" x2="138" y2="60"/><text x="123" y="54" font-size="14" text-anchor="middle" class="badT" font-weight="700">✗</text>
<rect class="boxOk" x="142" y="42" width="80" height="38" rx="6"/><text x="182" y="58" font-size="11.5" text-anchor="middle" class="mono">payout</text><text x="182" y="73" font-size="10.5" text-anchor="middle" class="muted">CreatedBy?</text>
<rect class="box" x="14" y="104" width="92" height="30" rx="6"/><text x="60" y="124" font-size="11.5" text-anchor="middle">trong action</text>
<line class="lnOk" x1="106" y1="118" x2="160" y2="82" marker-end="url(#zOk)"/>
<text x="118" y="140" font-size="11" class="mono okT">AuthorizeAsync</text>
<text x="14" y="180" font-size="11.5" class="badT" font-weight="600">attribute chạy trước khi có object</text>
</g></a>
<a href="#deny-by-default" style="text-decoration:none"><g transform="translate(482,216)">
<rect class="box" x="0" y="0" width="228" height="196" rx="10"/>
<text x="14" y="26" font-size="14" font-weight="600">Deny by default</text>
<rect class="box" x="14" y="44" width="100" height="28" rx="6"/><text x="64" y="62" font-size="11.5" text-anchor="middle" class="mono">[Authorize]</text>
<line class="lnOk" x1="114" y1="58" x2="150" y2="58" marker-end="url(#zOk)"/><text x="156" y="62" font-size="12" class="okT" font-weight="600">policy</text>
<rect class="box dash" x="14" y="94" width="100" height="28" rx="6"/><text x="64" y="112" font-size="11.5" text-anchor="middle" class="muted">quên tag</text>
<line class="lnAcc" x1="114" y1="108" x2="148" y2="108" marker-end="url(#zAcc)"/>
<path class="lnAcc" d="M158 102 v-6 a8 8 0 0 1 16 0 v6"/><rect class="boxAcc" x="153" y="102" width="26" height="20" rx="3"/>
<text x="186" y="117" font-size="12" class="accT" font-weight="700">401</text>
<text x="14" y="148" font-size="11" class="mono accT">FallbackPolicy</text>
<text x="14" y="180" font-size="11.5" class="badT" font-weight="600">mặc định: không tag = public</text>
</g></a>
<a href="#webforms" style="text-decoration:none"><g transform="translate(10,422)">
<rect class="box" x="0" y="0" width="700" height="128" rx="10"/>
<text x="14" y="26" font-size="14" font-weight="600">Từ Web Forms sang Core</text>
<g font-size="11.5" class="mono"><rect class="box" x="14" y="42" width="150" height="26" rx="5"/><text x="89" y="59" text-anchor="middle">web.config deny</text><rect class="box" x="174" y="42" width="150" height="26" rx="5"/><text x="249" y="59" text-anchor="middle">attr + HttpModule</text><rect class="box" x="14" y="76" width="150" height="26" rx="5"/><text x="89" y="93" text-anchor="middle">PostAuthenticate</text><rect class="box" x="174" y="76" width="150" height="26" rx="5"/><text x="249" y="93" text-anchor="middle">PermissionService</text></g>
<line class="lnAcc" x1="334" y1="72" x2="370" y2="72" marker-end="url(#zAcc)"/>
<g font-size="11.5" class="mono"><rect class="boxOk" x="380" y="42" width="150" height="26" rx="5"/><text x="455" y="59" text-anchor="middle">FallbackPolicy</text><rect class="boxOk" x="540" y="42" width="150" height="26" rx="5"/><text x="615" y="59" text-anchor="middle">[Authorize] + UseAuthz</text><rect class="boxOk" x="380" y="76" width="150" height="26" rx="5"/><text x="455" y="93" text-anchor="middle">ClaimsTransform</text><rect class="boxOk" x="540" y="76" width="150" height="26" rx="5"/><text x="615" y="93" text-anchor="middle">AuthorizationHandler</text></g>
<text x="14" y="120" font-size="11.5" class="badT" font-weight="600">Web Forms: thiếu quyền → về trang login, không 403</text>
<text x="690" y="120" font-size="11.5" text-anchor="end" class="muted">gom luật trước, đổi framework sau</text>
</g></a>
</svg>
<p class="fig-caption">Mỗi ô một mục, bấm để tới. Chữ đỏ là bẫy hay bị hỏi. Ôn lại: nhìn ô "Requirement × handler" và tự giải thích vì sao hai <code>[Authorize]</code> là AND.</p>
</div>

::: details Câu hỏi thường gặp
- How does authorization work in ASP.NET Core?
- Authorization trong ASP.NET Core gồm những gì?
- What is the difference between role-based and policy-based authorization?
- Làm sao chặn user sửa payout của công ty khác?
- How do you make every endpoint require login by default?
:::

## 1. Luật quyền rải khắp action: vì sao không tự viết `if` {#problem}

**Nếu mỗi action tự kiểm quyền, luật quyền nằm ở N chỗ và chỉ cần quên một chỗ là hở.** Đây là cách viết khi chưa có authorization của framework:

```csharp
[HttpPost("{id:int}/approve")]
public async Task<IActionResult> Approve(int id, CancellationToken ct)
{
    if (User.Identity?.IsAuthenticated != true) return Unauthorized();
    if (!User.IsInRole("Finance")) return Forbid();
    // ... duyệt payout
}
```

- **Lặp và quên**: `Reject`, `Export`, mỗi action mới phải chép lại. Endpoint quên dòng này thì ai đăng nhập cũng gọi được.
- **Đổi luật sửa N chỗ**: "Finance hoặc Admin" nghĩa là đi tìm mọi chỗ có `"Finance"`.
- **Chạy muộn**: action đã chạy model binding và validation rồi mới bị từ chối, và không middleware nào khác (rate limiter theo user, Swagger) biết endpoint này cần quyền gì.

::: details Câu hỏi thường gặp
- Why not check permissions with if statements inside each action?
- Vì sao không nên viết `if (User.IsInRole...)` trong từng action?
- What goes wrong when authorization logic is scattered?
- Kiểm quyền trong action thì có vấn đề gì?
:::

## 2. Bậc thang authorization: từ `if` tới policy {#evolution}

**Mỗi bậc chuyển luật quyền ra khỏi action thêm một chút, để framework đọc được và kiểm trước khi code của bạn chạy.** Mỗi mũi tên là cái đau của bậc dưới:

```mermaid
flowchart TB
    B1["Bậc 1 · if trong action"] -->|"lặp N chỗ, quên 1 chỗ là hở"| B2["Bậc 2 · [Authorize(Roles = Finance)]"]
    B2 -->|"tên role rải khắp controller"| B3["Bậc 3 · Policy có tên"]
    B3 -->|"luật cần code hoặc service, không chỉ role"| B4["Bậc 4 · Requirement + Handler"]
    B4 -->|"luật cần chính payout 42"| B5["Bậc 5 · Resource-based"]
    B5 -->|"endpoint mới vẫn có thể quên attribute"| B6["Bậc 6 · FallbackPolicy"]
```

**Bậc 2**: luật thành **metadata** gắn trên endpoint. Middleware `UseAuthorization` đọc nó trước khi action chạy.

```csharp
[Authorize(Roles = "Finance")]
public async Task<IActionResult> Approve(int id, CancellationToken ct) { ... }
```

**Bậc 3**: controller chỉ ghi **tên** luật, nội dung luật nằm một chỗ trong `Program.cs`. Đổi "Finance hoặc Admin" là sửa một dòng.

```csharp
builder.Services.AddAuthorizationBuilder()
    .AddPolicy("CanApprovePayout", p => p.RequireRole("Finance", "Admin"));

[Authorize(Policy = "CanApprovePayout")]
```

Điểm mấu chốt: `[Authorize(Roles = "Finance")]` cũng chỉ là một policy không tên, chứa một requirement "có role Finance". **Role-based, claims-based hay policy-based đều chạy chung một cơ chế**: policy là danh sách requirement. Bậc 4, 5, 6 có mục riêng: [requirement + handler](#requirements), [resource-based](#resource-based), [FallbackPolicy](#deny-by-default).

::: details Câu hỏi thường gặp
- How did authorization evolve from if checks to policies in ASP.NET Core?
- Từ `[Authorize(Roles)]` lên policy có tên thì được gì?
- Is a role check also a policy?
- Role-based, claims-based, policy-based có phải ba cơ chế khác nhau không?
:::

## 3. Luồng một request qua authorization {#flow}

**`UseAuthorization` không tự biết luật nào: nó đọc metadata của endpoint mà routing đã chọn, ghép thành một policy, nhờ `IAuthorizationService` chạy các handler, rồi đổi kết quả thành 401, 403 hoặc cho đi tiếp.** Bản đồ các thành phần:

```mermaid
flowchart TB
    R["POST /payouts/42/approve<br/>Authorization: Bearer token"] --> S1["1 · UseRouting<br/>chọn endpoint + metadata [Authorize]"]
    S1 --> S2["2 · UseAuthentication<br/>token → HttpContext.User"]
    S2 --> S3["3 · AuthorizationMiddleware<br/>ghép một policy"]
    S3 -->|"không có policy"| P["đi tiếp: ai cũng vào"]
    S3 --> S4["4 · IAuthorizationService<br/>chạy handler cho từng requirement"]
    S4 --> S5{"5 · kết quả"}
    S5 -->|"thua, User ẩn danh"| E1["401 Challenge"]
    S5 -->|"thua, User đã xác thực"| E3["403 Forbid"]
    S5 -->|"thắng"| S6["6 · Action: load payout<br/>AuthorizeAsync(User, payout)"]
```

Sáu chặng trên sơ đồ: routing chọn endpoint kèm metadata `[Authorize]`, authentication dựng `User`, middleware ghép một policy (không có policy thì ai cũng vào), `IAuthorizationService` chạy handler, kết quả thành 401 (ẩn danh), 403 (đã xác thực) hoặc cho vào action, và trong action kiểm quyền trên chính payout.

::: details Câu hỏi thường gặp
- Walk through how a request goes through authorization in ASP.NET Core.
- Một request đi qua authorization thế nào?
- How does UseAuthorization know which policy to apply?
- Middleware authorization chọn 401 hay 403 thế nào?
- Thứ tự UseRouting, UseAuthentication, UseAuthorization ra sao?
:::

<FlowStep :n="1" title="Routing chọn endpoint, kèm metadata [Authorize]" layer="ASP.NET Core" icon="tag">

### Bước 1. Routing chọn endpoint kèm metadata `[Authorize]` {#route-metadata}

**Authorization chạy được trước action vì routing đã chọn endpoint từ trước, và endpoint mang theo các attribute của controller lẫn action dưới dạng metadata.** Nên `UseAuthorization` phải đứng **sau** `UseRouting`: đứng trước thì chưa có endpoint, không đọc được `[Authorize]` nào. Xem [Middleware: Routing](/aspnet-core/middleware#middleware).

Ở đây endpoint `PayoutsController.Approve` mang `[Authorize(Policy = "CanApprovePayout")]`.

::: details Câu hỏi thường gặp
- Why must UseAuthorization come after UseRouting?
- Vì sao UseAuthorization phải đứng sau UseRouting?
- How does authorization run before the action executes?
- Endpoint metadata là gì?
:::

</FlowStep>

<FlowStep :n="2" title="Authentication đã dựng HttpContext.User" layer="ASP.NET Core" icon="principal">

### Bước 2. Authorization đọc HttpContext.User do authentication dựng {#user-from-authn}

**Authorization chỉ đọc `HttpContext.User`, không đọc token.** `UseAuthentication` đứng trước đã kiểm JWT và biến claim thành <T>ClaimsPrincipal</T>: `sub=42`, `role=Finance`, `tenant_id=A`. Token sai hoặc thiếu thì `User` **ẩn danh**, request vẫn đi tiếp tới đây. Chi tiết: [Authentication: mỗi request](/aspnet-core/authentication-jwt#per-request).

Vì vậy `UseAuthentication` phải đứng trước `UseAuthorization`. Đảo ngược thì lúc kiểm quyền `User` còn rỗng, mọi endpoint có `[Authorize]` đều 401.

::: details Câu hỏi thường gặp
- Does authorization read the token?
- Authorization có đọc token không?
- What happens if UseAuthorization comes before UseAuthentication?
- Đảo thứ tự UseAuthentication và UseAuthorization thì sao?
:::

</FlowStep>

<FlowStep :n="3" title="Ghép mọi [Authorize] thành một policy" layer="ASP.NET Core" icon="combine">

### Bước 3. Ghép mọi `[Authorize]` thành một policy {#combine-policy}

**Middleware gom mọi `[Authorize]` của endpoint (cấp class và cấp action) thành một policy duy nhất chứa tất cả requirement.** Từ một quy tắc ghép đó suy ra:

- `[Authorize]` không tham số → `DefaultPolicy`, mặc định chỉ có một requirement: **đã đăng nhập**.
- Class có `[Authorize]`, action có thêm `[Authorize(Policy = "CanApprovePayout")]` → phải thoả **cả hai** ([AND hay OR](#and-or)).
- Endpoint có `[AllowAnonymous]` → bỏ qua bước kiểm, đi tiếp. Gắn ở action thì thắng `[Authorize]` ở class.
- Endpoint **không có** gì → dùng `FallbackPolicy`. Mặc định FallbackPolicy là `null`, nên request **đi thẳng**: endpoint quên attribute là public. Sửa ở [deny by default](#deny-by-default).

::: details Câu hỏi thường gặp
- How are multiple `[Authorize]` attributes combined?
- Nhiều `[Authorize]` ở class và action được ghép thế nào?
- What does `[AllowAnonymous]` do?
- Endpoint không có attribute nào thì sao?
:::

</FlowStep>

<FlowStep :n="4" title="IAuthorizationService chạy handler cho từng requirement" layer="ASP.NET Core" icon="handlers">

### Bước 4. IAuthorizationService chạy handler cho từng requirement {#run-handlers}

**Policy chỉ là danh sách requirement; quyết định đúng sai nằm ở các handler.** `IAuthorizationService` gọi lần lượt mọi `IAuthorizationHandler` đã đăng ký trong DI, mỗi handler xem các requirement nó hiểu và gọi `context.Succeed(requirement)` hoặc `context.Fail()`.

Policy `CanApprovePayout` của chị Lan có hai requirement: "role Finance" (requirement này tự xử lý, không cần handler riêng) và "chưa bị khoá" (do `NotSuspendedHandler` xử lý). Luật thắng thua ở [mục 4](#requirements).

::: details Câu hỏi thường gặp
- What does IAuthorizationService do?
- Handler authorization được gọi thế nào?
- Where is the actual decision made in a policy?
- Requirement và handler liên quan nhau thế nào?
:::

</FlowStep>

<FlowStep :n="5" title="Kết quả: 401, 403 hay đi tiếp" layer="ASP.NET Core" icon="verdict">

### Bước 5. Kết quả authorization: 401, 403 hay đi tiếp {#authz-result}

**Middleware không hỏi "vì sao thua", chỉ hỏi "User đã xác thực chưa" để chọn mã lỗi.**

- Thắng → gọi `next()`, action chạy.
- Thua và `User` **ẩn danh** → *Challenge* trên scheme JwtBearer → **401** kèm `WWW-Authenticate: Bearer`. Client sửa được bằng token mới.
- Thua và `User` **đã xác thực** → *Forbid* → **403**. Gửi lại cùng token vẫn 403.

Nên controller không tự viết `return Unauthorized()` hay `Forbid()` cho luật đã nằm trong policy. Bảng status code đầy đủ: [REST API: 401 và 403](/aspnet-core/rest-api#auth-codes).

::: details Câu hỏi thường gặp
- When does authorization return 401 vs 403?
- Khi nào trả 401, khi nào trả 403?
- Should controllers return Unauthorized() or Forbid() themselves?
- Challenge và Forbid khác nhau thế nào?
:::

</FlowStep>

<FlowStep :n="6" title="Trong action: kiểm quyền trên chính payout 42" layer="Your code" icon="idor">

### Bước 6. Trong action: kiểm quyền trên chính payout 42 {#object-check}

**Bước 1–5 chạy trước khi action load dữ liệu, nên chúng không biết payout 42 thuộc công ty nào hay ai tạo ra nó.** Luật cần object thì kiểm **trong** action, sau khi load: lọc query theo tenant, rồi gọi `IAuthorizationService.AuthorizeAsync(User, payout, requirement)`. Chi tiết ở [mục 5](#resource-based).

::: details Câu hỏi thường gặp
- Why can't the authorization middleware check the payout itself?
- Vì sao luật cần object phải kiểm trong action?
- Where do you check object-level permissions?
- Kiểm quyền trên payout cụ thể ở đâu?
:::

</FlowStep>

## 4. Requirement và handler: luật thắng thua {#requirements}

**Một policy qua khi mọi requirement đều được ít nhất một handler gọi `Succeed`, và không handler nào gọi `Fail()`.** Requirement là cái nhãn "cần gì", handler là code "kiểm thế nào". Ba người gọi cùng endpoint `CanApprovePayout`:

<div class="fig">
<svg viewBox="0 0 720 262" role="img" aria-label="Ba người gọi CanApprovePayout: Lan qua vì cả hai requirement được Succeed; Minh role Ops nên requirement role còn treo, 403; Hùng bị khoá, handler gọi Fail, 403 dù role đúng">
<g font-size="13" font-weight="600" text-anchor="middle"><text x="240" y="24">Lan · Finance</text><text x="420" y="24">Minh · Ops</text><text x="600" y="24">Hùng · Finance, bị khoá</text></g>
<text x="10" y="66" font-size="13" font-weight="600">R1 · role Finance</text><text x="10" y="84" font-size="11" class="muted">requirement tự xử</text>
<text x="10" y="132" font-size="13" font-weight="600">R2 · chưa bị khoá</text><text x="10" y="150" font-size="11" class="mono muted">NotSuspendedHandler</text>
<rect class="boxOk" x="165" y="50" width="150" height="40" rx="6"/><text x="240" y="75" font-size="12.5" text-anchor="middle" class="okT" font-weight="600">Succeed</text>
<rect class="boxOk" x="165" y="116" width="150" height="40" rx="6"/><text x="240" y="141" font-size="12.5" text-anchor="middle" class="okT" font-weight="600">Succeed</text>
<rect class="box dash" x="345" y="50" width="150" height="40" rx="6"/><text x="420" y="68" font-size="12.5" text-anchor="middle" class="muted" font-weight="600">không ai Succeed</text><text x="420" y="83" font-size="11" text-anchor="middle" class="muted">→ còn treo</text>
<rect class="boxOk" x="345" y="116" width="150" height="40" rx="6"/><text x="420" y="141" font-size="12.5" text-anchor="middle" class="okT" font-weight="600">Succeed</text>
<rect class="boxOk" x="525" y="50" width="150" height="40" rx="6"/><text x="600" y="75" font-size="12.5" text-anchor="middle" class="okT" font-weight="600">Succeed</text>
<rect class="boxBad" x="525" y="116" width="150" height="40" rx="6"/><text x="600" y="141" font-size="12.5" text-anchor="middle" class="badT" font-weight="700">Fail()</text>
<line class="lnMuted" x1="10" y1="176" x2="710" y2="176"/>
<line class="lnOk" x1="240" y1="160" x2="240" y2="196" marker-end="url(#zOk)"/><line class="lnBad" x1="420" y1="160" x2="420" y2="196" marker-end="url(#zBad)"/><line class="lnBad" x1="600" y1="160" x2="600" y2="196" marker-end="url(#zBad)"/>
<rect class="boxOk" x="165" y="200" width="150" height="50" rx="6"/><text x="240" y="221" font-size="13" text-anchor="middle" class="okT" font-weight="700">qua</text><text x="240" y="239" font-size="11" text-anchor="middle">action chạy</text>
<rect class="boxBad" x="345" y="200" width="150" height="50" rx="6"/><text x="420" y="221" font-size="13" text-anchor="middle" class="badT" font-weight="700">403</text><text x="420" y="239" font-size="11" text-anchor="middle">R1 còn treo</text>
<rect class="boxBad" x="525" y="200" width="150" height="50" rx="6"/><text x="600" y="221" font-size="13" text-anchor="middle" class="badT" font-weight="700">403</text><text x="600" y="239" font-size="11" text-anchor="middle">Fail() phủ quyết</text>
</svg>
<p class="fig-caption">Tự hỏi: nếu quên đăng ký NotSuspendedHandler vào DI thì Lan nhận gì? Nếu có thêm handler thứ hai cũng xử lý R2 và gọi Succeed cho Hùng thì sao?</p>
</div>

Hình trên: Lan (Finance) qua vì cả hai requirement đều được `Succeed`; Minh (Ops) bị 403 vì requirement role không ai `Succeed` nên còn treo; Hùng (Finance, bị khoá) bị 403 vì `NotSuspendedHandler` gọi `Fail()`, phủ quyết dù role đúng.

Từ luật đó suy ra ba điều:

- **Nhiều handler cho một requirement là OR**: chỉ cần một cái `Succeed`. Không gọi gì (`return`) nghĩa là "tôi không quyết", để handler khác có cơ hội.
- **`Fail()` là phủ quyết**: dùng cho trường hợp phải chặn dù handler khác đồng ý, như user bị khoá. Vì thế đa số handler chỉ nên `Succeed` hoặc im lặng.
- **Quên đăng ký handler không báo lỗi**: requirement không ai xử lý thì còn treo, kết quả là **403** cho mọi người. Thấy 403 khó hiểu thì kiểm DI trước.

Handler `NotSuspendedHandler` cũng là cách vá điểm yếu của token stateless: JWT của user vừa bị khoá vẫn hợp lệ tới `exp` ([Authentication: stateless](/aspnet-core/authentication-jwt#stateless)), còn handler này tra danh sách khoá ở mỗi request.

::: code-group

```csharp [NotSuspendedHandler.cs]
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;

namespace PayoutHub.Api.Authorization;

// Requirement chỉ là nhãn "cần gì", có thể mang tham số; không chứa logic
public sealed class NotSuspendedRequirement : IAuthorizationRequirement;

// Giả sử ISuspendedUsers là cache danh sách user bị khoá (memory hoặc Redis)
public sealed class NotSuspendedHandler(ISuspendedUsers suspended)
    : AuthorizationHandler<NotSuspendedRequirement>
{
    protected override async Task HandleRequirementAsync(
        AuthorizationHandlerContext context, NotSuspendedRequirement requirement)
    {
        var userId = context.User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return;                  // không quyết: requirement còn treo → thua

        if (await suspended.ContainsAsync(userId))
            context.Fail();                          // phủ quyết, dù handler khác Succeed
        else
            context.Succeed(requirement);
    }
}
```

```csharp [Program.cs]
using Microsoft.AspNetCore.Authorization;
using PayoutHub.Api.Authorization;

builder.Services.AddAuthorizationBuilder()
    .AddPolicy("CanApprovePayout", p => p
        .RequireRole("Finance")                       // R1: requirement tự xử
        .AddRequirements(new NotSuspendedRequirement())); // R2: cần handler

// Không đăng ký thì R2 không ai xử lý → 403 cho mọi người, không có exception
builder.Services.AddScoped<IAuthorizationHandler, NotSuspendedHandler>();
```

:::

::: details Câu hỏi thường gặp
- How do authorization requirements and handlers work?
- Requirement và handler trong ASP.NET Core là gì?
- What happens if I forget to register an authorization handler?
- `Fail()` và `Succeed()` khác nhau thế nào?
- How do you block suspended users even if their JWT is still valid?
:::

### Nhiều `[Authorize]`: AND hay OR {#and-or}

**Vì middleware ghép mọi attribute thành một policy và policy cần mọi requirement, nên nhiều `[Authorize]` là AND. Còn `Roles = "A,B"` là một requirement chấp nhận bất kỳ role nào trong danh sách, nên là OR.**

```csharp
[Authorize(Roles = "Finance,Admin")]   // OR: một requirement, có Finance hoặc Admin là qua

[Authorize(Roles = "Finance")]
[Authorize(Roles = "Approver")]        // AND: hai requirement, phải có cả hai role
```

Luật OR giữa hai policy khác nhau thì không ghép bằng attribute được: viết một policy mới với `RequireAssertion(ctx => ...)` hoặc một handler riêng.

::: details Câu hỏi thường gặp
- Are multiple `[Authorize]` attributes combined with AND or OR?
- Hai `[Authorize]` trên một action là AND hay OR?
- What does `Roles = "Finance,Admin"` mean?
- Làm sao OR giữa hai policy?
:::

## 5. Resource-based: khi luật cần chính object {#resource-based}

**Attribute được đánh giá ở bước 3–5, trước khi action load payout từ DB, nên luật nào cần biết payout (của công ty nào, ai tạo, bao nhiêu tiền) phải kiểm trong action, sau khi load.** Kiểm theo role là **function-level** ("Finance có được approve không"), kiểm theo object là **object-level** ("payout 42 này thì sao"). Thiếu object-level là lỗi <T>IDOR</T>, xem câu chuyện ở [Bảo mật API: bước 9](/aspnet-core/api-security#step-9).

PayoutHub có hai luật object-level, mỗi luật một cách kiểm vì chúng cho ra mã khác nhau:

- **Đúng tenant**: lọc ngay trong query, không thấy thì **404**. Trả 403 sẽ xác nhận "id 43 có tồn tại", giúp kẻ dò id.
- **Maker-checker** (người tạo payout không được tự duyệt): load xong mới biết `CreatedBy`, nên dùng handler nhận cả `User` lẫn `Payout`, thua thì **403**.

::: code-group

```csharp [ApprovePayoutHandler.cs]
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using PayoutHub.Core.Domain;

namespace PayoutHub.Api.Authorization;

public sealed class ApprovePayoutRequirement : IAuthorizationRequirement;

// Kiểu thứ hai (Payout) là resource: handler chỉ chạy khi được gọi kèm một Payout
public sealed class ApprovePayoutHandler
    : AuthorizationHandler<ApprovePayoutRequirement, Payout>
{
    protected override Task HandleRequirementAsync(
        AuthorizationHandlerContext context, ApprovePayoutRequirement requirement, Payout payout)
    {
        var userId = context.User.FindFirstValue(ClaimTypes.NameIdentifier);

        // maker-checker: người tạo không được tự duyệt
        if (userId is not null && payout.CreatedBy != userId)
            context.Succeed(requirement);

        return Task.CompletedTask;
    }
}
```

```csharp [PayoutsController.cs]
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PayoutHub.Api.Authorization;
using PayoutHub.Infrastructure.Persistence;

namespace PayoutHub.Api.Controllers;

[ApiController]
[Route("payouts")]
public class PayoutsController(PayoutDbContext db, IAuthorizationService authz) : ControllerBase
{
    [HttpPost("{id:int}/approve")]
    [Authorize(Policy = "CanApprovePayout")]          // function-level: Finance, chưa bị khoá
    public async Task<IActionResult> Approve(int id, CancellationToken ct)
    {
        // tenant lấy từ token, không bao giờ từ body hay query
        var tenantId = User.FindFirstValue("tenant_id")!;
        var payout = await db.Payouts.SingleOrDefaultAsync(
            p => p.Id == id && p.TenantId == tenantId, ct);
        if (payout is null) return NotFound();        // tenant khác: không lộ "id có tồn tại"

        var result = await authz.AuthorizeAsync(User, payout, new ApprovePayoutRequirement());
        if (!result.Succeeded) return Forbid();       // tự tạo payout này → 403

        payout.Approve(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }
}
```

```csharp [Program.cs]
builder.Services.AddSingleton<IAuthorizationHandler, ApprovePayoutHandler>();
```

:::

Giả sử entity `Payout` có `TenantId`, `CreatedBy` và method `Approve`. `return Forbid()` trong action đi qua cùng đường với bước 5: scheme JwtBearer ghi **403**.

Lọc tenant bằng tay ở mỗi query vẫn là "quên một chỗ là hở". Cách chắc hơn là EF Core global query filter `HasQueryFilter(p => p.TenantId == currentTenant)`: mọi query trên `Payouts` tự có điều kiện tenant, và phải gọi `IgnoreQueryFilters()` mới thoát được.

::: details Câu hỏi thường gặp
- What is resource-based authorization?
- Resource-based authorization là gì, khi nào cần?
- How do you implement maker-checker in ASP.NET Core?
- Payout của tenant khác nên trả 403 hay 404?
- Function-level và object-level authorization khác nhau thế nào?
:::

## 6. Deny by default: FallbackPolicy {#deny-by-default}

**Mặc định, endpoint không có `[Authorize]` là public, vì FallbackPolicy bằng `null`. Đặt FallbackPolicy thì endpoint quên attribute bị chặn, còn endpoint public phải ghi rõ `[AllowAnonymous]`.** Đây là nguyên tắc **deny by default** (mặc định từ chối) của [Bảo mật API](/aspnet-core/api-security#blocklist-vs-allowlist): quên thì an toàn, không quên thì mới mở.

```csharp
builder.Services.AddAuthorizationBuilder()
    .SetFallbackPolicy(new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .Build());

app.MapHealthChecks("/health/live").AllowAnonymous();   // public thì phải nói ra
```

- `DefaultPolicy` khác `FallbackPolicy`: Default dùng cho `[Authorize]` **không tham số**, Fallback dùng cho endpoint **không có** attribute nào.
- FallbackPolicy chỉ bảo đảm "đã đăng nhập", không bảo đảm đúng role: endpoint vẫn cần policy riêng cho luật quyền thật.
- Nó áp cho mọi endpoint đi qua `UseAuthorization`, kể cả health check: probe của Kubernetes không gửi token nên phải `AllowAnonymous()` hoặc tách port ([Health check](/aspnet-core/health-checks)).

::: details Câu hỏi thường gặp
- How do you make all endpoints require authentication by default?
- FallbackPolicy là gì?
- What is the difference between DefaultPolicy and FallbackPolicy?
- Deny by default trong ASP.NET Core làm thế nào?
- Health check có bị FallbackPolicy chặn không?
:::

## 7. Tự làm lại bản mini của authorization {#mini}

**Toàn bộ luật ở [mục 4](#requirements) gói gọn trong một object context giữ "requirement còn treo" và "có ai Fail chưa".** Viết lại khoảng 30 dòng để thấy vì sao quên handler thì 403 và vì sao `Fail()` thắng:

::: details MiniAuthorization: requirement, handler, context
```csharp
public interface IRequirement;

public sealed class Ctx(ClaimsPrincipal user, object? resource, IEnumerable<IRequirement> reqs)
{
    private readonly HashSet<IRequirement> _pending = [.. reqs];
    private bool _failed;

    public ClaimsPrincipal User { get; } = user;
    public object? Resource { get; } = resource;
    public IEnumerable<IRequirement> Pending => _pending;

    public void Succeed(IRequirement r) => _pending.Remove(r);
    public void Fail() => _failed = true;

    // Luật thắng: không ai Fail và không còn requirement nào treo
    public bool Succeeded => !_failed && _pending.Count == 0;
}

public interface IHandler { void Handle(Ctx ctx); }

public sealed class RoleRequirement(string role) : IRequirement, IHandler
{
    // requirement tự xử lý, giống RolesAuthorizationRequirement thật
    public void Handle(Ctx ctx)
    {
        if (ctx.Pending.Contains(this) && ctx.User.IsInRole(role)) ctx.Succeed(this);
    }
}

public static class MiniAuthorizationService
{
    public static bool Authorize(ClaimsPrincipal user, object? resource,
        IReadOnlyList<IRequirement> policy, IEnumerable<IHandler> handlersFromDi)
    {
        var ctx = new Ctx(user, resource, policy);
        // handler từ DI + requirement nào tự là handler
        foreach (var h in handlersFromDi.Concat(policy.OfType<IHandler>()))
            h.Handle(ctx);                 // bản thật: mặc định vẫn gọi tiếp sau khi có Fail
        return ctx.Succeeded;
    }
}
```

Bản thật khác ở chỗ: handler `async`, được lấy từ DI qua `IAuthorizationHandlerProvider`, và bước "requirement tự xử" do `PassThroughAuthorizationHandler` làm.
:::

::: details Câu hỏi thường gặp
- How would you implement a minimal authorization service?
- Tự viết lại cơ chế requirement, handler, context thế nào?
- Why does a forgotten handler lead to 403?
- Vì sao `Fail()` thắng mọi `Succeed`?
:::

## 8. Biến thể và trade-off khi thiết kế authorization {#trade-offs}

**Role nằm trong token nên đổi quyền không có hiệu lực ngay, token chỉ nên mang role chứ không mang hàng trăm permission, và policy provider động hay tra cứu mỗi request chỉ đáng làm khi thật sự cần.**

- **Role nằm trong token nên đổi quyền không có hiệu lực ngay.** Token không đổi tới `exp`, nên gỡ role Finance của ai đó thì họ vẫn duyệt được tới khi token hết hạn. Cần hiệu lực ngay thì tra cứu ở mỗi request như `NotSuspendedHandler`, đổi lại một lần đọc cache.
- **Token chỉ nên mang role hoặc group, không mang hàng trăm permission**, vì mỗi request gửi lại cả token và header lớn thì gateway có thể từ chối. Cách thường gặp: map role sang permission trong app, hoặc `IClaimsTransformation` thêm claim từ DB sau khi authenticate. `IClaimsTransformation` có thể chạy **nhiều lần** trong một request, nên phải idempotent và có cache.
- **Policy theo tên động**: có 50 permission thì không đăng ký 50 policy bằng tay. Viết `IAuthorizationPolicyProvider` dựng policy từ tên, vd `"Permission:payout.approve"`. Chỉ đáng làm khi số luật thật sự nhiều.
- **Minimal API dùng cùng cơ chế**: `.RequireAuthorization("CanApprovePayout")` và `.AllowAnonymous()` cũng chỉ thêm metadata cho endpoint, cùng middleware đọc ([Câu hỏi khác: Minimal API](/aspnet-core/questions)).
- **Khi không cần dựng gì thêm**: API nội bộ chỉ có service gọi service thì FallbackPolicy "đã xác thực" cộng một kiểm tra app role là đủ. Đừng dựng policy provider cho ba role.

::: details Câu hỏi thường gặp
- If I remove a user's role, does it take effect immediately?
- Gỡ role của user thì có hiệu lực ngay không?
- Should a JWT carry all permissions?
- IClaimsTransformation dùng khi nào?
- When do you need a custom IAuthorizationPolicyProvider?
:::

## 9. Từ Web Forms sang ASP.NET Core {#webforms}

**Web Forms và ASP.NET Core đều có ba chỗ dành cho phân quyền: chỗ dựng "bạn là ai" mỗi request, chỗ kiểm luật trước khi code của page chạy, và một chỗ chứa luật. App Web Forms bị `if (IsInRole…)` rải khắp nơi không phải vì Web Forms thiếu công cụ, mà vì luật được viết thẳng vào page thay vì vào ba chỗ đó.** Phần phân quyền thường được dựng từ đầu dự án, nên dev làm ticket chỉ thấy dòng `if`, không thấy pipeline phía sau. Mục này vẽ pipeline đó, chỉ cách làm đúng ở Web Forms, rồi map từng mảnh sang Core.

::: details Câu hỏi thường gặp
- How does authorization in Web Forms compare to ASP.NET Core?
- Phân quyền trong Web Forms và ASP.NET Core khác nhau thế nào?
- Why do Web Forms apps end up with `if (IsInRole)` everywhere?
- Web Forms có công cụ phân quyền nào?
:::

### Hai pipeline Web Forms và ASP.NET Core đặt cạnh nhau {#webforms-pipeline}

**Web Forms chạy theo chuỗi event cố định của `HttpApplication`, còn Core thay bằng chuỗi middleware tự xếp; cùng một việc (dựng danh tính, nạp role, kiểm luật) nằm ở các chặng tương ứng của hai bên.** Web Forms chạy theo các **event của `HttpApplication`**: mỗi request đi qua một chuỗi event cố định, và các `IHttpModule` (vd `FormsAuthenticationModule`) đăng ký chạy ở event nào đó. Core thay chuỗi event bằng chuỗi **middleware** do bạn tự xếp trong `Program.cs`. Cùng một request `Payouts/Approve`:

<div class="fig">
<svg viewBox="0 0 720 408" role="img" aria-label="Hai pipeline cạnh nhau: Web Forms đi qua AuthenticateRequest, PostAuthenticateRequest, AuthorizeRequest (chỉ biết URL), MapRequestHandler, PreRequestHandlerExecute, click handler; Core đi qua UseRouting, UseAuthentication, IClaimsTransformation, UseAuthorization (biết endpoint), action">
<text x="160" y="22" font-size="13" font-weight="600">Web Forms · event của HttpApplication</text>
<text x="450" y="22" font-size="13" font-weight="600">ASP.NET Core · middleware</text>
<g font-size="11.5" class="muted"><text x="10" y="62">dựng danh tính</text><text x="10" y="126">nạp role</text><text x="10" y="190">biết page/action</text><text x="10" y="204">nào chưa?</text><text x="10" y="254">luật theo</text><text x="10" y="268">page/action</text><text x="10" y="318">luật trên</text><text x="10" y="332">nút, object</text><text x="10" y="390">thiếu quyền</text></g>
<a href="#wf-identity" style="text-decoration:none"><rect class="box" x="160" y="36" width="270" height="46" rx="8"/><text x="172" y="56" font-size="12" font-weight="600" class="mono">AuthenticateRequest</text><text x="172" y="73" font-size="11">FormsAuthenticationModule: cookie .ASPXAUTH</text></a>
<a href="#wf-identity" style="text-decoration:none"><rect class="box" x="160" y="100" width="270" height="46" rx="8"/><text x="172" y="120" font-size="12" font-weight="600" class="mono">PostAuthenticateRequest</text><text x="172" y="137" font-size="11">RoleManager, hoặc code trong Global.asax</text></a>
<a href="#wf-webconfig" style="text-decoration:none"><rect class="boxBad" x="160" y="164" width="270" height="46" rx="8"/><text x="172" y="184" font-size="12" font-weight="600" class="mono">AuthorizeRequest</text><text x="172" y="201" font-size="11"><tspan class="badT" font-weight="600">chỉ biết URL</tspan>: UrlAuthorization (web.config)</text></a>
<a href="#wf-module" style="text-decoration:none"><rect class="boxAcc" x="160" y="228" width="270" height="46" rx="8"/><text x="172" y="248" font-size="12" font-weight="600" class="mono">PreRequestHandlerExecute</text><text x="172" y="265" font-size="11">đã biết page: HttpModule tự viết đọc attribute</text></a>
<a href="#wf-service" style="text-decoration:none"><rect class="box" x="160" y="292" width="270" height="46" rx="8"/><text x="172" y="312" font-size="12" font-weight="600" class="mono">btnApprove_Click</text><text x="172" y="329" font-size="11">PermissionService.CanApprove(User, payout)</text></a>
<a href="#webforms-pipeline" style="text-decoration:none"><rect class="boxBad" x="160" y="364" width="270" height="40" rx="8"/><text x="172" y="389" font-size="11.5">401 → <tspan font-weight="600" class="badT">redirect về trang login</tspan></text></a>
<g class="ln"><line x1="295" y1="82" x2="295" y2="96" marker-end="url(#zInk)"/><line x1="295" y1="146" x2="295" y2="160" marker-end="url(#zInk)"/><line x1="295" y1="210" x2="295" y2="224" marker-end="url(#zInk)"/><line x1="295" y1="274" x2="295" y2="288" marker-end="url(#zInk)"/></g>
<a :href="$withBase('/aspnet-core/authentication-jwt#per-request')" style="text-decoration:none"><rect class="box" x="450" y="36" width="260" height="46" rx="8"/><text x="462" y="56" font-size="12" font-weight="600" class="mono">UseAuthentication</text><text x="462" y="73" font-size="11">Cookie hoặc JwtBearer → HttpContext.User</text></a>
<a href="#trade-offs" style="text-decoration:none"><rect class="box" x="450" y="100" width="260" height="46" rx="8"/><text x="462" y="120" font-size="12" font-weight="600" class="mono">IClaimsTransformation</text><text x="462" y="137" font-size="11">thêm role/permission từ DB</text></a>
<a href="#step-1" style="text-decoration:none"><rect class="boxOk" x="450" y="164" width="260" height="46" rx="8"/><text x="462" y="184" font-size="12" font-weight="600" class="mono">UseRouting (đứng đầu)</text><text x="462" y="201" font-size="11"><tspan class="okT" font-weight="600">đã biết endpoint</tspan> trước khi kiểm quyền</text></a>
<a href="#flow" style="text-decoration:none"><rect class="boxAcc" x="450" y="228" width="260" height="46" rx="8"/><text x="462" y="248" font-size="12" font-weight="600" class="mono">UseAuthorization</text><text x="462" y="265" font-size="11">đọc [Authorize(Policy)] của action, có sẵn</text></a>
<a href="#resource-based" style="text-decoration:none"><rect class="box" x="450" y="292" width="260" height="46" rx="8"/><text x="462" y="312" font-size="12" font-weight="600" class="mono">action Approve</text><text x="462" y="329" font-size="11">AuthorizeAsync(User, payout, requirement)</text></a>
<a href="#step-5" style="text-decoration:none"><rect class="boxOk" x="450" y="364" width="260" height="40" rx="8"/><text x="462" y="389" font-size="11.5">Challenge 401 · <tspan font-weight="600" class="okT">Forbid 403</tspan></text></a>
<g class="ln"><line x1="580" y1="82" x2="580" y2="96" marker-end="url(#zInk)"/><line x1="580" y1="146" x2="580" y2="160" marker-end="url(#zInk)"/><line x1="580" y1="210" x2="580" y2="224" marker-end="url(#zInk)"/><line x1="580" y1="274" x2="580" y2="288" marker-end="url(#zInk)"/></g>
</svg>
<p class="fig-caption">Mỗi hàng là cùng một việc ở hai framework; bấm vào ô để tới code của bước đó. Ô viền xanh dương là chỗ đặt luật theo page/action. Tự hỏi: vì sao web.config chỉ phân quyền được theo folder, còn <code>[Authorize]</code> gắn được lên từng action?</p>
</div>

Hình trên, theo từng hàng: Web Forms đi qua `AuthenticateRequest` (cookie `.ASPXAUTH`), `PostAuthenticateRequest` (nạp role), `AuthorizeRequest` (chỉ biết URL, đọc web.config), `PreRequestHandlerExecute` (đã biết page, HttpModule tự viết đọc attribute), `btnApprove_Click` (`PermissionService.CanApprove`), thiếu quyền thì redirect về trang login. Core đi qua `UseAuthentication`, `IClaimsTransformation`, `UseRouting` (đã biết endpoint trước khi kiểm quyền), `UseAuthorization` (đọc `[Authorize(Policy)]` của action), action `Approve` (`AuthorizeAsync`), thiếu quyền thì Challenge 401 hoặc Forbid 403.

::: details Câu hỏi thường gặp
- What are the HttpApplication events used for authentication and authorization in Web Forms?
- Pipeline Web Forms và pipeline middleware của Core tương ứng nhau thế nào?
- Where do you load roles in Web Forms vs ASP.NET Core?
- AuthorizeRequest trong Web Forms biết những gì?
:::

### Ba khác biệt suy ra từ thứ tự hai pipeline {#webforms-differences}

**Vì Web Forms kiểm quyền trước khi biết page còn Core gọi routing trước, và Web Forms đổi mọi 401 thành redirect login, nên hai bên khác nhau ở độ mịn của luật và ở cách trả 401/403.** Từ thứ tự hai pipeline suy ra ba khác biệt:

- **Vì `AuthorizeRequest` chạy trước `MapRequestHandler`, `UrlAuthorizationModule` chưa biết page nào sẽ chạy**, chỉ biết URL. Nên luật trong web.config là luật theo folder hoặc file. Core gọi routing trước nên `UseAuthorization` đọc được `[Authorize]` của chính action.
- **Muốn gắn luật lên page ở Web Forms phải đợi tới `PreRequestHandlerExecute`**, lúc `Context.Handler` đã là object page. Framework không có sẵn bước này: phải tự viết một `IHttpModule` ([cách 3](#wf-module) bên dưới). Ở Core, bước này chính là `UseAuthorization`.
- **Web Forms mặc định không phân biệt 401 và 403.** `UrlAuthorizationModule` từ chối thì trả 401, rồi `FormsAuthenticationModule` đổi **mọi** 401 thành redirect về `loginUrl`. Nên user Finance đã đăng nhập mà mở trang Admin cũng bị đá về trang login. Core tách hai đường: *challenge* (chưa đăng nhập: cookie auth redirect về `LoginPath`, JWT trả 401) và *forbid* (thiếu quyền: cookie auth redirect về `AccessDeniedPath`, JWT trả 403).

::: details Câu hỏi thường gặp
- Why can web.config only authorize by folder or file?
- Vì sao web.config chỉ phân quyền theo folder?
- Why does a logged-in user get redirected to the login page in Web Forms?
- Web Forms có phân biệt 401 và 403 không?
- Core xử lý thiếu quyền với cookie auth thế nào?
:::

### Web Forms làm đúng: bốn chỗ đặt luật {#webforms-right}

**Nguyên tắc giống hệt Core: luật nằm một chỗ, được kiểm trước khi code của page chạy, và mặc định là chặn.** Ví dụ là một app back-office có trang `Payouts/Approve.aspx` với nút Approve.

::: details Câu hỏi thường gặp
- How do you do authorization properly in Web Forms?
- Làm phân quyền đúng cách trong Web Forms thế nào?
- Where should permission rules live in a Web Forms app?
- Bốn chỗ đặt luật trong Web Forms là gì?
:::

### Web Forms cách 1: danh tính và role dựng một lần mỗi request {#wf-identity}

**`FormsAuthenticationModule` dựng `User` từ cookie `.ASPXAUTH`, role nạp ngay ở event sau đó, nên mọi chỗ dùng `User.IsInRole` mà không tự đọc DB.** `FormsAuthenticationModule` giải mã cookie `.ASPXAUTH` ở `AuthenticateRequest` rồi gán `User`. Role nạp ở event ngay sau đó: bật `<roleManager>` với một `RoleProvider`, hoặc tự viết trong `Global.asax`. Từ đây mọi chỗ dùng `User.IsInRole` mà không tự đọc DB.

```csharp
// Global.asax.cs (giả sử RoleCache đọc role từ DB và cache lại)
protected void Application_PostAuthenticateRequest(object sender, EventArgs e)
{
    if (Context.User?.Identity?.IsAuthenticated != true) return;
    string[] roles = RoleCache.Get(Context.User.Identity.Name);
    Context.User = new GenericPrincipal(Context.User.Identity, roles);
}
```

::: details Câu hỏi thường gặp
- Where do you load user roles in Web Forms?
- Nạp role trong Web Forms ở đâu?
- What is Application_PostAuthenticateRequest used for?
- RoleProvider và roleManager dùng để làm gì?
:::

### Web Forms cách 2: mặc định chặn, rồi mở theo folder bằng web.config {#wf-webconfig}

**`UrlAuthorizationModule` đọc luật trong web.config từ trên xuống và dừng ở luật khớp đầu tiên, nên đặt `deny users="?"` ở gốc là mặc định chặn, rồi mở theo folder.** `UrlAuthorizationModule` đọc các luật từ trên xuống, **khớp luật đầu tiên là dừng**, nên `allow` phải đứng trước `deny users="*"`. `?` là người chưa đăng nhập, `*` là tất cả.

```xml
<!-- web.config gốc: chưa đăng nhập thì không vào đâu (giống FallbackPolicy) -->
<system.web>
  <authorization><deny users="?" /></authorization>
</system.web>

<!-- trang public phải ghi rõ (giống [AllowAnonymous]) -->
<location path="Login.aspx">
  <system.web><authorization><allow users="*" /></authorization></system.web>
</location>

<!-- chỉ Finance vào folder Payouts -->
<location path="Payouts">
  <system.web>
    <authorization>
      <allow roles="Finance" />
      <deny users="*" />
    </authorization>
  </system.web>
</location>
```

::: details Câu hỏi thường gặp
- How does URL authorization in web.config work?
- web.config authorization đọc luật theo thứ tự nào?
- How do you deny anonymous users by default in Web Forms?
- `?` và `*` trong web.config nghĩa là gì?
:::

### Web Forms cách 3: luật gắn lên từng page bằng attribute và IHttpModule {#wf-module}

**Muốn luật nhỏ hơn folder thì gắn attribute lên class page và viết một `IHttpModule` đọc nó ở `PreRequestHandlerExecute`, tức là tự làm bằng tay "endpoint metadata + middleware" của Core.** Muốn luật nhỏ hơn folder (trang Approve cần quyền khác trang List cùng folder) thì gắn attribute lên class page và viết một module đọc nó ở `PreRequestHandlerExecute`. Đây chính là "endpoint metadata + middleware" của Core, tự làm bằng tay.

::: code-group

```csharp [PermissionModule.cs]
using System;
using System.Web;
using System.Web.UI;

namespace BackOffice.Security
{
    [AttributeUsage(AttributeTargets.Class)]
    public sealed class RequiresPermissionAttribute : Attribute
    {
        public RequiresPermissionAttribute(string permission) { Permission = permission; }
        public string Permission { get; }
    }

    public sealed class PermissionModule : IHttpModule
    {
        public void Init(HttpApplication app) => app.PreRequestHandlerExecute += OnPreHandler;
        public void Dispose() { }

        private static void OnPreHandler(object sender, EventArgs e)
        {
            HttpContext ctx = ((HttpApplication)sender).Context;
            if (!(ctx.Handler is Page page)) return;          // chỉ kiểm .aspx

            // ASP.NET biên dịch .aspx thành class con của code-behind, nên đọc kèm attribute kế thừa
            var attr = (RequiresPermissionAttribute)Attribute.GetCustomAttribute(
                page.GetType(), typeof(RequiresPermissionAttribute), inherit: true);
            if (attr == null) return;

            if (!PermissionService.Can(ctx.User, attr.Permission))
            {
                ctx.Response.StatusCode = 403;                 // 403 thật, không bị đổi thành redirect
                ctx.ApplicationInstance.CompleteRequest();     // page không chạy
            }
        }
    }
}
```

```csharp [Approve.aspx.cs]
using System;
using System.Web.UI;
using BackOffice.Security;

namespace BackOffice.Payouts
{
    [RequiresPermission("payout.approve")]
    public partial class Approve : Page
    {
        protected void Page_Load(object sender, EventArgs e) { /* không còn if kiểm quyền ở đây */ }
    }
}
```

```xml [web.config]
<system.webServer>
  <modules>
    <add name="PermissionModule" type="BackOffice.Security.PermissionModule" />
  </modules>
</system.webServer>
```

:::

::: details Câu hỏi thường gặp
- How do you apply per-page authorization in Web Forms?
- Gắn luật quyền lên từng page Web Forms thế nào?
- How do you return a real 403 in Web Forms?
- IHttpModule đọc attribute của page ở event nào?
:::

### Web Forms cách 4: luật trên nút và trên object gom vào một PermissionService {#wf-service}

**Một `PermissionService` là chỗ duy nhất biết role nào có permission nào; page hỏi nó để ẩn nút, và click handler hỏi lại trước khi làm vì ẩn nút chỉ là giao diện.** Chỉ service này biết role nào có permission nào (bảng role → permission trong DB). Page hỏi service để ẩn nút, và click handler hỏi **lại** trước khi làm, vì ẩn nút chỉ là giao diện: bảo mật nằm ở chỗ server kiểm khi nhận lệnh.

::: code-group

```csharp [PermissionService.cs]
using System.Security.Principal;

namespace BackOffice.Security
{
    public static class PermissionService
    {
        // PermissionMap: role → permission đọc từ DB, có cache. Chỉ chỗ này biết tên role.
        public static bool Can(IPrincipal user, string permission) =>
            PermissionMap.For(user).Contains(permission);

        // Luật trên object: maker-checker
        public static bool CanApprove(IPrincipal user, Payout payout) =>
            Can(user, "payout.approve") && payout.CreatedBy != user.Identity.Name;
    }
}
```

```csharp [Approve.aspx.cs: nút]
protected void Page_Load(object sender, EventArgs e)
{
    btnApprove.Visible = PermissionService.Can(User, "payout.approve");   // chỉ là UI
}

protected void btnApprove_Click(object sender, EventArgs e)
{
    Payout payout = _repo.GetForTenant(PayoutId, CurrentTenantId);       // lọc tenant
    if (payout == null) { Response.StatusCode = 404; return; }
    if (!PermissionService.CanApprove(User, payout)) { Response.StatusCode = 403; return; }

    payout.Approve(User.Identity.Name);
    _repo.Save(payout);
}
```

:::

::: details Câu hỏi thường gặp
- Is hiding a button enough for authorization?
- Ẩn nút theo role có đủ bảo mật không?
- How do you centralize permission checks in Web Forms?
- Kiểm maker-checker trong Web Forms ở đâu?
:::

### Map phân quyền Web Forms sang ASP.NET Core {#webforms-to-core}

**Mỗi mảnh ở trên có đúng một chỗ tương ứng trong Core; khác biệt chính là Core đã làm sẵn cách 3 (attribute + module) và tách sẵn 401/403.**

- **Dựng danh tính**: Web Forms dùng `FormsAuthenticationModule`, cookie `.ASPXAUTH`. Core dùng `UseAuthentication`: Cookie hoặc [JwtBearer](/aspnet-core/authentication-jwt#per-request).
- **Nạp role, permission**: Web Forms dùng `Application_PostAuthenticateRequest`, `RoleProvider`. Core dùng `IClaimsTransformation` ([trade-off](#trade-offs)).
- **Mặc định chặn**: Web Forms dùng `<deny users="?" />` ở web.config gốc. Core dùng [FallbackPolicy](#deny-by-default).
- **Trang public**: Web Forms dùng `<location path="Login.aspx">` + `allow users="*"`. Core dùng `[AllowAnonymous]`.
- **Luật theo page/action**: Web Forms dùng `<location>` theo folder; attribute + `IHttpModule` tự viết. Core dùng `[Authorize(Policy)]` + `UseAuthorization` ([luồng](#flow)).
- **Nơi chứa luật**: Web Forms dùng `PermissionService`. Core dùng policy + [AuthorizationHandler](#requirements).
- **Luật trên object**: Web Forms dùng `CanApprove(User, payout)` trong click handler. Core dùng [`AuthorizeAsync(User, payout, requirement)`](#resource-based).
- **Ẩn nút**: Web Forms dùng `btn.Visible = Can(...)`. Core: UI hỏi quyền để ẩn; API vẫn kiểm.
- **Thiếu quyền**: Web Forms trả 401 → redirect login. Core trả 403 (forbid).

::: details Câu hỏi thường gặp
- How do Web Forms authorization pieces map to ASP.NET Core?
- FallbackPolicy tương ứng với gì trong Web Forms?
- What replaces Application_PostAuthenticateRequest in ASP.NET Core?
- `[AllowAnonymous]` tương ứng với gì trong web.config?
:::

### Tái dùng PermissionService cũ bằng một AuthorizationHandler {#reuse-permission-service}

**Nếu đã gom luật vào `PermissionService`, sang Core không phải viết lại luật: một handler chung gọi chính service đó.** Nếu đã gom luật vào `PermissionService` (cách 4), sang Core không phải viết lại luật: một handler chung gọi chính service đó. Chỉ cần đổi `static` thành interface để inject được, và nhận `IPrincipal` hoặc `ClaimsPrincipal`, kiểu có ở cả .NET Framework lẫn .NET (từ .NET Framework 4.5, `GenericPrincipal` kế thừa `ClaimsPrincipal`).

::: code-group

```csharp [PermissionHandler.cs]
using Microsoft.AspNetCore.Authorization;

namespace PayoutHub.Api.Authorization;

public sealed class PermissionRequirement(string permission) : IAuthorizationRequirement
{
    public string Permission { get; } = permission;
}

// IPermissionService: chính PermissionService cũ, chuyển vào class library dùng chung
public sealed class PermissionHandler(IPermissionService perms)
    : AuthorizationHandler<PermissionRequirement>
{
    protected override Task HandleRequirementAsync(
        AuthorizationHandlerContext context, PermissionRequirement requirement)
    {
        if (perms.Can(context.User, requirement.Permission))
            context.Succeed(requirement);

        return Task.CompletedTask;
    }
}
```

```csharp [Program.cs]
builder.Services.AddAuthorizationBuilder()
    .AddPolicy("payout.approve", p => p.AddRequirements(new PermissionRequirement("payout.approve")));

builder.Services.AddScoped<IPermissionService, PermissionService>();
builder.Services.AddScoped<IAuthorizationHandler, PermissionHandler>();

// Controller: [Authorize(Policy = "payout.approve")] thay cho [RequiresPermission("payout.approve")]
```

:::

Nhiều permission thì không đăng ký từng policy bằng tay mà dùng `IAuthorizationPolicyProvider` dựng policy từ tên ([trade-off](#trade-offs)).

::: details Câu hỏi thường gặp
- Can you reuse an existing permission service in ASP.NET Core authorization?
- Dùng lại PermissionService của Web Forms trong Core thế nào?
- How do you write a permission-based authorization handler?
- Có nhiều permission thì đăng ký policy thế nào?
:::

### Các bước migrate phân quyền từ Web Forms sang Core {#webforms-migration-steps}

**Đổi chỗ đặt luật trước, đổi framework sau.** Nếu luật còn nằm trong `if` của từng page thì migrate nghĩa là chép N cái `if` sang N action, và quên một cái là hở ở bản mới; gom lại trước thì bước migrate chỉ còn là nối dây.

```mermaid
flowchart LR
    A["Bước 1 · Kiểm kê<br/>ma trận page × permission"] --> B["Bước 2 · Gom luật trong Web Forms<br/>PermissionService (netstandard2.0)"]
    B --> C["Bước 3 · App Core đứng trước (YARP)<br/>handler gọi cùng service"]
    C --> D["Bước 4 · Chuyển từng page<br/>test mỗi endpoint, xoá ở app cũ"]
```

- **Bước 1**: grep mọi `IsInRole`, `<location>`, `Visible =` theo role, lập bảng page × permission. Bảng này vừa là spec, vừa là danh sách test.
- **Bước 2**: thay từng `if` bằng `PermissionService.Can(...)`, chuyển service vào class library `netstandard2.0` để cả app cũ (.NET Framework 4.8) lẫn app mới (.NET) cùng reference. Bước này chạy được ngay trên Web Forms, chưa cần Core.
- **Bước 3–4**: app Core đứng trước, <T>YARP</T> chuyển route chưa migrate về app cũ ([chạy song song](/dotnet/framework-vs-core#side-by-side)). Đăng nhập dùng chung nhờ System.Web adapters remote authentication, hoặc đưa cả hai app về cùng một IdP. Mỗi page chuyển sang có integration test "đúng quyền 200, sai quyền 403, chưa đăng nhập 401", rồi mới xoá ở app cũ.

::: warning Bẫy
**Hai app chạy song song phải đọc chung một nguồn luật.** Chép bảng quyền sang app mới thì sau vài tháng hai bên lệch nhau: cùng một user, trang cũ cho, trang mới chặn (hoặc ngược lại).
:::

::: details Câu hỏi thường gặp
- What are the steps to migrate authorization from Web Forms to ASP.NET Core?
- Migrate phân quyền từ Web Forms sang Core theo thứ tự nào?
- How do you run the old and new apps side by side during migration?
- Vì sao phải gom luật trước rồi mới đổi framework?
:::

## Câu hỏi phỏng vấn về authorization {#interview}

### Authentication và authorization khác nhau thế nào? <Badge type="warning" text="hay bị hỏi" /> {#authn-vs-authz}

::: tip Trả lời nhanh
Authentication = **bạn là ai**: kiểm token, dựng `HttpContext.User`, không dựng được và endpoint cần danh tính → 401. Authorization = **bạn được làm gì**: đánh giá policy trên `User`, đã biết là ai mà không đủ quyền → 403. Authentication đứng trước. Authorization có hai mức: function-level (role, policy trên endpoint) và object-level (payout này có phải của bạn). Xem [luồng](#flow), [resource-based](#resource-based).
:::

::: details Câu trả lời mẫu (English)
- AuthN = who you are. JwtBearer validates the token, builds the `ClaimsPrincipal` on `HttpContext.User`.
- AuthZ = what you may do. `UseAuthorization` evaluates the endpoint's policy against `User`.
- Failure codes: no identity → 401 (challenge), identity but not allowed → 403 (forbid).
- Order: `UseRouting` → `UseAuthentication` → `UseAuthorization`.
- Two levels: function-level, the `CanApprovePayout` policy; object-level, the payout must be in the caller's tenant and not created by them. Missing the second one is IDOR.
:::

::: warning Bẫy & follow-up
**"Token sai thì JwtBearer trả 401 luôn à?"** Không. Nó để `User` ẩn danh; 401 chỉ sinh ra ở bước authorization khi endpoint cần danh tính. Xem [bước 5](#step-5).

**"Token hết hạn thì 401 hay 403?"** 401: danh tính không còn hợp lệ, client lấy token mới là hết lỗi.

**"Payout của công ty khác thì trả 403 hay 404?"** 404: 403 xác nhận id có tồn tại.
:::

::: details Câu hỏi thường gặp
- What is the difference between authentication and authorization?
- Authentication và authorization khác nhau thế nào?
- When do you get 401 vs 403?
- Token hết hạn thì 401 hay 403?
:::

### Role-based, claims-based và policy-based authorization khác nhau thế nào? {#role-vs-policy}

::: tip Trả lời nhanh
Cùng một cơ chế: `[Authorize(Roles = "Finance")]` là một policy không tên chứa một requirement về role; `RequireClaim` là requirement về claim. Policy-based là cách gọi chung: policy có tên gồm nhiều requirement, mỗi requirement được handler kiểm. Dùng policy có tên để luật nằm một chỗ và để viết được luật tuỳ ý bằng handler. Xem [bậc thang](#evolution), [requirement và handler](#requirements).
:::

::: details Câu trả lời mẫu (English)
- Under the hood they're all policies: a policy is a list of requirements.
- `Roles = "Finance"` → one roles requirement. `RequireClaim` → one claims requirement.
- Named policies keep the rule in one place; controllers only reference the name.
- Custom logic → my own requirement + `AuthorizationHandler`, e.g. block suspended users.
- Rule: every requirement needs one `Succeed`, any `Fail()` vetoes.
:::

::: warning Bẫy & follow-up
**"Quên đăng ký handler thì sao?"** Không exception: requirement còn treo, mọi người nhận 403.

**"Role có trong token mà vẫn 403?"** Thường là claim type sau khi tắt `MapInboundClaims`. Xem [Authentication: claim thành User](/aspnet-core/authentication-jwt#step-2).
:::

::: details Câu hỏi thường gặp
- Role-based vs claims-based vs policy-based authorization?
- Role-based, claims-based, policy-based khác nhau thế nào?
- What is a policy in ASP.NET Core authorization?
- Khi nào dùng policy có tên?
:::

### Hai `[Authorize]` trên một action là AND hay OR? {#multiple-authorize}

::: tip Trả lời nhanh
AND: middleware ghép mọi attribute (class + action) thành một policy, policy cần mọi requirement. `Roles = "Finance,Admin"` là OR vì là một requirement chấp nhận bất kỳ role nào. Muốn OR giữa hai policy thì viết policy mới với `RequireAssertion` hoặc handler. Xem [AND hay OR](#and-or).
:::

::: details Câu hỏi thường gặp
- Two `[Authorize]` attributes on one action: AND or OR?
- Hai `[Authorize]` trên một action là AND hay OR?
- How do you express OR between two policies?
- `Roles = "A,B"` là AND hay OR?
:::

### Làm sao chặn "chỉ duyệt payout của công ty mình, không tự duyệt payout mình tạo"? <Badge type="warning" text="câu senior" /> {#resource-based-question}

::: tip Trả lời nhanh
Attribute chạy trước khi có object, nên kiểm trong action sau khi load. Tenant: lọc query theo `tenant_id` lấy từ token (hoặc EF global query filter), không thấy → 404. Maker-checker: resource-based authorization, `IAuthorizationService.AuthorizeAsync(User, payout, requirement)` với `AuthorizationHandler<TRequirement, Payout>`, thua → `Forbid()` (403). Xem [resource-based](#resource-based).
:::

::: details Câu trả lời mẫu (English)
- Policies on attributes run before the action loads data, so they can't see the payout.
- Tenant isolation: tenant id from the token, filter every query (global query filter), foreign id → 404.
- Business rules on the object, like maker-checker: resource-based authorization with `IAuthorizationService` and a handler that receives the `Payout`, failure → 403.
- Test it: integration test calling another tenant's id.
:::

::: details Câu hỏi thường gặp
- How do you prevent users from approving their own payouts or other tenants' payouts?
- Làm sao chặn duyệt payout của công ty khác?
- How do you implement maker-checker with resource-based authorization?
- Tenant khác thì trả 403 hay 404?
:::

### Làm sao bảo đảm không endpoint nào quên `[Authorize]`? {#deny-by-default-question}

::: tip Trả lời nhanh
Mặc định endpoint không attribute là public vì FallbackPolicy = `null`. Đặt `FallbackPolicy = RequireAuthenticatedUser()`, endpoint public ghi rõ `[AllowAnonymous]` (deny by default). Thêm test duyệt mọi endpoint qua `EndpointDataSource` kiểm có metadata authorize hoặc allow-anonymous. Xem [deny by default](#deny-by-default).
:::

::: warning Bẫy & follow-up
**"DefaultPolicy với FallbackPolicy khác gì?"** Default cho `[Authorize]` không tham số; Fallback cho endpoint không có attribute nào.
:::

::: details Câu hỏi thường gặp
- How do you ensure no endpoint forgets `[Authorize]`?
- Làm sao bảo đảm không endpoint nào quên `[Authorize]`?
- What is FallbackPolicy?
- DefaultPolicy và FallbackPolicy khác gì?
:::

### App Web Forms phân quyền bằng `if` rải khắp page. Bạn migrate sang .NET Core thế nào? <Badge type="warning" text="câu migration" /> {#webforms-authz-migration}

::: tip Trả lời nhanh
Gom luật trước, đổi framework sau. Kiểm kê page × permission; trong Web Forms thay các `if` bằng một `PermissionService` (class library `netstandard2.0`), mặc định chặn bằng `<deny users="?" />`, luật theo page bằng attribute + `IHttpModule`. Sang Core: `[Authorize(Policy)]` + FallbackPolicy, `AuthorizationHandler` gọi cùng service, `IClaimsTransformation` thay `PostAuthenticateRequest`, luật trên object dùng resource-based. Chạy song song bằng YARP, đăng nhập chung bằng System.Web adapters, mỗi page chuyển sang có test 200/401/403. Xem [Từ Web Forms sang Core](#webforms).
:::

::: details Câu trả lời mẫu (English)
- Same three slots in both: build identity per request, check rules before the page/action runs, keep rules in one place.
- Web Forms: Forms auth + roles loaded in `PostAuthenticateRequest`; `<deny users="?"/>` as deny by default; page attribute read by an `IHttpModule` in `PreRequestHandlerExecute`; one `PermissionService`.
- Migration order: inventory page × permission → centralize rules in Web Forms first → shared `netstandard2.0` library.
- Core: `[Authorize(Policy)]` + FallbackPolicy, a `PermissionHandler` calling the same service, `IClaimsTransformation` for roles, resource-based for maker-checker.
- Strangler with YARP, shared login via System.Web adapters, integration tests per endpoint (200 / 401 / 403).
:::

::: warning Bẫy & follow-up
**"Ẩn nút theo role là đủ chưa?"** Chưa: click handler hoặc API vẫn phải kiểm, ẩn nút chỉ là giao diện.

**"Web Forms trả 403 thế nào?"** Mặc định không: UrlAuthorization trả 401 và Forms auth đổi thành redirect login. Muốn 403 thật thì tự set trong module, như [cách 3](#wf-module).
:::

::: details Câu hỏi thường gặp
- How would you migrate a Web Forms app with scattered role checks to ASP.NET Core?
- Migrate phân quyền Web Forms sang .NET Core thế nào?
- How do you run Web Forms and ASP.NET Core side by side?
- Ẩn nút theo role có đủ không?
:::

## Tự kiểm tra: authorization trong ASP.NET Core {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Đổi `app.UseAuthorization()` lên trước `app.UseAuthentication()`. Chuyện gì xảy ra, vì sao?

   ::: details Đáp án
   Lúc kiểm quyền `User` chưa được dựng nên ẩn danh: mọi endpoint có `[Authorize]` trả 401, kể cả khi token đúng. Endpoint không có attribute vẫn chạy. Xem [bước 2](#step-2).
   :::

2. Class có `[Authorize(Roles = "Finance")]`, action có `[Authorize(Roles = "Admin")]`. User chỉ có role Finance gọi action đó nhận gì?

   ::: details Đáp án
   403: hai attribute ghép thành một policy có hai requirement, cả hai phải thoả. Xem [AND hay OR](#and-or).
   :::

3. Vì sao không kiểm maker-checker bằng một policy trên attribute?

   ::: details Đáp án
   Vì policy trên attribute được đánh giá trước khi action load payout, nên không biết `CreatedBy`. Phải gọi `AuthorizeAsync(User, payout, ...)` sau khi load. Xem [resource-based](#resource-based).
   :::

4. Thêm handler mới nhưng quên `AddScoped<IAuthorizationHandler, ...>`. Lỗi gì hiện ra?

   ::: details Đáp án
   Không có exception: requirement không ai xử lý nên còn treo, policy thua, user đã đăng nhập nhận 403. Xem [mục 4](#requirements).
   :::

5. User Finance đã đăng nhập mở trang Admin trong Web Forms và bị đưa về trang login. Vì sao? Core khác gì?

   ::: details Đáp án
   `UrlAuthorizationModule` từ chối bằng 401, `FormsAuthenticationModule` đổi mọi 401 thành redirect về `loginUrl`, không phân biệt chưa đăng nhập với thiếu quyền. Core tách challenge (chưa đăng nhập) và forbid (thiếu quyền → `AccessDeniedPath` với cookie, 403 với JWT). Xem [hai pipeline](#webforms-pipeline).
   :::
