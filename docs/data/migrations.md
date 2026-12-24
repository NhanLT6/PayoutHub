---
title: "EF Core migration: đổi schema mà không chạy script tay"
---

# EF Core migration: đổi schema mà không chạy script tay

Migration là cách EF Core ghi lại **mỗi lần đổi schema thành một file C# nằm trong repo**, rồi áp các file đó lên database theo đúng thứ tự. Nó thay cho việc viết script SQL bằng tay rồi nhớ chạy ở từng môi trường. Trang này đi theo một thay đổi từ máy dev tới production: sinh migration, đọc lại nó trước khi tin (đổi tên property có thể làm mất dữ liệu), áp lên database bằng script hoặc bundle trong pipeline, và vì sao không nên để app tự gọi `Database.Migrate()` lúc khởi động.

PayoutHub hiện có `PayoutDbContext` với ba bảng `Merchants`, `Affiliates`, `Conversions` nhưng **chưa có migration nào**: mục "DbContext cấu hình bằng Fluent API, migration" trong M2 của [plan](/progress/plan) vẫn chưa tick. Liên quan: [EF Core](/data/ef-core), [deploy an toàn](/system-design/safe-deployment#schema), [transaction](/data/transactions).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="mgInk" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker><marker id="mgBad" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="headBad" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: một thay đổi schema đi từ máy dev tới production {#topic-map}

**Một thay đổi schema đi qua ba chặng: sinh file migration trên máy dev, pipeline áp nó bằng script hoặc bundle, rồi app mới mới được chạy trên schema đó.** Bốn bẫy đỏ: đổi tên property bị sinh thành drop + add, script SQL tay mỗi môi trường chạy một kiểu nên app gặp "Invalid column name", nhiều instance cùng gọi `Migrate()` lúc khởi động, và xoá cột cũ khi app cũ còn chạy.

<div class="fig">
<svg viewBox="0 0 460 330" style="min-width:0; max-width:620px; margin-inline:auto" role="group" aria-label="File migration sinh trên máy dev, pipeline áp bằng script hoặc bundle vào SQL Server. Bên trái: script tay và hai instance tự migrate là hai đường lỗi.">
  <path class="lnAcc" d="M170 46 H228" marker-end="url(#mgInk)"/>
  <path class="lnAcc" d="M335 72 V108" marker-end="url(#mgInk)"/>
  <path class="lnAcc" d="M335 180 V211" marker-end="url(#mgInk)"/>
  <path class="lnBad dash" d="M170 226 L263 236" marker-end="url(#mgBad)"/>
  <path class="lnBad dash" d="M170 268 L263 256" marker-end="url(#mgBad)"/>
  <a :href="$withBase('/data/migrations#add')" style="text-decoration:none" aria-label="Sinh migration trên máy dev">
    <rect class="box" x="20" y="20" width="150" height="52" rx="8"/>
    <text x="95" y="41" font-size="11" text-anchor="middle" class="mono">migrations add</text>
    <text x="95" y="60" font-size="13" text-anchor="middle">Máy dev</text>
  </a>
  <a :href="$withBase('/data/migrations#add')" style="text-decoration:none" aria-label="File migration có Up và Down">
    <rect class="boxAcc" x="230" y="20" width="210" height="52" rx="8"/>
    <path class="ln" d="M246 30 h16 l6 6 v26 h-22 z"/>
    <text x="350" y="41" font-size="11" text-anchor="middle" class="mono">Up() · Down()</text>
    <text x="350" y="60" font-size="13" text-anchor="middle">File migration trong repo</text>
  </a>
  <a :href="$withBase('/data/migrations#rename-data-loss')" style="text-decoration:none" aria-label="Đổi tên property thành drop và add">
    <circle class="dotBad" cx="236" cy="92" r="4"/>
    <text x="226" y="96" font-size="12" text-anchor="end" class="badT">Đổi tên = drop + add</text>
  </a>
  <a :href="$withBase('/data/migrations#apply')" style="text-decoration:none" aria-label="Pipeline áp migration bằng script hoặc bundle">
    <rect class="box" x="230" y="110" width="210" height="70" rx="8"/>
    <rect class="box" x="244" y="122" width="88" height="24" rx="4"/><text x="288" y="138" font-size="10" text-anchor="middle" class="mono">--idempotent</text>
    <rect class="boxOk" x="340" y="122" width="86" height="24" rx="4"/><text x="383" y="138" font-size="10" text-anchor="middle" class="mono">efbundle</text>
    <text x="335" y="168" font-size="13" text-anchor="middle">Pipeline áp migration</text>
  </a>
  <a :href="$withBase('/data/migrations#vs-manual-sql')" style="text-decoration:none" aria-label="Script SQL chạy tay">
    <rect class="box" x="20" y="110" width="150" height="56" rx="8"/>
    <text x="95" y="133" font-size="13" text-anchor="middle">Script SQL tay</text>
    <text x="95" y="152" font-size="11" text-anchor="middle" class="muted">mỗi môi trường một kiểu</text>
  </a>
  <a :href="$withBase('/data/migrations#problem')" style="text-decoration:none" aria-label="Deploy xong app lỗi Invalid column name">
    <circle class="dotBad" cx="28" cy="185" r="4"/>
    <text x="37" y="189" font-size="12" class="badT">Invalid column name</text>
  </a>
  <a :href="$withBase('/data/migrations#migrate-at-startup')" style="text-decoration:none" aria-label="Hai instance cùng gọi Migrate lúc khởi động">
    <rect class="box" x="20" y="210" width="150" height="32" rx="6"/><text x="95" y="231" font-size="12" text-anchor="middle">Instance 1 · Migrate()</text>
    <rect class="box" x="20" y="252" width="150" height="32" rx="6"/><text x="95" y="273" font-size="12" text-anchor="middle">Instance 2 · Migrate()</text>
    <text x="95" y="306" font-size="12" text-anchor="middle" class="badT">Cùng migrate lúc khởi động</text>
  </a>
  <a :href="$withBase('/data/migrations#apply')" style="text-decoration:none" aria-label="SQL Server và bảng lịch sử migration">
    <rect class="boxAcc" x="265" y="213" width="140" height="62" rx="8"/>
    <path class="ln" d="M285 226 a50 6 0 0 0 100 0"/>
    <text x="335" y="248" font-size="13" text-anchor="middle">SQL Server</text>
    <text x="335" y="265" font-size="9" text-anchor="middle" class="mono">__EFMigrationsHistory</text>
  </a>
  <a :href="$withBase('/data/migrations#expand-contract')" style="text-decoration:none" aria-label="Expand contract khi app cũ còn chạy">
    <text x="335" y="300" font-size="12" text-anchor="middle" class="badT">Xoá cột khi app cũ còn chạy</text>
  </a>
</svg>
</div>

::: details Câu hỏi thường gặp
- How do EF Core migrations work from dev to production?
- Migration trong EF Core là gì, đi qua những bước nào?
- Nên áp migration lúc deploy thế nào?
:::

## 1. Deploy xong app lỗi "Invalid column name" vì schema chưa đổi {#problem}

**Code mới và schema mới phải tới production cùng nhau, và lỗi "Invalid column name" xuất hiện khi chỉ một trong hai đã tới.** Ở công ty hiện tại, cách quen là viết script `ALTER TABLE` rồi đưa cho người deploy chạy tay ở từng môi trường. Một hôm script chạy ở staging nhưng quên ở production: app mới gọi cột `LegalName`, SQL Server trả `Invalid column name 'LegalName'`, mọi màn hình đọc merchant đều lỗi 500.

- Không ai biết chắc production đang ở "phiên bản schema" nào, vì lịch sử chạy script chỉ nằm trong trí nhớ hoặc email.
- Script chạy lại lần hai có thể lỗi (`ALTER TABLE ADD` cột đã có) hoặc tệ hơn, làm hỏng dữ liệu.
- Migration chữa cả hai: mỗi thay đổi là một file có tên và thứ tự, và database tự ghi lại file nào đã áp.

::: details Câu hỏi thường gặp
- Why does my app throw "Invalid column name" after deploy?
- Deploy xong app lỗi Invalid column name là do đâu?
- Làm sao biết production đã chạy script nào?
:::

## 2. Migration lưu lịch sử schema thành code trong repo {#add}

**`dotnet ef migrations add` so model hiện tại với snapshot lần trước và sinh ra file chứa đúng phần chênh lệch.** Lệnh sinh ba file trong thư mục `Migrations/`:

```bash
dotnet ef migrations add InitialCreate \
    --project src/PayoutHub.Infrastructure \
    --startup-project src/PayoutHub.Api
```

- `<timestamp>_InitialCreate.cs`: method `Up()` để áp và `Down()` để gỡ thay đổi.
- `<timestamp>_InitialCreate.Designer.cs`: metadata EF Core dùng nội bộ.
- `PayoutDbContextModelSnapshot.cs`: ảnh chụp model hiện tại; lần `add` sau so với file này để biết cái gì đổi.

Khi áp, EF Core ghi tên từng migration đã chạy vào bảng `__EFMigrationsHistory` trong chính database đó. Vì vậy câu hỏi "production đang ở đâu" có câu trả lời bằng một `SELECT`. Migration chưa áp lên môi trường dùng chung nào thì gỡ được bằng `dotnet ef migrations remove`; đã áp lên production thì không gỡ, mà thêm migration mới để sửa.

::: details Câu hỏi thường gặp
- What files does dotnet ef migrations add generate?
- Model snapshot và bảng __EFMigrationsHistory dùng để làm gì?
- Lỡ tạo sai migration thì xoá thế nào?
:::

### Đổi tên property, mất dữ liệu cột cũ {#rename-data-loss}

**EF Core chỉ thấy một property biến mất và một property mới xuất hiện, nên mặc định sinh ra drop cột cũ rồi add cột mới.** Đổi `Merchant.Name` thành `Merchant.LegalName` rồi chạy `migrations add`, file sinh ra có thể là:

```csharp
migrationBuilder.DropColumn(
    name: "Name",
    table: "Merchants");

migrationBuilder.AddColumn<string>(
    name: "LegalName",
    table: "Merchants",
    nullable: true);
```

Áp nguyên như vậy thì **tên của mọi merchant mất sạch**. Lúc sinh file, EF Core in cảnh báo "An operation was scaffolded that may result in the loss of data"; thấy dòng đó thì phải mở file ra đọc. Sửa tay thành một lệnh đổi tên:

```csharp
migrationBuilder.RenameColumn(
    name: "Name",
    table: "Merchants",
    newName: "LegalName");
```

`RenameColumn` giữ dữ liệu, nhưng app cũ đang chạy vẫn gọi `Name` và sẽ lỗi ngay khi lệnh này chạy. Đổi tên trên hệ đang chạy cần [expand–contract](#expand-contract).

::: details Câu hỏi thường gặp
- Why did renaming a property in EF Core delete my column data?
- Đổi tên property, mất dữ liệu cột cũ là vì sao?
- Cảnh báo "may result in the loss of data" nghĩa là gì?
:::

## 3. Áp migration lúc deploy: từ máy dev tới bundle trong pipeline {#apply}

**Cách áp migration nên tách khỏi máy của dev và khỏi app, để người review được thấy SQL và để chỉ một bước có quyền đổi schema.** Bậc 1 là `dotnet ef database update`: áp thẳng mọi migration còn thiếu lên database mà connection string trỏ tới. Trên máy dev và LocalDB, đây là cách nhanh nhất. Lên production thì nó cần dev có SDK, source và connection string có quyền đổi schema, và không ai xem trước SQL; Microsoft Learn nói công cụ dòng lệnh không phải cách lý tưởng cho production. Hai bậc dưới chữa từng cái đau đó.

::: details Câu hỏi thường gặp
- What are the options for applying EF Core migrations?
- dotnet ef database update, script và bundle khác nhau ở đâu?
- Chạy database update từ máy dev lên production có sao không?
:::

### Bậc 2: SQL script và idempotent script {#idempotent-script}

**`dotnet ef migrations script` biến migration thành file SQL, nên DBA đọc, sửa và lưu trữ được trước khi chạy.**

```bash
dotnet ef migrations script --idempotent --output artifacts/migrations.sql
```

- Không có `--idempotent`, script giả định database đang ở một migration cụ thể (tham số "from"); chạy nhầm database thì lỗi.
- Có `--idempotent`, mỗi migration được bọc trong một lần kiểm `__EFMigrationsHistory`, nên chạy trên database ở bất kỳ trạng thái nào cũng chỉ áp phần còn thiếu. Đây là đúng thứ script tay ở công ty hiện tại thiếu.
- Cái đau còn lại: người deploy vẫn phải chạy file SQL bằng một công cụ nào đó, và khoá tự động của EF Core 9 ([mục 4](#migrate-at-startup)) không áp cho script.

::: details Câu hỏi thường gặp
- What is an idempotent migration script?
- Script idempotent khác script thường thế nào?
- DBA muốn review SQL trước khi chạy thì làm sao?
:::

### Bậc 3: migration bundle chạy trong pipeline {#bundle}

**Migration bundle là một file chạy được chứa sẵn mọi migration, nên pipeline chỉ cần chạy nó với connection string, không cần SDK hay source.**

```bash
# Build một lần ở bước CI
dotnet ef migrations bundle --self-contained --target-runtime linux-x64 --output artifacts/efbundle

# Bước deploy, trước khi đưa app mới lên
./efbundle --connection "$DEPLOYMENT_CONNECTION_STRING"
```

- Bundle tự đọc `__EFMigrationsHistory` và chỉ áp phần còn thiếu, giống script idempotent.
- Connection string có quyền đổi schema chỉ cấp cho bước này; app chạy bằng tài khoản chỉ đọc ghi dữ liệu.
- Đổi lại, bundle không cho xem SQL bên trong. Cần review thì sinh thêm script từ cùng commit. Đặt `ASPNETCORE_ENVIRONMENT` rõ ràng khi build và chạy, vì mặc định công cụ design-time coi là `Development`.

::: details Câu hỏi thường gặp
- What is an EF Core migration bundle?
- Migration bundle chạy trong CI/CD thế nào?
- Bundle với script SQL, chọn cái nào?
:::

## 4. Vì sao không gọi `Database.Migrate()` khi app khởi động {#migrate-at-startup}

**Gọi `Migrate()` trong `Program.cs` biến mỗi instance thành một người đổi schema, nên chạy nhiều instance là có nhiều người cùng đổi một lúc.** Lý do Microsoft Learn liệt kê:

```mermaid
sequenceDiagram
    participant I1 as Instance 1 (mới)
    participant DB as SQL Server
    participant I2 as Instance 2 (mới)
    participant Old as Instance cũ
    I1->>DB: Migrate(): xin khoá, áp RenameColumn
    I2->>DB: Migrate(): chờ khoá (EF Core 9+)
    Old->>DB: SELECT Name FROM Merchants
    DB-->>Old: Invalid column name 'Name'
    DB-->>I1: Xong, nhả khoá
    DB-->>I2: Không còn gì để áp
```

- Trước EF Core 9, hai instance có thể cùng áp migration, gây lỗi hoặc hỏng dữ liệu. Từ EF Core 9, `Migrate()` tự xin một khoá trên cả database, nên chuyện này đỡ hơn, nhưng instance cũ vẫn bị đổi schema dưới chân (như hình).
- App phải chạy bằng tài khoản có quyền `ALTER`, trái nguyên tắc quyền tối thiểu.
- SQL chạy thẳng từ app, không ai đọc trước; rollback cũng khó hơn so với script hay bundle.
- Gọi `EnsureCreated()` trước `Migrate()` là lỗi: nó tạo bảng mà bỏ qua migration, rồi `Migrate()` thất bại.

Với dev và test local, gọi `Migrate()` lúc khởi động vẫn tiện (nhận định).

::: details Câu hỏi thường gặp
- Should I call Database.Migrate() on application startup?
- Gọi Migrate() trong Program.cs có vấn đề gì?
- Nhiều instance cùng migrate thì sao, EF Core 9 lock là gì?
:::

## 5. Đổi schema khi app cũ còn chạy: expand–contract {#expand-contract}

**Một migration phá hợp đồng cũ (đổi tên, xoá cột) chỉ an toàn khi không còn instance nào dùng hợp đồng đó.** Vì bundle chạy trước khi app mới lên, luôn có một khoảng app cũ chạy trên schema mới. Nên đổi `Name` thành `LegalName` được tách thành nhiều release: migration 1 thêm cột `LegalName` và chép dữ liệu (`migrationBuilder.Sql("UPDATE ...")`), app ghi cả hai cột, đổi đọc sang cột mới, rồi một migration sau mới xoá `Name`. Chi tiết từng bước và chỗ backfill theo lô nằm ở [expand–contract](/system-design/safe-deployment#schema).

::: details Câu hỏi thường gặp
- How do I rename a column without downtime?
- Đổi tên cột mà app cũ vẫn chạy thì làm sao?
- Khi nào được drop cột cũ?
:::

## 6. Staging chạy xanh mà production vẫn lỗi: ba thứ staging không có {#staging-gaps}

**Chạy cùng migration qua dev rồi staging chỉ chứng minh script đúng trên dữ liệu và lượng truy cập của staging; production khác ở ba điểm, nên ba loại lỗi chỉ lộ ra ở prod.** Staging bắt tốt lỗi của chính script: sai cú pháp, thiếu cột, migration sai thứ tự. Ba thứ dưới đây thì staging không có.

```mermaid
sequenceDiagram
    participant M as Migration (bundle)
    participant DB as Bảng Conversions ở prod (20 triệu dòng)
    participant A as App đang chạy
    M->>DB: ALTER COLUMN Amount decimal(18,4)
    Note over DB: Viết lại từng dòng, giữ khoá Sch-M
    A->>DB: SELECT / INSERT conversion
    Note over A: Bị chặn, chờ khoá...
    A-->>A: Timeout sau 30 giây, user thấy lỗi 500
    DB-->>M: Xong sau 8 phút (giả định)
```

::: details Câu hỏi thường gặp
- Migration passed on staging, why does it fail on production?
- Đã chạy qua dev, staging rồi mà lên prod vẫn lỗi, vì sao?
- Staging bắt được loại lỗi migration nào, không bắt được loại nào?
:::

### Bảng ở prod lớn hơn nhiều: lệnh đổi schema khoá bảng lâu {#prod-size-locks}

**Một số lệnh đổi schema phải đụng vào từng dòng, nên thời gian chạy tỉ lệ với kích thước bảng; staging có 1.000 dòng thì xong trong một giây, prod có 20 triệu dòng thì khoá bảng nhiều phút.** Trong lúc đó mọi request đọc hoặc ghi bảng ấy đều phải chờ.

- Đổi kiểu cột (`ALTER COLUMN`) viết lại mọi dòng và giữ khoá Sch-M (schema modification), loại khoá chặn cả đọc lẫn ghi.
- Tạo index ở chế độ thường (offline) chặn ghi vào bảng tới khi xong. `ONLINE = ON` tránh được, nhưng chỉ có ở bản Enterprise và Azure SQL.
- Thêm cột `NOT NULL` có giá trị mặc định là lệnh nhanh (chỉ sửa metadata) từ SQL Server 2012 trên bản Enterprise. Ở bản khác nó cũng có thể phải viết lại cả bảng.

Cách chữa: thử migration trên một bản sao dữ liệu cỡ prod và đo thời gian. Lệnh nào lâu thì tách ra chạy ngoài giờ cao điểm, hoặc chia thành nhiều bước nhỏ, xem [sửa bảng đang lớn](/data/large-tables#fix-migrate).

::: details Câu hỏi thường gặp
- Migration chạy nhanh ở staging nhưng khoá bảng ở production, vì sao?
- Why does ALTER COLUMN block reads and writes on a large table?
- Tạo index trên bảng lớn mà không chặn ghi được không?
- Deploy xong app timeout vài phút rồi tự hết, có phải do migration?
:::

### Dữ liệu thật bẩn hơn dữ liệu staging: constraint mới bị từ chối {#prod-data}

**Constraint mới (`NOT NULL`, `UNIQUE`, foreign key) phải đúng với mọi dòng đang có, nên nó chỉ lỗi ở nơi có dữ liệu vi phạm, mà dữ liệu vi phạm thường chỉ có ở prod.** Staging thường là dữ liệu seed sạch, còn prod có dòng `NULL` cũ hay hai affiliate trùng email từ trước khi có kiểm tra.

- Triệu chứng: migration chạy ở staging ổn, lên prod báo `CREATE UNIQUE INDEX terminated because a duplicate key was found`.
- Trước khi thêm constraint, chạy câu `SELECT ... GROUP BY ... HAVING COUNT(*) > 1` hoặc `WHERE Col IS NULL` trên prod để biết có bao nhiêu dòng vi phạm, rồi viết migration dọn dữ liệu trước (`migrationBuilder.Sql(...)`).

::: details Câu hỏi thường gặp
- Migration pass on staging but fails on production with duplicate key, why?
- Thêm cột NOT NULL hay UNIQUE lên prod bị lỗi dữ liệu cũ thì làm sao?
- Làm sao biết dữ liệu prod có vi phạm constraint trước khi migrate?
:::

### App bản cũ vẫn chạy trong lúc deploy {#old-app-running}

**Khi deploy luôn có một khoảng app bản cũ chạy trên schema mới, nên migration xoá hay đổi tên cột làm bản cũ lỗi ngay, dù staging không báo gì.** Ở staging thường không ai dùng app đúng lúc deploy, nên không ai thấy khoảng đó. Ở prod, user đang gửi request vào bản cũ thì gặp `Invalid column name`. Staging không chữa được chuyện này; cách chữa là chia thay đổi thành nhiều release theo [expand–contract](#expand-contract).

::: details Câu hỏi thường gặp
- Why does the old app version break during a deploy with a migration?
- Deploy xong vài giây đầu user gặp Invalid column name, vì sao?
- Staging có bắt được lỗi đổi tên cột khi deploy không?
:::

## 7. Migration so với chạy script SQL tay ở công ty hiện tại {#vs-manual-sql}

**Script tay và migration đều là SQL đổi schema; khác biệt là migration biết mình đã chạy ở đâu, còn script tay dựa vào trí nhớ người deploy.**

- Script tay viết bằng SQL thuần nên kiểm soát tuyệt đối từng câu lệnh. Migration sinh từ model, nên phải đọc lại (bẫy drop + add ở trên), nhưng sửa được bằng `migrationBuilder.Sql(...)` khi cần SQL đặc thù.
- Script tay không tự ghi lịch sử, nên chạy lại hay chạy thiếu đều có thể. Migration ghi vào `__EFMigrationsHistory`, và script `--idempotent` an toàn khi chạy lại.
- Với hệ cũ không dùng EF Core, các công cụ như DbUp hay SSDT database project cũng giải cùng bài toán "ghi lại script nào đã chạy" (nhận định).

Hai cách Nhân đã gặp cho thấy rõ khác biệt:

- **Công ty hiện tại:** CTO tự tay chạy script SQL lên production và chịu trách nhiệm luôn. Cách này chạy được vì có một người kiểm soát, nhưng mọi thứ phụ thuộc vào người đó: script nào đã chạy ở môi trường nào chỉ nằm trong trí nhớ hoặc ghi chú của họ.
- **Công ty trước (EF Core):** migration tự chạy mỗi lần deploy, lần lượt qua dev, staging rồi mới tới production. Vì cùng một migration đã chạy ở môi trường trước, lỗi cú pháp, thiếu cột hay migration sai thứ tự đều lộ ra trước khi tới prod.
- **Staging vẫn không bắt được mọi thứ:** ba loại lỗi chỉ lộ ra ở prod nằm ở [mục 6](#staging-gaps).

::: details Câu hỏi thường gặp
- Migrations vs hand-written SQL scripts: what is the difference?
- Công ty chạy script SQL tay thì chuyển sang migration được lợi gì?
- Can I add raw SQL inside an EF Core migration?
:::

## 8. Trade-off khi chọn cách áp migration {#trade-offs}

**Mỗi bậc đổi sự tiện của dev lấy khả năng kiểm soát lúc deploy, nên chọn theo việc ai cần duyệt SQL và có bao nhiêu instance.**

- Một app, một instance, database dev: `database update` hoặc `Migrate()` lúc khởi động là đủ.
- Có DBA duyệt hoặc quy trình change ticket: sinh script `--idempotent`, đưa file SQL vào ticket.
- Có pipeline tự động, nhiều instance: bundle ở một bước riêng trước khi deploy app, connection string có quyền `ALTER` chỉ nằm ở bước đó. Đây là điểm Nhân phải chốt khi viết ADR cho lab Azure ở [roadmap](/progress/roadmap).
- Migration nặng trên bảng lớn (thêm index, đổi kiểu cột) có thể giữ khoá lâu; thử trên bản sao dữ liệu cỡ thật trước, và xem [bảng lớn](/data/large-tables#fix-migrate).

::: details Câu hỏi thường gặp
- When is Migrate() at startup acceptable?
- Khi nào dùng script, khi nào dùng bundle?
- How do I avoid long locks when migrating a large table?
:::

## Câu hỏi phỏng vấn về EF Core migration {#interview}

**Hai câu hay gặp xoay quanh chỗ áp migration và bẫy đổi tên cột; câu đổi schema không downtime nằm ở [deploy an toàn](/system-design/safe-deployment#schema-q).**

### Bạn áp EF Core migration lên production thế nào? {#apply-in-production}

::: tip Trả lời nhanh
Không để app tự `Migrate()` lúc khởi động. Build migration bundle (hoặc script `--idempotent` nếu cần DBA duyệt) ở CI, chạy nó ở một bước riêng trước khi deploy app, bằng connection string có quyền đổi schema chỉ cấp cho bước đó. Xem [áp migration](#apply) và [Migrate lúc khởi động](#migrate-at-startup).
:::

::: details Câu trả lời mẫu (English)
- Migrations are code: each schema change is a file, the database records applied ones in `__EFMigrationsHistory`.
- In CI I build a migration bundle; the deploy job runs it before rolling out the app.
- Only that step has DDL rights; the app runs with a least-privilege login.
- If a DBA reviews changes, I also generate an idempotent SQL script from the same commit.
- I avoid `Database.Migrate()` at startup: many instances, elevated permissions, no review. EF Core 9 adds a lock, but old instances still break.
:::

::: warning Bẫy & follow-up
- "EF 9 có lock rồi nên Migrate lúc startup ổn": lock chỉ chống hai bên cùng áp, không cứu instance cũ đang chạy trên schema đã đổi.
- Follow-up: "Migration đã áp mà sai thì sao?" Thêm migration mới để sửa (roll forward), không sửa hay xoá file đã áp lên production.
:::

::: details Câu hỏi thường gặp
- How do you deploy EF Core migrations to production?
- Áp migration trong CI/CD thế nào cho an toàn?
- Migrate lúc startup hay bundle trong pipeline?
:::

### Đổi tên một property rồi add migration, chuyện gì có thể xảy ra? {#rename-property}

::: tip Trả lời nhanh
EF Core không phân biệt "đổi tên" với "xoá cột cũ, thêm cột mới", nên có thể sinh `DropColumn` + `AddColumn` và mất dữ liệu. Đọc cảnh báo data loss, sửa thành `RenameColumn`; nếu app cũ còn chạy thì dùng expand–contract. Xem [đổi tên property](#rename-data-loss).
:::

::: details Câu trả lời mẫu (English)
- EF diffs the model against the snapshot; a renamed property looks like one removed and one added.
- The scaffolded migration may drop the old column and add an empty one.
- Always review migrations, especially when the tool warns about data loss.
- Replace with `RenameColumn`, or split into expand–contract steps for zero downtime.
:::

::: warning Bẫy & follow-up
- `RenameColumn` giữ dữ liệu nhưng vẫn phá app cũ đang chạy.
- Follow-up: "Làm sao bắt lỗi này trong CI?" Một cách là sinh script và chặn merge khi có `DROP COLUMN` chưa được duyệt (nhận định).
:::

::: details Câu hỏi thường gặp
- What happens when you rename an entity property in EF Core?
- Đổi tên property có mất dữ liệu không?
- RenameColumn hay DropColumn + AddColumn?
:::

## Tự kiểm tra: EF Core migration {#self-check}

**Mỗi câu dưới đây kiểm một cơ chế trên trang, thử trả lời trước khi mở đáp án.**

1. Script `--idempotent` chạy hai lần trên cùng database thì chuyện gì xảy ra, và vì sao?

::: details Đáp án
Lần hai không làm gì. Mỗi migration trong script được bọc bởi một lần kiểm `__EFMigrationsHistory`; migration đã có tên trong bảng thì bị bỏ qua.
:::

2. Nếu app có 3 instance chạy EF Core 9 và cùng gọi `Migrate()` lúc khởi động, còn rủi ro gì dù đã có khoá?

::: details Đáp án
Khoá chỉ đảm bảo một bên áp migration. Instance cũ còn chạy có thể gặp schema đã đổi (cột bị đổi tên hay xoá), app cần quyền `ALTER`, và không ai đọc SQL trước khi chạy.
:::

3. Nếu dev lỡ áp lên production một migration drop cột `Name`, có nên `migrations remove` không?

::: details Đáp án
Không. Migration đã áp lên production thì không gỡ khỏi repo. Dữ liệu cột đã mất phải khôi phục từ backup; về code thì thêm migration mới để sửa schema.
:::

## Nguồn {#sources}

- [Microsoft Learn · Applying Migrations](https://learn.microsoft.com/ef/core/managing-schemas/migrations/applying): script, `--idempotent`, bundle, cảnh báo `Migrate()` lúc chạy, khoá từ EF Core 9.
- [Microsoft Learn · Managing Migrations](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/managing): ba file sinh ra, đổi tên property thành drop + add, `RenameColumn`, `migrationBuilder.Sql`, `migrations remove`.
- [.NET Blog · Introducing DevOps-friendly EF Core Migration Bundles](https://devblogs.microsoft.com/dotnet/introducing-devops-friendly-ef-core-migration-bundles/)
- So sánh với script tay, DbUp và SSDT: nhận định.
