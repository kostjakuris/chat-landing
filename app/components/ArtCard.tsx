import Image from 'next/image'
import cardImage from '@/public/card.jpg'

// Общая ширина карточки для Showcase и Marketplace: одинаковый размер нужен,
// чтобы ведущая карточка прилетала в якорь без масштабирования. Значение по брейкпойнтам — в --art-card-size (globals.css)
export const CARD_WIDTH_CLASS = 'w-(--art-card-size)'
// Та же ширина как CSS-значение для calc()
export const CARD_SIZE = 'var(--art-card-size)'

export default function ArtCard({ priority }: { priority?: boolean }) {
   return (
      <>
         <Image src={cardImage} alt="" preload={priority} className="aspect-square w-full rounded-2xl object-cover" />
      </>
   )
}
