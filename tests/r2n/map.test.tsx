import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { findLesson, lessonsOf } from '../../src/r2n/curriculum';
import { appKinds, areas, efforts } from '../../src/r2n/map/areas';
import { entries, findEntry, matches, NO_FILTER, strayFiles } from '../../src/r2n/map';
import { related } from '../../src/r2n/related';
import { parseHash } from '../../src/r2n/route';
import { parseMarks } from '../../src/r2n/storage';

/** `AREA=sensors npx vitest run tests/r2n/map.test.tsx` checks one area. */
const list = entries.filter((entry) => !process.env.AREA || entry.area === process.env.AREA);
const DOCS =
  /^https:\/\/([a-z0-9-]+\.)*(android\.com|google\.com|google\.dev|googleblog\.com|firebase\.dev|apple\.com|reactnative\.dev|expo\.dev|github\.com|github\.io|swmansion\.com|shopify\.com|npmjs\.com|w3\.org|khronos\.org|microsoft\.com|notifee\.app|reactnavigation\.org|margelo\.com|passkeys\.dev|fidoalliance\.org|amazon\.com|samsung\.com|bluetooth\.com|mapbox\.com|react-native-ble-plx\.[a-z]+|react-native-vision-camera\.com|callstack\.com|rnfirebase\.io)\//;
const SINCE = /^(Any version|(Android \d+(\.\d+)?|iOS \d+(\.\d+)?|iPadOS \d+(\.\d+)?|watchOS \d+(\.\d+)?|tvOS \d+(\.\d+)?|macOS \d+(\.\d+)?|Wear OS \d+(\.\d+)?|visionOS \d+(\.\d+)?))$/;

describe('the map', () => {
  it('has unique ids, and things in every area', () => {
    expect(new Set(entries.map((entry) => entry.id)).size).toBe(entries.length);
    for (const area of areas) expect(entries.filter((entry) => entry.area === area.id).length, area.id).toBeGreaterThanOrEqual(6);
    expect(strayFiles, 'every file in map/ideas needs a row in areas.ts').toEqual([]);
  });

  it('links lessons and the map both ways', () => {
    for (const links of Object.values(related)) {
      for (const { href } of links) {
        const route = parseHash(href);
        expect(route.page === 'lesson' ? findLesson(route.key) : route.page === 'map' && route.id && findEntry(route.id), href).toBeTruthy();
      }
    }
    for (const key of Object.keys(related)) expect(findLesson(key), key).toBeDefined();
    for (const lesson of lessonsOf('possible')) {
      if (lesson.id !== 'finding-new') expect(entries.some((entry) => entry.lesson === lesson.key), `nothing on the map links to ${lesson.key}`).toBe(true);
    }
  });

  it('filters by platform and work together', () => {
    const show = (change: Partial<typeof NO_FILTER>) => entries.filter((entry) => matches(entry, { ...NO_FILTER, ...change }, { [entries[0].id]: { seen: 'new', wants: true } }));
    expect(show({})).toHaveLength(entries.length);
    expect(show({ mark: 'new' })).toEqual([entries[0]]);
    expect(show({ mark: 'wants' })).toEqual([entries[0]]);
    expect(show({ mark: 'none' })).toHaveLength(entries.length - 1);
    for (const { id } of efforts) for (const entry of show({ platform: 'ios', effort: id })) expect(entry.ios && entry.ios.effort).toBe(id);
    expect(show({ text: 'ZZZ nothing' })).toHaveLength(0);
    for (const { id } of appKinds) for (const entry of show({ app: id })) expect(entry.apps).toContain(id);
  });

  it('drops broken saved marks', () => {
    expect(parseMarks('nope')).toEqual({});
    expect(parseMarks('[1]')).toEqual({});
    expect(parseMarks('{"a":{"seen":"x"},"b":{"seen":"new","wants":true},"c":3}')).toEqual({ b: { seen: 'new', wants: true } });
  });

  for (const entry of list) {
    it(`${entry.area}: ${entry.id}`, () => {
      const { android, ios, picture, docs } = entry;
      expect(entry.id).toMatch(/^[a-z0-9-]+$/);
      expect(android || ios, 'one platform must have it').toBeTruthy();
      if (!android || !ios) expect(entry.gap, 'say in `gap` what comes closest on the other platform').toBeTruthy();
      for (const support of [android, ios]) if (support) expect(support.since).toMatch(SINCE);
      const limits = { name: 44, what: 150, use: 150, gap: 180, how: 260, trap: 260, makers: 240, unsure: 240 } as const;
      for (const [key, most] of Object.entries(limits)) {
        const text = entry[key as keyof typeof limits];
        if (text === undefined) continue;
        expect(text.length, `${key} is too long: ${text}`).toBeLessThanOrEqual(most);
        expect(text, key).not.toMatch(/—|\bjust\b|\bsimply\b|\bobviously\b|'/);
        expect((text.match(/`/g) ?? []).length % 2, `${key}: a backtick is not closed`).toBe(0);
        expect((text.replace(/`[^`]*`/g, '').match(/\*\*/g) ?? []).length % 2, `${key}: ** is not closed`).toBe(0);
      }
      expect(entry.name).not.toMatch(/[`*]/);

      const kinds = appKinds.map((kind) => kind.id as string);
      expect(entry.apps?.length ?? 0, 'say in `apps` which one to four kinds of real apps use it').toBeGreaterThanOrEqual(1);
      expect(entry.apps!.length).toBeLessThanOrEqual(4);
      expect(new Set(entry.apps).size, 'an app kind is there twice').toBe(entry.apps!.length);
      for (const kind of entry.apps!) expect(kinds, kind).toContain(kind);
      if (entry.variants) {
        expect(entry.variants.length, '`variants` needs two to five').toBeGreaterThanOrEqual(2);
        expect(entry.variants.length, '`variants` needs two to five').toBeLessThanOrEqual(5);
        expect(new Set(entry.variants.map((variant) => variant.name)).size, 'two variants have the same name').toBe(entry.variants.length);
        for (const variant of entry.variants) {
          expect(variant.name.length, `variant name is too long: ${variant.name}`).toBeLessThanOrEqual(40);
          expect(variant.name).not.toMatch(/[`*]/);
          expect(variant.about.length, `variant about is too long: ${variant.about}`).toBeLessThanOrEqual(140);
          expect(`${variant.name} ${variant.about}`, 'variant').not.toMatch(/—|\bjust\b|\bsimply\b|\bobviously\b|'/);
          expect((variant.about.match(/`/g) ?? []).length % 2, `${variant.name}: a backtick is not closed`).toBe(0);
          if (variant.only) expect(entry[variant.only], `${variant.name} is only on ${variant.only}, but ${variant.only} can't do this thing`).toBeTruthy();
        }
      }
      if (entry.seenIn) {
        expect(entry.seenIn.length, '`seenIn` needs one to five apps').toBeGreaterThanOrEqual(1);
        expect(entry.seenIn.length, '`seenIn` needs one to five apps').toBeLessThanOrEqual(5);
        expect(new Set(entry.seenIn).size, 'an app is in `seenIn` twice').toBe(entry.seenIn.length);
        for (const app of entry.seenIn) {
          expect(app.length, `app name is too long: ${app}`).toBeLessThanOrEqual(24);
          expect(app, 'name a real app in `seenIn`').not.toMatch(/^\s|\s$|[`*,]|\b(every|most|many|all)\b/i);
        }
      }
      if (entry.refs) {
        expect(entry.refs.length, '`refs` needs one to four links').toBeGreaterThanOrEqual(1);
        expect(entry.refs.length, '`refs` needs one to four links').toBeLessThanOrEqual(4);
        for (const ref of entry.refs) {
          expect(ref.url, 'a link in `refs`').toMatch(/^https:\/\/[^\s/]+\.[a-z]{2,}\/?\S*$/);
          expect(ref.url, 'no tracking bits in links').not.toMatch(/[?&](utm_|ref=|fbclid|gclid)/);
          expect(ref.title.length, `ref title is too long: ${ref.title}`).toBeLessThanOrEqual(70);
          expect(docs.map((doc) => doc.url), `${ref.url} is already in docs`).not.toContain(ref.url);
        }
        expect(new Set(entry.refs.map((ref) => ref.url)).size, 'a link is in `refs` twice').toBe(entry.refs.length);
      }
      expect(docs.length).toBeGreaterThanOrEqual(1);
      expect(docs.length).toBeLessThanOrEqual(5);
      for (const doc of docs) expect(doc.url).toMatch(DOCS);
      if (entry.lesson) expect(findLesson(entry.lesson), entry.lesson).toBeDefined();

      expect(picture.beats).toBeGreaterThanOrEqual(2);
      expect(picture.beats).toBeLessThanOrEqual(8);
      expect(picture.still).toBeLessThan(picture.beats);
      expect(picture.alt.length).toBeGreaterThan(20);
      const frames = Array.from({ length: picture.beats }, (_, beat) => renderToStaticMarkup(<svg>{picture.draw(beat)}</svg>).replace(/_[A-Za-z0-9]+_|«[^»]*»|:[a-z0-9]+:/gi, ''));
      expect(new Set(frames).size, 'nothing moves').toBeGreaterThan(1);
      for (const frame of frames) {
        expect(frame).not.toMatch(/NaN|undefined/);
        expect(frame.replace(/#000\b|#fff\b/g, ''), 'colours only through C').not.toMatch(/(fill|stroke|color)="#[0-9a-f]{3,8}"/i);
      }
    });
  }
});
