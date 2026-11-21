"""Copy the Freezy Stores site into this portfolio for publishing.

The source repository stays private. Run from the portfolio folder after
changing the Freezy Stores site:

    python tools/sync_multistore.py
"""
import re
import shutil
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
NAME = "Multistore-data-analysis-with-excel"
SOURCE = SITE.parent / NAME
OUTPUT = SITE / NAME
PUBLIC_URL = f"https://freezyhub.github.io/{NAME}/"
PRIVATE_URL = f"https://github.com/Freezyhub/{NAME}"
WORKBOOK = "Freezy_Stores_2022_Performance.xlsx"
REPORT = "Freezy_Stores_2022_Board_Report.docx"


def edit(path, change):
    text = path.read_text(encoding="utf-8")
    updated = change(text)
    assert updated != text, path
    path.write_text(updated, encoding="utf-8", newline="\n")


def main():
    assert OUTPUT.parent == SITE and OUTPUT.name == NAME
    if OUTPUT.exists():
        shutil.rmtree(OUTPUT)
    shutil.copytree(SOURCE / "docs", OUTPUT, ignore=shutil.ignore_patterns("404.html", ".nojekyll"))
    (OUTPUT / "files").mkdir()
    shutil.copy2(SOURCE / WORKBOOK, OUTPUT / "files" / WORKBOOK)
    shutil.copy2(SOURCE / "reports" / REPORT, OUTPUT / "files" / REPORT)

    edit(OUTPUT / "assets/js/core.js", lambda t: t.replace(f'repoUrl: "{PRIVATE_URL}"', 'repoUrl: "https://github.com/Freezyhub"').replace('">Source code</a>', '">GitHub</a>'))
    edit(OUTPUT / "assets/js/data.js", lambda t: t.replace(PRIVATE_URL, PUBLIC_URL.rstrip("/")))

    def data_page(t):
        t = t.replace(f"{PRIVATE_URL}/raw/main/{WORKBOOK}", f"files/{WORKBOOK}")
        t = t.replace(f"{PRIVATE_URL}/raw/main/reports/{REPORT}", f"files/{REPORT}")
        t, removed = re.subn(r'[ \t]*<a class="export-btn" href="' + re.escape(PRIVATE_URL) + r'/tree/main/scripts".*?</a>\n', "", t, count=1, flags=re.S)
        assert removed == 1
        return t

    edit(OUTPUT / "data.html", data_page)
    edit(OUTPUT / "recommendations.html", lambda t: t.replace(f"{PRIVATE_URL}/blob/main/reports/{REPORT}", f"files/{REPORT}"))
    print(f"Copied {sum(1 for f in OUTPUT.rglob('*') if f.is_file())} files to {NAME}/")


if __name__ == "__main__":
    main()
