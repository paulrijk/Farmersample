#!/usr/bin/env python3
"""Lists screen texts that have no Sinhala translation yet. Run from web/:  python3 tools/check-i18n.py"""
import glob, json, re, sys

si = open('shared/i18n.si.ts', encoding='utf-8').read()
have = set(json.loads(m.group(1)) for m in re.finditer(r'^  ("(?:[^"\\]|\\.)*"): ', si, re.M))
# Not translated on purpose: brand, currency codes, delivery terms, example grades, internal codes.
skip = {'FarmerSample.com', 'EUR', 'USD', 'CIF Barcelona', 'CIF Hamburg', 'CIF Rotterdam', 'FOB Colombo',
        '550 g/L, Alba, C5…', 'locked_out', 'PendingReview', 'Composite'}
keys = set()
for f in glob.glob('projects/*/src/app/**/*.ts', recursive=True):
    s = open(f, encoding='utf-8').read()
    for m in re.finditer(r"\(([^{}]*?\? '[^'\n]+'\s*: '[^'\n]+')\)\s*\|\s*t\b", s):
        keys.update(re.findall(r"'([^'\n]+)'", m.group(1))[-2:])
    keys.update(m.group(1) for m in re.finditer(r"'([^'\n]+)'\s*\)?\s*\|\s*t\b", s))
    for call in re.finditer(r"\btr\((.*?)\)\s*[;),]", s):
        keys.update(k for k in re.findall(r"'([^'\n]+)'", call.group(1)) if ' ' in k)
    keys.update(m.group(1) for m in re.finditer(r"\['\w+', '([^'\n]+)'\]", s))
missing = sorted(k for k in keys if re.search('[A-Za-z]{2}', k) and k not in have and k not in skip)
for k in missing:
    print('missing:', k)
print(f'{len(keys)} texts, {len(missing)} without Sinhala')
sys.exit(1 if missing else 0)
