import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const FinalCTA = () => {
  return (
    <section className="spa-section bg-primary text-primary-foreground">
      <div className="spa-container text-center animate-fade-in">
        <h2 className="spa-heading mb-6">
          Your Moment of Relaxation Starts Here
        </h2>
        <p className="spa-subheading mb-8 max-w-2xl mx-auto opacity-90">
          Take the first step toward balance and renewal. Reserve your treatment today.
        </p>
        <Button size="lg" variant="secondary" className="px-8 py-6 text-base" asChild>
          <Link to="/booking">Book Your Appointment</Link>
        </Button>
      </div>
    </section>
  );
};

export default FinalCTA;
