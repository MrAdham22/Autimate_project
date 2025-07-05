import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  SafeAreaView,
  Alert,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Audio } from 'expo-av';
import { PanGestureHandler, State } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedGestureHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import * as FileSystem from 'expo-file-system';
import { Ionicons } from '@expo/vector-icons';
import * as ScreenOrientation from 'expo-screen-orientation';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Routine definitions for menu and asset folder mapping
const routines = [
  {
    key: 'morning_routine',
    label: 'Morning',
    button: require('./assets/morning_routin_button.png'),
    steps: [
      { name: 'wake_up', label: 'Wake Up' },
      { name: 'brush_teeth', label: 'Brush Teeth' },
      { name: 'breakfast', label: 'Breakfast' },
    ],
  },
  {
    key: 'school_routine',
    label: 'School',
    button: require('./assets/school_routin_button.png'),
    steps: [
      { name: 'go_to_school', label: 'Go to School' },
      { name: 'take_classes', label: 'Take Classes' },
      { name: 'have_lunch', label: 'Have Lunch' },
      { name: 'play_with_friends', label: 'Play with Friends' },
    ],
  },
  {
    key: 'back_home_routine',
    label: 'Back Home',
    button: require('./assets/home_routine_button.png'),
    steps: [
      { name: 'get_dressed', label: 'Get Dressed' },
      { name: 'have_dinner', label: 'Have Dinner' },
      { name: 'homework', label: 'Homework' },
    ],
  },
  {
    key: 'night_routine',
    label: 'Night',
    button: require('./assets/night_routine_button.png'),
    steps: [
      { name: 'homework', label: 'Homework' },
      { name: 'brush_teeth', label: 'Brush Teeth' },
      { name: 'go_to_bed', label: 'Go to Bed' },
    ],
  },
];

// Asset mapping for all routine images and audio
const routineAssets = {
  morning_routine: {
    wake_up: {
      image: require('./assets/morning_routine/1.wake_up.png'),
      audio: require('./assets/morning_routine/1.wake_up_audio.mp3'),
    },
    brush_teeth: {
      image: require('./assets/morning_routine/2.brush_teeth.png'),
      audio: require('./assets/morning_routine/2.brush_audio.mp3'),
    },
    breakfast: {
      image: require('./assets/morning_routine/3.breakfast.png'),
      audio: require('./assets/morning_routine/3.breakfast_audio.mp3'),
    },
  },
  school_routine: {
    go_to_school: {
      image: require('./assets/school_routine/1.go_to_school.png'),
      audio: require('./assets/school_routine/1.go_to_school_audio.mp3'),
    },
    take_classes: {
      image: require('./assets/school_routine/2.take_classes.png'),
      audio: require('./assets/school_routine/2.take_calsses_audio.mp3'),
    },
    have_lunch: {
      image: require('./assets/school_routine/3.have_lunch.png'),
      audio: require('./assets/school_routine/3.have_lunch_audio.mp3'),
    },
    play_with_friends: {
      image: require('./assets/school_routine/4.play_with_friends.png'),
      audio: require('./assets/school_routine/4.play_with_friends_audio.mp3'),
    },
  },
  back_home_routine: {
    get_dressed: {
      image: require('./assets/back_home_routine/1.get_dressed.png'),
      audio: require('./assets/back_home_routine/1.get_dressed_audio.mp3'),
    },
    have_dinner: {
      image: require('./assets/back_home_routine/2.have_dinner.png'),
      audio: require('./assets/back_home_routine/2.have_dinner_audio.mp3'),
    },
    homework: {
      image: require('./assets/back_home_routine/3.homework.png'),
      audio: require('./assets/back_home_routine/3.homework_audio.mp3'),
    },
  },
  night_routine: {
    homework: {
      image: require('./assets/night_routine/1.homework.png'),
      audio: require('./assets/night_routine/1.homework_audio.mp3'),
    },
    brush_teeth: {
      image: require('./assets/night_routine/2.brush_teeth.png'),
      audio: require('./assets/night_routine/2.brush_audio.mp3'),
    },
    go_to_bed: {
      image: require('./assets/night_routine/3.go_to_bed.png'),
      audio: require('./assets/night_routine/3.go_to_bed_audio.mp3'),
    },
  },
};

function getStepAsset(routineKey, stepIndex, type) {
  const step = routines.find(r => r.key === routineKey).steps[stepIndex];
  return type === 'image' 
    ? routineAssets[routineKey][step.name].image 
    : routineAssets[routineKey][step.name].audio;
}

const { width, height } = Dimensions.get('window');

// Move these constants here so they are available for styles
const MAX_IMAGE_WIDTH = width / 3.2;
const MAX_IMAGE_HEIGHT = width / 4.5;
const DROP_ZONE_MARGIN = 12;

const GAME_ID_MAP = {
  routine: 1,
  emotions: 2,
  patterns: 3,
  sounds: 4,
};

const RoutineGame = ({ navigation }) => {
  const [gameState, setGameState] = useState('menu'); // menu, learning, practice
  const [selectedRoutine, setSelectedRoutine] = useState(null); // routine key
  const [currentStep, setCurrentStep] = useState(0); // step index
  const [sound, setSound] = useState();
  const [practiceOrder, setPracticeOrder] = useState([]); // shuffled step indices
  const [userOrder, setUserOrder] = useState([]); // user drag-and-drop order (indices)
  const [score, setScore] = useState(0);
  const [recording, setRecording] = useState();
  const [isRecording, setIsRecording] = useState(false);
  const [customAudio, setCustomAudio] = useState({});
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedImageIdx, setSelectedImageIdx] = useState(null); // <-- move here

  // Initialize practice mode
  const startPracticeMode = () => {
    const activities = [...routineSets[currentSet]];
    // Shuffle activities
    for (let i = activities.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [activities[i], activities[j]] = [activities[j], activities[i]];
    }
    setPracticeActivities(activities);
    setDroppedActivities([]);
    setGameState('practice');
  };

  // Check if activities are in correct order
  const checkOrder = () => {
    const correctOrder = routineSets[currentSet];
    const isCorrect = droppedActivities.every(
      (activity, index) => activity.id === correctOrder[index].id
    );
    
    if (isCorrect) {
      setScore(score + 1);
      saveRoutineSession(correctOrder.length, 0); // Save session with all correct if correct order
      Alert.alert(
        'Great job!',
        'You arranged the activities in the correct order!',
        [
          {
            text: 'Next Set',
            onPress: () => {
              if (currentSet < 4) {
                setCurrentSet(currentSet + 1);
                startPracticeMode();
              } else {
                navigation.navigate('Score', { score });
              }
            },
          },
        ]
      );
    } else {
      Alert.alert('Try Again', 'The order is not quite right. Keep trying!');
    }
  };

  // Initialize recording
  async function startRecording() {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(recording);
      setIsRecording(true);
    } catch (err) {
      console.error('Failed to start recording', err);
      Alert.alert('Error', 'Failed to start recording');
    }
  }

  // Stop recording and save
  async function stopRecording() {
    try {
      setIsRecording(false);
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      
      // Save the recording
      const fileName = `custom_${selectedRoutine}_${currentStep}.m4a`;
      const newUri = `${FileSystem.documentDirectory}${fileName}`;
      await FileSystem.copyAsync({ from: uri, to: newUri });
      
      // Update custom audio state
      setCustomAudio(prev => ({
        ...prev,
        [`${selectedRoutine}_${currentStep}`]: newUri
      }));
      
      setRecording(undefined);
      Alert.alert('Success', 'Voice note saved successfully!');
    } catch (err) {
      console.error('Failed to stop recording', err);
      Alert.alert('Error', 'Failed to save recording');
    }
  }

  // Play or stop custom audio if available, otherwise play default
  async function playOrStopSound(audioFile) {
    try {
      if (sound) {
        await sound.unloadAsync();
        setSound(undefined);
        return; // Stop audio if already playing
      }
      const customAudioKey = `${selectedRoutine}_${currentStep}`;
      if (customAudio[customAudioKey]) {
        const { sound: newSound } = await Audio.Sound.createAsync(
          { uri: customAudio[customAudioKey] }
        );
        setSound(newSound);
        await newSound.playAsync();
      } else {
        if (!audioFile) {
          Alert.alert(
            'Audio Not Available',
            'The audio file for this activity is not available.',
            [{ text: 'OK' }]
          );
          return;
        }
        const { sound: newSound } = await Audio.Sound.createAsync(audioFile);
        setSound(newSound);
        await newSound.playAsync();
      }
    } catch (error) {
      console.log('Error playing sound:', error);
      Alert.alert(
        'Error',
        'There was a problem playing the audio. Please try again.',
        [{ text: 'OK' }]
      );
    }
  }

  // Stop audio when navigating steps
  const handleStepChange = async (newStep) => {
    if (sound) {
      await sound.unloadAsync();
      setSound(undefined);
    }
    setCurrentStep(newStep);
  };

  // Custom back button handler
  const handleBack = async () => {
    if (sound) {
      await sound.unloadAsync();
      setSound(undefined);
    }
    setGameState('menu');
    setSelectedRoutine(null);
  };

  useEffect(() => {
    // Lock to landscape when RoutineGame mounts
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
    return () => {
      // Unlock/reset orientation when leaving RoutineGame
      ScreenOrientation.unlockAsync();
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, []);

  useEffect(() => {
    return sound
      ? () => {
          sound.unloadAsync();
        }
      : undefined;
  }, [sound]);

  // Delete custom recording
  async function deleteCustomRecording() {
    try {
      const customAudioKey = `${selectedRoutine}_${currentStep}`;
      if (customAudio[customAudioKey]) {
        await FileSystem.deleteAsync(customAudio[customAudioKey]);
        setCustomAudio(prev => {
          const newAudio = { ...prev };
          delete newAudio[customAudioKey];
          return newAudio;
        });
        Alert.alert('Success', 'Custom recording deleted');
      }
    } catch (err) {
      console.error('Failed to delete recording', err);
      Alert.alert('Error', 'Failed to delete recording');
    }
  }

  const renderMenu = () => (
    <View style={styles.menuContainer}>
      <Text style={styles.title}>Choose a Routine</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
        {routines.map((routine) => (
          <TouchableOpacity
            key={routine.key}
            style={styles.routineButton}
            onPress={() => {
              setSelectedRoutine(routine.key);
              setCurrentStep(0);
              setGameState('learning');
            }}
          >
            <Image source={routine.button} style={styles.routineIcon} />
            <Text style={styles.routineLabel}>{routine.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderLearningMode = () => {
    if (!selectedRoutine) return null;
    const routine = routines.find(r => r.key === selectedRoutine);
    const stepCount = routine.steps.length;
    return (
      <View style={styles.gameContainerLandscapeFixed}>
        {/* Custom Back Button */}
        <TouchableOpacity style={styles.landscapeBackButton} onPress={handleBack}>
          <Ionicons name="arrow-back" size={48} color="#fff" />
        </TouchableOpacity>
        <View style={styles.landscapeContentFixed}>
          <Image
            source={getStepAsset(selectedRoutine, currentStep, 'image')}
            style={styles.activityImageLearningCustom}
            resizeMode="contain"
          />
          <View style={styles.controlsContainerLandscapeLarge}>
            <TouchableOpacity
              style={styles.controlButtonLandscapeLarge}
              onPress={async () => {
                if (currentStep > 0) {
                  await handleStepChange(currentStep - 1);
                } else {
                  handleBack();
                }
              }}
            >
              <Ionicons name="arrow-back-circle" size={64} color="#4a90e2" />
            </TouchableOpacity>
            <View style={styles.audioControlsLandscapeLarge}>
              <TouchableOpacity
                style={styles.soundButtonLandscapeLarge}
                onPress={() => playOrStopSound(getStepAsset(selectedRoutine, currentStep, 'audio'))}
              >
                <Ionicons name="volume-high" size={64} color="#4a90e2" />
                {customAudio[`${selectedRoutine}_${currentStep}`] && (
                  <View style={styles.customAudioIndicatorLandscape} />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.recordButtonLandscapeLarge, isRecording && styles.recordingButtonLandscape]}
                onPress={isRecording ? stopRecording : startRecording}
              >
                <Ionicons
                  name={isRecording ? "stop-circle" : "mic-circle"}
                  size={64}
                  color={isRecording ? "#ff0000" : "#4a90e2"}
                />
              </TouchableOpacity>
              {customAudio[`${selectedRoutine}_${currentStep}`] && (
                <TouchableOpacity
                  style={styles.deleteButtonLandscape}
                  onPress={() => setShowDeleteConfirm(true)}
                >
                  <Ionicons name="trash" size={48} color="#ff4444" />
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity
              style={styles.controlButtonLandscapeLarge}
              onPress={async () => {
                if (currentStep < stepCount - 1) {
                  await handleStepChange(currentStep + 1);
                } else {
                  // Go to practice mode for this routine
                  const indices = Array.from({ length: stepCount }, (_, i) => i);
                  for (let i = indices.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [indices[i], indices[j]] = [indices[j], indices[i]];
                  }
                  setPracticeOrder(indices);
                  setUserOrder([]);
                  setGameState('practice');
                }
              }}
            >
              <Ionicons name="arrow-forward-circle" size={64} color="#4a90e2" />
            </TouchableOpacity>
          </View>
        </View>
        {showDeleteConfirm && (
          <View style={styles.deleteConfirmOverlay}>
            <View style={styles.deleteConfirmBox}>
              <Text style={styles.deleteConfirmText}>
                Delete custom recording for this activity?
              </Text>
              <View style={styles.deleteConfirmButtons}>
                <TouchableOpacity
                  style={[styles.deleteConfirmButton, styles.cancelButton]}
                  onPress={() => setShowDeleteConfirm(false)}
                >
                  <Text style={styles.deleteConfirmButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.deleteConfirmButton, styles.confirmButton]}
                  onPress={() => {
                    deleteCustomRecording();
                    setShowDeleteConfirm(false);
                  }}
                >
                  <Text style={styles.deleteConfirmButtonText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </View>
    );
  };

  const DraggableActivity = ({ activity, index }) => {
    const translateX = useSharedValue(0);
    const translateY = useSharedValue(0);

    const gestureHandler = useAnimatedGestureHandler({
      onStart: (_, ctx) => {
        ctx.startX = translateX.value;
        ctx.startY = translateY.value;
      },
      onActive: (event, ctx) => {
        translateX.value = ctx.startX + event.translationX;
        translateY.value = ctx.startY + event.translationY;
      },
      onEnd: (event) => {
        const dropZoneY = height * 0.6; // Position of drop zone
        if (event.absoluteY > dropZoneY) {
          runOnJS(setDroppedActivities)([...droppedActivities, activity]);
          runOnJS(setPracticeActivities)(
            practiceActivities.filter((a) => a.id !== activity.id)
          );
        }
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
      },
    });

    const animatedStyle = useAnimatedStyle(() => {
      return {
        transform: [
          { translateX: translateX.value },
          { translateY: translateY.value },
        ],
      };
    });

    return (
      <PanGestureHandler onGestureEvent={gestureHandler}>
        <Animated.View style={[styles.draggableItem, animatedStyle]}>
          <Image
            source={activity.image}
            style={styles.practiceImage}
            resizeMode="contain"
          />
        </Animated.View>
      </PanGestureHandler>
    );
  };

  const renderPracticeMode = () => {
    if (!selectedRoutine) return null;
    const routine = routines.find(r => r.key === selectedRoutine);
    const stepCount = routine.steps.length;
    // Remove useState from here!
    // ... rest of the function remains unchanged, use selectedImageIdx and setSelectedImageIdx from above ...
    // Helper: Remove image from userOrder and return to available
    const removeFromSlot = (slotIdx) => {
      const newOrder = [...userOrder];
      newOrder[slotIdx] = undefined;
      setUserOrder(newOrder);
    };

    // Helper: Place image in slot
    const placeInSlot = (slotIdx, imgIdx) => {
      if (userOrder.includes(imgIdx)) return; // Don't allow duplicate
      const newOrder = [...userOrder];
      newOrder[slotIdx] = imgIdx;
      setUserOrder(newOrder);
      setSelectedImageIdx(null);
    };

    // Helper: Get available images (not placed)
    const availableImages = practiceOrder.filter(i => !userOrder.includes(i));

    return (
      <View style={styles.practiceContainerLandscapeResponsive}>
        <View style={styles.practiceTitleRow}>
          <Text style={styles.practiceTitleLandscapeCustom}>Arrange the steps in order</Text>
        </View>
        {/* Top row: available images */}
        <View style={styles.practiceStepsRowResponsive}>
          {availableImages.map((stepIdx) => (
            <TouchableOpacity
              key={stepIdx}
              onPress={() => setSelectedImageIdx(stepIdx)}
              style={[styles.practiceStepTouchableResponsive, selectedImageIdx === stepIdx && { borderColor: '#4a90e2', borderWidth: 3 }]}
            >
              <Image
                source={getStepAsset(selectedRoutine, stepIdx, 'image')}
                style={styles.practiceStepImageResponsive}
                resizeMode="contain"
              />
            </TouchableOpacity>
          ))}
        </View>
        {/* Drop zones */}
        <View style={styles.practiceDropZoneRowResponsive}>
          {Array.from({ length: stepCount }).map((_, idx) => (
            <View key={idx} style={styles.practiceDropZoneSlotResponsive}>
              <Text style={styles.practiceDropZoneNumber}>{idx + 1}</Text>
              <TouchableOpacity
                style={styles.practiceDropZoneBoxResponsive}
                onPress={() => {
                  if (userOrder[idx] !== undefined) {
                    // Remove image from slot
                    removeFromSlot(idx);
                  } else if (selectedImageIdx !== null) {
                    // Place selected image in slot
                    placeInSlot(idx, selectedImageIdx);
                  }
                }}
                activeOpacity={0.8}
              >
                {userOrder[idx] !== undefined && (
                  <Image
                    source={getStepAsset(selectedRoutine, userOrder[idx], 'image')}
                    style={styles.practiceStepImageResponsive}
                    resizeMode="contain"
                  />
                )}
              </TouchableOpacity>
            </View>
          ))}
        </View>
        {userOrder.filter(x => x !== undefined).length === stepCount && (
          <TouchableOpacity
            style={styles.checkButton}
            onPress={async () => {
              // Check order
              let correct = 0;
              for (let i = 0; i < stepCount; i++) {
                if (userOrder[i] === i) correct++;
              }
              let incorrect = stepCount - correct;
              setScore(correct);
              saveRoutineSession(correct, incorrect); // Save actual results
              // Play game over sound
              try {
                const { sound } = await Audio.Sound.createAsync(require('../EmotionGame/assets/sounds/game_over.mp3'));
                await sound.playAsync();
              } catch (e) { console.log('Failed to play game over sound', e); }
              Alert.alert(
                'Result',
                `You got ${correct} out of ${stepCount} correct!`,
                [
                  {
                    text: 'OK',
                    onPress: () => {
                      setGameState('menu');
                      setSelectedRoutine(null);
                      setCurrentStep(0);
                      setPracticeOrder([]);
                      setUserOrder([]);
                    },
                  },
                ]
              );
            }}
          >
            <LinearGradient
              colors={['#ffbbe5', '#a3c9f4']}
              style={styles.gradientButton}
            >
              <Text style={styles.checkButtonText}>DONE</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#ffbbe5', '#a3c9f4']}
        style={styles.gradient}
      >
        {gameState === 'menu' && renderMenu()}
        {gameState === 'learning' && renderLearningMode()}
        {gameState === 'practice' && renderPracticeMode()}
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  menuContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 40,
  },
  menuButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 40,
    paddingVertical: 20,
    borderRadius: 25,
    marginVertical: 10,
    width: width * 0.8,
    alignItems: 'center',
  },
  menuButtonText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ff69b4',
  },
  gameContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  activityImage: {
    width: width * 0.8,
    height: height * 0.5,
    marginBottom: 20,
  },
  controlsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: width * 0.8,
  },
  controlButton: {
    padding: 10,
  },
  controlIcon: {
    width: 50,
    height: 50,
  },
  soundButton: {
    padding: 10,
  },
  soundIcon: {
    width: 60,
    height: 60,
  },
  practiceArea: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: 20,
  },
  dropZone: {
    height: height * 0.3,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 15,
    margin: 10,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    borderStyle: 'dashed',
  },
  draggableItem: {
    width: width * 0.3,
    height: width * 0.3,
    margin: 5,
    backgroundColor: 'white',
    borderRadius: 10,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  practiceImage: {
    width: '100%',
    height: '100%',
    borderRadius: 10,
  },
  droppedImage: {
    width: width * 0.25,
    height: width * 0.25,
    margin: 5,
  },
  checkButton: {
    width: width * 0.8,
    height: 50,
    borderRadius: 25,
    overflow: 'hidden',
    marginBottom: 20,
  },
  gradientButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  audioControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordButton: {
    marginLeft: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  recordingButton: {
    backgroundColor: 'rgba(255, 0, 0, 0.2)',
  },
  soundButtonContainer: {
    position: 'relative',
  },
  customAudioIndicator: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#4CAF50',
    borderWidth: 2,
    borderColor: 'white',
  },
  deleteButton: {
    marginLeft: 10,
    padding: 5,
  },
  deleteConfirmOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteConfirmBox: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 10,
    width: width * 0.8,
  },
  deleteConfirmText: {
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 20,
  },
  deleteConfirmButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  deleteConfirmButton: {
    padding: 10,
    borderRadius: 5,
    minWidth: 100,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#e0e0e0',
  },
  confirmButton: {
    backgroundColor: '#ff4444',
  },
  deleteConfirmButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  routineButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    padding: 20,
    borderRadius: 25,
    margin: 10,
    alignItems: 'center',
  },
  routineIcon: {
    width: 100,
    height: 100,
    marginBottom: 10,
  },
  routineLabel: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  stepLabel: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 20,
  },
  gameContainerLandscapeFixed: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  landscapeBackButton: {
    position: 'absolute',
    top: 30,
    left: 30,
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 24,
    padding: 6,
  },
  landscapeContentFixed: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'column',
    backgroundColor: 'transparent',
  },
  activityImageLearningCustom: {
    width: width * 1.0,
    height: width * 0.7,
    marginBottom: 20,
    borderRadius: 32,
    backgroundColor: 'transparent',
    alignSelf: 'center',
  },
  controlsContainerLandscapeLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  controlButtonLandscapeLarge: {
    marginHorizontal: 24,
    padding: 8,
  },
  audioControlsLandscapeLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 24,
  },
  soundButtonLandscapeLarge: {
    marginHorizontal: 12,
    padding: 8,
    alignItems: 'center',
  },
  recordButtonLandscapeLarge: {
    marginHorizontal: 12,
    padding: 8,
    alignItems: 'center',
  },
  recordingButtonLandscape: {
    backgroundColor: 'rgba(255, 0, 0, 0.1)',
  },
  deleteButtonLandscape: {
    marginHorizontal: 8,
    padding: 4,
    alignItems: 'center',
  },
  customAudioIndicatorLandscape: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#4CAF50',
    borderWidth: 2,
    borderColor: 'white',
  },
  practiceContainerLandscapeResponsive: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    backgroundColor: 'transparent',
    paddingHorizontal: 10,
    paddingTop: 20,
  },
  practiceTitleRow: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 10,
  },
  practiceTitleLandscapeCustom: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
    textAlign: 'center',
  },
  practiceStepsRowResponsive: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: 20,
    width: '100%',
    flexWrap: 'nowrap',
  },
  practiceStepTouchableResponsive: {
    marginHorizontal: DROP_ZONE_MARGIN,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.7)',
    elevation: 2,
    maxWidth: MAX_IMAGE_WIDTH,
    maxHeight: MAX_IMAGE_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  practiceStepImageResponsive: {
    width: '100%',
    height: undefined,
    aspectRatio: 1.4,
    maxWidth: MAX_IMAGE_WIDTH,
    maxHeight: MAX_IMAGE_HEIGHT,
    borderRadius: 24,
  },
  practiceDropZoneRowResponsive: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: 10,
    width: '100%',
    flexWrap: 'nowrap',
  },
  practiceDropZoneSlotResponsive: {
    alignItems: 'center',
    marginHorizontal: DROP_ZONE_MARGIN,
    maxWidth: MAX_IMAGE_WIDTH,
  },
  practiceDropZoneBoxResponsive: {
    width: MAX_IMAGE_WIDTH,
    height: MAX_IMAGE_HEIGHT,
    borderRadius: 24,
    borderStyle: 'dashed',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.7)',
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  practiceDropZoneNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 6,
  },
});

async function saveRoutineSession(correctAnswers, incorrectAnswers) {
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
          GameID: GAME_ID_MAP['routine'],
          PlayDate: new Date().toISOString(),
          CorrectAnswers: correctAnswers,
          IncorrectAnswers: incorrectAnswers,
        }),
      });
    } else {
      // Fallback: save locally
      const sessionsRaw = await AsyncStorage.getItem('gameSessions');
      let sessions = sessionsRaw ? JSON.parse(sessionsRaw) : [];
      let routineSessions = sessions.find(g => g.id === 'routine');
      if (!routineSessions) {
        routineSessions = { id: 'routine', sessions: [] };
        sessions.push(routineSessions);
      }
      routineSessions.sessions.push({
        correctAnswers,
        incorrectAnswers,
        date: new Date().toISOString(),
      });
      await AsyncStorage.setItem('gameSessions', JSON.stringify(sessions));
    }
    console.log('Saved routine session');
  } catch (e) {
    console.error('Failed to save session', e);
  }
}

export default RoutineGame; 