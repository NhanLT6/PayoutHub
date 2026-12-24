---
title: "Deploy an toàn: rolling rollout và đổi schema"
---

# Deploy an toàn: rolling rollout và đổi schema

PayoutHub muốn đổi cột `BankRef` thành `BankTransferReference`. Nếu migration đổi tên ngay trong lúc instance cũ còn phục vụ, luồng đối soát sẽ lỗi. Nhân đưa thay đổi qua build, rollout có kiểm soát và một giai đoạn hai phiên bản dùng chung dữ liệu.

## Bản đồ chủ đề về deploy an toàn {#topic-map}

**Trong lúc bản cũ và mới cùng phục vụ, schema phải còn hợp đồng cho cả hai.**

<div class="fig">
<svg style="min-width:0;max-width:680px;margin:auto" viewBox="0 0 440 220" role="group" aria-label="Trong lúc bản cũ và mới cùng phục vụ, schema phải còn hợp đồng cho cả hai.">
<g text-anchor="middle" font-size="15">
<a style="text-decoration:none" :href="$withBase('/system-design/safe-deployment#gates')">
<text x="215" y="22">Build + test</text><path class="lnAcc" d="M95 34h250"/>
<text x="215" y="56" class="badT">Test cả phiên bản cũ</text>
</a>
<a style="text-decoration:none" :href="$withBase('/system-design/safe-deployment#rollout')">
<text x="54" y="94">App cũ</text><path class="ln" d="M96 90h163"/>
<text x="54" y="127">App mới</text><path class="lnAcc" d="M200 122h214"/>
<text x="229" y="110">Chạy song song</text>
</a>
<a style="text-decoration:none" :href="$withBase('/system-design/safe-deployment#schema')">
<path class="ln" d="M24 151h392M82 144v14m194-14v14m112-14v14"/>
<text x="82" y="176">Thêm cột</text><text x="276" y="176">Đổi đọc</text><text x="388" y="176">Xóa cũ</text>
<text x="320" y="205" class="badT">Xóa sớm mất đường lùi</text>
</a>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- How can I deploy a schema change without downtime?
- Khi nào hai phiên bản cùng chạy?
- Rollback code còn làm được sau khi drop cột không?
:::

## 1. Vì sao rolling deploy vẫn lỗi khi đổi tên cột? {#problem}

**Rolling deploy thay instance theo đợt, nên app cũ và mới có thể truy cập cùng database trong lúc rollout.**

Migration đổi tên `BankRef` ngay. Vài instance cũ vẫn query tên cũ và endpoint lỗi. Ready probe chỉ báo những gì đã được kiểm. Nhân cần giữ hợp đồng dữ liệu qua giai đoạn chồng phiên bản và kiểm cả app cũ trên schema sắp áp dụng.

::: details Câu hỏi thường gặp
- Why can a rolling deployment still break production?
- Health probe xanh nhưng query cũ lỗi vì sao?
- Hai phiên bản chạy cùng database khi nào?
:::

## 2. CI/CD chặn bản lỗi trước khi tăng traffic {#gates}

**Build và test tự động tạo điểm chặn trước khi cùng một artifact đi qua staging và production.**

CI (Continuous Integration) tích hợp và kiểm thay đổi liên tục. CD (Continuous Delivery hoặc Deployment tùy mức tự động) đưa artifact qua từng môi trường. Build một lần, kiểm luồng cũ/mới với schema chuyển tiếp và kiểm canary bằng tín hiệu người dùng. *Artifact* là bản build có định danh để triển khai lại được. Cấu hình và secret được cấp theo môi trường. Hạ tầng khai báo bằng IaC (Infrastructure as Code), ví dụ Bicep hoặc Terraform, để tái lập và review thay đổi.

::: details Câu hỏi thường gặp
- What should a CI/CD gate validate?
- Build một lần và deploy nhiều môi trường nghĩa là gì?
- Secret và IaC nằm ở đâu trong release?
:::

## 3. Rolling, blue-green và feature flag kiểm soát phạm vi ảnh hưởng {#rollout}

**Rollout theo đợt giới hạn lượng người gặp lỗi trước khi tín hiệu production đủ để mở rộng.**

Rolling thay từng cụm instance và chờ chúng sẵn sàng. *Blue-green* giữ hai pool, chuẩn bị pool mới rồi chuyển traffic. Pool cũ còn sẵn thì có thể chuyển traffic về nhanh. *Canary* là mở bản mới cho một phần nhỏ traffic để đo trước. Feature flag kiểm lúc hành vi mới được bật và nhóm nào được dùng. Dừng rollout khi tỷ lệ lỗi hoặc độ trễ vượt ngưỡng đã chốt.

::: details Câu hỏi thường gặp
- When would you choose rolling vs blue-green?
- Canary và feature flag hoạt động ở lớp nào?
- Theo dõi tín hiệu nào trước khi mở thêm traffic?
:::

## 4. Expand-contract giữ hai phiên bản đọc ghi được {#schema}

**Expand-contract thêm cấu trúc tương thích trước, rồi bỏ cấu trúc cũ sau khi mọi luồng đã chuyển và hết cửa sổ rollback.**

Thêm `BankTransferReference` ở bước *expand*. Đưa mọi đường ghi qua bản chuyển tiếp ghi cả hai cột trong cùng transaction, đọc cột cũ. Sau khi instance ghi kiểu cũ đã rút, *backfill* dữ liệu hiện có theo lô, chỉ bổ sung dòng chưa có giá trị mới và đối chiếu. Đổi đọc sang cột mới, tiếp tục ghi kép khi còn cần quay về bản đọc cột cũ. *Contract* bỏ cột cũ ở release sau.

```text
App cũ       đọc/ghi BankRef        ─── rút hết
Chuyển tiếp  đọc BankRef · ghi cả hai ── backfill
App mới      đọc cột mới · ghi cả hai ── hết cửa sổ quay lui
Schema       thêm cột mới ───────────────────── bỏ cột cũ
```

Với EF Core, duyệt SQL migration và ưu tiên chạy migration bằng một bước riêng khi cần rollout phối hợp. Test thời gian giữ lock của thao tác schema trên dữ liệu đại diện.

::: details Câu hỏi thường gặp
- What is expand-contract migration?
- Bao giờ chạy backfill khi còn instance cũ?
- EF Core migration nên chạy khi app khởi động hay trong pipeline?
:::

## 5. Trade-off khi rollback code và phục hồi dữ liệu {#trade-offs}

**Chuyển traffic hoặc rollback artifact chỉ đưa code cũ về, nên rollback phụ thuộc dữ liệu và schema còn tương thích.**

Nếu lỗi trước lúc contract, tắt flag hoặc quay về bản chuyển tiếp tương thích và đối chiếu việc đã ghi. Nếu cột cũ đã bị bỏ hoặc bản mới đã tạo trạng thái code cũ không hiểu, phải xem xét sửa tiến (*roll forward*) hoặc phục hồi theo kịch bản dữ liệu. Với thay đổi không chồng phiên bản và chấp nhận cửa sổ bảo trì, một lần dừng ngắn có thể dễ kiểm soát hơn nhiều lớp tương thích (nhận định).

::: details Câu hỏi thường gặp
- Why can rolling back application code fail after a migration?
- Khi nào nên roll forward?
- Feature flag có đảo ngược được dữ liệu đã ghi không?
:::

## Câu hỏi phỏng vấn về deploy an toàn {#interview}

**Một release an toàn giữ khả năng dừng rollout và xác định trước cách phản ứng với thay đổi dữ liệu.**

### Đổi tên cột đang dùng mà vẫn giữ app chạy thế nào? {#schema-q}

**Thêm cột mới và chuyển đọc ghi qua bản tương thích trước khi bỏ cột cũ.**

::: tip Trả lời nhanh
Thêm, ghi kép, backfill, đối chiếu, đổi đọc, rồi dọn sau cửa sổ rollback. [Xem cơ chế](/system-design/safe-deployment#schema).
:::

::: details Câu trả lời mẫu (English)
- Expand first
- Backfill after legacy writers are gone
- Contract after rollback window
:::

::: warning Bẫy & follow-up
Backfill trước khi mọi đường ghi chuyển có thể để lại giá trị mới đã cũ.
:::

::: details Câu hỏi thường gặp
- How to rename a column in use without downtime?
- Đổi tên cột mà app vẫn chạy thì làm sao?
- Expand and contract migration
- Deploy migration đổi tên cột xong bản cũ lỗi hàng loạt
:::

### Khi nào chọn rolling thay vì blue-green? {#rolling-q}

**Rolling dùng một pool thay dần, còn blue-green trả thêm chi phí cho pool tách để kiểm và đổi traffic.**

::: tip Trả lời nhanh
Cả hai cần kiểm bản mới và giữ tương thích nếu dùng chung DB. [Xem cơ chế](/system-design/safe-deployment#rollout).
:::

::: details Câu trả lời mẫu (English)
- Rolling replaces gradually
- Blue-green keeps another full pool
:::

::: warning Bẫy & follow-up
Blue-green ở tầng app vẫn không tự đảo thay đổi dữ liệu.
:::

::: details Câu hỏi thường gặp
- When to choose rolling deployment over blue-green?
- Rolling hay blue-green, chọn khi nào?
- Rolling vs blue-green trade-offs
- Không đủ tiền chạy song song hai môi trường đầy đủ
:::

### Canary lỗi sau khi dữ liệu mới đã ghi, làm gì? {#rollback-q}

**Dừng tăng traffic, xác định khả năng đọc dữ liệu mới của bản cũ, rồi chọn cách phục hồi tương thích.**

::: tip Trả lời nhanh
Tắt hành vi mới nếu an toàn, đánh giá dữ liệu đã ghi và dùng bản chuyển tiếp hoặc sửa tiến. [Xem cơ chế](/system-design/safe-deployment#trade-offs).
:::

::: details Câu trả lời mẫu (English)
- Stop rollout
- Check data compatibility
- Restore service without losing valid writes
:::

::: warning Bẫy & follow-up
Xóa một cột hoặc gửi một lệnh ra ngoài có thể cần biện pháp phục hồi riêng.
:::

::: details Câu hỏi thường gặp
- Canary fails after new data was written, what now?
- Canary lỗi mà dữ liệu mới đã ghi thì rollback thế nào?
- Rollback vs roll forward with data changes
- Rollback xong bản cũ không đọc được dữ liệu bản mới ghi
:::

## Tự kiểm tra về deploy an toàn {#self-check}

**Nhân kiểm được app nào chạy ở từng giai đoạn và app đó còn đọc ghi được dữ liệu nào.**

Chạy backfill xong nhưng phiên bản chỉ ghi `BankRef` vẫn còn phục vụ. Xảy ra rủi ro gì?

::: details Đáp án
Hai cột có thể lệch sau mỗi lần bản cũ ghi. Cần rút hết legacy writers rồi backfill hoặc đối chiếu lại trước khi đổi đọc.
:::

Blue pool vẫn còn sống nhưng schema mới đã drop cột của nó. Có thể switch traffic về ngay không?

::: details Đáp án
Bản cũ sẽ gặp schema không tương thích. Cần bản chuyển tiếp còn chạy được hoặc phương án sửa tiến và phục hồi dữ liệu.
:::

## Nguồn {#sources}

**Các nguồn dưới đây giải thích cơ chế được áp dụng trong ví dụ.**

- [Azure Well-Architected · Safe deployment practices](https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/safe-deployments)
- [Azure Well-Architected · Infrastructure as code](https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/infrastructure-as-code-design)
- [Microsoft Learn · Applying EF Core migrations](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/applying)
- [GitHub Docs · Managing deployment environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)
- [OpenStack · Expand and contract migrations](https://docs.openstack.org/neutron/rocky/admin/migration-database.html)
