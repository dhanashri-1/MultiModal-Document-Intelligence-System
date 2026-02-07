import cv2
from typing import List, Dict
from ocr.ocr_engine import OCREngine

class LayoutDetector:
    def __init__(self):
        self.ocr = OCREngine()

    def detect_text_regions(self, image_path: str) -> List[Dict]:
        """
        Detect text regions using OCR bounding boxes for more accurate layout understanding.
        """
        # Use OCR to get layout regions
        layout_regions = self.ocr.extract_layout_regions(image_path)

        # Convert to the expected format
        regions = []
        for region in layout_regions:
            regions.append({
                "bbox": region["bbox"],
                "type": region["type"],
                "text": region["text"]
            })

        return regions

    def detect_tables(self, image_path: str) -> List[Dict]:
        """
        Detect table regions using OpenCV contours (can be enhanced later with OCR).
        """
        image = cv2.imread(image_path)
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

        _, thresh = cv2.threshold(gray, 200, 255, cv2.THRESH_BINARY_INV)
        contours, _ = cv2.findContours(
            thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
        )

        tables = []
        for cnt in contours:
            x, y, w, h = cv2.boundingRect(cnt)
            if w > 100 and h > 100:
                tables.append({
                    "bbox": [x, y, x+w, y+h],
                    "type": "table"
                })

        return tables
