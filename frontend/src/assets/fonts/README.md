# Quran reader fonts

| File                     | Made from                           | Copyright                                                                                                     |
| ------------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `bustandeen-naskh.woff2` | Noto Naskh Arabic 2.021, weight 400 | Copyright 2022 The Noto Project Authors (https://github.com/notofonts/arabic)                                 |
| `bustandeen-quran.woff2` | Scheherazade New 4.500, Regular     | Copyright (c) 1994-2026, SIL Global (https://www.sil.org/), with Reserved Font Names "Scheherazade" and "SIL" |

Both are modified versions, under the SIL Open Font License 1.1 (`OFL.txt`), the
same licence as the originals. Neither the Noto project nor SIL Global made or
endorses them. The names differ because the licence reserves "Scheherazade".

What was changed: how the font draws a tanwin that is followed by a small meem.
See `scripts/build-quran-fonts.py`, which builds both files and checks every
ayah of the bundled Tanzil text.
