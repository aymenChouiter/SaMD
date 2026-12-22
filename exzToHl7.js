const ITEM_MAP = {
  '01': { code: '2951-2', name: 'Sodium', unit: 'mmol/L' },
  '02': { code: '2823-3', name: 'Potassium', unit: 'mmol/L' },
  '03': { code: '2075-0', name: 'Chloride', unit: 'mmol/L' },
};

function mapAbnormalFlag(code) {
  if (code === 'H') return 'H';
  if (code === 'L') return 'L';
  return 'N';
}

function exZHexToHL7(hexInput) {
  const cleanHex = hexInput.trim().replace(/\s+/g, '');
  const buf = Buffer.from(cleanHex, 'hex');

  if (buf.length !== 71 || buf[0] !== 0x02 || buf[buf.length - 1] !== 0x03) {
    throw new Error(`Invalid EX-Z frame. Expected 71 bytes (0x02..0x03), got ${buf.length}`);
  }

  const ascii = buf.toString('ascii');

  const date = ascii.slice(1, 9);
  const time = ascii.slice(9, 15);
  const tableNo = ascii.slice(15, 17).trim();
  const cupNo = ascii.slice(17, 19).trim();
  const seqNo = ascii.slice(19, 23).trim();
  const idNo = ascii.slice(23, 40).trim() || `SEQ${seqNo}`;
  const measClass = ascii.slice(40, 41).trim();
  const measMode = ascii.slice(41, 42).trim();
  const reMeas = ascii.slice(42, 43).trim();

  const rawItems = [
    {
      itemNo: ascii.slice(43, 45).trim(),
      value: ascii.slice(45, 50).trim(),
      abnormal: ascii.slice(50, 51).trim(),
      error: ascii.slice(51, 52).trim(),
    },
    {
      itemNo: ascii.slice(52, 54).trim(),
      value: ascii.slice(54, 59).trim(),
      abnormal: ascii.slice(59, 60).trim(),
      error: ascii.slice(60, 61).trim(),
    },
    {
      itemNo: ascii.slice(61, 63).trim(),
      value: ascii.slice(63, 68).trim(),
      abnormal: ascii.slice(68, 69).trim(),
      error: ascii.slice(69, 70).trim(),
    },
  ];

  const timestamp = `${date}${time}`;
  const msgControlId = `${date}${time}${seqNo || '0000'}`;
  const placerOrderNo = `${seqNo}-${tableNo}-${cupNo}`;

  const segments = [
    `MSH|^~\\&|EX-D^JOKOH|LAB|LIS|HOSPITAL|${timestamp}||ORU^R01|${msgControlId}|P|2.5`,
    `PID|1||${idNo}^^^MRN||UNKNOWN`,
    `OBR|1|${placerOrderNo}|${placerOrderNo}|ELECTROLYTES^Electrolyte Panel|||${timestamp}|||||||${measMode}|${measClass}${reMeas === '1' ? '-REMEAS' : ''}`,
  ];

  let obxIndex = 1;
  for (const item of rawItems) {
    if (!item.itemNo || item.itemNo === '00') continue;

    const meta = ITEM_MAP[item.itemNo] || {
      code: item.itemNo,
      name: `Item-${item.itemNo}`,
      unit: '',
    };

    const hasError = Boolean(item.error);
    const isOverflow = item.value === '-----';
    const valueType = hasError || isOverflow || item.value === '' ? 'ST' : 'NM';
    const valToSend = hasError ? `ERR-${item.error}` : item.value;
    const abnFlag = mapAbnormalFlag(item.abnormal);
    const obsStatus = hasError || isOverflow ? 'X' : 'F';

    segments.push(
      `OBX|${obxIndex++}|${valueType}|${meta.code}^${meta.name}^LN||${valToSend}|${meta.unit}||${abnFlag}|||${obsStatus}|||${timestamp}`
    );
  }

  return segments.join('\r');
}


const sampleHex =
  '0232303236313230393232313030303031303530303132504154313030343520202020202020202041423030313134302e322020303220342e3130202030333130322e35202003';

const hl7Message = exZHexToHL7(sampleHex);
console.log(hl7Message.replace(/\r/g, '\n'));


module.exports = { exZHexToHL7 };
