'use client'

import Link from 'next/link'
import { motion, type Transition } from 'motion/react'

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

export default function Header() {
   return (
      <header className="flex items-center sticky z-0 top-0 left-0 justify-between py-8 mb-10">
         <MotionLink href="/" className={'will-change-transform'} aria-label="Patiet Ross, home" {...revealUp} transition={revealTransition(0)}>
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
         <div className="flex gap-16 items-center">
            <nav aria-label="Main">
               <ul className="flex gap-8 text-sm font-semibold leading-5 text-custom-black items-center">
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
            </div>
         </div>
      </header>
   )
}
