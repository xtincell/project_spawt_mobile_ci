// @vitest-environment node
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildReleases, releaseTransport, fetchVerifiedRelease, renderDownloadRoutes, validateDownloadConfig, validateRelease, validateBetaRelease } from '../fetch-android.mjs';

const current = JSON.parse(readFileSync(new URL('../android-release.json', import.meta.url)));
const history = JSON.parse(readFileSync(new URL('../android-history.json', import.meta.url)));
const folders = [];
const directory = () => { const folder = mkdtempSync(path.join(tmpdir(), 'spawt-apk-test-')); folders.push(folder); return folder; };
const bytes = Buffer.from('PK\x03\x04bounded-download-fixture');
const fixture = { ...current, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
afterEach(() => folders.splice(0).forEach(folder => rmSync(folder, { recursive: true, force: true })));

describe('Android artifact transport', () => {
  it('retains the previous version and preserves exact public archive targets', () => {
    const previous = Math.max(...history.releases.map(release => release.build));
    const retained = validateDownloadConfig(current, history).map(release => release.build);
    expect(retained[0]).toBe(current.build);
    expect(retained).toContain(previous);
    expect(retained).toContain(45);
    const routes = renderDownloadRoutes(current, history);
    expect(routes).toContain('location = /downloads/spawt-latest.apk {');
    expect(routes).toContain(`return 307 "/downloads/${current.fileName}";`);
    expect(routes).toContain('add_header Cache-Control "no-store" always;');
    for (const release of history.releases.filter(release => !release.retainedLocally)) {
      expect(routes).toContain(`location = /downloads/${release.fileName} {`);
      expect(routes).toContain(`return 307 "${release.url}";`);
      if (release.checksumUrl) expect(routes).toContain(`return 307 "${release.checksumUrl}";`);
    }
    expect(routes).not.toContain('$arg_');
    expect(routes).not.toContain('location ~');
    for (const release of history.releases.filter(release => release.retainedLocally)) {
      expect(routes).not.toContain(`location = /downloads/${release.fileName}`);
    }
  });

  it('rejects ambiguous versions and untrusted archive destinations', () => {
    expect(() => validateDownloadConfig(current, { releases: [history.releases[0], history.releases[0]] })).toThrow('Ambiguous');
    expect(() => validateDownloadConfig(current, { releases: [{ ...history.releases[0], url: 'https://example.com/a.apk' }] })).toThrow('origin');
    expect(() => validateDownloadConfig(current, { releases: [{ ...history.releases[0], checksumUrl: current.url }] })).toThrow('origin');
    expect(() => validateDownloadConfig({ ...current, fileName: 'spawt-1.1.1-build35.apk' }, history)).toThrow('manifest');
  });

  it('only publishes a complete verified binary and its checksum', async () => {
    const output = directory();
    const fetcher = vi.fn(async () => new Response(bytes));
    await expect(fetchVerifiedRelease(fixture, output, fetcher)).resolves.toEqual({ fileName: fixture.fileName, bytes: fixture.bytes, sha256: fixture.sha256 });
    expect(readFileSync(path.join(output, fixture.fileName))).toEqual(bytes);
    expect(readFileSync(path.join(output, `${fixture.fileName}.sha256`), 'utf8')).toBe(`${fixture.sha256}  ${fixture.fileName}\n`);
    expect(readdirSync(output).some(name => name.endsWith('.part'))).toBe(false);
  });

  it.each(['truncated', 'oversized', 'changed', 'not-apk', 'interrupted'])('rejects %s bytes without replacing an existing valid file', async fault => {
    const output = directory();
    const destination = path.join(output, fixture.fileName);
    writeFileSync(destination, bytes);
    let body = fault === 'truncated' ? bytes.subarray(0, -1) : fault === 'oversized' ? Buffer.concat([bytes, Buffer.from('x')]) : Buffer.from(bytes);
    let expected = fixture;
    if (fault === 'changed') body[8] ^= 1;
    if (fault === 'not-apk') { body[0] = 0; expected = { ...fixture, sha256: createHash('sha256').update(body).digest('hex') }; }
    const fetcher = async () => fault === 'interrupted'
      ? new Response(new ReadableStream({ pull(controller) { controller.error(new Error('connection interrupted')); } }))
      : new Response(body);
    await expect(fetchVerifiedRelease(expected, output, fetcher)).rejects.toThrow();
    expect(readFileSync(destination)).toEqual(bytes);
    expect(readdirSync(output)).toEqual([fixture.fileName]);
  });

  it('stops before publishing anything when the release does not exist', async () => {
    const output = directory();
    await expect(fetchVerifiedRelease(fixture, output, async () => new Response(null, { status: 404 }))).rejects.toThrow('HTTP 404');
    expect(readdirSync(output)).toEqual([]);
  });
});

describe('ARM-only direct APK', () => {
  const arm = { ...current, version: '1.1.8', build: 60, fileName: 'spawt-1.1.8-build60.apk',
    url: 'https://github.com/xtincell/spawt-ci-mobile-v1-mvp/releases/download/local-build-android-2026-11-30-60-arm/spawt-1.1.8-build60.apk' };
  it('accepts the -arm pre-release of the same build, keeping the public file name', () => {
    expect(validateRelease(arm)).toBe(arm);
  });
  it('still refuses any other tag suffix or a renamed file', () => {
    expect(() => validateRelease({ ...arm, url: arm.url.replace('-60-arm/', '-60-x86/') })).toThrow('Invalid release download origin');
    expect(() => validateRelease({ ...arm, url: arm.url.replace('build60.apk', 'build60-arm.apk') })).toThrow('Invalid release download origin');
  });
});

it('keeps the signed beta download independent of the stable route', async () => {
  const beta = {
    ...fixture,
    build: 4,
    version: '1.2.0-beta.4',
    fileName: 'spawt-beta-4.apk',
    url: 'https://github.com/xtincell/spawt-ci-mobile-v1-mvp/releases/download/spawt-beta-android-4/spawt-beta-4.apk',
    certificateSha256: 'a'.repeat(64),
  };
  const routes = renderDownloadRoutes(current, history, beta);
  expect(routes).toContain('return 307 "/downloads/' + current.fileName + '";');
  expect(routes).toContain('return 307 "/downloads/' + beta.fileName + '";');
  expect(() => validateBetaRelease({ ...beta, certificateSha256: '' })).toThrow('manifest');
  expect(() => validateBetaRelease({ ...beta, url: current.url })).toThrow('origin');
  const output = directory();
  await fetchVerifiedRelease(beta, output, async () => new Response(bytes));
  expect(readFileSync(path.join(output, beta.fileName))).toEqual(bytes);
});
describe('Build de la vitrine', () => {
  it('prépare seulement le fichier courant et conserve la liste des archives', () => {
    expect(buildReleases(current, history)).toEqual([current]);
    const all = buildReleases(current, history, true);
    expect(all).toEqual(validateDownloadConfig(current, history));
    expect(all.some(r => r.build === 64)).toBe(true);
    expect(renderDownloadRoutes(current, history)).not.toContain(current.url);
  });
  it('ne transmet aucune redirection tierce au navigateur', async () => {
    const transport = vi.fn(async () => Response.redirect("https://example.org/other", 302));
    await expect(releaseTransport(current.url, {}, transport)).rejects.toThrow('Unexpected asset host');
    expect(transport).toHaveBeenCalledTimes(1);
  });
  it('vérifie les octets du CDN sans accepter de seconde redirection', async () => {
    const transport = vi.fn().mockResolvedValueOnce(Response.redirect('https://release-assets.githubusercontent.com/test',302))
      .mockResolvedValueOnce(new Response(bytes));
    const output = directory();
    await fetchVerifiedRelease(fixture,output,(url,init) => releaseTransport(url,init,transport));
    expect(transport.mock.calls[1][1]).toMatchObject({redirect:'manual',credentials:'omit'});
    expect(readFileSync(path.join(output, fixture.fileName))).toEqual(bytes);
    await expect(fetchVerifiedRelease(fixture, output, async () => new Response(bytes,{status:206}))).rejects.toThrow('HTTP 206');
  });
});
