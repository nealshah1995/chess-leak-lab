#!/usr/bin/env python3
"""Assemble public/index.html from src/. Run from anywhere: python3 build.py"""
import os, re
R = os.path.dirname(os.path.abspath(__file__))
rd = lambda *p: open(os.path.join(R, *p), encoding='utf-8').read()

body = rd('src', 'body.html')

# Board styles: Chessground's CSS with the square colours swapped for variables
brown = rd('vendor', 'chessground.brown.css')
brown = re.sub(r'/\*\* Colored board squares.*?\}\n', '', brown, flags=re.S)
brown = brown.replace('rgba(72, 72, 72, 0.8)', 'var(--sqD)').replace('rgba(255, 255, 255, 0.8)', 'var(--sqL)')
css = rd('vendor', 'chessground.base.css') + brown + rd('vendor', 'chessground.cburnett.css')
body = body.replace('/*@CGCSS@*/', css)

# Script parts, in load order. All of them share one { } block, so the order matters.
ORDER = ['00_pre', '00b_openings', '01_board', '02_settings', '02b_store', '03_PGN_parsing',
         '04_fetching', '05_engine', '06_derivation', '07_report_computation', '08_rendering',
         '09_training', '10_skill_profile', '11_game_reports', '12_opening_sparring',
         '13_daily_session', '13b_repertoire', '13c_videos', '13d_home', '13e_ui', '13f_lab',
         '13g_tactics', '13h_openx', '13i_improve', '13j_openex', '13k_extras', '13l_engines', '13m_cloud', '13n_stats', '13o_patterns','13p_admin',
         '14_navigation_and_actions']
js = rd('src', 'rep.js') + '\n' + ''.join(rd('src', 'parts', o + '.js') for o in ORDER)

out = body + '<script>' + rd('vendor', 'vendor.js') + '</script>\n<script>\n{\n' + js + '}\n</script>\n</body></html>\n'
os.makedirs(os.path.join(R, 'public'), exist_ok=True)
open(os.path.join(R, 'public', 'index.html'), 'w', encoding='utf-8').write(out)
print('public/index.html', len(out), 'characters')
