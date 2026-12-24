'use client'

import { motion, type Transition } from 'motion/react'
import { instantTransition } from '@/app/components/transitions'

// Появление снизу на CTA_REVEAL_OFFSET px: y с мягким ease-out, opacity чуть быстрее, чтобы блок не «висел» прозрачным.
// Экспортируется для кнопок других блоков, которые должны появляться так же (Read more в OurVision)
export const CTA_REVEAL_OFFSET = 70
export const ctaRevealTransition = (delay: number): Transition => ({
   y: { duration: 1.4, ease: [0.25, 1, 0.5, 1], delay },
   opacity: { duration: 1, ease: 'easeOut', delay },
})

const buttonHover = 'transition-[scale] duration-300 ease-out hover:scale-105'

// Блок кнопок, общий для Showcase и Marketplace.
// play — когда показать, instant — показать сразу, без анимации (см. useReveal),
// delay — задержка (в Marketplace кнопки появляются после текста), className — выравнивание и отступы под конкретный блок
export default function CtaButtons({
   play,
   instant = false,
   delay = 0,
   className = '',
}: {
   play: boolean
   instant?: boolean
   delay?: number
   className?: string
}) {
   return (
      <motion.div
         className={`flex items-center gap-6 will-change-transform ${className}`}
         initial={{ opacity: 0, y: CTA_REVEAL_OFFSET }}
         animate={play ? { opacity: 1, y: 0 } : undefined}
         transition={instant ? instantTransition : ctaRevealTransition(delay)}
      >
         <button
            type="button"
            className={`cursor-pointer rounded-full bg-custom-black px-6 py-3 text-sm max-mobile:text-[12px] font-semibold text-white ${buttonHover}`}
         >
            Join for $9.99/m
         </button>
         <div className={`px-2 py-3 text-sm max-mobile:text-[12px] font-semibold text-custom-black ${buttonHover}`}>
            <a href="#read-more">Read more</a>
         </div>
      </motion.div>
   )
}
