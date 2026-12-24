import Link from 'next/link'
import type { ReactNode } from 'react'

// ---------- Иконки ----------

const socialIconProps = {
   viewBox: '0 0 24 24',
   fill: 'none',
   stroke: 'currentColor',
   strokeWidth: 1.6,
   strokeLinejoin: 'round',
   strokeLinecap: 'round',
   className: 'size-[18px]',
   'aria-hidden': true,
} as const

const TwitterIcon = (
   <svg {...socialIconProps}>
      <path d="M21 5.5c-.7.3-1.4.5-2.1.6.8-.5 1.3-1.2 1.6-2-.7.4-1.5.7-2.3.9A3.6 3.6 0 0 0 12 8.3c0 .3 0 .6.1.8-3-.1-5.7-1.6-7.5-3.8-.3.5-.5 1.1-.5 1.8 0 1.3.6 2.4 1.6 3-.6 0-1.2-.2-1.6-.4 0 1.8 1.3 3.2 2.9 3.6-.5.1-1.1.2-1.6.1.5 1.4 1.8 2.5 3.4 2.5A7.3 7.3 0 0 1 3 17.3 10.3 10.3 0 0 0 8.6 19c6.7 0 10.4-5.6 10.4-10.4v-.5c.7-.5 1.4-1.2 2-2.6z" />
   </svg>
)

const InstagramIcon = (
   <svg {...socialIconProps}>
      <rect x="4" y="4" width="16" height="16" rx="4.5" />
      <circle cx="12" cy="12" r="3.5" />
      <circle cx="16.8" cy="7.2" r=".6" fill="currentColor" />
   </svg>
)

const DribbbleIcon = (
   <svg {...socialIconProps}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.5 4.3c3.3 3.9 5.6 9 6.6 15.3M4 10.3c4.3.4 9-.4 13.3-3.6M5 16.6c3.6-3.6 8.3-4.8 15.4-3.7" />
   </svg>
)

const BehanceIcon = (
   <svg {...socialIconProps}>
      <path d="M3 7h4.5a2.5 2.5 0 0 1 0 5H3zM3 12h5a2.5 2.5 0 0 1 0 5H3zM3 7v10" />
      <path d="M14 13.5h7a3.5 3.5 0 1 0-1 2.6M15 7h5" />
   </svg>
)

// Чёрный круг со стрелкой-молнией перед пунктами «Create …»
const ChatIcon = (
   <svg viewBox="0 0 16 16" className="size-[14px] shrink-0" aria-hidden>
      <circle cx="8" cy="8" r="8" fill="currentColor" />
      <path
         d="m4.5 9.5 2.5-2.5 2 1.5 2.5-2.5"
         fill="none"
         stroke="var(--color-white)"
         strokeWidth="1.4"
         strokeLinecap="round"
         strokeLinejoin="round"
      />
   </svg>
)

// ---------- Данные ----------

type Badge = 'new' | 'new-soft' | 'soon'

const BADGES: Record<Badge, { label: string; className: string }> = {
   new: { label: 'New', className: 'border-[#e03c5c] bg-[#e03c5c] text-white' },
   'new-soft': { label: 'New', className: 'border-[#f3c6d0] bg-[#fde8ec] text-[#e0899c]' },
   soon: { label: 'Soon', className: 'border-[#c4d3ea] bg-[#e8f0fb] text-[#8fa6cc]' },
}

type FooterLink = {
   href: string
   label: string
   icon?: ReactNode
   badge?: Badge
}

const COLUMNS: { label: string; links: FooterLink[] }[] = [
   {
      label: 'Platform',
      links: [
         { href: '#get-started', label: 'Get Started' },
         { href: '#create-strategy', label: 'Create strategy', icon: ChatIcon, badge: 'new' },
         { href: '#pricing', label: 'Pricing' },
         { href: '#contact', label: 'Contact' },
         { href: '#solution', label: 'Solution' },
         { href: '#e-commerce', label: 'E-Commerce' },
      ],
   },
   {
      label: 'Stories',
      links: [
         { href: '#your-story', label: 'Your Story' },
         { href: '#create-story', label: 'Create Story', icon: ChatIcon },
         { href: '#sell-fast', label: 'Sell fast', badge: 'soon' },
      ],
   },
   {
      label: 'Company',
      links: [
         { href: '#privacy', label: 'Privacy & Policy' },
         { href: '#contact-us', label: 'Contact Us' },
         { href: '#api', label: 'Api', badge: 'new-soft' },
      ],
   },
]

const SOCIALS = [
   { href: '#twitter', label: 'Twitter', icon: TwitterIcon },
   { href: '#instagram', label: 'Instagram', icon: InstagramIcon },
   { href: '#dribbble', label: 'Dribbble', icon: DribbbleIcon },
   { href: '#behance', label: 'Behance', icon: BehanceIcon },
]

// Плавная смена цвета и при наведении, и при уходе курсора: transition висит на самой ссылке, а не на :hover
const linkHover = 'transition-colors duration-300 ease-out hover:text-light-gray focus-visible:text-light-gray'

// ---------- Компонент ----------

export default function Footer() {
   return (
      // @container: cqw у .content-container внутри считается от ширины футера, а не html.
      // Иначе mx-[16px] прибавлялся бы к его margin, и контейнер съезжал бы относительно основного
      <footer className="@container mx-[16px] mb-[16px] rounded-[8px] bg-[#f2f2f2] pt-[56px] pb-[40px] text-custom-black">
         {/* Бренд и три колонки ссылок — прямые flex-элементы одного контейнера (nav с display: contents).
             Десктоп: бренд слева (mr-auto), колонки ссылок справа через 144px.
             Laptop: 144px между колонками помещается только до ~1280px, поэтому всё свободное место делится поровну
             (justify-between, mr-auto снят — иначе он забрал бы всё место себе). gap-x-[32px] — минимальный зазор на 1024.
             На ≤1023 всё встаёт в столбик. flex-wrap — страховка, если шрифт окажется шире */}
         <div className="content-container flex flex-wrap gap-x-[144px] gap-y-[48px] max-laptop:justify-between max-laptop:gap-x-[32px] max-tablet:flex-col max-tablet:gap-y-[40px]">
            <div className="mr-auto flex flex-col max-laptop:mr-0">
               <div className="relative mb-[24px] self-start pr-[64px]">
                  <h2 className="text-[28px] max-tablet:text-[24px] max-mobile:text-[20px] leading-[120%] font-medium tracking-tight">
                     Our platform, your art.
                  </h2>
                  <span
                     aria-hidden
                     className="absolute -top-[24px] right-0 flex py-3 px-3 items-center justify-center gap-[4px] rounded-[8px] bg-white"
                  >
                     <span className="size-[5px] rounded-full bg-[#cacaca]" />
                     <span className="size-[5px] rounded-full bg-[#cacaca]" />
                     <span className="size-[5px] rounded-full bg-custom-black" />
                  </span>
               </div>
               <div className="mb-[48px] text-[14px] max-mobile:text-[12px] leading-[150%]">
                  <p>In the realm of Artnesia, creativity knows no</p>
                  <p>bounds. This eternal marketplace celebrates</p>
                  <p>the timeless nature of art.</p>
               </div>
               <ul className="mt-auto flex gap-[12px]">
                  {SOCIALS.map((social) => (
                     <li key={social.href}>
                        <Link
                           href={social.href}
                           aria-label={social.label}
                           className={`flex size-[44px] items-center justify-center rounded-full bg-white transition-[scale] duration-300 hover:scale-110`}
                        >
                           {social.icon}
                        </Link>
                     </li>
                  ))}
               </ul>
            </div>

            <nav aria-label="Footer" className="contents">
               {COLUMNS.map((column, index) => (
                  <div key={column.label} className="flex flex-col gap-[40px]">
                     <ul aria-label={column.label} className="flex flex-col gap-[14px] text-[14px] max-mobile:text-[12px] leading-[20px] font-medium">
                        {column.links.map((link) => (
                           <li key={link.href}>
                              <Link href={link.href} className={`inline-flex items-center gap-[6px] ${linkHover}`}>
                                 {link.icon}
                                 <span>{link.label}</span>
                                 {link.badge && (
                                    <span
                                       className={`rounded-[6px] border px-[6px] text-[10px] leading-[16px] font-medium ${BADGES[link.badge].className}`}
                                    >
                                       {BADGES[link.badge].label}
                                    </span>
                                 )}
                              </Link>
                           </li>
                        ))}
                     </ul>
                     {/* Копирайт прижат к низу последней колонки, вровень с соцсетями слева */}
                     {index === COLUMNS.length - 1 && (
                        <p className="mt-auto text-[14px] max-mobile:text-[12px] leading-[20px] font-medium">© 2024 . All rights reserved.</p>
                     )}
                  </div>
               ))}
            </nav>
         </div>
      </footer>
   )
}
