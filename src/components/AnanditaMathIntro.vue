<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

const emit = defineEmits<{
  complete: []
}>()

interface MathQuizItem {
  topic: string
  question: string
  answer: string
}

const problems: MathQuizItem[] = [
  { topic: 'KALKULUS', question: 'd/dx (3x⁴ - 2x² + 7)', answer: '12x³ - 4x' },
  { topic: 'INTEGRAL', question: '∫₀² (3x² + 2x) dx', answer: '12' },
  { topic: 'ALJABAR', question: '2x + 5 = 19 , x = ?', answer: 'x = 7' },
  { topic: 'TRIGONOMETRI', question: 'sin²(30°) + cos²(30°)', answer: '1' },
  { topic: 'LIMIT', question: 'lim (x→2) (x² - 4) / (x - 2)', answer: '4' },
  { topic: 'LOGARITMA', question: '²log(32) + ³log(27)', answer: '8' },
]

const activeIndex = ref(0)
const showAnswer = ref(false)
const solvedCount = ref(0)
const timers: number[] = []

const currentProblem = computed(() => problems[activeIndex.value] ?? problems[0]!)

onMounted(() => {
  const stepMs = 560
  problems.forEach((_, idx) => {
    timers.push(
      window.setTimeout(() => {
        activeIndex.value = idx
        showAnswer.value = false
      }, idx * stepMs),
    )
    timers.push(
      window.setTimeout(() => {
        showAnswer.value = true
        solvedCount.value = idx + 1
      }, idx * stepMs + 270),
    )
  })

  timers.push(
    window.setTimeout(() => {
      emit('complete')
    }, problems.length * stepMs + 350),
  )
})

onUnmounted(() => {
  timers.forEach((t) => clearTimeout(t))
})
</script>

<template>
  <div class="anandita-math-wrap">
    <div class="math-grid-bg" aria-hidden="true"></div>
    <div class="floating-symbols" aria-hidden="true">
      <span class="sym s1">∫</span>
      <span class="sym s2">∑</span>
      <span class="sym s3">π</span>
      <span class="sym s4">√x</span>
      <span class="sym s5">lim</span>
    </div>

    <div class="math-board">
      <header class="math-board-head">
        <span class="math-chip">MATH SPEED SOLVER</span>
        <span class="math-status">SOLVED: {{ solvedCount }} / {{ problems.length }}</span>
      </header>

      <div class="quiz-stage" :key="activeIndex">
        <span class="quiz-topic">{{ currentProblem.topic }} · SOAL #0{{ activeIndex + 1 }}</span>
        <div class="quiz-question">{{ currentProblem.question }}</div>

        <div class="quiz-answer-row" :class="{ revealed: showAnswer }">
          <span class="ans-label">JAWABAN</span>
          <span class="ans-value">{{ showAnswer ? currentProblem.answer : '...' }}</span>
        </div>
      </div>

      <div class="quiz-progress-dots" aria-hidden="true">
        <span
          v-for="(item, idx) in problems"
          :key="item.topic"
          class="quiz-dot"
          :class="{ done: idx < solvedCount, active: idx === activeIndex }"
        ></span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.anandita-math-wrap {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  background: #0d091a;
}

.math-grid-bg {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(167, 139, 250, 0.08) 1px, transparent 1px),
    linear-gradient(90deg, rgba(167, 139, 250, 0.08) 1px, transparent 1px);
  background-size: 34px 34px;
  pointer-events: none;
}

.floating-symbols {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.sym {
  position: absolute;
  font-family: Georgia, serif;
  font-style: italic;
  font-weight: 700;
  color: rgba(192, 132, 252, 0.14);
  font-size: clamp(2.5rem, 6vw, 5rem);
}

.s1 { top: 10%; left: 10%; }
.s2 { top: 16%; right: 12%; }
.s3 { bottom: 14%; left: 14%; }
.s4 { bottom: 18%; right: 10%; }
.s5 { top: 48%; left: 6%; font-size: 2.2rem; }

.math-board {
  position: relative;
  z-index: 2;
  width: min(720px, 100%);
  padding: clamp(1.5rem, 3.5vw, 2.5rem);
  border-radius: 16px;
  background: #16102b;
  border: 3px solid #a855f7;
  box-shadow: 10px 10px 0 #7c3aed, 0 28px 70px rgba(0, 0, 0, 0.65);
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.math-board-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
}

.math-chip {
  padding: 0.35rem 0.85rem;
  border-radius: 6px;
  background: #7c3aed;
  color: #ffffff;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.1em;
}

.math-status {
  font-family: var(--font-mono);
  font-size: 0.82rem;
  font-weight: 700;
  color: #d8b4fe;
  letter-spacing: 0.12em;
}

.quiz-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 1.5rem 1rem;
  border-radius: 12px;
  background: rgba(13, 9, 26, 0.78);
  border: 1px solid rgba(168, 85, 247, 0.3);
  text-align: center;
  animation: quiz-pop 0.22s ease-out;
}

@keyframes quiz-pop {
  from {
    opacity: 0.4;
    transform: translateY(8px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.quiz-topic {
  font-family: var(--font-mono);
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #c084fc;
}

.quiz-question {
  font-family: var(--font-mono);
  font-size: clamp(1.25rem, 3.2vw, 2.05rem);
  font-weight: 800;
  color: #ffffff;
}

.quiz-answer-row {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem 1.15rem;
  border-radius: 999px;
  border: 2px solid rgba(168, 85, 247, 0.35);
  background: rgba(22, 16, 43, 0.9);
  transition: border-color 0.18s ease, background-color 0.18s ease, transform 0.18s ease;
}

.quiz-answer-row.revealed {
  border-color: #22c55e;
  background: rgba(34, 197, 94, 0.18);
  transform: scale(1.04);
}

.ans-label {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  color: #a78bfa;
  letter-spacing: 0.08em;
}

.quiz-answer-row.revealed .ans-label {
  color: #86efac;
}

.ans-value {
  font-family: var(--font-mono);
  font-size: clamp(1rem, 2.2vw, 1.35rem);
  font-weight: 800;
  color: #ffffff;
}

.quiz-progress-dots {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
}

.quiz-dot {
  width: 28px;
  height: 6px;
  border-radius: 999px;
  background: rgba(168, 85, 247, 0.25);
  transition: background-color 0.2s ease, transform 0.2s ease;
}

.quiz-dot.active {
  background: #c084fc;
  transform: scaleY(1.25);
}

.quiz-dot.done {
  background: #22c55e;
}
</style>
