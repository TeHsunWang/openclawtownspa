import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, Clock, Car, Phone, Mail } from "lucide-react";
import { Link } from "react-router-dom";

const VisitPage = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1 pt-20">
        {/* Hero */}
        <section className="relative py-24 bg-spa-cream">
          <div className="spa-container text-center animate-fade-in">
            <h1 className="spa-heading mb-4">Visit Us</h1>
            <p className="spa-subheading max-w-2xl mx-auto">
              Find our location, hours, and everything you need to plan your visit
            </p>
          </div>
        </section>

        {/* Info Cards */}
        <section className="spa-section bg-background">
          <div className="spa-container">
            <div className="grid md:grid-cols-3 gap-8 mb-16">
              <Card className="border-border animate-fade-in">
                <CardContent className="p-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <MapPin className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-light mb-3">Address</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    123 Wellness Boulevard<br />
                    Downtown District<br />
                    City, State 12345
                  </p>
                </CardContent>
              </Card>

              <Card className="border-border animate-fade-in" style={{ animationDelay: "100ms" }}>
                <CardContent className="p-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <Phone className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-light mb-3">Contact</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    Phone: (555) 123-4567<br />
                    Email: info@townspa.com
                  </p>
                  <div className="flex gap-4 justify-center mt-4">
                    <a href="tel:5551234567" className="text-primary hover:underline text-sm">Call Us</a>
                    <a href="mailto:info@townspa.com" className="text-primary hover:underline text-sm">Email Us</a>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border animate-fade-in" style={{ animationDelay: "200ms" }}>
                <CardContent className="p-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <Car className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-light mb-3">Parking</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    Complimentary valet parking<br />
                    Underground parking available<br />
                    Street parking nearby
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Hours */}
            <div className="max-w-2xl mx-auto mb-16 animate-fade-in">
              <Card className="border-border">
                <CardContent className="p-8">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Clock className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="text-2xl font-light">Business Hours</h3>
                  </div>
                  <div className="space-y-3">
                    {[
                      { day: "Monday", hours: "9:00 AM – 8:00 PM" },
                      { day: "Tuesday", hours: "9:00 AM – 8:00 PM" },
                      { day: "Wednesday", hours: "9:00 AM – 8:00 PM" },
                      { day: "Thursday", hours: "9:00 AM – 8:00 PM" },
                      { day: "Friday", hours: "9:00 AM – 8:00 PM" },
                      { day: "Saturday", hours: "9:00 AM – 8:00 PM" },
                      { day: "Sunday", hours: "10:00 AM – 6:00 PM" },
                    ].map((item) => (
                      <div key={item.day} className="flex justify-between items-center py-2 border-b border-border last:border-0">
                        <span className="text-sm font-medium">{item.day}</span>
                        <span className="text-sm text-muted-foreground">{item.hours}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Map */}
            <div className="animate-fade-in">
              <h3 className="text-2xl font-light text-center mb-6" style={{ fontFamily: "'Cormorant', serif" }}>
                Find Us on the Map
              </h3>
              <div className="aspect-video rounded-lg overflow-hidden shadow-lg">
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
          </div>
        </section>

        {/* CTA */}
        <section className="spa-section bg-primary text-primary-foreground">
          <div className="spa-container text-center animate-fade-in">
            <h2 className="text-3xl md:text-4xl font-light tracking-wide mb-4" style={{ fontFamily: "'Cormorant', serif" }}>
              Ready to Experience Town SPA?
            </h2>
            <p className="text-lg opacity-90 mb-8 max-w-xl mx-auto">
              Book your appointment today and let us take care of the rest.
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

export default VisitPage;
