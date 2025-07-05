import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  TextInput,
  Platform,
  Alert,
  FlatList,
  Linking,
  ToastAndroid,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { API_URL } from '../config';
import DateTimePicker from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useWindowDimensions } from 'react-native';
import TherapistList from '../components/TherapistList';
import AppointmentBookingModal from '../components/AppointmentBookingModal';
import AppointmentsList from '../components/AppointmentsList';

const TabButton = ({ title, isActive, onPress }) => (
  <TouchableOpacity
    style={[styles.tab, isActive && styles.activeTab]}
    onPress={onPress}
  >
    <Text style={[styles.tabText, isActive && styles.activeTabText]}>
      {title}
    </Text>
  </TouchableOpacity>
);

const SpecialistCard = ({ doctor, onCall, onBook }) => (
  <View style={styles.specialistCard}>
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
      <Image source={require('../assets/default_boy_avatar.png')} style={styles.doctorAvatar} />
      <View style={{ marginLeft: 12, flex: 1 }}>
        <Text style={styles.specialistName}>{doctor.name}</Text>
        <Text style={styles.specialistRole}>{doctor.specialty}</Text>
        <Text style={styles.specialistAddress}>{doctor.address}</Text>
      </View>
    </View>
    <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 8 }}>
      {doctor.phone && (
        <TouchableOpacity style={styles.pillButton} onPress={() => Linking.openURL(`tel:${doctor.phone}`)}>
          <LinearGradient colors={['#b39ddb', '#fbc2eb']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.pillGradient}>
            <Text style={styles.pillButtonText}>Call Doctor</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}
      <TouchableOpacity style={styles.pillButton} onPress={() => Linking.openURL(doctor.bookingUrl)}>
        <LinearGradient colors={['#fbc2eb', '#b3e5fc']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.pillGradient}>
          <Text style={styles.pillButtonText}>Book Session</Text>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  </View>
);

const resources = [
  {
    title: "Unveiling Potential: Autism, Creativity, and the Power of Understanding",
    author: "Internal Content",
    date: "2024",
    type: "Article",
    summary: "Explains autism spectrum disorder, early diagnosis, risk factors, real success stories, and a unique study about autism and criminal behavior. It includes examples of artists and creatives with autism and calls for more support and awareness.",
    link: null
  },
  {
    title: "Understanding Autism: Biological and Environmental Risk Factors",
    author: "NCBI",
    date: "2020",
    type: "Research",
    summary: "A peer-reviewed article on the causes of autism including genetic and environmental elements, plus recommendations for early screening.",
    link: "https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7082249/"
  },
  {
    title: "Parent Stories: Recognizing Autism Early",
    author: "Raising Children Network",
    date: "2024",
    type: "Stories",
    summary: "Real-life stories from parents about recognizing the signs of autism in their children early and how early intervention helped.",
    link: "https://raisingchildren.net.au/autism/children-autism-videos/early-signs-of-autism-parent-stories"
  },
  {
    title: "Understanding Autism (PBS Documentary)",
    author: "PBS",
    date: "2024",
    type: "Video",
    summary: "An educational documentary from PBS explaining autism in depth using scientific and personal stories.",
    link: "https://www.pbs.org/video/understanding-autism-vnpjrv/"
  }
];

const videos = [
  {
    title: "Understanding Autism Spectrum Disorder",
    url: "https://www.youtube.com/watch?v=E_9_-vpCnFg",
    thumbnail: "https://img.youtube.com/vi/E_9_-vpCnFg/maxresdefault.jpg"
  },
  {
    title: "Early Signs of Autism",
    url: "https://www.youtube.com/watch?v=dqRSJI3IoEQ",
    thumbnail: "https://img.youtube.com/vi/dqRSJI3IoEQ/maxresdefault.jpg"
  }
];

const ResourceCard = ({ resource }) => (
  <View style={styles.resourceCard}>
    <Text style={styles.resourceTitle}>{resource.title}</Text>
    <Text style={styles.resourceMeta}>
      By {resource.author} • {resource.date}
    </Text>
    <Text style={styles.resourceSummary}>{resource.summary}</Text>
    {resource.link && (
      <TouchableOpacity 
        style={styles.viewResourceButton}
        onPress={() => Linking.openURL(resource.link)}
      >
        <Text style={styles.viewResourceText}>View Resource</Text>
      </TouchableOpacity>
    )}
    <View style={[styles.resourceType, { backgroundColor: '#FFE4E1' }]}>
      <Text style={styles.resourceTypeText}>{resource.type}</Text>
    </View>
  </View>
);

const VideoCard = ({ video }) => (
  <View style={styles.videoCard}>
    <Image 
      source={{ uri: video.thumbnail }} 
      style={styles.videoThumbnail}
    />
    <Text style={styles.videoTitle}>{video.title}</Text>
    <TouchableOpacity 
      style={styles.watchButton}
      onPress={() => Linking.openURL(video.url)}
    >
      <Text style={styles.watchButtonText}>Watch Video</Text>
    </TouchableOpacity>
  </View>
);

const ParentPortalScreen = () => {
  const [activeTab, setActiveTab] = useState('therapists');
  const [selectedTherapist, setSelectedTherapist] = useState(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const navigation = useNavigation();
  const [children, setChildren] = useState([]);
  const [progressNotes, setProgressNotes] = useState({});
  const [showBookModal, setShowBookModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const layout = useWindowDimensions();
  const [selectedTab, setSelectedTab] = useState('therapists');
  const [showAppointmentsModal, setShowAppointmentsModal] = useState(false);
  const [appointmentsListKey, setAppointmentsListKey] = useState(0);

  const doctors = [
    {
      name: "Rania El Gammal",
      specialty: "Clinical Psychologist & Behavior Modification Specialist",
      address: "Sidi Bishr - Ali Heba Street",
      phone: "01204081126",
      bookingUrl: "https://www.vezeeta.com/ar/dr/%D8%AE%D8%A8%D9%8A%D8%B1%D8%A9-%D9%86%D9%81%D8%B3%D9%8A%D8%A9-%D8%B1%D8%A7%D9%86%D9%8A%D8%A7---%D8%A7%D9%84%D8%AC%D9%85%D9%84--%D9%86%D9%81%D8%B3%D9%8A"
    },
    {
      name: "Amal Mokbel",
      specialty: "Psychologist for Learning Disabilities, Autism, and Mental Issues",
      address: "Smouha - Kamal Eldin Salah St, off Zaki Ragab St",
      phone: "01002511415",
      bookingUrl: "https://www.vezeeta.com/ar/dr/%D8%A3%D8%AE%D8%B5%D8%A7%D8%A6%D9%8A-%D8%A7%D9%85%D8%A7%D9%84-%D9%85%D9%82%D8%A8%D9%84-%D9%86%D9%81%D8%B3%D9%8A"
    },
    {
      name: "Mohamed El Shazly",
      specialty: "Psychological & Family Guidance Consultant, Child Behavior Expert",
      address: "Sidi Bishr Bahary - Mohamed Nagib Street",
      phone: null,
      bookingUrl: "https://ekshef.com/dr-49342/%D8%A3%D8%AE%D8%B5%D8%A7%D8%A6%D9%8A-%D9%85%D8%AD%D9%85%D8%AF-%D8%A7%D9%84%D8%B4%D8%A7%D8%B0%D9%84%D9%8A-%D8%AA%D8%AE%D8%B5%D8%B5-%D9%86%D9%81%D8%B3%D9%8A"
    },
    {
      name: "Sherine El Husseiny",
      specialty: "PhD in Mental Health & Behavior Therapy, Diploma in Speech & Education",
      address: "Roushdy - Abu Qir St. in front of Omega & Atelier Hossam",
      phone: null,
      bookingUrl: "https://www.vezeeta.com/ar/dr/%D8%AE%D8%A8%D9%8A%D8%B1%D8%A9-%D9%86%D9%81%D8%B3%D9%8A%D8%A9-%D8%B4%D9%8A%D8%B1%D9%8A%D9%86-%D8%A7%D9%84%D8%AD%D8%B3%D9%8A%D9%86%D9%8A-%D9%86%D9%81%D8%B3%D9%8A"
    }
  ];

  const specialists = [
    {
      name: 'Dr. Sarah Smith',
      role: 'Child Psychologist',
      rating: 4.9,
      availability: ['Monday', 'Wednesday', 'Friday'],
    },
    {
      name: 'Dr. Michael Johnson',
      role: 'Behavioral Therapist',
      rating: 4.8,
      availability: ['Tuesday', 'Thursday'],
    },
    {
      name: 'Dr. Anita Patel',
      role: 'Developmental Pediatrician',
      rating: 4.7,
      availability: ['Monday', 'Thursday', 'Friday'],
    },
  ];

  useEffect(() => {
    // Fetch all children and their therapist comments
    const fetchChildrenAndComments = async () => {
      try {
        const res = await fetch(`${API_URL}/api/children`);
        const data = await res.json();
        setChildren(data.children || []);
        // Fetch therapist comments for each child
        const commentsObj = {};
        for (const child of data.children || []) {
          const commentsRes = await fetch(`${API_URL}/api/users/${child.ChildID}/comments`);
          const commentsData = await commentsRes.json();
          commentsObj[child.ChildID] = commentsData;
        }
        setProgressNotes(commentsObj);
      } catch (e) {
        setChildren([]);
        setProgressNotes({});
      }
    };
    fetchChildrenAndComments();
  }, []);

  const handleTherapistSelect = (therapist) => {
    setSelectedTherapist(therapist);
    setShowBookingModal(true);
  };

  const handleBookingComplete = () => {
    setAppointmentsListKey((k) => k + 1);
    setShowAppointmentsModal(true);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'therapists':
        return <TherapistList onSelectTherapist={handleTherapistSelect} />;
      case 'appointments':
        return <AppointmentsList />;
      case 'resources':
        return (
          <ScrollView style={styles.resourcesContainer}>
            {resources.map((resource, index) => (
              <ResourceCard key={index} resource={resource} />
            ))}
          </ScrollView>
        );
      case 'videos':
        return (
          <ScrollView style={styles.videosContainer}>
            {videos.map((video, index) => (
              <VideoCard key={index} video={video} />
            ))}
          </ScrollView>
        );
      default:
        return null;
    }
  };

  return (
    <LinearGradient colors={['#ff69b4', '#a18cd1', '#87ceeb']} style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 48 }}>
        <TouchableOpacity style={styles.headerButton} onPress={() => navigation.goBack()}>
          <Text style={styles.headerButtonText}>←</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }} />
        <TouchableOpacity onPress={() => setShowAppointmentsModal(true)} style={styles.headerButton}>
          <Text style={styles.headerButtonText}>Appointments</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.container}>
        <Text style={styles.pageTitle}>Parent Portal</Text>
        <Text style={styles.subtitle}>
          Connect with specialists, access resources, and track your child's progress.
        </Text>
        
        {/* Tab Buttons */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tab, selectedTab === 'therapists' && styles.activeTab]}
            onPress={() => setSelectedTab('therapists')}
          >
            <Text style={[styles.tabText, selectedTab === 'therapists' && styles.activeTabText]}>Therapists</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, selectedTab === 'articles' && styles.activeTab]}
            onPress={() => setSelectedTab('articles')}
          >
            <Text style={[styles.tabText, selectedTab === 'articles' && styles.activeTabText]}>Articles</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, selectedTab === 'videos' && styles.activeTab]}
            onPress={() => setSelectedTab('videos')}
          >
            <Text style={[styles.tabText, selectedTab === 'videos' && styles.activeTabText]}>Videos</Text>
          </TouchableOpacity>
        </View>
        {/* Render selected tab content */}
        {selectedTab === 'therapists' && <TherapistList onSelectTherapist={handleTherapistSelect} />}
        {selectedTab === 'articles' && (
          <ScrollView style={styles.resourcesContainer}>
            {resources.map((resource, index) => (
              <ResourceCard key={index} resource={resource} />
            ))}
          </ScrollView>
        )}
        {selectedTab === 'videos' && (
          <ScrollView style={styles.videosContainer}>
            {videos.map((video, index) => (
              <VideoCard key={index} video={video} />
            ))}
          </ScrollView>
        )}
      </View>

      <AppointmentBookingModal
        visible={showBookingModal}
        onClose={() => setShowBookingModal(false)}
        therapist={selectedTherapist}
        onBookingComplete={handleBookingComplete}
      />

      <Modal visible={showAppointmentsModal} animationType="slide" onRequestClose={() => setShowAppointmentsModal(false)}>
        <View style={{ flex: 1, backgroundColor: '#fff' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: '#eee' }}>
            <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#a18cd1' }}>Appointments</Text>
            <TouchableOpacity onPress={() => setShowAppointmentsModal(false)}>
              <Text style={{ color: '#a18cd1', fontSize: 18 }}>Close</Text>
            </TouchableOpacity>
          </View>
          <AppointmentsList key={appointmentsListKey} />
        </View>
      </Modal>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradientContainer: {
    flex: 1,
  },
  container: {
    flex: 1,
    padding: 20,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
    marginTop: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 16,
    marginTop: 0,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 15,
    padding: 5,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 10,
  },
  activeTab: {
    backgroundColor: '#fff',
  },
  tabText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  activeTabText: {
    color: '#ffbbe5',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  noAppointments: {
    alignItems: 'center',
    padding: 30,
  },
  noAppointmentsText: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 20,
  },
  specialistCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  doctorAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#eee',
  },
  specialistName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  specialistRole: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  specialistAddress: {
    color: '#888',
    fontSize: 13,
    marginTop: 2,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  viewProfileButton: {
    padding: 10,
  },
  viewProfileText: {
    color: '#666',
    fontSize: 14,
  },
  resourceCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  resourceTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  resourceMeta: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
  },
  resourceActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  viewResourceButton: {
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  viewResourceText: {
    color: '#666',
    fontSize: 14,
  },
  resourceType: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  resourceTypeText: {
    color: '#ffbbe5',
    fontSize: 12,
    fontWeight: '500',
  },
  discussButton: {
    alignSelf: 'flex-end',
  },
  discussText: {
    color: '#666',
    fontSize: 14,
  },
  headerButton: {
    backgroundColor: '#fff',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
    minHeight: 36,
  },
  headerButtonText: {
    color: '#a18cd1',
    fontWeight: 'bold',
    fontSize: 16,
    textAlign: 'center',
  },
  childCard: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 15,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  childName: { fontWeight: 'bold', fontSize: 16, color: '#333', marginBottom: 4 },
  notesSection: { marginTop: 6, backgroundColor: '#f5f5f5', borderRadius: 10, padding: 8 },
  notesTitle: { color: '#a18cd1', fontWeight: 'bold', fontSize: 14, marginBottom: 2 },
  notesText: { color: '#666', fontSize: 14 },
  button: {
    flex: 1,
    marginHorizontal: 8,
    borderRadius: 20,
    paddingVertical: 10,
    minWidth: 120,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  pillButton: {
    flex: 1,
    marginHorizontal: 6,
    borderRadius: 30,
    overflow: 'hidden',
    minWidth: 140,
    maxWidth: 180,
  },
  pillGradient: {
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 30,
  },
  pillButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  cancelButton: {
    position: 'absolute',
    bottom: 8,
    right: 12,
    backgroundColor: '#ffe4e1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
    elevation: 2,
  },
  cancelButtonText: {
    color: '#ff4444',
    fontWeight: 'bold',
    fontSize: 13,
  },
  videoCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  videoThumbnail: {
    width: '100%',
    height: 200,
    borderRadius: 10,
    marginBottom: 10,
  },
  videoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  watchButton: {
    backgroundColor: '#a18cd1',
    padding: 10,
    borderRadius: 20,
    alignItems: 'center',
  },
  watchButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  resourceSummary: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
    lineHeight: 20,
  },
  resourcesContainer: {
    flex: 1,
  },
  videosContainer: {
    flex: 1,
  },
});

export default ParentPortalScreen; 