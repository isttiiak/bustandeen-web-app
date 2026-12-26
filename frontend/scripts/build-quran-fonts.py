"""Builds the two Quran reader fonts in src/assets/fonts.

Tanzil's Uthmani text writes the sequential tanwin (izhar is stacked, idgham and
ikhfa are sequential) as a tanwin followed by a small meem, and iqlab the same
way with the other small meem. Ordinary Unicode fonts draw both as a tanwin plus
a meem, so a reader sees a meem that a printed mushaf does not have. The text is
never changed. This adds three rules to the font:

  tanwin + the "sequential" small meem  -> the font's own sequential tanwin
  tanwin + the "iqlab" small meem       -> a single stroke + the small meem

Usage (Python with fonttools, brotli and uharfbuzz):
  python build-quran-fonts.py NotoNaskhArabic.ttf ScheherazadeNew-Regular.ttf

Inputs are the published files (github.com/google/fonts, SIL OFL 1.1). The
output has its own family names: the licence reserves "Scheherazade" and "SIL".
Every ayah is shaped with the old and the new font; anything but the expected
glyph change stops the build.
"""

import collections
import json
import os
import re
import sys
import tempfile

import uharfbuzz as hb
from fontTools import subset
from fontTools.otlLib.builder import (
    buildCoverage,
    buildLigatureSubstSubtable,
    buildLookup,
    buildSingleSubstSubtable,
)
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables as ot
from fontTools.varLib import instancer

FRONTEND = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(FRONTEND, 'src', 'assets', 'fonts')
FATHATAN, DAMMATAN, KASRATAN, FATHA, DAMMA, KASRA = range(0x64B, 0x651)
HIGH_MEEM, LOW_MEEM = 0x6E2, 0x6ED
# Arabic, Arabic Supplement and Extended, the honorific ligatures, joiners, space.
UNICODES = [
    0x20, 0xA0, *range(0x600, 0x700), *range(0x750, 0x780), *range(0x8A0, 0x900),
    *range(0x200C, 0x2010), 0x25CC, 0xFD3E, 0xFD3F, 0xFDF2, 0xFDFA, 0xFDFB, 0xFDFD,
]


def shift_lookups(node, by, seen):
    """Moves every lookup reference inside the existing lookups by `by`."""
    if node is None or id(node) in seen or isinstance(node, (str, int, float, bytes)):
        return
    seen.add(id(node))
    if isinstance(node, (list, tuple)):
        for item in node:
            shift_lookups(item, by, seen)
        return
    if isinstance(node, dict):
        shift_lookups(list(node.values()), by, seen)
        return
    if hasattr(node, 'ensureDecompiled'):
        node.ensureDecompiled()
    if type(node).__name__ == 'SubstLookupRecord':
        node.LookupListIndex += by
    if hasattr(node, '__dict__'):
        for value in list(vars(node).values()):
            if type(value).__name__ not in ('OTTableReader', 'TTFont'):
                shift_lookups(value, by, seen)


def repair(font):
    cmap, glyphs, gsub = font.getBestCmap(), font.getReverseGlyphMap(), font['GSUB'].table
    assert not getattr(gsub, 'FeatureVariations', None)
    g = cmap.__getitem__
    ligature = buildLookup([buildLigatureSubstSubtable({
        (g(FATHATAN), g(LOW_MEEM)): g(0x8F0),
        (g(DAMMATAN), g(LOW_MEEM)): g(0x8F1),
        (g(KASRATAN), g(HIGH_MEEM)): g(0x8F2),
    })], 0)

    def chain(first, second):
        rule = ot.ChainContextSubst()
        rule.Format = 3
        rule.BacktrackGlyphCount, rule.BacktrackCoverage = 0, []
        rule.InputGlyphCount, rule.InputCoverage = 1, [buildCoverage(first, glyphs)]
        rule.LookAheadGlyphCount, rule.LookAheadCoverage = 1, [buildCoverage(second, glyphs)]
        record = ot.SubstLookupRecord()
        record.SequenceIndex, record.LookupListIndex = 0, 2
        rule.SubstCount, rule.SubstLookupRecord = 1, [record]
        return rule

    context = ot.Lookup()
    context.LookupType, context.LookupFlag = 6, 0
    context.SubTable = [
        chain([g(FATHATAN), g(DAMMATAN)], [g(HIGH_MEEM)]),
        chain([g(KASRATAN)], [g(LOW_MEEM)]),
    ]
    context.SubTableCount = 2
    single = buildLookup([buildSingleSubstSubtable({
        g(FATHATAN): g(FATHA), g(DAMMATAN): g(DAMMA), g(KASRATAN): g(KASRA),
    })], 0)

    shift_lookups(gsub.LookupList, 3, set())
    gsub.LookupList.Lookup[0:0] = [ligature, context, single]
    gsub.LookupList.LookupCount = len(gsub.LookupList.Lookup)
    added = 0
    for record in gsub.FeatureList.FeatureRecord:
        feature = record.Feature
        feature.LookupListIndex = [i + 3 for i in feature.LookupListIndex]
        if record.FeatureTag == 'ccmp':
            feature.LookupListIndex[0:0] = [0, 1]
            added += 1
        feature.LookupCount = len(feature.LookupListIndex)
    assert added, 'no ccmp feature to add the rules to'


def rename(font, family):
    for record in font['name'].names:
        if record.nameID in (1, 4, 16):
            record.string = family
        elif record.nameID in (3, 6):
            record.string = family.replace(' ', '') + '-Regular'


def shaped(path):
    """Every ayah as a list of (glyph name, advance, x offset, y offset)."""
    order = TTFont(path).getGlyphOrder()
    font = hb.Font(hb.Face(hb.Blob.from_file_path(path)))
    for surah in range(1, 115):
        with open(f'{FRONTEND}/public/quran/uthmani/{surah}.json', encoding='utf-8') as file:
            for number, ayah in enumerate(json.load(file)['ayahs'], 1):
                buffer = hb.Buffer()
                buffer.add_str(ayah)
                buffer.guess_segment_properties()
                hb.shape(font, buffer)
                yield f'{surah}:{number}', ayah, [
                    (order[i.codepoint], p.x_advance, p.x_offset, p.y_offset)
                    for i, p in zip(buffer.glyph_infos, buffer.glyph_positions)
                ]


def marks(glyphs):
    """The characters a glyph run stands for (a ligature glyph names all of its own)."""
    for name, *_ in glyphs:
        found = re.match(r'uni((?:[0-9A-F]{4})+)', name)
        if found:
            yield from (int(found[1][i : i + 4], 16) for i in range(0, len(found[1]), 4))


def expected_pairs():
    sequential = iqlab = 0
    f, d, k, high, low = map(chr, (FATHATAN, DAMMATAN, KASRATAN, HIGH_MEEM, LOW_MEEM))
    for surah in range(1, 115):
        with open(f'{FRONTEND}/public/quran/uthmani/{surah}.json', encoding='utf-8') as file:
            for a in json.load(file)['ayahs']:
                sequential += a.count(f + low) + a.count(d + low) + a.count(k + high)
                iqlab += a.count(f + high) + a.count(d + high) + a.count(k + low)
    return sequential, iqlab


def build(source, family, filename):
    font = TTFont(source)
    if 'fvar' in font:
        font = instancer.instantiateVariableFont(font, {'wght': 400})
    work = tempfile.mkdtemp()
    base, full = f'{work}/base.ttf', f'{work}/full.ttf'
    font.save(base)
    font = TTFont(base)
    repair(font)
    rename(font, family)
    font.save(full)

    options = subset.Options()
    options.layout_features = ['*']
    options.name_IDs = ['*']
    options.glyph_names = True
    options.notdef_outline = True
    small = TTFont(full)
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=UNICODES)
    subsetter.subset(small)
    ttf, target = f'{work}/small.ttf', os.path.join(OUT, f'{filename}.woff2')
    small.save(ttf)
    small.flavor = 'woff2'
    small.save(target)

    # The small file must draw every ayah exactly as the full one.
    before, after, missing = collections.Counter(), collections.Counter(), 0
    for (key, _, a), (_, _, b), (_, _, c) in zip(shaped(base), shaped(full), shaped(ttf)):
        assert b == c, f'{key}: the small file differs from the full one'
        before.update(marks(a))
        after.update(marks(b))
        missing += sum(g[0] == '.notdef' for g in c)
    assert missing == 0
    change = {hex(m): after[m] - before[m] for m in before | after if after[m] != before[m]}
    sequential, iqlab = expected_pairs()
    joined = sum(change.pop(hex(c)) for c in (0x8F0, 0x8F1, 0x8F2))
    strokes = sum(change.pop(hex(c)) for c in (FATHA, DAMMA, KASRA))
    tanwin = -sum(change.pop(hex(c)) for c in (FATHATAN, DAMMATAN, KASRATAN))
    meems = -sum(change.pop(hex(c)) for c in (HIGH_MEEM, LOW_MEEM))
    print(family, os.path.getsize(target), 'bytes;', joined, 'sequential,', strokes, 'iqlab')
    assert joined == meems == sequential, (joined, meems, sequential)
    assert strokes == iqlab and tanwin == sequential + iqlab, (strokes, iqlab, tanwin)
    assert not change, f'something else changed: {change}'


if __name__ == '__main__':
    build(sys.argv[1], 'Bustandeen Naskh', 'bustandeen-naskh')
    build(sys.argv[2], 'Bustandeen Quran', 'bustandeen-quran')
