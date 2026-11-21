"""Build the on-page CV in cv.html from private/CV.docx.

Run from the portfolio folder after replacing the CV:

    python tools/build_cv_page.py
    python tools/encrypt_cv.py

The phone number is left off the public page. It stays in the approved download.
"""
import html
import re
from pathlib import Path

import docx

SITE = Path(__file__).resolve().parents[1]
SOURCE = SITE / "private" / "CV.docx"
PAGE = SITE / "cv.html"
START, END = "<!-- CV:START -->", "<!-- CV:END -->"
PHONE = re.compile(r"\s*\|?\s*\+?\d[\d\s()-]{8,}\d\s*(?=\|)")


def e(text):
    return html.escape(re.sub(r"[  ]+", " ", text).strip(), quote=False)


def is_list(p):
    return p._p.pPr is not None and p._p.pPr.numPr is not None


def is_bold(p):
    runs = [r for r in p.runs if r.text.strip()]
    return bool(runs) and all(r.bold for r in runs)


def list_item(text):
    if ": " in text[:48]:
        label, rest = text.split(": ", 1)
        return f"<li><strong>{e(label)}:</strong> {e(rest)}</li>"
    return f"<li>{e(text)}</li>"


def build():
    paragraphs = [p for p in docx.Document(SOURCE).paragraphs if p.text.strip()]
    name, contact = paragraphs[0].text, PHONE.sub(" ", paragraphs[1].text)
    contact = " · ".join(e(x) for x in contact.split("|") if x.strip())
    out = [f'<header class="cv-head"><h1>{e(name.title())}</h1><p>{contact}</p></header>']
    in_section, in_list, section = False, False, ""

    def close_list():
        nonlocal in_list
        if in_list:
            out.append("</ul>")
            in_list = False

    for p in paragraphs[2:]:
        text = p.text.strip()
        if is_bold(p) and text.upper() == text and "\t" not in text:
            close_list()
            if in_section:
                out.append("</section>")
            section = text
            out.append(f"<section><h2>{e(text.title().replace('Ai ', 'AI '))}</h2>")
            in_section = True
        elif is_list(p):
            if not in_list:
                out.append('<ul class="cv-tags">' if section == "SOFT SKILLS" else "<ul>")
                in_list = True
            if "\t" in text:
                left, right = re.split(r"\s*\t[\s\t]*", text, maxsplit=1)
                out.append(f'<li class="cv-row"><span>{e(left)}</span><time>{e(right)}</time></li>')
            else:
                out.append(list_item(text))
        else:
            close_list()
            if "\t" in text:
                left, right = re.split(r"\s*\t[\s\t]*", text, maxsplit=1)
                out.append(f'<div class="cv-role"><h3>{e(left)}</h3><time>{e(right)}</time></div>')
            elif is_bold(p) or (out and "cv-role" in out[-1]):
                out.append(f'<p class="cv-org">{e(text)}</p>')
            else:
                out.append(f"<p>{e(text)}</p>")
    close_list()
    if in_section:
        out.append("</section>")
    return "\n".join(out)


def main():
    page = PAGE.read_text(encoding="utf-8")
    assert START in page and END in page
    before, rest = page.split(START)
    _, after = rest.split(END)
    body = build()
    assert not re.search(r"7349|\+44", body), "phone number must stay off the public page"
    PAGE.write_text(f"{before}{START}\n{body}\n{END}{after}", encoding="utf-8", newline="\n")
    print(f"Built CV page: {body.count('<section>')} sections")


if __name__ == "__main__":
    main()
