# Hướng dẫn cho agent phụ viết tài liệu (Codex)

File này dành cho agent viết **trang tài liệu** trên site VitePress trong `docs/`. Claude là người chịu trách nhiệm chính và sẽ review mọi trang trước khi merge. Đọc hết file này, rồi đọc `CLAUDE.md` (luật gốc, file này không thay nó).

## 1. Bối cảnh trong 5 dòng

- Site là giáo trình **cá nhân hoá** để Nhân (7+ năm .NET, đang làm .NET Framework 4.8, Web Forms, SQL Server) ôn lên mức senior. Đọc phần "Về người học" trong `CLAUDE.md`.
- Trang home là một **cây lộ trình** (`docs/.vitepress/theme/roadmap/data.ts`, vẽ bởi `RoadmapTree.vue`). Mỗi lá xám nét đứt là một chủ đề chưa có trang. Việc của bạn: viết trang cho lá được giao, rồi gắn trang vào lá.
- Mỗi trang là **bản tổng hợp từ nguồn chính thức** (Microsoft Learn, Azure Architecture Center, Anthropic docs, docs gốc của công nghệ), lọc và giải thích lại cho Nhân. Không viết từ trí nhớ, không đoán.
- Nhân học bằng **hình** và chuỗi suy luận **"vì X nên Y"**. Danh sách để học thuộc và đoạn văn dài là sai hướng.
- Viết tiếng Việt, giữ thuật ngữ tiếng Anh (method, middleware, thread pool...). Gọi người học là "Nhân".

## 2. Trang mẫu: đọc trước khi viết

Hai trang mới nhất là chuẩn cần bám, vì chúng đã qua review:

- `docs/system-design/flash-sale.md`: cấu trúc "cái thang phương án" (rẻ ở dưới, mỗi bậc ghi **chữa gì / trả giá gì / tín hiệu leo lên**), bản đồ chủ đề bằng SVG, mục Nguồn.
- `docs/system-design/framework.md`: một ví dụ xuyên suốt (hệ thống payout cho khoảng 100.000 affiliate), số liệu luôn ghi là giả định kèm phép tính.

Trang cũ để tham khảo cách dùng SVG và mermaid: `docs/data/ef-core.md`, `docs/aspnet-core/dependency-injection.md`. Class CSS cho SVG nằm trong `docs/.vitepress/theme/custom.css`.

## 3. Khung một trang

Theo đúng thứ tự trong `CLAUDE.md` > "Cách viết một trang chủ đề". Tóm tắt:

1. Frontmatter `title` (có dấu `:` thì đặt trong ngoặc kép), `# Tiêu đề`, đoạn giới thiệu: nó là gì, giải quyết gì, link trang liên quan.
2. `## Bản đồ chủ đề {#topic-map}`: **không mặc định lưới ô vuông** (Nhân thấy lưới đơn điệu, giống sơ đồ hộp). Vẽ **một cảnh** lấy từ ví dụ xuyên trang, các mục của trang là những điểm đánh dấu (hotspot) nằm đúng chỗ chúng xảy ra trong cảnh đó. Ví dụ: trang transaction là hai làn A và B chạy về cùng một dòng payout, điểm đọc, điểm ghi, chỗ hai làn kẹt nhau thành vòng (deadlock) là các hotspot. Trang flash sale dùng hình cái thang. Chỉ dùng lưới khi các ý thật sự ngang hàng và không chung một cảnh. Yêu cầu chung của bản đồ: một SVG kiểu infographic. Mỗi ô là một mục lớn của trang, có hình nhỏ cho thấy cơ chế, nhãn ngắn, bấm vào tới mục đó (`<a :href="$withBase('/...#slug')">`). Đánh dấu đỏ 3–5 bẫy hay bị hỏi ngay trên ô liên quan. Chỉ đánh số khi có thứ tự đọc thật.
3. `## 1. Vấn đề`: một câu chuyện cụ thể, code thật đau ở đâu.
4. Các mục bài học `## 2.`, `## 3.`...: mỗi mục **mở bằng một câu nguyên lý in đậm**, rồi một hình hoặc code ngắn, tối đa 3 ý suy ra từ nguyên lý.
5. `## N. Biến thể và trade-off`: "vì cơ chế X nên Y", kể cả khi nào **không** cần dùng.
6. `## Câu hỏi phỏng vấn {#interview}`: 3–4 câu, mỗi câu `### ... {#slug-co-dinh}` với ba khối `::: tip Trả lời nhanh` (link về mục bài học), `::: details Câu trả lời mẫu (English)` (**chỉ gạch đầu dòng ý ngắn, không viết đoạn văn mẫu**), `::: warning Bẫy & follow-up`.
7. `## Tự kiểm tra {#self-check}`: câu "tại sao / nếu... thì sao".
8. `## Nguồn {#sources}`: link tới đúng trang gốc đã đọc. Câu nào không có nguồn thì ghi rõ "(nhận định)".

Độ dài mục tiêu: 200–300 dòng markdown, kể cả hình. Nhân thích ngắn gọn, đủ ý: ý nào không suy ra từ nguyên lý của mục hoặc không đổi cách làm thì cắt. Hình nhiều hơn chữ.

Giọng văn: câu ngắn, tự nhiên như người giải thích cho đồng nghiệp. Tránh câu dài nhiều mệnh đề kiểu văn dịch, và tránh rào đón ở mọi câu (điều kiện chỉ ghi khi nó đổi kết quả). Mỗi ô trong bản đồ chủ đề phải gợi một cơ chế khác nhau, không lặp ý của ô khác.

## 4. Luật cứng (vi phạm là bị trả lại)

- **Không nêu tên công ty, khách hàng, nơi Nhân từng làm.** Dùng "công ty hiện tại", "một hệ thống back-office".
- **Không dùng ký tự số tròn** (① ② ③). Dùng **1**, "Bước 1", hoặc vòng tròn SVG.
- **Generic chỉ nằm trong backtick** (`Task<T>`), không thì build Vue lỗi.
- **Không bảng "Dễ nhầm" A vs B**, không danh sách để học thuộc. Khác biệt phải tự hiện ra từ một ví dụ tiến hoá.
- **Không bịa số liệu.** Số dùng để ước lượng phải ghi "giả định" và hiện phép tính. Không viết "nghiên cứu cho thấy" nếu không có link.
- **Mỗi khẳng định kèm điều kiện**: là mặc định hay phải bật gì, từ phiên bản nào (xem "Độ chính xác" trong `CLAUDE.md`).
- **SQL mẫu:** mỗi mệnh đề (`SELECT`, `FROM`, `WHERE`, `GROUP BY`, `ORDER BY`) bắt đầu một dòng. Có từ hai điều kiện trở lên thì xuống dòng sau `WHERE`, mỗi điều kiện một dòng thụt 4 space, `AND`/`OR` đứng đầu dòng. Nhóm trong ngoặc thì mở `(` cuối dòng, nội dung thụt thêm một mức, `)` đóng ở dòng riêng. Comment đặt trên dòng, không đặt cuối dòng làm code tràn ngang.
- **LINQ mẫu:** mỗi lời gọi `.Where`, `.OrderBy`, `.Select`... một dòng. Điều kiện dài thì tách thành nhiều `.Where()` (EF Core ghép bằng `AND`) hoặc xuống dòng sau `p =>`, `||`/`&&` đứng đầu dòng. Biến truyền từ ngoài vào (vd giá trị dòng cuối trang trước) phải hiện rõ: tham số method hoặc `DECLARE` kèm comment nói lấy từ đâu.
- **Code mẫu là một class thì viết cả class** (using, namespace, class, constructor) kèm dòng đăng ký trong `Program.cs`.
- **Hình:** chữ trong khối tối đa 2 dòng, không tràn khung. Flow, sequence, state dùng mermaid. SVG vẽ tay chỉ cho bản đồ chủ đề và so sánh hai bên. Hình chỉ toàn hộp chứa chữ thì đừng vẽ, viết thành câu.
- **Link** tuyệt đối từ gốc `docs/`, không đuôi `.md`: `[EF Core](/data/ef-core#concurrency)`. Trong thẻ HTML dùng `$withBase`.
- Ý không có trong nguồn chính thức mà là quan điểm: ghi "(nhận định)". Không đưa quan điểm cá nhân của Nhân vào như sự thật.
- **Ví dụ tiến hoá là xương sống của trang**: phiên bản 1 đau ở đâu, phiên bản 2 chữa cái đau đó và lộ ra cái đau mới, cứ thế. Tên khái niệm chỉ là nhãn dán lên từng bước. Không viết thành các mục rời "khái niệm A", "khái niệm B".
- **Không rào đón**: "Giả sử", "có thể", "nếu nghiệp vụ cho phép" chỉ dùng khi điều kiện đó đổi kết quả. "(nhận định)" chỉ gắn cho lựa chọn thiết kế thật sự là quan điểm, tối đa khoảng 3 chỗ một trang.
- **Mermaid toàn hộp chữ cũng bị cấm** như SVG toàn hộp chữ. Sơ đồ phải cho thấy cơ chế (thời gian trôi, ai chờ ai, cái gì bị chặn). Không làm được thì viết thành một câu.
- **Thuật ngữ mới giải thích ngay lần đầu** bằng một mệnh đề ngắn (permit, probe, factory, cold miss...).
- **Không sửa** `src/`, `tests/`, `tools/` (code C# là phần Nhân tự viết). Không đổi cấu trúc cây ở home ngoài việc gắn link vào lá được giao.

## 5. Sau khi viết xong một trang: gắn vào site

1. `docs/.vitepress/theme/roadmap/data.ts`: thêm `link: '/nhom/trang'` (hoặc `#anchor`) vào đúng lá và chủ đề. **Không tự đổi `status`**: trạng thái là tiến độ học của Nhân, không phải tiến độ viết.
2. `docs/.vitepress/navigation.ts`: thêm một dòng vào nhóm sidebar tương ứng (tạo nhóm mới nếu là folder mới).
3. `docs/.vitepress/theme/components/HomeToc.vue` (trang "Mục lục theo nhóm"): thêm một card vào đúng group, kèm 2 chip câu hỏi.
4. `docs/reference/index.md`: thêm mục và link tới từng câu phỏng vấn.
5. `docs/reference/glossary.md` hoặc `docs/.vitepress/terms/`: viết tắt mới (vd PACELC, HMAC) thì thêm một dòng.
6. Icon mới trong `data.ts` thì chạy `node scripts/build-roadmap-icons.mjs`.

## 6. Tự kiểm tra trước khi commit

```bash
pnpm install                     # lần đầu
node scripts/check-links.mjs docs/<nhom>/<trang>.md   # link và anchor nội bộ
pnpm docs:build                  # phải "build complete", không lỗi
npx biome format --write docs/.vitepress/theme        # chỉ format file bạn sửa
```

Sau đó chạy `pnpm docs:preview`, mở trang ở độ rộng 1440 và 390, chụp màn hình (`deviceScaleFactor: 2`) kiểm tra: SVG không tràn chữ, đường nối chạm đúng mép khối, mermaid render được (không hiện "Syntax error"), dark mode đọc được.

Rồi tự rà theo bảng này, ghi kết quả vào mô tả commit:

- [ ] Mọi mục mở bằng một câu nguyên lý, các ý sau suy ra từ đó
- [ ] Có ít nhất một ví dụ cụ thể đi xuyên trang
- [ ] Mỗi khẳng định kỹ thuật có nguồn trong mục Nguồn hoặc ghi "(nhận định)"
- [ ] Không tên công ty, không số tròn, generic trong backtick
- [ ] Đã gắn vào `data.ts`, `navigation.ts`, `HomeToc.vue`, `reference/index.md`

## 7. Git

- Làm trên branch **`codex/roadmap-pages`**, tạo từ `claude/project-thread-mg0hm9` (`git fetch origin claude/project-thread-mg0hm9 && git checkout -b codex/roadmap-pages FETCH_HEAD`).
- Có thể được giao **hai trang một lần**: làm xong trọn trang thứ nhất (gắn site, kiểm tra, commit) rồi mới sang trang thứ hai.
- **Một commit cho một trang**, message dạng `docs: <chủ đề>` và liệt kê nguồn chính.
- Push branch đó. **Không merge vào `main`, không push vào branch của Claude.** Claude review rồi tự đưa vào.

## 8. Việc được giao, theo thứ tự

Chỉ làm những trang dưới đây. Các trang cần chuyện thật hoặc phán đoán riêng của Nhân (giao việc code cho agent, bài mẫu payout, Talksum gấp 100 lần, các mục "Nói thế nào") để Claude viết.

### Trang 1. Transaction và lock: `docs/data/transactions.md` (XONG, đã review)

- **Lá trên cây:** chặng 3 > "Transaction & lock" (cả 5 nhánh con).
- **Vì sao trước:** trang flash sale dựa vào nó ở bậc 1 và bậc 3 mà chưa có chỗ giải thích gốc.
- **Nội dung:** "tất cả hoặc không gì" (ACID, `BeginTransaction` trong EF Core, `SaveChanges` đã là một transaction); isolation level qua **một ví dụ** nhìn thấy hiện tượng khác nhau (dirty read, non-repeatable read, phantom), READ COMMITTED mặc định và RCSI; optimistic vs pessimistic suy ra từ "xác suất va chạm"; lock và deadlock trong SQL Server (S, U, X lock, vì sao `UPDLOCK` tránh deadlock chuyển đổi, cách đọc deadlock graph); `UPDATE ... WHERE` nguyên tử link sang `/system-design/flash-sale#rung-atomic`.
- **Ví dụ xuyên trang:** hai lần duyệt payout cùng lúc trên một bản ghi (miền PayoutHub), không dùng lại ví dụ kho hàng.
- **Nguồn bắt buộc:** Microsoft Learn "Transaction locking and row versioning guide", "SET TRANSACTION ISOLATION LEVEL", EF Core "Transactions", "Handling concurrency conflicts".
- **Không lặp:** phần RowVersion đã có ở `/data/ef-core#concurrency`, chỉ link sang.

### Trang 2. Resilience khi gọi ra ngoài: `docs/architecture/resilience.md`

- **Lá:** chặng 6 > "Resilience" (Timeout, retry; Circuit breaker) và nhánh "API ngân hàng chậm, sập" ở System design.
- **Nội dung:** vì sao gọi qua mạng phải coi là sẽ lỗi; timeout trước tiên; retry với exponential backoff và jitter, chỉ retry thứ idempotent; circuit breaker (ba trạng thái, mermaid state); bulkhead; fallback; đặt chúng theo thứ tự nào trong pipeline. Code bằng `Microsoft.Extensions.Http.Resilience` (`AddStandardResilienceHandler`, tuỳ chỉnh), ghi rõ phiên bản và mặc định.
- **Ví dụ xuyên trang:** PayoutHub gọi FakeBank (chậm, lỗi ngẫu nhiên).
- **Nguồn:** Microsoft Learn "Build resilient HTTP apps" (Microsoft.Extensions.Http.Resilience), Polly docs, Azure Architecture Center patterns Retry, Circuit Breaker, Bulkhead.
- **Link:** `/architecture/microservices#cascading-failure`, `/aspnet-core/questions#httpclientfactory`, `/aspnet-core/rest-api#idempotency`.

### Trang 3. Cache: `docs/data/caching.md`

- **Lá:** chặng 3 > "Cache" và nhánh "Cache hết hạn, DB bị dội" ở System design.
- **Nội dung:** cache-aside từ một endpoint chậm; `IMemoryCache` vs `IDistributedCache` (Redis) suy ra từ "app chạy mấy instance"; `HybridCache` (.NET 9+, kiểm tra trạng thái phát hành) và cách nó chống stampede; hết hạn tuyệt đối vs trượt; invalidation và dữ liệu cũ; output caching vs response caching (một đoạn ngắn); khi nào **không** cache.
- **Nguồn:** Microsoft Learn "Caching in .NET", "Distributed caching in ASP.NET Core", "HybridCache library in ASP.NET Core", "Output caching middleware"; Azure pattern Cache-Aside.
- **Chuyển câu cũ:** câu `/aspnet-core/questions#caching` chuyển sang trang mới, giữ slug `caching`, sửa link trong `reference/index.md` và `data.ts`.

### Trang 4. Workflow hay agent: `docs/ai/agents.md`

- **Lá:** chặng 8 (AI) > "Workflow hay agent".
- **Nội dung:** bắt đầu bằng cách đơn giản nhất (một lần gọi LLM có retrieval); workflow có đường đi định sẵn (prompt chaining, routing, parallelization, orchestrator-workers, evaluator-optimizer), mỗi pattern một hình nhỏ; agent là LLM dùng tool trong vòng lặp dựa trên phản hồi; khi nào đáng dùng agent và cái giá (chi phí, độ trễ, lỗi cộng dồn); framework hay tự viết.
- **Ví dụ xuyên trang:** trợ lý tra cứu affiliate và merchant cho back-office (không nêu tên công ty), đi từ một lần gọi tới workflow tới agent.
- **Nguồn bắt buộc:** Anthropic "Building effective agents"; tham khảo thêm "Effective context engineering for AI agents".
- **Link:** `/ai/llm-tools` (vòng lặp tool đã có, chỉ link sang).

### Trang 5. Eval: `docs/ai/evals.md`

- **Lá:** chặng 8 > "Eval: đo trước khi tin".
- **Nội dung:** vì sao không tin cảm giác; bộ 20–50 task từ lỗi thật; ba loại grader (code, model, người) và cái giá từng loại; chấm kết quả không chấm đường đi; pass@k vs pass^k kèm phép tính; capability eval vs regression eval; đọc transcript; eval dùng để chọn model và để quyết mức tự động.
- **Nguồn bắt buộc:** Anthropic "Demystifying evals for AI agents".
- **Không lặp:** `/ai/llm-tools#testing` đã có ba tầng test, link sang và đào sâu hơn.

## 9. Khi không chắc

Ghi câu hỏi vào cuối mô tả commit dưới mục "Cần Claude xem", và **dừng ở phần đó** thay vì đoán. Claude sẽ trả lời khi review.

## 10. Sửa sau review của Claude (2026-12-02)

Làm theo thứ tự, mỗi trang một commit `docs: sửa <trang> sau review`. Giữ nguyên mọi slug `{#...}` (link từ nơi khác trỏ vào). Sau khi sửa vẫn chạy đủ bước ở mục 6.

**Chung cho cả ba trang** (`data/transactions.md`, `architecture/resilience.md`, `data/caching.md`): áp bốn luật mới ở mục 4 (ví dụ tiến hoá, không rào đón, không mermaid toàn hộp, định nghĩa thuật ngữ tại chỗ). Mục tiêu mỗi trang khoảng 220–260 dòng.

**Resilience** (sửa nhiều nhất):
1. Viết lại thân bài thành một cái thang tiến hoá trên ví dụ worker gửi payout 42 sang FakeBank, mỗi bậc ghi **chữa gì / lộ ra cái đau gì**: bậc 1 không cấu hình gì (HttpClient mặc định `Timeout` 100 giây, worker treo, thread và connection bị giữ) → bậc 2 timeout (lời gọi bị cắt, nhưng không biết bank đã chuyển tiền chưa) → bậc 3 retry (lỗi chập chờn qua được, nhưng POST gửi lại thì **trả tiền hai lần**, và standard handler mặc định retry mọi method) → bậc 4 idempotency key + đối soát theo mã tham chiếu → bậc 5 circuit breaker (bank sập hẳn thì retry chỉ dội thêm) → bậc 6 bulkhead (bank chậm không kéo chết phần tra cứu). Fallback là một ý trong bậc 4, không cần mục riêng. Giữ các slug cũ bằng cách gắn chúng vào bậc tương ứng.
2. Mục 1 (Vấn đề) mở bằng đúng câu chuyện trả tiền hai lần, không mở bằng câu trừu tượng.
3. Bulkhead: bỏ sơ đồ hộp "Budget riêng". Giải thích permit là "vé vào cửa, hết vé thì từ chối ngay". Câu "per pipeline instance" và "dedicated handler" viết lại cho người chưa dùng Polly hiểu.
4. Bỏ câu meta ở đoạn mở đầu ("FakeBank trong repo hiện là khung API... là giả định cho lab"), thay bằng nửa câu "(FakeBank là bank giả lập trong repo)".
5. Bản đồ chủ đề: giữ ý chồng lớp, nhưng vẽ request đi xuyên các lớp như vòng bọc nhau (lớp ngoài bao lớp trong), không phải chồng hộp. Bỏ khối "Thứ tự pipeline" dạng ngoặc khó hiểu.

**Cache:**
1. Thân bài thành thang tiến hoá trên báo cáo tuần: không cache (mỗi refresh một query nặng) → `IMemoryCache` (nhanh, nhưng 2 instance mỗi nơi một bản, số lệch nhau) → Redis qua `IDistributedCache` (chung một bản, thêm một lần gọi mạng và phải serialize) → key hết hạn, 100 request cùng miss dội DB (stampede) → `HybridCache` gộp miss trong một instance → duyệt payout xong báo cáo vẫn cũ → commit rồi xoá key.
2. Bỏ sơ đồ hộp ở mục "Một hay nhiều instance" và "Hạn cố định và hạn trượt". Hạn trượt vẽ bằng trục thời gian (mỗi lần đọc đẩy mốc hết hạn ra xa, mốc tuyệt đối đứng yên).
3. Định nghĩa "factory" (hàm app tự viết để nạp dữ liệu khi miss) ngay lần đầu.

**Transaction:**
1. Bản đồ: vòng deadlock phải nằm **giữa hai làn A và B** (mỗi làn giữ một khoá và chờ khoá của làn kia), không đặt riêng ở làn B.
2. Giảm rào đón theo luật mới. Nội dung kỹ thuật giữ nguyên.

**Căn đường nối trong SVG (cả ba bản đồ, và mọi SVG sau này):** Nhân thấy đường nối lệch so với khối. Cụ thể: đường dọc của hai làn A, B chạy xuyên ra sau khối; mũi tên từ ô "UPDATE có điều kiện" xuống "Payout 42 + audit" không chạm mép khối; ở trang Cache, hai đường từ Instance A, B gặp khối Cache-aside ở điểm lệch; ở trang Resilience, mũi tên nét đứt Retry → Fallback xuất phát từ giữa chữ. Luật:
- Mỗi đường nối bắt đầu và kết thúc **đúng trên mép khối**, tính từ toạ độ `rect` (x, y, width, height), không ước lượng bằng mắt. Mũi tên chạm mép, không đè vào trong và không hở.
- Đường nối vào giữa cạnh của khối (tâm theo trục), trừ khi có nhiều đường vào cùng cạnh thì chia đều.
- Không cho đường chạy ra sau khối. Nếu là đường xuyên suốt (làn), cắt thành từng đoạn giữa các khối.
- Kiểm tra bằng ảnh chụp `deviceScaleFactor: 2`, phóng to từng chỗ nối trước khi commit.

## 11. Sửa nhỏ sau review lần 2 (2026-12-03)

Năm trang đã đạt và đã được nhận vào branch của Claude. Còn vài chỗ trên bản đồ chủ đề, một commit `docs: chỉnh bản đồ sau review 2`:

- **Bỏ các chú thích trôi nổi có icon vô nghĩa** ở góc bản đồ: dấu `+` "Mức tự động" (evals), "Chọn limit", "Cấu hình", "Ngoài → trong" (resilience), cái cân "Chọn mức bảo vệ" (transaction), "Đo lợi ích trước khi nâng" (agents), "Cache HTTP" (cache). Mục trade-off đã có link ở mục lục bên phải. Nếu muốn giữ, đặt thành hotspot gắn vào đúng chỗ trong cảnh, không để lơ lửng.
- **Resilience:** đầu mũi tên đè lên chữ "Từng lượt", dời chữ sang trái hoặc dời mũi tên. Mũi tên nét đứt sang "Đối soát" phải đi ra từ vòng **Timeout tổng** (chỗ mất response), không phải từ vòng Breaker.
- **Cache:** hai ô HybridCache và "Hết hạn / xoá" đang đứng rời. Nối chúng vào đúng chỗ trong luồng: HybridCache bọc quanh bước Miss, "Hết hạn / xoá" gắn vào bản sao trong cache.
- **Transaction:** ô "Chờ hay làm lại?" đang lơ lửng giữa hai làn; đặt nó ngay tại chỗ hai làn cùng muốn ghi (trên ô UPDATE), có mũi tên nhỏ cho thấy một bên chờ, một bên bị bật lại.

