import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Link, useParams } from "react-router-dom";
import { Clock, ArrowLeft, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/hooks/useBookingData";
import spaImage from "@/assets/spa-treatment.jpg";

const TreatmentDetailPage = () => {
  const { slug } = useParams<{ slug: string }>();

  const { data: service, isLoading } = useQuery({
    queryKey: ["service-detail", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("id", slug!)
        .eq("is_active", true)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!slug,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center pt-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center pt-20">
          <div className="text-center">
            <h1 className="spa-heading text-3xl mb-4">Treatment Not Found</h1>
            <p className="text-muted-foreground mb-6">The treatment you're looking for doesn't exist.</p>
            <Button variant="outline" asChild>
              <Link to="/treatments">← Back to Services</Link>
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1 pt-20">
        {/* Hero Image */}
        <section className="relative h-[50vh] min-h-[400px] overflow-hidden">
          <img src={spaImage} alt={service.name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-foreground/40 flex items-center justify-center">
            <div className="text-center animate-fade-in px-4">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-light tracking-wide text-spa-cream mb-4" style={{ fontFamily: "'Cormorant', serif" }}>
                {service.name}
              </h1>
              <p className="text-lg md:text-xl text-spa-cream/90 max-w-2xl mx-auto">
                {service.description}
              </p>
            </div>
          </div>
        </section>

        {/* Quick Info Bar */}
        <section className="bg-primary text-primary-foreground py-6">
          <div className="spa-container flex flex-wrap items-center justify-center gap-8 text-center">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              <span className="text-sm">{service.duration_minutes} min</span>
            </div>
            <div className="text-2xl font-light">{formatPrice(service.price_cents)}</div>
            <Button variant="secondary" size="sm" asChild>
              <Link to={`/booking?serviceId=${service.id}`}>Book Now</Link>
            </Button>
          </div>
        </section>

        {/* Description */}
        <section className="spa-section bg-background">
          <div className="spa-container max-w-3xl">
            <div className="animate-fade-in">
              <h2 className="text-3xl md:text-4xl font-light tracking-wide mb-6" style={{ fontFamily: "'Cormorant', serif" }}>
                About This Treatment
              </h2>
              <p className="text-foreground/80 text-lg leading-relaxed">
                {service.description}
              </p>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="spa-section bg-primary text-primary-foreground">
          <div className="spa-container text-center animate-fade-in">
            <h2 className="text-3xl md:text-4xl font-light tracking-wide mb-4" style={{ fontFamily: "'Cormorant', serif" }}>
              Ready to Experience {service.name}?
            </h2>
            <p className="text-lg opacity-90 mb-8 max-w-xl mx-auto">
              Book your session today and take the first step toward relaxation and renewal.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" variant="secondary" className="px-8 py-6 text-base" asChild>
                <Link to={`/booking?serviceId=${service.id}`}>Book Now</Link>
              </Button>
              <Button size="lg" variant="outline" className="px-8 py-6 text-base border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10" asChild>
                <Link to="/treatments">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  View All Services
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default TreatmentDetailPage;
