import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Check } from "lucide-react";
import { Link } from "react-router-dom";

const plans = [
  {
    name: "Essential",
    price: "$99",
    period: "per month",
    description: "Perfect for those starting their wellness journey.",
    features: [
      "1 treatment per month (60 min)",
      "10% off additional services",
      "Complimentary refreshments",
      "Online booking priority",
    ],
  },
  {
    name: "Premium",
    price: "$199",
    period: "per month",
    featured: true,
    description: "Our most popular plan for regular self-care.",
    features: [
      "2 treatments per month (up to 90 min)",
      "20% off additional services",
      "Priority booking access",
      "Complimentary refreshments",
      "1 guest pass per quarter",
      "Exclusive member events",
    ],
  },
  {
    name: "Ultimate",
    price: "$349",
    period: "per month",
    description: "The complete wellness experience, unlimited luxury.",
    features: [
      "4 treatments per month (any duration)",
      "30% off additional services",
      "Same-day booking privilege",
      "Complimentary refreshments & snacks",
      "2 guest passes per month",
      "Exclusive member events",
      "Complimentary aromatherapy add-on",
    ],
  },
];

const MembershipPage = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1 pt-20">
        {/* Hero */}
        <section className="relative py-24 bg-spa-cream">
          <div className="spa-container text-center animate-fade-in">
            <h1 className="spa-heading mb-4">Membership</h1>
            <p className="spa-subheading max-w-2xl mx-auto">
              Join our wellness community and make self-care a consistent part of your life
            </p>
          </div>
        </section>

        {/* Why Membership */}
        <section className="spa-section bg-background">
          <div className="spa-container max-w-3xl text-center animate-fade-in">
            <h2 className="text-3xl md:text-4xl font-light tracking-wide mb-6" style={{ fontFamily: "'Cormorant', serif" }}>
              Wellness Is a Journey
            </h2>
            <p className="text-foreground/80 text-lg leading-relaxed mb-4">
              Regular spa treatments aren't just a luxury — they're an investment in your health and well-being. Our membership plans are designed to make consistent self-care accessible and rewarding.
            </p>
            <p className="text-foreground/80 text-lg leading-relaxed">
              Members enjoy priority access, exclusive savings, and a deeper relationship with our therapists who can tailor treatments to your evolving wellness needs.
            </p>
          </div>
        </section>

        {/* Plans */}
        <section className="spa-section bg-spa-cream">
          <div className="spa-container">
            <div className="text-center mb-16 animate-fade-in">
              <h2 className="text-3xl md:text-4xl font-light tracking-wide mb-4" style={{ fontFamily: "'Cormorant', serif" }}>
                Choose Your Plan
              </h2>
            </div>
            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {plans.map((plan, index) => (
                <Card
                  key={index}
                  className={`border-border overflow-hidden animate-fade-in ${plan.featured ? "ring-2 ring-primary shadow-xl scale-105" : "hover:shadow-lg"} transition-all duration-300`}
                  style={{ animationDelay: `${index * 150}ms` }}
                >
                  {plan.featured && (
                    <div className="bg-primary text-primary-foreground text-center py-2 text-xs tracking-widest uppercase">
                      Most Popular
                    </div>
                  )}
                  <CardContent className="p-8">
                    <h3 className="text-2xl font-light mb-2">{plan.name}</h3>
                    <p className="text-muted-foreground text-sm mb-6">{plan.description}</p>
                    <div className="mb-6">
                      <span className="text-4xl font-light">{plan.price}</span>
                      <span className="text-muted-foreground text-sm ml-1">/{plan.period}</span>
                    </div>
                    <div className="space-y-3 mb-8">
                      {plan.features.map((feature, i) => (
                        <div key={i} className="flex items-start gap-3">
                          <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <Check className="w-3 h-3 text-primary" />
                          </div>
                          <span className="text-sm text-foreground/80">{feature}</span>
                        </div>
                      ))}
                    </div>
                    <Button
                      variant={plan.featured ? "default" : "outline"}
                      className="w-full"
                      asChild
                    >
                      <Link to="/join-membership">Join {plan.name}</Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
            <p className="text-center text-sm text-muted-foreground mt-8 animate-fade-in">
              All memberships are month-to-month. Cancel anytime with no long-term commitment.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default MembershipPage;
