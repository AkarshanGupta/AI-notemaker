const API_BASE = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? "http://localhost:8000" : "https://ai-notemaker.onrender.com")
).replace(/\/$/, "");

export async function processAudio(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  console.info("Uploading audio", {
    name: file.name,
    type: file.type,
    size: file.size,
    apiBase: API_BASE,
  });

  const response = await fetch(`${API_BASE}/process-audio/`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const error = await response.text().catch(() => "Unknown error");
    throw new Error(`Processing failed: ${error}`);
  }

  const data = await response.json();
  return data.notes || data.text || JSON.stringify(data, null, 2);
}

export async function generatePdf(text: string): Promise<Blob> {
  const formData = new FormData();
  formData.append("text", text);

  const response = await fetch(`${API_BASE}/generate-pdf/`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error("PDF generation failed");
  }

  return response.blob();
}

export async function healthCheck(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}/`);
    return response.ok;
  } catch {
    return false;
  }
}

const ALLOWED_TYPES = [
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/x-m4a",
  "audio/ogg",
];

const ALLOWED_EXTENSIONS = [".mp3", ".wav", ".m4a", ".ogg"];

export function validateAudioFile(file: File): string | null {
  const ext = file.name.toLowerCase().slice(file.name.lastIndexOf("."));
  if (!ALLOWED_EXTENSIONS.includes(ext) && !ALLOWED_TYPES.includes(file.type)) {
    return `Invalid file type. Accepted formats: ${ALLOWED_EXTENSIONS.join(", ")}`;
  }
  if (file.size > 100 * 1024 * 1024) {
    return "File size must be under 100MB";
  }
  return null;
}
