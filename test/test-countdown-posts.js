const assert = require("assert").strict;
const { convertDescription, convertTranscript, buildPost, isoSeconds, assertUniqueSlugs } = require("../scripts/countdown-posts.js");

const URL = "https://www.youtube.com/watch?v=abc";
const episode = { daysToGo: 25, title: 'Day 25… "quoted"', youtubeId: "abc", url: URL, recorded: "2026-11-23" };

describe("countdown posts", () => {
  it("turns a trailing hashtag line into tags and drops series-only hashtags", () => {
    const { body, hashtags } = convertDescription("Hello.\n\n#Scrum #CountdownSeries", URL);
    assert.equal(body, "Hello.");
    assert.deepEqual(hashtags, ["Scrum", "CountdownSeries"]);
  });

  it("links chapter timestamps to the video", () => {
    const { body } = convertDescription("CHAPTERS\n\n00:20 Intro\n01:26 Next", URL);
    assert.ok(body.includes(`- [00:20](${URL}&t=20s) Intro`));
    assert.ok(body.includes(`- [01:26](${URL}&t=86s) Next`));
  });

  it("links bare chapter lists with no CHAPTERS heading, but not a lone title line", () => {
    const { body } = convertDescription("Intro.\n\n0:22 One\n1:41 Two", URL);
    assert.ok(body.includes("## Chapters") && body.includes(`- [1:41](${URL}&t=101s) Two`));
    assert.equal(convertDescription("00:00 Just the title", URL).body, "00:00 Just the title");
  });

  it("does not repeat a tag that is also a hashtag", () => {
    const post = buildPost(episode, { description: "Hi.\n\n#Countdown #AI #ai" });
    assert.equal((post.match(/  - "countdown"/g) || []).length, 1);
    assert.equal((post.match(/  - "ai"/g) || []).length, 1);
  });

  it("uses the always-available thumbnail unless told otherwise, and rejects duplicate slugs", () => {
    assert.ok(buildPost(episode).includes('image: "https://i.ytimg.com/vi/abc/hqdefault.jpg"'));
    assert.ok(buildPost(episode, {}, { image: "x.jpg" }).includes('image: "x.jpg"'));
    assert.throws(() => assertUniqueSlugs([{ slug: "a", youtubeId: "1" }, { slug: "a", youtubeId: "2" }]), /Duplicate slug "a"/);
  });

  it("makes unmarked lists after a colon into bullets", () => {
    const { body } = convertDescription("Tips:\n\nOne\nTwo", URL);
    assert.equal(body, "Tips:\n\n- One\n- Two");
  });

  it("links transcript timestamps and reads ISO durations", () => {
    assert.equal(convertTranscript("[1:05] hi\n[0:00] there", URL), `[1:05](${URL}&t=65s) hi\n\n[0:00](${URL}&t=0s) there`);
    assert.equal(isoSeconds("PT5M27S"), 327);
  });

  it("builds valid front matter, even with no details", () => {
    const bare = buildPost(episode);
    assert.ok(bare.includes('title: "Day 25… \\"quoted\\""'));
    assert.ok(bare.includes("description: \"Day 25 of my countdown to leaving Rightmove on 18 December 2026.\""));
    const full = buildPost(episode, { duration: "PT1M", description: "Hi there.\n\n#Scrum", transcript: "[0:01] yo" });
    assert.ok(full.includes('  - "scrum"') && full.includes("durationSeconds: 60") && full.includes("<summary>Transcript</summary>"));
  });
});
