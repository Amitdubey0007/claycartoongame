"""Check the release archives against the Vite build, independently of Gradle."""
import re
import sys
from pathlib import Path
from zipfile import ZipFile

dist = Path(__file__).resolve().parents[1] / "dist"
assets = {file.relative_to(dist).as_posix(): file for file in dist.rglob("*") if file.is_file()}
assert "index.html" in assets
for name in assets:
    assert re.fullmatch(r"index[.]html|(assets|models|audio)/[a-zA-Z0-9_./-]+", name), name
    assert ".." not in name
for name in re.findall(r'(?:src|href)="/([^"]+)"', assets["index.html"].read_text()):
    assert name in assets, name

assert len(sys.argv) == 3, "Provide the APK and AAB paths"
for path, prefix in zip(sys.argv[1:], ["", "base/"]):
    with ZipFile(path) as archive:
        assert archive.testzip() is None
        names = archive.namelist()
        assert len(names) == len(set(names))
        assert not any(n.endswith((".jks", ".keystore", "password.txt")) for n in names)
        for name, file in assets.items():
            assert archive.read(prefix + "assets/" + name) == file.read_bytes(), name
        dex = b"".join(archive.read(n) for n in names if n.endswith(".dex"))
        for marker in [b"Lcom/claytopia/adventure/MainActivity;", b"Lcom/claytopia/adventure/Monetization;",
                       b"appassets.androidplatform.net", b"graphicsFailed", b"model/gltf-binary"]:
            assert marker in dex, marker
        print(Path(path).name, len(assets), "web files matched and game bridge found")
