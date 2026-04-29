import spaInteriorImage from "@/assets/spa-interior.jpg";

const ExperienceSection = () => {
  return (
    <section id="about" className="spa-section bg-spa-beige">
      <div className="spa-container">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="animate-fade-in">
            <h2 className="spa-heading mb-6">The Experience</h2>
            <p className="text-lg text-foreground/80 mb-6 leading-relaxed">
              Town SPA offers a calm and welcoming space designed to help guests disconnect 
              from stress and reconnect with comfort and balance.
            </p>
            <p className="text-lg text-foreground/80 mb-6 leading-relaxed">
              Every detail has been thoughtfully curated to create an atmosphere of pure 
              tranquility. From the moment you step through our doors, you'll be embraced 
              by the soothing scents of essential oils, the gentle sounds of nature, and 
              the warm hospitality of our experienced team.
            </p>
            <p className="text-lg text-foreground/80 leading-relaxed">
              We believe wellness is a journey, not a destination. Our spa is designed to 
              be your sanctuary—a place where time slows down and your wellbeing takes center stage.
            </p>
          </div>

          <div className="animate-fade-in" style={{ animationDelay: "200ms" }}>
            <div className="aspect-square overflow-hidden rounded-lg shadow-2xl">
              <img
                src={spaInteriorImage}
                alt="Town SPA Interior"
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ExperienceSection;
