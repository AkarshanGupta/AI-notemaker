import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, Pause, Play, Square, Trash2, Loader2, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AudioUploaderProps {
  onSubmit: (file: File) => Promise<void> | void;
  isProcessing: boolean;
}

const AudioUploader = ({ onSubmit, isProcessing }: AudioUploaderProps) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [duration, setDuration] = useState(0);
  const [level, setLevel] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationIdRef = useRef<number | null>(null);
  const segmentStartTimeRef = useRef<number>(0);
  const elapsedBeforePauseRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
    };
  }, []);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Set up audio visualization
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      source.connect(analyser);
      analyserRef.current = analyser;

      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        audioChunksRef.current.push(e.data);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setIsPaused(false);
      setDuration(0);
      elapsedBeforePauseRef.current = 0;
      segmentStartTimeRef.current = Date.now();

      // Update duration and levels
      const updateMetrics = () => {
        const elapsedInCurrentSegment = Math.floor((Date.now() - segmentStartTimeRef.current) / 1000);
        setDuration(elapsedBeforePauseRef.current + elapsedInCurrentSegment);

        if (analyserRef.current) {
          const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
          analyserRef.current.getByteFrequencyData(dataArray);
          const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
          setLevel((average / 255) * 100);
        }

        animationIdRef.current = requestAnimationFrame(updateMetrics);
      };

      updateMetrics();
    } catch (error) {
      console.error("Microphone access denied:", error);
      alert("Please grant microphone access to use this feature.");
    }
  }, []);

  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      elapsedBeforePauseRef.current += Math.floor((Date.now() - segmentStartTimeRef.current) / 1000);
      mediaRecorderRef.current.pause();
      setIsPaused(true);

      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
        animationIdRef.current = null;
      }
    }
  }, []);

  const resumeRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "paused") {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      segmentStartTimeRef.current = Date.now();

      const updateMetrics = () => {
        const elapsedInCurrentSegment = Math.floor((Date.now() - segmentStartTimeRef.current) / 1000);
        setDuration(elapsedBeforePauseRef.current + elapsedInCurrentSegment);

        if (analyserRef.current) {
          const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
          analyserRef.current.getByteFrequencyData(dataArray);
          const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
          setLevel((average / 255) * 100);
        }

        animationIdRef.current = requestAnimationFrame(updateMetrics);
      };

      updateMetrics();
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      if (mediaRecorderRef.current.state === "recording") {
        elapsedBeforePauseRef.current += Math.floor((Date.now() - segmentStartTimeRef.current) / 1000);
      }
      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/wav" });
        const file = new File([audioBlob], `recording-${Date.now()}.wav`, {
          type: "audio/wav",
        });
        console.info("Recording stopped, submitting file", {
          name: file.name,
          type: file.type,
          size: file.size,
        });

        void Promise.resolve(onSubmit(file)).catch((error) => {
          console.error("Audio upload failed", error);
        });

        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
        }
      };

      mediaRecorderRef.current.stop();

      setIsRecording(false);
      setIsPaused(false);
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
        animationIdRef.current = null;
      }
    }
  }, [isRecording, onSubmit]);

  const cancelRecording = useCallback(() => {
    if (mediaRecorderRef.current) {
      if (mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
      setIsPaused(false);
    }

    if (animationIdRef.current) {
      cancelAnimationFrame(animationIdRef.current);
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }

    setDuration(0);
    setLevel(0);
    audioChunksRef.current = [];
    elapsedBeforePauseRef.current = 0;
    segmentStartTimeRef.current = 0;
  }, []);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border-2 border-border bg-card p-8 text-center">
        <AnimatePresence mode="wait">
          {isRecording ? (
            <motion.div
              key="recording"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-center gap-3">
                <motion.div
                  animate={isPaused ? { scale: 1 } : { scale: [1, 1.1, 1] }}
                  transition={isPaused ? { duration: 0 } : { duration: 0.6, repeat: Infinity }}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/20"
                >
                  <div className="h-3 w-3 rounded-full bg-destructive"></div>
                </motion.div>
                <div className="text-left">
                  <p className="font-body text-sm font-semibold text-foreground">
                    {isPaused ? "Recording paused" : "Recording..."}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDuration(duration)}
                  </p>
                </div>
              </div>

              {/* Audio Level Visualizer */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Volume2 className="h-4 w-4 text-muted-foreground" />
                  <div className="flex-1 h-1 rounded-full bg-secondary overflow-hidden">
                    <motion.div
                      animate={{ width: `${level}%` }}
                      transition={{ duration: 0.1 }}
                      className="h-full bg-primary"
                    />
                  </div>
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                {isPaused ? "Resume when you want to continue" : "Speak clearly into your microphone"}
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="idle"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-3"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-secondary">
                <Mic className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <p className="font-body text-sm font-medium text-foreground">
                  Ready to record your Note
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Click below to start speaking
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex gap-3">
        {!isRecording ? (
          <Button
            onClick={startRecording}
            disabled={isProcessing}
            className="flex-1 h-12 text-sm font-semibold tracking-wide"
            size="lg"
          >
            <Mic className="mr-2 h-4 w-4" />
            Start Recording
          </Button>
        ) : (
          <>
            <Button
              onClick={isPaused ? resumeRecording : pauseRecording}
              variant="outline"
              className="h-12"
              size="lg"
            >
              {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </Button>
            <Button
              onClick={stopRecording}
              className="flex-1 h-12 text-sm font-semibold tracking-wide bg-primary"
              size="lg"
            >
              <Square className="mr-2 h-4 w-4" />
              Stop & Process
            </Button>
            <Button
              onClick={cancelRecording}
              variant="outline"
              className="h-12"
              size="lg"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>

      {isProcessing && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-4"
        >
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Processing your lecture...
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default AudioUploader;
