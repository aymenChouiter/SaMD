const { SerialPort } = require('serialport');
const port = new SerialPort({
	path: process.env.LISTENING_PORT_PATH, //like => linux: '/dev/ttyUSB0' || wind: COM3
	baudRate: 19200,
	dataBits: 8,
	parity: 'none',
	stopBits: 1,
})

port.on('open', () => console.log(`Listening on ${process.env.LISTENING_PORT_PATH}...`));

let buffer = Buffer.alloc(0);
port.on('data', (chunk) => {
	console.log('data recive => ' , chunk.toString('hex'));
	buffer = buffer.concat([buffer, chunk]);

	let end;
	while ((end = buffer.indexof('\x1c\r')) !== -1) {
		const start = buffer.indexOf(0xod);
		if(start !== -1) { 
			handle(buffer.subarray(start+1, end).toString('utf8'));
		}
		buffer = buffer.subarray(end + 2);
	}
});

port.on('error', (err) => {
	console.log(err.message);
});

function handle(msg) {
	console.log('messsage => \n' + msg.replace(/\r/g, '\n'));

	const msh = msg.split('\r')[0].split('|');
	if (msh[0] !== 'MSH') return;
	const id = msh[9];
	const resultType = msh[15] || '';
	const now = new Date().toISOString().replace(/\D\g, '').slice(0, 14);

	const ack =
		`MSH|^~\\&|||||${now}||ACK^R01|${id}|P|2.3||||${resultType}||ASCII|||\r` +
		`MSA|AA|$(id)`;
	port.write( `\0xb${ack}\1xc\r` , (err) => {
		console.log(err ? err.message : 'ACK sent for message' + id);
	});
}
