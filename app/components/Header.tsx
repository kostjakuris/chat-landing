'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion, stagger, type Transition, type Variants } from 'motion/react'

const links = [
   { href: '#get-started', label: 'Get Started' },
   { href: '#chrome-strategy', label: 'Chrome strategy', withDot: true },
   { href: '#pricing', label: 'Pricing' },
   { href: '#contacts', label: 'Contacts' },
   { href: '#solution', label: 'Solution' },
   { href: '#e-commerce', label: 'E-Commerce' },
]

const MotionLink = motion.create(Link)

const BASE_DELAY = 0.1
const STAGGER = 0.08

const revealUp = {
   initial: { opacity: 0, y: 12 },
   animate: { opacity: 1, y: 0 },
}

const revealTransition = (step: number): Transition => {
   const delay = BASE_DELAY + step * STAGGER
   return {
      y: { duration: 0.8, ease: [0.25, 1, 0.5, 1], delay },
      opacity: { duration: 0.7, ease: 'easeOut', delay },
   }
}

// Мягкая кривая ease-in-out (cubic): без резкого старта и обрыва в конце
const MENU_EASE = [0.65, 0, 0.35, 1] as const

// Панель выезжает сверху и при закрытии уезжает обратно наверх
const menuVariants: Variants = {
   closed: { y: '-100%' },
   open: {
      y: 0,
      transition: { duration: 0.9, ease: MENU_EASE, delayChildren: stagger(0.08, { startDelay: 0.45 }) },
   },
   exit: {
      y: '-100%',
      transition: { duration: 0.8, ease: MENU_EASE },
   },
}

// Бургер из трёх линий превращается в крестик: средняя исчезает, крайние сходятся в центр и поворачиваются.
// Между центрами линий 5px (высота 1.5px + gap 3.5px), поэтому крайние сдвигаются на ±5px
const BURGER_TRANSITION: Transition = { duration: 0.6, ease: MENU_EASE }
const burgerLines = [
   { closed: { y: 0, rotate: 0 }, open: { y: 5, rotate: 45 } },
   { closed: { opacity: 1, scaleX: 1 }, open: { opacity: 0, scaleX: 0 } },
   { closed: { y: 0, rotate: 0 }, open: { y: -5, rotate: -45 } },
]

const menuItemVariants: Variants = {
   closed: { opacity: 0, y: 32 },
   open: {
      opacity: 1,
      y: 0,
      transition: {
         y: { duration: 1.1, ease: [0.25, 1, 0.5, 1] },
         opacity: { duration: 0.9, ease: 'easeOut' },
      },
   },
}

export default function Header() {
   const [isMenuOpen, setIsMenuOpen] = useState(false)

   const closeMenu = () => setIsMenuOpen(false)

   useEffect(() => {
      if (!isMenuOpen) return
      const onKeyDown = (event: KeyboardEvent) => {
         if (event.key === 'Escape') setIsMenuOpen(false)
      }
      window.addEventListener('keydown', onKeyDown)
      return () => window.removeEventListener('keydown', onKeyDown)
   }, [isMenuOpen])

   // before: у header — фон строки хедера поверх меню, чтобы выезжающая панель проходила под лого и кнопками
   return (
      <header className="sticky top-0 left-0 z-20 mb-10 flex before:pointer-events-none before:absolute before:inset-0 before:z-1 before:bg-main-background items-center justify-between bg-main-background py-8 has-[[data-menu-open]]:z-50 max-mobile:mb-6 max-mobile:py-5">
         <MotionLink href="/" className={'relative z-10 will-change-transform'} aria-label="Patiet Ross, home" {...revealUp} transition={revealTransition(0)}>
            <div className="flex items-center text-custom-black">
               <span className="mr-2">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
                     <circle cx="12" cy="12" r="2.5" />
                     <ellipse cx="12" cy="6" rx="2.5" ry="4" />
                     <ellipse cx="12" cy="18" rx="2.5" ry="4" />
                     <ellipse cx="6" cy="12" rx="4" ry="2.5" />
                     <ellipse cx="18" cy="12" rx="4" ry="2.5" />
                  </svg>
               </span>
               <span className="text-base font-bold leading-6">Patiet Ross</span>
            </div>
         </MotionLink>
         {/* relative z-10: лого и кнопки остаются поверх открытого меню, бургер в нём работает как крестик */}
         <div className="relative z-10 flex items-center gap-16 max-laptop:gap-10">
            <nav aria-label="Main" className="max-tablet:hidden">
               <ul className="flex items-center gap-8 text-sm font-semibold leading-5 text-custom-black max-laptop:gap-6">
                  {links.map((link, index) => (
                     <motion.li
                        key={link.href}
                        className="group will-change-transform hover:text-light-gray transition-colors duration-300"
                        {...revealUp}
                        transition={revealTransition(3 + links.length - 1 - index)}
                     >
                        <Link href={link.href} className="flex items-center">
                           {link.withDot && (
                              <span
                                 className="mr-1 size-3 transition-colors group-hover:bg-light-gray rounded-full bg-custom-black"
                                 aria-hidden="true"
                              />
                           )}
                           <span>{link.label}</span>
                        </Link>
                     </motion.li>
                  ))}
               </ul>
            </nav>
            <div className="flex items-center gap-2 text-light-gray">
               <motion.div
                  aria-label="Profile"
                  className="cursor-pointer hover:scale-110 transition-[scale] duration-300 bg-white p-2 rounded-md"
                  {...revealUp}
                  transition={revealTransition(2)}
               >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                     <circle cx="12" cy="8" r="4" />
                     <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
                  </svg>
               </motion.div>
               <motion.div
                  aria-label="More"
                  className="cursor-pointer p-2 hover:scale-110 transition-[scale] duration-300 bg-white rounded-md"
                  {...revealUp}
                  transition={revealTransition(1)}
               >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                     <circle cx="12" cy="12" r="4" />
                  </svg>
               </motion.div>
               <motion.button
                  type="button"
                  aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
                  aria-expanded={isMenuOpen}
                  aria-controls="mobile-menu"
                  onClick={() => setIsMenuOpen((open) => !open)}
                  className="hidden cursor-pointer rounded-md bg-white p-2 text-custom-black transition-[scale] duration-300 hover:scale-110 max-tablet:flex"
                  {...revealUp}
                  transition={revealTransition(1)}
               >
                  <span className="flex size-5 flex-col items-center justify-center gap-[3.5px]" aria-hidden="true">
                     {burgerLines.map((line, index) => (
                        <motion.span
                           key={index}
                           className="h-[1.5px] w-4 rounded-full bg-current"
                           initial={false}
                           animate={isMenuOpen ? line.open : line.closed}
                           transition={BURGER_TRANSITION}
                        />
                     ))}
                  </span>
               </motion.button>
            </div>
         </div>

         <AnimatePresence>
            {isMenuOpen && (
               <motion.div
                  id="mobile-menu"
                  data-menu-open
                  // Вертикальные отступы равны высоте хедера (py-8 + кнопка 36px), чтобы пункты не уходили под него
                  className="fixed inset-0 hidden h-dvh flex-col bg-main-background px-4 py-25 will-change-transform max-tablet:flex max-mobile:py-19"
                  variants={menuVariants}
                  initial="closed"
                  animate="open"
                  exit="exit"
               >
                  <nav aria-label="Mobile" className="flex flex-1 flex-col justify-center">
                     <ul className="flex flex-col items-center gap-4 text-sm font-semibold leading-6 text-custom-black max-mobile:gap-3 max-mobile:text-[12px] max-mobile:leading-5">
                        {links.map((link) => (
                           <motion.li key={link.href} className="flex justify-center" variants={menuItemVariants}>
                              <Link href={link.href} onClick={closeMenu} className="flex items-center">
                                 {link.withDot && <span className="mr-2 size-3 rounded-full bg-custom-black" aria-hidden="true" />}
                                 <span>{link.label}</span>
                              </Link>
                           </motion.li>
                        ))}
                     </ul>
                  </nav>
               </motion.div>
            )}
         </AnimatePresence>
      </header>
   )
}
