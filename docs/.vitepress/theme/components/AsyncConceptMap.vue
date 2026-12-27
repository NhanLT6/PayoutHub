<script setup lang="ts">
// Bản đồ khái niệm đầu trang runtime/async. Mỗi khái niệm một hình vẽ chính nó (chip, chồng stack, đồng hồ
// scheduler, bể pool, phiếu Task, sơ đồ state, biển chỉ đường), xếp theo 3 tầng thật: phần cứng, OS, process .NET.
// Số 1 → 8 = thứ tự đọc, theo hình chữ Z từng tầng (trên xuống, trái sang phải). Bấm một khái niệm để tới mục của nó.
// Dấu ! đỏ = bẫy hay bị hỏi.
import { withBase } from 'vitepress'

const href = (h: string) => (h.startsWith('#') ? h : withBase(h))

interface Num {
  n: number
  x: number
  y: number
}
// Toạ độ vòng số.
const nums: Num[] = [
  { n: 1, x: 44, y: 78 },
  { n: 2, x: 44, y: 212 },
  { n: 3, x: 364, y: 212 },
  { n: 4, x: 684, y: 212 },
  { n: 5, x: 44, y: 432 },
  { n: 6, x: 372, y: 476 },
  { n: 7, x: 560, y: 476 },
  { n: 8, x: 806, y: 476 },
]

// Lưới 4 × 4 logical processor trong chip; ô sáng = đang chạy một thread.
const lps = Array.from({ length: 16 }, (_, i) => ({
  x: 96 + (i % 4) * 17,
  y: 46 + Math.floor(i / 4) * 17,
  on: [0, 2, 5, 6, 9, 15].includes(i),
}))
</script>

<template>
  <div class="acm">
    <div class="acm-scroll">
      <svg class="acm-svg" viewBox="0 0 1000 770" role="img" aria-label="Bản đồ khái niệm async: 3 tầng phần cứng, OS, process .NET; 8 khái niệm đánh số theo thứ tự đọc">
        <!-- ===== Tầng 1: phần cứng ===== -->
        <rect class="acm-band" x="10" y="10" width="980" height="132" rx="12" />
        <text class="band-t" x="976" y="34" text-anchor="end">Phần cứng</text>

        <a :href="href('#hardware-threads')" class="hit">
          <g>
            <line v-for="i in 5" :key="'pt' + i" :x1="88 + i * 14" y1="30" :x2="88 + i * 14" y2="38" class="pin" />
            <line v-for="i in 5" :key="'pb' + i" :x1="88 + i * 14" y1="118" :x2="88 + i * 14" y2="126" class="pin" />
            <line v-for="i in 5" :key="'pl' + i" x1="76" :y1="36 + i * 14" x2="84" :y2="36 + i * 14" class="pin" />
            <line v-for="i in 5" :key="'pr' + i" x1="166" :y1="36 + i * 14" x2="174" :y2="36 + i * 14" class="pin" />
            <rect x="84" y="38" width="82" height="80" rx="8" fill="#334155" />
            <rect v-for="(c, i) in lps" :key="i" :x="c.x" :y="c.y" width="12" height="12" rx="2" :fill="c.on ? '#22c55e' : '#64748b'" />
          </g>
          <text class="lbl" x="196" y="62">Logical processor</text>
          <text class="sub" x="196" y="84">CPU "8 core 16 thread" = 16 chỗ chạy code</text>
          <text class="sub" x="196" y="104">trong cùng một tích tắc. Số này cố định.</text>
        </a>
        <text class="hint" x="976" y="96" text-anchor="end">Đọc theo số 1 → 8:</text>
        <text class="hint" x="976" y="116" text-anchor="end">từng tầng, trái sang phải</text>

        <!-- ===== Tầng 2: OS ===== -->
        <rect class="acm-band" x="10" y="152" width="980" height="200" rx="12" />
        <text class="band-t" x="976" y="176" text-anchor="end">OS kernel</text>

        <!-- 2. Thread + stack -->
        <a :href="href('#os-scheduler')" class="hit">
          <path d="M80 200 q12 -14 24 0 t24 0 t24 0 t24 0" class="strand" />
          <path d="M176 200 l-10 -7 v14 Z" fill="#38bdf8" />
          <g>
            <ellipse cx="128" cy="262" rx="40" ry="8" class="plate" />
            <ellipse cx="128" cy="248" rx="40" ry="8" class="plate" />
            <ellipse cx="128" cy="234" rx="40" ry="8" class="plate top" />
          </g>
          <text class="cap" x="128" y="290" text-anchor="middle">stack riêng</text>
          <text class="lbl" x="44" y="318">Thread</text>
          <text class="sub" x="44" y="338">một luồng chạy code, OS quản lý</text>
        </a>

        <!-- 3. OS scheduler -->
        <a :href="href('#os-scheduler')" class="hit">
          <path d="M470 196 a48 48 0 0 1 44 28" fill="none" class="arrow" />
          <path d="M518 226 l-12 -2 l8 -10 Z" fill="#f59e0b" />
          <path d="M470 292 a48 48 0 0 1 -44 -28" fill="none" class="arrow" />
          <path d="M422 262 l12 2 l-8 10 Z" fill="#f59e0b" />
          <circle cx="470" cy="244" r="32" fill="#0f172a" stroke="#94a3b8" stroke-width="2" />
          <line x1="470" y1="244" x2="470" y2="222" stroke="#f8fafc" stroke-width="3" stroke-linecap="round" />
          <line x1="470" y1="244" x2="486" y2="252" stroke="#f59e0b" stroke-width="3" stroke-linecap="round" />
          <rect x="462" y="200" width="16" height="6" rx="2" fill="#94a3b8" />
          <text class="lbl" x="364" y="318">OS scheduler</text>
          <text class="sub" x="364" y="338">xếp thread lên CPU, mỗi lượt 1 time slice</text>
        </a>

        <!-- 4. I/O: socket tới SQL Server + chuông IOCP -->
        <a :href="href('#why-async')" class="hit">
          <rect x="716" y="226" width="34" height="30" rx="4" fill="#64748b" />
          <rect x="722" y="214" width="6" height="14" fill="#cbd5e1" />
          <rect x="738" y="214" width="6" height="14" fill="#cbd5e1" />
          <path d="M733 256 v14 q0 12 14 12 h34" fill="none" stroke="#64748b" stroke-width="5" />
          <path d="M781 282 h30" class="dash" />
          <g>
            <rect x="834" y="216" width="68" height="62" fill="#0284c7" />
            <ellipse cx="868" cy="278" rx="34" ry="10" fill="#0369a1" />
            <ellipse cx="868" cy="216" rx="34" ry="10" fill="#38bdf8" />
            <path d="M834 236 q34 14 68 0 M834 256 q34 14 68 0" fill="none" stroke="#7dd3fc" stroke-width="1.5" />
          </g>
          <text class="cap" x="868" y="304" text-anchor="middle">SQL Server</text>
          <g transform="translate(780 196)">
            <path d="M16 2 C7 2 6 11 6 18 L3 26 L29 26 L26 18 C26 11 25 2 16 2 Z" fill="#facc15" stroke="#a16207" stroke-width="1.5" />
            <circle cx="16" cy="29" r="3.5" fill="#a16207" />
          </g>
          <text class="cap" x="796" y="248" text-anchor="middle">IOCP</text>
          <text class="lbl" x="684" y="318">I/O và IOCP</text>
          <text class="sub" x="684" y="338">chờ DB: 0 thread; xong thì OS báo chuông</text>
          <circle class="trap" cx="756" cy="216" r="11" />
          <text class="trap-t" x="756" y="221" text-anchor="middle">!</text>
        </a>

        <!-- ===== Tầng 3: process .NET ===== -->
        <rect class="acm-band proc" x="10" y="362" width="980" height="398" rx="12" />
        <text class="band-t" x="976" y="386" text-anchor="end">Process .NET (PayoutHub.Api)</text>

        <!-- 5. Thread pool: bể chứa các thread + hàng đợi việc -->
        <a :href="href('#thread-pool')" class="hit">
          <path d="M70 540 L92 640 L246 640 L268 540 Z" fill="#1e3a8a" stroke="#60a5fa" stroke-width="2" />
          <path d="M74 556 q16 -8 32 0 t32 0 t32 0 t32 0 t32 0 t30 0 L262 560 L246 640 L92 640 Z" fill="#2563eb" opacity="0.7" />
          <path v-for="(x, i) in [110, 146, 182, 218]" :key="i" :d="`M${x} 618 q-8 -12 0 -24 t0 -24 t0 -24 t0 -24`" class="strand" />
          <path d="M110 522 l-6 10 h12 Z M146 522 l-6 10 h12 Z M182 522 l-6 10 h12 Z M218 522 l-6 10 h12 Z" fill="#38bdf8" />
          <g>
            <rect x="96" y="452" width="26" height="20" rx="3" class="job" />
            <rect x="130" y="452" width="26" height="20" rx="3" class="job" />
            <rect x="164" y="452" width="26" height="20" rx="3" class="job" />
            <path d="M200 462 h40 v54" fill="none" stroke="#94a3b8" stroke-width="2.5" />
            <path d="M240 520 l-6 -10 h12 Z" fill="#94a3b8" />
          </g>
          <text class="cap" x="96" y="444">hàng đợi việc</text>
          <text class="lbl" x="44" y="676">Thread pool</text>
          <text class="sub" x="44" y="696">nhóm thread dùng lại, nằm trong process;</text>
          <text class="sub" x="44" y="716">việc xếp hàng chờ một thread rảnh</text>
        </a>

        <!-- Vùng heap -->
        <path d="M352 438 Q360 412 420 414 L940 414 Q982 414 978 450 L978 724 Q978 748 948 748 L384 748 Q352 748 352 720 Z" class="heap" />
        <text class="lbl heap-t" x="372" y="440">Heap</text>
        <text class="sub" x="426" y="440">object sống ở đây; thread nào cũng đọc được</text>

        <!-- 6. Task: phiếu kết quả có 3 trạng thái -->
        <a :href="href('#task-vs-thread')" class="hit">
          <rect x="392" y="500" width="112" height="114" rx="6" fill="#f8fafc" stroke="#94a3b8" />
          <text class="code" x="406" y="524">Task</text>
          <g transform="translate(406 538)">
            <path d="M0 0 h16 l-8 10 l8 10 h-16 l8 -10 Z" fill="#f59e0b" />
            <text class="tiny" x="24" y="15">chưa xong</text>
          </g>
          <g transform="translate(406 564)">
            <path d="M2 10 l5 6 l10 -13" fill="none" stroke="#16a34a" stroke-width="3.5" stroke-linecap="round" />
            <text class="tiny" x="24" y="15">xong</text>
          </g>
          <g transform="translate(406 590)">
            <path d="M3 3 l12 12 M15 3 l-12 12" stroke="#dc2626" stroke-width="3.5" stroke-linecap="round" />
            <text class="tiny" x="24" y="15">lỗi</text>
          </g>
          <text class="lbl" x="372" y="652">Task</text>
          <text class="sub" x="372" y="672">object hứa kết quả sau,</text>
          <text class="sub" x="372" y="692">không phải thread</text>
          <circle class="trap" cx="504" cy="500" r="11" />
          <text class="trap-t" x="504" y="505" text-anchor="middle">!</text>
        </a>

        <!-- 7. State machine + continuation -->
        <a :href="href('#how-await-works')" class="hit">
          <circle cx="596" cy="530" r="18" class="st" />
          <circle cx="666" cy="530" r="18" class="st cur" />
          <circle cx="736" cy="530" r="18" class="st" />
          <text class="st-n" x="596" y="536" text-anchor="middle">0</text>
          <text class="st-n" x="666" y="536" text-anchor="middle">1</text>
          <text class="st-n" x="736" y="536" text-anchor="middle">2</text>
          <path d="M615 530 h28 M685 530 h28" stroke="#94a3b8" stroke-width="2.5" />
          <path d="M647 530 l-8 -5 v10 Z M717 530 l-8 -5 v10 Z" fill="#94a3b8" />
          <path d="M666 500 v-14 h14 l-5 6 l5 6 h-14" fill="#ef4444" stroke="#ef4444" stroke-width="1.5" />
          <text class="cap" x="666" y="572" text-anchor="middle">đang dừng ở state 1</text>
          <rect x="596" y="584" width="140" height="26" rx="4" class="locals" />
          <text class="code sm" x="666" y="602" text-anchor="middle">id = 42, payout</text>
          <text class="lbl" x="560" y="652">State machine</text>
          <text class="sub" x="560" y="672">method async cất dở:</text>
          <text class="sub" x="560" y="692">biến local + state đang dừng</text>
          <text class="sub em" x="560" y="716">continuation = chạy tiếp</text>
          <text class="sub em" x="560" y="734">từ state đã lưu</text>
        </a>

        <!-- 8. SynchronizationContext: biển chỉ continuation chạy ở đâu -->
        <a :href="href('#configureawait')" class="hit">
          <rect x="866" y="500" width="6" height="118" fill="#a8a29e" />
          <path d="M836 512 h104 l14 13 l-14 13 h-104 Z" fill="#22c55e" />
          <text class="sign" x="884" y="530" text-anchor="middle">UI thread</text>
          <path d="M902 552 h-104 l-14 13 l14 13 h104 Z" fill="#64748b" />
          <text class="sign" x="852" y="570" text-anchor="middle">thread pool</text>
          <ellipse cx="869" cy="620" rx="24" ry="5" fill="#57534e" />
          <text class="lbl" x="806" y="652">SyncContext</text>
          <text class="sub" x="806" y="672">chỉ continuation về đâu</text>
          <text class="sub" x="806" y="692">UI, Framework: có</text>
          <text class="sub" x="806" y="712">ASP.NET Core: không</text>
          <circle class="trap" cx="954" cy="512" r="11" />
          <text class="trap-t" x="954" y="517" text-anchor="middle">!</text>
        </a>

        <!-- Đường đọc + vòng số -->
        <g v-for="p in nums" :key="p.n">
          <circle :cx="p.x" :cy="p.y" r="15" class="num" />
          <text :x="p.x" :y="p.y + 6" class="num-t" text-anchor="middle">{{ p.n }}</text>
        </g>
      </svg>
    </div>
    <p class="acm-legend">
      Bấm một khái niệm để tới mục của nó. Dấu <span class="dot">!</span> = bẫy hay bị hỏi: chờ I/O không giữ thread
      nào · Task không phải thread · <code>.Result</code> khi có SyncContext = deadlock.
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
  min-width: 720px;
  height: auto;
}
.acm a,
.acm text {
  text-decoration: none !important;
}
text {
  font-family: var(--vp-font-family-base);
}
.acm-band {
  fill: rgba(148, 163, 184, 0.1);
  stroke: var(--vp-c-divider);
}
.acm-band.proc {
  fill: var(--vp-c-bg);
  stroke: #3b82f6;
  stroke-width: 1.5;
}
.band-t {
  font-size: 15px;
  font-weight: 700;
  fill: var(--vp-c-text-3);
  letter-spacing: 0.5px;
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
  font-size: 18px;
  font-weight: 700;
  fill: var(--vp-c-text-1);
}
.sub {
  font-size: 14px;
  fill: var(--vp-c-text-2);
}
.sub.em {
  fill: #a78bfa;
  font-weight: 600;
}
.cap {
  font-size: 13px;
  fill: var(--vp-c-text-2);
}
.hint {
  font-size: 14px;
  font-weight: 600;
  fill: var(--vp-c-brand-1);
}
.pin {
  stroke: #94a3b8;
  stroke-width: 3;
}
.strand {
  fill: none;
  stroke: #38bdf8;
  stroke-width: 4;
  stroke-linecap: round;
}
.plate {
  fill: #475569;
  stroke: #94a3b8;
  stroke-width: 1.5;
}
.plate.top {
  fill: #64748b;
}
.arrow {
  stroke: #f59e0b;
  stroke-width: 3;
}
.dash {
  stroke: #64748b;
  stroke-width: 3;
  stroke-dasharray: 5 4;
}
.job {
  fill: #e2e8f0;
  stroke: #94a3b8;
}
.code {
  font-family: var(--vp-font-family-mono);
  font-size: 15px;
  font-weight: 700;
  fill: #0f172a;
}
.code.sm {
  font-size: 12px;
  font-weight: 600;
  fill: var(--vp-c-text-1);
}
.tiny {
  font-size: 13px;
  fill: #334155;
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
  font-size: 16px;
  font-weight: 700;
  fill: var(--vp-c-text-1);
}
.locals {
  fill: var(--vp-c-default-soft);
  stroke: #94a3b8;
}
.sign {
  font-size: 13px;
  font-weight: 700;
  fill: #fff;
}
.read {
  fill: none;
  stroke: var(--vp-c-brand-1);
  stroke-width: 2;
  stroke-dasharray: 2 6;
  stroke-linecap: round;
  opacity: 0.6;
}
.num {
  fill: var(--vp-c-brand-1);
}
.num-t {
  font-size: 17px;
  font-weight: 800;
  fill: #fff;
}
.trap {
  fill: #dc2626;
}
.trap-t {
  font-size: 15px;
  font-weight: 800;
  fill: #fff;
}
.hit {
  cursor: pointer;
}
.hit:hover .lbl {
  fill: var(--vp-c-brand-1);
}
.acm-legend {
  margin: 6px 8px 2px;
  font-size: 14px;
  color: var(--vp-c-text-2);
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
