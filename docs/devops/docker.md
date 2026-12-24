---
title: "Docker cho .NET: image, container, Dockerfile và Compose"
---

# Docker cho .NET: image, container, Dockerfile và Compose

Docker gói app cùng mọi thứ nó cần để chạy (hệ điều hành tối thiểu, .NET runtime, file đã publish) thành một khối gọi là **image**, rồi chạy khối đó thành **container** ở bất kỳ máy nào có Docker. Nhờ vậy máy dev, máy CI và server chạy cùng một thứ, thay vì mỗi nơi tự cài .NET và tự chép file. Trang này viết cho người chưa từng dùng Docker: đi từ image và container, qua Dockerfile multi-stage cho `PayoutHub.Api` và cách build nhanh nhờ layer cache, tới `docker compose` chạy cùng lúc Api, FakeBank (bank giả lập trong repo) và SQL Server. Đây là phần đầu của [M8](/progress/plan#m8).

Liên quan: [Kubernetes cơ bản](/devops/kubernetes) (chạy chính các image này trên cluster), [Options pattern](/aspnet-core/options-pattern#bind-section) (config được bind thế nào), [Integration test với Testcontainers](/testing/integration-tests#testcontainers) (cũng dùng Docker).

<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="dkInk" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0 0L10 5L0 10z"/></marker></defs></svg>

## Bản đồ chủ đề: từ Dockerfile tới ba container chạy cùng nhau {#topic-map}

**Dockerfile được build thành image gồm nhiều layer, image được chạy thành container, còn Compose chạy nhiều container cùng một mạng.** Bốn bẫy đỏ: copy source trước bước restore làm mỗi lần build restore lại từ đầu, secret bị gói vào image, `localhost` trong container không phải máy của bạn, và `depends_on` không chờ SQL Server sẵn sàng.

<div class="fig">
<svg viewBox="0 0 720 312" style="min-width:0;max-width:720px;margin:auto" role="group" aria-label="Dockerfile build ra image ba layer, image run ra hai container. dotnet publish cũng tạo được image. Compose chạy api, fakebank, sql cùng mạng.">
<g font-size="13" text-anchor="middle">
<a :href="$withBase('/devops/docker#dockerfile')" style="text-decoration:none">
<rect class="box" x="20" y="40" width="110" height="70" rx="8"/><text x="75" y="70" font-weight="700">Dockerfile</text><text x="75" y="90" font-size="11.5" class="muted">công thức</text>
</a>
<a :href="$withBase('/devops/docker#env-vars')" style="text-decoration:none">
<text x="75" y="128" font-size="11.5" class="badT">đừng gói secret</text>
</a>
<line class="ln" x1="130" y1="75" x2="178" y2="75" marker-end="url(#dkInk)"/>
<text x="154" y="66" font-size="11" class="muted">build</text>
<a :href="$withBase('/devops/docker#image-vs-container')" style="text-decoration:none">
<rect class="boxAcc" x="180" y="40" width="150" height="22" rx="3"/><text x="255" y="55" font-size="11" class="mono">COPY src (đổi hay)</text>
<rect class="box" x="180" y="64" width="150" height="22" rx="3"/><text x="255" y="79" font-size="11" class="mono">dotnet restore</text>
<rect class="box" x="180" y="88" width="150" height="22" rx="3"/><text x="255" y="103" font-size="11" class="mono">aspnet:10.0</text>
<text x="215" y="128" font-size="12" text-anchor="start">Image: khuôn chỉ đọc</text>
</a>
<a :href="$withBase('/devops/docker#layer-cache')" style="text-decoration:none">
<text x="215" y="146" font-size="11.5" text-anchor="start" class="badT">copy sai thứ tự: build 5 phút</text>
</a>
<line class="ln" x1="330" y1="75" x2="378" y2="75" marker-end="url(#dkInk)"/>
<text x="354" y="66" font-size="11" class="muted">run</text>
<a :href="$withBase('/devops/docker#image-vs-container')" style="text-decoration:none">
<rect class="boxOk" x="380" y="40" width="130" height="30" rx="6"/><text x="445" y="60" font-size="12">container 1</text>
<rect class="boxOk" x="380" y="80" width="130" height="30" rx="6"/><text x="445" y="100" font-size="12">container 2</text>
<text x="445" y="128" font-size="12">Container: bản đang chạy</text>
</a>
<a :href="$withBase('/devops/docker#sdk-container')" style="text-decoration:none">
<rect class="box dash" x="20" y="160" width="140" height="44" rx="8"/><text x="90" y="180" font-size="11.5" class="mono">dotnet publish</text><text x="90" y="196" font-size="11" class="muted">không cần Dockerfile</text>
<path class="ln dash" d="M160 182 H200 V112" marker-end="url(#dkInk)"/>
</a>
<a :href="$withBase('/devops/docker#compose')" style="text-decoration:none">
<rect class="box dash" x="200" y="196" width="500" height="106" rx="10"/>
<text x="215" y="214" font-size="12" text-anchor="start" class="mono">docker compose up</text>
<rect class="box" x="220" y="228" width="120" height="40" rx="6"/><text x="280" y="246" font-size="12">api</text><text x="280" y="261" font-size="10.5" class="muted">env var</text>
<rect class="box" x="390" y="228" width="120" height="40" rx="6"/><text x="450" y="253" font-size="12">fakebank</text>
<rect class="box" x="560" y="228" width="120" height="40" rx="6"/><text x="620" y="253" font-size="12">sql</text>
<line class="ln" x1="340" y1="248" x2="388" y2="248" marker-end="url(#dkInk)"/>
<path class="ln" d="M280 268 V286 H620 V270" marker-end="url(#dkInk)"/>
<text x="450" y="298" font-size="10.5" class="mono muted">Server=sql (tên service)</text>
</a>
<a :href="$withBase('/devops/docker#compose')" style="text-decoration:none">
<text x="450" y="222" font-size="11" class="badT">localhost ≠ máy bạn</text>
</a>
<a :href="$withBase('/devops/docker#startup-order')" style="text-decoration:none">
<text x="620" y="222" font-size="11" class="badT">depends_on không chờ</text>
</a>
</g>
</svg>
</div>

::: details Câu hỏi thường gặp
- What is Docker and why use it for a .NET app?
- Docker là gì, vì sao dùng cho app .NET?
- How do Dockerfile, image and container relate?
- Dockerfile, image và container liên quan nhau thế nào?
:::

## 1. Vấn đề: chạy trên máy tôi được, lên server lỗi {#problem}

**App chạy đúng hay sai phụ thuộc vào cả môi trường quanh nó, nên mỗi máy cài một kiểu là mỗi máy một kết quả.** Với cách deploy quen thuộc trên IIS, server phải cài đúng bản .NET, đúng hosting bundle, có đúng file cấu hình, và ai đó chép thư mục publish lên. Máy dev có .NET 10.0.2, server có 10.0.1; máy dev có biến môi trường mà server không có; một DLL nằm sẵn trên máy dev nhưng không có trong thư mục publish. App chạy ở máy Nhân, lên server thì lỗi, và không ai chỉ ra được khác nhau ở đâu.

Docker chữa bằng cách gói cả môi trường vào image. Server không cần cài .NET, chỉ cần Docker. Cái gì có trong image thì có ở mọi nơi; cái gì đổi theo môi trường (connection string, URL bank) thì truyền vào lúc chạy, không gói vào image.

::: details Câu hỏi thường gặp
- Why does it work on my machine but fail on the server?
- Chạy máy tôi được mà lên server lỗi, Docker giúp gì?
- Does the server need .NET installed when using Docker?
- Docker khác deploy lên IIS thế nào?
:::

## 2. Image và container: khuôn và bản đang chạy {#image-vs-container}

**Image là một gói chỉ đọc chứa mọi file app cần, còn container là một process chạy từ image đó, có hệ thống file và mạng riêng.** Một image chạy được nhiều container cùng lúc, giống một bộ cài chạy được nhiều lần. Container bị xoá thì mọi thứ nó ghi vào hệ thống file của nó mất theo, nên dữ liệu cần giữ (file DB của SQL Server) phải nằm trong **volume** (thư mục Docker giữ ngoài container).

- **Registry** là kho chứa image. Image .NET chính thức nằm ở `mcr.microsoft.com/dotnet/...`: `sdk` để build, `aspnet` để chạy app web.
- Container có mạng riêng. `docker run -p 5000:8080 payouthub-api:dev` nối cổng 5000 của máy bạn vào cổng 8080 trong container. Không có `-p` thì từ máy bạn không gọi được vào.
- Trên Windows, cài Docker Desktop; nó chạy container Linux trong một máy ảo nhẹ (WSL 2).

::: details Câu hỏi thường gặp
- What is the difference between a Docker image and a container?
- Image và container khác nhau thế nào?
- Where does container data go when the container is deleted?
- Port mapping 5000:8080 nghĩa là gì?
:::

## 3. Dockerfile multi-stage cho PayoutHub.Api {#dockerfile}

**Multi-stage build dùng image SDK nặng để build rồi chỉ chép kết quả publish sang image runtime nhẹ, nên image chạy trên server không chứa source hay SDK.** Dockerfile là file công thức: mỗi dòng `FROM`, `COPY`, `RUN` là một bước. Đặt file ở `src/PayoutHub.Api/Dockerfile`, build từ thư mục gốc repo để thấy được cả Core và Infrastructure:

```dockerfile
# Stage 1: build bằng SDK
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY src/PayoutHub.Core/PayoutHub.Core.csproj src/PayoutHub.Core/
COPY src/PayoutHub.Infrastructure/PayoutHub.Infrastructure.csproj src/PayoutHub.Infrastructure/
COPY src/PayoutHub.Api/PayoutHub.Api.csproj src/PayoutHub.Api/
RUN dotnet restore src/PayoutHub.Api/PayoutHub.Api.csproj
COPY src/ src/
RUN dotnet publish src/PayoutHub.Api/PayoutHub.Api.csproj -c Release -o /app --no-restore

# Stage 2: chỉ runtime + output
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
USER $APP_UID
ENTRYPOINT ["dotnet", "PayoutHub.Api.dll"]
```

```bash
docker build -f src/PayoutHub.Api/Dockerfile -t payouthub-api:dev .
```

- Từ .NET 8, image ASP.NET Core nghe ở cổng **8080** (trước là 80) và có sẵn user không phải root; `USER $APP_UID` chuyển sang user đó. Đổi cổng bằng `ASPNETCORE_HTTP_PORTS`.
- `Program.cs` hiện gọi `UseHttpsRedirection()`, nhưng container chỉ mở HTTP, nên middleware không tìm được cổng HTTPS: nó ghi warning và không chuyển hướng. HTTPS thường do reverse proxy hoặc ingress đứng trước lo.
- Thêm `.dockerignore` chứa `**/bin/` và `**/obj/` để không chép file build của máy bạn vào image.

::: details Câu hỏi thường gặp
- What is a multi-stage Dockerfile?
- Dockerfile multi-stage cho .NET viết thế nào?
- Why does ASP.NET Core in a container listen on port 8080?
- Vì sao image chạy không nên chứa SDK?
:::

### Layer cache: vì sao build image mỗi lần mất 5 phút {#layer-cache}

**Mỗi bước trong Dockerfile tạo một layer, và khi một layer đổi thì mọi layer phía sau phải build lại.** Docker giữ cache cho từng layer. Bước `COPY` được coi là đổi khi file chép vào đổi. Nếu Dockerfile viết `COPY . .` rồi mới `dotnet restore`, thì sửa một dòng C# cũng làm layer `COPY` đổi, kéo theo restore tải lại toàn bộ package: build mất vài phút dù chỉ sửa một chữ.

Dockerfile ở trên chép riêng các file `.csproj` và restore trước, chép source sau. Sửa code chỉ làm đổi layer `COPY src/` trở về sau; layer restore vẫn lấy từ cache. Chỉ khi thêm hoặc đổi package (đổi `.csproj`) mới restore lại. Quy tắc chung: thứ ít đổi đặt trên, thứ hay đổi đặt dưới.

::: details Câu hỏi thường gặp
- Why is my Docker build so slow every time?
- Build image lần nào cũng chậm, sửa thế nào?
- How does Docker layer caching work?
- Vì sao copy csproj và restore trước khi copy source?
:::

### dotnet publish tạo image không cần Dockerfile {#sdk-container}

**.NET SDK từ bản 8 tự build được image bằng `dotnet publish`, nên app đơn giản không cần viết Dockerfile.** SDK tự chọn image runtime phù hợp, chép output vào và đặt tên image theo tên project (đổi bằng `ContainerRepository` trong `.csproj`):

```bash
dotnet publish src/PayoutHub.Api --os linux --arch x64 /t:PublishContainer
```

- Mặc định image được đẩy vào Docker hoặc Podman đang chạy trên máy. Muốn đẩy thẳng lên registry thì đặt `ContainerRegistry`, khi đó không cần Docker.
- Viết Dockerfile vẫn đáng khi cần cài thêm thứ vào image hoặc cần kiểm soát từng bước; với M8, viết tay một lần để hiểu layer (nhận định).

::: details Câu hỏi thường gặp
- Can you build a .NET container image without a Dockerfile?
- dotnet publish tạo image Docker thế nào?
- Dockerfile or SDK container publish?
- Khi nào vẫn cần viết Dockerfile?
:::

## 4. Docker Compose chạy Api, FakeBank và SQL Server {#compose}

**Compose đọc một file YAML mô tả nhiều container rồi chạy tất cả trên cùng một mạng riêng, nên các container gọi nhau bằng tên service thay vì IP.** Trong container `api`, `localhost` là chính container `api`, không phải máy của bạn và không phải SQL Server. Muốn tới SQL thì dùng tên service `sql`; muốn tới bank thì dùng `http://fakebank:8080`. Đây là dạng đơn giản nhất của service discovery.

```yaml
# compose.yaml ở thư mục gốc repo
services:
  api:
    build: { context: ., dockerfile: src/PayoutHub.Api/Dockerfile }
    ports: ["5000:8080"]
    environment:
      ConnectionStrings__PayoutDb: "Server=sql;Database=PayoutHub;User Id=sa;Password=${SA_PASSWORD};TrustServerCertificate=True"
      FakeBank__BaseUrl: "http://fakebank:8080"   # khoá dự kiến ở M4
      Payout__MinAmount: "1000"
    depends_on:
      sql: { condition: service_healthy }
      fakebank: { condition: service_started }
  fakebank:
    build: { context: ., dockerfile: tools/FakeBank.Api/Dockerfile }
  sql:
    image: mcr.microsoft.com/mssql/server:2022-latest
    environment: { ACCEPT_EULA: "Y", MSSQL_SA_PASSWORD: "${SA_PASSWORD}" }
    volumes: ["sqldata:/var/opt/mssql"]
    healthcheck:
      # từ SQL Server 2022 CU14, sqlcmd nằm ở /opt/mssql-tools18 (bản cũ: /opt/mssql-tools)
      test: ["CMD-SHELL", "/opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P \"$$MSSQL_SA_PASSWORD\" -C -Q 'SELECT 1' || exit 1"]
      interval: 10s
      retries: 10
volumes:
  sqldata:
```

`docker compose up --build` build hai image rồi chạy cả ba; `docker compose down` dừng và xoá container (volume `sqldata` vẫn giữ dữ liệu).

::: details Câu hỏi thường gặp
- How do containers talk to each other in Docker Compose?
- Trong compose, api gọi SQL Server bằng địa chỉ gì?
- Why does localhost not work between containers?
- Chạy Api, FakeBank và SQL Server bằng compose thế nào?
:::

### Biến môi trường thay appsettings {#env-vars}

**ASP.NET Core đọc biến môi trường sau `appsettings.json`, nên giá trị trong biến môi trường đè giá trị trong file, và một image dùng được cho mọi môi trường.** Thứ tự nguồn mặc định của `WebApplication.CreateBuilder`: `appsettings.json`, `appsettings.{Environment}.json`, user secrets (chỉ ở Development), biến môi trường, tham số dòng lệnh; nguồn sau đè nguồn trước.

- Biến môi trường không dùng được dấu `:`, nên dùng hai dấu gạch dưới: `Payout__MinAmount` là `Payout:MinAmount`, bind vào `PayoutOptions` như khi đọc từ file.
- Không gói secret vào image: ai kéo được image là đọc được mọi file trong đó. Mật khẩu SA để trong file `.env` cạnh `compose.yaml` (Compose tự đọc để thay `${SA_PASSWORD}`), và thêm `.env` vào `.gitignore`.
- Biến `ASPNETCORE_ENVIRONMENT` chọn file `appsettings.{Environment}.json`. Không đặt thì app chạy ở `Production`.

::: details Câu hỏi thường gặp
- How do environment variables override appsettings in ASP.NET Core?
- Biến môi trường đè appsettings thế nào?
- Why double underscore in environment variable names?
- Để mật khẩu DB ở đâu khi chạy compose?
:::

### depends_on không chờ SQL Server sẵn sàng {#startup-order}

**`depends_on` mặc định chỉ chờ container kia được khởi động, không chờ dịch vụ bên trong nhận kết nối.** SQL Server cần vài chục giây sau khi container chạy mới nhận kết nối. Api khởi động trước, thử kết nối và lỗi. Thêm `healthcheck` cho `sql` và `condition: service_healthy` cho `api` (như file ở trên) thì Compose chờ tới khi lệnh `SELECT 1` thành công mới bật `api`. App vẫn nên tự retry kết nối, vì DB có thể chập chờn cả sau khi đã sẵn sàng.

::: details Câu hỏi thường gặp
- Why does my API fail to connect to SQL Server on docker compose up?
- Compose up mà api báo không kết nối được SQL, vì sao?
- Does depends_on wait for the database to be ready?
- service_healthy dùng thế nào?
:::

## 5. Trade-off khi đóng gói bằng Docker {#trade-offs}

**Docker đổi việc cài môi trường trên từng máy lấy việc build và quản lý image, nên nó đáng khi có nhiều nơi chạy cùng một app.**

- Đáng dùng khi app chạy ở nhiều nơi (dev, CI, server, Kubernetes) hoặc cần chạy kèm SQL Server và FakeBank cho cả team bằng một lệnh.
- Chưa cần khi app chỉ chạy một chỗ đã ổn định, ví dụ một server IIS có sẵn quy trình deploy: thêm Docker là thêm một thứ phải học và vận hành (nhận định).
- SQL Server trong container rất tiện cho dev và test. Chạy DB production trong container tự quản là một quyết định vận hành riêng (backup, lưu trữ), không phải mặc định.

::: details Câu hỏi thường gặp
- When should you not use Docker?
- Khi nào chưa cần Docker?
- Should you run SQL Server in a container in production?
:::

## Câu hỏi phỏng vấn về Docker {#interview}

### Image và container khác nhau thế nào? Viết Dockerfile cho app .NET ra sao? {#image-container-q}

::: tip Trả lời nhanh
Image là gói chỉ đọc, container là process chạy từ image ([Image và container](#image-vs-container)). Dockerfile .NET dùng multi-stage: `sdk` để restore và publish, `aspnet` chỉ chứa output; copy `.csproj` và restore trước source để tận dụng layer cache ([Dockerfile](#dockerfile), [Layer cache](#layer-cache)).
:::

::: details Câu trả lời mẫu (English)
- Image: read-only package of app plus runtime. Container: a running, isolated process from that image.
- Multi-stage: build in the SDK image, copy only publish output to the aspnet runtime image.
- Copy project files and restore first so code changes reuse the restore layer.
- Since .NET 8: port 8080, non-root user; SDK can also publish an image without a Dockerfile.
:::

::: warning Bẫy & follow-up
- "Container là máy ảo": không, container dùng chung kernel với máy chủ, chỉ cô lập process, file và mạng.
- Follow-up: "Cấu hình khác nhau mỗi môi trường thì sao?" Biến môi trường đè appsettings ([Biến môi trường](#env-vars)).
:::

::: details Câu hỏi thường gặp
- Explain Docker image vs container.
- Container khác máy ảo thế nào?
- How do you write a Dockerfile for ASP.NET Core?
:::

## Tự kiểm tra về Docker {#self-check}

**Mỗi câu dưới đây kèm đáp án ngắn, suy ra từ các mục trên trang.**

1. Connection string trong compose ghi `Server=localhost`. Api báo không kết nối được SQL dù container `sql` đang chạy. Vì sao?

   ::: details Đáp án
   Trong container `api`, `localhost` là chính container `api`. SQL Server nằm ở container khác trên mạng của Compose, gọi bằng tên service: `Server=sql`. Xem [Compose](#compose).
   :::

2. Dockerfile viết `COPY . .` rồi `RUN dotnet restore`. Sửa một dòng trong controller thì bước nào chạy lại?

   ::: details Đáp án
   Layer `COPY . .` đổi vì có file đổi, nên mọi layer sau nó build lại, gồm cả restore tải package. Chép `.csproj` và restore trước thì sửa code chỉ chạy lại từ bước chép source. Xem [Layer cache](#layer-cache).
   :::

3. Muốn đổi `Payout:MinAmount` trên server mà không build lại image. Làm thế nào?

   ::: details Đáp án
   Truyền biến môi trường `Payout__MinAmount` khi chạy container. Biến môi trường được đọc sau `appsettings.json` nên đè giá trị trong file. Xem [Biến môi trường](#env-vars).
   :::

4. `docker compose down` rồi `up` lại, dữ liệu payout còn không?

   ::: details Đáp án
   Còn, nếu SQL Server lưu vào volume `sqldata` như file mẫu, vì `down` không xoá volume (trừ khi thêm `-v`). Không có volume thì dữ liệu nằm trong container và mất khi container bị xoá. Xem [Image và container](#image-vs-container).
   :::

## Nguồn {#sources}

- [Containerize a .NET app (Dockerfile mẫu multi-stage)](https://learn.microsoft.com/dotnet/core/docker/build-container)
- [Containerize a .NET app with dotnet publish](https://learn.microsoft.com/dotnet/core/containers/sdk-publish): `/t:PublishContainer`, `ContainerRepository`, cần daemon hay registry.
- [Default ASP.NET Core port changed from 80 to 8080](https://learn.microsoft.com/dotnet/core/compatibility/containers/8.0/aspnet-port): `ASPNETCORE_HTTP_PORTS`.
- [What's new in containers for .NET 8](https://learn.microsoft.com/dotnet/core/whats-new/dotnet-8/containers): user không phải root, `APP_UID`.
- [Configuration in ASP.NET Core](https://learn.microsoft.com/aspnet/core/fundamentals/configuration): thứ tự nguồn, `__` thay `:`.
- [Docker build cache](https://docs.docker.com/build/cache/): layer đổi thì mọi layer sau build lại.
- [Control startup order in Compose](https://docs.docker.com/compose/how-tos/startup-order/): `depends_on`, `service_healthy`.
- [SQL Server Linux container images](https://learn.microsoft.com/sql/linux/quickstart-install-connect-docker): `ACCEPT_EULA`, `MSSQL_SA_PASSWORD`.
