export interface RoomLink {
  server: string;
  secret: string;
}

const privateHost =
  /^(localhost|(127|10)(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2}|[a-z0-9-]+\.local)$/;

/** The server's base address without a trailing slash; null when invalid. Plain http is accepted on a local network only. */
export function parseServer(text: string): string | null {
  const trimmed = text.trim();
  const address = /^[a-z]+:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const match = /^(https?):\/\/([a-z0-9.-]+)(:\d{1,5})?((?:\/[^\s?#]*)?)$/i.exec(address);
  if (!match) return null;
  const [, scheme = '', host = '', port = '', path = ''] = match;
  if (scheme.toLowerCase() === 'http' && !privateHost.test(host.toLowerCase())) return null;
  return `${scheme.toLowerCase()}://${host.toLowerCase()}${port}${path.replace(/\/+$/, '')}`;
}

export const formatRoomLink = ({ server, secret }: RoomLink) => `${server}/join#${secret}`;

/** Finds the link in pasted text, which may include the message around it. */
export function parseRoomLink(text: string): RoomLink | null {
  const match = /(https?:\/\/[^\s?#]+)\/join\/?#([\w-]{43})(?![\w-])/i.exec(text);
  const server = match?.[1] ? parseServer(match[1]) : null;
  return server && match?.[2] ? { server, secret: match[2] } : null;
}
