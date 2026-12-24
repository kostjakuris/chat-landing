'use client'

import { type ReactNode, useEffect, useRef } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { instantTransition, popTransition } from '@/app/components/transitions'
import { useReveal } from '@/app/components/useReveal'

// ---------- Иконки ----------
// Заглушки на inline SVG. Когда будут настоящие иконки приложений, заменить содержимое `icon` на <Image>

type DockApp = {
   name: string
   // Размер иконки в em: весь док масштабируется через font-size списка
   size: number
   // Точка под иконкой, как у запущенного приложения в доке
   dot?: 'active' | 'muted'
   icon: ReactNode
}

const tile = 'flex size-full items-center justify-center overflow-hidden rounded-[22%]'

const APPS: DockApp[] = [
   {
      name: 'Next',
      size: 1.7,
      icon: <span className="flex size-full items-center justify-center rounded-full bg-black text-[0.95em] font-bold text-white">N</span>,
   },
   {
      name: 'Music',
      size: 3.1,
      icon: (
         <span className={`${tile} bg-linear-to-b from-[#fb5c74] to-[#fa233b]`}>
            <svg viewBox="0 0 24 24" className="w-[55%] fill-white" aria-hidden>
               <path d="M19 3v12.5a3 3 0 1 1-2-2.83V7.2l-8 1.8v8.5a3 3 0 1 1-2-2.83V5.5z" />
            </svg>
         </span>
      ),
   },
   {
      name: 'Spark',
      size: 2.3,
      dot: 'muted',
      icon: (
         <span className={`${tile} bg-white`}>
            <svg viewBox="0 0 24 24" className="w-[70%] stroke-[#d97757]" strokeWidth={2.2} strokeLinecap="round" aria-hidden>
               {[0, 30, 60, 90, 120, 150].map((angle) => (
                  <line key={angle} x1="12" y1="3" x2="12" y2="21" transform={`rotate(${angle} 12 12)`} />
               ))}
            </svg>
         </span>
      ),
   },
   {
      name: 'Artnesia',
      size: 5.25,
      dot: 'active',
      icon: (
         <span className={`${tile} bg-linear-to-b from-[#f7883a] to-[#e2541a] shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]`}>
            <svg viewBox="0 0 24 24" className="w-[48%] fill-white" aria-hidden>
               <path d="M3 4h18l-7.5 6.5L21 20h-4.5L11 13.2 6 17.5V11l4-3.5z" />
            </svg>
         </span>
      ),
   },
   {
      name: 'V0',
      size: 2.75,
      dot: 'muted',
      icon: <span className={`${tile} bg-white text-[1.05em] font-bold tracking-tighter text-black`}>V0</span>,
   },
   {
      name: 'Tasks',
      size: 3.1,
      icon: (
         <span className={`${tile} bg-[#e44332]`}>
            <svg viewBox="0 0 24 24" className="w-[62%] fill-none stroke-white" strokeWidth={2.2} strokeLinejoin="round" aria-hidden>
               <path d="M4 7.5 12 11l8-3.5M4 12l8 3.5 8-3.5M4 16.5 12 20l8-3.5" />
            </svg>
         </span>
      ),
   },
   {
      name: 'Notes',
      size: 1.7,
      icon: <span className={`${tile} border-[0.12em] border-black bg-white font-serif text-[0.9em] font-bold text-black`}>N</span>,
   },
]

// ---------- Проявление ----------

// Ширина мягкого края маски, в процентах ширины блока
const SOFT_EDGE = 35

// Подъём и раскрытие в стороны идут параллельно, но раскрытие длиннее и с мягким разгоном,
// поэтому блок сначала встаёт на место, а края дорисовываются уже после
const RISE_TRANSITION = { duration: 1.4, ease: [0.22, 1, 0.36, 1] } as const
const REVEAL_TRANSITION = { duration: 2.2, ease: [0.45, 0.05, 0.2, 1] } as const

// Иконки выскакивают от центральной к краям, следом за маской
const CENTER_INDEX = APPS.findIndex((app) => app.dot === 'active')
const ICON_DELAY = 0.2
const ICON_STAGGER = 0.25

// Маска проявляется от центра к краям: непрозрачная середина растёт вместе с прогрессом,
// по бокам от неё мягкий переход в прозрачность. Пока середина не набрала ширину мягкого края,
// центр ещё полупрозрачный — иначе на старте он вспыхивал бы сразу в полную силу.
// Промежуточная точка с половинной прозрачностью ближе к прозрачному краю делает спад не линейным,
// без заметной «ступеньки» на границе
const revealMask = (progress: number) => {
   const edge = progress * (50 + SOFT_EDGE)
   const core = Math.max(0, edge - SOFT_EDGE)
   const mid = core + (edge - core) * 0.6
   const alpha = Math.min(1, edge / SOFT_EDGE)
   const color = `rgb(0 0 0 / ${alpha})`
   const half = `rgb(0 0 0 / ${alpha * 0.4})`
   return (
      `linear-gradient(to right, transparent ${50 - edge}%, ${half} ${50 - mid}%, ${color} ${50 - core}%,` +
      ` ${color} ${50 + core}%, ${half} ${50 + mid}%, transparent ${50 + edge}%)`
   )
}

export default function AppDock() {
   const sectionRef = useRef<HTMLElement>(null)
   const reduceMotion = useReducedMotion()

   // Анимация играет один раз, когда 40% блока попало в экран, и дальше от скролла не зависит
   // Пришёл в экран сверху (скролл вверх) — сразу в конечном состоянии
   const { isInView, isInstant } = useReveal(sectionRef, { amount: 0.4 })
   const rise = useMotionValue(0)
   const reveal = useMotionValue(0)

   useEffect(() => {
      if (!isInView) return
      if (isInstant) {
         rise.set(1)
         reveal.set(1)
         return
      }
      const controls = [animate(rise, 1, RISE_TRANSITION), animate(reveal, 1, REVEAL_TRANSITION)]
      return () => controls.forEach((control) => control.stop())
   }, [isInView, isInstant, rise, reveal])

   const y = useTransform(rise, [0, 1], [120, 0])
   const maskImage = useTransform(reveal, revealMask)

   return (
      <section ref={sectionRef} aria-label="Integrations" className="mb-40 flex justify-center max-tablet:mb-32 max-mobile:mb-24">
         {/* Маска режет всё за пределами border-box, поэтому отступы обёртки вмещают тень и торчащую центральную иконку.
             [overflow-anchor:none]: при перезагрузке браузер восстанавливает скролл относительно видимого элемента,
             а док до появления сдвинут вниз на 120px — скролл уезжал вместе с ним. Якорем становится секция */}
         {/* Весь док в em, поэтому адаптив — это только font-size обёртки по брейкпойнтам.
             На мобильном боковые отступы обёртки уменьшены, чтобы на 320px она не вылезала за экран */}
         <motion.div
            className="px-[3em] pt-[3em] pb-[2.5em] text-[16px] will-change-transform [overflow-anchor:none] max-laptop:text-[14px] max-tablet:text-[12px] max-mobile:px-[1.5em] max-mobile:text-[11px]"
            style={reduceMotion ? undefined : { y, maskImage, WebkitMaskImage: maskImage }}
         >
            <ul className="flex items-end gap-[0.5em] rounded-[1.1em] border border-white bg-white/80 px-[0.6em] pt-[0.5em] pb-[0.25em] shadow-[0_0.75em_2em_rgb(0_0_0/0.08),0_1px_3px_rgb(0_0_0/0.05)] backdrop-blur-sm">
               {APPS.map(({ name, size, dot, icon }, index) => (
                  <li
                     key={name}
                     // Центральная иконка уходит вверх за край панели, не растягивая её по высоте
                     className={`flex flex-col items-center gap-[0.3em] ${size > 4 ? 'mt-[-2.2em]' : ''}`}
                  >
                     {/* Появление — transform от Motion, наведение — CSS-свойства scale и translate, они складываются */}
                     <motion.span
                        role="img"
                        aria-label={name}
                        className="block origin-bottom transition-[scale,translate] duration-300 ease-out will-change-transform hover:-translate-y-[0.25em] hover:scale-110"
                        style={{ width: `${size}em`, height: `${size}em` }}
                        initial={{ opacity: 0, scale: 0.3, y: '0.8em' }}
                        animate={isInView ? { opacity: 1, scale: 1, y: '0em' } : undefined}
                        transition={isInstant ? instantTransition : popTransition(ICON_DELAY + Math.abs(index - CENTER_INDEX) * ICON_STAGGER)}
                     >
                        {icon}
                     </motion.span>
                     <span
                        aria-hidden
                        className={`size-[0.22em] rounded-full ${
                           dot === 'active' ? 'bg-black/45' : dot === 'muted' ? 'bg-black/20' : 'bg-transparent'
                        }`}
                     />
                  </li>
               ))}
            </ul>
         </motion.div>
      </section>
   )
}
