# Controls supplied separately from the reader

Look up the current topic ID in bindings.json. Import its module relative to this directory. Call each named function once with (root, topic). For sensors.mjs, root contains the rendered implementation_sections bodies with their existing IDs and data attributes. Other modules mount in their own empty element. Replace the root on navigation. Read the indicated fields directly from atlas-content.json. Preserve working site implementations.

Use atlas-explorers.js for the five explorer records and browser-labs/atlas-tools.js for the chart and exploration tool integrations. Check these independently of the seven placement units.

standalone.json maps the original 25 script positions to the 16 runnable units. The order field is historical. Resolve the unit through [the standalone API](../standalone/README.md). Never replay the scripts. The two older data paths are compatibility copies. The current unit inventory resolves the editable data exports.

Run python -B quality-checks/verify-portable.py for the bindings and responsive reference. Use verify-standalone.py for all standalone applications.
