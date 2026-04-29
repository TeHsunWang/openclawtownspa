import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import heroImage from "@/assets/hero-spa.jpg";

const Hero = () => {
  return (
    <section className="relative h-screen flex items-center justify-center overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${heroImage})` }}>
        
        <div className="absolute inset-0 bg-foreground/30" />
      </div>

      <div className="relative z-10 text-center px-4 animate-fade-in">
        <h1 className="spa-heading text-spa-cream mb-6">
          Relax. Restore. Rebalance.
        </h1>
        

        
        <Button size="lg" variant="default" className="px-8 py-6 text-base" asChild>
          <Link to="/booking">Reserve Now</Link>
        </Button>
      </div>

      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
        <div className="w-6 h-10 border-2 border-spa-cream/50 rounded-full flex items-start justify-center p-2">
          <div className="w-1 h-2 bg-spa-cream/50 rounded-full" />
        </div>
      </div>
    </section>);

};

export default Hero;