import os
import json
import shutil
from pathlib import Path

src_root = Path(r'C:\Users\srina\Downloads\Gurukul\Contents\Contents')
dest_root = Path('Contents/content')

print("=========================================================================")
print("GURUKUL AI — COPYING & INGESTING STUDIO_VIDEO_LINKS_NOTEBOOK.JSON FILES")
print("=========================================================================")

copied_files = 0
failed_files = 0

if not src_root.exists():
    print(f"❌ Error: Source directory does not exist: {src_root}")
else:
    for root, dirs, files in os.walk(src_root):
        for fname in files:
            if fname == 'studio_video_links_notebook.json' or 'video_links_notebook' in fname:
                src_path = Path(root) / fname

                # Determine relative Class and Subject path
                rel_parts = src_path.relative_to(src_root).parts
                if len(rel_parts) >= 2:
                    cls_name = rel_parts[0] # e.g. Class 5
                    subj_name = rel_parts[1] # e.g. English

                    target_dir = dest_root / cls_name / subj_name / 'Source Files'
                    os.makedirs(target_dir, exist_ok=True)

                    target_file = target_dir / 'studio_video_links_notebook.json'
                    try:
                        shutil.copy2(src_path, target_file)
                        print(f"  ✅ Copied: {cls_name} / {subj_name} -> {target_file}")
                        copied_files += 1
                    except Exception as e:
                        print(f"  ❌ Failed copying {src_path}: {e}")
                        failed_files += 1

print(f"\n✨ Successfully copied {copied_files:,} studio_video_links_notebook.json file(s)!")
print("=========================================================================")
