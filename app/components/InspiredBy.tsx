'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Image, { type StaticImageData } from 'next/image'
import { motion, type Transition } from 'motion/react'
import { instantTransition } from '@/app/components/transitions'
import { useReveal } from '@/app/components/useReveal'
import { choreograph, ICON_SIZE, iconMoves, type Track } from '@/app/components/fallingIconsTimeline'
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
      <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-4 pr-4">
         {MARQUEE.map((item, index) => (
            <li key={index} className="relative shrink-0">
               {'text' in item ? (
                  <span className="whitespace-nowrap">{item.text}</span>
               ) : (
                  <>
                     <span className="relative block aspect-54/72 w-[54px] overflow-hidden rounded-md">
                        <Image src={item.image} alt="" fill sizes="80px" placeholder="blur" className="object-cover" />
                     </span>
                     {item.caption && (
                        <span className="absolute top-full left-1/2 mt-1.5 -translate-x-1/2 text-center text-[13px] leading-[110%] font-medium tracking-normal uppercase">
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

// Порядок совпадает с ICON_MOVES в fallingIconsTimeline.ts
const ICONS: ReactNode[] = [
   // Колесо
   <svg key="wheel" {...iconProps}>
      <circle cx="16" cy="16" r="11" />
      <circle cx="16" cy="16" r="4.5" />
      <path d={SPOKES} />
   </svg>,
   // Оригами-бабочка
   <svg key="butterfly" {...iconProps}>
      <path d="M16 16 5 10l4 16zM16 16l11-8-3 14zM16 16l-3-11 7 4zM16 16l4 11-8-3z" />
   </svg>,
   // Кристалл
   <svg key="crystal" {...iconProps}>
      <path d="M6 22 14 6l4 10zM14 6l12 6-8 4M18 16l8 10H10z" />
   </svg>,
   // Воздушный шар
   <svg key="balloon" {...iconProps}>
      <path d="M16 4C9 4 6 9 6 13c0 5 5 8 7 11h6c2-3 7-6 7-11 0-4-3-9-10-9zM13 27.5h6M16 4l-4 9 4 11M16 4l4 9-4 11M6 13h20" />
   </svg>,
   // Три круга
   <svg key="venn" {...iconProps}>
      <circle cx="16" cy="11.5" r="6.5" />
      <circle cx="11.5" cy="19.5" r="6.5" />
      <circle cx="20.5" cy="19.5" r="6.5" />
   </svg>,
   // Куб
   <svg key="cube" {...iconProps}>
      <path d="m16 4 11 6v12l-11 6-11-6V10zM5 10l11 6 11-6M16 16v12" />
   </svg>,
   // Гранёное сердце
   <svg key="heart" {...iconProps}>
      <path d="M16 27 4 13l5-7 7 4 7-4 5 7zM4 13h24M9 6l3 7 4 14 4-14 3-7M16 10l-4 3M16 10l4 3" />
   </svg>,
   // Перо
   <svg key="pen" {...iconProps}>
      <path d="m20 4 8 8-14 14-9 1 1-9zM6 18l8 8M5 27l5.5-5.5M17 7l8 8" />
      <circle cx="12" cy="20" r="1.6" />
   </svg>,
   // Бумажная птица
   <svg key="bird" {...iconProps}>
      <path d="m4 10 10 4 14-8-8 12 2 10-8-8-10 2 8-6zM14 14v6M14 14l6 4" />
   </svg>,
]

// ---------- Анимация ----------

// Высота блока — от ширины по пропорциям макета, но не ниже MIN_HEIGHT: иконки и текст в px не уменьшаются,
// а над кучей (с отскоком трёх кругов) должна помещаться бегущая строка
const BLOCK_ASPECT = 683 / 271
const MIN_HEIGHT = 340

type Size = { width: number; height: number }

// Размер блока в диаметрах до первого замера — максимальный: контейнер на всю ширину (1400px минус отступы).
// Реальный блок не больше, поэтому иконки до замера гарантированно стоят за верхним краем
const DEFAULT_SIZE: Size = { width: 1368 / ICON_SIZE, height: 1368 / BLOCK_ASPECT / ICON_SIZE }

const isSameSize = (a: Size, b: Size) => a.width === b.width && a.height === b.height

// Иконка стоит в левом нижнем углу: координаты центра в диаметрах переводятся в сдвиг в px
const toX = (v: number) => (v - 0.5) * ICON_SIZE
const toY = (v: number) => -(v - 0.5) * ICON_SIZE

const toTransition = ({ times, ease, duration }: Track): Transition => ({ times, ease, duration })

const buildAnimations = ({ width, height }: Size) =>
   choreograph(iconMoves(width), height).map(({ x, y, rotate }) => ({
      initial: { x: toX(x.values[0]), y: toY(y.values[0]), rotate: rotate.values[0] },
      animate: { x: x.values.map(toX), y: y.values.map(toY), rotate: rotate.values },
      transition: { x: toTransition(x), y: toTransition(y), rotate: toTransition(rotate) },
   }))

export default function InspiredBy() {
   const blockRef = useRef<HTMLElement>(null)
   const { isInView, isInstant } = useReveal(blockRef, { amount: 0.4 })

   // От ширины зависят места у правого края, от высоты — старт падения. Меряем при каждом ресайзе
   const [size, setSize] = useState(DEFAULT_SIZE)
   useEffect(() => {
      const block = blockRef.current
      if (!block) return
      const observer = new ResizeObserver(() => {
         const next = { width: block.clientWidth / ICON_SIZE, height: block.clientHeight / ICON_SIZE }
         setSize((current) => (isSameSize(current, next) ? current : next))
      })
      observer.observe(block)
      return () => observer.disconnect()
   }, [])

   // Размер на момент запуска. Если после него блок изменился, иконки сразу встают в новые конечные места, без повтора анимации
   const [playSize, setPlaySize] = useState<Size | null>(null)
   if (isInView && playSize === null) setPlaySize(size)
   const isResized = playSize !== null && !isSameSize(playSize, size)

   const animations = buildAnimations(size)

   return (
      <section
         ref={blockRef}
         aria-label="Inspired by people"
         className="relative mx-section-wide mb-8 overflow-hidden rounded-[28px] bg-[#ebff74] text-custom-black"
         style={{ aspectRatio: BLOCK_ASPECT, minHeight: MIN_HEIGHT }}
      >
         <div className="flex w-max animate-marquee pt-8 text-[70px] leading-none font-medium tracking-[-0.04em] motion-reduce:animate-none">
            <MarqueeSet />
            <MarqueeSet hidden />
         </div>

         <ul aria-hidden className="pointer-events-none absolute inset-0">
            {ICONS.map((icon, index) => {
               const animation = animations[index]
               return (
                  <motion.li
                     key={index}
                     className="absolute bottom-0 left-0 flex items-center justify-center rounded-full bg-white p-3"
                     style={{ width: ICON_SIZE }}
                     initial={animation.initial}
                     animate={playSize !== null ? animation.animate : undefined}
                     transition={isInstant || isResized ? instantTransition : animation.transition}
                  >
                     {icon}
                  </motion.li>
               )
            })}
         </ul>
      </section>
   )
}
