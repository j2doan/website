# Portfolio

My cinematic portfolio, built as an immersive 3D world.

Link: https://j2doan.github.io/website/

## Usage

### Desktop

- **Navigate Sections** Use arrow keys or scroll.
- **Jump Sections**: Use the navigation bar or press the number keys `0-6`.
- **Open Projects** Select an orbiting project orb or an entry from the `PROJECTS` section.
- **Close Projects**: Press `Escape` or select `MAIN MENU`.

### Mobile

- **Navigate Sections**: Use the `PREVIOUS` and `NEXT` buttons at the bottom of each section.
- **Jump Between Sections**: Use the navigation bar.
- **Open Projects**: Select an entry from the `PROJECTS` section.
- **Close Projects**: Select `MAIN MENU`.

## Development

Requires a modern browser with WebGL support.

To start the dev server, run:

```sh
npm install
npm run dev
```

Before shipping a change, run:

```sh
npm run typecheck
npm run build
```

This project is built with:

* React
* React Three Fiber
* Three.js
* thinking-orbs
* TypeScript
* Vite
* Drei
* React Three Postprocessing
* Framer Motion
* Zustand

## Customization

The main portfolio content and behavior can be changed here:

### Portfolio Content

| Content | File |
| --- | --- |
| Profile and contact links | `src/content/profile.ts` |
| Education | `src/content/education.ts` |
| Publications | `src/content/publications.ts` |
| Experience | `src/content/experience.ts` |
| Skills | `src/content/skills.ts` |
| Projects and links | `src/content/projects.ts` |
| Project artwork and captions | `src/content/artwork.ts` |
| Project images | `src/content/images/` |

To replace artwork, add an image to `src/content/images/`, import it in `src/content/artwork.ts`, and assign it to the matching project ID.

### Runtime Configuration

| Setting | File |
| --- | --- |
| Section and scene settings | `src/config/sections.ts` |
| Camera and transition timing | `src/config/motion.ts` |
| Project orb animation states | `src/config/orb.ts` |

## Credits

Third-party media attribution and source links are recorded in `credits.txt`.

The following media belongs to its respective creators and rights holders.
It is used here for a small personal portfolio project, is not presented as
original work, and will be replaced if a rights holder requests removal.
