# ThesisFormat

**100% client-side Microsoft Word (`.docx`) thesis formatting studio.** Format university theses, dissertations, and academic papers directly in your browser with zero uploads and complete privacy.

**Live App:** [https://raeedjhr.github.io/thesis-formatter/](https://raeedjhr.github.io/thesis-formatter/)

---

## Features

- **100% Private (Zero Backend):** Every `.docx` file is unzipped, parsed, formatted, previewed, and re-packed locally inside your browser using `JSZip` and native `DOMParser` / `XMLSerializer`. Your thesis never leaves your device.
- **In-Place OOXML Preservation:** Edits real WordprocessingML files (`word/document.xml`, `word/styles.xml`, `word/header_thesisformat.xml`, `word/footer_thesisformat.xml`, `[Content_Types].xml`, `word/_rels/document.xml.rels`, `word/settings.xml`) while preserving embedded images, tables, math equations (`m:oMath`), hyperlinks, bold/italic/underline/superscript/subscript runs, and list numbering.
- **Try Sample Thesis (`.docx`):** One-click in-browser generator creates a realistic messy multi-chapter thesis containing mixed fonts, a table, an equation, an embedded diagram image, superscript/subscript, and a hyperlink so you can test immediately.
- **Built-in University & Academic Presets:**
  - *Malaysian University / UiTM Thesis* (A4, 3.8 cm left binding margin, 2.5 cm top/bottom/right, Times New Roman 12 pt, 1.5 spacing, justified, centered uppercase H1 with page breaks).
  - *APA 7th Edition* (US Letter, 2.54 cm / 1 in all sides, Times New Roman 12 pt, 2.0 double spacing, left-aligned, 1.27 cm first-line indent, top-right page numbers).
  - *General Academic Thesis* (A4, 3.0 cm left margin, 2.5 cm top/bottom/right, Times New Roman 12 pt, 1.5 spacing, justified).
  - *Custom Presets* — Save/load in `localStorage` and export/import as JSON.
- **Smart Requirement Parser (No API Key):** Paste university guideline text (e.g., `"Left margin 3 cm, right 2.5 cm, top 2.5 cm, bottom 2.5 cm, Times New Roman 12pt, 1.5 line spacing, justified, A4"`) and auto-fill all controls instantly.
- **Granular Format Controls (`cm` / `in` toggle):** Page size, orientation, margins, header/footer distance, font family, font size, force black text, direct formatting cleanup, line spacing, paragraph spacing, alignment, first-line indent, widow/orphan control, Heading 1/2/3 hierarchy, page numbering (`None`, `Top-Right`, `Bottom-Center`, `Bottom-Right`), Different First Page (`w:titlePg`), optional running header, and table/caption typography.
- **Live Before / After Preview & Compliance Audit:** Powered by `docx-preview` with zoom controls (`25%`–`150%`) and a formatting checklist. On a phone use Preview & download to jump past the controls. Check the final pagination in Word.

---

## Tech Stack

- Vite + React + TypeScript + Tailwind CSS v4
- `jszip` — in-browser `.docx` ZIP editing
- `docx-preview` — live document rendering
- `lucide-react` — UI icons
- `vitest` + `jsdom` — unit tests for OOXML math & requirement parser

---

## Local Development

```bash
npm ci
npm run dev
```

### Testing & Production Build

```bash
npm run test
npm run build
npm run preview
```

---

## Deployment

Pushing to `main` automatically runs tests, builds `./dist`, and deploys live via `.github/workflows/deploy.yml` to GitHub Pages.
