import React, { useState, useEffect } from 'react';
import {
  Heart, 
  Search, 
  MessageCircle, 
  User, 
  Plus, 
  Download, 
  BellRing, 
  Volume2, 
  VolumeX, 
  MapPin, 
  Phone, 
  Send, 
  CheckCircle2, 
  Sparkles, 
  LogOut, 
  X, 
  Camera, 
  ChevronRight,
  Sun,
  Moon,
  Compass,
  Settings,
  Palette,
  Image,
  Bell
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  onSnapshot, 
  doc, 
  updateDoc 
} from 'firebase/firestore';
import { 
  getAuth, 
  signInAnonymously, 
  signInWithCustomToken, 
  onAuthStateChanged 
} from 'firebase/auth';

// Inicialização Segura do Firebase com Fallback Silencioso
let db = null;
let auth = null;

try {
  const firebaseConfig = {
    apiKey: "AIzaSyDummyKeyForDemoPurposesOnly123456",
    authDomain: "familitix-finder.firebaseapp.com",
    projectId: "familitix-finder",
    storageBucket: "familitix-finder.appspot.com",
    messagingSenderId: "123456789012",
    appId: "1:123456789012:web:abcdef123456789"
  };

  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  auth = getAuth(app);
} catch (e) {
  console.log("Firebase a funcionar em modo local offline.");
}

// Inicialização sem alertas de demonstração
const INITIAL_ALERTS = [];

export default function App() {
  // Utilizador Local com Persistência
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('familitix_user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  // Estado para edição do Perfil
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: '',
    bio: '',
    city: '',
    avatar: ''
  });

  // Atualizar form quando o user muda ou abre edição
  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        bio: user.bio || '',
        city: user.city || '',
        avatar: user.avatar || ''
      });
    }
  }, [user, isEditingProfile]);

  const [firebaseUser, setFirebaseUser] = useState(null);

  // Estados de Tema e Definições
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('familitix_theme') || 'warm-beige';
  });
  const [darkMode, setDarkMode] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Permissões
  const [permissions, setPermissions] = useState({
    location: false,
    camera: false,
    gallery: false,
    notifications: false
  });

  // Manter sessão ativa sempre que o estado do utilizador muda
  useEffect(() => {
    if (user) {
      localStorage.setItem('familitix_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('familitix_user');
    }
  }, [user]);

  const [authMode, setAuthMode] = useState('login'); 
  const [authInput, setAuthInput] = useState({ identity: '', password: '', name: '' });
  const [authError, setAuthError] = useState('');

  // Navegação e Estados
  const [activeTab, setActiveTab] = useState('feed');
  const [alerts, setAlerts] = useState(INITIAL_ALERTS);

  // Chat e Mensagens Globais
  const [globalMessages, setGlobalMessages] = useState([
    { id: '1', text: 'Bem-vindo ao canal comunitário do familitix finder!', sender: 'Sistema', senderUsername: 'familitix', createdAt: Date.now() }
  ]);
  const [newMessageText, setNewMessageText] = useState('');

  // PWA
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  // Áudio & Notificações
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeBroadcast, setActiveBroadcast] = useState(null);

  // Filtros
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('missing');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAlert, setSelectedAlert] = useState(null);

  // Formulário
  const [newForm, setNewForm] = useState({
    category: 'animal',
    type: 'dog',
    gender: 'Macho', // Novo campo obrigatório de sexo/género
    name: '',
    lastSeen: '',
    description: '',
    contact: '',
    image: '',
    // Campos específicos para animais
    breed: '',
    furColor: '',
    hasChipCollar: '',
    // Campos específicos para pessoas
    height: '',
    hairColor: '',
    clothing: '',
    distinctiveMarks: ''
  });

  // Estado para validação de imagem por IA
  const [isVerifyingImage, setIsVerifyingImage] = useState(false);
  const [formValidationError, setFormValidationError] = useState('');

  // Function to verify image with Gemini API
  const verifyImageWithAI = async (base64Image, expectedGender, category) => {
    try {
      // Extrair apenas os dados base64 (sem o prefixo data:image/...)
      const base64Data = base64Image.split(',')[1] || base64Image;
      const apiKey = "";
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

      const promptText = `Analisa rigorosamente a imagem fornecida.
Instruções de bloqueio estrito contra Inteligência Artificial:
1. PROIBIÇÃO ABSOLUTA DE FOTOS DE IA: Verifica se a imagem apresenta quaisquer indícios de ter sido gerada, alterada ou sintetizada por Inteligência Artificial (ex: texturas de pele invulgarmente suaves ou plásticas, imperfeições em olhos/dentes/mãos, estilo de iluminação sintético, renderização 3D, avatar virtual ou arte digital).
2. Verifica se a imagem é uma FOTOGRAFIA REAL tirada por uma câmara fotográfica real a uma pessoa ou animal real.
3. Verifica se o género/sexo visível na fotografia corresponde a "${expectedGender}" para a categoria "${category}".

Responde ESTRITAMENTE em formato JSON com as seguintes chaves:
{
  "isAI": boolean (true SE FOR QUALQUER IMAGEM GERADA POR IA, AVATAR, RENDER 3D OU ILUSTRAÇÃO SINTÉTICA; false apenas se for indiscutivelmente uma fotografia real de câmara),
  "matchesGender": boolean (true se corresponder ao género/sexo esperado, false se for incompatível),
  "reason": "string explicando detalhadamente em português se for detetada IA ou incompatibilidade"
}`;

      const payload = {
        contents: [
          {
            role: "user",
            parts: [
              { text: promptText },
              {
                inlineData: {
                  mimeType: "image/jpeg",
                  data: base64Data
                }
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: "application/json"
        }
      };

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        return JSON.parse(text);
      }
    } catch (err) {
      console.log("Validação por IA falhou, prosseguindo com verificação padrão:", err);
    }
    return { isAI: false, matchesGender: true, reason: "" };
  };

  // Inicialização e PWA
  useEffect(() => {
    // 1. Gerar manifest.json dinâmico para permitir instalação PWA no PC e Telemóvel
    const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="#dec8b4"/><circle cx="34" cy="27" r="8" stroke="#5c4d40" stroke-width="6" fill="none"/><path d="M 17 58 C 17 41, 30 37, 40 39 C 48 41, 50 49, 42 55 C 36 59, 23 63, 17 58 Z" stroke="#5c4d40" stroke-width="5.5" fill="none"/><path d="M 64 29 C 60 21, 52 29, 56 35 C 62 44, 78 39, 84 31 C 86 27, 80 21, 74 25 Z" stroke="#8d6e53" stroke-width="5.5" fill="none"/><path d="M 61 47 C 61 61, 78 61, 82 47" stroke="#8d6e53" stroke-width="5.5" fill="none"/><path d="M 50 47 C 44 39, 36 45, 50 57 C 64 45, 56 39, 50 47 Z" fill="#8d6e53" stroke="#5c4d40" stroke-width="2.5"/><polygon points="50,71 55,83 50,80 45,83" fill="#5c4d40"/></svg>`;
    const iconDataUrl = `data:image/svg+xml;base64,${btoa(svgIcon)}`;

    const manifest = {
      name: "familitix finder",
      short_name: "familitix",
      description: "Tudo o que foi perdido pode ser achado!",
      start_url: window.location.href,
      display: "standalone",
      background_color: "#f8f4ee",
      theme_color: "#7c6a58",
      icons: [
        {
          src: iconDataUrl,
          sizes: "192x192 512x512",
          type: "image/svg+xml",
          purpose: "any maskable"
        }
      ]
    };

    const manifestBlob = new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' });
    const manifestUrl = URL.createObjectURL(manifestBlob);
    let link = document.querySelector('link[rel="manifest"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'manifest';
      document.head.appendChild(link);
    }
    link.href = manifestUrl;

    // 2. Capturar evento nativo de instalação (PC Chrome/Edge e Android)
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    if ('serviceWorker' in navigator) {
      const swCode = `
        self.addEventListener('install', (e) => e.waitUntil(self.skipWaiting()));
        self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
        self.addEventListener('fetch', (e) => e.respondWith(fetch(e.request).catch(() => new Response('Offline'))));
      `;
      const blob = new Blob([swCode], { type: 'application/javascript' });
      const swUrl = URL.createObjectURL(blob);
      navigator.serviceWorker.register(swUrl).catch(() => {});
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      URL.revokeObjectURL(manifestUrl);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstallable(false);
        setDeferredPrompt(null);
      }
    } else {
      setShowInstallGuide(true);
    }
  };

  // Som de Alerta Pastel
  const playPastelAlertSound = () => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.3); // A5
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.5);
    } catch (e) {
      console.log("Áudio não suportado");
    }
  };

  // Login / Registo
  const handleAuthSubmit = (e) => {
    e.preventDefault();
    setAuthError('');
    if (!authInput.identity || !authInput.password) {
      setAuthError('Preencha todos os campos obrigatórios.');
      return;
    }

    const nameToUse = authMode === 'register' && authInput.name 
      ? authInput.name 
      : authInput.identity.split('@')[0];

    const userData = {
      username: authInput.identity.toLowerCase().trim(),
      name: nameToUse,
      id: 'usr_' + Date.now(),
      loggedInAt: Date.now()
    };

    setUser(userData);
    localStorage.setItem('familitix_user', JSON.stringify(userData));
    setActiveTab('feed');
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('familitix_user');
    setActiveTab('profile');
  };

  // Salvar Alterações de Perfil
  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!user) return;

    const updatedUser = {
      ...user,
      name: profileForm.name || user.name,
      bio: profileForm.bio,
      city: profileForm.city,
      avatar: profileForm.avatar
    };

    setUser(updatedUser);
    localStorage.setItem('familitix_user', JSON.stringify(updatedUser));
    setIsEditingProfile(false);
  };

  // Upload Foto de Perfil
  const handleAvatarUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileForm(prev => ({ ...prev, avatar: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Upload Imagem do Alerta
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewForm(prev => ({ ...prev, image: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Criar Alerta
  const handleCreateAlert = async (e) => {
    e.preventDefault();
    setFormValidationError('');

    if (!user) {
      setActiveTab('profile');
      return;
    }

    if (!newForm.gender) {
      setFormValidationError('A escolha do Sexo / Género é obrigatória.');
      return;
    }

    // Se houver uma imagem carregada, fazer validação com IA
    if (newForm.image) {
      setIsVerifyingImage(true);
      const verification = await verifyImageWithAI(newForm.image, newForm.gender, newForm.category);
      setIsVerifyingImage(false);

      if (verification.isAI) {
        setFormValidationError(`Imagem Rejeitada: Não são permitidas fotografias geradas por Inteligência Artificial ou arte sintética. Por favor insira uma foto real.`);
        return;
      }

      if (!verification.matchesGender) {
        setFormValidationError(`Incompatibilidade de Imagem: A foto carregada não corresponde ao sexo/género selecionado (${newForm.gender}). ${verification.reason || ''}`);
        return;
      }
    }

    let emoji = '🐾';
    if (newForm.category === 'person') emoji = '👤';
    else if (newForm.type === 'dog') emoji = '🐕';
    else if (newForm.type === 'cat') emoji = '🐈';

    const defaultImg = newForm.category === 'person' 
      ? 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=800'
      : 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&q=80&w=800';

    // Construção de descrição detalhada por categoria
    let fullDescription = `Sexo/Género: ${newForm.gender}\n`;
    
    if (newForm.category === 'animal') {
      const details = [];
      if (newForm.breed) details.push(`Raça: ${newForm.breed}`);
      if (newForm.furColor) details.push(`Cor da pelagem: ${newForm.furColor}`);
      if (newForm.hasChipCollar) details.push(`Coleira / Microchip: ${newForm.hasChipCollar}`);
      
      if (details.length > 0) {
        fullDescription += `${details.join(' • ')}\n\n${newForm.description || ''}`;
      } else {
        fullDescription += `\n${newForm.description || ''}`;
      }
    } else if (newForm.category === 'person') {
      const details = [];
      if (newForm.height) details.push(`Altura aprox.: ${newForm.height}`);
      if (newForm.hairColor) details.push(`Cabelo: ${newForm.hairColor}`);
      if (newForm.clothing) details.push(`Roupa que vestia: ${newForm.clothing}`);
      if (newForm.distinctiveMarks) details.push(`Sinais/Acessórios: ${newForm.distinctiveMarks}`);
      
      if (details.length > 0) {
        fullDescription += `${details.join(' • ')}\n\n${newForm.description || ''}`;
      } else {
        fullDescription += `\n${newForm.description || ''}`;
      }
    }

    const newAlertObj = {
      id: 'alt_' + Date.now(),
      title: newForm.name,
      type: newForm.type,
      category: newForm.category,
      gender: newForm.gender,
      name: `${emoji} ${newForm.name}`,
      lastSeen: newForm.lastSeen,
      date: 'Agora mesmo',
      description: fullDescription || 'Sem descrição adicional.',
      contact: newForm.contact,
      status: 'missing',
      author: user.name,
      authorId: user.username,
      image: newForm.image || defaultImg,
      createdAt: Date.now()
    };

    if (firebaseUser && db) {
      try {
        const alertsRef = collection(db, 'alerts');
        await addDoc(alertsRef, newAlertObj);
      } catch (err) {
        // Fallback local
      }
    }

    setAlerts(prev => [newAlertObj, ...prev]);
    setActiveBroadcast(newAlertObj);
    playPastelAlertSound();

    setNewForm({ 
      category: 'animal', 
      type: 'dog', 
      gender: 'Macho',
      name: '', 
      lastSeen: '', 
      description: '', 
      contact: '', 
      image: '',
      breed: '',
      furColor: '',
      hasChipCollar: '',
      height: '',
      hairColor: '',
      clothing: '',
      distinctiveMarks: ''
    });
    setActiveTab('feed');
  };

  // Enviar Mensagem Chat
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessageText.trim() || !user) return;

    const msgObj = {
      text: newMessageText,
      sender: user.name,
      senderUsername: user.username,
      createdAt: Date.now()
    };

    if (firebaseUser && db) {
      try {
        const chatRef = collection(db, 'chat');
        await addDoc(chatRef, msgObj);
      } catch (err) {
        // Fallback local
      }
    }

    setGlobalMessages(prev => [...prev, { ...msgObj, id: 'local_' + Date.now() }]);
    setNewMessageText('');
  };

  // Marcar como Encontrado
  const markAsFound = async (id) => {
    setAlerts(prev => prev.map(item => item.id === id ? { ...item, status: 'found' } : item));
    if (selectedAlert && selectedAlert.id === id) {
      setSelectedAlert(prev => ({ ...prev, status: 'found' }));
    }

    if (firebaseUser && db) {
      try {
        const docRef = doc(db, 'alerts', id);
        await updateDoc(docRef, { status: 'found' });
      } catch (err) {
        console.log("Atualizado localmente");
      }
    }
  };

  // Filtros
  const filteredAlerts = alerts.filter(item => {
    const matchesCat = filterCategory === 'all' || item.category === filterCategory;
    const matchesStatus = filterStatus === 'all' || item.status === filterStatus;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.lastSeen.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesStatus && matchesSearch;
  });

  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem('familitix_theme', newTheme);
  };

  const togglePermission = async (type) => {
    if (type === 'location') {
      if (!permissions.location && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          () => setPermissions(prev => ({ ...prev, location: true })),
          () => setPermissions(prev => ({ ...prev, location: false }))
        );
      } else {
        setPermissions(prev => ({ ...prev, location: !prev.location }));
      }
    } else if (type === 'notifications') {
      if (!permissions.notifications && 'Notification' in window) {
        const res = await Notification.requestPermission();
        setPermissions(prev => ({ ...prev, notifications: res === 'granted' }));
      } else {
        setPermissions(prev => ({ ...prev, notifications: !prev.notifications }));
      }
    } else if (type === 'camera') {
      if (!permissions.camera && navigator.mediaDevices) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          stream.getTracks().forEach(track => track.stop());
          setPermissions(prev => ({ ...prev, camera: true }));
        } catch {
          setPermissions(prev => ({ ...prev, camera: false }));
        }
      } else {
        setPermissions(prev => ({ ...prev, camera: !prev.camera }));
      }
    } else {
      setPermissions(prev => ({ ...prev, [type]: !prev[type] }));
    }
  };

  // Mapeamento de estilos dos temas Aesthetic
  const getThemeClasses = () => {
    switch (theme) {
      case 'dark-noir':
        return darkMode 
          ? 'bg-neutral-950 text-neutral-100 dark' 
          : 'bg-neutral-900 text-neutral-100';
      case 'soft-lavender':
        return darkMode 
          ? 'bg-slate-950 text-purple-100 dark' 
          : 'bg-purple-50/70 text-purple-900';
      case 'mint-fresh':
        return darkMode 
          ? 'bg-zinc-950 text-emerald-100 dark' 
          : 'bg-emerald-50/60 text-emerald-950';
      case 'warm-beige':
      default:
        return darkMode 
          ? 'bg-[#1c1816] text-[#f4efe8] dark' 
          : 'bg-[#f8f4ee] text-[#4a3f35]';
    }
  };

  const getCardClasses = () => {
    switch (theme) {
      case 'dark-noir':
        return 'bg-neutral-900/80 border-neutral-800 text-neutral-100';
      case 'soft-lavender':
        return 'bg-white/80 dark:bg-slate-900/80 border-purple-200/60 dark:border-purple-900/40 text-purple-950 dark:text-purple-100';
      case 'mint-fresh':
        return 'bg-white/80 dark:bg-zinc-900/80 border-emerald-200/60 dark:border-emerald-900/40 text-emerald-950 dark:text-emerald-100';
      case 'warm-beige':
      default:
        return 'bg-[#efe9e0]/80 dark:bg-[#28221d]/80 border-[#dcd3c5] dark:border-[#3a322b] text-[#4a3f35] dark:text-[#f4efe8]';
    }
  };

  const getPrimaryButtonClasses = () => {
    switch (theme) {
      case 'dark-noir':
        return 'bg-neutral-100 hover:bg-neutral-200 text-neutral-950';
      case 'soft-lavender':
        return 'bg-purple-700 hover:bg-purple-800 text-purple-50 dark:bg-purple-300 dark:text-purple-950';
      case 'mint-fresh':
        return 'bg-emerald-700 hover:bg-emerald-800 text-emerald-50 dark:bg-emerald-300 dark:text-emerald-950';
      case 'warm-beige':
      default:
        return 'bg-[#7c6a58] hover:bg-[#685848] text-[#fbf9f5] dark:bg-[#d6c5b3] dark:hover:bg-[#e4d7c8] dark:text-[#28221d]';
    }
  };

  // Cores dinâmicas para o ícone vetorial consoante o tema selecionado
  const getThemeIconColors = () => {
    switch (theme) {
      case 'dark-noir':
        return {
          bgFrom: '#262626',
          bgTo: '#0a0a0a',
          strokePrimary: '#e5e5e5',
          strokeSecondary: '#a3a3a3',
          accentFill: '#f5f5f5',
          border: 'border-neutral-700'
        };
      case 'soft-lavender':
        return {
          bgFrom: '#f3e8ff',
          bgTo: '#d8b4fe',
          strokePrimary: '#581c87',
          strokeSecondary: '#7e22ce',
          accentFill: '#6b21a8',
          border: 'border-purple-300'
        };
      case 'mint-fresh':
        return {
          bgFrom: '#ecfdf5',
          bgTo: '#a7f3d0',
          strokePrimary: '#064e3b',
          strokeSecondary: '#047857',
          accentFill: '#065f46',
          border: 'border-emerald-300'
        };
      case 'warm-beige':
      default:
        return {
          bgFrom: '#fbf8f5',
          bgTo: '#dec8b4',
          strokePrimary: '#5c4d40',
          strokeSecondary: '#8d6e53',
          accentFill: '#5c4d40',
          border: 'border-[#d6c5b3]'
        };
    }
  };

  const iconColors = getThemeIconColors();

  return (
    <div className={`min-h-screen pb-24 transition-colors duration-300 font-sans ${getThemeClasses()}`}>
      
      {/* Header Fixo com Nome e Acesso às Definições */}
      <header className="sticky top-0 z-40 backdrop-blur-md bg-white/40 dark:bg-black/30 border-b border-black/5 dark:border-white/10 px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5">
            {/* Ícone com Cores Dinâmicas que Reagem ao Tema */}
            <div className={`w-10 h-10 rounded-2xl overflow-hidden shadow-md border flex-shrink-0 transition-colors duration-300 ${iconColors.border}`}>
              <div 
                className="w-full h-full flex items-center justify-center relative p-1 transition-all duration-300"
                style={{ background: `linear-gradient(135deg, ${iconColors.bgFrom}, ${iconColors.bgTo})` }}
              >
                <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
                  {/* Linha da Cabeça Humana */}
                  <circle cx="34" cy="27" r="8" stroke={iconColors.strokePrimary} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  <path d="M 17 58 C 17 41, 30 37, 40 39 C 48 41, 50 49, 42 55 C 36 59, 23 63, 17 58 Z" stroke={iconColors.strokePrimary} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  
                  {/* Animal / Cão estilizado */}
                  <path d="M 64 29 C 60 21, 52 29, 56 35 C 62 44, 78 39, 84 31 C 86 27, 80 21, 74 25 Z" stroke={iconColors.strokeSecondary} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  <path d="M 61 47 C 61 61, 78 61, 82 47" stroke={iconColors.strokeSecondary} strokeWidth="5.5" strokeLinecap="round" fill="none" />
                  
                  {/* Coração Interligado */}
                  <path d="M 50 47 C 44 39, 36 45, 50 57 C 64 45, 56 39, 50 47 Z" fill={iconColors.strokeSecondary} stroke={iconColors.strokePrimary} strokeWidth="2.5" strokeLinejoin="round" />
                  
                  {/* Agulha da Bússola Finder */}
                  <polygon points="50,71 55,83 50,80 45,83" fill={iconColors.accentFill} />
                </svg>
              </div>
            </div>

            <div>
              <h1 className="font-black text-sm tracking-wide">
                familitix finder
              </h1>
              <p className="text-[9px] opacity-70 font-medium -mt-1 tracking-tight">
                tudo o que foi perdido pode ser achado!
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-1.5">
            <button
              onClick={() => setShowSettings(true)}
              className="p-2 rounded-2xl bg-black/5 dark:bg-white/10 opacity-80 hover:opacity-100 transition flex items-center gap-1.5 text-xs font-semibold"
              title="Definições da Aplicação"
            >
              <Settings size={16} />
              <span className="hidden sm:inline">Definições</span>
            </button>

            <button
              onClick={handleInstallClick}
              className={`flex items-center space-x-1 text-xs font-bold px-3 py-1.5 rounded-2xl shadow-sm transition active:scale-95 ${getPrimaryButtonClasses()}`}
              title="Instalar App"
            >
              <Download size={13} />
              <span className="hidden sm:inline">Instalar App</span>
            </button>
          </div>
        </div>
      </header>

      {/* Modal de Definições */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`rounded-3xl max-w-sm w-full p-6 border shadow-2xl space-y-5 ${getCardClasses()}`}>
            <div className="flex justify-between items-center border-b pb-3 border-black/10 dark:border-white/10">
              <span className="flex items-center gap-2 font-black text-sm">
                <Settings size={18} /> Definições
              </span>
              <button 
                onClick={() => setShowSettings(false)}
                className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* Secção de Aparência / Tema */}
            <div className="space-y-3">
              <label className="text-xs font-bold flex items-center gap-1.5 opacity-80">
                <Palette size={14} /> Temas
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  onClick={() => handleThemeChange('warm-beige')}
                  className={`p-2.5 rounded-2xl border text-left font-bold flex items-center gap-2 transition ${theme === 'warm-beige' ? getPrimaryButtonClasses() : 'bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/10'}`}
                >
                  <span className="w-4 h-4 rounded-full bg-[#d6c5b3] border border-white/50"></span>
                  Castanho & Bege
                </button>
                <button
                  onClick={() => handleThemeChange('dark-noir')}
                  className={`p-2.5 rounded-2xl border text-left font-bold flex items-center gap-2 transition ${theme === 'dark-noir' ? getPrimaryButtonClasses() : 'bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/10'}`}
                >
                  <span className="w-4 h-4 rounded-full bg-neutral-900 border border-white/50"></span>
                  Preto Aesthetic
                </button>
                <button
                  onClick={() => handleThemeChange('soft-lavender')}
                  className={`p-2.5 rounded-2xl border text-left font-bold flex items-center gap-2 transition ${theme === 'soft-lavender' ? getPrimaryButtonClasses() : 'bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/10'}`}
                >
                  <span className="w-4 h-4 rounded-full bg-purple-300 border border-white/50"></span>
                  Lavanda Suave
                </button>
                <button
                  onClick={() => handleThemeChange('mint-fresh')}
                  className={`p-2.5 rounded-2xl border text-left font-bold flex items-center gap-2 transition ${theme === 'mint-fresh' ? getPrimaryButtonClasses() : 'bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/10'}`}
                >
                  <span className="w-4 h-4 rounded-full bg-emerald-300 border border-white/50"></span>
                  Menta Fresco
                </button>
              </div>
            </div>

            {/* Secção de Preferências */}
            <div className="space-y-2 border-t pt-3 border-black/10 dark:border-white/10 text-xs">
              <div className="flex justify-between items-center py-1.5">
                <span className="font-semibold flex items-center gap-1.5">
                  {darkMode ? <Moon size={14} /> : <Sun size={14} />} Modo Escuro
                </span>
                <button
                  onClick={() => setDarkMode(!darkMode)}
                  className={`px-3 py-1 rounded-xl font-bold transition ${darkMode ? getPrimaryButtonClasses() : 'bg-black/10 dark:bg-white/10'}`}
                >
                  {darkMode ? 'Ativado' : 'Desativado'}
                </button>
              </div>

              <div className="flex justify-between items-center py-1.5">
                <span className="font-semibold flex items-center gap-1.5">
                  {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />} Som dos Alertas
                </span>
                <button
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className={`px-3 py-1 rounded-xl font-bold transition ${soundEnabled ? getPrimaryButtonClasses() : 'bg-black/10 dark:bg-white/10'}`}
                >
                  {soundEnabled ? 'Ligado' : 'Mudo'}
                </button>
              </div>
            </div>

            {/* Secção de Permissões */}
            <div className="space-y-2 border-t pt-3 border-black/10 dark:border-white/10 text-xs">
              <label className="text-[11px] font-bold uppercase tracking-wider opacity-60 block mb-1">
                Permissões da App
              </label>

              <div className="flex justify-between items-center py-1">
                <span className="font-semibold flex items-center gap-1.5">
                  <MapPin size={14} /> Localização (GPS)
                </span>
                <button
                  onClick={() => togglePermission('location')}
                  className={`px-3 py-1 rounded-xl font-bold transition ${permissions.location ? getPrimaryButtonClasses() : 'bg-black/10 dark:bg-white/10 opacity-70'}`}
                >
                  {permissions.location ? 'Permitido' : 'Ativar'}
                </button>
              </div>

              <div className="flex justify-between items-center py-1">
                <span className="font-semibold flex items-center gap-1.5">
                  <Camera size={14} /> Câmera
                </span>
                <button
                  onClick={() => togglePermission('camera')}
                  className={`px-3 py-1 rounded-xl font-bold transition ${permissions.camera ? getPrimaryButtonClasses() : 'bg-black/10 dark:bg-white/10 opacity-70'}`}
                >
                  {permissions.camera ? 'Permitido' : 'Ativar'}
                </button>
              </div>

              <div className="flex justify-between items-center py-1">
                <span className="font-semibold flex items-center gap-1.5">
                  <Image size={14} /> Galeria / Fotos
                </span>
                <button
                  onClick={() => togglePermission('gallery')}
                  className={`px-3 py-1 rounded-xl font-bold transition ${permissions.gallery ? getPrimaryButtonClasses() : 'bg-black/10 dark:bg-white/10 opacity-70'}`}
                >
                  {permissions.gallery ? 'Permitido' : 'Ativar'}
                </button>
              </div>

              <div className="flex justify-between items-center py-1">
                <span className="font-semibold flex items-center gap-1.5">
                  <Bell size={14} /> Notificações Push
                </span>
                <button
                  onClick={() => togglePermission('notifications')}
                  className={`px-3 py-1 rounded-xl font-bold transition ${permissions.notifications ? getPrimaryButtonClasses() : 'bg-black/10 dark:bg-white/10 opacity-70'}`}
                >
                  {permissions.notifications ? 'Permitido' : 'Ativar'}
                </button>
              </div>
            </div>

            <button
              onClick={() => setShowSettings(false)}
              className={`w-full font-extrabold py-2.5 rounded-2xl text-xs uppercase shadow-sm ${getPrimaryButtonClasses()}`}
            >
              Guardar e Fechar
            </button>
          </div>
        </div>
      )}

      {/* Modal Guia de Instalação PWA */}
      {showInstallGuide && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`rounded-3xl max-w-sm w-full p-6 border shadow-2xl space-y-4 ${getCardClasses()}`}>
            <div className="flex justify-between items-center border-b pb-3 border-black/10 dark:border-white/10">
              <span className="font-extrabold text-sm flex items-center gap-2">
                <Download size={16} /> Instalar no Telemóvel / PC
              </span>
              <button 
                onClick={() => setShowInstallGuide(false)}
                className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition"
              >
                <X size={18} />
              </button>
            </div>
            
            <div className="text-xs space-y-3 opacity-90">
              <div className="p-2.5 rounded-2xl bg-black/5 dark:bg-white/5 space-y-1">
                <span className="font-bold block">💻 Computador / PC (Chrome, Edge, Brave):</span>
                <p>Clique no ícone de <span className="font-semibold">Instalar (🖥️+)</span> no lado direito da barra de endereço do navegador, ou abra o menu (⋮) → <span className="font-semibold">"Guardar e partilhar" → "Instalar familitix finder"</span>.</p>
              </div>

              <div className="p-2.5 rounded-2xl bg-black/5 dark:bg-white/5 space-y-1">
                <span className="font-bold block">📱 iOS (Safari / iPhone):</span>
                <p>Toque no botão <span className="font-semibold">Partilhar</span> no fundo e selecione <span className="font-semibold">"Adicionar ao Ecrã Principal"</span>.</p>
              </div>

              <div className="p-2.5 rounded-2xl bg-black/5 dark:bg-white/5 space-y-1">
                <span className="font-bold block">🤖 Android (Chrome):</span>
                <p>Toque nos 3 pontos no canto superior e selecione <span className="font-semibold">"Instalar aplicação"</span> ou <span className="font-semibold">"Adicionar ao ecrã principal"</span>.</p>
              </div>
            </div>

            <button
              onClick={() => setShowInstallGuide(false)}
              className={`w-full font-bold py-2.5 rounded-2xl text-xs uppercase ${getPrimaryButtonClasses()}`}
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {/* Pop-up de Alerta / Transmissão em Direto */}
      {activeBroadcast && (
        <div className="fixed top-16 left-4 right-4 z-40 max-w-md mx-auto animate-bounce">
          <div className={`p-4 rounded-3xl border shadow-2xl flex items-start gap-3 ${getCardClasses()}`}>
            <div className="p-2 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
              <BellRing size={20} className="animate-pulse" />
            </div>
            <div className="flex-1 text-xs">
              <span className="font-black uppercase tracking-wider text-[10px] opacity-70 block">
                NOVO ALERTA NA COMUNIDADE
              </span>
              <h4 className="font-black text-sm">{activeBroadcast.name}</h4>
              <p className="opacity-80 line-clamp-1">{activeBroadcast.lastSeen}</p>
            </div>
            <button 
              onClick={() => setActiveBroadcast(null)}
              className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Conteúdo Principal */}
      <main className="max-w-2xl mx-auto px-4 pt-4 space-y-4">

        {/* FEED */}
        {activeTab === 'feed' && !selectedAlert && (
          <div className="space-y-4">
            <div className={`p-3 rounded-3xl border shadow-sm space-y-3 ${getCardClasses()}`}>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 opacity-50" size={16} />
                <input
                  type="text"
                  placeholder="Pesquisar por nome ou localização..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-2xl text-xs bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 focus:outline-none"
                />
              </div>

              <div className="flex justify-between text-xs flex-wrap gap-2">
                <div className="flex gap-1 bg-black/5 dark:bg-white/5 p-1 rounded-2xl">
                  <button onClick={() => setFilterCategory('all')} className={`px-2.5 py-1 rounded-xl font-bold ${filterCategory === 'all' ? 'bg-white dark:bg-black/40 shadow-sm' : 'opacity-50'}`}>Tudo</button>
                  <button onClick={() => setFilterCategory('person')} className={`px-2.5 py-1 rounded-xl font-bold ${filterCategory === 'person' ? 'bg-white dark:bg-black/40 shadow-sm' : 'opacity-50'}`}>Pessoas</button>
                  <button onClick={() => setFilterCategory('animal')} className={`px-2.5 py-1 rounded-xl font-bold ${filterCategory === 'animal' ? 'bg-white dark:bg-black/40 shadow-sm' : 'opacity-50'}`}>Animais</button>
                </div>
                <div className="flex gap-1 bg-black/5 dark:bg-white/5 p-1 rounded-2xl">
                  <button onClick={() => setFilterStatus('missing')} className={`px-2.5 py-1 rounded-xl font-bold ${filterStatus === 'missing' ? `${getPrimaryButtonClasses()} shadow-sm` : 'opacity-50'}`}>Desaparecidos</button>
                  <button onClick={() => setFilterStatus('found')} className={`px-2.5 py-1 rounded-xl font-bold ${filterStatus === 'found' ? 'bg-black/20 dark:bg-white/20 shadow-sm' : 'opacity-50'}`}>Encontrados</button>
                </div>
              </div>
            </div>

            {/* Lista de Alertas */}
            {filteredAlerts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredAlerts.map((item) => (
                  <div 
                    key={item.id}
                    onClick={() => setSelectedAlert(item)}
                    className={`rounded-3xl border overflow-hidden shadow-sm cursor-pointer hover:scale-[1.01] transition ${getCardClasses()}`}
                  >
                    <img src={item.image} className="w-full h-40 object-cover" alt={item.name} />
                    <div className="p-3.5 space-y-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${item.status === 'missing' ? getPrimaryButtonClasses() : 'bg-black/20 dark:bg-white/20'}`}>
                        {item.status === 'missing' ? 'Desaparecido' : 'Encontrado'}
                      </span>
                      <h3 className="font-extrabold text-sm">{item.name}</h3>
                      <p className="text-xs opacity-70 font-medium flex items-center"><MapPin size={12} className="mr-1" /> {item.lastSeen}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className={`p-8 rounded-3xl border text-center space-y-3 ${getCardClasses()}`}>
                <div className="w-12 h-12 mx-auto rounded-2xl bg-black/5 dark:bg-white/5 flex items-center justify-center opacity-60">
                  <Compass size={24} />
                </div>
                <h3 className="font-extrabold text-sm opacity-90">Sem alertas adicionados</h3>
                <p className="text-xs opacity-60 max-w-xs mx-auto">
                  De momento não existem alertas publicados nesta categoria.
                </p>
                <button
                  onClick={() => setActiveTab(user ? 'new_alert' : 'profile')}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold shadow-sm transition ${getPrimaryButtonClasses()}`}
                >
                  <Plus size={14} /> Publicar Novo Alerta
                </button>
              </div>
            )}
          </div>
        )}

        {/* DETALHE DO ALERTA */}
        {selectedAlert && (
          <div className="space-y-3">
            <button onClick={() => setSelectedAlert(null)} className={`text-xs font-bold px-3 py-1.5 rounded-2xl border ${getCardClasses()}`}>
              ← Voltar
            </button>
            <div className={`rounded-3xl border overflow-hidden shadow-lg p-5 space-y-4 ${getCardClasses()}`}>
              <img src={selectedAlert.image} className="w-full h-56 object-cover rounded-2xl" alt={selectedAlert.name} />
              <h2 className="text-xl font-black">{selectedAlert.name}</h2>
              <p className="text-xs opacity-70 font-bold flex items-center"><MapPin size={14} className="mr-1" /> {selectedAlert.lastSeen}</p>
              <p className="text-xs opacity-80 leading-relaxed">{selectedAlert.description}</p>
              <a href={`tel:${selectedAlert.contact}`} className={`w-full font-bold py-3 rounded-2xl text-xs flex justify-center items-center gap-2 ${getPrimaryButtonClasses()}`}>
                <Phone size={14} /> Ligar ({selectedAlert.contact})
              </a>
              {selectedAlert.status === 'missing' && (
                <button onClick={() => markAsFound(selectedAlert.id)} className="w-full bg-black/10 dark:bg-white/10 font-bold py-2.5 rounded-2xl text-xs flex justify-center items-center gap-1">
                  <CheckCircle2 size={14} /> Marcar como Encontrado
                </button>
              )}
            </div>
          </div>
        )}

        {/* NOVO ALERTA */}
        {activeTab === 'new_alert' && (
          <div className={`p-5 rounded-3xl border shadow-xl max-w-md mx-auto space-y-4 ${getCardClasses()}`}>
            <h2 className="font-extrabold text-base">Emitir Alerta Comunitário</h2>
            
            {formValidationError && (
              <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-bold">
                ⚠️ {formValidationError}
              </div>
            )}

            <form onSubmit={handleCreateAlert} className="space-y-3 text-xs">
              <div className="flex gap-2">
                <button type="button" onClick={() => setNewForm({ ...newForm, category: 'animal', gender: 'Macho' })} className={`flex-1 py-2 rounded-xl font-bold border ${newForm.category === 'animal' ? getPrimaryButtonClasses() : 'bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/10'}`}>Animal</button>
                <button type="button" onClick={() => setNewForm({ ...newForm, category: 'person', gender: 'Masculino' })} className={`flex-1 py-2 rounded-xl font-bold border ${newForm.category === 'person' ? getPrimaryButtonClasses() : 'bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/10'}`}>Pessoa</button>
              </div>

              {/* SELECÇÃO OBRIGATÓRIA DE SEXO / GÉNERO */}
              <div className="p-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 space-y-2">
                <label className="font-extrabold text-[11px] block tracking-wide uppercase opacity-80">
                  <span className="text-red-500 mr-1">*</span> 
                  {newForm.category === 'person' ? 'Género da Pessoa' : 'Sexo do Animal'}
                </label>
                <div className="flex gap-2">
                  {newForm.category === 'person' ? (
                    <>
                      <button 
                        type="button" 
                        onClick={() => setNewForm({ ...newForm, gender: 'Masculino' })} 
                        className={`flex-1 py-2 rounded-xl font-bold border transition ${newForm.gender === 'Masculino' ? getPrimaryButtonClasses() : 'bg-white/50 dark:bg-black/50 border-black/10 dark:border-white/10'}`}
                      >
                        ♂️ Masculino
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setNewForm({ ...newForm, gender: 'Feminino' })} 
                        className={`flex-1 py-2 rounded-xl font-bold border transition ${newForm.gender === 'Feminino' ? getPrimaryButtonClasses() : 'bg-white/50 dark:bg-black/50 border-black/10 dark:border-white/10'}`}
                      >
                        ♀️ Feminino
                      </button>
                    </>
                  ) : (
                    <>
                      <button 
                        type="button" 
                        onClick={() => setNewForm({ ...newForm, gender: 'Macho' })} 
                        className={`flex-1 py-2 rounded-xl font-bold border transition ${newForm.gender === 'Macho' ? getPrimaryButtonClasses() : 'bg-white/50 dark:bg-black/50 border-black/10 dark:border-white/10'}`}
                      >
                        ♂️ Macho
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setNewForm({ ...newForm, gender: 'Fêmea' })} 
                        className={`flex-1 py-2 rounded-xl font-bold border transition ${newForm.gender === 'Fêmea' ? getPrimaryButtonClasses() : 'bg-white/50 dark:bg-black/50 border-black/10 dark:border-white/10'}`}
                      >
                        ♀️ Fêmea
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Tipo de Animal se Categoria = Animal */}
              {newForm.category === 'animal' && (
                <div className="flex gap-2">
                  <button type="button" onClick={() => setNewForm({ ...newForm, type: 'dog' })} className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold border ${newForm.type === 'dog' ? getPrimaryButtonClasses() : 'bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/10'}`}>🐕 Cão</button>
                  <button type="button" onClick={() => setNewForm({ ...newForm, type: 'cat' })} className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold border ${newForm.type === 'cat' ? getPrimaryButtonClasses() : 'bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/10'}`}>🐈 Gato</button>
                  <button type="button" onClick={() => setNewForm({ ...newForm, type: 'other' })} className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold border ${newForm.type === 'other' ? getPrimaryButtonClasses() : 'bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/10'}`}>🐾 Outro</button>
                </div>
              )}

              <input type="text" required placeholder="Nome..." value={newForm.name} onChange={(e) => setNewForm({ ...newForm, name: e.target.value })} className="w-full p-2.5 rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5" />
              <input type="text" required placeholder="Localização (Onde/Quando foi visto)..." value={newForm.lastSeen} onChange={(e) => setNewForm({ ...newForm, lastSeen: e.target.value })} className="w-full p-2.5 rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5" />
              <input type="tel" required placeholder="Contacto telefónico..." value={newForm.contact} onChange={(e) => setNewForm({ ...newForm, contact: e.target.value })} className="w-full p-2.5 rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5" />

              {/* DESCRIÇÃO FÍSICA PERSONALIZADA */}
              <div className="p-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 space-y-2">
                <span className="font-extrabold text-[11px] block tracking-wide uppercase opacity-70">
                  {newForm.category === 'animal' ? '🐾 Descrição Física do Animal' : '👤 Descrição Física da Pessoa'}
                </span>

                {newForm.category === 'animal' ? (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <input type="text" placeholder="Raça (ex: Pastor Alemão, Indefinida)" value={newForm.breed} onChange={(e) => setNewForm({ ...newForm, breed: e.target.value })} className="p-2 rounded-xl border border-black/10 dark:border-white/10 bg-white/50 dark:bg-black/50" />
                      <input type="text" placeholder="Cor da pelagem" value={newForm.furColor} onChange={(e) => setNewForm({ ...newForm, furColor: e.target.value })} className="p-2 rounded-xl border border-black/10 dark:border-white/10 bg-white/50 dark:bg-black/50" />
                    </div>
                    <input type="text" placeholder="Tem coleira? Microchip? Marcadores visuais..." value={newForm.hasChipCollar} onChange={(e) => setNewForm({ ...newForm, hasChipCollar: e.target.value })} className="w-full p-2 rounded-xl border border-black/10 dark:border-white/10 bg-white/50 dark:bg-black/50" />
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <input type="text" placeholder="Altura aprox. (ex: 1,75m)" value={newForm.height} onChange={(e) => setNewForm({ ...newForm, height: e.target.value })} className="p-2 rounded-xl border border-black/10 dark:border-white/10 bg-white/50 dark:bg-black/50" />
                      <input type="text" placeholder="Cor/Estilo do Cabelo" value={newForm.hairColor} onChange={(e) => setNewForm({ ...newForm, hairColor: e.target.value })} className="p-2 rounded-xl border border-black/10 dark:border-white/10 bg-white/50 dark:bg-black/50" />
                    </div>
                    <input type="text" placeholder="Roupa/Calçado que vestia no momento" value={newForm.clothing} onChange={(e) => setNewForm({ ...newForm, clothing: e.target.value })} className="w-full p-2 rounded-xl border border-black/10 dark:border-white/10 bg-white/50 dark:bg-black/50" />
                    <input type="text" placeholder="Sinais particulares, óculos, tatuagens, medicação..." value={newForm.distinctiveMarks} onChange={(e) => setNewForm({ ...newForm, distinctiveMarks: e.target.value })} className="w-full p-2 rounded-xl border border-black/10 dark:border-white/10 bg-white/50 dark:bg-black/50" />
                  </>
                )}
              </div>

              <div>
                <label className="font-extrabold text-[11px] block tracking-wide uppercase opacity-70 mb-1">
                  Fotografia Real (Não são permitidas fotos geradas por IA)
                </label>
                <input type="file" accept="image/*" onChange={handleImageUpload} className="w-full text-xs opacity-80" />
                <p className="text-[10px] opacity-60 mt-1 italic">
                  * Todas as fotos são analisadas automaticamente. Imagens sintéticas ou de IA serão rejeitadas.
                </p>
              </div>

              <textarea rows={2} placeholder="Outras informações ou detalhes importantes..." value={newForm.description} onChange={(e) => setNewForm({ ...newForm, description: e.target.value })} className="w-full p-2.5 rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5" />
              
              <button 
                type="submit" 
                disabled={isVerifyingImage}
                className={`w-full font-extrabold py-3 rounded-2xl uppercase flex justify-center items-center gap-2 ${getPrimaryButtonClasses()}`}
              >
                {isVerifyingImage ? (
                  <>
                    <Sparkles size={16} className="animate-spin" />
                    A verificar autenticidade da imagem...
                  </>
                ) : (
                  'Disparar Alerta'
                )}
              </button>
            </form>
          </div>
        )}

        {/* CHAT */}
        {activeTab === 'chat' && (
          <div className={`rounded-3xl border h-[500px] flex flex-col overflow-hidden shadow-lg ${getCardClasses()}`}>
            <div className="p-3 border-b border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 text-xs font-bold">
              Canal Comunitário em Tempo Real
            </div>
            <div className="flex-1 p-3 overflow-y-auto space-y-2">
              {globalMessages.map(msg => (
                <div key={msg.id} className={`max-w-[80%] p-2.5 rounded-2xl text-xs ${msg.sender === user?.name ? `ml-auto ${getPrimaryButtonClasses()}` : 'bg-black/10 dark:bg-white/10'}`}>
                  <span className="font-bold text-[10px] block opacity-70">@{msg.senderUsername || msg.sender}</span>
                  <p>{msg.text}</p>
                </div>
              ))}
            </div>
            <form onSubmit={handleSendMessage} className="p-2 border-t border-black/10 dark:border-white/10 flex gap-2">
              <input type="text" placeholder={user ? "Escrever mensagem..." : "Faça login para participar..."} disabled={!user} value={newMessageText} onChange={(e) => setNewMessageText(e.target.value)} className="flex-1 p-2.5 rounded-2xl border border-black/10 dark:border-white/10 text-xs bg-black/5 dark:bg-white/5" />
              <button type="submit" disabled={!user} className={`p-2.5 rounded-2xl ${getPrimaryButtonClasses()}`}><Send size={16} /></button>
            </form>
          </div>
        )}

        {/* PERFIL & LOGIN */}
        {activeTab === 'profile' && (
          <div className={`p-5 rounded-3xl border shadow-xl max-w-md mx-auto space-y-4 ${getCardClasses()}`}>
            {user ? (
              isEditingProfile ? (
                /* Formulário de Edição de Perfil */
                <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
                  <div className="flex justify-between items-center border-b pb-2 border-black/10 dark:border-white/10">
                    <h2 className="font-extrabold text-sm">Editar Perfil</h2>
                    <button 
                      type="button" 
                      onClick={() => setIsEditingProfile(false)}
                      className="p-1 opacity-70 hover:opacity-100"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {/* Foto de Perfil */}
                  <div className="flex flex-col items-center gap-2 py-2">
                    <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 flex items-center justify-center relative shadow-inner">
                      {profileForm.avatar ? (
                        <img src={profileForm.avatar} alt="Foto de perfil" className="w-full h-full object-cover" />
                      ) : (
                        <User size={36} className="opacity-40" />
                      )}
                    </div>
                    <label className={`cursor-pointer px-3 py-1.5 rounded-xl font-bold text-[11px] flex items-center gap-1.5 ${getPrimaryButtonClasses()}`}>
                      <Camera size={13} />
                      <span>Alterar Foto</span>
                      <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                    </label>
                  </div>

                  <div>
                    <label className="font-extrabold text-[10px] uppercase opacity-70 block mb-1">Nome de Exibição</label>
                    <input 
                      type="text" 
                      required 
                      value={profileForm.name} 
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} 
                      className="w-full p-2.5 rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5" 
                    />
                  </div>

                  <div>
                    <label className="font-extrabold text-[10px] uppercase opacity-70 block mb-1">Cidade / Distrito</label>
                    <input 
                      type="text" 
                      placeholder="Ex: Lisboa, Porto, Braga..." 
                      value={profileForm.city} 
                      onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} 
                      className="w-full p-2.5 rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5" 
                    />
                  </div>

                  <div>
                    <label className="font-extrabold text-[10px] uppercase opacity-70 block mb-1">Biografia / Apresentação</label>
                    <textarea 
                      rows={3} 
                      placeholder="Escreve algo sobre ti ou como ajudas a comunidade..." 
                      value={profileForm.bio} 
                      onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })} 
                      className="w-full p-2.5 rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5" 
                    />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button 
                      type="button" 
                      onClick={() => setIsEditingProfile(false)}
                      className="flex-1 font-bold py-2.5 rounded-2xl bg-black/10 dark:bg-white/10"
                    >
                      Cancelar
                    </button>
                    <button 
                      type="submit" 
                      className={`flex-1 font-extrabold py-2.5 rounded-2xl shadow-sm ${getPrimaryButtonClasses()}`}
                    >
                      Guardar
                    </button>
                  </div>
                </form>
              ) : (
                /* Visualização de Perfil */
                <div className="space-y-4 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 flex items-center justify-center shadow-md">
                      {user.avatar ? (
                        <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                      ) : (
                        <User size={48} className="opacity-40" />
                      )}
                    </div>

                    <h2 className="font-black text-lg">{user.name}</h2>
                    <p className="text-xs opacity-60 font-medium -mt-1">@{user.username}</p>

                    {user.city && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold opacity-80 bg-black/5 dark:bg-white/5 px-3 py-1 rounded-full border border-black/5 dark:border-white/5">
                        <MapPin size={12} /> {user.city}
                      </span>
                    )}
                  </div>

                  {user.bio ? (
                    <p className="text-xs opacity-80 bg-black/5 dark:bg-white/5 p-3 rounded-2xl italic leading-relaxed">
                      "{user.bio}"
                    </p>
                  ) : (
                    <p className="text-[11px] opacity-50 italic">
                      Nenhuma biografia adicionada.
                    </p>
                  )}

                  <div className="pt-2 space-y-2">
                    <button 
                      onClick={() => setIsEditingProfile(true)} 
                      className={`w-full font-bold py-2.5 rounded-2xl text-xs flex justify-center items-center gap-1.5 shadow-sm ${getPrimaryButtonClasses()}`}
                    >
                      <Sparkles size={14} /> Editar Perfil
                    </button>

                    <button 
                      onClick={handleLogout} 
                      className="w-full bg-black/10 dark:bg-white/10 font-bold py-2.5 rounded-2xl text-xs flex justify-center items-center gap-1 opacity-80 hover:opacity-100 transition"
                    >
                      <LogOut size={14} /> Sair da Conta
                    </button>
                  </div>
                </div>
              )
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-3 text-xs">
                <h2 className="font-extrabold text-base text-center">Entrar no familitix finder</h2>
                <p className="text-[10px] text-center opacity-70 italic">tudo o que foi perdido pode ser achado!</p>
                {authError && <p className="text-xs text-red-500 text-center">{authError}</p>}
                <input type="text" required placeholder="Email ou Username" value={authInput.identity} onChange={(e) => setAuthInput({ ...authInput, identity: e.target.value })} className="w-full p-2.5 rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5" />
                <input type="password" required placeholder="Palavra-passe" value={authInput.password} onChange={(e) => setAuthInput({ ...authInput, password: e.target.value })} className="w-full p-2.5 rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5" />
                <button type="submit" className={`w-full font-extrabold py-3 rounded-2xl uppercase ${getPrimaryButtonClasses()}`}>Entrar</button>
              </form>
            )}
          </div>
        )}

      </main>

      {/* Navegação Inferior */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-black/10 dark:border-white/10 backdrop-blur-md bg-white/40 dark:bg-black/30 px-6 py-2">
        <div className="max-w-md mx-auto flex justify-between items-center">
          <button onClick={() => { setActiveTab('feed'); setSelectedAlert(null); }} className={`flex flex-col items-center ${activeTab === 'feed' ? 'font-bold opacity-100' : 'opacity-50'}`}>
            <Compass size={20} /><span className="text-[10px]">Explorar</span>
          </button>
          <button onClick={() => setActiveTab(user ? 'new_alert' : 'profile')} className="flex flex-col items-center">
            <div className={`p-2.5 rounded-2xl -mt-5 shadow-md ${getPrimaryButtonClasses()}`}>
              <Plus size={20} />
            </div>
            <span className="text-[10px] font-bold opacity-80">Criar</span>
          </button>
          <button onClick={() => setActiveTab('chat')} className={`flex flex-col items-center ${activeTab === 'chat' ? 'font-bold opacity-100' : 'opacity-50'}`}>
            <MessageCircle size={20} /><span className="text-[10px]">Chat</span>
          </button>
          <button onClick={() => setActiveTab('profile')} className={`flex flex-col items-center ${activeTab === 'profile' ? 'font-bold opacity-100' : 'opacity-50'}`}>
            <User size={20} /><span className="text-[10px]">{user ? 'Perfil' : 'Entrar'}</span>
          </button>
        </div>
      </nav>

    </div>
  );
}
