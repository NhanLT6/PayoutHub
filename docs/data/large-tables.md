---
title: "Bảng phình to: partition, archive, sharding"
---

# Bảng phình to: partition, archive, sharding

Bảng ghi hành vi người dùng (xem sản phẩm, nhấn link affiliate) là bảng lớn nhanh nhất trong một hệ affiliate: một sản phẩm có nhiều affiliate quảng bá, mỗi affiliate có rất nhiều người xem, và mỗi lượt là một dòng. Trang này đi theo bảng `Clicks` từ lúc vài triệu dòng tới vài tỷ dòng: mỗi bậc chữa cái đau của bậc trước, sharding là bậc cuối chứ không phải bậc đầu. Phần cuối nói cách sửa khi thiết kế ban đầu không tính tới chuyện này. Đọc trước [SQL chậm và index](/data/sql-performance) nếu chưa quen execution plan.

## Bản đồ chủ đề: bảng phình to, partition, archive, sharding {#topic-map}

**Bảng `Clicks` lên vài tỷ dòng được chữa theo một cái thang năm bậc: index đúng và keyset, bảng tổng hợp `ClickDaily` theo ngày, partition mỗi ngăn một tháng, archive ngăn cũ sang columnstore hoặc blob, và cuối cùng mới là sharding ra nhiều server.** Ba bẫy hay bị hỏi (đánh dấu đỏ): query thiếu `ClickedAt` phải mở mọi ngăn, hot shard, và query phải hỏi mọi shard. Ô cuối là cách sửa khi thiết kế sai từ đầu: từng bước, không dừng hệ thống.

<div class="fig">
<svg viewBox="0 0 720 360" style="min-width: 0; max-width: 720px; margin-inline: auto" role="group" aria-label="Bảng Clicks chia thành các ngăn theo tháng. Dashboard seek vào ngăn mới nhất, bảng tổng hợp nhận dữ liệu từ các ngăn, ngăn cũ chuyển xuống archive, bên phải là chia ra nhiều server.">
  <defs>
    <marker id="ltArrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker>
  </defs>
  <text x="60" y="140" font-size="13" font-weight="700">Bảng Clicks · 2 tỷ dòng</text>
  <rect class="box dash" x="60" y="150" width="44" height="80" rx="4"/>
  <rect class="box dash" x="106" y="150" width="44" height="80" rx="4"/>
  <rect class="box" x="152" y="150" width="44" height="80" rx="4"/>
  <rect class="box" x="198" y="150" width="44" height="80" rx="4"/>
  <rect class="box" x="244" y="150" width="44" height="80" rx="4"/>
  <rect class="box" x="290" y="150" width="44" height="80" rx="4"/>
  <rect class="box" x="336" y="150" width="44" height="80" rx="4"/>
  <rect class="box" x="382" y="150" width="44" height="80" rx="4"/>
  <rect class="box" x="428" y="150" width="44" height="80" rx="4"/>
  <rect class="boxAcc" x="474" y="150" width="44" height="80" rx="4"/>
  <a style="text-decoration: none" :href="$withBase('/data/large-tables#index-first')" aria-label="Bậc 1: index và keyset">
    <rect class="boxAcc" x="420" y="24" width="160" height="40" rx="8"/>
    <text x="500" y="49" font-size="13" text-anchor="middle">Dashboard affiliate</text>
    <path class="lnAcc" d="M496 64 V150" marker-end="url(#ltArrow)"/>
    <text x="506" y="100" font-size="13" font-weight="700">1 · index + keyset</text>
  </a>
  <a style="text-decoration: none" :href="$withBase('/data/large-tables#rollup')" aria-label="Bậc 2: bảng tổng hợp">
    <rect class="box" x="190" y="24" width="200" height="40" rx="8"/>
    <text x="290" y="49" font-size="13" text-anchor="middle" font-weight="700">2 · ClickDaily: tổng/ngày</text>
    <path class="lnAcc" d="M266 150 V64" marker-end="url(#ltArrow)"/>
  </a>
  <a style="text-decoration: none" :href="$withBase('/data/large-tables#partition')" aria-label="Bậc 3: partition theo tháng">
    <path class="lnAcc" d="M152 238 V246 H470 V238"/>
    <text x="311" y="266" font-size="13" text-anchor="middle" font-weight="700">3 · mỗi ngăn = 1 tháng</text>
    <circle class="dotBad" cx="182" cy="284" r="4"/>
    <text x="192" y="289" font-size="13" class="badT">Query thiếu ClickedAt mở mọi ngăn</text>
  </a>
  <a style="text-decoration: none" :href="$withBase('/data/large-tables#archive')" aria-label="Bậc 4: archive">
    <path class="lnAcc" d="M82 230 V300" marker-end="url(#ltArrow)"/>
    <text x="90" y="268" font-size="12" class="accT">SWITCH</text>
    <rect class="box" x="20" y="300" width="200" height="48" rx="8"/>
    <text x="120" y="320" font-size="13" text-anchor="middle" font-weight="700">4 · Archive</text>
    <text x="120" y="338" font-size="12" text-anchor="middle" class="muted">columnstore hoặc blob</text>
  </a>
  <a style="text-decoration: none" :href="$withBase('/data/large-tables#sharding')" aria-label="Bậc 5: sharding">
    <text x="635" y="132" font-size="13" text-anchor="middle" font-weight="700">5 · sharding</text>
    <path class="lnAcc" d="M518 195 H570" marker-end="url(#ltArrow)"/>
    <path class="lnAcc" d="M544 195 L570 160" marker-end="url(#ltArrow)"/>
    <path class="lnAcc" d="M544 195 L570 230" marker-end="url(#ltArrow)"/>
    <rect class="box" x="570" y="145" width="130" height="30" rx="6"/>
    <rect class="box" x="570" y="180" width="130" height="30" rx="6"/>
    <rect class="box" x="570" y="215" width="130" height="30" rx="6"/>
    <text x="635" y="165" font-size="12.5" text-anchor="middle">Server A</text>
    <text x="635" y="200" font-size="12.5" text-anchor="middle">Server B</text>
    <text x="635" y="235" font-size="12.5" text-anchor="middle">Server C</text>
    <circle class="dotBad" cx="590" cy="262" r="4"/>
    <text x="600" y="267" font-size="13" class="badT">Hot shard</text>
    <circle class="dotBad" cx="590" cy="282" r="4"/>
    <text x="600" y="287" font-size="13" class="badT">Hỏi mọi shard</text>
  </a>
  <a style="text-decoration: none" :href="$withBase('/data/large-tables#fix-existing')" aria-label="Sửa bảng đã lớn mà không dừng hệ thống">
    <path class="lnAcc" d="M496 300 V230" marker-end="url(#ltArrow)"/>
    <rect class="boxBad" x="380" y="300" width="320" height="48" rx="8"/>
    <text x="540" y="320" font-size="13" text-anchor="middle" font-weight="700">6 · Thiết kế sai từ đầu: sửa sao?</text>
    <text x="540" y="338" font-size="12" text-anchor="middle" class="muted">từng bước, không dừng hệ thống</text>
  </a>
</svg>
</div>

::: details Câu hỏi thường gặp
- How do you handle a table with billions of rows?
- Bảng vài tỷ dòng thì xử lý thế nào?
- What is the order: index, aggregate, partition, archive, shard?
- Thứ tự các bước chữa bảng lớn là gì?
- Khi nào mới cần sharding?
:::

## 1. Vấn đề của bảng lớn: bảng click sau ba năm {#problem}

**Bảng lớn không tự làm hệ thống chậm. Chậm là vì mỗi thao tác phải chạm vào quá nhiều dòng: query không có index đúng, báo cáo cộng lại hàng tỷ dòng, job xoá dữ liệu cũ đi qua cả bảng.** Vì vậy mọi bậc dưới đây đều làm cùng một việc: giảm số dòng mà một thao tác phải chạm.

Giả định để có con số (không phải số đo): 5 triệu lượt click mỗi ngày, mỗi dòng khoảng 150 byte kể cả index.

```text
DÒNG   5.000.000 / ngày × 365        ≈ 1,8 tỷ dòng / năm
GHI    5.000.000 / 86.400 s          ≈ 58 dòng ghi / giây, cao điểm gấp 10 ≈ 580 / giây
DUNG   5.000.000 × 150 byte          = 750 MB / ngày ≈ 270 GB / năm
```

Năm đầu không ai thấy gì. Năm thứ ba, ba triệu chứng xuất hiện cùng lúc: dashboard "click 7 ngày qua" của affiliate chậm dần; job `DELETE FROM Clicks WHERE ClickedAt < ...` chạy hàng giờ, khoá bảng và làm transaction log phình; backup và rebuild index không còn vừa khung giờ đêm. Lượng ghi 580 dòng/giây thì một SQL Server vẫn chịu được. Thứ hỏng trước là **đọc** và **bảo trì**, không phải ghi.

::: details Câu hỏi thường gặp
- Why does a big table make the system slow?
- Vì sao bảng lớn làm hệ thống chậm?
- What breaks first when a click table grows: reads, writes or maintenance?
- Bảng click tăng 1,8 tỷ dòng mỗi năm thì cái gì hỏng trước?
- Job xoá dữ liệu cũ chạy hàng giờ là vì sao?
:::

## 2. Bậc 1 cho bảng lớn: index đúng và keyset {#index-first}

**Index tốt làm số dòng phải đọc phụ thuộc vào kết quả cần trả, không phụ thuộc vào kích thước bảng.** Dashboard luôn hỏi "của affiliate này, trong khoảng thời gian này", nên index bắt đầu bằng hai cột đó:

```sql
CREATE INDEX IX_Clicks_Affiliate_Time
    ON dbo.Clicks (AffiliateId, ClickedAt)
    INCLUDE (ProductId);
```

- Có index này, bảng 20 triệu hay 2 tỷ dòng thì query vẫn seek thẳng tới đúng đoạn của affiliate đó. Cách đọc plan và thứ tự cột ở [Thứ tự cột trong index](/data/sql-performance#column-order).
- Danh sách click dài thì phân trang bằng keyset (`WHERE ClickedAt < @last`), vì `OFFSET 100000` vẫn phải đọc rồi bỏ 100.000 dòng. Xem [Keyset](/data/pagination#keyset).
- **Còn đau:** báo cáo cho merchant "tổng click theo affiliate trong quý" vẫn phải cộng hàng trăm triệu dòng, và job xoá dữ liệu cũ vẫn chậm. Index không chữa được hai việc đó.

::: details Câu hỏi thường gặp
- Which index should a click dashboard use?
- Index nào cho dashboard click của affiliate?
- Does a good index make query time independent of table size?
- Bảng 2 tỷ dòng thì index có còn seek nhanh không?
- Vì sao danh sách click dài nên dùng keyset thay vì OFFSET?
:::

## 3. Bậc 2: bảng tổng hợp cho báo cáo {#rollup}

**Báo cáo gần như không cần từng lượt click, nó cần con số đã cộng. Cộng một lần rồi lưu lại thì mỗi lần mở báo cáo chỉ đọc bảng nhỏ.**

```sql
-- Job chạy mỗi giờ: cộng click của giờ vừa qua vào bảng tổng hợp
MERGE dbo.ClickDaily AS d
USING (
    SELECT AffiliateId, ProductId, CAST(ClickedAt AS date) AS Day, COUNT(*) AS Clicks
    FROM dbo.Clicks
    WHERE ClickedAt >= @from AND ClickedAt < @to
    GROUP BY AffiliateId, ProductId, CAST(ClickedAt AS date)
) AS s
ON d.AffiliateId = s.AffiliateId AND d.ProductId = s.ProductId AND d.Day = s.Day
WHEN MATCHED THEN UPDATE SET Clicks = d.Clicks + s.Clicks
WHEN NOT MATCHED THEN INSERT (AffiliateId, ProductId, Day, Clicks)
    VALUES (s.AffiliateId, s.ProductId, s.Day, s.Clicks);
```

- Một affiliate có 10.000 click một ngày cho một sản phẩm thì `ClickDaily` chỉ có 1 dòng. Báo cáo quý đọc vài chục nghìn dòng thay vì vài trăm triệu.
- **Trả giá:** số liệu trễ tới một chu kỳ job, và job phải chạy lại được không cộng trùng (ghi lại mốc `@to` đã xử lý, chạy hai lần cùng một khoảng thì không được cộng hai lần).
- **Còn đau:** click thô vẫn tăng 1,8 tỷ dòng mỗi năm, và vẫn phải xoá phần cũ.

::: details Câu hỏi thường gặp
- How do you speed up reports on a huge event table?
- Báo cáo trên bảng click lớn chậm thì làm sao?
- What is a rollup or pre-aggregated table?
- Job tổng hợp chạy lại thì làm sao không cộng trùng?
- Bảng tổng hợp làm số liệu trễ bao lâu?
:::

## 4. Bậc 3: partition bảng theo tháng {#partition}

**Partition chia một bảng thành nhiều ngăn theo giá trị một cột (ở đây là `ClickedAt`), vẫn trên cùng một server và vẫn là một bảng với app. Vì mỗi tháng nằm trong một ngăn riêng, xoá cả tháng chỉ là tháo ngăn đó ra, không phải xoá từng dòng.**

```sql
CREATE PARTITION FUNCTION pfMonthly (datetime2)
    AS RANGE RIGHT FOR VALUES ('2026-01-01', '2026-02-01', '2026-03-01' /* ... */);

CREATE PARTITION SCHEME psMonthly
    AS PARTITION pfMonthly ALL TO ([PRIMARY]);

-- Bảng (clustered index) và index phụ cùng nằm trên scheme: gọi là "aligned"
CREATE CLUSTERED INDEX CX_Clicks ON dbo.Clicks (ClickedAt, Id) ON psMonthly (ClickedAt);
```

- **Xoá tháng cũ tức thì:** `TRUNCATE TABLE dbo.Clicks WITH (PARTITIONS (1));` (SQL Server 2016+) hoặc `ALTER TABLE ... SWITCH PARTITION 1 TO dbo.Clicks_Old` để chuyển ngăn sang bảng khác. Cả hai chỉ đổi metadata, không ghi từng dòng vào log, nên vài tỷ dòng cũng xong trong vài giây.
- **Query chỉ nhanh hơn khi có điều kiện trên cột partition.** `WHERE ClickedAt >= '2026-11-01'` thì SQL Server chỉ mở ngăn tháng 11 (gọi là partition elimination). Query `WHERE AffiliateId = 7` không có `ClickedAt` thì phải mở **mọi** ngăn, có khi còn chậm hơn bảng không partition. Partition chủ yếu làm **bảo trì** rẻ, không thay được index tốt.
- **Điều kiện:** index unique (kể cả khoá chính) phải chứa cột partition, nên khoá chính `Id` đơn thuần phải đổi thành `(ClickedAt, Id)`. Partition có ở mọi edition từ SQL Server 2016 SP1, tối đa 15.000 ngăn mỗi bảng. Phải có job tạo sẵn ngăn cho tháng tới (`ALTER PARTITION FUNCTION ... SPLIT RANGE`).

::: details Câu hỏi thường gặp
- What is table partitioning in SQL Server?
- Partition bảng trong SQL Server là gì?
- Does partitioning make queries faster?
- Partition có làm query nhanh hơn không?
- Xoá dữ liệu cả tháng nhanh bằng cách nào?
:::

## 5. Bậc 4: archive dữ liệu click cũ {#archive}

**Dữ liệu cũ vẫn phải giữ (đối soát với merchant, chống gian lận, quy định), nhưng hiếm khi được đọc. Vì vậy chuyển nó sang chỗ rẻ hơn và để bảng chính chỉ giữ phần đang dùng.**

- Câu hỏi đầu tiên là **nghiệp vụ**, không phải kỹ thuật: click thô cần giữ bao lâu, ai còn đọc nó? Hợp đồng thường nói 12–24 tháng cho đối soát (nhận định, phải hỏi bên pháp lý và merchant).
- Ngăn tháng cũ `SWITCH` sang một bảng archive dùng **clustered columnstore index**: dữ liệu lưu theo cột và nén, Microsoft ghi tới khoảng 10 lần, và rất hợp với query cộng dồn. Hoặc xuất ra file trên blob storage nếu gần như không ai đọc.
- **Trả giá:** đọc dữ liệu cũ chậm hơn hoặc phải đi đường khác (query bảng archive, nạp lại file). Phải ghi rõ luật này để không ai bất ngờ.

::: details Câu hỏi thường gặp
- How do you archive old data from a large table?
- Archive dữ liệu cũ của bảng lớn thế nào?
- Why use a clustered columnstore index for archived data?
- Click thô cần giữ bao lâu?
- Archive sang blob storage hay bảng columnstore?
:::

## 6. Bậc 5: sharding ra nhiều database server {#sharding}

**Sharding chia dữ liệu ra nhiều database server, mỗi server giữ một phần dòng theo một khoá chọn trước (shard key). Chỉ đáng làm khi một server không còn chịu nổi lượng ghi hoặc dung lượng, vì đó là thứ duy nhất chỉ thêm server mới tăng được.**

Trước khi tới đây, còn hai đường rẻ hơn: **tăng cấu hình** một server (Azure SQL Hyperscale cho tới 128 TB một database) và **tách click khỏi database giao dịch**. Click là sự kiện ghi nhiều, đọc để phân tích, nên có thể đi qua event stream vào một kho phân tích, còn SQL Server chỉ giữ conversion và payout. Xem [khi nào chọn Kafka](/architecture/tooling#when-kafka).

Nếu vẫn phải shard, cái khó là **chọn shard key**, vì nó quyết định query nào còn chạy trên một server:

- **Theo `MerchantId`:** báo cáo của một merchant nằm gọn một server. Nhưng merchant lớn có số click gấp nghìn lần merchant nhỏ, nên một server bị dồn tải (**hot shard**).
- **Theo hash của `AffiliateId`:** tải chia đều. Nhưng báo cáo "tổng click của merchant X" phải hỏi **mọi** server rồi cộng lại (fan-out).
- **Cái giá chung:** JOIN và transaction giữa các server gần như không còn, đổi schema phải chạy trên N database, và thêm server thì phải chuyển dữ liệu giữa các shard. Azure có Elastic Database tools giữ bản đồ shard cho app.

Không có shard key hoàn hảo: chọn theo **query quan trọng nhất** phải chạy trên một server, và chấp nhận query kia đắt (nhận định).

::: details Câu hỏi thường gặp
- When should you shard a database?
- Khi nào mới nên sharding?
- How do you choose a shard key?
- Chọn shard key thế nào?
- Hot shard và fan-out là gì?
:::

## 7. Thiết kế sai từ đầu: sửa khi bảng đã lớn {#fix-existing}

**Bảng đã 2 tỷ dòng và hệ thống đang chạy thì không sửa bằng một lệnh lớn. Chia thành nhiều bước nhỏ, mỗi bước chạy song song với traffic thật và quay lui được.**

::: details Câu hỏi thường gặp
- How do you fix a large table design without downtime?
- Bảng đã lớn mà thiết kế sai thì sửa thế nào không downtime?
- What steps do you take to migrate a huge table?
- Sửa bảng vài tỷ dòng đang chạy thì bắt đầu từ đâu?
:::

### Đo trước và cầm máu khi bảng đã lớn {#fix-measure}

**Trước khi đổi cấu trúc bảng, đo xem đang đau ở đọc, báo cáo hay xoá, rồi cầm máu bằng index online và xoá theo lô nhỏ.**

**Bước 1. Đo trước.** Xem bảng lớn cỡ nào (`sp_spaceused 'dbo.Clicks'`) và query nào nặng nhất ([Query Store](/data/sql-performance#query-store)). Phải biết đang đau ở đọc, ở báo cáo hay ở xoá, vì mỗi cái chữa bằng một bậc khác nhau.

**Bước 2. Cầm máu.** Thêm index còn thiếu (`WITH (ONLINE = ON)` để bảng vẫn đọc ghi được trong lúc tạo; có ở Enterprise và Azure SQL). Xoá dữ liệu cũ **theo lô nhỏ** thay vì một câu `DELETE` lớn:

```sql
WHILE 1 = 1
BEGIN
    DELETE TOP (4000) FROM dbo.Clicks WHERE ClickedAt < @cutoff;
    IF @@ROWCOUNT = 0 BREAK;
END
```

Lô dưới 5.000 dòng vì khi một câu lệnh giữ khoảng 5.000 lock trên một bảng, SQL Server có thể nâng lên khoá cả bảng (lock escalation), lúc đó mọi request khác phải chờ. Mỗi lô là một transaction ngắn, log cũng không phình.

::: details Câu hỏi thường gặp
- How do you delete hundreds of millions of rows safely?
- Xoá hàng trăm triệu dòng thế nào cho an toàn?
- Why batch deletes under 5,000 rows?
- Lock escalation là gì và vì sao phải tránh?
- Tạo index trên bảng lớn mà không khoá bảng thế nào?
:::

### Chuyển bảng đã lớn sang partition không downtime {#fix-migrate}

**Chuyển sang bảng đã partition bằng rebuild tại chỗ hoặc bảng mới chạy song song, rồi sửa query để được partition elimination.**

**Bước 3. Chuyển sang bảng đã partition.** Có hai cách:

- **Rebuild tại chỗ:** tạo lại clustered index lên partition scheme (`CREATE CLUSTERED INDEX ... WITH (DROP_EXISTING = ON, ONLINE = ON) ON psMonthly (ClickedAt)`). Một lệnh, nhưng chạy rất lâu, cần thêm gần bằng dung lượng bảng và sinh log lớn. Hợp khi bảng còn vừa phải hoặc có khung bảo trì.
- **Bảng mới chạy song song:** an toàn hơn với bảng rất lớn, mỗi bước quay lui được.

```mermaid
flowchart TB
    A["Tạo Clicks_v2<br/>đã partition"] --> B["App ghi click mới<br/>vào cả hai bảng"]
    B --> C["Job chép dữ liệu cũ<br/>theo lô, từ mới về cũ"]
    C --> D["So số dòng từng tháng<br/>giữa hai bảng"]
    D --> E["Đổi tên trong<br/>transaction ngắn"]
    E --> F["Giữ bảng cũ<br/>vài tuần để quay lui"]
```

**Bước 4. Sửa query.** Thêm điều kiện `ClickedAt` vào các query quan trọng để được partition elimination. Bỏ bước này thì đã partition xong mà báo cáo vẫn chậm.

Cách chia nhỏ này là mẫu chung cho mọi thay đổi schema lớn: mở rộng trước (thêm bảng, cột mới), chuyển dữ liệu dần, rồi mới thu gọn (bỏ cái cũ), gọi là **expand–contract** (nhận định về tên gọi; cách làm thì phổ biến).

::: details Câu hỏi thường gặp
- How do you migrate a live table to a partitioned table?
- Chuyển bảng đang chạy sang bảng partition thế nào?
- What is the expand–contract pattern?
- Rebuild tại chỗ hay tạo bảng mới chạy song song?
- Partition xong mà báo cáo vẫn chậm thì thiếu bước gì?
:::

## 8. Trade-off: khi nào leo lên bậc tiếp theo cho bảng lớn {#trade-offs}

**Bậc nào cũng có cái giá, nên chỉ leo lên bậc tiếp theo khi có tín hiệu rõ, và bảng nhỏ ít xoá thì index tốt là đủ.**

- **Vì bậc nào cũng có cái giá**, chỉ leo khi có tín hiệu: query đã có index đúng mà vẫn chậm thì mới làm bảng tổng hợp; xoá dữ liệu cũ không còn vừa khung giờ thì mới partition; một server đã max cấu hình mà vẫn không chịu nổi lượng ghi thì mới shard.
- **Bảng nhỏ, ít xoá** (vd bảng payout ở trang [framework](/system-design/framework#estimation): 180 triệu dòng một năm, ghi 60 dòng/giây) thì index tốt là đủ, partition chỉ thêm việc.
- **Nếu biết trước bảng sẽ lớn**, quyết định rẻ nhất là ngay lúc thiết kế: đặt `ClickedAt` vào khoá chính, ghi rõ luật giữ dữ liệu, và để click thô tách khỏi bảng báo cáo từ đầu.

::: details Câu hỏi thường gặp
- When is partitioning overkill?
- Khi nào không cần partition?
- What signals tell you to add a rollup table, partition or shard?
- Biết trước bảng sẽ lớn thì nên thiết kế gì ngay từ đầu?
:::

## Câu hỏi phỏng vấn về bảng phình to {#interview}

### Bảng tracking click lên vài tỷ dòng, bạn xử lý thế nào? {#large-click-table}

::: tip Trả lời nhanh
Đo xem đau ở đâu trước. Đọc chậm thì index theo `(AffiliateId, ClickedAt)` và keyset. Báo cáo chậm thì bảng tổng hợp. Xoá dữ liệu cũ chậm thì partition theo tháng và archive. Sharding là bậc cuối. Xem [cái thang](#index-first).
:::

::: details Câu trả lời mẫu (English)
- Find what actually hurts: reads, reports, or retention/maintenance.
- Right index and keyset pagination keep reads proportional to the result, not the table.
- Pre-aggregate for reports; partition by month so dropping old data is a metadata switch.
- Archive cold partitions to columnstore or blob; shard only when one server can't take the writes.
:::

::: warning Bẫy & follow-up
"Partition làm query nhanh hơn" chỉ đúng khi query lọc theo cột partition. Query không có `ClickedAt` phải mở mọi ngăn.
:::

::: details Câu hỏi thường gặp
- How would you handle a click tracking table with billions of rows?
- Bảng tracking click vài tỷ dòng thì bạn xử lý thế nào?
- What would you do first when a huge table gets slow?
- Bảng lớn chậm thì bước đầu tiên là gì?
:::

### Partition khác sharding ở đâu? {#partition-vs-shard}

::: tip Trả lời nhanh
Partition chia một bảng thành nhiều ngăn **trên cùng một server**, app không biết gì, JOIN và transaction vẫn như cũ. Sharding chia dữ liệu ra **nhiều server**, app phải biết dòng nằm ở server nào. Xem [Partition](#partition) và [Sharding](#sharding).
:::

::: details Câu trả lời mẫu (English)
- Partitioning: one table, many slices, same server; mostly makes maintenance cheap.
- Sharding: many databases, each holds a subset by a shard key; adds write capacity.
- Sharding costs cross-shard joins, transactions and rebalancing.
:::

::: warning Bẫy & follow-up
"Chọn shard key thế nào?" Theo query quan trọng nhất phải chạy trên một server. Nói ra cái giá: hot shard nếu theo merchant, fan-out nếu theo hash affiliate.
:::

::: details Câu hỏi thường gặp
- What is the difference between partitioning and sharding?
- Partition và sharding khác nhau thế nào?
- Does the application know about partitions?
- App có phải biết dữ liệu nằm ở partition hay shard nào không?
:::

### Lúc đầu không tính tới bảng lớn, giờ sửa sao mà không downtime? {#fix-wrong-design}

::: tip Trả lời nhanh
Không làm một lệnh lớn. Cầm máu bằng index online và xoá theo lô, rồi chuyển sang bảng partition mới chạy song song: ghi cả hai, chép dần, so số liệu, đổi tên, giữ bảng cũ để quay lui. Xem [Sửa khi bảng đã lớn](#fix-existing).
:::

::: details Câu trả lời mẫu (English)
- Measure first, then stop the bleeding: online indexes, batched deletes under the lock-escalation threshold.
- Build a partitioned copy, dual-write, backfill in batches, verify counts, swap with a short rename.
- Keep the old table for rollback; fix queries to filter by the partition column.
:::

::: warning Bẫy & follow-up
`DELETE` một lần hàng trăm triệu dòng: khoá cả bảng do lock escalation và log phình. Luôn chia lô.
:::

::: details Câu hỏi thường gặp
- How do you fix a table that wasn't designed for scale, without downtime?
- Thiết kế ban đầu không tính tới bảng lớn, giờ sửa sao không downtime?
- How do you migrate a large table with dual-write and backfill?
- Chuyển bảng lớn sang partition mà vẫn quay lui được thế nào?
:::

## Tự kiểm tra: bảng phình to {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Bảng đã partition theo tháng, query `WHERE AffiliateId = 7` lại chậm hơn trước. Vì sao?

   ::: details Đáp án
   Query không có điều kiện trên cột partition `ClickedAt` nên không được partition elimination: SQL Server phải mở mọi ngăn, có khi chậm hơn bảng không partition. Partition chủ yếu làm bảo trì rẻ, không thay được index tốt. Xem [Partition theo tháng](#partition).
   :::

2. Vì sao `TRUNCATE ... WITH (PARTITIONS (1))` xong trong vài giây còn `DELETE` cùng số dòng chạy hàng giờ?

   ::: details Đáp án
   `TRUNCATE` một partition (hoặc `SWITCH`) chỉ đổi metadata, không ghi từng dòng vào log. `DELETE` phải đi qua và ghi log từng dòng, giữ lock và làm transaction log phình. Xem [Partition theo tháng](#partition) và [Cầm máu](#fix-measure).
   :::

3. Shard theo `MerchantId` thì merchant lớn nhất gây ra chuyện gì? Đổi sang hash `AffiliateId` thì mất gì?

   ::: details Đáp án
   Merchant lớn có số click gấp nghìn lần merchant nhỏ nên dồn tải vào một server (hot shard). Hash `AffiliateId` chia tải đều, nhưng báo cáo "tổng click của merchant X" phải hỏi mọi server rồi cộng lại (fan-out). Xem [Sharding](#sharding).
   :::

4. Job tổng hợp chạy lại hai lần cùng một giờ thì số liệu sai thế nào, chặn bằng cách gì?

   ::: details Đáp án
   Click của giờ đó bị cộng hai lần vào `ClickDaily`. Chặn bằng cách ghi lại mốc `@to` đã xử lý, để chạy lại cùng một khoảng thì không cộng nữa. Xem [Bảng tổng hợp](#rollup).
   :::

## Nguồn {#sources}

- [Partitioned tables and indexes](https://learn.microsoft.com/en-us/sql/relational-databases/partitions/partitioned-tables-and-indexes): ngăn, partition function và scheme, aligned index, giới hạn 15.000 ngăn, edition.
- [Create partitioned tables and indexes](https://learn.microsoft.com/en-us/sql/relational-databases/partitions/create-partitioned-tables-and-indexes) và [TRUNCATE TABLE (WITH PARTITIONS)](https://learn.microsoft.com/en-us/sql/t-sql/statements/truncate-table-transact-sql).
- [Columnstore indexes: overview](https://learn.microsoft.com/en-us/sql/relational-databases/indexes/columnstore-indexes-overview): lưu theo cột, nén và hiệu năng cho query tổng hợp.
- [Lock escalation](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-locking-and-row-versioning-guide#lock-escalation) và [Online index operations](https://learn.microsoft.com/en-us/sql/relational-databases/indexes/perform-index-operations-online).
- [Sharding pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/sharding) và [Data partitioning guidance](https://learn.microsoft.com/en-us/azure/architecture/best-practices/data-partitioning) (Azure Architecture Center): shard key, hot shard, rebalancing.
- [Azure SQL Hyperscale](https://learn.microsoft.com/en-us/azure/azure-sql/database/service-tier-hyperscale) và [Elastic Database tools](https://learn.microsoft.com/en-us/azure/azure-sql/database/elastic-scale-introduction).
