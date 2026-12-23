// All site content lives here. Edit this file to update the terminal.

window.SITE = {
  owner: {
    id: "EVAN",
    name: "EVAN PFEIFER",
    aliases: ["EVAN PFEIFER", "EVAN", "PFEIFER", "EP"],
    type: "PERSON",
    headline: "Product & Operations at Moment",
    location: "New York, NY",
    about: [
      "I'm a rates trader by background, with experience in algorithmic market making, UST basis and swaps relative value.",
      "I traded USD swaps and Treasuries at RBC Capital Markets and Mariner Investment Group, and now work on product and operations at Moment. I studied computer science and economics at UC Berkeley."
    ],
    stats: [
      ["Current", "Moment"],
      ["Role", "Product & Operations"],
      ["Previously", "Rates trading"],
      ["Education", "UC Berkeley, BA CS & Econ"],
      ["Licenses", "Series 7, Series 63"],
      ["Tools", "Python, Java, Excel & VBA"]
    ],
    links: [
      ["LinkedIn", "https://www.linkedin.com/in/evan-pfeifer/", "linkedin.com/in/evan-pfeifer"],
      ["GitHub", "https://github.com/evanpfeifer", "github.com/evanpfeifer"],
      ["Email", "mailto:evancpfeifer@gmail.com", "evancpfeifer@gmail.com"]
    ]
  },

  // Career history, oldest first. Shown by HIST and plotted by GP.
  history: [
    { start: "2019", end: "2023", org: "UC Berkeley", role: "BA Computer Science & BA Economics", note: "" },
    { start: "Jul 2023", end: "Dec 2025", org: "RBC Capital Markets", role: "Rates Trader", note: "Voice and algorithmic market making in USD interest rate swaps and US Treasuries." },
    { start: "Jan 2026", end: "Aug 2026", org: "Mariner Investment Group", role: "Rates Trader", note: "UST basis and swaps relative value." },
    { start: "Aug 2026", end: "NOW", org: "Moment", role: "Product & Operations", note: "" }
  ],

  // Projects. Each can be loaded as its own security, e.g. "NUMC DES".
  projects: [
    { id: "NUMC", name: "NumC", dates: "Nov–Dec 2021", tags: "C, OpenMP, SIMD, multithreading", page: "numCProj.html",
      desc: "A NumPy-style matrix library in C built for CS 61C at UC Berkeley, using data-level parallelism and multithreading to make matrix multiplication fast." },
    { id: "NFL", name: "NFL Big Data Bowl 2021", dates: "Nov 2020–Jan 2021", tags: "Python, clustering, algorithm design", page: "nflProj.html",
      desc: "A custom clustering algorithm for NFL passing plays, with an analysis of which defensive approaches work best." },
    { id: "NUTS", name: "Nutstradamus", dates: "Nov–Dec 2020", tags: "Java, game design, A* search", page: "nutstradamus.html",
      desc: "A tile-based arcade game in Java with procedurally generated worlds and an A* opponent, built with Jason Diwa for CS 61B." },
    { id: "SPAM", name: "Spam or Ham?", dates: "Nov 2020", tags: "Python, logistic regression, NLP", page: "spamHam.html",
      desc: "A logistic regression email classifier for DATA 100, using NLP feature engineering and cross validation to reach over 97% accuracy." },
    { id: "NBA", name: "NBA PPG Prediction", dates: "Feb–May 2020", tags: "Python, feature engineering, tuning", page: "nbaProj.html",
      desc: "A Berkeley Data Science Society model predicting NBA players' points per game, with average error under 2 points." },
    { id: "PGA", name: "PGA Tour EDA", dates: "Oct–Dec 2019", tags: "Python, data visualization", page: "pgaProj.html",
      desc: "Exploratory analysis of 2017 PGA Tour data to find which parts of a player's game drive season earnings." }
  ],

  // Articles, shown by CN.
  // Articles are hidden for now; add entries back here to show them again, e.g.
  // { date: "2021", title: "Golf Has an Image Problem", page: "golfImageArticle.html" },
  // { date: "2021", title: "Post-COVID Bucket List", page: "postCovidBucketListArticle.html" }
  news: [],

  // Fallback quotes, used when quote.json can't be loaded. One per day, in order.
  quotes: [
    { text: "The four most dangerous words in investing are: 'This time it's different.'", author: "Sir John Templeton" },
    { text: "The stock market is a device for transferring money from the impatient to the patient.", author: "Warren Buffett" },
    { text: "Markets can remain irrational longer than you can remain solvent.", author: "Attributed to John Maynard Keynes" },
    { text: "Risk comes from not knowing what you're doing.", author: "Warren Buffett" },
    { text: "In the short run, the market is a voting machine but in the long run, it is a weighing machine.", author: "Benjamin Graham" },
    { text: "The trend is your friend until the end when it bends.", author: "Ed Seykota" },
    { text: "Know what you own, and know why you own it.", author: "Peter Lynch" }
  ],

  // World clocks in the status bar. Market hours are local exchange time.
  clocks: [
    { code: "NY", tz: "America/New_York", open: "09:30", close: "16:00" },
    { code: "LDN", tz: "Europe/London", open: "08:00", close: "16:30" },
    { code: "HK", tz: "Asia/Hong_Kong", open: "09:30", close: "16:00" },
    { code: "TKY", tz: "Asia/Tokyo", open: "09:00", close: "15:00" }
  ]
};
