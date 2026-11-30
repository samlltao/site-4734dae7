# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-11-30 · Maker chose build: On /, keep one prominent localized 选择图片 action and put a small 加载示例 control with a real preview beside or just below it above the fold. Bundle the verified loca — why: The approved input flow, copy and pricing already cover these needs. In QA for ver_33c18ad0-f50, t1.9 accepts a local file and sees no original image. Both engines see no sample. In t1.15 COCO persists immediately and after 600 ms once the (from run_8f442335-118)
- 2026-11-30 · Maker chose build: On /, keep one prominent 选择图片 action and put the genuine sample beside it on desktop and just below it on mobile. Bundle the approved real JPEG locally (https:/ — why: Implementation, not planning: approved design already places the original thumbnail, width and palette next to Generate, keeps one advanced disclosure, and puts board seams in the current result. QA replay selected COCO successfully after o (from run_1a651161-c38-infra-qa)
- 2026-11-30 · 免费制图每次处理一件作品，含双轴校准和基础分板；增强套件按确认版本一次付 US$3.99、最多 12 块逻辑板，纸页不算新板。 — why: 已批准启售；登录或收款未接通只影响购买可用性，不更改价格、免费范围或已购版本的取件规则。 (from run_1a651161-c38-infra-qa)

## Open issues
- 2026-11-30 · QA keeps finding: route-1:no unlimited claims — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_8f442335-118)
- 2026-11-30 · QA keeps finding [step.input]: qa-agent:/: [launch tool] [done D01] After accepting a photo the tool shows its filename, but never renders the original image, before or after generating. The visitor cannot verify that th — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_8f442335-118)
- 2026-11-30 · QA keeps finding [tool.bead-pattern.example]: qa-agent:/: [launch tool] [done D14] The tool offers no example image to load and try, and no example credit. Visitors without an image of their own cannot try the workflow.  — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_8f442335-118)
- 2026-11-30 · QA keeps finding [page.pricing.job]: qa-agent:/pricing/: [launch payment] [done D02] The enhanced kit has no purchase action, and the public plan endpoint omits the free tier’s limits independent of whether payment or Go — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_8f442335-118)
- 2026-11-30 · QA keeps finding: real-use-control:bead-pattern:mard-221coco-291-278-289-290: choosing "coco-291" left it at "mard-221-alfonse-doudou" (the page answered 0 s after the change), in Chromium — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_8f442335-118)

## Lessons
- 2026-11-30 · 在部署后的首页，从选图或有署名的样图一路核对原图、所选色卡和下载结果，覆盖桌面和手机。 — why: 复测展开选项后能选中 COCO，常规制图检查仍失败，仅看下拉框的值会漏掉访客遇到的问题。 (from run_8f442335-118)
