import { describe, expect, it } from 'vitest';
import { parseBurpXml } from '@/lib/http-inspector/reader';
import { demoHttpXml } from '@/lib/http-inspector/demo';
import { diffLines, endpoints, extendedObservations, toCurl, transform } from '@/lib/http-inspector/analysis';

const entries = parseBurpXml(demoHttpXml);
describe('HTTP Inspector analysis', () => {
  it('groups numeric path IDs into one endpoint with its inputs', () => {
    const users = endpoints(entries).find(e => e.path === '/v1/users/{id}');
    expect(users?.ids).toEqual([5, 6]);
    expect(users?.params).toContain('access_token');
  });
  it('flags reflected CORS, tokens in URLs and error details', () => {
    const titles = extendedObservations(entries).map(h => h.title);
    expect(titles).toEqual(expect.arrayContaining(['Permissive CORS', 'Sensitive-looking values in the URL', 'Detailed error text in responses', 'Server version disclosure']));
  });
  it('quotes cURL arguments safely', () => {
    expect(toCurl(entries[1]!)).toContain("--data-raw 'username=learner&password=example-only'");
  });
  it('diffs and decodes', () => {
    expect(diffLines('a\nb', 'a\nc').map(l => l.kind)).toEqual(['same', 'remove', 'add']);
    expect(transform('aGk=', 'base64-decode')).toBe('hi');
    expect(transform('<a>', 'html-encode')).toBe('&lt;a&gt;');
    expect(transform('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiI0MiJ9.x', 'jwt')).toContain('"sub": "42"');
  });
});
