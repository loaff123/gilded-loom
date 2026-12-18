"""Build an itch-ready ZIP with stable ordering, timestamps and file modes."""
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1] / 'dist'
archive, extracted = map(Path, sys.argv[1:])
files = {p.relative_to(root).as_posix(): p for p in sorted(root.rglob('*')) if p.is_file()}
if 'index.html' not in files:
    raise ValueError('Missing dist/index.html')

with ZipFile(archive, 'x') as bundle:
    for name, path in files.items():
        if not path.resolve().is_relative_to(root) or '\\' in name or ':' in name:
            raise ValueError(f'Invalid release entry {name!r}')
        entry = ZipInfo(name, (1980, 1, 1, 0, 0, 0))
        entry.create_system = 3
        entry.external_attr = 0o100644 << 16
        bundle.writestr(entry, path.read_bytes(), ZIP_DEFLATED, compresslevel=9)

with ZipFile(archive) as bundle:
    # Accept only the local dist manifest, including index.html at the root.
    if bundle.namelist() != list(files):
        raise ValueError('Unexpected ZIP contents')
    bundle.extractall(extracted)
    for name, path in files.items():
        if (extracted / name).read_bytes() != path.read_bytes():
            raise ValueError(f'ZIP roundtrip failed for {name!r}')
print(f'Verified {len(files)} files including index.html at ZIP root')
