import os
import json
import glob
from pathlib import Path
from collections import Counter

content_dir = Path('Contents/content')

print("=========================================================================")
print("GURUKUL AI — DEEP FORENSIC SOURCE FILE DUPLICATION AUDIT")
print("=========================================================================")

total_source_files_checked = 0
files_with_chapter_duplication = []
files_with_question_duplication = []

for c_dir in sorted(content_dir.iterdir()):
    if not c_dir.is_dir(): continue
    grade_str = c_dir.name

    for s_dir in sorted(c_dir.iterdir()):
        if not s_dir.is_dir(): continue
        subj_name = s_dir.name
        src_dir = s_dir / 'Source Files'
        if not src_dir.exists(): continue

        for json_path in src_dir.glob('*.json'):
            if json_path.name in ['media_directory.json', 'video_links.json', 'studio_video_links.json']: continue
            total_source_files_checked += 1

            try:
                with open(json_path, 'r', encoding='utf-8', errors='ignore') as f:
                    data = json.load(f)

                sd = data.get('source_data', {}) if isinstance(data, dict) and 'source_data' in data else data
                chs = sd.get('chapters') or sd.get('foundational_modules') or sd.get('test_papers') or sd.get('question_papers') if isinstance(sd, dict) else (sd if isinstance(sd, list) else [])

                if not isinstance(chs, list) or len(chs) == 0:
                    continue

                # Audit 1: Check Duplicate Chapter Numbers/Titles in Single File
                ch_titles = []
                for ch in chs:
                    if isinstance(ch, dict):
                        t = (ch.get('chapter_title') or ch.get('title') or '').strip().lower()
                        c_num = ch.get('chapter_number') or ch.get('chapter')
                        if t: ch_titles.append((c_num, t))

                title_counts = Counter(ch_titles)
                dups = [item for item, count in title_counts.items() if count > 1]

                if dups:
                    files_with_chapter_duplication.append((grade_str, subj_name, json_path.name, len(dups), dups[:3]))

                # Audit 2: Check Duplicate Questions within Papers / Quizzes
                question_texts = []
                for ch in chs:
                    if isinstance(ch, dict):
                        papers = ch.get('question_papers') or ch.get('papers') or [ch]
                        for p in (papers if isinstance(papers, list) else [papers]):
                            sections = p.get('sections') if isinstance(p, dict) else []
                            for sec in (sections if isinstance(sections, list) else []):
                                qs = sec.get('questions') if isinstance(sec, dict) else []
                                for q in (qs if isinstance(qs, list) else []):
                                    q_text = str(q.get('question_text') or q.get('question') or '').strip().lower()
                                    if len(q_text) > 15:
                                        question_texts.append(q_text)

                q_counts = Counter(question_texts)
                q_dups = [q for q, count in q_counts.items() if count > 1]
                if q_dups:
                    files_with_question_duplication.append((grade_str, subj_name, json_path.name, len(q_dups), q_dups[:2]))

            except Exception as e:
                pass

print(f"\n📊 DUPLICATION AUDIT SUMMARY ACROSS D:\\GURUKUL\\Contents:")
print(f"   • Total Source JSON Files Audited: {total_source_files_checked:,}")
print(f"   • Files with Duplicate Chapter Objects: {len(files_with_chapter_duplication):,}")
print(f"   • Files with Duplicate Question Stems: {len(files_with_question_duplication):,}\n")

if files_with_chapter_duplication:
    print("=========================================================================")
    print("📋 FILES CONTAINING DUPLICATE CHAPTER OBJECTS:")
    print("=========================================================================")
    for grade_str, subj_name, fname, dup_count, sample in files_with_chapter_duplication:
        print(f"\n📁 {grade_str} / {subj_name} / {fname}:")
        print(f"   • Duplicate Chapter Entries Count: {dup_count}")
        for num, title in sample:
            print(f"     - Duplicate Entry: Chapter {num}: '{title.capitalize()}'")

if files_with_question_duplication:
    print("\n=========================================================================")
    print("📋 FILES CONTAINING DUPLICATE QUESTION STEMS ACROSS PAPER SETS:")
    print("=========================================================================")
    for grade_str, subj_name, fname, dup_count, sample in files_with_question_duplication[:10]:
        print(f"\n📁 {grade_str} / {subj_name} / {fname}:")
        print(f"   • Duplicate Question Stems Count: {dup_count}")
        for q_stem in sample:
            print(f"     - Duplicate Stem: '{q_stem[:70]}...'")

print("\n=========================================================================")
