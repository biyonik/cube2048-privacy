"""Builds the site's images and fonts from the app repository.

Run once whenever the store art or the fonts change:

    python src/assets.py D:/cube2048

Needs Pillow and fontTools. The output is committed, so GitHub Pages serves
it as is; nothing here runs on the server.
"""

import shutil
import sys
from pathlib import Path

from fontTools.ttLib import TTFont
from PIL import Image

SITE = Path(__file__).resolve().parent.parent
APP = Path(sys.argv[1] if len(sys.argv) > 1 else "D:/cube2048")
META = APP / "fastlane/metadata/android"

SHOTS = [
    "01_legends", "02_question", "03_shapes", "04_modes",
    "05_tutor", "06_sizes", "07_campaign", "08_daily",
]


# Site language code → store listing folder. Must match "shotDir" in i18n.
LANGS = {
    "en": "en-US", "tr": "tr-TR", "de": "de-DE", "es": "es-ES", "fr": "fr-FR",
    "ja": "ja-JP", "ko": "ko-KR", "ar": "ar", "pt": "pt-PT", "ru": "ru-RU",
    "zh-tw": "zh-TW",
}


def langs():
    return LANGS.items()


def shots():
    for code, shot_dir in langs():
        out = SITE / "assets/shots" / code
        out.mkdir(parents=True, exist_ok=True)
        src = META / shot_dir / "images/phoneScreenshots"
        for name in SHOTS:
            im = Image.open(src / f"{name}.png").convert("RGB")
            im = im.resize((540, 960), Image.LANCZOS)
            im.save(out / f"{name}.webp", "WEBP", quality=80, method=6)
        fg = Image.open(META / shot_dir / "images/featureGraphic.png").convert("RGB")
        og = SITE / "assets/og"
        og.mkdir(parents=True, exist_ok=True)
        fg.save(og / f"{code}.jpg", "JPEG", quality=86, optimize=True, progressive=True)


def icons():
    out = SITE / "assets/img"
    out.mkdir(parents=True, exist_ok=True)
    icon = Image.open(META / "en-US/images/icon.png").convert("RGBA")
    for size, name in [(32, "favicon-32.png"), (180, "apple-touch-icon.png"),
                       (192, "icon-192.png"), (512, "icon-512.png")]:
        icon.resize((size, size), Image.LANCZOS).save(out / name, optimize=True)
    icon.resize((160, 160), Image.LANCZOS).save(out / "icon-160.webp", "WEBP", quality=90)
    # The favicon at the site root, where browsers ask for it unprompted.
    icon.resize((48, 48), Image.LANCZOS).save(SITE / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])


def fonts():
    out = SITE / "assets/fonts"
    out.mkdir(parents=True, exist_ok=True)
    for name in ["FredokaUI-SemiBold", "FredokaUI-Bold",
                 "Lexend-Regular", "Lexend-Medium", "Lexend-SemiBold"]:
        f = TTFont(APP / "assets/fonts" / f"{name}.ttf")
        f.flavor = "woff"
        f.save(out / f"{name}.woff")
    shutil.copy(APP / "assets/fonts/OFL.txt", out / "Fredoka-OFL.txt")
    shutil.copy(APP / "assets/fonts/Lexend-OFL.txt", out / "Lexend-OFL.txt")


if __name__ == "__main__":
    icons()
    fonts()
    shots()
    print("assets done")
