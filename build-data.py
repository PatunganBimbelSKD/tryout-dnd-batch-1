from pathlib import Path
import json

ROOT = Path(__file__).parent

# Paket 1 (Pretest)
questions = json.loads((ROOT / 'questions.json').read_text(encoding='utf-8'))
visuals = json.loads((ROOT / 'visuals.json').read_text(encoding='utf-8'))
answer_data = json.loads((ROOT / 'answers.json').read_text(encoding='utf-8'))
(ROOT / 'data.js').write_text(
    'window.SKD_QUESTIONS = ' + json.dumps(questions, ensure_ascii=False, separators=(',', ':')) + ';\n' +
    'window.SKD_VISUALS = ' + json.dumps(visuals, ensure_ascii=False, separators=(',', ':')) + ';\n',
    encoding='utf-8'
)
(ROOT / 'answer-data.js').write_text(
    'window.SKD_ANSWER_DATA = ' + json.dumps(answer_data, ensure_ascii=False, separators=(',', ':')) + ';\n',
    encoding='utf-8'
)

# Paket 2 (Try Out 2)
if (ROOT / 'to2-questions.json').exists():
    q2 = json.loads((ROOT / 'to2-questions.json').read_text(encoding='utf-8'))
    v2 = json.loads((ROOT / 'to2-visuals.json').read_text(encoding='utf-8'))
    a2 = json.loads((ROOT / 'to2-answers.json').read_text(encoding='utf-8'))
    (ROOT / 'to2-data.js').write_text(
        'window.SKD_TO2_QUESTIONS = ' + json.dumps(q2, ensure_ascii=False, separators=(',', ':')) + ';\n' +
        'window.SKD_TO2_VISUALS = ' + json.dumps(v2, ensure_ascii=False, separators=(',', ':')) + ';\n',
        encoding='utf-8'
    )
    (ROOT / 'to2-answer-data.js').write_text(
        'window.SKD_TO2_ANSWER_DATA = ' + json.dumps(a2, ensure_ascii=False, separators=(',', ':')) + ';\n',
        encoding='utf-8'
    )
    print(f'Paket 2 selesai: {len(q2)} soal, {len(v2)} ilustrasi, {len(a2["answers"])} kunci/pembahasan.')

print(f'Paket 1 selesai: {len(questions)} soal, {len(visuals)} ilustrasi, {len(answer_data["answers"])} kunci/pembahasan.')
