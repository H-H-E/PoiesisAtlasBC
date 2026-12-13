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


def compile_atlas():
    target = ROOT / "apps/web/public/atlas"
    target.mkdir(exist_ok=True, parents=True)
    math_ids = set()
    seen = set()
    for subject in ("math", "science", "ela", "socials"):
        pack = json.loads((ROOT / f"data/atlas/{subject}.json").read_text())
        ids = {n["id"] for n in pack["nodes"]}
        if pack["subject"] != subject or len(ids) != len(pack["nodes"]) or ids & seen:
            raise ValueError(f"Invalid identifiers in {subject}")
        if subject == "math":
            math_ids = ids
        seen.update(ids)
        for node in pack["nodes"]:
            if not node["sources"] or not all(s.startswith("https://curriculum.gov.bc.ca/") for s in node["sources"]):
                raise ValueError(node["id"])
            if not node["assessment"] or not node["grades"]:
                raise ValueError(node["id"])
        for edge in pack["edges"]:
            if edge["from"] not in ids or edge["to"] not in ids:
                raise ValueError(edge)
        (target / f"{subject}.json").write_text(json.dumps(pack, separators=(",", ":")))
    catalog = json.loads((ROOT / "packages/explained/content/curriculum-index.json").read_text())
    if any(key not in math_ids for unit in catalog["units"] for key in unit["sourceConceptIds"]):
        raise ValueError("Lesson catalogue and Atlas disagree")


if __name__ == "__main__":
    rows = compile_records(json.loads((ROOT / "data/fractions.json").read_text()))
    (ROOT / "apps/web/generated.json").write_text(json.dumps(rows, indent=2) + "\n")
    compile_atlas()
