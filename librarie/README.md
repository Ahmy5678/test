# Librăria Derry

Magazin online demonstrativ pentru cărți de Stephen King. Site static (HTML, CSS, JavaScript), fără dependențe.

## Cum îl pornești

Deschide `index.html` în browser (dublu-clic). Nu e nevoie de server.

## Ce conține

- **Catalog**: filtrare pe gen, căutare, sortare (vânzări, notă, preț, an).
- **Pagina cărții**: galerie (copertă / spate / cotor), autor, statistici, preț, cantitate, „Adaugă în coș”, favorite, etichete, tab-uri Descriere / Detalii / Recenzii și cărți similare.
- **Coș**: panou lateral, modificare cantități, total; finalizarea comenzii este simulată.
- Coșul, favoritele și recenziile se păstrează în `localStorage` (doar în browserul tău).

## Fișiere

- `index.html`: structura paginii
- `css/style.css`: stiluri
- `js/data.js`: catalogul de cărți (aici adaugi sau modifici cărți)
- `js/app.js`: logica (rutare, coș, recenzii)

## Limitări

Prețurile, stocurile, notele și numărul de vânzări sunt fictive. Nu se procesează plăți și nu există server. Copertele sunt desenate în CSS, nu sunt copertele reale.
