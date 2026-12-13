"""Build the standalone distribution from reviewed files only."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parent
skill = root / 'skills' / 'mangotile-physics'
files = [
    'SKILL.md', 'references/zh-TW.md', 'references/ja.md', 'agents/openai.yaml', 'package.json', 'pnpm-lock.yaml',
    'scripts/simulation.test.js', 'scripts/package.test.js',
    'scripts/simulation.js', 'scripts/castle.js', 'scripts/run.js', 'scripts/run.test.js',
]
if (skill / 'LICENSE').is_file():
    files.append('LICENSE')

archive = root / f'{skill.name}.zip'
with ZipFile(archive.with_suffix('.zip.tmp'), 'w', ZIP_DEFLATED) as bundle:
    for name in files:
        source = skill / name
        if source.resolve() != source:
            raise ValueError(f'Expected a standalone file: {name}')
        bundle.writestr(f'{skill.name}/{name}', source.read_bytes())
archive.with_suffix('.zip.tmp').replace(archive)
digest = sha256(archive.read_bytes()).hexdigest()
archive.with_suffix('.zip.sha256').write_text(f'{digest}  {archive.name}\n')
