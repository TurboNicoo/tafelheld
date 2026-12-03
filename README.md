# Tafelheld 🦉

Tafels oefenen (1 t/m 10) voor kinderen vanaf 7 jaar. Een web-app (PWA) zonder build-stap: werkt op Windows, macOS, Android-telefoon en -tablet.

## Onderdelen
- **Rustig oefenen**: typen in je eigen tempo, geen klok, tips bij een fout.
- **Hardop zeggen**: de app leest de som voor, luistert via de microfoon en zegt of het klopt.
- **Juf vraagt!**: oefent het moment dat de juf je iets vraagt (eerst ademen, dan een klas die kijkt, 3 niveaus: rustig / met klokje / snel).
- **Proeftoets**: op papier (invulblad met cijfer-stempel) of mondeling, met een cijfer.
- **Mijn sterren**: voortgang per tafel en per som; lastige sommen komen vaker terug.

## Lokaal starten (Mac)
    cd ~/Desktop/Tafelheld && python3 -m http.server 8765
Open http://localhost:8765 in Chrome of Edge.

## Installeren
De app moet via **https** online staan (bijv. GitHub Pages, Netlify of Cloudflare Pages, statische bestanden, geen server nodig). Daarna:
- **Windows/Mac (Chrome of Edge)**: knop "📲 Installeren" in de app, of het installatie-icoon in de adresbalk.
- **Android (Chrome)**: menu ⋮ → "App installeren" / "Toevoegen aan startscherm".

## Spraak en privacy
Standaard (**Automatisch**) gebruikt de app de spraakherkenning van de browser (Chrome/Android → Google, Edge → Microsoft, Safari → Apple). Kan de browser niet luisteren of is de dienst onbereikbaar, dan valt de app terug op herkenning **op het apparaat zelf** (Vosk, offline, Nederlands model in `vendor/`, Apache-2.0, alleen getallen, eenmalig ±40 MB). Bij ⚙️ kun je een vaste keuze maken.
Voortgang staat alleen in de browser van het apparaat (localStorage).
