import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const ArticlesScreen = () => {
  const articles = [
    {
      title: "Understanding Autism Spectrum Disorder",
      preview: "Learn about the latest research and findings in autism spectrum disorder...",
      readTime: "5 min read",
    },
    {
      title: "Supporting Your Child's Development",
      preview: "Practical tips and strategies for parents to support their child's growth...",
      readTime: "8 min read",
    },
    {
      title: "Communication Strategies",
      preview: "Effective ways to improve communication with your child...",
      readTime: "6 min read",
    },
    {
      title: "Educational Resources",
      preview: "Discover educational tools and resources specifically designed for children with autism...",
      readTime: "7 min read",
    },
  ];

  return (
    <LinearGradient
      colors={['#ff69b4', '#87ceeb']}
      style={styles.gradient}
    >
      <ScrollView style={styles.container}>
        <Text style={styles.title}>Articles and Research</Text>
        
        <View style={styles.articlesContainer}>
          {articles.map((article, index) => (
            <TouchableOpacity key={index} style={styles.articleCard}>
              <View style={styles.articleContent}>
                <Text style={styles.articleTitle}>{article.title}</Text>
                <Text style={styles.articlePreview}>{article.preview}</Text>
                <Text style={styles.readTime}>{article.readTime}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 28,
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 20,
    marginTop: 10,
  },
  articlesContainer: {
    marginTop: 10,
  },
  articleCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 15,
    marginBottom: 15,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  articleContent: {
    padding: 20,
  },
  articleTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ff69b4',
    marginBottom: 8,
  },
  articlePreview: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    lineHeight: 20,
  },
  readTime: {
    fontSize: 12,
    color: '#999',
    marginTop: 5,
  },
});

export default ArticlesScreen; 