/** Illustrative Wireshark display filter examples; every filter also compiles in Pktivo's filter engine (see src/test/filter-examples.test.ts). */
export interface FilterExample { filter: string; meaning: string; tip?: string }
export interface FilterGroup { id: string; title: string; intro: string; examples: FilterExample[] }

export const FILTER_GROUPS: FilterGroup[] = [
  { id: 'addresses', title: 'Filter by device or address', intro: 'Start with the device you care about. Replace the example addresses with your own.', examples: [
    { filter: 'ip.addr == 192.168.1.10', meaning: 'IPv4 packets sent to or from 192.168.1.10.' },
    { filter: 'ip.src == 192.168.1.10', meaning: 'Only packets this device sent.' },
    { filter: 'ip.dst == 192.168.1.10', meaning: 'Only packets sent to this device.' },
    { filter: 'ip.addr == 192.168.1.10 and ip.addr == 8.8.8.8', meaning: 'Traffic between these two addresses.' },
    { filter: '!(ip.addr == 192.168.1.10)', meaning: 'Hide one noisy device.', tip: 'Use !(ip.addr == x) rather than ip.addr != x: a packet has two addresses, so != can still match it.' },
    { filter: 'ipv6.addr == fe80::1', meaning: 'IPv6 packets to or from this address.' },
    { filter: 'eth.addr == 00:11:22:33:44:55', meaning: 'Frames to or from one network card (MAC address).' },
  ] },
  { id: 'ports', title: 'Filter by port and protocol', intro: 'A bare protocol name keeps every packet that contains that protocol.', examples: [
    { filter: 'dns', meaning: 'Name lookups and replies.' },
    { filter: 'tcp.port == 443', meaning: 'TCP on port 443, usually HTTPS. The port alone does not prove it.' },
    { filter: 'tcp.port == 80 or tcp.port == 443', meaning: 'Common web ports.' },
    { filter: 'udp.port == 53', meaning: 'Classic DNS over UDP.' },
    { filter: 'tcp.dstport == 22', meaning: 'Connections heading to an SSH server.' },
    { filter: 'arp or icmp', meaning: 'Local address lookups and ping-style messages.' },
    { filter: 'dhcp', meaning: 'Devices asking for and receiving an IP address.' },
    { filter: 'not arp and not mdns and not ssdp', meaning: 'Hide common background chatter.' },
  ] },
  { id: 'tcp', title: 'TCP connections and problems', intro: 'TCP flags show how connections start, end or are refused.', examples: [
    { filter: 'tcp.flags.syn == 1 and tcp.flags.ack == 0', meaning: 'Connection attempts (the first SYN).' },
    { filter: 'tcp.flags.syn == 1 and tcp.flags.ack == 1', meaning: 'Servers accepting a connection (SYN-ACK).' },
    { filter: 'tcp.flags.reset == 1', meaning: 'Connections that were reset, often refused or aborted.' },
    { filter: 'tcp.flags.fin == 1', meaning: 'Connections closing normally.' },
    { filter: 'tcp.stream == 0', meaning: 'Everything in the first TCP conversation.', tip: 'Change the number to step through conversations.' },
    { filter: 'tcp.len > 0', meaning: 'TCP packets that carry data, hiding bare acknowledgements.' },
    { filter: 'tcp.window_size == 0', meaning: 'A receiver saying “stop, I am full”.' },
  ] },
  { id: 'apps', title: 'DNS, web and TLS', intro: 'Application fields let you search by name instead of address.', examples: [
    { filter: 'dns.qry.name contains "example"', meaning: 'Lookups whose name contains “example”.' },
    { filter: 'dns.flags.response == 0', meaning: 'DNS questions only.' },
    { filter: 'dns.flags.rcode != 0', meaning: 'DNS replies reporting an error, such as a name that does not exist.' },
    { filter: 'http.request', meaning: 'Unencrypted HTTP requests.' },
    { filter: 'http.request.method == "POST"', meaning: 'Forms or uploads sent over plain HTTP.' },
    { filter: 'http.response.code >= 400', meaning: 'Plain HTTP errors (4xx and 5xx).' },
    { filter: 'http.host == "example.com"', meaning: 'Plain HTTP requests for one website.' },
    { filter: 'tls.handshake.type == 1', meaning: 'TLS Client Hello messages, the start of an encrypted session.' },
    { filter: 'tls.handshake.extensions_server_name contains "example"', meaning: 'TLS sessions whose requested site name (SNI) contains “example”.', tip: 'The content stays encrypted; only the requested name is visible.' },
  ] },
  { id: 'frames', title: 'Size, time and numbers', intro: 'Frame fields work on every packet, whatever its protocol.', examples: [
    { filter: 'frame.len > 1000', meaning: 'Large frames, often file transfers or video.' },
    { filter: 'frame.time_relative <= 10', meaning: 'Packets from the first ten seconds of the capture.' },
    { filter: 'frame.number >= 100 and frame.number <= 200', meaning: 'A range of packet numbers.' },
    { filter: 'ip.ttl < 5', meaning: 'Packets close to running out of hops.' },
    { filter: 'icmp.type == 8', meaning: 'Ping requests (echo request).' },
  ] },
];
