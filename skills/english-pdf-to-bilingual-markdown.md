---
name: english-pdf-to-bilingual-markdown
description: Use this skill when the user attaches a question paper PDF that contains ONLY English content and wants two Markdown outputs, an English extraction (verbatim) and a Tamil translation, with identical structure and question order. Triggers include "English PDF", "translate questions to Tamil", "bilingual markdown from English paper", or any question-paper PDF where Tamil text is not printed in the source.
---

# English PDF → English Markdown + Tamil Translation

## Task

The attached PDF contains questions in English only. Extract every question and produce two Markdown outputs:

1. **English**: extracted verbatim from the PDF.
2. **Tamil**: a faithful translation of the same questions, in the same order.

## Output format

Each output goes in its own fenced ```markdown code block, English first, then Tamil. Both use this structure:

```markdown
# Questions

## 1 Mark

Question text
- Option
- Option
- Option
- Option

Question text with a diagram
![Diagram](<pdf-name>-image-1.png)
- Option
- Option

Question text without options

## 2 Mark

Question text

## 3 Mark

...
```

* Use the attached PDF's base file name (without the `.pdf` extension, lowercase, spaces and symbols replaced with hyphens) as the prefix for every image placeholder: `<pdf-name>-image-N.png`.
* Keep the headings exactly as `# Questions` and `## <N> Mark`, in English for both languages.
* Group questions by the marks per question, read from each part or section header (e.g. "15 x 1 = 15" means 1 mark, "6 x 2 = 12" means 2 marks, "5 x 5 = 25" means 5 marks).
* Keep the questions in the same order as the PDF.
* Put a blank line between questions.
* Write multiple-choice options as `- ` bullets directly under the question.

## Rules for the English output (verbatim)

1. **Keep the content verbatim from the PDF.**
   * Do not rephrase, correct spelling, fix grammar or change punctuation.
   * Keep original spacing, curly quotes, blanks (`__________`) and symbols exactly as printed.
   * If the source looks like a typo, keep it as is and list it under "Notes".
2. **Remove labels only.**
   * Question numbers (1., 24.).
   * Option letters ((a), (b), A., B., etc.).
   * Sub-part labels ((i), (ii), (a), (b)) in multi-part questions.
   * Exception: in match-the-following questions, keep the (i)–(iv) and (A)–(D) labels inside the question, because the options refer to them.
3. **Remove instructions and separators.**
   * Part and section headers, "Answer any six", "Question No. X is compulsory", page numbers, "Turn over", register-number boxes, headers, footers and watermarks.
   * "OR" separators.
4. **Either/or questions:** split them into separate questions so that every question is kept.
5. **Multi-part questions** ((i), (ii), (iii) under one question): merge them into one question, joined in order as a single paragraph with no labels.
6. **Options that refer to other options** (e.g. "Both (a) and (b)"): keep them verbatim and list them under "Notes".
7. **Images** (diagrams, figures, tables shown as pictures, or options that are pictures):
   * Do not describe or redraw them. Replace each one with a Markdown image placeholder at the exact position where it appears: `![Diagram](<pdf-name>-image-N.png)`.
   * Number the placeholders sequentially across the whole paper (`-image-1.png`, `-image-2.png`, ...) in order of appearance. Use lowercase letters, digits and hyphens only.
   * If an option is an image, write it as `- ![Diagram](<pdf-name>-image-N.png)`.
   * Keep any caption or label text printed with the image as normal text.
   * If a question only asks the student to draw something and no image is printed, do not add a placeholder.
8. Do not skip any question. If a character is unclear, keep your best reading and list it under "Notes". Do not silently guess.

## Rules for the Tamil output (translation)

1. **Translate every question and every option** from the English output into Tamil. The Tamil output must be a translation of the English output above it, not a re-reading of the PDF.
2. **Be faithful.**
   * Preserve the exact meaning. Do not add, remove, summarise, explain or simplify.
   * Preserve the question type and tone (e.g. "Differentiate…" → "…வேறுபடுத்துக", "Explain…" → "…விளக்குக", "Write…" → "…எழுதுக", "Draw…" → "…வரைக").
   * Keep sentence structure close to the English so that the two can be compared line by line.
3. **Use standard Tamil Nadu State Board (Samacheer Kalvi) textbook terminology** for the subject (e.g. Biology, Physics, Chemistry, Maths). Use the same Tamil term for the same English term throughout the paper.
4. **Keep these unchanged (do not translate):**
   * Numbers, units, formulas, chemical symbols and equations, mathematical expressions, genotype and ratio notation (e.g. 9:3:3:1, 2n+1, 5¹ GGCC 3¹).
   * Option codes and labels used by options inside match-the-following ((i)–(iv), (A)–(D)), because the options refer to them.
   * Image placeholders (same `<pdf-name>-image-N.png` names as in the English output).
5. **Scientific names, abbreviations and proper nouns:**
   * Latin or scientific names: write in Tamil script transliteration, as in textbooks (e.g. Mangifera indica → மாங்கிஃபெரா இண்டிகா).
   * Common abbreviations (DNA, RNA, PCR, ELISA, HIV, IUD, etc.): keep in English letters.
   * Names of people, places and organisations: transliterate into Tamil.
6. **Assertion and Reason questions:** translate the labels as `கூற்று (A)` and `காரணம் (R)`. Translate the standard options consistently, for example:
   * "(A) is correct; (R) is wrong" → "(A) சரி; (R) தவறு"
   * "(A) is wrong; (R) is correct" → "(A) தவறு; (R) சரி"
   * "Both (A) and (R) are correct, (R) explains (A)" → "(A) மற்றும் (R) இரண்டுமே சரி (R), A-யை விளக்குகிறது"
   * "Both (A) and (R) are correct, but (R) does not explain (A)" → "(A) மற்றும் (R) இரண்டுமே சரி ஆனால் (R), A-யை விளக்கவில்லை"
   * "Both (A) and (R) are wrong" → "(A) மற்றும் (R) இரண்டுமே தவறு"
7. **Options that refer to other options** (e.g. "Both (a) and (b)") → "(அ) மற்றும் (ஆ) இரண்டும்". Use Tamil option letters in these references: a=அ, b=ஆ, c=இ, d=ஈ.
8. **Image options:** keep them in the same order as in the English output, with the same placeholder names.
9. **Do not** add option letters, question numbers or any explanations to the Tamil output. Use the same structure and headings as the English output.
10. **Alignment:** both outputs must contain the same number of questions, in the same order and under the same mark headings, so they can be matched by index.
11. Use proper Tamil punctuation and the correct Tamil letter "ஃ" (not ".:").

## After the two code blocks, add a short "Notes" section with:

* Question count per mark section, for English and Tamil (the counts must match).
* The list of image placeholders, with the question each belongs to.
* Any option text that references other options.
* Source typos kept as is in the English output.
* Any characters or words in the English that were unclear.
* Any Tamil terms where you were unsure of the standard textbook term, with the term you chose.

## Large PDFs

If the PDF has many questions, process it in batches (for example, one model paper or 40–50 questions at a time) so that accuracy stays high. Tell the user which batch you have finished, and continue the image numbering across batches when they ask you to continue.