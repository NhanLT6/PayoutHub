<script setup lang="ts">
// Bản đồ khái niệm đầu trang runtime/async: mọi khái niệm của trang có MỘT chỗ trên một bức tranh căn bếp.
// Khu bếp chung (máy chủ): ban quản lý = OS kernel, dãy bếp lò dùng chung = CPU (logical processor),
// mỗi nhà hàng = một process. Trong nhà hàng PayoutHub.Api: đội đầu bếp = thread pool (mỗi đầu bếp = thread,
// túi tạp dề = stack riêng), thanh ray phiếu = hàng đợi của pool, kệ chung = heap (phiếu Task, khay state machine,
// dòng "làm tiếp" = continuation), tờ ghi chú trên ray = SynchronizationContext. Kho SQL Server là nhà khác,
// nhân viên riêng; hàng về thì chuông IOCP reo.
// Cùng ẩn dụ với runtime/async-flow#kitchen (đầu bếp = thread, bếp lò = core, nồi có chuông = I/O async).
// Mỗi vật bấm được, nhảy tới mục giải thích. Dấu ! đỏ = bẫy hay bị hỏi.
import { withBase } from 'vitepress'

const href = (h: string) => (h.startsWith('#') ? h : withBase(h))

// Đầu bếp ngồi chờ trên ghế của đội (thread pool).
const bench = [
  { name: 'W1', x: 58 },
  { name: 'W3', x: 122 },
  { name: 'W4', x: 186 },
]

// 8 bếp lò vẽ ra (máy thật có 16). Ai đang đứng ở lò: đầu bếp của nhà hàng nào.
const stoves = [
  { who: 'Chrome', color: '#9ca3af' },
  { who: 'W2', color: 'var(--ph-api)', api: true },
  { who: 'SQL', color: '#b45309' },
  { who: '', color: '' },
  { who: 'Rider', color: '#9ca3af' },
  { who: 'W5', color: 'var(--ph-api)', api: true },
  { who: 'SQL', color: '#b45309' },
  { who: '', color: '' },
]
const stoveX = (i: number) => 60 + i * 115
</script>

<template>
  <div class="acm">
    <div class="acm-scroll">
      <svg
        class="acm-svg"
        viewBox="0 0 1000 740"
        role="img"
        aria-label="Bản đồ khái niệm async vẽ như một khu bếp: OS là ban quản lý, CPU là dãy bếp lò, thread là đầu bếp, Task là phiếu order trên kệ heap"
      >
        <defs>
          <!-- Đầu bếp: màu áo lấy từ color của <use>. -->
          <symbol id="acm-chef" viewBox="0 0 40 62" overflow="visible">
            <rect x="8" y="31" width="24" height="29" rx="9" fill="currentColor" />
            <rect x="14" y="35" width="12" height="22" rx="2" fill="#fff" />
            <rect x="16" y="47" width="8" height="5" rx="1" fill="none" stroke="#9ca3af" stroke-width="1.2" />
            <circle cx="20" cy="23" r="8" fill="#f1c27d" />
            <rect x="12" y="9" width="16" height="7" fill="#fff" stroke="#d1d5db" stroke-width="0.8" />
            <circle cx="13" cy="9" r="5.5" fill="#fff" stroke="#d1d5db" stroke-width="0.8" />
            <circle cx="20" cy="5.5" r="6" fill="#fff" stroke="#d1d5db" stroke-width="0.8" />
            <circle cx="27" cy="9" r="5.5" fill="#fff" stroke="#d1d5db" stroke-width="0.8" />
            <rect x="12.6" y="9" width="14.8" height="6" fill="#fff" />
          </symbol>
          <!-- Bếp lò có lửa. -->
          <symbol id="acm-stove" viewBox="0 0 70 52">
            <rect x="0" y="16" width="70" height="36" rx="5" fill="#4b5563" />
            <rect x="-2" y="12" width="74" height="8" rx="3" fill="#374151" />
            <circle cx="16" cy="36" r="3" fill="#9ca3af" />
            <circle cx="54" cy="36" r="3" fill="#9ca3af" />
            <rect x="26" y="28" width="18" height="16" rx="2" fill="#1f2937" />
          </symbol>
          <symbol id="acm-flame" viewBox="0 0 30 22">
            <path d="M15 0 C20 7 26 9 24 16 C22 21 8 21 6 16 C4 10 11 9 15 0 Z" fill="#f97316" />
            <path d="M15 8 C18 11 20 13 19 16 C18 19 12 19 11 16 C10 13 13 12 15 8 Z" fill="#fde047" />
          </symbol>
          <!-- Phiếu order kẹp trên ray. -->
          <symbol id="acm-ticket" viewBox="0 0 40 52">
            <rect x="1" y="5" width="38" height="46" rx="2" fill="#fffdf5" stroke="#9ca3af" />
            <rect x="14" y="0" width="12" height="8" rx="1.5" fill="#6b7280" />
            <line x1="7" y1="18" x2="33" y2="18" stroke="#9ca3af" stroke-width="2" />
            <line x1="7" y1="26" x2="28" y2="26" stroke="#cbd5e1" stroke-width="2" />
            <line x1="7" y1="34" x2="31" y2="34" stroke="#cbd5e1" stroke-width="2" />
          </symbol>
        </defs>

        <!-- ============ Tầng 1: ban quản lý = OS kernel ============ -->
        <rect class="zone os" x="10" y="10" width="980" height="108" rx="12" />
        <text class="zone-t" x="28" y="38">OS kernel</text>
        <text class="zone-s" x="28" y="58">ban quản lý cả khu bếp</text>
        <text class="zone-s" x="28" y="76">biết từng đầu bếp, không biết phiếu</text>

        <!-- OS scheduler: người cầm bảng phân lò -->
        <a :href="href('#os-scheduler')" class="hit">
          <g transform="translate(330 22)">
            <circle cx="20" cy="16" r="9" fill="#f1c27d" />
            <rect x="7" y="27" width="26" height="40" rx="9" fill="#475569" />
            <path d="M20 28 L17 40 L20 46 L23 40 Z" fill="#dc2626" />
            <rect x="30" y="34" width="22" height="28" rx="2" fill="#fef3c7" stroke="#92400e" />
            <line x1="34" y1="42" x2="48" y2="42" stroke="#92400e" stroke-width="1.5" />
            <line x1="34" y1="48" x2="48" y2="48" stroke="#92400e" stroke-width="1.5" />
            <line x1="34" y1="54" x2="44" y2="54" stroke="#92400e" stroke-width="1.5" />
          </g>
          <text class="lbl" x="400" y="54">OS scheduler</text>
          <text class="sub" x="400" y="73">xếp đầu bếp lên lò,</text>
          <text class="sub" x="400" y="90">mỗi lượt một time slice</text>
        </a>

        <!-- IOCP: chuông báo hàng về -->
        <a :href="href('#why-async')" class="hit">
          <g transform="translate(640 26)">
            <path d="M22 4 C10 4 8 16 8 26 L4 36 L40 36 L36 26 C36 16 34 4 22 4 Z" fill="#facc15" stroke="#a16207" stroke-width="1.5" />
            <circle cx="22" cy="40" r="4.5" fill="#a16207" />
            <path d="M-4 14 Q-8 22 -4 30 M48 14 Q52 22 48 30" fill="none" stroke="#a16207" stroke-width="2" />
          </g>
          <text class="lbl" x="706" y="54">IOCP</text>
          <text class="sub" x="706" y="73">chuông reo khi hàng</text>
          <text class="sub" x="706" y="90">từ kho về (I/O xong)</text>
        </a>

        <!-- ============ Tầng 2: nhà hàng PayoutHub.Api = process ============ -->
        <rect class="zone proc" x="10" y="132" width="760" height="362" rx="12" />
        <!-- mái hiên sọc -->
        <g>
          <rect x="10" y="132" width="760" height="22" rx="6" fill="var(--ph-api)" />
          <path
            v-for="i in 19"
            :key="i"
            :d="`M${10 + (i - 1) * 40} 154 q20 16 40 0 Z`"
            :fill="i % 2 ? 'var(--ph-api)' : '#fff'"
          />
        </g>
        <text class="zone-t" x="28" y="190">Process PayoutHub.Api</text>
        <text class="zone-s" x="28" y="210">một nhà hàng trong khu</text>

        <!-- Đội đầu bếp = thread pool -->
        <a :href="href('#thread-pool')" class="hit">
          <g v-for="c in bench" :key="c.name">
            <use href="#acm-chef" :x="c.x" y="232" width="56" height="87" :style="{ color: 'var(--ph-api)' }" />
          </g>
          <rect x="44" y="306" width="212" height="11" rx="3" fill="#a16207" />
          <rect x="54" y="317" width="8" height="24" fill="#a16207" />
          <rect x="238" y="317" width="8" height="24" fill="#a16207" />
          <text v-for="c in bench" :key="'t' + c.name" class="tag" :x="c.x + 28" y="358" text-anchor="middle">{{ c.name }}</text>
          <text class="lbl" x="44" y="392">Thread pool</text>
          <text class="sub" x="44" y="411">đội đầu bếp của nhà hàng,</text>
          <text class="sub" x="44" y="428">rảnh thì ngồi ghế chờ phiếu</text>
        </a>
        <!-- callout: thread + stack -->
        <a :href="href('#os-scheduler')" class="hit">
          <text class="lbl small" x="44" y="460">Thread = 1 đầu bếp</text>
          <text class="sub" x="44" y="478">túi tạp dề = stack riêng của nó</text>
        </a>

        <!-- Thanh ray phiếu = hàng đợi của pool + tờ ghi chú SynchronizationContext -->
        <a :href="href('#thread-pool')" class="hit">
          <rect x="300" y="228" width="190" height="7" rx="3" fill="#6b7280" />
          <use href="#acm-ticket" x="318" y="232" width="34" height="44" />
          <use href="#acm-ticket" x="362" y="232" width="34" height="44" />
          <path d="M478 252 l-16 -8 v16 Z" fill="#6b7280" />
          <text class="lbl small" x="300" y="300">Hàng đợi của pool</text>
          <text class="sub" x="300" y="318">ray phiếu chờ đầu bếp nhặt</text>
        </a>
        <a :href="href('#configureawait')" class="hit">
          <g transform="rotate(-4 470 190)">
            <rect x="412" y="164" width="118" height="54" fill="#fde68a" stroke="#ca8a04" />
            <text class="note" x="471" y="186" text-anchor="middle">phiếu làm tiếp</text>
            <text class="note" x="471" y="205" text-anchor="middle">về bếp trưởng!</text>
          </g>
          <text class="lbl small" x="548" y="182">SynchronizationContext</text>
          <text class="sub" x="548" y="201">tờ dặn phiếu phải về đâu</text>
          <text class="sub" x="548" y="218">WinForms, Framework: có</text>
          <text class="sub" x="548" y="235">ASP.NET Core: không có</text>
        </a>
        <a :href="href('#deadlock')" class="hit">
          <circle class="trap" cx="412" cy="164" r="11" />
          <text class="trap-t" x="412" y="169" text-anchor="middle">!</text>
        </a>

        <!-- Kệ chung = heap -->
        <rect x="300" y="352" width="455" height="9" rx="3" fill="#a16207" />
        <rect x="300" y="474" width="455" height="9" rx="3" fill="#a16207" />
        <rect x="300" y="352" width="7" height="131" fill="#a16207" />
        <rect x="748" y="352" width="7" height="131" fill="#a16207" />
        <text class="lbl" x="300" y="342">Heap</text>
        <text class="sub" x="348" y="342">kệ chung: object nằm đây, cả bếp lấy được</text>

        <!-- Task = phiếu order -->
        <a :href="href('#task-vs-thread')" class="hit">
          <use href="#acm-ticket" x="318" y="374" width="60" height="80" />
          <text class="tag ink" x="348" y="424" text-anchor="middle">#42</text>
          <text class="lbl small" x="390" y="394">Task</text>
          <text class="sub" x="390" y="413">phiếu việc #42:</text>
          <text class="sub" x="390" y="430">chờ / xong / lỗi</text>
          <circle class="trap" cx="376" cy="376" r="11" />
          <text class="trap-t" x="376" y="381" text-anchor="middle">!</text>
        </a>

        <!-- State machine = khay đồ dở + continuation -->
        <a :href="href('#how-await-works')" class="hit">
          <rect x="500" y="404" width="96" height="32" rx="6" fill="#d6d3d1" stroke="#78716c" />
          <circle cx="518" cy="415" r="7" fill="#22c55e" />
          <circle cx="537" cy="417" r="6" fill="#ef4444" />
          <rect x="550" y="411" width="16" height="10" rx="2" fill="#f59e0b" />
          <circle cx="579" cy="416" r="6" fill="#a855f7" />
          <rect x="520" y="380" width="56" height="20" rx="3" fill="#fff" stroke="#78716c" />
          <text class="tag ink" x="548" y="395" text-anchor="middle">bước 2</text>
          <text class="lbl small" x="610" y="394">State machine</text>
          <text class="sub" x="610" y="413">khay đồ nấu dở:</text>
          <text class="sub" x="610" y="430">biến local + bước</text>
          <text class="sub em" x="500" y="462">continuation = "làm tiếp bước 3"</text>
        </a>

        <!-- ============ Kho SQL Server = process khác ============ -->
        <a :href="href('#why-async')" class="hit">
          <rect class="zone sql" x="784" y="132" width="206" height="362" rx="12" />
          <path d="M810 260 L887 214 L964 260 Z" fill="#b45309" />
          <rect x="818" y="260" width="138" height="80" fill="#fcd34d" stroke="#b45309" />
          <rect x="860" y="290" width="54" height="50" fill="#92400e" />
          <rect x="826" y="270" width="26" height="20" fill="#fff7ed" stroke="#b45309" />
          <rect x="922" y="270" width="26" height="20" fill="#fff7ed" stroke="#b45309" />
          <use href="#acm-chef" x="918" y="300" width="28" height="44" :style="{ color: '#b45309' }" />
          <text class="zone-t" x="800" y="160">Kho SQL Server</text>
          <text class="zone-s" x="800" y="180">nhà khác, nhân viên riêng</text>
          <text class="sub" x="800" y="372">trong lúc kho soạn hàng,</text>
          <text class="sub" x="800" y="389">không đầu bếp nào của</text>
          <text class="sub" x="800" y="406">PayoutHub đứng chờ</text>
          <circle class="trap" cx="964" cy="214" r="11" />
          <text class="trap-t" x="964" y="219" text-anchor="middle">!</text>
        </a>

        <!-- ============ Tầng 3: dãy bếp lò = CPU ============ -->
        <a :href="href('#hardware-threads')" class="hit">
          <rect class="zone cpu" x="10" y="508" width="980" height="224" rx="12" />
          <text class="zone-t" x="28" y="536">CPU: dãy bếp lò dùng chung</text>
          <text class="zone-s" x="300" y="536">1 lò = 1 logical processor. Máy "8 core 16 thread" có 16 lò, cố định;</text>
          <text class="zone-s" x="300" y="555">đầu bếp của mọi nhà hàng thay nhau đứng lò (máy thật: hàng nghìn thread chờ lượt)</text>
          <g v-for="(s, i) in stoves" :key="i">
            <use v-if="s.who" href="#acm-chef" :x="stoveX(i) + 7" y="572" width="56" height="87" :style="{ color: s.color }" />
            <use href="#acm-stove" :x="stoveX(i)" y="640" width="70" height="52" />
            <use v-if="s.who" href="#acm-flame" :x="stoveX(i) + 20" y="634" width="30" height="22" />
            <text :class="['tag', { api: s.api, dim: !s.who }]" :x="stoveX(i) + 35" y="716" text-anchor="middle">{{ s.who || 'trống' }}</text>
          </g>
        </a>
      </svg>
    </div>
    <p class="acm-legend">
      Bấm vào từng thứ để tới mục giải thích. Áo xanh = đầu bếp của PayoutHub.Api. Dấu
      <span class="dot">!</span> = bẫy hay bị hỏi: Task không phải thread · <code>.Result</code> cộng tờ dặn = deadlock ·
      chờ kho thì không ai đứng chờ.
    </p>
  </div>
</template>

<style scoped>
.acm {
  --ph-api: #2563eb;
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
.zone {
  stroke-width: 1.5;
}
.zone.os {
  fill: var(--vp-c-default-soft);
  stroke: var(--vp-c-text-3);
}
.zone.proc {
  fill: var(--vp-c-bg);
  stroke: #2563eb;
}
.zone.sql {
  fill: var(--vp-c-bg);
  stroke: #b45309;
  stroke-dasharray: 6 4;
}
.zone.cpu {
  fill: var(--vp-c-default-soft);
  stroke: var(--vp-c-text-3);
}
text {
  font-family: var(--vp-font-family-base);
}
.zone-t {
  font-size: 19px;
  font-weight: 700;
  fill: var(--vp-c-text-1);
}
.zone-s {
  font-size: 14px;
  fill: var(--vp-c-text-2);
}
.lbl {
  font-size: 17px;
  font-weight: 700;
  fill: var(--vp-c-text-1);
}
.lbl.small {
  font-size: 16px;
}
.sub {
  font-size: 13.5px;
  fill: var(--vp-c-text-2);
}
.sub.em {
  fill: #7c3aed;
  font-weight: 600;
}
.tag {
  font-size: 13px;
  font-weight: 700;
  fill: var(--vp-c-text-1);
  font-family: var(--vp-font-family-mono);
}
.tag.ink {
  fill: #1f2937;
}
.tag.api {
  fill: #2563eb;
}
.tag.dim {
  fill: var(--vp-c-text-3);
  font-weight: 400;
}
.note {
  font-size: 13px;
  font-weight: 700;
  fill: #713f12;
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
  text-decoration: none;
}
.acm a,
.acm text {
  text-decoration: none !important;
}
.hit:hover .lbl,
.hit:hover .zone-t {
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
