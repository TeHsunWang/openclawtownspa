import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { Link } from "react-router-dom";

const MembershipSection = () => {
  const benefits = [
    "Monthly treatments included",
    "Discounted services and packages",
    "Priority booking access",
    "Exclusive wellness benefits",
    "Complimentary refreshments",
    "Guest pass privileges",
  ];

  return (
    <section id="membership" className="spa-section bg-background">
      <div className="spa-container">
        <div className="text-center mb-16 animate-fade-in">
          <h2 className="spa-heading mb-4">Membership</h2>
          <p className="spa-subheading max-w-2xl mx-auto">
            Join our wellness community and make self-care a regular part of your routine
          </p>
        </div>

        <Card className="max-w-4xl mx-auto overflow-hidden border-border shadow-xl animate-fade-in" style={{ animationDelay: "200ms" }}>
          <CardContent className="p-8 md:p-12">
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-3xl font-light mb-4">Premium Membership</h3>
                <p className="text-muted-foreground mb-6">
                  Experience the full benefits of regular spa visits with our premium 
                  membership program, designed to support your long-term wellness journey.
                </p>
                <div className="space-y-3 mb-8">
                  {benefits.map((benefit, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Check className="w-3 h-3 text-primary" />
                      </div>
                      <span className="text-sm">{benefit}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-spa-cream rounded-lg p-8 flex flex-col justify-center">
                <div className="text-center mb-6">
                  <div className="text-5xl font-light mb-2">$199</div>
                  <div className="text-muted-foreground">per month</div>
                </div>
                <Button size="lg" className="w-full mb-4" asChild>
                  <Link to="/join-membership">Join Now</Link>
                </Button>
                <p className="text-xs text-center text-muted-foreground">
                  Cancel anytime. No long-term commitment required.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

export default MembershipSection;
