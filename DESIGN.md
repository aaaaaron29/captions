---
name: Captions
description: Turn a voiceover into captions for Filmora.
colors:
  oxblood: "#4a1420"
  oxblood-deep: "#3b0f19"
  oxblood-lift: "#62202f"
  gilt: "#b8912f"
  gilt-bright: "#d9b866"
  gilt-ink: "#765811"
  on-gilt: "#1f0a0f"
  rubric: "#c0272d"
  rubric-wash: "rgba(192, 39, 45, 0.07)"
  ink: "#18161a"
  paper: "#fbfaf7"
  page: "#ffffff"
  rule: "rgba(24, 22, 26, 0.14)"
  rule-strong: "rgba(24, 22, 26, 0.32)"
  on-leather: "#f6ebdc"
  on-leather-soft: "#dcc7ad"
  signal-on: "#86d494"
typography:
  display:
    fontFamily: "Source Serif 4, Iowan Old Style, Georgia, serif"
    fontSize: "44px"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.01em"
  figure:
    fontFamily: "Source Serif 4, Iowan Old Style, Georgia, serif"
    fontSize: "64px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.02em"
    fontFeature: "\"tnum\", \"lnum\""
  headline:
    fontFamily: "Source Serif 4, Iowan Old Style, Georgia, serif"
    fontSize: "30px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Source Serif 4, Iowan Old Style, Georgia, serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1.2
  scripture:
    fontFamily: "Source Serif 4, Iowan Old Style, Georgia, serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "\"tnum\""
  label:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.14em"
  margin-ref:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.6
    fontFeature: "\"tnum\""
  verse-number:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 0
rounded:
  hairline: "2px"
  sm: "3px"
  leaf: "4px"
  nav: "6px"
  control: "7px"
  full: "50%"
spacing:
  xs: "4px"
  sm: "8px"
  md: "14px"
  lg: "24px"
  xl: "28px"
  2xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.oxblood}"
    textColor: "{colors.page}"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "42px"
  button-primary-hover:
    backgroundColor: "{colors.oxblood-lift}"
  button-gilt:
    backgroundColor: "{colors.gilt}"
    textColor: "{colors.on-gilt}"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "42px"
  button-gilt-hover:
    backgroundColor: "{colors.gilt-bright}"
  button-quiet:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "42px"
  nav-item:
    textColor: "{colors.on-leather}"
    rounded: "{rounded.nav}"
    padding: "10px 12px"
  nav-item-active:
    backgroundColor: "{colors.oxblood-lift}"
    textColor: "{colors.page}"
  input-passcode:
    backgroundColor: "{colors.oxblood-deep}"
    textColor: "{colors.page}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "46px"
  drop-zone:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ink}"
    rounded: "{rounded.hairline}"
    padding: "22px 24px"
  drop-zone-over:
    backgroundColor: "{colors.rubric-wash}"
    textColor: "{colors.rubric}"
  page-leaf:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ink}"
    rounded: "{rounded.leaf}"
    padding: "32px 44px 28px 36px"
  thumb-tab:
    textColor: "{colors.ink}"
    padding: "14px 44px 14px 28px"
  thumb-tab-active:
    backgroundColor: "{colors.page}"
---

# Design System: Captions

## Overview

**Creative North Star: "The Red-Letter Reference Bible"**

Captions is bound like a reference Bible. An oxblood calfskin rail with a tooled gilt seam holds the name, the two views and the transcriber's status; the work area is cool India paper, and the transcript itself is typeset as a scripture column: caption numbers become red superscript verse numbers, timestamps sit in a right-aligned margin, and the selected job's progress is a ribbon bookmark descending the gilt fore-edge of the page. The recent jobs list is a set of thumb-index tabs cut into that fore-edge.

The paper side is quiet and dense in the way a printed page is dense: two inks, hairline rules, no tinted cards. All the colour lives in the binding (oxblood, gilt) and in the rubric red that marks verse numbers, live progress and failures. Every job state has a material mark rather than a pill: an open ink-outline ribbon for queued, a red ribbon for transcribing, gilt for done, a red rubric note for failed.

I refuse the default converter page: a white screen with a dashed upload box and a table of coloured status pills. The paper is never cream.

**Key Characteristics:**
- Oxblood leather chrome on the left, white leaf on cool paper in the centre, thumb-index tabs on a gilt fore-edge on the right.
- Two inks on paper (near-black and rubric red); gilt reserved for "done" and for the binding.
- Source Serif 4 for headings and transcript text, Source Sans 3 for interface, tabular figures for every time.
- Depth comes from tooling (fillets, fore-edges, hairline rules), with one soft lift for the page leaf.
- A ribbon bookmark is the progress indicator, both on the page and in each tab.

## Colors

A leather-and-gilt binding around a white leaf, with rubric red as the only accent ink.

### Primary
- **Oxblood Calfskin** (oxblood): the rail, the passcode cover, the primary button, and the tab notches. It is chrome, never a reading surface. **Oxblood Deep** (oxblood-deep) is the passcode field set into the cover; **Oxblood Lift** (oxblood-lift) is the hover and active state for buttons and nav items on leather.

### Secondary
- **Gilt** (gilt): the tooled seam on the rail, the fore-edge of every page leaf, the thumb-index edge of the recent panel, the Download .srt button, and the "done" ribbon. **Gilt Bright** (gilt-bright) is its hover and the title colour and focus ring on the leather cover. **Gilt Ink** (gilt-ink) is the only gilt dark enough to read as text on paper and appears only on "Ready" status lines. **On Gilt** (on-gilt) is the near-black oxblood used for labels set on a gilt button.

### Tertiary
- **Rubric Red** (rubric): verse numbers, the transcribing ribbon and progress meter, the active tab notch, failure notes, destructive link actions, and the focus ring on paper. **Rubric Wash** (rubric-wash) is the faint red tint for drag-over on the drop zone and for hovering a verse.

### Neutral
- **Ink** (ink): all body and heading text on paper, and the heavy rule under a document head.
- **India Paper** (paper): the app background and the recent panel. Cool, never cream.
- **Leaf White** (page): the page leaf, the drop zone and quiet buttons; the selected thumb tab turns leaf white so it reads as opening onto the page.
- **Rule** (rule) and **Rule Strong** (rule-strong): hairline dividers, column rules, tab separators (rule); the drop zone and quiet button borders (rule-strong).
- **Leather Text** (on-leather) and **Leather Text Soft** (on-leather-soft): primary and secondary text on oxblood.
- **Signal Green** (signal-on): only the transcriber-online dot on the rail, with a 3px halo at 18% opacity. Offline is an empty ring in on-leather-soft; unknown is a muted taupe dot.

### Named Rules
**The Two Inks Rule.** Text on paper is set in Ink or Rubric Red. The single exception is Gilt Ink, and it only ever says "done".

**The Leather Is Chrome Rule.** Oxblood frames and acts (rail, cover, primary button, notches); it is never used as a panel or card fill on the paper side.

**The Gilt Means Done Rule.** On paper, gilt marks completion (the done ribbon, the Ready status, Download .srt). Work in progress is rubric red; waiting is an open ink outline.

## Typography

**Display Font:** Source Serif 4 (with Iowan Old Style, Georgia, serif), optical sizing on.
**Body Font:** Source Sans 3 (with system-ui, sans-serif).

**Character:** A bookish serif with optical sizes carries everything that should read like a page (titles, the transcript, waiting notes); a plain humanist sans does the interface work at small sizes. Tabular figures are the body default, so times and counts line up without per-element effort.

### Hierarchy
- **Display** (600, 44px, 1.05, -0.01em): the passcode cover title, in Gilt Bright on oxblood.
- **Figure** (600, 64px, 1, -0.02em, tabular lining figures; 48px under 760px): the big queue position or percent on a pending page, with a small raised ordinal and an 18px sans unit.
- **Headline** (600, 30px, 1.15, -0.01em; 24px under 760px): the one page heading in the main column.
- **Title** (600, 22px, 1.2): the document title on each page leaf. The drop zone's call to action uses the same serif at 20px/1.25.
- **Scripture** (400, 16px, 1.6, pretty wrapping, hanging punctuation): transcript text. Single-column instructional leaves set it at 17px/1.7 with a 68ch measure.
- **Body** (400, 15px, 1.5): interface text, ledes at 16px, metadata at 14px, tab status at 13.5px.
- **Label** (700, 12px, 0.14em, uppercase): the "Recent" panel heading only.
- **Margin Ref** (600, 12px, tabular, right-aligned): timestamps in the transcript margin.
- **Verse Number** (700, 11px, superscript at 0.55em, Rubric Red): the caption number before each caption.

### Named Rules
**The Tabular Time Rule.** Every time, duration, percent and count is set in tabular figures and right-aligned where it sits in a column.

**The Serif Reads, Sans Operates Rule.** If the text is something to read (a title, a caption, a note while waiting), it is serif. If it is something to press or scan (buttons, nav, status, metadata), it is sans.

## Layout

Desktop is a fixed three-column shell at full viewport height: a 248px leather rail, a fluid main column (40px top padding, clamp(24px, 4vw, 56px) sides, 72px bottom), and a 340px recent panel. Each column scrolls independently. The main column's heading block is held to 72ch.

The transcript leaf sets captions in two balanced newspaper columns (minimum 210px each, 28px gap, a hairline column rule). Each caption is a two-column grid: a 40px timestamp margin, then the text. Long transcripts break into successive column groups ("leaves") separated by a hairline. The document head is sticky inside the main column and closes with a 1px Ink rule.

Responsive behaviour:
- At 1320px the rail narrows to 220px and the recent panel to 300px.
- At 1024px the recent panel is removed and the same list appears inline under the drop zone, without notches; the selected tab is boxed with a Rule Strong hairline instead.
- At 760px the shell becomes a single column. The rail turns into a sticky top bar with the seam moved to its bottom edge, the tagline and status note hide, nav runs as a row, the drop zone's button goes full width, and the transcript keeps its timestamp margin.

Spacing is set in a loose 4px rhythm without a strict scale; the recurring steps are 8, 14, 24, 28 and 40px.

## Elevation & Depth

Depth is tooled rather than floated. Most lines in the binding are drawn with inset box-shadows: the rail's double gilt fillet (a 1px gilt line, 4px of oxblood, then a 1px gilt line at 55%), the 7px gilt fore-edge on the recent panel, the gilt fore-edge bar on each page leaf with darker 1px bevels (#9a7621). Paper surfaces are flat and separated by hairline rules. Only the page leaf lifts, and only softly.

### Shadow Vocabulary
- **Leaf lift** (`box-shadow: 0 1px 2px rgba(24,22,26,0.04), 0 8px 24px -12px rgba(24,22,26,0.12)`): the page leaf only.
- **Paper contact** (`box-shadow: 0 1px 2px rgba(24,22,26,0.04)`): the drop zone at rest.
- **Button contact** (`box-shadow: 0 1px 2px rgba(59,15,25,0.25)`): oxblood and gilt buttons.
- **Gilt fillet** (`box-shadow: inset -1px 0 var(--gilt), inset -5px 0 var(--oxblood), inset -6px 0 rgba(217,184,102,0.55)`): the rail's seam; rotated to the bottom edge on phones.
- **Fore-edge** (`box-shadow: inset -7px 0 var(--gilt)`): the recent panel and hovered thumb tabs.

### Named Rules
**The Tooled Not Floated Rule.** Lines in the binding are tooled with inset shadows and solid fillets. Only the page leaf casts a shadow, and it stays diffuse.

## Shapes

Mostly square and bookish. Paper surfaces barely round: the drop zone at 2px, the page leaf at 4px on its spine side only (its fore-edge is square, where the gilt bar sits). Controls round a little more (7px for buttons and the passcode field, 6px for nav items) so they read as handles rather than paper. Thumb-tab notches are 20 by 28px blocks rounded only on the side facing into the page. The passcode cover panel is framed by a 1px gilt border plus a second 1px gilt outline 6px outside it, like a tooled panel on a cover. Ribbons are rectangles with a forked tail cut by a 7px notch.

## Components

### Buttons
Compact, bold and solid; the binding's materials, not generic fills.
- **Shape:** gently rounded (7px), 42px tall, 18px side padding, 700 weight at 14.5px, optional 18px line icon with an 8px gap.
- **Primary:** Oxblood with white text and a contact shadow; hovers to Oxblood Lift.
- **Gilt:** the one completion action per leaf (Download .srt), Gilt with On Gilt text; hovers to Gilt Bright.
- **Quiet:** Leaf White with a Rule Strong border and Ink text; the border turns Oxblood on hover.
- **Link action:** underlined 600 sans at 14px in Ink, or Rubric Red when destructive.
- **Disabled:** 50% opacity, default cursor.
- **Focus:** 2px Rubric Red outline, 2px offset on paper; Gilt Bright on leather.

### Inputs / Fields
- **Style:** the passcode field is set into the leather: Oxblood Deep fill, a 1px warm brown border, 7px radius, 46px tall, white 17px text tracked at 0.08em, a Gilt Bright caret.
- **Focus:** 2px Gilt Bright outline and the border drops away.
- **Error:** a plain line under the row in a pale rose on oxblood.

### Navigation
- **Style:** the leather rail. Name in 23px serif, white; nav items are 600 sans in Leather Text, 10px by 12px, 6px radius.
- **States:** hover adds a 6% white wash; the current view fills Oxblood Lift with white text and a faint gilt underline.
- **Status:** the transcriber state is pinned to the bottom of the rail under a gilt hairline: a 9px state dot, a bold line, and a softer explanatory note.
- **Mobile:** sticky top bar with the seam on its lower edge; nav becomes a row.

### Drop Zone
- **Style:** a solid 1px Rule Strong border on Leaf White (2px radius), laid out as icon, serif call to action with sans format hint, and the primary button.
- **Drag over:** fill becomes Rubric Wash, border and icon and heading turn Rubric Red, with a 1px inset red ring.

### Page Leaf (signature)
The white leaf that holds a transcript, an instructional page, or a pending state. Leaf White, 1px Rule border, 4px radius on the spine side, leaf-lift shadow, a 7px gilt fore-edge bar on its right edge. The selected job's ribbon hangs from the top of the leaf 22px in from the fore-edge: its height tracks progress with a 1.4s ease-out, it turns gilt at a fixed 64px when done, an outline ribbon stands in while queued, and it disappears on failure in favour of a rubric note. Pending states show one large serif figure (queue position or percent) with a single sentence under it.

### Scripture Column (signature)
Transcript captions as numbered verses in two columns with a hairline column rule. Each verse has a right-aligned tabular timestamp in a 40px margin and a red superscript verse number. Hovering a verse washes it with Rubric Wash.

### Thumb-Index Tabs (signature)
The recent jobs list. Each tab is a two-column grid: bold name and right-aligned tabular duration, then a status line led by a small ribbon mark and a right-aligned date. Tabs are divided by hairlines. An Oxblood notch protrudes from the gilt edge; hover widens it from 20 to 24px, and the selected tab turns Leaf White, covers the gilt edge, and its notch becomes Rubric Red at 26px. A 3px meter (rubric fill on a 22% gilt track) appears under jobs that are uploading or transcribing.

### Motion
One easing, `cubic-bezier(0.16, 1, 0.3, 1)`, for anything that travels (ribbon 1.4s, meter 0.8s, notch 0.2s, drop zone 0.25s). Colour hovers run 0.15 to 0.2s. Reduced motion collapses all transitions.

## Do's and Don'ts

### Do:
- **Do** keep text on paper in Ink or Rubric Red, and use Gilt Ink only for "done" status text.
- **Do** mark every job state with its material: open ink ribbon for queued, red ribbon for transcribing, gilt ribbon for done, a red rubric note for failed.
- **Do** set every time and count in tabular figures, right-aligned in its column.
- **Do** set transcript text as the scripture column: serif at 16px/1.6, 40px timestamp margin, red superscript verse numbers.
- **Do** draw binding lines with inset fillets and gilt fore-edges (7px), and keep the leaf-lift shadow for the page leaf alone.
- **Do** use a 2px Rubric Red focus ring on paper and Gilt Bright on leather.
- **Do** use the gilt button for exactly one completion action per leaf.

### Don't:
- **Don't** use a dashed upload box or coloured status pills; the drop zone is a solid hairline frame and status is a ribbon plus a word.
- **Don't** warm the paper toward cream; India Paper stays cool (#fbfaf7) and the leaf stays white.
- **Don't** fill paper-side panels or cards with oxblood or gilt.
- **Don't** add hard offset drop shadows; depth is tooled lines and one diffuse lift.
- **Don't** introduce a third text colour on paper for status, links or emphasis.
