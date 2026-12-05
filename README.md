# Rekenheld (voorheen Tafelheld)

Tafels oefenen (1 t/m 10, keer en delen) en plus en min tot 20 voor kinderen vanaf 7 jaar, met Bonno en Lettie. Een web-app (PWA) zonder build-stap, voor **persoonlijk gebruik** in ons gezin.

## Rechten
- **Code**: alle rechten voorbehouden. Dit is geen open-sourceproject; hergebruik alleen met toestemming.
- **Bonno, Lettie en de plekken** (`img/`, `icons/`): eigen personages en tekeningen van Bonno Kan Alles. Alle rechten voorbehouden; niet hergebruiken, aanpassen of verspreiden.
- **Meegeleverde bibliotheken** (`vendor/`) vallen onder hun eigen licentie (three.js: MIT, Vosk: Apache-2.0, lettertype: SIL Open Font License).

## Onderdelen
- **Oefenen**: Rustig oefenen, Hardop zeggen, Juf vraagt! en Proeftoets (papier of mondeling), met keer- en deelsommen.
- **Niveaus**: 5 niveaus in de volgorde van de basisschool, van Starter tot Tafelkoning(in).
- **Spelletjes**: 7 spellen die per niveau vrijkomen en moeilijker worden.
- **Beloningen**: 3D-prijzenkast met bekers, stickerboek, dagdoel met reeks.
- **Hulp**: Tafeltrucs met plaatjes, Rustig beeld en Taalhulp.
- **Voor ouders**: overzicht per tafel en per dag, back-up maken en terugzetten.

## Lokaal starten (Mac)
    cd ~/Desktop/Tafelheld && python3 -m http.server 8765
Open http://localhost:8765 in Chrome of Edge. Online zetten: `./deploy.sh "omschrijving"`.

## Spraak en privacy
Standaard (**Automatisch**) gebruikt de app de spraakherkenning van de browser (Chrome/Android → Google, Edge → Microsoft, Safari → Apple). Kan de browser niet luisteren, dan valt de app terug op herkenning **op het apparaat zelf** (Vosk, offline). Bij ⚙️ kun je een vaste keuze maken.
Voortgang staat alleen in de browser van het apparaat (localStorage); er is geen account en geen server. Zoekmachines wordt gevraagd de app niet te tonen.
