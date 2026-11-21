import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const FeatureCard = ({ title, description, buttonText }) => (
  <View style={styles.featureCard}>
    <View style={styles.featureImagePlaceholder}>
      <Text style={styles.placeholderText}>Feature Image</Text>
    </View>
    <Text style={styles.featureTitle}>{title}</Text>
    <Text style={styles.featureDescription}>{description}</Text>
    <TouchableOpacity style={styles.featureButton}>
      <Text style={styles.featureButtonText}>{buttonText}</Text>
    </TouchableOpacity>
  </View>
);

const HomeScreen = ({ navigation }) => {
  const features = [
    {
      title: 'Interactive Mini-Games',
      description: 'Engaging games that help children develop social, cognitive, and motor skills in a fun environment.',
      buttonText: 'Explore Games',
    },
    {
      title: 'Daily Routines',
      description: 'Help children understand and follow daily routines with visual schedules and interactive reminders.',
      buttonText: 'Create Routines',
    },
    {
      title: 'Specialist Consultations',
      description: 'Schedule virtual appointments with specialists who can provide guidance and support for parents.',
      buttonText: 'Book a Session',
    },
  ];

  return (
    <LinearGradient
      colors={['#ffbbe5', '#a3c9f4']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.gradientContainer}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.logo}>AUTIMATE</Text>
          <View style={styles.headerButtons}>
            <TouchableOpacity 
              style={styles.aboutButton}
              onPress={() => navigation.navigate('About')}
            >
              <Text style={styles.aboutButtonText}>About</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.loginButton}
              onPress={() => navigation.navigate('Login')}
            >
              <Text style={styles.loginButtonText}>Login</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.signUpButton}
              onPress={() => navigation.navigate('CreateAccount')}
            >
              <LinearGradient
                colors={['#ffbbe5', '#a3c9f4']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.gradientButton}
              >
                <Text style={styles.signUpButtonText}>Sign Up</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView style={styles.content}>
          <View style={styles.hero}>
            <Text style={styles.heroTitle}>
              Supporting children with autism and their families
            </Text>
            <Text style={styles.heroSubtitle}>
              An interactive platform with engaging activities for children and professional support for parents.
            </Text>
            <View style={styles.heroButtons}>
              <TouchableOpacity
                style={styles.getStartedButton}
                onPress={() => navigation.navigate('CreateAccount')}
              >
                <LinearGradient
                  colors={['#ffbbe5', '#a3c9f4']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.gradientButton}
                >
                  <Text style={styles.getStartedButtonText}>Get Started</Text>
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.learnMoreButton}
                onPress={() => navigation.navigate('About')}
              >
                <Text style={styles.learnMoreButtonText}>Learn More</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.features}>
            {features.map((feature, index) => (
              <FeatureCard key={index} {...feature} />
            ))}
          </View>
        </ScrollView>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradientContainer: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  logo: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  aboutButton: {
    marginRight: 20,
  },
  aboutButtonText: {
    color: '#fff',
    fontSize: 16,
  },
  loginButton: {
    marginRight: 20,
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 16,
  },
  signUpButton: {
    borderRadius: 25,
    overflow: 'hidden',
  },
  gradientButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    alignItems: 'center',
  },
  signUpButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  hero: {
    padding: 20,
    paddingTop: 40,
  },
  heroTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  heroSubtitle: {
    fontSize: 18,
    color: '#fff',
    marginBottom: 32,
    lineHeight: 26,
  },
  heroButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  getStartedButton: {
    borderRadius: 25,
    overflow: 'hidden',
    marginRight: 20,
  },
  getStartedButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  learnMoreButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 25,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  learnMoreButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  features: {
    padding: 20,
  },
  featureCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
    overflow: 'hidden',
  },
  featureImagePlaceholder: {
    height: 200,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    color: '#999',
    fontSize: 16,
  },
  featureTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginHorizontal: 20,
    marginBottom: 8,
  },
  featureDescription: {
    fontSize: 16,
    color: '#666',
    marginHorizontal: 20,
    marginBottom: 20,
    lineHeight: 24,
  },
  featureButton: {
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 25,
    alignItems: 'center',
  },
  featureButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default HomeScreen; 