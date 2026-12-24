'use client'

import { useEffect, useRef, useState, type FocusEvent } from 'react'
import * as motion from 'motion/react-client'
import { animate, useAnimationFrame, useInView, useMotionValue, useReducedMotion } from 'motion/react'
import WordsReveal from '@/app/components/WordsReveal'
import ArrowIcon from '@/app/components/ArrowIcon'
import { instantTransition } from '@/app/components/transitions'
import { useReveal } from '@/app/components/useReveal'

// Заглушки: текстовые вордмарки. Когда будут SVG-логотипы, заменить на <Image> внутри слота
const LOGOS = ['Circus', 'Mercury', 'remote', 'miro', 'B&B', 'databricks', 'Linear']

// Сколько раз повторяем набор логотипов: лента сдвигается на ширину одного набора и «перескакивает»,
// поэтому копий должно хватать на ширину экрана плюс один набор
const COPIES = 3
// Скорость автопрокрутки, px/с
const SPEED = 40

// Держит значение в диапазоне [min, max), как остаток от деления, но и для отрицательных чисел
const wrap = (min: number, max: number, value: number) => {
   const range = max - min
   return ((((value - min) % range) + range) % range) + min
}

// Проявление от центра к краям: радиальная маска, у которой непрозрачная середина растёт вместе с --reveal.
// Между стопами 50% мягкий переход, поэтому прозрачность сначала растёт в центре, потом у краёв
const revealMask = 'radial-gradient(circle closest-side, #000 calc(var(--reveal) * 150% - 50%), transparent calc(var(--reveal) * 150%))'

const roundButton =
   'flex p-3 cursor-pointer items-center justify-center rounded-full bg-white text-custom-black' +
   ' shadow-[0_1px_4px_rgb(0_0_0/0.08)] transition-[scale color] duration-300 ease-out hover:scale-110' +
   ' hover:bg-gray-200 max-mobile:p-2.5'

export default function TrustedBy() {
   const headerRef = useRef<HTMLDivElement>(null)
   const { isInView, isInstant } = useReveal(headerRef, { amount: 0.3 })
   // Стрелки появляются только когда доиграли и заголовок, и подзаголовок
   const [isTitleRevealed, setIsTitleRevealed] = useState(false)
   const [isSubtitleRevealed, setIsSubtitleRevealed] = useState(false)
   const showArrows = isTitleRevealed && isSubtitleRevealed

   const viewportRef = useRef<HTMLDivElement>(null)
   const setRef = useRef<HTMLUListElement>(null)
   const isTrackInView = useInView(viewportRef)
   const reduceMotion = useReducedMotion()

   // Итоговый сдвиг ленты = автопрокрутка + ручной сдвиг стрелками, завёрнутые в ширину одного набора
   const x = useMotionValue(0)
   const autoOffset = useRef(0)
   const nudge = useMotionValue(0)
   const nudgeTarget = useRef(0)
   const setWidth = useRef(0)
   const isHovered = useRef(false)
   const isFocused = useRef(false)

   // Ширину набора меряем заново при ресайзе — от неё зависят шаг стрелок и точка «перескока»
   useEffect(() => {
      const set = setRef.current
      if (!set) return
      const observer = new ResizeObserver(() => (setWidth.current = set.offsetWidth))
      observer.observe(set)
      return () => observer.disconnect()
   }, [])

   useAnimationFrame((_, delta) => {
      if (!isTrackInView || !setWidth.current) return
      // Пауза при наведении и при фокусе с клавиатуры; при reduced motion лента двигается только стрелками
      if (!reduceMotion && !isHovered.current && !isFocused.current) autoOffset.current -= (SPEED * delta) / 1000
      x.set(wrap(-setWidth.current, 0, autoOffset.current + nudge.get()))
   })

   // Сдвиг на один логотип. Цель копится, поэтому быстрые клики складываются, а не обрезают друг друга
   const shift = (direction: 1 | -1) => {
      nudgeTarget.current += (direction * setWidth.current) / LOGOS.length
      animate(nudge, nudgeTarget.current, { type: 'spring', stiffness: 170, damping: 26 })
   }

   // Мышиный клик тоже даёт фокус кнопке — ставим паузу только для фокуса с клавиатуры
   const handleFocus = (event: FocusEvent) => (isFocused.current = event.target.matches(':focus-visible'))
   const handleBlur = () => (isFocused.current = false)

   return (
      <section
         aria-labelledby="trusted-title"
         className="mb-40 px-section-wide max-tablet:mb-32 max-mini-tablet:px-section max-mobile:mb-24"
         onFocus={handleFocus}
         onBlur={handleBlur}
      >
         <div ref={headerRef} className="mb-20 flex items-end justify-between gap-6 max-tablet:mb-14 max-mobile:mb-10 max-mobile:gap-4">
            <div>
               <h2 id="trusted-title" className="mb-3 text-[clamp(28px,3vw,40px)] leading-[110%] font-medium tracking-tighter text-custom-black">
                  <WordsReveal
                     lineAs={'none'}
                     lines={[[{ text: 'Trusted by the' }, { text: 'best.', className: 'text-light-gray' }]]}
                     delay={0.15}
                     stagger={0.08}
                     play={isInView}
                     instant={isInstant}
                     offset="1.2em"
                     duration={1.2}
                     onComplete={() => setIsTitleRevealed(true)}
                  />
               </h2>
               <div className="text-sm max-mobile:text-[12px] text-custom-black">
                  <WordsReveal
                     lineAs={'p'}
                     lines={['Our growth hackers are experts in the identifying and capitalizing on the most']}
                     delay={0.4}
                     stagger={0.03}
                     play={isInView}
                     instant={isInstant}
                     duration={0.8}
                     offset="1.4em"
                     onComplete={() => setIsSubtitleRevealed(true)}
                  />
               </div>
            </div>

            <div className="flex shrink-0 gap-2">
               {(['prev', 'next'] as const).map((direction, index) => (
                  <motion.button
                     key={direction}
                     type="button"
                     aria-label={direction === 'prev' ? 'Previous logo' : 'Next logo'}
                     onClick={() => shift(direction === 'prev' ? 1 : -1)}
                     className={roundButton}
                     style={{ maskImage: revealMask, WebkitMaskImage: revealMask }}
                     initial={{ '--reveal': 0 }}
                     animate={showArrows ? { '--reveal': 1 } : undefined}
                     // Сначала левая, потом правая
                     transition={isInstant ? instantTransition : { duration: 0.7, ease: 'easeOut', delay: index * 0.15 }}
                  >
                     <ArrowIcon direction={direction} />
                  </motion.button>
               ))}
            </div>
         </div>

         {/* Края ленты растворяются маской */}
         <div
            ref={viewportRef}
            className="overflow-hidden mask-[linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)]"
            onPointerEnter={() => (isHovered.current = true)}
            onPointerLeave={() => (isHovered.current = false)}
         >
            <motion.div className="flex w-max will-change-transform" style={{ x }}>
               {Array.from({ length: COPIES }, (_, copy) => (
                  <ul
                     key={copy}
                     ref={copy === 0 ? setRef : undefined}
                     // Копии нужны только для бесшовности — скринридеру хватит первого набора
                     aria-hidden={copy > 0 || undefined}
                     className="flex shrink-0"
                  >
                     {LOGOS.map((logo) => (
                        <li
                           key={logo}
                           className="flex w-48 shrink-0 items-center justify-center text-2xl font-semibold tracking-tight text-light-gray max-mini-tablet:w-40 max-mini-tablet:text-xl max-mobile:w-28 max-mobile:text-lg"
                        >
                           {logo}
                        </li>
                     ))}
                  </ul>
               ))}
            </motion.div>
         </div>
      </section>
   )
}
