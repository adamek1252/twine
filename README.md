# TWINE – jednostránkový web

Fiktivní koncept pro semestrální práci z marketingu. Statický web bez frameworku.

## Soubory

```
TWINE_prompt_web_revidovany.txt   původní zadání (prompt), podle kterého web vznikl
index.html      obsah a struktura
styles.css      vzhled (tmavý grafit, fialové a růžové akcenty)
script.js       přehrávač spotu a formulář žádosti
assets/
  TWINE_logo.png                   schválené logo (originál, pro displeje s vysokým rozlišením)
  TWINE_logo_web.png               totéž logo, jen ořezané okraje a zmenšené na 640 px pro rychlejší načtení
  TWINE_symbol.png                 monogram (hlavička, patička, favicona)
  TWINE_kabina.jpg                 hlavní produktová fotografie
  TWINE_poster.jpg                 náhled spotu před spuštěním
  TWINE_premiera.jpg, TWINE_fotbal.jpg   záběry příběhu, náhrada, když spot nejde přehrát
  TWINE_Time_is_yours_FullHD.mp4   finální spot
```

Web stačí nahrát na libovolný statický hosting (GitHub Pages, Netlify, Vercel, školní server) tak, jak je.
Spot se načítá až po kliknutí (`preload="none"`). Skript při otevření stránky jen ověří, že MP4 existuje
(požadavek HEAD, bez stahování). Když soubor chybí, místo přehrávače se ukáže poster se záběry příběhu.

## Formulář: demo režim a zapojení

Ve výchozím stavu je formulář v **demo režimu**: zobrazuje upozornění „Formulář slouží pouze k demonstračním účelům. Zadané údaje se neukládají ani neodesílají.“,
ověří vyplnění polí, ale **nic neodesílá ani neukládá**. Potvrzení „Děkujeme, vaši žádost jsme přijali“
se zobrazí jen tehdy, když služba žádost skutečně přijme (odpověď HTTP 2xx).

### Zapojení

1. Vyberte službu, která přijímá POST z formuláře a vrací JSON, např. Formspree, Basin, Getform
   nebo vlastní API.
2. Vytvořte formulář ve službě a nastavte příjemce žádostí (e-mail týmu TWINE).
3. V `index.html` vložte adresu do atributu `data-endpoint`:

   ```html
   <form id="rezervace-form" class="form" method="post" data-endpoint="https://formspree.io/f/VASE_ID" novalidate>
   ```

4. Nic dalšího se měnit nemusí. Skript posílá pole `jmeno`, `email`, `telefon`, `poznamka`
   a skryté pole `_gotcha` (past na roboty, Formspree ho rozpozná automaticky).

### Před spuštěním ověřte

- **Doručení:** odešlete zkušební žádost a ověřte, že dorazila příjemci se všemi poli.
- **Potvrzení a chyba:** potvrzení se ukáže až po přijetí; při výpadku služby se ukáže chybová hláška
  a vyplněné údaje zůstanou ve formuláři.
- **CORS:** služba musí povolit odeslání z vaší domény (u Formspree a podobných to platí automaticky).
- **Ochrana proti spamu:** past `_gotcha` je základ; podle služby zapněte i reCAPTCHA nebo filtr.
- **Osobní údaje (GDPR):** doplňte, kdo údaje zpracovává, k jakému účelu a jak dlouho je uchováte,
  ideálně odkazem pod tlačítkem. Upravte text nad formulářem a odpověď v FAQ o osobních údajích, které teď popisují demo verzi.
- **HTTPS:** web i služba musí běžet přes HTTPS.
- **Bez JavaScriptu** zůstane tlačítko neaktivní a stránka na to upozorní, takže žádná data
  neodejdou nechtěně.

## Co web záměrně neobsahuje

Ceny, ceník, košík, kalendář termínů, adresu, otevírací dobu, kontakty, reference ani strukturovaná data
(schema.org). Patička uvádí, že jde o fiktivní koncept.
