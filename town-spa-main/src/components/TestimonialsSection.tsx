import { Card, CardContent } from "@/components/ui/card";
import { Star } from "lucide-react";

const TestimonialsSection = () => {
  const testimonials = [
    {
      name: "Sarah Mitchell",
      rating: 5,
      quote:
        "The most relaxing experience I've ever had. The hot stone therapy melted away all my tension. I leave feeling like a new person every time.",
    },
    {
      name: "James Rodriguez",
      rating: 5,
      quote:
        "The therapists are incredibly skilled. My deep tissue massage was exactly what I needed after months of back pain. Highly recommend!",
    },
    {
      name: "Emily Chen",
      rating: 5,
      quote:
        "Town SPA has become my monthly sanctuary. The membership is worth every penny — the environment, the service, everything is top-notch.",
    },
    {
      name: "Michael Thompson",
      rating: 4,
      quote:
        "Beautiful space with an amazing atmosphere. The full body treatment was a wonderful gift to myself. Will definitely be returning.",
    },
  ];

  return (
    <section className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <h2 className="text-3xl md:text-4xl font-serif text-center mb-12 text-foreground">What Our Guests Say</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {testimonials.map((testimonial, index) => (
            <Card key={index} className="bg-card border-border">
              <CardContent className="p-6">
                <div className="flex mb-3">
                  {Array.from({ length: testimonial.rating }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-primary text-primary" />
                  ))}
                </div>
                <p className="text-muted-foreground italic mb-4">"{testimonial.quote}"</p>
                <p className="font-semibold text-foreground">{testimonial.name}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
