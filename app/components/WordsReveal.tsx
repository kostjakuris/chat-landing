import { Fragment, type ReactNode } from 'react'
import * as motion from 'motion/react-client'
import { instantTransition } from '@/app/components/transitions'

// Часть строки со своим классом — например, чтобы покрасить отдельные слова
type TextSegment = { text: string; className?: string }
// Нетекстовый элемент внутри строки (иконка, картинка) — появляется как одно отдельное слово
type ElementSegment = { element: ReactNode; className?: string }
type LineSegment = TextSegment | ElementSegment

// Строка: либо простой текст, либо массив сегментов
export type RevealLine = string | LineSegment[]

type WordsRevealProps = {
   lines: RevealLine[]
   // Тег для каждой строки: span (по умолчанию, можно внутри <p>/<h1>), p (обёртка должна быть div)
   // или 'none' — без обёртки строки, слова рендерятся сразу (переносы тогда задаёт родитель)
   lineAs?: 'span' | 'p' | 'none'
   delay?: number
   stagger?: number
   play?: boolean
   // Показать текст сразу, без анимации (блок пришёл в экран сверху, см. useReveal)
   instant?: boolean
   offset?: string
   duration?: number
   // Вызывается, когда доиграло последнее слово (например, чтобы показать что-то после текста)
   onComplete?: () => void
}

// Разбивает строку на слова, сохраняя у каждого слова класс его сегмента
const toWords = (line: RevealLine) =>
   (typeof line === 'string' ? [{ text: line }] : line).flatMap((segment: LineSegment): { word: ReactNode; className?: string }[] =>
      'element' in segment
         ? [{ word: segment.element, className: segment.className }]
         : segment.text
              .split(' ')
              .filter(Boolean)
              .map((word) => ({ word, className: segment.className }))
   )

export default function WordsReveal({
   lines,
   lineAs: Line = 'span',
   delay = 0.3,
   stagger = 0.12,
   play = true,
   instant = false,
   offset = '0.3em',
   duration = 0.8,
   onComplete,
}: WordsRevealProps) {
   // Сквозной счётчик слов по всем строкам — задержка каждого следующего слова растёт на stagger
   let wordIndex = 0
   // У последнего слова самая большая задержка, поэтому оно и заканчивает анимацию всего текста
   const lastWordIndex = lines.reduce<number>((count, line) => count + toWords(line).length, 0) - 1

   return lines.map((line, lineIndex) => {
      const words = toWords(line).map(({ word, className }, indexInLine) => {
         const isLastWord = wordIndex === lastWordIndex
         const wordDelay = delay + wordIndex++ * stagger
         return (
            <Fragment key={indexInLine}>
               {indexInLine > 0 && ' '}
               <motion.span
                  className={`inline-block will-change-transform ${className ?? ''}`}
                  initial={{ opacity: 0, y: offset }}
                  animate={play ? { opacity: 1, y: 0 } : undefined}
                  transition={
                     instant
                        ? instantTransition
                        : {
                             y: { duration, ease: [0.25, 1, 0.5, 1], delay: wordDelay },
                             opacity: { duration: duration * 0.75, ease: 'easeOut', delay: wordDelay },
                          }
                  }
                  onAnimationComplete={isLastWord ? onComplete : undefined}
               >
                  {word}
               </motion.span>
            </Fragment>
         )
      })

      return (
         <Fragment key={lineIndex}>
            {/* Пробел между строками, чтобы при копировании слова не склеивались; между <p> он не нужен */}
            {Line !== 'p' && lineIndex > 0 && ' '}
            {Line === 'none' ? words : <Line className="block">{words}</Line>}
         </Fragment>
      )
   })
}
