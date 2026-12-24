'use client'

import { type CSSProperties, useRef, useState } from 'react'
import Image from 'next/image'
import { motion, type Transition } from 'motion/react'
import ChatBubble from '@/app/components/ChatBubble'
import { instantTransition, popTransition } from '@/app/components/transitions'
import { useReveal } from '@/app/components/useReveal'
import cardImage from '@/public/card.jpg'

// ---------- Сетка ----------
// Координаты в единицах, где 100 — ширина блока. Блок держит пропорции через aspect-ratio,
// поэтому в разметке горизонталь переводится в % ширины, а вертикаль — в % высоты блока

// Пять колонок, от крайних к центральной карточки крупнее. x — центр колонки, w — ширина карточки
const COLUMNS = [
   { x: 7.17, w: 14.33 },
   { x: 26.2, w: 16.46 },
   { x: 50, w: 18 },
   { x: 73.8, w: 16.46 },
   { x: 92.83, w: 14.33 },
] as const
const CENTER_COLUMN = 2
const CARD_ASPECT = 1.25
const ROW_GAP = 7

// Высота блока задаётся центральной колонкой: три карточки и два зазора
const BLOCK_HEIGHT = 3 * COLUMNS[CENTER_COLUMN].w * CARD_ASPECT + 2 * ROW_GAP
const CENTER_Y = BLOCK_HEIGHT / 2
const toHeightPercent = (value: number) => `${(value / BLOCK_HEIGHT) * 100}%`

// Центральная карточка в конце анимации, в процентах от размеров блока
const HERO_WIDTH = 30
const HERO_HEIGHT = toHeightPercent(HERO_WIDTH * 1.24)

// Средние ряды всех колонок стоят на одной линии, поэтому верх и низ сетки идут «лесенкой»:
// чем меньше карточка, тем дальше её край от края блока.
// Каждая карточка стартует из центра блока: сдвиг задан в процентах её собственного размера
const CARDS = COLUMNS.flatMap(({ x, w }, column) => {
   const h = w * CARD_ASPECT
   const ring = Math.abs(column - CENTER_COLUMN)
   return [-1, 0, 1]
      .filter((row) => !(column === CENTER_COLUMN && row === 0))
      .map((row) => {
         const offsetY = row * (h + ROW_GAP)
         return {
            key: `${column}-${row}`,
            ring,
            style: { left: `${x - w / 2}%`, top: toHeightPercent(CENTER_Y + offsetY - h / 2), width: `${w}%`, height: toHeightPercent(h) },
            fromX: `${((50 - x) / w) * 100}%`,
            fromY: `${(-offsetY / h) * 100}%`,
         }
      })
})
// Крайние карточки стартуют последними: окончание их анимации — конец всей последовательности
const LAST_CARD_KEY = CARDS.find((card) => card.ring === CENTER_COLUMN)!.key

// ---------- Анимация ----------

// Блок запускается, когда его верх поднялся выше 70% высоты экрана
const TRIGGER_MARGIN = '0px 0px -30% 0px'

const SHRINK_TRANSITION = { duration: 1.4, ease: [0.65, 0, 0.35, 1] } as const
// Карточки начинают разъезжаться, когда центральная сжалась до половины ширины блока
const SPREAD_AT_WIDTH = 50
// Ширина и высота центральной карточки смешиваются по прогрессу --shrink (0 → 1), так Motion анимирует одно число,
// а не переход от calc() к процентам. Разъезд стартует, когда прогресс дошёл до той же доли пути 100% → HERO_WIDTH
const SPREAD_AT_PROGRESS = (100 - SPREAD_AT_WIDTH) / (100 - HERO_WIDTH)
const mixShrink = (from: string, to: string) => `calc(${from} * (1 - var(--shrink)) + ${to} * var(--shrink))`
// Веер сжат боковыми margin блока, а центральная карточка на старте выходит за них на всю ширину контейнера
const HERO_START_WIDTH = '(100% + 2 * var(--spacing-section-wide))'
const SPREAD_TRANSITION = { duration: 1.1, ease: [0.22, 1, 0.36, 1] } as const
const SPREAD_STAGGER = 0.1
const HIDDEN_SCALE = 0.6
// На планшете и мобилке (max-tablet) веера нет: центральная карточка одна и выезжает снизу.
// Прогресс --rise (0 → 1) живёт на li карточки и наследуется ею; на десктопе классы с --rise не действуют
const RISE_TRANSITION = { duration: 0.8, ease: [0.22, 1, 0.36, 1] } as const
// Проявление Like и подписи после того, как сетка разъехалась
const OVERLAY_TRANSITION: Transition = { duration: 0.5, ease: 'easeOut' }
// Like выскакивает сразу, подпись @artist — следом за ним
const BUBBLE_DELAY = 0.15

const ACCENT = '#d4471c'

// Сжатие центральной карточки идёт от useInView, здесь только то, что начинается после него
type Phase = 'shrink' | 'spread' | 'done'

export default function ArtistWall() {
   const blockRef = useRef<HTMLDivElement>(null)
   const firstCardRef = useRef<HTMLLIElement>(null)
   const { isInView, isInstant } = useReveal(blockRef, { margin: TRIGGER_MARGIN })
   // Веер скрыт классом max-tablet:hidden — по нему и узнаём режим, не дублируя брейкпойнт в JS
   const isCompact = () => !!firstCardRef.current && getComputedStyle(firstCardRef.current).display === 'none'
   const [animatedPhase, setPhase] = useState<Phase>('shrink')
   // Пришёл в экран сверху (скролл вверх) — сразу конечное состояние, все переходы мгновенные
   const phase = isInstant ? 'done' : animatedPhase

   const isSpread = phase === 'spread' || phase === 'done'
   const isDone = phase === 'done'
   const overlayTransition = isInstant ? instantTransition : OVERLAY_TRANSITION

   return (
      <section aria-label="Featured artists" className="mb-40 max-tablet:mb-20">
         {/* Карточки и центральная карточка исключены из scroll anchoring ([overflow-anchor:none]): при перезагрузке
             браузер привязывает восстановленный скролл к видимому элементу и подкручивает страницу, когда тот сдвигается.
             Анимированные элементы меняют размер и положение, и скролл уезжал вслед за ними.
             Якорем становится сам список — его размер задан пропорциями и не меняется.
             Пропорции — через переменную, чтобы на max-tablet их снял класс (inline aspect-ratio класс не перебил бы) */}
         <ul
            ref={blockRef as never}
            className="relative mx-section-wide aspect-(--wall-aspect) max-tablet:aspect-auto"
            style={{ '--wall-aspect': `100 / ${BLOCK_HEIGHT}` } as CSSProperties}
         >
            {CARDS.map(({ key, ring, style, fromX, fromY }, index) => (
               <motion.li
                  key={key}
                  ref={index === 0 ? firstCardRef : undefined}
                  className="absolute will-change-transform [overflow-anchor:none] max-tablet:hidden"
                  style={style}
                  initial={{ x: fromX, y: fromY, scale: HIDDEN_SCALE, opacity: 0 }}
                  animate={isSpread ? { x: 0, y: 0, scale: 1, opacity: 1 } : undefined}
                  transition={isInstant ? instantTransition : { ...SPREAD_TRANSITION, delay: ring * SPREAD_STAGGER }}
                  onAnimationComplete={key === LAST_CARD_KEY ? () => setPhase('done') : undefined}
               >
                  <Image src={cardImage} alt="" fill sizes="20vw" placeholder="blur" className="object-cover rounded-[28px]" />
               </motion.li>
            ))}

            <motion.li
               className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center [overflow-anchor:none] max-tablet:static"
               initial={{ '--rise': 0 }}
               animate={isInView ? { '--rise': 1 } : undefined}
               transition={isInstant ? instantTransition : RISE_TRANSITION}
               onAnimationComplete={() => {
                  if (isCompact()) setPhase('done')
               }}
            >
               <motion.div
                  // Фон занимает всю сетку по номерам линий, Like и подпись — свои области поверх него.
                  // overflow-hidden обрезает размытие подписи по скруглению карточки.
                  // shrink-0: на старте карточка шире своего li, иначе flex сжал бы её обратно до ширины веера.
                  // Размеры идут через переменные, чтобы на max-tablet их перебили классы: там карточка статична
                  // и держит пропорции HERO, а --shrink ни на что не влияет. min-h-0 снимает минимальную высоту по контенту,
                  // иначе картинка растянула бы карточку сверх aspect-ratio
                  className="pointer-events-auto relative grid h-(--hero-h) w-(--hero-w) shrink-0 grid-cols-[1fr_auto] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-3xl shadow-[0_20px_56px_rgb(0_0_0/0.12)] will-change-[width,height] [grid-template-areas:'._like'_'._.'_'footer_footer'] lg:rounded-[40px] max-tablet:aspect-[100/124] max-tablet:h-auto max-tablet:min-h-0 max-tablet:w-[60%] max-tablet:translate-y-[calc((1_-_var(--rise))_*_48px)] max-tablet:opacity-(--rise) max-tablet:will-change-[opacity,translate] max-mini-tablet:w-[75%] max-mobile:w-full"
                  style={
                     {
                        '--hero-w': mixShrink(HERO_START_WIDTH, `${HERO_WIDTH}%`),
                        '--hero-h': mixShrink('100%', HERO_HEIGHT),
                     } as CSSProperties
                  }
                  initial={{ '--shrink': 0 }}
                  animate={isInView ? { '--shrink': 1 } : undefined}
                  transition={isInstant ? instantTransition : SHRINK_TRANSITION}
                  onUpdate={(latest) => {
                     if (Number(latest['--shrink']) >= SPREAD_AT_PROGRESS) {
                        setPhase((current) => (current === 'shrink' ? 'spread' : current))
                     }
                  }}
               >
                  {/* min-size 0, иначе собственная высота картинки растягивает строки сетки */}
                  <Image
                     src={cardImage}
                     alt="Trisha Woodward artwork"
                     sizes="(min-width: 1400px) 1400px, 100vw"
                     placeholder="blur"
                     className="size-full min-h-0 min-w-0 object-cover [grid-area:1/1/-1/-1]"
                  />

                  <motion.button
                     type="button"
                     className="m-4 flex cursor-pointer [grid-area:like] items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-custom-black transition-[scale] duration-300 ease-out will-change-transform hover:scale-105"
                     style={{ transformOrigin: '100% 0%' }}
                     initial={{ opacity: 0, scale: 0.3, rotate: 8 }}
                     animate={isDone ? { opacity: 1, scale: 1, rotate: 0 } : undefined}
                     transition={isInstant ? instantTransition : popTransition()}
                  >
                     <svg viewBox="0 0 24 24" className="size-3 fill-current" aria-hidden>
                        <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.1 5.3 3 1.7-1.9 3.2-3 5.3-3 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21Z" />
                     </svg>
                     Like
                  </motion.button>

                  {/* Подпись прижата к низу и бокам, отступы внутри — размытие доходит до края карточки.
                      Маска плавно гасит размытие сверху. Только opacity: сдвиг открыл бы щель под размытием */}
                  <motion.div
                     className="flex items-center gap-3 px-5 pt-8 pb-5 text-white backdrop-blur-[2px] [grid-area:footer] [mask-image:linear-gradient(to_bottom,transparent,black_40%)]"
                     initial={{ opacity: 0 }}
                     animate={isDone ? { opacity: 1 } : undefined}
                     transition={overlayTransition}
                  >
                     <div className="relative size-9 shrink-0 overflow-hidden rounded-lg">
                        <Image src={cardImage} alt="" fill className="object-cover" />
                     </div>
                     <div className="flex flex-col gap-0.5 leading-tight">
                        <span className="text-sm font-semibold">Trisha Woodward</span>
                        <span className="text-xs text-white/75">from ArtRoss</span>
                     </div>
                  </motion.div>

                  <ChatBubble
                     text="@artist"
                     color={ACCENT}
                     tail="left"
                     rotate={-10}
                     show={isDone}
                     instant={isInstant}
                     delay={BUBBLE_DELAY}
                     className="top-[34%] left-[10%] px-3"
                  />
               </motion.div>
            </motion.li>
         </ul>
      </section>
   )
}
