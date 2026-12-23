# 8086 Studio — İnteraktif 8086 Assembly Öğrenme ve Pratik Platformu

CEN3005 (8086 Microprocessors) dersine sıfırdan hazırlanmak için geliştirilmiş, **tamamen tarayıcıda çalışan (client-side, backend gerektirmeyen)** interaktif bir 8086 Assembly öğrenme, kod yazma ve adım adım debug platformudur.

## Özellikler

- **Gerçek 8086 Alt Küme Assembler & Emülatör (`src/engine/`):**
  - `Lexer → Preprocessor (MACRO açıcı) → Parser → Assembler → Virtual CPU` mimarisi.
  - 8-bit / 16-bit register senkronizasyonu (`AX`/`AH`/`AL`, `BX`, `CX`, `DX`, `SI`, `DI`, `BP`, `SP`, `DS`, `ES`, `SS`, `CS`, `IP`).
  - Gerçek bit matematiğiyle `CF`, `ZF`, `SF`, `OF`, `PF` bayrakları.
  - `.model small` şablonu, **Full Segment Definition** (`SEGMENT`/`ENDS`/`ASSUME`/`END`), `DB/DW/DD/DQ/DT`, `DUP`, `EQU`, `ORG`, `EVEN`, `OFFSET`/`LEA`, `BYTE/WORD PTR`.
  - **Şablonsuz ve izole parça çalıştırma** desteği (yalnızca birkaç satır komut, sadece veri tanımları, sadece `PROC` veya `MACRO` bloğu).
  - Gerçek DOS `INT 21h` çıktı ve **interaktif klavye/string girdisi** (`01h`, `07h/08h`, `0Ah`, `06h`, `0Bh`, `02h` — `AL = DL` bozulması simüle edilir, `09h`, `00h/4Ch`), `INT 20h`, `INT 10h (0Eh)` ve sanal `IN`/`OUT` port tablosu.
  - Genişletilmiş 8086 komut seti: `NOT`, `SAL`/`SAR`/`ROL`/`ROR`/`RCL`/`RCR`, `CWD`, `CLC`/`STC`/`CMC`/`CLD`/`STD`, `PUSHF`/`POPF`/`LAHF`/`SAHF`, `PUSHA`/`POPA`, `LOOPE`/`LOOPNE`/`JCXZ`, `REP MOVSB/STOSB/LODSB/CMPSB/SCASB`, `XLAT`, `HLT`, `RET imm`.
  - Öğretici Türkçe hata mesajları (boyut uyuşmazlığı, eksik `RET`, `LOCAL` olmadan çift makro çağrısı, `NEG` değişken adı, eksik `$`, sonsuz döngü koruması).
- **Minimalist IDE & Canlı Debugger:**
  - **CodeMirror 6** editörü (syntax highlighting, satır numaraları, aktif satır ve hata satırı vurgusu).
  - **Çalıştır**, **Adım**, **Geri Adım**, **Yavaş Oynat (hız ayarlı)**, **Sıfırla** ve **Doğrula** kontrolleri.
  - Canlı Register tablosu, her zaman görünür `CF/ZF/SF/OF/PF` bayrak şeridi, `RAM`, `Stack` ve sanal `DOS Terminali`.
  - **`Ctrl+K`** ile açılan Hızlı Kopya Kağıdı (şablon, `INT 21h`, `PROC vs MACRO`, `CMP` tablosu ve sınav tuzakları).
- **Kalıcılık (`localStorage`):**
  - Siteden çıkıp tekrar girdiğinde kaldığın sekme, modül, görev, PDF egzersizi ve son IDE kodun otomatik geri yüklenir.
  - **Serbest IDE** içinde çözdüğün kodları isim vererek siteye kaydedebilir (`Farklı Kaydet`, `Üzerine Yaz`, `Kayıtlarım`, `Sil`) ve `.asm` olarak indirebilirsin.

## 14 Modüllük Müfredat (Modül 0–13)

| Modül | Konu |
| :--- | :--- |
| **0** | `[ÖN HAZIRLIK]` Sayı Sistemleri, Boyutlar ve İşaretli Sayılar (Two's Complement) |
| **1** | `[ÖN HAZIRLIK]` 8086 Mimarisi: Registerlar, `Segment:Offset` ve Little-Endian |
| **2** | `[ÖN HAZIRLIK]` İlk Komutlar: `MOV`, `XCHG` ve 4 Kesin Yasak (şablonsuz) |
| **3** | `[SLAYT 1]` Direktifler I: `SEGMENT`, `ENDS`, `ASSUME`, `END` |
| **4** | `[SLAYT 2–3]` Direktifler II: `DB`, `DW`, `DUP`, `EQU`, `ORG`, `EVEN`, `OFFSET/LEA`, `PTR` |
| **5** | `[KÖPRÜ]` Durum Bayrakları: `CF`, `ZF`, `SF`, `OF`, `PF` |
| **6** | `[SLAYT 4–5]` Aritmetik Komutlar (`ADD/ADC`, `SUB/SBB`, `INC/DEC`, `MUL/IMUL`, `DIV/IDIV`, `NEG`, `CBW`) ve `CMP` |
| **7** | `[KÖPRÜ + SLAYT 6–7]` Interrupt Mantığı ve İlk Tam Program (Full Segment → `.model small`) |
| **8** | `[KÖPRÜ + SLAYT 8]` ASCII Tablosu (`+30h`) ve DOS Ekran Çıktısı (`INT 21h`) |
| **9** | `[KÖPRÜ + SLAYT 9–10]` Stack (`PUSH/POP`), `PROC` ve `MACRO` (`LOCAL`) |
| **10** | `[SLAYT 11–12 & 18]` Etiketler, `JMP vs CALL`, Koşullu Atlamalar ve `LOOP` |
| **11** | `[KÖPRÜ + SLAYT 14–17]` Dolaylı Adresleme (`SI/DI`), Diziler ve 4 Slayt Uygulaması |
| **12** | `[KÖPRÜ + SLAYT 20]` Bellek vs I/O Port ve `IN` / `OUT` |
| **13** | `[PRATİK SET + SINAV]` `SHR`, `DIV 10` Köprüleri ve Sınav Arenası (**Exercise 1–10**) |

## Sonsuz Pratik Modları

- **Modül Pratiği:** Müfredattaki **Modül 0–13 + Tümü (Karışık)** ile birebir eşleşen 4 bölümlü parametrik konsept ve kodlama soruları (45 şablon).
- **Tahmin (Predict):** `AL`, `AX`, `CF`, `ZF`, `SF` değerlerini kod çalıştırmadan tahmin etme (10 kategori).
- **Bug Avı (Bug Hunt):** Sınav tuzakları yerleştirilmiş bozuk kodları bulup düzeltme (11 şablon).

## Kurulum ve Çalıştırma

Gereksinim: **Node.js 18+**

```bash
git clone https://github.com/BerkCpro/assembly_ide.git
cd assembly_ide
npm install
npm run dev
```

Tarayıcıda aç: `http://localhost:5173/`

### Test ve Derleme

```bash
npm test       # Vitest birim ve müfredat testleri (8 dosya, 50 test)
npm run build  # TypeScript kontrolü ve Vite production build
```

## Teknoloji Yığını

- **React 18** + **TypeScript** + **Vite**
- **Tailwind CSS v4**
- **CodeMirror 6**
- **Lucide React**
- **Vitest**

## Proje Yapısı

```text
src/
├── engine/       # Lexer, macro preprocessor, parser, assembler, flags, CPU, validator
├── curriculum/   # Modül 0–13 ders kartları, örnekler, görevler ve PDF Ex 1–10
├── drills/       # Konsept, Sprint (kodlama), Tahmin ve Bug Avı üreteçleri
├── store/        # localStorage ilerleme, oturum devamı ve kayıtlı IDE kodları
└── components/   # CodeEditor, Debugger panelleri, Curriculum/Exam/Drill/Sandbox görünümleri
```

> **Not:** Ders PDF ve PPTX materyalleri telif/boyut nedeniyle `.gitignore` içinde hariç tutulmuştur.
