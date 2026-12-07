
/**
 * Returns the decimal number of an IP address
 * @param {string} ipAddress IP address in dotted-decimal format
 * @returns {number} IP address in decimal format
 */
export function parseIpV4Address(ipAddress) {

  let number = 0;
  let exponent = 32 - 8;

  const segments = ipAddress.split('.');

  segments.forEach(segment => {

    const segmentNumber = parseInt(segment, 10);

    number += (segmentNumber * Math.pow(2, exponent));

    exponent -= 8

  });

  return number;
}

/**
 * Returns whether a string is an IPv4 address in dotted-decimal format
 * @param {string} ipAddress
 * @returns {boolean}
 */
export function isValidIpV4Address(ipAddress) {
  return typeof ipAddress === 'string'
    && /^((25[0-5]|(2[0-4]|1\d|[1-9]|)\d)\.?\b){4}$/.test(ipAddress);
}

export function dottedToDecimal(ipAddress) {
  return parseIpV4Address(ipAddress)
}

/**
 * 
 * @param {*} ipAddress 
 * @returns 
 */
export function dottedToBinary(ipAddress) {
  return Number(parseIpV4Address(ipAddress)).toString(2).padStart(32, '0');
}

/**
 * Returns an IP address in dotted-decimal format
 * @param {number} decimal IP address in decimal format
 * @returns {string} IP address in dotted-decimal format
 */
export function decimalToDotted(decimal) {

  let binary = Number(decimal).toString(2);

  while (binary.length != 32) {
    binary = '0' + binary;
  }

  let ipAddress = '';

  while (binary.length != 0) {

    const segmentBinary = binary.substring(0, 8);
    binary = binary.substring(8);

    const segmentNumber = parseInt(segmentBinary, 2);
    ipAddress = ipAddress + segmentNumber.toString(10);

    if (binary.length != 0) {
      ipAddress += '.';
    }

  }

  return ipAddress;
}

/**
 * 
 * @param {string} ipAddress IP address in dotted-decimal format
 * @param {string} cidr Slash '/' and decimal number 
 * @returns 
 */
export function cidrToRange(ipAddress, cidr) {

  const number = parseIpV4Address(ipAddress);

  const count = Math.pow(2, 32 - cidr.substring(1)) - 1;

  const end = number + count;

  return decimalToDotted(end);

}

/**
 * 
 * @param {*} ipAddress 
 * @param {*} mask 
 */
export function cidrToRange2(ipAddress, mask) {

  const ipAddressDecimal = BigInt(dottedToDecimal(ipAddress));
 
  const bitsForMask = BigInt(32 - Number(mask.substring(1)));

  let ipAddressDecimalStart = ipAddressDecimal >> bitsForMask;
  ipAddressDecimalStart = ipAddressDecimalStart << bitsForMask;

  const maskBinary = (1n << bitsForMask) - 1n;

  let ipAddressDecimalEnd = ipAddressDecimalStart | maskBinary

  const result = {
    start: decimalToDotted(ipAddressDecimalStart),
    end: decimalToDotted(ipAddressDecimalEnd),
  }

  return result;

}

/**
 * Returns a list of CIDRs that cover the given IP range
 * @param {string} start IP address in dotted-decimal format
 * @param {string} end IP address in dotted-decimal format
 * @returns {Array<string>} List of CIDRs
 */
export function rangeToCidrs(start, end) {
  let current = BigInt(dottedToDecimal(start));
  const last = BigInt(dottedToDecimal(end));
  const cidrs = [];

  while (current <= last) {
    // Grow the block from /32 while it stays aligned and inside the range.
    let hostBits = 0n;
    while (hostBits < 32n) {
      const next = hostBits + 1n;
      const aligned = (current & ((1n << next) - 1n)) === 0n;
      const fits = current + (1n << next) - 1n <= last;
      if (!aligned || !fits) break;
      hostBits = next;
    }
    cidrs.push(`${decimalToDotted(current)}/${32n - hostBits}`);
    current += 1n << hostBits;
  }

  return cidrs;
}

// 00000000000000001111111011111011

export function countToMasks(count) {

  const masks = [];

  let remainder = count;

  while (remainder != 0) {

    const exponent = Math.floor(Math.log2(remainder));
    const cidr = 32 - exponent;

    const added = Math.pow(2, exponent);

    masks.push(`/${cidr}`);

    remainder -= added;
  }

  return masks;

}