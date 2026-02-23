import { motion } from "framer-motion";

const steps = [
  "Uploading audio file…",
  "Transcribing lecture…",
  "Structuring notes…",
  "Finalizing…",
];

interface ProcessingIndicatorProps {
  step?: number;
}

const ProcessingIndicator = ({ step = 0 }: ProcessingIndicatorProps) => {
  const currentStep = Math.min(step, steps.length - 1);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-border bg-card p-6 shadow-soft"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="relative h-5 w-5">
            <motion.div
              className="absolute inset-0 rounded-full bg-primary/20"
              animate={{ scale: [1, 1.4, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
            <div className="absolute inset-1 rounded-full bg-primary" />
          </div>
          <p className="font-body text-sm font-medium text-foreground">
            {steps[currentStep]}
          </p>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
          <motion.div
            className="h-full rounded-full bg-primary"
            initial={{ width: "0%" }}
            animate={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          />
        </div>

        <div className="flex justify-between">
          {steps.map((s, i) => (
            <div
              key={i}
              className={`h-1.5 w-1.5 rounded-full transition-colors ${
                i <= currentStep ? "bg-primary" : "bg-border"
              }`}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
};

export default ProcessingIndicator;
