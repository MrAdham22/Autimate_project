const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const gameSessionRoutes = require('./routes/gameSessionRoutes');
const therapistsRoutes = require('./routes/therapists');
const appointmentsRoutes = require('./routes/appointments');
const axios = require('axios');
const pool = require('./config/database');

// Load environment variables
dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/gamesession', gameSessionRoutes);
app.use('/api/therapists', therapistsRoutes);
app.use('/api/appointments', appointmentsRoutes);

// In-memory storage for insights
const insightsStore = new Map(); // { childId: { [language]: { insights, isApproved, createdAt } } }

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

  try {
    const response = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: 'llama3-70b-8192',
        messages: [
          {
            role: 'system',
            content: language === 'ar'
              ? 'أنت مساعد ذكي داعم للآباء لمساعدتهم على فهم تقدم أطفالهم في الألعاب التعليمية.'
              : "You are a supportive AI assistant helping parents of autistic children understand their child's progress in educational games."
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 500
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );
    try {
      return JSON.parse(response.data.choices[0].message.content);
    } catch (e) {
      const raw = response.data.choices[0].message.content;
      console.warn('Groq returned non-JSON, using raw text:', raw);
      return [raw];
    }
  } catch (e) {
    console.error('Groq API error:', e?.response?.data || e.message || e);
    return [language === 'ar' ? "تعذر توليد النصائح حالياً. حاول مرة أخرى لاحقاً." : "Unable to generate insights at this time. Please try again later."];
  }
}

// API endpoint for insights (now supports language and approval status)
app.get('/api/insights/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const language = req.query.language || 'en';
    const isTherapist = req.query.isTherapist === 'true';

    // Get stored insights for this child and language
    const childInsights = insightsStore.get(userId) || {};
    const storedInsights = childInsights[language];
    
    if (storedInsights) {
      // If therapist view, return all insights
      if (isTherapist) {
        res.json({ 
          insights: storedInsights.insights,
          isApproved: storedInsights.isApproved,
          insightId: userId
        });
        return;
      }
      // If parent view, only return approved insights
      else if (storedInsights.isApproved) {
        res.json({ insights: storedInsights.insights });
        return;
      } else {
        // Not approved, do not return anything
        res.status(404).json({});
        return;
      }
    }

    // If no insights exist
    if (isTherapist) {
      // Generate new insights for therapist only
    const gameData = await getUserGameData(userId);
    const insights = await generateInsights(gameData, language);
      const newChildInsights = { ...childInsights };
      newChildInsights[language] = {
        insights,
        isApproved: false,
        createdAt: new Date()
      };
      insightsStore.set(userId, newChildInsights);
      res.json({ 
        insights,
        isApproved: false,
        insightId: userId
      });
      return;
    } else {
      // Parent: do not generate, just return nothing
      res.status(404).json({});
      return;
    }
  } catch (error) {
    console.error('Error generating insights:', error);
    res.status(500).json({ error: 'Failed to generate insights' });
  }
});

// New endpoint to approve insights
app.post('/api/insights/:insightId/approve', async (req, res) => {
  try {
    const { insightId } = req.params;
    const { language = 'en' } = req.body || {};
    const childInsights = insightsStore.get(insightId) || {};
    let storedInsights = childInsights[language];
    if (!storedInsights) {
      // Try to generate insights if missing
      const gameData = await getUserGameData(insightId);
      const insights = await generateInsights(gameData, language);
      storedInsights = { insights, isApproved: false, createdAt: new Date() };
      childInsights[language] = storedInsights;
      insightsStore.set(insightId, childInsights);
    }
    storedInsights.isApproved = true;
    childInsights[language] = storedInsights;
    insightsStore.set(insightId, childInsights);
    res.json({ success: true });
  } catch (error) {
    console.error('Error approving insights:', error);
    res.status(500).json({ error: 'Failed to approve insights' });
  }
});

// New endpoint to reject insights and generate new ones
app.post('/api/insights/:insightId/reject', async (req, res) => {
  try {
    const { insightId } = req.params;
    const { language = 'en' } = req.body || {};
    // Always generate new insights
    const gameData = await getUserGameData(insightId);
    const insights = await generateInsights(gameData, language || 'en');
    const childInsights = insightsStore.get(insightId) || {};
    childInsights[language] = {
      insights,
      isApproved: false,
      createdAt: new Date()
    };
    insightsStore.set(insightId, childInsights);
    res.json({ insights, insightId });
  } catch (error) {
    console.error('Error rejecting insights:', error);
    res.status(500).json({ error: 'Failed to reject insights' });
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
    const groqRes = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: 'llama3-70b-8192',
        messages: [
          {
            role: 'system',
            content: context
          },
          {
            role: 'user',
            content: message
          }
        ],
        temperature: 0.7,
        max_tokens: 500
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );
    const response = groqRes.data.choices[0].message.content;
    res.json({ response });
  } catch (error) {
    console.error('Error in chat endpoint:', error);
    res.status(500).json({ response: 'Sorry, I encountered an error. Please try again.' });
  }
});

// Endpoint to get all children (for therapist portal)
app.get('/api/children', async (req, res) => {
  try {
    const connection = await pool.getConnection();
    const [children] = await connection.query('SELECT * FROM child');
    connection.release();
    res.json({ children });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching children', error: error.message });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
}); 