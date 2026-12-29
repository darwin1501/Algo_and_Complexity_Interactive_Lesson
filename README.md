# Interactive Learning Hub

A static lesson library for standalone HTML projects. The build discovers lessons and produces a browsable site in `dist/`. No database, accounts, or runtime server are required.

## Run locally

Install Node.js 20 or newer, then run

```sh
npm run dev
```

Open http://localhost:3000. The development command builds the site before starting the local server. Restart it after adding or changing lessons. Run `npm run build` to generate the deployable output and `npm test` to run discovery tests.

## Add lessons

The existing `Midterm/` folder belongs to the repository's default subject, Algorithms and Complexity. Add a lesson by placing an HTML file in the appropriate term folder, for example

```text
Midterm/
  algorithm-efficiency.html
  images/
    diagram.png
Finals/
  recursion.html
```

The build scans each term recursively. The filename becomes the display title, and the original filename stays in the URL. For example, `Midterm/algorithm-efficiency.html` is available at `/Midterm/algorithm-efficiency.html`. An optional HTML description meta tag supplies the lesson description.

Use `Prelim`, `Midterm`, `Semi Finals`, and `Finals` for the standard academic terms. New terms for the default subject should use one of these names. Other names can be used as term folders inside an explicit subject folder.

## Add a subject or term

Create a subject directory at the repository root or under `projects/`. Its first-level folders are terms. For example

```text
projects/
  programming_languages/
    subject.json
    Prelim/
      variables.html
    Finals/
      functions.html
```

Add a term by creating another folder inside the subject. A lesson directly inside a subject appears under General. An optional `subject.json` can provide a display name and description.

```json
{
  "name": "Programming Languages",
  "description": "Interactive programming language lessons."
}
```

The default subject name and description live in `hub/config.json`. New subjects and lessons do not require changes to the hub code or a manually maintained list.

## Lesson assets

Keep CSS, JavaScript, images, and fonts alongside the lesson or in subfolders. The build copies each subject and term directory with its contents, preserving relative paths. Put shared root-level assets in `public/` to copy them to the site root. For example, `public/shared/chart.js` is served at `/shared/chart.js`. Avoid naming shared files or directories after the generated hub routes.

## Deploy to Vercel

1. Push the repository to your Git provider.
2. Import the repository into Vercel and select the repository root.
3. Use the Other framework preset. The included `vercel.json` sets the build command to `npm run build` and output directory to `dist`.
4. Deploy. Connect the production branch to enable automatic deployments on pushes.

To publish a lesson, place the HTML and its assets in the appropriate folder, commit, and push. The next deployment regenerates the library and serves the lesson at its original path. Direct lesson links and folder browse pages work on refresh through generated static files.

## How it works

`scripts/discover.mjs` discovers subjects, terms, and HTML files. `scripts/build.mjs` copies lesson trees unchanged, generates the browser manifest, and writes static index pages for browsing. The hub UI lives in `hub/`. Generated files live in `dist/` and are excluded from Git.
