import WordsReveal from '@/app/components/WordsReveal'
import Showcase from '@/app/components/Showcase'
import Marketplace from '@/app/components/Marketplace'
import CardsJourneyProvider from '@/app/components/CardsJourney'
import ArtistClass from '@/app/components/ArtistClass'
import TrustedBy from '@/app/components/TrustedBy'
import ArtistsAndBuyers from '@/app/components/ArtistsAndBuyers'
import ArtMeetsMarket from '@/app/components/ArtMeetsMarket'
import FanMorphProvider from '@/app/components/FanMorph'
import VisionMorphProvider from '@/app/components/VisionMorph'
import OurVision from '@/app/components/OurVision'
import AmongUs from '@/app/components/AmongUs'
import StoryTelling from '@/app/components/StoryTelling'
import CreativityMarket from '@/app/components/CreativityMarket'
import AppDock from '@/app/components/AppDock'
import ArtistWall from '@/app/components/ArtistWall'
import Membership from '@/app/components/Membership'
import InspiredBy from '@/app/components/InspiredBy'
import MeetAndArchive from '@/app/components/MeetAndArchive'

export default function Home() {
   return (
      <>
         <main>
            <h1 className="text-center text-[80px] tracking-tighter leading-[110%] mb-12 font-medium flex flex-col">
               <WordsReveal lines={['A place to display your', 'masterpiece']} />
            </h1>
            <CardsJourneyProvider>
               <Showcase />
               <Marketplace />
            </CardsJourneyProvider>
            <ArtistClass />
            <TrustedBy />
            <FanMorphProvider>
               <ArtistsAndBuyers />
               <VisionMorphProvider>
                  <ArtMeetsMarket />
                  <OurVision />
               </VisionMorphProvider>
            </FanMorphProvider>
            <AmongUs />
            <StoryTelling />
            <CreativityMarket />
            <AppDock />
            <ArtistWall />
            <Membership />
            <InspiredBy />
            <MeetAndArchive />
         </main>
      </>
   )
}
