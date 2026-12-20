---
title: "Okra"
description: "OKRs with Actions: a free, post-it sized way of making OKRs visible, achievable and something you learn from."
date: 2026-12-17
image: "/img/assets/2026/12/okra-fruit.png"
imageAlt: "A stylised okra pod, the icon for Okra"
eleventyNavigation:
  key: Okra
  order: 6
---

<img class="okra-icon" src="/img/assets/2026/12/okra-fruit.png" alt="A stylised okra pod, the icon for Okra" width="1000" height="1000">**Okra is OKRs with Actions.** Objectives, Key Results and Actions, which also happens to spell a vegetable. It's built on actions, a learning attitude, small experiments and quick feedback loops, with one aim: making sure OKRs are actually achievable.

It's early days. I'm prototyping it on my own goals first, and this section is where the thinking lives while I do.

## The problem

OKRs usually get set quarterly and reviewed quarterly, with nothing in between. They get discussed in a boardroom, shared on a slide deck or a call, and then forgotten until the next town hall. The people doing the work can't see how it connects, and nobody can tell whether a shipped feature moved the metric it was meant to move.

The old office had an answer of sorts: a TV on the wall showing live dashboards, so everyone had ambient awareness and someone would say "hang on, what's happened there?" Remote and hybrid working lost that, and nothing has really replaced it.

Okra tries to bring that visibility back, and to pull OKRs into whatever rhythm the work already runs on, whether that's daily, a sprint or a month.

## The whole thing on a post-it

The foundation is three questions: what's the outcome, what are the key results, and what are the immediate actions? Draw a quadrant and add a fourth square for progress.

<div class="okra-postit">
<div class="okra-postit__cell"><h3>Outcome</h3><p>What do I actually want?</p></div>
<div class="okra-postit__cell"><h3>Key results</h3><p>How will I know it's working?</p></div>
<div class="okra-postit__cell"><h3>Actions</h3><p>What will I do, and what proves I did it?</p></div>
<div class="okra-postit__cell"><h3>Progress</h3><p>How's it going right now?</p></div>
</div>

When the time-box ends, flip it over and write what came out: the result and what you learned. The whole post-it is the artefact. Stick it where you can see it.

## The ideas behind it

- **Start small.** Make the smallest Okra you can name before making a big one. [More](/okra/start-small/)
- **Experiments, not commitments.** The big goal is a hypothesis; small Okras test it. [More](/okra/experiments/)
- **Proof, not ticks.** An action isn't done until it leaves something you can point at. [More](/okra/streaks-and-artefacts/)
- **Cadence follows the work.** Quarters are checkpoints, not deadlines. [More](/okra/cadence-and-review/)
- **Free first, tools second.** Paper works. An agent and a second brain make it easier. [More](/okra/agents-and-the-second-brain/)

## Explore

<div class="okra-grid">
{%- for p in okraPages %}
<a class="okra-card" href="{{ p.url | url }}">
<span class="okra-card__icon" aria-hidden="true">{{ p.icon }}</span>
<span class="okra-card__name">{{ p.title }}</span>
<span class="okra-card__meta">{{ p.description }}</span>
</a>
{%- endfor %}
</div>
