---
title: "Kubernetes cơ bản: pod, deployment, service và rolling update"
---

# Kubernetes cơ bản: pod, deployment, service và rolling update

<T>kubernetes</T> (viết tắt K8s) là phần mềm chạy và trông coi container trên một nhóm máy (gọi là **cluster**). Bạn không ra lệnh "chạy container này"; bạn khai báo trạng thái mong muốn, ví dụ "luôn có 2 bản PayoutHub.Api chạy image `payouthub-api:dev`", và Kubernetes liên tục so trạng thái thật với khai báo rồi tự sửa: container chết thì bật lại, deploy bản mới thì thay dần từng bản. Trang này ở mức cơ bản, đủ cho [M8](/progress/plan#m8): pod và deployment, service và ingress, ConfigMap và Secret, rolling update, và cách chạy cluster ngay trên máy bằng kind hoặc Docker Desktop.

Đọc trước: [Docker](/devops/docker) (image và container). Probe đã có ở [Kubernetes trong 1 phút](/aspnet-core/health-checks#kubernetes-trong-1-phut), trang này không nhắc lại.

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="k8Ink" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: một request đi vào cluster tới pod {#topic-map}

**Request vào cluster qua Ingress, tới Service, rồi Service chia cho các pod đang ready mà Deployment giữ đủ số lượng.** Pod nhận config từ ConfigMap và Secret. Bốn bẫy đỏ: pod restart liên tục (CrashLoopBackOff), Secret chỉ được mã hoá base64 chứ không được mã hoá thật, Ingress không chạy nếu chưa cài ingress controller, và request lỗi vài giây khi đổi bản.

<div class="fig">
<svg viewBox="0 0 720 320" style="min-width:0;max-width:720px;margin:auto" role="group" aria-label="Client gọi Ingress, Ingress tới Service, Service chia cho ba pod do Deployment giữ: hai pod v1, một pod v2 chưa ready. ConfigMap và Secret cấp config cho pod.">
<g font-size="13" text-anchor="middle">
<text x="360" y="22" font-size="12" class="muted">client</text>
<line class="ln" x1="360" y1="28" x2="360" y2="78" marker-end="url(#k8Ink)"/>
<a :href="$withBase('/devops/kubernetes#local')" style="text-decoration:none">
<rect class="box dash" x="15" y="50" width="690" height="258" rx="10"/>
<text x="30" y="70" font-size="12" text-anchor="start" class="muted">Cluster (kind hoặc Docker Desktop)</text>
</a>
<a :href="$withBase('/devops/kubernetes#service-ingress')" style="text-decoration:none">
<rect class="box" x="290" y="80" width="140" height="36" rx="8"/><text x="360" y="103">Ingress</text>
<text x="440" y="103" font-size="11.5" text-anchor="start" class="badT">cần ingress controller</text>
<line class="ln" x1="360" y1="116" x2="360" y2="140" marker-end="url(#k8Ink)"/>
<rect class="boxAcc" x="290" y="142" width="140" height="36" rx="8"/><text x="360" y="165">Service</text>
</a>
<line class="ln" x1="345" y1="178" x2="240" y2="220" marker-end="url(#k8Ink)"/>
<line class="ln" x1="360" y1="178" x2="360" y2="220" marker-end="url(#k8Ink)"/>
<line class="lnMuted dash" x1="375" y1="178" x2="480" y2="220"/>
<a :href="$withBase('/devops/kubernetes#crashloop')" style="text-decoration:none">
<rect class="boxBad" x="175" y="222" width="110" height="44" rx="6"/><text x="230" y="240" font-size="12">pod v1</text>
<text x="230" y="257" font-size="10.5" class="badT">CrashLoopBackOff</text>
</a>
<a :href="$withBase('/devops/kubernetes#deployment')" style="text-decoration:none">
<rect class="boxOk" x="305" y="222" width="110" height="44" rx="6"/><text x="360" y="240" font-size="12">pod v1</text>
<text x="360" y="257" font-size="10.5" class="okT">ready</text>
</a>
<a :href="$withBase('/devops/kubernetes#rolling-update')" style="text-decoration:none">
<rect class="boxAcc dash" x="435" y="222" width="110" height="44" rx="6"/><text x="490" y="240" font-size="12">pod v2</text>
<text x="490" y="257" font-size="10.5" class="muted">probe: chưa ready</text>
<text x="555" y="250" font-size="11.5" text-anchor="start" class="badT">request lỗi khi đổi bản</text>
</a>
<a :href="$withBase('/devops/kubernetes#deployment')" style="text-decoration:none">
<path class="ln" d="M175 274 v8 h370 v-8"/>
<text x="360" y="300" font-size="12">Deployment: luôn giữ đủ số pod</text>
</a>
<a :href="$withBase('/devops/kubernetes#config')" style="text-decoration:none">
<rect class="box" x="30" y="150" width="105" height="34" rx="6"/><text x="82" y="172" font-size="12">ConfigMap</text>
<rect class="box" x="30" y="196" width="105" height="34" rx="6"/><text x="82" y="218" font-size="12">Secret</text>
<line class="lnMuted dash" x1="135" y1="167" x2="175" y2="236"/>
<line class="lnMuted dash" x1="135" y1="213" x2="175" y2="244"/>
<text x="82" y="248" font-size="11" class="badT">chỉ là base64</text>
</a>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- What are the basic building blocks of Kubernetes?
- Kubernetes gồm những khái niệm cơ bản nào?
- How does a request reach a pod in Kubernetes?
- Pod, Deployment, Service, Ingress liên quan nhau thế nào?
:::

## 1. Vấn đề: Compose chạy trên một máy và không tự chữa {#problem}

**Docker Compose chạy container theo lệnh trên một máy, nên khi container chết hay cần đổi bản thì phải có người hoặc script can thiệp.** Với [compose của PayoutHub](/devops/docker#compose): Api crash lúc 2 giờ sáng thì nằm im tới khi có người bật lại; muốn chạy 2 bản Api để chịu tải thì phải tự lo chia request; deploy bản mới bằng `down` rồi `up` thì có một khoảng app không trả lời.

Kubernetes đảo cách làm: bạn khai báo kết quả mong muốn trong file YAML, gửi lên cluster bằng `kubectl apply -f`, và các controller trong cluster làm phần còn lại. Đây là lý do mọi mục dưới đây đều là "khai báo X, Kubernetes giữ X đúng".

::: details Câu hỏi thường gặp
- Why use Kubernetes instead of Docker Compose?
- Kubernetes khác Docker Compose ở đâu?
- What does declarative mean in Kubernetes?
- Container chết lúc đêm thì ai bật lại?
:::

## 2. Pod và Deployment: khai báo "luôn chạy 2 bản Api" {#deployment}

**<T>pod</T> là đơn vị nhỏ nhất Kubernetes chạy (thường là một container), còn <T>deployment</T> giữ cho số pod đang chạy luôn bằng số đã khai báo.** Pod chết hoặc máy chứa pod hỏng thì Deployment tạo pod mới thay, ở máy khác nếu cần. Pod là thứ dùng xong bỏ: IP của nó đổi mỗi lần tạo lại, nên không ai gọi thẳng vào pod.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: api }
spec:
  replicas: 2
  selector: { matchLabels: { app: api } }
  template:
    metadata: { labels: { app: api } }
    spec:
      containers:
        - name: api
          image: payouthub-api:dev
          ports: [{ containerPort: 8080 }]
          envFrom:
            - configMapRef: { name: api-config }
            - secretRef: { name: api-secrets }
```

- `selector` và `labels` là cách Deployment nhận ra pod nào của nó: mọi pod có nhãn `app: api`.
- Probe (`readinessProbe`, `livenessProbe`) khai báo ngay trong `containers`; nên gọi tới `/health/ready` và `/health/live` (M8 sẽ tách, hiện `Program.cs` chỉ có `/health`). Cách chọn check nằm ở [trang health check](/aspnet-core/health-checks#probe-types).

::: details Câu hỏi thường gặp
- What is the difference between a pod and a deployment?
- Pod và Deployment khác nhau thế nào?
- Why shouldn't you call a pod by its IP?
- Deployment biết pod nào là của nó bằng cách nào?
:::

### Pod restart liên tục: CrashLoopBackOff {#crashloop}

**CrashLoopBackOff nghĩa là container cứ khởi động rồi thoát, và Kubernetes chờ lâu dần giữa các lần bật lại.** Bản thân nó không phải lỗi, nó là triệu chứng: process trong container dừng, Deployment bật lại, process lại dừng. Với PayoutHub có hai nguyên nhân dễ gặp nhất:

- **App ném exception lúc khởi động.** `Program.cs` có `ValidateOnStart()` cho `PayoutOptions`, nên thiếu `Payout__MinAmount` trong ConfigMap là app dừng ngay. Thiếu connection string thì `AddInfrastructure` ném `InvalidOperationException`. Cả hai đều là lỗi đúng chỗ: báo sớm thay vì chạy sai.
- **Liveness probe fail** vì đặt check DB trong liveness: DB chập chờn là pod bị restart dù process vẫn khoẻ ([vì sao](/aspnet-core/health-checks#db-in-liveness)).

Đọc nguyên nhân bằng `kubectl describe pod <tên>` (mục Events cho biết bị kill vì probe hay vì process thoát) và `kubectl logs <tên> --previous` (log của lần chạy vừa chết).

::: details Câu hỏi thường gặp
- What does CrashLoopBackOff mean?
- Pod restart liên tục CrashLoopBackOff, kiểm gì?
- How do you see logs of a crashed container?
- Xem log của lần chạy trước khi pod chết thế nào?
:::

## 3. Service và Ingress: địa chỉ ổn định cho các pod luôn thay đổi {#service-ingress}

**<T k="k8s service">Service</T> cho một nhóm pod một tên và một địa chỉ cố định, rồi chia request cho những pod đang ready trong nhóm đó.** Pod Api gọi FakeBank bằng `http://fakebank`, vì Kubernetes có DNS nội bộ trả tên Service về địa chỉ của nó. Đây là service discovery, giống tên service trong Compose.

```yaml
apiVersion: v1
kind: Service
metadata: { name: api }
spec:
  selector: { app: api }
  ports: [{ port: 80, targetPort: 8080 }]
```

- Mặc định Service có kiểu `ClusterIP`: chỉ gọi được từ trong cluster. Khi thử trên máy, `kubectl port-forward svc/api 5000:80` là cách nhanh nhất để gọi từ trình duyệt.
- **Ingress** là luật định tuyến HTTP từ ngoài vào (theo host, theo path) tới các Service. Bản thân object Ingress không làm gì nếu cluster chưa cài một **ingress controller**, tức chương trình thật sự nhận request và làm theo luật. Gateway API là API mới hơn của Kubernetes cho cùng việc này.

::: details Câu hỏi thường gặp
- What is a Kubernetes Service and why do you need it?
- Service trong Kubernetes để làm gì?
- What is the difference between a Service and an Ingress?
- Ingress tạo rồi mà không vào được, vì sao?
- Service discovery trong Kubernetes hoạt động thế nào?
:::

## 4. ConfigMap và Secret thay cho config gói trong image {#config}

**ConfigMap và Secret giữ config bên ngoài image và đưa vào pod dưới dạng biến môi trường hoặc file, nên cùng một image chạy được ở mọi môi trường.** Đây là cùng nguyên tắc với [biến môi trường thay appsettings](/devops/docker#env-vars): tên khoá vẫn dùng `__` (`Payout__MinAmount`), ASP.NET Core đọc như cũ.

```yaml
apiVersion: v1
kind: ConfigMap
metadata: { name: api-config }
data:
  Payout__MinAmount: "1000"
  FakeBank__BaseUrl: "http://fakebank"   # khoá dự kiến ở M4
```

```bash
kubectl create secret generic api-secrets \
  --from-literal=ConnectionStrings__PayoutDb="Server=sql;Database=PayoutHub;User Id=sa;Password=...;TrustServerCertificate=True"
```

- Secret chỉ được mã hoá **base64**, ai đọc được object là giải ra được. Mặc định nó cũng nằm không mã hoá trong kho dữ liệu của cluster (etcd), trừ khi bật mã hoá lúc lưu. Phân quyền ai được đọc Secret mới là lớp bảo vệ chính.
- Pod đọc biến môi trường lúc khởi động. Sửa ConfigMap không làm pod đang chạy thấy giá trị mới; phải restart pod (`kubectl rollout restart deployment/api`).

::: details Câu hỏi thường gặp
- What is the difference between a ConfigMap and a Secret?
- ConfigMap và Secret khác nhau ở đâu?
- Are Kubernetes Secrets encrypted?
- Secret trong Kubernetes có an toàn không?
- Sửa ConfigMap mà app không nhận giá trị mới, vì sao?
:::

## 5. Rolling update: deploy bản mới, request lỗi vài giây {#rolling-update}

**Rolling update thay pod cũ bằng pod mới từng phần, và Service chỉ gửi request vào pod mới sau khi readiness probe báo ready, nên app không có lúc nào ngừng trả lời.** Đổi `image` trong Deployment (ví dụ `payouthub-api:v2`) rồi `kubectl apply` là bắt đầu. Mặc định `maxSurge` và `maxUnavailable` đều là 25%: được tạo dư tối đa 25% số pod, và tối đa 25% số pod được vắng mặt trong lúc đổi.

Request vẫn lỗi vài giây khi deploy thường vì một trong hai đầu:

- **Đầu vào**: không có readiness probe, nên pod mới nhận request ngay khi process vừa chạy, trước khi app khởi động xong.
- **Đầu ra**: pod cũ nhận tín hiệu `SIGTERM` và bắt đầu tắt, trong khi việc gỡ nó khỏi Service lan ra cluster chậm hơn một chút. Request đến đúng lúc đó gặp pod đang tắt. ASP.NET Core xử lý `SIGTERM` bằng cách ngừng nhận request mới và chờ request đang chạy xong (mặc định chờ tối đa 30 giây); Kubernetes cũng chờ mặc định 30 giây trước khi kill hẳn. Nhiều team thêm một `preStop` ngủ vài giây để việc gỡ khỏi Service xong trước.

Bản mới lỗi thì `kubectl rollout undo deployment/api` quay về bản trước. Khi bản mới đổi schema DB, rolling update chạy hai bản cùng lúc nên schema phải đọc ghi được cho cả hai: xem [Deploy an toàn](/system-design/safe-deployment#rollout).

::: details Câu hỏi thường gặp
- How does a rolling update work in Kubernetes?
- Rolling update trong Kubernetes hoạt động thế nào?
- Why do requests fail for a few seconds during a deployment?
- Deploy bản mới thì request lỗi vài giây, sửa thế nào?
- How do you roll back a deployment?
:::

## 6. Chạy Kubernetes trên máy bằng kind hoặc Docker Desktop (M8) {#local}

**kind chạy cả cluster Kubernetes bên trong container Docker, nên trên một máy đã có Docker là có cluster để thử mà không cần cloud.** Docker Desktop cũng có sẵn Kubernetes, bật trong phần Settings. Cả hai đủ cho [M8](/progress/plan#m8): Deployment và Service cho Api, FakeBank, SQL Server, rồi tắt DB để thấy pod Api thành not-ready mà không bị restart.

```bash
kind create cluster
docker build -f src/PayoutHub.Api/Dockerfile -t payouthub-api:dev .
kind load docker-image payouthub-api:dev    # chép image từ Docker vào cluster
kubectl apply -f k8s/
kubectl get pods -w
```

- Cluster của kind không tự thấy image trong Docker của máy, nên phải `kind load docker-image` sau mỗi lần build.
- Đừng dùng tag `:latest` cho image local: với tag đó Kubernetes mặc định luôn kéo image từ registry, không tìm thấy và báo `ErrImagePull`. Dùng tag rõ ràng như `:dev`, hoặc đặt `imagePullPolicy: IfNotPresent`.

::: details Câu hỏi thường gặp
- How do you run Kubernetes locally?
- Chạy Kubernetes trên máy cá nhân thế nào?
- Why does my pod show ErrImagePull with a local image?
- kind và Docker Desktop Kubernetes khác gì?
:::

## 7. Trade-off: khi nào chưa cần Kubernetes {#trade-offs}

**Kubernetes tự lo restart, scale và rolling update, đổi lại một cluster là cả một hệ thống phải vận hành, nên nó chỉ đáng khi có nhiều service hoặc nhiều bản cần trông coi.**

- PayoutHub thật với một Api và một DB chạy tốt trên một dịch vụ quản lý sẵn (Azure App Service, Azure Container Apps) mà không cần tự giữ cluster (nhận định).
- Dịch vụ Kubernetes của cloud (AKS, EKS, GKE) giảm phần vận hành control plane, nhưng manifest, mạng, Secret và nâng cấp phiên bản vẫn là việc của team.
- Lý do học Kubernetes ở M8 là phỏng vấn và đọc hiểu hệ thống người khác dựng, không phải vì PayoutHub cần nó.

::: details Câu hỏi thường gặp
- When should you not use Kubernetes?
- Khi nào chưa cần Kubernetes?
- Kubernetes vs Azure Container Apps for a small API?
:::

## Câu hỏi phỏng vấn về Kubernetes {#interview}

### Giải thích pod, deployment, service. Rolling update tránh downtime thế nào? {#k8s-basics-q}

::: tip Trả lời nhanh
Pod là bản app đang chạy, Deployment giữ đủ số pod ([Pod và Deployment](#deployment)), Service là địa chỉ cố định chia cho pod ready ([Service](#service-ingress)). Rolling update thay pod từng phần, Service chỉ gửi vào pod mới khi readiness ready, pod cũ tắt gọn khi nhận `SIGTERM` ([Rolling update](#rolling-update)).
:::

::: details Câu trả lời mẫu (English)
- Pod: smallest unit, usually one container; disposable, IP changes.
- Deployment: desired replica count, self-healing, rolling updates (25% surge/unavailable by default).
- Service: stable name and virtual IP, load-balances to ready pods; DNS gives service discovery.
- Zero downtime needs readiness probes plus graceful shutdown on SIGTERM.
:::

::: warning Bẫy & follow-up
- "Liveness check DB": DB chập chờn làm mọi pod restart ([vì sao](/aspnet-core/health-checks#db-in-liveness)).
- Follow-up: "Pod CrashLoopBackOff, làm gì?" `kubectl describe pod`, `kubectl logs --previous` ([CrashLoopBackOff](#crashloop)).
:::

::: details Câu hỏi thường gặp
- Explain pods, deployments and services in Kubernetes.
- Rolling update zero downtime cần gì?
- Pod restart liên tục thì debug thế nào?
:::

## Tự kiểm tra về Kubernetes {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Xoá tay một pod Api trong lúc Deployment khai báo `replicas: 2`. Chuyện gì xảy ra?

   ::: details Đáp án
   Deployment thấy chỉ còn 1 pod, ít hơn khai báo, nên tạo pod mới thay. Pod mới có IP mới, nhưng Service vẫn tìm thấy nó qua nhãn `app: api`. Xem [Pod và Deployment](#deployment).
   :::

2. ConfigMap thiếu `Payout__MinAmount`. Pod Api ở trạng thái gì, vì sao?

   ::: details Đáp án
   CrashLoopBackOff. `ValidateOnStart()` kiểm `PayoutOptions` lúc khởi động, thiếu giá trị là app ném exception và process thoát; Deployment bật lại, lại thoát. `kubectl logs --previous` cho thấy lỗi validation. Xem [CrashLoopBackOff](#crashloop).
   :::

3. Deploy bản v2 mà không có readiness probe. Vì sao vài request đầu lỗi?

   ::: details Đáp án
   Không có readiness probe thì pod được coi là ready ngay khi container chạy, nên Service gửi request vào trước khi app khởi động xong. Thêm readiness probe để Service chờ. Xem [Rolling update](#rolling-update).
   :::

4. Build lại image `payouthub-api:latest`, `kind load`, nhưng pod báo `ErrImagePull`. Vì sao?

   ::: details Đáp án
   Với tag `:latest`, pull policy mặc định là `Always`, nên Kubernetes cố kéo từ registry thay vì dùng image đã load. Dùng tag cụ thể (`:dev`) hoặc `imagePullPolicy: IfNotPresent`. Xem [Chạy trên máy](#local).
   :::

## Nguồn {#sources}

- [Kubernetes: Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/): replicas, rolling update, `maxSurge`/`maxUnavailable`, `rollout undo`.
- [Kubernetes: Pod lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/): restart, CrashLoopBackOff, probe.
- [Kubernetes: Service](https://kubernetes.io/docs/concepts/services-networking/service/) và [Ingress](https://kubernetes.io/docs/concepts/services-networking/ingress/)
- [Kubernetes: ConfigMaps](https://kubernetes.io/docs/concepts/configuration/configmap/) và [Secrets](https://kubernetes.io/docs/concepts/configuration/secret/)
- [kind: Quick Start](https://kind.sigs.k8s.io/docs/user/quick-start/): `kind load docker-image`, pull policy với `:latest`.
- [Docker Desktop: Kubernetes](https://docs.docker.com/desktop/features/kubernetes/)
- [.NET Generic Host: shutdown](https://learn.microsoft.com/dotnet/core/extensions/generic-host#host-shutdown): `SIGTERM`, `ShutdownTimeout`.
