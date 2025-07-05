const express = require('express');
const mysql = require('mysql2/promise');
const OpenAI = require('openai');
require('dotenv').config();

const app = express();
app.use(express.json());

// MySQL connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Helper function to get game data for a user
async function getUserGameData(userId) {
  const connection = await pool.getConnection();
  try {
    // Get emotion game data
    const [emotionData] = await connection.execute(
      `SELECT 
        COUNT(*) as total_plays,
        AVG(CorrectAnswers) as avg_correct,
        MAX(PlayDate) as last_played
       FROM gamesession 
       WHERE ChildID = ? AND GameID = 2
       GROUP BY ChildID`,
      [userId]
    );

    // Get routine game data
    const [routineData] = await connection.execute(
      `SELECT 
        COUNT(*) as total_plays,
        AVG(CorrectAnswers) as avg_correct,
        MAX(PlayDate) as last_played
       FROM gamesession 
       WHERE ChildID = ? AND GameID = 1
       GROUP BY ChildID`,
      [userId]
    );

    // Get memory game data
    const [memoryData] = await connection.execute(
      `SELECT 
        COUNT(*) as total_plays,
        AVG(CorrectAnswers) as avg_correct,
        MAX(PlayDate) as last_played
       FROM gamesession 
       WHERE ChildID = ? AND GameID = 3
       GROUP BY ChildID`,
      [userId]
    );

    return {
      emotion: emotionData[0] || { total_plays: 0, avg_correct: 0, last_played: null },
      routine: routineData[0] || { total_plays: 0, avg_correct: 0, last_played: null },
      memory: memoryData[0] || { total_plays: 0, avg_correct: 0, last_played: null }
    };
  } finally {
    connection.release();
  }
}

// Helper function to generate AI insights (bilingual)
async function generateInsights(gameData, language = 'en') {
  let prompt;
  if (language === 'ar') {
    prompt = `كمساعد ذكي للآباء، حلل بيانات تقدم الطفل في الألعاب التالية وقدم 2-3 نصائح أو ملاحظات مشجعة باللغة العربية:\n\nلعبة المشاعر: ${gameData.emotion.total_plays} مرات لعب، متوسط الإجابات الصحيحة ${gameData.emotion.avg_correct}%\nلعبة الروتين: ${gameData.routine.total_plays} مرات لعب، متوسط الإجابات الصحيحة ${gameData.routine.avg_correct}%\nلعبة الذاكرة: ${gameData.memory.total_plays} مرات لعب، متوسط الإجابات الصحيحة ${gameData.memory.avg_correct}%\n\nاكتب كل نصيحة أو ملاحظة كسطر منفصل في مصفوفة JSON.`;
  } else {
    prompt = `As an AI assistant for parents of autistic children, analyze this game progress data and provide 2-3 specific, encouraging insights and suggestions:\n\nEmotion Game: ${gameData.emotion.total_plays} plays, ${gameData.emotion.avg_correct}% correct\nRoutine Game: ${gameData.routine.total_plays} plays, ${gameData.routine.avg_correct}% correct\nMemory Game: ${gameData.memory.total_plays} plays, ${gameData.memory.avg_correct}% correct\n\nFormat the response as a JSON array of strings, each containing one insight or suggestion.`;
  }

  const completion = await openai.chat.completions.create({
    model: "gpt-3.5-turbo",
    messages: [
      {
        role: "system",
        content: language === 'ar'
          ? "أنت مساعد ذكي داعم للآباء لمساعدتهم على فهم تقدم أطفالهم في الألعاب التعليمية."
          : "You are a supportive AI assistant helping parents of autistic children understand their child's progress in educational games."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    temperature: 0.7,
    max_tokens: 500
  });

  try {
    return JSON.parse(completion.choices[0].message.content);
  } catch (e) {
    return [language === 'ar' ? "تعذر توليد النصائح حالياً. حاول مرة أخرى لاحقاً." : "Unable to generate insights at this time. Please try again later."];
  }
}

// API endpoint for insights (now supports language)
app.get('/api/insights/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const language = req.query.language || 'en';
    // Get game data
    const gameData = await getUserGameData(userId);
    // Generate insights
    const insights = await generateInsights(gameData, language);
    // Store insights in database
    const connection = await pool.getConnection();
    try {
      await connection.execute(
        `INSERT INTO insights (ChildID, Insights, CreatedAt) 
         VALUES (?, ?, NOW())`,
        [userId, JSON.stringify(insights)]
      );
    } finally {
      connection.release();
    }
    res.json({ insights });
  } catch (error) {
    console.error('Error generating insights:', error);
    res.status(500).json({ error: 'Failed to generate insights' });
  }
});

// API endpoint for chat (bilingual, context-aware)
app.post('/api/chat/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { message, language } = req.body;
    // Get game data
    const gameData = await getUserGameData(userId);
    // Prepare context for the AI
    let context;
    if (language === 'ar') {
      context = `بيانات تقدم الطفل في الألعاب:\n- لعبة المشاعر: ${gameData.emotion.total_plays} مرات لعب، متوسط الإجابات الصحيحة ${gameData.emotion.avg_correct}%\n- لعبة الروتين: ${gameData.routine.total_plays} مرات لعب، متوسط الإجابات الصحيحة ${gameData.routine.avg_correct}%\n- لعبة الذاكرة: ${gameData.memory.total_plays} مرات لعب، متوسط الإجابات الصحيحة ${gameData.memory.avg_correct}%\n\nالرجاء الرد على أسئلة الوالدين أو تقديم نصائح بناءً على هذه البيانات باللغة العربية فقط.`;
    } else {
      context = `Child's game progress data:\n- Emotion Game: ${gameData.emotion.total_plays} plays, ${gameData.emotion.avg_correct}% correct\n- Routine Game: ${gameData.routine.total_plays} plays, ${gameData.routine.avg_correct}% correct\n- Memory Game: ${gameData.memory.total_plays} plays, ${gameData.memory.avg_correct}% correct\n\nPlease answer the parent's questions or provide advice based on this data in English only.`;
    }
    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: context
        },
        {
          role: "user",
          content: message
        }
      ],
      temperature: 0.7,
      max_tokens: 500
    });
    const response = completion.choices[0].message.content;
    res.json({ response });
  } catch (error) {
    console.error('Error in chat endpoint:', error);
    res.status(500).json({ response: 'Sorry, I encountered an error. Please try again.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
}); 