class ValidationAgent:
    def validate(self, fused_data: dict) -> dict:
        """
        Validates fused multi-modal data and assigns a final confidence score.
        """

        ocr_conf = fused_data.get("ocr_confidence", 0.0)
        vision_conf = fused_data.get("vision_confidence", 0.0)

        # Weighted confidence (OCR slightly more important for text-heavy docs)
        final_confidence = round((0.6 * ocr_conf) + (0.4 * vision_conf), 2)

        issues = []

        if ocr_conf < 0.6:
            issues.append("Low OCR confidence")

        if vision_conf < 0.6:
            issues.append("Low vision detection confidence")

        if not fused_data.get("tables") and "table" in fused_data.get("text", "").lower():
            issues.append("Text mentions tables but none detected visually")

        status = (
            "high" if final_confidence >= 0.8
            else "medium" if final_confidence >= 0.6
            else "low"
        )

        return {
            "confidence_score": final_confidence,
            "status": status,
            "issues": issues,
            "validated": len(issues) == 0
        }

