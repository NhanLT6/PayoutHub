---
title: "App Service và Key Vault: đưa PayoutHub.Api lên Azure mà không lộ secret"
---

# App Service và Key Vault: đưa PayoutHub.Api lên Azure mà không lộ secret

Azure App Service là chỗ chạy web app và API mà không phải tự lo máy chủ: Nhân đưa code lên, Azure lo OS, IIS hoặc container chạy app, cân bằng tải và cấp thêm máy khi cần. Trang này đi theo đường PayoutHub.Api lên App Service: chọn **plan** (máy chạy app), deploy vào **slot** staging rồi swap, dùng **app settings** ghi đè `appsettings.json`, rồi đưa secret vào **Key Vault** và để app đọc bằng **managed identity**. Cách viết code đọc Key Vault và lý do không để secret trong config đã có ở [Bảo mật API: Secret](/aspnet-core/api-security#secrets); trang này chỉ nói phần hạ tầng App Service quanh nó.

Liên quan: [Scale ngang](/architecture/scale-out) (vì sao app phải stateless trước khi scale out), [Deploy an toàn](/system-design/safe-deployment#rollout), [Options pattern](/aspnet-core/options-pattern#bind-section).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="asInk" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker><marker id="asAcc" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: PayoutHub.Api trên App Service {#topic-map}

**Code đi từ git vào slot staging, swap sang production, còn secret đi từ Key Vault vào app settings qua managed identity.**

<div class="fig">
<svg viewBox="0 0 660 300" style="min-width:0;max-width:720px;margin:auto" role="group" aria-label="Git repo deploy vào slot staging trong App Service plan, swap sang slot production có hai instance. App settings nằm dưới, Key Vault bên phải cấp secret qua managed identity. Bẫy đỏ: secret trong git, identity ở lại slot khi swap, đổi secret chờ refetch.">
<g font-size="13" text-anchor="middle">
<a :href="$withBase('/azure/app-service-key-vault#problem')" style="text-decoration:none">
<rect class="box" x="20" y="90" width="110" height="60" rx="8"/>
<text x="75" y="116">Git repo</text>
<text x="75" y="136" font-size="10.5" class="mono muted">appsettings.json</text>
<text x="75" y="170" font-size="11.5" class="badT">secret trong git</text>
</a>
<path class="lnAcc" d="M130 120 H150 V14 H395 V68" fill="none" marker-end="url(#asAcc)"/>
<text x="272" y="10" font-size="11" class="muted">deploy</text>
<rect class="box" x="170" y="30" width="300" height="250" rx="10"/>
<a :href="$withBase('/azure/app-service-key-vault#plan-scale')" style="text-decoration:none">
<text x="320" y="52" font-weight="700">App Service plan</text>
<rect class="boxAcc" x="190" y="70" width="110" height="90" rx="8"/>
<text x="245" y="90">production</text>
<rect class="box" x="202" y="104" width="36" height="36" rx="5"/><text x="220" y="127">A</text>
<rect class="box" x="252" y="104" width="36" height="36" rx="5"/><text x="270" y="127">B</text>
</a>
<a :href="$withBase('/azure/app-service-key-vault#slots')" style="text-decoration:none">
<rect class="box" x="340" y="70" width="110" height="90" rx="8"/>
<text x="395" y="90">staging</text>
<rect class="boxOk" x="377" y="104" width="36" height="36" rx="5"/><text x="395" y="127" class="okT">v2</text>
<path class="lnAcc" d="M395 160 Q320 205 245 160" fill="none" marker-end="url(#asAcc)"/>
<text x="320" y="197" font-size="11.5">swap</text>
<text x="320" y="212" font-size="11" class="badT">identity ở lại slot</text>
</a>
<a :href="$withBase('/azure/app-service-key-vault#app-settings')" style="text-decoration:none">
<rect class="box" x="190" y="222" width="260" height="34" rx="6"/>
<text x="320" y="244" font-size="12">App settings ghi đè appsettings</text>
</a>
<line class="lnAcc" x1="520" y1="239" x2="452" y2="239" marker-end="url(#asAcc)"/>
<a :href="$withBase('/azure/app-service-key-vault#key-vault-references')" style="text-decoration:none">
<rect class="boxAcc" x="520" y="214" width="120" height="50" rx="8"/>
<path class="ln" d="M538 236 v-5 a6 6 0 0 1 12 0 v5" fill="none"/><rect class="ln" x="535" y="236" width="18" height="13" rx="2" fill="none"/>
<text x="594" y="244">Key Vault</text>
<text x="580" y="284" font-size="11" class="badT">secret mới chờ refetch</text>
</a>
<a :href="$withBase('/azure/app-service-key-vault#managed-identity')" style="text-decoration:none">
<text x="580" y="204" font-size="11.5">managed identity</text>
</a>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- How do you deploy an ASP.NET Core API to Azure App Service?
- Đưa PayoutHub.Api lên App Service gồm những bước nào?
- Where do secrets live when the app runs on App Service?
- Key Vault và managed identity nằm ở đâu trong bức tranh deploy?
:::

## 1. Connection string bị commit lên git: vì sao phải đổi cách cấu hình khi lên cloud {#problem}

**Khi config nằm trong file đi cùng code, mọi người có quyền đọc repo đều đọc được secret, và mỗi môi trường muốn giá trị khác lại phải sửa file.**

PayoutHub đọc connection string bằng `GetConnectionString("PayoutDb")` trong `DependencyInjection.cs`. Ở máy Nhân, giá trị nằm trong `appsettings.Development.json` và trỏ tới LocalDB với `Trusted_Connection`, nên chưa có mật khẩu nào. Lên Azure SQL thì khác: cách dễ nhất là dán `User Id=...;Password=...` vào `appsettings.json` rồi deploy. Đó là phiên bản 1, và nó đau ở ba chỗ:

- Mật khẩu đi theo git, nằm cả trong lịch sử commit, xoá file sau đó cũng không xoá được bản cũ.
- Dev, staging và production cần ba connection string khác nhau, nên phải giữ ba file hoặc sửa file lúc deploy.
- Đổi mật khẩu DB nghĩa là sửa code, build và deploy lại.

Các mục sau chữa từng chỗ đau: app settings đưa giá trị ra khỏi git, Key Vault đưa secret ra khỏi cả app settings, managed identity bỏ luôn mật khẩu để vào Key Vault.

::: details Câu hỏi thường gặp
- Connection string bị commit lên git thì làm sao?
- Why is putting secrets in appsettings.json a problem?
- Xoá file chứa mật khẩu khỏi repo đã đủ chưa?
- How do you keep different config per environment?
:::

## 2. App Service plan: nhóm máy chạy app và cách scale out {#plan-scale}

**App Service plan là nhóm máy ảo mà app chạy trên đó, nên scale out nghĩa là thêm máy vào plan và mọi app trong plan cùng chạy trên mỗi máy.**

Plan quy định OS (Windows hoặc Linux), region, cỡ máy, số instance và pricing tier. Nhân không chọn máy cho từng app: mọi app trong cùng plan chia chung các instance đó. Từ đây suy ra ba hệ quả:

- Đặt PayoutHub.Api và FakeBank chung một plan thì rẻ, nhưng FakeBank ngốn CPU sẽ làm chậm cả PayoutHub. Muốn tách ảnh hưởng thì tách plan.
- Scale out lên 2 instance thì load balancer của App Service chia request cho cả hai. App phải stateless trước, vì request sau có thể sang instance khác. Lý do và cách làm ở [Scale ngang](/architecture/scale-out#stateless).
- Tier Free và Shared chạy chung máy với khách hàng khác và không scale out được. Muốn có slot, scale out hay zone redundancy thì phải lên tier cao hơn (slot cần Standard trở lên).

::: details Câu hỏi thường gặp
- What is an App Service plan?
- App Service plan khác web app thế nào?
- Hai app chung một plan có ảnh hưởng nhau không?
- How does scale out work in App Service?
- Tier nào mới có deployment slot?
:::

## 3. Deployment slot: deploy vào staging rồi swap để không có downtime {#slots}

**Slot là một bản app thứ hai chạy trên cùng plan, nên Nhân deploy bản mới vào staging, để nó khởi động xong, rồi swap để production nhận ngay bản đã chạy sẵn.**

Khi swap, App Service áp setting của production lên các instance staging, khởi động lại chúng, gửi request làm ấm, rồi mới đổi routing. Production không lúc nào trống. Nếu bản mới lỗi, swap lại lần nữa là quay về bản cũ.

Cái bẫy nằm ở chỗ setting nào đi theo code và setting nào ở lại slot:

- App settings và connection strings **đi theo swap**, trừ khi đánh dấu "Deployment slot setting". Connection string trỏ DB staging phải đánh dấu dính slot, không thì sau swap production trỏ vào DB staging.
- Managed identity, custom domain, scale settings và Always On **ở lại slot**. Slot staging có identity riêng, nên nó cũng cần quyền vào Key Vault riêng.
- Instance production cũ bị khởi động lại ở cuối swap, nên việc chạy dài trong process (một vòng gửi payout đang dở) có thể bị bỏ giữa chừng. Vì vậy việc nền phải chạy lại được an toàn ([idempotent](/aspnet-core/rest-api#idempotency)).

::: details Câu hỏi thường gặp
- How do deployment slots enable zero-downtime deploys?
- Swap slot thì setting nào đi theo, setting nào ở lại?
- Rollback một bản deploy lỗi trên App Service thế nào?
- Why does the staging slot need its own Key Vault access?
:::

## 4. App settings ghi đè appsettings.json theo từng môi trường {#app-settings}

**App Service đưa app settings vào app dưới dạng biến môi trường, và ASP.NET Core đọc biến môi trường sau `appsettings.json`, nên giá trị trên portal thắng giá trị trong file.**

Thứ tự nạp config mặc định của ASP.NET Core là `appsettings.json`, rồi `appsettings.{Environment}.json`, rồi user secrets (chỉ Development), rồi biến môi trường, rồi command line. Nguồn nạp sau ghi đè nguồn trước. Vì vậy Nhân giữ giá trị mặc định trong file và chỉ đặt trên App Service những gì khác theo môi trường.

- Key lồng nhau dùng `__` thay cho `:` trên Linux: section `Payout:MinAmount` của `PayoutOptions` thành app setting `Payout__MinAmount`.
- Connection string có ô riêng trên portal. Đặt tên `PayoutDb`, loại SQLAzure thì App Service tạo biến `SQLAZURECONNSTR_PayoutDb`, và ASP.NET Core tự đổi nó thành `ConnectionStrings:PayoutDb`. `GetConnectionString("PayoutDb")` đọc được mà không phải sửa code.
- Thêm, sửa hay xoá app setting đều làm app **khởi động lại**. App settings được mã hoá khi lưu, nhưng ai có quyền vào portal vẫn đọc được giá trị.

Đến đây mật khẩu đã ra khỏi git (phiên bản 2), nhưng vẫn nằm dạng chữ thường trong app settings của từng slot.

::: details Câu hỏi thường gặp
- Do App Service app settings override appsettings.json?
- App settings trên portal có ghi đè appsettings.json không?
- How do you set a nested config key like Payout:MinAmount?
- Đổi app setting có làm app restart không?
- Connection string type SQLAzure đổi thành biến môi trường gì?
:::

## 5. Managed identity: app có danh tính, không cần mật khẩu để vào Key Vault {#managed-identity}

**Managed identity là danh tính Microsoft Entra mà Azure cấp và tự xoay vòng cho app, nên app xin token để gọi Key Vault hay Azure SQL mà không có mật khẩu nào trong config.**

Đưa secret vào <T>Azure Key Vault</T> thì nảy ra câu hỏi: app dùng gì để đăng nhập vào Key Vault? Nếu lại là một client secret thì chỉ dời mật khẩu sang chỗ khác. <T>Managed identity</T> cắt vòng lặp đó: bật system-assigned identity cho web app, Azure tạo một danh tính gắn với vòng đời app, rồi cấp role **Key Vault Secrets User** cho danh tính đó trên vault.

```bash
# Bật identity cho app, rồi cho identity đó đọc secret trong vault
principalId=$(az webapp identity assign -g payouthub-rg -n payouthub-api --query principalId -o tsv)
az role assignment create --assignee $principalId --role "Key Vault Secrets User" \
  --scope $(az keyvault show -n payouthub-kv --query id -o tsv)
```

- System-assigned identity sống và chết cùng app. User-assigned identity là tài nguyên riêng, dùng chung được cho nhiều app hoặc nhiều slot.
- Với Azure SQL, identity còn bỏ được cả mật khẩu DB: connection string dùng `Authentication=Active Directory Default` và không có `Password=` (xem [Bảo mật API: Secret](/aspnet-core/api-security#secrets)). Lúc đó không còn secret DB nào để giữ.

::: details Câu hỏi thường gặp
- What is a managed identity and why use it?
- Managed identity khác service principal có client secret ở đâu?
- System-assigned hay user-assigned identity?
- App vào Key Vault bằng gì nếu không có mật khẩu?
:::

## 6. Key Vault reference: app setting trỏ vào secret thay vì chứa secret {#key-vault-references}

**Key Vault reference là một app setting có giá trị dạng `@Microsoft.KeyVault(...)`; App Service dùng identity của app để đọc secret rồi đưa giá trị thật vào biến môi trường, nên code không đổi một dòng.**

Đây là phiên bản 3. Ô connection string `PayoutDb` trên portal không chứa mật khẩu nữa mà chứa:

```text
@Microsoft.KeyVault(VaultName=payouthub-kv;SecretName=PayoutDb)
```

App vẫn gọi `GetConnectionString("PayoutDb")` như cũ. Cách này khác với gọi `AddAzureKeyVault` trong `Program.cs`: reference do nền tảng giải, code không cần package Key Vault; còn provider trong code nạp cả vault vào configuration và chạy được ở mọi nơi, không chỉ App Service.

- Không ghi version thì App Service lấy bản mới nhất của secret.
- Reference giải không được (sai tên, thiếu quyền) thì app nhận **nguyên chuỗi** `@Microsoft.KeyVault(...)` làm giá trị, và lỗi hiện ra lúc mở kết nối DB. Portal hiện trạng thái giải của từng reference, xem ở đó trước.

::: details Câu hỏi thường gặp
- What is a Key Vault reference in App Service?
- Key Vault reference khác AddAzureKeyVault trong code thế nào?
- Why does my app receive the literal @Microsoft.KeyVault string?
- Reference không có version thì lấy bản nào?
:::

### Đổi secret phải restart app mới nhận? {#secret-rotation}

**App Service cache giá trị của reference và chỉ lấy lại sau tối đa 24 giờ hoặc khi config của app thay đổi, nên xoay mật khẩu xong app có thể vẫn dùng mật khẩu cũ.**

Triệu chứng hay gặp trong họp: "đổi mật khẩu DB trong Key Vault rồi mà app vẫn lỗi đăng nhập, restart thì hết". Cơ chế là cache 24 giờ. Mọi thay đổi config đều restart app và đọc lại toàn bộ reference; ngoài ra có endpoint quản trị `.../config/configreferences/appsettings/refresh` để ép làm mới.

Provider `AddAzureKeyVault` trong code cũng không tự đọc lại: `ReloadInterval` mặc định là `null`, nghĩa là secret nạp một lần lúc khởi động. Muốn xoay vòng không gián đoạn thì giữ cả mật khẩu cũ và mới cùng hợp lệ trong lúc chuyển, rồi mới thu hồi bản cũ (nhận định). Dùng managed identity với Azure SQL thì bài toán này biến mất vì không còn mật khẩu để xoay.

::: details Câu hỏi thường gặp
- Đổi secret trong Key Vault, sao app vẫn dùng giá trị cũ?
- How often does App Service refresh Key Vault references?
- Does AddAzureKeyVault reload secrets automatically?
- Xoay mật khẩu DB mà không làm app lỗi thế nào?
:::

## 7. Trade-off: khi nào cần slot, Key Vault và managed identity {#trade-offs}

**Mỗi lớp thêm vào chữa một rủi ro cụ thể, nên chỉ thêm lớp khi rủi ro đó có thật với app của mình.**

- App học tập chạy một instance, không có dữ liệu thật thì app settings là đủ; Key Vault đáng thêm khi secret dùng chung nhiều app, cần audit ai đọc, hoặc cần xoay vòng (nhận định).
- Slot tốn chi phí tier Standard trở lên và đòi Nhân để ý setting dính slot. Bù lại, deploy không downtime và rollback bằng một lần swap.
- Key Vault reference gắn chặt với App Service và Functions. Nếu PayoutHub sẽ chạy trên [Container Apps](/azure/choose-services#compute) hay chỗ khác, gọi `AddAzureKeyVault` trong code hoặc dùng cơ chế secret của nền tảng đó.
- Vì plan là đơn vị scale, PayoutHub và FakeBank chung plan thì scale cùng nhau dù chỉ một bên cần.

::: details Câu hỏi thường gặp
- When is Key Vault overkill?
- Khi nào app settings là đủ, khi nào cần Key Vault?
- Key Vault reference hay AddAzureKeyVault trong code?
- Có nên để nhiều app chung một App Service plan?
:::

## Câu hỏi phỏng vấn về App Service và Key Vault {#interview}

**Các câu dưới hỏi về nơi giữ secret, cách deploy không downtime và cách config ghi đè nhau.**

### Bạn giữ connection string production ở đâu và app đọc nó thế nào? {#where-secrets}

::: tip Trả lời nhanh
Secret nằm trong Key Vault, app setting chỉ là [Key Vault reference](#key-vault-references), app vào vault bằng [managed identity](#managed-identity). Với Azure SQL thì dùng identity để bỏ hẳn mật khẩu.
:::

::: details Câu trả lời mẫu (English)
- No secrets in source control or appsettings.json.
- Key Vault holds the secret; the app setting references it.
- The app authenticates with a managed identity, so there is no credential to leak.
- For Azure SQL, prefer Entra authentication and drop the password entirely.
:::

::: warning Bẫy & follow-up
"Rotate thì sao?" App Service cache reference tới 24 giờ; provider trong code mặc định không reload. Xem [Đổi secret phải restart app](#secret-rotation).
:::

::: details Câu hỏi thường gặp
- Where do you store production connection strings?
- Connection string production để ở đâu?
- How does the app read secrets without a password?
:::

### Deploy không downtime trên App Service thế nào? {#zero-downtime}

::: tip Trả lời nhanh
Deploy vào slot staging, để nó khởi động và làm ấm, rồi [swap](#slots). Lỗi thì swap lại. Đánh dấu connection string theo môi trường là slot setting.
:::

::: details Câu trả lời mẫu (English)
- Deploy to a staging slot and let it warm up.
- Swap switches routing only after instances respond.
- Mark environment-specific settings as slot settings.
- Roll back by swapping again.
:::

::: warning Bẫy & follow-up
Managed identity không đi theo swap, nên slot staging cần quyền Key Vault riêng. Instance cũ bị restart cuối swap, việc nền phải chạy lại được.
:::

::: details Câu hỏi thường gặp
- How do you deploy with zero downtime on App Service?
- Swap slot hoạt động thế nào?
- What settings do not swap?
:::

### App settings trên portal và appsettings.json, cái nào thắng? {#config-precedence}

::: tip Trả lời nhanh
App settings thắng, vì App Service đưa chúng vào dạng biến môi trường và ASP.NET Core nạp biến môi trường sau file JSON. Xem [App settings ghi đè appsettings.json](#app-settings).
:::

::: details Câu trả lời mẫu (English)
- Configuration providers are layered; the last one wins.
- App settings arrive as environment variables, loaded after JSON files.
- Nested keys use a double underscore on Linux.
:::

::: warning Bẫy & follow-up
Đổi app setting làm app restart. Connection string loại SQLAzure thành biến `SQLAZURECONNSTR_` và vẫn đọc được bằng `GetConnectionString`.
:::

::: details Câu hỏi thường gặp
- Which wins, App Service settings or appsettings.json?
- Thứ tự nạp config trong ASP.NET Core là gì?
- How do you override a nested setting on Linux App Service?
:::

## Tự kiểm tra: App Service và Key Vault {#self-check}

**Mỗi câu dưới đây có đáp án suy ra từ các mục trên trang.**

Sau khi swap, PayoutHub production bắt đầu ghi payout vào DB staging. Chuyện gì đã xảy ra?

::: details Đáp án
Connection string `PayoutDb` không được đánh dấu "Deployment slot setting", nên nó đi theo code từ staging sang production khi swap. Đánh dấu nó dính slot. Xem [Deployment slot](#slots).
:::

App log báo lỗi kết nối với chuỗi bắt đầu bằng `@Microsoft.KeyVault(`. Kiểm gì đầu tiên?

::: details Đáp án
Reference giải không được nên app nhận nguyên chuỗi. Kiểm identity của đúng slot đã có role Key Vault Secrets User chưa, tên vault và secret có đúng không. Xem [Key Vault reference](#key-vault-references).
:::

Nhân đặt PayoutHub.Api và FakeBank chung một plan 2 instance. FakeBank cần 4 instance khi test tải. Điều gì xảy ra nếu scale plan lên 4?

::: details Đáp án
Cả hai app cùng chạy trên 4 instance vì scale là theo plan, nên tốn tiền cho PayoutHub dù nó không cần. Tách FakeBank sang plan riêng. Xem [App Service plan](#plan-scale).
:::

## Nguồn {#sources}

- [Microsoft Learn · Azure App Service plan overview](https://learn.microsoft.com/azure/app-service/overview-hosting-plans): plan quy định OS, region, cỡ và số instance; app trong plan scale cùng nhau; Free/Shared không scale out.
- [Microsoft Learn · Set up staging environments (deployment slots)](https://learn.microsoft.com/azure/app-service/deploy-staging-slots): tier cần cho slot, các bước của swap, setting nào swap và setting nào dính slot.
- [Microsoft Learn · Configure an App Service app](https://learn.microsoft.com/azure/app-service/configure-common): app settings ghi đè `appsettings.json`, `__` trên Linux, prefix connection string, đổi setting làm restart.
- [Microsoft Learn · Configuration in ASP.NET Core](https://learn.microsoft.com/aspnet/core/fundamentals/configuration/): thứ tự provider, prefix `SQLAZURECONNSTR_` thành `ConnectionStrings:{KEY}`.
- [Microsoft Learn · Use Key Vault references as app settings](https://learn.microsoft.com/azure/app-service/app-service-key-vault-references): cú pháp reference, role Key Vault Secrets User, cache 24 giờ, giá trị nguyên chuỗi khi giải lỗi.
- [Microsoft Learn · Azure Key Vault configuration provider in ASP.NET Core](https://learn.microsoft.com/aspnet/core/security/key-vault-configuration): `ReloadInterval` mặc định không reload, managed identity là cách nên dùng.
