"""Generate dashboard-data.js from the repository's cleaned video sample."""

import csv
import json
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "data" / "processed" / "videos_clean.csv"


def main():
    with SOURCE.open(encoding="utf-8-sig", newline="") as source:
        rows = sorted(csv.DictReader(source), key=lambda row: (-int(row["view_count"]), row["video_id"]))
    videos = [
        {
            "channel": row["channel_name"],
            "title": row["title"],
            "published": date.fromisoformat(row["published_date"]).isoformat(),
            "views": int(row["view_count"]),
            "likes": int(row["like_count"]),
            "comments": int(row["comment_count"]),
            "minutes": float(row["duration_minutes"]),
        }
        for row in rows
    ]
    payload = json.dumps(videos, ensure_ascii=False, separators=(",", ":"))
    (ROOT / "dashboard-data.js").write_text(f"const youtubeVideos = {payload};\n", encoding="utf-8")


if __name__ == "__main__":
    main()
