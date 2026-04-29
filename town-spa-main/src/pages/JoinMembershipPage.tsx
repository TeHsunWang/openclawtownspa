import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Check } from "lucide-react";
import { Link } from "react-router-dom";

const JoinMembershipPage = () => {
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    plan: "",
    notes: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.phone || !form.plan) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center pt-20 spa-section">
          <div className="text-center max-w-lg mx-auto animate-fade-in">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <Check className="w-8 h-8 text-primary" />
            </div>
            <h1 className="spa-heading text-3xl md:text-4xl mb-4">Thank You!</h1>
            <p className="text-muted-foreground mb-2">
              Your membership request has been received. Our team will contact you within 24 hours to finalize your enrollment.
            </p>
            <p className="text-sm text-muted-foreground mb-8">
              Selected plan: <span className="font-medium text-foreground capitalize">{form.plan}</span>
            </p>
            <Button variant="outline" asChild>
              <Link to="/">← Back to Home</Link>
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1 pt-20">
        <section className="relative py-24 bg-spa-cream">
          <div className="spa-container text-center animate-fade-in">
            <h1 className="spa-heading mb-4">Join Our Membership</h1>
            <p className="spa-subheading max-w-2xl mx-auto">
              Fill in the form below and our team will get you started on your wellness journey
            </p>
          </div>
        </section>

        <section className="spa-section bg-background">
          <div className="spa-container max-w-xl">
            <Card className="border-border shadow-lg animate-fade-in">
              <CardContent className="p-8">
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name *</Label>
                    <Input
                      id="name"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Your full name"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="your@email.com"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number *</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="(555) 123-4567"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="plan">Membership Plan *</Label>
                    <Select value={form.plan} onValueChange={(value) => setForm({ ...form, plan: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a plan" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="essential">Essential — $99/mo</SelectItem>
                        <SelectItem value="premium">Premium — $199/mo</SelectItem>
                        <SelectItem value="ultimate">Ultimate — $349/mo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Additional Notes</Label>
                    <Textarea
                      id="notes"
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      placeholder="Any questions or preferences?"
                      rows={3}
                    />
                  </div>

                  <Button type="submit" size="lg" className="w-full">
                    Submit Membership Request
                  </Button>
                  <p className="text-xs text-center text-muted-foreground">
                    No payment required now. Our team will contact you to complete enrollment.
                  </p>
                </form>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default JoinMembershipPage;
