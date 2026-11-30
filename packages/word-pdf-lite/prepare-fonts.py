"""Prepare same-origin font assets. Usage: python3 prepare-fonts.py OUTPUT [CJK Thai ...]."""
import argparse
import io
import json
import os
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import urlopen

from fontTools.ttLib import TTFont


NOTO = "https://raw.githubusercontent.com/notofonts/noto-fonts/ffebf8c1ee449e544955a7e813c54f9b73848eac"
CJK = "https://raw.githubusercontent.com/notofonts/noto-cjk/f8d157532fbfaeda587e826d4cd5b21a49186f7c/Sans"
SCRIPTS = (
    "Latin Arabic Hebrew Devanagari Thai Bengali Tamil Telugu Kannada Malayalam "
    "Gujarati Gurmukhi Khmer Myanmar Lao Sinhala Ethiopic Georgian Armenian Symbols2"
).split()


def write(path, data):
    with NamedTemporaryFile(dir=path.parent, delete=False) as temp:
        temp.write(data)
        os.chmod(temp.name, 0o644)
    os.replace(temp.name, path)


def download(url):
    with urlopen(url, timeout=90) as response:
        return response.read()


def compress_ranges(points):
    ranges = []
    for point in sorted(points):
        if ranges and point == ranges[-1][1] + 1:
            ranges[-1][1] = point
        else:
            ranges.append([point, point])
    return ranges


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("scripts", nargs="*", help="Default: CJK and " + " ".join(SCRIPTS))
    args = parser.parse_args()
    scripts = list(dict.fromkeys(args.scripts or ["CJK", *SCRIPTS]))
    unknown = set(scripts) - set(["CJK", *SCRIPTS])
    if unknown:
        parser.error(f"Unknown font(s): {', '.join(sorted(unknown))}")
    args.output.mkdir(parents=True, exist_ok=True)
    entries = []
    for script in scripts:
        if script == "CJK":
            name = "NotoSansCJKsc-Regular.otf"
            url = f"{CJK}/OTF/SimplifiedChinese/{name}"
        else:
            family = "NotoSans" + ("" if script == "Latin" else script)
            name = f"{family}-Regular.ttf"
            url = f"{NOTO}/hinted/ttf/{family}/{name}"
        data = download(url)
        with TTFont(io.BytesIO(data)) as font:
            ranges = compress_ranges(font.getBestCmap())
        write(args.output / name, data)
        entries.append({"file": name, "bytes": len(data), "ranges": ranges})
    if "CJK" in scripts:
        write(args.output / "OFL-CJK.txt", download(f"{CJK}/LICENSE"))
    if any(s != "CJK" for s in scripts):
        write(args.output / "OFL-Noto.txt", download(f"{NOTO}/LICENSE"))
    write(args.output / "index.json", json.dumps(entries, separators=(",", ":")).encode())
    print(f"Prepared {len(entries)} fonts in {args.output}")


if __name__ == "__main__":
    main()
