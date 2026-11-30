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
- 2026-11-30 · Maker chose build: In the existing visible [data-shipsite-example-credit], render `"Red Apple" by Abhijit Tembhekar · CC BY 2.0 · 预览缩放，图纸像素化`. Link the quoted title to https://com — why: The approved PRD and design already provide a real credited example, usable free board output, and an in-view desktop workbench. The latest standard replay loads the existing JPEG and generates a 48×44 grid. QA t1.16 and t2.24 show the visi (from run_c434919f-b01-infra-qa)
- 2026-11-30 · 免费制图每次处理一件作品，含双轴校准和基础分板；增强套件按确认版本一次付 US$3.99、最多 12 块逻辑板，纸页不算新板。 — why: 已批准启售；登录或收款未接通只影响购买可用性，不更改价格、免费范围或已购版本的取件规则。 (from run_1a651161-c38-infra-qa)

## Open issues
- 2026-11-30 · QA keeps finding: route-1:no unlimited claims — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_8f442335-118)
- 2026-11-30 · QA keeps finding [page.pricing.job]: qa-agent:/pricing/: [launch payment] [done D02] The enhanced kit has no purchase action, and the public plan endpoint omits the free tier’s limits independent of whether payment or Go — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_8f442335-118)

## Lessons
- 2026-11-30 · 首页保留可一键加载的真实苹果样图及可见完整署名“"Red Apple" by Abhijit Tembhekar”，连同作品来源、CC BY 2.0 和改动说明一路复测到生成结果。 — why: Chromium 和 WebKit 均已加载真实样图并生成 48×44 图纸，但仅把标题与作者分开列出时，署名验收仍失败。 (from run_c434919f-b01-infra-qa)
- 2026-11-30 · 在部署后的首页，从选图或有署名的样图一路核对原图、所选色卡和下载结果，覆盖桌面和手机。 — why: 复测展开选项后能选中 COCO，常规制图检查仍失败，仅看下拉框的值会漏掉访客遇到的问题。 (from run_8f442335-118)
