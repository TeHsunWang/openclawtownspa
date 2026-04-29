import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Award, Heart, Users } from "lucide-react";
import spaInteriorImage from "@/assets/spa-interior.jpg";

const AboutPage = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1 pt-20">
        {/* Hero */}
        <section className="relative py-24 bg-spa-cream">
          <div className="spa-container text-center animate-fade-in">
            <h1 className="spa-heading mb-4">About Town SPA</h1>
            <p className="spa-subheading max-w-2xl mx-auto">
              Learn about our story, our team, and our commitment to wellness
            </p>
          </div>
        </section>

        {/* Story */}
        <section className="spa-section bg-background">
          <div className="spa-container">
            <div className="grid lg:grid-cols-2 gap-12 items-center animate-fade-in">
              <div>
                <h2
                  className="text-3xl md:text-4xl font-light tracking-wide mb-6"
                  style={{ fontFamily: "'Cormorant', serif" }}>
                  
                  Brand Story
                </h2>

                <p className="text-foreground/80 text-lg leading-relaxed mb-4">
                  TOWN SPA traces its origins back to 1899. With over a century of heritage, we have preserved and
                  passed down the warmth and healing power of traditional hot compress therapy and therapeutic bodywork.
                </p>

                <p className="text-foreground/80 text-lg leading-relaxed mb-4">
                  Guided by a philosophy of care, compassion, and holistic well-being, TOWN SPA began as a traditional
                  wellness studio in Beijing, supporting the physical and mental well-being of countless individuals.
                </p>

                <p className="text-foreground/80 text-lg leading-relaxed mb-4">
                  In 2025, this century-old tradition expanded overseas, beginning in New York. By blending Eastern
                  wellness wisdom with modern North American lifestyles, we provide a sanctuary for relaxation and
                  balance.
                </p>

                <p className="text-foreground/80 text-lg leading-relaxed">
                  With our mission, “Healing Through Warmth, Touching the World,” we bring comfort and tranquility to
                  people around the globe.
                </p>
              </div>

              <div className="aspect-[4/3] overflow-hidden rounded-lg shadow-2xl">
                <img src={spaInteriorImage} alt="Town SPA interior" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>
        </section>

        {/* Our Strengths */}
        <section className="spa-section bg-spa-cream">
          <div className="spa-container max-w-4xl animate-fade-in">
            <h2
              className="text-3xl md:text-4xl font-light tracking-wide mb-8 text-left"
              style={{ fontFamily: "'Cormorant', serif" }}>
              
              Our Strengths
            </h2>

            <p className="text-foreground/80 text-lg leading-relaxed mb-4">
              TOWN SPA is built upon a foundation of century-old techniques and deep expertise in wellness care. With
              nearly 200 locations and a standardized service system, we have developed a proven and scalable model.
            </p>

            <p className="text-foreground/80 text-lg leading-relaxed mb-4">
              Our brand is present in major cities including New York, Beijing, Shenzhen, Guangzhou, and Xi’an, serving
              over 5 million clients annually with a strong professional reputation.
            </p>

            <p className="text-foreground/80 text-lg leading-relaxed mb-4">
              We offer a comprehensive wellness system including:
            </p>

            <ul className="list-disc pl-6 text-foreground/80 text-lg space-y-2 mb-6">
              <li>Aromatherapy Oil Spa</li>
              <li>Traditional Therapeutic Massage</li>
              <li>Mineral Salt Hot Compress Therapy</li>
              <li>Hot Stone Therapy</li>
            </ul>

            <p className="text-foreground/80 text-lg leading-relaxed mb-4">
              Using premium plant-based essential oils and authentic techniques, we create immersive and personalized
              wellness experiences.
            </p>

            <p className="text-foreground/80 text-lg leading-relaxed">
              Our spaces are clean, tranquil, and professionally managed, ensuring every guest receives consistent,
              high-quality care.
            </p>
          </div>
        </section>

        {/* Our Therapists */}
        <section className="spa-section bg-background">
          <div className="spa-container max-w-4xl animate-fade-in">
            <h2
              className="text-3xl md:text-4xl font-light tracking-wide mb-8 text-left"
              style={{ fontFamily: "'Cormorant', serif" }}>
              
              Our Therapists
            </h2>

            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-medium mb-2">Rigorous Selection & Professional Training</h3>
                <p className="text-foreground/80 text-lg leading-relaxed">
                  All therapists undergo strict screening and standardized training. Every practitioner is certified and
                  follows professional service standards.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-medium mb-2">Expert Techniques & Dedicated Care</h3>
                <p className="text-foreground/80 text-lg leading-relaxed">
                  Our therapists specialize in hot compress therapy, therapeutic massage, and oil-based spa treatments,
                  delivering deep relaxation through precise techniques.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="spa-section bg-primary text-primary-foreground">
          <div className="spa-container text-center animate-fade-in">
            <h2
              className="text-3xl md:text-4xl font-light tracking-wide mb-4"
              style={{ fontFamily: "'Cormorant', serif" }}>
              
              Come Experience the Difference
            </h2>
            <p className="text-lg opacity-90 mb-8 max-w-xl mx-auto">
              Book a treatment and discover why our guests keep coming back.
            </p>
            <Button size="lg" variant="secondary" className="px-8 py-6 text-base" asChild>
              <Link to="/booking">Reserve Now</Link>
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>);

};

export default AboutPage;