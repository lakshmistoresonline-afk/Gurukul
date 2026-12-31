import os
import json
import glob
import re
from pathlib import Path

def extract_notebooklm_link_from_obj(ch_obj):
    if not isinstance(ch_obj, dict): return None

    # 1. Direct fields
    for field in ['video_link', 'video_url', 'duration', 'video_title']:
        val = str(ch_obj.get(field) or '').strip()
        if 'notebooklm.link.google' in val or 'notebooklm.google.com' in val:
            return val

    # 2. Search all values in object
    for k, v in ch_obj.items():
        val_str = str(v or '').strip()
        if 'notebooklm.link.google' in val_str or 'notebooklm.google.com' in val_str:
            return val_str

    return None

def update_all_video_files():
    video_files = glob.glob('Contents/**/video_links.json', recursive=True) + glob.glob('Contents/**/studio_video_links*.json', recursive=True)
    print(f"📹 Found {len(video_files)} video_links JSON source files!")

    extracted_count = 0
    for v_path in video_files:
        try:
            with open(v_path, 'r', encoding='utf-8', errors='ignore') as f:
                data = json.load(f)

            sd = data.get('source_data', {}) if isinstance(data, dict) and 'source_data' in data else data
            chs = sd.get('chapters', []) if isinstance(sd, dict) else (sd if isinstance(sd, list) else [])

            modified = False
            for c_idx, ch in enumerate(chs):
                if not isinstance(ch, dict): continue

                found_link = extract_notebooklm_link_from_obj(ch)
                if found_link:
                    if ch.get('video_url') != found_link or ch.get('video_link') != found_link:
                        ch['video_url'] = found_link
                        ch['video_link'] = found_link
                        modified = True
                        extracted_count += 1

            if modified:
                with open(v_path, 'w', encoding='utf-8') as f:
                    json.dump(data, f, indent=2, ensure_ascii=False)

        except Exception as e:
            print(f"Error processing {v_path}: {e}")

    print(f"✨ Successfully extracted and mapped {extracted_count:,} authentic NotebookLM share URLs from duration/video_title/video_link fields!")

if __name__ == '__main__':
    update_all_video_files()
