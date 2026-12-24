'use client'

import { useRef, type CSSProperties, type ReactNode } from 'react'
import Image from 'next/image'
import { motion, type Transition } from 'motion/react'
import WordsReveal, { type RevealLine } from '@/app/components/WordsReveal'
import ChatBubble from '@/app/components/ChatBubble'
import { instantTransition } from '@/app/components/transitions'
import { useReveal } from '@/app/components/useReveal'
import cardImage from '@/public/card.jpg'

// ---------- Текст ----------

const ACCENT = '#3a2ef2'

const EYEBROW_LINES: RevealLine[] = [[{ text: 'Your story' }, { text: 'telling', className: 'text-(--accent)' }]]
const TITLE_LINES: RevealLine[] = ['Every piece of art', 'tells a story']

const REVEAL_OFFSET = '1.3em'
const REVEAL_DURATION = 1.2
const EYEBROW_STAGGER = 0.04
const TITLE_STAGGER = 0.05
const EYEBROW_DELAY = 0.1
// Заголовок стартует, когда надзаголовок выпустил последнее слово
const TITLE_DELAY = EYEBROW_DELAY + 3 * EYEBROW_STAGGER

// ---------- Карточки ----------

// Карточки выезжают снизу вверх, независимо от WordsReveal: у каждой свой порог появления,
// правая колонка чуть отстаёт от левой
const CARD_OFFSET = 80
const cardTransition = (delay: number): Transition => ({
   y: { duration: 1.8, ease: [0.25, 1, 0.5, 1], delay },
   opacity: { duration: 1.3, ease: 'easeOut', delay },
})
const RIGHT_COLUMN_DELAY = 0.12

// На таблете карточки в столбик с ограниченной шириной, на мобиле — во всю ширину и вытянуты вверх
const CARD_SIZE = 'aspect-[315/258] max-mobile:aspect-4/5'
const IMAGE_SIZES = '(max-width: 479px) 100vw, (max-width: 1023px) 640px, 50vw'
const buttonClass =
   'w-fit cursor-pointer rounded-full border border-black/10 bg-white px-5 py-2 text-xs font-medium text-custom-black transition-[scale] duration-300 ease-out hover:scale-105'

// clip-path вместо overflow-hidden: overflow со скруглением Chrome обрезает каждый слой отдельно,
// и на сглаженном краю сквозь плашку с текстом просвечивает картинка. clip-path обрезает карточку целиком
function RevealCard({ delay = 0, className = '', children }: { delay?: number; className?: string; children: ReactNode }) {
   const cardRef = useRef<HTMLDivElement>(null)
   const { isInView, isInstant } = useReveal(cardRef, { amount: 0.25 })

   return (
      <motion.div
         ref={cardRef}
         className={`min-h-0 rounded-3xl [clip-path:inset(0_round_var(--radius-3xl))] will-change-transform ${CARD_SIZE} ${className}`}
         initial={{ opacity: 0, y: CARD_OFFSET }}
         animate={isInView ? { opacity: 1, y: 0 } : undefined}
         transition={isInstant ? instantTransition : cardTransition(delay)}
      >
         {children}
      </motion.div>
   )
}

function CardText({ title, description, action }: { title: string; description: string; action: string }) {
   return (
      <div className="flex flex-col gap-2 p-4">
         <h3 className="text-2xl leading-tight font-medium tracking-tight text-custom-black max-laptop:text-xl max-mobile:text-base">{title}</h3>
         <p className="mb-3 truncate text-sm max-mobile:text-[12px] text-dark-gray">{description}</p>
         <button type="button" className={buttonClass}>
            {action}
         </button>
      </div>
   )
}

// Картинка и текст лежат в одной grid-area: текст накрывает нижнюю часть картинки, без absolute
function OverlayCard({ delay, title, description, action }: { delay?: number; title: string; description: string; action: string }) {
   return (
      <RevealCard delay={delay} className="grid grid-cols-1 grid-rows-[minmax(0,1fr)] [grid-template-areas:'card']">
         <Image src={cardImage} alt="" sizes={IMAGE_SIZES} placeholder="blur" className="size-full object-cover [grid-area:card]" />
         <div className="self-end bg-gray-200 [grid-area:card]">
            <CardText title={title} description={description} action={action} />
         </div>
      </RevealCard>
   )
}

// Порядок — от задней карточки к передней. Задняя выглядывает слева и ниже, средняя — сверху и снизу из-за передней
const FAN = [
   { rotate: -10, x: '18%', y: '3%', scale: 1 },
   { rotate: -10, x: '30%', y: '7%', scale: 1 },
   { rotate: 5, x: '30%', y: '-13%', scale: 0.9 },
   { rotate: -8, x: '40%', y: '-8%', scale: 0.9 },
]

function ConnectCard() {
   const fanRef = useRef<HTMLDivElement>(null)
   const { isInView: isFanInView, isInstant: isFanInstant } = useReveal(fanRef, { amount: 0.6 })

   return (
      <RevealCard className="flex flex-col bg-white p-4">
         <div className="flex items-center justify-between ">
            <button
               type="button"
               className="flex cursor-pointer transition-[scale] duration-300 ease-out hover:scale-105 items-center gap-2 rounded-full bg-[#efeff1] px-3 py-2 text-xs font-medium text-custom-black"
            >
               <span className="flex size-4 items-center justify-center rounded-full bg-custom-black">
                  <svg viewBox="0 0 10 10" className="ml-px size-2 fill-white" aria-hidden>
                     <path d="M2 1.2v7.6L8.5 5 2 1.2Z" />
                  </svg>
               </span>
               <span>Play Video</span>
            </button>
         </div>

         {/* Веер занимает всю свободную высоту между кнопкой и текстом: flex-1 у родителя даёт ему определённую высоту,
             поэтому h-full работает. Отступы — запас под повёрнутые карточки */}
         <div className="flex min-h-0 flex-1 justify-center py-9 max-mobile:py-6">
            <div ref={fanRef} className="relative aspect-3/4 h-full">
               {FAN.map(({ rotate, x, y, scale }, index) => (
                  <Image
                     key={index}
                     src={cardImage}
                     alt=""
                     sizes="220px"
                     placeholder="blur"
                     className="absolute inset-0 size-full rounded-xl object-cover shadow-[0_8px_24px_rgb(0_0_0/0.12)]"
                     style={{ transform: `translate(${x}, ${y}) rotate(${rotate}deg) scale(${scale})` }}
                  />
               ))}
               <ChatBubble
                  text="@robin"
                  color={ACCENT}
                  tail="left"
                  rotate={8}
                  show={isFanInView}
                  instant={isFanInstant}
                  delay={0.6}
                  className="top-[-16%] right-[-80%] px-3 max-tablet:right-[-30%]"
               />
            </div>
         </div>

         <CardText
            title="Connect, Create, Commerce"
            description="Offering buyers a chance to own a piece of that narrative..."
            action="How it works?"
         />
      </RevealCard>
   )
}

const PHONE_LINES = [
   { text: 'Expression tools', className: 'text-base text-white/25' },
   { text: 'Personal Identity', className: 'text-3xl font-semibold text-white max-laptop:text-2xl max-tablet:text-xl max-mobile:text-lg' },
   { text: 'CreatiVortex Plots', className: 'text-base text-white/40' },
   { text: 'Breakthroughs For Arts', className: 'text-sm text-white/20' },
   { text: 'Art Story', className: 'text-xs text-white/10' },
]

function IdentityCard({ delay }: { delay?: number }) {
   return (
      <RevealCard delay={delay} className="flex flex-col items-center justify-between bg-white pt-4 pr-4">
         <div className="flex ml-auto w-fit p-2 items-center justify-center rounded-full bg-custom-black text-white">
            <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
               <path d="M15.4 2.6a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4l-1.3 1.3a1 1 0 0 1-1.1.2l-3.3 3.3.4 3.6a1 1 0 0 1-.3.8l-1 1a1 1 0 0 1-1.4 0l-3.6-3.6-5.1 5.1a1 1 0 1 1-1.4-1.4l5.1-5.1-3.6-3.6a1 1 0 0 1 0-1.4l1-1a1 1 0 0 1 .8-.3l3.6.4 3.3-3.3a1 1 0 0 1 .2-1.1l1.3-1.3Z" />
            </svg>
         </div>

         <div className="mx-auto flex h-fit w-fit flex-col items-center gap-3 rounded-t-[2.5rem] bg-custom-black px-5 py-14 text-center leading-tight tracking-tight">
            <span className="mb-4 text-[10px] font-semibold tracking-wide text-white/50 uppercase">ArtSpotlight</span>
            {PHONE_LINES.map(({ text, className }) => (
               <span key={text} className={className}>
                  {text}
               </span>
            ))}
         </div>
      </RevealCard>
   )
}

export default function StoryTelling() {
   const textRef = useRef<HTMLDivElement>(null)
   const { isInView: isTextInView, isInstant } = useReveal(textRef, { amount: 0.6 })
   const reveal = { play: isTextInView, instant: isInstant, offset: REVEAL_OFFSET, duration: REVEAL_DURATION }

   return (
      <section aria-labelledby="story-telling-title" className="mb-20 px-14 max-tablet:px-4" style={{ '--accent': ACCENT } as CSSProperties}>
         <div ref={textRef} className="mb-16 flex flex-col items-center text-center text-custom-black max-tablet:mb-12 max-mobile:mb-8">
            <p className="mb-4 text-xs font-medium tracking-[0.2em] uppercase">
               <WordsReveal lineAs={'none'} lines={EYEBROW_LINES} delay={EYEBROW_DELAY} stagger={EYEBROW_STAGGER} {...reveal} />
            </p>
            <h2 id="story-telling-title" className="flex flex-col text-[clamp(30px,4.4vw,64px)] leading-[110%] font-medium tracking-tighter">
               <WordsReveal lines={TITLE_LINES} delay={TITLE_DELAY} stagger={TITLE_STAGGER} {...reveal} />
            </h2>
         </div>

         <div className="mx-auto grid grid-cols-2 gap-4 max-tablet:max-w-160 max-tablet:grid-cols-1">
            <div className="flex flex-col gap-4">
               <ConnectCard />
               <OverlayCard
                  title="Spin Your Art into Gold"
                  description="Unleash your artistic potential, where innovation and creativity converge..."
                  action="Join us now"
               />
            </div>
            {/* Правая колонка сдвинута вниз относительно левой, как на макете. В столбик сдвиг не нужен */}
            <div className="mt-[clamp(48px,6vw,96px)] flex flex-col gap-4 max-tablet:mt-0">
               <OverlayCard
                  delay={RIGHT_COLUMN_DELAY}
                  title="Where Art Breathes Commerce"
                  description="Artistic spirit with commercial viability, providing a platform where creativity..."
                  action="Read more"
               />
               <IdentityCard delay={RIGHT_COLUMN_DELAY} />
            </div>
         </div>
      </section>
   )
}
