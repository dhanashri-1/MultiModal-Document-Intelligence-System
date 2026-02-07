class FusionAgent:
    def fuse(self, vision_data: dict, text_data: dict) -> dict:
        region_conf = sum(r.get("confidence", 0.9) for r in vision_data["text_regions"])
        table_conf = sum(t.get("confidence", 0.9) for t in vision_data["tables"])

        total_items = max(len(vision_data["text_regions"]) + len(vision_data["tables"]), 1)

        confidence_score = round((region_conf + table_conf) / total_items, 2)

        return {
            "text": text_data["text"],
            "tables": vision_data["tables"],
            "regions": vision_data["text_regions"],
            "confidence": confidence_score,
            "ocr_confidence": text_data.get("confidence", 0.0),
            "vision_confidence": confidence_score
        }

