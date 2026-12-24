'use client'

import { useRef, type CSSProperties, type ReactNode } from 'react'
import { motion, type Easing } from 'motion/react'
import WordsReveal, { type RevealLine } from '@/app/components/WordsReveal'
import { CTA_REVEAL_OFFSET, ctaRevealTransition } from '@/app/components/CtaButtons'
import { FAN_CARD_BOX_CLASS, FAN_CARD_FONT_SIZE_CLASS, StackCard, fanCardHeightStyle } from '@/app/components/FanningCardStack'
import { GRID_CELLS_COUNT, useVisionMorph } from '@/app/components/VisionMorph'
import { instantTransition } from '@/app/components/transitions'
import { useReveal } from '@/app/components/useReveal'
import Link from 'next/link'

// ---------- Текст ----------

const TITLE_LINES: RevealLine[] = ['Our vision', 'for any art technology.']
const DESCRIPTION: RevealLine[] = [
   'Every piece of art tells a story. Echoes of Expression allows artists ',
   'to showcase their personal journeys through their work.',
]

const countWords = (text: string) => text.split(' ').filter(Boolean).length

// Тот же характер появления, что у текста ArtistsAndBuyers
const REVEAL_OFFSET = '1.3em'
const REVEAL_DURATION = 1.2
const TITLE_STAGGER = 0.04
const DESCRIPTION_STAGGER = 0.015
// Иконка → заголовок → описание → кнопка: каждая часть стартует, когда предыдущая выпустила последнее слово
const TITLE_DELAY = 0.1
const DESCRIPTION_DELAY = TITLE_DELAY + countWords(TITLE_LINES.join(' ')) * TITLE_STAGGER
const BUTTON_DELAY = DESCRIPTION_DELAY + countWords(DESCRIPTION.join(' ')) * DESCRIPTION_STAGGER

const MotionLink = motion.create(Link)
// Плашка над заголовком: белый кружок с тёмной иконкой (как FeatureIconBadge в ArtistsAndBuyers)
function VisionIconBadge() {
   return (
      <span className="flex items-center justify-center rounded-full border border-black/10 bg-white px-1.5 py-1 text-custom-black">
         <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M2.5 12c2.6-4.2 6-6 9.5-6s6.9 1.8 9.5 6c-2.6 4.2-6 6-9.5 6s-6.9-1.8-9.5-6Z" />
            <circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" />
         </svg>
      </span>
   )
}

// Появляется так же, как кнопки CtaButtons: выезжает снизу целиком
function ReadMoreLink({ play, instant, delay }: { play: boolean; instant: boolean; delay: number }) {
   return (
      <MotionLink
         href="#read-more"
         // flex: у строчного <a> не работают transform (y из анимации) и вертикальный padding в раскладке
         className="block mb-16 w-fit rounded-full border border-black/10 bg-white px-8 py-2.5 transition-[scale] duration-300 ease-out will-change-transform hover:scale-105"
         initial={{ opacity: 0, y: CTA_REVEAL_OFFSET }}
         animate={play ? { opacity: 1, y: 0 } : undefined}
         transition={instant ? instantTransition : ctaRevealTransition(delay)}
      >
         <span className="text-sm font-medium text-custom-black">Read more</span>
      </MotionLink>
   )
}

// ---------- Иконки, падающие как игральные кубики ----------

// Высота, с которой падают иконки (px)
const DROP_HEIGHT = 160
// Время падения с DROP_HEIGHT (с). Время каждого отскока считается по той же «гравитации»: t ∝ √h
const FALL_DURATION = 0.55
// Отскоков после первого касания и доля высоты, которая остаётся после каждого
const BOUNCES = 3
const RESTITUTION = 0.28
// Квадратичные кривые — движение под действием гравитации: разгон при падении, торможение при подъёме
const FALL_EASE: Easing = [0.11, 0, 0.5, 0]
const RISE_EASE: Easing = [0.5, 1, 0.89, 1]
// Поворот гаснет на каждом касании и меняет направление — кубик «перекатывается» и замирает
const ROTATE_DAMPING = 0.45
// Иконка проявляется почти всё падение: сверху она ещё прозрачная и не перекрывает текст над «кучкой»
const APPEAR_SHARE = 0.8
// Кучка начинает падать одновременно с появлением текста (первое слово текста стартует без задержки)
const DROP_START_DELAY = 0

// Ключевые кадры одного падения: y, поворот, моменты (0..1), кривые участков и общая длительность
function diceDrop(startRotate: number) {
   const y = [-DROP_HEIGHT, 0]
   const durations = [FALL_DURATION]
   const ease: Easing[] = [FALL_EASE]
   for (let bounce = 1; bounce <= BOUNCES; bounce++) {
      const share = RESTITUTION ** bounce
      const halfDuration = FALL_DURATION * Math.sqrt(share)
      y.push(-DROP_HEIGHT * share, 0)
      durations.push(halfDuration, halfDuration)
      ease.push(RISE_EASE, FALL_EASE)
   }
   const duration = durations.reduce((sum, part) => sum + part, 0)
   let elapsed = 0
   const times = [0, ...durations.map((part) => (elapsed += part) / duration)]
   // Поворот в каждом ключевом кадре: затухающие колебания, в последнем — ровно 0
   const rotate = y.map((_, index) => (index === y.length - 1 ? 0 : startRotate * (-ROTATE_DAMPING) ** index))
   return { y, rotate, times, ease, duration }
}

// Иконки нарисованы в сетке 24×24 линией currentColor
const ICON_PATHS: Record<string, ReactNode> = {
   nib: (
      <>
         <path d="M12 3.5 16 11l-2 5.5h-4L8 11Z" />
         <path d="M12 3.5v6.3" />
         <circle cx="12" cy="11.3" r="1.2" />
         <path d="M9.6 16.5h4.8v3.5H9.6Z" />
      </>
   ),
   pen: (
      <g transform="rotate(-55 12 12)">
         <path d="M12 4 16 11.5l-2 5h-4l-2-5Z" />
         <path d="M12 4v6.5" />
         <circle cx="12" cy="11.8" r="1.1" />
         <path d="M9.8 16.5h4.4V20H9.8Z" />
      </g>
   ),
   colors: (
      <>
         <circle cx="12" cy="8.8" r="4.6" />
         <circle cx="9" cy="14.2" r="4.6" />
         <circle cx="15" cy="14.2" r="4.6" />
      </>
   ),
   button: (
      <>
         <circle cx="12" cy="12" r="8.5" />
         <circle cx="12" cy="12" r="5.8" />
         {[10.2, 13.8].flatMap((cx) => [10.2, 13.8].map((cy) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="0.9" />))}
      </>
   ),
   shapes: (
      <>
         <circle cx="16.5" cy="7" r="3.6" />
         <path d="M4.5 9.5 13 7.7l1.8 8.5-8.5 1.8Z" />
         <path d="M12.5 13.5 17 20.5H8Z" />
      </>
   ),
   pencil: (
      <>
         <circle cx="12" cy="12" r="8.5" />
         <path d="m8.6 16.4.6-3.2 5.3-5.3 2.6 2.6-5.3 5.3Z" />
         <path d="m13.3 9.1 2.6 2.6" />
      </>
   ),
   layers: (
      <>
         <path d="M12 4.5 20 8.5l-8 4-8-4Z" />
         <path d="m4 12 8 4 8-4" />
         <path d="m4 15.5 8 4 8-4" />
      </>
   ),
   wand: (
      <>
         <path d="m4.5 19.5 9.5-9.5" strokeWidth="2.2" />
         <path d="m17 3.5 1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1Z" />
         <circle cx="7" cy="13.5" r="0.7" fill="currentColor" stroke="none" />
         <circle cx="10.5" cy="19.5" r="0.7" fill="currentColor" stroke="none" />
         <circle cx="20" cy="13" r="0.7" fill="currentColor" stroke="none" />
      </>
   ),
}

// Раскладка «кучки» в px макета: поле CLUSTER_WIDTH × CLUSTER_HEIGHT, кружки диаметром ICON_SIZE.
// В вёрстке всё в процентах от поля, поэтому кучка масштабируется целиком.
// Порядок — порядок наложения (последние сверху); delay — когда иконка начинает падать; rotate — начальный поворот
const CLUSTER_WIDTH = 239
const CLUSTER_HEIGHT = 137
const ICON_SIZE = 48
const FALLING_ICONS = [
   { name: 'pen', x: 0, y: 42, delay: 0.22, rotate: 30 },
   { name: 'colors', x: 50, y: 42, delay: 0.12, rotate: -35 },
   { name: 'nib', x: 25, y: -2, delay: 0, rotate: -25 },
   { name: 'pencil', x: 26, y: 89, delay: 0.42, rotate: 28 },
   { name: 'layers', x: 76, y: 89, delay: 0.3, rotate: -20 },
   { name: 'button', x: 115, y: 57, delay: 0.08, rotate: 40 },
   { name: 'wand', x: 155, y: 88, delay: 0.35, rotate: 35 },
   { name: 'shapes', x: 191, y: 45, delay: 0.18, rotate: -30 },
]

// play — когда начать падение: родитель запускает его вместе с текстом; instant — сразу положить иконки на места
function FallingIcons({ play, instant, className = '' }: { play: boolean; instant: boolean; className?: string }) {
   return (
      <div
         aria-hidden
         style={{ aspectRatio: `${CLUSTER_WIDTH} / ${CLUSTER_HEIGHT}` }}
         className={`relative w-[clamp(240px,24vw,360px)] ${className}`}
      >
         {FALLING_ICONS.map(({ name, x, y, delay: iconDelay, rotate }) => {
            const drop = diceDrop(rotate)
            const delay = DROP_START_DELAY + iconDelay
            return (
               <motion.div
                  key={name}
                  className="absolute flex items-center justify-center rounded-full bg-white text-custom-black will-change-transform"
                  style={{
                     left: `${(x / CLUSTER_WIDTH) * 100}%`,
                     top: `${(y / CLUSTER_HEIGHT) * 100}%`,
                     width: `${(ICON_SIZE / CLUSTER_WIDTH) * 100}%`,
                     aspectRatio: '1',
                  }}
                  initial={{ y: drop.y[0], rotate: drop.rotate[0], opacity: 0 }}
                  animate={play ? { y: drop.y, rotate: drop.rotate, opacity: 1 } : undefined}
                  transition={
                     instant
                        ? instantTransition
                        : {
                             y: { duration: drop.duration, times: drop.times, ease: drop.ease, delay },
                             rotate: { duration: drop.duration, times: drop.times, ease: 'easeOut', delay },
                             opacity: { duration: FALL_DURATION * APPEAR_SHARE, ease: 'easeIn', delay },
                          }
                  }
               >
                  <svg
                     viewBox="0 0 24 24"
                     className="size-1/2"
                     fill="none"
                     stroke="currentColor"
                     strokeWidth="1.5"
                     strokeLinecap="round"
                     strokeLinejoin="round"
                  >
                     {ICON_PATHS[name]}
                  </svg>
               </motion.div>
            )
         })}
      </div>
   )
}

// ---------- Панель с карточками ----------

// Все размеры панели — в высотах карточки (--fan-card-height), поэтому карточки «лесенки» приезжают в сетку без масштабирования.
// Сетка 3×2 шире и выше окна: крайние колонки и верх/низ рядов обрезаны
const panelStyle = {
   ...fanCardHeightStyle,
   '--panel-width': 'calc(var(--fan-card-height) * 2.27)',
   '--grid-gap': 'calc(var(--fan-card-height) * 0.15)',
   '--grid-clip-y': 'calc(var(--fan-card-height) * 0.26)',
   '--tab-rise': 'calc(var(--fan-card-height) * 0.12)',
   '--tab-slope': 'calc(var(--fan-card-height) * 0.23)',
} as CSSProperties

// Скос тёмной вкладки — прямоугольный треугольник из border у блока 0×0:
// нижняя граница закрашена, правая прозрачная, диагональ идёт от верхнего левого угла вниз вправо
const slopeStyle: CSSProperties = {
   borderBottomWidth: 'var(--tab-rise)',
   borderRightWidth: 'var(--tab-slope)',
}

function VisionPanel() {
   const { windowRef, cellRefs, isHandedOff } = useVisionMorph()

   return (
      <div
         aria-hidden
         style={panelStyle}
         className={`w-(--panel-width) max-w-full overflow-hidden rounded-[0.35em] bg-white ${FAN_CARD_FONT_SIZE_CLASS} tracking-tight md:justify-self-end`}
      >
         <div className="flex h-[calc(var(--fan-card-height)*0.24)] items-center justify-between px-[0.5em]">
            <span className="text-[0.5em] font-medium text-custom-black">Business</span>
            <button className="flex hover:scale-105 transition-[scale] cursor-pointer duration-300 items-center gap-[0.4em] rounded-full bg-[#efeff1] px-[0.9em] py-[0.6em] text-[0.3em] leading-none font-medium text-custom-black">
               <svg viewBox="0 0 16 16" className="size-[1.2em]">
                  <circle cx="8" cy="8" r="8" fill="currentColor" />
                  <path d="M8 4.5v7M4.5 8h7" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
               </svg>
               <span>Create</span>
            </button>
         </div>

         {/* Тёмная вкладка: слева высокая часть с подписью, справа — скос вниз и полоса на всю ширину */}
         <div className="flex h-[calc(var(--tab-rise)+var(--fan-card-height)*0.16)]">
            <div className="flex w-[73%] items-center rounded-tl-[0.35em] bg-custom-black px-[0.5em]">
               <span className="text-[0.5em] font-medium text-white">Personal</span>
            </div>
            <div className="-ml-px flex flex-1 flex-col">
               <div style={slopeStyle} className="h-0 w-0 border-r-transparent border-b-custom-black" />
               <div className="-mt-px flex-1 rounded-tr-[0.35em] bg-custom-black" />
            </div>
         </div>

         {/* Окно карточек. Свои карточки показываются после передачи (VisionMorph) — на тех же местах,
             куда приехали карточки «лесенки» ArtMeetsMarket */}
         <div ref={windowRef} className="relative h-[calc(var(--fan-card-height)*2+var(--grid-gap)-var(--grid-clip-y)*2)] overflow-hidden">
            <ul
               className={`absolute -top-(--grid-clip-y) left-1/2 grid -translate-x-1/2 grid-cols-[repeat(3,auto)] gap-(--grid-gap) ${isHandedOff ? '' : 'invisible'}`}
            >
               {Array.from({ length: GRID_CELLS_COUNT }, (_, cell) => (
                  <li
                     key={cell}
                     ref={(element) => {
                        cellRefs.current[cell] = element
                     }}
                     className={`relative ${FAN_CARD_BOX_CLASS}`}
                  >
                     <StackCard />
                  </li>
               ))}
            </ul>
         </div>
      </div>
   )
}

// ---------- Блок ----------

export default function OurVision() {
   const textRef = useRef<HTMLDivElement>(null)
   const { isInView: isTextInView, isInstant } = useReveal(textRef, { amount: 0.5 })
   const reveal = { play: isTextInView, instant: isInstant, offset: REVEAL_OFFSET, duration: REVEAL_DURATION }

   return (
      <section aria-labelledby="our-vision-title" className="mb-30 flex items-start gap-16 justify-between px-section">
         <div>
            <div ref={textRef} className="text-custom-black">
               <div aria-hidden className="mb-6 flex">
                  <WordsReveal lines={[[{ element: <VisionIconBadge /> }]]} delay={0} {...reveal} />
               </div>
               <h2 id="our-vision-title" className="mb-5 text-[clamp(32px,3.4vw,52px)] leading-[110%] font-medium tracking-tighter">
                  <WordsReveal lines={TITLE_LINES} delay={TITLE_DELAY} stagger={TITLE_STAGGER} {...reveal} />
               </h2>
               <div className="mb-8 text-[15px] leading-[150%] text-dark-gray">
                  <WordsReveal lineAs={'p'} lines={DESCRIPTION} delay={DESCRIPTION_DELAY} stagger={DESCRIPTION_STAGGER} {...reveal} />
               </div>
               <ReadMoreLink play={isTextInView} instant={isInstant} delay={BUTTON_DELAY} />
            </div>
            <FallingIcons play={isTextInView} instant={isInstant} />
         </div>
         <VisionPanel />
      </section>
   )
}
