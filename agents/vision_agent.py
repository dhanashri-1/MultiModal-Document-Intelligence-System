from cv.layout_detection import LayoutDetector
from cv.table_detection import TableDetector

class VisionAgent:
    def __init__(self):
        self.layout = LayoutDetector()
        self.table = TableDetector()

    def analyze(self, image_path: str) -> dict:
        text_regions = self.layout.detect_text_regions(image_path)
        tables = self.table.detect_tables(image_path)

        return {
            "text_regions": [
                {
                    "bbox": region.get("bbox"),
                    "confidence": region.get("confidence", 0.9),
                    "type": "text"
                }
                for region in text_regions
            ],
            "tables": [
                {
                    "bbox": table.get("bbox"),
                    "confidence": table.get("confidence", 0.9),
                    "rows": table.get("rows", None),
                    "cols": table.get("cols", None),
                    "type": "table"
                }
                for table in tables
            ],
            "source": image_path
        }

