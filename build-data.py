from pathlib import Path
import json

ROOT = Path(__file__).parent

def build_package(q_file, v_file, a_file, out_data, out_ans, prefix):
    questions = json.loads((ROOT / q_file).read_text(encoding='utf-8'))
    visuals = json.loads((ROOT / v_file).read_text(encoding='utf-8'))
    answer_data = json.loads((ROOT / a_file).read_text(encoding='utf-8'))
    (ROOT / out_data).write_text(
        f'window.{prefix}QUESTIONS = ' + json.dumps(questions, ensure_ascii=False, separators=(',', ':')) + ';\n' +
        f'window.{prefix}VISUALS = ' + json.dumps(visuals, ensure_ascii=False, separators=(',', ':')) + ';\n',
        encoding='utf-8'
    )
    (ROOT / out_ans).write_text(
        f'window.{prefix}ANSWER_DATA = ' + json.dumps(answer_data, ensure_ascii=False, separators=(',', ':')) + ';\n',
        encoding='utf-8'
    )
    print(f'Selesai [{out_data}]: {len(questions)} soal, {len(visuals)} ilustrasi, {len(answer_data["answers"])} kunci/pembahasan.')

build_package('questions.json', 'visuals.json', 'answers.json', 'data.js', 'answer-data.js', 'SKD_')
build_package('to2-questions.json', 'to2-visuals.json', 'to2-answers.json', 'to2-data.js', 'to2-answer-data.js', 'SKD_TO2_')
