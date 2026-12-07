import { describe, expect, it } from 'vitest';
import { demoHttpXml } from '@/lib/http-inspector/demo';
import { filterHttpEntries, httpCsv, MAX_EXPORT_BYTES, observations, parseBurpXml } from '@/lib/http-inspector/reader';

describe('Private Burp HTTP item reader', () => {
  it('reads plain XML messages, parameters and status without executing HTML', () => {
    const items = parseBurpXml(demoHttpXml);
    expect(items).toHaveLength(7);
    expect(items[1]?.request.body).toBe('username=learner&password=example-only');
    expect(items[3]?.response.body).toContain('<html>');
    expect(items[0]?.host).toBe('shop.example.test');
  });
  it('decodes base64 requests and responses', () => {
    const xml = '<items><item><url>https://example.test/</url><request base64="true">' + btoa('GET / HTTP/1.1\r\nHost: example.test\r\n\r\n') + '</request><response base64="true">' + btoa('HTTP/1.1 204 No Content\r\n\r\n') + '</response></item></items>';
    const entry = parseBurpXml(xml)[0];
    expect(entry?.request.headers).toEqual([{ name: 'Host', value: 'example.test' }]);
    expect(entry?.status).toBe(204);
  });
  it('rejects external XML definitions and entity payloads', () => {
    expect(() => parseBurpXml('<!DOCTYPE items SYSTEM "https://example.test/evil"><items/>')).toThrow('external');
    expect(() => parseBurpXml('<!DOCTYPE items [<!ENTITY x "payload">]><items/>')).toThrow('entities');
  });
  it('accepts a harmless Burp DOCTYPE', () => {
    expect(parseBurpXml(demoHttpXml.replace('<items>', '<!DOCTYPE items><items>'))).toHaveLength(7);
    const schema = '<!DOCTYPE items [<!ELEMENT items (item*)><!ELEMENT item ANY><!ATTLIST items burpVersion CDATA "">]>';
    expect(parseBurpXml(demoHttpXml.replace('<items>', schema + '<items>'))).toHaveLength(7);
  });
  it('rejects empty, malformed and unsupported exports', () => {
    expect(() => parseBurpXml('<items/>')).toThrow('no HTTP items');
    expect(() => parseBurpXml('<items><item>')).toThrow('malformed');
    expect(() => parseBurpXml('<issues/>')).toThrow('Save items');
  });
  it('rejects invalid base64 instead of silently dropping message contents', () => {
    expect(() => parseBurpXml('<items><item><url>https://example.test/</url><request base64="true">%%%bad</request></item></items>')).toThrow('invalid base64');
  });
  it('rejects non-HTTP URLs', () => {
    expect(() => parseBurpXml('<items><item><url>javascript:alert(1)</url></item></items>')).toThrow('not an HTTP URL');
  });
  it('limits export files to 20 MB', () => {
    expect(MAX_EXPORT_BYTES).toBe(20971520);
    expect(() => parseBurpXml('x'.repeat(MAX_EXPORT_BYTES + 1))).toThrow('larger than 20 MB');
  });
  it('rejects more than 10,000 HTTP items', () => {
    expect(() => parseBurpXml('<items>' + '<item/>'.repeat(10001) + '</items>')).toThrow('10,000');
  });
  it('filters by method, host and status family', () => {
    const entries = parseBurpXml(demoHttpXml);
    expect(filterHttpEntries(entries, 'SHOP', 'GET', '5').map(e => e.id)).toEqual([3]);
    expect(filterHttpEntries(entries, '', 'POST', '3').map(e => e.id)).toEqual([2]);
  });
  it('checks the full export for HTTP, server errors and cookie attributes', () => {
    const hints = observations(parseBurpXml(demoHttpXml));
    expect(hints.find(h => h.title === 'Unencrypted HTTP')?.ids).toEqual([4]);
    expect(hints.find(h => h.title === 'Server errors')?.ids).toEqual([3]);
    expect(hints.find(h => h.title === 'Cookies without HttpOnly')?.ids).toEqual([4]);
    expect(hints.find(h => h.title === 'Cookies without Secure')?.ids).toEqual([4]);
  });
  it('exports only filtered metadata, not saved bodies', () => {
    const csv = httpCsv(filterHttpEntries(parseBurpXml(demoHttpXml), '', 'POST', 'all'));
    expect(csv).toContain('https://shop.example.test/login');
    expect(csv).not.toContain('password=');
    expect(csv).not.toContain('/api/products');
  });
});