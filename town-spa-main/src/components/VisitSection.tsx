import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, Clock, Car, Phone } from "lucide-react";
import { Link } from "react-router-dom";

const VisitSection = () => {
  return (
    <section id="visit" className="spa-section bg-spa-cream">
      <div className="spa-container">
        <div className="text-center mb-16 animate-fade-in">
          <h2 className="spa-heading mb-4">Visit Us</h2>
          <p className="spa-subheading max-w-2xl mx-auto">
            We're here to welcome you into a space of peace and restoration
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mb-12">
          <Card className="border-border animate-fade-in">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <MapPin className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-light mb-2">Location</h3>
              <p className="text-muted-foreground text-sm">
                123 Wellness Boulevard<br />
                Downtown District<br />
                City, State 12345
              </p>
            </CardContent>
          </Card>

          <Card className="border-border animate-fade-in" style={{ animationDelay: "100ms" }}>
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Clock className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-light mb-2">Hours</h3>
              <p className="text-muted-foreground text-sm">
                Monday - Friday: 9am - 8pm<br />
                Saturday: 9am - 6pm<br />
                Sunday: 10am - 6pm
              </p>
            </CardContent>
          </Card>

          <Card className="border-border animate-fade-in" style={{ animationDelay: "200ms" }}>
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Car className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-light mb-2">Parking</h3>
              <p className="text-muted-foreground text-sm">
                Complimentary valet parking<br />
                Underground parking available<br />
                Street parking nearby
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Google Map */}
        <div className="aspect-video rounded-lg overflow-hidden shadow-lg animate-fade-in" style={{ animationDelay: "300ms" }}>
          <iframe
            title="Town SPA Location"
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3022.2!2d-73.99!3d40.75!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNDDCsDQ1JzAwLjAiTiA3M8KwNTknMjQuMCJX!5e0!3m2!1sen!2sus!4v1600000000000"
            width="100%"
            height="100%"
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </section>
  );
};

export default VisitSection;
