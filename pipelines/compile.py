"""Compile the pilot's editorial records into a deterministic web release."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GRADES = {"mixed": 6, "compare": 7, "add": 8}
FIELDS = set("id title objective example error probe support activity instruction".split())


def compile_records(records):
    index = {}
    for row in records:
        if set(row) != FIELDS | {"grade", "requires"} or not all(
            isinstance(row[k], str) and row[k].strip() for k in FIELDS
        ):
            raise ValueError("Invalid concept fields")
        key = row["id"]
        grade = row["grade"]
        if key in index or key not in GRADES or grade != GRADES[key]:
            raise ValueError("Duplicate or unsupported concept")
        if not isinstance(row["requires"], list) or any(
            dep not in GRADES or GRADES[dep] >= grade for dep in row["requires"]
        ):
            raise ValueError("Invalid pilot sequence")
        index[key] = dict(row, source=f"https://curriculum.gov.bc.ca/curriculum/mathematics/{grade}/core")
    if index.keys() != GRADES.keys():
        raise ValueError("Incomplete pilot")
    return [index[key] for key in GRADES]


if __name__ == "__main__":
    rows = compile_records(json.loads((ROOT / "data/fractions.json").read_text()))
    (ROOT / "apps/web/generated.json").write_text(json.dumps(rows, indent=2) + "\n")
