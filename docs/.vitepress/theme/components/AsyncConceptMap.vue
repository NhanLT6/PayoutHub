<script setup lang="ts">
// Bản đồ khái niệm đầu trang runtime/async. Ba loại quan hệ, mỗi loại một kiểu nét:
// - hộp lồng hộp = CHỨA (OS chứa process; process chứa thread pool, stack, heap),
// - đường thẳng đứng liền = ĐANG CHẠY TRÊN (thread ngồi lên một logical processor của CPU dùng chung),
// - đường nét đứt = BÁO TIN (I/O xong, IOCP đẩy continuation vào hàng đợi của pool).
// CPU vẽ ngoài OS, là chỗ ngồi chung của mọi process (có cả Chrome) để không đọc nhầm thành "zoom".
// Số 1 → 8 = thứ tự đọc. Bấm một khái niệm để tới mục của nó. Dấu ! đỏ = bẫy hay bị hỏi.
import { withBase } from 'vitepress'

import { ref } from 'vue'

const href = (h: string) => (h.startsWith('#') ? h : withBase(h))

// Dựng hình từng bước: mỗi bước thêm một khái niệm, sinh ra để chữa cái vướng của bước trước.
const steps = [
  { t: 'Thread', d: 'CPU chỉ có một số chỗ chạy code cố định. Code muốn chạy phải được ngồi vào một chỗ, nên cần **thread**: thứ được **OS scheduler** đặt lên một chỗ, hết lượt thì nhấc ra cho thread khác (cả của Chrome).' },
  { t: 'Thread pool', d: 'Mỗi request lại tạo một thread mới thì đắt. Nên process giữ sẵn một **thread pool**: việc mới vào **hàng đợi**, thread rảnh trong pool nhặt lên, xong việc thì quay về pool thay vì bị huỷ.' },
  { t: 'Chờ I/O', d: 'W2 gửi query rồi ngồi chờ DB là chiếm thread vô ích. Với **async**, W2 rời CPU, về pool nhận việc khác; OS canh socket hộ, **đang chờ: 0 thread**. Kết quả về thì **IOCP** reo chuông.' },
  { t: 'Task, state machine', d: 'W2 rời đi thì biến local và "đang làm tới đâu" phải được cất ở chỗ không thuộc thread nào: **state machine** trên **heap**. Caller cần biết bao giờ xong, nên nhận về một **Task**: object có trạng thái, **không phải thread**.' },
  { t: 'Continuation, SyncContext', d: 'Chuông reo thì phần sau `await` (**continuation**) vào hàng đợi của pool, thread rảnh nào cũng chạy tiếp được. Đó là ASP.NET Core. App có **SyncContext** (WinForms, WPF, ASP.NET Framework) thì khác: continuation bị bắt về đúng nơi SyncContext chỉ, vd UI thread.' },
  { t: 'Deadlock', d: 'Đổi sang một app WinForms để thấy hậu quả. UI thread gọi `.Result` nên đứng chờ Task xong. Task chỉ xong khi continuation chạy, mà SyncContext bắt continuation chạy trên chính UI thread đang đứng chờ: hai bên chờ nhau mãi, **deadlock**. PayoutHub chạy Core không có SyncContext nên không treo kiểu này, nhưng `.Result` vẫn giữ chết một thread của pool.' },
]
const step = ref(1)
// W2 rời CPU từ bước 3 (đang chờ I/O); Chrome được thay bằng app WinForms ở bước 6.
const seatWho = (s: { who?: string }) =>
  (s.who === 'W2' && step.value >= 3) || (s.who === 'T1' && step.value >= 6) ? '' : s.who
// Bước đang xem rõ nét, các bước trước mờ đi; bước cuối hiện đủ.
const cls = (k: number) => (k > 1 && k < step.value && step.value < steps.length ? 'old' : '')
const md = (t: string) =>
  t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>')

// 8 logical processor vẽ ra (máy thật 16). x = tâm ô.
const seats = [
  { x: 120, who: 'W2', api: true },
  { x: 220 },
  { x: 320 },
  { x: 420 },
  { x: 520 },
  { x: 610 },
  { x: 700, who: 'T1' },
  { x: 790 },
] as { x: number; who?: string; api?: boolean }[]

const strands = [
  { name: 'W1', x: 85 },
  { name: 'W2', x: 120, hot: true },
  { name: 'W3', x: 155 },
  { name: 'W4', x: 190 },
]
</script>

<template>
  <div class="acm">
    <div class="acm-steps">
      <button
        v-for="(st, i) in steps"
        :key="i"
        :class="['acm-btn', { on: step === i + 1, done: step > i + 1 }]"
        @click="step = i + 1"
      >
        <b>Bước {{ i + 1 }}</b> {{ st.t }}
      </button>
    </div>
    <p class="acm-cap" v-html="md(steps[step - 1].d)" />
    <div class="acm-scroll">
      <svg class="acm-svg" viewBox="0 0 1100 810" role="img" aria-label="Bản đồ khái niệm async: OS chứa các process, process chứa thread pool và heap, thread chạy trên logical processor của CPU dùng chung, IOCP báo I/O xong">
        <!-- ===== OS ===== -->
        <rect class="box os" x="10" y="10" width="890" height="572" rx="14" />
        <text class="box-t" x="30" y="38">OS</text>
        <text class="box-s" x="62" y="38">chứa mọi process, lập lịch mọi thread</text>

        <!-- ===== Process PayoutHub.Api ===== -->
        <rect class="box proc" x="30" y="52" width="625" height="398" rx="12" />
        <text class="box-t proc-t" x="636" y="76" text-anchor="end">Process PayoutHub.Api</text>

        <!-- 1. Thread pool -->
        <a :href="href('#thread-pool')" class="hit">
          <g v-if="step >= 2" :class="cls(2)">
          <text class="lbl" x="74" y="92">Thread pool</text>
          <text class="sub" x="52" y="112">thread dùng lại; việc xếp hàng</text>
          <rect x="60" y="124" width="24" height="18" rx="3" class="job" />
          <rect x="90" y="124" width="24" height="18" rx="3" class="job" />
          <rect x="120" y="124" width="24" height="18" rx="3" class="job" />
          <path d="M54 166 L72 282 L238 282 L256 166 Z" fill="#1e3a8a" stroke="#60a5fa" stroke-width="2" />
          <path d="M58 182 q14 -8 28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t26 0 L252 186 L238 282 L72 282 Z" fill="#2563eb" opacity="0.6" />
          </g>
          <g v-for="s in strands.filter((t) => t.hot || step >= 2)" :key="s.name" :class="cls(s.hot ? 1 : 2)">
            <path :d="`M${s.x} 270 q-7 -11 0 -22 t0 -22 t0 -22 t0 -22`" :class="['strand', { hot: s.hot }]" />
            <text :class="['tag', { hot: s.hot }]" :x="s.x" y="166" text-anchor="middle">{{ s.name }}</text>
          </g>
        </a>

        <!-- 2. Thread + stack riêng -->
        <a :href="href('#os-scheduler')" class="hit">
          <text class="lbl" x="172" y="330">Thread</text>
          <text class="sub" x="150" y="350">sợi chạy code</text>
          <ellipse cx="196" cy="398" rx="34" ry="7" class="plate" />
          <ellipse cx="196" cy="386" rx="34" ry="7" class="plate" />
          <ellipse cx="196" cy="374" rx="34" ry="7" class="plate top" />
          <text class="cap" x="196" y="426" text-anchor="middle">stack riêng của W2</text>
        </a>

        <g v-if="step >= 4" :class="cls(4)">
<!-- ===== Heap ===== -->
        <rect class="heap" x="292" y="92" width="348" height="344" rx="14" />
        <text class="lbl heap-t" x="308" y="118">Heap</text>
        <text class="sub" x="360" y="118">object sống ở đây, thread nào cũng đọc</text>

        <!-- 3. Task -->
        <a :href="href('#task-vs-thread')" class="hit">
          <rect x="312" y="140" width="104" height="104" rx="6" fill="#f8fafc" stroke="#94a3b8" />
          <text class="code" x="324" y="162">Task</text>
          <g transform="translate(324 172)">
            <path d="M0 0 h14 l-7 9 l7 9 h-14 l7 -9 Z" fill="#f59e0b" />
            <text class="tiny" x="22" y="14">chưa xong</text>
          </g>
          <g transform="translate(324 196)">
            <path d="M2 9 l5 6 l9 -12" fill="none" stroke="#16a34a" stroke-width="3.5" stroke-linecap="round" />
            <text class="tiny" x="22" y="14">xong</text>
          </g>
          <g transform="translate(324 220)">
            <path d="M3 2 l11 11 M14 2 l-11 11" stroke="#dc2626" stroke-width="3.5" stroke-linecap="round" />
            <text class="tiny" x="22" y="12">lỗi</text>
          </g>
          <text class="lbl" x="334" y="272">Task</text>
          <text class="sub" x="312" y="292">object hứa kết quả,</text>
          <text class="sub" x="312" y="310">không phải thread</text>
          <circle class="trap" cx="416" cy="140" r="11" />
          <text class="trap-t" x="416" y="145" text-anchor="middle">!</text>
        </a>
        <path d="M418 192 h30" class="link" />
        <path d="M454 192 l-8 -5 v10 Z" fill="#94a3b8" />

        <!-- 4. State machine + continuation -->
        <a :href="href('#how-await-works')" class="hit">
          <circle cx="478" cy="192" r="15" class="st" />
          <circle cx="532" cy="192" r="15" class="st cur" />
          <circle cx="586" cy="192" r="15" class="st" />
          <text class="st-n" x="478" y="198" text-anchor="middle">0</text>
          <text class="st-n" x="532" y="198" text-anchor="middle">1</text>
          <text class="st-n" x="586" y="198" text-anchor="middle">2</text>
          <path d="M494 192 h20 M548 192 h20" stroke="#94a3b8" stroke-width="2.5" />
          <path d="M516 192 l-7 -5 v10 Z M570 192 l-7 -5 v10 Z" fill="#94a3b8" />
          <path d="M532 166 v-14 h13 l-5 6 l5 6 h-13" fill="#ef4444" stroke="#ef4444" stroke-width="1.5" />
          <rect x="466" y="218" width="132" height="24" rx="4" class="locals" />
          <text class="code sm" x="532" y="235" text-anchor="middle">id = 42, payout</text>
          <text class="lbl" x="488" y="272">State machine</text>
          <text class="sub" x="466" y="292">method async cất dở:</text>
          <text class="sub" x="466" y="310">biến local + state</text>
          <text class="sub em" x="466" y="330">continuation = chạy</text>
          <text class="sub em" x="466" y="348">tiếp từ state đã lưu</text>
        </a>

        </g>
        <g v-if="step >= 5" :class="cls(5)">
<!-- 5. SynchronizationContext -->
        <a :href="href('#configureawait')" class="hit">
          <g opacity="0.45">
          <rect x="358" y="356" width="5" height="70" fill="#a8a29e" />
          <path d="M320 362 h80 l11 11 l-11 11 h-80 Z" fill="#22c55e" />
          <text class="sign" x="360" y="378" text-anchor="middle">UI thread</text>
          <path d="M404 394 h-80 l-11 11 l11 11 h80 Z" fill="#64748b" />
          <text class="sign" x="362" y="410" text-anchor="middle">pool</text>
          </g>
          <text class="lbl" x="452" y="384">SyncContext</text>
          <text class="sub" x="430" y="404">chỉ continuation về đâu.</text>
          <text class="sub" x="430" y="422">PayoutHub chạy Core: không có</text>
        </a>

        </g>
                <!-- ===== Process Chrome (để thấy CPU là chỗ ngồi chung) ===== -->
        <g v-if="step < 6">
        <rect class="box other" x="672" y="52" width="210" height="190" rx="12" />
        <text class="box-t other-t" x="690" y="78">Process Chrome</text>
        <text class="box-s" x="690" y="98">process khác, thread riêng</text>
        <path d="M700 210 q-7 -11 0 -22 t0 -22 t0 -22 t0 -22" class="strand grey" />
        <path d="M790 210 q-7 -11 0 -22 t0 -22 t0 -22 t0 -22" class="strand grey" />
        <text class="tag" x="716" y="200">T1</text>
        <text class="tag" x="806" y="186">T2</text>
        <text class="cap" x="806" y="204">chờ lượt</text>
        </g>
        <!-- Bước 6: thay Chrome bằng một app WinForms (có SyncContext) để thấy deadlock -->
        <a v-else :href="href('#deadlock')" class="hit">
          <rect class="box wf" x="672" y="52" width="210" height="252" rx="12" />
          <text class="box-t other-t" x="688" y="78">App WinForms</text>
          <text class="box-s" x="688" y="96">có SyncContext</text>
          <path d="M712 214 q-7 -11 0 -22 t0 -22 t0 -22 t0 -22" class="strand red" />
          <text class="tag red" x="690" y="232">UI thread</text>
          <g transform="translate(726 128)">
            <path d="M0 0 h14 l-7 9 l7 9 h-14 l7 -9 Z" fill="#f59e0b" />
            <text class="tiny-l" x="20" y="14">.Result: đứng chờ</text>
            <text class="tiny-l" x="20" y="30">Task #42 xong</text>
          </g>
          <rect x="806" y="176" width="64" height="28" rx="3" class="job" />
          <text class="tiny" x="838" y="194" text-anchor="middle">làm tiếp</text>
          <path d="M804 190 H728" stroke="#ef4444" stroke-width="2.5" stroke-dasharray="5 4" />
          <path d="M722 190 l9 -6 v12 Z" fill="#ef4444" />
          <path d="M758 180 l14 20 M772 180 l-14 20" stroke="#ef4444" stroke-width="3.5" stroke-linecap="round" />
          <text class="cap" x="688" y="250">continuation chỉ được chạy</text>
          <text class="cap" x="688" y="266">trên chính UI thread đó</text>
          <circle class="trap" cx="870" cy="64" r="11" />
          <text class="trap-t" x="870" y="69" text-anchor="middle">!</text>
          <text class="dl" x="688" y="290">hai bên chờ nhau: deadlock</text>
        </a>

        <!-- ===== Đường "đang chạy trên" ===== -->
        <path v-if="step < 3" d="M120 282 V650" class="run hot" />
        <path v-if="step < 6" d="M700 210 V650" class="run" />

        <!-- 6. OS scheduler -->
        <a :href="href('#os-scheduler')" class="hit">
          <circle cx="176" cy="520" r="24" fill="#0f172a" stroke="#94a3b8" stroke-width="2" />
          <rect x="169" y="490" width="14" height="5" rx="2" fill="#94a3b8" />
          <line x1="176" y1="520" x2="176" y2="503" stroke="#f8fafc" stroke-width="3" stroke-linecap="round" />
          <line x1="176" y1="520" x2="188" y2="526" stroke="#f59e0b" stroke-width="3" stroke-linecap="round" />
          <path d="M150 520 h-18" stroke="#f59e0b" stroke-width="3" />
          <path d="M128 520 l9 -6 v12 Z" fill="#f59e0b" />
          <text class="lbl" x="236" y="512">OS scheduler</text>
          <text class="sub" x="214" y="534">đặt thread lên một chỗ trống của CPU,</text>
          <text class="sub" x="214" y="552">mỗi lượt một time slice rồi đổi người</text>
        </a>

        <g v-if="step >= 3" :class="cls(3)">
<!-- 7. IOCP + chờ I/O -->
        <a :href="href('#why-async')" class="hit">
          <g transform="translate(728 476)">
            <path d="M16 2 C7 2 6 11 6 18 L3 26 L29 26 L26 18 C26 11 25 2 16 2 Z" fill="#facc15" stroke="#a16207" stroke-width="1.5" />
            <circle cx="16" cy="29" r="3.5" fill="#a16207" />
          </g>
          <path d="M762 494 H962" class="cable" />
          <text class="cap" x="838" y="484" text-anchor="middle">đang chờ: 0 thread</text>
          <circle class="trap" cx="862" cy="494" r="10" />
          <text class="trap-t" x="862" y="499" text-anchor="middle">!</text>
          <text class="lbl" x="742" y="546">IOCP</text>
          <text class="sub" x="728" y="566">I/O xong thì OS reo chuông</text>
        </a>


        <!-- SQL Server: máy khác -->
        <rect class="box other" x="916" y="420" width="174" height="150" rx="12" />
        <g>
          <rect x="968" y="452" width="66" height="60" fill="#0284c7" />
          <ellipse cx="1001" cy="512" rx="33" ry="9" fill="#0369a1" />
          <ellipse cx="1001" cy="452" rx="33" ry="9" fill="#38bdf8" />
          <path d="M968 472 q33 13 66 0 M968 492 q33 13 66 0" fill="none" stroke="#7dd3fc" stroke-width="1.5" />
        </g>
        <text class="box-t other-t" x="1003" y="542" text-anchor="middle">SQL Server</text>
        <text class="box-s" x="1003" y="560" text-anchor="middle">máy khác</text>

        </g>
        <!-- Đường "báo tin": chuông → hàng đợi của pool, nhảy cầu qua đường của T1 -->
        <g v-if="step >= 5" :class="cls(5)">
        <path d="M728 488 H712 a8 8 0 0 0 -16 0 H275 V133 H178" class="notify" />
        <path d="M172 133 l10 -6 v12 Z" fill="#a78bfa" />
        <text class="cap em" x="470" y="476" text-anchor="middle">continuation vào hàng đợi của pool, thread rảnh nào cũng nhặt</text>
        </g>
        <!-- ===== 8. CPU: chỗ ngồi chung ===== -->
        <a :href="href('#hardware-threads')" class="hit">
          <rect class="box cpu" x="10" y="604" width="890" height="196" rx="14" />
          <text class="box-t" x="30" y="632">CPU</text>
          <text class="box-s" x="140" y="632">chỗ ngồi chung của mọi process</text>
          <g v-for="(s, i) in seats" :key="i">
            <rect :x="s.x - 38" y="650" width="76" height="76" rx="8" :class="['seat', { busy: seatWho(s), api: s.api && seatWho(s) }]" />
            <text :class="['seat-t', { api: s.api && seatWho(s), dim: !seatWho(s) }]" :x="s.x" y="694" text-anchor="middle">{{ seatWho(s) || 'trống' }}</text>
          </g>
          <text class="lbl" x="52" y="764">Logical processor</text>
          <text class="sub" x="210" y="764">1 ô = 1 chỗ chạy code. Máy "8 core 16 thread" có 16 ô, cố định.</text>
          <text class="sub" x="210" y="784">Thread không nằm trong ô: nó được đặt lên, hết lượt thì nhấc ra.</text>
        </a>

      </svg>
    </div>
    <p class="acm-legend">
      <b>Hộp trong hộp</b> = chứa · <b class="l-run">đường đứng</b> = thread đang chạy trên một ô CPU ·
      <b class="l-note">nét đứt tím</b> = báo tin · <span class="dot">!</span> = bẫy hay bị hỏi. Bấm một khái niệm để
      tới mục của nó.
    </p>
  </div>
</template>

<style scoped>
.acm {
  margin: 16px 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  padding: 8px;
}
.acm-scroll {
  overflow-x: auto;
}
.acm-svg {
  display: block;
  width: 100%;
  min-width: 760px;
  height: auto;
}
.acm a,
.acm text {
  text-decoration: none !important;
}
text {
  font-family: var(--vp-font-family-base);
}
.box {
  stroke-width: 1.5;
}
.box.os {
  fill: rgba(148, 163, 184, 0.07);
  stroke: var(--vp-c-text-3);
}
.box.proc {
  fill: var(--vp-c-bg);
  stroke: #3b82f6;
}
.box.other {
  fill: var(--vp-c-bg);
  stroke: var(--vp-c-text-3);
  stroke-dasharray: 6 4;
}
.box.cpu {
  fill: rgba(34, 197, 94, 0.06);
  stroke: #22c55e;
}
.box-t {
  font-size: 18px;
  font-weight: 800;
  fill: var(--vp-c-text-1);
}
.proc-t {
  fill: #60a5fa;
}
.other-t {
  font-size: 15px;
}
.box-s {
  font-size: 13.5px;
  fill: var(--vp-c-text-2);
}
.heap {
  fill: rgba(167, 139, 250, 0.08);
  stroke: #a78bfa;
  stroke-width: 1.5;
  stroke-dasharray: 7 5;
}
.heap-t {
  fill: #a78bfa;
}
.lbl {
  font-size: 17px;
  font-weight: 700;
  fill: var(--vp-c-text-1);
}
.sub {
  font-size: 13.5px;
  fill: var(--vp-c-text-2);
}
.sub.em,
.cap.em {
  fill: #a78bfa;
  font-weight: 600;
}
.cap {
  font-size: 12.5px;
  fill: var(--vp-c-text-2);
}
.job {
  fill: #e2e8f0;
  stroke: #94a3b8;
}
.strand {
  fill: none;
  stroke: #38bdf8;
  stroke-width: 4;
  stroke-linecap: round;
}
.strand.hot {
  stroke: #f97316;
}
.strand.grey {
  stroke: #94a3b8;
}
.tag {
  font-size: 12.5px;
  font-weight: 700;
  fill: var(--vp-c-text-1);
  font-family: var(--vp-font-family-mono);
}
.tag.hot {
  fill: #f97316;
}
.plate {
  fill: #475569;
  stroke: #94a3b8;
  stroke-width: 1.5;
}
.plate.top {
  fill: #64748b;
}
.code {
  font-family: var(--vp-font-family-mono);
  font-size: 14px;
  font-weight: 700;
  fill: #0f172a;
}
.code.sm {
  font-size: 12px;
  font-weight: 600;
  fill: var(--vp-c-text-1);
}
.tiny {
  font-size: 12.5px;
  fill: #334155;
}
.link {
  stroke: #94a3b8;
  stroke-width: 2.5;
}
.st {
  fill: var(--vp-c-bg-soft);
  stroke: #94a3b8;
  stroke-width: 2;
}
.st.cur {
  fill: #a78bfa;
  stroke: #7c3aed;
}
.st-n {
  font-size: 15px;
  font-weight: 700;
  fill: var(--vp-c-text-1);
}
.locals {
  fill: var(--vp-c-default-soft);
  stroke: #94a3b8;
}
.sign {
  font-size: 12.5px;
  font-weight: 700;
  fill: #fff;
}
.run {
  fill: none;
  stroke: #94a3b8;
  stroke-width: 4;
}
.run.hot {
  stroke: #f97316;
}
.notify {
  fill: none;
  stroke: #a78bfa;
  stroke-width: 2.5;
  stroke-dasharray: 7 5;
}
.cable {
  stroke: #64748b;
  stroke-width: 4;
  stroke-dasharray: 2 6;
  stroke-linecap: round;
}
.seat {
  fill: #334155;
  stroke: #64748b;
  stroke-width: 2;
}
.seat.busy {
  stroke: #94a3b8;
}
.seat.api {
  stroke: #f97316;
  stroke-width: 3;
}
.seat-t {
  font-size: 16px;
  font-weight: 800;
  fill: #e2e8f0;
  font-family: var(--vp-font-family-mono);
}
.seat-t.api {
  fill: #fb923c;
}
.seat-t.dim {
  font-size: 13px;
  font-weight: 400;
  fill: #94a3b8;
}
.num {
  fill: var(--vp-c-brand-1);
}
.num-t {
  font-size: 15px;
  font-weight: 800;
  fill: #fff;
}
.trap {
  fill: #dc2626;
}
.trap-t {
  font-size: 14px;
  font-weight: 800;
  fill: #fff;
}
.hit {
  cursor: pointer;
}
.hit:hover .lbl {
  fill: var(--vp-c-brand-1);
}
.dl {
  font-size: 13px;
  font-weight: 700;
  fill: #ef4444;
}
.box.wf {
  fill: var(--vp-c-bg);
  stroke: #ef4444;
  stroke-width: 2;
}
.strand.red {
  stroke: #ef4444;
}
.tag.red {
  fill: #ef4444;
}
.tiny-l {
  font-size: 12.5px;
  fill: var(--vp-c-text-1);
}
.old {
  opacity: 0.35;
}
.acm-steps {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 4px 4px 8px;
}
.acm-btn {
  padding: 4px 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  font-size: 13.5px;
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg);
}
.acm-btn.done {
  color: var(--vp-c-text-1);
}
.acm-btn.on {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}
.acm-cap {
  margin: 0 8px 8px;
  min-height: 3em;
  font-size: 15px;
  line-height: 1.55;
}
.acm-legend {
  margin: 6px 8px 2px;
  font-size: 14px;
  color: var(--vp-c-text-2);
}
.l-run {
  color: #f97316;
}
.l-note {
  color: #a78bfa;
}
.dot {
  display: inline-block;
  width: 18px;
  height: 18px;
  line-height: 18px;
  text-align: center;
  border-radius: 50%;
  background: #dc2626;
  color: #fff;
  font-weight: 800;
  font-size: 12px;
}
</style>
