<script setup lang="ts">
// Lộ trình trên trang home: một trục dọc các chặng, mỗi chặng rẽ trái/phải thành chủ đề, mỗi chủ đề có nhánh con.
// Dữ liệu và trạng thái nằm ở theme/roadmap/data.ts.
import { withBase } from 'vitepress'
import { stages, type Status } from '../roadmap/data'
import { icons } from '../roadmap/icons'

// Màu thương hiệu cho logo. Logo màu đen (Kafka, JWT) dùng màu chữ để vẫn thấy ở dark mode.
const brand: Record<string, string> = {
  dotnet: '#512BD4',
  swagger: '#85EA2D',
  redis: '#DC382D',
  docker: '#2496ED',
  githubactions: '#2088FF',
  opentelemetry: '#F5A800',
  rabbitmq: '#FF6600',
  kubernetes: '#326CE5',
}

const mark: Record<Status, string> = { ok: '✓', weak: '!', todo: '○' }
const label: Record<Status, string> = {
  ok: 'đã học, khá vững',
  weak: 'đã học nhưng hay sai',
  todo: 'chưa học',
}

function svg(key: string, onDark = false) {
  const [kind, name] = key.split(':')
  const inner = icons[key] ?? ''
  if (kind === 'si') {
    const fill = onDark ? '#fff' : (brand[name] ?? 'currentColor')
    return `<svg viewBox="0 0 24 24" fill="${fill}" aria-hidden="true">${inner}</svg>`
  }
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`
}

const count = (s: Status) =>
  stages.flatMap((st) => st.topics.flatMap((t) => t.kids)).filter((k) => k.status === s).length
</script>

<template>
  <div class="rm">
    <p class="rm-legend">
      <span v-for="s in ['ok', 'weak', 'todo'] as Status[]" :key="s" :class="`st-${s}`">
        <b>{{ mark[s] }}</b> {{ label[s] }} ({{ count(s) }})
      </span>
    </p>

    <div class="rm-spine">
      <section
        v-for="(stage, si) in stages"
        :key="stage.title"
        class="rm-stage"
        :class="stage.focus ? `focus focus-${stage.focus}` : ''"
        :id="`stage-${si + 1}`"
        :aria-label="stage.title"
      >
        <div v-if="stage.focus && !stages[si - 1]?.focus" class="rm-band">Trọng tâm phỏng vấn</div>
        <div class="rm-node">
          <span class="rm-num">{{ si + 1 }}</span>
          <span class="rm-sicon" v-html="svg(stage.icon, true)" />
          <h2 class="rm-stitle">{{ stage.title }}</h2>
          <span v-if="stage.pin" class="rm-pin">{{ stage.pin }}</span>
        </div>
        <p v-if="stage.note" class="rm-note">{{ stage.note }}</p>

        <div class="rm-topics">
          <div v-for="(t, ti) in stage.topics" :key="t.text" class="rm-topic" :class="ti % 2 === 0 ? 'left' : 'right'">
            <component
              :is="t.link ? 'a' : 'div'"
              :href="t.link ? withBase(t.link) : undefined"
              class="rm-card"
              :class="[`st-${t.status}`, { nolink: !t.link }]"
              :title="label[t.status]"
            >
              <span class="rm-icon" v-html="svg(t.icon)" />
              <span class="rm-text">{{ t.text }}</span>
              <b class="rm-mark">{{ mark[t.status] }}</b>
            </component>
            <div v-if="t.builds" class="rm-builds">↑ dựa trên {{ t.builds }}</div>
            <div v-if="t.kids.length" class="rm-kids">
              <component
                :is="k.link ? 'a' : 'span'"
                v-for="k in t.kids"
                :key="k.text"
                :href="k.link ? withBase(k.link) : undefined"
                class="rm-kid"
                :class="[`st-${k.status}`, { nolink: !k.link }]"
                :title="k.link ? label[k.status] : `${label[k.status]}, chưa có trang`"
              >
                <span class="rm-kicon" v-html="svg(k.icon)" />
                <span>{{ k.text }}</span>
                <b class="rm-mark">{{ mark[k.status] }}</b>
              </component>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.rm {
  --rm-ok: #2f9e44;
  --rm-weak: #e03131;
  --rm-todo: var(--vp-c-text-3);
  --rm-weak-bg: rgba(224, 49, 49, 0.07);
  --rm-spine: #d0bfff;
  --rm-stage: #5f3dc4;
  --rm-goal: #e8590c;
  max-width: 1040px;
  margin: 0 auto;
  padding: 8px 24px 48px;
}
.dark .rm {
  --rm-ok: #51cf66;
  --rm-weak: #ff6b6b;
  --rm-weak-bg: rgba(255, 107, 107, 0.1);
  --rm-spine: #5f3dc4;
}
.rm-legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px 20px;
  font-size: 14px;
  margin: 0 0 24px;
  color: var(--vp-c-text-2);
}
.rm-legend .st-ok b {
  color: var(--rm-ok);
}
.rm-legend .st-weak b {
  color: var(--rm-weak);
}
.rm-legend .st-todo b {
  color: var(--rm-todo);
}

.rm-spine {
  position: relative;
}
.rm-spine::before {
  content: "";
  position: absolute;
  left: 50%;
  top: 0;
  bottom: 0;
  width: 6px;
  margin-left: -3px;
  background: var(--rm-spine);
  border-radius: 3px;
}
.rm-stage {
  position: relative;
  margin-bottom: 36px;
}

.rm-node {
  position: relative;
  z-index: 2;
  margin: 0 auto 18px;
  width: 320px;
  max-width: 100%;
  background: var(--rm-stage);
  color: #fff;
  border-radius: 16px;
  padding: 10px 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.18);
}
.rm-stage.focus {
  padding: 0 16px 18px;
  margin: 0 -16px 36px;
  border-radius: 20px;
  background: var(--rm-focus-bg);
  border: 2px solid var(--rm-focus);
}
.focus-design {
  --rm-focus: #e8590c;
  --rm-focus-bg: rgba(232, 89, 12, 0.05);
}
.focus-ai {
  --rm-focus: #0c8599;
  --rm-focus-bg: rgba(12, 133, 153, 0.06);
}
.focus .rm-node {
  background: var(--rm-focus);
  width: 360px;
  margin-top: -22px;
}
.focus .rm-num {
  color: var(--rm-focus);
}
.focus .rm-topic::after {
  border-top-color: var(--rm-focus);
}
.rm-band {
  position: relative;
  z-index: 2;
  width: fit-content;
  margin: -64px auto 46px;
  padding: 4px 14px;
  border-radius: 999px;
  background: var(--vp-c-bg);
  border: 2px solid var(--rm-focus);
  color: var(--rm-focus);
  font-weight: 800;
  font-size: 14px;
  letter-spacing: 0.02em;
  text-transform: uppercase;
}
.rm-note {
  position: relative;
  z-index: 2;
  max-width: 520px;
  margin: -6px auto 18px;
  padding: 4px 10px;
  text-align: center;
  font-size: 14px;
  line-height: 1.45;
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg);
  border-radius: 8px;
}
.rm-num {
  width: 30px;
  height: 30px;
  flex: none;
  border-radius: 50%;
  background: #fff;
  color: var(--rm-stage);
  font-weight: 800;
  font-size: 17px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.rm-sicon :deep(svg) {
  width: 26px;
  height: 26px;
  display: block;
  color: #fff;
}
.rm-stitle {
  margin: 0;
  padding: 0;
  border: 0;
  font-size: 18px;
  line-height: 1.3;
  font-weight: 700;
  color: #fff;
  letter-spacing: 0;
}
.rm-pin {
  position: absolute;
  left: calc(100% + 14px);
  top: 50%;
  transform: translateY(-50%);
  white-space: nowrap;
  background: #ffd43b;
  color: #212529;
  font-weight: 700;
  font-size: 13px;
  padding: 6px 10px;
  border-radius: 8px;
}
.rm-pin::before {
  content: "";
  position: absolute;
  left: -9px;
  top: 50%;
  margin-top: -7px;
  border-right: 9px solid #ffd43b;
  border-top: 7px solid transparent;
  border-bottom: 7px solid transparent;
}

.rm-topics {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: 90px;
  row-gap: 16px;
}
.rm-topic {
  position: relative;
  min-width: 0;
}
.rm-topic.left {
  grid-column: 1;
}
.rm-topic.right {
  grid-column: 2;
}
.rm-topic::after {
  content: "";
  position: absolute;
  top: 21px;
  width: 45px;
  border-top: 2px dashed var(--rm-spine);
}
.rm-topic.left::after {
  right: -45px;
}
.rm-topic.right::after {
  left: -45px;
}

.rm-card {
  display: flex;
  align-items: center;
  gap: 10px;
  border: 2.5px solid var(--rm-todo);
  border-radius: 12px;
  padding: 7px 12px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-weight: 700;
  font-size: 15.5px;
  text-decoration: none;
  transition: transform 0.1s;
}
a.rm-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
}
.rm-card.st-ok {
  border-color: var(--rm-ok);
}
.rm-card.st-weak {
  border-color: var(--rm-weak);
  background: var(--rm-weak-bg);
}
.rm-card.st-todo {
  border-style: dashed;
}
.rm-icon :deep(svg) {
  width: 26px;
  height: 26px;
  display: block;
}
.rm-mark {
  margin-left: auto;
  padding-left: 6px;
}
.st-ok > .rm-mark {
  color: var(--rm-ok);
}
.st-weak > .rm-mark {
  color: var(--rm-weak);
}
.st-todo > .rm-mark {
  color: var(--rm-todo);
  font-weight: 400;
}

.rm-builds {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--rm-goal);
  margin: 4px 0 0 18px;
}
.rm-kids {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 7px 0 0 18px;
  padding-left: 14px;
  border-left: 2px solid var(--vp-c-divider);
}
.rm-kid {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  line-height: 1.3;
  border: 1.5px solid var(--vp-c-divider);
  border-radius: 20px;
  padding: 3px 9px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  text-decoration: none;
}
a.rm-kid:hover {
  border-color: var(--vp-c-brand-1);
}
.rm-kid.st-weak {
  border-color: var(--rm-weak);
  background: var(--rm-weak-bg);
}
.rm-kid.st-todo {
  border-style: dashed;
}
.rm-kid.nolink {
  color: var(--vp-c-text-2);
}
.rm-kid .rm-mark {
  margin-left: 2px;
  padding-left: 0;
}
.rm-kicon :deep(svg) {
  width: 16px;
  height: 16px;
  display: block;
  color: var(--vp-c-text-2);
}

/* Màn hẹp: một cột, trục dọc chạy sát bên trái */
@media (max-width: 760px) {
  .rm {
    padding: 8px 16px 40px;
  }
  .rm-spine::before {
    left: 15px;
  }
  .rm-node {
    margin-left: 0;
    width: auto;
  }
  .rm-pin {
    position: static;
    transform: none;
    margin-left: auto;
    font-size: 12px;
  }
  .rm-pin::before {
    display: none;
  }
  .rm-topics {
    grid-template-columns: 1fr;
    padding-left: 36px;
  }
  .rm-topic.left,
  .rm-topic.right {
    grid-column: 1;
  }
  .rm-topic.left::after,
  .rm-topic.right::after {
    left: -21px;
    right: auto;
    width: 21px;
  }
}
</style>
