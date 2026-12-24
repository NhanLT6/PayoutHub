---
title: "Chọn dịch vụ Azure: Service Bus, Event Grid, Event Hubs và nơi chạy code"
---

# Chọn dịch vụ Azure: Service Bus, Event Grid, Event Hubs và nơi chạy code

Azure có ba dịch vụ đưa thông tin giữa các phần của hệ thống, và tên của chúng dễ làm người mới nghĩ là thay được cho nhau. Thực ra mỗi dịch vụ trả lời một câu hỏi khác: bên gửi có **chờ** bên nhận làm xong không, có **bao nhiêu** bên nhận, và lượng dữ liệu **lớn** đến đâu. Nơi chạy code cũng vậy: App Service, Container Apps, Functions và AKS khác nhau ở chỗ Nhân phải tự lo bao nhiêu phần. Trang này đặt từng phần của PayoutHub vào đúng dịch vụ, dựa trên hai hướng dẫn chọn của Azure Architecture Center.

Đọc trước nếu cần: [Messaging](/architecture/messaging) (queue, PeekLock, at-least-once), [Durable Functions](/azure/durable-functions), [App Service và Key Vault](/azure/app-service-key-vault).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="csAcc" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="headAcc" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: ba đường đi ra khỏi PayoutHub.Api {#topic-map}

**PayoutHub gửi lệnh trả tiền qua Service Bus, báo tin "đã duyệt" qua Event Grid và đổ click tracking vào Event Hubs.**

<div class="fig">
<svg viewBox="0 0 620 315" style="min-width:0;max-width:700px;margin:auto" role="group" aria-label="PayoutHub.Api gửi ba luồng: lệnh gửi payout vào Service Bus queue tới worker, có DLQ; sự kiện PayoutApproved vào Event Grid toả ra email, audit, báo cáo; click tracking vào Event Hubs tới analytics. Bẫy đỏ: cần thứ tự phải dùng session, Event Grid không giữ thứ tự, Event Hubs chỉ giữ thứ tự trong partition.">
<g font-size="13" text-anchor="middle">
<a :href="$withBase('/azure/choose-services#compute')" style="text-decoration:none">
<rect class="boxAcc" x="20" y="120" width="130" height="60" rx="8"/>
<text x="85" y="146" font-weight="700">PayoutHub.Api</text>
<text x="85" y="166" font-size="11" class="muted">App Service</text>
</a>
<path class="lnAcc" d="M85 120 V55 H228" fill="none" marker-end="url(#csAcc)"/>
<line class="lnAcc" x1="150" y1="155" x2="228" y2="155" marker-end="url(#csAcc)"/>
<path class="lnAcc" d="M85 180 V255 H228" fill="none" marker-end="url(#csAcc)"/>
<a :href="$withBase('/azure/choose-services#event-vs-message')" style="text-decoration:none">
<text x="160" y="47" font-size="11" class="muted">lệnh</text>
<text x="189" y="147" font-size="11" class="muted">sự kiện</text>
<text x="160" y="247" font-size="11" class="muted">dòng dữ liệu</text>
</a>
<a :href="$withBase('/azure/choose-services#service-bus')" style="text-decoration:none">
<rect class="box" x="230" y="30" width="150" height="50" rx="8"/>
<rect class="box" x="244" y="40" width="12" height="12"/><rect class="box" x="260" y="40" width="12" height="12"/><rect class="box" x="276" y="40" width="12" height="12"/>
<text x="330" y="51" font-size="12">Service Bus</text>
<text x="305" y="71" font-size="11" class="muted">queue, khoá từng message</text>
<line class="ln" x1="305" y1="80" x2="305" y2="90" marker-end="url(#csAcc)"/>
<rect class="boxBad" x="275" y="92" width="60" height="22" rx="5"/><text x="305" y="107" font-size="11">DLQ</text>
<text x="345" y="107" font-size="11" text-anchor="start" class="badT">cần thứ tự: session</text>
</a>
<line class="lnAcc" x1="380" y1="55" x2="468" y2="55" marker-end="url(#csAcc)"/>
<text x="424" y="47" font-size="10.5" class="muted">gửi payout 42</text>
<a :href="$withBase('/azure/choose-services#worker-host')" style="text-decoration:none">
<rect class="box" x="470" y="30" width="130" height="50" rx="8"/>
<text x="535" y="51" font-size="12">Payout worker</text>
<text x="535" y="69" font-size="10.5" class="muted">Functions / Container Apps</text>
</a>
<a :href="$withBase('/azure/choose-services#event-grid')" style="text-decoration:none">
<rect class="box" x="230" y="130" width="150" height="50" rx="8"/>
<text x="305" y="151" font-size="12">Event Grid</text>
<text x="305" y="170" font-size="11" class="mono muted">PayoutApproved</text>
<text x="305" y="198" font-size="11" class="badT">không giữ thứ tự</text>
</a>
<line class="lnAcc" x1="380" y1="150" x2="468" y2="131" marker-end="url(#csAcc)"/>
<line class="lnAcc" x1="380" y1="155" x2="468" y2="155" marker-end="url(#csAcc)"/>
<line class="lnAcc" x1="380" y1="160" x2="468" y2="179" marker-end="url(#csAcc)"/>
<rect class="box" x="470" y="120" width="100" height="22" rx="5"/><text x="520" y="135" font-size="11">Email</text>
<rect class="box" x="470" y="144" width="100" height="22" rx="5"/><text x="520" y="159" font-size="11">Audit</text>
<rect class="box" x="470" y="168" width="100" height="22" rx="5"/><text x="520" y="183" font-size="11">Báo cáo</text>
<a :href="$withBase('/azure/choose-services#event-hubs')" style="text-decoration:none">
<rect class="box" x="230" y="230" width="150" height="50" rx="8"/>
<line class="lnMuted" x1="244" y1="262" x2="366" y2="262"/><line class="lnMuted" x1="244" y1="270" x2="366" y2="270"/>
<text x="305" y="251" font-size="12">Event Hubs</text>
<text x="305" y="298" font-size="11" class="badT">thứ tự theo partition</text>
</a>
<line class="lnAcc" x1="380" y1="255" x2="468" y2="255" marker-end="url(#csAcc)"/>
<text x="424" y="247" font-size="10.5" class="muted">click tracking</text>
<rect class="box" x="470" y="230" width="130" height="50" rx="8"/>
<text x="535" y="251" font-size="12">Analytics</text>
<text x="535" y="269" font-size="10.5" class="muted">đọc lại từ đầu được</text>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- Service Bus vs Event Grid vs Event Hubs, which one should I use?
- Ba dịch vụ messaging của Azure khác nhau ở đâu?
- Where does each part of PayoutHub run on Azure?
- PayoutHub nên dùng dịch vụ Azure nào cho từng luồng?
:::

## 1. Vì sao chọn nhầm dịch vụ làm lệnh trả tiền chạy lệch hoặc mất {#problem}

**Ba dịch vụ đều "chuyển message", nhưng mỗi cái hứa một thứ khác nhau về thứ tự, chống trùng và chỗ chứa message hỏng, nên dùng nhầm thì lời hứa mình cần không có.**

Hai triệu chứng hay được kể trong họp:

- "Lệnh huỷ payout tới worker trước lệnh tạo payout." Nhóm đó đẩy lệnh qua Event Grid, mà Event Grid không hứa giữ thứ tự.
- "Mỗi lần thêm một bên muốn biết payout đã duyệt (gửi email, ghi audit), lại phải sửa code bên gửi để gửi thêm một queue." Ở đây cần fan-out (một tin toả tới nhiều bên), không cần thêm queue.

Cả hai lỗi đều đến từ chỗ chọn dịch vụ theo tên thay vì theo câu hỏi ở mục sau.

::: details Câu hỏi thường gặp
- Why do my messages arrive out of order?
- Vì sao lệnh huỷ tới trước lệnh tạo?
- Thêm subscriber mới mà không sửa bên gửi thế nào?
- What goes wrong when you pick the wrong messaging service?
:::

## 2. Message hay event: bên gửi có chờ kết quả không {#event-vs-message}

**Event là tin báo một việc đã xảy ra và bên gửi không kỳ vọng gì về cách xử lý; message là dữ liệu kèm một hợp đồng rằng bên nhận phải làm việc đó.**

Đây là cách Microsoft chia trong hướng dẫn so sánh. Áp vào PayoutHub:

- "Gửi payout 42 sang FakeBank" là **message** (một lệnh). Nếu không ai làm thì affiliate không nhận được tiền, nên lệnh phải được giữ cho tới khi xử lý xong.
- "Payout 42 đã được duyệt" là **event rời rạc**. API không quan tâm có ai nghe, nghe xong làm gì.
- "Click thứ 1.000.000 hôm nay" là một phần của **chuỗi event**. Giá trị nằm ở cả chuỗi để phân tích, không ở từng click.

Ba loại đó ứng với ba dịch vụ: Service Bus, Event Grid, Event Hubs.

::: details Câu hỏi thường gặp
- What is the difference between an event and a message?
- Event khác message thế nào?
- Is "PayoutApproved" a command or an event?
- Lệnh và sự kiện cần dịch vụ khác nhau vì sao?
:::

## 3. Service Bus: lệnh phải làm xong, có thứ tự và chỗ chứa message hỏng {#service-bus}

**Service Bus giữ message tới khi consumer xác nhận xong, nên nó hợp với lệnh có hậu quả tiền bạc: có dead-letter queue, chống trùng, transaction, và giữ thứ tự khi dùng session.**

Consumer nhận message theo kiểu khoá tạm (PeekLock), xử lý xong mới gọi Complete; cơ chế đó và hệ quả at-least-once đã ở [Messaging: PeekLock](/architecture/messaging#peek-lock). Phần khác biệt so với hai dịch vụ kia:

- **Session**: message cùng `SessionId` (vd cùng mã payout) được giao theo thứ tự FIFO cho một consumer tại một thời điểm. Lệnh tạo và huỷ payout 42 đi cùng session thì không lệch.
- **Dead-letter queue**: message lỗi quá số lần cho phép bị chuyển sang hàng riêng thay vì chặn hàng chính ([poison message](/architecture/messaging#dead-letter)).
- **Duplicate detection**: Service Bus bỏ message trùng `MessageId` trong một khoảng thời gian cấu hình. Consumer vẫn phải [idempotent](/architecture/messaging#idempotent-consumer), vì trùng có thể sinh ở phía nhận.
- Topic và subscription cho nhiều bên cùng nhận một bản, nhưng mỗi bên vẫn kéo (pull) message về.

::: details Câu hỏi thường gặp
- When should you use Azure Service Bus?
- Service Bus session giữ thứ tự thế nào?
- Có duplicate detection rồi thì consumer còn cần idempotent không?
- What is a dead-letter queue in Service Bus?
:::

## 4. Event Grid: báo tin và đẩy tới nhiều bên nghe {#event-grid}

**Event Grid đẩy (push) từng event tới endpoint của mỗi subscription khớp bộ lọc, nên thêm bên nghe chỉ là thêm subscription, bên gửi không đổi gì.**

PayoutHub phát `PayoutApproved` một lần; email, audit và báo cáo mỗi bên đăng ký một subscription. Vì Event Grid gửi tới endpoint chứ không chờ bên nhận kéo về, hệ quả là:

- Giao **ít nhất một lần** cho mỗi subscription, có thể trùng, và **không giữ thứ tự**. Lệnh nào cần thứ tự thì không đi đường này.
- Endpoint lỗi thì Event Grid thử lại theo lịch giãn dần (10 giây, 30 giây, 1 phút... tới 24 giờ), mặc định tối đa 30 lần hoặc 1440 phút, tới giới hạn nào trước.
- Dead-letter **tắt mặc định** và phải cấu hình một blob container. Không bật thì event hết lượt thử bị bỏ.

Event Grid còn nhận event có sẵn từ dịch vụ Azure khác (vd blob mới được tải lên) mà không cần viết bên phát.

::: details Câu hỏi thường gặp
- When should you use Event Grid instead of Service Bus?
- Event Grid fan-out hoạt động thế nào?
- Does Event Grid guarantee ordering?
- Event Grid retry bao lâu, mất event khi nào?
- Dead-letter của Event Grid có bật sẵn không?
:::

## 5. Event Hubs: dòng dữ liệu lớn, đọc lại được {#event-hubs}

**Event Hubs ghi event vào các partition theo thứ tự đến và giữ chúng một thời gian, nên nhiều bên đọc cùng dòng dữ liệu theo tốc độ riêng và đọc lại được từ một vị trí cũ.**

Click trên [link tracking](/web/tracking-pixel#click) là một dòng event lớn: từng click không quan trọng, cả dòng mới quan trọng. Event Hubs hợp ở đây vì:

- Mỗi consumer group giữ vị trí đọc riêng, nên analytics và chống gian lận đọc cùng dòng mà không lấy mất của nhau.
- Thứ tự chỉ được giữ **trong một partition**. Muốn các click của cùng một affiliate theo thứ tự thì đặt partition key là mã affiliate.
- Không có dead-letter và không xoá từng event sau khi đọc. Muốn giữ lâu thì bật Capture để ghi ra storage.

Vì không có khoá từng message hay dead-letter, Event Hubs không hợp cho lệnh trả tiền.

::: details Câu hỏi thường gặp
- When should you use Event Hubs?
- Event Hubs khác Service Bus ở đâu?
- How does Event Hubs keep order?
- Đọc lại event cũ trên Event Hubs được không?
:::

## 6. Chọn nơi chạy code: App Service, Container Apps, Functions hay AKS {#compute}

**Bốn dịch vụ xếp theo mức Nhân tự quản lý: Functions lo gần hết, App Service và Container Apps lo phần lớn, AKS giao cả cụm Kubernetes cho Nhân.**

Hướng dẫn chọn compute của Azure gợi ý theo loại việc:

- **App Service**: web app và REST API được quản lý sẵn. PayoutHub.Api chạy ở đây vì nó là API Controllers bình thường, không cần container ([App Service và Key Vault](/azure/app-service-key-vault)).
- **Functions**: code chạy khi có trigger (HTTP, timer, Service Bus...). Hợp cho việc nhỏ do event kích hoạt; quy trình dài nhiều bước thì dùng [Durable Functions](/azure/durable-functions).
- **Container Apps**: chạy *container* (gói app cùng mọi thứ nó cần thành một image chạy ở đâu cũng giống nhau) trên Kubernetes do Azure quản lý, Nhân không chạm Kubernetes API.
- **AKS**: Kubernetes đầy đủ. Chỉ cần khi phải dùng trực tiếp Kubernetes API và có người vận hành cụm.

::: details Câu hỏi thường gặp
- App Service vs Container Apps vs Functions vs AKS?
- Chạy API .NET trên Azure nên chọn dịch vụ nào?
- When do you actually need AKS?
- Container Apps khác AKS ở đâu?
:::

### Worker đọc Service Bus: Functions hay Container Apps? {#worker-host}

**Cả hai đều tự tăng instance theo số message trong queue, nên chọn theo việc worker có cần chạy lâu và đóng gói thành container hay không.**

- Functions có Service Bus trigger: viết một method, host lo nhận message và Complete. Mỗi lần chạy có giới hạn thời gian theo plan ([timeout của Functions](/azure/durable-functions#timeouts)).
- Container Apps scale bằng KEDA (bộ tự scale theo nguồn event): rule `azure-servicebus` tăng replica khi số message vượt ngưỡng. Mặc định min 0, max 10 replica, và không tính tiền khi đang ở 0.
- Theo cấu trúc solution, worker gửi payout của PayoutHub là background worker nằm trong `PayoutHub.Api`. Giữ nó ở đó tới khi cần scale worker riêng với API là đủ (nhận định).

::: details Câu hỏi thường gặp
- Should a Service Bus worker run on Functions or Container Apps?
- Container Apps scale theo queue thế nào?
- Scale to zero nghĩa là gì?
- Background worker trong API có cần tách ra không?
:::

## 7. Trade-off: dùng chung nhiều dịch vụ và khi nào chưa cần cái nào {#trade-offs}

**Mỗi dịch vụ giải một loại luồng, nên hệ thống thật thường dùng vài dịch vụ cùng lúc, nhưng mỗi dịch vụ thêm vào là thêm một thứ phải giám sát và trả tiền.**

- Microsoft đưa ví dụ một shop dùng Service Bus cho đơn hàng, Event Hubs cho telemetry, Event Grid cho event "đã giao hàng". PayoutHub ở bản đồ trên đi đúng hình đó.
- Một instance, một DB thì bảng job trong SQL Server cộng [outbox](/architecture/messaging#outbox) đã đủ cho lệnh nền; broker đáng thêm khi có nhiều consumer hoặc cần scale worker riêng (nhận định).
- Container Apps và AKS đòi biết container. Nhân chưa dùng Docker, nên trên lộ trình này App Service và Functions là bước đầu; container học ở chặng đóng gói FakeBank và PayoutHub.

::: details Câu hỏi thường gặp
- Can you use Service Bus, Event Grid and Event Hubs together?
- Khi nào chưa cần message broker?
- Một bảng job trong DB có thay được queue không?
- What does each extra Azure service cost you?
:::

## Câu hỏi phỏng vấn về chọn dịch vụ Azure {#interview}

**Các câu dưới hỏi cách chọn dịch vụ messaging và compute theo đặc điểm của luồng.**

### Service Bus, Event Grid và Event Hubs khác nhau thế nào? {#messaging-choice}

::: tip Trả lời nhanh
Hỏi [message hay event](#event-vs-message). Lệnh phải làm xong thì [Service Bus](#service-bus); tin báo cho nhiều bên thì [Event Grid](#event-grid); dòng dữ liệu lớn để phân tích thì [Event Hubs](#event-hubs).
:::

::: details Câu trả lời mẫu (English)
- Service Bus: commands with a contract; DLQ, sessions, duplicate detection.
- Event Grid: push-based fan-out of discrete events; no ordering.
- Event Hubs: high-volume streams, partitions, replay.
- In PayoutHub: payout commands, PayoutApproved, click telemetry.
:::

::: warning Bẫy & follow-up
"Cần thứ tự thì sao?" Service Bus session, hoặc Event Hubs với partition key. Event Grid không giữ thứ tự.
:::

::: details Câu hỏi thường gặp
- Compare Azure messaging services.
- Ba dịch vụ messaging Azure chọn thế nào?
- Which service keeps message order?
:::

### Bạn chạy một .NET API và một worker trên Azure ở đâu? {#compute-choice}

::: tip Trả lời nhanh
API ở App Service. Worker đọc queue ở [Functions hoặc Container Apps](#worker-host) để scale theo số message. AKS chỉ khi cần Kubernetes API ([Chọn compute](#compute)).
:::

::: details Câu trả lời mẫu (English)
- App Service for a managed web API.
- Functions or Container Apps for queue-driven workers that scale on backlog.
- AKS only when I need the Kubernetes API and have ops capacity.
:::

::: warning Bẫy & follow-up
Functions có giới hạn thời gian mỗi lần chạy; việc dài nhiều bước thì Durable Functions hoặc tách thành nhiều message.
:::

::: details Câu hỏi thường gặp
- Where would you host an API and a background worker on Azure?
- Worker nên chạy ở Functions hay Container Apps?
- When is AKS worth it?
:::

## Tự kiểm tra: chọn dịch vụ Azure {#self-check}

**Mỗi câu dưới có đáp án suy ra từ các mục trên trang.**

Nhóm báo cáo muốn nhận mọi lần payout được duyệt. Cần sửa gì ở PayoutHub.Api nếu đang phát `PayoutApproved` qua Event Grid?

::: details Đáp án
Không sửa gì ở API. Nhóm báo cáo tạo subscription mới trên topic, Event Grid đẩy thêm một bản tới endpoint của họ. Xem [Event Grid](#event-grid).
:::

Lệnh gửi tiền đi qua Event Grid, endpoint worker sập 2 ngày, dead-letter chưa bật. Chuyện gì xảy ra với lệnh?

::: details Đáp án
Event Grid thử lại tới tối đa 24 giờ hoặc 30 lần rồi bỏ event, nên lệnh mất. Lệnh tiền nên đi Service Bus, message nằm trong queue tới khi worker sống lại. Xem [Service Bus](#service-bus).
:::

Analytics muốn tính lại số click tuần trước sau khi sửa bug công thức. Dịch vụ nào cho làm việc đó?

::: details Đáp án
Event Hubs, vì event được giữ trong partition một thời gian và consumer đọc lại được từ vị trí cũ; muốn giữ lâu hơn thì bật Capture. Xem [Event Hubs](#event-hubs).
:::

## Nguồn {#sources}

- [Azure · Compare Azure messaging services](https://learn.microsoft.com/azure/service-bus-messaging/compare-messaging-services): định nghĩa event và message, bảng so sánh thứ tự, transaction, chống trùng, dead-letter, replay; ví dụ dùng chung ba dịch vụ.
- [Azure · Event Grid message delivery and retry](https://learn.microsoft.com/azure/event-grid/delivery-and-retry): push, lịch retry, 30 lần và 1440 phút, dead-letter tắt mặc định, không giữ thứ tự.
- [Azure Architecture Center · Choose an Azure compute service](https://learn.microsoft.com/azure/architecture/guide/technology-choices/compute-decision-tree): mức quản lý IaaS/PaaS/FaaS, mỗi dịch vụ hợp với việc gì, AKS khi cần Kubernetes API.
- [Azure Container Apps · Set scaling rules](https://learn.microsoft.com/azure/container-apps/scale-app): KEDA, rule Service Bus, mặc định min 0 max 10 replica.
