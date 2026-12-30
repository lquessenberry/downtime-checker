# KJV Study Reader data sources

| Files | Direct source URL | Rights statement |
| --- | --- | --- |
| `books/*.json.gz` (80 files), `books.json`, `search-corpus.json.gz` | https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/KJVA.json | Public domain: King James Version (1769) with Apocrypha. The hosting repository is MIT-licensed. |
| Shared red-letter data `assets/globalbiblehistory/data/words-of-christ.json` (from #977) | https://ebible.org/eng-kjv/ | Public domain: eBible.org King James Version + Apocrypha. |
| `strongs/greek.json.gz` | https://raw.githubusercontent.com/morphgnt/strongs-dictionary-xml/dd6758b82f46b620804a8ea677d715844679eea1/strongsgreek.xml | CC0 1.0: Ulrik Sandborg-Petersen waived all copyright and related rights (https://github.com/morphgnt/strongs-dictionary-xml/blob/master/README.md). Original Strong dictionary (1890) is public domain. |
| `strongs/hebrew.json.gz` (dictionary text) | https://crosswire.org/ftpmirror/pub/sword/packages/rawzip/StrongsHebrew.zip | Public domain: `DistributionLicense=Public Domain`; the text states "Public Domain -- Copy Freely". |
| `strongs/hebrew.json.gz` (Hebrew-script lemmas) | https://crosswire.org/ftpmirror/pub/sword/packages/rawzip/WLC.zip | Public domain: CrossWire states `DistributionLicense=Public Domain`. The Groves Center states: "The Westminster Leningrad Codex is in the public domain" (https://www.grovescenter.org/). |
| `strongs/english-index/*.json.gz` (26 files) | Derived from https://raw.githubusercontent.com/morphgnt/strongs-dictionary-xml/dd6758b82f46b620804a8ea677d715844679eea1/strongsgreek.xml and https://crosswire.org/ftpmirror/pub/sword/packages/rawzip/StrongsHebrew.zip | CC0 1.0 (Greek) and public domain (Hebrew); index rebuilt entirely from these two files. |
| `webster/a.json.gz` through `webster/i.json.gz` | https://archive.org/download/americandictiona01websrich/americandictiona01websrich_djvu.txt | Public domain: Noah Webster, 1828. Internet Archive metadata: `possible-copyright-status: NOT_IN_COPYRIGHT` (https://archive.org/details/americandictiona01websrich). Our extraction is dedicated to CC0 1.0. |
| `webster/j.json.gz` through `webster/z.json.gz` | https://archive.org/download/americandictiona02websrich/americandictiona02websrich_djvu.txt | Public domain: Noah Webster, 1828. Internet Archive metadata: `possible-copyright-status: NOT_IN_COPYRIGHT` (https://archive.org/details/americandictiona02websrich). Our extraction is dedicated to CC0 1.0. |
| `commentary/*.json.gz` (66 files) | https://github.com/lyteword/mhenry-complete | Public domain original commentary; LyteWord's digital edition is CC0 1.0 (https://github.com/lyteword/mhenry-complete/blob/main/LICENSE). |

The previous Open Scriptures Strong's and akaitsurugi Webster data, and all indexes derived from them, were removed. None of the current reader data uses those CC BY-SA editions.

### Coverage

- Greek Strong's: 5,523 entries, with Greek script.
- Hebrew Strong's: 8,674 entries. 4,746 have Hebrew script matched from the Westminster Leningrad Codex by transliteration; the other 3,928 show transliteration only. These Hebrew forms are taken from words occurring in the biblical text.
- Webster's 1828: partial edition with 46,275 headwords across A–Z, parsed from the Internet Archive OCR text of both public-domain scans. Entries missed by OCR or discarded as unclear are absent, including some words such as "believeth" and "begotten". The reader displays "No 1828 entry" for missing words. Retained definitions can still contain OCR errors and have not been proofread.

The "On this site" index links dynamically to existing site content; this PR does not copy that content into the reader's data files.

## Rebuilding the dictionaries

Download the Greek XML as `strongsgreek.xml`, the Hebrew and WLC ZIPs as `StrongsHebrew.zip` and `WLC.zip`, and the two Webster OCR files as `uc1.txt` and `uc2.txt` into one directory. Extract `StrongsHebrew.zip` into `StrongsHebrew/` in that directory. Then run from the `gs_web_app` module:

```sh
KJV_DICTIONARY_SOURCE=/path/to/sources python3 scripts/kjv_dictionaries/decode_wlc.py
python3 scripts/kjv_dictionaries/build_dictionaries.py /path/to/sources data/kjv_study
```
