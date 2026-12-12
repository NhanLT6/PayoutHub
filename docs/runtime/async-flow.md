---
title: "Async từ nút bấm tới database"
description: "Một request Approve payout đi qua từng tầng, từ browser tới SQL Server và quay về, giải thích từng keyword async tại chỗ."
---

# Async từ nút bấm tới database

Trang này đi theo **một** request thật từ đầu tới cuối. Mỗi keyword (<T>thread</T>, <T>thread pool</T>, <T>Task</T>, <T>awaiter</T>, <T>state machine</T>, <T>continuation</T>, <T>SynchronizationContext</T>...) là một thuật ngữ có **gạch chấm**: rê chuột để xem nhanh, bấm để ghim card. Đọc xong trang này rồi mới quay lại [Async & Concurrency](/runtime/async) để luyện câu phỏng vấn.

## Kịch bản: request Approve payout đi qua async {#scenario}

**Cả trang đi theo một request: user Finance bấm Approve payout 42, front end gọi `fetch`, action backend có hai `await` (đọc DB, ghi DB) với một bước CPU ở giữa.**

Người dùng Finance bấm nút **Approve** trên một payout. Front end gọi:

```js
const res = await fetch('/payouts/42/approve', { method: 'POST' })
```

Backend có action:

```csharp
[HttpPost("{id:int}/approve")]
public async Task<IActionResult> Approve(int id, CancellationToken ct)
{
    var payout = await db.Payouts.FindAsync([id], ct);      // await #1: đọc DB
    payout!.Approve();                                        // CPU, rất nhanh
    await db.SaveChangesAsync(ct);                            // await #2: ghi DB
    return NoContent();
}
```

Theo dõi hai thứ ở cột trái của mỗi bước: **tầng** đang xử lý (màu) và **thread nào** đang bận vì request này. Chip <span style="color: var(--vp-c-warning-1)">cam</span> = có một thread đang bị chiếm. Chip <span style="color: var(--vp-c-green-1)">xanh</span> = không thread nào của app bị chiếm.

::: details Câu hỏi thường gặp
- What happens step by step when a user clicks a button that calls an async API?
- Một request async đi từ nút bấm tới database như thế nào?
- Walk me through an async request in ASP.NET Core.
- Action Approve có mấy chỗ `await`, chỗ nào là việc CPU?
:::

## Luồng đầy đủ của một request async, từ browser tới SQL Server {#flow}

**UI chỉ đơ khi thread vẽ UI bị chặn; ở server, async không làm request nhanh hơn mà giúp thread về pool trong lúc chờ DB, nên server chịu được nhiều request hơn.** Luồng có 15 bước, chia thành các mục con bên dưới.

::: tip Đọc luồng bằng một câu: UI chỉ đơ khi thread vẽ UI bị chặn
- **Hai máy, hai bộ giống nhau.** Browser có `Promise` + async function bị cất dở + event loop (**một** thread). Server có `Task` + <T>state machine</T> + <T>thread pool</T> (nhiều thread). Bên nào gặp `await` cũng nhả thread rồi chạy tiếp khi có "chuông" báo.
- **Server sync hay async không làm UI đơ**, vì code server không chạm được JS thread trên máy user (bước 1, 15). Thay `await FindAsync` bằng `Find()`: user vẫn thấy spinner y như cũ, nhưng Thread #7 **đứng chờ** suốt bước 8–10 thay vì về pool. Nhiều request chậm cùng lúc thì pool cạn: [starvation](/runtime/async#deadlock). Async ở server mua **sức chứa**, không mua tốc độ.
- **Không có bước "server báo web".** Response đi ngược về trên **chính kết nối TCP** của request (bước 14). Việc quá lâu thì trả `202` rồi để client hỏi lại hoặc nhận đẩy qua WebSocket/SignalR.

"UI đơ" thật sự xảy ra ở app desktop (WinForms/WPF): code xử lý click chạy **trên UI thread**, gọi sync là chặn chính thread vẽ cửa sổ.
:::

::: details Câu hỏi thường gặp
- Does a synchronous server call freeze the browser UI?
- Server viết sync thì UI trên browser có bị đơ không?
- What does async buy you on the server: speed or capacity?
- Async ở server giúp gì: nhanh hơn hay chịu tải hơn?
- Server có "báo" lại cho web khi xong việc không?
:::

### Bước 1–2: browser gửi request mà không chặn UI thread {#steps-browser}

**`fetch` không chờ server mà trả về ngay một Promise, nên UI thread của tab được nhả ra trong lúc request đi trên mạng.**

::: details Câu hỏi thường gặp
- What does `fetch` return and why doesn't it block the UI?
- `fetch` trả về gì, vì sao spinner vẫn quay?
- What is the browser event loop?
- Lúc request đang đi trên mạng thì .NET có ai chờ không?
:::

<FlowStep :n="1" title="User bấm Approve" layer="Browser" thread="UI thread (JS)" icon="click" tone="busy">

Browser gọi event handler JavaScript trên **UI thread** của tab. Mỗi tab chỉ có **một** thread chạy JS.

`fetch(...)` không chờ server. Nó gửi yêu cầu cho tầng network của browser rồi **trả về ngay một <T>Promise</T>**: một object nghĩa là "kết quả sẽ có sau".

Handler chạy tới `await` thì dừng, UI thread rảnh. Nhờ vậy spinner trên nút vẫn quay, user vẫn cuộn trang được. Phần còn lại của handler được xếp vào hàng đợi của <T>event loop</T>; **.NET làm đúng ý tưởng này**, chỉ khác là có nhiều thread.

</FlowStep>

<FlowStep :n="2" title="Request đi trên mạng" layer="Network" thread="không có thread" icon="network" tone="free">

Các byte của HTTP request đi qua mạng tới server. Mất vài ms tới vài chục ms.

Phía .NET **chưa có ai chờ** request này: server còn chưa biết nó tồn tại.

</FlowStep>

### Bước 3: OS nhận kết nối, các lớp chặn trước Kestrel {#step-kestrel}

**Kestrel không dựng thread ngồi canh từng socket mà dùng async I/O của OS (IOCP trên Windows, epoll trên Linux); khi có dữ liệu, runtime đưa việc vào hàng đợi của thread pool.** Trước Kestrel, request còn đi qua router/NAT, OS firewall, kernel, reverse proxy/WAF; sau đó là auth middleware và validation.

::: details Câu hỏi thường gặp
- How does Kestrel receive a request without a thread per connection?
- Kestrel nhận request thế nào mà không cần một thread cho mỗi socket?
- What is the difference between connection refused and timeout?
- Request đi qua những lớp chặn nào trước khi tới code?
- What are IOCP and epoll?
:::

<FlowStep :n="3" title="OS nhận kết nối, báo cho Kestrel" layer="Kestrel" thread="không có thread" icon="gate" tone="free">

<T>Kestrel</T> là web server có sẵn trong ASP.NET Core. Card mạng nhận byte, **kernel của OS** gom thành dữ liệu của socket.

Kestrel không dựng một thread ngồi canh từng socket. Nó dùng cơ chế **async I/O của OS**: "khi socket này có dữ liệu thì báo tôi".

- Windows: <T>IOCP</T>.
- Linux: <T>epoll</T>.

Khi OS báo, runtime đưa việc "xử lý dữ liệu vừa tới" vào hàng đợi của <T>thread pool</T>: nhóm <T>thread</T> tạo sẵn và dùng lại, thread nào rảnh thì lấy việc ra chạy.

::: info Lớp chặn trước Kestrel
Request phải qua nhiều lớp trước khi tới code, mỗi lớp chặn một kiểu:

1. **Router / <T>NAT</T> / <T>security group</T>**: chỉ cho traffic tới IP + port được mở.
2. **OS firewall**: luật cho phép / chặn theo port, IP, chương trình.
3. **Kernel**: chỉ giao kết nối cho process đang **listen** trên port đó. Không ai listen → **connection refused**.
4. **<T>Reverse proxy</T> / <T>WAF</T>** (nếu có): chặn pattern tấn công phổ biến, rate limit.
5. **Kestrel**: <T>TLS</T>, giới hạn kích thước request, số kết nối, timeout.
6. **<T>AuthN</T> / <T>AuthZ</T> middleware**: bạn là ai, bạn được làm gì.
7. **Input validation**: dữ liệu có hợp lệ không.

**Dễ nhầm:** firewall quyết định **ai tới được port nào**, không biết nội dung request có độc hại không. Qua được firewall không có nghĩa là đáng tin: **không bao giờ tin input của client**.

**PayoutHub:** endpoint Approve thì ai cũng gọi tới được, nhưng khi đã có auth, request thiếu <T>JWT</T> có role Finance sẽ nhận **401 / 403**. Webhook từ FakeBank được verify bằng <T>HMAC</T>.

**<T>IDOR</T>:** mọi lớp trên đều cho qua, chỉ code kiểm tra "object này có phải của bạn" mới chặn được.

Đi lại cả luồng này dưới góc nhìn bảo mật, từng lớp một: [Bảo mật API: một request đi qua những lớp nào](/aspnet-core/api-security).
:::

::: details Chi tiết từng lớp
- **NAT và security group:** router chỉ có một IP public nên từ ngoài vào máy bên trong cần luật port forwarding; security group là firewall của cloud, vd "port 443 mở cho mọi nơi, port 1433 của SQL Server chỉ mở cho máy chạy app".
- **OS firewall** (Windows Defender Firewall, `nftables` / `iptables` trên Linux): lọc theo port, IP, chương trình. Đây là lý do lần đầu chạy app, Windows hỏi "Allow access?".
- **Kernel và listen:** khi app khởi động, Kestrel **bind + listen** trên port (vd 5000). Kết nối tới một port không ai listen bị kernel từ chối ngay → **connection refused**. Bị firewall chặn thì gói thường bị bỏ im lặng → **timeout**. Phân biệt được hai lỗi này giúp debug: refused = app chưa chạy hoặc sai port; timeout = bị chặn trên đường.
- **Reverse proxy** (nginx, YARP, Azure Application Gateway...) đứng trước Kestrel, nhận HTTPS từ internet rồi chuyển vào. **WAF** hiểu HTTP: soi URL, header, body tìm pattern <T>SQLi</T>, <T>XSS</T>. Bắt được kiểu tấn công phổ biến, **không thay được** validation trong code.
- **Kestrel:** giải mã TLS nếu không có proxy làm thay. `KestrelServerLimits` có `MaxRequestBodySize` (mặc định khoảng 28,6 MB), `MaxConcurrentConnections`, `RequestHeadersTimeout`... để chống request khổng lồ hoặc client cố tình gửi thật chậm.
- **AuthN / AuthZ:** `UseAuthentication` đọc JWT để biết user là ai (thiếu hoặc sai → **401**). `UseAuthorization` + `[Authorize(Roles = "Finance")]` quyết định có được làm không (không đủ quyền → **403**). Xem [Authorization](/aspnet-core/authorization#flow).
- **Validation:** `[ApiController]` tự trả **400** khi model không hợp lệ; rule nghiệp vụ (payout đã Approved thì không approve lại) nằm trong domain. Mọi thứ client gửi lên (id, số tiền, status) đều có thể đã bị sửa.
:::

</FlowStep>

### Bước 4–6: pool thread chạy pipeline và code tới FindAsync {#steps-sync-part}

**Method `async` không chạy trên thread mới: Thread #7 chạy pipeline, model binding và code của bạn đồng bộ cho tới `await` đầu tiên gặp việc chưa xong.** `FindAsync` gửi SQL đi, đăng ký async read trên socket, rồi trả về một Task chưa hoàn thành (không phải thread).

::: details Câu hỏi thường gặp
- Does an async method run on a new thread?
- Method async có chạy trên thread mới không?
- What does `FindAsync` return before the database answers?
- Task có phải là thread không?
:::

<FlowStep :n="4" title="Pipeline và model binding" layer="ASP.NET Core" thread="Thread #7" icon="pipeline" tone="busy">

Một worker rảnh của thread pool, gọi là **Thread #7**, nhận việc. Từ đây Thread #7 đang bận vì request này.

Thread #7 chạy lần lượt:

1. Parse HTTP request, tạo `HttpContext`.
2. <T>Middleware pipeline</T>: logging, exception handling, auth, routing...
3. Tạo <T>DI scope</T> cho request, tạo controller, inject <T>DbContext</T>.
4. <T>Model binding</T>: lấy `id = 42` từ route, `ct` = token bị huỷ khi client đóng kết nối.
5. Gọi `Approve(42, ct)`.

</FlowStep>

<FlowStep :n="5" title="Code của bạn chạy đồng bộ" layer="Your code" thread="Thread #7" icon="sync" tone="busy">

Điểm hay bị hiểu sai: method `async` **không** chạy trên thread mới. Nó chạy **đồng bộ trên Thread #7** cho tới `await` đầu tiên gặp một việc **chưa xong**.

`async` không tạo thread. Nó chỉ cho phép method **tạm dừng** ở `await`.

Ghi nhớ chỗ này: biến local (`id`, `ct`, `payout`) nằm trên <T>stack</T> của thread, mà stack frame sẽ bị bỏ khi method return. Object thì nằm trên <T>heap</T> và được <T>GC</T> dọn khi hết người tham chiếu (xem [stack vs heap](/runtime/memory#value-vs-reference)). Bước 8 cần giải quyết đúng vấn đề đó.

</FlowStep>

<FlowStep :n="6" title="FindAsync gửi SQL đi" layer="EF Core" thread="Thread #7" icon="query" tone="busy">

Vẫn trên Thread #7:

1. <T>EF Core</T> kiểm tra cache của DbContext. Chưa có entity 42, nên dịch thành SQL: `SELECT ... FROM Payouts WHERE Id = @p0`.
2. <T>SqlClient</T> (driver của SQL Server) mượn connection từ <T>connection pool</T>, **ghi** request vào socket TCP.
3. SqlClient bắt đầu một **async read** trên socket: "khi có byte trả về thì báo tôi" (lại là IOCP/epoll).
4. Chưa có kết quả, nên `FindAsync` trả về ngay một **<T>Task</T> chưa hoàn thành**: đại diện cho việc "sẽ xong sau", **không phải thread**, nên chờ DB không chiếm thread nào. (`FindAsync` thật ra trả <T>ValueTask</T>, ý tưởng giống hệt.)

</FlowStep>

### Bước 7: await được compiler dịch thành awaiter và state machine {#step-await}

**Compiler viết lại method async thành một state machine (struct có field `state` và `MoveNext()`), và `await` thành các lời gọi `IsCompleted`, `OnCompleted`, `GetResult` trên awaiter.** Nếu Task đã xong sẵn thì đi fast path, chạy tiếp ngay trên cùng thread.

::: details Câu hỏi thường gặp
- How does the compiler implement async/await?
- Compiler dịch `await` thành gì?
- What is the async state machine?
- Fast path của await là gì?
- Biến local của method async được giữ ở đâu?
:::

<FlowStep :n="7" title="Gặp await: awaiter và state machine" layer="Your code" thread="Thread #7" icon="state" tone="busy">

`await` không phải phép màu. Compiler dịch nó thành vài lời gọi trên <T>awaiter</T> (`IsCompleted`, `OnCompleted`, `GetResult`), và viết lại cả method thành một <T>state machine</T>: struct có field `state` và method `MoveNext()`. Tham số và biến local trở thành field của struct.

Code compiler sinh cho `Approve`, **đơn giản hoá** (không phải code thật):

```csharp
struct ApproveStateMachine : IAsyncStateMachine
{
    public int state = -1;           // -1: chưa dừng ở đâu; 0: dừng ở await #1; 1: dừng ở await #2
    public AsyncTaskMethodBuilder<IActionResult> builder;  // tạo và hoàn thành Task trả cho caller
    public PayoutsController self;   // tham số + this → field
    public int id;
    public CancellationToken ct;
    Payout? payout;                  // biến local → field
    ValueTaskAwaiter<Payout?> a1;
    TaskAwaiter<int> a2;

    public void MoveNext()
    {
        try
        {
            switch (state)
            {
                case -1:
                    a1 = self.db.Payouts.FindAsync([id], ct).GetAwaiter();
                    if (!a1.IsCompleted)
                    {
                        state = 0;
                        builder.AwaitUnsafeOnCompleted(ref a1, ref this); // đăng ký continuation
                        return;                                         // nhả thread
                    }
                    goto case 0;                                        // fast path: chạy tiếp luôn
                case 0:
                    payout = a1.GetResult();
                    payout!.Approve();
                    a2 = self.db.SaveChangesAsync(ct).GetAwaiter();
                    if (!a2.IsCompleted)
                    {
                        state = 1;
                        builder.AwaitUnsafeOnCompleted(ref a2, ref this);
                        return;
                    }
                    goto case 1;
                case 1:
                    a2.GetResult();
                    builder.SetResult(self.NoContent());                // Task của caller: xong
                    return;
            }
        }
        catch (Exception ex) { builder.SetException(ex); }              // Task của caller: lỗi
    }
}
```

<T>Fast path</T>: nếu `IsCompleted` đã là `true` (ví dụ entity 42 đã có sẵn trong DbContext), code chạy tiếp ngay trên Thread #7, **không dừng, không đổi thread**. Lần này DB chưa trả lời, nên đi nhánh chậm.

</FlowStep>

### Bước 8–10: method return, Thread #7 về pool trong lúc DB chạy {#steps-release}

**Ở `await` đầu tiên phải dừng, state machine được đưa lên heap, continuation được đăng ký, method trả Task chưa xong, và Thread #7 về pool; trong lúc SQL Server chạy query, không thread nào của app chờ request này.** Hình timeline bên dưới cho thấy Thread #7 bận tới `FindAsync`, khoảng chờ SQL không có thread, rồi Thread #12 chạy phần còn lại.

::: details Câu hỏi thường gặp
- What happens to the thread while awaiting a database call?
- Trong lúc chờ DB thì thread đi đâu?
- Why is the state machine boxed to the heap?
- Có thread nào chờ SQL Server trả lời không?
- How does the OS tell .NET that the I/O has completed?
:::

<FlowStep :n="8" title="Method return, Thread #7 về pool" layer="Your code" thread="không có thread" icon="release" tone="free">

Đây là **bước quan trọng nhất** của cả trang.

1. **Đưa state machine lên heap.** Stack frame của `Approve` sắp bị bỏ. Lần đầu phải dừng, runtime copy state machine (cùng `id`, `ct`, `payout`...) thành một object trên **heap** ("box"). Biến local sống sót nhờ vậy.
2. **Đăng ký continuation.** Gắn vào Task của `FindAsync`: "khi xong thì gọi `MoveNext()` của state machine này".
3. **Return.** `Approve` trả về một `Task<IActionResult>` **chưa xong** cho MVC; MVC trả Task của nó cho Kestrel. Cả chuỗi chỉ còn lại "Task + callback" nằm trên heap.
4. **Thread #7 quay về thread pool** và đi phục vụ request khác.

<T>Continuation</T> ở đây chính là lời gọi `MoveNext()` lần nữa, với `state = 0`.

Trong lúc DB đang chạy query: **không có thread nào** của app ngồi chờ request này. Chỉ có vài object trên heap, và OS giữ một yêu cầu đọc socket đang chờ.

</FlowStep>

<Timeline :duration="12" :markers="[{ at: 7.5, text: 'SQL trả lời' }]" :lanes="[{ label: 'Thread #7', sub: 'pool thread', segments: [{ from: 0, to: 3, text: 'pipeline + action → FindAsync', kind: 'busy' }, { from: 3, to: 12, text: 'về pool → phục vụ request khác …', kind: 'free' }] }, { label: 'không thread', sub: 'chỉ có Task trên heap', segments: [{ from: 3, to: 7.5, text: 'chờ SQL Server (I/O)', kind: 'io' }] }, { label: 'Thread #12', sub: 'pool thread', segments: [{ from: 7.5, to: 12, text: 'MoveNext: Approve(), SaveChangesAsync …', kind: 'busy' }] }]" caption="Cam = thread đang bận vì request này. Xanh = thread rảnh, đi làm việc khác. Khung nét đứt = đang chờ I/O mà không thread nào bị giữ." />

<FlowStep :n="9" title="SQL Server chạy query" layer="SQL Server" thread="không có thread" icon="dbwork" tone="free">

SQL Server là **process khác**, thường ở máy khác. Nó dùng thread **của nó** để parse, lập plan, đọc page từ buffer pool hoặc đĩa.

Những thread đó **không phải** thread của app. Phía app: 0 thread bận cho request này, dù query mất 5 ms hay 5 giây.

</FlowStep>

<FlowStep :n="10" title="Kết quả về, OS báo cho .NET" layer="OS kernel" thread="không có thread" icon="bell" tone="free">

Byte kết quả về card mạng → kernel đưa vào buffer của socket → hoàn thành yêu cầu đọc đã đăng ký ở bước 6.

OS báo cho .NET qua **IOCP** (Windows) hoặc **epoll** (Linux). Runtime nhận tín hiệu và **xếp một việc vào hàng đợi của thread pool**: "chạy tiếp SqlClient cho socket này".

</FlowStep>

### Bước 11–12: continuation chạy trên một pool thread bất kỳ {#steps-continuation}

**Khi DB trả lời, một pool thread rảnh (có thể khác Thread #7) gọi `MoveNext()` chạy tiếp sau `await`, vì ASP.NET Core không có SynchronizationContext.** `GetResult()` trả entity hoặc ném lại exception đúng dòng `await`; `Approve()` là việc CPU nên gọi thẳng, không có gì để `await`.

::: details Câu hỏi thường gặp
- Where does the code after await run in ASP.NET Core?
- Code sau `await` chạy trên thread nào?
- Why does ASP.NET Core not need ConfigureAwait(false)?
- Vì sao `.Result` gây deadlock ở Web Forms mà không ở ASP.NET Core?
- What is a SynchronizationContext?
:::

<FlowStep :n="11" title="Continuation chạy trên một pool thread" layer=".NET runtime" thread="Thread #12" icon="resume" tone="busy">

Một worker rảnh nhận việc. Có thể là **Thread #12**, cũng có thể lại là Thread #7, không ai đảm bảo. SqlClient đọc rows, EF Core tạo entity `Payout`, Task của `FindAsync` được đánh dấu **xong**, và continuation được gọi:

- `MoveNext()` → `switch (state)` nhảy tới `case 0`.
- `a1.GetResult()` trả về entity. Nếu query lỗi (timeout, mất kết nối), **exception được ném ra ở đây**, đúng dòng `await` trong code của bạn, nên `try/catch` quanh `await` vẫn bắt được.

**Câu hỏi: tại sao lại chạy trên "một pool thread bất kỳ"?** Vì ASP.NET Core **không có <T>SynchronizationContext</T>**: chính sách tuỳ chọn trả lời câu "continuation phải chạy ở đâu?". Danh sách dưới cho thấy mỗi môi trường trả lời thế nào.

- **WinForms / WPF / MAUI**: context là UI context. Continuation gửi về **UI thread**, vì chỉ UI thread được đụng vào control.
- **ASP.NET Framework (Web Forms, MVC 5)**: context là `AspNetSynchronizationContext`. Mỗi request **một thread chạy tại một thời điểm**, khôi phục `HttpContext.Current`, culture.
- **ASP.NET Core**: context **không có**. Continuation chạy trên thread pool thread nào rảnh.

**<T k="configureawait">ConfigureAwait(false)</T>** = "không cần quay về context cũ". Rất quan trọng trong **library** và code UI/Web Forms (vì có context). Trong code app ASP.NET Core thì gần như không đổi gì, vì không có context để quay về. Chi tiết: [ConfigureAwait](/runtime/async#configureawait).

**Nối với <T>deadlock</T> kinh điển:** ở Web Forms, nếu thay `await` bằng `.Result`, request thread **bị chặn** chờ Task. Khi DB trả lời, continuation muốn quay về context của request, mà context chỉ cho đúng một thread chạy, đang bị `.Result` giữ. Thread chờ Task, Task chờ thread: xem [deadlock](/runtime/async#deadlock).

</FlowStep>

<FlowStep :n="12" title="payout.Approve(): việc CPU" layer="Your code" thread="Thread #12" icon="cpu" tone="busy">

`Approve()` chỉ kiểm tra trạng thái và đổi `Status = Approved` trong memory. Mất vài micro giây.

Đây là **việc CPU**: không chờ thiết bị nào cả, nên **không có gì để `await`**. Cứ gọi thẳng trên thread hiện tại.

</FlowStep>

### Bước 13–15: SaveChangesAsync, response 204 và browser cập nhật UI {#steps-finish}

**`SaveChangesAsync` lặp lại đúng vòng của bước 6–11, rồi `SetResult` hoàn thành Task cho MVC và Kestrel ghi response 204; ở browser, Promise được resolve và UI thread chạy tiếp phần sau `await fetch`.** Hai đầu của luồng dùng cùng một ý tưởng: chờ I/O thì nhả thread, xong thì chạy tiếp.

::: details Câu hỏi thường gặp
- What happens when the async action returns?
- Khi action async return thì response được gửi về thế nào?
- When is the DbContext disposed in a request?
- Browser biết response đã về bằng cách nào?
:::

<FlowStep :n="13" title="SaveChangesAsync: lặp lại bước 6–11" layer="EF Core" thread="Thread #12 → không có → Thread #?" icon="save" tone="busy">

Cùng một vòng, lần này với `state = 1`:

1. EF Core phát hiện thay đổi, sinh `UPDATE Payouts SET Status = ... WHERE Id = 42`.
2. SqlClient ghi lên socket, đăng ký async read, trả Task chưa xong.
3. `await`: chưa xong → `state = 1`, đăng ký continuation, **Thread #12 về pool**. State machine đã ở trên heap từ bước 8, nên không phải box lại.
4. SQL Server chạy `UPDATE`, trả số dòng bị ảnh hưởng.
5. IOCP/epoll báo → một pool thread bất kỳ chạy `MoveNext()` → `case 1`.

</FlowStep>

<FlowStep :n="14" title="return NoContent(): Task hoàn thành" layer="ASP.NET Core" thread="Thread #?" icon="respond" tone="busy">

`builder.SetResult(...)` đánh dấu **xong** cho Task đã trả cho MVC ở bước 8. Việc này kích hoạt continuation của MVC, rồi của Kestrel, cứ thế ngược lên:

1. MVC chạy result filter, ghi response **204 No Content**.
2. Kestrel ghi byte response ra socket (cũng là async write).
3. Request kết thúc: DI scope bị dispose, kéo theo `DbContext` (connection trả về connection pool). Xem [lifetime](/aspnet-core/dependency-injection#lifetimes).
4. Thread quay về pool.

</FlowStep>

<FlowStep :n="15" title="Browser nhận response, cập nhật UI" layer="Browser" thread="UI thread (JS)" icon="resolve" tone="busy">

Response về browser. Tầng network của browser **resolve Promise** của `fetch`, rồi xếp continuation (phần code sau `await fetch(...)`) vào hàng đợi của **event loop**.

Khi tới lượt, UI thread chạy tiếp: tắt spinner, đổi badge thành "Approved".

Hai đầu của luồng dùng **cùng một ý tưởng**: chờ I/O thì nhả thread, xong thì chạy tiếp phần còn lại.

</FlowStep>

### Số thread của app bị chiếm qua từng bước của request {#summary}

**Chỉ lúc CPU chạy code (bước 4–7, 11–12, 14) mới có một thread của app bị chiếm; trong lúc chờ SQL Server (bước 8–10 và 13) số thread bị chiếm là 0.**

| Thời điểm | Thread của app bị chiếm vì request này |
|---|---|
| Bước 1–3: browser, mạng, OS nhận kết nối | 0 |
| Bước 4–7: pipeline, code của bạn tới `await` #1 | 1 (Thread #7) |
| Bước 8–10: SQL Server đang chạy | **0** |
| Bước 11–12: continuation, `Approve()` | 1 (Thread #12) |
| Bước 13: chờ `UPDATE` | **0** |
| Bước 14: ghi response | 1 (thread nào đó) |

::: details Câu hỏi thường gặp
- How many threads does an async request hold while waiting for the database?
- Request async chiếm bao nhiêu thread trong lúc chờ DB?
- When is a thread actually busy during an async request?
- Lúc nào request chiếm thread, lúc nào không?
:::

## I/O-bound hay CPU-bound: phân biệt bằng một câu hỏi {#io-vs-cpu}

**Trong lúc chờ mà CPU của máy mình không làm việc cho request (chờ DB, mạng, đĩa) thì là I/O-bound; CPU đang tính thì là CPU-bound.**

Chỉ cần một câu hỏi:

> **Trong lúc chờ, CPU của máy mình có đang làm việc cho request này không?**
>
> - **Không**: đang chờ thứ ở ngoài (DB, mạng, đĩa) → <T k="io-bound">I/O-bound</T>. Ví dụ bước 8–10.
> - **Có**: CPU đang tính → <T k="cpu-bound">CPU-bound</T>. Ví dụ bước 12.

```mermaid
flowchart TD
  Q{"Trong lúc chờ, CPU máy mình có đang làm việc cho request này không?"}
  Q -- "Không: chờ DB, mạng, đĩa" --> IO["I/O-bound: dùng API async thật, await từ đầu tới cuối"]
  Q -- "Có: CPU đang tính" --> CPU{"Đang ở đâu?"}
  CPU -- "ASP.NET Core" --> W["Cứ chạy thẳng. Lâu quá thì đẩy vào queue + BackgroundService"]
  CPU -- "App UI" --> U["Task.Run để UI thread không đơ"]
  CPU -- "Dữ liệu lớn, chia được" --> P["Parallel.For / PLINQ"]
```

::: details Câu hỏi thường gặp
- What is the difference between I/O-bound and CPU-bound work?
- I/O-bound và CPU-bound khác nhau thế nào?
- How do you decide whether to use async or Task.Run?
- Làm sao biết một việc là I/O-bound hay CPU-bound?
:::

### Ví dụ việc I/O-bound và CPU-bound {#io-cpu-examples}

**Query DB, gọi HTTP, đọc ghi file, gửi email là I/O; hash, mã hoá, sinh PDF, resize ảnh, tính toán trên dữ liệu đã nằm trong memory là CPU; export CSV là hỗn hợp.**

| Việc | Loại | Vì sao |
|---|---|---|
| Query DB (`FindAsync`, `ToListAsync`) | I/O | Chờ SQL Server trả lời qua mạng |
| Gọi HTTP sang FakeBank | I/O | Chờ server khác |
| Đọc / ghi file | I/O | Chờ đĩa |
| Gửi email qua SMTP | I/O | Chờ mail server |
| Hash mật khẩu, mã hoá, ký HMAC | CPU | CPU đang tính |
| Sinh file PDF | CPU | Layout, render trong memory |
| Resize ảnh | CPU | Xử lý từng pixel |
| Tính commission cho 100k dòng **đã nằm trong memory** | CPU | Vòng lặp tính toán |
| Serialize JSON một object khổng lồ | CPU | Duyệt object, ghi chuỗi |
| **Export CSV** | **Hỗn hợp** | Đọc DB = I/O (`await`), format từng dòng = CPU, ghi ra stream = I/O |

::: details Câu hỏi thường gặp
- Is hashing a password I/O-bound or CPU-bound?
- Gọi HTTP sang service khác là I/O hay CPU?
- Give examples of CPU-bound work in a web API.
- Export CSV là I/O-bound hay CPU-bound?
:::

### Xử lý từng loại: async thật, chạy thẳng, Task.Run, Parallel {#io-cpu-handling}

**I/O thì dùng API async thật và `await` suốt từ controller tới driver; CPU trong ASP.NET Core thì chạy thẳng (`Task.Run` không giúp gì), chỉ app UI mới cần `Task.Run`, dữ liệu lớn chia được thì dùng `Parallel.For` / PLINQ.**

**Làm gì với từng loại:**

- **I/O** → dùng API async thật (`FindAsync`, `SaveChangesAsync`, `HttpClient.SendAsync`, `File.ReadAllTextAsync`) và `await` **suốt từ controller xuống tới driver**. Chỉ cần một chỗ `.Result` ở giữa là mất hết lợi ích.
- **CPU trong ASP.NET Core** → cứ chạy thẳng trên thread hiện tại. `Task.Run` **không giúp gì**: request vẫn phải chờ kết quả, chỉ là đổi pool thread này lấy pool thread khác, cộng thêm overhead. Việc dài (vài giây trở lên) thì đẩy vào queue cho `BackgroundService` xử lý, trả response sớm. Xem [Task.Run](/runtime/async#task-vs-thread).
- **CPU trong app UI** → `await Task.Run(...)`: UI thread được giải phóng, giao diện không đơ.
- **CPU, dữ liệu lớn chia được** → `Parallel.For` / `Parallel.ForEach` / PLINQ để dùng nhiều core.

::: danger Bẫy "fake async"
```csharp
await Task.Run(() => db.SaveChanges());   // trông async, thực chất vẫn chặn một pool thread
```
`SaveChanges()` đồng bộ vẫn **chặn** một thread trong suốt lúc chờ DB. Chỉ là chặn thread khác thay vì Thread #7. Tổng số thread bị chiếm không giảm. Dùng `await db.SaveChangesAsync()`.
:::

::: details Câu hỏi thường gặp
- Should you use Task.Run in ASP.NET Core?
- Có nên dùng `Task.Run` trong controller ASP.NET Core không?
- What is fake async?
- `await Task.Run(() => db.SaveChanges())` sai ở đâu?
- Việc CPU chạy lâu trong request thì làm sao?
:::

## Async, concurrency, parallelism: ba khái niệm khác nhau {#async-concurrency-parallelism}

**Concurrency là nhiều việc cùng dở dang trong một khoảng thời gian (làm được trên 1 core), parallelism là nhiều việc chạy thật cùng một tích tắc trên nhiều core, còn async là kỹ thuật không giữ thread khi chờ I/O.**

Nhìn cùng một kiểu hình: **mỗi core là một hàng**, thời gian chạy từ trái sang phải. Mỗi thanh = core đang chạy code của việc đó.

- <T>Concurrency</T>: nhiều việc cùng **đang dở dang** trong một khoảng thời gian (chồng lấn về thời gian). Không cần chạy cùng một tích tắc. Làm được trên **1 core**.
- <T>Parallelism</T>: nhiều việc **chạy thật cùng một tích tắc** trên **nhiều core**. Parallelism là một dạng của concurrency.
- <T>Async</T>: kỹ thuật **không giữ thread khi chờ I/O**. Là công cụ để có concurrency cho việc I/O mà không tốn thread.

::: details Câu hỏi thường gặp
- What is the difference between concurrency and parallelism?
- Concurrency và parallelism khác nhau thế nào?
- Is async the same as parallel?
- Async có phải là chạy song song không?
- Concurrency có chạy được trên 1 core không?
:::

### Mẹo nhớ căn bếp: đầu bếp, bếp lò, nồi có chuông {#kitchen}

**Concurrency là một đầu bếp nấu ba món cùng dở dang, parallelism là ba đầu bếp nấu cùng lúc, async là nồi có chuông: đầu bếp không đứng canh nồi mà làm việc khác, chuông kêu mới quay lại.**

**Mẹo nhớ: căn bếp.** Dịch ra tiếng Việt ("đồng thời", "song song") gần như cùng nghĩa nên dễ lẫn; nhớ bằng hình thì chắc hơn.

<div class="kitchen-cards">
<div class="kitchen-card"><div class="kitchen-emoji">🧑‍🍳 🍲🥬🍳</div><div class="kitchen-title">Concurrency</div><div class="kitchen-sub">1 đầu bếp, 3 món</div><p>Bắc nồi canh, trong lúc chờ sôi thì thái rau, chiên trứng, rồi quay lại nêm canh.</p><p>Cả 3 món đều <strong>dở dang</strong>, nhưng mỗi tích tắc chỉ 1 người làm 1 việc.</p></div>
<div class="kitchen-card"><div class="kitchen-emoji">🧑‍🍳🧑‍🍳🧑‍🍳</div><div class="kitchen-title">Parallelism</div><div class="kitchen-sub">3 đầu bếp</div><p>Mỗi người 1 món, nấu <strong>cùng lúc</strong>.</p><p>Cần đủ người (core) và đủ bếp lò.</p></div>
<div class="kitchen-card"><div class="kitchen-emoji">🍲⏰</div><div class="kitchen-title">Async</div><div class="kitchen-sub">nồi có chuông</div><p>Đầu bếp <strong>không</strong> đứng nhìn nồi nước sôi: làm việc khác, chuông kêu (OS báo I/O xong) mới quay lại.</p><p>Sync / <code>.Result</code> = đứng canh nồi.</p></div>
</div>

<Timeline :duration="10" :markers="[{ at: 8, text: '⏰ chuông kêu' }]" :lanes="[{ label: 'Đầu bếp', sub: '1 thread', segments: [{ from: 0, to: 1.5, text: 'bắc nồi', kind: 'cpu' }, { from: 1.5, to: 4.5, text: 'thái rau', kind: 'other' }, { from: 4.5, to: 7.5, text: 'chiên trứng', kind: 'other' }, { from: 8, to: 10, text: 'nêm canh', kind: 'cpu' }] }, { label: 'Nồi canh', sub: 'không ai canh', segments: [{ from: 1.5, to: 8, text: 'đang sôi, tự chạy (I/O)', kind: 'io' }] }]" caption="Một đầu bếp, ba món cùng dở dang: concurrency. Nồi tự sôi trong lúc đầu bếp làm việc khác: async." />

| Trong bếp | Trong .NET |
|---|---|
| Đầu bếp | **Thread** |
| Đội đầu bếp ca trực | **Thread pool** |
| Số bếp lò | **CPU core** (bao nhiêu người nấu được *cùng lúc*) |
| Chờ nước sôi, chờ hàng giao | **I/O**: chờ DB, chờ API |
| Thái, xào, nêm | **CPU-bound** |
| Đầu bếp nào cũng đứng canh nồi, khách mới không ai tiếp | **<T>Thread pool starvation</T>** |

> *Concurrency = một người tung hứng nhiều quả bóng. Parallelism = nhiều người, mỗi người một quả. Async = cách để không phải cầm quả bóng trong lúc chờ.*

::: info Dễ nhầm
**Sai:** "async = giao việc cho **đầu bếp khác** rồi chờ báo". Đó là `Task.Run`: vẫn có một đầu bếp (thread) bị chiếm, chỉ là người khác.

**Đúng:** async = giao cho thứ **không phải đầu bếp** (kho, nồi, OS) kèm một **chuông**, và **không ai đứng chờ**.

Ba khái niệm trả lời ba câu hỏi khác nhau:

- **Concurrency**: bao nhiêu món đang **dở dang**?
- **Parallelism**: bao nhiêu người đang **tay làm** cùng một tích tắc?
- **Async**: trong lúc chờ, có ai **đứng không**?

Async không ngang hàng với concurrency: async là **kỹ thuật tạo ra** concurrency cho việc I/O mà không tốn thread.
:::

::: details Câu hỏi thường gặp
- Explain concurrency vs parallelism with an analogy.
- Giải thích concurrency, parallelism, async bằng ví dụ đời thường.
- Is Task.Run the same as async?
- Thread pool starvation giống gì trong căn bếp?
:::

### Timeline: tuần tự, concurrent, async I/O và parallel {#acp-timelines}

**Cùng hai việc A và B: tuần tự thì B chờ A xong; concurrent trên 1 core thì xen kẽ; concurrent nhờ async I/O thì A chờ DB mà không chiếm core hay thread; parallel thì A và B chạy cùng lúc trên 2 core.**

<Timeline :duration="16" :lanes="[{ group: 'Tuần tự: B chỉ bắt đầu khi A xong', label: 'Core 1', segments: [{ from: 0, to: 8, text: 'A', kind: 'cpu' }, { from: 8, to: 16, text: 'B', kind: 'other' }] }, { group: 'Concurrent, 1 core, xen kẽ: cả hai cùng dở dang, không cái nào chạy cùng tích tắc', label: 'Core 1', segments: [{ from: 0, to: 2, text: 'A', kind: 'cpu' }, { from: 2, to: 4, text: 'B', kind: 'other' }, { from: 4, to: 6, text: 'A', kind: 'cpu' }, { from: 6, to: 8, text: 'B', kind: 'other' }, { from: 8, to: 10, text: 'A', kind: 'cpu' }, { from: 10, to: 12, text: 'B', kind: 'other' }, { from: 12, to: 14, text: 'A', kind: 'cpu' }, { from: 14, to: 16, text: 'B', kind: 'other' }] }, { group: 'Concurrent nhờ async I/O: A chờ mà không chiếm core/thread nào', label: 'Core 1', segments: [{ from: 0, to: 2, text: 'A gửi query', kind: 'cpu' }, { from: 2, to: 10, text: 'B', kind: 'other' }, { from: 10, to: 12, text: 'A xong', kind: 'cpu' }] }, { group: 'Concurrent nhờ async I/O: A chờ mà không chiếm core/thread nào', label: 'không thread', segments: [{ from: 2, to: 10, text: 'A chờ DB', kind: 'io' }] }, { group: 'Parallel, 2 core: chạy thật cùng lúc', label: 'Core 1', segments: [{ from: 0, to: 8, text: 'A', kind: 'cpu' }] }, { group: 'Parallel, 2 core: chạy thật cùng lúc', label: 'Core 2', segments: [{ from: 0, to: 8, text: 'B', kind: 'other' }] }]" caption="Màu brand = việc A, xám = việc B, khung nét đứt = A đang chờ I/O (không chiếm core hay thread nào)." />

Bốn tổ hợp async và parallel:

- **Có async, không parallel**: `Task.WhenAll` 3 call HTTP sang FakeBank: **concurrent + async**. Chạy được trên 1 core, **0 thread** trong lúc chờ, tổng ≈ call lâu nhất. Còn `await` từng call một trong vòng lặp: **async nhưng không concurrent** (tuần tự, chỉ là không giữ thread).
- **Có async, có parallel**: hiếm trong code app: nhiều việc I/O async mà phần xử lý kết quả lại nặng CPU, chia ra nhiều core.
- **Không async, không parallel**: 100 request sync, mỗi cái chặn một thread chờ DB: **concurrent nhờ thread**, không async, tốn 100 thread.
- **Không async, có parallel**: `Parallel.For` hash hoặc tính commission cho 100k dòng: **parallel CPU**, mỗi core một phần.

::: details Câu hỏi thường gặp
- Can code be async but not concurrent?
- `await` từng call trong vòng lặp có phải concurrent không?
- Does Task.WhenAll run in parallel?
- 100 request sync chờ DB thì tốn bao nhiêu thread?
:::

### Code tương ứng với concurrency và parallelism {#code-to-concept}

**`Task.WhenAll` cho concurrency I/O, `Parallel.For` / PLINQ cho parallelism CPU, `Parallel.ForEachAsync` cho concurrency I/O có giới hạn, `Task.Run` để đẩy việc CPU khỏi UI thread, và `Channel<T>` + `BackgroundService` cho producer/consumer.**

**Code → khái niệm:**

- **`Task.WhenAll(t1, t2, t3)`**: concurrency cho I/O. Dùng khi: vài việc I/O độc lập, muốn chờ chung.
- **`Parallel.For` / `Parallel.ForEach` / PLINQ**: parallelism cho CPU. Dùng khi: dữ liệu lớn trong memory, chia được theo core.
- **`Parallel.ForEachAsync` + `MaxDegreeOfParallelism`**: concurrency I/O **có giới hạn**. Dùng khi: gửi 2.000 payout sang FakeBank, **10 cái một lúc** để không đè bên kia.
- **`Task.Run`**: đẩy việc CPU sang một pool thread. Dùng khi: app UI; không giúp gì trong request ASP.NET Core.
- **`Channel<T>` + `BackgroundService`**: concurrency kiểu producer/consumer. Dùng khi: request ghi job vào queue, worker xử lý phía sau.

Ví dụ code cho từng cái: [Concurrency vs parallelism](/runtime/async#concurrency-vs-parallelism).

::: details Câu hỏi thường gặp
- When do you use Task.WhenAll versus Parallel.ForEach?
- Khi nào dùng `Task.WhenAll`, khi nào dùng `Parallel.For`?
- How do you limit concurrency when calling an external API?
- Gửi 2.000 request sang API ngoài mà không đè bên kia thì làm sao?
- `Channel<T>` dùng để làm gì?
:::

### Bẫy phỏng vấn và câu trả lời mẫu về concurrency {#acp-traps}

**Async không làm code chạy song song, `Task.WhenAll` không chiếm thread trong lúc chờ, concurrency chạy được trên 1 core, và race condition vẫn xảy ra khi việc concurrent cùng đọc-sửa-ghi state chung.**

::: warning Bẫy & follow-up
**"Async có làm code chạy song song không?"**

Không. Async chỉ nhả thread khi chờ. Một method `async` vẫn chạy tuần tự từng dòng. Muốn nhiều việc chồng lấn thì phải **bắt đầu** chúng trước rồi mới chờ (`Task.WhenAll`).

**"`Task.WhenAll` có tạo nhiều thread không?"**

Không cho phần chờ: 3 call HTTP đang chờ thì chiếm 0 thread. Khi từng response về, continuation của chúng có thể chạy chốc lát trên các pool thread khác nhau, rồi thread lại về pool.

**"Concurrency chạy được trên 1 core không?"**

Có. Xen kẽ (OS chia lượt) hoặc async I/O đều cho concurrency trên 1 core. Chỉ parallelism mới cần nhiều core.

**"Khi nào có <T>race condition</T>?"**

Khi các việc **concurrent** cùng đọc-sửa-ghi một **state chung**, kể cả với async trên một thread tại một thời điểm. Ví dụ: 2 request cùng approve payout 42, cả hai đọc thấy `Pending` rồi cùng ghi. Sửa ở DB bằng `UPDATE ... WHERE Status = 'Pending'` hoặc rowversion. Xem [Thread safety](/runtime/async#thread-safety).
:::

::: tip Model answer
Concurrency means several tasks are in progress during the same period of time, even if only one runs at any instant, so it works on a single core. Parallelism means tasks literally run at the same instant on different cores, which only helps CPU-bound work. Async is a technique for not holding a thread while waiting for I/O, so it gives you cheap concurrency for I/O-bound work, like `Task.WhenAll` over three HTTP calls with zero threads blocked while waiting. For CPU-bound work I use `Parallel.For` or PLINQ, and for many I/O calls I use bounded concurrency such as `Parallel.ForEachAsync` with `MaxDegreeOfParallelism`.
:::

::: details Câu hỏi thường gặp
- Does async make code run in parallel?
- Does Task.WhenAll create multiple threads?
- `Task.WhenAll` có tạo nhiều thread không?
- Khi nào async vẫn bị race condition?
- Explain concurrency vs parallelism vs async in an interview.
:::

## Sync và async dưới tải: thread bị chặn hay được trả về {#sync-vs-async}

**Viết sync thì Thread #7 bị giữ suốt lúc chờ DB; viết async thì thread chỉ bận lúc CPU chạy code, nên server chịu được nhiều request đồng thời hơn, còn một request không nhanh hơn.**

Cùng action nhưng viết đồng bộ: `db.Payouts.Find(id)` và `db.SaveChanges()`.

<Compare :labels="['Sync', 'Async']" caption="Sync: Thread #7 bị giữ suốt lúc chờ DB. Async: Thread #7 chỉ bận lúc CPU thực sự chạy code.">
<template #a>

<Timeline plain :duration="18" :markers="[{ at: 9, text: 'SELECT xong' }, { at: 17, text: 'UPDATE xong' }]" :lanes="[{ label: 'Thread #7', sub: 'bị giữ cả request', segments: [{ from: 0, to: 3, text: 'pipeline + Find', kind: 'busy' }, { from: 3, to: 9, text: 'bị chặn, chờ DB (SELECT)', kind: 'wait' }, { from: 9, to: 11, text: 'Approve()', kind: 'busy' }, { from: 11, to: 17, text: 'bị chặn, chờ DB (UPDATE)', kind: 'wait' }, { from: 17, to: 18, text: '204', kind: 'busy' }] }]" />

</template>
<template #b>

<Timeline plain :duration="18" :markers="[{ at: 9, text: 'SELECT xong' }, { at: 17, text: 'UPDATE xong' }]" :lanes="[{ label: 'Thread #7', segments: [{ from: 0, to: 3, text: 'pipeline + FindAsync', kind: 'busy' }, { from: 3, to: 18, text: 'về pool → phục vụ request khác …', kind: 'free' }] }, { label: 'không thread', segments: [{ from: 3, to: 9, text: 'chờ SELECT', kind: 'io' }, { from: 11, to: 17, text: 'chờ UPDATE', kind: 'io' }] }, { label: 'Thread #12', segments: [{ from: 9, to: 11, text: 'Approve()', kind: 'busy' }, { from: 11, to: 18, text: 'về pool …', kind: 'free' }] }, { label: 'Thread #9', segments: [{ from: 17, to: 18, text: '204', kind: 'busy' }] }]" />

</template>
</Compare>

**Vì sao điều này quan trọng dưới tải:**

- Sync: 100 request đồng thời, mỗi cái chờ DB 1 giây → cần **~100 thread** cùng lúc, đa số chỉ ngồi chờ.
- Thread pool **tăng thread rất chậm**. Request mới phải xếp hàng chờ thread, dù CPU gần như rảnh. Đó là thread pool starvation: latency vọt lên, timeout, CPU thấp. Xem [Deadlock và starvation](/runtime/async#deadlock).
- Async: 100 request đó trong lúc chờ DB chiếm **0 thread**. Vài thread là đủ chạy các đoạn CPU ngắn.

Async **không làm một request nhanh hơn** (thậm chí thêm chút overhead). Nó giúp server **chịu được nhiều request đồng thời hơn** với cùng số thread.

::: details Câu hỏi thường gặp
- What is thread pool starvation?
- Thread pool starvation là gì, dấu hiệu ra sao?
- Does async make a single request faster?
- Async có làm request nhanh hơn không?
- Why does blocking code hurt under load?
:::

## Câu hỏi phỏng vấn về async flow {#interview}

### Chuyện gì xảy ra khi await một database call trong ASP.NET Core? {#await-db-call}

::: tip Trả lời nhanh
Method chạy đồng bộ trên một pool thread tới `await` đầu tiên gặp Task chưa xong; state machine lên heap, continuation được đăng ký, thread về pool. Trong lúc SQL Server chạy, không thread nào của app bị chặn; OS báo qua IOCP/epoll, một pool thread bất kỳ gọi `MoveNext` chạy tiếp. Xem [Bước 8–10](#steps-release) và [Bước 11–12](#steps-continuation).
:::

::: details Câu trả lời mẫu (English)
The compiler turns the async method into a state machine, and the method runs synchronously on a thread-pool thread until it hits an `await` on a task that is not completed yet. EF Core and SqlClient send the query over the socket and register an asynchronous read with the OS (IOCP on Windows, epoll on Linux), then return an incomplete Task. At the `await`, the state machine is moved to the heap, the rest of the method is registered as a continuation, and the method returns the incomplete Task up to the framework, so the thread goes back to the pool to serve other requests. While SQL Server is working, no thread in our process is blocked for this request. When the response arrives, the OS signals the runtime, which queues the continuation to the thread pool; any free thread calls `MoveNext`, `GetResult` returns the entity or rethrows the exception, and the method continues. Because ASP.NET Core has no SynchronizationContext, the continuation can run on any pool thread, which is why the classic `.Result` deadlock does not happen there, but blocking is still bad because it causes thread-pool starvation.
:::

::: warning Bẫy & follow-up
**"Is a new thread created for the await?"**

No. `async` and `await` never create a thread. The thread is released during the wait, and an existing pool thread runs the continuation.

**"Where does the code after await run?"**

In ASP.NET Core, on whichever thread-pool thread is free (maybe a different one). In a UI app or classic ASP.NET, it is posted back to the captured SynchronizationContext, unless `ConfigureAwait(false)` is used.

**"Why is .Result bad here?"**

It blocks a pool thread for the whole DB wait, so under load you get thread-pool starvation. With a single-threaded SynchronizationContext (WinForms, Web Forms) it also deadlocks, because the continuation needs the very thread that `.Result` is blocking.
:::

::: details Câu hỏi thường gặp
- What happens when you await a database call in ASP.NET Core?
- Chuyện gì xảy ra khi `await` một câu query DB?
- Is a new thread created for await?
- Code sau `await` chạy ở thread nào?
- Vì sao `.Result` có hại trong ASP.NET Core?
:::

## Từ khoá async trong trang này {#glossary}

**Bảng tra nhanh các keyword async của trang (event loop, Task, state machine, continuation, SynchronizationContext...), mỗi keyword một dòng định nghĩa và link tới bước nó xuất hiện.**

| Keyword | Một dòng | Gặp ở |
|---|---|---|
| Event loop | Vòng lặp lấy việc trong hàng đợi và chạy từng việc trên UI thread của browser | [Bước 1](#step-1) |
| Promise | Object JS đại diện kết quả có sau; tương đương Task | [Bước 1](#step-1) |
| Kestrel | Web server có sẵn của ASP.NET Core | [Bước 3](#step-3) |
| IOCP / epoll | Cơ chế async I/O của Windows / Linux: OS báo khi I/O xong | [Bước 3](#step-3) |
| Thread | Đơn vị CPU chạy, có stack riêng, tạo tốn kém | [Bước 3](#step-3) |
| Thread pool | Nhóm worker thread dùng lại, lấy việc từ hàng đợi, tăng thêm thread chậm | [Bước 3](#step-3) |
| Middleware pipeline | Chuỗi component xử lý request trước khi tới controller | [Bước 4](#step-4) |
| Stack | Bộ nhớ riêng của thread, giữ biến local, mất khi method return | [Bước 5](#step-5) |
| Heap | Bộ nhớ chung cho object, sống tới khi GC dọn | [Bước 5](#step-5) |
| Task | Object đại diện việc sẽ xong sau, giữ kết quả hoặc exception; không phải thread | [Bước 6](#step-6) |
| Awaiter | Object có `IsCompleted`, `OnCompleted`, `GetResult` mà `await` dùng | [Bước 7](#step-7) |
| State machine | Struct compiler sinh từ method async: field `state` + `MoveNext()` | [Bước 7](#step-7) |
| Fast path | Task đã xong sẵn thì chạy tiếp luôn, không nhả thread | [Bước 7](#step-7) |
| Continuation | Phần còn lại của method sau `await`, gói thành callback | [Bước 8](#step-8) |
| SynchronizationContext | Chính sách tuỳ chọn quyết định continuation chạy ở đâu | [Bước 11](#step-11) |
| `ConfigureAwait(false)` | Không quay về context đã capture | [Bước 11](#step-11) |
| Deadlock (async) | `.Result` giữ thread duy nhất mà continuation cần | [Bước 11](#step-11) |
| DI scope | Phạm vi sống của scoped service (DbContext) trong một request | [Bước 14](#step-14) |
| I/O-bound / CPU-bound | Chờ thiết bị bên ngoài / CPU đang tính | [I/O hay CPU](#io-vs-cpu) |
| Thread pool starvation | Thread bị chặn hết, request mới phải xếp hàng dù CPU rảnh | [Sync vs async](#sync-vs-async) |
| Concurrency | Nhiều việc cùng dở dang trong một khoảng thời gian, chạy được trên 1 core | [Async, concurrency, parallelism](#async-concurrency-parallelism) |
| Parallelism | Nhiều việc chạy thật cùng một tích tắc trên nhiều core | [Async, concurrency, parallelism](#async-concurrency-parallelism) |
| Async | Không giữ thread khi chờ I/O; công cụ để có concurrency cho I/O | [Async, concurrency, parallelism](#async-concurrency-parallelism) |
| Race condition | Việc concurrent cùng đọc-sửa-ghi state chung, kết quả phụ thuộc thứ tự | [Async, concurrency, parallelism](#async-concurrency-parallelism) |

::: details Câu hỏi thường gặp
- What is a continuation in async C#?
- Continuation là gì?
- What is the difference between Task and thread?
- SynchronizationContext là gì?
:::
