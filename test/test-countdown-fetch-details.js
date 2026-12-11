const assert = require("assert").strict;
const { extractJson, isoDuration } = require("../scripts/countdown-fetch-details.js");

describe("countdown-fetch-details", () => {
  it("extracts an inline JSON object, ignoring braces inside strings", () => {
    const html = `<script>var ytInitialPlayerResponse = {"videoDetails":{"shortDescription":"a } and { b","lengthSeconds":"327"}};var meta = {};</script>`;
    const data = extractJson(html, "ytInitialPlayerResponse");
    assert.equal(data.videoDetails.shortDescription, "a } and { b");
    assert.equal(data.videoDetails.lengthSeconds, "327");
  });

  it("returns null when the object is missing", () => {
    assert.equal(extractJson("<p>nothing</p>", "ytInitialData"), null);
  });

  it("formats seconds as an ISO 8601 duration", () => {
    assert.equal(isoDuration("327"), "PT5M27S");
    assert.equal(isoDuration(360), "PT6M");
    assert.equal(isoDuration(3725), "PT1H2M5S");
    assert.equal(isoDuration("0"), undefined);
  });
});
