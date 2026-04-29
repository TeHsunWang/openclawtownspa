import { useLocation } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const pageMeta: Record<string, { title: string; description: string }> = {
  "/treatments": {
    title: "Our Treatments",
    description: "Explore our full range of relaxing and restorative spa treatments.",
  },
  "/amenities": {
    title: "Amenities",
    description: "Discover the premium facilities and environment at Town SPA.",
  },
  "/about": {
    title: "About Town SPA",
    description: "Learn about our story, our team, and our commitment to wellness.",
  },
  "/membership": {
    title: "Membership",
    description: "Join our wellness community and enjoy exclusive benefits.",
  },
  "/visit": {
    title: "Visit Us",
    description: "Find our location, hours, and everything you need to plan your visit.",
  },
  "/booking": {
    title: "Reserve Your Appointment",
    description: "Book your next spa treatment and start your wellness journey.",
  },
};

const PlaceholderPage = () => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const service = searchParams.get("service");
  const meta = pageMeta[location.pathname] || { title: "Page", description: "" };

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1 flex items-center justify-center spa-section pt-32">
        <div className="text-center max-w-xl mx-auto animate-fade-in">
          <h1 className="spa-heading mb-4">{meta.title}</h1>
          <p className="spa-subheading mb-4">{meta.description}</p>
          {service && (
            <p className="text-primary mb-4 text-lg capitalize">
              Selected service: {service.replace("-", " ")}
            </p>
          )}
          <p className="text-muted-foreground mb-8">This page is coming soon.</p>
          <Button variant="outline" asChild>
            <Link to="/">← Back to Home</Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default PlaceholderPage;
