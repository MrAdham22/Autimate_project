import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { API_URL } from '../config';

const GENDER_COLOR = {
  Boy: '#87CEEB',
  Girl: '#FFCCDC',
};

const InsightsCard = ({ userId, language: initialLanguage = 'en', isTherapist = false, gender }) => {
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [language, setLanguage] = useState(initialLanguage);
  const [isApproved, setIsApproved] = useState(false);

  const activeColor = GENDER_COLOR[gender] || '#a18cd1';

  useEffect(() => {
    fetchInsights();
  }, [userId, language]);

  const fetchInsights = async () => {
    try {
      setLoading(true);
      const url = `${API_URL}/insights/${userId}?language=${language}&isTherapist=${isTherapist}`;
      console.log('Fetching insights from:', url);
      const response = await fetch(url);
      if (!response.ok) {
        const text = await response.text();
        console.error('Fetch failed, status:', response.status, 'body:', text);
        if (response.status === 404) {
          setError('No AI insights available (404)');
          setLoading(false);
          return;
        }
        throw new Error('Failed to fetch insights');
      }
      const data = await response.json();
      console.log('AI insights API response:', data);
      
      if (isTherapist) {
        setIsApproved(data.isApproved);
      }
      
      let insightsArr = [];
      if (Array.isArray(data.insights)) {
        insightsArr = data.insights.filter(Boolean);
      } else if (typeof data.insights === 'string') {
        if (data.insights.trim().toLowerCase().includes('unable') || !data.insights.trim()) {
          setError('No AI insights available');
          setLoading(false);
          return;
        }
        insightsArr = [data.insights];
      }
      if (!insightsArr.length) {
        setError('No AI insights available');
        setLoading(false);
        return;
      }
      setInsights(insightsArr);
      setError(null);
    } catch (err) {
      setError('Unable to load insights. Please try again later.');
      console.error('Error fetching insights:', err);
    }
      setLoading(false);
  };

  const handleApprove = async () => {
    try {
      const response = await fetch(`${API_URL}/insights/${userId}/approve`, {
        method: 'POST',
      });
      if (!response.ok) throw new Error('Failed to approve insights');
      setIsApproved(true);
    } catch (err) {
      console.error('Error approving insights:', err);
      Alert.alert('Error', 'Failed to approve insights. Please try again.');
    }
  };

  const handleReject = async () => {
    try {
      const response = await fetch(`${API_URL}/insights/${userId}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          language,
        }),
      });
      if (!response.ok) throw new Error('Failed to reject insights');
      const data = await response.json();
      setInsights(data.insights);
      setIsApproved(false);
    } catch (err) {
      console.error('Error rejecting insights:', err);
      Alert.alert('Error', 'Failed to reject insights. Please try again.');
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>No AI insights available</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Text style={styles.title}>AI Insights</Text>
        <View style={styles.langToggleContainer}>
          <TouchableOpacity
            style={[styles.langToggleBtn, language === 'en' && { backgroundColor: activeColor }]}
            onPress={() => setLanguage('en')}
          >
            <Text style={[styles.langToggleText, language === 'en' && styles.langToggleTextActive]}>EN</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.langToggleBtn, language === 'ar' && { backgroundColor: activeColor }]}
            onPress={() => setLanguage('ar')}
          >
            <Text style={[styles.langToggleText, language === 'ar' && styles.langToggleTextActive]}>AR</Text>
          </TouchableOpacity>
        </View>
      </View>
      {insights.map((insight, index) => (
        <View key={index} style={styles.insightContainer}>
          <Text style={styles.insightText}>• {insight}</Text>
        </View>
      ))}
      {isTherapist && !isApproved && (
        <View style={styles.approvalButtons}>
          <TouchableOpacity style={[styles.button, styles.approveButton]} onPress={handleApprove}>
            <Text style={styles.buttonText}>Approve</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.button, styles.rejectButton]} onPress={handleReject}>
            <Text style={styles.buttonText}>Reject</Text>
          </TouchableOpacity>
        </View>
      )}
      {isTherapist && isApproved && (
        <View style={styles.approvalStatus}>
          <Text style={styles.approvedText}>✓ Approved</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    margin: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  insightContainer: {
    marginBottom: 8,
  },
  insightText: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
  },
  errorText: {
    color: '#666',
    textAlign: 'center',
    fontSize: 16,
  },
  langToggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    padding: 2,
  },
  langToggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  langToggleText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '500',
  },
  langToggleTextActive: {
    color: '#fff',
    fontWeight: 'bold',
  },
  approvalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  button: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  approveButton: {
    backgroundColor: '#4CAF50',
  },
  rejectButton: {
    backgroundColor: '#f44336',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  approvalStatus: {
    marginTop: 16,
    alignItems: 'center',
  },
  approvedText: {
    color: '#4CAF50',
    fontWeight: '600',
    fontSize: 16,
  },
});

export default InsightsCard; 