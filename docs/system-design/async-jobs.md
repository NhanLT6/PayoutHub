---
title: "Việc dài qua HTTP: 202, hàng đợi và worker"
---

# Việc dài qua HTTP: 202, hàng đợi và worker

Nhân bấm xuất báo cáo payout, nhưng request vẫn mở trong lúc server đọc và tổng hợp dữ liệu. Web-Queue-Worker tách web nhận việc khỏi worker làm việc. Async request-reply là hợp đồng HTTP để client theo dõi kết quả sau đó. Xem [Messaging](/architecture/messaging) khi cần đào sâu cách giao lại message.

## Bản đồ chủ đề về việc dài qua HTTP {#topic-map}

**Trình duyệt nhận mã việc sớm, còn hàng đợi nhả việc theo sức xử lý của worker.**

<div class="fig">
<svg style="min-width:0;max-width:680px;margin:auto" viewBox="0 0 440 220" role="group" aria-label="Trình duyệt nhận mã việc sớm, còn hàng đợi nhả việc theo sức xử lý của worker.">
<g text-anchor="middle" font-size="15">
<a style="text-decoration:none" :href="$withBase('/system-design/async-jobs#problem')">
<text x="62" y="30">Trình duyệt</text><path class="ln" d="M62 39v145"/>
<text x="62" y="210" class="badT">Timeout</text>
</a>
<a style="text-decoration:none" :href="$withBase('/system-design/async-jobs#contract')">
<text x="190" y="30">API xuất báo cáo</text><path class="ln" d="M190 39v145"/>
<path class="lnAcc" d="M62 62h128l-8-5m8 5-8 5 M190 98H62l8-5m-8 5 8 5"/>
<text x="125" y="55">POST</text><text x="125" y="91">202 + URL</text>
<path class="ln" d="M62 146h128l-8-5m8 5-8 5"/>
<text x="125" y="139">GET trạng thái</text>
</a>
<a style="text-decoration:none" :href="$withBase('/system-design/async-jobs#queue')">
<rect class="boxAcc" x="256" y="52" width="84" height="42" rx="7"/>
<path class="lnAcc" d="M190 73h66l-8-5m8 5-8 5 M340 73h31l-8-5m8 5-8 5"/>
<text x="298" y="79">Queue</text><text x="405" y="79">Worker</text>
<text x="340" y="118" class="badT">Giao lại việc</text>
</a>
<a style="text-decoration:none" :href="$withBase('/system-design/async-jobs#overload')">
<path class="ln" d="M256 147h84m-84 10h84m-84 10h60m-60 10h36"/>
<text x="327" y="204" class="badT">Backlog tăng</text>
</a>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- How does Web-Queue-Worker handle a long request?
- Client lấy kết quả báo cáo ở đâu?
- Vì sao hàng đợi vẫn phải giới hạn tải?
:::

## 1. Vì sao async/await vẫn không cứu request xuất báo cáo? {#problem}

**Async I/O giúp thread rảnh trong lúc đợi, còn kết nối HTTP vẫn phải chờ khi API chỉ trả sau khi file hoàn tất.**

Nhân tăng timeout. Lượt xuất lớn hơn vẫn kéo dài, và trình duyệt tải lại có thể gửi thêm một yêu cầu cùng kỳ báo cáo. Khi kết quả có thể đến sau, tách thời điểm **nhận việc** khỏi thời điểm **có file**. Thông báo “đã nhận” cần đi cùng mã tra cứu để người dùng quay lại được.

::: details Câu hỏi thường gặp
- Does async/await prevent request timeouts?
- Vì sao tăng timeout chỉ giải quyết tạm thời?
- Client tải lại thì sao biết việc trước đã nhận chưa?
:::

## 2. Async request-reply trả HTTP 202 và link trạng thái {#contract}

**HTTP 202 Accepted báo server đã nhận việc để xử lý tiếp, nên client cần một URL hoặc cơ chế riêng để nhận kết quả.**

Kiểm yêu cầu và quyền xuất, rồi ghi job bền trước khi trả `202 Accepted`. `Location` trỏ tới tài nguyên trạng thái, `Retry-After` gợi ý lúc nên hỏi lại. Client gọi `GET` để biết `Pending`, `Running`, `Succeeded` hoặc `Failed`. Khi xong, có thể dùng `303 See Other` trỏ tới file. Kiểm quyền ở cả URL trạng thái lẫn URL tải.

```http
HTTP/1.1 202 Accepted
Location: /report-jobs/42
Retry-After: 5
```

`5` giây là cấu hình minh họa. Nếu client gửi lại cùng idempotency key cho cùng yêu cầu, trả job cũ để lần mất response không sinh thêm báo cáo.

::: details Câu hỏi thường gặp
- What does HTTP 202 Accepted mean?
- Location và Retry-After dùng để làm gì?
- Bấm hai lần thì có tạo hai report jobs không?
:::

## 3. Web-Queue-Worker và xử lý message bị giao lại {#queue}

**Hàng đợi tách nhịp API nhận việc khỏi nhịp worker xử lý, nên web và worker có thể scale theo hai tải khác nhau.**

Nếu ghi job trong DB và gửi queue bằng hai thao tác, crash ở giữa có thể để lại job `Pending` mãi. Ghi job và [outbox](/architecture/messaging#outbox) cùng transaction, rồi relay gửi message. Với broker giao *at-least-once*, message có thể đến lại. Dùng job ID cho kết quả bền, và chỉ đánh dấu xử lý xong sau khi lưu kết quả.

```mermaid
sequenceDiagram
    participant W as Worker
    participant B as Broker
    participant S as Kho kết quả
    B->>W: Job 42
    W->>S: Lưu kết quả theo job 42
    Note over W,B: Worker dừng trước khi xác nhận
    B->>W: Giao lại job 42
    W->>S: Tra job 42 đã hoàn tất
    W-->>B: Xác nhận message
```

::: details Câu hỏi thường gặp
- Why use Web-Queue-Worker?
- Nếu lưu DB xong nhưng gửi queue lỗi thì sao?
- Worker crash trước ACK xử lý trùng thế nào?
:::

## 4. Queue-based load leveling và throttling khi tải vượt sức xử lý {#overload}

**Queue hấp thụ đỉnh tải ngắn, còn throttling giữ tốc độ nhận hoặc xử lý tại mức hệ thống chịu được.**

Giả định đến `120 job/phút`, worker xử lý `80 job/phút`. Sau 5 phút backlog tăng `(120 − 80) × 5 = 200 job`. Khi tải trở về `40 job/phút`, cần khoảng `200 / (80 − 40) = 5 phút` để rút, với các tốc độ giữ ổn định.

Giới hạn nhận theo tenant, ví dụ trả `429` khi vượt quota. Giới hạn đồng thời ở worker theo sức DB. Nhìn tuổi job lâu nhất cùng tốc độ đến và hoàn tất trước khi thêm worker. Nếu DB đã bão hòa, thêm worker chỉ tăng cạnh tranh.

::: details Câu hỏi thường gặp
- Does a queue increase throughput?
- Backlog tăng bao nhiêu khi input lớn hơn output?
- Rate limiter và queue bảo vệ phần nào?
:::

## 5. Trade-off khi chuyển endpoint sang job bất đồng bộ {#trade-offs}

**Job bất đồng bộ bỏ thời gian chờ hoàn tất khỏi request nhưng thêm trạng thái, polling và vòng đời kết quả.**

Giữ request đồng bộ khi file nhỏ và hoàn tất ổn định trong thời hạn của client (nhận định). Với file lớn, Nhân cần chọn thời gian lưu kết quả, trạng thái lỗi nhìn thấy được và nhịp polling. Có thể dùng callback thay polling khi client nhận được thông báo tin cậy. Cả hai đường đều cần [idempotency](/aspnet-core/rest-api#idempotency) tại nơi thao tác có thể lặp.

::: details Câu hỏi thường gặp
- When should a long request become a background job?
- Polling có thể làm quá tải status endpoint thế nào?
- Khi nào trả file đồng bộ vẫn đủ?
:::

## Câu hỏi phỏng vấn về việc dài qua HTTP {#interview}

**Thiết kế đường nhận việc, đường chạy việc và cách client biết kết quả sau timeout.**

### HTTP 202 bảo đảm gì trong API xuất báo cáo? {#accepted-q}

**HTTP 202 thể hiện chấp nhận xử lý và client theo dõi kết quả qua một hợp đồng khác.**

::: tip Trả lời nhanh
Trả job ID hoặc Location sau khi đã lưu request, rồi expose trạng thái. [Xem cơ chế](/system-design/async-jobs#contract).
:::

::: details Câu trả lời mẫu (English)
- Accept and persist work
- Expose a status URL
:::

::: warning Bẫy & follow-up
Một `202` không cho biết job đã chạy thành công.
:::

::: details Câu hỏi thường gặp
- What does HTTP 202 guarantee for a report export API?
- Trả 202 Accepted nghĩa là gì?
- Async request-reply pattern with status URL
- Client nhận 202 rồi không biết báo cáo xong chưa
:::

### Worker lưu file xong rồi chết trước khi ACK thì sao? {#deliver-again-q}

**Job cần kết quả idempotent để lần giao lại nhận ra công việc đã hoàn tất.**

::: tip Trả lời nhanh
Dùng job ID để đọc lại kết quả đã lưu rồi xác nhận message. [Xem cơ chế](/system-design/async-jobs#queue).
:::

::: details Câu trả lời mẫu (English)
- Durable result keyed by job ID
- Acknowledge after processing
:::

::: warning Bẫy & follow-up
Nếu lưu file và cập nhật trạng thái ở hai hệ thống, phải nghĩ thêm về khoảng lỗi ở giữa.
:::

::: details Câu hỏi thường gặp
- Worker saved the file then crashed before ACK, what happens?
- Worker chết trước khi ACK thì message bị xử lý lại sao?
- Idempotent job processing with at-least-once delivery
- Báo cáo bị tạo hai lần sau khi worker restart
:::

### Queue ngày càng dài thì thêm worker có đủ không? {#queue-full-q}

**Thêm worker chỉ tăng sức xử lý khi dependency phía sau còn dư khả năng phục vụ.**

::: tip Trả lời nhanh
So tốc độ nhận với tốc độ hoàn tất, đo tuổi job và mức tải DB. [Xem cơ chế](/system-design/async-jobs#overload).
:::

::: details Câu trả lời mẫu (English)
- Inspect oldest job age
- Throttle admission and protect the database
:::

::: warning Bẫy & follow-up
Queue chuyển đỉnh tải thành thời gian chờ. Nó có giới hạn dung lượng và thời hạn.
:::

::: details Câu hỏi thường gặp
- Queue keeps growing, is adding workers enough?
- Queue dài ra thì thêm worker có giải quyết không?
- Backpressure and load leveling with queues
- Thêm worker xong DB quá tải còn job vẫn chờ lâu
:::

## Tự kiểm tra về việc dài qua HTTP {#self-check}

**Một job có thể bị nhận lại, và người dùng vẫn cần tra được kết quả của cùng lần yêu cầu.**

Response `202` bị mất. Client gửi lại cùng idempotency key thì API trả gì?

::: details Đáp án
Trả mã job đã lưu nếu đây là cùng yêu cầu và cùng phạm vi quyền. Client tiếp tục theo dõi job đó.
:::

Queue tăng dù mỗi máy worker gần như rảnh. Vì sao?

::: details Đáp án
Có thể bị giới hạn tốc độ hoặc đang chờ DB và dịch vụ khác. So thời gian xử lý và mức tải dependency trước khi scale.
:::

## Nguồn {#sources}

**Các nguồn dưới đây giải thích cơ chế được áp dụng trong ví dụ.**

- [Azure Architecture Center · Asynchronous Request-Reply](https://learn.microsoft.com/en-us/azure/architecture/patterns/asynchronous-request-reply)
- [Azure Architecture Center · Web-Queue-Worker](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/web-queue-worker)
- [Azure Architecture Center · Queue-Based Load Leveling](https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling)
- [Azure Architecture Center · Throttling](https://learn.microsoft.com/en-us/azure/architecture/patterns/throttling)
