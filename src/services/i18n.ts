import type {
  CommunicationCard,
  SmartHomeDevice,
  SupportedLanguage,
} from '../types/deviceTypes';

export const LANGUAGE_OPTIONS: {
  code: SupportedLanguage;
  name: string;
  nativeName: string;
}[] = [
  { code: 'en-IN', name: 'English (India)', nativeName: 'English' },
  { code: 'te-IN', name: 'Telugu (India)', nativeName: 'తెలుగు' },
  { code: 'hi-IN', name: 'Hindi (India)', nativeName: 'हिन्दी' },
];

export const DEFAULT_COMMUNICATION_CARDS: CommunicationCard[] = [
  {
    id: 'water',
    category: 'needs',
    iconName: 'droplets',
    labels: { 'en-IN': 'Water', 'te-IN': 'నీరు', 'hi-IN': 'पानी' },
    phrases: {
      'en-IN': 'Please give me some water.',
      'te-IN': 'దయచేసి నాకు కొంచెం నీరు ఇవ్వండి.',
      'hi-IN': 'कृपया मुझे थोड़ा पानी दीजिए।',
    },
    confirmations: {
      'en-IN': 'Water message selected.',
      'te-IN': 'నీరు కావాలని సందేశం ఎంచుకున్నారు.',
      'hi-IN': 'पानी का संदेश चुना गया।',
    },
  },
  {
    id: 'food',
    category: 'needs',
    iconName: 'utensils',
    labels: { 'en-IN': 'Food', 'te-IN': 'ఆహారం', 'hi-IN': 'खाना' },
    phrases: {
      'en-IN': 'I am hungry. Please bring food.',
      'te-IN': 'నాకు ఆకలిగా ఉంది. దయచేసి భోజనం తీసుకురండి.',
      'hi-IN': 'मुझे भूख लगी है। कृपया खाना लाइए।',
    },
    confirmations: {
      'en-IN': 'Food message selected.',
      'te-IN': 'ఆహారం కావాలని సందేశం ఎంచుకున్నారు.',
      'hi-IN': 'खाने का संदेश चुना गया।',
    },
  },
  {
    id: 'bathroom',
    category: 'needs',
    iconName: 'bath',
    labels: { 'en-IN': 'Bathroom', 'te-IN': 'బాత్రూమ్', 'hi-IN': 'बाथरूम' },
    phrases: {
      'en-IN': 'I need help going to the bathroom.',
      'te-IN': 'నాకు బాత్రూమ్‌కు వెళ్లడానికి సహాయం కావాలి.',
      'hi-IN': 'मुझे बाथरूम जाने में मदद चाहिए।',
    },
    confirmations: {
      'en-IN': 'Bathroom message selected.',
      'te-IN': 'బాత్రూమ్ సందేశం ఎంచుకున్నారు.',
      'hi-IN': 'बाथरूम का संदेश चुना गया।',
    },
  },
  {
    id: 'help',
    category: 'emergency',
    iconName: 'life-buoy',
    labels: { 'en-IN': 'Help', 'te-IN': 'సహాయం', 'hi-IN': 'मदद' },
    phrases: {
      'en-IN': 'Please help me right now.',
      'te-IN': 'దయచేసి వెంటనే నాకు సహాయం చేయండి.',
      'hi-IN': 'कृपया अभी मेरी मदद कीजिए।',
    },
    confirmations: {
      'en-IN': 'Help message selected.',
      'te-IN': 'సహాయం సందేశం ఎంచుకున్నారు.',
      'hi-IN': 'मदद का संदेश चुना गया।',
    },
  },
  {
    id: 'medicine',
    category: 'health',
    iconName: 'pill',
    labels: { 'en-IN': 'Medicine', 'te-IN': 'మందులు', 'hi-IN': 'दवाई' },
    phrases: {
      'en-IN': 'It is time for my medicine.',
      'te-IN': 'నా మందులు వేసుకునే సమయం అయింది.',
      'hi-IN': 'मेरी दवाई का समय हो गया है।',
    },
    confirmations: {
      'en-IN': 'Medicine message selected.',
      'te-IN': 'మందుల సందేశం ఎంచుకున్నారు.',
      'hi-IN': 'दवाई का संदेश चुना गया।',
    },
  },
  {
    id: 'pain',
    category: 'health',
    iconName: 'heart-pulse',
    labels: { 'en-IN': 'Pain', 'te-IN': 'నొప్పి', 'hi-IN': 'दर्द' },
    phrases: {
      'en-IN': 'I am feeling pain. Please check on me.',
      'te-IN': 'నాకు నొప్పిగా ఉంది. దయచేసి చూడండి.',
      'hi-IN': 'मुझे दर्द हो रहा है। कृपया मुझे देखिए।',
    },
    confirmations: {
      'en-IN': 'Pain message selected.',
      'te-IN': 'నొప్పి సందేశం ఎంచుకున్నారు.',
      'hi-IN': 'दर्द का संदेश चुना गया।',
    },
  },
  {
    id: 'sleep',
    category: 'needs',
    iconName: 'bed',
    labels: { 'en-IN': 'Rest', 'te-IN': 'విశ్రాంతి', 'hi-IN': 'आराम' },
    phrases: {
      'en-IN': 'I want to rest now.',
      'te-IN': 'నేను ఇప్పుడు విశ్రాంతి తీసుకోవాలనుకుంటున్నాను.',
      'hi-IN': 'मैं अब आराम करना चाहता हूँ।',
    },
    confirmations: {
      'en-IN': 'Rest message selected.',
      'te-IN': 'విశ్రాంతి సందేశం ఎంచుకున్నారు.',
      'hi-IN': 'आराम का संदेश चुना गया।',
    },
  },
  {
    id: 'doctor',
    category: 'health',
    iconName: 'stethoscope',
    labels: { 'en-IN': 'Doctor', 'te-IN': 'డాక్టర్', 'hi-IN': 'डॉक्टर' },
    phrases: {
      'en-IN': 'Please contact the doctor.',
      'te-IN': 'దయచేసి డాక్టర్‌ను సంప్రదించండి.',
      'hi-IN': 'कृपया डॉक्टर से संपर्क करें।',
    },
    confirmations: {
      'en-IN': 'Doctor message selected.',
      'te-IN': 'డాక్టర్ సందేశం ఎంచుకున్నారు.',
      'hi-IN': 'डॉक्टर का संदेश चुना गया।',
    },
  },
  {
    id: 'light-on',
    category: 'home',
    iconName: 'lightbulb',
    labels: { 'en-IN': 'Turn on light', 'te-IN': 'లైట్ వేయండి', 'hi-IN': 'लाइट चालू करें' },
    phrases: {
      'en-IN': 'Turn on the light.',
      'te-IN': 'దయచేసి లైట్ ఆన్ చేయండి.',
      'hi-IN': 'कृपया लाइट चालू कर दीजिए।',
    },
    confirmations: {
      'en-IN': 'Light command requested.',
      'te-IN': 'లైట్ ఆదేశం పంపబడింది.',
      'hi-IN': 'लाइट कमांड भेजा गया।',
    },
    smartHomeCommand: { targetType: 'light', action: 'on' },
  },
  {
    id: 'fan-toggle',
    category: 'home',
    iconName: 'fan',
    labels: { 'en-IN': 'Toggle fan', 'te-IN': 'ఫ్యాన్ నియంత్రణ', 'hi-IN': 'पंखा बदलें' },
    phrases: {
      'en-IN': 'Toggle the room fan.',
      'te-IN': 'గది ఫ్యాన్ ఆన్ లేదా ఆఫ్ చేయండి.',
      'hi-IN': 'कमरे का पंखा चालू या बंद करें।',
    },
    confirmations: {
      'en-IN': 'Fan command requested.',
      'te-IN': 'ఫ్యాన్ ఆదేశం పంపబడింది.',
      'hi-IN': 'पंखा कमांड भेजा गया।',
    },
    smartHomeCommand: { targetType: 'fan', action: 'toggle' },
  },
  {
    id: 'call-family',
    category: 'social',
    iconName: 'phone',
    labels: { 'en-IN': 'Call family', 'te-IN': 'కుటుంబానికి కాల్', 'hi-IN': 'परिवार को बुलाएं' },
    phrases: {
      'en-IN': 'Please call my family member.',
      'te-IN': 'దయచేసి నా కుటుంబ సభ్యులకు ఫోన్ చేయండి.',
      'hi-IN': 'कृपया मेरे परिवार को बुलाइए।',
    },
    confirmations: {
      'en-IN': 'Call family message selected.',
      'te-IN': 'కుటుంబానికి కాల్ సందేశం ఎంచుకున్నారు.',
      'hi-IN': 'परिवार को बुलाने का संदेश चुना गया।',
    },
  },
  {
    id: 'emergency-card',
    category: 'emergency',
    iconName: 'alert-triangle',
    labels: { 'en-IN': 'Emergency', 'te-IN': 'అత్యవసరం', 'hi-IN': 'आपातकाल' },
    phrases: {
      'en-IN': 'Emergency! I need immediate assistance.',
      'te-IN': 'అత్యవసరం! నాకు వెంటనే సహాయం కావాలి.',
      'hi-IN': 'आपातकाल! मुझे तुरंत सहायता चाहिए।',
    },
    confirmations: {
      'en-IN': 'Emergency alert activated.',
      'te-IN': 'అత్యవసర హెచ్చరిక ప్రారంభమైంది.',
      'hi-IN': 'आपातकालीन अलर्ट सक्रिय हुआ।',
    },
    isEmergency: true,
  },
];

export const DEFAULT_SMART_HOME_DEVICES: SmartHomeDevice[] = [
  {
    id: 'bedroom-light',
    name: {
      'en-IN': 'Bedroom Light',
      'te-IN': 'బెడ్‌రూమ్ లైట్',
      'hi-IN': 'बेडरूम लाइट',
    },
    room: 'Bedroom',
    type: 'light',
    state: 'unknown',
    controllerId: 'esp32-gateway',
    lastVerifiedAt: null,
    lastResponse: null,
    pending: false,
    error: null,
  },
  {
    id: 'ceiling-fan',
    name: {
      'en-IN': 'Ceiling Fan',
      'te-IN': 'సీలింగ్ ఫ్యాన్',
      'hi-IN': 'सीलिंग फैन',
    },
    room: 'Bedroom',
    type: 'fan',
    state: 'unknown',
    controllerId: 'esp32-gateway',
    lastVerifiedAt: null,
    lastResponse: null,
    pending: false,
    error: null,
  },
  {
    id: 'smart-plug-1',
    name: {
      'en-IN': 'Bedside Smart Plug',
      'te-IN': 'పక్కన స్మార్ట్ ప్లగ్',
      'hi-IN': 'स्मार्ट प्लग',
    },
    room: 'Bedroom',
    type: 'plug',
    state: 'unknown',
    controllerId: 'esp32-gateway',
    lastVerifiedAt: null,
    lastResponse: null,
    pending: false,
    error: null,
  },
  {
    id: 'smart-doorbell',
    name: {
      'en-IN': 'Front Doorbell',
      'te-IN': 'డోర్‌బెల్',
      'hi-IN': 'दरवाजे की घंटी',
    },
    room: 'Entrance',
    type: 'doorbell',
    state: 'unknown',
    controllerId: 'esp32-gateway',
    lastVerifiedAt: null,
    lastResponse: null,
    pending: false,
    error: null,
  },
  {
    id: 'care-alarm',
    name: {
      'en-IN': 'Caregiver Buzzer Alarm',
      'te-IN': 'కేర్‌గివర్ అలారం',
      'hi-IN': 'केयरगिवर अलार्म',
    },
    room: 'Hallway',
    type: 'alarm',
    state: 'unknown',
    controllerId: 'esp32-gateway',
    lastVerifiedAt: null,
    lastResponse: null,
    pending: false,
    error: null,
  },
  {
    id: 'env-controller',
    name: {
      'en-IN': 'Air Cooler / AC Controller',
      'te-IN': 'ఏసీ / కూలర్ కంట్రోలర్',
      'hi-IN': 'एसी / कूलर नियंत्रक',
    },
    room: 'Bedroom',
    type: 'climate',
    state: 'unknown',
    controllerId: 'esp32-gateway',
    lastVerifiedAt: null,
    lastResponse: null,
    pending: false,
    error: null,
  },
];

export const FEEDBACK_MESSAGES: Record<
  SupportedLanguage,
  {
    deviceConnected: (name: string) => string;
    deviceDisconnected: (name: string) => string;
    scanStarted: string;
    scanPaused: string;
    scanResumed: string;
    repeatedPhrase: string;
    emergencyTriggered: string;
    emergencyCleared: string;
    noDeviceConnected: string;
    commandAckOk: (device: string, state: string) => string;
    commandFailed: (device: string) => string;
  }
> = {
  'en-IN': {
    deviceConnected: (name) => `${name} connected.`,
    deviceDisconnected: (name) => `${name} disconnected.`,
    scanStarted: 'Smart scanning started.',
    scanPaused: 'Smart scanning paused.',
    scanResumed: 'Smart scanning resumed.',
    repeatedPhrase: 'Repeating last phrase.',
    emergencyTriggered: 'Emergency alert activated. Please assist immediately.',
    emergencyCleared: 'Emergency alert cleared.',
    noDeviceConnected: 'No connected local gateway. Connect an ESP32 Wi-Fi device first.',
    commandAckOk: (device, state) => `${device} confirmed ${state}.`,
    commandFailed: (device) => `No confirmation received from ${device}.`,
  },
  'te-IN': {
    deviceConnected: (name) => `${name} కనెక్ట్ చేయబడింది.`,
    deviceDisconnected: (name) => `${name} డిస్‌కనెక్ట్ చేయబడింది.`,
    scanStarted: 'స్మార్ట్ స్కానింగ్ ప్రారంభమైంది.',
    scanPaused: 'స్మార్ట్ స్కానింగ్ ఆపబడింది.',
    scanResumed: 'స్మార్ట్ స్కానింగ్ మళ్లీ ప్రారంభమైంది.',
    repeatedPhrase: 'చివరి సందేశాన్ని మళ్లీ చెబుతున్నాను.',
    emergencyTriggered: 'అత్యవసర హెచ్చరిక ప్రారంభమైంది. దయచేసి వెంటనే సహాయం చేయండి.',
    emergencyCleared: 'అత్యవసర హెచ్చరిక నిలిపివేయబడింది.',
    noDeviceConnected: 'కనెక్ట్ చేసిన లోకల్ గేట్‌వే లేదు. ముందుగా ESP32 Wi-Fi పరికరాన్ని కనెక్ట్ చేయండి.',
    commandAckOk: (device, state) => `${device} ${state} అని నిర్ధారించింది.`,
    commandFailed: (device) => `${device} నుండి నిర్ధారణ అందలేదు.`,
  },
  'hi-IN': {
    deviceConnected: (name) => `${name} कनेक्ट हो गया।`,
    deviceDisconnected: (name) => `${name} डिस्कनेक्ट हो गया।`,
    scanStarted: 'स्मार्ट स्कैनिंग शुरू हुई।',
    scanPaused: 'स्मार्ट स्कैनिंग रुकी हुई है।',
    scanResumed: 'स्मार्ट स्कैनिंग फिर शुरू हुई।',
    repeatedPhrase: 'पिछला संदेश दोहरा रहा हूँ।',
    emergencyTriggered: 'आपातकालीन अलर्ट सक्रिय हो गया। कृपया तुरंत मदद करें।',
    emergencyCleared: 'आपातकालीन अलर्ट बंद कर दिया गया।',
    noDeviceConnected: 'कोई लोकल गेटवे कनेक्ट नहीं है। पहले ESP32 Wi-Fi डिवाइस कनेक्ट करें।',
    commandAckOk: (device, state) => `${device} ने ${state} की पुष्टि की।`,
    commandFailed: (device) => `${device} से कोई पुष्टि प्राप्त नहीं हुई।`,
  },
};

export const UI_LABELS: Record<
  SupportedLanguage,
  {
    appName: string;
    tagline: string;
    navBoard: string;
    navBlind: string;
    navHandsFree: string;
    navAgent: string;
    navStudio: string;
    navEmergency: string;
    navConnect: string;
    speakNow: string;
    repeatLast: string;
    stopSpeech: string;
    startScanning: string;
    pauseScanning: string;
    resumeScanning: string;
    connectedDevicesHeading: string;
    offlineBadge: string;
  }
> = {
  'en-IN': {
    appName: 'EasyTalk',
    tagline: 'Your Voice, Your Way',
    navBoard: 'Board',
    navBlind: 'Blind Mode',
    navHandsFree: 'Hands-Free',
    navAgent: 'AI Agent',
    navStudio: 'Speech Studio',
    navEmergency: 'Emergency',
    navConnect: 'EasyTalk Connect',
    speakNow: 'Speak',
    repeatLast: 'Repeat Last',
    stopSpeech: 'Stop',
    startScanning: 'Start Scanning',
    pauseScanning: 'Pause Scanning',
    resumeScanning: 'Resume Scanning',
    connectedDevicesHeading: 'Connected Assistive Devices',
    offlineBadge: 'Offline Mode — Cached communication board is active.',
  },
  'te-IN': {
    appName: 'EasyTalk',
    tagline: 'మీ స్వరం, మీ మార్గం',
    navBoard: 'బోర్డ్',
    navBlind: 'బ్లైండ్ మోడ్',
    navHandsFree: 'హ్యాండ్స్-ఫ్రీ',
    navAgent: 'AI ఏజెంట్',
    navStudio: 'స్పీచ్ స్టూడియో',
    navEmergency: 'అత్యవసరం',
    navConnect: 'EasyTalk Connect',
    speakNow: 'మాట్లాడండి',
    repeatLast: 'మళ్లీ చదువు',
    stopSpeech: 'ఆపండి',
    startScanning: 'స్కానింగ్ ప్రారంభం',
    pauseScanning: 'స్కానింగ్ ఆపు',
    resumeScanning: 'కొనసాగించు',
    connectedDevicesHeading: 'కనెక్ట్ చేసిన సహాయక పరికరాలు',
    offlineBadge: 'ఆఫ్‌లైన్ మోడ్ — సేవ్ చేసిన బోర్డ్ పనిచేస్తోంది.',
  },
  'hi-IN': {
    appName: 'EasyTalk',
    tagline: 'आपकी आवाज़, आपका तरीका',
    navBoard: 'बोर्ड',
    navBlind: 'ब्लाइंड मोड',
    navHandsFree: 'हैंड्स-फ्री',
    navAgent: 'AI एजेंट',
    navStudio: 'स्पीच स्टूडियो',
    navEmergency: 'आपातकाल',
    navConnect: 'EasyTalk Connect',
    speakNow: 'बोलें',
    repeatLast: 'दोहराएँ',
    stopSpeech: 'रोकें',
    startScanning: 'स्कैनिंग शुरू करें',
    pauseScanning: 'रोकें',
    resumeScanning: 'फिर शुरू करें',
    connectedDevicesHeading: 'कनेक्टेड सहायक उपकरण',
    offlineBadge: 'ऑफ़लाइन मोड — कैश्ड संचार बोर्ड सक्रिय है।',
  },
};
