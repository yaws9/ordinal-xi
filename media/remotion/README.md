# Ordinal XI Studio (Remotion)

Vertical 1080×1920 story videos for Instagram Reels, YouTube Shorts and TikTok.
The Python pipeline writes the props (facts already filled in); this project only draws.

    npm ci
    npx remotion studio                       # live preview
    npx remotion render Story out.mp4 --props=public/props/<slug>-<lang>.json

From the repository root, `python -m media.pipeline video SLUG` does props + both languages.
Style: Anton display type, kinetic word captions, club-colour glow, a club progress bar,
synthesised SFX (public/sfx, generated with ffmpeg, no licensing). Music is added on the platform.
