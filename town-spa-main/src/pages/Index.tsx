import Navigation from "@/components/Navigation";
import Hero from "@/components/Hero";
import LocationsSection from "@/components/LocationsSection";
import ServicesOverview from "@/components/ServicesOverview";
import WhyChooseSection from "@/components/WhyChooseSection";
import ExperienceSection from "@/components/ExperienceSection";

import MembershipSection from "@/components/MembershipSection";
import VisitSection from "@/components/VisitSection";
import FinalCTA from "@/components/FinalCTA";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen">
      <Navigation />
      <Hero />
      <LocationsSection />
      <ServicesOverview />
      <WhyChooseSection />
      <ExperienceSection />
      
      <MembershipSection />
      <VisitSection />
      <FinalCTA />
      <Footer />
    </div>
  );
};

export default Index;
