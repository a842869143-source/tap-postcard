"""Add current CJK interface glyphs from a locally supplied Noto Sans SC VF.

Requires Python and fonttools. The downloaded app never needs either.
Usage: python scripts/subset-sc.py /path/to/NotoSansSC-VF.ttf
"""
from pathlib import Path
import re
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / "art" / "card-sc.woff"


def build(source: Path):
    font = TTFont(source, recalcTimestamp=False)
    if font["name"].getDebugName(1) != "Noto Sans SC":
        raise ValueError("Use the Noto Sans SC variable font")
    original = TTFont(TARGET)
    required = set(original.getBestCmap())
    for path in (ROOT / "src").glob("*.ts*"):
        required.update(ord(c) for c in re.findall(r"[一-鿿、。「」！＋，？]", path.read_text("utf-8")))
    if not required.issubset(font.getBestCmap()):
        raise ValueError("Some interface characters are missing")
    options = subset.Options()
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    small = subset.Subsetter(options)
    small.populate(unicodes=required)
    small.subset(font)
    instantiateVariableFont(font, {"wght": 720}, inplace=True)
    for name_id in [1, 3, 4, 6]:
        family = "TapPostcardSC" if name_id == 6 else "TapPostcard SC"
        font["name"].setName(family, name_id, 3, 1, 1033)
    assert font["OS/2"].usWeightClass == 720
    assert set(font.getBestCmap()) == required
    font.flavor = "woff"
    font.save(TARGET)
    print(f"{len(required)} characters, {TARGET.stat().st_size} bytes")


if __name__ == "__main__":
    build(Path(sys.argv[1]))
