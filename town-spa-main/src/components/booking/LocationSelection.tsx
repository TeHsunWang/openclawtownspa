import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, Phone, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface Location {
  id: string;
  name: string;
  address: string;
  phone: string;
  is_active: boolean;
}

interface LocationSelectionProps {
  locations: Location[];
  selectedLocation: Location | null;
  onSelect: (location: Location) => void;
  unavailableLocationIds?: Set<string>;
  preselectedServiceName?: string;
}

const LocationSelection = ({
  locations,
  selectedLocation,
  onSelect,
  unavailableLocationIds,
  preselectedServiceName,
}: LocationSelectionProps) => {
  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2
          className="text-3xl md:text-4xl font-light tracking-wide mb-3"
          style={{ fontFamily: "'Cormorant', serif" }}
        >
          Choose Location
        </h2>
        <p className="text-muted-foreground">Select the spa location for your visit</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 max-w-3xl mx-auto">
        {locations.map((location) => {
          const isUnavailable = unavailableLocationIds?.has(location.id) ?? false;

          return (
            <Card
              key={location.id}
              className={cn(
                "cursor-pointer transition-all",
                isUnavailable
                  ? "opacity-60 border-dashed"
                  : "hover:shadow-md",
                selectedLocation?.id === location.id
                  ? "ring-2 ring-primary shadow-md"
                  : !isUnavailable && "hover:border-primary/30"
              )}
              onClick={() => onSelect(location)}
            >
              <CardContent className="p-6 space-y-3">
                <div className="flex items-start gap-3">
                  <div className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center shrink-0",
                    isUnavailable ? "bg-muted" : "bg-primary/10"
                  )}>
                    <MapPin className={cn("h-6 w-6", isUnavailable ? "text-muted-foreground" : "text-primary")} />
                  </div>
                  <div className="space-y-1">
                    <h3
                      className="text-lg font-medium"
                      style={{ fontFamily: "'Cormorant', serif" }}
                    >
                      {location.name}
                    </h3>
                    {location.address && (
                      <p className="text-sm text-muted-foreground">{location.address}</p>
                    )}
                    {location.phone && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {location.phone}
                      </p>
                    )}
                  </div>
                </div>

                {isUnavailable && (
                  <div className="flex items-center gap-1.5 text-xs text-destructive bg-destructive/10 rounded-md px-3 py-1.5">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {preselectedServiceName
                        ? `"${preselectedServiceName}" is not available here`
                        : "Selected service not available here"}
                    </span>
                  </div>
                )}

                <Button
                  variant={selectedLocation?.id === location.id ? "default" : "outline"}
                  className="w-full"
                  size="sm"
                >
                  {selectedLocation?.id === location.id
                    ? "Selected"
                    : isUnavailable
                      ? "Select Anyway"
                      : "Select Location"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default LocationSelection;
