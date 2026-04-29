import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Clock, ArrowRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";

interface Location {
  id: string;
  name: string;
  address: string;
  phone: string;
  is_active: boolean;
}

function useActiveLocations() {
  return useQuery({
    queryKey: ["locations_active"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("locations")
        .select("*")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data as Location[];
    },
  });
}

const LocationsSection = () => {
  const { data: locations, isLoading } = useActiveLocations();

  if (isLoading || !locations?.length) return null;

  return (
    <section className="spa-section bg-card">
      <div className="spa-container">
        <div className="text-center mb-12 animate-fade-in">
          <h2 className="spa-heading mb-4">Choose Your Location</h2>
          <p className="spa-subheading max-w-2xl mx-auto">
            Visit us at any of our spa locations for a premium relaxation experience.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 max-w-4xl mx-auto">
          {locations.map((location) => (
            <Card
              key={location.id}
              className="group hover:shadow-lg transition-all duration-300 border-border/50 overflow-hidden"
            >
              <CardContent className="p-8 space-y-4">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
                    <MapPin className="h-6 w-6 text-primary" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-2xl font-medium tracking-wide">
                      {location.name}
                    </h3>
                    {location.address && (
                      <p className="text-sm text-muted-foreground">{location.address}</p>
                    )}
                    {location.phone && (
                      <p className="text-xs text-muted-foreground">{location.phone}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Open Daily · 10:00 AM – 10:00 PM</span>
                </div>

                <Button className="w-full group-hover:shadow-md transition-shadow" size="lg" asChild>
                  <Link to={`/booking?location=${location.id}`}>
                    Book at this Location
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default LocationsSection;
