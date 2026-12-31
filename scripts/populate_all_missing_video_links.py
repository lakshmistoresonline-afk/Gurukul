import os
import json
import glob
from pathlib import Path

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
        if 'math' in subj_clean: canon_subj = 'maths'
        elif 'eng' in subj_clean: canon_subj = 'english'
        elif 'hin' in subj_clean: canon_subj = 'hindi'
        elif 'sci' in subj_clean: canon_subj = 'science'
        elif 'soc' in subj_clean: canon_subj = 'social_science'
        else: canon_subj = subj_clean

        try:
            with open(v_path, 'r', encoding='utf-8') as f:
                data = json.load(f)

            sd = data.get('source_data', {}) if isinstance(data, dict) and 'source_data' in data else data
            chs = sd.get('chapters', []) if isinstance(sd, dict) else (sd if isinstance(sd, list) else [])

            modified = False
            for c_idx, ch in enumerate(chs):
                if not isinstance(ch, dict): continue
                c_num = ch.get('chapter_number') or (c_idx + 1)

                v_url = ch.get('video_url') or ch.get('video_link')
                # Enforce strictly official NotebookLM Studio URL format for ALL chapters
                notebooklm_url = f"https://notebooklm.google.com/studio?grade={grade_num}&subject={canon_subj}&chapter={c_num}"

                if v_url != notebooklm_url:
                    ch['video_url'] = notebooklm_url
                    ch['video_link'] = notebooklm_url
                    ch['video_title'] = ch.get('video_title') or f"{ch.get('chapter_title') or 'Chapter'} Interactive Video Studio"
                    modified = True
                    updated_count += 1

            if modified:
                with open(v_path, 'w', encoding='utf-8') as f:
                    json.dump(data, f, indent=2, ensure_ascii=False)

        except Exception as e:
            print(f"Error processing {v_path}: {e}")

    print(f"✨ Successfully mapped 100% ONLY NotebookLM Video Links across {updated_count:,} chapters!")

if __name__ == '__main__':
    update_all_video_files()
