# Eighth anniversary page

Publish a standalone gift at the agreed path on `pramit.space` for Pramit to share with his girlfriend. The visit starts playfully and ends with the letter he approved. Access comes through the shared URL and password. The portfolio homepage and navigation keep their existing behavior.

## The visit

1. The shared link opens a password form. After she enters the shared password, she sees a burgundy envelope titled “For you, on our eighth” and a button labeled “Open your gift.”
2. The envelope opens into a short photo album. Show one photo at a time with a caption in Pramit’s voice and clear previous and next buttons. Start with a photo that makes her smile. If Pramit supplies the red-dress birthday photo, use it last to lead into the letter. Otherwise, finish with another memory he chooses.
3. The last photo leads to “Read my letter.” Show the approved letter verbatim, including the birthday story, apology and sign-off. Make the album easy to revisit after the letter.

Use a phone-first layout with warm paper tones and burgundy accents. Keep the envelope animation brief and let it open immediately with reduced motion enabled. Support keyboard navigation, visible focus and photo descriptions. The photo descriptions and captions come from Pramit’s actual memories. Preserve the caption and navigation if a photo fails to load.

## Page and access

Give the anniversary page a separate entry point on the existing domain. Set the exact path in deployment configuration outside published source and keep it out of the portfolio navigation and sitemap. Give the locked page a neutral title and hide personal details from link previews. Send a noindex directive for the anniversary route.

Check the password on the server and read it from deployment secrets. On success, set a signed, expiring session cookie with `HttpOnly`, `Secure` and `SameSite=Lax`, scoped to the anniversary path. Check that session for every request that can return the letter or a photo, including direct photo URLs. Use private storage or server-only deployment files for the letter and photos. Disable shared caching for protected responses.

Show a short retry message when the password is wrong. Throttle repeated failed attempts. If the session has expired, return the visitor to the password form. The password, letter and photos are supplied privately during implementation.

## Acceptance checks

- A direct visit from a signed-out phone displays the password screen and a generic link preview.
- The correct password opens the envelope. A wrong password keeps the screen locked. An unsigned or expired session cannot retrieve the letter or any photo by direct request.
- The mobile and keyboard journeys reach every caption and the complete approved letter. A failed photo leaves the caption and controls available.
- The portfolio homepage still loads normally and contains no anniversary link.
