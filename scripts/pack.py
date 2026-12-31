"""Package only the named offline deliverables. No working directory traversal."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

parser = ArgumentParser(description=__doc__)
parser.add_argument("--release", action="store_true", help="also verify demos and write SHA256SUMS.txt")
args = parser.parse_args()

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
FILES = {
    "START-HERE.txt": ROOT / "notes" / "start-here.txt",
    "TapPostcard.html": DIST / "TapPostcard.html",
    "LICENSE": ROOT / "LICENSE",
    "OFL.txt": ROOT / "art" / "OFL.txt",
}
TOPICS = ("photo", "call", "type", "alarm", "weather", "bus", "camera", "favorite")
for lang in ("zh", "en"):
    FILES[f"{lang}/handbook.pdf"] = ROOT / "media" / "post" / f"handbook-{lang}.pdf"
    FILES[f"{lang}/safety.pdf"] = DIST / "kit" / f"safety-{lang}.pdf"
    FILES[f"{lang}/outing.pdf"] = DIST / "kit" / f"outing-{lang}.pdf"
    FILES[f"{lang}/classroom.pdf"] = DIST / "kit" / f"classroom-{lang}.pdf"
    FILES[f"{lang}/lesson-cards.pdf"] = ROOT / "media" / "post" / f"lesson-cards-{lang}.pdf"
    FILES[f"{lang}/sunflower.png"] = ROOT / "media" / "post" / f"sunflower-{lang}.png"
    for name in TOPICS:
        FILES[f"{lang}/{name}.gif"] = ROOT / "examples" / lang / f"{name}.gif"
    for name in TOPICS + ("classroom", "outing", "plan"):
        FILES[f"{lang}/{name}.png"] = ROOT / "examples" / lang / f"{name}.png"

for path in FILES.values():
    if path.is_symlink() or not path.resolve().is_relative_to(ROOT) or not path.stat().st_size:
        raise ValueError(path.name)

out = DIST / "TapPostcard-kit.zip"
with ZipFile(out, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
    for name, path in FILES.items():
        archive.write(path, name)

with ZipFile(out) as archive:
    assert archive.testzip() is None
    assert set(archive.namelist()) == set(FILES)
    for name, path in FILES.items():
        assert archive.read(name) == path.read_bytes()
    print(f"{out.name} contains {len(FILES)} verified files.")

if args.release:
    assets = [FILES["TapPostcard.html"], out]
    for lang in ("zh", "en"):
        assets.extend([
            FILES[f"{lang}/handbook.pdf"],
            FILES[f"{lang}/classroom.pdf"],
            FILES[f"{lang}/outing.pdf"],
            FILES[f"{lang}/safety.pdf"],
            DIST / f"TapPostcard-demo-{lang}.mp4",
        ])
    if len({item.name for item in assets}) != len(assets):
        raise ValueError("Release asset names must be unique.")
    lines = []
    for item in sorted(assets, key=lambda p: p.name):
        if item.is_symlink() or not item.resolve().is_relative_to(ROOT) or not item.stat().st_size:
            raise ValueError(item.name)
        lines.append(f"{sha256(item.read_bytes()).hexdigest()}  {item.name}\n")
    (DIST / "SHA256SUMS.txt").write_bytes("".join(lines).encode("ascii"))
    print(f"Wrote checksums for {len(assets)} release files.")
