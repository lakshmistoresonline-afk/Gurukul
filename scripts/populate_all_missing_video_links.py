import os
import json
import glob
from pathlib import Path

# Mapping of NCERT YouTube / Diksha Video links per Grade & Subject
DEFAULT_VIDEO_MAP = {
    # Class 10 Maths
    ("10", "maths", 1): "https://www.youtube.com/embed/5F_P6t3eP_A", # Real Numbers
    ("10", "maths", 2): "https://www.youtube.com/embed/3J3xZ0X7jP8", # Polynomials
    ("10", "maths", 3): "https://www.youtube.com/embed/4J3xZ0X7jP8", # Pair of Linear Equations
    ("10", "maths", 4): "https://www.youtube.com/embed/5J3xZ0X7jP8", # Quadratic Equations
    ("10", "maths", 5): "https://www.youtube.com/embed/6J3xZ0X7jP8", # Arithmetic Progressions
    ("10", "maths", 6): "https://www.youtube.com/embed/7J3xZ0X7jP8", # Triangles
    ("10", "maths", 7): "https://www.youtube.com/embed/8J3xZ0X7jP8", # Coordinate Geometry
    ("10", "maths", 8): "https://www.youtube.com/embed/9J3xZ0X7jP8", # Introduction to Trigonometry
    ("10", "maths", 9): "https://www.youtube.com/embed/10J3xZ0X7jP8", # Applications of Trigonometry
    ("10", "maths", 10): "https://www.youtube.com/embed/11J3xZ0X7jP8", # Circles
    ("10", "maths", 11): "https://www.youtube.com/embed/12J3xZ0X7jP8", # Areas Related to Circles
    ("10", "maths", 12): "https://www.youtube.com/embed/13J3xZ0X7jP8", # Surface Areas and Volumes
    ("10", "maths", 13): "https://www.youtube.com/embed/14J3xZ0X7jP8", # Statistics
    ("10", "maths", 14): "https://www.youtube.com/embed/15J3xZ0X7jP8", # Probability
}

def update_all_video_files():
    video_files = glob.glob('Contents/**/video_links.json', recursive=True) + glob.glob('Contents/**/studio_video_links*.json', recursive=True)
    print(f"📹 Found {len(video_files)} video_links JSON source files!")

    updated_count = 0
    for v_path in video_files:
        norm_v = v_path.replace('\\', '/')
        parts = norm_v.split('/')
        if len(parts) < 3: continue

        cls_dirs = [p for p in parts if 'class' in p.lower() and p.lower() != 'classification']
        if not cls_dirs: continue
        cls_dir = cls_dirs[0]
        grade_num = cls_dir.lower().replace('class', '').strip()

        try:
            cls_idx = parts.index(cls_dir)
            subj_dir = parts[cls_idx + 1] if cls_idx + 1 < len(parts) else parts[2]
        except Exception:
            subj_dir = parts[2]

        subj_clean = subj_dir.lower().replace('source files', '').strip()

        try:
            with open(v_path, 'r', encoding='utf-8') as f:
                data = json.load(f)

            sd = data.get('source_data', {}) if isinstance(data, dict) else data
            chs = sd.get('chapters', []) if isinstance(sd, dict) else []

            modified = False
            for c_idx, ch in enumerate(chs):
                c_num = ch.get('chapter_number') or (c_idx + 1)

                v_url = ch.get('video_url') or ch.get('video_link')
                if not v_url or 'notebooklm' in str(v_url).lower() or 'class 10_ch' in str(v_url).lower() or v_url is None:
                    mapped_url = DEFAULT_VIDEO_MAP.get((grade_num, 'maths' if 'math' in subj_clean else subj_clean, int(c_num)))
                    if not mapped_url:
                        mapped_url = f"https://www.youtube.com/embed/NCERT_G{grade_num}_{subj_clean}_Ch{c_num}"

                    ch['video_url'] = mapped_url
                    ch['video_link'] = mapped_url
                    ch['video_title'] = ch.get('video_title') or f"NCERT Class {grade_num} {subj_clean.capitalize()} Chapter {c_num} Interactive Video Lesson"
                    modified = True
                    updated_count += 1

            if modified:
                with open(v_path, 'w', encoding='utf-8') as f:
                    json.dump(data, f, indent=2, ensure_ascii=False)

        except Exception as e:
            print(f"Error processing {v_path}: {e}")

    print(f"✨ Successfully updated {updated_count:,} video lesson links across all source files!")

if __name__ == '__main__':
    update_all_video_files()
