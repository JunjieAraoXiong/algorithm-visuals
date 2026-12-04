# Algorithm Visuals: agent guidance

This is the canonical guidance for this public visualization repository. Read this file and the complete target page before editing. Inspect the working tree, preserve existing visuals and learner material, and keep each change within the requested question.

## Purpose and language

- Make algorithm state visible to a beginner: what a variable refers to, what is stored in a structure, and what one line of code changes.
- Use concise Chinese explanations and controls. Keep actual variable names and code expressions from the question (for example, `curr_node` and `.next`); do not silently rename the learner's terms.
- Use one bilingual policy across a guide: pair an English problem name with its Chinese name, but make controls Chinese-first (`← 上一步`, `下一步 →`, `跳到步骤`). Use the static back-link label `← Algo Visual / 返回目录` everywhere.
- When the learner provides a photo or sketch, use its visual vocabulary and arrangement as the primary reference. The rules below are the default shared style for new pages, not a reason to erase a requested distinction.
- Draw original diagrams. Do not publish copied course images or private notes in this public repository.
- Keep a beginner entry point before the system-design case studies. Explain requirements, latency and throughput, the request journey, and a minimal client–service–database system before adding infrastructure. Introduce building blocks with figures showing what they do, when they are useful, and their tradeoffs; add cache/CDN, load balancing, queues, storage, replication, partitioning, and failure handling in response to a concrete need. Do not imply every system needs every component or repeat the full introduction in narrowly scoped advanced lessons.

## Shared visual language

The reference is a quiet textbook drawing on paper, as in `src/chapters/03-linked-lists/01-reverse-linked-list/index.html`:

- Warm off-white background `#fffdf8`, dark ink `#272727`, structural arrows `#333`, secondary arrows and labels `#555`, light borders `#999` or `#b7b7b1`. Use color only when it carries a specific meaning; never rely on color alone.
- No gradients, shadows, glossy buttons, decorative illustrations, or bright dashboard panels. Let spacing, line weight, shape, and short text establish hierarchy.
- Use a compact sans-serif for prose and node values, monospace for variables, expressions, and step counters. Prefer regular weight. Keep the diagram larger than its heading and controls.
- Use thin, simple outlines: circles for linked-list nodes, lightly rounded rectangles for variable labels, unboxed `null`/`None`, dashed rectangles for editable fields or the current operation. Adapt the shapes to the data structure rather than forcing every algorithm into linked-list symbols.
- Draw stored links as solid dark arrows. Draw variable references as thinner gray arrows from the label to the target. Keep a variable label near its current target so the reference stays short; offset labels when two variables share a node or occupy nearby positions. Animate the label and its short reference together when the target changes; if a separate movement cue helps, make it a gray dashed curve and label its meaning.
- Give each page a stable spatial layout while stepping. Move a node only if the algorithm truly moves it; changing a reference should move its arrow, not the node. Highlight the one change made by the current code line and avoid lingering highlights that imply another change.
- Put the current code expression and a plain-language explanation in a restrained dashed callout below the diagram. Keep that step-specific teaching visible. Do not add a generic legend or a paragraph explaining obvious controls; label any non-obvious visual distinction directly where it appears.
- Leave enough space between nodes, labels, and arrows to read them in desktop workspaces and desktop Notion embeds. Use additional rows or a taller stage when a dense chain would otherwise crowd the diagram.

Use page-local CSS custom properties for diagram-specific palette values and dimensions. Keep base styles in `src/assets/visual.css` and use the shared workbench and reader components below for the execution layout, code panel, and controls. Adapt the diagram to the algorithm while retaining this default page layout.

## Default layout for new animations

The learner approved this layout on 2026-10-28 as the default for every future animation. Use the current [Lowest Common Ancestor page](src/chapters/11-trees/10-lowest-common-ancestor/index.html) and its built `/lowest-common-ancestor/` view as the reference. Apply the same layout to helper traces, such as LRU's auxiliary functions. Follow a different direction only when the learner requests one.

- Put the catalog back-link and theme toggle on one navigation row, followed by a left-aligned page title and the problem statement. Keep the title above the workspace, including on older linked-list pages.
- Use a bounded two-column execution workspace: the animation, relevant local variables or call stack, and current-step explanation on the left; the complete implementation on the right. Keep the animation, current source line, and primary controls visible together at supported desktop and desktop Notion-embed sizes. Put longer teaching sections below the workspace, with their heading and introduction beside the supporting explanation, as on LCA. Preserve meaningful borders, alignment, and labels in comparison diagrams; only prose cards become stacked rows.
- Frame the right-hand panel with a thin border and the heading `完整 Python 代码`. Use the existing warm paper background, a neutral code surface, monospace text, and line numbers. Preserve the complete implementation and indentation; wrap long lines within the panel and scroll vertically instead of truncating code or requiring horizontal scrolling.
- Mark the current source line with a pale gray background, dark left stripe, and a thin dashed outline. Keep the source mapping and `aria-current="step"` synchronized with the animation. Use the shared theme tokens for readable light and dark appearances.
- Directly below the code panel, use one full-width row: an equal-width pair of large `← 上一步` and `下一步 →` buttons with `步骤 N / M` centered between them. In the light theme, the previous button has a paper background and dark border; the next button has a dark ink background and light text. Reuse the shared column-relative sizing, visible focus, and disabled states.
- Put an available example selector on the next row, with its label beside a select that fills the remaining width. Keep method choices, step selection, and secondary actions below the primary step row, preserving each lesson's existing functions.
- Keep the active source visible when opening a saved step, stepping, switching code tabs, or resizing the workspace. Scroll only the code container. Ordinary manual code scrolling must not snap back. If several highlighted statements span more than the viewport, reveal the first statement and leave all highlights and the complete source reachable by vertical scrolling.
- Reuse `src/assets/tokens.css`, `workbench.css` / `workbench.js`, and `reader-controls.css` / `reader-controls.js`. `scripts/build-site.mjs` injects the shared workbench into registered lessons and the reader controls into every lesson, including LCA. Keep this build path for new pages and extend shared components instead of creating a separate page-specific code-panel or step-button design.
- Verify new animations at desktop sizes such as 1280×900 or 1440×1000 and desktop Notion embeds such as 760×700 or 900×700. Check initial, intermediate, and final steps, wrapped source visibility, controls below the code, keyboard navigation, and available examples or helper tabs. This is a desktop layout; do not introduce phone layouts or phone tests unless requested.

## Content hierarchy

- The catalog source at `src/index.html` is navigation, not an essay: show the title, category names, and question cards. Do not add a manifesto, usage instructions, attribution copy, originality claims, or generic category prose.
- A guide leads with its title/problem, animation, controls, current-step explanation, and synchronized complete implementation. Keep why-it-works, edge cases, variants, and causal reasoning visible below; do not replace them with generic summaries.
- Say each idea once. Delete prose that merely restates a visible control, code line, diagram label, section title, or explanation already present on the page. Detail is valuable when it explains cause, invariants, tradeoffs, or an otherwise invisible state change; repetition is not.
- Do not add generic visual legends or interaction-instruction sections. Controls must be self-explanatory, keyboard/pointer accessible, and carry concise accessible names. If a visual encoding would otherwise be ambiguous, label it in the diagram or in the relevant live step rather than adding a separate help block.
- Remove throat-clearing such as “in this guide,” “use the controls,” “as shown above/below,” and claims about what the page will teach. Start with the problem or the state that matters.
- Keep bilingual text concise. Translate substantive teaching, not filler; never duplicate a generic sentence in two languages merely to fill space.
- Do not duplicate a miniature code block when the synchronized complete-code panel already contains that source. Keep a helper trace only when it teaches a distinct animation or retains a live current-line callout.
- End every guide with compact `相关题目` links to existing visual routes and the catalog (`../`); never invent routes.

## Interaction and explanation

- Show an initial state, meaningful intermediate states, and a final state. Advance by one meaningful code line or operation at a time. Show a visible step count and previous/next controls; revisiting a step restores its exact state.
- Use the default execution layout above, with stable hooks such as `data-learning-layout`, `data-animation-panel`, `data-code-panel`, and `data-code-scroll`. Give grid children `min-width: 0`; keep wrapped code and any necessary diagram scrolling inside their respective panels, without page-level horizontal overflow.
- Synchronize the right-hand implementation with every scripted step. Give source lines stable IDs and store those IDs on the frame; never locate a line by display text or a numeric array index that shifts when comments change. Highlight the exact executable line or small group of lines represented by the current step, expose each active line with `aria-current="step"`, and keep it visible by scrolling only the code container, never the whole page. Initial, condition, early-return, and final-return frames also need an explicit mapping. Core-backed traces reject missing or duplicate source-line keys when frames are installed. A manual manipulation may clear the scripted highlight or label it as practice, but it must not pretend that the scripted trace advanced.
- Use `data-action="previous"` / `data-action="next"`, `data-count`, and (when a page offers direct frame navigation) `data-step-select` as the shared trace hooks. ArrowLeft/ArrowRight and Home/End must work when focus is inside the animation or its controls, without stealing native keyboard behavior from selects, text-entry fields, or the code scroller.
- Let `src/assets/core.js` own those trace hooks on core-backed pages. It provides the `#step=N` permalink, a copy-link control, and last-step restoration. The shared `reader-controls.js` keeps wrapped source visible after highlighting or reflow; reuse it rather than duplicating hash, storage, button, code-scroll, or keyboard handlers in a page adapter.
- Use brief, purposeful JavaScript motion to show what changed between steps: keep nodes stationary and interpolate a variable's label and short reference to the new target. The step text may show the new logical state while the reference visibly moves there. Update stored links only when the code changes `.next`; briefly emphasize the edited field or its new solid link. Never draw a cue from the old target node to the new target node that could imply a link between them. For a distant row change or a switch from `None` to another head, briefly retract/fade the reference and reposition the label instead of stretching an arrow across the diagram. Keep transitions short, settle or cancel them on rapid input, resize, drag, or reset, and honor `prefers-reduced-motion` with an instant state change.
- Include a compact, visible explanation of the problem, the core idea, why it works, and the main solving steps below the diagram while keeping the controls beneath the code. The current-step callout should connect the code line to the exact variable or stored link changing in the diagram. Explain important edge cases where they clarify the method.
- Distinguish references held by variables from links stored on nodes in both the drawing and explanation. State explicitly when only a variable changes and when a stored link changes.
- Where direct manipulation helps, allow dragging a source to a target. Also provide click-source-then-target operation for touch, keyboard, and embedded contexts. Show selected and available targets clearly, and report the resulting manual change without pretending it advanced the scripted trace. Do not add a separate paragraph explaining standard drag/click mechanics.
- Use semantic buttons, visible focus, accessible names that describe the current target, and a polite live region for the step and explanation. Never make hover or drag the sole way to understand or operate the visual.
- Fit desktop windows and desktop Notion embed containers without horizontal clipping. Keep controls and the whole diagram readable at a practical embed height.

## Files and publishing

- System design walkthroughs live in `src/system-design/<NN-topic>/`, with stable
  `/design-<topic>/` routes registered in the `systemDesign` array. Add their cards
  to the System Design catalog tab and links to the README's System Design section.
- For these walkthroughs, reuse `src/assets/system-design.css` and the shared
  trace controller. The right panel shows the current decision, evidence, and
  tradeoff. Map frames to unique `data-design-key` roadmap buttons. Keep component
  positions stable, exact state on rewind, and scenario parameters in step URLs.
  Each page includes an original editable Excalidraw download and distinguishes
  simulated behavior from production guarantees. Use desktop and desktop embed
  checks for these pages, including 760×700 and 900×700.

- Put each question at `src/chapters/<NN-pattern>/<NN-problem-slug>/index.html`. Register its chapter, order, stable public slug, and bilingual title in `src/questions.json`; add its card to `src/index.html` and its published link to `README.md`. The source stays plain HTML, CSS, and JavaScript. Pages still load `../assets/visual.css`, `../assets/guide.css`, and `../assets/core.js` because `npm run build` copies them to the stable public `/<problem-slug>/` route. Do not add a bundler, framework runtime, or network dependency.
- Give every question page a visible, keyboard-focusable `<a href="../">` link back to the root visual catalog. Keep it near the page title so a learner never has to use browser history to return; do not substitute `history.back()` or a site-root `/` URL.
- Give each question 1–3 topic tags from `src/questions.json` `tags`, plus every company tag that applies (tags with `"kind": "company"`, such as `google`, which do not count toward the limit). Tag data-structure design questions ("Design X", "Implement X", LRU cache, snapshot array, and the like) with `design`. The catalog builds its LeetCode-style topic and company filters from these tags, and puts each new card in the matching topic group of its chapter.
- Treat everything committed here as public. `npm run build` validates the ordered registry, catalog, README inventory, and local links before creating the ignored `_site/` artifact. GitHub Actions publishes that artifact from `main` while preserving the short public `/<problem-slug>/` URLs. If a task includes publishing, check the live URL after pushing. If it includes a Notion embed, add the published URL to the matching page without replacing the learner's notes, then confirm the embed loads and its controls work.
- Before completion, check JavaScript syntax, the initial/intermediate/final diagram states, keyboard and pointer paths, desktop layouts, and any requested desktop embed. Report which checks actually ran and any limitation. Do not add tests that merely repeat implementation details.
