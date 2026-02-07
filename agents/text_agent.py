from ocr.ocr_engine import OCREngine
import pytesseract

# Explicit Tesseract path (Windows)
pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

class TextAgent:
    def __init__(self):
        self.ocr = OCREngine()

    def analyze(self, image_path: str) -> dict:
        """
        Performs OCR on the image and returns structured text data
        suitable for fusion, validation, and RAG.
        """
        ocr_result = self.ocr.extract_text(image_path)
        layout_regions = self.ocr.extract_layout_regions(image_path)

        return {
            "text": ocr_result.get("text", ""),
            "words": ocr_result.get("words", []),
            "layout_regions": layout_regions,
            "confidence": ocr_result.get("confidence", 0.9),
            "source": image_path
        }
