import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, Wifi, WifiOff } from "lucide-react";
import AudioUploader from "@/components/AudioUploader";
import NotesDisplay from "@/components/NotesDisplay";
import ProcessingIndicator from "@/components/ProcessingIndicator";
import { processAudio, generatePdf, healthCheck, validateAudioFile } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const Index = () => {
  const [notes, setNotes] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPdfLoading, setIsPdfLoading] = useState(false);
  const [processingStep, setProcessingStep] = useState(0);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    healthCheck().then(setApiOnline);
  }, []);

  const handleSubmit = useCallback(
    async (file: File) => {
      const error = validateAudioFile(file);
      if (error) {
        toast({ title: "Invalid file", description: error, variant: "destructive" });
        return;
      }

      setIsProcessing(true);
      setNotes(null);
      setProcessingStep(0);

      // Simulate step progression
      const interval = setInterval(() => {
        setProcessingStep((s) => Math.min(s + 1, 3));
      }, 3000);

      try {
        const result = await processAudio(file);
        setNotes(result);
        toast({ title: "Notes generated successfully!" });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "An unexpected error occurred";
        toast({ title: "Processing failed", description: message, variant: "destructive" });
      } finally {
        clearInterval(interval);
        setIsProcessing(false);
        setProcessingStep(0);
      }
    },
    [toast]
  );

  const handleGeneratePdf = useCallback(async () => {
    if (!notes) return;
    setIsPdfLoading(true);
    try {
      const blob = await generatePdf(notes);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "lecture-notes.pdf";
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: "PDF downloaded!" });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to generate PDF";
      toast({ title: "PDF generation failed", description: message, variant: "destructive" });
    } finally {
      setIsPdfLoading(false);
    }
  }, [notes, toast]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/60 backdrop-blur-sm sticky top-0 z-10">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
              <BookOpen className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-lg text-foreground">LectureNotes</span>
          </div>
          {apiOnline !== null && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {apiOnline ? (
                <>
                  <Wifi className="h-3.5 w-3.5 text-success" />
                  <span>Backend reachable</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-destructive" />
                  <span>Backend unreachable</span>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Main */}
      <main className="mx-auto max-w-3xl px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-10 text-center"
        >
          <h1 className="font-display text-4xl text-foreground sm:text-5xl">
            Speak your Notes,
            <br />
            <span className="text-primary">get structured notes</span>
          </h1>
          <p className="mx-auto mt-4 max-w-md text-muted-foreground">
            Record your Notes in real-time through your microphone and instantly
            get beautifully organized notes with key concepts, definitions, and examples.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
        >
          <AudioUploader onSubmit={handleSubmit} isProcessing={isProcessing} />
        </motion.div>

        <div className="mt-8 space-y-8">
          <AnimatePresence mode="wait">
            {isProcessing && (
              <motion.div
                key="processing"
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3 }}
              >
                <ProcessingIndicator step={processingStep} />
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {notes && !isProcessing && (
              <NotesDisplay
                notes={notes}
                onGeneratePdf={handleGeneratePdf}
                isPdfLoading={isPdfLoading}
              />
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        Notes Processor — Record, transcribe, learn.
      </footer>
    </div>
  );
};

export default Index;
