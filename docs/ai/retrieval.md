---
title: "RAG và reranking cho máy nhắc ý"
---

# RAG và reranking cho máy nhắc ý

Người phỏng vấn hỏi bằng tiếng Anh vì sao bài viết bị lặp khi người dùng bấm **Next** giữa lúc có bài mới.
Bạn chỉ cần liếc thấy **keyset · khóa cuối · thứ tự ổn định**.
Nếu dòng đầu tiên lại nhắc chuyển hướng 301, dù câu trả lời sau đó đúng, bạn vẫn mất vài giây đổi hướng.

**Retrieval** là tìm đoạn tài liệu phục vụ câu hỏi.
**RAG** (Retrieval-Augmented Generation) đưa các đoạn tìm được vào ngữ cảnh để model sinh câu trả lời.
**Reranking** là chấm lại thứ tự một danh sách ngắn trước khi đưa cho model.

Mục 1 đến 4 là nền tảng và pilot 15 câu. Mục 5 đến 13 là bài học từ một phiên cải thiện retrieval của MeetA trên bộ đo 96 câu: đo thế nào, cái gì không giúp, cái gì giúp, và điều gì chưa đo.

## Bản đồ chủ đề {#topic-map}

```mermaid
flowchart TD
    Q["Next bị lặp khi có bài mới"] --> K["Tìm từ khóa · BM25"]
    Q --> V["Tìm theo nghĩa · vector"]
    H["Hint triệu chứng sinh sẵn"] --> V
    K --> M["Gộp điểm"]
    V --> M
    M -.->|"bị loại: 3,7 s"| R["Reranker đọc từng cặp"]
    M --> T["Top 5 đoạn"]
    T --> D{"Điểm đoạn đầu đủ cao?"}
    D -->|Có| N["📖 Notes · keyset, khóa cuối"]
    D -->|Chưa đủ| G["✨ Ngoài notes · gợi ý AI"]
    B["Bộ đo 96 + 50 câu"] -.-> M
    B -.-> D
    classDef dropped stroke:#c00,stroke-dasharray:4 3
    class R dropped
```

Gộp điểm và hint ở [mục 9](#what-helped), cổng ở [mục 10](#gate), bộ đo ở [mục 6](#eval-set). Reranker bị loại vì độ trễ ([mục 4](#pilot)).

## 1. Vì sao tìm đúng từ mà sai bài? {#retrieval}

Từ **link** xuất hiện cả trong bài SEO lẫn [phân trang](/data/pagination).
Nếu chỉ tìm chữ, một trang nhiều chữ link có thể thắng.
Điều quyết định ở đây là **tập kết quả thay đổi giữa hai lần đọc**.

- BM25 xếp hạng theo từ trùng, có tính đến độ hiếm của từ và độ dài đoạn. Tên API chính xác là tín hiệu tốt.
- Embedding là dãy số biểu diễn nội dung. Có thể tính sẵn vector cho từng đoạn, lúc hỏi chỉ tính vector câu hỏi rồi so hướng bằng cosine.
- Hybrid search kết hợp hai danh sách. Vì điểm BM25 và cosine khác thang, có thể gộp theo **hạng**.

Ví dụ giả định dùng Reciprocal Rank Fusion (RRF), hằng số 60 như trong MeetA.
Mỗi danh sách đóng góp `1 / (60 + hạng)` cho đoạn xuất hiện trong danh sách đó.

| Đoạn | Hạng từ khóa | Hạng vector | Tổng RRF |
|---|---:|---:|---:|
| SEO | 1 | Vắng | 1/61 ≈ 0,0164 |
| Keyset | 8 | 3 | 1/68 + 1/63 ≈ 0,0306 |

Vì cả hai cách tìm đều thấy keyset nên nó thắng trong ví dụ này. Điểm 0,0306 không phải xác suất đúng.

## 2. Vì sao cần đọc lại từng cặp? {#reranking}

Một bi-encoder mã hóa câu hỏi và tài liệu riêng. Có thể dùng lại vector tài liệu cho nhiều lượt hỏi.
Cross-encoder nhận cả câu hỏi và đoạn trong cùng đầu vào. Các từ hai phía có thể tương tác khi model tính điểm.

Ví dụ trong bộ kiểm tra, bộ tìm ban đầu đưa ba đoạn SEO lên đầu.
Đoạn keyset đứng thứ 7. Chỉ chấm lại ba đoạn đầu sẽ bỏ lỡ nó.

```text
Hạng ban đầu    1       2       3       ...       7
                SEO     SEO     SEO               keyset
Chọn 3          └───────┴───────┘
Chọn 10         └─────────────────────────────────┴───────…
```

Đổi lại, lấy 10 ứng viên nghĩa là phải chấm 10 cặp cho một câu hỏi.
Có thể gom cặp thành batch, nhưng thời gian còn phụ thuộc CPU, độ dài đoạn và padding (đệm cho các chuỗi cùng chiều dài).
Đừng ngoại suy tốc độ từ một model khác.

### Khi nào reranker bó tay? {#missing}

Người hỏi thấy giá cũ trên một số máy sau khi cập nhật.
Cần nghĩ tới [cache riêng từng máy và invalidation](/data/caching).
Nếu danh sách chỉ có health checks, đánh giá AI và các đoạn không giải thích việc làm mới cache, đổi thứ tự vẫn không có đáp án.

Lúc này hãy kiểm tra bộ lọc loại tài liệu, cách cắt đoạn, tiêu đề và câu truy vấn.
Nếu bài chưa tồn tại thì bổ sung kiến thức còn thiếu. Không cần viết trước mọi cách hỏi.

## 3. Điểm cao có đủ để gắn nhãn Notes? {#evidence}

Giả sử một đoạn giải thích hủy workflow, còn người dùng hỏi cách dừng truy vấn khi đóng tab.
Hai bên cùng nói về hủy. Đoạn đó vẫn thiếu đường truyền tín hiệu từ HTTP tới truy vấn.

Đề xuất kiểm tra ba điều trước khi gắn nhãn nguồn:

1. **Cùng đối tượng** — request HTTP hay workflow?
2. **Cùng tình huống** — client ngắt kết nối hay quản trị viên dừng job?
3. **Có ý dùng được** — có thể trích ra cơ chế hay hành động nào từ chính đoạn đó?

Nếu có căn cứ, dùng **📖 Notes** và cho phép mở đoạn gốc.
Nếu không tìm thấy, dùng **✨ Ngoài notes** để người đọc biết đây là kiến thức tổng quát do AI gợi ý.
Với kinh nghiệm cá nhân, để trống chi tiết chưa có nguồn.

Một đoạn đứng đầu vẫn có thể là đoạn ít sai nhất trong mười đoạn sai.
Muốn chọn ngưỡng từ chối, cần câu có nguồn và câu ngoài nguồn, chọn ngưỡng trên tập phát triển rồi đo lại trên tập độc lập.
Không diễn giải điểm model như phần trăm chắc chắn. Cổng MeetA đang dùng và số đo của nó ở [mục 10](#gate).

## 4. Đọc kết quả thử nghiệm {#pilot}

Đo tại máy cá nhân trên 20 câu text, kho 1.822 đoạn, vector BGE-M3 đã cache. Không chạy nhận dạng giọng nói hoặc sinh câu trả lời. Mỗi câu đo một lượt sau khởi động. Chạy tìm kiếm hiện tại trước, rồi tìm 10 đoạn và chấm từng cặp bằng BGE reranker v2 M3 ONNX int8 trên CPU, tối đa 512 token mỗi cặp.

15 câu kỹ thuật có nguồn dự kiến dùng để chấm tìm kiếm. Một đoạn hữu ích nếu gợi được ít nhất một ý cần thiết. Chỉ số này được chấm bằng tay theo nội dung. Đối chiếu thêm URL đã gắn nhãn để thấy ảnh hưởng khi một chủ đề có nhiều đoạn trả lời được.

| Phép đo | Tìm hiện tại | Thêm reranker |
|---|---:|---:|
| Có ý hữu ích ngay hạng 1 | 5/15 | 7/15 |
| Có ý hữu ích trong 3 đoạn đầu | 7/15 | 8/15 |
| Trùng đúng URL trong 3 đoạn đầu | 3/15 | 3/15 |
| Trung vị trên 20 câu | 31 ms | 3711 ms |
| p95 trên 20 câu | 55 ms | 4594 ms |

p95 là phân vị 95, nội suy giữa hai lần chậm nhất trong mẫu 20. Chỉ 10/15 câu có ứng viên hữu ích trong 10 đoạn. Không nên kỳ vọng bước đổi thứ tự vượt trần đó nếu giữ nguyên danh sách. Mẫu nhỏ và có một lần đo cho mỗi câu nên chỉ dùng để quyết định thử nghiệm tiếp.

Đính chính sau khi đo bộ lớn: "trần 10/15" đúng với bộ 15 câu này, nhưng trên bộ 96 câu đoạn đúng nằm trong top 20 ở 91/96 câu. Điểm yếu chính ở đó là xếp hạng, không phải thiếu ứng viên ([mục 7](#ranking-gap)).

Nhận định cho máy nhắc ý: chi phí chấm tuần tự quá cao để chặn đường hiển thị. Nếu thử model nhỏ hơn hoặc gom batch, hãy đo lại cả chất lượng lẫn độ trễ. Không suy rộng tốc độ này cho mọi máy hoặc mọi cách chạy.

Trong câu phân trang, keyset lên từ hạng 7 đến hạng 2. Với câu chọn xử lý đồng bộ hay qua queue, đoạn đúng lại rớt từ hạng 2 xuống 7. Kiểm tra các lượt đổi hạng theo cả hai chiều trước khi triển khai.

Một lỗi thực tế khi thử model ONNX: tên output là `logits` nhưng tensor trả về có dạng `[1, số token, 1024]`. Đó không phải một điểm cho một cặp. Bài đo dùng bản chuyển đổi khác, kiểm tra đúng một giá trị và xác nhận đoạn đúng đứng trên đoạn lạc đề trong một ví dụ kiểm soát.

### Lần theo một lỗi {#diagnosis}

| Hỏi theo thứ tự | Nếu không |
|---|---|
| Trong kho có đoạn đủ dùng? | Ghi nhận thiếu nguồn |
| Đoạn đó vào top 10? | Kiểm tra retrieval |
| Đoạn đó vào top 3? | Kiểm tra reranker |
| Dòng đầu gợi đúng ý? | Kiểm tra chọn đoạn và phần trích |
| Bullet giữ đúng nghĩa? | Kiểm tra prompt và model sinh |

So sánh A/B/C/D trước đó trả lời một câu hỏi khác. A dùng nguồn tự tìm, B bỏ notes, C chọn nguồn bằng tay, D giữ tìm kiếm của A nhưng cho phép dùng kiến thức chung.
C giúp ước lượng lợi ích của việc chọn đúng đoạn. E đo riêng thay đổi thứ tự. Muốn kết luận về chất lượng gợi ý phải chạy thêm bước sinh.

Trên bộ 96 câu, phần lớn câu trượt dừng ở dòng thứ ba (đoạn đúng có trong top 10 nhưng không vào top 3): 87 câu vào top 10, chỉ 73 vào top 3. Vì vậy cùng bảng này nhưng bộ đo khác cho chẩn đoán khác ([mục 7](#ranking-gap)).

## 5. Khi người dùng nói triệu chứng, còn tài liệu nói tên tính năng {#vocabulary-gap}

**Người dùng mô tả cái họ thấy, tài liệu đặt tên theo cái họ cần làm, nên hai bên hiếm khi dùng chung từ.**

Câu "log database dài hàng chục dòng gần giống nhau, trang load chậm" không chứa chữ N+1 hay Include. BM25 không có từ để khớp. Embedding nối được một phần, vì nó chỉ so nghĩa của cả câu với nghĩa của cả đoạn.

Với MeetA, chỗ lệch này đắt hơn bình thường:

- MeetA dùng LLM rẻ và nhanh qua Groq/OpenRouter, chưa thật thông minh, nên câu trả lời dựa vào notes đã chắt lọc thay vì kiến thức của model.
- Vì LLM tin notes, đoạn lạc đề kéo câu trả lời lạc theo. Trong đối chứng A/B của pilot (`eval/pilot20/comparison.md` trong repo MeetA), có câu bỏ hẳn notes lại cho gợi ý tốt hơn khi dùng notes tự tìm nhưng lạc đề. Vì vậy retrieval phải **đúng hoặc im lặng**, không "gần đúng".
- Nhận định: lệch "triệu chứng so với tên tính năng" không riêng MeetA. Chatbot hỏi đáp trên tài liệu tính năng nào cũng gặp, vì người hỏi chưa biết tên tính năng trước khi tìm ra nó. Các kỹ thuật document expansion ở [mục 11](#expansion-variants) sinh ra để xử lý lệch từ vựng kiểu này.

Thứ tự các mục sau đi theo đúng thứ tự đã làm: [dựng bộ đo](#eval-set), [chẩn đoán lại](#ranking-gap), [loại các thứ không giúp](#no-help), [giữ các thứ giúp](#what-helped), [sửa cổng nguồn](#gate).

::: details Câu hỏi thường gặp
- Why does keyword search miss a user's symptom description?
- Vì sao notes lạc đề lại tệ hơn không có notes?
- What is the vocabulary mismatch problem in RAG?
- Retrieval "đúng hoặc im lặng" nghĩa là gì?
:::

## 6. Dựng bộ đo trước khi sửa retrieval {#eval-set}

**Bộ đo quá nhỏ hoặc viết từ chính tiêu đề docs cho con số đẹp nhưng không đo được câu hỏi thật.**

Trước phiên này có hai bộ: 15 câu pilot chấm tay và 101 câu viết từ docs. Cả hai đều dẫn tới kết luận sai, nên việc đầu tiên là dựng bộ thứ ba rồi mới chỉnh thuật toán.

### Hai cái bẫy của bộ đo cũ {#eval-traps}

**Vì mỗi câu trong bộ 15 câu chiếm gần 7% nên chênh 1–2 câu không phân biệt được cải tiến với may rủi.**

- **Bộ nhỏ là nhiễu.** Trên 15 câu pilot ([mục 4](#pilot)), các thử nghiệm hằng số RRF, trọng số vector, thêm tiêu đề hay tóm tắt chỉ chênh 1–2 câu. Không kết luận được gì từ đó.
- **Bộ viết từ docs bị rò rỉ.** Bộ 101 câu đạt 77/78 ở top 3, trông như đã giải xong. Nhưng bộ kiểu tình huống chỉ có 3/15 câu khớp URL đúng trong top 3. Câu hỏi mượn từ của tiêu đề nên BM25 và embedding khớp dễ: đề thi chứa sẵn đáp án.
- Hai bẫy cộng lại: bộ rò rỉ báo "đã tốt", bộ nhỏ không đủ để thấy thay đổi nào tốt hơn.

### Cách dựng bộ 96 câu {#eval-build}

**Bộ đo tốt bắt chước câu hỏi thật: nói triệu chứng, chấp nhận nhiều đáp án, và tách phần để chọn với phần để kiểm.**

- **Câu kiểu triệu chứng**: 96 câu trong phạm vi docs PayoutHub, tiếng Anh và tiếng Việt. Thêm câu ngoài phạm vi (8 câu lúc đầu, sau mở rộng thành 50) để đo [cổng nguồn](#gate).
- **Nhiều section đúng mỗi câu** (`gold`), vì một chủ đề thường có vài section trả lời được. Gold viết trước khi xem kết quả, sau đó duyệt hit thật và bổ sung hit trả lời được (pooling) cho 6 câu.
- **Nửa dev, nửa test**: chọn cách làm trên một nửa, kiểm trên nửa kia. Thay đổi chỉ đáng tin khi tốt hơn ở cả hai nửa.
- **Biết sai số**: 96 câu cho sai số khoảng ±4 điểm ở mức 75%. Chênh dưới ngưỡng này là nhiễu.
- **Rẻ để chạy lại**: local, vài giây đến vài chục giây, không gọi LLM. Trang này và `/ai/evals` bị loại khỏi kho khi đo, để ví dụ của bộ đo không lọt vào notes.
- **Tự nhận thiên lệch**: người viết câu hỏi đã thấy tiêu đề các section, nên bộ này có thể dễ hơn câu hỏi thật.

::: details Câu hỏi thường gặp
- How many questions do I need in a retrieval eval set?
- Vì sao bộ câu hỏi viết từ tiêu đề docs lại cho kết quả quá đẹp?
- What is pooling when labeling relevant documents?
- Tách dev và test trong bộ đo retrieval để làm gì?
:::

## 7. Bộ lớn đổi chẩn đoán: đoạn đúng đã có, chỉ đứng sau {#ranking-gap}

**Chẩn đoán phụ thuộc cỡ mẫu: bộ 15 câu chỉ ra thiếu ứng viên, bộ 96 câu chỉ ra xếp hạng sai giữa các section anh em.**

Cùng kho 1.822 đoạn, không gọi LLM, xếp hạng theo section:

| Điều đo | Kết quả |
|---|---:|
| Đoạn đúng nằm trong top 20 | 91/96 |
| Đoạn đúng nằm trong top 5 | 83/96 |
| Đoạn đúng nằm trong top 3 | 73/96 |
| Không có đoạn đúng trong top 20 | 5/96 |

- Pilot 15 câu: chỉ 10/15 câu có ứng viên hữu ích trong top 10, nên kết luận ban đầu là "trần recall", đổi thứ tự không vượt được.
- Bộ 96 câu: top 20 có đoạn đúng ở 91/96 (95%), top 3 chỉ 73/96 (76%). Đoạn đúng thường đứng sau section anh em trong cùng trang. Vì vậy chẩn đoán cũ sai một phần.
- 11 câu trượt thật (duyệt tay vẫn không có đoạn hữu ích trong top 3) đều là mô tả triệu chứng không chứa từ của docs: "8 giây", "log dài hàng chục dòng giống nhau", "đóng tab nhưng query vẫn chạy".

Bài học: hỏi theo thứ tự ở [Lần theo một lỗi](#diagnosis) trên bộ đủ lớn rồi mới chọn cách chữa. Kết luận có thể đổi chiều chỉ vì đổi cỡ mẫu.

::: details Câu hỏi thường gặp
- Is my RAG problem recall or ranking?
- Đoạn đúng có trong top 20 nhưng không vào top 3 thì sửa ở đâu?
- Why did a small eval set give the wrong diagnosis?
- Recall@k khác MRR thế nào?
:::

## 8. Những thứ đã thử mà không giúp {#no-help}

**Các biến thể gộp điểm chỉ trộn lại cùng hai tín hiệu BM25 và cosine, nên kết quả chỉ dịch trong vùng nhiễu.**

Câu nguyên lý trên là nhận định rút từ số đo, không phải chứng minh. Số đo (đoạn đúng trong top 3 trên 96 câu, mốc 73):

- **Chỉnh RRF**: đổi tỷ lệ RRF 3:1, lấy 100 ứng viên, cộng 0,05 hoặc 0,1 · BM25 chuẩn hóa vào cosine. Tất cả nằm trong khoảng 73 đến 79. Qua đường chạy thật của app, cos + 0,1·BM25 được 77 so với 75: chênh 2 câu nên **không đổi công thức**.
- **BM25 có lúc thêm nhiễu**: chỉ dùng vector đã ngang RRF (74 so với 73). Có 4 câu đoạn đúng đứng hạng 1–2 theo vector nhưng bị BM25 đẩy khỏi top 3.
- **Reranker cross-encoder** BGE v2 M3 trên 15 câu pilot: top 3 từ 7 lên 8/15, đổi lại độ trễ trung vị từ 31 ms lên khoảng 3.700 ms trên CPU ([mục 4](#pilot)). MeetA cần truy xuất ở mức chục ms nên loại.
- **Bộ lọc hint kiểu Doc2Query--**: bỏ hint mà section gốc không vào top 10 khi tìm bằng chính hint đó. Bộ lọc loại 1/3 số hint mà top 3 chỉ 80 so với 79, MRR (trung bình 1/hạng của đoạn đúng đầu tiên) thấp hơn. Với hint từ model 120B, lọc không cần.

::: details Câu hỏi thường gặp
- Should I tune the RRF constant to improve retrieval?
- Vì sao cross-encoder reranker không hợp với app cần độ trễ thấp?
- Does adding BM25 to vector search always help?
- Lọc hint sinh ra kiểu Doc2Query-- có luôn giúp không?
:::

## 9. Những thứ giúp, vượt sai số {#what-helped}

**Hai thay đổi vượt sai số: cho LLM thấy nhiều đoạn hơn, và thêm tín hiệu mô tả triệu chứng cho từng section.**

Cả hai không thêm lần gọi LLM nào lúc hỏi. Thay đổi thứ nhất chỉ là một tham số; thay đổi thứ hai tốn một lần sinh hint lúc lập chỉ mục.

### Đưa 5 đoạn thay vì 3 {#top-k}

**Vì đoạn đúng thường đứng ngay sau top 3, nới lên 5 đoạn bắt thêm 7 đến 10 câu mà không thêm bước nào lúc hỏi.**

- Bộ đo local (xếp hạng theo section): 73 câu có đoạn đúng trong top 3, 83 trong top 5.
- Đường chạy thật qua `Find` (có định tuyến, thẻ thuật ngữ khi định tuyến sang glossary cũng tính là có nguồn): 75 lên 82. Hai cặp số khác nhau vì khác cách đếm, không mâu thuẫn.
- Đổi lại LLM nhận thêm đoạn có thể lạc đề. Cổng tin cậy cũ vẫn chỉ xét 3 đoạn đầu để nới `TopK` không làm cổng dễ dãi hơn. Tác dụng lên câu trả lời chưa đo.

### Hint triệu chứng cho từng section {#symptom-hints}

**Vì câu hỏi nói triệu chứng còn section nói khái niệm, viết sẵn vài câu triệu chứng cho từng section rồi so câu hỏi với chúng sẽ bắc cầu hai bên.**

```mermaid
flowchart LR
    subgraph I["Lúc lập chỉ mục · một lần"]
        S["Section N+1"] --> L["LLM viết 4 câu triệu chứng"]
        L --> HV["Vector từng câu hint"]
        S --> SV["Vector section"]
    end
    subgraph A["Lúc hỏi · không gọi LLM"]
        Q["Câu hỏi"] --> C1["cos với section"]
        Q --> C2["cos cao nhất với hint"]
    end
    SV --> C1
    HV --> C2
    C1 --> F["Điểm xếp hạng"]
    C2 --> F
```

- Mỗi câu hint có vector riêng; điểm hint của section là cosine cao nhất giữa câu hỏi và các câu hint. Hint không nối vào văn bản của đoạn, không hiện ra, không gửi vào prompt trả lời.
- Công thức trong app (`KnowledgeBase.RankedWithHints`): `(cosine đoạn + cosine hint tốt nhất) / 2 + 0,05 · BM25 chuẩn hóa`. Section không có hint dùng cosine của chính nó; không có vector hint thì giữ RRF cũ.

Đo qua đường chạy thật, 96 câu, `TopK` = 5:

| Đoạn đúng nằm trong | Không hint (RRF cũ) | Có hint triệu chứng |
|---|---:|---:|
| top 1 | 58 | 69 |
| top 3 | 75 | 83 |
| top 5 | 82 | 89 |
| top 10 | 87 | 92 |

Trên bộ đo local, công thức có thêm hint phỏng vấn (chia 3, cộng 0,05 · BM25) đưa top 3 từ 73 lên 84, nửa dev/test từ 38/35 lên 41/43. Riêng hint triệu chứng đưa top 10 từ 87 lên 92, đúng chỗ yếu của câu triệu chứng. So với chỉ dùng hint phỏng vấn (78) thì chênh 6 câu, sát ngưỡng nhiễu. Chưa đo so sánh với cách nối hint thẳng vào văn bản đoạn.

### Cách viết hint {#hint-writing}

**Hint chỉ có ích khi nói bằng lời của người gặp sự cố và không vượt ra ngoài nội dung section.**

Quy tắc trong prompt (`SymptomHints.SystemPrompt`):

- Mô tả cái người dùng **thấy** (triệu chứng, tình huống, lời phàn nàn), không mô tả giải pháp.
- Không dùng tiêu đề hay thuật ngữ chính của section (không "idempotency", "N+1", "keyset").
- Chỉ mô tả tình huống section thực sự giải thích, không bịa chủ đề. 2 câu tiếng Anh, 2 câu tiếng Việt, 8–25 chữ, giọng nói tự nhiên.

Hint sinh chỉ từ nội dung section, không nhìn bộ câu hỏi, để bộ đo không rò rỉ.

Model quan trọng hơn bộ lọc: gpt-oss-120b với reasoning low dùng được; bản 20b sinh câu lạc đề rõ ràng; reasoning medium trả về rỗng ở bài thử. Bộ lọc Doc2Query-- không cứu được model kém mà cũng không cần với model tốt ([mục 8](#no-help)).

### Chi phí và giới hạn khi sinh hint {#hint-cost}

**Vì hint sinh một lần lúc lập chỉ mục và cache theo nội dung, lúc hỏi không có lần gọi LLM nào thêm.**

- Lần đầu cho docs PayoutHub: 1.212 section, 4.848 câu hint, nhúng bằng BGE-M3 trên máy. Lần sau chỉ xử lý section mới hoặc đã sửa (`symptom-hints.json`, `hint-vectors-<model>.bin`).
- Groq free tier giới hạn token mỗi ngày (200.000 token/ngày với model 120B). Sinh hint cho cả kho chạm giới hạn này nên phải chuyển sang OpenRouter. Chi phí trên OpenRouter chưa ghi lại chính xác.
- Độ trễ lúc hỏi tăng thêm khoảng 5.000 phép nhân vector, ước tính vài ms, **chưa đo**.
- Cài đặt: `MEETA_SYMPTOM_HINTS` (mặc định on), `MEETA_HINT_MODEL` (mặc định gpt-oss-120b, dùng cùng endpoint và key với câu trả lời).

::: details Câu hỏi thường gặp
- How do symptom hints improve retrieval without query-time cost?
- Nên đưa bao nhiêu đoạn cho LLM: 3 hay 5?
- Why keep hint vectors separate instead of appending hints to the chunk?
- Viết prompt sinh hint thế nào để không bịa chủ đề?
- Model nhỏ có sinh hint đủ tốt không?
:::

## 10. Cổng "có nguồn hay ngoài notes" {#gate}

**Cổng phải đo bằng câu ngoài phạm vi, vì đoạn đứng đầu vẫn có thể là đoạn ít sai nhất trong các đoạn sai.**

Cổng quyết định gắn [📖 Notes hay ✨ Ngoài notes](#evidence). Cổng để lọt thì LLM nhận notes lạc đề, đúng trường hợp tệ nhất ở [mục 5](#vocabulary-gap). Bộ 50 câu ngoài phạm vi gồm câu kỹ thuật gần miền mà docs không có và câu phỏng vấn không kỹ thuật. Hai câu tưởng ngoài phạm vi hóa ra docs có (process và thread, shard key) nên đã loại.

### Cổng cosine cũ để lọt nhiều hơn tưởng {#gate-old}

**Vì cosine của câu ngoài phạm vi chồng lên khoảng của câu có nguồn, không ngưỡng cosine nào tách sạch hai nhóm.**

- Cổng cũ: cosine tốt nhất của 3 đoạn đầu ≥ 0,56.
- Trên 8 câu ngoài phạm vi: 3/8 lọt qua. Trên 50 câu: 17/50 lọt qua, trong khi 91/96 câu có nguồn qua cổng. Bộ nhỏ đã đánh giá thấp vấn đề.
- Câu ngoài phạm vi có cosine 0,51 đến 0,61, nằm ngay trong khoảng của câu có nguồn.

### Dùng điểm xếp hạng làm cổng {#gate-score}

**Điểm xếp hạng đã gộp hint tách câu có nguồn khỏi câu ngoài phạm vi tốt hơn cosine thô của đoạn.**

- Đặc trưng: điểm của đoạn đứng đầu, `(cos đoạn + cos hint tốt nhất) / 2 + 0,05 · BM25`. AUC 0,981 so với 0,938 của cổng cũ. AUC là xác suất một câu có nguồn chọn ngẫu nhiên có điểm cao hơn một câu ngoài phạm vi chọn ngẫu nhiên; 1 là tách hoàn hảo.
- Ngưỡng 0,63 (`KnowledgeBase.ConfidentScore`), qua `Find` thật: 92/96 câu có nguồn qua cổng, 7/50 câu ngoài phạm vi lọt qua. Đoạn không có hint vẫn dùng cổng cosine cũ.
- Chia ngẫu nhiên 500 lần (chọn ngưỡng trên một nửa câu ngoài phạm vi, đo trên nửa còn lại), ở cùng mức nhận nhầm khoảng 16%: cổng mới giữ 95% câu có nguồn, cổng cũ giữ 83% (sd 12).

Giới hạn: ngưỡng chọn trên chính bộ 50 câu nên số trên hơi lạc quan, sai số khoảng ±8 điểm phần trăm. Câu còn lọt chủ yếu là câu hành vi/nhân sự bị định tuyến sang docs ("Điểm yếu lớn nhất của bạn là gì") và vài câu kỹ thuật gần miền (WebSockets so với SSE khớp mục webhook). Câu hành vi là việc của bộ định tuyến, không phải của cổng.

::: details Câu hỏi thường gặp
- How do I decide when a RAG system should abstain?
- Vì sao cosine không đủ làm ngưỡng "có nguồn"?
- What does AUC tell me about a confidence threshold?
- Chọn ngưỡng cổng trên chính bộ đo thì sai ở đâu?
:::

## 11. Các biến thể document expansion {#expansion-variants}

**Document expansion nối chỗ lệch từ vựng ở phía tài liệu lúc lập chỉ mục, còn viết lại câu hỏi làm việc đó lúc hỏi và trả giá bằng độ trễ.**

- **Câu hỏi giả định cho từng section** (cách MeetA thử đầu tiên): câu hỏi phỏng vấn sinh sẵn, nhúng một lần. Trên 96 câu, top 1 từ 58 lên 66, MRR nửa dev/test 0,740/0,790 so với 0,700/0,702. Hint triệu chứng ở [mục 9](#symptom-hints) là bước tiếp theo của hướng này.
- **Contextual Retrieval** (Anthropic): LLM viết 50 đến 100 token ngữ cảnh cho từng đoạn, gắn vào đầu đoạn trước khi nhúng và lập chỉ mục BM25. Anthropic báo tỷ lệ lỗi truy xuất top 20 giảm 35% (5,7% xuống 3,7%) với embedding có ngữ cảnh, giảm 49% (xuống 2,9%) khi thêm BM25 có ngữ cảnh. Số này đo trên bộ dữ liệu của Anthropic, không phải docs này.
- **HyDE và viết lại câu hỏi**: LLM viết một đoạn trả lời giả định cho câu hỏi, rồi tìm theo đoạn đó. Mỗi câu hỏi tốn thêm một lần gọi LLM, và chất lượng phụ thuộc kiến thức của model. Model nhỏ có thể đoán sai thuật ngữ rồi mang sai đó vào bước tìm.

Rủi ro chung của sinh thêm văn bản: câu sinh ra có thể bịa hoặc lạc đề và kéo đoạn sai lên. Doc2Query-- (Glasgow) lọc bớt câu sinh kém trước khi lập chỉ mục và báo hiệu quả tốt hơn tới 16% so với không lọc, trên bộ của họ. Với MeetA bộ lọc không giúp ([mục 8](#no-help)), nên mọi lần sinh hint phải đo lại trên bộ câu triệu chứng riêng.

Nhận định chưa có nguồn: chưa tìm thấy so sánh trực tiếp cho trường hợp "triệu chứng của người dùng so với tên tính năng trong docs" với model nhỏ.

::: details Câu hỏi thường gặp
- Document expansion khác query expansion ở đâu?
- What is Anthropic's Contextual Retrieval?
- HyDE có hợp với model nhỏ, rẻ không?
- Why can generated expansions hurt retrieval?
:::

## 12. Bài học quy trình {#process}

**Vì chênh lệch nhỏ thường là nhiễu, mỗi thay đổi retrieval đi qua cùng một vòng: đo, đổi một biến, so với sai số.**

```mermaid
flowchart LR
    A["Đo mốc"] --> B["Đổi một biến"]
    B --> C["Đo lại dev và test"]
    C --> D{"Chênh lớn hơn sai số?"}
    D -->|Có| E["Giữ, ghi số trước sau"]
    D -->|Không| F["Bỏ, vẫn ghi lại"]
```

- **Đo trước khi sửa**, trên bộ đủ lớn và không rò rỉ ([mục 6](#eval-set)). Chỉnh RRF trên 15 câu chỉ tạo ra cảm giác tiến bộ.
- **Kiểm chứng kỹ thuật bằng tài liệu chuẩn** (Anthropic, Doc2Query--) trước khi áp dụng, rồi vẫn đo lại trên docs của mình: bộ lọc Doc2Query-- là ví dụ kỹ thuật có nguồn mà không giúp ở đây.
- **Ghi cả điều chưa đo** ([mục 13](#not-measured)), để lần sau không nhầm ước tính thành kết quả. Quy tắc của MeetA thêm: sau 3 lần đổi không cải thiện thì dừng và xem lại kiến trúc.

::: details Câu hỏi thường gặp
- How do I know a retrieval change is a real improvement?
- Vì sao chỉ đổi một biến mỗi lần?
- Chênh 2 câu trên 96 câu có đáng giữ thay đổi không?
:::

## 13. Những điều chưa đo {#not-measured}

**Phần lớn con số trên trang đo bước retrieval; câu trả lời cuối mới được đo một lần, trên 146 câu, nên hướng cải thiện rõ hơn mức tăng.**

- **Câu trả lời của LLM, mới đo một lượt mỗi bên**: cùng 146 câu (96 có nguồn, 50 ngoài phạm vi), model trả lời gpt-oss-20b, judge gpt-oss-120b. Judge trung bình trên 96 câu có nguồn từ 4,33 lên 4,52 trên 5; số câu có điểm từ 4 trở lên từ 76 lên 83, số câu điểm từ 2 trở xuống từ 11 xuống 6; ghép từng câu thì 21 tốt hơn, 12 xấu hơn, 63 giữ nguyên. Màn hình báo đúng "không có trong notes" cho 44/50 câu ngoài phạm vi thay vì 33. Còn một điều đáng theo dõi: số câu bị judge coi là bịa không giảm (6 so với 7), và độ trễ token đầu tăng khoảng 55 ms (836 lên 891 ms), có thể do 5 đoạn thay vì 3 hoặc do nhiễu một lượt chạy. Một lượt mỗi bên với LLM không xác định nên chưa phải bằng chứng chắc về mức tăng.
- **Docs khác ngoài PayoutHub**: hint chỉ thử trên kho này; người viết bộ câu hỏi đã thấy tiêu đề nên kết quả có thể lạc quan.
- **Độ trễ truy vấn khi có hint**: ước tính vài ms, chưa đo. Chi phí sinh hint trên OpenRouter cũng chưa ghi lại.

::: details Câu hỏi thường gặp
- Does better retrieval recall always mean better answers?
- Hint triệu chứng làm truy vấn chậm hơn bao nhiêu?
- Kết quả này có áp dụng cho docs khác không?
:::

## Câu hỏi phỏng vấn {#interview}

### Vì sao không chạy cross-encoder trên cả kho? {#cost}

::: tip Trả lời nhanh
[Chi phí theo số cặp](/ai/retrieval#reranking). Dùng vector tính sẵn để lọc, rồi đọc kỹ danh sách ngắn.
:::

::: details Câu trả lời mẫu (English)
- Precompute document embeddings
- Retrieve a small candidate set
- Jointly score query and passage
:::

::: warning Bẫy & follow-up
Nếu giảm số ứng viên để tiết kiệm thời gian, đoạn ở hạng 7 còn cơ hội không?
:::

### Reranker có sửa được mọi lỗi tìm kiếm? {#limits}

::: tip Trả lời nhanh
[Không thể kéo vào đoạn nằm ngoài danh sách](/ai/retrieval#missing). Kiểm tra độ phủ trước khi chỉnh model xếp hạng.
:::

::: details Câu trả lời mẫu (English)
- Inspect candidate recall first
- Separate missing knowledge from ranking failures
:::

::: warning Bẫy & follow-up
Một anchor khác cũng có thể đủ ý. Hãy đọc đoạn trả về thay vì chỉ so URL.
:::

### Vì sao phải có nhánh ngoài notes? {#abstain}

::: tip Trả lời nhanh
[Đứng đầu chưa đủ căn cứ](/ai/retrieval#evidence). Câu trả lời AI cần nhãn riêng để người đọc đánh giá mức tin cậy.
:::

::: details Câu trả lời mẫu (English)
- Ranking is relative
- Verify support for the actual question
- Label unsupported suggestions explicitly
:::

::: warning Bẫy & follow-up
Giảm báo nhầm nguồn thường làm bỏ sót một số nguồn tốt. Đo cả hai bằng [bộ eval](/ai/evals) và [bộ câu ngoài phạm vi](/ai/retrieval#gate).
:::

### Người dùng chỉ mô tả triệu chứng, làm sao retrieval tìm đúng tính năng? {#symptom-gap}

::: tip Trả lời nhanh
[Nối chỗ lệch từ vựng ở phía tài liệu](/ai/retrieval#symptom-hints): sinh sẵn câu triệu chứng cho từng section lúc lập chỉ mục, rồi đo trên bộ câu hỏi triệu chứng.
:::

::: details Câu trả lời mẫu (English)
- Users describe symptoms, docs name features
- Expand documents at index time, no query latency
- Measure on symptom-style questions; the hint model mattered more than filtering
:::

::: warning Bẫy & follow-up
Hint sinh bởi model nhỏ có thể sai. Bạn đo nó thế nào, và query-time rewriting đổi lại điều gì?
:::

### Làm sao biết một thay đổi retrieval thật sự tốt hơn? {#measure-change}

::: tip Trả lời nhanh
[Bộ đo đủ lớn, không rò rỉ, tách dev/test](/ai/retrieval#eval-set). Chênh dưới sai số thì không đổi.
:::

::: details Câu trả lời mẫu (English)
- Build symptom-style questions with multiple relevant sections
- Split dev and test, know the margin of error
- Change one variable at a time
:::

::: warning Bẫy & follow-up
Bộ 101 câu viết từ docs đạt 77/78. Vì sao con số đó không đáng tin?
:::

## Tự kiểm tra {#self-check}

- Nếu keyset ở hạng 7, tăng số đoạn gửi thẳng vào LLM khác gì tăng số đoạn cho reranker?

::: details Đáp án
Gửi thẳng nhiều đoạn hơn không tốn thời gian chấm, nhưng LLM rẻ nhận thêm đoạn lạc đề, và notes lạc đề có thể làm câu trả lời tệ hơn. Tăng ứng viên cho reranker giữ đầu vào LLM ngắn, nhưng mỗi cặp thêm là thêm thời gian chấm; pilot đo trung vị 3711 ms cho 10 cặp.
:::

- Nếu cả 10 đoạn đều sai, vì sao top 1 vẫn tồn tại?

::: details Đáp án
Vì xếp hạng là tương đối: luôn có một đoạn điểm cao nhất, kể cả khi mọi đoạn đều sai. Cần một cổng tuyệt đối (ngưỡng điểm, đo bằng câu ngoài phạm vi) để quyết định có nguồn hay không.
:::

- Nếu top 3 tốt hơn nhưng người nói đã chuyển câu hỏi, hệ thống có hữu ích hơn không?

::: details Đáp án
Không. Với máy nhắc ý, gợi ý đến muộn là vô dụng, nên độ trễ là ưu tiên số 1. Đây là lý do reranker 3,7 giây bị loại dù nâng top 3 từ 7 lên 8/15.
:::

- Nếu đổi công thức gộp hạng làm số câu đúng đổi từ 73 sang 77 trên 96 câu, bạn có nên giữ thay đổi không?

::: details Đáp án
Không có bằng chứng để giữ. Sai số của 96 câu khoảng ±4, nên chênh 4 câu nằm trong vùng nhiễu. Cần thay đổi tốt hơn ở cả nửa dev và nửa test, và vượt sai số.
:::

- Bộ 101 câu đạt 77/78 ở top 3, bộ kiểu tình huống chỉ 3/15 khớp URL. Bộ nào phản ánh người dùng thật hơn, vì sao?

::: details Đáp án
Bộ kiểu tình huống. Bộ 101 câu viết từ chính tiêu đề và từ khóa của docs nên câu hỏi chứa sẵn từ của đáp án (rò rỉ). Người dùng thật nói triệu chứng, không biết tên khái niệm.
:::

- Thêm hint làm câu đúng vào top 3 nhiều hơn. Rủi ro nào có thể xuất hiện ở cổng nguồn, và đo bằng gì?

::: details Đáp án
Hint có thể làm câu ngoài phạm vi trông giống có nguồn hơn. Đo bằng bộ câu ngoài phạm vi (50 câu): đếm số câu lọt cổng ở cùng mức giữ câu có nguồn. Kết quả: ngưỡng 0,63 cho 7/50 câu lọt, so với 17/50 của cổng cosine cũ.
:::

## Nguồn {#sources}

- [Microsoft Learn — RAG](https://learn.microsoft.com/en-us/azure/search/retrieval-augmented-generation-overview)
- [Microsoft Learn — Reciprocal Rank Fusion](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking)
- [Sentence Transformers — Retrieve and Re-Rank](https://www.sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html)
- [BAAI — bge-reranker-v2-m3](https://huggingface.co/BAAI/bge-reranker-v2-m3)
- [Bản ONNX int8 cộng đồng dùng trong pilot](https://huggingface.co/arnauld-a/bge-reranker-v2-m3-onnx-quant-v2/tree/9c4b71a8fe0cd5e8b88df21767b81ff815949b1e)
- [Anthropic — Contextual Retrieval](https://www.anthropic.com/engineering/contextual-retrieval)
- [Doc2Query-- (Glasgow): lọc câu sinh kém trước khi lập chỉ mục](https://ar5iv.labs.arxiv.org/html/2301.03266)
- [When do Generative Query and Document Expansions Fail? (arXiv 2309.08541)](https://arxiv.org/abs/2309.08541) — mới thấy kết quả tìm kiếm, chưa đọc kỹ
- [Revisiting Feedback Models for HyDE (arXiv 2511.19349)](https://arxiv.org/abs/2511.19349)
- Số đo MeetA trong trang: `eval/retrieval/README.md` và `eval/pilot20/comparison.md` trong repo MeetA (bộ câu hỏi, công cụ đo, kết quả từng bước).
