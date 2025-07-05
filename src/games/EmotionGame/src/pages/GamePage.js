import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, Dimensions } from 'react-native';
import emotions from '../data/emotions';
import { Audio } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';

const EMOTION_LABELS = {
  happy: { en: 'Joy', ar: 'فرح' },
  sad: { en: 'Sad', ar: 'حزن' },
  angry: { en: 'Angry', ar: 'غضب' },
  scared: { en: 'Scared', ar: 'خوف' },
  love: { en: 'Love', ar: 'حب' },
};

const FEEDBACK = {
  correct: { en: '✔️ Good Job!', ar: '✔️ أحسنت!' },
  wrong: { en: '❌ Try Again', ar: '❌ حاول مرة أخرى' },
  score: { en: 'Well done!', ar: 'أحسنت!' },
};

const BUTTONS = {
  playAgain: { en: 'Play Again', ar: 'العب مرة أخرى' },
  back: { en: 'Back to Child Portal', ar: 'العودة إلى بوابة الطفل' },
};

const QUESTION = {
  en: 'What does this face feel?',
  ar: 'بما يشعر هذا الوجه؟',
};

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const FACE_SIZE = Math.min(210, Math.floor((SCREEN_WIDTH - 80) / 2), Math.floor((SCREEN_HEIGHT - 300) / 2));

function getRandom(arr, n) {
  const shuffled = arr.slice().sort(() => 0.5 - Math.random());
  return shuffled.slice(0, n);
}

async function saveEmotionSession(correctAnswers, incorrectAnswers) {
  try {
    const childDataRaw = await AsyncStorage.getItem('childData');
    const childData = childDataRaw ? JSON.parse(childDataRaw) : null;
    const childId = childData?.childId;
    if (childId) {
      // Save to backend
      await fetch('http://192.168.1.64:3000/api/gamesession', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ChildID: childId,
          GameID: 2, // 2 = emotions
          PlayDate: new Date().toISOString(),
          CorrectAnswers: correctAnswers,
          IncorrectAnswers: incorrectAnswers,
        }),
      });
    } else {
      // Fallback: save locally
      const sessionsRaw = await AsyncStorage.getItem('gameSessions');
      let sessions = sessionsRaw ? JSON.parse(sessionsRaw) : [];
      let emotionSessions = sessions.find(g => g.id === 'emotions');
      if (!emotionSessions) {
        emotionSessions = { id: 'emotions', sessions: [] };
        sessions.push(emotionSessions);
      }
      emotionSessions.sessions.push({
        correctAnswers,
        incorrectAnswers,
        date: new Date().toISOString(),
      });
      await AsyncStorage.setItem('gameSessions', JSON.stringify(sessions));
    }
    console.log('Saved emotion session');
  } catch (e) {
    console.error('Failed to save emotion session', e);
  }
}

const GamePage = ({ route, navigation }) => {
  const lang = route?.params?.lang || 'ar';
  const [step, setStep] = useState(0); // 0: round1, 1: round2, 2: round3, 3: score
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [roundData, setRoundData] = useState([]);
  const [multiFaceTarget, setMultiFaceTarget] = useState(null);
  const [multiFaceChoices, setMultiFaceChoices] = useState([]);
  const [multiFaceAnswer, setMultiFaceAnswer] = useState(null);
  const [scoreSaved, setScoreSaved] = useState(false);
  const [gameKey, setGameKey] = useState(0);

  // Prepare rounds on mount or language change
  useEffect(() => {
    // Filter emotions by language
    const ems = emotions.filter(e => e.language.toLowerCase() === (lang === 'ar' ? 'arabic' : 'english'));
    // Pick 3 unique emotions for rounds
    const uniqueEmotions = Array.from(new Set(ems.map(e => e.emotion)));
    const chosenEmotions = getRandom(uniqueEmotions, 3);
    // For rounds 1 & 2, pick a random image for each emotion
    const round1 = getRandom(ems.filter(e => e.emotion === chosenEmotions[0]), 1)[0];
    const round2 = getRandom(ems.filter(e => e.emotion === chosenEmotions[1]), 1)[0];
    // For round 3, pick 3-4 random faces (one must be the target)
    const round3Emotions = getRandom(uniqueEmotions, 4);
    const round3Faces = round3Emotions.map(em => getRandom(ems.filter(e => e.emotion === em), 1)[0]);
    const targetIdx = Math.floor(Math.random() * round3Faces.length);
    setRoundData([
      { face: round1, choices: getRandom(uniqueEmotions, 3) },
      { face: round2, choices: getRandom(uniqueEmotions, 3) },
    ]);
    setMultiFaceChoices(round3Faces);
    setMultiFaceTarget(round3Faces[targetIdx].emotion);
    setMultiFaceAnswer(round3Faces[targetIdx]);
    setStep(0);
    setScore(0);
    setFeedback('');
  }, [lang, gameKey]);

  // Play audio helper
  const playSound = async (sound) => {
    try {
      const { sound: s } = await Audio.Sound.createAsync(sound);
      await s.playAsync();
    } catch (e) {}
  };

  // Handle answer for rounds 1 & 2
  const handleChoice = async (choice, roundIdx) => {
    const correct = choice === roundData[roundIdx].face.emotion;
    setFeedback(correct ? FEEDBACK.correct[lang] : FEEDBACK.wrong[lang]);
    if (correct) setScore(s => s + 1);
    setTimeout(() => {
      setFeedback('');
      setStep(step + 1);
    }, 1200);
  };

  // Handle answer for round 3
  const handleMultiFace = async (face) => {
    const correct = face.emotion === multiFaceTarget;
    setFeedback(correct ? FEEDBACK.correct[lang] : FEEDBACK.wrong[lang]);
    await playSound(face.sound);
    if (correct) setScore(s => s + 1);
      setTimeout(() => {
        setFeedback('');
      setStep(3);
    }, 1200);
  };

  // Play again
  const handlePlayAgain = () => {
    setStep(0);
    setScore(0);
    setFeedback('');
    setRoundData([]);
    setMultiFaceChoices([]);
    setMultiFaceTarget(null);
    setMultiFaceAnswer(null);
    setScoreSaved(false);
    setGameKey(k => k + 1);
  };

  // In the score screen, before returning the score UI, call saveEmotionSession if step === 3 and score hasn't been saved yet
  useEffect(() => {
    if (step === 3 && !scoreSaved) {
      saveEmotionSession(score, 3 - score);
      setScoreSaved(true);
    }
  }, [step, scoreSaved, score]);

  // UI for rounds
  if (step < 2 && roundData.length) {
    const round = roundData[step];
    // Always 4 different choices
    let allEmotions = Object.keys(EMOTION_LABELS);
    let choicesSet = new Set([round.face.emotion]);
    while (choicesSet.size < 4) {
      const random = allEmotions[Math.floor(Math.random() * allEmotions.length)];
      choicesSet.add(random);
    }
    const choices = Array.from(choicesSet).map(e => ({
      key: e,
      label: EMOTION_LABELS[e][lang],
    }));
    // Shuffle choices
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [choices[i], choices[j]] = [choices[j], choices[i]];
    }
    // 2x2 grid
    const row1 = choices.slice(0, 2);
    const row2 = choices.slice(2, 4);
    return (
      <View style={styles.gamePage}>
        <TouchableOpacity onPress={() => playSound(round.face.sound)} activeOpacity={0.7}>
          <Image source={round.face.image} style={styles.faceImgXXLarge} />
        </TouchableOpacity>
        <Text style={styles.questionText}>{QUESTION[lang]}</Text>
        <View style={styles.choicesGrid2x2}>
          <View style={styles.choicesRow}>
            {row1.map(choice => (
              <TouchableOpacity
                key={choice.key}
                style={styles.choiceBtn}
                onPress={() => handleChoice(choice.key, step)}
              >
                <Text style={styles.choiceBtnText}>{choice.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.choicesRow}>
            {row2.map(choice => (
              <TouchableOpacity
                key={choice.key}
                style={styles.choiceBtn}
                onPress={() => handleChoice(choice.key, step)}
              >
                <Text style={styles.choiceBtnText}>{choice.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <Text style={styles.feedbackMsg}>{feedback}</Text>
      </View>
    );
  }

  // Multi-face challenge (round 3)
  if (step === 2 && multiFaceChoices.length) {
    // 2x2 grid for faces
    const row1 = multiFaceChoices.slice(0, 2);
    const row2 = multiFaceChoices.slice(2, 4);
  return (
      <View style={styles.gamePage}>
        <View style={styles.targetLabelWrapper}>
          <Text style={styles.targetLabel}>{lang === 'en' ? 'Choose:' : 'اختر:'} {EMOTION_LABELS[multiFaceTarget][lang]}</Text>
        </View>
        <View style={styles.facesGrid2x2}>
          <View style={[styles.facesRow, { marginTop: 0 }]}>
            {row1.map((face, idx) => (
              <TouchableOpacity key={idx} onPress={() => handleMultiFace(face)} style={styles.faceGridItemCentered}>
                <Image source={face.image} style={face.emotion === multiFaceTarget ? styles.faceImgMultiLarge : styles.faceImgMultiXLarge} />
              </TouchableOpacity>
            ))}
          </View>
          <View style={[styles.facesRow, { marginTop: 30 }]}>
            {row2.map((face, idx) => (
              <TouchableOpacity key={idx} onPress={() => handleMultiFace(face)} style={styles.faceGridItemCentered}>
                <Image source={face.image} style={face.emotion === multiFaceTarget ? styles.faceImgMultiLarge : styles.faceImgMultiXLarge} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <Text style={styles.feedbackMsg}>{feedback}</Text>
      </View>
    );
  }

  // Score screen
  if (step === 3) {
    return (
      <View style={styles.gamePage}>
        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center', width: '100%'}}>
          <Text style={styles.scoreTitle}>{FEEDBACK.score[lang]}</Text>
          <Text style={styles.scoreValue}>{score} / 3</Text>
        </View>
        <View style={styles.scoreBtnsStacked}>
          <TouchableOpacity style={styles.scoreBtn} onPress={handlePlayAgain}>
            <Text style={styles.scoreBtnText}>{BUTTONS.playAgain[lang]}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.scoreBtn} onPress={() => navigation.navigate('Games')}>
            <Text style={styles.scoreBtnText}>{BUTTONS.back[lang]}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Loading state
  return <View style={styles.gamePage}><Text>...</Text></View>;
};

const styles = StyleSheet.create({
  gamePage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    backgroundColor: '#fff9c4',
    padding: 20,
    paddingTop: 40,
  },
  faceImgXXLarge: {
    width: 400,
    height: 400,
    marginBottom: 8,
    resizeMode: 'contain',
    alignSelf: 'center',
  },
  questionText: {
    fontSize: 24,
    color: '#3d2c19',
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
    alignSelf: 'center',
  },
  choicesRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    flexWrap: 'nowrap',
    width: '100%',
  },
  choicesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    width: '100%',
  },
  choiceBtn: {
    backgroundColor: '#ffe082',
    borderRadius: 30,
    paddingVertical: 18,
    paddingHorizontal: 36,
    marginHorizontal: 12,
    marginBottom: 8,
    elevation: 2,
    minWidth: 110,
  },
  choiceBtnText: {
    color: '#3d2c19',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  faceImgSmall: {
    width: 100,
    height: 100,
    margin: 18,
    borderRadius: 20,
    resizeMode: 'contain',
  },
  feedbackMsg: {
    fontSize: 20,
    marginTop: 18,
    color: '#00b894',
    minHeight: 32,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  targetLabel: {
    fontSize: 26,
    color: '#3d2c19',
    fontWeight: 'bold',
    marginBottom: 18,
    textAlign: 'center',
  },
  facesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: 24,
  },
  scoreTitle: {
    fontSize: 32,
    color: '#3d2c19',
    fontWeight: 'bold',
    marginBottom: 18,
    textAlign: 'center',
  },
  scoreValue: {
    fontSize: 40,
    color: '#4dd0b0',
    fontWeight: 'bold',
    marginBottom: 32,
    textAlign: 'center',
  },
  scoreBtnsWrapper: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
    gap: 18,
  },
  scoreBtn: {
    backgroundColor: '#4dd0b0',
    borderRadius: 30,
    paddingVertical: 16,
    paddingHorizontal: 32,
    marginHorizontal: 10,
  },
  scoreBtnText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  facesGridCentered: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    marginTop: 32,
    marginBottom: 32,
    alignSelf: 'center',
  },
  faceImgMultiLarge: {
    width: FACE_SIZE,
    height: FACE_SIZE,
    margin: 0,
    borderRadius: FACE_SIZE / 4,
    resizeMode: 'contain',
    alignSelf: 'center',
  },
  targetLabelWrapper: {
    width: '100%',
    alignItems: 'center',
    marginTop: 32,
    marginBottom: 0,
  },
  facesGridStacked: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginTop: 12,
    marginBottom: 24,
  },
  faceGridItemCentered: {
    alignItems: 'center',
    marginVertical: 6,
  },
  scoreBtnsWrapperFixed: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 60,
    gap: 18,
  },
  choicesGrid2x2: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 24,
  },
  facesGrid2x2: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    marginBottom: 24,
    flexDirection: 'column',
  },
  facesRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    marginBottom: 0,
  },
  scoreBtnsStacked: {
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
    gap: 18,
  },
  faceImgMultiXLarge: {
    width: FACE_SIZE,
    height: FACE_SIZE,
    margin: 0,
    borderRadius: FACE_SIZE / 4,
    resizeMode: 'contain',
    alignSelf: 'center',
  },
});

export default GamePage;
