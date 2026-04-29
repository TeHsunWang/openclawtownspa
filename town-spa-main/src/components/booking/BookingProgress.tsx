import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface BookingProgressProps {
  currentStep: number;
  steps: string[];
}

const BookingProgress = ({ currentStep, steps }: BookingProgressProps) => {
  return (
    <div className="pt-4 pb-8 mb-6">
      <div className="flex items-center justify-between max-w-2xl mx-auto relative">
        {/* Background connector line */}
        <div className="absolute top-5 left-[10%] right-[10%] h-0.5 bg-muted" />
        {/* Active connector line */}
        <div
          className="absolute top-5 left-[10%] h-0.5 bg-primary transition-all duration-500"
          style={{
            width: `${(Math.min(currentStep, steps.length - 1) / (steps.length - 1)) * 80}%`,
          }}
        />

        {steps.map((step, index) => (
          <div key={step} className="flex flex-col items-center relative z-10 flex-1">
            {/* Circle */}
            <div
              className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-all duration-300",
                index < currentStep
                  ? "bg-primary text-primary-foreground"
                  : index === currentStep
                  ? "bg-primary text-primary-foreground ring-4 ring-primary/20"
                  : "bg-muted text-muted-foreground border border-border"
              )}
            >
              {index < currentStep ? <Check className="h-4 w-4" /> : index + 1}
            </div>
            {/* Label */}
            <span
              className={cn(
                "text-[10px] md:text-xs mt-3 text-center leading-tight whitespace-nowrap",
                index <= currentStep ? "text-foreground font-medium" : "text-muted-foreground"
              )}
            >
              {step}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default BookingProgress;
