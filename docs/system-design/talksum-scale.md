---
title: "Bài mẫu system design: Talksum gấp 100 lần"
---

# Bài mẫu system design: Talksum gấp 100 lần

Talksum là app ghi chi tiêu bằng giọng nói cho người Việt, sản phẩm thật của Nhân. App Flutter lưu câu và khoản chi vào SQLite trên máy trước (Drift), rồi đẩy lên server qua `/api/sync` theo lô. API viết bằng TypeScript (Hono) chạy trên Cloudflare Workers, dữ liệu nằm ở Neon Postgres qua Drizzle. `POST /parse` gửi câu nói lên một LLM (provider đổi bằng config, sau interface `AiProvider`) để tách thành các khoản chi, có meter usage giữ chỗ trước rồi hoàn lại nếu lỗi. Trang này làm bài "nếu số user tăng 100 lần thì sao" theo [khung system design](/system-design/framework): ước lượng, chỉ ra thứ gãy theo thứ tự, rồi đi một cái thang phương án rẻ trước, giống cách [Flash sale](/system-design/flash-sale#ladder) làm. Khác với bài [payout](/system-design/payout-system), cổ chai ở đây không phải database mà là **hạn mức token mỗi phút của provider LLM**.

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="tsInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: một câu nói đi qua bốn chỗ có thể gãy {#topic-map}

**Một câu nói đi từ điện thoại qua Worker tới LLM rồi về, và bốn chỗ trên đường đó gãy theo đúng thứ tự đánh số khi tải tăng.** Số 1 gãy trước tiên vì mỗi câu kéo theo khoảng 5.900 token; dải dưới cùng là cái thang chữa.

<div class="fig">
<svg viewBox="0 0 720 330" role="img" aria-label="Điện thoại lưu SQLite trước, gửi POST parse tới Worker, Worker gọi provider LLM qua một ống hẹp 5.900 token mỗi câu. Bước 1: token mỗi phút cạn trước request mỗi phút. Bước 2: hoá đơn tỷ lệ với token. Bước 3: Worker mở nhiều kết nối tới Neon Postgres. Bước 4: sync theo lô dồn vào giờ cao điểm. Dưới cùng là cái thang chữa.">
<rect class="box" x="20" y="50" width="140" height="130" rx="10"/><text x="90" y="72" font-size="13" font-weight="600" text-anchor="middle">Điện thoại</text><rect class="boxOk" x="36" y="84" width="108" height="26" rx="5"/><text x="90" y="101" font-size="11" text-anchor="middle">SQLite trước</text><text x="90" y="130" font-size="10.5" text-anchor="middle" class="muted">hàng chờ thử lại</text><text x="90" y="146" font-size="10.5" text-anchor="middle" class="muted">→ nhập tay</text><line class="ln" x1="160" y1="90" x2="287" y2="90" marker-end="url(#tsInk)"/><text x="224" y="82" font-size="10" text-anchor="middle" class="mono">POST /parse</text>
<a :href="$withBase('/system-design/talksum-scale#sync')" style="text-decoration:none"><line class="ln" x1="160" y1="150" x2="287" y2="150" marker-end="url(#tsInk)"/><text x="224" y="142" font-size="10" text-anchor="middle" class="mono">/api/sync theo lô</text><circle class="boxAcc" cx="200" cy="172" r="11"/><text x="200" y="176.5" font-size="12" font-weight="700" text-anchor="middle" class="accT">4</text><text x="216" y="176" font-size="11" class="badT">dồn giờ tối</text></a>
<rect class="box" x="290" y="50" width="150" height="130" rx="10"/><text x="365" y="72" font-size="13" font-weight="600" text-anchor="middle">Worker (Hono)</text><text x="365" y="98" font-size="10.5" text-anchor="middle" class="muted">meter: giữ chỗ, hoàn lại</text><text x="365" y="116" font-size="10.5" text-anchor="middle" class="muted">kết quả giữ 24 giờ</text>
<a :href="$withBase('/system-design/talksum-scale#token-limit')" style="text-decoration:none"><text x="505" y="70" font-size="10.5" text-anchor="middle" class="mono">5.900 token/câu</text><rect class="boxBad" x="440" y="79" width="128" height="12" rx="3"/><circle class="boxAcc" cx="452" cy="114" r="11"/><text x="452" y="118.5" font-size="12" font-weight="700" text-anchor="middle" class="accT">1</text><text x="467" y="111" font-size="10.5" class="badT">token/phút cạn</text><text x="467" y="125" font-size="10.5" class="badT">trước request/phút</text></a>
<rect class="box" x="570" y="40" width="130" height="90" rx="10"/><text x="635" y="64" font-size="13" font-weight="600" text-anchor="middle">Provider LLM</text><text x="635" y="84" font-size="10.5" text-anchor="middle" class="mono muted">AiProvider</text><text x="635" y="102" font-size="10.5" text-anchor="middle" class="muted">2–4 giây mỗi câu</text>
<a :href="$withBase('/system-design/talksum-scale#ai-cost')" style="text-decoration:none"><circle class="boxAcc" cx="590" cy="152" r="11"/><text x="590" y="156.5" font-size="12" font-weight="700" text-anchor="middle" class="accT">2</text><text x="606" y="156" font-size="11" class="badT">hoá đơn ∝ token</text></a>
<a :href="$withBase('/system-design/talksum-scale#postgres-connections')" style="text-decoration:none"><line class="lnMuted" x1="440" y1="140" x2="570" y2="212"/><line class="lnMuted" x1="440" y1="152" x2="570" y2="222"/><line class="lnMuted" x1="440" y1="164" x2="570" y2="232"/><line class="lnMuted" x1="440" y1="176" x2="570" y2="242"/><circle class="boxAcc" cx="490" cy="196" r="11"/><text x="490" y="200.5" font-size="12" font-weight="700" text-anchor="middle" class="accT">3</text><text x="292" y="205" font-size="11" class="badT">mỗi request một kết nối mới</text><rect class="box" x="570" y="200" width="130" height="60" rx="10"/><text x="635" y="226" font-size="13" font-weight="600" text-anchor="middle">Neon Postgres</text><text x="635" y="244" font-size="10.5" text-anchor="middle" class="muted">qua Drizzle</text></a>
<a :href="$withBase('/system-design/talksum-scale#ladder')" style="text-decoration:none"><rect class="boxAcc dash" x="20" y="282" width="680" height="36" rx="8"/><text x="360" y="305" font-size="12" font-weight="600" text-anchor="middle" class="accT">Cái thang chữa: cắt prompt → prompt caching → quota → model nhỏ → nhiều provider → hàng đợi</text></a>
</svg>
<p class="fig-caption">Đánh số theo thứ tự gãy khi tải tăng (nhận định, suy ra từ phép tính ở mục 2). Ống đỏ là chỗ hẹp nhất. Tự hỏi: vì sao thêm Worker không làm ống số 1 rộng ra?</p>
</div>

## 1. Đề bài Talksum gấp 100 lần: hỏi gì trước khi vẽ {#requirements}

**Câu hỏi đáng hỏi là câu làm đổi thiết kế, và với Talksum câu quan trọng nhất là user có chịu chờ kết quả AI hay không.** Phần còn lại của bài phụ thuộc vào câu trả lời đó.

- **User có cần thấy khoản chi ngay sau khi nói không?** Hôm nay parse mất khoảng 2–4 giây (đo trên vài lần gọi thật, chưa có p95) và user chờ trên màn hình. Nếu chờ vài chục giây vẫn chấp nhận được thì [hàng đợi phía server](#rung-queue) mở ra; nếu không thì mọi bậc phải giữ đường gọi đồng bộ.
- **Mất kết quả AI có làm mất dữ liệu không?** Không, vì app lưu SQLite trước và có đường nhập tay. Thiết kế: AI quá tải là lỗi trải nghiệm, không phải lỗi mất tiền, nên không cần độ sẵn sàng kiểu hệ thống thanh toán.
- **Gửi lại một câu có bị tính hai lần không?** Không: mỗi câu mang request id, server giữ kết quả 24 giờ, nên lần gửi lại trả kết quả cũ mà không gọi AI. Đây là [idempotency](/aspnet-core/rest-api#idempotency) áp vào lời gọi LLM.
- **Dữ liệu của user có được gửi ra nước ngoài không?** Câu nói về chi tiêu là dữ liệu cá nhân, và provider LLM thường đặt máy chủ ở nước ngoài. Luật Bảo vệ dữ liệu cá nhân của Việt Nam (hiệu lực từ 1/1/2026) đặt điều kiện riêng cho việc chuyển dữ liệu cá nhân ra nước ngoài, nên câu này có thể quyết định chọn provider hay vùng đặt máy, trước cả chuyện scale. Đây là câu hỏi pháp lý: hỏi người hiểu luật, đừng tự kết luận (nhận định).

::: details Câu hỏi thường gặp
- What should you clarify first when scaling an AI feature?
- Scale app dùng LLM thì hỏi yêu cầu gì trước?
- Does a local-first app need high availability for its AI backend?
:::

## 2. Ước lượng: câu mỗi phút giờ cao điểm nhân 5.900 token {#estimation}

**Hạn mức của provider LLM tính theo cả request và token mỗi phút, nên phải đổi tải ra cả hai đơn vị rồi xem đơn vị nào chạm trần trước.** Mọi số về user và hạn mức dưới đây là giả định để luyện bài. Riêng số token mỗi câu là ước từ prompt thật của Talksum, nên được ghi rõ nguồn.

```text
GIẢ ĐỊNH (không phải số đo thật)
  A1  hôm nay 1.000 user hoạt động mỗi ngày; gấp 100 = 100.000      (giả định)
  A2  mỗi user nói 5 câu mỗi ngày                                  (giả định)
  A3  20% số câu dồn vào giờ cao điểm buổi tối                     (giả định)
  A4  mỗi câu ≈ 5.900 token đầu vào: khoảng 3.700 system + 2.200 schema tool + câu nói
      (ước từ prompt thật của Talksum ngày 13/11/2026; prompt có thể đã đổi)

HÔM NAY   1.000 × 5 = 5.000 câu/ngày → 5.000 × 20% / 60 ≈ 17 câu/phút
          17 × 5.900 ≈ 100.000 token/phút, 17 request/phút
GẤP 100   1.700 câu/phút → ≈ 10 triệu token/phút, 1.700 request/phút

MỘT HẠN MỨC CHỞ ĐƯỢC BAO NHIÊU CÂU MỖI PHÚT
  theo request: R câu/phút; theo token: T / 5.900 câu/phút → token gãy trước khi T < 5.900 × R
  vd một gói cho R = 30, T = 60.000                               (giả định)
     → 60.000 / 5.900 ≈ 10 câu/phút, cạn từ lâu trước khi tới 30 request
```

- **Vì một câu nặng gần 6.000 token**, hạn mức token mỗi phút (TPM) luôn cạn trước hạn mức request mỗi phút (RPM), trừ khi provider cho TPM lớn hơn 5.900 lần RPM. Groq còn có hạn mức theo ngày (RPD, TPD), và áp hạn mức ở cấp tổ chức, không theo từng user của app.
- **Vì khoảng 99% token của một câu là phần cố định giống hệt nhau**, cái thang chữa nhắm vào phần cố định đó trước ([bậc 1](#rung-trim), [bậc 2](#rung-caching)), không nhắm vào câu nói của user.
- **Vì Worker chỉ chờ mạng chứ không tính toán**, thêm Worker hay CPU không làm ống số 1 rộng ra. Bảng hạn mức trên trang của Groq là mức tham khảo; hạn mức thật của một tổ chức nằm trong account settings và nâng được khi đổi gói.

::: details Câu hỏi thường gặp
- How do you estimate load for an LLM feature?
- Tính tải cho tính năng gọi LLM thế nào?
- Why does the tokens-per-minute limit hit before requests-per-minute?
:::

## 3. Cái gì gãy, theo thứ tự {#what-breaks}

**Thứ gãy trước là thứ có trần thấp nhất so với tải, và với Talksum thứ tự đó là token của LLM, rồi tiền, rồi kết nối Postgres, rồi sync.** Bốn mục dưới đây đi đúng thứ tự trên [bản đồ](#topic-map).

::: details Câu hỏi thường gặp
- What breaks first when an AI app grows 100x?
- App AI tăng 100 lần user thì cái gì gãy trước?
- Thứ tự gãy của Talksum là gì?
:::

### User nói xong phải chờ, app báo AI đang quá tải: hạn mức token mỗi phút {#token-limit}

**Khi tổng token trong một phút vượt TPM, provider trả 429 cho mọi request tiếp theo đến hết phút, nên user nói câu ngắn cũng bị từ chối như câu dài.** Groq trả `429 Too Many Requests` kèm header `retry-after` (số giây), và gửi các header `x-ratelimit-remaining-tokens`, `x-ratelimit-reset-tokens` ở mọi response.

```mermaid
sequenceDiagram
    participant App as App (SQLite)
    participant W as Worker /parse
    participant L as Provider LLM
    App->>W: câu nói + request id
    W->>L: 5.900 token
    L-->>W: 429, retry-after
    W-->>App: 503 AI đang quá tải
    Note over App: hàng chờ: 15 giây, rồi giãn dần tới 10 phút
    Note over App: gửi lại cùng request id; vẫn 503 lâu thì chuyển nhập tay, câu vẫn trong SQLite
```

- **Hàng chờ giãn dần ở client chữa cơn tăng ngắn**: cơn dồn vài phút sẽ qua, và vì cùng request id nên lần gửi lại thành công không gọi AI hai lần. Cơ chế giãn dần giống [retry có backoff](/architecture/resilience#retry).
- **Nó không chữa tải cao kéo dài**: khi cả giờ tối đều vượt TPM, hàng chờ chỉ dời câu sang phút sau, phút sau cũng đầy, và tỷ lệ chuyển sang nhập tay tăng. Đây là tín hiệu leo lên cái thang.

::: details Câu hỏi thường gặp
- Users wait after speaking and the app says AI is overloaded. Why?
- User nói xong phải chờ, app báo AI đang quá tải là do đâu?
- What does a 429 from the LLM provider mean?
:::

### Hoá đơn AI tăng nhanh hơn số user {#ai-cost}

**Chi phí AI tỷ lệ với số token chứ không với số user, nên mọi thứ làm tăng token mỗi câu hoặc số lần gọi mỗi câu đều làm hoá đơn tăng nhanh hơn user.** Công thức, với P là giá công khai của provider cho 1 triệu token (đọc ở trang pricing, không điền số ở đây):

```text
GẤP 100: 100.000 user × 5 câu = 500.000 câu/ngày       (giả định A1, A2)
  token/ngày: vào 500.000 × 5.900 ≈ 2,95 tỷ; ra 500.000 × 300 = 150 triệu (giả định 300/câu)
  chi phí/ngày ≈ 2.950 × P_vào + 150 × P_ra   (USD, P tính theo 1 triệu token)
```

- **Prompt dài thêm là nhân cho mọi câu**: thêm 500 token hướng dẫn cho một tính năng mới làm hoá đơn đầu vào tăng khoảng 8% (500 / 5.900) dù không thêm user nào.
- **Gọi lại là trả tiền lại**: fallback sang provider thứ hai, hoặc route sai rồi gọi model lớn, đều trả tiền cho cả hai lượt. Đo [chi phí trên mỗi tác vụ đạt](/ai/model-selection#cost), không đo giá mỗi token.

::: details Câu hỏi thường gặp
- Why does the AI bill grow faster than the number of users?
- Hoá đơn AI tăng nhanh hơn số user vì sao?
- How do you estimate LLM cost per day?
:::

### Chi phí mỗi user mỗi tháng so với giá bán: khi nào app có lãi {#unit-economics}

**Lãi hay lỗ quyết định bằng chi phí trên một user mỗi tháng so với tiền một user trả, nên tính con số đó trước khi làm app cho biết quy mô nào thì lỗ và gói giá nào thì lời.** Nhân tính bảng này trước khi làm Talksum, với số user giả định. Công thức, mọi số là giả định:

```text
chi phí AI / user / tháng = câu mỗi ngày × 30 × (5.900 × P_vào + 300 × P_ra) / 1.000.000
chi phí / user / tháng    = chi phí AI + (hạ tầng cố định / số user) + hạ tầng theo lượt dùng
lãi / user / tháng        = giá gói × (1 − phí cửa hàng app) − chi phí / user / tháng
hoà vốn khi               số user trả tiền × lãi / user ≥ chi phí cố định mỗi tháng
```

- **Chi phí AI chạy theo lượt dùng, hạ tầng cố định chia theo đầu user**, nên user ít thì hạ tầng cố định chiếm phần lớn, còn user nhiều thì AI chiếm phần lớn. Vì thế gấp 100 lần user không làm lãi gấp 100 lần: phần AI tăng theo đúng tỷ lệ đó.
- **User dùng nhiều nhất quyết định lãi**, không phải user trung bình: một người nói 50 câu/ngày tốn gấp 10 lần người nói 5 câu nhưng trả cùng giá. Đó là lý do có [quota theo user](#rung-quota).
- **Phí cửa hàng app** (Apple, Google) lấy một phần giá gói trước khi tiền về tay, nên tính lãi trên phần còn lại, không trên giá niêm yết.

::: details Câu hỏi thường gặp
- How do you calculate cost per user for an AI app?
- App dùng AI thì bao nhiêu user mới có lãi?
- Unit economics của app gọi LLM tính thế nào?
- Một user dùng quá nhiều làm lỗ thì xử lý sao?
:::

### Kết nối Postgres từ Workers: Neon pooler hay Hyperdrive {#postgres-connections}

**Mỗi request của Worker là một lần chạy ngắn, nên nếu mỗi lần lại mở kết nối mới tới Postgres thì vừa tốn nhiều round trip bắt tay, vừa có thể vượt số kết nối Postgres cho phép.** Cả hai cách chữa đều là connection pool chạy ở **transaction mode**: một kết nối thật chỉ được giữ trong một transaction rồi trả về pool cho request khác.

- **Neon pooler** (thêm `-pooler` vào hostname): PgBouncer nhận tối đa 10.000 kết nối client và chia sẻ một nhóm nhỏ kết nối thật, mỗi pool tối đa 90% `max_connections` của compute. Transaction mode không hỗ trợ `SET`, `LISTEN`/`NOTIFY`, advisory lock theo session; migration nên dùng kết nối trực tiếp.
- **Hyperdrive** (Cloudflare khuyên dùng cho Workers nối Neon): bắt tay ở gần Worker, giữ pool kết nối ấm ở gần database, và giới hạn tổng số kết nối tới DB gốc. Nó còn cache câu đọc theo `max_age` nhưng **không** xoá cache khi có ghi, nên endpoint đọc ngay sau ghi (pull sau push của sync) cần cấu hình tắt cache.

**Talksum hiện chưa dùng cả hai: Worker gọi Neon bằng serverless driver (`@neondatabase/serverless`) qua HTTP, nên mỗi câu SQL là một request HTTP và Worker không giữ kết nối Postgres nào giữa các request.** Đọc từ code `api/`:

- Truy vấn thường đi qua Drizzle với `drizzle-orm/neon-http`. Chỗ cần ghi nhiều lệnh cùng lúc dùng `db.batch`.
- Sync gọi thẳng driver: `sql.transaction([...])` gửi cả lô lệnh trong một transaction Postgres bằng đúng một request HTTP. Vì cả lô đi một lần, transaction không thể đọc kết quả giữa chừng rồi mới quyết lệnh sau (non-interactive).
- Repo không cho biết chuỗi kết nối production có trỏ vào pooler hay không, vì `DATABASE_URL` là secret.

Hệ quả khi scale: Worker không tự làm cạn kết nối như khi mở TCP mỗi request, nên bài toán đổi thành số round trip HTTP mỗi request. Endpoint nào chạy nhiều câu SQL nối tiếp thì gộp vào `batch` hoặc `transaction`. Khi cần transaction tương tác hay độ trễ thấp hơn, chuyển sang WebSocket của driver hoặc Hyperdrive mới đáng cân nhắc (nhận định).

::: details Câu hỏi thường gặp
- How do Cloudflare Workers connect to Postgres at scale?
- Worker nối Postgres thế nào để không cạn kết nối?
- Neon pooler vs Hyperdrive: what's the difference?
:::

### Sync dồn vào giờ cao điểm buổi tối {#sync}

**Sync chia thành lô vì một lần chạy Worker có giới hạn subrequest, nhưng khi user tăng, thứ dồn lại là số thiết bị cùng sync một lúc chứ không phải kích thước một lô.** Cloudflare giới hạn subrequest mỗi lần chạy: 50 ở gói Free, mặc định 10.000 ở gói Paid, và tối đa 6 kết nối cùng chờ response header.

- **Nhiều máy cùng mở app buổi tối** thì cùng đẩy lô một lúc. Thêm độ lệch ngẫu nhiên (jitter) vào lịch sync ở client để rải tải ra vài phút, giống jitter trong [retry](/architecture/resilience#retry).
- **Mỗi lô nên ghi bằng ít câu SQL nhất có thể** (một upsert nhiều dòng thay vì một câu mỗi dòng), vì số câu và số kết nối mới là thứ tốn, không phải số dòng (nhận định).
- **Pull theo con trỏ** (`updated_at`, `id`) cần index đúng cột để không quét cả bảng khi bảng lớn lên 100 lần. Xem [keyset pagination](/data/sql-performance).

::: details Câu hỏi thường gặp
- Why is sync pushed in batches on Cloudflare Workers?
- Vì sao sync phải đẩy theo lô?
- Many devices sync at the same time in the evening. What do you do?
:::

## 4. Cái thang chữa, rẻ ở dưới {#ladder}

**Mỗi bậc chữa một cái đau mà bậc dưới để lại và trả một giá mới, nên chỉ leo lên khi có tín hiệu đo được.** Bậc 1 tới 3 gần như không đổi kiến trúc; bậc 5 và 6 thêm thành phần mới.

::: details Câu hỏi thường gặp
- What options do you have when an LLM provider limit is the bottleneck?
- Có những cách nào khi hạn mức LLM là cổ chai?
- Nên làm cách nào trước?
:::

### Bậc 1: cắt system prompt và schema tool {#rung-trim}

**Vì gần hết khoảng 5.900 token là phần cố định, mỗi 1.000 token cắt được cho thêm khoảng 20% số câu dưới cùng một TPM.** Phép tính: 5.900 / 4.900 ≈ 1,2.

- **Chữa**: TPM và hoá đơn đầu vào cùng giảm, không cần đổi code gọi provider.
- **Trả giá**: bỏ ví dụ hay mô tả field có thể làm model tách sai. Phải chạy [regression eval](/ai/evals#suites) trên bộ câu thật trước và sau khi cắt.
- **Leo lên khi**: cắt thêm làm eval tụt.

::: details Câu hỏi thường gặp
- How does shortening the prompt help with rate limits?
- Cắt prompt giúp gì cho hạn mức token?
- Cắt schema tool có rủi ro gì?
:::

### Bậc 2: prompt caching cho phần đầu cố định {#rung-caching}

**Provider cache được phần đầu prompt khớp chính xác giữa các request, nên đặt system prompt và schema lên đầu, câu nói của user xuống cuối.** Trên Groq, prompt caching tự bật với một số model (xem danh sách ở trang Prompt Caching của Groq), giảm 50% giá token đầu vào trúng cache, và token trúng cache không tính vào rate limit. Cơ chế chung ở [Prompt caching và Batch](/ai/model-selection#caching-batch).

- **Chữa**: phần cố định gần 5.900 token gần như không còn ăn TPM khi trúng cache, và rẻ một nửa.
- **Trả giá**: chỉ có ở model hỗ trợ; trúng cache không được bảo đảm; chèn dữ liệu riêng từng user (vd danh mục chi tiêu) lên đầu prompt là phá cache, nên phần đó phải đặt sau phần cố định.
- **Leo lên khi**: đổi provider hoặc model không có caching, hoặc tải vẫn vượt dù tỷ lệ trúng cache cao.

::: details Câu hỏi thường gặp
- How does prompt caching reduce rate-limit pressure?
- Prompt caching có giúp hạn mức token không?
- Đặt phần nào của prompt lên đầu để trúng cache?
:::

### Bậc 3: quota theo user trên meter có sẵn {#rung-quota}

**Hạn mức của provider dùng chung cho cả app, nên một user hay một bot gọi liên tục có thể ăn hết TPM của mọi người khác.** Meter của Talksum đã giữ chỗ trước khi gọi AI và hoàn lại khi lỗi; thêm trần theo user mỗi phút và mỗi ngày là việc nhỏ trên chỗ đó. Cơ chế throttling chung: [Load leveling và throttling](/system-design/async-jobs#overload).

- **Chữa**: tải bất thường của một người không thành 503 cho cả app.
- **Trả giá**: user dùng nhiều thật chạm trần, cần thông báo rõ và đường nhập tay.
- **Leo lên khi**: tải đều từ nhiều user vẫn vượt TPM.

::: details Câu hỏi thường gặp
- Why add per-user quotas to an AI feature?
- Quota theo user giải quyết gì?
- One user can exhaust the shared LLM limit. How do you stop it?
:::

### Bậc 4: model nhỏ hơn, hoặc route câu khó sang model lớn {#rung-model}

**Phần lớn câu ghi chi tiêu ngắn và chỉ có một khoản, nên một model nhỏ hơn có thể tách đúng với giá thấp hơn, còn câu dài nhiều khoản mới cần model lớn.** Chọn bằng eval, không bằng cảm giác: xem [routing](/ai/model-selection#routing).

- **Chữa**: giá mỗi câu giảm; model khác có hạn mức riêng.
- **Trả giá**: thêm bước phân loại; câu route sai phải gọi lại model lớn, trả tiền hai lượt.
- **Leo lên khi**: một provider dù đã tối ưu vẫn không đủ hạn mức.

::: details Câu hỏi thường gặp
- When should you use a smaller model or model routing?
- Khi nào đổi sang model nhỏ hơn?
- Route sai thì tốn gì?
:::

### Bậc 5: nhiều provider và fallback qua AiProvider {#rung-providers}

**Hạn mức tính riêng cho từng provider, nên khi provider chính trả 429, chuyển câu sang provider thứ hai là cộng thêm một ống nữa.** Interface `AiProvider` đã cho đổi provider bằng config; bậc này đổi nó thành chọn lúc chạy. Cách xử lý 429 và `retry-after`: [Rate limit và fallback](/ai/dotnet-ai#transport).

- **Chữa**: giờ cao điểm có hai ống thay vì một.
- **Trả giá**: mỗi provider gọi tool và trả schema hơi khác, phải chạy eval riêng; chính sách dữ liệu của provider thứ hai phải chấp nhận được với dữ liệu tài chính.
- **Leo lên khi**: user chấp nhận chờ lâu hơn, và cộng các ống vẫn không đủ.

::: details Câu hỏi thường gặp
- How does multi-provider fallback help with LLM rate limits?
- Dùng hai provider LLM có lợi gì, trả giá gì?
- Fallback sang provider khác cần kiểm gì?
:::

### Bậc 6: hàng đợi phía server, trả kết quả bất đồng bộ {#rung-queue}

**Hàng đợi tách tốc độ nhận câu khỏi tốc độ gọi LLM, nên server rút câu ra đúng bằng TPM cho phép thay vì để client tự đoán lúc nào thử lại.** `POST /parse` trả `202 Accepted` kèm request id, câu vào hàng đợi (vd Cloudflare Queues), consumer gọi LLM dưới trần, và app lấy kết quả khi sync hoặc hỏi trạng thái. Hợp đồng 202: [Async request-reply](/system-design/async-jobs#contract).

- **Chữa**: không còn 503 khi dồn tải, chỉ còn chờ lâu hơn; app local-first đã có chỗ cho câu "đang chờ tách".
- **Trả giá**: mất phản hồi 2–4 giây ngay trên màn hình, thêm hàng đợi, consumer và endpoint trạng thái phải vận hành.
- **Dùng khi**: hàng chờ client thường xuyên giãn tới 10 phút, hoặc tỷ lệ chuyển sang nhập tay cao kéo dài (nhận định).

::: details Câu hỏi thường gặp
- When should an LLM call become an async job?
- Khi nào chuyển POST /parse sang hàng đợi?
- What does the user lose with async parsing?
:::

## 5. Khi nào không cần làm gì {#when-not}

**Hàng chờ ở client và đường nhập tay đã biến AI quá tải thành chậm trễ chứ không thành mất dữ liệu, nên chưa có số đo thì chưa cần leo bậc nào.**

- **Đo trước**: TPM đỉnh mỗi tối so với hạn mức, tỷ lệ 503, tỷ lệ chuyển nhập tay, số token trung bình mỗi câu. Header `x-ratelimit-remaining-tokens` cho sẵn số còn lại.
- **Chưa cần bậc 5, 6** khi đỉnh còn dưới khoảng nửa hạn mức và cơn 429 tự hết trong vài phút (nhận định).
- **Không thêm Worker, không đổi database** để chữa chuyện AI: [mục 2](#estimation) đã cho thấy ống hẹp nằm ở provider.

::: details Câu hỏi thường gặp
- When should you not scale an AI backend yet?
- Khi nào chưa cần làm gì để scale Talksum?
- What metrics tell you it is time to scale?
:::

## Câu hỏi phỏng vấn về scale app dùng LLM {#interview}

### App dùng LLM của bạn tăng 100 lần user. Cái gì gãy trước? <Badge type="warning" text="bài system design" /> {#ai-app-100x}

::: tip Trả lời nhanh
Đổi tải ra token: câu mỗi phút giờ cao điểm nhân token mỗi câu, so với TPM và RPM. Với prompt khoảng 5.900 token, TPM cạn trước. Rồi tới tiền, kết nối Postgres, sync. Xem [Ước lượng](#estimation) và [thứ tự gãy](#what-breaks).
:::

::: details Câu trả lời mẫu (English)
- Convert peak load into tokens per minute, not just requests.
- Each parse is ~5.9K input tokens, mostly a fixed system prompt and tool schema, so the TPM limit hits first.
- Cheap fixes first: trim the prompt, prompt caching, per-user quotas; then smaller models, a second provider, a server-side queue.
- Adding Workers doesn't help: the bottleneck is the provider's limit.
:::

::: warning Bẫy & follow-up
- Nói ngay "thêm server, thêm cache DB": DB không phải chỗ hẹp.
- Follow-up: "Sao biết TPM cạn trước RPM?" Khi T < 5.900 × R.
:::

::: details Câu hỏi thường gặp
- Your AI app grows 100x. What breaks first?
- App AI gấp 100 lần user thì chỗ nào gãy?
:::

### Provider LLM trả 429 vào giờ cao điểm. Bạn làm gì? {#llm-rate-limit}

::: tip Trả lời nhanh
Ngắn hạn: tôn trọng `retry-after`, client thử lại giãn dần với cùng request id, quá lâu thì cho nhập tay. Dài hạn: giảm token mỗi câu ([bậc 1](#rung-trim), [bậc 2](#rung-caching)), quota theo user, rồi thêm provider hoặc hàng đợi phía server.
:::

::: details Câu trả lời mẫu (English)
- Honor `retry-after`; back off with jitter; keep the same request id so retries are idempotent.
- Degrade gracefully: the app saves locally and offers manual entry.
- Reduce tokens per request before buying more capacity.
- If sustained, add a second provider or queue requests server-side and return 202.
:::

::: warning Bẫy & follow-up
- Retry ngay không chờ: dội thêm vào phút đã đầy.
- Follow-up: "Fallback giữa chừng khi đang stream?" Không nối âm thầm hai output ([transport](/ai/dotnet-ai#transport)).
:::

::: details Câu hỏi thường gặp
- How do you handle LLM provider rate limits at peak time?
- Provider AI trả 429 thì xử lý thế nào?
:::

## Tự kiểm tra: Talksum gấp 100 lần {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Provider nâng RPM lên gấp 10 nhưng giữ nguyên TPM. Talksum chở thêm được bao nhiêu câu mỗi phút?

   ::: details Đáp án
   Gần như không thêm, vì số câu bị chặn bởi T / 5.900, không phải R. Xem [Ước lượng](#estimation).
   :::

2. Một tính năng mới chèn danh mục chi tiêu của từng user vào **đầu** system prompt. Hai thứ gì xấu đi?

   ::: details Đáp án
   Token mỗi câu tăng, và phần đầu prompt khác nhau giữa các user nên prompt caching không còn trúng: TPM và hoá đơn cùng tăng. Đặt danh mục sau phần cố định. Xem [bậc 2](#rung-caching).
   :::

3. Vì sao chuyển `/parse` sang hàng đợi không phải bậc đầu tiên, dù nó chặn được 503?

   ::: details Đáp án
   Nó không giảm token hay tiền, chỉ dời thời điểm gọi, và đổi phản hồi 2–4 giây thành chờ lâu hơn cộng thêm thành phần phải vận hành. Các bậc rẻ hơn giảm chính tải. Xem [bậc 6](#rung-queue).
   :::

## Nguồn {#sources}

- Groq: [Rate Limits](https://console.groq.com/docs/rate-limits) (RPM, RPD, TPM, TPD, áp theo tổ chức, 429 và `retry-after`, header `x-ratelimit-*`, bảng hạn mức cơ bản; đọc ngày 23/12/2026), [Prompt Caching](https://console.groq.com/docs/prompt-caching) (model gpt-oss, khớp tiền tố, giảm 50%, không tính vào rate limit).
- Cloudflare: [Workers limits](https://developers.cloudflare.com/workers/platform/limits) (subrequest 50 Free, 10.000 Paid; 6 kết nối đồng thời), [How Hyperdrive works](https://developers.cloudflare.com/hyperdrive/concepts/how-hyperdrive-works/), [Workers + Neon](https://developers.cloudflare.com/workers/databases/third-party-integrations/neon/), [Queues](https://developers.cloudflare.com/queues/).
- Neon: [Connection pooling](https://neon.com/docs/connect/connection-pooling) (PgBouncer transaction mode, `max_client_conn` 10.000, pool 90% `max_connections`, giới hạn của transaction mode).
- Microsoft Learn, Azure Architecture Center: [Asynchronous Request-Reply](https://learn.microsoft.com/azure/architecture/patterns/async-request-reply), [Queue-Based Load Leveling](https://learn.microsoft.com/azure/architecture/patterns/queue-based-load-leveling), [Throttling](https://learn.microsoft.com/azure/architecture/patterns/throttling).
- Số user, câu mỗi ngày, tỷ lệ giờ cao điểm và 300 token đầu ra là giả định của bài. Thứ tự gãy, thứ tự bậc thang và ngưỡng "nửa hạn mức" là nhận định.
- [Vietnam Personal Data Protection Law (FPF issue brief, 1/2026)](https://fpf.org/wp-content/uploads/2026/01/January-2026-FPF-Issue-Brief-Making-Sense-of-Vietnams-Latest-Data-Protection-and-Governance-Regime-1.pdf)
