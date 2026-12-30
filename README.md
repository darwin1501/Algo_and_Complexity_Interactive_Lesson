# Tech Explorer Labs

Tech Explorer Labs is a static lesson library for standalone HTML projects. The build discovers lessons and produces a browsable site in `dist/`. The library is static. The Java execution feature uses a serverless function and a JDoodle account.

## Run locally

Install Node.js 22, then run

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

## Time Complexity Lab and Java execution

The Time Complexity Lab includes eight Java examples, a theoretical SVG growth graph, an editable highlighted source view, and a JDoodle output console. Selecting a pattern loads its example. **Use graph n** updates the first integer `int n = ...;` declaration in the editor. Editing the source does not change the graph. Switching patterns replaces the editor contents, and **Reset Code** restores the selected example.

The graph shows theoretical models. For search it shows worst-case checks, for merge sort it uses n log₂ n, and for recursive Fibonacci it shows the 2ⁿ upper bound. Array preparation is excluded from the search and access models. The execution console shows the actual JDoodle output and, when available, CPU time and memory. These measurements depend on the runtime and do not determine the graph.

### Configure JDoodle

The editor uses the JDoodle REST execution API through `/api/execute`. The server selects Java 17 (version index 4). See the [JDoodle REST documentation](https://www.jdoodle.com/docs/api/rest) and [language versions](https://www.jdoodle.com/docs/api/languages).

1. In the Vercel project settings, add `JDOODLE_CLIENT_ID` and `JDOODLE_CLIENT_SECRET` as environment variables for the desired deployment environments.
2. Redeploy after setting the variables.
3. For local development, copy `.env.example` to `.env.local` and fill in the values locally. Run `npm run dev` with Node.js 22. The local server loads that file when present.

Do not commit the local environment file. The browser sends source and optional standard input to the hub endpoint. The server sends the credentials to JDoodle. Each run uses JDoodle credits. The endpoint limits source and input sizes, limits concurrent requests per server instance, and times out requests after 22 seconds. JDoodle controls the Java runtime's execution limits. Instance limits do not provide a deployment-wide quota.

### Verify

- `npm test` runs discovery, build and execution-adapter tests. The adapter tests use a stubbed JDoodle response.
- `npm run test:java` compiles and runs all eight examples locally using the Java source-file launcher (Java 11 or newer).
- With the dev server running, copy `tests/browser-lab.html` to `dist/lab-test.html` and open `/lab-test.html` for browser interaction checks. These checks stub the execution response.
- To verify a real JDoodle run, configure the environment variables and select **Run Code** in the lesson. Compiler messages are displayed in the same console as program output.

### Algorithm visualization

The Time Complexity Lab includes a separate, step-by-step visualization below the Java console. The pattern selector also selects the visualization. Use **Play**, **Pause**, **Step**, **Reset**, and **Speed** to explore operations. **Visual size** and **Generate New Data** control the walkthrough dataset within limits suited to each algorithm. Fibonacci uses the visual size as its argument and has no array to regenerate.

The walkthrough uses its own deterministic sample data. Search targets start from the lab’s Search target field. The Visual target field can be changed independently for the walkthrough. Its counters describe visual operations and remain independent of Java execution metrics. Run `npm test` for the operation-stream tests and `npm run test:java` for the Java examples.

## Space Complexity Lab

Open **Space Complexity Lab** from the Midterm lesson library. The walkthrough models
constant, linear, quadratic and logarithmic auxiliary space, plus factorial's linear
call stack. Change n, step through the highlighted Java methods, or play the trace.
The RAM monitor shares the selected algorithm and input size with the walkthrough.
Configure a simulated 2–16 GB computer, run an allocation, and release its memory
after inspecting the peak. The low-memory preset demonstrates a failed request.
The comparison and knowledge check follow the walkthrough.

The walkthrough groups large inputs up to 100,000 and samples its steps. The RAM
monitor separately estimates peak bytes using the assumptions shown in the lesson.
It never reads physical RAM. The visual counts primary storage units rather than JVM bytes. Array cells omit
fixed locals, references and headers. Factorial is limited to n ≤ 20 for the Java
long example.

Run `npm test` for model and discovery checks and `npm run test:java:space` to
compile and run the example methods with Java 11 or newer. To run the browser
checks, start the dev server, copy `tests/browser-space.html` to
`dist/space-test.html`, and open `/space-test.html`.
