const { SerialPort } = require('serialport');
const { exZHexToHL7 } = require('./exzToHl7');
const port = new SerialPort({
	path: '/dev/ttyUSB0',
	baudRate: 2400,
	dataBits: 7,
	parity: 'even',
	stopBits: 2,
})

port.on('open', () => console.log('Listening on /dev/ttyUSB0...'));
/*port.on('data', (line) => console.log(line));*/

let buffer = Buffer.alloc(0);
port.on('data', (chunk) => {
  
  console.log('Raw chunk (HEX):', chunk.toString('hex'));
  buffer = Buffer.concat([buffer, chunk]);
  
  const stxIndex = buffer.indexOf(0x02);
  if (stxIndex === -1) {
    buffer = Buffer.alloc(0);
    return;
  }
  
  const etxIndex = buffer.indexOf(0x03, stxIndex >= 0 ? stxIndex : 0);

  if (stxIndex !== -1 && etxIndex !== -1 && etxIndex > stxIndex) {
    const frame = buffer.subarray(stxIndex, etxIndex + 1);
    console.log('Frame length:', frame.length);
    console.log('ASCII:', frame.toString('ascii'));
    console.log('HEX:', frame.toString('hex'));
    try {
      const hl7 = exZHexToHL7(frame.toString('hex'));
      console.log('HL7:\n' + hl7);
    } catch (err) {
      console.error('Parse error:', err.message);
    }
    buffer = buffer.subarray(etxIndex + 1);
  }
});


port.on('error', (err) => {
  console.error('Serial error:', err.message);
});





