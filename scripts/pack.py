"""Package only the named offline deliverables. No working directory traversal."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
FILES = {
    "START-HERE.txt": ROOT / "notes" / "start-here.txt",
    "TapPostcard.html": DIST / "TapPostcard.html",
    "LICENSE": ROOT / "LICENSE",
    "OFL.txt": ROOT / "art" / "OFL.txt",
}
for lang in ("zh", "en"):
    FILES[f"{lang}/classroom.pdf"] = DIST / "kit" / f"classroom-{lang}.pdf"
    FILES[f"{lang}/lesson-cards.pdf"] = ROOT / "media" / "post" / f"lesson-cards-{lang}.pdf"
    FILES[f"{lang}/sunflower.png"] = ROOT / "media" / "post" / f"sunflower-{lang}.png"
    for name in ("photo", "call", "type", "alarm"):
        FILES[f"{lang}/{name}.gif"] = ROOT / "examples" / lang / f"{name}.gif"
    for name in ("photo", "call", "type", "alarm", "classroom"):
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
