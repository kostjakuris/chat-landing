'use client'

import type { CSSProperties } from 'react'
import { motion, type Transition } from 'motion/react'
import { instantTransition } from '@/app/components/transitions'

export type TailPosition = 'left' | 'center' | 'right'

type ChatBubbleProps = {
   text: string
   color: string
   textColor?: string
   tail?: TailPosition
   tailOffset?: number
   tailSize?: number
   show?: boolean
   // Показать сразу, без анимации (блок пришёл в экран сверху, см. useReveal)
   instant?: boolean
   delay?: number
   rotate?: number
   className?: string
}

const tailPlacement: Record<TailPosition, (offset: number) => CSSProperties> = {
   left: (offset) => ({ left: offset }),
   center: () => ({ left: '50%', translate: '-50% 0' }),
   right: (offset) => ({ right: offset }),
}

const tailOrigin: Record<TailPosition, string> = {
   left: '0% 100%',
   center: '50% 100%',
   right: '100% 100%',
}

const OVERSHOOT_SCALE = 1.2
const HIDDEN_SCALE = 0.4

const appearTransition = (delay: number): Transition => ({
   type: 'spring',
   visualDuration: 0.5,
   bounce: 0.2,
   delay,
   scale: { duration: 0.5, times: [0, 0.55, 1], ease: ['easeOut', 'easeInOut'], delay },
})

const hideTransition: Transition = {
   type: 'spring',
   visualDuration: 0.3,
   bounce: 0,
}

export default function ChatBubble({
   text,
   color,
   textColor = '#ffffff',
   tail = 'left',
   tailOffset = 14,
   tailSize = 8,
   show = true,
   instant = false,
   delay = 0,
   rotate = 0,
   className = '',
}: ChatBubbleProps) {
   return (
      <motion.div
         className={`absolute w-max rounded-full p-2 text-sm leading-none font-semibold tracking-normal will-change-transform ${className}`}
         style={{ backgroundColor: color, color: textColor, transformOrigin: tailOrigin[tail] }}
         initial={{ opacity: 0, scale: HIDDEN_SCALE, rotate }}
         animate={show ? { opacity: 1, scale: [null, OVERSHOOT_SCALE, 1], rotate } : { opacity: 0, scale: HIDDEN_SCALE, rotate }}
         transition={instant ? instantTransition : show ? appearTransition(delay) : hideTransition}
      >
         {text}
         <span
            aria-hidden
            className="absolute top-full h-0 w-0 border-x-transparent border-b-0"
            style={{
               ...tailPlacement[tail](tailOffset),
               marginTop: -1,
               borderLeftWidth: tailSize * 0.75,
               borderRightWidth: tailSize * 0.75,
               borderTopWidth: tailSize,
               borderTopColor: color,
               borderStyle: 'solid',
            }}
         />
      </motion.div>
   )
}
