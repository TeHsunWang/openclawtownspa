import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useServices, formatPrice } from "@/hooks/useBookingData";
import spaImage from "@/assets/spa-treatment.jpg";

const TreatmentsSection = () => {
  const { data: services, isLoading } = useServices();

  const activeServices = (services || []).filter((s) => s.is_active).slice(0, 5);

  return (
    <section id="treatments" className="spa-section bg-background">
      <div className="spa-container">
        <div className="text-center mb-16 animate-fade-in">
          <h2 className="spa-heading mb-4">Signature Treatments</h2>
          <p className="spa-subheading max-w-2xl mx-auto">
            Each treatment is carefully designed to address your unique wellness needs
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : activeServices.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">No treatments available.</p>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {activeServices.map((service, index) => (
              <Card
                key={service.id}
                className="overflow-hidden border-border hover:shadow-lg transition-shadow duration-300 animate-fade-in"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <img
                    src={spaImage}
                    alt={service.name}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-xl font-light">{service.name}</h3>
                    <span className="text-sm text-muted-foreground">{service.duration_minutes} min</span>
                  </div>
                  <p className="text-muted-foreground text-sm mb-1">{formatPrice(service.price_cents)}</p>
                  <p className="text-muted-foreground text-sm mb-4">{service.description}</p>
                  <Button variant="outline" className="w-full" asChild>
                    <Link to="/booking">Book Appointment</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default TreatmentsSection;
