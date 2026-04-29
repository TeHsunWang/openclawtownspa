import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import spaInteriorImage from "@/assets/spa-interior.jpg";
import fullServiceImage from "@/assets/full-service.jpg";
import amenityTreatmentRoom from "@/assets/amenity-treatment-room.jpg";
import amenityLounge from "@/assets/amenity-lounge.jpg";
import amenityProducts from "@/assets/amenity-products.jpg";
import amenityReception from "@/assets/amenity-reception.jpg";
import amenityMassageSetup from "@/assets/amenity-massage-setup.jpg";
import amenityAtmosphere from "@/assets/amenity-atmosphere.jpg";

const amenities = [
  {
    image: amenityTreatmentRoom,
    title: "Private Treatment Rooms",
    description:
      "Each treatment room is a private sanctuary — soundproofed and softly lit with adjustable temperature, heated massage tables, and aromatherapy diffusers.",
  },
  {
    image: amenityLounge,
    title: "Relaxation Lounge",
    description:
      "Unwind before or after your treatment in our serene lounge. Plush seating, calming music, and a tranquil atmosphere ease you into rest.",
  },
  {
    image: amenityReception,
    title: "Spa Reception",
    description:
      "Our welcoming reception sets the tone for your visit with warm wood finishes, fresh flowers, and attentive hospitality from the moment you arrive.",
  },
  {
    image: amenityMassageSetup,
    title: "Professional Massage Setup",
    description:
      "Every massage bed is prepared with warm towels, hot stones, and premium oils — ensuring a flawless, indulgent treatment experience.",
  },
  {
    image: amenityProducts,
    title: "Premium Spa Products",
    description:
      "We use only the finest organic oils, lotions, and aromatherapy blends — carefully selected for quality, sustainability, and skin-nourishing properties.",
  },
  {
    image: amenityAtmosphere,
    title: "Spa Atmosphere",
    description:
      "Natural stone, warm lighting, and flowing water create a calming environment designed to transport you into a state of deep relaxation.",
  },
];

const AmenitiesPage = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1 pt-20">
        {/* Hero */}
        <section className="relative py-24 bg-spa-cream">
          <div className="spa-container text-center animate-fade-in">
            <h1 className="spa-heading mb-4">Our Amenities</h1>
            <p className="spa-subheading max-w-2xl mx-auto">
              Discover the premium facilities and thoughtful touches that make
              Town SPA an exceptional wellness destination
            </p>
          </div>
        </section>

        {/* Image + Intro */}
        <section className="spa-section bg-background">
          <div className="spa-container">
            <div className="grid lg:grid-cols-2 gap-12 items-center animate-fade-in">
              <div className="aspect-[4/3] overflow-hidden rounded-lg shadow-2xl">
                <img
                  src={spaInteriorImage}
                  alt="Town SPA interior lounge"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h2
                  className="text-3xl md:text-4xl font-light tracking-wide mb-6"
                  style={{ fontFamily: "'Cormorant', serif" }}
                >
                  A Sanctuary for Your Senses
                </h2>
                <p className="text-foreground/80 text-lg leading-relaxed mb-4">
                  At Town SPA, we believe that the environment is as important
                  as the treatment itself. Every element of our space has been
                  designed to transport you from the outside world into a place
                  of calm and renewal.
                </p>
                <p className="text-foreground/80 text-lg leading-relaxed">
                  From the natural stone finishes and soft lighting to the subtle
                  sounds of flowing water, our spa invites you to slow down,
                  breathe deeply, and fully immerse yourself in relaxation.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Amenities Photo Cards Grid */}
        <section className="spa-section bg-spa-cream">
          <div className="spa-container">
            <div className="text-center mb-16 animate-fade-in">
              <h2
                className="text-3xl md:text-4xl font-light tracking-wide mb-4"
                style={{ fontFamily: "'Cormorant', serif" }}
              >
                What Awaits You
              </h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {amenities.map((amenity, index) => (
                <div
                  key={index}
                  className="group rounded-lg overflow-hidden border border-border bg-card shadow-sm hover:shadow-xl transition-shadow duration-300 animate-fade-in"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="aspect-[4/3] overflow-hidden">
                    <img
                      src={amenity.image}
                      alt={amenity.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-6">
                    <h3
                      className="text-xl font-light mb-2"
                      style={{ fontFamily: "'Cormorant', serif" }}
                    >
                      {amenity.title}
                    </h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {amenity.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Full-width CTA */}
        <section className="relative h-80 overflow-hidden">
          <img
            src={fullServiceImage}
            alt="Town SPA full-service environment"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-foreground/30 flex items-center justify-center">
            <div className="text-center animate-fade-in">
              <h2
                className="text-3xl md:text-4xl font-light tracking-wide text-spa-cream mb-4"
                style={{ fontFamily: "'Cormorant', serif" }}
              >
                Experience It for Yourself
              </h2>
              <Button
                size="lg"
                variant="default"
                className="px-8 py-6 text-base"
                asChild
              >
                <Link to="/booking">Reserve Now</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default AmenitiesPage;
