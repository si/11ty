---
title: "POSSE with Claude"
date: 2026-11-29
description: "I type a thought into a Claude chat and it lands on my own site, then goes out to my favourite social channels. Here's the POSSE flow, why it works from my phone, and how you could copy it."
categories:
  - "blog"
tags:
  - "posse"
  - "indieweb"
  - "ai"
  - "automation"
coverImage: "posse-micro-post-on-site.png"
---

**I've been testing a small experiment: type a thought into a Claude chat, and have it land on my own site and my favourite social channels without opening another app.**

It's working well enough that I've stopped thinking about it, which is the best sign a workflow is any good. Here's how it works, why I like it, and how you could copy it.

## The idea: POSSE

POSSE stands for Publish (on your) Own Site, Syndicate Elsewhere. Your site is the original; the posts on social are copies that point back to it. It's an idea I picked up from the Web Standards OGs, and [Jeremy Keith](https://adactio.com/) in particular, who has been doing exactly this since the early days of Twitter. I've liked it for years, but the friction of actually doing it is what kills it. Writing the post, formatting it, grabbing a screenshot, rewriting it three times to fit each platform. Nobody does that for a throwaway thought.

A chat window removes most of that friction. The real blocker for me was always the technicalities of my blog platform. It ran on WordPress from 2003 to 2025, and I've been on 11ty since I replatformed. Neither is quick to publish to from an iPhone. Now that Claude is a fundamental part of my toolkit, acting as a personal assistant that handles those technicalities, it finally works from a chat on my phone.

## What actually happens

1. I tell Claude it's micro post time and paste the thought, which ends up in the [micro section](https://sijobling.com/micro/) of my site. Last time it was [a rant about the Podcast Hall of Fame not having a podcast](https://sijobling.com/micro/2026-11-29-1912/).
2. Claude turns it into a short post for my site, using my words as written, with a title, timestamp and permanent link.
3. If I want a screenshot, it grabs one from the live website and writes the alt text.
4. It publishes to my site and gives me the link.
5. It drafts a version for each channel: same wording, split into a thread where the character limit demands it, image attached, link back to the original at the end.
6. I read the drafts and say go. It posts them through Buffer.

Start to finish takes a couple of minutes, and most of that is me reading.

Here's the finished post on my site:

<figure>

[![The micro post live on sijobling.com, with the text, inline links and the Podcast Hall of Fame screenshot.](/img/assets/2026/11/posse-micro-post-on-site.png)](https://sijobling.com/micro/2026-11-29-1912/)

</figure>

And the same thought [on Bluesky](https://bsky.app/profile/sijobling.com/post/3n3hwvrqhmo2b), split into a thread because of the 300 character limit, with the screenshot on the first post:

<figure>

![The same post on Bluesky as a thread, first post with the screenshot attached.](/img/assets/2026/11/posse-bluesky-thread.png)

</figure>

## Why do it from a chat

- **Capture happens where I already am.** No switching between a CMS, a scheduler and three apps.
- **Claude handles the fiddly bits.** Front matter, character counts, thread splitting, alt text, trimming tracking junk off links.
- **The routine is written down once.** I saved the steps as reusable instructions, so every post follows the same process and I don't have to re-explain it each time.

## If you want to copy it

1. **Make your own site the source of truth.** Publish there first, then syndicate. The social copies are just pointers.
2. **Use a scheduler with an API instead of wiring up each network.** I use Buffer. Adding Mastodon or anywhere else it supports is a case of connecting the channel and adding it to the routine.
3. **Keep the wording identical.** If a post doesn't fit, split it into a thread rather than rewriting it. It keeps your voice consistent and means you never have to decide which version is the real one.
4. **Always keep a human approval step before anything goes out.** Social posts can't be unsent, so I make Claude show me the drafts first. Ten seconds of reading is cheap insurance.
5. **Attach the image and write proper alt text.** Most platforms support both, and it makes the post better for everyone.
6. **End with the canonical link.** It's what turns a social post into a signpost back to your site.
7. **Write the routine down once.** Put it in your saved preferences or a reusable skill, so the process lives somewhere other than your head.
8. **Keep the access narrow.** Give each tool only the permissions it needs for its job, and review them now and then.

## Gotchas I hit

- **Character limits differ a lot.** Bluesky is 300, Threads is 500, LinkedIn is far roomier. Count before you post rather than finding out afterwards.
- **Publish the site first.** The social posts pull the image from your site, so it has to be live. My site takes a minute or two to build, so I check before sending.
- **Be explicit about permalinks.** Some static site generators strip dates from filenames and quietly change your URLs. Set the permalink yourself.
- **Check your scheduler's plan limits.** Mine caps the number of channels and scheduled posts, so it's worth knowing before you plan to add more.

## What's next

Mastodon is the obvious next channel, and the routine already copes with it. After that I'd like replies on the social copies to flow back to the original post, which is what Webmention is for. If you're doing something similar, I'd love to hear how you've set it up.
