# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
- 2026-11-30 · 主按钮在图片仍在解码时不得直接丢弃点击（早退 if(decoding)return）：要么真正禁用并显示"正在读取图片"，要么把这次点击排队，等解码结束后自动跑出结果。 — why: D01 真实使用脚本选 6.2 MB 大图后 0.1 秒内点"生成图纸"，点击被静默吞掉，278.6 秒后什么都没返回；同一张图解码完再点是 1 秒内出 48×36 图纸，所以问题在按钮这一层，不在解码或图纸本身。 (from run_dc94dfec-c32)

## Product decisions
- 2026-12-05 · Maker chose build: Fix the source of the three invalid canonical inputs at the route-config/metadata boundary: use proper route paths as with the passing pages and resolve against — why: Preview HTML confirms the three broken paths: the shared preview origin is followed by /https://site.example/...; the working home, pricing and privacy canonicals use that same origin with ordinary paths. This is emitted page metadata, not (from run_8e0eeac5-f7a-infra-qa)
- 2026-11-30 · Maker chose build: On / (bead-pattern tool), pressing 生成图纸 while the chosen image is still decoding must never silently do nothing. While a decode is in flight, the main button mu — why: This is an implementation defect, not a plan, copy or design problem: the tool-specs already say the visitor decodes and builds a grid for a chosen image, the design places the start control next to the chosen image, and the tester proved t (from run_dc94dfec-c32)
- 2026-11-30 · 免费制图每次处理一件作品，含双轴校准和基础分板；增强套件按确认版本一次付 US$3.99、最多 12 块逻辑板，纸页不算新板。 — why: 已批准启售；登录或收款未接通只影响购买可用性，不更改价格、免费范围或已购版本的取件规则。 (from run_1a651161-c38-infra-qa)

## Open issues
- 2026-12-06 · QA keeps finding: tech-seo:route:contact:canonical:expected /contact, found /https://site.example/contact — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_176cf897-fb7-infra-qa)
- 2026-12-01 · QA keeps finding: route-1:no unlimited claims — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_ff59eb6b-e6a)
- 2026-11-30 · QA keeps finding [page.pricing.job]: qa-agent:/pricing/: [launch payment] [done D02] The enhanced kit has no purchase action, and the public plan endpoint omits the free tier’s limits independent of whether payment or Go — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_8f442335-118)

## Lessons
- 2026-12-07 · 保留 palette-grid.gif 的标准 GIF 注释扩展与原 4×2 RGBA，公开红苹果继续单独回放。 — why: 验收会把小于 1024 字节的回放 GIF 换成不透明 PNG，导致 match-and-recount 缺少 A1；加入注释后原像素和断言保持一致，正式构建通过。 (from run_461f521d-11f)
- 2026-11-30 · 首页保留可一键加载的真实苹果样图及可见完整署名“"Red Apple" by Abhijit Tembhekar”，连同作品来源、CC BY 2.0 和改动说明一路复测到生成结果。 — why: Chromium 和 WebKit 均已加载真实样图并生成 48×44 图纸，但仅把标题与作者分开列出时，署名验收仍失败。 (from run_c434919f-b01-infra-qa)
- 2026-11-30 · 在部署后的首页，从选图或有署名的样图一路核对原图、所选色卡和下载结果，覆盖桌面和手机。 — why: 复测展开选项后能选中 COCO，常规制图检查仍失败，仅看下拉框的值会漏掉访客遇到的问题。 (from run_8f442335-118)
