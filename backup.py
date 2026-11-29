import os, sqlite3, sys
from pathlib import Path
from datetime import datetime
src=Path(os.environ.get('TW_DATA',str(Path(__file__).resolve().parent/'data')))/'werkstatt.sqlite3'
if not src.is_file():raise SystemExit('Datenbank nicht gefunden: TW_DATA prüfen.')
out=Path(sys.argv[1]) if len(sys.argv)>1 else Path('backups')/('werkstatt-'+datetime.now().strftime('%Y%m%d-%H%M%S')+'.sqlite3')
out.parent.mkdir(parents=True,exist_ok=True)
if out.exists():raise SystemExit('Zieldatei existiert bereits.')
with sqlite3.connect(src) as a, sqlite3.connect(out) as b:a.backup(b)
try:out.chmod(0o600)
except OSError:pass
print(out)
