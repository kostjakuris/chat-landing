'use client'

import { useRef, type CSSProperties } from 'react'
import { motion } from 'motion/react'
import WordsReveal, { type RevealLine } from '@/app/components/WordsReveal'
import { CTA_REVEAL_OFFSET, ctaRevealTransition } from '@/app/components/CtaButtons'
import { instantTransition, popTransition } from '@/app/components/transitions'
import { useReveal } from '@/app/components/useReveal'

// ---------- Текст ----------

const ACCENT = '#e4661f'

const TITLE_LINES: RevealLine[] = ['Membership']
const DESCRIPTION_LINES: RevealLine[] = [
   'Offering buyers a chance to own a piece of that narrative. This',
   'platform is where stories come alive through art.',
]

const countWords = (lines: RevealLine[]) => lines.join(' ').split(' ').filter(Boolean).length

const REVEAL_OFFSET = '1.3em'
const REVEAL_DURATION = 1.2
const TITLE_STAGGER = 0.05
const DESCRIPTION_STAGGER = 0.02
// Иконка → заголовок → описание: каждая часть стартует, когда предыдущая выпустила последнее слово
const TITLE_DELAY = 0.1
const DESCRIPTION_DELAY = TITLE_DELAY + countWords(TITLE_LINES) * TITLE_STAGGER
// Карточки появляются вместе с описанием
const CARDS_DELAY = DESCRIPTION_DELAY
// Бейдж Popular выскакивает, когда карточки уже почти встали на место
const BADGE_DELAY = CARDS_DELAY + 0.6

function MembershipIconBadge() {
   return (
      <span className="flex items-center justify-center rounded-full p-1.5 border border-black/10 bg-white text-custom-black shadow-[0_1px_4px_rgb(0_0_0/0.06)]">
         <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
            <path d="M4 8.5a2 2 0 0 1 2-2h2.2l1.3-2h5l1.3 2H18a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
            <circle cx="12" cy="13" r="3.2" />
         </svg>
      </span>
   )
}

// ---------- Тарифы ----------

type Plan = {
   name: string
   dollars: string
   cents: string
   note: string
   // Наклон карточки в веере, градусы
   rotate: number
   featured?: boolean
}

const PLANS: Plan[] = [
   { name: 'Monthly', dollars: '9', cents: '99', note: 'Regular monthly payment', rotate: -3 },
   { name: 'Quarterly', dollars: '12', cents: '99', note: 'Regular monthly payment', rotate: 0, featured: true },
   { name: 'Annually', dollars: '19', cents: '99', note: 'Plus 56% off for 1 year', rotate: 4 },
]

type PlanCardProps = Plan & {
   play: boolean
   instant: boolean
}

function PlanCard({ name, dollars, cents, note, rotate, featured, play, instant }: PlanCardProps) {
   return (
      <li
         className={`relative flex aspect-26/25 flex-1 first:translate-x-[10px] last:z-11 last:translate-x-[-10px] flex-col gap-[14px] rounded-[14px] py-[12px] px-[16px] shadow-[0_0.75em_2em_rgb(0_0_0/0.08),0_1px_3px_rgb(0_0_0/0.05)] max-tablet:min-w-0 max-tablet:gap-[10px] max-tablet:rounded-[12px] max-tablet:px-[14px] max-tablet:py-[12px] max-mobile:gap-[8px] max-mobile:rounded-[10px] max-mobile:p-[10px] max-mobile:first:translate-x-[6px] max-mobile:last:translate-x-[-6px] ${
            featured ? 'z-10 bg-(--accent) text-white' : 'bg-white mt-[18px] text-custom-black max-tablet:mt-[14px] max-mobile:mt-[12px]'
         }`}
         style={{ rotate: `${rotate}deg` }}
      >
         <p className="text-[18px] font-medium tracking-tight max-tablet:text-[16px] max-mobile:text-[12px]">{name}</p>

         {/* text-box-trim обрезает строку до высоты цифр (cap height) и базовой линии:
             верх $ совпадает с верхом цифр, низ центов — с их базовой линией */}
         <p className="flex items-start leading-none font-semibold tracking-tighter">
            <span aria-hidden className="mr-[5px] text-[20px] max-tablet:text-[16px] max-mobile:mr-[3px] max-mobile:text-[12px]">
               $
            </span>
            <span
               className={`mr-[3px] py-[1px] text-[60px] [text-box:trim-both_cap_alphabetic] max-tablet:text-[40px] max-mobile:mr-[2px] max-mobile:text-[32px] ${featured ? 'text-white/70' : ''}`}
            >
               {dollars}
            </span>
            <span
               className={`mt-auto pb-[2px] text-[20px] font-medium [text-box:trim-both_cap_alphabetic] max-tablet:text-[16px] max-mobile:pb-[1px] max-mobile:text-[12px] ${featured ? 'text-white/70' : 'text-dark-gray'}`}
            >
               <span>.</span>
               <span>{cents}</span>
            </span>
         </p>

         <p
            className={`mt-auto whitespace-nowrap text-[14px] max-tablet:whitespace-normal max-tablet:text-[12px] max-tablet:leading-[130%] max-mobile:text-[11px] ${featured ? 'text-white/80' : 'text-light-gray'}`}
         >
            {note}
         </p>

         {featured && (
            <motion.span
               className="absolute top-[20px] right-[10px] rounded-full bg-white px-[0.8em] py-[0.35em] text-[12px] font-semibold text-custom-black transition-[scale] duration-300 ease-out will-change-transform hover:scale-110 max-tablet:right-[8px] max-tablet:text-[10px] max-mobile:right-[6px] max-mobile:text-[9px]"
               initial={{ opacity: 0, scale: 0, rotate: -24 }}
               animate={play ? { opacity: 1, scale: 1, rotate: 12 } : undefined}
               transition={instant ? instantTransition : popTransition(BADGE_DELAY)}
            >
               Popular
            </motion.span>
         )}
      </li>
   )
}

export default function Membership() {
   const textRef = useRef<HTMLDivElement>(null)
   const { isInView: isTextInView, isInstant } = useReveal(textRef, { amount: 0.6 })
   const reveal = { play: isTextInView, instant: isInstant, offset: REVEAL_OFFSET, duration: REVEAL_DURATION }

   return (
      <section
         aria-labelledby="membership-title"
         className="mb-40 flex items-center justify-between gap-[clamp(50px,14vw,300px)] px-section text-custom-black max-tablet:mb-32 max-tablet:flex-col max-tablet:items-stretch max-tablet:gap-12 max-mobile:mb-24 max-mobile:gap-10"
         style={{ '--accent': ACCENT } as CSSProperties}
      >
         <div ref={textRef} className="flex flex-col items-start">
            <div aria-hidden className="mb-6 flex">
               <WordsReveal lines={[[{ element: <MembershipIconBadge /> }]]} delay={0} {...reveal} />
            </div>
            <h2 id="membership-title" className="mb-5 flex flex-col text-[clamp(28px,4.4vw,64px)] leading-[110%] font-medium tracking-tighter">
               <WordsReveal lineAs={'none'} lines={TITLE_LINES} delay={TITLE_DELAY} stagger={TITLE_STAGGER} {...reveal} />
            </h2>
            <div className="flex flex-col text-sm max-mobile:text-[12px] leading-[150%]">
               <WordsReveal lineAs={'p'} lines={DESCRIPTION_LINES} delay={DESCRIPTION_DELAY} stagger={DESCRIPTION_STAGGER} {...reveal} />
            </div>
         </div>

         {/* На десктопе веер занимает всё свободное место справа от текста, а flex-1 у карточек делит его поровну.
             На планшете и мобиле веер идёт под текстом, по центру и с ограниченной шириной */}
         <motion.ul
            aria-label="Membership plans"
            className="flex items-start will-change-transform flex-1 pb-2 max-tablet:w-full max-tablet:max-w-[80%] max-mini-tablet:max-w-full max-tablet:flex-none max-tablet:self-center"
            initial={{ opacity: 0, y: CTA_REVEAL_OFFSET }}
            animate={isTextInView ? { opacity: 1, y: 0 } : undefined}
            transition={isInstant ? instantTransition : ctaRevealTransition(CARDS_DELAY)}
         >
            {PLANS.map((plan) => (
               <PlanCard key={plan.name} {...plan} play={isTextInView} instant={isInstant} />
            ))}
         </motion.ul>
      </section>
   )
}
