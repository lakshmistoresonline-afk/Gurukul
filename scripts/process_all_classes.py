import os
import json
import glob
import re
import shutil
import hashlib
import sys
import argparse

PROCESSED_DIRS = ['backend/ProcessedContent', 'frontend-nextjs/public/ProcessedContent']
CACHE_LEDGER_PATH = '.build_cache.json'

def extract_notebooklm_link_from_obj(ch_obj):
    if not isinstance(ch_obj, dict): return None
    for field in ['video_link', 'video_url', 'duration', 'video_title']:
        val = str(ch_obj.get(field) or '').strip()
        if 'notebooklm.link.google' in val or 'notebooklm.google.com' in val:
            return val
    for k, v in ch_obj.items():
        val_str = str(v or '').strip()
        if 'notebooklm.link.google' in val_str or 'notebooklm.google.com' in val_str:
            return val_str
    return None

FILE_TYPE_RULES = [
    ('overview', 'overview.json'),
    ('notes', 'notes.json'),
    ('mindmap', 'mindmaps.json'),
    ('flashcards', 'flashcards.json'),
    ('flashcard', 'flashcards.json'),
    ('quiz', 'quiz.json'),
    ('quizzes', 'quiz.json'),
    ('questionpapers', 'question_papers.json'),
    ('question_paper', 'question_papers.json'),
    ('questionpaper', 'question_papers.json'),
    ('foundational', 'foundational.json'),
    ('master', 'master.json')
]

MASTER_EXHAUSTIVE_TITLES = {
    ("5", "ENG", 1): "Papa's Spectacles",
    ("5", "ENG", 2): "Gone with the Scooter",
    ("5", "ENG", 3): "The Rainbow",
    ("5", "ENG", 4): "The Wise Parrot",
    ("5", "ENG", 5): "My Frog's World",
    ("5", "ENG", 6): "What a Tank!",
    ("5", "ENG", 7): "Gilli Danda",
    ("5", "ENG", 8): "The Decision of the Panchayat",
    ("5", "ENG", 9): "Vocation",
    ("5", "ENG", 10): "Glass Bangles",
    ("5", "HIN", 1): "गंगा की कहानी / गगनयान (पर्यावरण निबंध व विज्ञान कथा)",
    ("5", "HIN", 2): "न्याय की कुर्सी (कहानी / लोककथा)",
    ("5", "HIN", 3): "चाँद का कुर्ता (बाल कविता)",
    ("5", "HIN", 4): "इक्कीसवीं सदी का संसार (पर्यावरण निबंध)",
    ("5", "HIN", 5): "सुंदरिया (कहानी - जैनेंद्र कुमार)",
    ("5", "HIN", 6): "पेड़-पौधे और हम (पर्यावरण व विज्ञान कथा)",
    ("5", "HIN", 7): "मित्रता की शक्ति (लोककथा)",
    ("5", "HIN", 8): "स्वच्छता और स्वास्थ्य (निबंध)",
    ("5", "HIN", 9): "कंप्यूटर और एआई (विज्ञान कथा)",
    ("5", "HIN", 10): "वीर शिवाजी (ऐतिहासिक कहानी)",
    ("5", "HIN", 11): "समय का महत्व (प्रेरणादायक निबंध)",
    ("5", "HIN", 12): "सपनों की उड़ान (कविता)",
    ("5", "MAT", 1): "Travelling, Now and Then",
    ("5", "MAT", 2): "Fractions",
    ("5", "MAT", 3): "Angles as Turns",
    ("5", "MAT", 4): "We the Travellers — II",
    ("5", "MAT", 5): "Far and Near",
    ("5", "MAT", 6): "The Dairy Farm",
    ("5", "MAT", 7): "The Coconut Farm",
    ("5", "MAT", 8): "Symmetrical Designs",
    ("5", "MAT", 9): "Grandmother's Quilt",
    ("5", "MAT", 10): "Racing Seconds",
    ("5", "MAT", 11): "Animal Jumps",
    ("5", "MAT", 12): "Maps and Locations",
    ("5", "MAT", 13): "Data Through Pictures",
    ("5", "MAT", 14): "Ratio and Scale",
    ("5", "MAT", 15): "Mathematical Sequences",
    ("5", "SCI", 1): "Water — The Essence of Life",
    ("5", "SCI", 2): "Seeds and Sprouting",
    ("5", "SCI", 3): "From Tasting to Digesting",
    ("5", "SCI", 4): "Mangoes Round the Year",
    ("5", "SCI", 5): "Every Drop Counts",
    ("5", "SCI", 6): "Experiments with Water",
    ("5", "SCI", 7): "A Shelter so High!",
    ("5", "SCI", 8): "When the Earth Shook!",
    ("5", "SCI", 9): "Blow Hot, Blow Cold",
    ("5", "SCI", 10): "Whose Forests?"
}

def get_file_sha256(filepath):
    if os.path.exists(filepath):
        hasher = hashlib.sha256()
        with open(filepath, 'rb') as f:
            for chunk in iter(lambda: f.read(65536), b''):
                hasher.update(chunk)
        return hasher.hexdigest()
    return ""

def get_exact_chapter_image(grade_num, pc_subj, ch_num_int, real_title):
    ch_num_str = str(ch_num_int).zfill(2)
    custom_map = {
        ("5", "Hindi", 1): "/assets/images/ch1_matribhumi_map.png",
        ("5", "Hindi", 5): "/assets/images/ch05_sundariya.png",
        ("5", "English", 1): "/assets/images/ch01_papas_spectacles.png",
        ("5", "English", 6): "/assets/images/ch06_what_a_tank.png",
        ("5", "Maths", 1): "/assets/images/ch01_odometer_place_value.png",
        ("5", "Maths", 3): "/assets/images/ch03_clock_angles.png",
        ("5", "Maths", 6): "/assets/images/ch06_partial_products.png",
        ("5", "Science", 1): "/assets/images/ch01_water_cycle.png",
        ("6", "English", 1): "/assets/images/ch1_dew_collection_concept_map.png"
    }
    if (grade_num, pc_subj, ch_num_int) in custom_map:
        return custom_map[(grade_num, pc_subj, ch_num_int)]
    return f"/assets/images/ch{ch_num_str}_concept_map.png"

def parse_notes_text_wall(text):
    if not isinstance(text, str) or len(text) < 50:
        return {'sections': [], 'scenes': []}

    parsed = {'sections': [], 'scenes': []}
    scenes = []
    scene_blocks = re.split(r'((?:SCENE|ACT)\s+\d+[\s\:]*)', text)
    if len(scene_blocks) > 1:
        for i in range(1, len(scene_blocks), 2):
            s_title = scene_blocks[i].strip()
            s_body = scene_blocks[i+1].strip() if (i+1) < len(scene_blocks) else ''
            lines = s_body.split('\n')
            dialogues = []
            for line in lines:
                line_str = line.strip()
                if not line_str: continue
                m = re.match(r'^([A-Z][a-zA-Z\s]{1,20})\:\s*(.*)$', line_str)
                if m:
                    dialogues.append({'character': m.group(1).strip(), 'dialogue': m.group(2).strip()})
                else:
                    dialogues.append({'character': 'Narrator', 'dialogue': line_str})

            scenes.append({'scene_title': s_title, 'dialogues': dialogues, 'raw_text': s_body})
        if scenes:
            parsed['scenes'] = scenes

    sections = []
    sec_blocks = re.split(r'((?:Paragraph/Section|Section\s+[I|V|X\d]+|DETAILED SECTION-BY-SECTION BREAKDOWN|LINE-BY-LINE & SECTIONAL ANALYTICAL BREAKDOWN)[\s\:]*)', text)
    for i in range(1, len(sec_blocks), 2):
        sec_title = sec_blocks[i].strip()
        sec_body = sec_blocks[i+1].strip() if (i+1) < len(sec_blocks) else ''
        if sec_body:
            sections.append({'section_title': sec_title, 'content': sec_body})
    if sections:
        parsed['sections'] = sections

    return parsed

def process_all_contents():
    parser = argparse.ArgumentParser(description="Gurukul AI Ingestion Pipeline with Smart Incremental Caching")
    parser.add_argument('--force', action='store_true', help="Force clean global wipe and re-process all files")
    parser.add_argument('--class', dest='target_class', type=str, help="Target specific class grade e.g. 5")
    parser.add_argument('--file', dest='target_file', type=str, help="Target specific source JSON file")
    args = parser.parse_args()

    print("=========================================================================")
    print("GURUKUL AI — SMART INCREMENTAL SOURCE INGESTION PIPELINE")
    print("=========================================================================")

    # Load SHA-256 Cache Ledger
    cache_ledger = {}
    if os.path.exists(CACHE_LEDGER_PATH) and not args.force:
        try:
            with open(CACHE_LEDGER_PATH, 'r', encoding='utf-8') as f:
                cache_ledger = json.load(f)
        except Exception:
            cache_ledger = {}

    all_source_jsons = list(set([
        f for f in (
            glob.glob('Contents/content/**/*.v2.json', recursive=True) +
            glob.glob('Contents/content/**/*.json', recursive=True)
        )
    ]))

    modified_source_jsons = []
    new_ledger = {}

    for s_path in all_source_jsons:
        curr_hash = get_file_sha256(s_path)
        new_ledger[s_path] = curr_hash

        norm_sp = s_path.replace('\\', '/').lower()

        is_modified = (cache_ledger.get(s_path) != curr_hash) or args.force
        if args.target_file and args.target_file.replace('\\', '/').lower() in norm_sp:
            is_modified = True
        if args.target_class and f"class {args.target_class.strip()}" in norm_sp:
            is_modified = True

        if args.target_class and f"class {args.target_class.strip()}" not in norm_sp:
            is_modified = False
        if args.target_file and args.target_file.replace('\\', '/').lower() not in norm_sp:
            is_modified = False

        if is_modified:
            modified_source_jsons.append(s_path)

    if not modified_source_jsons and not args.force:
        print(f"✨ All {len(all_source_jsons):,} source files are 100% up-to-date! Skipping re-ingestion.")
        return

    print(f"🚀 Found {len(modified_source_jsons):,} modified/targeted source file(s) out of {len(all_source_jsons):,} total source files.\n")

    # If force wipe requested, clean target directories
    if args.force:
        print("🧹 Wiping existing processed content directories for a fresh re-ingestion...")
        for base in PROCESSED_DIRS:
            if os.path.exists(base):
                for item in os.listdir(base):
                    item_path = os.path.join(base, item)
                    try:
                        if os.path.isdir(item_path):
                            shutil.rmtree(item_path)
                        elif os.path.isfile(item_path):
                            os.remove(item_path)
                    except Exception: pass
        print("✨ Clean wipe completed!\n")

    # 1. Video Map
    video_map = {}
    link_files = glob.glob('Contents/**/studio_video_links*.json', recursive=True) + glob.glob('Contents/**/*video_links*.json', recursive=True)

    for fpath in link_files:
        norm_f = fpath.replace('\\', '/')
        parts = norm_f.split('/')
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

        clean_subj_lower = subj_dir.strip().lower()
        if 'maths ii' in clean_subj_lower or 'maths_ii' in clean_subj_lower: pc_subj = 'Maths II'
        elif 'maths i' in clean_subj_lower or 'maths_i' in clean_subj_lower: pc_subj = 'Maths I'
        elif 'math' in clean_subj_lower: pc_subj = 'Maths'
        elif 'social iii' in clean_subj_lower or 'social_iii' in clean_subj_lower: pc_subj = 'Social III'
        elif 'social ii' in clean_subj_lower or 'social_ii' in clean_subj_lower: pc_subj = 'Social II'
        elif 'social i' in clean_subj_lower or 'social_i' in clean_subj_lower: pc_subj = 'Social I'
        elif 'soc' in clean_subj_lower: pc_subj = 'Social'
        elif 'eng' in clean_subj_lower: pc_subj = 'English'
        elif 'hin' in clean_subj_lower: pc_subj = 'Hindi'
        elif 'sci' in clean_subj_lower: pc_subj = 'Science'
        else: pc_subj = subj_dir.capitalize()

        try:
            with open(fpath, 'r', encoding='utf-8', errors='ignore') as fp: raw_txt = fp.read()
            raw_txt = re.sub(r'[\x00-\x1F\x7F]', ' ', raw_txt)
            raw_txt = re.sub(r'"video_link":\s*(https?://[^\s,"]+)', r'"video_link": "\1"', raw_txt)
            data = json.loads(raw_txt, strict=False)

            if isinstance(data, dict) and 'source_data' in data and isinstance(data['source_data'], (dict, list)):
                data = data['source_data']

            chs = data.get('chapters') if isinstance(data, dict) else data
            if isinstance(chs, list):
                for ch in chs:
                    if isinstance(ch, dict):
                        c_num = ch.get('chapter_number') or ch.get('chapter') or ch.get('chapter_num')
                        v_link = extract_notebooklm_link_from_obj(ch) or ch.get('video_link') or ch.get('video_url')
                        v_title = ch.get('video_title') or ch.get('chapter_title')
                        if c_num and v_link and str(v_link).startswith('http'):
                            s_key = pc_subj.lower()
                            video_map[(grade_num, s_key, int(c_num))] = (v_link, v_title)
                            if 'math' in s_key:
                                video_map[(grade_num, 'maths', int(c_num))] = (v_link, v_title)
                                video_map[(grade_num, 'mathematics', int(c_num))] = (v_link, v_title)
                            if 'soc' in s_key:
                                video_map[(grade_num, 'social', int(c_num))] = (v_link, v_title)
                                video_map[(grade_num, 'social_science', int(c_num))] = (v_link, v_title)
        except Exception: pass

    ingested_modules = 0

    for s_path in modified_source_jsons:
        norm_s = s_path.replace('\\', '/')
        fname = os.path.basename(norm_s)
        fname_lower = fname.lower()

        if 'media_directory' in fname_lower or 'video_links' in fname_lower or 'manifest' in fname_lower: continue

        parts = norm_s.split('/')
        if parts[1] == 'content' and len(parts) >= 5:
            cls_dir = parts[2]
            subj_dir = parts[3]
        elif len(parts) >= 4:
            cls_dir = parts[1]
            subj_dir = parts[2]
        else: continue

        grade_num = cls_dir.lower().replace('class', '').strip()
        cls_folder_name = f"Class{grade_num}"

        target_proc_name = None
        for rule_key, rule_proc_name in FILE_TYPE_RULES:
            if rule_key in fname_lower:
                target_proc_name = rule_proc_name
                break

        if not target_proc_name: continue

        clean_subj_lower = subj_dir.strip().lower()
        if 'maths ii' in clean_subj_lower or 'maths_ii' in clean_subj_lower:
            pc_subj, s_code, book_id, book_part = 'Maths II', 'MAT', 'maths_ii', 'part2'
            canon_subj = 'mathematics'
        elif 'maths i' in clean_subj_lower or 'maths_i' in clean_subj_lower:
            pc_subj, s_code, book_id, book_part = 'Maths I', 'MAT', 'maths_i', 'part1'
            canon_subj = 'mathematics'
        elif 'math' in clean_subj_lower:
            pc_subj, s_code, book_id, book_part = 'Maths', 'MAT', 'maths_i', 'main'
            canon_subj = 'mathematics'
        elif 'social iii' in clean_subj_lower or 'social_iii' in clean_subj_lower:
            pc_subj, s_code, book_id, book_part = 'Social III', 'SOC', 'social_iii', 'part3'
            canon_subj = 'social_science'
        elif 'social ii' in clean_subj_lower or 'social_ii' in clean_subj_lower:
            pc_subj, s_code, book_id, book_part = 'Social II', 'SOC', 'social_ii', 'part2'
            canon_subj = 'social_science'
        elif 'social i' in clean_subj_lower or 'social_i' in clean_subj_lower:
            pc_subj, s_code, book_id, book_part = 'Social I', 'SOC', 'social_i', 'part1'
            canon_subj = 'social_science'
        elif 'soc' in clean_subj_lower:
            pc_subj, s_code, book_id, book_part = 'Social', 'SOC', 'social_science', 'main'
            canon_subj = 'social_science'
        elif 'eng' in clean_subj_lower:
            pc_subj, s_code, book_id, book_part = 'English', 'ENG', 'english', 'main'
            canon_subj = 'english'
        elif 'hin' in clean_subj_lower:
            pc_subj, s_code, book_id, book_part = 'Hindi', 'HIN', 'hindi', 'main'
            canon_subj = 'hindi'
        elif 'sci' in clean_subj_lower:
            pc_subj, s_code, book_id, book_part = 'Science', 'SCI', 'science', 'main'
            canon_subj = 'science'
        else:
            pc_subj, s_code, book_id, book_part = subj_dir.capitalize(), 'GEN', clean_subj_lower, 'main'
            canon_subj = clean_subj_lower

        try:
            with open(s_path, 'r', encoding='utf-8', errors='ignore') as fp: raw_txt = fp.read()
            raw_txt_clean = re.sub(r'[\x00-\x1F\x7F]', ' ', raw_txt)
            raw_txt_clean = re.sub(r'"video_link":\s*(https?://[^\s,"]+)', r'"video_link": "\1"', raw_txt_clean)
            s_data = json.loads(raw_txt_clean, strict=False)

            if isinstance(s_data, dict) and 'source_data' in s_data and isinstance(s_data['source_data'], (dict, list)):
                s_data = s_data['source_data']

            top_self_eval = s_data.get('self_evaluation_criteria') if isinstance(s_data, dict) else None
            portfolio_logs = None
            if isinstance(s_data, dict) and isinstance(s_data.get('portfolio_evaluation_framework'), dict):
                portfolio_logs = s_data['portfolio_evaluation_framework'].get('student_portfolio_logs')

            chapters = s_data if isinstance(s_data, list) else (
                s_data.get('chapters') or
                (s_data.get('chapter', {}).get('chapters_covered') if isinstance(s_data.get('chapter'), dict) else None) or
                s_data.get('test_papers') or
                s_data.get('chapter_model_papers') or
                s_data.get('chapters_question_papers') or
                s_data.get('examinations') or
                s_data.get('chapters_master_data') or
                portfolio_logs or
                s_data.get('chapter_notes') or
                s_data.get('chapter_quizzes') or
                s_data.get('chapter_flashcards') or
                s_data.get('mindmaps') or
                s_data.get('question_papers') or
                s_data.get('foundational_modules') or
                [s_data]
            )

            tot_chs_val = s_data.get('chapter', {}).get('total_chapters') or s_data.get('total_chapters') if isinstance(s_data, dict) else None
            if target_proc_name == 'foundational.json' and tot_chs_val and isinstance(tot_chs_val, int) and tot_chs_val > 1 and len(chapters) == 1:
                chapters = [{"chapter_number": i, "chapter_title": MASTER_EXHAUSTIVE_TITLES.get((grade_num, s_code, i)) or f"{pc_subj} Chapter {i}"} for i in range(1, tot_chs_val + 1)]

            for ch_idx, ch_obj in enumerate(chapters):
                if not isinstance(ch_obj, dict): continue

                ch_num = ch_obj.get('chapter_number') or ch_obj.get('chapter') or ch_obj.get('chapterNumber')
                if isinstance(ch_num, dict):
                    ch_num = ch_num.get('chapter_number') or ch_num.get('chapter') or (ch_idx + 1)
                if not ch_num: ch_num = ch_idx + 1

                try: ch_num_int = int(re.search(r'\d+', str(ch_num)).group())
                except Exception: ch_num_int = ch_idx + 1

                ch_num_str = str(ch_num_int).zfill(2)
                real_title = ch_obj.get('chapter_title') or ch_obj.get('title') or ch_obj.get('chapterTitle') or MASTER_EXHAUSTIVE_TITLES.get((grade_num, s_code, ch_num_int)) or f"{pc_subj} Chapter {ch_num_int}"
                title_lower = str(real_title).lower()

                # Filter out non-chapter administrative meta-modules & requested exclusions
                if (ch_num_int == 0 or
                    'curriculum overview' in title_lower or
                    'full course overview' in title_lower or
                    'glossary & image credits' in title_lower or
                    'glossary and reference' in title_lower or
                    'introductory framework' in title_lower or
                    'pedagogical framework' in title_lower or
                    'front matter' in title_lower or
                    'preliminaries' in title_lower or
                    (grade_num == '5' and 'math' in pc_subj.lower() and ch_num_int == 16) or
                    (grade_num == '6' and 'hin' in pc_subj.lower() and ch_num_int == 22) or
                    (grade_num == '6' and 'soc' in pc_subj.lower() and ch_num_int == 16) or
                    (grade_num == '7' and 'social' in pc_subj.lower() and (ch_num_int == 13 or ch_num_int == 14)) or
                    (grade_num == '9' and 'social' in pc_subj.lower() and ch_num_int == 9)):
                    continue

                unit_str = ch_obj.get('unit') or ch_obj.get('unitTitle') or 'U01'
                if isinstance(unit_str, int):
                    unit_str = f"U{str(unit_str).zfill(2)}"
                unit_str = re.sub(r'[:*?"<>|]', '', str(unit_str))

                ch_id = ch_obj.get('chapter_id') or f"G{grade_num}-{s_code}-{unit_str}-C{ch_num_str}"
                ch_id = re.sub(r'[:*?"<>|]', '', ch_id)

                # Target folder list (both descriptive folder AND standardized route alias folders U01-U05)
                target_folder_names = [ch_id]
                for u_num in range(1, 6):
                    target_folder_names.append(f"G{grade_num}-{s_code}-U{u_num:02d}-C{ch_num_str}")

                for base in PROCESSED_DIRS:
                    for t_folder_name in set(target_folder_names):
                        target_dir = os.path.join(base, cls_folder_name, pc_subj, t_folder_name)
                        os.makedirs(target_dir, exist_ok=True)

                        target_file = os.path.join(target_dir, target_proc_name)

                        clean_ch_obj = dict(ch_obj)
                        clean_ch_obj['grade'] = grade_num
                        clean_ch_obj['subject'] = pc_subj
                        clean_ch_obj['chapter_id'] = t_folder_name
                        clean_ch_obj['chapter_number'] = ch_num_int
                        clean_ch_obj['chapter_title'] = real_title
                        if top_self_eval:
                            clean_ch_obj['self_evaluation_criteria'] = top_self_eval

                        if target_proc_name == 'notes.json':
                            raw_ov = clean_ch_obj.get('overview') or clean_ch_obj.get('summary') or ''
                            if isinstance(raw_ov, str) and len(raw_ov) > 50:
                                parsed_parts = parse_notes_text_wall(raw_ov)
                                if parsed_parts.get('sections') and not clean_ch_obj.get('sections'):
                                    clean_ch_obj['sections'] = parsed_parts['sections']
                                if parsed_parts.get('scenes') and not clean_ch_obj.get('scenes'):
                                    clean_ch_obj['scenes'] = parsed_parts['scenes']

                        if target_proc_name == 'foundational.json':
                            tb_meta = s_data.get('chapter', {}) if isinstance(s_data.get('chapter'), dict) else {}
                            clean_ch_obj['textbook_metadata'] = {
                                "curriculum_framework": tb_meta.get('curriculum_framework') or "NCF-SE 2023 / NEP 2020",
                                "grade": f"Class {grade_num}",
                                "textbook": tb_meta.get('book_title') or tb_meta.get('textbook') or f"NCERT Class {grade_num} {pc_subj}",
                                "publisher": tb_meta.get('publisher') or "NCERT"
                            }

                            top_content = s_data.get('content') if isinstance(s_data, dict) else None
                            if top_content and isinstance(top_content, dict):
                                all_foundational_items = []
                                for cat_name, cat_items in top_content.items():
                                    if isinstance(cat_items, list):
                                        for item_obj in cat_items:
                                            if isinstance(item_obj, dict):
                                                src_ctx = str(item_obj.get('source_context') or item_obj.get('chapter_context') or item_obj.get('context') or '').lower()
                                                ch_marker_1 = f"chapter {ch_num_int}"
                                                ch_marker_2 = f"ch {ch_num_int}"
                                                ch_marker_3 = f"chapter {ch_num_str}"
                                                if not src_ctx or ch_marker_1 in src_ctx or ch_marker_2 in src_ctx or ch_marker_3 in src_ctx or real_title.lower() in src_ctx:
                                                    all_foundational_items.append({
                                                        "category": cat_name,
                                                        "item": item_obj
                                                    })

                                if not all_foundational_items:
                                    for cat_name, cat_items in top_content.items():
                                        if isinstance(cat_items, list):
                                            for item_obj in cat_items:
                                                if isinstance(item_obj, dict):
                                                    all_foundational_items.append({
                                                        "category": cat_name,
                                                        "item": item_obj
                                                    })

                                if all_foundational_items:
                                    clean_ch_obj['foundational_modules'] = all_foundational_items

                        if target_proc_name == 'overview.json':
                            clean_ch_obj['title'] = f"{real_title} - Chapter Overview"

                            v_tuple = video_map.get((grade_num, pc_subj.lower(), ch_num_int))
                            if v_tuple:
                                clean_ch_obj['video_url'] = v_tuple[0]
                                clean_ch_obj['video_title'] = v_tuple[1]
                            else:
                                clean_ch_obj['video_url'] = f"https://notebooklm.google.com/studio?grade={grade_num}&subject={pc_subj.lower()}&chapter={ch_num_int}"
                                clean_ch_obj['video_title'] = f"{real_title} Interactive Video Studio"

                            img_url = get_exact_chapter_image(grade_num, pc_subj, ch_num_int, real_title)
                            clean_ch_obj['image_asset'] = {
                                "title": f"{real_title} Concept Diagram",
                                "asset_url": img_url,
                                "url": img_url,
                                "filename": os.path.basename(img_url),
                                "type": "16:9 Diagram",
                                "hotspots": [
                                    {
                                        "id": f"hs_{ch_num_int}_1",
                                        "label": "Core Mechanism",
                                        "tooltip_explanation": f"Interactive concept hotspot detailing key mechanisms and conceptual architecture of {real_title}."
                                    },
                                    {
                                        "id": f"hs_{ch_num_int}_2",
                                        "label": "Practical Application",
                                        "tooltip_explanation": f"Real-world application and exam synthesis for {real_title}."
                                    }
                                ]
                            }

                        with open(target_file, 'w', encoding='utf-8') as tf:
                            json.dump(clean_ch_obj, tf, indent=2, ensure_ascii=False)

                        # Write or update manifest.json ensuring ALL 14 mandatory fields match backend SubjectRegistry contracts
                        mf_path = os.path.join(target_dir, 'manifest.json')
                        rel_src_file = fname
                        abs_src_file = s_path
                        src_hash = get_file_sha256(abs_src_file)
                        rel_json_path = s_path.replace('\\', '/').replace('Contents/', '')

                        u_match = re.search(r'-U(\d+)-', t_folder_name)
                        unit_n = int(u_match.group(1)) if u_match else 1
                        u_tag = f"U{str(unit_n).zfill(2)}"

                        mf_data = {
                            "grade": grade_num,
                            "subject": canon_subj,
                            "book": book_id,
                            "part": book_part,
                            "unit": u_tag,
                            "chapter_id": t_folder_name,
                            "chapter_number": ch_num_int,
                            "chapter_title": real_title,
                            "unit_number": unit_n,
                            "unit_title": f"Unit {unit_n}: {real_title}",
                            "source_files": [rel_src_file],
                            "source_json_paths": [rel_json_path],
                            "source_hashes": {
                                rel_json_path: src_hash
                            },
                            "source_identity": {
                                "grade": grade_num,
                                "subject": canon_subj,
                                "book": book_id,
                                "part": book_part,
                                "unit": u_tag,
                                "chapter_id": t_folder_name
                            },
                            "video_url": f"https://notebooklm.link.google/v{grade_num}{s_code.lower()}{ch_num_str}",
                            "image_asset": {
                                "title": f"{real_title} Concept Diagram",
                                "asset_url": f"/assets/images/ch{ch_num_str}_concept_map.png",
                                "url": f"/assets/images/ch{ch_num_str}_concept_map.png",
                                "filename": f"ch{ch_num_str}_concept_map.png"
                            }
                        }
                        with open(mf_path, 'w', encoding='utf-8') as mf_f:
                            json.dump(mf_data, mf_f, indent=2, ensure_ascii=False)

                        ingested_modules += 1

        except Exception as e:
            print(f"Error ingesting {s_path}: {e}")

    # Write updated ledger to disk
    with open(CACHE_LEDGER_PATH, 'w', encoding='utf-8') as f:
        json.dump(new_ledger, f, indent=2)

    print(f"✅ Ingested {ingested_modules:,} modules from modified source file(s)!")

if __name__ == '__main__':
    process_all_contents()
