---
title: "SQL hay NoSQL: chọn theo mẫu truy cập"
---

# SQL hay NoSQL: chọn theo mẫu truy cập

"SQL hay NoSQL" không phải câu hỏi công nghệ nào nhanh hơn. Nó là câu hỏi **dữ liệu này được đọc ghi theo kiểu gì, cần nhất quán tới đâu, và hình dạng của nó có cố định không**. Database quan hệ như SQL Server lưu bảng chuẩn hoá, join tự do và transaction trên nhiều dòng. Database document như Azure Cosmos DB lưu từng document JSON gom sẵn dữ liệu hay đọc cùng nhau, chia theo partition key để scale ngang. Trang này đi từ một đề xuất hay gặp ("join chậm, đổi sang NoSQL đi"), qua ba tiêu chí chọn, cơ chế partition key và RU của Cosmos DB, rồi chốt chỗ nào của PayoutHub nên ở SQL Server và chỗ nào hợp NoSQL.

Liên quan: [SQL chậm và index](/data/sql-performance), [transaction](/data/transactions), [bảng phình to](/data/large-tables), [nhất quán phân tán](/architecture/distributed-consistency).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="snBad" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headBad" d="M0 0L10 5L0 10z"/></marker><marker id="snOk" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: bảng join được và document chia theo partition {#topic-map}

**Bên trái, SQL Server join nhiều bảng và giữ transaction trên nhiều dòng; bên phải, Cosmos DB đọc rẻ khi query có partition key và đắt khi phải quét mọi partition.** Hàng dưới là tiêu chí schema của mỗi bên và chỗ dữ liệu của PayoutHub nên ở. Bốn bẫy đỏ: đổi database vì join chậm trong khi thiếu index, query thiếu partition key, partition key không đổi được sau khi tạo, và transaction chỉ trong một partition.

<div class="fig">
<svg viewBox="0 0 460 325" style="min-width:0; max-width:620px; margin-inline:auto" role="group" aria-label="Bên trái SQL Server với ba bảng Merchants, Payouts, Conversions nối nhau. Bên phải Cosmos DB container clicks chia ba partition; query thiếu partition key toả ra mọi partition.">
  <text x="115" y="22" font-size="15" text-anchor="middle" font-weight="700">SQL Server</text>
  <text x="345" y="22" font-size="15" text-anchor="middle" font-weight="700">Cosmos DB</text>
  <path class="lnMuted" d="M230 10 V318"/>
  <a :href="$withBase('/data/sql-vs-nosql#consistency')" style="text-decoration:none" aria-label="Join và transaction trên nhiều bảng">
    <path class="ln" d="M110 70 H130 M70 90 L100 120 M170 90 L150 120"/>
    <rect class="box" x="30" y="50" width="80" height="40" rx="6"/><text x="70" y="75" font-size="11" text-anchor="middle">Merchants</text>
    <rect class="boxAcc" x="130" y="50" width="80" height="40" rx="6"/><text x="170" y="75" font-size="11" text-anchor="middle">Payouts</text>
    <rect class="box" x="80" y="120" width="90" height="40" rx="6"/><text x="125" y="145" font-size="11" text-anchor="middle">Conversions</text>
    <text x="120" y="182" font-size="12" text-anchor="middle">Join + transaction nhiều bảng</text>
  </a>
  <a :href="$withBase('/data/sql-vs-nosql#problem')" style="text-decoration:none" aria-label="Join chậm thì xem index trước">
    <circle class="dotBad" cx="38" cy="201" r="4"/><text x="46" y="205" font-size="12" class="badT">Join chậm? Xem index trước</text>
  </a>
  <a :href="$withBase('/data/sql-vs-nosql#cross-partition')" style="text-decoration:none" aria-label="Query thiếu partition key quét mọi partition">
    <rect class="box" x="250" y="40" width="190" height="135" rx="8"/>
    <text x="345" y="60" font-size="11" text-anchor="middle" class="mono">container clicks</text>
    <path class="lnBad dash" d="M345 70 L288 98 M345 70 V98 M345 70 L404 98" marker-end="url(#snBad)"/>
    <rect class="box" x="262" y="100" width="52" height="60" rx="4"/><text x="288" y="152" font-size="9" text-anchor="middle" class="mono">aff-1</text>
    <rect class="box" x="320" y="100" width="52" height="60" rx="4"/><text x="346" y="152" font-size="9" text-anchor="middle" class="mono">aff-2</text>
    <rect class="box" x="378" y="100" width="52" height="60" rx="4"/><text x="404" y="152" font-size="9" text-anchor="middle" class="mono">aff-3</text>
    <rect class="boxAcc" x="274" y="110" width="28" height="10" rx="2"/><rect class="boxAcc" x="274" y="124" width="28" height="10" rx="2"/>
    <rect class="boxAcc" x="332" y="110" width="28" height="10" rx="2"/><rect class="boxAcc" x="390" y="110" width="28" height="10" rx="2"/><rect class="boxAcc" x="390" y="124" width="28" height="10" rx="2"/>
    <circle class="dotBad" cx="250" cy="196" r="4"/><text x="258" y="200" font-size="12" class="badT">Thiếu partition key = quét hết</text>
  </a>
  <a :href="$withBase('/data/sql-vs-nosql#schema')" style="text-decoration:none" aria-label="Schema cố định và document linh hoạt">
    <text x="115" y="240" font-size="12" text-anchor="middle">Schema cố định khi ghi</text>
    <text x="345" y="240" font-size="12" text-anchor="middle">Mỗi document một hình dạng</text>
  </a>
  <a :href="$withBase('/data/sql-vs-nosql#partition-key')" style="text-decoration:none" aria-label="Partition key không đổi được">
    <circle class="dotBad" cx="250" cy="266" r="4"/><text x="258" y="270" font-size="12" class="badT">Partition key không đổi được</text>
  </a>
  <a :href="$withBase('/data/sql-vs-nosql#consistency')" style="text-decoration:none" aria-label="Transaction chỉ trong một logical partition">
    <circle class="dotBad" cx="250" cy="288" r="4"/><text x="258" y="292" font-size="12" class="badT">Transaction trong 1 partition</text>
  </a>
  <a :href="$withBase('/data/sql-vs-nosql#payouthub-choice')" style="text-decoration:none" aria-label="PayoutHub: tiền ở SQL Server, click có thể ở NoSQL">
    <text x="115" y="270" font-size="12" text-anchor="middle" class="okT">Payout, tiền: ở lại đây</text>
    <text x="345" y="314" font-size="12" text-anchor="middle" class="okT">Click tracking: hợp ở đây</text>
  </a>
</svg>
</div>

::: details Câu hỏi thường gặp
- How do you choose between SQL and NoSQL?
- SQL hay NoSQL, chọn theo tiêu chí nào?
- Relational database và document database khác nhau ở đâu?
:::

## 1. "Join nhiều bảng chậm nên muốn đổi NoSQL": vấn đề {#problem}

**Join chậm gần như luôn là query hoặc index chưa đúng, và đổi database không chữa được nguyên nhân đó mà còn mất transaction và join.** Màn hình "payout tháng này của merchant M-8, kèm affiliate và conversion" join bốn bảng, mất 6 giây. Trong cuộc họp có người đề xuất chuyển sang NoSQL "vì NoSQL không phải join".

- Đo trước: query có seek đúng index không, có N+1 không. Hai thứ này ở [SQL chậm](/data/sql-performance#measure) và [N+1](/data/ef-core#n-plus-one); thường sửa xong là về mili giây.
- NoSQL "không phải join" vì dữ liệu đã được **gom sẵn vào một document** lúc ghi. Đổi lại, khi một affiliate đổi tên, mọi document chứa tên đó phải được cập nhật.
- Đổi kho chỉ đáng bàn khi mẫu truy cập thật sự không hợp mô hình quan hệ, như các mục dưới.

::: details Câu hỏi thường gặp
- Should I switch to NoSQL because joins are slow?
- Join nhiều bảng chậm, có nên đổi sang NoSQL không?
- Why doesn't NoSQL need joins?
- Đổi database có chữa được query chậm không?
:::

## 2. Chọn theo mẫu truy cập, không theo tên công nghệ {#access-patterns}

**Mỗi mô hình lưu trữ tối ưu cho một kiểu đọc ghi, nên câu hỏi đầu tiên là "app hỏi dữ liệu này theo cách nào", không phải "database nào hot".** Azure Architecture Center bảo bắt đầu từ mẫu truy cập của workload rồi mới chọn mô hình:

- Đọc theo nhiều chiều, báo cáo, lọc tự do, join: hợp quan hệ, vì query planner tự chọn đường đi trên index.
- Đọc ghi theo một khoá biết trước, cả cụm dữ liệu một lần (một hồ sơ, một giỏ hàng): hợp document, vì một lần đọc theo id lấy đủ.
- Ghi rất nhiều, chỉ thêm, đọc theo khoảng thời gian (click, telemetry): hợp document, column-family hoặc time-series store.

Một hệ thống dùng nhiều kho cho nhiều mẫu truy cập gọi là polyglot persistence. Azure Architecture Center khuyên chỉ tách kho khi mẫu truy cập hoặc vòng đời dữ liệu khác hẳn nhau, tránh tách sớm.

::: details Câu hỏi thường gặp
- What does "choose a database by access pattern" mean?
- Mẫu truy cập (access pattern) là gì?
- What is polyglot persistence?
- Khi nào nên dùng nhiều loại database trong một hệ thống?
:::

## 3. Nhất quán: tiền cần transaction trên nhiều dòng {#consistency}

**Khi một nghiệp vụ phải đổi nhiều bản ghi cùng lúc hoặc không đổi gì, kho dữ liệu phải có transaction bao được tất cả bản ghi đó.** Duyệt payout ở PayoutHub đánh dấu 50 conversion là `Paid`, tạo một dòng `Payouts` và một dòng audit, tất cả trong một transaction ([tất cả hoặc không gì](/data/transactions#atomicity)).

- Cosmos DB có transaction ACID cho nhiều item, nhưng **chỉ trong một logical partition** (các item cùng giá trị partition key). Conversion của nhiều affiliate nằm ở nhiều partition thì không bọc chung được.
- Cosmos DB có năm mức nhất quán, mặc định là Session (thấy được những gì chính session mình đã ghi). Mức Strong và Bounded staleness tốn khoảng gấp đôi RU khi đọc.
- Vì vậy dữ liệu tiền, nơi một lần duyệt chạm nhiều bản ghi khác khoá, hợp ở database quan hệ hơn.

::: details Câu hỏi thường gặp
- Does Cosmos DB support transactions across partitions?
- Cosmos DB có transaction nhiều document không?
- What consistency levels does Cosmos DB offer?
- Vì sao dữ liệu tiền nên ở database quan hệ?
:::

## 4. Schema: cố định khi ghi hay linh hoạt từng document {#schema}

**Database quan hệ kiểm schema lúc ghi, nên dữ liệu sai hình dạng bị chặn ngay; document database cho mỗi document một hình dạng, nên app phải tự giữ kỷ luật.** Với payout, cột `Amount decimal(18,2) NOT NULL` và khoá ngoại tới `Merchants` là hàng rào miễn phí. Với sự kiện click, mỗi nguồn tracking gửi kèm field khác nhau (UTM, sub id, thiết bị); ép vào một bảng cố định thì hoặc thêm cột liên tục, hoặc gom vào cột JSON.

- Schema linh hoạt không có nghĩa là không có schema: code đọc vẫn phải xử lý document cũ thiếu field mới (nhận định).
- SQL Server cũng lưu được JSON trong cột, nên "một vài field linh hoạt" chưa đủ lý do để đổi kho.

::: details Câu hỏi thường gặp
- Schema-on-write vs schema-on-read: what is the difference?
- Schema linh hoạt của NoSQL có lợi gì, hại gì?
- Dữ liệu có field thay đổi liên tục thì lưu ở đâu?
:::

## 5. Cosmos DB: partition key quyết định chi phí và giới hạn {#partition-key}

**Cosmos DB chia dữ liệu theo giá trị partition key, mỗi giá trị là một logical partition, nên chọn key nào là chọn query nào rẻ, query nào đắt.** Chi phí tính bằng RU (request unit: đơn vị gộp CPU, IO, bộ nhớ mà một thao tác tiêu tốn). Đọc một item 1 KB theo id và partition key tốn 1 RU.

- Một logical partition chứa tối đa 20 GB; một physical partition phục vụ tối đa 10.000 RU/s. Key có ít giá trị (vd `country`) dồn tải vào vài partition nóng.
- Chọn key **có nhiều giá trị**, phân đều tải đọc ghi, và hay có mặt trong điều kiện `=` của query. Với click, `affiliateId` thoả cả ba, vì dashboard luôn hỏi "click của affiliate này".
- Giá trị partition key của một item **không sửa tại chỗ được**; muốn đổi key của cả container thì phải chép dữ liệu sang container mới. Vì vậy chọn sai rất đắt để sửa.

::: details Câu hỏi thường gặp
- How do I choose a partition key in Cosmos DB?
- Partition key trong Cosmos DB là gì?
- What is a request unit (RU)?
- Đổi partition key sau khi tạo container được không?
:::

### Query cross-partition tốn RU {#cross-partition}

**Query không có partition key trong điều kiện phải được gửi tới mọi physical partition, nên chi phí và độ trễ tăng theo số partition.** Container `clicks` partition theo `affiliateId`. Dashboard affiliate (`WHERE c.affiliateId = 'aff-1'`) chỉ chạm một partition. Báo cáo merchant (`WHERE c.merchantId = 'M-8'`) không có partition key nên toả ra mọi partition (fan-out); Microsoft Learn ghi thêm khoảng 2–3 RU cho mỗi physical partition bị kiểm.

- Báo cáo merchant chạy thường xuyên thì gom sẵn vào một container khác partition theo `merchantId` (tương tự [bảng tổng hợp](/data/large-tables#rollup)).
- Hierarchical partition key (tối đa ba cấp, vd `merchantId` rồi `affiliateId`) giúp khi một giá trị cấp một vượt 20 GB.

::: details Câu hỏi thường gặp
- Why are cross-partition queries expensive in Cosmos DB?
- Query cross-partition tốn RU là vì sao?
- What is a fan-out query?
- Hierarchical partition key dùng khi nào?
:::

## 6. PayoutHub: payout ở SQL Server, click có thể ở NoSQL {#payouthub-choice}

**Mỗi loại dữ liệu trong PayoutHub có mẫu truy cập riêng, nên câu trả lời đúng là chia theo dữ liệu, không chọn một kho cho tất cả.**

- **Merchant, affiliate, conversion, payout**: quan hệ chặt, duyệt payout là transaction nhiều dòng, kế toán cần báo cáo lọc tự do. Ở lại SQL Server.
- **Sự kiện click** (giả định 5 triệu click mỗi ngày, như ở [bảng phình to](/data/large-tables#problem)): chỉ thêm, đọc theo affiliate và khoảng thời gian, field thay đổi theo nguồn. Hợp Cosmos DB partition theo `affiliateId`, hoặc vẫn ở SQL Server với partition theo tháng ([partition](/data/large-tables#partition)).
- Thêm một kho là thêm vận hành, backup, giám sát và một đường đồng bộ; nếu SQL Server với partition và bảng tổng hợp còn chịu được thì giữ một kho (nhận định).

::: details Câu hỏi thường gặp
- Which PayoutHub data should stay in SQL Server?
- Click tracking có nên dùng NoSQL không?
- Payout và tiền nên lưu ở database nào?
:::

## 7. Trade-off khi chọn SQL hay NoSQL {#trade-offs}

**Database quan hệ đổi khả năng scale ngang lấy join, ràng buộc và transaction rộng; document database đổi ngược lại.**

- Chọn quan hệ khi dữ liệu có cấu trúc chặt, cần toàn vẹn tham chiếu, query phức tạp và báo cáo, và tải nằm trong khoảng một server chịu được (tài liệu .NET Architecture ghi "hàng nghìn transaction mỗi giây").
- Chọn NoSQL khi tải rất lớn cần độ trễ ổn định, dữ liệu đọc theo khoá, quan hệ phi chuẩn hoá được, hoặc cần nhân bản nhiều vùng với quyền chọn mức nhất quán.
- Đừng chọn NoSQL vì "không phải viết migration": schema chỉ chuyển từ database vào code đọc.

::: details Câu hỏi thường gặp
- When is a relational database the better choice?
- Khi nào không nên dùng NoSQL?
- What do you give up when moving from SQL to NoSQL?
:::

## Câu hỏi phỏng vấn về SQL và NoSQL {#interview}

**Hai câu hay gặp: chọn kho cho một hệ thống cụ thể, và chọn partition key.**

### Hệ thống của bạn nên dùng SQL hay NoSQL? {#sql-or-nosql}

::: tip Trả lời nhanh
Chia theo dữ liệu: tiền và payout cần transaction nhiều dòng và báo cáo nên ở SQL Server; sự kiện click chỉ thêm, đọc theo affiliate thì có thể ở Cosmos DB. Quyết theo mẫu truy cập, nhất quán, schema. Xem [mẫu truy cập](#access-patterns) và [PayoutHub](#payouthub-choice).
:::

::: details Câu trả lời mẫu (English)
- I decide per data set, by access pattern, consistency needs and schema shape.
- Payouts: multi-row transactions, referential integrity, ad-hoc reporting, so relational.
- Click events: append-only, high volume, always read by affiliate and time range, so a document store partitioned by affiliate fits.
- Every extra store adds operations cost, so I first check whether partitioning in SQL Server is enough.
:::

::: warning Bẫy & follow-up
- "NoSQL nhanh hơn": chỉ nhanh với query có partition key; query lọc theo chiều khác thành fan-out.
- Follow-up: "Join chậm thì đổi NoSQL không?" Đo plan và index trước ([vấn đề](#problem)).
:::

::: details Câu hỏi thường gặp
- How do you decide between relational and NoSQL in a system design interview?
- Phỏng vấn hỏi chọn SQL hay NoSQL thì trả lời thế nào?
- Có nên dùng hai loại database trong một hệ thống không?
:::

### Chọn partition key cho Cosmos DB thế nào? {#choose-partition-key}

::: tip Trả lời nhanh
Key có nhiều giá trị, phân đều tải, và có mặt trong điều kiện `=` của query chính; không đổi được sau khi tạo. Xem [partition key](#partition-key) và [cross-partition](#cross-partition).
:::

::: details Câu trả lời mẫu (English)
- Start from the hottest query; the partition key should be in its equality filter.
- High cardinality and even distribution of storage and RU.
- Transactions only work inside one logical partition, so group items that change together.
- Respect the 20 GB logical partition limit; use hierarchical keys if one value can grow past it.
:::

::: warning Bẫy & follow-up
- Key ít giá trị (`country`, `status`) tạo partition nóng.
- Follow-up: "Chọn sai thì sao?" Phải chép sang container mới với key mới.
:::

::: details Câu hỏi thường gặp
- What makes a good Cosmos DB partition key?
- Partition key tốt có đặc điểm gì?
- What is a hot partition?
:::

## Tự kiểm tra: SQL hay NoSQL {#self-check}

**Mỗi câu kiểm một cơ chế trên trang, thử trả lời trước khi mở đáp án.**

1. Container `clicks` partition theo `affiliateId`. Vì sao báo cáo theo `merchantId` tốn RU hơn nhiều so với dashboard affiliate?

::: details Đáp án
Query không có partition key trong điều kiện nên phải gửi tới mọi physical partition (fan-out), mỗi partition cộng thêm chi phí. Dashboard affiliate chỉ chạm một partition.
:::

2. Nếu đưa payout và conversion vào Cosmos DB partition theo `affiliateId`, duyệt một payout gồm conversion của một affiliate có atomic được không? Còn payout gộp nhiều affiliate thì sao?

::: details Đáp án
Một affiliate thì được, vì các item cùng logical partition có transaction. Gộp nhiều affiliate thì không, vì transaction không vượt qua partition; phải tự xử lý bù trừ.
:::

3. Vì sao "đổi sang NoSQL để khỏi viết migration" là lập luận sai?

::: details Đáp án
Schema không mất đi mà chuyển vào code đọc: code phải xử lý cả document cũ thiếu field lẫn document mới. Việc đổi hình dạng dữ liệu vẫn phải được làm, chỉ là không có công cụ migration kiểm hộ.
:::

## Nguồn {#sources}

- [Azure Architecture Center · Understand data store models](https://learn.microsoft.com/azure/architecture/guide/technology-choices/data-store-overview): quan hệ, document, key-value, column-family, time series, polyglot persistence, bắt đầu từ mẫu truy cập.
- [Microsoft Learn · Relational vs. NoSQL data (.NET cloud-native)](https://learn.microsoft.com/dotnet/architecture/cloud-native/relational-vs-nosql-data): bảng khi nào chọn mỗi loại, CAP, mức nhất quán Cosmos DB.
- [Microsoft Learn · Partitioning and horizontal scaling in Azure Cosmos DB](https://learn.microsoft.com/azure/cosmos-db/partitioning-overview): 20 GB, 10.000 RU/s, chọn key, fan-out 2–3 RU mỗi partition, transaction trong logical partition, hierarchical key.
- [Microsoft Learn · Request Units in Azure Cosmos DB](https://learn.microsoft.com/azure/cosmos-db/request-units): định nghĩa RU, point read 1 KB = 1 RU, Strong tốn gấp đôi khi đọc.
- Nhận định: schema linh hoạt vẫn cần kỷ luật ở code đọc, giữ một kho khi SQL Server còn chịu được.
