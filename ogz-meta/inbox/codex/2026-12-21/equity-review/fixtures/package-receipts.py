"""Retain lossless synthetic receipts; exclude source-body restorations."""
from pathlib import Path
import gzip
import hashlib
import io
import json
import tarfile

OUT = Path(__file__).resolve().parents[1]


def sha(data):
    return hashlib.sha256(data).hexdigest()


def main():
    members = {}
    attempts = []
    for command_file in sorted(OUT.glob('*.command.json')):
        label = command_file.name.removesuffix('.command.json')
        receipt = json.loads(command_file.read_text())
        raw = (OUT / (label + '.log')).read_bytes()
        assert sha(raw) == receipt['logSha256'], label
        members['commands/' + command_file.name] = command_file.read_bytes()
        members['raw/' + label + '.log'] = raw
        source = json.loads((OUT / (label + '.source.json')).read_text())
        source.pop('overrides')
        members['source-manifests/' + label + '.json'] = (json.dumps(source, indent=2) + '\n').encode()
        snapshot = OUT / 'fixtures' / (label + '-probe.cjs')
        if not snapshot.exists() and label == 'candidate-01':
            snapshot = OUT / 'fixtures/valuation-candidate-01.cjs'
        fixture_key = next(k for k in receipt['fixtureHashes'] if k not in ['execution-pin.json', 'restore-source.cjs'])
        assert snapshot.exists() and sha(snapshot.read_bytes()) == receipt['fixtureHashes'][fixture_key], label + ': fixture snapshot mismatch'
        members['fixture-snapshots/' + label + '.cjs'] = snapshot.read_bytes()
        attempts.append({'label':label,'exitCode':receipt['exitCode'],
                         'classification':'completed diagnostic' if receipt['exitCode'] == 0 else 'fixture construction error; partial observations only',
                         'rawLogSha256':sha(raw),'rawLogBytes':len(raw)})
    attempts.append({'label':'candidate-04','exitCode':1,
                     'classification':'source identity guard stopped before sandbox execution',
                     'command':['python3','ogz-meta/inbox/codex/2026-12-21/equity-review/fixtures/run-isolated.py','candidate-04','candidate','valuation.cjs'],
                     'observedError':'AssertionError: SOURCE_DRIFT: public/js/panels/open-positions.js',
                     'retentionLimit':'Error retained in conversation tool output; this pre-run rejection created no .log or .command.json.'})
    members['diagnostic-attempts.json'] = (json.dumps(attempts,indent=2)+'\n').encode()
    archive_path = OUT / 'evidence.tar.gz'
    with archive_path.open('wb') as dest:
        with gzip.GzipFile(filename='',mode='wb',fileobj=dest,mtime=0) as compressed:
            with tarfile.open(fileobj=compressed,mode='w') as archive:
                for name,data in members.items():
                    info=tarfile.TarInfo(name);info.size=len(data);info.mtime=0;info.mode=0o644
                    archive.addfile(info,io.BytesIO(data))
    with tarfile.open(archive_path,'r:gz') as archive:
        for member in archive.getmembers():
            assert archive.extractfile(member).read() == members[member.name], member.name
    index={'sourceDate':'2026-12-21','archive':'evidence.tar.gz','archiveSha256':sha(archive_path.read_bytes()),
           'archiveBytes':archive_path.stat().st_size,'members':{name:{'sha256':sha(data),'bytes':len(data)} for name,data in members.items()},
           'attempts':attempts,'privateExcluded':['*.source.json','fixtures/execution-pin.json'],
           'note':'Archive contains hash-only source manifests, never base64 source overrides. Original local raw logs and command files are retained.'}
    (OUT/'receipt-index.json').write_text(json.dumps(index,indent=2)+'\n')
    allowlist=['REVIEW.md','MANIFEST.md','review-results.json','receipt-index.json','evidence.tar.gz',
               'review-source-pin.json','review-source-v1-pin.json','public-artifacts.json',
               'fixtures/valuation.cjs','fixtures/boundaries.cjs','fixtures/dashboard.cjs',
               'fixtures/run-isolated.py','fixtures/restore-source.cjs','fixtures/prepare-results.py','fixtures/package-receipts.py']
    (OUT/'public-artifacts.json').write_text(json.dumps({'scope':'Only the exact paths below are approved review artifacts; no recursive directory staging.',
       'files':allowlist,'exclude':'All other files, especially source-body restoration pins; raw originals remain local.'},indent=2)+'\n')
    print(json.dumps({'members':len(members),'archiveBytes':index['archiveBytes'],'archiveSha256':index['archiveSha256'],'publicPaths':len(allowlist)}))


if __name__ == '__main__':
    main()
