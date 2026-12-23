"""Builds public/django/django-<version>.zip: the small copy of Django that the /django course runs in the browser.

    uv run --python 3.12 --no-project scripts/django-bundle.py

It downloads the exact wheels below from PyPI, checks their sha256, and drops what a lesson never uses
(translations, GIS, admin images and scripts). Python files are copied unchanged. Licences are kept.
"""
import hashlib
import io
import re
import urllib.request
import zipfile
from pathlib import Path

BASE = "https://files.pythonhosted.org/packages/"
WHEELS = [
    (BASE + "d6/01/6568ec52b26548ca1b83d33249f7274db3bf74698f42c0da42ec9db1a24a/django-5.2.18-py3-none-any.whl",
     "92ed81d500be6408ecd704d7bd1366c534f30427bffcc63c5fefb129561aec7c"),
    (BASE + "22/62/76b8e809b368d014dc5bca2da3ff766ffeb23b583eab3de8a34f40fcedb1/asgiref-3.14.0-py3-none-any.whl",
     "45b323f140cf35211151344b25541a7221a54ac103353dff0eb9ef3a70817bf9"),
    (BASE + "df/ff/2fee788e82e75be8f210c65c5d103bf44c880e3769c884652a4cd911b8ba/sqlparse-0.6.1-py3-none-any.whl",
     "3be5a72d04c873d690d7c6dedd33d6fae2ef82759881ceec02fc2efd0cba564f"),
]
DROP = re.compile(
    r"^django/(contrib/(gis|admindocs|flatpages|redirects|humanize|sitemaps|syndication|postgres)/"
    r"|conf/(locale/(?!en/|__init__)|app_template|project_template)"
    r"|contrib/[^/]+/locale/|contrib/admin/static/admin/(js|img|fonts)|test/selenium)"
    r"|\.(po|mo)$|\.dist-info/(?!.*licen[sc]e)",
    re.I,
)
OUT = Path(__file__).resolve().parent.parent / "public/django/django-5.2.18.zip"


def main() -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    count = 0
    with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as out:
        for url, sha in WHEELS:
            data = urllib.request.urlopen(url).read()
            if hashlib.sha256(data).hexdigest() != sha:
                raise SystemExit(f"sha256 does not match for {url}")
            wheel = zipfile.ZipFile(io.BytesIO(data))
            for name in sorted(wheel.namelist()):
                if name.endswith("/") or DROP.search(name):
                    continue
                info = zipfile.ZipInfo(name, (2020, 1, 1, 0, 0, 0))
                info.compress_type = zipfile.ZIP_DEFLATED
                out.writestr(info, wheel.read(name))
                count += 1
    print(f"{OUT.name}: {count} files, {OUT.stat().st_size / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
