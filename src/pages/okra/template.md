---
title: "Okra: template"
description: "A first-draft note to copy for each Okra, with a filled-in micro example."
date: 2026-12-17
---

{% include "okra-nav" %}

**A first draft of the artefact for an Okra.** It's one plain note per Okra, so it works in any notes app, a repo or a doc. The header records the level and the parent, which is what lets an agent (or you) trace a micro result up to the master later.

On paper, the same thing shrinks to a post-it: outcome, key results, actions and progress on the front, result and learning on the back.

This is early. I'll change it as I try it on real Okras.

## The template

{% raw %}
```markdown
---
okra: <short-name>
level: micro            # micro | mini | master
parent: <parent-okra or none>
status: active          # active | reviewing | done | dropped
start: YYYY-MM-DD
review-by: YYYY-MM-DD   # checkpoint, not a deadline; aim to review ~2 weeks early
cadence: daily          # daily | weekly | other
---

# <Okra name>

## Objective (the outcome I want)
One sentence. If I can't say it in one sentence, it's too big; split it into a mini or micro.

## Hypothesis
I think doing <action> will move <outcome/metric>, because <reason>.

## Key results
- KR1: <measurable result> | source of truth: <where it's checked> | check type: ambient / do-it / system-of-record
- KR2: ...

## Actions
Each action needs the artefact that proves it. No artefact, no tick.

| Action | Artefact (proof) | How often |
|---|---|---|
| <smallest repeatable action> | <note, log entry, query result, etc> | <daily / weekly> |

Smallest-first test: can I name the first action and its proof in one sentence?

## Checkpoint log
Same fields every time so the entries can be compared later.

- YYYY-MM-DD | action done: y/n | artefact: <link or note> | outcome moved: up / flat / down / unknown | acknowledged by me: y/n

## Result (at review)
- Outcome moved? <yes / no / partly, with the numbers>
- Verdict on hypothesis: <supported / ruled out / inconclusive>

## Learning
- What worked:
- What didn't (a flat result counts as useful):
- What surprised me:

## Review decision
- [ ] Keep going as is
- [ ] Reshape the key results or actions
- [ ] Promote: create a bigger Okra (mini or master) on the back of this
- [ ] Drop: ruled out, move on
- Did this show the parent Okra was wrong or needs redefining? <answer>

## Next Okra ideas
Based on the learning above, what do I try next?

## Links
- Parent: [[<parent-okra>]]
- Children: [[<child-okra>]]
- Related past experiments: [[<okra>]]
```
{% endraw %}

## A filled-in micro example

- okra: no-haribo-january | level: micro | parent: steady-weight-2027 (mini), feel-healthy (master)
- Objective: find out whether cutting Haribo changes my weight
- Hypothesis: cutting Haribo for January will lower my weekly average weight
- KR1: weekly average weight down vs December | source: Eufy scale data | system-of-record
- Action: no Haribo, logged daily | artefact: daily one-line log entry
- Result: weight flat; hypothesis ruled out; Haribo can stay, try the next diet change

How the pieces fit: the micro's parent is the weight mini, whose parent is the "feel healthy" master. The result says the hypothesis was ruled out, so the review decision is to drop it and try the next change. The learning goes into the second brain.
