---
title: "Observability: từ cảnh báo tới request gây lỗi"
---

# Observability: từ cảnh báo tới request gây lỗi

Màn hình trạng thái payout chậm vào cuối ngày dù endpoint kiểm tra tiến trình vẫn báo sống. Nhân cần biết bao nhiêu người bị ảnh hưởng, đoạn nào chậm và khi nào nên đánh thức người trực. Đó là việc của observability, tức khả năng suy ra tình trạng bên trong từ tín hiệu hệ thống phát ra. Xem [Health Checks](/aspnet-core/health-checks) cho endpoint kiểm sức khỏe.

## Bản đồ chủ đề về observability {#topic-map}

**Metric phát hiện vùng bất thường, trace định vị đoạn chờ và log giữ chi tiết của lần lỗi.**

<div class="fig">
<svg style="min-width:0;max-width:680px;margin:auto" viewBox="0 0 440 220" role="group" aria-label="Metric phát hiện vùng bất thường, trace định vị đoạn chờ và log giữ chi tiết của lần lỗi.">
<g text-anchor="middle" font-size="15">
<a style="text-decoration:none" :href="$withBase('/architecture/observability#signals')">
<path class="ln" d="M24 92h392m-392 0V24"/>
<path class="lnAcc" d="M24 80l82 2 32-6 44 4 38-40 20-12 31 38 25 6 72-4 48 8"/>
<text x="88" y="46">Metric</text><text x="300" y="34" class="badT">Lượt chậm tăng</text>
<text x="62" y="125">API</text><path class="lnAcc" d="M95 120h290"/>
<text x="62" y="151">DB</text><path class="ln" d="M117 146h34"/>
<text x="62" y="176">Bank</text><path class="lnAcc" d="M158 172h209"/><text x="263" y="164">Span dài</text>
<text x="220" y="204">Log liên quan · cùng trace ID</text>
</a>
<a style="text-decoration:none" :href="$withBase('/architecture/observability#alerting')">
<path class="ln" d="M24 58h392" stroke-dasharray="4 4"/>
<text x="363" y="53" class="badT">Ngưỡng</text>
</a>
<a style="text-decoration:none" :href="$withBase('/architecture/observability#slo')">
<text x="345" y="111">Tỷ lệ lượt đạt SLO</text>
</a>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- How do metrics, traces and logs work together?
- Lỗi production bắt đầu xem từ đâu?
- Health check xanh có chứng minh người dùng ổn không?
:::

## 1. Vì sao health check xanh mà người dùng vẫn thấy chậm? {#problem}

**Health check chỉ kiểm những điều đã cấu hình, nên có thể xanh khi một luồng phục vụ người dùng đã chậm.**

Giả sử endpoint liveness của PayoutHub chỉ kiểm tiến trình đang chạy. Nhân mở chi tiết payout và phải chờ FakeBank, còn liveness vẫn xanh. Đo trực tiếp tỷ lệ request xem trạng thái thành công trong thời hạn mong muốn. Nếu cần loại instance mất khả năng phục vụ khỏi load balancer, cấu hình [readiness](/aspnet-core/health-checks) theo điều kiện nhận tải.

::: details Câu hỏi thường gặp
- Why can health checks pass during an incident?
- Liveness xanh thì API có chắc nhanh không?
- Độ tin cậy đo từ request nào?
:::

## 2. Dùng metric tìm phạm vi, trace tìm đoạn chờ, log tìm dữ kiện {#signals}

**Metric tổng hợp nhiều lượt, trace nối các công đoạn của một lượt, và log giữ thông tin về từng sự kiện.**

Metric cho Nhân thấy request nào chậm, ước lượng mức ảnh hưởng theo route và khoảng thời gian. Mở một trace trong khoảng đó. *Span* là đoạn đo có thời gian bắt đầu và kết thúc, ví dụ lời gọi FakeBank. Từ trace ID tìm log của cùng lượt để đọc mã lỗi hoặc số lần retry. Để nối sự kiện qua dịch vụ, bật instrumentation phù hợp và truyền trace context qua biên gọi.

```text
Request  · [─────────────────────────────]
DB       ·   [─]
FakeBank ·      [─────────────────────]
```

::: details Câu hỏi thường gặp
- When should I use metrics, logs or traces?
- Trace ID dùng để nối log thế nào?
- Span dài ở FakeBank nói lên điều gì?
:::

## 3. Tính SLI, SLO và error budget từ lượt người dùng {#slo}

**Error budget là phần lượt được phép không đạt mục tiêu SLO trong cửa sổ đo đã chọn.**

*SLI* (Service Level Indicator) là chỉ số đo được. Ví dụ tỷ lệ request xem trạng thái trả thành công trong mức trễ đã chốt. *SLO* (Service Level Objective) là mục tiêu của chỉ số đó. Giả định mục tiêu `99,9%` trong 30 ngày với `100.000` lượt đủ điều kiện.

```text
Ngân sách lỗi = (1 − 0,999) × 100.000 = 100 lượt
Đã có 40 lượt không đạt → còn 100 − 40 = 60 lượt
```

Chốt lượt nào nằm trong mẫu số. Timeout ở luồng đã chọn phải tính như lượt chưa đạt, kể cả khi tiến trình vẫn còn sống.

::: details Câu hỏi thường gặp
- How do you calculate an error budget?
- SLI và SLO khác nhau thế nào?
- HTTP 200 chậm có tính là lượt lỗi không?
:::

## 4. Dashboard để điều tra và alert khi ngân sách bị đốt nhanh {#alerting}

**Burn rate cho biết mức lỗi hiện tại đang tiêu error budget nhanh đến đâu so với nhịp được phép.**

Giả định SLO `99,9%` cho phép `0,1%` lượt không đạt. Khi cửa sổ quan sát có `1%` lượt không đạt, *burn rate* là `1% / 0,1% = 10`. Cảnh báo có thể kiểm cả cửa sổ dài và ngắn để vừa bắt tác động đủ lớn vừa xác nhận lỗi còn diễn ra. Dashboard để mở bước điều tra tiếp, ví dụ đối chiếu phiên bản deploy, route chậm và dependency.

::: details Câu hỏi thường gặp
- What is an SLO burn rate alert?
- Khi nào dashboard đủ, khi nào phải page?
- Vì sao xem nhiều cửa sổ thời gian?
:::

## 5. Trade-off khi thêm telemetry, profiling và load test {#trade-offs}

**Load test tạo tải có kiểm soát để tái hiện điểm gãy, còn profiling chỉ ra code tiêu CPU hoặc cấp phát bộ nhớ.**

Nếu span DB dài lúc tải tăng, ưu tiên tái hiện truy vấn và mức đồng thời bằng load test. Nếu CPU .NET tăng theo tải nhưng span app rộng, dùng profiler như `dotnet-trace` để tìm stack tiêu thời gian. Giữ label metric theo nhóm ổn định như route và status. ID payout dùng trong log hoặc trace theo quyền truy cập phù hợp, vì đưa mỗi ID vào metric tạo quá nhiều chuỗi thời gian.

::: details Câu hỏi thường gặp
- When should I profile instead of adding more logs?
- Load test và profiling trả lời hai câu hỏi gì?
- Vì sao không dùng payout ID làm metric label?
:::

## Câu hỏi phỏng vấn về observability {#interview}

**Đi từ tác động người dùng đến bằng chứng của đường xử lý và quyết định mức cảnh báo.**

### Khi API chậm, metric, trace và log dùng ở bước nào? {#signals-q}

**Metric chỉ ra phạm vi, trace cho thấy công đoạn chậm và log ghi dữ kiện của lượt lỗi.**

::: tip Trả lời nhanh
Khoanh route và thời điểm, lấy trace mẫu rồi tìm log cùng trace ID. [Xem cơ chế](/architecture/observability#signals).
:::

::: details Câu trả lời mẫu (English)
- Quantify impact with metrics
- Locate the slow span
- Check the correlated logs
:::

::: warning Bẫy & follow-up
Trace phụ thuộc instrumentation và sampling. Không thấy span chưa đủ để kết luận dependency không được gọi.
:::

::: details Câu hỏi thường gặp
- API is slow: when do I use metrics, traces and logs?
- API chậm thì xem metric, trace hay log trước?
- Three pillars of observability in troubleshooting
- p95 tăng mà không biết chậm ở công đoạn nào
:::

### Error budget giúp quyết định khi nào cần làm reliability thế nào? {#budget-q}

**Error budget biến mức lỗi chấp nhận được thành ngưỡng để ưu tiên việc cải thiện độ tin cậy.**

::: tip Trả lời nhanh
Tính số lượt được phép không đạt từ SLO và theo dõi tốc độ tiêu ngân sách. [Xem cơ chế](/architecture/observability#slo).
:::

::: details Câu trả lời mẫu (English)
- Define good events
- Track allowed bad events
- Agree on a response policy
:::

::: warning Bẫy & follow-up
Chọn SLI theo trải nghiệm người dùng trước khi dùng tỷ lệ để quy trách nhiệm.
:::

::: details Câu hỏi thường gặp
- How does an error budget decide when to work on reliability?
- Error budget là gì, dùng để quyết định gì?
- SLO and error budget policy
- Team cứ ship feature trong khi lỗi người dùng tăng dần
:::

### Vì sao alert theo burn rate thay vì mọi lúc CPU cao? {#alert-q}

**Burn rate phản ánh tốc độ vi phạm cam kết với người dùng, còn CPU giúp tìm nguyên nhân.**

::: tip Trả lời nhanh
Cho ví dụ CPU cao trong job nền mà API vẫn đúng thời hạn, rồi xét mức lỗi thực của API. [Xem cơ chế](/architecture/observability#alerting).
:::

::: details Câu trả lời mẫu (English)
- Page on actionable user impact
- Use resource metrics for diagnosis
:::

::: warning Bẫy & follow-up
CPU cao vẫn đáng cảnh báo khi chính nó báo trước giới hạn nghiêm trọng có hành động rõ ràng.
:::

::: details Câu hỏi thường gặp
- Why alert on burn rate instead of high CPU?
- Sao không cảnh báo mỗi khi CPU cao?
- Burn rate alerting vs resource alerts
- Bị page lúc nửa đêm vì CPU cao mà API vẫn bình thường
:::

## Tự kiểm tra về observability {#self-check}

**Nhân có thể kiểm báo động bằng một SLI cụ thể và đường trace của lượt đang vi phạm.**

Hầu hết response đều HTTP 200 nhưng vượt thời hạn SLO. Ngân sách có giảm không?

::: details Đáp án
Có nếu định nghĩa lượt đạt gồm cả thành công lẫn đúng hạn.
:::

Trace có một span gọi FakeBank dài. Có nên mở profiler CPU .NET trước?

::: details Đáp án
Kiểm timeout, retry và tín hiệu phía FakeBank trước. Profiler hữu ích khi có bằng chứng thời gian bị tiêu trong tiến trình .NET.
:::

## Nguồn {#sources}

**Các nguồn dưới đây giải thích cơ chế được áp dụng trong ví dụ.**

- [OpenTelemetry · Observability primer](https://opentelemetry.io/docs/concepts/observability-primer/)
- [Google SRE Workbook · Implementing SLOs](https://sre.google/workbook/implementing-slos/)
- [Google SRE Workbook · Alerting on SLOs](https://sre.google/workbook/alerting-on-slos/)
- [Microsoft Learn · Profiling tools in .NET](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/profilers)
- [Microsoft Learn · What is Azure Load Testing?](https://learn.microsoft.com/en-us/azure/load-testing/overview-what-is-azure-load-testing)
