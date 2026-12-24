'use client'

import { useRef, type ReactNode } from 'react'
import Image from 'next/image'
import { motion } from 'motion/react'
import { CTA_REVEAL_OFFSET, ctaRevealTransition } from '@/app/components/CtaButtons'
import { instantTransition } from '@/app/components/transitions'
import { useReveal } from '@/app/components/useReveal'
// Одна картинка на обе карточки — временно, пока нет своих
import cardImage from '@/public/card.jpg'

// ---------- Иконки ----------

const iconProps = {
   viewBox: '0 0 24 24',
   fill: 'none',
   stroke: 'currentColor',
   strokeWidth: 1.6,
   strokeLinejoin: 'round',
   strokeLinecap: 'round',
   className: 'size-[26px]',
} as const

const PenIcon = (
   <svg {...iconProps}>
      <circle cx="12" cy="12" r="10" />
      <path d="m14.5 7 2.5 2.5-6.5 6.5-3 .5.5-3zM13 8.5l2.5 2.5" />
   </svg>
)

const StampIcon = (
   <svg {...iconProps}>
      <rect x="2" y="2" width="20" height="20" rx="10" />
      <circle cx="12" cy="9" r="2.5" />
      <path d="M10.5 11.5 10 14h4l-.5-2.5M7 14h10v2.5H7zM8 18h8" />
   </svg>
)

// ---------- Карточки ----------

type Card = {
   icon: ReactNode
   title: [string, string]
   text: string[]
   button: string
   // light — светлый текст на тёмной подложке, dark — тёмный текст на светлой
   tone: 'light' | 'dark'
}

const CARDS: Card[] = [
   {
      icon: PenIcon,
      title: ['Meets', 'new people'],
      text: ['Creators and enthusiasts to share', 'discover, and purchase unique artworks'],
      button: "Let's Meet",
      tone: 'light',
   },
   {
      icon: StampIcon,
      title: ['Archive', 'of new arts'],
      text: ['Canvas Carousel is the platform where artists can ride the wave of', ' creativity, showcasing their' + ' work to a broad audience.'],
      button: 'Archives',
      tone: 'dark',
   },
]

const TONES = {
   light: {
      card: 'text-white',
      // Затемнение снизу, чтобы белый текст читался на любой картинке
      scrim: 'from-black/60',
      text: 'text-white/80',
      button: 'bg-white text-custom-black',
   },
   dark: {
      card: 'text-custom-black',
      // Осветление снизу под тёмный текст, как белый фон у карточки в макете
      scrim: 'from-white/90',
      text: 'text-dark-gray',
      button: 'bg-custom-black text-white',
   },
} as const

// Задержка между появлением карточек, секунды
const CARD_STAGGER = 0.15

function ArtCardItem({ icon, title, text, button, tone, index }: Card & { index: number }) {
   const styles = TONES[tone]
   // Каждая карточка следит за собой сама: в ряд они попадают в экран вместе (и играют со сдвигом по index),
   // а в столбик вторая карточка ниже первой и должна появляться, только когда до неё доскроллят
   const cardRef = useRef<HTMLLIElement>(null)
   const { isInView: play, isInstant: instant } = useReveal(cardRef, { amount: 0.3 })

   return (
      // Картинка и текстовый блок лежат в одной области сетки 'card' друг на друге; текст прижат к низу через self-end
      <motion.li
         ref={cardRef}
         className={`relative grid aspect-[570/645] flex-1 overflow-hidden max-tablet:w-full max-tablet:max-w-[570px] max-tablet:flex-none max-mobile:aspect-4/5 rounded-[24px] bg-white shadow-[0_4px_24px_rgb(0_0_0/0.06)] [grid-template-areas:'card'] will-change-transform ${styles.card}`}
         initial={{ opacity: 0, y: CTA_REVEAL_OFFSET }}
         animate={play ? { opacity: 1, y: 0 } : undefined}
         transition={instant ? instantTransition : ctaRevealTransition(index * CARD_STAGGER)}
      >
         <Image
            src={cardImage}
            alt=""
            sizes="(max-width: 1023px) min(100vw, 570px), 570px"
            placeholder="blur"
            className="size-full object-cover [grid-area:card]"
         />
         <div aria-hidden className={`h-1/2 self-end bg-linear-to-t to-transparent [grid-area:card] ${styles.scrim}`} />

         {/* Отступы — дорожки сетки, а не padding: боковые 40px — крайние колонки, нижний 48px — последняя строка,
             строка 24px — зазор между иконкой и заголовком и заодно верхний отступ размытия.
             Поэтому слой размытия растягивается до краёв карточки, а отступы заданы в одном месте */}
         <div className="isolate grid grid-cols-[40px_1fr_40px] grid-rows-[auto_24px_auto_auto_auto_48px] self-end [grid-area:card] [grid-template-areas:'._icon_.'_'._._.'_'._title_.'_'._text_.'_'._button_.'_'._._.'] max-mobile:grid-cols-[24px_1fr_24px] max-mobile:grid-rows-[auto_20px_auto_auto_auto_32px]">
            <div aria-hidden className="col-span-full row-[2/-1] -z-10 backdrop-blur-xs mask-[linear-gradient(to_bottom,transparent,black_24px)]" />

            <div aria-hidden className="[grid-area:icon]">
               {icon}
            </div>
            <h3 className="mb-[16px] flex flex-col text-[44px] leading-[100%] font-medium tracking-tighter [grid-area:title] max-tablet:text-[32px] max-mobile:text-[28px]">
               {title.map((line) => (
                  <span key={line}>{line}</span>
               ))}
            </h3>
            <div className={`mb-[32px] text-[14px] text-[12px] leading-[150%] [grid-area:text] max-mobile:mb-[24px] ${styles.text}`}>
               {text.map((line, index) => (
                  <p key={index}>{line}</p>
               ))}
            </div>
            <button
               type="button"
               className={`w-fit cursor-pointer rounded-full px-[32px] py-[10px] text-[14px] max-mobile:text-[12px] font-medium transition-[scale] duration-300 ease-out [grid-area:button] hover:scale-105 ${styles.button}`}
            >
               {button}
            </button>
         </div>
      </motion.li>
   )
}

export default function MeetAndArchive() {
   return (
      <section aria-label="Meet and archive" className="mb-40 max-tablet:mb-32 max-mobile:mb-24">
         <ul className="flex justify-center gap-[16px] px-section-wide max-tablet:flex-col max-tablet:items-center">
            {CARDS.map((card, index) => (
               <ArtCardItem key={card.button} {...card} index={index} />
            ))}
         </ul>
      </section>
   )
}
