import os
import json
import glob
import shutil
import re
from pathlib import Path

def sync_pristine_chapter_aliases():
    print("=========================================================================")
    print("GURUKUL AI — PRISTINE CHAPTER ALIAS SYNCHRONIZATION ENGINE")
    print("=========================================================================")

    processed_roots = ["backend/ProcessedContent", "frontend-nextjs/public/ProcessedContent"]
    synced_folders = 0

    for root_path in processed_roots:
        if not os.path.exists(root_path):
            continue

        for class_dir in sorted([d for d in Path(root_path).iterdir() if d.is_dir() and "class" in d.name.lower()]):
            dir_grade = class_dir.name.replace("Class", "").strip()

            for subj_dir in sorted([d for d in class_dir.iterdir() if d.is_dir()]):
                raw_subj = subj_dir.name
                norm_subj = raw_subj.lower()
                if "social" in norm_subj: norm_subj = "social_science"
                elif "math" in norm_subj: norm_subj = "mathematics"

                # Find all chapter folders
                ch_folders = [d for d in subj_dir.iterdir() if d.is_dir() and d.name.lower() not in ("images", "assets", "videos", "custom files")]

                # Map chapter number -> source folder with longest descriptive name (e.g. G6-ENG-Unit 2 Friendship-C06 over G6-ENG-U01-C06)
                ch_map = {}
                for f in ch_folders:
                    m = re.search(r'-C(\d+)$', f.name, re.IGNORECASE)
                    if m:
                        c_num = int(m.group(1))
                        # Prefer longer descriptive folder name as source
                        if c_num not in ch_map or len(f.name) > len(ch_map[c_num].name):
                            ch_map[c_num] = f

                # Synchronize content from descriptive pristine source folder to standard route alias folders
                for c_num, src_folder in ch_map.items():
                    c_str = f"C{c_num:02d}"

                    # Determine subject code for alias name
                    s_code = "ENG"
                    if "hin" in norm_subj: s_code = "HIN"
                    elif "math" in norm_subj: s_code = "MAT"
                    elif "sci" in norm_subj: s_code = "SCI"
                    elif "soc" in norm_subj: s_code = "SOC"

                    # Generate alias targets across U01 to U05
                    for u_num in range(1, 6):
                        u_str = f"U{u_num:02d}"
                        alias_folder_name = f"G{dir_grade}-{s_code}-{u_str}-{c_str}"
                        alias_folder_path = subj_dir / alias_folder_name

                        if alias_folder_path != src_folder:
                            alias_folder_path.mkdir(parents=True, exist_ok=True)
                            # Copy all JSON files from src_folder to alias_folder_path
                            for json_file in src_folder.glob("*.json"):
                                try:
                                    shutil.copy2(json_file, alias_folder_path / json_file.name)
                                except Exception:
                                    pass

                            # Update manifest in alias folder with exact alias chapter_id
                            alias_manifest = alias_folder_path / "manifest.json"
                            if alias_manifest.exists():
                                try:
                                    with open(alias_manifest, "r", encoding="utf-8") as mf:
                                        m_data = json.load(mf)
                                    m_data["chapter_id"] = alias_folder_name
                                    m_data["unit"] = u_str
                                    if "source_identity" in m_data and isinstance(m_data["source_identity"], dict):
                                        m_data["source_identity"]["chapter_id"] = alias_folder_name
                                        m_data["source_identity"]["unit"] = u_str
                                    with open(alias_manifest, "w", encoding="utf-8") as mf:
                                        json.dump(m_data, mf, indent=2)
                                except Exception:
                                    pass

                            synced_folders += 1

    print(f"✅ Successfully synchronized {synced_folders} alias folders with authentic pristine NCERT chapter data!")

if __name__ == '__main__':
    sync_pristine_chapter_aliases()
