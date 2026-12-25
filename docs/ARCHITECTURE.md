# How the code is organised

Plain scripts, no build step and no modules, so that both pages also open with a double click. Each file puts one thing on `window` (for example `UI` or `PLANT`), and the HTML page loads the files in the order in which they need each other.

```
index.html, oil-gas.html   the two 3D pages: only structure, no script or style inside
about.html                 the products in plain text, for readers and search engines
css/
  base.css                 colours, text, buttons, icons, form fields
  hud.css                  what lies over the 3D picture: menu, hints, labels
  overlays.css             start page, map, search, notice
  panel.css                side panel and its contents
  tours.css                caption of a tour, steps of a story
  gas-field.css            only for the gas field
  about.css                only for about.html
js/
  config.js                settings that are meant to be changed
  shared/                  used by both pages
    graphics/              materials, stored light, shapes, renderer
  gallery/                 only for index.html
  gas/                     only for oil-gas.html
    data/                  texts, simulated values, boards
    world/                 the 3D world, one file for each place
    panels/                what opens in the side panel
    app.js                 joins everything, and runs the clock
assets/                    pictures, voices and stored light, as scripts (also works with file://)
lib/                       three.js and a QR code library, unchanged
```

`gallery/` has the same three folders as `gas/`: `data`, `world` and `panels`.

## Main parts

| Name | What it is | File |
| --- | --- | --- |
| `APP` | The page that is open: visitor, camera, mode, clock | `gallery/app.js`, `gas/app.js` |
| `PANELS` | All panels, such as `PANELS.product("omnichat")` | `*/panels/index.js` |
| `PLANT`, `GAS` | Simulated factory and simulated gas field | `gallery/data/plant.js`, `gas/data/simulation.js` |
| `UI`, `SidePanel` | Building blocks of a panel: buttons, tiles, sliders | `shared/ui.js` |
| `GFX` | Materials, basic shapes and the renderer | `shared/graphics/` |
| `SceneKit` | Furniture, doors, signs and other parts for both worlds | `shared/scene-kit.js` |
| `PEOPLE` | People: bodies, clothes, movement | `shared/people.js` |
| `PAGE`, `View` | Start of a page and its clock; camera and picture | `shared/page.js`, `shared/view.js` |
| `NAVIGATION`, `Controls` | Walls, finding a way; mouse, keys and touch | `shared/navigation.js`, `shared/controls.js` |
| `TourPlayer`, `StoryStage` | Tours and "What if?" stories | `shared/tour-player.js`, `shared/stories.js` |
| `ENQUIRY` | "My list" and the visitor's details, the same on both pages | `shared/enquiry.js` |
| `MEMORY` | Saves in this browser only | `shared/memory.js` |

## What happens in one picture

`APP.frame(time)` runs for each picture: it moves the visitor or the tour, lets the plant or field go on, moves people and machines, redraws the boards that changed, and draws the 3D picture. When pictures take too long, the resolution goes down first, then the size of the material pictures.

## When something goes wrong

- **A page does not start** (no 3D graphics, a damaged file): `PAGE.start` catches it, shows the visitor what to do and writes the details to the console.
- **One picture fails:** the clock goes on with the next one, and the console has the error.
- **The browser refuses to store something:** `MEMORY` goes on without it; no other file has to care.
- **A video, a sound or the full screen is blocked:** the page says so or offers another way.

An empty `catch` always has a comment that says why nothing has to be done.

## Stored light: read this before you move something

Light and shadow are not calculated on the visitor's computer. They were calculated once and stored in `assets/light-gallery.js` and `assets/light-gas-field.js`, for each point of the fixed parts, **in the order in which the parts are built**.

- **Safe to change:** texts, numbers, panels, tours, pictures, videos, styles, and everything that moves.
- **Not safe without new light:** adding, removing, moving or reordering fixed parts in the `world/` folders or in `scene-kit.js`. Shadows would then lie in the wrong places. The programs that calculate the light are not part of this folder.

`GFX.buildRepeatable` keeps the random numbers the same on every visit, for the same reason.

## Add something

- **A video:** one entry in `videoList` in `js/config.js`.
- **A tour of the gallery:** one entry in `GALLERY_TOURS` in `js/gallery/data/tour-stops.js`.
- **A panel:** a function in one of the files in `panels/` that calls `panel.show({ icon, title, subtitle }, ...parts)`, and its name in the `return` of that file.
- **A checklist:** one entry in `js/gas/data/checklists.js`.
- **An icon:** one line in `js/shared/icons.js`.

## Rules

- Names say what a thing is; a comment says why, not what.
- What both pages need lives in `shared/`; nothing in `shared/` knows about one page.
- Texts and numbers belong in `data/`, not in `panels/` or `world/`.
- No client names, tags or real readings anywhere.
- Layout of the code: Prettier, 120 characters wide.
