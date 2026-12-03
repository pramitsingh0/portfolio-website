# Anniversary page implementation plan

Build the approved private mobile gift within the existing Netlify project. Use plain HTML, CSS and browser JavaScript for the gift, a Node function for access control, and native Node tests. Personal content lives outside the public build.

1. Test the request handler with a temporary letter, photo and password. Exercise locked, unlocked, invalid and expired sessions plus direct photo requests with `node --test tests/keepsake.test.mjs`.
2. Implement the handler in `keepsake/server.mjs`. Generate Netlify function routes at build time from the private path. Limit password submissions per client at the platform boundary. Include private content solely in the function bundle.
3. Build the envelope, album and letter with local styles and a small browser module under `keepsake/ui/`. Render captions as text and request photos only through the authenticated handler.
4. Store the approved copy and local settings in ignored files. Use the same handler for loopback previews. Verify the portfolio builds independently when the gift is unconfigured.
5. Run the handler tests, portfolio build and lint. Exercise the gift on narrow and wide browser viewports, keyboard controls, reduced motion and direct private media requests. Verify production with real photos and captions once supplied.
