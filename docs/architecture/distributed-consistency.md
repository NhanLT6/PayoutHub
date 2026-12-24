---
title: "Nhất quán phân tán: strong, eventual và CAP"
---

# Nhất quán phân tán: strong, eventual và CAP

Nhân vừa duyệt payout 42. Màn hình chi tiết hiện “Đã duyệt”, còn báo cáo đọc từ một replica vẫn hiện “Chờ duyệt”. Ví dụ minh họa này nối độ trễ sao chép với strong consistency, eventual consistency và lựa chọn khi hai bản sao mất liên lạc. [Transaction và lock](/data/transactions) bảo vệ phần ghi trong một database.

## Bản đồ chủ đề về nhất quán phân tán {#topic-map}

**Bản chính đã có trạng thái mới trong khi replica còn cũ hoặc mất kết nối.**

<div class="fig">
<svg style="min-width:0;max-width:680px;margin:auto" viewBox="0 0 440 220" role="group" aria-label="Bản chính đã có trạng thái mới trong khi replica còn cũ hoặc mất kết nối.">
<g text-anchor="middle" font-size="15">
<a style="text-decoration:none" :href="$withBase('/architecture/distributed-consistency#problem')">
<text x="115" y="26">Primary</text><text x="325" y="26">Replica</text>
<path class="ln" d="M115 34v15m0 24v21M325 34v15m0 24v21M115 152v36m210-36v36"/>
<text x="115" y="65" class="accT">Commit đã duyệt</text><text x="325" y="65" class="badT">Còn chờ duyệt</text>
</a>
<a style="text-decoration:none" :href="$withBase('/architecture/distributed-consistency#read-guarantees')">
<rect x="38" y="94" width="154" height="58" rx="8" class="boxAcc"/>
<rect x="248" y="94" width="154" height="58" rx="8" class="box"/>
<text x="115" y="119">Đọc để duyệt</text><text x="115" y="140">Cần chắc chắn</text>
<text x="325" y="119">Đọc báo cáo</text><text x="325" y="140">Chịu được trễ</text>
</a>
<a style="text-decoration:none" :href="$withBase('/architecture/distributed-consistency#cap')">
<path class="ln" d="M192 123h17m22 0h17"/>
<path class="ln" d="M214 112l12 22m0-22-12 22"/>
<text x="220" y="183" class="badT">Đứt liên lạc</text>
</a>
<a style="text-decoration:none" :href="$withBase('/architecture/distributed-consistency#pacelc')">
<text x="220" y="210" class="badT">Mạng ổn vẫn có độ trễ sao chép</text>
</a>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- Why can a replica read stale data?
- Một payout có thể hiện hai trạng thái thế nào?
- CAP áp dụng ở đoạn nào?
:::

## 1. Vì sao read replica trả trạng thái payout cũ? {#problem}

**Replica cập nhật bất đồng bộ có thể chưa nhận commit vừa xong, nên hai đường đọc tạm thời cho hai trạng thái khác nhau.**

Replica là bản sao dữ liệu mà hệ thống có thể dùng để phục vụ đọc. Màn hình chi tiết vừa đọc bản mới, còn báo cáo nhận bản cũ. Đó là *replication lag*, khoảng trễ để bản sao bắt kịp. Bản đọc cũ trở thành lỗi nghiệp vụ nếu app dùng nó làm căn cứ gửi thêm lệnh thanh toán.

```text
Primary   Chờ duyệt ── commit Đã duyệt ──────────────
Replica   Chờ duyệt ────────── đọc bản cũ ── Đã duyệt
```

::: details Câu hỏi thường gặp
- Why does a read replica return stale data?
- Replication lag là gì?
- Vì sao vừa lưu xong mà refresh lại thấy giá trị cũ?
:::

## 2. Strong, eventual và read-your-writes cho từng đường đọc {#read-guarantees}

**Đường đọc chọn cam kết nhất quán theo việc người dùng sẽ làm với giá trị nhận được.**

Với strong consistency theo nghĩa *linearizability*, một read bắt đầu sau khi write đã hoàn tất phải thấy write đó hoặc một write mới hơn. Eventual consistency cho phép tạm đọc cũ, các bản sao có thể hội tụ khi cập nhật dừng và đồng bộ tiếp tục. *Read-your-writes* bảo đảm người dùng đọc thấy thay đổi của chính mình trong phạm vi session được hỗ trợ.

Cho báo cáo đọc replica và hiện thời điểm dữ liệu. Sau khi Nhân duyệt, đọc kết quả từ nguồn có cam kết phù hợp. Bước chuyển tiền kiểm điều kiện ngay ở [lệnh ghi nguyên tử](/data/transactions), vì trạng thái vẫn có thể đổi giữa read và write (nhận định).

::: details Câu hỏi thường gặp
- What is strong vs eventual consistency?
- Read-your-writes là gì?
- Khi nào đọc replica, khi nào phải kiểm lúc ghi?
:::

## 3. CAP khi primary và replica mất liên lạc {#cap}

**Khi mạng bị partition, một hệ phân tán không đồng thời bảo đảm linearizability và trả kết quả thành công cho mọi yêu cầu tới node còn hoạt động.**

*Partition* là lúc các nhóm node không truyền được message qua lại. Replica nhận câu hỏi “payout 42 đã duyệt chưa?” nhưng không biết primary có vừa nhận cập nhật hay chưa. Nếu trả dữ liệu cục bộ, kết quả có thể cũ. Nếu đợi xác nhận hoặc từ chối, đường đọc mất bảo đảm availability theo nghĩa của CAP. CAP là Consistency, Availability, Partition tolerance.

```mermaid
sequenceDiagram
    participant P as Primary
    participant R as Replica
    participant U as Báo cáo
    Note over P,R: Liên lạc bị cắt
    U->>R: Đọc payout 42
    alt Ưu tiên trả kết quả
        R-->>U: Trạng thái cục bộ
    else Yêu cầu đọc linearizable
        R-->>U: Không phục vụ đọc nếu không xác minh được
    end
```

::: details Câu hỏi thường gặp
- Does CAP mean pick any two?
- Partition khác replica lag thế nào?
- Availability trong CAP khác uptime ra sao?
:::

## 4. PACELC giải thích cái giá khi mạng vẫn chạy {#pacelc}

**PACELC xét availability và consistency lúc partition, rồi xét latency và consistency khi hệ thống hoạt động bình thường.**

Đọc cách viết `P → A/C, Else → L/C`: có partition thì xét khả năng phục vụ và nhất quán. Lúc không có partition, vẫn có thể phải chờ xác nhận qua mạng để đáp ứng cam kết nhất quán. Với traffic nhiều vùng, kiểm cả đường ghi và đọc. Azure Cosmos DB minh họa cách các mức consistency khác nhau dùng cơ chế xác nhận khác nhau và có điều kiện triển khai riêng.

::: details Câu hỏi thường gặp
- What does PACELC add to CAP?
- Khi mạng ổn thì vì sao strong consistency có thể chậm?
- Xác nhận giữa các region đặt vào read hay write?
:::

## 5. Trade-off từ transaction một DB sang 2PC hoặc saga {#trade-offs}

**Transaction cục bộ bảo vệ dữ liệu cùng database, còn cam kết qua nhiều dịch vụ cần cách phối hợp và xử lý lỗi riêng.**

Two-phase commit (2PC) cho coordinator hỏi từng bên có thể commit rồi thông báo quyết định chung. Bên đã chuẩn bị có thể phải chờ nếu mất liên lạc với coordinator. [Saga](/architecture/messaging#saga) commit từng bước bằng transaction cục bộ và thực hiện hành động bù khi cần. Với chuyển tiền đã hoàn tất, bước bù là nghiệp vụ riêng và có thể không thực hiện được. Giữ luật duyệt payout trong một transaction khi các bảng cùng DB (nhận định).

::: details Câu hỏi thường gặp
- When would you choose a saga over two-phase commit?
- Saga có giống rollback transaction không?
- CAP có quyết định nên dùng 2PC hay saga không?
:::

## Câu hỏi phỏng vấn về nhất quán phân tán {#interview}

**Giải thích nhất quán bằng lời hứa với một đường đọc hoặc ghi cụ thể khi mạng chậm hay bị cắt.**

### CAP có phải cứ chọn hai trong ba thuộc tính không? {#cap-q}

**Khi xảy ra partition, chi phí để giữ linearizability là có yêu cầu không thể được phục vụ thành công.**

::: tip Trả lời nhanh
Dùng ví dụ replica không xác nhận được primary vừa ghi gì. [Xem cơ chế](/architecture/distributed-consistency#cap).
:::

::: details Câu trả lời mẫu (English)
- When the network partitions
- Preserve linearizability or keep answering locally
:::

::: warning Bẫy & follow-up
CAP availability là bảo đảm theo mô hình của định lý, khác chỉ số uptime đo theo tháng.
:::

::: details Câu hỏi thường gặp
- Does CAP mean pick two out of three?
- CAP có đúng là chọn 2 trong 3 không?
- What does CAP really say during a network partition?
- Mạng giữa hai node bị cắt thì hệ thống nên trả lời hay từ chối?
:::

### Vừa duyệt payout mà màn hình vẫn hiện chờ duyệt. Sửa ở đâu? {#replica-q}

**Đường đọc sau write cần đúng cam kết của use case nếu replica bất đồng bộ có thể còn cũ.**

::: tip Trả lời nhanh
Đọc từ nguồn có cam kết read-your-writes hoặc dùng kết quả write cho màn hình xác nhận. [Xem cơ chế](/architecture/distributed-consistency#read-guarantees).
:::

::: details Câu trả lời mẫu (English)
- Trace which replica was read
- Guarantee read-your-writes where it matters
:::

::: warning Bẫy & follow-up
Hiện đúng trên UI vẫn cần kiểm điều kiện khi thực thi lệnh.
:::

::: details Câu hỏi thường gặp
- Approved a payout but the screen still shows pending, why?
- Vừa duyệt mà màn hình vẫn pending
- Read-your-writes with async replicas
- Đọc từ read replica bị trễ nên thấy trạng thái cũ
:::

### PACELC có ích gì khi cả hai node đều khỏe? {#pacelc-q}

**PACELC nhắc rằng thời gian phối hợp qua mạng vẫn góp vào độ trễ lúc vận hành bình thường.**

::: tip Trả lời nhanh
Cho ví dụ write phải chờ được xác nhận ở vùng khác. [Xem cơ chế](/architecture/distributed-consistency#pacelc).
:::

::: details Câu trả lời mẫu (English)
- Measure normal-path coordination latency
- Choose guarantees per operation
:::

::: warning Bẫy & follow-up
Hỏi rõ cam kết của thao tác và cấu hình replication trước khi kết luận.
:::

::: details Câu hỏi thường gặp
- What does PACELC add beyond CAP?
- PACELC dùng làm gì khi không có partition?
- Latency vs consistency in normal operation
- Write chậm vì phải chờ replica ở vùng khác xác nhận
:::

## Tự kiểm tra về nhất quán phân tán {#self-check}

**Nhân cần chỉ ra bản sao nào giữ dữ liệu mới và thao tác nào được phép đọc bản cũ.**

Báo cáo đọc replica cũ. Có nên gửi lệnh chuyển tiền dựa trên trạng thái từ báo cáo không?

::: details Đáp án
Kiểm điều kiện trên nguồn ghi có thẩm quyền trong thao tác nguyên tử. Báo cáo có thể còn trễ.
:::

Nếu replica mất liên lạc nhưng vẫn trả bản gần nhất, hệ thống đang ưu tiên gì?

::: details Đáp án
Ưu tiên phục vụ đường đọc đó. Giá trị có thể cũ vì node không xác nhận được write đã xảy ra ở bên kia.
:::

## Nguồn {#sources}

**Các nguồn dưới đây giải thích cơ chế được áp dụng trong ví dụ.**

- [Gilbert và Lynch · Brewer’s Conjecture and the Feasibility of Consistent, Available, Partition-Tolerant Web Services](https://groups.csail.mit.edu/tds/papers/Gilbert/Brewer6.pdf)
- [Daniel Abadi · Consistency Tradeoffs in Modern Distributed Database System Design](https://www.cs.umd.edu/~abadi/papers/abadi-pacelc.pdf)
- [Microsoft Learn · Consistency levels in Azure Cosmos DB](https://learn.microsoft.com/en-us/azure/cosmos-db/consistency-levels)
- [Azure Architecture Center · Saga](https://learn.microsoft.com/en-us/azure/architecture/patterns/saga)
- [Azure Architecture Center · Compensating Transaction](https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction)
