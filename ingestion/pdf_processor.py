import os
import uuid
import re
from pdf2image import convert_from_path
from agents.vision_agent import VisionAgent
from agents.text_agent import TextAgent
from agents.fusion_agent import FusionAgent
from agents.validation_agent import ValidationAgent

# Path to save uploaded PDFs and generated images
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Path to Poppler bin (Windows)
POPPLER_PATH = r"C:\poppler\poppler-25.12.0\Library\bin"  # <-- Update this
#
class PDFProcessor:
    def __init__(self):
        self.vision = VisionAgent()
        self.text = TextAgent()
        self.fusion = FusionAgent()
        self.validation = ValidationAgent()

    async def process_pdf(self, file):
        try:
            # 1️⃣ Sanitize filename
            safe_name = re.sub(r'[^a-zA-Z0-9_.-]', '_', file.filename)
            pdf_path = os.path.join(UPLOAD_DIR, f"{uuid.uuid4()}_{safe_name}")

            # 2️⃣ Save uploaded PDF
            with open(pdf_path, "wb") as f:
                f.write(await file.read())
            print("✅ PDF saved at:", pdf_path)

            # 3️⃣ Convert PDF to images
            try:
                images = convert_from_path(pdf_path, poppler_path=POPPLER_PATH)
            except Exception as e:
                print("❌ PDF → Image conversion failed:", e)
                raise

            print(f"✅ Converted PDF to {len(images)} image(s)")

            results = []
            for i, img in enumerate(images):
                img_path = f"{pdf_path}_page_{i}.png"
                img.save(img_path)
                print("✅ Saved image:", img_path)

                vision_data = self.vision.analyze(img_path)
                text_data = self.text.analyze(img_path)  # returns dict with 'text'

                fused = self.fusion.fuse(vision_data, text_data)
                validated = self.validation.validate(fused)

                results.append({
                    "page": i + 1,
                    "text": text_data.get("text", ""),       # <-- important for main.py
                    "source": img_path,
                    "confidence": text_data.get("confidence", 0.7),
                    "fused": fused,
                    "validation": validated
                })

            return {
                "pages": results,
                "total_pages": len(results)
            }

        except Exception as e:
            print("❌ PDF PROCESSING ERROR:", e)
            raise
