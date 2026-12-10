// Keyword-based recurring-theme detection for written feedback.
// Deliberately simple and transparent: a response "mentions" a theme when it
// contains one of the theme's keywords. Results are indicative, not a
// substitute for reading the comments.

const THEMES = [
  ["Workload & staffing", ["workload", "overwork", "understaff", "short staff", "short-staff", "staffing", "caseload", "burnout", "burned out", "overtime", "too much work", "stretched"]],
  ["Scheduling & time", ["schedule", "scheduling", "shift", "hours", "time off", "pto", "reschedul", "waiting", "wait time", "late", "delay"]],
  ["Communication", ["communicat", "update", "inform", "unclear", "respond", "call back", "callback", "follow up", "follow-up", "meeting"]],
  ["Management & support", ["manager", "management", "supervisor", "leadership", "support", "listened", "heard", "respect", "recogni", "appreciat"]],
  ["Training & growth", ["training", "trained", "learn", "development", "career", "growth", "mentor", "onboarding", "promotion"]],
  ["Pay & benefits", ["pay", "salary", "wage", "raise", "benefit", "bonus", "compensation", "insurance", "payroll"]],
  ["Facilities & equipment", ["office", "parking", "equipment", "computer", "laptop", "facility", "facilities", "space", "clean", "building"]],
  ["Staff care & attitude", ["friendly", "kind", "caring", "rude", "respectful", "helpful", "compassion", "professional", "attitude", "patient"]],
  ["Access & convenience", ["access", "location", "transport", "phone", "reach", "telehealth", "virtual", "convenien", "portal", "availability"]],
];

const STOPWORDS = new Set(
  "a about above after again against all also am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers herself him himself his how i if in into is it its itself just me more most my myself no nor not now of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours yourself yourselves im ive dont doesnt didnt cant wont isnt arent wasnt really very much many make made get got feel felt like dove health think things thing would could well also always never sometimes still even every lot".split(
    " "
  )
);

export function extractThemes(items) {
  const themes = THEMES.map(([name, keywords]) => ({
    name,
    // Match at the start of a word: "late" matches "late"/"lateness" but not "relate".
    pattern: new RegExp(`(?:^|[^a-z])(?:${keywords.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`),
    mentions: 0,
    ratingSum: 0,
    rated: 0,
  }));
  const words = new Map();

  for (const { text, rating } of items) {
    const lower = ` ${String(text).toLowerCase()} `;
    for (const theme of themes) {
      if (theme.pattern.test(lower)) {
        theme.mentions += 1;
        if (typeof rating === "number") {
          theme.ratingSum += rating;
          theme.rated += 1;
        }
      }
    }
    const seen = new Set();
    for (const w of lower.match(/[a-z][a-z'-]{3,}/g) || []) {
      const word = w.replace(/'s$|'/g, "");
      if (word.length < 4 || STOPWORDS.has(word) || seen.has(word)) continue;
      seen.add(word);
      words.set(word, (words.get(word) || 0) + 1);
    }
  }

  return {
    themes: themes
      .filter((t) => t.mentions > 0)
      .sort((a, b) => b.mentions - a.mentions)
      .map((t) => ({
        name: t.name,
        mentions: t.mentions,
        share: items.length ? Math.round((t.mentions / items.length) * 1000) / 1000 : 0,
        averageRating: t.rated ? Math.round((t.ratingSum / t.rated) * 100) / 100 : null,
      })),
    keywords: [...words.entries()]
      .filter(([, n]) => n >= 2)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([word, count]) => ({ word, count })),
  };
}
