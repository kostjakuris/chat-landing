'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Image, { type StaticImageData } from 'next/image'
import { motion, type Target, type Transition } from 'motion/react'
import { instantTransition } from '@/app/components/transitions'
import { useReveal } from '@/app/components/useReveal'
import { choreograph, iconMoves, type Track } from '@/app/components/fallingIconsTimeline'
import cardImage from '@/public/card.jpg'
import slide1 from '@/public/class/slide-1.jpg'
import slide2 from '@/public/class/slide-2.jpg'
import slide3 from '@/public/class/slide-3.jpg'

// ---------- Бегущая строка ----------

type MarqueeItem = { text: string } | { image: StaticImageData; caption?: [string, string] }

const MARQUEE: MarqueeItem[] = [
   { text: 'Inspired by people' },
   { image: slide1 },
   { text: 'New Art Form' },
   { image: cardImage },
   { image: slide2, caption: ['2025', 'Poster'] },
   { image: slide3 },
   { text: 'Join the ride' },
   { image: slide2 },
]

function MarqueeSet({ hidden }: { hidden?: boolean }) {
   return (
      // pr = gap: расстояние на стыке копий такое же, как между элементами
      <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-4 pr-4 max-mobile:gap-3 max-mobile:pr-3">
         {MARQUEE.map((item, index) => (
            <li key={index} className="relative shrink-0">
               {'text' in item ? (
                  <span className="whitespace-nowrap">{item.text}</span>
               ) : (
                  <>
                     <span className="relative block aspect-54/72 w-[54px] overflow-hidden rounded-md max-mobile:w-[42px]">
                        <Image src={item.image} alt="" fill sizes="80px" placeholder="blur" className="object-cover" />
                     </span>
                     {item.caption && (
                        <span className="absolute top-full left-1/2 mt-1.5 -translate-x-1/2 text-center text-[13px] leading-[110%] max-mobile:text-[11px] font-medium tracking-normal uppercase">
                           {item.caption.map((line) => (
                              <span key={line} className="block">
                                 {line}
                              </span>
                           ))}
                        </span>
                     )}
                  </>
               )}
            </li>
         ))}
      </ul>
   )
}

// ---------- Иконки ----------

const iconProps = {
   viewBox: '0 0 32 32',
   fill: 'none',
   stroke: 'currentColor',
   strokeWidth: 1.6,
   strokeLinejoin: 'round',
   strokeLinecap: 'round',
} as const

const SPOKES = Array.from({ length: 8 }, (_, index) => {
   const angle = (index * Math.PI) / 4
   const point = (radius: number) => `${(16 + radius * Math.cos(angle)).toFixed(2)} ${(16 + radius * Math.sin(angle)).toFixed(2)}`
   return `M${point(4.5)} L${point(11)}`
}).join(' ')

// Иконки, которых нет на планшете (max-tablet, остаётся 6) и на мобилке (max-mini-tablet, остаётся 4).
// Сколько иконок видно, JS узнаёт по display, не дублируя брейкпойнты
const DESKTOP_ONLY = 'max-tablet:hidden'
const TABLET_UP = 'max-mini-tablet:hidden'

// Порядок совпадает с раскладками LAYOUTS в fallingIconsTimeline.ts: в каждой — видимые иконки в этом порядке
const ICONS: { svg: ReactNode; hide?: string }[] = [
   // Колесо
   {
      svg: (
         <svg {...iconProps}>
            <circle cx="16" cy="16" r="11" />
            <circle cx="16" cy="16" r="4.5" />
            <path d={SPOKES} />
         </svg>
      ),
   },
   // Оригами-бабочка
   {
      svg: (
         <svg {...iconProps}>
            <path d="M16 16 5 10l4 16zM16 16l11-8-3 14zM16 16l-3-11 7 4zM16 16l4 11-8-3z" />
         </svg>
      ),
   },
   // Кристалл
   {
      svg: (
         <svg {...iconProps}>
            <path d="M6 22 14 6l4 10zM14 6l12 6-8 4M18 16l8 10H10z" />
         </svg>
      ),
      hide: TABLET_UP,
   },
   // Воздушный шар
   {
      svg: (
         <svg {...iconProps}>
            <path d="M16 4C9 4 6 9 6 13c0 5 5 8 7 11h6c2-3 7-6 7-11 0-4-3-9-10-9zM13 27.5h6M16 4l-4 9 4 11M16 4l4 9-4 11M6 13h20" />
         </svg>
      ),
   },
   // Три круга
   {
      svg: (
         <svg {...iconProps}>
            <circle cx="16" cy="11.5" r="6.5" />
            <circle cx="11.5" cy="19.5" r="6.5" />
            <circle cx="20.5" cy="19.5" r="6.5" />
         </svg>
      ),
   },
   // Куб
   {
      svg: (
         <svg {...iconProps}>
            <path d="m16 4 11 6v12l-11 6-11-6V10zM5 10l11 6 11-6M16 16v12" />
         </svg>
      ),
      hide: DESKTOP_ONLY,
   },
   // Гранёное сердце
   {
      svg: (
         <svg {...iconProps}>
            <path d="M16 27 4 13l5-7 7 4 7-4 5 7zM4 13h24M9 6l3 7 4 14 4-14 3-7M16 10l-4 3M16 10l4 3" />
         </svg>
      ),
      hide: TABLET_UP,
   },
   // Перо
   {
      svg: (
         <svg {...iconProps}>
            <path d="m20 4 8 8-14 14-9 1 1-9zM6 18l8 8M5 27l5.5-5.5M17 7l8 8" />
            <circle cx="12" cy="20" r="1.6" />
         </svg>
      ),
      hide: DESKTOP_ONLY,
   },
   // Бумажная птица
   {
      svg: (
         <svg {...iconProps}>
            <path d="m4 10 10 4 14-8-8 12 2 10-8-8-10 2 8-6zM14 14v6M14 14l6 4" />
         </svg>
      ),
      hide: DESKTOP_ONLY,
   },
]

// ---------- Анимация ----------

// Высота блока — от ширины по пропорциям макета, но не ниже min-h (340px, на мобилке 280px): над кучей
// (с отскоком трёх кругов) должна помещаться бегущая строка. Пропорции держит ::before с padding-top в % от ширины,
// а не aspect-ratio: с aspect-ratio min-height переносился на ширину, и уже ~860px блок не сужался, а вылезал за экран
const BLOCK_ASPECT = 683 / 271
// Диаметр иконки на десктопе, px — как --icon-size у блока. С laptop и уже меньше, реальный размер меряем
const MAX_ICON_SIZE = 104

// Размеры в px и индексы видимых иконок из ICONS
type Layout = { width: number; height: number; icon: number; visible: number[] }

// Раскладка до первого замера — максимальная: контейнер на всю ширину (1400px минус отступы), все иконки, десктопный размер.
// Реальный блок не больше, поэтому иконки до замера гарантированно стоят за верхним краем
const DEFAULT_LAYOUT: Layout = {
   width: 1368,
   height: 1368 / BLOCK_ASPECT,
   icon: MAX_ICON_SIZE,
   visible: ICONS.map((_, index) => index),
}

const isSameLayout = (a: Layout, b: Layout) =>
   a.width === b.width && a.height === b.height && a.icon === b.icon && a.visible.join() === b.visible.join()

const toTransition = ({ times, ease, duration }: Track): Transition => ({ times, ease, duration })

// Анимации по индексам ICONS; у скрытых иконок — undefined
const buildAnimations = ({ width, height, icon, visible }: Layout) => {
   // Иконка стоит в левом нижнем углу: координаты центра в диаметрах переводятся в сдвиг в px
   const toX = (v: number) => (v - 0.5) * icon
   const toY = (v: number) => -(v - 0.5) * icon
   const moves = choreograph(iconMoves(width / icon, visible.length), height / icon)
   const animations: ({ initial: Target; animate: Target; transition: Transition } | undefined)[] = []
   moves.forEach(({ x, y, rotate }, order) => {
      animations[visible[order]] = {
         initial: { x: toX(x.values[0]), y: toY(y.values[0]), rotate: rotate.values[0] },
         animate: { x: x.values.map(toX), y: y.values.map(toY), rotate: rotate.values },
         transition: { x: toTransition(x), y: toTransition(y), rotate: toTransition(rotate) },
      }
   })
   return animations
}

export default function InspiredBy() {
   const blockRef = useRef<HTMLElement>(null)
   const iconRefs = useRef<(HTMLLIElement | null)[]>([])
   const { isInView, isInstant } = useReveal(blockRef, { amount: 0.4 })

   // От ширины зависят места у правого края, от высоты — старт падения, от брейкпойнта — размер и число иконок.
   // Меряем при каждом ресайзе: смена брейкпойнта всегда меняет и ширину блока
   const [layout, setLayout] = useState(DEFAULT_LAYOUT)
   useEffect(() => {
      const block = blockRef.current
      if (!block) return
      const observer = new ResizeObserver(() => {
         const icons = iconRefs.current
         const visible = ICONS.flatMap((_, index) => {
            const item = icons[index]
            return item && getComputedStyle(item).display !== 'none' ? [index] : []
         })
         const icon = icons[visible[0]]?.offsetWidth ?? MAX_ICON_SIZE
         const next = { width: block.clientWidth, height: block.clientHeight, icon, visible }
         setLayout((current) => (isSameLayout(current, next) ? current : next))
      })
      observer.observe(block)
      return () => observer.disconnect()
   }, [])

   // Раскладка на момент запуска. Если после него блок изменился, иконки сразу встают в новые конечные места, без повтора анимации
   const [playLayout, setPlayLayout] = useState<Layout | null>(null)
   if (isInView && playLayout === null) setPlayLayout(layout)
   const isResized = playLayout !== null && !isSameLayout(playLayout, layout)

   const animations = buildAnimations(layout)

   return (
      <section
         ref={blockRef}
         aria-label="Inspired by people"
         className="relative mx-section-wide mb-8 min-h-[340px] overflow-hidden rounded-[28px] bg-[#ebff74] text-custom-black [--icon-size:104px] before:block before:pt-(--block-pad) max-laptop:[--icon-size:88px] max-tablet:[--icon-size:80px] max-mini-tablet:[--icon-size:72px] max-mobile:min-h-[280px] max-mobile:rounded-[20px] max-mobile:[--icon-size:60px]"
         style={{ '--block-pad': `${100 / BLOCK_ASPECT}%` } as CSSProperties}
      >
         <div className="absolute top-0 left-0 flex w-max animate-marquee pt-8 text-[70px] max-laptop:text-[60px] leading-none font-medium tracking-[-0.04em] motion-reduce:animate-none max-tablet:text-[44px] max-mobile:pt-6 max-mobile:text-[34px]">
            <MarqueeSet />
            <MarqueeSet hidden />
         </div>

         <ul aria-hidden className="pointer-events-none absolute inset-0">
            {ICONS.map(({ svg, hide }, index) => {
               // До замера видны все иконки (DEFAULT_LAYOUT), поэтому initial при монтировании есть у каждой
               const animation = animations[index]
               return (
                  <motion.li
                     key={index}
                     ref={(item) => {
                        iconRefs.current[index] = item
                     }}
                     className={`absolute bottom-0 left-0 flex w-(--icon-size) items-center justify-center rounded-full bg-white p-3 max-tablet:p-2.5 max-mobile:p-2 ${hide ?? ''}`}
                     initial={animation?.initial}
                     animate={playLayout !== null ? animation?.animate : undefined}
                     transition={isInstant || isResized ? instantTransition : animation?.transition}
                  >
                     {svg}
                  </motion.li>
               )
            })}
         </ul>
      </section>
   )
}
