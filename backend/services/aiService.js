const pool = require('../config/database');
const provider = require('./aiProvider');

// Playable games. GameID 4 (Sound Safari) is in the catalogue but not built yet, so insights ignore it.
const GAMES = { 1: 'Routine', 2: 'Emotion', 3: 'Memory' };
const GAMES_AR = { Routine: 'الروتين', Emotion: 'المشاعر', Memory: 'الذاكرة', Sounds: 'الأصوات' };

const accuracyOf = (rows) => {
  const correct = rows.reduce((s, r) => s + r.CorrectAnswers, 0);
  const answered = rows.reduce((s, r) => s + r.CorrectAnswers + r.IncorrectAnswers, 0);
  return answered ? Math.round((correct / answered) * 100) : null;
};

/**
 * Per-game summary for one child:
 *   plays      number of sessions
 *   accuracy   correct answers as a share of all answers (0-100)
 *   trend      accuracy of the newer half of sessions minus the older half (percentage points)
 */
async function getGameSummary(childId) {
  const [rows] = await pool.execute(
    'SELECT GameID, PlayDate, CorrectAnswers, IncorrectAnswers FROM game_session WHERE ChildID = ? ORDER BY PlayDate',
    [childId]
  );
  const summary = {};
  for (const [id, name] of Object.entries(GAMES)) {
    const games = rows.filter((r) => r.GameID === Number(id));
    const half = Math.floor(games.length / 2);
    const older = accuracyOf(games.slice(0, half));
    const newer = accuracyOf(games.slice(half));
    summary[name] = {
      plays: games.length,
      accuracy: accuracyOf(games),
      trend: games.length >= 4 && older !== null && newer !== null ? newer - older : null,
      lastPlayed: games.length ? games[games.length - 1].PlayDate : null,
    };
  }
  return summary;
}

function describeSummary(summary, language) {
  return Object.entries(summary)
    .map(([game, s]) => {
      const isAr = language === 'ar';
      const acc = s.accuracy === null ? (isAr ? 'لا توجد بيانات' : 'no data') : `${s.accuracy}%`;
      const trend = s.trend === null ? '' : isAr ? `، التغير ${s.trend > 0 ? '+' : ''}${s.trend} نقطة` : `, trend ${s.trend > 0 ? '+' : ''}${s.trend} pts`;
      return isAr
        ? `- لعبة ${GAMES_AR[game]}: ${s.plays} جلسات، الدقة ${acc}${trend}`
        : `- ${game} game: ${s.plays} sessions, accuracy ${acc}${trend}`;
    })
    .join('\n');
}

/**
 * Insights written from the numbers alone. Used when no AI provider is configured or it fails,
 * so therapists always have something to review.
 */
function ruleBasedInsights(summary, language) {
  const isAr = language === 'ar';
  const played = Object.entries(summary).filter(([, s]) => s.plays > 0);
  if (!played.length) {
    return [
      isAr
        ? 'لم يلعب الطفل أي لعبة بعد. ابدأ بجلسات قصيرة من 5 إلى 10 دقائق لبناء الروتين.'
        : 'No games played yet. Start with short 5–10 minute sessions to build a routine.',
    ];
  }

  const out = [];
  // One or two sessions say little, so only judge strengths and weak spots after a few.
  const MIN_PLAYS = 3;
  const byAccuracy = [...played]
    .filter(([, s]) => s.accuracy !== null && s.plays >= MIN_PLAYS)
    .sort((a, b) => b[1].accuracy - a[1].accuracy);
  const [bestName, best] = byAccuracy[0] || [];
  const [weakName, weak] = byAccuracy[byAccuracy.length - 1] || [];
  const improving = played.filter(([, s]) => s.trend !== null && s.trend >= 5).sort((a, b) => b[1].trend - a[1].trend);
  const dropping = played.filter(([, s]) => s.trend !== null && s.trend <= -5);
  const unplayed = Object.entries(summary).filter(([, s]) => s.plays === 0).map(([n]) => n);

  if (improving.length) {
    const [name, s] = improving[0];
    out.push(
      isAr
        ? `تحسن ملحوظ في لعبة ${GAMES_AR[name]}: ارتفعت الدقة بمقدار ${s.trend} نقطة في الجلسات الأخيرة. استمروا على نفس الوتيرة.`
        : `Clear progress in the ${name} game: accuracy rose ${s.trend} points in recent sessions. Keep the same rhythm going.`
    );
  }
  if (best && best.accuracy >= 70) {
    out.push(
      isAr
        ? `لعبة ${GAMES_AR[bestName]} نقطة قوة (دقة ${best.accuracy}%). يمكن استخدامها كمكافأة بعد الألعاب الأصعب.`
        : `The ${bestName} game is a strength (${best.accuracy}% accuracy) — use it as a confidence boost after harder games.`
    );
  }
  if (weak && weakName !== bestName && weak.accuracy < 70) {
    out.push(
      isAr
        ? `لعبة ${GAMES_AR[weakName]} تحتاج إلى دعم إضافي (دقة ${weak.accuracy}%). جرّبوا التدريب على نفس المهارة بالصور في المنزل.`
        : `The ${weakName} game needs extra support (${weak.accuracy}% accuracy). Practising the same skill with picture cards at home can help.`
    );
  }
  if (dropping.length) {
    const [name] = dropping[0];
    out.push(
      isAr
        ? `انخفضت الدقة مؤخراً في لعبة ${GAMES_AR[name]}. قد يفيد تقصير الجلسات أو اللعب في وقت يكون فيه الطفل أكثر هدوءاً.`
        : `Accuracy dipped recently in the ${name} game. Shorter sessions, or playing at a calmer time of day, may help.`
    );
  }
  if (unplayed.length && out.length < 4) {
    const names = unplayed.map((n) => (isAr ? GAMES_AR[n] : n)).join(isAr ? ' و' : ' and ');
    out.push(
      isAr
        ? `لم تتم تجربة لعبة ${names} بعد — جرّبوها لتكوين صورة أشمل عن مهارات الطفل.`
        : `The ${names} game hasn't been tried yet — adding it gives a fuller picture of the child's skills.`
    );
  }
  return out.slice(0, 4);
}

/** Pulls a JSON array of strings out of a model reply, tolerating code fences and extra text. */
function parseInsightList(text) {
  const candidates = [text, text.match(/\{[\s\S]*\}/)?.[0], text.match(/\[[\s\S]*\]/)?.[0]].filter(Boolean);
  for (const c of candidates) {
    try {
      const parsed = JSON.parse(c);
      const list = Array.isArray(parsed) ? parsed : parsed.insights;
      if (Array.isArray(list) && list.length) return list.map(String).filter(Boolean).slice(0, 4);
    } catch {
      /* try the next candidate */
    }
  }
  return null;
}

/** Returns { insights: string[], source: 'ai' | 'rules' }. */
async function generateInsights(childId, language) {
  const summary = await getGameSummary(childId);
  if (provider.isConfigured()) {
    const isAr = language === 'ar';
    try {
      const reply = await provider.complete([
        {
          role: 'system',
          content: isAr
            ? 'أنت مساعد داعم يساعد الأخصائيين وأولياء الأمور على فهم تقدم طفل مصاب بالتوحد في ألعاب تعليمية. لا تقدم تشخيصاً طبياً.'
            : 'You are a supportive assistant helping therapists and parents understand the progress of an autistic child in educational games. Never give a medical diagnosis.',
        },
        {
          role: 'user',
          content: isAr
            ? `بيانات اللعب:\n${describeSummary(summary, 'ar')}\n\nقدّم من 2 إلى 4 ملاحظات أو اقتراحات قصيرة ومشجعة ومحددة باللغة العربية. أجب بـ JSON فقط بالشكل {"insights": ["...", "..."]}.`
            : `Game data:\n${describeSummary(summary, 'en')}\n\nGive 2-4 short, encouraging, specific observations or suggestions. Reply with JSON only: {"insights": ["...", "..."]}.`,
        },
      ]);
      const list = parseInsightList(reply);
      if (list) return { insights: list, source: 'ai' };
      console.warn('AI reply was not a JSON list; using rule-based insights');
    } catch (err) {
      console.warn(`AI provider failed (${err.message}); using rule-based insights`);
    }
  }
  return { insights: ruleBasedInsights(summary, language), source: 'rules' };
}

async function chat(childId, message, language) {
  const isAr = language === 'ar';
  if (!provider.isConfigured()) {
    const err = new Error(
      isAr ? 'المساعد الذكي غير مفعّل على هذا الخادم.' : 'The AI assistant is not enabled on this server.'
    );
    err.status = 503;
    err.expose = true;
    throw err;
  }
  const summary = await getGameSummary(childId);
  try {
    return await provider.complete([
      {
        role: 'system',
        content: isAr
          ? `أنت مساعد داعم لأولياء أمور الأطفال المصابين بالتوحد. هذه بيانات لعب الطفل:\n${describeSummary(summary, 'ar')}\nأجب باللغة العربية فقط وباختصار. لا تقدم تشخيصاً طبياً وانصح بمراجعة الأخصائي عند الحاجة.`
          : `You are a supportive assistant for parents of autistic children. The child's game data:\n${describeSummary(summary, 'en')}\nAnswer briefly in English. Never give a medical diagnosis; suggest consulting the therapist when appropriate.`,
      },
      { role: 'user', content: message },
    ]);
  } catch (err) {
    console.error('AI chat failed:', err.message);
    const e = new Error(isAr ? 'المساعد الذكي غير متاح حالياً. حاول لاحقاً.' : 'The AI assistant is unavailable right now. Please try again later.');
    e.status = 502;
    e.expose = true;
    throw e;
  }
}

module.exports = { getGameSummary, generateInsights, chat, ruleBasedInsights };
