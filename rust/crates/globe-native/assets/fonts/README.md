# Fonts

`Inter-Regular-subset.ttf` and `Inter-SemiBold-subset.ttf` are subsets of
[Inter 4.1](https://github.com/rsms/inter) (SIL Open Font License 1.1, see
`OFL-Inter.txt`). They replace egui's bundled fonts (about 1.4 MB) on every
target. Rebuild:

```bash
U="U+0020-007E,U+00A0-00FF,U+0100-017F,U+2010-2027,U+2030-203A,U+2190-2195,U+2022,U+2026,U+00B0,U+00D7,U+2212,U+2264,U+2265,U+2248,U+2116,U+20AC"
pyftsubset Inter-Regular.ttf --unicodes="$U" --layout-features=kern --no-hinting --desubroutinize --output-file=Inter-Regular-subset.ttf
```

Scripts beyond Latin (Arabic, Cyrillic, CJK, Devanagari) load as separate
subset files on demand in a later phase rather than growing the core binary.
