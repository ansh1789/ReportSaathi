import os
from dotenv import load_dotenv

load_dotenv()

HOST = os.getenv("HOST", "127.0.0.1")
PORT = int(os.getenv("PORT", "8000"))
INTERNAL_API_KEY = os.getenv("INTERNAL_API_KEY", "")
TESSERACT_CMD = os.getenv("TESSERACT_CMD", "").strip()
