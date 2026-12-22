# BrainScroll launch operations

## Product thesis
A more intentional short-form experience, not a clone of competing apps. Measure enjoyment, first challenge completion, voluntary return and qualitative feedback; avoid claiming medical benefit or guaranteed cognitive improvement.

## Working roles
The local `launch:prepare` command runs deterministic role-based draft generation. These role briefs also provide handoff instructions for a future AI-assisted workflow.

- CEO/product lead: prioritize one measurable experiment. Review feedback and product health, avoid vanity metrics, decide next milestone.
- Creative director: storyboard a 30-second original demonstration using real app footage; avoid fabricated results.
- Content creator: adapt one master demo into short captions and title variations. Use owned visuals and licensed audio; preserve meaningful explanations.
- SEO/content lead: develop helpful landing copy, clear title/meta, accessible share cards and relevant search terms; no keyword stuffing.
- QA/editor: verify each puzzle answer, link, video readability, accessibility, claims, and asset rights. Reject unverified promises.
- Publisher: record account/platform, approved asset hash and post metadata, require explicit approval, prevent duplicate publication, record remote IDs and errors. Currently manual only.
- Analyst: collect consented, aggregate metrics; compare first challenge completion, return and feedback by source; never invent engagement.

## First launch
1. Run the build and regression tests. Check the preview on phone and desktop.
2. Capture the real welcome, example solution, two other puzzle types and product URL.
3. Run `npm run launch:prepare -- --video=/path/to/demo.mp4`.
4. Review generated campaign.json and captions.md, current platform specifications, regional availability and external publishing permissions.
5. Publish manually using authorized accounts; store the published URLs. For future automation, require an opt-in account-specific adapter, secure credential storage and an explicit campaign approval. Never simulate success.
6. Collect feedback from first users and prioritize the next improvement.

## Further milestones
- Validate first-visit usability; add optional daily session goals and progress-based difficulty only after feedback.
- Expand content categories and languages, ensuring independent answer verification.
- Add opt-in sync, privacy-respecting product analytics and an approval-based publisher when the necessary accounts and API permissions are connected.
- Add native wrappers only if demand warrants; the existing installable PWA is the first distribution path.
