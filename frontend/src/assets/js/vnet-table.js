import { cidrToRange2, dottedToDecimal, decimalToDotted, isValidIpV4Address } from './ip.js';

// Azure reserves the network address, the next three addresses, and the
// broadcast address in every subnet.
// https://learn.microsoft.com/en-us/azure/virtual-network/virtual-networks-faq#are-there-any-restrictions-on-using-ip-addresses-within-these-subnets
export const AZURE_RESERVED_START = 4;
export const AZURE_RESERVED_END = 1;

// Smallest IPv4 subnet is /29, largest is /2.
// https://learn.microsoft.com/en-us/azure/virtual-network/virtual-networks-faq#how-small-and-how-large-can-virtual-networks-and-subnets-be
export const AZURE_SMALLEST_MASK = 29;
export const AZURE_LARGEST_SUBNET_MASK = 2;

/**
 * Whether a row has a complete, valid CIDR
 * @param {{ ipAddress: string, mask: string }} row
 */
export function hasCidr(row) {
  return isValidIpV4Address(row.ipAddress) && Boolean(row.mask);
}

/**
 * Prefix length of a mask such as '/24'
 * @param {string} mask
 */
export function maskLength(mask) {
  return Number(mask.substring(1));
}

/**
 * Number of addresses in a block
 * @param {string} mask Slash and prefix length, e.g. '/24'
 */
export function cidrSize(mask) {
  return 2 ** (32 - maskLength(mask));
}

/**
 * First and last address of a row's CIDR, in decimal
 * @param {{ ipAddress: string, mask: string }} row
 * @returns {{ start: number, end: number }}
 */
export function cidrBounds(row) {
  const { start, end } = cidrToRange2(row.ipAddress, row.mask);
  return { start: dottedToDecimal(start), end: dottedToDecimal(end) };
}

/**
 * The network address for an IP address and mask, e.g. 10.0.0.5 + /24 → 10.0.0.0
 * @param {string} ipAddress
 * @param {string} mask
 */
export function networkAddress(ipAddress, mask) {
  return cidrToRange2(ipAddress, mask).start;
}

/**
 * First and last usable address in an Azure subnet, in dotted-decimal format
 * @param {{ ipAddress: string, mask: string }} subnet
 */
export function azureUsableRange(subnet) {
  const { start, end } = cidrBounds(subnet);
  return {
    start: decimalToDotted(start + AZURE_RESERVED_START),
    end: decimalToDotted(end - AZURE_RESERVED_END),
  };
}

/**
 * Number of addresses Azure lets you use in a subnet
 * @param {{ mask: string }} subnet
 */
export function azureUsableCount(subnet) {
  return cidrSize(subnet.mask) - AZURE_RESERVED_START - AZURE_RESERVED_END;
}

/**
 * Formats a row as CIDR notation, or '' when it has none
 * @param {{ ipAddress: string, mask: string }} row
 */
export function formatCidr(row) {
  return hasCidr(row) ? `${row.ipAddress}${row.mask}` : '';
}

function overlaps(a, b) {
  return a.start <= b.end && b.start <= a.end;
}

function label(row, fallback) {
  return row.name ? `'${row.name}'` : `${fallback} ${formatCidr(row)}`;
}

/**
 * Problems with each virtual network, keyed by row id
 * @param {Array} virtualNetworks
 * @returns {Map<number, string[]>}
 */
export function virtualNetworkIssues(virtualNetworks) {
  const issues = new Map(virtualNetworks.map(vnet => [vnet.id, []]));
  const withCidr = virtualNetworks.filter(hasCidr);

  withCidr.forEach((a, i) => {
    withCidr.slice(i + 1).forEach(b => {
      if (overlaps(cidrBounds(a), cidrBounds(b))) {
        issues.get(a.id).push(`Overlaps ${label(b, 'VNet')}`);
        issues.get(b.id).push(`Overlaps ${label(a, 'VNet')}`);
      }
    });
  });

  return issues;
}

/**
 * Problems with each subnet, keyed by row id
 * @param {Array} subnets
 * @param {Array} virtualNetworks
 * @returns {Map<number, string[]>}
 */
export function subnetIssues(subnets, virtualNetworks) {
  const issues = new Map(subnets.map(subnet => [subnet.id, []]));
  const vnetById = new Map(virtualNetworks.map(vnet => [vnet.id, vnet]));

  subnets.forEach(subnet => {
    const vnet = vnetById.get(subnet.vnetId);
    if (!vnet) {
      issues.get(subnet.id).push('No virtual network');
    }
    if (!hasCidr(subnet)) {
      return;
    }
    if (maskLength(subnet.mask) < AZURE_LARGEST_SUBNET_MASK) {
      issues.get(subnet.id).push(`Larger than Azure's largest subnet (/${AZURE_LARGEST_SUBNET_MASK})`);
    }
    if (vnet && hasCidr(vnet)) {
      const inner = cidrBounds(subnet);
      const outer = cidrBounds(vnet);
      if (inner.start < outer.start || inner.end > outer.end) {
        issues.get(subnet.id).push(`Outside ${label(vnet, 'VNet')} (${formatCidr(vnet)})`);
      }
    }
  });

  // Subnets only need to be unique within their own virtual network.
  const withCidr = subnets.filter(subnet => hasCidr(subnet) && vnetById.has(subnet.vnetId));
  withCidr.forEach((a, i) => {
    withCidr.slice(i + 1).forEach(b => {
      if (a.vnetId === b.vnetId && overlaps(cidrBounds(a), cidrBounds(b))) {
        issues.get(a.id).push(`Overlaps ${label(b, 'subnet')}`);
        issues.get(b.id).push(`Overlaps ${label(a, 'subnet')}`);
      }
    });
  });

  return issues;
}

/**
 * Addresses in a virtual network taken by its subnets
 * @param {{ id: number }} vnet
 * @param {Array} subnets
 */
export function allocatedAddresses(vnet, subnets) {
  return subnets
    .filter(subnet => subnet.vnetId === vnet.id && hasCidr(subnet))
    .reduce((total, subnet) => total + cidrSize(subnet.mask), 0);
}
