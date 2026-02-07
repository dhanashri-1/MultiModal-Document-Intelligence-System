import pytesseract
from PIL import Image
from typing import Dict, List
import pandas as pd

class OCREngine:
    def extract_text(self, image_path: str) -> Dict:
        image = Image.open(image_path)
        text = pytesseract.image_to_string(image)
        data = pytesseract.image_to_data(image, output_type=pytesseract.Output.DATAFRAME)

        # Filter out empty text
        data = data[data['text'].notna() & (data['text'] != '')]

        words = []
        if not data.empty:
            words = data[['left', 'top', 'width', 'height', 'text', 'conf']].to_dict('records')

        return {
            "text": text,
            "words": words,
            "confidence": self._estimate_confidence(text)
        }

    def extract_layout_regions(self, image_path: str) -> List[Dict]:
        """
        Extract layout regions by grouping text bounding boxes by vertical position.
        Labels regions as header, body, footer based on position.
        """
        image = Image.open(image_path)
        height = image.height

        data = pytesseract.image_to_data(image, output_type=pytesseract.Output.DATAFRAME)
        data = data[data['text'].notna() & (data['text'] != '')]

        if data.empty:
            return []

        # Group by vertical position (top coordinate)
        data['y_group'] = (data['top'] // 50) * 50  # Group every 50 pixels vertically

        regions = []
        for y_group, group in data.groupby('y_group'):
            if group.empty:
                continue

            min_x = group['left'].min()
            max_x = (group['left'] + group['width']).max()
            min_y = group['top'].min()
            max_y = (group['top'] + group['height']).max()

            # Determine region type based on vertical position
            if min_y < height * 0.2:
                region_type = "header"
            elif max_y > height * 0.8:
                region_type = "footer"
            else:
                region_type = "body"

            text_content = ' '.join(group['text'].tolist())

            regions.append({
                "bbox": [int(min_x), int(min_y), int(max_x), int(max_y)],
                "type": region_type,
                "text": text_content
            })

        return regions

    def _estimate_confidence(self, text: str) -> float:
        if not text.strip():
            return 0.0
        return min(1.0, len(text) / 1000)
