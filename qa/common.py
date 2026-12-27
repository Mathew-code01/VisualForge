import json
from pathlib import Path
_DEFAULT = {"homeHero": {"videoId": "fx-03", "enabled": True}, "homeShowcase": {"videoIds": ["fx-01","fx-04","fx-06","fx-08"], "enabled": True},
 "homeSecondary": {"videoId": "", "enabled": True}, "servicesHero": {"videoId": "fx-05", "enabled": True},
 "aboutFeature": {"videoId": "fx-02", "enabled": True}, "contactFeature": {"videoId": "fx-07", "enabled": True}}
def placements():
    p = Path(__file__).parent / "public" / "qa-media" / "placements.json"
    return json.loads(p.read_text()) if p.exists() else _DEFAULT
