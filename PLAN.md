# CEN3005 — 8086 Assembly Öğrenme ve Pratik Platformu (`PLAN.md`)

Bu proje, `Assembly-Practice-Set.pdf` içeriğinin %100'ünü kapsayan, tamamen tarayıcıda (client-side, `localStorage`) çalışan interaktif bir **8086 Assembly Öğrenme, Hata Ayıklama (Debugger) ve Sınav Pratik Platformu**dur.

## Mimari Özeti

```
Kaynak Kod (.asm)
  └─▶ Lexer (src/engine/lexer.ts)             — Token + satır/sütun
       └─▶ Preprocessor (preprocessor.ts)     — MACRO/ENDM açma + LOCAL etiket mangling
            └─▶ Parser (parser.ts)            — .model/.stack/.data/.code, PROC/ENDP, operand AST
                 └─▶ Assembler (assembler.ts) — Bellek yerleşimi, sembol tablosu, statik tuzak kontrolü
                      └─▶ Virtual CPU (cpu.ts)— Register senkronizasyonu, CF/ZF/SF/OF, RAM, Stack, INT 21h
```

## Çalışma Fazları

1. **Faz 1 — 8086 Çekirdek Motor (`src/engine/`):** Gerçek lexer, makro preprocessor, parser, assembler, bit-seviyesi flag motoru, adım adım sanal CPU, `INT 21h` (`09h`, `02h` -> `AL=DL`, `4Ch`), 6 zorunlu sınav tuzağı ve kural doğrulayıcı.
2. **Faz 2 — Vitest Doğrulama (`src/engine/__tests__/`):** Exercise 1 – Exercise 10 referans çözümleri, CPU/register/flag testleri, makro/`LOCAL` testleri ve hata yakalama testleri. **Testler %100 yeşil olmadan arayüze geçilmez.**
3. **Faz 3 — Müfredat & Sonsuz Pratik:** 9 modüllük Türkçe müfredat (Modül 0–7 konu + mini örnekler + görevler, Modül 8 PDF Sınav Arenası Exercise 1–10) ve 3 parametrik Drill üreteci (Register/Flag Tahmini, Bug Hunt, Hızlı Kod Sprinti).
4. **Faz 4 — İnteraktif IDE Arayüzü:** CodeMirror 6 koyu temalı 8086 editörü, canlı Register/Flag/RAM/Stack/DOS Terminal panelleri, adım adım / yavaş oynat kontrolleri ve Kopya Kağıdı (Cheat Sheet) çekmecesi.
5. **Faz 5 — Son Doğrulama:** `npm test`, `npm run build` ve `npm run dev` kontrolleri.

## PDF Egzersiz Doğrulama Matrisi

| Ex | Konu | Beklenen Sonuç | Zorunlu Kurallar |
|---|---|---|---|
| 1 | Subtraction (MACRO + PROC) | `Result: 5` | `subtraction` makro, `displayResult` proc |
| 2 | Sum of an array | `Sum: 8` | `sumArray` proc, `LOOP`, `displayResult` proc |
| 3 | Largest element | `Max: 7`, `max = 7` | `findMax` proc, `CMP`, `JC`/`JNC` |
| 4 | Count even numbers | `Even numbers: 3` | Parametreli `print` makro, `SHR` |
| 5 | Positive / negative / zero | `Positive: 3` / `Negative: 2` / `Zero: 2` | `print` makro, `printDigit` proc, `13, 10` |
| 6 | Absolute values in place | RAM: `numbers = [2, 5, 7, 3, 1]` | `absArray` proc, `NEG`, `JS`/`JNS` |
| 7 | Reverse copy | `Reversed: 54321`, RAM: `[5, 4, 3, 2, 1]` | `SI` + `DI`, `printDigit` proc |
| 8 | Cubes into word array | RAM: `cube = [8, 27, 125, 343]` | `cubeOf` proc, 16-bit `MUL` |
| 9 | Two-digit result | `Sum: 30` | `printTwoDigits` proc, `DIV` |
| 10 | Count above limit | `Above limit: 3` | `startProgram`/`endProgram` makro, yalnızca `JC` & `JZ` |
