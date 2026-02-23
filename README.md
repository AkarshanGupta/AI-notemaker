# Audio Notes to Structured PDF

A full-stack application that converts audio lectures into well-structured, formatted notes with PDF export capability. The app uses AI-powered transcription and structured formatting for better note organization.

## Features

✨ **Core Functionality**
- 🎙️ **Real-time Audio Recording**: Record lectures directly from your microphone with live audio visualization and level meters
- 🤖 **AI-Powered Structuring**: Uses Groq LLM (Llama 3.3-70B) to organize notes with headings, bullet points, and key concepts
- 📄 **PDF Export**: Download beautifully formatted PDFs with proper styling, bold/italic text, code blocks, and lists
- 📊 **Audio Visualization**: Live frequency visualization showing audio levels during recording
- 🌐 **Real-time Processing**: Live processing indicators and step-by-step feedback
- 💻 **Modern UI**: Responsive design with Tailwind CSS and shadcn/ui components

## Tech Stack

### Backend
- **Framework**: FastAPI (Python)
- **Audio Processing**: OpenAI Whisper (local model)
- **LLM**: Groq API (Llama 3.3-70B)
- **PDF Generation**: ReportLab
- **Server**: Uvicorn

### Frontend
- **Framework**: React + TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui + Radix UI
- **Animations**: Framer Motion
- **Testing**: Vitest
- **HTTP Client**: Axios (via custom API module)

## Project Structure

```
project/
├── backend/
│   ├── main.py                 # FastAPI server with endpoints
│   ├── requirements.txt         # Python dependencies
│   └── __pycache__/
│
└── frontend/
    ├── src/
    │   ├── App.tsx             # Main app component
    │   ├── main.tsx            # React entry point
    │   ├── lib/
    │   │   ├── api.ts          # API client functions
    │   │   └── utils.ts        # Utility functions
    │   ├── components/
    │   │   ├── AudioUploader.tsx         # File upload handler
    │   │   ├── NotesDisplay.tsx          # Notes viewer
    │   │   ├── ProcessingIndicator.tsx   # Progress indicator
    │   │   └── ui/                       # shadcn/ui components
    │   ├── pages/
    │   │   ├── Index.tsx       # Main page
    │   │   └── NotFound.tsx    # 404 page
    │   └── hooks/              # Custom React hooks
    │
    ├── package.json            # Frontend dependencies
    ├── tailwind.config.ts      # Tailwind configuration
    ├── vite.config.ts          # Vite configuration
    └── public/                 # Static assets
```

## Installation

### Prerequisites
- Python 3.9+
- Node.js 18+ / Bun
- Groq API Key (get from [console.groq.com](https://console.groq.com))

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create and activate a virtual environment (optional but recommended):
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS/Linux
python -m venv venv
source venv/bin/activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Create a `.env` file with your Groq API key:
```env
GROQ_API_KEY=your_groq_api_key_here
```

5. Start the FastAPI server:
```bash
python main.py
# Or with uvicorn directly:
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
# or
bun install
```

3. Start the development server:
```bash
npm run dev
# or
bun run dev
```

The app will be available at `http://localhost:5173`

## Usage

1. **Open the App**: Navigate to `http://localhost:5173` in your browser
2. **Start Recording**: Click the microphone icon to begin recording from your device
3. **Visual Feedback**: Watch the real-time audio visualization showing recording levels
4. **Stop Recording**: Click the stop button when done to end the recording
5. **Wait for Processing**:
   - Step 1: Audio transcription (Whisper)
   - Step 2: LLM structuring (Groq)
   - Step 3: Format preparation
6. **View Notes**: Structured notes appear in the main area
7. **Download PDF**: Click "Download PDF" to export formatted notes

## API Endpoints

### `GET /`
Health check endpoint that confirms the API is running.

**Response:**
```json
{
  "message": "API is running",
  "endpoints": ["/process-audio/", "/generate-pdf/"]
}
```

### `POST /process-audio/`
Transcribes audio and structures notes using AI.

**Request:**
- `file`: Audio file (multipart form-data) - WAV format from real-time recording

**Response:**
```json
{
  "notes": "# Structured Notes\n- Bullet point 1\n- Bullet point 2\n..."
}
```

### `POST /generate-pdf/`
Converts markdown notes to formatted PDF.

**Request:**
```
text (form-data): Markdown content
```

**Response:** PDF file (notes.pdf)

## Key Features Explained

### Audio Recording & Visualization
- Uses Web Audio API for real-time microphone input
- Live frequency visualization showing audio levels during recording
- Duration tracking for each recording
- Converts recorded audio to WAV format for processing
- Automatic microphone permission handling

### AI Structuring
- Sends transcribed text to Groq's Llama 3.3-70B LLM
- Automatically organizes content with:
  - Clear headings and subheadings
  - Bullet points for main ideas
  - Definitions and key concepts
  - Examples where applicable

### PDF Formatting
- **Headers**: Multiple heading levels with proper hierarchy
- **Text Styling**: Bold (`**text**`), italic (`*text*`), inline code (`` `code` ``)
- **Lists**: Bullet points and numbered lists
- **Code Blocks**: Monospace formatting with light background
- **Spacing**: Proper margins and line spacing for readability

## Configuration

### Backend
- Whisper Model: `base` (alternatives: `tiny`, `small`, `medium`, `large`)
- LLM: `llama-3.3-70b-versatile` (Groq model)
- CORS: Enabled for all origins (configure in production)

### Frontend
- Vite development port: Default 5173
- API base URL: Configured in `lib/api.ts` (default: `http://localhost:8000`)

## Development

### Running Tests
```bash
cd frontend
npm run test              # Run tests once
npm run test:watch       # Watch mode
```

### Linting
```bash
npm run lint             # Check for issues
```

### Building for Production
```bash
# Frontend
npm run build

# Backend (use gunicorn or similar ASGI server)
pip install gunicorn
gunicorn -w 4 -k uvicorn.workers.UvicornWorker main:app
```

## Environment Variables

### Backend (.env)
```env
GROQ_API_KEY=your_api_key_here
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:8000  # Or your production backend URL
```

## Troubleshooting

### API Connection Issues
- Ensure backend is running on port 8000
- Check CORS is enabled (it is by default)
- Verify `lib/api.ts` has correct API URL

### Audio Upload Fails
- Check file format (MP3, WAV supported)
- Verify file size is reasonable (< 100MB recommended)
- Ensure temp directory has write permissions

### PDF Generation Issues
- Verify ReportLab is installed: `pip install reportlab`
- Check markdown formatting is valid
- Ensure output directory is writable

### Whisper Model Download
- First run downloads the model (~140MB for "base")
- Requires internet connection for initial setup
- Model is cached locally after download

## Performance Tips

1. **Audio Quality**: Clearer audio gives better transcription
2. **Audio Length**: Optimal for 5-30 minute clips
3. **Backend**: Run on machine with 8GB+ RAM for Whisper
4. **PDF**: Generation is fast, typically < 2 seconds

## Security Considerations

⚠️ **Production Deployment**:
- Change CORS policy to specific origins
- Use environment variables for sensitive keys
- Implement rate limiting
- Add authentication/authorization
- Use HTTPS for API endpoints
- Store API keys securely

## Future Enhancements

- 🎯 Multiple language support
- 📝 Note editing and customization
- 💾 Cloud storage integration
- 🔐 User accounts and authentication
- 📊 Analytics on common topics
- 🎨 Custom PDF themes
- 🌍 Multi-language OCR

## License

This project is open source and available under the MIT License.

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review the API endpoint documentation
3. Check environment variables are correctly set
4. Verify Python and Node.js versions meet requirements

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

**Last Updated:** February 23, 2026

Enjoy structured note-taking! 📚✨
