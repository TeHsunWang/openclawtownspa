import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { Clock, DollarSign, Loader2 } from "lucide-react";
import { useServices, formatPrice } from "@/hooks/useBookingData";
import spaImage from "@/assets/spa-treatment.jpg";

const TreatmentsPage = () => {
  const { data: services, isLoading } = useServices();

  const activeServices = (services || []).filter((s) => s.is_active);

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1 pt-20">
        {/* Hero Banner */}
        <section className="relative py-24 bg-spa-cream">
          <div className="spa-container text-center animate-fade-in">
            <h1 className="spa-heading mb-4">Our Treatments</h1>
            <p className="spa-subheading max-w-2xl mx-auto">
              Explore our full range of relaxing and restorative spa treatments, each designed to nurture your body and calm your mind
            </p>
          </div>
        </section>

        {/* Treatments Grid */}
        <section className="spa-section bg-background">
          <div className="spa-container">
            {isLoading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : activeServices.length === 0 ? (
              <p className="text-center text-muted-foreground py-20">No treatments available at this time.</p>
            ) : (
              <div className="grid md:grid-cols-2 gap-10">
                {activeServices.map((service, index) => (
                  <Card
                    key={service.id}
                    className="overflow-hidden border-border hover:shadow-xl transition-shadow duration-300 animate-fade-in"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <div className="grid sm:grid-cols-2">
                      <div className="aspect-square sm:aspect-auto overflow-hidden">
                        <img
                          src={spaImage}
                          alt={service.name}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <CardContent className="p-6 flex flex-col justify-between">
                        <div>
                          <h3 className="text-2xl font-light mb-3">{service.name}</h3>
                          <p className="text-muted-foreground text-sm mb-4 leading-relaxed">
                            {service.description}
                          </p>
                          <div className="flex items-center gap-4 mb-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1.5">
                              <Clock className="w-4 h-4 text-primary" />
                              {service.duration_minutes} min
                            </span>
                            <span className="flex items-center gap-1.5">
                              <DollarSign className="w-4 h-4 text-primary" />
                              {formatPrice(service.price_cents)}
                            </span>
                          </div>
                        </div>
                        <Button variant="outline" className="w-full" asChild>
                          <Link to={`/services/${service.id}`}>Learn More</Link>
                        </Button>
                      </CardContent>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* CTA */}
        <section className="spa-section bg-primary text-primary-foreground">
          <div className="spa-container text-center animate-fade-in">
            <h2 className="text-3xl md:text-4xl font-light tracking-wide mb-4" style={{ fontFamily: "'Cormorant', serif" }}>
              Not Sure Which Treatment Is Right?
            </h2>
            <p className="text-lg opacity-90 mb-8 max-w-xl mx-auto">
              Our therapists will help you choose the perfect treatment based on your needs.
            </p>
            <Button size="lg" variant="secondary" className="px-8 py-6 text-base" asChild>
              <Link to="/booking">Reserve Now</Link>
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default TreatmentsPage;
