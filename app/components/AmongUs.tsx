'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { useAnimationFrame, useInView, useReducedMotion } from 'motion/react'
import WordsReveal, { type RevealLine } from '@/app/components/WordsReveal'
import { useReveal } from '@/app/components/useReveal'
import cardImage from '@/public/card.jpg'

// ---------- Текст ----------

const TITLE_LINES: RevealLine[] = ['You will find yourself', 'among us']
const DESCRIPTION_LINES: RevealLine[] = ['Dive into a dynamic community where artists', 'and buyers seamlessly merge.']

const countWords = (lines: RevealLine[]) => lines.join(' ').split(' ').filter(Boolean).length

const REVEAL_OFFSET = '1.3em'
const REVEAL_DURATION = 1.2
const TITLE_STAGGER = 0.05
const DESCRIPTION_STAGGER = 0.02
// Иконка → заголовок → описание: каждая часть стартует, когда предыдущая выпустила последнее слово
const TITLE_DELAY = 0.1
const DESCRIPTION_DELAY = TITLE_DELAY + countWords(TITLE_LINES) * TITLE_STAGGER

function CommunityIconBadge() {
   return (
      <span className="flex size-8 items-center justify-center rounded-lg border border-black/10 bg-white text-custom-black shadow-[0_1px_4px_rgb(0_0_0/0.06)]">
         <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M5 5h14M12 5v6m0 0-4.5 7M12 11l4.5 7" />
            <circle cx="12" cy="11" r="1.6" fill="currentColor" stroke="none" />
         </svg>
      </span>
   )
}

// ---------- Карусель ----------

// Все размеры — в долях стороны карточки, поэтому форма змейки одинаковая на любом экране
// Шаг между карточками вдоль ленты
const SPACING = 1.32
// Насколько карточка поднимается/опускается от средней линии ряда
const AMPLITUDE = 0.55
// Длина основной волны и короткой «ряби», которая делает змейку неровной, как на макете
const WAVE_LENGTH = 6
const RIPPLE_LENGTH = 3.8
const RIPPLE_WEIGHT = 0.2
// Скорость ленты, px/с
const SPEED = 70

const TAU = Math.PI * 2

// Держит значение в диапазоне [0, max), в том числе для отрицательных чисел
const wrap = (max: number, value: number) => ((value % max) + max) % max

// Высота волны в точке экрана: 1 — карточка дальше всего от текста, -1 — ближе всего.
// Зависит только от x, а не от карточки, поэтому форма стоит на месте, а карточки скользят по ней вверх-вниз
const waveAt = (xFromCenter: number, card: number) =>
   (1 - RIPPLE_WEIGHT) * Math.cos((TAU * xFromCenter) / (card * WAVE_LENGTH)) + RIPPLE_WEIGHT * Math.sin((TAU * xFromCenter) / (card * RIPPLE_LENGTH))

type Metrics = { width: number; height: number; card: number; count: number }

export default function AmongUs() {
   const sectionRef = useRef<HTMLElement>(null)
   const probeRef = useRef<HTMLDivElement>(null)
   const textRef = useRef<HTMLDivElement>(null)
   const cardRefs = useRef<(HTMLLIElement | null)[]>([])

   const { isInView: isTextInView, isInstant } = useReveal(textRef, { amount: 0.5 })
   const isSectionInView = useInView(sectionRef)
   const reduceMotion = useReducedMotion()
   const reveal = { play: isTextInView, instant: isInstant, offset: REVEAL_OFFSET, duration: REVEAL_DURATION }

   const [count, setCount] = useState(0)
   const metrics = useRef<Metrics>({ width: 0, height: 0, card: 0, count: 0 })
   const distance = useRef(0)

   // Одна замкнутая лента: верхний ряд и нижний — две половины одной петли.
   // Длина каждой половины не меньше ширины экрана + карточка, чтобы переход между рядами шёл за краем экрана
   useEffect(() => {
      const section = sectionRef.current
      const probe = probeRef.current
      if (!section || !probe) return
      const observer = new ResizeObserver(() => {
         const card = probe.offsetWidth
         const width = section.clientWidth
         const nextCount = 2 * Math.ceil((width + card) / (card * SPACING))
         metrics.current = { width, height: section.clientHeight, card, count: nextCount }
         setCount(nextCount)
      })
      observer.observe(section)
      return () => observer.disconnect()
   }, [])

   useAnimationFrame((_, delta) => {
      const { width, height, card, count } = metrics.current
      if (!isSectionInView || !count) return
      if (!reduceMotion) distance.current += (SPEED * delta) / 1000

      const spacing = card * SPACING
      const row = (count / 2) * spacing
      const amplitude = card * AMPLITUDE

      for (let index = 0; index < count; index++) {
         const element = cardRefs.current[index]
         if (!element) continue
         // Позиция карточки на петле: первая половина — верхний ряд (едет влево), вторая — нижний (едет вправо)
         const position = wrap(row * 2, index * spacing + distance.current)
         const isTop = position < row
         const x = isTop ? row - card - position : position - row - card
         const wave = waveAt(x + card / 2 - width / 2, card)
         // Нижний ряд — зеркало верхнего: оба уходят от текста в одних и тех же точках
         const y = isTop ? amplitude - amplitude * wave : height - card - amplitude + amplitude * wave
         element.style.transform = `translate3d(${x}px, ${y}px, 0)`
      }
   })

   return (
      <section
         ref={sectionRef}
         aria-labelledby="among-us-title"
         className="full-bleed relative mb-40 overflow-clip [--card:clamp(56px,6.6vw,96px)] [--text-gap:24px] max-tablet:mb-32 max-mobile:mb-24 max-mobile:[--card:48px] max-mobile:[--text-gap:16px]"
      >
         <div ref={probeRef} aria-hidden className="invisible absolute w-(--card) aspect-square" />

         <ul aria-hidden className="pointer-events-none absolute inset-0">
            {Array.from({ length: count }, (_, index) => (
               <li
                  key={index}
                  ref={(element) => {
                     cardRefs.current[index] = element
                  }}
                  className="absolute top-0 left-0 w-(--card) aspect-square overflow-hidden rounded-[22%] will-change-transform"
                  // За экраном до первого кадра, чтобы не мелькнуть стопкой в углу. Через style, а не класс translate:
                  // Tailwind пишет свойство translate, и оно сложилось бы с transform из цикла
                  style={{ transform: 'translate3d(-100%, 0, 0)' }}
               >
                  <Image src={cardImage} alt="" fill sizes="96px" placeholder="blur" className="object-cover" />
               </li>
            ))}
         </ul>

         {/* Отступы = высота полосы с карточками (карточка + размах волны) + зазор до текста (--text-gap) */}
         <div
            ref={textRef}
            className="relative flex flex-col items-center text-center text-custom-black max-tablet:px-4"
            style={{ paddingBlock: `calc(var(--card) * ${1 + 2 * AMPLITUDE} + var(--text-gap))` }}
         >
            <div aria-hidden className="mb-6 flex max-mobile:mb-4">
               <WordsReveal lines={[[{ element: <CommunityIconBadge /> }]]} delay={0} {...reveal} />
            </div>
            <h2
               id="among-us-title"
               className="mb-5 flex flex-col text-[clamp(30px,4vw,64px)] leading-[110%] font-medium tracking-tighter max-mobile:mb-4 max-mobile:text-[32px]"
            >
               <WordsReveal lines={TITLE_LINES} delay={TITLE_DELAY} stagger={TITLE_STAGGER} {...reveal} />
            </h2>
            <div className="flex flex-col text-sm max-mobile:text-[12px] leading-[150%]">
               <WordsReveal lineAs={'p'} lines={DESCRIPTION_LINES} delay={DESCRIPTION_DELAY} stagger={DESCRIPTION_STAGGER} {...reveal} />
            </div>
         </div>
      </section>
   )
}
