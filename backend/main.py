import os
import shutil
import logging
import traceback
import re
from pathlib import Path
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, ListFlowable, ListItem
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.lib.enums import TA_LEFT, TA_JUSTIFY
from dotenv import load_dotenv
from groq import Groq

# Configure logging
logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger(__name__)

# Load environment variables
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(dotenv_path=BASE_DIR / ".env")

groq_api_key = os.getenv("GROQ_API_KEY")
if not groq_api_key:
    raise RuntimeError("GROQ_API_KEY is missing. Add it to backend/.env")

frontend_origin = os.getenv("FRONTEND_ORIGIN", "https://ai-notemaker-two.vercel.app")

# Groq Client
client = Groq(
    api_key=groq_api_key,
)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_origin, "http://localhost:5173", "http://localhost:8080"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -----------------------
# Health Check Endpoint
# -----------------------
@app.get("/")
async def root():
    return {"message": "API is running", "endpoints": ["/process-audio/", "/generate-pdf/"]}

# -----------------------
# Endpoint 1: Audio → Structured Notes
# -----------------------
@app.post("/process-audio/")
async def process_audio(file: UploadFile = File(...)):
    try:
        logger.info(f"Received /process-audio/ upload: {file.filename} ({file.content_type})")
        temp_audio = f"temp_{file.filename}"

        # Save uploaded file
        with open(temp_audio, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # 1) Transcribe using Groq-hosted Whisper to avoid local Torch dependency issues.
        with open(temp_audio, "rb") as audio_file:
            transcription = client.audio.transcriptions.create(
                file=(audio_file.name, audio_file.read()),
                model="whisper-large-v3",
                response_format="json",
            )

        transcript = transcription.text

        os.remove(temp_audio)

        # 2️⃣ Send transcript to Groq LLM
        prompt = f"""
        Clean and structure the following lecture notes into:

        - Clear Headings
        - Bullet Points
        - Definitions
        - Key Concepts
        - Examples (if any)
        - Keep it concise but well organized

        Text:
        {transcript}
        """

        chat_completion = client.chat.completions.create(
            messages=[
                {"role": "system", "content": "You are a helpful academic assistant."},
                {"role": "user", "content": prompt}
            ],
            model="llama-3.3-70b-versatile",
            temperature=0.7,
        )

        structured_notes = chat_completion.choices[0].message.content

        return {"notes": structured_notes}

    except Exception as e:
        error_trace = traceback.format_exc()
        logger.error(f"Error in process_audio: {error_trace}")
        return JSONResponse(status_code=500, content={"error": str(e), "trace": error_trace})


# -----------------------
# Markdown to PDF Converter
# -----------------------
def markdown_to_pdf_elements(text, styles):
    """Convert markdown text to ReportLab elements"""
    elements = []
    lines = text.split('\n')
    i = 0
    in_code_block = False
    code_lines = []
    
    # Create custom styles for better formatting
    if 'CodeBlock' not in styles:
        styles.add(ParagraphStyle(
            name='CodeBlock',
            parent=styles['Code'],
            fontSize=9,
            leftIndent=20,
            rightIndent=20,
            textColor='#2d2d2d',
            backColor='#f5f5f5',
            borderPadding=5,
            spaceAfter=10
        ))
    
    if 'BulletList' not in styles:
        styles.add(ParagraphStyle(
            name='BulletList',
            parent=styles['Normal'],
            leftIndent=30,
            bulletIndent=10,
            spaceAfter=5
        ))
    
    while i < len(lines):
        line = lines[i]
        stripped = line.strip()
        
        # Handle code blocks
        if stripped.startswith('```'):
            if in_code_block:
                # End code block
                if code_lines:
                    code_text = '<br/>'.join(code_lines)
                    elements.append(Paragraph(f'<font face="Courier">{code_text}</font>', styles['CodeBlock']))
                    elements.append(Spacer(1, 0.1*inch))
                code_lines = []
                in_code_block = False
            else:
                # Start code block
                in_code_block = True
            i += 1
            continue
        
        if in_code_block:
            code_lines.append(line.replace('<', '&lt;').replace('>', '&gt;'))
            i += 1
            continue
        
        # Skip empty lines
        if not stripped:
            elements.append(Spacer(1, 0.1*inch))
            i += 1
            continue
        
        # Handle headers
        if stripped.startswith('#'):
            level = 0
            while level < len(stripped) and stripped[level] == '#':
                level += 1
            header_text = stripped[level:].strip()
            
            # Apply formatting to header text
            header_text = apply_inline_formatting(header_text)
            
            if level == 1:
                elements.append(Paragraph(header_text, styles['Heading1']))
            elif level == 2:
                elements.append(Paragraph(header_text, styles['Heading2']))
            elif level == 3:
                elements.append(Paragraph(header_text, styles['Heading3']))
            else:
                elements.append(Paragraph(header_text, styles['Heading4']))
            elements.append(Spacer(1, 0.1*inch))
        
        # Handle bullet points
        elif stripped.startswith(('- ', '* ', '+ ')):
            bullet_text = stripped[2:].strip()
            bullet_text = apply_inline_formatting(bullet_text)
            elements.append(Paragraph(f'• {bullet_text}', styles['BulletList']))
        
        # Handle numbered lists
        elif re.match(r'^\d+\.\s', stripped):
            list_text = re.sub(r'^\d+\.\s', '', stripped)
            list_text = apply_inline_formatting(list_text)
            elements.append(Paragraph(f'{stripped.split(".")[0]}. {list_text}', styles['BulletList']))
        
        # Handle inline code (backticks)
        elif '`' in stripped:
            formatted_line = apply_inline_formatting(stripped)
            elements.append(Paragraph(formatted_line, styles['Normal']))
        
        # Regular paragraph
        else:
            formatted_line = apply_inline_formatting(stripped)
            elements.append(Paragraph(formatted_line, styles['BodyText']))
        
        i += 1
    
    return elements


def apply_inline_formatting(text):
    """Apply bold, italic, and inline code formatting"""
    # Escape special characters
    text = text.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    
    # Handle inline code first (`)
    text = re.sub(r'`([^`]+)`', r'<font face="Courier" color="#d63384">\1</font>', text)
    
    # Handle bold (**text** or __text__)
    text = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', text)
    text = re.sub(r'__(.+?)__', r'<b>\1</b>', text)
    
    # Handle italic (*text* or _text_)
    text = re.sub(r'\*(.+?)\*', r'<i>\1</i>', text)
    text = re.sub(r'_(.+?)_', r'<i>\1</i>', text)
    
    return text


# -----------------------
# Endpoint 2: Generate PDF
# -----------------------
@app.post("/generate-pdf/")
async def generate_pdf(text: str = Form(...)):
    try:
        output_path = "notes.pdf"

        doc = SimpleDocTemplate(output_path)
        styles = getSampleStyleSheet()
        
        # Convert markdown to PDF elements
        elements = markdown_to_pdf_elements(text, styles)
        
        # Build the PDF
        doc.build(elements)

        return FileResponse(output_path, filename="notes.pdf")

    except Exception as e:
        error_trace = traceback.format_exc()
        logger.error(f"Error in generate_pdf: {error_trace}")
        return JSONResponse(status_code=500, content={"error": str(e), "trace": error_trace})