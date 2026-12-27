Integrate the latest supplied Data Atlas update into the existing Data-Science.lu website.

Follow the project instructions.

1. Read the supplied SITEBUILDER.md and infographics.json using the built-in workspace tools. Identify changed, new, moved and removed content and implement the required integration changes.

2. Use built-in VS Code tools for reading, searching and editing files. Do not execute Node, Python, PowerShell or Git commands for ordinary file inspection.

3. Preserve the supplied Atlas source files. You are authorised to adapt generated and published copies through the existing publication pipeline, including metadata, canonical URLs, localhost and production links, responsive layouts and website integration. Preserve the supplied content and functionality. Routine technical integration decisions do not require additional approval.

4. Investigate and correct the missing Tools section in the Atlas sidebar. Tools must remain visible as a separate top-level entry alongside Data Disciplines, including when Data Disciplines is collapsed.

Check atlas/atlas-navigation.js and the delivered website pages. Do not spend
time inspecting, modifying or testing atlas/runtime/atlas-reader.html; it is
not part of the delivered website.

Inspect the actual DOM and computed CSS before changing anything. Derive navigation from the catalogue. Preserve the existing website top menu.

5. Run the existing consolidated update and validation command exactly once from the repository root:

quarto run atlas/validate-site.ts --no-execute

Do not run a separate Quarto render. The validation script already includes it.

6. Reuse the existing preview at:
http://127.0.0.1:18765/

Use the built-in browser tools to verify the changes, including desktop and mobile layouts, navigation, direct links, Tools and the Self-Service BI demo return links.

7. Keep me informed about meaningful progress. Discuss genuine conflicts with me. Do not interrupt me for routine decisions or unnecessary permission requests.

8. As soon as the integrated preview is stable and ready for me to test, explicitly announce:

********************************
READY FOR MANUAL TESTING
********************************

Include the direct preview link and what I should test.

9. Once all required checks are complete, explicitly announce either:

********************************
READY TO COMMIT AND PUSH
********************************

or

********************************
HOLD COMMIT AND PUSH
********************************

Explain any remaining problems, failed tests or unexpected changes.

Do not stage, commit, push or deploy anything yourself. Preserve the existing IndexNow state and submission hold.

Start now and complete the authorised work autonomously.