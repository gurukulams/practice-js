/**
 * QuestionPlacer
 * ==============
 * Interactively places questions from a Markdown source file (and its
 * translations) into the `questions/` folder tree, generating one file per
 * question per language with YAML frontmatter.
 *
 * ## Usage
 *
 * ```
 * node QuestionPlacer.js [--depth <number>] [--tags <tag1,tag2,...>] <filename.md>
 * ```
 *
 * ## Arguments
 *
 * | Argument          | Required | Description                                                         |
 * | ----------------- | -------- | ------------------------------------------------------------------- |
 * | `<filename.md>`   | yes      | English source file, e.g. `2021.md`.                                |
 * | `--depth <n>`     | no       | Minimum folder depth under `questions/` offered as targets.         |
 * |                   |          | Non-negative integer. Default: `2`.                                 |
 * | `--tags <a,b,c>`  | no       | Comma-separated tags written to each file's frontmatter.            |
 * |                   |          | There is no default: without `--tags`, no `tags` key is written.    |
 * |                   |          | Also merged into existing files when a duplicate is found.          |
 * | `-h`, `--help`    | no       | Print usage and exit.                                               |
 *
 * `--depth=2` and `--tags=a,b` (equals form) are also accepted. Flags may
 * appear before or after the filename.
 *
 * ## Examples
 *
 * ```
 * node QuestionPlacer.js 2021.md
 * node QuestionPlacer.js --depth 3 2021.md
 * node QuestionPlacer.js --depth 3 --tags 2021,physics,optics 2021.md
 * node QuestionPlacer.js --tags="2021, mains" 2021.md
 * ```
 *
 * ## Depth
 *
 * ```
 * questions/                              depth 0
 * questions/science/                      depth 1
 * questions/science/physics/              depth 2
 * questions/science/physics/wave-optics/  depth 3
 * ```
 * Every folder at `--depth` or deeper is listed for selection.
 *
 * When `--depth` is passed explicitly, the shared leading path is hidden in
 * the folder list to reduce noise: the first `depth - 1` levels under
 * `questions/` are stripped. With `--depth 2`, `questions/science/physics`
 * is listed as `physics` and `questions/science/physics/wave-optics` as
 * `physics/wave-optics`. If stripping would make two entries look identical,
 * those entries are shown with their full path instead. Without `--depth`,
 * full paths are shown.
 *
 * ## Duplicate detection
 *
 * After a folder is chosen, every `.md` file in it is checked. Each file's
 * body (everything after the frontmatter) and the question description are
 * trimmed and have trailing `?` characters removed (so `field?` and
 * `field ?` are equal). If the file's body then starts with the question
 * description, the question is reported as already present and no new files
 * are created for it. No further prompts are shown for that question.
 *
 * If `--tags` was given, the tags are merged into the existing files instead:
 * for each language, the existing file whose body matches that language's
 * question gets the tags added to its frontmatter. Tags already present
 * (compared case-insensitively) are not repeated, existing tags are kept, and
 * the rest of the file is left untouched. A `tags` key is created if the file
 * has none. Inline (`tags: [a, b]`) and comma-separated values are rewritten
 * as a block list when new tags are added. Languages with no matching file
 * are reported and left alone.
 *
 * ## Language files
 *
 * Translations live next to the English file and are discovered by name:
 *
 * ```
 * 2021.md       -> English
 * 2021_ta.md    -> Tamil
 * 2021_hi.md    -> Hindi
 * 2021_te.md    -> Telugu
 * ```
 *
 * All language files must contain the same number of questions and the same
 * number of options per question.
 *
 * ## Output
 *
 * For question N, written into the chosen folder:
 *
 * ```
 * qNNN.md       (English)
 * qNNN_ta.md    (Tamil), ...
 * ```
 *
 * If a file with the same name exists but holds a different question, you are
 * asked whether to overwrite it.
 *
 * Question types: 1 = Choose the Best, 2 = Multiple Choice,
 * 3 = Match the Following.
 *
 * ## Exit codes
 *
 * `0` success, `1` invalid usage or runtime error.
 */

 import fs from "fs";
 import path from "path";
 import readline from "readline";
 import { parseArgs } from "util";
 
 const ROOT = path.resolve("questions");
 
 const USAGE = `Usage: node QuestionPlacer.js [--depth <number>] [--tags <tag1,tag2,...>] <filename.md>
 
 Options:
   --depth <number>     Minimum folder depth under questions/ (default: 2)
   --tags  <a,b,c>      Comma-separated tags for frontmatter (no default)
   -h, --help           Show this help`;
 
 function fail(message) {
   console.error(`ERROR: ${message}\n`);
   console.error(USAGE);
   process.exit(1);
 }
 
 /**
  * Parse and validate command line arguments.
  * @returns {{
  *   englishFile: string,
  *   depth: number,
  *   depthExplicit: boolean,
  *   tags: string[]
  * }}
  */
 function parseCli() {
   let parsed;
 
   try {
     parsed = parseArgs({
       args: process.argv.slice(2),
       allowPositionals: true,
       options: {
         depth: { type: "string" },
         tags: { type: "string" },
         help: { type: "boolean", short: "h" },
       },
     });
   } catch (error) {
     fail(error.message);
   }
 
   const { values, positionals } = parsed;
 
   if (values.help) {
     console.log(USAGE);
     process.exit(0);
   }
 
   if (positionals.length !== 1) {
     fail("Exactly one <filename.md> is required.");
   }
 
   const depthExplicit = values.depth !== undefined;
   const depthArg = values.depth ?? "2";
 
   if (!/^\d+$/.test(depthArg)) {
     fail("--depth must be a non-negative integer.");
   }
 
   let tags = [];
 
   if (values.tags !== undefined) {
     tags = [
       ...new Set(
         values.tags
           .split(",")
           .map((tag) => tag.trim())
           .filter(Boolean)
       ),
     ];
 
     if (tags.length === 0) {
       fail("--tags must contain at least one non-empty tag.");
     }
   }
 
   const englishFile = positionals[0];
 
   if (!fs.existsSync(englishFile)) {
     fail(`File not found: ${englishFile}`);
   }
 
   return { englishFile, depth: Number(depthArg), depthExplicit, tags };
 }
 
 const cli = parseCli();
 
 const DEPTH = cli.depth;
 const DEPTH_EXPLICIT = cli.depthExplicit;
 const TAGS = cli.tags;
 const absoluteEnglishFile = path.resolve(cli.englishFile);
 const sourceName = path.basename(absoluteEnglishFile, ".md");
 
 const rl = readline.createInterface({
   input: process.stdin,
   output: process.stdout,
 });
 
 function ask(question) {
   return new Promise((resolve) => {
     rl.question(question, (answer) => resolve(answer.trim()));
   });
 }
 
 function yamlList(items) {
   return items.map((item) => `  - ${JSON.stringify(item)}`).join("\n");
 }
 
 /*
  * Discover language files using this naming convention:
  *
  * 2021.md       -> English
  * 2021_ta.md    -> Tamil
  * 2021_hi.md    -> Hindi
  * 2021_te.md    -> Telugu
  */
 function discoverLanguages() {
   const directory = path.dirname(absoluteEnglishFile);
   const files = fs.readdirSync(directory);
 
   const languages = {
     en: absoluteEnglishFile,
   };
 
   const prefix = `${sourceName}_`;
 
   for (const file of files) {
     if (!file.startsWith(prefix) || !file.endsWith(".md")) {
       continue;
     }
 
     const language = file.slice(prefix.length, -3);
 
     if (language) {
       languages[language] = path.join(directory, file);
     }
   }
 
   return Object.fromEntries(
     Object.entries(languages).sort(([a], [b]) => {
       if (a === "en") return -1;
       if (b === "en") return 1;
       return a.localeCompare(b);
     })
   );
 }
 
 /*
  * Parse questions and their bullet options.
  *
  * A new question starts when a non-option line appears
  * after the previous question's options.
  */
 function readQuestions(file) {
   const content = fs.readFileSync(file, "utf8");
   const lines = content.split(/\r?\n/);
 
   const questions = [];
   let questionLines = [];
   let options = [];
   let readingOptions = false;
 
   const optionPattern = /^\s*(?:[-*+]\s+|\d+[.)]\s+|[A-Za-z][.)]\s+)/;
 
   function saveQuestion() {
     const question = questionLines.join("\n").trim();
 
     if (question) {
       questions.push({
         question,
         options: [...options],
       });
     }
 
     questionLines = [];
     options = [];
     readingOptions = false;
   }
 
   for (const line of lines) {
     if (!line.trim()) {
       continue;
     }
 
     if (optionPattern.test(line)) {
       readingOptions = true;
       options.push(line.replace(optionPattern, "").trim());
       continue;
     }
 
     if (readingOptions) {
       saveQuestion();
     }
 
     questionLines.push(line.trim());
   }
 
   saveQuestion();
 
   return questions;
 }
 
 /*
  * Find directories at the requested depth or deeper.
  *
  * questions/                              depth 0
  * questions/science/                      depth 1
  * questions/science/physics/              depth 2
  * questions/science/physics/wave-optics/  depth 3
  */
 function getFolders() {
   if (!fs.existsSync(ROOT)) {
     throw new Error(`Folder not found: ${ROOT}`);
   }
 
   const folders = [];
 
   function walk(directory, currentDepth) {
     if (currentDepth >= DEPTH) {
       folders.push(directory);
     }
 
     const entries = fs.readdirSync(directory, {
       withFileTypes: true,
     });
 
     for (const entry of entries) {
       if (!entry.isDirectory()) {
         continue;
       }
 
       walk(
         path.join(directory, entry.name),
         currentDepth + 1
       );
     }
   }
 
   walk(ROOT, 0);
 
   return folders.sort();
 }
 
 /*
  * Build the labels shown in the folder list.
  *
  * Without an explicit --depth, labels are the full path relative to the
  * current directory. With --depth, the first (depth - 1) levels under
  * questions/ are stripped so the shared prefix is not repeated on every
  * line. Labels that would collide after stripping fall back to the full path.
  */
 function buildFolderLabels(folders) {
   const fullLabels = folders.map((folder) =>
     path.relative(process.cwd(), folder)
   );
 
   if (!DEPTH_EXPLICIT) {
     return fullLabels;
   }
 
   const strip = Math.max(DEPTH - 1, 0);
 
   const shortLabels = folders.map((folder) => {
     const segments = path
       .relative(ROOT, folder)
       .split(path.sep)
       .filter(Boolean);
 
     return segments.slice(strip).join("/") || path.basename(ROOT);
   });
 
   const counts = new Map();
 
   for (const label of shortLabels) {
     counts.set(label, (counts.get(label) ?? 0) + 1);
   }
 
   return shortLabels.map((label, index) =>
     counts.get(label) > 1 ? fullLabels[index] : label
   );
 }
 
 async function chooseFolder(folders, labels) {
   console.log("\nAvailable folders:");
 
   folders.forEach((_, index) => {
     console.log(
       `${String(index + 1).padStart(3, " ")}. ${labels[index]}`
     );
   });
 
   while (true) {
     const answer = await ask("\nChoose folder number: ");
     const index = Number(answer) - 1;
 
     if (
       Number.isInteger(index) &&
       index >= 0 &&
       index < folders.length
     ) {
       return folders[index];
     }
 
     console.log("Invalid selection. Try again.");
   }
 }
 
 /*
  * Return the body of a question file: everything after the YAML
  * frontmatter (if any), with line endings normalised and trimmed.
  */
 function readQuestionBody(file) {
   const content = fs.readFileSync(file, "utf8");
 
   return content
     .replace(/^\uFEFF/, "")
     .replace(/^---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/, "")
     .replace(/\r\n/g, "\n")
     .trim();
 }
 
 /*
  * Normalise a question description for duplicate detection: unify line
  * endings, then trim whitespace and any trailing "?" characters (so
  * "field?" and "field ?" compare the same).
  */
 function normalizeForMatch(text) {
   return text.replace(/\r\n/g, "\n").replace(/[\s?]+$/, "").trim();
 }
 
 /*
  * Look for a file in `folder` whose body starts with the question
  * description, after both are normalised (see normalizeForMatch).
  * Returns the matching file name, or null.
  */
 function findDuplicateQuestion(folder, questionText) {
   const target = normalizeForMatch(questionText);
 
   const entries = fs.readdirSync(folder, { withFileTypes: true });
 
   for (const entry of entries) {
     if (!entry.isFile() || !entry.name.endsWith(".md")) {
       continue;
     }
 
     try {
       const body = normalizeForMatch(
         readQuestionBody(path.join(folder, entry.name))
       );
 
       if (target && body.startsWith(target)) {
         return entry.name;
       }
     } catch {
       // Unreadable file: ignore it for duplicate detection.
     }
   }
 
   return null;
 }
 
 function parseTagValue(raw) {
   const value = raw.trim();
 
   return /^(["']).*\1$/.test(value) ? value.slice(1, -1).trim() : value;
 }
 
 /*
  * Merge `newTags` into the frontmatter `tags` of a Markdown file's content.
  *
  * - Supports block lists, inline lists ([a, b]) and comma-separated scalars.
  * - Tags already present (case-insensitive) are not added again.
  * - If there is no `tags` key (or no frontmatter), one is created.
  * - Everything else in the file is left untouched.
  *
  * Returns { content, added }, where `added` lists the tags actually added.
  */
 function mergeTags(content, newTags) {
   const eol = content.includes("\r\n") ? "\r\n" : "\n";
   const toLine = (tag) => `  - ${JSON.stringify(tag)}`;
 
   const match = content.match(
     /^(\uFEFF?---[ \t]*\r?\n)([\s\S]*?)(\r?\n---[ \t]*(?:\r?\n|$))/
   );
 
   if (!match) {
     const block =
       `---${eol}tags:${eol}${newTags.map(toLine).join(eol)}${eol}---${eol}${eol}`;
 
     return { content: block + content, added: [...newTags] };
   }
 
   const [whole, open, frontmatterBody, close] = match;
   const rest = content.slice(whole.length);
   const lines = frontmatterBody.split(/\r?\n/);
   const tagsIndex = lines.findIndex((line) => /^tags\s*:/.test(line));
 
   let added;
 
   if (tagsIndex === -1) {
     added = [...newTags];
     lines.unshift("tags:", ...added.map(toLine));
   } else {
     const inlineValue = lines[tagsIndex].replace(/^tags\s*:/, "").trim();
     const isBlock = inlineValue === "";
     const existing = [];
     let lastIndex = tagsIndex;
 
     if (isBlock) {
       let j = tagsIndex + 1;
 
       while (j < lines.length && /^\s*-\s*/.test(lines[j])) {
         existing.push(parseTagValue(lines[j].replace(/^\s*-\s*/, "")));
         j++;
       }
 
       lastIndex = j - 1;
     } else {
       const inner =
         inlineValue.startsWith("[") && inlineValue.endsWith("]")
           ? inlineValue.slice(1, -1)
           : inlineValue;
 
       existing.push(...inner.split(",").map(parseTagValue).filter(Boolean));
     }
 
     const seen = new Set(existing.map((tag) => tag.toLowerCase()));
 
     added = newTags.filter((tag) => {
       const key = tag.toLowerCase();
 
       if (seen.has(key)) {
         return false;
       }
 
       seen.add(key);
       return true;
     });
 
     if (added.length === 0) {
       return { content, added: [] };
     }
 
     if (isBlock) {
       lines.splice(lastIndex + 1, 0, ...added.map(toLine));
     } else {
       lines.splice(
         tagsIndex,
         1,
         "tags:",
         ...existing.map(toLine),
         ...added.map(toLine)
       );
     }
   }
 
   return {
     content: open + lines.join(eol) + close + rest,
     added,
   };
 }
 
 async function chooseQuestionType() {
   console.log("\nQuestion type:");
   console.log("1. Choose the Best");
   console.log("2. Multiple Choice");
   console.log("3. Match the Following");
 
   while (true) {
     const answer = await ask("Choose type (1/2/3): ");
 
     if (["1", "2", "3"].includes(answer)) {
       return Number(answer);
     }
 
     console.log("Invalid selection. Try again.");
   }
 }
 
 async function chooseAnswerIndexes(options, allowMultiple) {
   console.log("\nOptions:");
 
   options.forEach((option, index) => {
     console.log(`  ${index + 1}. ${option}`);
   });
 
   while (true) {
     const prompt = allowMultiple
       ? "\nEnter correct option numbers separated by commas: "
       : "\nEnter correct option number: ";
 
     const answer = await ask(prompt);
 
     const indexes = answer
       .split(",")
       .map((value) => Number(value.trim()) - 1);
 
     const valid =
       indexes.length > 0 &&
       indexes.every(
         (index) =>
           Number.isInteger(index) &&
           index >= 0 &&
           index < options.length
       ) &&
       new Set(indexes).size === indexes.length;
 
     if (valid && (allowMultiple || indexes.length === 1)) {
       return indexes;
     }
 
     console.log("Invalid selection. Try again.");
   }
 }
 
 async function enterMatches(questionOptions, language) {
   console.log(`\nEnter matching targets for ${language}:`);
 
   const matches = [];
 
   for (let i = 0; i < questionOptions.length; i++) {
     console.log(`  ${i + 1}. ${questionOptions[i]}`);
 
     const match = await ask("     Matches with: ");
 
     if (!match) {
       throw new Error("A matching target cannot be empty.");
     }
 
     matches.push(match);
   }
 
   return matches;
 }
 
 function buildFrontmatter(question, type, answerIndexes, matches) {
   let frontmatter = "---\n";
 
   if (TAGS.length > 0) {
     frontmatter += `tags:\n${yamlList(TAGS)}\n`;
   }
 
   if (type === 1) {
     const choices = question.options.filter(
       (_, index) => !answerIndexes.includes(index)
     );
 
     const answers = answerIndexes.map(
       (index) => question.options[index]
     );
 
     frontmatter += `choices:\n${yamlList(choices)}\n`;
     frontmatter += `answers:\n${yamlList(answers)}\n`;
   }
 
   if (type === 2) {
     const answers = answerIndexes.map(
       (index) => question.options[index]
     );
 
     frontmatter += `choices:\n${yamlList(question.options)}\n`;
     frontmatter += `answers:\n${yamlList(answers)}\n`;
   }
 
   if (type === 3) {
     frontmatter += `choices:\n${yamlList(question.options)}\n`;
     frontmatter += `matches:\n${yamlList(matches)}\n`;
   }
 
   frontmatter += "---\n\n";
 
   return frontmatter;
 }
 
 function outputFileName(questionNumber, language) {
   const number = String(questionNumber).padStart(3, "0");
 
   return language === "en"
     ? `q${number}.md`
     : `q${number}_${language}.md`;
 }
 
 async function main() {
   const languages = discoverLanguages();
 
   console.log("\nSource files:");
 
   for (const [language, file] of Object.entries(languages)) {
     console.log(`  ${language}: ${path.basename(file)}`);
   }
 
   const allQuestions = {};
 
   for (const [language, file] of Object.entries(languages)) {
     allQuestions[language] = readQuestions(file);
   }
 
   const englishQuestions = allQuestions.en;
 
   if (!englishQuestions || englishQuestions.length === 0) {
     throw new Error("No questions found in the English source file.");
   }
 
   for (const [language, questions] of Object.entries(allQuestions)) {
     if (questions.length !== englishQuestions.length) {
       throw new Error(
         `Question count mismatch: ${language} has ${questions.length}, ` +
         `English has ${englishQuestions.length}.`
       );
     }
 
     for (let i = 0; i < questions.length; i++) {
       if (
         questions[i].options.length !==
         englishQuestions[i].options.length
       ) {
         throw new Error(
           `Option count mismatch in question ${i + 1} (${language}).`
         );
       }
     }
   }
 
   const folders = getFolders();
 
   if (folders.length === 0) {
     throw new Error(
       `No folders found at depth ${DEPTH} or deeper under questions/.`
     );
   }
 
   const folderLabels = buildFolderLabels(folders);
 
   console.log(`\nFound ${englishQuestions.length} questions.`);
   console.log(`Folder depth: ${DEPTH}`);
   console.log(`Tags: ${TAGS.length > 0 ? TAGS.join(", ") : "(none)"}`);
   console.log(`Languages: ${Object.keys(languages).join(", ")}`);
 
   for (let i = 0; i < englishQuestions.length; i++) {
     const questionNumber = i + 1;
     const englishQuestion = englishQuestions[i];
 
     console.log("\n========================================");
     console.log(`Question ${questionNumber}`);
     console.log("========================================");
 
     console.log(`\n${englishQuestion.question}`);
 
     englishQuestion.options.forEach((option, index) => {
       console.log(`  ${index + 1}. ${option}`);
     });
 
     const folder = await chooseFolder(folders, folderLabels);
 
     const duplicate = findDuplicateQuestion(
       folder,
       englishQuestion.question
     );
 
     if (duplicate) {
       console.log(
         `\nSKIPPED: Question ${questionNumber} already exists in ` +
         `${path.relative(process.cwd(), folder)} (${duplicate}).`
       );
 
       if (TAGS.length > 0) {
         for (const [language, questions] of Object.entries(allQuestions)) {
           const existingName =
             language === "en"
               ? duplicate
               : findDuplicateQuestion(folder, questions[i].question);
 
           if (!existingName) {
             console.log(
               `  [${language}] No existing file found; tags not applied.`
             );
             continue;
           }
 
           const existingPath = path.join(folder, existingName);
           const original = fs.readFileSync(existingPath, "utf8");
           const { content, added } = mergeTags(original, TAGS);
 
           if (added.length === 0) {
             console.log(`  [${language}] ${existingName}: tags already present.`);
             continue;
           }
 
           fs.writeFileSync(existingPath, content, "utf8");
           console.log(
             `  [${language}] ${existingName}: added tags ${added.join(", ")}.`
           );
         }
       }
 
       continue;
     }
 
     const type = await chooseQuestionType();
 
     let answerIndexes = [];
     let matchesByLanguage = {};
 
     if (type === 1 || type === 2) {
       answerIndexes = await chooseAnswerIndexes(
         englishQuestion.options,
         type === 2
       );
     }
 
     if (type === 3) {
       for (const language of Object.keys(languages)) {
         const question = allQuestions[language][i];
 
         console.log(`\n${language.toUpperCase()} question:`);
         console.log(question.question);
 
         matchesByLanguage[language] = await enterMatches(
           question.options,
           language
         );
       }
     }
 
     fs.mkdirSync(folder, { recursive: true });
 
     for (const [language, questions] of Object.entries(allQuestions)) {
       const question = questions[i];
 
       const frontmatter = buildFrontmatter(
         question,
         type,
         answerIndexes,
         matchesByLanguage[language] ?? []
       );
 
       const output = frontmatter + question.question + "\n";
 
       const fileName = outputFileName(questionNumber, language);
       const outputPath = path.join(folder, fileName);
 
       if (fs.existsSync(outputPath)) {
         const overwrite = await ask(
           `\n${outputPath} already exists. Overwrite? (y/N): `
         );
 
         if (overwrite.toLowerCase() !== "y") {
           console.log(`Skipped: ${outputPath}`);
           continue;
         }
       }
 
       fs.writeFileSync(outputPath, output, "utf8");
 
       console.log(`Created: ${outputPath}`);
     }
   }
 
   console.log("\nAll questions processed.");
 }
 
 main()
   .catch((error) => {
     console.error(`\nERROR: ${error.message}`);
     process.exitCode = 1;
   })
   .finally(() => {
     rl.close();
   });