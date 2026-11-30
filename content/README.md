# Edit the website here

Each file contains the current text and photos for one main subpage:

- [About / CV](about.md)
- [Client photography](client-photography.md)
- [FAST at UCLA](fast-at-ucla.md)
- [Zarlab](zarlab.md)
- [PRForm](prform.md)
- [Sustainability](sustainability.md)
- [Personal brand](personal-brand.md)
- [Articles](articles.md)

## Preview your edits

From the Portfolio folder, run:

```sh
node scripts/content.cjs --serve
```

Open **http://localhost:8001**. Leave the command running while you edit. Save a Markdown file and the active page updates automatically within about two seconds. The preview also synchronizes `index.html` and `aquarium.html`, so opening those files directly afterward shows your latest saved copy.

To update the HTML once without starting a preview:

```sh
node scripts/content.cjs
```

No package installation is required. You can also use an ordinary local web server, such as `python3 -m http.server 8000`, and refresh the browser after saving edits. Double-clicking `index.html` cannot load Markdown from disk directly; use the preview command or run the sync command first.

## What to edit

The first two fields control the homepage project entry:

```yaml
home_title: "Zarlab"
home_subtitle: "Computer vision for laboratory automation"
```

The rest is the subpage content, in its existing section order. Edit the text between the `<!-- content: ... -->` and `<!-- /content -->` comments. Keep those comments in place: they connect each section to its existing layout. This keeps the fonts, columns, spacing, fish, and animations intact. The page title and homepage title can be edited independently.

Use ordinary Markdown:

- `# Title` and `## Section title` for headings.
- `**bold**` and `*italic*` for emphasis.
- `[Link text](https://example.com)` for links.
- Blank lines for new paragraphs. Two spaces at the end of a line create a line break.
- `- Item` for bullet lists.
- Pipe tables for the research results.

The photos are included in the files and display in Markdown previews:

```md
[![Description](../assets/images/zarlab/verified-deck.jpg)](../assets/images/zarlab/verified-deck.jpg)

*An optional caption.*
```

The first path is the visible image. The outer link opens the full-size image. Keep local paths relative to this `content` folder, starting with `../assets/`. Change the description, caption, or paths to update a photo. The layout and its section markers are maintained separately in `manifest.json`.

## Publish changes

Commit and push the edited Markdown files and any new image assets to GitHub. The website reads these Markdown files when opened, refreshed, or navigated to. Running the sync command before committing also keeps the static HTML fallback current. Local edits do not change the public website until pushed to GitHub.

If a marker or table is accidentally broken, the local command reports the problem and the website retains its last valid static content.

## Subpage template

Open `index.html#template` to preview the reusable subpage layout. Edit `content/template.md` to try titles, subtitles, buttons, body paragraphs, image captions, and results text. Replace the placeholder image link with a project asset. When creating another route, copy its section shell and manifest entry too, using unique content keys.

## Standalone project documents

Store shareable manuscripts, presentations, and other standalone project documents as PDFs in [Nathan’s project-file Drive folder](https://drive.google.com/drive/folders/1JXpScWKVKLpks5ciSTP63rgupCdBObCd). Use their verified Drive viewer URLs in Markdown button blocks. Set `openInNewTab: true` on the corresponding block in `manifest.json`, as for the résumé. The persistent project preference is in `AGENTS.md`.
