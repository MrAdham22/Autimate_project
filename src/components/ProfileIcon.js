import React from 'react';
import { TouchableOpacity, Image, StyleSheet } from 'react-native';

const ProfileIcon = ({ onPress, profileImage, gender, size = 40 }) => {
  const getDefaultAvatar = () => {
    return gender === 'Boy' 
      ? require('../assets/default_boy_avatar.png')
      : require('../assets/default_girl_avatar.png');
  };

  return (
    <TouchableOpacity 
      style={[styles.container, { width: size, height: size }]} 
      onPress={onPress}
    >
      <Image
        source={profileImage ? { uri: profileImage } : getDefaultAvatar()}
        style={[styles.image, { width: size, height: size }]}
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 50,
    overflow: 'hidden',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  image: {
    borderRadius: 50,
  },
});

export default ProfileIcon; 