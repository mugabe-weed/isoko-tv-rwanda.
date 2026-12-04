import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { formatDateTime, formatPublishDate } from '../../src/utils/formatters.ts';
import {
  getLocalizedPortfolioCategories,
  getLocalizedPortfolioCategoryLabel,
  getLocalizedService,
  getLocalizedServiceEditorialDetails,
  getLocalizedSpecialty,
} from '../../src/utils/localizedData.ts';
import { INITIAL_SERVICES } from '../src/data/corporateCatalog.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCALES_DIR = path.resolve(__dirname, '../../src/i18n/locales');

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

async function loadLocale(code: string): Promise<Record<string, JsonValue>> {
  const raw = await fs.readFile(path.join(LOCALES_DIR, `${code}.json`), 'utf8');
  return JSON.parse(raw) as Record<string, JsonValue>;
}

function extractPlaceholders(text: string): string[] {
  const matches = text.match(/\{\{[a-zA-Z0-9_]+\}\}/g) || [];
  return [...new Set(matches)].sort();
}

function assertLocaleParity(
  reference: JsonValue,
  candidate: JsonValue,
  localeName: string,
  keyPath = ''
) {
  if (typeof reference === 'string') {
    assert.equal(
      typeof candidate,
      'string',
      `[${localeName}] Expected string at "${keyPath}", got ${typeof candidate}`
    );
    const candidateStr = candidate as string;
    assert.ok(
      candidateStr.trim().length > 0,
      `[${localeName}] Empty translation string at "${keyPath}"`
    );
    const expectedVars = extractPlaceholders(reference);
    const actualVars = extractPlaceholders(candidateStr);
    assert.deepEqual(
      actualVars,
      expectedVars,
      `[${localeName}] Placeholder mismatch at "${keyPath}": expected ${JSON.stringify(expectedVars)}, got ${JSON.stringify(actualVars)}`
    );
    return;
  }

  if (Array.isArray(reference)) {
    assert.ok(
      Array.isArray(candidate),
      `[${localeName}] Expected array at "${keyPath}"`
    );
    const candArr = candidate as JsonValue[];
    assert.equal(
      candArr.length,
      reference.length,
      `[${localeName}] Array length mismatch at "${keyPath}": expected ${reference.length}, got ${candArr.length}`
    );
    reference.forEach((item, index) => {
      assertLocaleParity(item, candArr[index], localeName, `${keyPath}[${index}]`);
    });
    return;
  }

  if (reference !== null && typeof reference === 'object') {
    assert.ok(
      candidate !== null && typeof candidate === 'object' && !Array.isArray(candidate),
      `[${localeName}] Expected object at "${keyPath}"`
    );
    const refObj = reference as Record<string, JsonValue>;
    const candObj = candidate as Record<string, JsonValue>;
    const refKeys = Object.keys(refObj).sort();
    const candKeys = Object.keys(candObj).sort();
    assert.deepEqual(
      candKeys,
      refKeys,
      `[${localeName}] Key mismatch at "${keyPath || 'root'}"`
    );
    for (const key of refKeys) {
      assertLocaleParity(
        refObj[key],
        candObj[key],
        localeName,
        keyPath ? `${keyPath}.${key}` : key
      );
    }
  }
}

describe('Multilingual (EN / RW / FR) Locale & Domain Integrity', () => {
  it('ensures en.json, rw.json, and fr.json have 100% recursive key, array-length, and placeholder parity', async () => {
    const [en, rw, fr] = await Promise.all([
      loadLocale('en'),
      loadLocale('rw'),
      loadLocale('fr'),
    ]);

    assertLocaleParity(en, rw, 'rw');
    assertLocaleParity(en, fr, 'fr');
  });

  it('localizes all 6 services, deliverables, approach steps, FAQs, portfolio categories, and specialties in EN, RW, and FR', () => {
    const languages = ['en', 'rw', 'fr'] as const;

    for (const lang of languages) {
      const categories = getLocalizedPortfolioCategories(lang);
      assert.equal(categories.length, 8);
      for (const cat of categories) {
        assert.ok(cat.label.trim().length > 0);
        assert.equal(getLocalizedPortfolioCategoryLabel(cat.slug, lang), cat.label);
      }

      for (const svc of INITIAL_SERVICES) {
        const localized = getLocalizedService(svc, lang);
        assert.ok(localized.title.trim().length > 0);
        assert.ok(localized.summary.trim().length > 0);
        assert.ok(localized.description.trim().length > 0);
        assert.ok(localized.deliverables.length >= 4);

        const details = getLocalizedServiceEditorialDetails(svc.slug, lang);
        assert.ok(details.approachSteps.length >= 4);
        assert.ok(details.faqs.length >= 2);
      }

      assert.ok(getLocalizedSpecialty('actor', lang).length > 0);
      assert.ok(getLocalizedSpecialty('filmmaker', lang).length > 0);
      assert.ok(getLocalizedSpecialty('voice_talent', lang).length > 0);
    }

    assert.notEqual(
      getLocalizedService(INITIAL_SERVICES[0], 'rw').title,
      getLocalizedService(INITIAL_SERVICES[0], 'en').title
    );
    assert.notEqual(
      getLocalizedService(INITIAL_SERVICES[0], 'fr').title,
      getLocalizedService(INITIAL_SERVICES[0], 'en').title
    );
  });

  it('formats dates and timestamps cleanly in English, Kinyarwanda, and French', () => {
    const sampleIso = '2026-05-14T10:30:00.000Z';
    const enDate = formatPublishDate(sampleIso, 'en');
    const rwDate = formatPublishDate(sampleIso, 'rw');
    const frDate = formatPublishDate(sampleIso, 'fr');

    assert.ok(enDate.includes('2026'));
    assert.ok(rwDate.includes('Gic') && rwDate.includes('2026'));
    assert.ok(frDate.includes('2026'));

    assert.ok(formatDateTime(sampleIso, 'rw').includes('Gic'));
    assert.ok(formatDateTime(sampleIso, 'fr').includes('2026'));
    assert.equal(formatPublishDate('not-a-date', 'rw'), 'not-a-date');
  });
});
