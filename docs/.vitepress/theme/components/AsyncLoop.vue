<script setup lang="ts">
// Vòng đời một request async (runtime/async#concept-map). Mỗi mũi tên một nghĩa, mang một động từ:
// - Thread chỉ đi qua lại giữa Thread pool và CPU (cặp mũi tên ngang trên cùng).
// - Dữ liệu: await cất đồ dở xuống heap; Task từ heap đưa cho caller.
// - I/O: await gửi query sang SQL; SQL xong thì chuông IOCP; chuông đẩy continuation về hàng đợi của pool.
// Màu tím = "đồ dở của #42" (state machine trên heap và phiếu continuation trong hàng đợi là cùng một việc).
// Nút "Bước" đổi trạng thái thật của từng vật (ai ngồi CPU, ai trong pool, Task ⏳/✓).
import { computed, ref } from 'vue'

const steps = [
  { h: '#thread-pool', d: 'Request #42 nằm trong **hàng đợi** của thread pool. Thread rảnh **W2** nhặt nó lên và được ngồi vào CPU.' },
  { h: '#os-scheduler', d: 'W2 chạy code của bạn tới `await db.SaveChangesAsync()`; query được gửi sang SQL Server.' },
  { h: '#how-await-works', d: 'Method chưa xong mà W2 sắp rời đi, nên chỗ đang dừng (ngay tại await) và biến local được **cất vào state machine trên heap**.' },
  { h: '#task-vs-thread', d: 'Caller nhận một **Task ⏳ chưa xong**: Task là kết quả hứa trước, nằm trên heap, **không phải thread**. W2 **về pool**; CPU chuyển cho W3 làm việc khác.' },
  { h: '#why-async', d: 'SQL đang chạy query mà **không thread nào của app đứng chờ**. DB xong thì OS reo chuông (**IOCP**).' },
  { h: '#how-await-works', d: 'Chuông đẩy phần code sau `await` (**continuation**) của #42 vào hàng đợi, như một việc mới. Phiếu này trỏ tới đồ dở trên heap (cùng màu tím).' },
  { h: '#configureawait', d: 'Thread rảnh nào cũng nhặt được, lần này là **W5**, không phải W2. W5 lấy đồ dở trên heap, chạy tiếp phần sau await tới hết method: **Task ✓**, caller nhận kết quả.' },
  { h: '#how-await-works', d: '**Gộp lại:** thread chỉ đi qua lại **pool ⇄ CPU**; đồ dở của method nằm trên **heap**; I/O báo về bằng **chuông** rồi thành một việc mới trong hàng đợi. W2 chạy phần trước `await`, W5 chạy phần sau.' },
]
const step = ref(1)
const md = (t: string) => t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>')
const on = (k: number) => step.value === k || (k === 1 && step.value === 7) || step.value === 8
const S = computed(() => step.value === 8) // bước tổng kết: hiện mọi đường cùng lúc

// Ai đang ngồi CPU, ai nằm trong pool.
const cpu = computed(() => (step.value <= 3 ? 'W2' : step.value >= 7 ? 'W5' : 'W3')) // bước 4–6: W3 nhặt một việc khác trong hàng đợi
const pool = computed(() => {
  if (step.value <= 3) return ['W3', 'W5']
  if (step.value <= 6) return ['W2', 'W5']
  return ['W2', 'W3'] // W3 xong request khác, về pool
})
const color = (t: string) => ({ W2: '#f97316', W5: '#ec4899', W3: '#38bdf8' })[t] ?? '#38bdf8'
const smState = computed(() => (step.value === 7 ? 2 : 1))
</script>

<template>
  <div class="al">
    <div class="al-steps">
      <button v-for="(s, i) in steps" :key="i" :class="['al-btn', { on: step === i + 1 }]" @click="step = i + 1">
        {{ i === steps.length - 1 ? 'Tổng kết' : 'Bước ' + (i + 1) }}
      </button>
    </div>
    <p class="al-cap">
      <span v-html="md(steps[step - 1].d)" />
      <a class="al-more" :href="steps[step - 1].h">Chi tiết ↓</a>
    </p>
    <div class="al-scroll">
      <svg class="al-svg" viewBox="0 0 1000 640" role="img" aria-label="Vòng đời một request async: thread đi giữa thread pool và CPU, await cất đồ dở lên heap và trả Task cho caller, query sang SQL, IOCP đẩy continuation về hàng đợi, thread khác chạy tiếp">
        <!-- ===== Thread pool: 2 ngăn ===== -->
        <rect class="blk pool" x="40" y="40" width="290" height="230" rx="14" />
        <text class="lbl" x="60" y="68">Thread pool</text>
        <text class="sub" x="60" y="98">hàng đợi việc</text>
        <rect class="slot" x="60" y="108" width="250" height="40" rx="6" />
        <rect x="72" y="116" width="34" height="24" rx="3" class="job" />
        <rect v-if="step < 4 || step === 7" x="114" y="116" width="34" height="24" rx="3" class="job" />
        <g v-if="step === 1 || step === 7">
          <!-- việc vừa được nhặt: chỗ trống -->
          <rect x="160" y="116" width="66" height="24" rx="3" class="job gone" />
          <text class="tag dimt" x="193" y="133" text-anchor="middle">{{ step === 1 ? '#42' : 'tiếp' }}</text>
        </g>
        <g v-if="step === 6 || S">
          <rect x="160" y="114" width="118" height="28" rx="4" class="job cont" />
          <text class="tag cont-t" x="219" y="133" text-anchor="middle">tiếp #42</text>
        </g>
        <text class="sub" x="60" y="174">thread rảnh</text>
        <path d="M60 184 L74 256 L296 256 L310 184 Z" class="basin" />
        <g v-for="(t, i) in pool" :key="t">
          <path :d="`M${110 + i * 60} 248 q-7 -10 0 -20 t0 -20 t0 -20`" class="strand" :style="{ stroke: color(t) }" />
          <text class="tag" :x="130 + i * 60" y="228" :style="{ fill: color(t) }">{{ t }}</text>
        </g>

        <!-- ===== CPU ===== -->
        <rect class="blk" x="620" y="40" width="200" height="214" rx="14" />
        <text class="lbl" x="640" y="68">CPU</text>
        <rect x="706" y="104" width="86" height="86" rx="10" fill="#334155" />
        <rect x="722" y="120" width="54" height="54" rx="4" fill="#22c55e" />
        <template v-if="!S">
          <path d="M676 196 q-8 -12 0 -24 t0 -24 t0 -24 t0 -24" class="strand big" :style="{ stroke: color(cpu) }" />
          <text class="tag big" x="676" y="222" text-anchor="middle" :style="{ fill: color(cpu) }">{{ cpu }}</text>
          <text class="sub" x="640" y="242">{{ cpu === 'W3' ? 'W3 chạy request khác' : cpu + ' chạy code của #42' }}</text>
        </template>
        <template v-else>
          <path d="M656 196 q-8 -12 0 -24 t0 -24 t0 -24 t0 -24" class="strand big" :style="{ stroke: color('W2') }" />
          <path d="M688 196 q-8 -12 0 -24 t0 -24 t0 -24 t0 -24" class="strand big" :style="{ stroke: color('W5') }" />
          <text class="tag" x="656" y="222" text-anchor="middle" :style="{ fill: color('W2') }">W2</text>
          <text class="tag" x="688" y="222" text-anchor="middle" :style="{ fill: color('W5') }">W5</text>
          <text class="sub" x="640" y="242">W2 phần trước, W5 phần sau</text>
        </template>

        <!-- Mũi tên 1 (và 7): pool → CPU, thread nhặt việc -->
        <g :class="['ar', { on: on(1) }]">
          <path d="M336 118 H606" class="line" />
          <path d="M614 118 l-14 -8 v16 Z" class="head" />
          <text class="verb" x="470" y="104" text-anchor="middle">{{ S ? 'W2 nhặt #42 · W5 nhặt tiếp' : step === 7 ? 'W5 nhặt continuation' : 'W2 nhặt #42' }}</text>
          <template v-if="S"><g class="nb"><circle cx="450" cy="118" r="14" /><text x="450" y="123" text-anchor="middle">1</text></g><g class="nb"><circle cx="490" cy="118" r="14" /><text x="490" y="123" text-anchor="middle">7</text></g></template>
          <g v-else class="nb"><circle cx="470" cy="118" r="14" /><text x="470" y="123" text-anchor="middle">{{ step === 7 ? 7 : 1 }}</text></g>
        </g>
        <!-- Mũi tên 4: CPU → pool, thread về pool -->
        <g :class="['ar', { on: on(4) }]">
          <path d="M614 196 H344" class="line" />
          <path d="M336 196 l14 -8 v16 Z" class="head" />
          <text class="verb" x="470" y="228" text-anchor="middle">W2 về pool</text>
          <g class="nb"><circle cx="470" cy="196" r="14" /><text x="470" y="201" text-anchor="middle">4</text></g>
        </g>

        <!-- ===== await ===== -->
        <g :class="['ar', { on: on(2) }]">
          <path d="M720 256 V304" class="line" />
          <path d="M720 312 l-8 -14 h16 Z" class="head" />
          <text class="verb" x="742" y="286">chạy tới await</text>
          <g class="nb"><circle cx="720" cy="280" r="14" /><text x="720" y="285" text-anchor="middle">2</text></g>
        </g>
        <rect :class="['codecard', { on: on(2) || on(3) }]" x="560" y="316" width="300" height="40" rx="8" />
        <text class="code" x="578" y="342">await db.SaveChangesAsync()</text>

        <!-- ===== SQL Server + chuông IOCP ===== -->
        <g :class="['ar', { on: on(2) }]">
          <path d="M862 336 H888" class="line thin" />
          <path d="M896 336 l-12 -7 v14 Z" class="head" />
        </g>
        <text class="sub" x="900" y="304">gửi query</text>
        <rect x="904" y="316" width="64" height="54" fill="#0284c7" />
        <ellipse cx="936" cy="370" rx="32" ry="9" fill="#0369a1" />
        <ellipse cx="936" cy="316" rx="32" ry="9" fill="#38bdf8" />
        <text class="lbl sm" x="936" y="398" text-anchor="middle">SQL Server</text>
        <text v-if="step >= 2" class="sub warn" x="936" y="416" text-anchor="middle">{{ step <= 4 ? 'đang chạy query' : 'xong' }}</text>
        <g :class="['ar', { on: on(5) }]">
          <path d="M936 424 V474" class="line dash" />
          <path d="M936 482 l-8 -14 h16 Z" class="head" />
          <text class="verb" x="914" y="456" text-anchor="end">DB xong</text>
          <g class="nb"><circle cx="936" cy="449" r="14" /><text x="936" y="454" text-anchor="middle">5</text></g>
        </g>
        <g transform="translate(918 486)">
          <path d="M18 2 C8 2 7 12 7 20 L3 29 L33 29 L29 20 C29 12 28 2 18 2 Z" fill="#facc15" stroke="#a16207" stroke-width="1.5" />
          <circle cx="18" cy="33" r="4" fill="#a16207" />
        </g>
        <text class="lbl sm" x="936" y="544" text-anchor="middle">IOCP</text>
        <text class="sub" x="936" y="562" text-anchor="middle">OS reo chuông</text>

        <!-- Mũi tên 6: chuông → hàng đợi của pool (đi vòng dưới cùng rồi lên mép trái) -->
        <g :class="['ar', { on: on(6) }]">
          <path d="M918 506 H860 V604 H20 V128 H44" class="line dash" />
          <path d="M54 128 l-14 -8 v16 Z" class="head" />
          <text class="verb" x="470" y="630" text-anchor="middle">đẩy continuation vào hàng đợi</text>
          <g class="nb"><circle cx="470" cy="604" r="14" /><text x="470" y="609" text-anchor="middle">6</text></g>
        </g>
        <text v-if="step >= 5" class="sub warn" x="690" y="590" text-anchor="middle">
          {{ step === 5 ? 'lúc này: 0 thread của app đang chờ DB' : S ? 'trong lúc chờ DB: 0 thread của app chờ' : '' }}
        </text>

        <!-- ===== Heap: state machine (tím) + Task ===== -->
        <g :class="['ar', { on: on(3) }]">
          <path d="M640 358 L604 404" class="line" />
          <path d="M598 412 l3 -16 l12 9 Z" class="head" />
          <text class="verb" x="646" y="400">cất đồ dở</text>
          <g class="nb"><circle cx="622" cy="381" r="14" /><text x="622" y="386" text-anchor="middle">3</text></g>
        </g>
        <rect class="blk heap" x="330" y="414" width="290" height="140" rx="14" />
        <text class="lbl" x="350" y="442">Heap</text>
        <text class="sub" x="604" y="442" text-anchor="end">không thuộc thread nào</text>
        <g v-if="step >= 3">
          <rect x="348" y="456" width="134" height="84" rx="8" class="sm-box" />
          <rect x="356" y="466" width="56" height="26" rx="5" class="part done" />
          <text class="part-t" x="384" y="484" text-anchor="middle">trước</text>
          <rect x="418" y="466" width="56" height="26" rx="5" :class="['part', { run: step >= 7 }]" />
          <text class="part-t" x="446" y="484" text-anchor="middle">sau</text>
          <path v-if="step < 7" d="M415 460 v-10 h12 l-4 5 l4 5 h-12" fill="#ef4444" />
          <text class="tiny" x="415" y="512" text-anchor="middle">id=42, payout</text>
          <text class="tiny dim" x="415" y="530" text-anchor="middle">state machine</text>
        </g>
        <g v-if="step >= 4">
          <rect x="498" y="462" width="106" height="60" rx="6" fill="#f8fafc" stroke="#94a3b8" />
          <text class="code ink" x="512" y="486">Task</text>
          <text :class="['task-s', step >= 7 ? 'ok' : 'wait']" x="512" y="508">{{ step >= 7 ? '✓ xong' : '⏳ chưa xong' }}</text>
        </g>

        <!-- Bước 6–7: phiếu continuation trỏ tới đồ dở trên heap -->
        <g v-if="step === 6 || S" class="ar on">
          <path d="M280 128 H400 V448" class="line thin purple" />
          <path d="M400 456 l-7 -12 h14 Z" class="head purple" />
          <text class="verb sm purple" x="392" y="330" text-anchor="end">trỏ tới</text>
          <text class="verb sm purple" x="392" y="348" text-anchor="end">đồ dở</text>
        </g>
        <!-- Bước 7: W5 lấy lại đồ dở từ heap -->
        <g v-if="step >= 7" class="ar on">
          <path d="M440 412 V300 H650 V284" class="line purple" />
          <path d="M650 274 l-8 14 h16 Z" class="head purple" />
          <text class="verb purple" x="452" y="352">W5 lấy đồ dở,</text>
          <text class="verb purple" x="452" y="372">chạy tiếp</text>
          <g class="nb"><circle cx="545" cy="300" r="14" /><text x="545" y="305" text-anchor="middle">7</text></g>
        </g>

        <!-- ===== Caller ===== -->
        <g v-if="step >= 4" :class="['ar', { on: step === 4 || step >= 7 }]">
          <path d="M496 548 V578 H242" class="line thin" />
          <path d="M234 578 l14 -8 v16 Z" class="head" />
          <text class="verb sm" x="320" y="570" text-anchor="middle">{{ step >= 7 ? 'kết quả' : 'Task ⏳' }}</text>
        </g>
        <rect class="blk" x="50" y="470" width="180" height="120" rx="12" />
        <text class="lbl" x="66" y="500">Caller</text>
        <text class="sub" x="66" y="524">vd ASP.NET Core</text>
        <text class="sub" x="66" y="546">{{ step < 4 ? 'đã gọi method' : step >= 7 ? 'chạy tiếp trên W5,' : 'cũng await Task này' }}</text>
        <text v-if="step >= 7" class="sub" x="66" y="566">trả response</text>
      </svg>
    </div>
    <p class="al-legend">
      <span class="k-thread">Đường cong màu</span> = thread (W2 cam, W5 hồng, W3 xanh) ·
      <span class="k-purple">tím</span> = đồ dở của #42 · nét đứt = báo tin (I/O xong): không thread nào của app ngồi chờ trên đó.
    </p>
  </div>
</template>

<style scoped>
.al {
  margin: 16px 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  padding: 8px;
}
.al-scroll {
  overflow-x: auto;
}
.al-svg {
  display: block;
  width: 100%;
  min-width: 680px;
  height: auto;
}
.al-steps {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 4px 4px 8px;
}
.al-btn {
  padding: 4px 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  font-size: 14px;
  font-weight: 600;
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg);
}
.al-btn.on {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}
.al-cap {
  margin: 0 8px 4px;
  min-height: 3em;
  font-size: 15px;
  line-height: 1.55;
}
.al-more {
  margin-left: 6px;
  font-weight: 600;
  white-space: nowrap;
}
.al-legend {
  margin: 4px 8px 2px;
  font-size: 13.5px;
  color: var(--vp-c-text-2);
}
.k-thread {
  color: #f97316;
  font-weight: 700;
}
.k-purple {
  color: #a78bfa;
  font-weight: 700;
}
text {
  font-family: var(--vp-font-family-base);
}
.blk {
  fill: var(--vp-c-bg);
  stroke: var(--vp-c-divider);
  stroke-width: 1.5;
}
.blk.pool {
  stroke: #3b82f6;
}
.blk.heap {
  fill: rgba(167, 139, 250, 0.08);
  stroke: #a78bfa;
}
.slot {
  fill: var(--vp-c-bg-soft);
  stroke: var(--vp-c-divider);
}
.basin {
  fill: #1e3a8a;
  stroke: #60a5fa;
  stroke-width: 2;
}
.lbl {
  font-size: 18px;
  font-weight: 700;
  fill: var(--vp-c-text-1);
}
.lbl.sm {
  font-size: 15px;
}
.sub {
  font-size: 14px;
  fill: var(--vp-c-text-2);
}
.sub.warn {
  fill: #38bdf8;
  font-weight: 600;
}
.job {
  fill: #e2e8f0;
  stroke: #94a3b8;
}
.job.gone {
  fill: none;
  stroke: var(--vp-c-divider);
}
.job.cont {
  fill: #a78bfa;
  stroke: #7c3aed;
  stroke-width: 2;
}
.tag {
  font-size: 13px;
  font-weight: 700;
  font-family: var(--vp-font-family-mono);
}
.tag.big {
  font-size: 16px;
}
.dimt {
  fill: var(--vp-c-text-3);
}
.cont-t {
  fill: #fff;
}
.strand {
  fill: none;
  stroke-width: 4;
  stroke-linecap: round;
}
.strand.big {
  stroke-width: 5;
}
.line {
  fill: none;
  stroke: #64748b;
  stroke-width: 4;
}
.line.thin {
  stroke-width: 3;
}
.line.dash {
  stroke-dasharray: 8 6;
}
.head {
  fill: #64748b;
}
.verb {
  font-size: 15px;
  font-weight: 600;
  fill: var(--vp-c-text-2);
}
.verb.sm {
  font-size: 13.5px;
}
.ar.on .line {
  stroke: var(--vp-c-brand-1);
  stroke-width: 6;
}
.ar.on .head {
  fill: var(--vp-c-brand-1);
}
.ar.on .verb {
  fill: var(--vp-c-brand-1);
  font-weight: 800;
}
.nb circle {
  fill: #475569;
  stroke: var(--vp-c-bg-soft);
  stroke-width: 3;
}
.nb text {
  font-size: 15px;
  font-weight: 800;
  fill: #fff;
}
.ar.on .nb circle {
  fill: var(--vp-c-brand-1);
}
.ar.on .line.purple,
.line.purple {
  stroke: #a78bfa;
}
.ar.on .head.purple {
  fill: #a78bfa;
}
.ar.on .verb.purple {
  fill: #a78bfa;
}
.codecard {
  fill: #0f172a;
  stroke: #475569;
  stroke-width: 1.5;
}
.codecard.on {
  stroke: var(--vp-c-brand-1);
  stroke-width: 3;
}
.code {
  font-family: var(--vp-font-family-mono);
  font-size: 15px;
  font-weight: 700;
  fill: #c4b5fd;
}
.code.ink {
  fill: #0f172a;
}
.part {
  fill: var(--vp-c-bg-soft);
  stroke: #94a3b8;
}
.part.done {
  fill: #475569;
}
.part.run {
  fill: #a78bfa;
  stroke: #7c3aed;
}
.part-t {
  font-size: 12.5px;
  font-weight: 700;
  fill: var(--vp-c-text-1);
}
.sm-box {
  fill: rgba(167, 139, 250, 0.18);
  stroke: #a78bfa;
  stroke-width: 2;
}
.stc {
  fill: var(--vp-c-bg-soft);
  stroke: #94a3b8;
  stroke-width: 2;
}
.stc.cur {
  fill: #a78bfa;
  stroke: #7c3aed;
}
.stn {
  font-size: 13px;
  font-weight: 700;
  fill: var(--vp-c-text-1);
}
.tiny {
  font-size: 12.5px;
  fill: var(--vp-c-text-1);
  font-family: var(--vp-font-family-mono);
}
.tiny.dim {
  fill: var(--vp-c-text-2);
  font-family: var(--vp-font-family-base);
}
.task-s {
  font-size: 13px;
  font-weight: 700;
}
.task-s.wait {
  fill: #b45309;
}
.task-s.ok {
  fill: #16a34a;
}
</style>
