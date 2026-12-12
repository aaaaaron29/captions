# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router) on Vercel. Vercel Blob holds uploaded audio; Upstash Redis (via the Vercel Marketplace) holds the job queue, job status and finished SRT text. A Python worker on my Windows PC (RTX 3070, faster-whisper large-v3) does the transcription. Deployed from a new private GitHub repo that Vercel auto-deploys.

## Users

Two people. The main user is my friend who makes Christian prayer and devotional videos: they get the voiceover audio first, upload it here for captions, then build the video in Filmora with the SRT. I run the transcription worker on my PC and check the queue now and then.

## Product Purpose

Turn a voiceover audio file into a ready-to-import .srt caption file without my friend needing any software, credits, or a GPU. Success: drop audio in, come back a minute or two later, download an SRT that drops straight onto the Filmora timeline.

## Positioning

Free, private, high-accuracy Whisper large-v3 transcription on a home GPU, instead of paying per minute for Filmora's AI captions.

## Operating Context

- Input is audio only (MP3, WAV, M4A and similar), typically 10 to 25 minute prayer voiceovers, single speaker, clear studio-ish audio.
- Language is English, with frequent scripture phrasing and names (Jehovah Jireh, El Roi, Bezalel, Boaz) that Whisper can mishear.
- The worker only runs while my PC is on; jobs queue until it is. The interface must make that state honest and visible.
- Used on desktop, occasionally on a phone.
- Output is imported into Filmora (File > Import Media, or drag onto the timeline).

## Capabilities and Constraints

- Passcode gate (one shared passcode, set as an env var); no accounts.
- Upload goes browser to Vercel Blob directly; Vercel functions never carry the file body.
- Job states: queued, transcribing (with percent), done, failed.
- Captions are formatted for readability: max 2 lines of about 42 characters, broken at sentence ends.
- Uploaded audio is deleted after transcription; jobs and SRTs expire after 30 days.
- Undecided: in-browser SRT editing, automatic scripture-aware proofreading.

## Evidence on Hand

None. Do not fabricate usage numbers, testimonials, or channel names.

## Product Principles

1. Honest status over reassurance: always show whether the transcriber is online and where a job is.
2. One obvious action per state: drop a file, wait, download.
3. The SRT is the product: make previewing and downloading it effortless.
4. Small and private: built for two people, no growth features.
