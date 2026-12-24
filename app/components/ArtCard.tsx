import Image from 'next/image'
import cardImage from '@/public/card.jpg'

// Общая ширина карточки для Showcase и Marketplace: одинаковый размер нужен,
// чтобы ведущая карточка прилетала в якорь без масштабирования
export const CARD_WIDTH_CLASS = 'w-[clamp(120px,15vw,220px)]'
// Та же ширина как CSS-значение для calc() — Tailwind нужен литерал в классе, поэтому значение продублировано
export const CARD_SIZE = 'clamp(120px,15vw,220px)'

export default function ArtCard({ priority }: { priority?: boolean }) {
   return (
      <>
         <Image src={cardImage} alt="" preload={priority} className="aspect-square w-full rounded-2xl object-cover" />
      </>
   )
}
