# @bustandeen/core changelog

Core has its own version. A change in a rule's result is at least a minor version and is listed under
"Rule changes" with its source.

## 0.3.0

- The country defaults moved from the website's `frontend/src/utils/countryDefaults.ts`, code unchanged: method and Asr
  school, national calibration, time zone to country. Every answer is recorded in `tests/countryDefaults.recorded.json`.
- `countryName` needs `Intl.DisplayNames`. A host without it gets the code back and must bring its own names.

## 0.2.0

- `calcQiblaBearing` moved from the website's `frontend/src/utils/qibla.ts`, code unchanged. Its first tests record the
  outputs from before the move.

## 0.1.0

- The package, its environment (`configureCore`) and its build. No rule has moved here yet.
