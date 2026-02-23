import { useState } from "react";
import { motion } from "framer-motion";
import { Copy, Check, FileDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface NotesDisplayProps {
  notes: string;
  onGeneratePdf: () => void;
  isPdfLoading: boolean;
}

const NotesDisplay = ({ notes, onGeneratePdf, isPdfLoading }: NotesDisplayProps) => {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(notes);
      setCopied(true);
      toast({ title: "Copied to clipboard" });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Failed to copy", variant: "destructive" });
    }
  };

  // Simple markdown-ish rendering
  const renderNotes = (text: string) => {
    return text.split("\n").map((line, i) => {
      const trimmed = line.trim();
      if (!trimmed) return <br key={i} />;
      if (trimmed.startsWith("# "))
        return (
          <h1 key={i} className="mt-6 mb-2 text-2xl font-display text-foreground">
            {trimmed.slice(2)}
          </h1>
        );
      if (trimmed.startsWith("## "))
        return (
          <h2 key={i} className="mt-5 mb-2 text-xl font-display text-foreground">
            {trimmed.slice(3)}
          </h2>
        );
      if (trimmed.startsWith("### "))
        return (
          <h3 key={i} className="mt-4 mb-1 text-lg font-display text-foreground">
            {trimmed.slice(4)}
          </h3>
        );
      if (trimmed.startsWith("- ") || trimmed.startsWith("* "))
        return (
          <li key={i} className="ml-5 list-disc text-sm leading-relaxed text-foreground/90">
            {renderInline(trimmed.slice(2))}
          </li>
        );
      return (
        <p key={i} className="text-sm leading-relaxed text-foreground/90">
          {renderInline(trimmed)}
        </p>
      );
    });
  };

  const renderInline = (text: string) => {
    // Bold
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="font-semibold text-foreground">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="space-y-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl text-foreground">Your Notes</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleCopy}>
            {copied ? (
              <Check className="mr-1.5 h-3.5 w-3.5 text-success" />
            ) : (
              <Copy className="mr-1.5 h-3.5 w-3.5" />
            )}
            {copied ? "Copied" : "Copy"}
          </Button>
          <Button size="sm" onClick={onGeneratePdf} disabled={isPdfLoading}>
            {isPdfLoading ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileDown className="mr-1.5 h-3.5 w-3.5" />
            )}
            {isPdfLoading ? "Generating…" : "Download PDF"}
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6 shadow-soft">
        <div className="prose-sm max-w-none">{renderNotes(notes)}</div>
      </div>
    </motion.div>
  );
};

export default NotesDisplay;
