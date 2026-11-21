"""Encrypt the private CV for the website.

Put the new CV in private/ as CV.docx, then run from the portfolio folder:

    pip install cryptography
    python tools/encrypt_cv.py

Only assets/cv/cv.enc is published. private/ and the key file stay off GitHub.
"""
import hashlib
import json
import os
from pathlib import Path

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

SITE = Path(__file__).resolve().parents[1]
SOURCE = SITE / "private" / "CV.docx"
KEY_FILE = SITE.parent / "PRIVATE-bookstore-approval-key.json"
OUTPUT = SITE / "assets" / "cv" / "cv.enc"


def main() -> None:
    private_key = json.loads(KEY_FILE.read_text(encoding="utf-8"))["d"]
    key = hashlib.sha256(f"freezyhub-cv-v1:{private_key}".encode()).digest()
    nonce = os.urandom(12)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_bytes(nonce + AESGCM(key).encrypt(nonce, SOURCE.read_bytes(), None))
    print(f"Encrypted {SOURCE.name} to {OUTPUT.relative_to(SITE)} ({OUTPUT.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
