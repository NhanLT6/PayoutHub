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

## Bản đồ chủ đề {#topic-map}

```mermaid
flowchart TD
    Q["Next bị lặp khi có bài mới"] --> K["Tìm từ khóa"]
    Q --> V["Tìm theo nghĩa"]
    K --> M["Gộp hai bảng xếp hạng"]
    V --> M
    M --> R["Đọc từng cặp câu hỏi và đoạn"]
    R --> D{"Có căn cứ trực tiếp?"}
    D -->|Có| N["📖 Notes · keyset, khóa cuối"]
    D -->|Chưa đủ| G["✨ Ngoài notes · gợi ý AI"]
```

Nhánh cuối là thiết kế đề xuất. Thử nghiệm E bên dưới chỉ đo đến bước xếp lại.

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
Không diễn giải điểm model như phần trăm chắc chắn.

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
Giảm báo nhầm nguồn thường làm bỏ sót một số nguồn tốt. Đo cả hai bằng [bộ eval](/ai/evals).
:::

## Tự kiểm tra {#self-check}

- Nếu keyset ở hạng 7, tăng số đoạn gửi thẳng vào LLM khác gì tăng số đoạn cho reranker?
- Nếu cả 10 đoạn đều sai, vì sao top 1 vẫn tồn tại?
- Nếu top 3 tốt hơn nhưng người nói đã chuyển câu hỏi, hệ thống có hữu ích hơn không?

## Nguồn {#sources}

- [Microsoft Learn — RAG](https://learn.microsoft.com/en-us/azure/search/retrieval-augmented-generation-overview)
- [Microsoft Learn — Reciprocal Rank Fusion](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking)
- [Sentence Transformers — Retrieve and Re-Rank](https://www.sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html)
- [BAAI — bge-reranker-v2-m3](https://huggingface.co/BAAI/bge-reranker-v2-m3)
- [Bản ONNX int8 cộng đồng dùng trong pilot](https://huggingface.co/arnauld-a/bge-reranker-v2-m3-onnx-quant-v2/tree/9c4b71a8fe0cd5e8b88df21767b81ff815949b1e)
