#!/usr/bin/env python3
"""Compare deployed rebuild assets with the exact build checked by this job."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from urllib.parse import quote, urljoin, urlsplit

DEFAULT_BASE = "https://adigunfreedoceditor.hephzibahbehulah.com/rebuild/"


def fetch_bytes(url: str) -> bytes:
    result = subprocess.run(
        ["curl", "--fail", "--silent", "--show-error", "--location", "--compressed",
         "--proto", "=https", "--proto-redir", "=https", "--max-time", "20",
         "--retry", "2", "--retry-delay", "1", "--retry-all-errors", url],
        check=True, capture_output=True, timeout=70,
    )
    return result.stdout


def verify_assets(build_dir: Path, asset_base: str = DEFAULT_BASE, fetch=None) -> dict:
    parsed = urlsplit(asset_base)
    if (parsed.scheme != "https" or not parsed.hostname or parsed.username
            or parsed.password or parsed.query or parsed.fragment):
        raise ValueError("The asset base must be an HTTPS URL without credentials, query or fragment.")
    build_dir = Path(build_dir).resolve(strict=True)
    asset_dir = build_dir / "assets"
    if not asset_dir.is_dir():
        raise ValueError("The build has no assets directory.")
    entries = sorted(asset_dir.rglob("*"))
    if any(path.is_symlink() for path in entries):
        raise ValueError("Build asset symlinks are not accepted.")
    files = [path for path in entries if path.is_file()]
    if not files or not {".js", ".css"}.issubset({path.suffix for path in files}):
        raise ValueError("A compiled JavaScript and CSS build is required.")
    read = fetch or fetch_bytes
    verified = []
    for path in files:
        relative = path.relative_to(build_dir).as_posix()
        expected = path.read_bytes()
        url = urljoin(asset_base.rstrip("/") + "/", quote(relative, safe="/"))
        actual = read(url)
        if actual != expected:
            raise ValueError("Deployed asset differs from the checked build: " + relative)
        verified.append({"path": relative, "bytes": len(expected),
                         "sha256": hashlib.sha256(expected).hexdigest()})
    return {"assetBase": asset_base, "assetCount": len(verified), "assets": verified,
            "scope": "Exact build asset bytes. The preceding deployment check verifies release identity and entry routes."}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--build-dir", required=True, type=Path)
    parser.add_argument("--asset-base", default=DEFAULT_BASE)
    args = parser.parse_args()
    try:
        report = verify_assets(args.build_dir, args.asset_base)
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        print("Build asset verification failed: " + str(error), file=sys.stderr)
        return 1
    print(json.dumps(report, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
