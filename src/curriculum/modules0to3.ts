import type { CurriculumModule } from './types';

export const MODULES_0_TO_3: CurriculumModule[] = [
  // =========================================================================
  // MODÜL 0 — [ÖN HAZIRLIK] SAYI SİSTEMLERİ, BOYUTLAR VE İŞARETLİ SAYILAR
  // =========================================================================
  {
    id: 'mod-0',
    number: 0,
    tag: 'ÖN HAZIRLIK',
    title: 'Sayı Sistemleri, Boyutlar ve İşaretli Sayılar',
    subtitle: 'Binary/Hex/Dec, Bit/Byte/Word, Two\'s Complement ve RAM vs Register mantığı',
    estimatedMinutes: 20,
    sections: [
      {
        heading: '1. Sayı Sistemleri: Binary, Decimal ve Hexadecimal',
        why: 'Bilgisayar yalnızca `0` ve `1` (elektrik var/yok) anlar. Uzun binary dizilerini (`01010100b`) okumak zor olduğu için mühendisler her **4 biti tek bir Hexadecimal (16\'lık) haneye** sıkıştırır. Python/C\'deki `0x54` yerine 8086 Assembly\'de sonuna `H` konur: `54H`.',
        syntax: {
          pattern: 'Decimal: 84   |   Binary: 01010100b   |   Hex: 54H   (harfle başlıyorsa: 0FFH)',
          breakdown: [
            'Son ek yok (veya `d`): 10\'luk taban (Decimal), rakamlar `0–9`.',
            'Son ek `b`: 2\'lik taban (Binary), rakamlar `0–1`.',
            'Son ek `h` / `H`: 16\'lık taban (Hexadecimal), rakamlar `0–9` ve `A–F` (`A=10 ... F=15`).',
            'Başına `0`: Hex sayı `A–F` ile başlıyorsa derleyicinin değişken adı sanmaması için `0AH`, `0FFH` yazılır.',
          ],
        },
        slideExamples: [
          {
            title: 'Slayt Örneği: 54H -> Binary -> Decimal (4-bit Gruplama)',
            lines: [
              '54H  ->  [5]     [4]',
              '     ->  0101    0100 b  =  01010100b',
              'Decimal: (5 × 16) + 4 = 80 + 4 = 84',
              'Kontrol: 64 + 16 + 4 = 84  ✓',
            ],
            note: 'Her Hex hanesi tam 4 bit eder; 2 Hex hane = 1 Byte (8 bit).',
          },
          {
            title: 'Hızlı Dönüşüm: 1010 1111 b -> Hex',
            lines: [
              '1010 b = 8 + 2 = 10 -> A',
              '1111 b = 8 + 4 + 2 + 1 = 15 -> F',
              'Sonuç: 0AFH  (Decimal: 10×16 + 15 = 175)',
            ],
          },
        ],
        beforeAfter: [
          { item: 'Aynı sayı (Dec)', before: '84', after: '54H', note: 'Sayı değeri değişmez, sadece yazılış tabanı değişir' },
          { item: 'Aynı sayı (Bin)', before: '01010100b', after: '54H', note: '4-bitlik iki grup: 0101=5, 0100=4' },
          { item: 'Harfle başlayan Hex', before: 'FFH (HATA)', after: '0FFH (DOĞRU)', note: 'Assembler değişken sanmasın diye başa 0 konur' },
        ],
        examTrap: 'Hex yazarken `FFH` veya `ABH` gibi harfle başlayan sayılarda baştaki `0` unutulursa assembler bunu tanımlanmamış değişken sanıp hata verir! Doğrusu `0FFH`, `0ABH` şeklindedir.',
      },
      {
        heading: '2. Veri Boyutları: Bit, Byte, Word ve Double Word',
        why: '8086 işlemcisinde her register ve bellek hücresinin sabit bir kapasitesi vardır. C\'deki `char` (1 byte), `short` (2 byte), `int` (4 byte) ayrımının donanımdaki karşılığıdır. Küçük kutuya büyük sayı sığmaz!',
        syntax: {
          pattern: '1 Bit -> 8 Bit = 1 Byte -> 16 Bit = 1 Word -> 32 Bit = 1 Double Word',
          breakdown: [
            '**Byte (8-bit):** İşaretsiz (unsigned) `0..255` (`00H..FFH`), işaretli (signed) `-128..+127`.',
            '**Word (16-bit / 2 Byte):** İşaretsiz `0..65535` (`0000H..FFFFH`), işaretli `-32768..+32767`.',
            '**Double Word (32-bit / 4 Byte):** Çok büyük tam sayılar ve segment:offset adres çiftleri için.',
          ],
        },
        slideExamples: [
          {
            title: 'Neden 343 (7³) Tek Byte\'a Sığmaz?',
            lines: [
              '1 Byte (8-bit) maksimum: 1111 1111 b = FFH = 255',
              '7 × 7 = 49   <= 255   ->  Byte (8-bit) içine SIĞAR',
              '49 × 7 = 343 >  255   ->  Byte içine SIĞMAZ! Word (16-bit) ŞART',
              '343 = 0157H  (üst byte: 01H, alt byte: 57H)',
            ],
            note: 'PDF Exercise 8\'de küp dizisinin `dw` (word) tanımlanmasının sebebi tam olarak budur.',
          },
        ],
        beforeAfter: [
          { item: '49', before: '1 Byte (0..255)', after: '31H', note: 'Tek byte yeterli' },
          { item: '343', before: '1 Byte (TAŞAR!)', after: '2 Byte (0157H)', note: 'Word kullanılmazsa 01H kısmı kaybolur, 57H (87) kalır' },
        ],
        examTrap: 'İşaretli ve işaretsiz sınırları karıştırma: 8-bit `signed` en fazla `+127` tutar (`128` zaten `-128` olur!), `unsigned` ise `255` tutar.',
      },
      {
        heading: '3. Negatif Sayılar: Two\'s Complement (İkiye Tümleyen)',
        why: 'İşlemcinin içinde ayrı bir "çıkarma devresi" veya eksi işareti kutusu yoktur. Negatif sayılar **ikiye tümleyen** yöntemiyle tutulur ki CPU aynı toplama devresiyle hem toplama hem çıkarma yapabilsin.',
        syntax: {
          pattern: 'Negatif(X) = (X\'in tüm bitlerini tersle) + 1',
          breakdown: [
            'En soldaki bit (**MSB**: 8-bitte bit 7, 16-bitte bit 15) işaret bitidir: `0` = pozitif/sıfır, `1` = negatif.',
            'Adım 1: Sayının pozitif binary hâlini yaz (8-bit).',
            'Adım 2: `0`ları `1`, `1`leri `0` yap (1\'e tümleyen).',
            'Adım 3: Sonuca `1` ekle (2\'ye tümleyen).',
          ],
        },
        slideExamples: [
          {
            title: '-1 ve -2 Bellekte Nasıl Tutulur?',
            lines: [
              '+1  =  0000 0001 b  --tersle-->  1111 1110 b  --+1-->  1111 1111 b  =  0FFH  (-1)',
              '+2  =  0000 0010 b  --tersle-->  1111 1101 b  --+1-->  1111 1110 b  =  0FEH  (-2)',
              '+5  =  0000 0101 b  --tersle-->  1111 1010 b  --+1-->  1111 1011 b  =  0FBH  (-5)',
            ],
            note: 'Kontrol: `01H + FFH = 100H` -> alt 8 bit `00H` (yani `1 + (-1) = 0`)!',
          },
        ],
        beforeAfter: [
          { item: 'FFH', before: 'Unsigned: 255', after: 'Signed: -1', note: 'Aynı bitler (1111 1111b) yoruma göre farklı okunur' },
          { item: 'FEH', before: 'Unsigned: 254', after: 'Signed: -2', note: 'En sol bit 1 -> negatif' },
          { item: 'FBH', before: 'Unsigned: 251', after: 'Signed: -5', note: 'NEG 5 işlemi tam olarak bunu üretir' },
        ],
        examTrap: '`FFH` her zaman `-1` demek değildir: işaretsiz karşılaştırmada `255`, işaretli karşılaştırmada `-1`\'dir. Bu yüzden ileride `JC` (unsigned) ve `JS` (signed) ayrımı çok önemlidir!',
      },
      {
        heading: '4. RAM vs CPU vs Register Mantığı',
        why: 'Bir aşçının elindeki kaşık ve önündeki tezgâh gibi düşün: **RAM** arkadaki büyük kilerdir (değişkenler, diziler, metinler). **Register** ise aşçının hemen elindeki 4–5 küçük kâsedir (çok hızlı ama sayısı az).',
        syntax: {
          pattern: 'RAM (değişken / dizi)  <--->  CPU Register (AX, BX, CX, DX)',
          breakdown: [
            '**CPU (İşlemci):** Komutları okur, çözer ve çalıştırır.',
            '**Register:** CPU içindeki en hızlı, 8 veya 16 bitlik geçici veri kutuları.',
            '**RAM (Bellek):** Byte byte numaralandırılmış büyük çalışma alanı (her hücrenin benzersiz bir adresi vardır).',
          ],
        },
        slideExamples: [
          {
            title: 'İki Değişkeni Toplamak İçin Neden Register Şart?',
            lines: [
              'YANLIŞ:  RAM[a]  <-  RAM[a] + RAM[b]   (8086 donanımı desteklemez!)',
              'DOĞRU :  1) Register <- RAM[a]',
              '         2) Register <- Register + RAM[b]',
              '         3) RAM[sonuc] <- Register',
            ],
          },
        ],
        beforeAfter: [
          { item: 'Hız', before: 'RAM (Yavaş)', after: 'Register (En hızlı)', note: 'Tüm aritmetik mümkünse registerda yapılır' },
          { item: 'Kapasite', before: 'Register (8/16-bit, az)', after: 'RAM (1 MB alan, çok)', note: 'Diziler ve metinler RAM\'de tutulur' },
        ],
        examTrap: '8086\'da iki RAM hücresi arasında doğrudan kopyalama veya toplama yapılamaz; en az bir taraf mutlaka register (veya sabit sayı) olmalıdır.',
      },
    ],
    conceptTasks: [
      {
        id: 'm0-q1',
        title: 'Hexadecimal → Decimal Dönüşümü',
        taskGoal: 'Verilen 1 byte\'lık hexadecimal sayıyı onluk (decimal) tabana çevir.',
        givenData: 'Sayı: `54H`',
        stepChecklist: [
          'Üst haneyi (`5`) 16 ile çarp: `5 × 16`.',
          'Alt haneyi (`4`) sonuca ekle.',
          'Tek bir decimal tam sayı yaz.',
        ],
        expectedSummary: 'Tek tam sayı (ör. `84`)',
        inputType: 'text',
        acceptedAnswers: ['84'],
        explanation: '`54H = (5 × 16) + 4 = 80 + 4 = 84`. Binary karşılığı `0101 0100 b`.',
        hint: '5 × 16 = 80, buna 4 ekle.',
      },
      {
        id: 'm0-q2',
        title: 'Binary → Hex Dönüşümü (4-bit Gruplama)',
        taskGoal: 'Verilen 8-bit binary sayıyı iki haneli Hexadecimal olarak yaz.',
        givenData: 'Binary: `1011 0101 b`',
        stepChecklist: [
          'Sol 4 biti (`1011`) Hex hanesine çevir (`8+2+1 = 11`).',
          'Sağ 4 biti (`0101`) Hex hanesine çevir (`4+1 = 5`).',
          'Sonuna `H` ekleyerek yaz (örn. `B5H`).',
        ],
        expectedSummary: 'Hex gösterim (ör. `B5H` veya `0B5H`)',
        inputType: 'text',
        acceptedAnswers: ['b5h', '0b5h', 'b5'],
        explanation: '`1011b = 11 = B`, `0101b = 5`. Birleşimi `B5H` (Assembly kodunda `0B5H`).',
        hint: '10=A, 11=B, 12=C, 13=D, 14=E, 15=F.',
      },
      {
        id: 'm0-q3',
        title: 'Byte mi, Word mü? (343 Sınırı)',
        taskGoal: 'Verilen sayıyı işaretsiz (unsigned) saklamak için gereken en küçük boyutu seç.',
        givenData: 'Sayı: `343` (PDF Exercise 8\'deki `7³`)',
        stepChecklist: [
          'Byte (8-bit) üst sınırını kontrol et (`255`).',
          'Word (16-bit) üst sınırını kontrol et (`65535`).',
          'Taşma olmayacak en küçük boyutu seç.',
        ],
        expectedSummary: 'Doğru veri boyutu seçimi',
        inputType: 'choice',
        choices: ['1 Bit', '1 Byte (8-bit)', '1 Word (16-bit)', '1 Double Word (32-bit)'],
        acceptedAnswers: ['1 word (16-bit)'],
        explanation: '`343 > 255` olduğu için 1 Byte (8-bit) içine sığmaz. `1 Word (16-bit)` (`0157H`) gerekir.',
        hint: '8-bit unsigned en fazla `255` saklayabilir.',
      },
      {
        id: 'm0-q4',
        title: 'Two\'s Complement: -5\'in Hex Karşılığı',
        taskGoal: '8-bit Two\'s Complement sisteminde `-5` sayısının Hex değerini bul.',
        givenData: '`+5 = 0000 0101 b` (8-bit)',
        stepChecklist: [
          'Tüm bitleri tersle (`0` -> `1`, `1` -> `0`).',
          'Sonuca `1` ekle.',
          'Bulduğun 8-bit değeri 2 haneli Hex olarak yaz.',
        ],
        expectedSummary: 'Hex (ör. `FBH` veya `0FBH`)',
        inputType: 'text',
        acceptedAnswers: ['fbh', '0fbh', 'fb'],
        explanation: '`0000 0101` → tersle `1111 1010` → +1 = `1111 1011 b = 0FBH` (`251` unsigned = `-5` signed).',
        hint: '1111 = F, 1011 = 11 = B.',
      },
    ],
    examples: [],
    missions: [],
  },

  // =========================================================================
  // MODÜL 1 — [ÖN HAZIRLIK] 8086 MİMARİSİ: REGISTERLAR, SEGMENT:OFFSET, LITTLE-ENDIAN
  // =========================================================================
  {
    id: 'mod-1',
    number: 1,
    tag: 'ÖN HAZIRLIK',
    title: '8086 Mimarisi: Registerlar, Segment:Offset ve Little-Endian',
    subtitle: 'AX/AH/AL senkronu, SI/DI/SP/IP, CS/DS/SS/ES, Fiziksel Adres ve Little-Endian',
    estimatedMinutes: 25,
    sections: [
      {
        heading: '1. Genel Amaçlı, İndeks ve Segment Registerları',
        why: '8086\'da 14 adet 16-bit register vardır. Her birinin sabit bir "mesleği" vardır: örneğin çarpma/bölme `AX`\'e, döngü sayacı `CX`\'e, dizi adresi `SI`/`DI`\'ye bakar.',
        syntax: {
          pattern: 'AX = [ AH (bit 15–8) | AL (bit 7–0) ]   (aynısı BX, CX, DX için)',
          breakdown: [
            '**Genel Amaçlı (bölünebilir):** `AX` (Accumulator), `BX` (Base), `CX` (Counter), `DX` (Data/I/O).',
            '**İşaretçi / İndeks:** `SI` (Source Index — dizi okuma), `DI` (Destination Index — dizi yazma), `SP` (Stack Pointer — stack tepesi), `IP` (Instruction Pointer — sıradaki komut).',
            '**Segment Registerları:** `CS` (Code — kodun segmenti), `DS` (Data — değişkenlerin segmenti), `SS` (Stack — yığının segmenti), `ES` (Extra — ek veri segmenti).',
          ],
        },
        slideExamples: [
          {
            title: 'AX = 1234H İken AL Değişince Ne Olur?',
            lines: [
              'Başlangıç:  AX = [ 12H | 34H ]  ->  AH = 12H,  AL = 34H',
              'AL <- 56H:  AX = [ 12H | 56H ]  ->  AX = 1256H  (AH değişmedi!)',
              'AH <- ABH:  AX = [ ABH | 56H ]  ->  AX = AB56H  (AL değişmedi!)',
            ],
            note: 'AH ve AL ayrı değişkenler değildir; aynı 16-bit AX kutusunun iki yarısıdır!',
          },
        ],
        beforeAfter: [
          { item: 'AX (AH / AL)', before: '1234H (12H / 34H)', after: '1256H (12H / 56H)', note: 'Sadece AL güncellenirse AX otomatik değişir' },
          { item: 'DS / CS / SS', before: 'Ayrı 16-bit kayıtlar', after: 'Her biri 64 KB segment başını tutar', note: 'CS=kod, DS=veri, SS=stack' },
        ],
        examTrap: '`AL` registerını değiştiren bir komut (ör. `DIV` veya `INT 21h / 02h`) dolaylı olarak `AX`\'i de değiştirir! Sınavda `AX` değerini koruman gerekiyorsa bunu hesaba kat.',
      },
      {
        heading: '2. Segment:Offset ve 20-bit Fiziksel Adres Hesabı',
        why: '8086\'nın adres yolu **20 bittir** (`1 MB` bellek), ama registerları sadece **16 bittir** (en fazla `64 KB` sayabilir). Bu yüzden bir bellek adresi iki registerla yazılır: `Segment:Offset`.',
        syntax: {
          pattern: 'Fiziksel Adres (20-bit) = (Segment × 10H) + Offset',
          breakdown: [
            'Segment değerini `10H` (onaltılıkta 16) ile çarpmak = **sonuna bir tane `0` eklemek**!',
            'Her bir segment tam **64 KB (`0000H..FFFFH`)** büyüklüğündedir.',
            'Slide 3\'teki `.model small` şablonu "kod tek 64 KB, veri tek 64 KB segmentte olsun" demektir.',
          ],
        },
        slideExamples: [
          {
            title: 'Slayt Hesabı: 2000:0150 Adresi Hangi Fiziksel Byte?',
            lines: [
              'Segment = 2000H   ->   2000H × 10H = 20000H',
              'Offset  = 0150H',
              'Toplam  = 20000H + 0150H  =  20150H  (20-bit fiziksel adres)',
            ],
            note: 'Aynı fiziksel adrese farklı `Segment:Offset` çiftleri de ulaşabilir (ör. `2015:0000`).',
          },
        ],
        beforeAfter: [
          { item: '2000H:0150H', before: 'İki ayrı 16-bit değer', after: '20150H', note: '20000H + 0150H = 20150H' },
          { item: '1234H:0020H', before: '12340H + 0020H', after: '12360H', note: 'Sadece sonuna 0 ekle ve Offset\'i topla' },
        ],
        examTrap: 'En sık hata Segment\'in sonuna `0` eklemeyi unutup `2000H + 0150H = 2150H` yazmaktır! Doğrusu `20000H + 0150H = 20150H`.',
      },
      {
        heading: '3. Little-Endian Bellek Yerleşimi (Ters Byte Sırası)',
        why: 'RAM\'deki her hücre sadece **1 byte** tutar. 16-bit bir sayıyı (`3550H`) iki komşu hücreye koyarken 8086 **önce küçük (alt) byte\'ı düşük adrese**, büyük (üst) byte\'ı bir sonraki yüksek adrese yazar.',
        syntax: {
          pattern: 'B DW 3550H  ->  [adres] = 50H (alt byte),  [adres+1] = 35H (üst byte)',
          breakdown: [
            '**Little** (küçük olan) **End** (önce / düşük adrese) konur.',
            'RAM\'den `AX` ile geri okuduğunda işlemci bunu otomatik düzeltip tekrar `3550H` olarak alır.',
          ],
        },
        slideExamples: [
          {
            title: 'Bellek Kutusu Şeması: B DW 3550H (adres = 0010H)',
            lines: [
              'Sayı: 3550H   (Üst byte: 35H,  Alt byte: 50H)',
              'RAM Kutuları:',
              '  [0010H] = 50H   <-- alt byte (LSB) buraya!',
              '  [0011H] = 35H   <-- üst byte (MSB) buraya!',
            ],
            note: 'Byte dizisi (`DB`) tek byte olduğundan sırası değişmez; tersleşme sadece 2+ byte\'lık `DW`/`DD` verilerde olur.',
          },
        ],
        beforeAfter: [
          { item: '[0010H]', before: 'Boş', after: '50H', note: '3550H\'nin alt byte\'ı' },
          { item: '[0011H]', before: 'Boş', after: '35H', note: '3550H\'nin üst byte\'ı' },
        ],
        examTrap: 'Sınavda `DW 1234H` verildiğinde bellek çiziminde `[0000H]=12H, [0001H]=34H` yazmak klasik hatadır! Doğrusu `[0000H]=34H, [0001H]=12H`.',
      },
    ],
    conceptTasks: [
      {
        id: 'm1-q1',
        title: 'AX / AH / AL Senkronizasyonu',
        taskGoal: '`AX = 1234H` iken `AL` registerı `0ABH` yapılırsa yeni `AX` değerini bul.',
        givenData: 'Başlangıç: `AX = 1234H` (`AH = 12H`, `AL = 34H`). İşlem: `AL <- ABH`.',
        stepChecklist: [
          '`AH` değerinin değişmediğini doğrula (`12H`).',
          'Yeni `AL` değerini (`ABH`) alt byte\'a yerleştir.',
          '4 haneli Hex + `H` olarak yaz.',
        ],
        expectedSummary: '16-bit Hex (ör. `12ABH`)',
        inputType: 'text',
        acceptedAnswers: ['12abh', '12ab', '0x12ab'],
        explanation: '`AH` `12H` olarak kalır, `AL` `ABH` olur -> `AX = 12ABH`.',
        hint: 'Üst byte aynı kalır, sadece son iki haneyi değiştir.',
      },
      {
        id: 'm1-q2',
        title: 'Fiziksel Adres Hesabı (Segment:Offset)',
        taskGoal: 'Verilen `Segment:Offset` çiftinin 20-bit fiziksel adresini hesapla.',
        givenData: '`DS = 2000H`, `Offset = 0150H` (`2000:0150`)',
        stepChecklist: [
          '`DS` sonuna bir `0` ekle (`× 10H`).',
          '`Offset` (`0150H`) ile topla.',
          '5 haneli Hex + `H` olarak yaz.',
        ],
        expectedSummary: '20-bit fiziksel adres (ör. `20150H`)',
        inputType: 'text',
        acceptedAnswers: ['20150h', '20150', '0x20150'],
        explanation: '`2000H × 10H = 20000H`. `20000H + 0150H = 20150H`.',
        hint: '20000 + 0150 = ?',
      },
      {
        id: 'm1-q3',
        title: 'Little-Endian: Düşük Adresteki Byte',
        taskGoal: '`DW 3550H` sayısı bellekte `0010H` adresinden itibaren yazılırsa `0010H` hücresinde hangi byte bulunur?',
        givenData: '`B DW 3550H` @ offset `0010H`',
        stepChecklist: [
          '`3550H` sayısını üst (`35H`) ve alt (`50H`) byte\'a ayır.',
          'Little-Endian kuralını uygula: alt byte düşük adrese gider.',
        ],
        expectedSummary: 'Doğru byte seçimi',
        inputType: 'choice',
        choices: ['35H', '50H', '3550H', '05H'],
        acceptedAnswers: ['50h'],
        explanation: '8086 Little-Endian olduğu için alt byte (`50H`) düşük adrese (`0010H`), üst byte (`35H`) `0011H` adresine yazılır.',
        hint: 'Little-Endian = küçük (alt) byte önce!',
      },
      {
        id: 'm1-q4',
        title: 'Segment Register Görevi',
        taskGoal: 'Programdaki değişkenlerin (`.data` alanının) başlangıç segmentini hangi register tutar?',
        givenData: 'Segment registerları: `CS`, `DS`, `SS`, `ES`',
        stepChecklist: [
          'Her harfin İngilizce açılımını hatırla: Code / Data / Stack / Extra.',
        ],
        expectedSummary: 'Segment register seçimi',
        inputType: 'choice',
        choices: ['CS', 'DS', 'SS', 'IP'],
        acceptedAnswers: ['ds'],
        explanation: '`DS` (Data Segment) veri/değişken segmentini, `CS` kod segmentini, `SS` stack segmentini tutar.',
        hint: 'Data kelimesinin baş harfi.',
      },
    ],
    examples: [],
    missions: [],
  },

  // =========================================================================
  // MODÜL 2 — [ÖN HAZIRLIK] İLK KOMUTLAR: MOV, XCHG VE YASAK KURALLAR
  // =========================================================================
  {
    id: 'mod-2',
    number: 2,
    tag: 'ÖN HAZIRLIK',
    title: 'İlk Komutlar: MOV, XCHG ve Yasak Kurallar',
    subtitle: 'Şablonsuz: Komut anatomisi, operand türleri, MOV/XCHG ve 4 kesin yasak',
    estimatedMinutes: 20,
    sections: [
      {
        heading: '1. Komut Anatomisi ve Operand Türleri',
        why: 'Bir 8086 komutu her zaman **sağdan sola** çalışır (`hedef <- kaynak`). Python\'daki `x = 5` atamasının Assembly karşılığı `MOV AL, 5` şeklindedir. Bu modülde şablon (`.model`, `.data`, `int 21h`) YOK — sadece 2–4 satırlık saf komut yazıyoruz.',
        syntax: {
          pattern: 'MOV hedef, kaynak   |   XCHG op1, op2',
          breakdown: [
            '**Immediate (Sabit):** Doğrudan yazılan sayı (`5`, `25H`, `1010b`). Yalnızca kaynak olabilir!',
            '**Register:** CPU içindeki kutu (`AL`, `AX`, `BX` vb.).',
            '**Memory (Bellek):** RAM hücresi (`num1`, `[SI]`).',
            '`MOV` kaynağı kopyalar (kaynak değişmez). `XCHG` iki operandı birbiriyle **takas eder**.',
          ],
        },
        slideExamples: [
          {
            title: 'MOV ve XCHG Yön Akışı',
            lines: [
              'MOV AL, 25H   ; AL <- 25H  (kaynak sabit, hedef AL)',
              'MOV BL, AL    ; BL <- AL   (AL hala 25H!)',
              'MOV AL, 10    ; AL = 10, BL = 25H (37)',
              'XCHG AL, BL   ; AL <-> BL  (AL = 37, BL = 10)',
            ],
            note: 'Adım adım çalıştırıp Registers tablosunda her satırda kimin değiştiğini izle.',
            runnableCode: `mov al, 25h
mov bl, al
mov al, 10
xchg al, bl`,
          },
        ],
        beforeAfter: [
          { item: 'AL (MOV BL, AL sonrası)', before: '25H', after: '25H', note: 'Kaynak asla silinmez, kopyalanır' },
          { item: 'AL / BL (XCHG sonrası)', before: '10 / 37', after: '37 / 10', note: '3. bir registera gerek kalmaz' },
        ],
        examTrap: 'Yönü ters okuma! `MOV BL, AL` komutu `AL`\'yi `BL`\'ye kopyalar (`BL <- AL`). Python\'daki `BL = AL` gibi düşün.',
      },
      {
        heading: '2. MOV ve XCHG İçin 4 Kesin Yasak',
        why: '8086 donanımı fiziksel sınırlarından dolayı bazı kombinasyonlara izin vermez. Sınavda kod okurken veya yazarken bu 4 yasağı bilmek doğrudan puan kazandırır.',
        syntax: {
          pattern: 'YASAK: MOV AX, BL  |  MOV [mem1], [mem2]  |  MOV 5, AL  |  MOV DS, 2000H',
          breakdown: [
            '**1) Boyut Uyuşmazlığı:** 16-bit hedefe 8-bit kaynak verilemez (`MOV AX, BL` ❌ -> `MOV AL, BL` ✅).',
            '**2) Bellekten Belleğe:** İki RAM hücresi aynı komutta kullanılamaz (`MOV a, b` ❌ -> önce `AL`\'ye al ✅).',
            '**3) Sabit Hedef Olmaz:** Sol taraf sabit sayı olamaz (`MOV 5, AL` ❌).',
            '**4) Segment Register\'a Doğrudan Sabit/Etiket:** `MOV DS, @data` veya `MOV DS, 2000H` YASAKTIR! Önce `AX`\'e al, sonra `DS`\'ye kopyala (`MOV AX, 2000H` -> `MOV DS, AX` ✅).',
          ],
        },
        slideExamples: [
          {
            title: 'Segment Register Yükleme: Hatalı vs Doğru',
            lines: [
              'YANLIŞ:  MOV DS, 2000H      ; Donanım kabul etmez!',
              'DOĞRU :  MOV AX, 2000H      ; AX <- 2000H (genel register)',
              '         MOV DS, AX         ; DS <- AX    (artık geçerli!)',
            ],
            runnableCode: `mov ax, 2000h
mov ds, ax`,
          },
        ],
        beforeAfter: [
          { item: 'MOV AX, BL', before: '16-bit ← 8-bit', after: 'DERLEME HATASI', note: 'SIZE_MISMATCH' },
          { item: 'MOV AX, 2000H / MOV DS, AX', before: 'DS = 0000H', after: 'DS = 2000H', note: 'AX aracı olarak kullanıldı' },
        ],
        examTrap: '`MOV DS, @data` yazmak en klasik başlangıç hatasıdır! Segment registerlarına (`DS`, `SS`, `ES`) sabit veya segment etiketi her zaman **AX üzerinden** yüklenir.',
      },
    ],
    examples: [
      {
        id: 'm2-ex1',
        title: 'MOV ile Kopyalama Zinciri',
        description: 'AL değerinin BL, CL ve DL registerlarına kayıpsız kopyalanması.',
        focusPoint: 'Kaynak registerlar değerlerini korur.',
        code: `mov al, 15
mov bl, al
mov cl, bl
mov dl, cl`,
      },
      {
        id: 'm2-ex2',
        title: 'XCHG ile 8-bit ve 16-bit Takas',
        description: 'Önce AL/BL, ardından AX/DX takasını izle.',
        focusPoint: 'İki değer tek komutta yer değiştirir.',
        code: `mov al, 15
mov bl, 42
xchg al, bl
mov ax, 1000
mov dx, 2500
xchg ax, dx`,
      },
    ],
    missions: [
      {
        id: 'm2-mis1',
        title: 'Kayıpsız Çoklu Kopya (16-bit)',
        difficulty: 'Kolay',
        usesBadge: 'MOV (16-bit)',
        taskGoal: '`CX` registerındaki değeri bozmadan hem `BX` hem `DX` registerına kopyala.',
        givenData: 'Şablonsuz başlangıç: `CX = 500`',
        stepChecklist: [
          '`mov cx, 500` satırını koru.',
          '`BX` registerına `CX` değerini kopyala.',
          '`DX` registerına `CX` değerini kopyala.',
        ],
        expectedSummary: 'BX = 500, CX = 500, DX = 500',
        starterCode: `mov cx, 500\n`,
        hints: [
          '`mov bx, cx` yaz.',
          '`mov dx, cx` yaz.',
          'İkisi de 16-bit olduğundan boyut uyumludur.',
        ],
        solutionCode: `mov cx, 500\nmov bx, cx\nmov dx, cx`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'BX', expected: 500 },
            { reg: 'CX', expected: 500 },
            { reg: 'DX', expected: 500 },
          ],
        },
      },
      {
        id: 'm2-mis2',
        title: 'XCHG ile İki Register Takası',
        difficulty: 'Kolay',
        usesBadge: 'MOV + XCHG',
        taskGoal: 'Üçüncü bir register kullanmadan `AL` ve `BL` değerlerini yer değiştir.',
        givenData: 'Başlangıç: `AL = 11`, `BL = 29`',
        stepChecklist: [
          '`mov al, 11` ve `mov bl, 29` satırlarını koru.',
          'Tek bir `XCHG` komutu ile `AL` ve `BL` takas et.',
        ],
        expectedSummary: 'AL = 29, BL = 11',
        starterCode: `mov al, 11\nmov bl, 29\n`,
        hints: [
          '`xchg al, bl` ekle.',
          'Adım adım çalıştırıp register tablosunda değişimi gör.',
          'Doğrula butonuna bas.',
        ],
        solutionCode: `mov al, 11\nmov bl, 29\nxchg al, bl`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'AL', expected: 29 },
            { reg: 'BL', expected: 11 },
          ],
          requireInstructions: ['XCHG'],
        },
      },
      {
        id: 'm2-mis3',
        title: 'Yasaklı MOV Hatasını Düzelt',
        difficulty: 'Kolay',
        usesBadge: 'Boyut & DS Kuralı',
        taskGoal: 'Aşağıdaki hatalı iki satırı 8086 kurallarına uygun hâle getirerek `AX = 2000H`, `DS = 2000H` ve `AL = 45` yap.',
        givenData: 'Hatalı kod: `mov ds, 2000h` ve `mov ax, bl` (`BL = 45`)',
        stepChecklist: [
          '`DS` segment registerına `2000H` değerini `AX` üzerinden yükle.',
          '`BL` (8-bit) değerini `AX` yerine `AL` (8-bit) içine kopyala.',
        ],
        expectedSummary: 'DS = 2000H (8192), AL = 45',
        starterCode: `mov ds, 2000h\nmov bl, 45\nmov ax, bl\n`,
        hints: [
          'İlk satırı `mov ax, 2000h` ve `mov ds, ax` yap.',
          '`mov ax, bl` yerine `mov al, bl` yaz.',
          'Doğrula butonuna bas.',
        ],
        solutionCode: `mov ax, 2000h\nmov ds, ax\nmov bl, 45\nmov al, bl`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'AL', expected: 45 },
          ],
        },
      },
    ],
  },

  // =========================================================================
  // MODÜL 3 — [SLAYT 1] DİREKTİFLER I: SEGMENT YAPISI (SEGMENT, ENDS, ASSUME, END)
  // =========================================================================
  {
    id: 'mod-3',
    number: 3,
    tag: 'SLAYT 1',
    title: 'Direktifler I: Segment Yapısı (SEGMENT, ENDS, ASSUME, END)',
    subtitle: 'Pseudo-opcode nedir? Name SEGMENT/ENDS, ASSUME CS:.. DS:.., Start: ve END Start',
    estimatedMinutes: 20,
    sections: [
      {
        heading: '1. Direktif (Pseudo-Opcode) ve SEGMENT / ENDS',
        why: 'İşlemci (CPU) sadece `MOV`, `ADD` gibi makine komutlarını çalıştırır. **Direktifler (pseudo-opcode)** ise CPU için değil, kodu derleyen **Assembler** içindir: "şurası veri bölgesi, şurası kod bölgesi" diye plan çizerler.',
        syntax: {
          pattern: 'Ad SEGMENT  ...  Ad ENDS',
          breakdown: [
            '`Ad`: Segmentin senin verdiğin ismi (örn. `Data`, `Code`, `DTSEG`, `CDSEG`).',
            '`SEGMENT`: Yeni bir mantıksal segment bloğu başlatır.',
            '`ENDS` (End Segment): Aynı isimli segment bloğunu kapatır.',
          ],
        },
        slideExamples: [
          {
            title: 'Slayt 1 Şeması: Veri ve Kod Segmentlerinin Bağlantısı',
            lines: [
              'Data SEGMENT         <-- Veri bölgesi başı',
              '    A DB 5',
              'Data ENDS            <-- Veri bölgesi sonu',
              '',
              'Code SEGMENT         <-- Kod bölgesi başı',
              '    ASSUME CS:Code, DS:Data   <-- CS -> Code, DS -> Data',
              'Start:               <-- Program buradan başlar',
              '    MOV AX, Data',
              '    MOV DS, AX',
              'Code ENDS',
              'END Start            <-- Derleme burada biter!',
            ],
            runnableCode: `Data SEGMENT
    A DB 5
Data ENDS

Code SEGMENT
    ASSUME CS:Code, DS:Data
Start:
    MOV AX, Data
    MOV DS, AX
Code ENDS
END Start`,
          },
        ],
        beforeAfter: [
          { item: 'ASSUME CS:Code, DS:Data', before: 'Assembler hangi segmentin nerede olduğunu bilmez', after: 'CS=Code, DS=Data eşleşmesini öğrenir', note: 'Çalışma anında DS yine `MOV AX, Data / MOV DS, AX` ile yüklenmelidir!' },
          { item: 'END Start', before: 'Dosya sonu belirsiz', after: 'Giriş noktası = `Start:`, sonrası derlenmez', note: '`END` sonrası yazılan her şey yok sayılır' },
        ],
        examTrap: '**Çok kritik sınav sorusu:** `ASSUME DS:Data` yazmak `DS` registerını otomatik DOLDURMAZ! Sadece assembler\'a bilgi verir. Çalışma zamanında mutlaka `MOV AX, Data` ve `MOV DS, AX` yazmalısın.',
      },
    ],
    examples: [
      {
        id: 'm3-ex1',
        title: 'Sadece Veri Segmenti (Data SEGMENT / ENDS)',
        description: 'Kod olmadan yalnızca segment bloğu tanımı.',
        focusPoint: 'Bellek panelinde `A = 5` ve `B = 10` hemen görünür.',
        code: `Data SEGMENT
    A DB 5
    B DB 10
Data ENDS`,
      },
      {
        id: 'm3-ex2',
        title: 'Tam Segment Bağlantısı (ASSUME + Start: + END Start)',
        description: 'Slide 1\'deki temel `Data` + `Code` iskeleti.',
        focusPoint: '`MOV AX, Data` ardından `MOV DS, AX` ile DS kurulur.',
        code: `Data SEGMENT
    num DB 9
Data ENDS

Code SEGMENT
    ASSUME CS:Code, DS:Data
Start:
    MOV AX, Data
    MOV DS, AX
    MOV AL, num
Code ENDS
END Start`,
      },
    ],
    missions: [
      {
        id: 'm3-mis1',
        title: 'Sadece DATA SEGMENT Bloğu Yaz',
        difficulty: 'Kolay',
        usesBadge: 'SEGMENT / ENDS',
        taskGoal: 'Kod yazmadan SADECE bir `DATA` segmenti aç, içine bir byte değişken tanımla ve segmenti kapat.',
        givenData: 'Segment adı: `DATA`, değişken: `SAYI` (byte, başlangıç değeri `12`)',
        stepChecklist: [
          '`DATA SEGMENT` ile bloğu başlat.',
          'İçine `SAYI DB 12` satırını yaz.',
          '`DATA ENDS` ile bloğu kapat.',
        ],
        expectedSummary: 'RAM: `SAYI = 12` (`.code` veya `int 21h` yok)',
        starterCode: `; Sadece DATA SEGMENT ... DATA ENDS blogunu yaz\n`,
        hints: [
          'İlk satır: `DATA SEGMENT`.',
          'İçeri: `SAYI DB 12`.',
          'Son satır: `DATA ENDS`.',
        ],
        solutionCode: `DATA SEGMENT\n    SAYI DB 12\nDATA ENDS`,
        validation: {
          requireDirectives: ['SEGMENT', 'ENDS', 'DB'],
          requireSymbols: [{ name: 'SAYI', elementSize: 1 }],
          expectedMemory: [{ symbol: 'SAYI', expected: [12] }],
        },
      },
      {
        id: 'm3-mis2',
        title: 'CODE SEGMENT + ASSUME + Start: / END Start',
        difficulty: 'Orta',
        usesBadge: 'ASSUME + END',
        taskGoal: 'Slayt 1 tarzında `CODE` segmentini yaz, `ASSUME CS:CODE, DS:DATA` satırını ekle ve giriş etiketini `Start:` olarak işaretle.',
        givenData: 'Arka planda `DATA SEGMENT` (`VAL DB 7`) hazır eklenmiştir.',
        stepChecklist: [
          '`CODE SEGMENT` ile başlat.',
          '`ASSUME CS:CODE, DS:DATA` satırını yaz.',
          '`Start:` etiketini koy, `MOV AX, DATA`, `MOV DS, AX`, `MOV AL, VAL` yaz.',
          '`CODE ENDS` ve `END Start` ile bitir.',
        ],
        expectedSummary: '`AL = 7`, `SEGMENT / ENDS / ASSUME / END` mevcut',
        starterCode: `CODE SEGMENT\n    ; ASSUME, Start:, DS yukleme ve MOV AL, VAL\n\nCODE ENDS\n`,
        hints: [
          '`ASSUME CS:CODE, DS:DATA` satırını yaz.',
          '`Start:` altında `MOV AX, DATA`, `MOV DS, AX`, `MOV AL, VAL`.',
          '`CODE ENDS` sonrasında `END Start` ekle.',
        ],
        solutionCode: `CODE SEGMENT\n    ASSUME CS:CODE, DS:DATA\nStart:\n    MOV AX, DATA\n    MOV DS, AX\n    MOV AL, VAL\nCODE ENDS\nEND Start`,
        validation: {
          testWrapper: {
            prefix: 'DATA SEGMENT\n    VAL DB 7\nDATA ENDS',
            suffix: '',
          },
          requireFullSegment: true,
          requireDirectives: ['SEGMENT', 'ENDS', 'ASSUME', 'END'],
          expectedRegisters: [{ reg: 'AL', expected: 7 }],
        },
      },
      {
        id: 'm3-mis3',
        title: 'Eksik ENDS Hatasını Düzelt',
        difficulty: 'Kolay',
        usesBadge: 'Bug Fix',
        taskGoal: 'Aşağıdaki segment bloğunda eksik olan kapanış direktifini ekleyerek hatayı gider.',
        givenData: 'Hatalı kod: `MYDATA SEGMENT` açılmış ama kapatılmamış.',
        stepChecklist: [
          'Segment açılış adını kontrol et (`MYDATA`).',
          'En sona `MYDATA ENDS` satırını ekle.',
        ],
        expectedSummary: 'Hatasız derleme ve RAM\'de `X = 25`',
        starterCode: `MYDATA SEGMENT\n    X DB 25\n`,
        hints: [
          'Her `SEGMENT` mutlaka aynı isimle `ENDS` ister.',
          '2. satırın altına `MYDATA ENDS` yaz.',
          'Doğrula butonuna bas.',
        ],
        solutionCode: `MYDATA SEGMENT\n    X DB 25\nMYDATA ENDS`,
        validation: {
          requireDirectives: ['SEGMENT', 'ENDS'],
          expectedMemory: [{ symbol: 'X', expected: [25] }],
        },
      },
    ],
  },
];
