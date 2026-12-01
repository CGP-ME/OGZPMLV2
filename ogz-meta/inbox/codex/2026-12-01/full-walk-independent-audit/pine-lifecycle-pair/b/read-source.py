from pathlib import Path
import sys, hashlib, json, datetime

base = Path(__file__).resolve().parent
path = Path(sys.argv[1])
raw = path.read_bytes()
lines = raw.decode().splitlines()
start = int(sys.argv[2]) if len(sys.argv) > 2 else 1
end = int(sys.argv[3]) if len(sys.argv) > 3 else len(lines)
end = min(end, len(lines))
record = {"time": datetime.datetime.now(datetime.timezone.utc).isoformat(),
          "path": str(path), "total_lines": len(lines), "sha256": hashlib.sha256(raw).hexdigest(),
          "read_start": start, "read_end": end}
print(json.dumps(record))
for i in range(start, end + 1):
    print(f"{i:5d} {lines[i - 1]}")
with (base / 'READ-MANIFEST.jsonl').open('a') as out:
    out.write(json.dumps(record) + '\n')
