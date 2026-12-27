<script setup lang="ts">
// Vòng đời một request async (runtime/async#concept-map): một vòng tròn khép kín, mỗi mũi tên mang một động từ.
// Các vật (hàng đợi, thread, await, heap + Task, pool, chuông IOCP) đứng đúng chỗ chúng tham gia trên vòng;
// SQL Server ở giữa, nối bằng 2 nan hoa (gửi query, kết quả về). Nút "Bước" làm sáng từng mũi tên một.
// Bước 7 là vòng thứ hai: W5 (không phải W2) nhặt continuation, chạy tiếp, Task xong.
import { computed, ref } from 'vue'

const C = { x: 500, y: 360 }
const R = 200
const pt = (deg: number, r = R) => {
  const a = (deg * Math.PI) / 180
  return { x: C.x + r * Math.sin(a), y: C.y - r * Math.cos(a) }
}

const steps = [
  { h: '#thread-pool', d: 'Request 42 là một việc nằm trong **hàng đợi** của thread pool. Một thread đang rảnh, **W2**, nhặt nó lên.' },
  { h: '#os-scheduler', d: 'OS cho W2 ngồi lên CPU. W2 chạy code của bạn tới `await db.SaveChangesAsync()`, gửi query sang SQL Server.' },
  { h: '#how-await-works', d: 'Method chưa xong mà W2 sắp rời đi, nên biến local và "đang dừng ở state 1" được **cất vào state machine trên heap**.' },
  { h: '#task-vs-thread', d: 'Caller nhận về một **Task** "chưa xong" (Task là kết quả hứa trước, không phải thread). W2 **nhả ra**, quay về pool.' },
  { h: '#why-async', d: 'Trong lúc SQL chạy query, **không thread nào của app đứng chờ**: CPU đã cho thread khác, W2 nằm trong pool. DB xong thì OS reo chuông.' },
  { h: '#how-await-works', d: 'Chuông (**IOCP**) đẩy phần code sau `await` (**continuation**) của #42 vào hàng đợi, như một việc mới.' },
  { h: '#configureawait', d: 'Thread rảnh nào cũng nhặt được, lần này là **W5**, không phải W2. W5 lấy đồ dở trên heap, chạy tiếp state 2 tới hết method: **Task ✓**, caller nhận kết quả. (App có SyncContext thì bước này bị bắt về một thread cố định.)' },
]
const step = ref(1)
const md = (t: string) => t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>')

// 6 trạm trên vòng (góc tính từ đỉnh, theo chiều kim đồng hồ) và 6 mũi tên nối chúng.
const st = { queue: 0, thread: 60, await: 120, heap: 180, pool: 240, bell: 300 }
const arrows = [
  { from: 0, verb: 'nhặt việc' },
  { from: 60, verb: 'chạy tới await' },
  { from: 120, verb: 'cất đồ dở' },
  { from: 180, verb: 'trả Task, nhả thread' },
  { from: 300, verb: 'đẩy continuation' },
]
const arcPath = (from: number) => {
  const a = pt(from + 15)
  const b = pt(from + 45)
  return `M${a.x} ${a.y} A${R} ${R} 0 0 1 ${b.x} ${b.y}`
}
const head = (from: number) => {
  const b = pt(from + 45)
  return `translate(${b.x} ${b.y}) rotate(${from + 45})`
}
// Mũi tên nào sáng ở bước nào (bước 7 = vòng thứ hai, lại là mũi tên 1).
// Mũi tên trên vòng: 0..3 = bước 1..4, 4 (bell → hàng đợi) = bước 6. Bước 5 là nan hoa SQL → chuông.
const activeArrow = computed(() => ({ 1: 0, 2: 1, 3: 2, 4: 3, 6: 4, 7: 0 })[step.value] ?? -1)
const verbAt = (i: number) => pt(arrows[i].from + 30, 132)
const stepNo = (i: number) => (i === 0 && step.value === 7 ? 7 : i === 4 ? 6 : i + 1)
const taskDone = computed(() => step.value === 7)
const smState = computed(() => (step.value === 7 ? 2 : 1))
const w2InPool = computed(() => step.value >= 4)
const onCpu = computed(() => (step.value <= 3 ? 'W2' : step.value === 7 ? 'W5' : ''))
const P = (k: keyof typeof st) => pt(st[k])
</script>

<template>
  <div class="al">
    <div class="al-steps">
      <button
        v-for="(s, i) in steps"
        :key="i"
        :class="['al-btn', { on: step === i + 1 }]"
        @click="step = i + 1"
      >
        Bước {{ i + 1 }}
      </button>
    </div>
    <p class="al-cap">
      <span v-html="md(steps[step - 1].d)" />
      <a class="al-more" :href="steps[step - 1].h">Chi tiết ↓</a>
    </p>
    <div class="al-scroll">
      <svg class="al-svg" viewBox="0 80 1000 600" role="img" aria-label="Vòng đời một request async: hàng đợi, thread chạy code, await, cất đồ dở lên heap và trả Task, thread về pool, IOCP reo, continuation vào hàng đợi">
        <!-- Vòng -->
                <g v-for="(a, i) in arrows" :key="i" :class="{ act: activeArrow === i }">
          <path :d="arcPath(a.from)" :class="['arc', { dash: a.dash }]" />
          <path :transform="head(a.from)" d="M4 0 l-14 -8 v16 Z" class="arc-h" />
          <text class="verb-n" :x="verbAt(i).x" :y="verbAt(i).y - 4" text-anchor="middle">{{ stepNo(i) }}</text>
          <text class="verb" :x="verbAt(i).x" :y="verbAt(i).y + 16" text-anchor="middle">{{ i === 0 && step === 7 ? 'W5 nhặt' : a.verb }}</text>
        </g>

        <!-- Giữa vòng: SQL Server (máy khác). Mạch I/O riêng: await → SQL → chuông, không có thread nào trên đường này. -->
        <g :class="['spk', { on: step === 2 }]">
          <path :d="`M${P('await').x - 6} ${P('await').y - 18} L${C.x + 48} ${(C.y - 34) + 10}`" class="spoke" />
          <path :transform="`translate(${C.x + 44} ${(C.y - 34) + 8}) rotate(208)`" d="M0 0 l-12 -7 v14 Z" class="spoke-h" />
          <text class="spk-t" x="630" y="428" text-anchor="middle">gửi query</text>
        </g>
        <g :class="['spk', { on: step === 5 }]">
          <path :d="`M${C.x - 46} ${(C.y - 34) - 22} L${P('bell').x + 26} ${P('bell').y + 18}`" class="spoke dash" />
          <path :transform="`translate(${P('bell').x + 26} ${P('bell').y + 18}) rotate(211)`" d="M0 0 l-12 -7 v14 Z" class="spoke-h" />
          <text class="spk-t" :x="C.x - 112" :y="(C.y - 34) - 30" text-anchor="middle"><tspan class="n">5</tspan> DB xong</text>
        </g>
        <rect :x="C.x - 30" :y="(C.y - 34) - 34" width="60" height="56" fill="#0284c7" />
        <ellipse :cx="C.x" :cy="(C.y - 34) + 22" rx="30" ry="9" fill="#0369a1" />
        <ellipse :cx="C.x" :cy="(C.y - 34) - 34" rx="30" ry="9" fill="#38bdf8" />
        <text class="lbl" :x="C.x" :y="(C.y - 34) + 54" text-anchor="middle">SQL Server</text>
        <text :class="['sub', { warn: step >= 2 && step <= 5 }]" :x="C.x" :y="(C.y - 34) + 72" text-anchor="middle">{{ step >= 2 && step <= 5 ? 'đang chạy query' : 'máy khác' }}</text>
        <text v-if="step >= 2 && step <= 5" class="sub warn" :x="C.x" :y="(C.y - 34) + 90" text-anchor="middle">0 thread của app chờ</text>

        <!-- Trạm 1: hàng đợi. Việc rời hàng khi được nhặt. -->
        <g :transform="`translate(${P('queue').x} ${P('queue').y})`">
          <rect x="-58" y="-14" width="30" height="24" rx="3" class="job" />
          <rect x="28" y="-14" width="30" height="24" rx="3" class="job" />
          <g v-if="step === 1 || step === 6">
            <rect x="-22" y="-14" width="44" height="24" rx="3" class="job hot" />
            <text class="tag ink" x="0" y="3" text-anchor="middle">{{ step === 1 ? '#42' : 'tiếp' }}</text>
          </g>
        </g>
        <text class="lbl" :x="P('queue').x" y="112" text-anchor="middle">Hàng đợi của pool</text>
        <text class="sub" :x="P('queue').x" y="130" text-anchor="middle">{{ step === 6 ? 'continuation của #42 chờ được nhặt' : step === 1 ? 'request #42 chờ được nhặt' : ' ' }}</text>

        <!-- Trạm 2: CPU. Ai đang ngồi đổi theo bước. -->
        <g :transform="`translate(${P('thread').x} ${P('thread').y})`">
          <rect x="6" y="-14" width="34" height="34" rx="5" fill="#334155" />
          <rect x="13" y="-7" width="20" height="20" rx="2" :fill="onCpu ? '#22c55e' : '#64748b'" />
          <template v-if="onCpu">
            <path d="M-8 26 q-7 -11 0 -22 t0 -22 t0 -22" :class="['strand', onCpu === 'W5' ? 'w5' : 'hot']" />
            <text :class="['tag', onCpu === 'W5' ? 'w5' : 'hot']" x="-8" y="44" text-anchor="middle">{{ onCpu }}</text>
          </template>
        </g>
        <text class="lbl" :x="P('thread').x + 56" :y="P('thread').y - 6">CPU</text>
        <text class="sub" :x="P('thread').x + 56" :y="P('thread').y + 14">{{ onCpu ? onCpu + ' đang chạy code' : 'không còn W2: thread khác dùng' }}</text>

        <!-- Trạm 3: await -->
        <g :transform="`translate(${P('await').x} ${P('await').y})`">
          <rect x="-4" y="-16" width="104" height="30" rx="5" class="codecard" />
          <text class="code" x="8" y="4">await …</text>
        </g>
        <text class="lbl" :x="P('await').x + 112" :y="P('await').y - 2">Gặp await</text>
        <text class="sub" :x="P('await').x + 112" :y="P('await').y + 18">query đã gửi đi</text>

        <!-- Trạm 4: heap. State machine có từ bước 3, Task từ bước 4. -->
        <g :transform="`translate(${P('heap').x} ${P('heap').y})`">
          <rect x="-128" y="-30" width="256" height="74" rx="12" class="heap-bg" />
          <rect x="-128" y="-30" width="256" height="74" rx="12" class="heap" />
          <g v-if="step >= 3">
            <g v-for="n in 3" :key="n">
              <circle :cx="-104 + (n - 1) * 30" cy="-6" r="11" :class="['stc', { cur: n - 1 === smState }]" />
              <text :x="-104 + (n - 1) * 30" y="-1" class="stn" text-anchor="middle">{{ n - 1 }}</text>
            </g>
            <rect x="-116" y="12" width="104" height="22" rx="4" class="chip" />
            <text class="tiny" x="-64" y="27" text-anchor="middle">id=42, payout</text>
          </g>
          <g v-if="step >= 4">
            <rect x="16" y="-20" width="104" height="44" rx="5" fill="#f8fafc" stroke="#94a3b8" />
            <text class="code ink" x="26" y="-2">Task</text>
            <text :class="['task-s', taskDone ? 'ok' : 'wait']" x="26" y="17">{{ taskDone ? '✓ xong' : '⏳ chưa xong' }}</text>
          </g>
        </g>
        <text class="lbl" :x="P('heap').x" :y="P('heap').y + 70" text-anchor="middle">Heap</text>
        <text class="sub" :x="P('heap').x" :y="P('heap').y + 90" text-anchor="middle">{{ step === 7 ? 'W5 lấy lại đồ dở ở đây, chạy tiếp state 2' : 'đồ dở (state + biến local) cất ở đây, không thuộc thread nào' }}</text>

        <!-- Caller: nhận Task chưa xong ở bước 4, nhận kết quả ở bước 7 -->
        <g v-if="step >= 4" :class="{ dim: step > 4 && step < 7 }">
          <path :d="`M${P('heap').x + 128} ${P('heap').y + 6} H${P('heap').x + 196}`" class="give" />
          <path :transform="`translate(${P('heap').x + 200} ${P('heap').y + 6})`" d="M0 0 l-12 -7 v14 Z" fill="#94a3b8" />
          <text class="lbl" :x="P('heap').x + 210" :y="P('heap').y + 2">Caller</text>
          <text class="sub" :x="P('heap').x + 210" :y="P('heap').y + 22">{{ step === 7 ? 'nhận kết quả, trả response' : 'cầm Task chưa xong' }}</text>
        </g>

        <!-- Trạm 5: pool. W5 (hồng) ở sẵn trong pool tới bước 6; W2 (cam) về pool từ bước 4. -->
        <g :transform="`translate(${P('pool').x} ${P('pool').y})`">
          <path d="M-44 -18 L-34 26 L34 26 L44 -18 Z" fill="#1e3a8a" stroke="#60a5fa" stroke-width="2" />
          <path v-if="w2InPool" d="M-20 20 q-6 -9 0 -18 t0 -18" class="strand hot" />
          <path d="M0 20 q-6 -9 0 -18 t0 -18" class="strand" />
          <path v-if="step < 7" d="M20 20 q-6 -9 0 -18 t0 -18" class="strand w5" />
          <text v-if="w2InPool" class="tag hot" x="-20" y="42" text-anchor="middle">W2</text>
          <text v-if="step < 7" class="tag w5" x="22" y="42" text-anchor="middle">W5</text>
        </g>
        <text class="lbl" :x="P('pool').x - 60" :y="P('pool').y - 2" text-anchor="end">Thread pool</text>
        <text class="sub" :x="P('pool').x - 60" :y="P('pool').y + 18" text-anchor="end">{{ w2InPool ? 'W2 về đây, rảnh nhận việc khác' : 'thread rảnh chờ việc' }}</text>

        <!-- Trạm 6: chuông IOCP -->
        <g :transform="`translate(${P('bell').x - 16} ${P('bell').y - 18})`">
          <path d="M16 2 C7 2 6 11 6 18 L3 26 L29 26 L26 18 C26 11 25 2 16 2 Z" fill="#facc15" stroke="#a16207" stroke-width="1.5" />
          <circle cx="16" cy="29" r="3.5" fill="#a16207" />
        </g>
        <text class="lbl" :x="P('bell').x - 30" :y="P('bell').y - 6" text-anchor="end">IOCP reo</text>
        <text class="sub" :x="P('bell').x - 30" :y="P('bell').y + 14" text-anchor="end">OS reo khi DB trả kết quả</text>
      </svg>
    </div>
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
  min-width: 640px;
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
text {
  font-family: var(--vp-font-family-base);
}
.ring {
  fill: none;
  stroke: var(--vp-c-divider);
  stroke-width: 2;
}
.arc {
  fill: none;
  stroke: #64748b;
  stroke-width: 5;
}
.arc.dash {
  stroke-dasharray: 8 7;
}
.arc-h {
  fill: #64748b;
}
.act .arc {
  stroke: var(--vp-c-brand-1);
  stroke-width: 8;
}
.act .arc-h {
  fill: var(--vp-c-brand-1);
}
.verb-n {
  font-size: 15px;
  font-weight: 800;
  fill: var(--vp-c-text-3);
}
.verb {
  font-size: 15px;
  font-weight: 600;
  fill: var(--vp-c-text-2);
}
.act .verb,
.act .verb-n {
  fill: var(--vp-c-brand-1);
  font-weight: 800;
}
.spoke {
  stroke: #64748b;
  stroke-width: 3;
}
.spoke.dash {
  stroke-dasharray: 6 5;
}
.act2 .spoke {
  stroke: #38bdf8;
}
.lbl {
  font-size: 17px;
  font-weight: 700;
  fill: var(--vp-c-text-1);
}
.sub {
  font-size: 14px;
  fill: var(--vp-c-text-2);
}
.job {
  fill: #e2e8f0;
  stroke: #94a3b8;
}
.job.hot {
  fill: #fde68a;
  stroke: #f59e0b;
  stroke-width: 2;
}
.tag {
  font-size: 13px;
  font-weight: 700;
  font-family: var(--vp-font-family-mono);
  fill: var(--vp-c-text-1);
}
.tag.ink,
.code.ink {
  fill: #0f172a;
}
.tag.hot {
  fill: #f97316;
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
.codecard {
  fill: #0f172a;
  stroke: #475569;
}
.code {
  font-family: var(--vp-font-family-mono);
  font-size: 15px;
  font-weight: 700;
  fill: #c4b5fd;
}
.strand.w5 {
  stroke: #ec4899;
}
.tag.w5 {
  fill: #ec4899;
}
.chip {
  fill: var(--vp-c-default-soft);
  stroke: #a78bfa;
}
.give {
  stroke: #94a3b8;
  stroke-width: 3;
}
.dim {
  opacity: 0.45;
}
.spoke-h {
  fill: #64748b;
}
.spk.on .spoke {
  stroke: var(--vp-c-brand-1);
  stroke-width: 5;
}
.spk.on .spoke-h {
  fill: var(--vp-c-brand-1);
}
.spk-t {
  font-size: 14px;
  font-weight: 600;
  fill: var(--vp-c-text-2);
}
.spk.on .spk-t {
  fill: var(--vp-c-brand-1);
  font-weight: 800;
}
.sub.warn {
  fill: #38bdf8;
  font-weight: 600;
}
.heap-bg {
  fill: var(--vp-c-bg-soft);
}
.heap {
  fill: rgba(167, 139, 250, 0.1);
  stroke: #a78bfa;
  stroke-dasharray: 6 4;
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
  font-size: 12px;
  fill: var(--vp-c-text-2);
}
.task-s {
  font-size: 12.5px;
  font-weight: 700;
}
.task-s.wait {
  fill: #b45309;
}
.task-s.ok {
  fill: #16a34a;
}
</style>
