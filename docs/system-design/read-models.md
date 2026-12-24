---
title: "Báo cáo nặng: CQRS, materialized view và event sourcing"
---

# Báo cáo nặng: CQRS, materialized view và event sourcing

Một báo cáo theo merchant liên tục tính lại toàn bộ payout trong kỳ. Khi lượng đọc tăng, truy vấn báo cáo tranh tài nguyên với màn hình duyệt. [Kiến trúc ứng dụng](/architecture/app-architecture#cqrs) giới thiệu cách tách model. Trang này theo tiếp chuyện dữ liệu báo cáo được tạo và cập nhật ra sao.

## Bản đồ chủ đề về read model cho báo cáo {#topic-map}

**Đường ghi giữ quyết định duyệt, đường đọc lấy kết quả tổng hợp đã được dựng trước.**

<div class="fig">
<svg style="min-width:0;max-width:680px;margin:auto" viewBox="0 0 440 220" role="group" aria-label="Đường ghi giữ quyết định duyệt, đường đọc lấy kết quả tổng hợp đã được dựng trước.">
<g text-anchor="middle" font-size="15">
<a style="text-decoration:none" :href="$withBase('/system-design/read-models#cqrs')">
<rect class="boxAcc" x="18" y="32" width="130" height="44" rx="8"/>
<text x="83" y="59">Duyệt payout</text><path class="lnAcc" d="M148 54h144l-8-5m8 5-8 5"/>
<text x="220" y="44">Luật ghi</text><rect class="box" x="292" y="32" width="130" height="44" rx="8"/>
<text x="357" y="59">Payouts</text>
</a>
<a style="text-decoration:none" :href="$withBase('/system-design/read-models#projection')">
<path class="lnAcc" d="M357 76v57l-5-8m5 8 5-8"/>
<text x="271" y="109" class="badT">Có độ trễ</text>
<rect class="boxAcc" x="292" y="133" width="130" height="44" rx="8"/>
<text x="357" y="160">Tổng đã tính</text>
<path class="ln" d="M148 155h144l-8-5m8 5-8 5"/>
<text x="220" y="147">Đọc nhanh</text><text x="83" y="160">Báo cáo</text>
</a>
<a style="text-decoration:none" :href="$withBase('/system-design/read-models#event-sourcing')">
<text x="220" y="199" class="badT">Lưu trạng thái hay lưu chuỗi event?</text>
</a>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- How does CQRS speed up reports?
- Dữ liệu tổng hợp nằm ở đâu?
- Lưu event có phải để tăng tốc đọc không?
:::

## 1. Truy vấn báo cáo làm chậm luồng duyệt payout {#problem}

**Tổng hợp lại từ dữ liệu chi tiết ở mỗi lượt đọc khiến chi phí truy vấn lặp lại, nên báo cáo nặng có thể tranh tài nguyên với luồng ghi.**

Nhân cần tổng tiền đã duyệt theo merchant và tuần. Khi càng nhiều người cùng mở báo cáo, DB lặp lại `JOIN` và `GROUP BY` trên cùng khoảng dữ liệu. Kiểm execution plan và [index](/data/sql-performance#fix) trước. Nếu truy vấn đã hợp lý mà tải lặp vẫn cao, mới chuyển phần tính tổng sang trước thời điểm đọc (nhận định).

::: details Câu hỏi thường gặp
- Why does reporting affect transactional endpoints?
- Khi nào index không đủ cho báo cáo?
- Dấu hiệu nào nên tách read model?
:::

## 2. CQRS tách model ghi và model đọc {#cqrs}

**Command Query Responsibility Segregation (CQRS) tách model đổi trạng thái và model phục vụ truy vấn, nên mỗi bên tối ưu theo việc của mình.**

Command `ApprovePayout` kiểm điều kiện nghiệp vụ rồi đổi trạng thái. Query báo cáo chỉ cần merchant, tuần và tổng tiền. Bước đầu hai model dùng chung database. Nhân có thể đổi truy vấn và hình dạng dữ liệu đọc mà giữ nguyên quy tắc duyệt. Cần một bước tiếp theo nếu mỗi lượt đọc vẫn phải tính toàn bộ tổng.

::: details Câu hỏi thường gặp
- Does CQRS require two databases?
- Command và query làm việc gì?
- Read model có cần giữ đủ dữ liệu của write model không?
:::

## 3. Materialized view lưu sẵn tổng và cập nhật bằng projection {#projection}

**Materialized view lưu kết quả đã tính, nên đường đọc nhanh hơn và phải chấp nhận chi phí cập nhật dữ liệu dẫn xuất.**

Một *projection* là bước dựng dữ liệu đọc từ dữ liệu nguồn. Sau commit, worker nhận `PayoutApproved` và cập nhật bảng tổng theo merchant và tuần. Bảng tổng này là một materialized view theo nghĩa pattern. Với luồng async, báo cáo có thể trễ, nên hiện thời điểm đã cập nhật. Vì message có thể giao lại, lưu dấu event đã xử lý cùng lần cập nhật tổng, tránh cộng trùng.

```mermaid
sequenceDiagram
    participant W as Đường ghi
    participant P as Projection
    participant R as Báo cáo
    W->>W: Commit payout 42
    R->>P: Đọc tổng cũ
    W-->>P: PayoutApproved
    P->>P: Ghi tổng mới + event ID
    R->>P: Đọc tổng mới
```

::: details Câu hỏi thường gặp
- How does a materialized view stay up to date?
- Projection bị giao lại event thì tránh cộng trùng thế nào?
- Vừa duyệt xong báo cáo chưa đổi có phải lỗi?
:::

## 4. Event sourcing lưu chuỗi event làm nguồn sự thật {#event-sourcing}

**Event sourcing lưu các thay đổi đã xảy ra làm nguồn chính, nên trạng thái hiện tại có thể được dựng lại bằng replay.**

Với dữ liệu trạng thái bình thường, dòng `Payouts` là nguồn chính, còn message `PayoutApproved` thông báo thay đổi cho projection. Nếu chuyển sang event sourcing, `PayoutRequested` rồi `PayoutApproved` là các bản ghi nguồn. *Replay* là áp lại event theo thứ tự để dựng trạng thái hiện tại hoặc tạo projection mới. Audit log bên cạnh bảng trạng thái chỉ là lịch sử phụ nếu app vẫn coi bảng là nguồn chính.

::: details Câu hỏi thường gặp
- What is event sourcing?
- Có event và outbox đã là event sourcing chưa?
- Replay khác đọc bảng trạng thái thế nào?
:::

## 5. Trade-off khi tính sẵn hoặc lưu toàn bộ event {#trade-offs}

**Chỉ dùng dữ liệu dẫn xuất khi lợi ích đọc đáng với độ trễ và công vận hành của đường dựng dữ liệu.**

Khi báo cáo chấp nhận trễ, bảng tổng có thể đủ. Khi nghiệp vụ cần tái dựng chính xác các bước đã xảy ra hoặc sinh projection mới từ quá khứ, mới đánh giá event sourcing. Event sống lâu hơn code, nên cần cách đọc nhiều phiên bản event, kiểm replay và sửa dữ liệu bằng event mới. Giữ query đơn giản khi lưu lượng chưa tạo áp lực (nhận định).

::: details Câu hỏi thường gặp
- When should you avoid event sourcing?
- What is the cost of maintaining projections?
- Khi nào view tính sẵn là đủ?
:::

## Câu hỏi phỏng vấn về read model cho báo cáo {#interview}

**Phân biệt model phục vụ đọc, bảng tổng dẫn xuất và dữ liệu được dùng làm nguồn sự thật.**

### CQRS có bắt buộc tách hai database không? {#two-stores-q}

**CQRS tách model theo trách nhiệm, còn hai model có thể cùng dùng một database.**

::: tip Trả lời nhanh
Cho ví dụ command duyệt kiểm luật, query báo cáo chỉ cần tổng tiền. [Xem cơ chế](/system-design/read-models#cqrs).
:::

::: details Câu trả lời mẫu (English)
- Separate read and write models
- Start with one data store if sufficient
:::

::: warning Bẫy & follow-up
Tách database và cập nhật async mới phát sinh chuyện đồng bộ hai store.
:::

::: details Câu hỏi thường gặp
- Does CQRS require two separate databases?
- CQRS có phải tách hai database không?
- CQRS with a single data store
- Tách read DB xong báo cáo bị lệch với dữ liệu gốc
:::

### Làm sao cập nhật bảng tổng mà không cộng cùng một payout hai lần? {#projection-q}

**Projection cần xử lý idempotent vì message có thể xuất hiện lại sau lần ghi thành công.**

::: tip Trả lời nhanh
Ghi dấu event đã xử lý và số tổng cùng một transaction tại read store. [Xem cơ chế](/system-design/read-models#projection).
:::

::: details Câu trả lời mẫu (English)
- Persist the processed event ID
- Apply aggregate and marker atomically
:::

::: warning Bẫy & follow-up
Phân biệt cùng event được giao lại với hai event nghiệp vụ khác nhau cho một payout.
:::

::: details Câu hỏi thường gặp
- How to update a summary table without counting a payout twice?
- Cập nhật bảng tổng sao cho không cộng trùng?
- Idempotent projections with processed event IDs
- Message giao lại làm tổng tiền báo cáo bị gấp đôi
:::

### Event sourcing khác audit log bên cạnh bảng thế nào? {#event-source-q}

**Trong event sourcing, chuỗi event có thẩm quyền để dựng trạng thái, còn audit log có thể chỉ là lịch sử phụ.**

::: tip Trả lời nhanh
Chỉ ra hệ thống đọc nguồn nào khi cần dựng lại payout từ đầu. [Xem cơ chế](/system-design/read-models#event-sourcing).
:::

::: details Câu trả lời mẫu (English)
- Events as source of truth
- Rebuild state by ordered replay
:::

::: warning Bẫy & follow-up
Phát event cho report worker vẫn có thể dùng dòng payout làm nguồn chính.
:::

::: details Câu hỏi thường gặp
- How is event sourcing different from an audit log table?
- Event sourcing khác audit log thế nào?
- Event store as source of truth
- Có bảng lịch sử rồi thì có phải là event sourcing chưa?
:::

## Tự kiểm tra về read model cho báo cáo {#self-check}

**Nhân xác định được nguồn sự thật và phần dữ liệu có thể tính lại từ nguồn đó.**

Projection còn trễ sau khi duyệt. Màn hình nên dùng tổng đó để quyết định có được duyệt tiếp không?

::: details Đáp án
Dùng write model và kiểm ràng buộc tại thao tác ghi. Tổng dẫn xuất phù hợp cho báo cáo theo hợp đồng độ trễ.
:::

Xóa bảng tổng rồi chạy lại từ dữ liệu nguồn thì hệ thống có nhất thiết dùng event sourcing?

::: details Đáp án
Có thể dựng lại từ dòng trạng thái hiện tại. Event sourcing chỉ đúng khi chính chuỗi event là nguồn trạng thái.
:::

## Nguồn {#sources}

**Các nguồn dưới đây giải thích cơ chế được áp dụng trong ví dụ.**

- [Azure Architecture Center · CQRS](https://learn.microsoft.com/en-us/azure/architecture/patterns/cqrs)
- [Azure Architecture Center · Materialized View](https://learn.microsoft.com/en-us/azure/architecture/patterns/materialized-view)
- [Azure Architecture Center · Event Sourcing](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing)
