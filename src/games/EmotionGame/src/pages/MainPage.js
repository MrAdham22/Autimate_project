import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { useFonts, Fredoka_400Regular, Fredoka_700Bold } from '@expo-google-fonts/fredoka';

const LANG_LABELS = {
  en: 'EN',
  ar: 'AR',
};

const GAME_TITLE = {
  en: 'Match the Emotion',
  ar: 'طابق المشاعر',
};

const START_LABEL = {
  en: 'Start Game',
  ar: 'ابدأ اللعب',
};

const MainPage = ({ navigation }) => {
  const [lang, setLang] = useState('ar');
  const [fontsLoaded] = useFonts({
    Fredoka_400Regular,
    Fredoka_700Bold,
  });
  if (!fontsLoaded) return null;
  return (
    <View style={styles.mainPage}>
      <TouchableOpacity
        style={styles.langToggle}
        onPress={() => setLang(lang === 'en' ? 'ar' : 'en')}
      >
        <Text style={[styles.langToggleText, { fontFamily: 'Fredoka_700Bold' }]}>{LANG_LABELS[lang]} | {LANG_LABELS[lang === 'en' ? 'ar' : 'en']}</Text>
      </TouchableOpacity>
      <Image source={require('../../assets/images/heart_character.png')} style={styles.heartImg} />
      <Text style={styles.title}>{GAME_TITLE[lang]}</Text>
      <TouchableOpacity style={styles.playBtn} onPress={() => navigation.navigate('GamePage', { lang })}>
        <Text style={styles.playBtnText}>{START_LABEL[lang]}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  mainPage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    backgroundColor: '#fff9c4',
    padding: 20,
  },
  langToggle: {
    position: 'absolute',
    top: 32,
    right: 24,
    backgroundColor: '#e0f7fa',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 18,
    zIndex: 10,
    elevation: 2,
  },
  langToggleText: {
    fontSize: 18,
    color: '#00796b',
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  heartImg: {
    width: 330,
    height: 330,
    marginTop: 80,
    marginBottom: 32,
    alignSelf: 'center',
    resizeMode: 'contain',
  },
  title: {
    fontSize: 50,
    lineHeight: 60,
    color: '#3d2c19',
    marginBottom: 40,
    fontFamily: 'Fredoka_700Bold',
    textAlign: 'center',
  },
  playBtn: {
    backgroundColor: '#4dd0b0',
    borderRadius: 40,
    width: 300,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 40,
  },
  playBtnText: {
    color: '#fffde7',
    fontSize: 28,
    fontFamily: 'Fredoka_700Bold',
    textAlign: 'center',
  },
});

export default MainPage;
