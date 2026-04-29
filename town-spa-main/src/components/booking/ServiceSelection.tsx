import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clock, DollarSign } from "lucide-react";
import { Service, formatPrice } from "@/hooks/useBookingData";
import { cn } from "@/lib/utils";

interface ServiceSelectionProps {
  services: Service[];
  selectedService: Service | null;
  onSelect: (service: Service) => void;
}

const ServiceSelection = ({ services, selectedService, onSelect }: ServiceSelectionProps) => {
  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-3xl md:text-4xl font-light tracking-wide mb-3" style={{ fontFamily: "'Cormorant', serif" }}>
          Select Your Treatment
        </h2>
        <p className="text-muted-foreground">Choose from our signature spa services</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {services.map((service) => (
          <Card
            key={service.id}
            className={cn(
              "cursor-pointer transition-all hover:shadow-md",
              selectedService?.id === service.id
                ? "ring-2 ring-primary shadow-md"
                : "hover:border-primary/30"
            )}
            onClick={() => onSelect(service)}
          >
            <CardContent className="p-6 space-y-4">
              <h3 className="text-xl font-medium" style={{ fontFamily: "'Cormorant', serif" }}>
                {service.name}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {service.description}
              </p>
              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span>{service.duration_minutes} min</span>
                </div>
                <span className="text-lg font-semibold text-primary">
                  {formatPrice(service.price_cents)}
                </span>
              </div>
              <Button
                variant={selectedService?.id === service.id ? "default" : "outline"}
                className="w-full"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(service);
                }}
              >
                {selectedService?.id === service.id ? "Selected" : "Select"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default ServiceSelection;
