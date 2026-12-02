"""Sync current top-level documents and fixture JSON; never recreate retired files.

No diagram, blueprint, mockup or reference directory is read or modified.
"""
import json
import re
from schema_contract import ROOT, DICTIONARY, dictionary, validate_data
from malaysia_data import DATA

NOTES = '### Physical implementation notes\n\nThe final dictionary contains 19 tables and 128 fields. Data Format is authoritative for identifiers: UID, ADD, CAT, MOD, PROD, WISH, CART, CTI, OFR, ORD, OIT, PAY, DLV, EVT, REV, CAS and NTF are followed by exactly four digits; revisions use CLR plus four digits. Field Size 8 is the maximum text capacity. Date / Time values use UTC, represented as YYYY-MM-DD HH:MM:SS. Decimal sizes specify precision and scale, not character counts; Boolean display size does not describe PostgreSQL storage bytes.\n\nDeclared DBML constraints define nullability, keys, uniqueness and row-local checks. Existing rules not superseded by the final dictionary are retained. Supplementary PostgreSQL indexes enforce one default address per user and unique current cart revisions. Cross-table ownership, eligible offer redemption, snapshot immutability, non-reuse of historical revisions, status transitions and inventory transactions remain application invariants.\n\nThe dictionary examples illustrate individual fields, not a transactionally consistent dataset. In particular, the password_encoded example is an illustrative substitution string, and case-subject examples must not all be populated in a single case: exactly one subject is selected by case_type. The generated Malaysia fixture provides complete related records and deliberately unusable placeholder credentials. Case states are OPEN, RESOLVED and WITHDRAWN; setting value types are INTEGER, DECIMAL and BOOLEAN.\n\n'


def main():
    validate_data(DATA)
    w = ROOT / 'codex_materials/docs'
    report_path = w / 'latest_report_mini_project.md'
    plan_path = w / 'latest_Project_Plan.md'
    report = report_path.read_text(encoding='utf-8')
    plan = plan_path.read_text(encoding='utf-8')
    body = '## **2.3.3 Data Dictionary**\n\n' + DICTIONARY.read_text(encoding='utf-8').strip() + '\n\n' + NOTES
    report, count = re.subn(
        r'(?ms)^## \*\*2\.3\.3 Data Dictionary\*\*[^\n]*\n.*?(?=^## 2\.3\.4|^# \*\*2\.4 )',
        lambda match: body + '\n', report)
    if count != 1:
        raise ValueError('Expected exactly one final report dictionary section')
    contract = dictionary()
    matched = set()
    lines = []
    for line in plan.splitlines():
        match = re.match(r'^\| \d+ \| \*\*(\w+) . D\d\*\* \|', line)
        if match:
            table = match[1]
            fields = contract[table]
            cells = line.split('|')
            cells[3] = ' ' + ', '.join(
                '`' + name + '`' + (' **PK**' if field['pk'] else '')
                for name, field in fields.items()) + ' '
            line = '|'.join(cells)
            matched.add(table)
        lines.append(line)
    if matched != set(contract):
        raise ValueError('Expected all 19 table summaries in latest project plan')
    plan = '\n'.join(lines) + '\n'
    samples = json.dumps({
        'description': 'Fictional Malaysia sample aligned to latest_Data_Dictionary.md; exact prefixes plus four digits; non-operational placeholder credentials',
        'tables': DATA,
    }, ensure_ascii=False, indent=2) + '\n'
    # Validate all inputs before any write; leave unrelated report/plan sections intact.
    for path, content in [(report_path, report), (plan_path, plan),
                          (ROOT / 'supabase/data_dictionary_samples.json', samples)]:
        if path.read_text(encoding='utf-8') != content:
            path.write_text(content, encoding='utf-8')
    print('Synchronized current report, latest project plan and fixture JSON')


if __name__ == '__main__':
    main()
