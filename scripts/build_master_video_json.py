import glob
import json
import os
import re

def build_master_video_map():
    files = glob.glob('Contents/**/video_links*.json', recursive=True) + glob.glob('Contents/**/studio_video_links*.json', recursive=True)
    master_vmap = {}

    for f in files:
        try:
            norm_f = f.replace('\\', '/')
            cls_m = re.search(r'Class\s*(\d+)', norm_f, re.IGNORECASE)
            if not cls_m: continue
            grade_num = cls_m.group(1)

            f_lower = norm_f.lower()
            if 'math' in f_lower: s_code = 'MAT'
            elif 'social' in f_lower or 'soc' in f_lower: s_code = 'SOC'
            elif 'eng' in f_lower: s_code = 'ENG'
            elif 'hin' in f_lower: s_code = 'HIN'
            elif 'sci' in f_lower: s_code = 'SCI'
            else: s_code = 'GEN'

            with open(f, 'r', encoding='utf-8', errors='ignore') as fp:
                data = json.load(fp)
            sdata = data.get('source_data', data)
            chs = sdata.get('chapters') if isinstance(sdata, dict) else sdata
            if isinstance(chs, list):
                for ch in chs:
                    if isinstance(ch, dict):
                        v_link = ch.get('video_link') or ch.get('video_url')
                        c_num = ch.get('chapter_number') or ch.get('chapter') or ch.get('chapter_num')
                        if c_num and v_link and 'notebooklm.link.google/' in str(v_link):
                            ch_str = str(int(c_num)).zfill(2)
                            for u_num in range(1, 6):
                                u_str = f'U{str(u_num).zfill(2)}'
                                key = f'G{grade_num}-{s_code}-{u_str}-C{ch_str}'
                                master_vmap[key] = str(v_link).strip()
        except Exception:
            pass

    print(f"✅ Generated {len(master_vmap)} master video map keys.")
    out_path = 'frontend-nextjs/src/lib/masterVideoLinks.json'
    with open(out_path, 'w', encoding='utf-8') as out:
        json.dump(master_vmap, out, indent=2)
    print(f"✅ Saved {out_path} successfully.")

if __name__ == '__main__':
    build_master_video_map()
