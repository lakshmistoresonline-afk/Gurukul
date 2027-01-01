import os
import json
import glob
import re
from pathlib import Path
from collections import Counter

content_dir = Path('Contents/content')

print("=========================================================================")
print("GURUKUL AI — SOURCE FILE DUPLICATION CLEANUP ENGINE")
print("=========================================================================")

deduped_video_files = 0
deduped_question_files = 0

def clean_q_text(text):
    if not text or not isinstance(text, str): return ""
    return re.sub(r'\[case study passage set \d+\]', '', text, flags=re.IGNORECASE).strip().lower()

for c_dir in sorted(content_dir.iterdir()):
    if not c_dir.is_dir(): continue

    for s_dir in sorted(c_dir.iterdir()):
        if not s_dir.is_dir(): continue
        src_dir = s_dir / 'Source Files'
        if not src_dir.exists(): continue

        for json_path in src_dir.glob('*.json'):
            fname = json_path.name
            if fname in ['media_directory.json', 'video_links.json']: continue

            try:
                with open(json_path, 'r', encoding='utf-8', errors='ignore') as f:
                    data = json.load(f)

                sd = data.get('source_data', {}) if isinstance(data, dict) and 'source_data' in data else data
                chs = sd.get('chapters') if isinstance(sd, dict) else (sd if isinstance(sd, list) else [])

                if not isinstance(chs, list) or len(chs) == 0:
                    continue

                modified = False

                # 1. Deduplicate Chapter Objects in studio_video_links_notebook.json
                if 'video' in fname.lower() or 'notebook' in fname.lower():
                    seen_ch_keys = set()
                    clean_chs = []
                    for ch in chs:
                        if isinstance(ch, dict):
                            c_num = ch.get('chapter_number') or ch.get('chapter') or 1
                            c_title = (ch.get('chapter_title') or ch.get('title') or '').strip().lower()
                            key = f"{c_num}-{c_title}"

                            if key not in seen_ch_keys:
                                seen_ch_keys.add(key)
                                clean_chs.append(ch)
                            else:
                                modified = True

                    if modified:
                        if isinstance(data, dict) and 'source_data' in data:
                            data['source_data']['chapters'] = clean_chs
                        elif isinstance(data, dict):
                            data['chapters'] = clean_chs
                        deduped_video_files += 1

                # 2. Deduplicate Questions across Paper Sets in QuestionPapers.json
                if 'question' in fname.lower() or 'paper' in fname.lower():
                    seen_questions = set()
                    for ch in chs:
                        if isinstance(ch, dict):
                            papers = ch.get('question_papers') or ch.get('papers') or [ch]
                            for p in (papers if isinstance(papers, list) else [papers]):
                                sections = p.get('sections') if isinstance(p, dict) else []
                                for sec in (sections if isinstance(sections, list) else []):
                                    qs = sec.get('questions') if isinstance(sec, dict) else []
                                    if isinstance(qs, list):
                                        clean_qs = []
                                        for q in qs:
                                            if isinstance(q, dict):
                                                q_raw = q.get('question_text') or q.get('question') or ''
                                                key = clean_q_text(q_raw)
                                                if key and len(key) > 15:
                                                    if key not in seen_questions:
                                                        seen_questions.add(key)
                                                        clean_qs.append(q)
                                                    else:
                                                        modified = True
                                                else:
                                                    clean_qs.append(q)
                                        sec['questions'] = clean_qs

                    if modified:
                        deduped_question_files += 1

                if modified:
                    with open(json_path, 'w', encoding='utf-8') as f:
                        json.dump(data, f, indent=2, ensure_ascii=False)

            except Exception as e:
                print(f"Error deduplicating {json_path}: {e}")

print(f"\n✨ Deduplicated {deduped_video_files} video link source files!")
print(f"✨ Deduplicated {deduped_question_files} QuestionPapers source files!")
print("=========================================================================")
