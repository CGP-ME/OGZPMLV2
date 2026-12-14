'use strict';

// Runs only in the mandatory disposable helper namespace. Git repositories,
// reader processes, source expansions and provider doubles below are synthetic.
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFileSync, fork } = require('child_process');
const root = process.cwd();
require(path.join(root, 'test/helpers/require-isolation.cjs'))();

// The helper snapshot excludes the .ignore suffix. Supply the exact current
// policy bytes in this explicit fixture; never weaken the repository policy.
const ignoreContract = [
  '# Mercury retrieval and repo-tool ignore contract.',
  '# Directory entries must end with / and apply by directory name anywhere under the repo root.',
  'node_modules/', '.git/', 'data/', 'backtest-results/', 'logs/', 'runs/', '_ds/',
  'incoming-website/', 'dist/', 'build/', '.ai-specs/', 'trees/', 'backtest/', 'pinescript/',
  '.claude/', 'proposals/', 'inbox/', 'archive/', 'commit-handoff/', 'evidence/', 'codex-design/',
  'cognition/', 'ast/', 'automation/', 'gates/', 'QuarantinedExpansionFiles/', 'manifests/',
  "# Trey's pending per-file rulings exclude ogz-meta/ledger/** as a class.",
  "# The loader's directory contract represents that rooted glob as this path entry.",
  'ogz-meta/ledger/', 'cognition-history/', 'health-reports/', 'sessions/', 'replacements/',
  'reports/', 'ogz-ledger/', 'cold-traces/', 'audits/', 'backups/', 'prodlock-portable/',
  'test-fixtures/', 'test/', 'tests/', '__tests__/', 'fixtures/', '__fixtures__/', 'performance/',
  'restore-reference/', 'support-missions/', 'quarantine/', 'review-artifacts/', '',
].join('\n');
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
assert.equal(hash(ignoreContract), '97eaefcb94ed065dcedfdfbdf4686728cdc42253a0cfe96ca7086e2f8e300840');
if (!fs.existsSync(path.join(root, 'mercury.ignore'))) fs.writeFileSync(path.join(root, 'mercury.ignore'), ignoreContract);
assert.equal(hash(fs.readFileSync(path.join(root, 'mercury.ignore'))), hash(ignoreContract));
const rgDirectory = '/usr/local/lib/node_modules/@openai/codex/node_modules/@openai/codex-linux-x64/vendor/x86_64-unknown-linux-musl/codex-path';
assert.equal(fs.existsSync(path.join(rgDirectory, 'rg')), true);
const helperBin = fs.mkdtempSync(path.join(os.tmpdir(), 'mercury-fixture-bin-'));
fs.symlinkSync('/usr/bin/which.debianutils', path.join(helperBin, 'which'));
process.env.PATH = [helperBin, rgDirectory, process.env.PATH].join(path.delimiter);

const ingestion = require(path.join(root, 'trai_brain/mercury-bridge/evidence-ingestion'));
const { captureGitReviewView, acquireReviewSource, releaseReviewSource, finalizeReviewSource } = ingestion;
const { createToolAdapter } = require(path.join(root, 'trai_brain/mercury-bridge/tool-adapter'));
const { runPeerSourceReview } = require(path.join(root, 'trai_brain/mercury-bridge/adversarial-review'));

function git(repo, ...args) {
  return execFileSync('git', args, { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}
function write(repo, file, bytes) {
  fs.mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
  fs.writeFileSync(path.join(repo, file), bytes);
}
function setupRepo() {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'mercury-lifecycle-'));
  git(repo, 'init', '--quiet');
  git(repo, 'config', 'user.email', 'fixture@invalid');
  git(repo, 'config', 'user.name', 'Isolated Fixture');
  write(repo, 'core/value.js', 'function reviewedValue() { return 10; }\nmodule.exports = { reviewedValue };\n');
  write(repo, 'core/caller.js', "const { reviewedValue } = require('./value');\nfunction calculate() { return reviewedValue(); }\nmodule.exports = { calculate };\n");
  write(repo, 'README.md', 'Fixture documentation\n');
  write(repo, '.env', 'SYNTHETIC_SECRET=excluded\n');
  write(repo, 'test/should-stay-excluded.js', 'fixture excluded\n');
  write(repo, 'ogz-meta/inbox/private.md', 'synthetic excluded evidence\n');
  write(repo, 'ogz-meta/cognition-history/mercury-runs/explicit/source.txt', 'Unique supplied bytes\nsecond line\n');
  fs.symlinkSync('core/value.js', path.join(repo, 'linked.js'));
  git(repo, 'add', '.');
  git(repo, 'commit', '--quiet', '-m', 'Fixture base');
  const base = git(repo, 'rev-parse', 'HEAD^{tree}');
  write(repo, 'core/value.js', 'function reviewedValue() { return 20; }\nmodule.exports = { reviewedValue };\n');
  git(repo, 'add', 'core/value.js');
  const tree = git(repo, 'write-tree');
  // The candidate is intentionally not committed. Restore the index/working
  // source so retaining only HEAD or a pathname cannot reconstruct this review.
  git(repo, 'restore', '--staged', '--worktree', '.');
  return { repo, base, tree };
}
function capture(fixture, suffix, evidencePaths = []) {
  return captureGitReviewView({ repoRoot: fixture.repo, ref: fixture.tree, baseRef: fixture.base,
    outputDir: path.join(fixture.repo, 'review-output', suffix), evidencePaths });
}
function checkBytes(view) {
  for (const entry of view.files) {
    const bytes = fs.readFileSync(path.join(view.sourceRoot, entry.file));
    assert.equal(bytes.length, entry.bytes, entry.file);
    assert.equal(hash(bytes), entry.sha256, entry.file);
  }
  for (const excluded of ['.env', 'test/should-stay-excluded.js', 'ogz-meta/inbox/private.md', 'linked.js']) {
    assert.equal(fs.existsSync(path.join(view.sourceRoot, excluded)), false, excluded);
  }
}
function nextMessage(child) {
  return new Promise((resolve, reject) => {
    const message = value => { cleanup(); resolve(value); };
    const exit = code => { cleanup(); reject(new Error('Reader exited before receipt: ' + code)); };
    function cleanup() { child.off('message', message); child.off('exit', exit); }
    child.once('message', message); child.once('exit', exit);
  });
}
async function startReader(view, repo) {
  const child = fork(__filename, ['reader', view.sourceRoot, repo], { stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
  const receipt = await nextMessage(child);
  assert.equal(receipt.ok, true, JSON.stringify(receipt));
  return child;
}
async function stopReader(child) {
  const receipt = nextMessage(child);
  child.send('release');
  return receipt;
}

async function main() {
  const checks = [];
  const fixture = setupRepo();
  const explicitPath = 'ogz-meta/cognition-history/mercury-runs/explicit/source.txt';
  const view = capture(fixture, 'ordinary', [explicitPath]);
  checkBytes(view);
  const manifestBytes = fs.readFileSync(view.manifestPath);
  const evidenceBytes = fs.readFileSync(path.join(view.sourceRoot, explicitPath));
  const uniqueArtifact = path.join(path.dirname(view.sourceRoot), 'supplied-artifact.txt');
  fs.writeFileSync(uniqueArtifact, 'Unique non-source provider evidence\n');
  const finished = await releaseReviewSource(view.lease);
  assert.equal(finished.status, 'released', JSON.stringify(finished));
  assert.equal(fs.existsSync(view.sourceRoot), false);
  assert.deepEqual(fs.readFileSync(view.manifestPath), manifestBytes);
  assert.equal(fs.readFileSync(uniqueArtifact, 'utf8'), 'Unique non-source provider evidence\n');
  assert.equal((await finalizeReviewSource(view.sourceRoot)).status, 'released');
  checks.push('ordinary completion retires only expansion; manifest, unique evidence and idempotence preserved');

  git(fixture.repo, 'reflog', 'expire', '--expire=now', '--all');
  git(fixture.repo, 'gc', '--prune=now');
  for (const object of [fixture.tree, fixture.base]) {
    assert.equal(git(fixture.repo, 'rev-parse', 'refs/mercury/review-trees/' + object), object);
    assert.equal(git(fixture.repo, 'cat-file', '-t', object), 'tree');
  }
  const reconstructed = await acquireReviewSource(view.sourceRoot, { tree: fixture.tree, baseTree: fixture.base });
  assert.equal(reconstructed.ok, true, JSON.stringify(reconstructed));
  assert.equal(reconstructed.reconstructed, true);
  checkBytes(view);
  assert.deepEqual(fs.readFileSync(path.join(view.sourceRoot, explicitPath)), evidenceBytes);
  assert.match(fs.readFileSync(path.join(view.sourceRoot, 'core/value.js'), 'utf8'), /return 20/);
  assert.match(fs.readFileSync(path.join(fixture.repo, 'core/value.js'), 'utf8'), /return 10/);
  assert.equal((await releaseReviewSource(reconstructed.lease)).status, 'released');
  checks.push('uncommitted candidate and exact baseline survive reflog expiry/Git GC and reconstruct byte-for-byte');

  const ioView = capture(fixture, 'io-failure');
  const leaseBefore = fs.readdirSync(ioView.sourceRoot + '.readers');
  const originalWrite = fs.writeFileSync;
  let injectLifecycleFailure = true;
  fs.writeFileSync = function(filename, ...args) {
    const target = typeof filename === 'number' ? fs.readlinkSync('/proc/self/fd/'+filename) : String(filename);
    if (injectLifecycleFailure && target.startsWith(ioView.sourceRoot + '.lifecycle.json.tmp-')) {
      const failure = new Error('synthetic lifecycle ENOSPC'); failure.code = 'ENOSPC'; throw failure;
    }
    return originalWrite.call(this, filename, ...args);
  };
  let failedAcquire;
  try { failedAcquire = await acquireReviewSource(ioView.sourceRoot); }
  finally { injectLifecycleFailure = false; fs.writeFileSync = originalWrite; }
  assert.equal(failedAcquire.ok, false);
  assert.deepEqual(fs.readdirSync(ioView.sourceRoot + '.readers'), leaseBefore);
  assert.equal((await releaseReviewSource(ioView.lease)).status, 'released');
  checks.push('lifecycle receipt I/O refusal adds no unowned reader and later cleanup succeeds');

  const failedCaptureDir = path.join(fixture.repo, 'review-output', 'capture-io-failure');
  fs.writeFileSync = function(filename, ...args) {
    const target = typeof filename === 'number' ? fs.readlinkSync('/proc/self/fd/'+filename) : String(filename);
    if (target.startsWith(failedCaptureDir) && target.includes('.lifecycle.json.tmp-')) {
      const failure = new Error('synthetic capture lifecycle ENOSPC'); failure.code = 'ENOSPC'; throw failure;
    }
    return originalWrite.call(this, filename, ...args);
  };
  let failedCapture;
  try { captureGitReviewView({repoRoot:fixture.repo,ref:fixture.tree,baseRef:fixture.base,outputDir:failedCaptureDir}); }
  catch(error) { failedCapture = error; }
  finally { fs.writeFileSync = originalWrite; }
  assert(failedCapture?.sourceViewLease, 'capture failure must retain owned token on its exception');
  await releaseReviewSource(failedCapture.sourceViewLease);
  assert.equal(fs.readdirSync(failedCapture.sourceViewLease.sourceRoot + '.readers').length, 0);
  checks.push('initial capture-state I/O failure returns its lease and removes only that ownership');

  // Real exclusive file creation followed by an I/O error must not publish an
  // owner that nobody received. Exercise capture and acquisition separately.
  for (const stage of ['writeFileSync', 'fsyncSync', 'closeSync']) {
    for (const operation of ['capture', 'acquire']) {
      const target = operation === 'acquire' ? capture(fixture, 'reader-'+stage+'-'+operation) : null;
      const expectedReaders = target ? fs.readdirSync(target.sourceRoot+'.readers') : [];
      const failedDir = path.join(fixture.repo,'review-output','reader-'+stage+'-'+operation);
      const original = fs[stage]; let injected = false;
      fs[stage] = function(fd, ...args) {
        let filename = '';
        if(typeof fd === 'number') { try { filename=fs.readlinkSync('/proc/self/fd/'+fd); } catch (_) {} }
        if(!injected && filename.includes('.readers/') && filename.endsWith('.json')) {
          injected=true;
          if(stage==='writeFileSync') original.call(this,fd,'{partial');
          const error=new Error('synthetic reader publication ENOSPC');error.code='ENOSPC';throw error;
        }
        return original.call(this,fd,...args);
      };
      let failure;
      try {
        if(target) failure=await acquireReviewSource(target.sourceRoot);
        else captureGitReviewView({repoRoot:fixture.repo,ref:fixture.tree,baseRef:fixture.base,outputDir:failedDir});
      } catch(error) { failure=error; }
      finally { fs[stage]=original; }
      assert(injected);assert(failure);
      if(target){assert.equal(failure.ok,false);assert.deepEqual(fs.readdirSync(target.sourceRoot+'.readers'),expectedReaders);assert.equal((await releaseReviewSource(target.lease)).status,'released');}
      else {for(const name of fs.readdirSync(failedDir).filter(n=>n.endsWith('.readers')))assert.equal(fs.readdirSync(path.join(failedDir,name)).length,0);}
    }
  }
  checks.push('partial reader write, fsync and close failures in capture/acquire leave no unpublished owner');

  for(const stage of ['writeFileSync','renameSync']) {
    const directory=path.join(fixture.repo,'review-output','reader-update-'+stage);
    const original=fs[stage];let injected=false,failure;
    fs[stage]=function(target,...args){
      const filename=typeof target==='number'?fs.readlinkSync('/proc/self/fd/'+target):String(target);
      if(!injected&&filename.startsWith(directory)&&filename.includes('.readers/')&&filename.includes('.tmp-')){
        injected=true;if(stage==='writeFileSync')original.call(this,target,'{partial');
        const error=new Error('synthetic reader update ENOSPC');error.code='ENOSPC';throw error;
      }
      return original.call(this,target,...args);
    };
    try{captureGitReviewView({repoRoot:fixture.repo,ref:fixture.tree,baseRef:fixture.base,outputDir:directory});}
    catch(error){failure=error;}finally{fs[stage]=original;}
    assert(injected);assert(failure?.sourceViewLease);
    await releaseReviewSource(failure.sourceViewLease);
    assert.equal(fs.readdirSync(failure.sourceViewLease.sourceRoot+'.readers').length,0);
  }
  checks.push('failed reader manifest updates remove only their temporary and release returned ownership');

  // Emulate the old manifest format: no lifecycle sidecar and no expansion.
  fs.unlinkSync(view.sourceRoot + '.lifecycle.json');
  const adapter = createToolAdapter({ repoRoot: view.sourceRoot, gitRepoRoot: fixture.repo,
    reviewSource: { tree: fixture.tree, baseTree: fixture.base, manifestSha256: view.manifestSha256 } });
  const opened = await adapter.execute('open_file', { path: 'core/value.js', start_line: 1, end_line: 2 });
  assert.equal(opened.error, undefined, JSON.stringify(opened));
  assert.match(JSON.stringify(opened), /return 20/);
  assert.equal(opened.source_ref, fixture.tree);
  const searched = await adapter.execute('grep', { query: 'reviewedValue' });
  assert.equal(searched.error, undefined, JSON.stringify(searched));
  assert.ok(searched.matches.length >= 2, JSON.stringify(searched));
  const references = await adapter.captureReferences('reviewedValue');
  assert.ok(references.matches.length >= 2, JSON.stringify(references));
  const ast = await adapter.execute('serena_blast_radius', { path: 'core/value.js' });
  assert.equal(ast.error, undefined, JSON.stringify(ast));
  const diff = await adapter.execute('git_diff', { target: 'current', path: 'core/value.js' });
  assert.equal(diff.error, undefined, JSON.stringify(diff));
  assert.match(JSON.stringify(diff), /return 20/);
  assert.equal(diff.source_ref, fixture.tree);
  assert.equal(diff.base_ref, fixture.base);
  assert.equal(adapter.sourceLifecycle.status, 'released');
  assert.equal(fs.existsSync(view.sourceRoot), false);
  assert.deepEqual(fs.readFileSync(view.manifestPath), manifestBytes);
  checks.push('old manifest resumes through real file/search/reference/AST/Git tools without working-tree fallback');

  const concurrent = capture(fixture, 'concurrent');
  const first = await startReader(concurrent, fixture.repo);
  const second = await startReader(concurrent, fixture.repo);
  const deferred = await releaseReviewSource(concurrent.lease);
  assert.equal(deferred.status, 'deferred_readers');
  assert.equal(deferred.readers.length, 2);
  assert.equal((await stopReader(first)).status, 'deferred_readers');
  assert.equal(fs.existsSync(concurrent.sourceRoot), true);
  assert.equal((await stopReader(second)).status, 'released');
  assert.equal(fs.existsSync(concurrent.sourceRoot), false);
  checks.push('two independent reader processes retain the source until the last exact owner releases it');

  const interrupted = capture(fixture, 'interrupted');
  const lost = await startReader(interrupted, fixture.repo);
  const exited = new Promise(resolve => lost.once('exit', resolve));
  lost.kill('SIGKILL');
  await exited;
  const interruptedReceipt = await releaseReviewSource(interrupted.lease);
  assert.equal(interruptedReceipt.status, 'deferred_readers');
  assert.equal(interruptedReceipt.readers[0].status, 'interrupted');
  assert.equal(fs.existsSync(interrupted.sourceRoot), true);
  checks.push('interrupted reader is reported and retained; no age/PID-only deletion guess');

  const changed = capture(fixture, 'changed');
  write(changed.sourceRoot, 'new-unique.txt', 'uncommitted unique source bytes\n');
  fs.chmodSync(path.join(changed.sourceRoot, 'core/value.js'), 0o644);
  write(changed.sourceRoot, 'core/value.js', 'changed bytes not in Git\n');
  const preserved = await releaseReviewSource(changed.lease);
  assert.equal(preserved.status, 'blocked');
  assert.match(preserved.reason, /unique_or_changed_source_bytes/);
  assert.equal(fs.readFileSync(path.join(changed.sourceRoot, 'new-unique.txt'), 'utf8'), 'uncommitted unique source bytes\n');
  assert.equal(fs.readFileSync(path.join(changed.sourceRoot, 'core/value.js'), 'utf8'), 'changed bytes not in Git\n');
  checks.push('unknown and modified bytes block retirement and remain intact');

  const changedOnly = capture(fixture, 'changed-only');
  fs.chmodSync(path.join(changedOnly.sourceRoot, 'core/value.js'), 0o644);
  write(changedOnly.sourceRoot, 'core/value.js', 'modified captured content\n');
  assert.match((await releaseReviewSource(changedOnly.lease)).reason, /unique_or_changed_source_bytes:core\/value.js/);
  assert.equal(fs.readFileSync(path.join(changedOnly.sourceRoot, 'core/value.js'), 'utf8'), 'modified captured content\n');
  const changedAdapter = createToolAdapter({ repoRoot: changedOnly.sourceRoot, gitRepoRoot: fixture.repo,
    reviewSource: { tree: fixture.tree, baseTree: fixture.base, manifestSha256: changedOnly.manifestSha256 } });
  const changedRead = await changedAdapter.execute('open_file', { path: 'core/value.js' });
  assert.match(changedRead.error, /review source unavailable: unique_or_changed_source_bytes/);
  const unknown = capture(fixture, 'unknown-owner');
  const unknownToken = 'a'.repeat(32);
  fs.writeFileSync(path.join(unknown.sourceRoot + '.readers', unknownToken + '.json'), JSON.stringify({
    token: unknownToken, manifestSha256: unknown.manifestSha256, owner: { pid: 1 },
  }));
  const unknownReceipt = await releaseReviewSource(unknown.lease);
  assert.equal(unknownReceipt.status, 'deferred_readers');
  assert.equal(unknownReceipt.readers[0].status, 'unknown');
  assert.equal(fs.existsSync(unknown.sourceRoot), true);
  checks.push('modified-only source blocks deletion and resumed tool reads; unverifiable owners independently prevent deletion');

  const legacy = capture(fixture, 'legacy-existing');
  // Synthetic legacy copy without registered owners: automatic adoption must
  // not reclaim an archive simply because a new tool read it successfully.
  fs.unlinkSync(path.join(legacy.sourceRoot + '.readers', legacy.lease.token + '.json'));
  fs.unlinkSync(legacy.sourceRoot + '.lifecycle.json');
  const adopted = await acquireReviewSource(legacy.sourceRoot, { gitRepoRoot: fixture.repo });
  assert.equal(adopted.ok, true, JSON.stringify(adopted));
  assert.equal((await releaseReviewSource(adopted.lease)).status, 'legacy_preserved');
  assert.equal(fs.existsSync(legacy.sourceRoot), true);
  checks.push('existing legacy expansions are preserved unless explicitly finalized');

  const peerCurrent = capture(fixture, 'peer');
  const peerEvidence = path.join(fixture.repo, 'review-output', 'peer', 'peer-evidence');
  const peerBase = captureGitReviewView({ repoRoot: fixture.repo, ref: fixture.base, baseRef: fixture.base, outputDir: peerEvidence });
  await releaseReviewSource(peerCurrent.lease);
  await releaseReviewSource(peerBase.lease);
  fs.writeFileSync(path.join(peerEvidence, 'source-evidence.json'), JSON.stringify({ source: {source: 'fixture-index'}, artifacts: [], unresolved: [] }));
  let peerEntered;
  const entered = new Promise(resolve => { peerEntered = resolve; });
  let finishPeer;
  const finish = new Promise(resolve => { finishPeer = resolve; });
  const peerRun = runPeerSourceReview({ reviewerId: 'astra', query: 'Read exact source.',
    reviewRoot: peerCurrent.sourceRoot, evidenceDirs: [peerEvidence], reviewSourceRoots: [peerBase.sourceRoot],
    createClient: () => ({ providerName: 'isolated-fixture', model: 'fixture', maxTokens: 1,
      initialize: async () => {}, generateResponseWithMetadata: async () => {
        assert.match(fs.readFileSync(path.join(peerCurrent.sourceRoot, 'core/value.js'), 'utf8'), /return 20/);
        assert.match(fs.readFileSync(path.join(peerBase.sourceRoot, 'core/value.js'), 'utf8'), /return 10/);
        peerEntered(); await finish;
        return { answer: 'VERDICT: cannot_verify\nCONSENSUS_BLOCKING: yes', metadata: { provider: 'isolated-fixture', requestedModel: 'fixture', termination: 'complete' } };
      } }),
  });
  await entered;
  assert.equal((await finalizeReviewSource(peerCurrent.sourceRoot)).status, 'deferred_readers');
  assert.equal((await finalizeReviewSource(peerBase.sourceRoot)).status, 'deferred_readers');
  finishPeer();
  const peerResult = await peerRun;
  assert.equal(peerResult.sourceLifecycle.length, 2);
  assert.ok(peerResult.sourceLifecycle.every(receipt => receipt.status === 'released'));
  assert.equal(fs.existsSync(peerCurrent.sourceRoot), false);
  assert.equal(fs.existsSync(peerBase.sourceRoot), false);
  checks.push('peer session reconstructs and owns both candidate and baseline through asynchronous reader completion');

  await assert.rejects(runPeerSourceReview({ reviewerId: 'astra', query: 'Synthetic provider failure.',
    reviewRoot: peerCurrent.sourceRoot, evidenceDirs: [peerEvidence], reviewSourceRoots: [peerBase.sourceRoot],
    createClient: () => ({ providerName: 'isolated-fixture', model: 'fixture', maxTokens: 1,
      initialize: async () => {}, generateResponseWithMetadata: async () => {
        assert.equal(fs.existsSync(peerCurrent.sourceRoot), true);
        assert.equal(fs.existsSync(peerBase.sourceRoot), true);
        throw new Error('fixture provider failure');
      } }),
  }), /fixture provider failure/);
  assert.equal(fs.existsSync(peerCurrent.sourceRoot), false);
  assert.equal(fs.existsSync(peerBase.sourceRoot), false);
  checks.push('peer provider failure releases both exact source owners in finally');

  let clientCreated = false;
  fs.writeFileSync(peerCurrent.manifestPath, manifestBytes);
  const denied = await runPeerSourceReview({ reviewerId: 'astra', query: 'No source fallback.', reviewRoot: peerCurrent.sourceRoot,
    createClient: () => { clientCreated = true; return {}; } });
  assert.equal(denied.ok, false);
  assert.equal(clientCreated, false);
  assert.equal(denied.quarantines[0].absence, 'review_source_unavailable');
  checks.push('changed manifest stops the source consumer before any provider client is constructed');

  // Exercise the real orchestration and finalization owner with provider-only
  // doubles. No model is initialized or called and no notification is sent.
  const config = require(path.join(root, 'trai_brain/mercury-bridge/config'));
  const advisory = require(path.join(root, 'trai_brain/mercury-bridge/mercury-decide'));
  advisory.runDecideAdvisory = async () => ({ enabled: false, reason: 'isolated fixture' });
  const peers = require(path.join(root, 'trai_brain/mercury-bridge/adversarial-review'));
  peers.notifyReviewQuarantines = async entries => entries;
  peers.sendMaxPriorityNtfy = async () => ({ status: 'not_sent_fixture' });
  const llm = require(path.join(root, 'trai_brain/mercury-bridge/llm-client'));
  let initialized = 0;
  llm.createMercuryLlmClient = () => ({ initialize: async () => { initialized++; } });
  const realBuildCorpus = ingestion.buildExplicitReviewCorpus;
  let failPreparation = false;
  ingestion.buildExplicitReviewCorpus = options => {
    if (failPreparation) throw new Error('fixture preparation failure');
    return realBuildCorpus(options);
  };
  ingestion.runExplicitTargetReview = async () => ({
    answer: 'VERDICT: cannot_verify\nCONSENSUS_BLOCKING: yes\nWHAT I DID: fixture\nWHAT I DID NOT DO: model review\nWHAT I ASSUMED: none\nWHY THIS VERDICT: fixture only\nIF INCOMPLETE, WHY: no model call',
    termination: 'answer_given', iterations: 0, history: [], providerAttempts: [],
    toolTelemetry: { byTool: {}, filesOpened: [], runChecks: [] }, answerQuality: { flags: [], evidence: [] },
  });
  const actualPeerReview = peers.runPeerSourceReview;
  let peerClientReached = 0;
  peers.runPeerSourceReview = options => actualPeerReview({...options, createClient: () => ({
    providerName:'isolated-fixture', model:'fixture', maxTokens:1, initialize:async()=>{},
    generateResponseWithMetadata:async()=>{
      peerClientReached++;
      assert.equal(options.reviewSourceRoots.length,1);
      assert(fs.existsSync(path.join(options.evidenceDirs[0],'source-evidence.json')));
      assert(fs.existsSync(path.join(options.reviewRoot,'core/value.js')));
      assert(fs.existsSync(path.join(options.reviewSourceRoots[0],'core/value.js')));
      return {answer:'VERDICT: cannot_verify\nCONSENSUS_BLOCKING: yes',metadata:{provider:'isolated-fixture',requestedModel:'fixture',termination:'complete'}};
    }
  })});
  const { runAgentic } = require(path.join(root, 'trai_brain/mercury-bridge/ask'));
  const orchestration = setupRepo();
  config.REPO_ROOT = orchestration.repo;
  const options = { quiet: true, reviewRef: orchestration.tree, reviewBase: orchestration.base,
    changePaths: ['core/value.js'], maxTokens: config.AGENTIC_MAX_TOKENS,
    reviewerSelection: { selected: ['mercury'], unselected: ['astra', 'fable'], source: 'fixture' } };
  const completed = await runAgentic('How can this specific fixture behavior fail?', options);
  assert.equal(initialized, 1);
  assert.equal(completed.sourceLifecycle.length, 1);
  assert.equal(completed.sourceLifecycle[0].status, 'released', JSON.stringify(completed.sourceLifecycle));
  assert.equal(fs.existsSync(completed.sourceLifecycle[0].sourceRoot), false);
  assert.deepEqual(completed.runLedgerEntry.source_lifecycle, completed.sourceLifecycle);
  const withPeer = await runAgentic('Inspect the selected source through the actual peer dispatch.', {
    ...options, reviewerSelection:{selected:['astra'],unselected:['mercury','fable'],source:'fixture'}
  });
  assert.equal(peerClientReached,1,'the actual evidence index must not block peer dispatch');
  assert.equal(withPeer.sourceLifecycle.length,2);
  assert(withPeer.sourceLifecycle.every(result=>result.status==='released'));
  checks.push('real ask.js Astra dispatch passes evidence index and explicit candidate/base roots to the real peer stage');
  failPreparation = true;
  let failure;
  try { await runAgentic('Fixture downstream preparation failure.', options); }
  catch (error) { failure = error; }
  assert.match(failure?.message || '', /fixture preparation failure/);
  assert.equal(initialized, 1);
  const runRoot = path.join(orchestration.repo, 'ogz-meta/cognition-history/mercury-runs');
  const states = [];
  for (const run of fs.readdirSync(runRoot)) {
    const directory = path.join(runRoot, run);
    if (!fs.statSync(directory).isDirectory()) continue;
    for (const name of fs.readdirSync(directory)) {
      if (name.endsWith('.lifecycle.json')) states.push(JSON.parse(fs.readFileSync(path.join(directory, name), 'utf8')));
    }
  }
  assert.equal(states.length, 3);
  assert.ok(states.every(state => state.status === 'released'), JSON.stringify(states));
  checks.push('real ask.js completion and preparation-error paths release capture ownership and record lifecycle receipts');

  console.log(JSON.stringify({ status: 'PASS', checks, paidCalls: 0,
    scope: 'isolated disposable Git repositories and source copies only',
    limitations: ['interrupted or unknown owners remain preserved for explicit later resolution',
      'no host archives reclaimed, no production review/model dispatch or service operation performed'] }, null, 2));
}

if (process.argv[2] === 'reader') {
  (async () => {
    const acquired = await acquireReviewSource(process.argv[3], { gitRepoRoot: process.argv[4] });
    process.send({ ok: acquired.ok, lease: acquired.lease, reason: acquired.reason });
    if (!acquired.ok) return process.exit(1);
    process.once('message', async message => {
      assert.equal(message, 'release');
      assert.match(fs.readFileSync(path.join(process.argv[3], 'core/value.js'), 'utf8'), /return 20/);
      process.send(await releaseReviewSource(acquired.lease), () => process.exit(0));
    });
  })().catch(error => { console.error(error); process.exitCode = 1; });
} else {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
