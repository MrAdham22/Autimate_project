import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';

const ChildProfileCard = ({ name, age, gender, level, profileImage, selected, onPress }) => {
  const tagColor = gender === 'Boy' ? '#87CEEB' : '#FFCCDC';
  const tagTextColor = '#333';
  return (
    <TouchableOpacity
      style={[
        styles.card,
        selected && { borderWidth: 2, borderColor: '#87CEEB', elevation: 4 },
      ]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <Image
        source={profileImage
          ? { uri: profileImage }
          : gender === 'Boy'
            ? require('../assets/default_boy_avatar.png')
            : require('../assets/default_girl_avatar.png')
        }
        style={styles.profileImage}
      />
      <Text style={styles.name}>{name}</Text>
      <View style={styles.tagsContainer}>
        <View style={[styles.tag, { backgroundColor: tagColor }]}> 
          <Text style={[styles.tagText, { color: tagTextColor }]}>{age} y/o</Text>
        </View>
        <View style={[styles.tag, { backgroundColor: tagColor }]}> 
          <Text style={[styles.tagText, { color: tagTextColor }]}>{gender}</Text>
        </View>
        <View style={[styles.tag, { backgroundColor: tagColor }]}> 
          <Text style={[styles.tagText, { color: tagTextColor }]}>Level {level}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    marginRight: 16,
    borderRadius: 16,
    backgroundColor: '#fff',
    padding: 8,
    elevation: 1,
    minWidth: 110,
    minHeight: 160,
  },
  profileImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginBottom: 8,
  },
  name: {
    fontWeight: 'bold',
    color: '#333',
    fontSize: 16,
    marginBottom: 4,
  },
  tagsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 4,
  },
  tag: {
    backgroundColor: '#FFCCDC',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginHorizontal: 2,
  },
  tagText: {
    color: '#333',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default ChildProfileCard; 