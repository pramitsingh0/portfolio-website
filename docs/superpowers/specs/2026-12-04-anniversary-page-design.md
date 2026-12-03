# Eighth anniversary page

Publish a standalone gift at the agreed path on `pramit.space` for Pramit to share with his girlfriend. The visit starts playfully and ends with the letter he approved. Access comes through the shared URL and password. The portfolio homepage and navigation keep their existing behavior.

## The visit

1. The shared link opens a password form. After she enters the shared password, she sees a burgundy envelope titled “For you, on our eighth” and a button labeled “Open your gift.”
2. The envelope opens into an album of nine photos. Show one photo at a time with a caption in Pramit’s voice, a quiet “1 of 9” position indicator and clear previous and next buttons. Start with a photo that makes her smile. Finish with the bouquet selfie to introduce the letter’s birthday memory.
3. The last photo leads to “Read my letter.” Show the approved letter verbatim, including the birthday story, apology and sign-off. Make the album easy to revisit after the letter.

## How it feels on her phone

- **Opening the envelope.** Center a deep burgundy envelope on warm ivory. A small flower pressed into its seal quietly recalls the birthday bouquet. The seal and “Open your gift” share one generous tap target. On press, the seal dips, the flap lifts and the cream border of the first photo peeks out. Carry that same print into the album in about 450 ms. If the photo is still loading, its paper frame holds its place.
- **Holding the prints.** Show the whole photo, portrait or landscape, inside a narrow ivory border. Set Pramit’s caption in the wider lower margin. A sliver of the next print suggests she can swipe. Let each swipe settle like a print sliding off a stack. Put Previous and Next within thumb reach, with at least 44 × 44 CSS pixels per target. Keep vertical scrolling and pinch zoom available. She sets the pace and can go back to any memory.
- **Reading the letter.** On the final print, Next becomes “Read my letter.” Its ivory margin gives way to a page in the same color. Show the entire approved letter immediately as selectable text, in a dark, readable serif around 19 px. Give the paragraphs breathing room. Beneath his sign-off, repeat the small flower from the seal and offer “Back to photos.”
- **Fitting the screen.** Compose for a phone held in one hand. Reserve space for each photo before it arrives and let a long caption push the controls down naturally. Allow the password form to scroll above the open keyboard. Respect the bottom safe area. On a wide screen, center the print and cap the letter at about 55 characters per line.
- **Loading and motion.** Use the system serif and sans-serif fonts. Animate only transforms and opacity, with motion at rest between interactions. Reduced motion goes directly to the next state. Fetch the first phone-sized photo after authentication, then at most one photo ahead. Keep captions, photo descriptions and navigation available if an image fails. Support keyboard navigation and visible focus throughout.

## Page and access

Give the anniversary page a separate entry point on the existing domain. Set the exact path in deployment configuration outside published source and keep it out of the portfolio navigation and sitemap. Give the locked page a neutral title and hide personal details from link previews. Send a noindex directive for the anniversary route.

Check the password on the server and read it from deployment secrets. On success, set a signed, expiring session cookie with `HttpOnly`, `Secure` and `SameSite=Lax`, scoped to the anniversary path. Check that session for every request that can return the letter or a photo, including direct photo URLs. Use private storage or server-only deployment files for the letter and photos. Disable shared caching for protected responses.

Show a short retry message when the password is wrong. Throttle repeated failed attempts. If the session has expired, return the visitor to the password form. The password, letter and photos are supplied privately during implementation.

## Acceptance checks

- A direct visit from a signed-out phone displays the password screen and a generic link preview.
- The correct password opens the envelope. A wrong password keeps the screen locked. An unsigned or expired session cannot retrieve the letter or any photo by direct request.
- The mobile and keyboard journeys reach every caption and the complete approved letter. A failed photo leaves the caption and controls available.
- On a 320 px wide phone, a landscape phone and a wide screen, the form, photo captions and letter remain readable without horizontal page overflow. Check the keyboard-open form and a long caption as well as the ideal case.
- With a cold cache and throttled mobile connection, the password screen makes zero album requests. Opening the envelope responds while the photo loads. Check image requests while advancing through the album, then repeat with reduced motion.
- The portfolio homepage still loads normally and contains no anniversary link.
