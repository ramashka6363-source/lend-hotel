import { BenefitsSection } from "@/components/home/BenefitsSection";
import { FinalCtaSection } from "@/components/home/FinalCtaSection";
import { HeroSection } from "@/components/home/HeroSection";
import { PainsSection } from "@/components/home/PainsSection";
import { QuoteBreak } from "@/components/home/QuoteBreak";
import { RoomsShowcaseSection } from "@/components/home/RoomsShowcaseSection";
import { SolutionsSection } from "@/components/home/SolutionsSection";
import { UspSection } from "@/components/home/UspSection";
import { landingContent } from "@/data/landing";

export default function HomePage() {
  const { quotes } = landingContent;

  return (
    <>
      <HeroSection />
      <PainsSection />
      <QuoteBreak>{quotes.escape}</QuoteBreak>
      <SolutionsSection />
      <BenefitsSection />
      <UspSection />
      <QuoteBreak>{quotes.nature}</QuoteBreak>
      <RoomsShowcaseSection />
      <QuoteBreak>{quotes.moments}</QuoteBreak>
      <FinalCtaSection />
    </>
  );
}
