import assert from 'node:assert/strict';
import test from 'node:test';
import {
  independentApplicationHref,
  independentSourceUrl,
} from '../../integrations/shared/liveApplications.ts';

test('Yazılı Asistanı launcher always opens its dedicated Vercel application', () => {
  assert.equal(independentSourceUrl('yazili-asistani'), 'https://yazili-asistan.vercel.app/');
  assert.equal(independentApplicationHref('yazili-asistani'), 'https://yazili-asistan.vercel.app/');
});

test('Yap Hamleni launcher resolves to the chess club instead of an unrelated app', () => {
  assert.equal(independentSourceUrl('yap-hamleni'), 'https://turnuva-satranc.vercel.app/');
});


test('Mihrap ve Minber launcher resolves to the deployed Cloudflare Pages project', () => {
  assert.equal(independentSourceUrl('mihrap-ve-minber'), 'https://mihrap-ve-mimber.pages.dev/');
  assert.equal(independentApplicationHref('mihrap-ve-minber'), 'https://mihrap-ve-mimber.pages.dev/');
});
