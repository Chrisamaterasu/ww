import test from 'node:test';
import assert from 'node:assert/strict';
import { html } from '../src/app/html.ts';

test('everything typed by a person is escaped', () => {
  const nasty = `<img src=x onerror="alert(1)">'\`&`;
  assert.equal(html`<b title="${nasty}">${nasty}</b>`.text.match(/[<>]/g)!.length, 4);
  assert.doesNotMatch(html`<b title="${nasty}"></b>`.text, /onerror="/);
  assert.equal(html`${[html`<i>1</i>`, '<']}${false}${null}${0}`.text, '<i>1</i>&#60;0');
});
