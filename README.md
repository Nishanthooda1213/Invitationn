# Pinki’s birthday invitation · Turns 49

**Friday, December 25, 2026 · 11:00 AM IST**  
**Daddy's Buoi Cafe · Main, Alipur Rd, Bhorgarh, Narela, Delhi, 110040, India**

## Open the invitation

1. [Open the local preview](http://127.0.0.1:4173/) on this computer. When the local server is off, double-click **Invitation.html**. The artwork, fonts, music and animations work offline.
2. Tap the turquoise doors and let the camera move toward the lake. The music starts when the doors open. Tap the music note at the top right to mute or unmute it. If playback is blocked, tap the note to retry. The arrow at the top left takes you back to the entrance.
3. Swipe up, turn the mouse wheel or select **Scroll**. Scratch across the blue heart with a finger or mouse to reveal the date. The text button under the heart and the Enter key also reveal it.
4. Select **Save the Date**. If you see a Save As window, choose a folder and press Save. Open the downloaded calendar invitation. If your browser blocks the download, open [Birthday.ics](./Birthday.ics) from this folder in your calendar app. It contains the same date, time and venue. The time is stored as 05:30 UTC, which is 11:00 AM in India. A calendar app in another time zone can show a different local hour.
5. The countdown uses your device clock. It switches to a birthday greeting when the event starts. Continue past the program to the venue. Select **View interactive map** to load Google Maps, or **Get Directions** to open the supplied destination. Both use the internet. The villa artwork illustrates the invitation theme. The actual venue is in Narela.
6. Pinki’s portrait and RSVP are followed by Harshita’s closing message. **Share Invitation** uses the device share sheet when available and otherwise copies the address of the public page. During local testing it shares the event details only. **Replay Experience** returns to the entrance, clears the form and resets the heart and animation. It keeps your sound preference.

[Invitation-preview.mp4](./Invitation-preview.mp4) is a 43-second recording of the phone layout with music, sample scrolling and scratching. You can also [see the sequence as still frames](./review/Pinki-sequence.png). The displayed countdown is from the recording time.

## Music and artwork

The song in [theme.m4a](src/theme.m4a) is the full stereo AAC track copied directly from reference2.mp4 using FFmpeg. The invitation starts at 32% volume where supported, plays continuously across sections and loops at the end. The source video stays outside the site. Muting keeps your place in the song as it plays.

The [sapphire heart, cake and countdown artwork](art/JEWEL-PROMPTS.md) includes separate portrait and landscape views of the cake terrace. Canvas effects add scratch particles, candle flames and drifting petals. Reduced motion settings limit these effects.

## WhatsApp replies

A guest enters their name and attendance. Email and a personal message are optional. **RSVP via WhatsApp** opens a prepared message. Choose the host in WhatsApp, review the message and press Send. No recipient number was supplied, so the invitation leaves the choice of contact to the guest. WhatsApp requires internet access. The invitation has no database or mailing service.

To address every draft to the same person, enter the host’s international number in the empty **whatsapp** field near the top of **index.html** and rebuild. Use digits including the country code. The number will be visible to recipients of the file. The birthday text and event details are in that same small settings block. The date is shared by the heart, calendar, countdown, program and WhatsApp draft.

The full portrait is embedded in the invitation and visible in its preview. Share these files with the intended guests. The portrait appears in a separate arch after the venue.

## Local checks

Chrome checked the standalone invitation on screen sizes from 320 × 568 to 1920 × 800, including phone and tablet layouts. Edge checked the production build on a local server with and without WebGL, including touch scratching, rotation, reduced motion, replay and the moment the countdown expires. WebKit and Chrome simulated an iPhone 13 and Pixel 7 to check music playback, muting, looping, sharing and replay. These checks used browser emulation. The WhatsApp link and its text were inspected locally without contacting anyone. The calendar download succeeded in Edge on the local server. The automated browsers canceled ordinary downloads from local HTML files. For the standalone version, compatible browsers use a Save As window. Tests used a simulated file chooser and compared the saved calendar data with the included file. Both matched apart from their creation timestamps.

## Project notes

There is no installation step for viewing the invitation. The source uses React, Vite, Three.js, GSAP and a canvas scratch surface. All art is stored locally. See the [villa, twilight and floral artwork](art/VILLA-PROMPTS.md), [entrance](art/PROMPTS.md), [lake](art/PHASE-2-PROMPTS.md) and [birthday still life](art/PHASE-3-PROMPT.md) for the art and prompts. The [original portrait copy](src/images/reference.jpeg) is unchanged.

- **Invitation.html** contains the standalone build. **dist** is the usual Vite build. **[backup/before-jewel](backup/before-jewel/)** preserves the version from before the sapphire heart, cake, countdown and soundtrack update.
- Run `pnpm dev` for local development or `pnpm preview` to view the built site on this computer. Both listen on the loopback address.
- Run `pnpm build` to rebuild the site, standalone invitation and calendar file. Each build overwrites the standalone and calendar files. Keep permanent changes in **index.html** and **src**.
- Run `pnpm test` for Chrome checks or `node check-layout.mjs` for the Edge checks. With the preview running and the test browsers installed, `node test-phones.mjs webkit` and `node test-phones.mjs chrome` check phone layouts. Screenshots go in **review**.
- Run `node render-preview.mjs` to record the standalone page, then `ffmpeg -fflags +genpts -r 30 -i review/combined.h264 -itsoffset 1.033 -i src/theme.m4a -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 160k -af "volume=0.32,afade=t=out:st=41.45:d=1.4" -t 43 -movflags +faststart Invitation-preview.mp4` to create the MP4.
