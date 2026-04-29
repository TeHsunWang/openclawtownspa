import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { MapPin, Plus, CalendarPlus } from "lucide-react";

interface Location {
  id: string;
  name: string;
}

interface AdminHeaderProps {
  pageTitle: string;
  availableLocations: Location[];
  selectedLocationId: string;
  onLocationChange: (id: string) => void;
  isSuperAdmin: boolean;
  onBlockTimeClick: () => void;
  onNewBookingClick: () => void;
}

const AdminHeader = ({
  pageTitle,
  availableLocations,
  selectedLocationId,
  onLocationChange,
  isSuperAdmin,
  onBlockTimeClick,
  onNewBookingClick,
}: AdminHeaderProps) => {
  return (
    <header className="h-16 border-b border-border bg-card flex items-center justify-between px-4 shrink-0 sticky top-0 z-40">
      <div className="flex items-center gap-3">
        <SidebarTrigger className="text-muted-foreground" />
        <div className="h-6 w-px bg-border" />
        <h1 className="text-lg font-medium" style={{ fontFamily: "'Cormorant', serif" }}>
          {pageTitle}
        </h1>
      </div>

      <div className="flex items-center gap-3">
        {availableLocations.length > 1 ? (
          <Select value={selectedLocationId} onValueChange={onLocationChange}>
            <SelectTrigger className="w-[200px] h-9 text-sm">
              <MapPin className="h-3.5 w-3.5 mr-1.5 shrink-0" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {isSuperAdmin && <SelectItem value="all">All Locations</SelectItem>}
              {availableLocations.map(l => (
                <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : availableLocations.length === 1 ? (
          <span className="text-sm text-muted-foreground flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" /> {availableLocations[0].name}
          </span>
        ) : null}

        <Button size="sm" variant="outline" onClick={onBlockTimeClick}>
          <Plus className="h-4 w-4 mr-1" /> Block Time
        </Button>

        <Button size="sm" onClick={onNewBookingClick}>
          <CalendarPlus className="h-4 w-4 mr-1" /> New Booking
        </Button>
      </div>
    </header>
  );
};

export default AdminHeader;
