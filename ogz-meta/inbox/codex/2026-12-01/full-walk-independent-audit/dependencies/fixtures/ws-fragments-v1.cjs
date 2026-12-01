'use strict';

// Bounded dependency observation. Run only through scripts/test-isolated.py.
// No socket, broker, application module, credential or real state is used.
const { Receiver } = require('ws');
const receiver = new Receiver({ isServer: false, maxPayload: 1024 });
let completedMessages = 0;
receiver.on('message', () => { completedMessages += 1; });
receiver.on('error', (error) => {
  console.error(error);
  process.exitCode = 1;
});

// An unfinished binary message, followed by 511 continuation fragments.
// Exactly 512 bytes of payload; intentionally far below an exhaustion test.
receiver.write(Buffer.from([0x02, 0x01, 0x41]));
for (let i = 1; i < 512; i += 1) {
  receiver.write(Buffer.from([0x00, 0x01, 0x41]));
}

const observation = {
  scenario: 'bounded-incomplete-fragment-retention',
  wsVersion: require('ws/package.json').version,
  configuredMaxPayloadBytes: 1024,
  inputPayloadBytes: 512,
  retainedPayloadBytes: receiver._totalPayloadLength,
  retainedFragmentObjects: receiver._fragments.length,
  completedMessages,
  proves: 'The installed receiver retains one object per unfinished fragment before an application message event.',
  doesNotProve: 'No exhaustion, process termination, network exposure, production server activation or complete application authentication scenario was tested.'
};
console.log(JSON.stringify(observation));
receiver.destroy();
