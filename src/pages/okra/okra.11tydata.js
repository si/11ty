// Shared list of the pages in the Okra section. The parent page renders it as
// cards and _includes/okra-nav.liquid renders it as a row of links on every
// sub-page. Add a page here to add it to both.
module.exports = {
  okraPages: [
    {
      title: "Start small",
      url: "/okra/start-small/",
      icon: "🌱",
      description: "Master, mini and micro Okras, and why the default is the smallest one you can name.",
    },
    {
      title: "Experiments",
      url: "/okra/experiments/",
      icon: "🧪",
      description: "Treat the big goal as a hypothesis. A flat result is a ruled-out idea, not a failure.",
    },
    {
      title: "Streaks and artefacts",
      url: "/okra/streaks-and-artefacts/",
      icon: "🔥",
      description: "Streaks that prove something happened, and three kinds of evidence behind them.",
    },
    {
      title: "Cadence and review",
      url: "/okra/cadence-and-review/",
      icon: "🗓️",
      description: "Quarters as checkpoints, reviews built into the plan, and keeping it all visible.",
    },
    {
      title: "Agents and the second brain",
      url: "/okra/agents-and-the-second-brain/",
      icon: "🤖",
      description: "An optional layer: help defining Okras, and a place for what each one teaches you.",
    },
    {
      title: "Worked examples",
      url: "/okra/examples/",
      icon: "🍽️",
      description: "A January diet, a house music track and a first paying customer.",
    },
    {
      title: "Template",
      url: "/okra/template/",
      icon: "📄",
      description: "A first-draft note to copy for each Okra, with a filled-in micro example.",
    },
  ],
};
