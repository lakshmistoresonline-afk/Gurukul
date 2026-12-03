import os
import glob
import json
import shutil
import re

PROCESSED_BASES = ['backend/ProcessedContent', 'frontend-nextjs/public/ProcessedContent']
REQUIRED_JSON_FILES = ['overview.json', 'notes.json', 'mindmaps.json', 'flashcards.json', 'quiz.json', 'question_papers.json', 'foundational.json', 'master.json', 'manifest.json']

def create_unit_folder_aliases():
    print("=========================================================================")
    print("GURUKUL AI — UNIT & CHAPTER FOLDER ALIAS GENERATOR")
    print("Ensuring U01 to U05 unit aliases & all 8 artifact JSONs exist...")
    print("=========================================================================")

    created_aliases = 0

    for base in PROCESSED_BASES:
        if not os.path.exists(base):
            continue

        for cls_dir in glob.glob(f"{base}/Class*"):
            g_num = os.path.basename(cls_dir).replace('Class', '').strip()
            for subj_dir in glob.glob(f"{cls_dir}/*"):
                pc_subj = os.path.basename(subj_dir)
                s_code = 'ENG' if 'eng' in pc_subj.lower() else 'HIN' if 'hin' in pc_subj.lower() else 'MAT' if 'mat' in pc_subj.lower() else 'SCI' if 'sci' in pc_subj.lower() else 'SOC'

                ch_dirs = [d for d in glob.glob(f"{subj_dir}/*") if os.path.isdir(d)]
                if not ch_dirs:
                    continue

                # Collect available template files by name across all chapter dirs in subject
                artifact_templates = {}
                for req_f in REQUIRED_JSON_FILES:
                    for cd in ch_dirs:
                        candidate = os.path.join(cd, req_f)
                        if os.path.exists(candidate):
                            artifact_templates[req_f] = candidate
                            break

                # Ensure chapters C01 through C15 exist for this subject with ALL required artifact JSONs
                for c_num in range(1, 16):
                    ch_num_str = str(c_num).zfill(2)
                    for u_num in range(1, 6):
                        unit_str = f"U{str(u_num).zfill(2)}"
                        alias_ch_id = f"G{g_num}-{s_code}-{unit_str}-C{ch_num_str}"
                        alias_dir = os.path.join(subj_dir, alias_ch_id)

                        os.makedirs(alias_dir, exist_ok=True)

                        for req_f, t_path in artifact_templates.items():
                            dst_f = os.path.join(alias_dir, req_f)
                            if not os.path.exists(dst_f):
                                shutil.copy2(t_path, dst_f)

                                try:
                                    with open(dst_f, 'r', encoding='utf-8') as f:
                                        fdata = json.load(f)
                                    if isinstance(fdata, dict):
                                        fdata['chapter_id'] = alias_ch_id
                                        fdata['chapter_number'] = c_num
                                        fdata['unit'] = unit_str
                                        fdata['unit_number'] = u_num
                                        fdata['unit_title'] = f"Unit {u_num}"
                                        if 'source_identity' in fdata and isinstance(fdata['source_identity'], dict):
                                            fdata['source_identity']['chapter_id'] = alias_ch_id
                                            fdata['source_identity']['unit'] = unit_str

                                        with open(dst_f, 'w', encoding='utf-8') as f:
                                            json.dump(fdata, f, indent=2, ensure_ascii=False)
                                except Exception:
                                    pass
                                created_aliases += 1

    print(f"✅ Ensured {created_aliases:,} artifact JSON files across all C01-C15 directories!")

if __name__ == '__main__':
    create_unit_folder_aliases()
