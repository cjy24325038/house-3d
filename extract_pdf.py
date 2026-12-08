import sys
import pdfplumber

path = sys.argv[1]
out = sys.argv[2]
with pdfplumber.open(path) as pdf:
    parts = []
    for i, page in enumerate(pdf.pages):
        parts.append(f"\n===== PAGE {i+1} =====\n")
        parts.append(page.extract_text() or "")
        tables = page.extract_tables()
        for j, table in enumerate(tables):
            parts.append(f"\n--- TABLE {j+1} ---\n")
            for row in table:
                parts.append(" | ".join(str(c) if c is not None else "" for c in row) + "\n")
with open(out, "w", encoding="utf-8") as f:
    f.write("".join(parts))
print("done", len(pdf.pages) if False else "")
