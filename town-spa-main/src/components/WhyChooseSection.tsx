import { Card, CardContent } from "@/components/ui/card";
import { Award, Sparkles, Heart } from "lucide-react";
import { Link } from "react-router-dom";

const WhyChooseSection = () => {
  const highlights = [
  {
    icon: Award,
    title: "Licensed Professional Therapists",
    description: "Our team of certified and experienced therapists delivers expert care tailored to your body's needs.",
    link: "/about"
  },
  {
    icon: Sparkles,
    title: "Premium Spa Environment",
    description: "A thoughtfully designed sanctuary with calming ambiance, premium products, and luxurious facilities.",
    link: "/amenities"
  },
  {
    icon: Heart,
    title: "Personalized Treatments",
    description: "Every session is customized to address your unique concerns and wellness goals.",
    link: "/treatments"
  }];


  return (
    <section className="spa-section bg-spa-cream">
      <div className="spa-container">
        <div className="text-center mb-16 animate-fade-in">
          <h2 className="spa-heading mb-4">Why Choose Town SPA
 </h2>
          <p className="spa-subheading max-w-2xl mx-auto">
            Brand Advantages — Discover what sets us apart
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {highlights.map((item, index) => <Link key={index} to={item.link} className="group">
              <Card
                className="border-border text-center hover:shadow-lg hover:border-primary/30 transition-all duration-300 animate-fade-in h-full"
                style={{ animationDelay: `${index * 100}ms` }}>
              
                <CardContent className="p-8">
                  <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-5 group-hover:bg-primary/20 transition-colors">
                    <item.icon className="w-7 h-7 text-primary" />
                  </div>
                  <h3 className="text-xl font-light mb-3">{item.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{item.description}</p>
                  <span className="inline-block mt-4 text-xs text-primary font-medium uppercase tracking-wider group-hover:underline">
                    Learn More →
                  </span>
                </CardContent>
              </Card>
            </Link>
          )}
        </div>
      </div>
    </section>);

};

export default WhyChooseSection;