# Independent Astra review — unattended APT restart selection

December 14, 2026. This was the aligned reviewer's second, sequential question,
separate from the orderly-shutdown question. No Mercury request was made under
Trey's standing clean-Astra exception. The reviewer did not read the maintenance
fixture/results/README, incident report or changelog body, and ran no services,
PM2 commands, needrestart, tests or paid requests.

Candidate tree `6eb0a2592a63a1b4a3f3eb671143496e669e8b16`, base
`7a9d668db703416290f67d108ff78ee24e9eb640`; candidate SHA-256
`8daf14968febe491c8cfbc305d6ac94cbec35270e191b828d9daa2df7d25e8db`.

**Outcome: no_break_found for the installed default unattended APT selection
path.** Installed needrestart is 3.11. The reviewer independently established:

- The APT hook invokes `apt-pinvoke -m u`, reaching automatic mode in the current
  Ubuntu configuration: `99needrestart:8`, `apt-pinvoke:27`, `needrestart:252`.
- The main configuration loads conf.d files after its base rules. This snippet
  adds one exact-name override without replacing other rules: `needrestart.conf:81`
  and `:261`; there was no competing installed conf.d file at review time.
- The first matching override value zero puts this service in skipped services
  before restart-command construction: `needrestart:1135-1184`.
- The deferred command is printed without execution after the selected commands
  run: `needrestart:1187`, `UI/Ubuntu.pm:129`. Detection remains available because
  this is an override, not a blacklist: `needrestart:918`, `:1142`.

## Tradeoff and limits

PM2 and its apps can continue using an old mapped library after a package update.
An operator must deliberately activate the update later; an applicable security
or reliability fix is not active in that running process merely because the
package installed. A deferred log line is neither an acknowledgment nor a
scheduled maintenance action.

The exact-name rule does not intercept direct systemctl commands, host reboots,
independent package restart scripts, another PM2 unit name or an alternative
needrestart configuration. Future competing overrides can change first-match
selection. An interactive operator can explicitly elect to restart the service.
None of these boundaries is presented as a prohibition the snippet provides.

This source review is complemented by the parent's installed-selection-loop
receipt. No actual package upgrade was run to manufacture a live restart event.
