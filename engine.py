#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
============================================================
 VIOLA — python-engine/engine.py
 Optional helper engine (NOT required to run the website).

 The website runs 100% offline by opening index.html.
 This module is a convenience toolkit you can run locally:

   python3 engine.py serve        -> local static server on :8000
   python3 engine.py stats        -> analyze exported backup JSON
   python3 engine.py new-backup   -> write a fresh backup skeleton

 Standard library only. No pip installs required.
============================================================
"""

import json
import os
import sys
import http.server
import socketserver
import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREFIX = "viola."


# ----------------------------------------------------------
# 1) Local static server (optional, for convenience only)
# ----------------------------------------------------------
def serve(port: int = 8000) -> None:
    os.chdir(ROOT)

    class Handler(http.server.SimpleHTTPRequestHandler):
        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

    with socketserver.TCPServer(("", port), Handler) as httpd:
        print(f"VIOLA is served at  http://localhost:{port}/")
        print("Press Ctrl+C to stop.")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.")


# ----------------------------------------------------------
# 2) Backup inspection
# ----------------------------------------------------------
def load_backup(path: str) -> dict:
    with open(path, "r", encoding="utf-8") as fh:
        data = json.load(fh)
    if not data.get("__viola"):
        raise ValueError("Not a VIOLA backup file.")
    return data


def stats(path: str) -> None:
    data = load_backup(path)
    payload = data.get("data", {})

    print("=" * 52)
    print(" VIOLA — BACKUP STATISTICS")
    print("=" * 52)
    print(f" Exported at : {data.get('exportedAt', '?')}")
    print(f" Version     : {data.get('version', '?')}")
    print("-" * 52)

    counts = {
        "letters": len(payload.get("letters", []) or []),
        "reasons": len(payload.get("reasons", []) or []),
        "memories": len(payload.get("memories", []) or []),
        "dreams": len(payload.get("dreams", []) or []),
        "gifts": len(payload.get("gifts", []) or []),
        "garden": len(payload.get("garden", []) or []),
        "secret": len(payload.get("secret", []) or []),
        "music": len(payload.get("music", []) or []),
    }
    for key, value in counts.items():
        print(f" {key:<10}: {value}")

    settings = payload.get("settings", {})
    print("-" * 52)
    print(f" Name        : {settings.get('name', '?')}")
    print(f" Start date  : {settings.get('startDate', '?')}")
    print(f" Theme       : {settings.get('theme', '?')}")
    print(f" Accent      : {settings.get('accent', '?')}")
    print("=" * 52)

    start = settings.get("startDate")
    if start:
        try:
            d0 = datetime.date.fromisoformat(start)
            days = (datetime.date.today() - d0).days
            print(f" Together for: {days} days  ({days / 365.25:.2f} years)")
        except ValueError:
            print(" Could not parse start date.")


# ----------------------------------------------------------
# 3) Fresh backup skeleton
# ----------------------------------------------------------
def new_backup(output: str = "viola-backup-new.json") -> None:
    data = {
        "__viola": True,
        "version": 1,
        "exportedAt": datetime.datetime.now().isoformat(),
        "data": {
            "settings": {
                "name": "ڤيولا",
                "startDate": datetime.date.today().isoformat(),
                "theme": "dark",
                "accent": "#c9a7ff",
                "musicEnabled": True,
                "effectsEnabled": True,
                "secretPassword": "violet",
            },
            "letters": [],
            "reasons": [],
            "memories": [],
            "dreams": [],
            "gifts": [],
            "garden": [],
            "secret": [],
            "music": [],
            "games": {},
        },
    }
    with open(output, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)
    print(f"Wrote {output}")


# ----------------------------------------------------------
# CLI
# ----------------------------------------------------------
def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 0

    cmd = argv[1].lower()

    if cmd == "serve":
        port = int(argv[2]) if len(argv) > 2 else 8000
        serve(port)
        return 0

    if cmd == "stats":
        if len(argv) < 3:
            print("Usage: python3 engine.py stats <backup.json>")
            return 1
        stats(argv[2])
        return 0

    if cmd == "new-backup":
        out = argv[2] if len(argv) > 2 else "viola-backup-new.json"
        new_backup(out)
        return 0

    print(f"Unknown command: {cmd}")
    print(__doc__)
    return 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))