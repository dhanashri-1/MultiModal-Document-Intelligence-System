import cv2
from typing import List, Dict

class TableDetector:
    def detect_tables(self, image_path: str) -> List[Dict]:
        image = cv2.imread(image_path)
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

        edges = cv2.Canny(gray, 50, 150)
        contours, _ = cv2.findContours(
            edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
        )

        tables = []
        for cnt in contours:
            x, y, w, h = cv2.boundingRect(cnt)
            if w > 100 and h > 100:
                tables.append({
                    "bbox": [x, y, x+w, y+h]
                })

        return tables
