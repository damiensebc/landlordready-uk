from pathlib import Path
import zipfile

DIST = Path(__file__).resolve().parent.parent / "product" / "dist"
expected = [
    ("LandlordReady-UK-2027-Compliance-Pack.zip", 4),
    ("LandlordReady-UK-Portfolio-SPV-Suite.zip", 6),
    ("LandlordReady-UK-Letting-Agent-WhiteLabel-Pack.zip", 6),
]
for name, min_files in expected:
    p = DIST / name
    assert p.exists(), f"Missing {p}"
    with zipfile.ZipFile(p, "r") as zf:
        bad = zf.testzip()
        assert bad is None, f"Corrupt zip entry {bad} in {name}"
        names = zf.namelist()
        assert len(names) >= min_files, f"{name}: expected >= {min_files} files, got {len(names)}"
        print(f"PASS: {name} ({len(names)} files, {p.stat().st_size:,} bytes)")
