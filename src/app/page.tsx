import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import HeroSection from "@/components/home/hero-section";
import HowItWorks from "@/components/home/how-it-works";
import CharitySpotlight from "@/components/home/charity-spotlight";
import PrizeSection from "@/components/home/prize-section";
import PricingSection from "@/components/home/pricing-section";
import CTASection from "@/components/home/cta-section";

export default function Home() {
  return (
    <>
      <Navbar user={null} />
      <main>
        <HeroSection />
        <HowItWorks />
        <CharitySpotlight />
        <PrizeSection />
        <PricingSection />
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
