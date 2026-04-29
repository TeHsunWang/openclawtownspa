import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import spaImage from "@/assets/spa-treatment.jpg";
import fullServiceImage from "@/assets/full-service.jpg";
import membershipImage from "@/assets/membership.jpg";

const ServicesOverview = () => {
  const services = [
    {
      title: "Spa Treatments",
      description: "Relaxing body therapies designed to release tension and restore balance.",
      image: spaImage,
      link: "/treatments",
    },
    {
      title: "Amenities",
      description: "Explore our calming spa environment, private treatment rooms, and premium wellness facilities designed for total relaxation.",
      image: fullServiceImage,
      link: "/amenities",
    },
    {
      title: "Membership Programs",
      description: "Regular spa visits designed to support long-term wellness and relaxation.",
      image: membershipImage,
      link: "/membership",
    },
  ];

  return (
    <section className="spa-section bg-spa-cream">
      <div className="spa-container">
        <div className="grid md:grid-cols-3 gap-8">
          {services.map((service, index) => (
            <Card 
              key={index} 
              className="overflow-hidden border-none shadow-lg hover:shadow-xl transition-shadow duration-300 animate-fade-in"
              style={{ animationDelay: `${index * 150}ms` }}
            >
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src={service.image}
                  alt={service.title}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
              <CardContent className="p-6">
                <h3 className="text-2xl font-light mb-3">{service.title}</h3>
                <p className="text-muted-foreground mb-4">{service.description}</p>
                <Button variant="ghost" className="px-0 hover:bg-transparent hover:text-primary" asChild>
                  <Link to={service.link}>Learn More →</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ServicesOverview;
