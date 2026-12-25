# 3D gallery of industrial software (unofficial)

**This is not an official website of Octopus Digital.** It is a personal hobby project by Umair Iftikhar, Manager Presales at Octopus Digital, built on his own alongside his job. It is not published or endorsed by the company, and nothing here speaks for the company. For official information, visit [octopusdtl.com](https://octopusdtl.com/).

Two 3D places to walk through in the browser, in plain HTML, CSS and JavaScript:

- `index.html`: a gallery with a small bottling plant, a fuel station, a twin lab and a document library
- `oil-gas.html`: a gas field with wells, a pipeline, a processing plant, a drilling rig, a city network and a head office

`about.html` explains the products in plain text, for readers and search engines.

All plants, readings and stories are simulated or simplified. Product names, logos and photos belong to their owners.

## Open it

- **On a computer:** double click `index.html`. Nothing has to be installed, and it works without internet (videos and links need internet).
- **As a website:** upload the whole folder, for example to GitHub Pages (Settings, Pages, Deploy from a branch). There is no build step.

## Controls

| Key | What it does |
| --- | --- |
| Mouse | Look around |
| W A S D, Shift | Walk, run |
| Click or E | Open what you face |
| Right click | Free the mouse for the menu |
| Esc | View from above |

On a phone, tap the ground to walk and drag to look.

## Privacy and safety

- There is no server, database, login, cookie or visitor counter. My list, name, email and phone stay in the browser of the visitor until the visitor sends them.
- A content security policy in each page lets only files of this folder run.
- Nothing in this folder may be secret: on GitHub everybody can read it.

## Change something

| What | Where |
| --- | --- |
| WhatsApp number, email, links to the apps, videos | `js/config.js` |
| Screenshots of the products | `assets/screenshots.js` |
| Texts about products, history, leaders, customer stories | `js/gallery/data/content.js` |
| Stops of the gallery tours | `js/gallery/data/tour-stops.js` |
| Stations of the gas field and their status | `js/gas/data/stations.js` |
| Checklists of the gas field | `js/gas/data/checklists.js` |
| Tours of the gas field | `js/shared/field-tours.js` |
| Notice at the start | `js/shared/notice.js` |
| Colours, buttons, panels | `css/` |

Recorded voices do not change with the text. After a change in a tour text, the old voice still says the old words.

More: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains how the code is organised, [docs/FEATURES.md](docs/FEATURES.md) lists what the project can do.

## Made with

three.js (MIT), the MakeHuman base body (CC0) for the people, Archivo (SIL Open Font License, text in `lib/Archivo-LICENSE.txt`), a QR code library (MIT) and the Kokoro voice model (Apache 2.0). Material pictures are drawn by code for this project.
