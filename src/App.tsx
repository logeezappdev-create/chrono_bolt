import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Square, Plus, Clock, History, Download, X, CreditCard as Edit2, Check, Wifi, WifiOff, BarChart3, FileText, Settings, Save, Trash2, Volume2, VolumeX, Vibrate, Activity, AlertCircle, Eye } from 'lucide-react';
import { saveSettings, loadSettings, saveHistoryItem, loadHistoryItems } from './supabaseClient';

const App = () => {
  const [state, setState] = useState({
    isOnline: navigator.onLine,
    currentTab: 'chronos',
    mainTimer: { running: false, paused: false, time: 0, startTime: null },
    customFields: [],
    activeIncidents: [],
    completedIncidents: [],
    historyItems: [],
    templates: [],
    settings: {
      vibrationsEnabled: true,
      soundsEnabled: true,
      alertThreshold: 5,
      historyExpandedView: true,
      mainTimerStyle: 'distinct',
      showCustomStatsPanel: true,
      customLabels: {
        incident: 'Incident',
        process: 'Process Principal',
        template: 'Template'
      },
      incidentCustomFields: [],
      processCustomFields: [],
      customStats: [],
      customCalculations: [],
      countCategories: [
        { label: 'QUALITÉ', id: 1 },
        { label: 'NON QUALITÉ', id: 2 }
      ]
    },
    showInstallPrompt: false,
    editingHistory: null,
    showModal: false,
    modalConfig: {},
    showFieldModal: false,
    newFieldLabel: '',
    showTemplateModal: false,
    newTemplateName: '',
    showIncidentFieldModal: false,
    newIncidentField: { label: '', type: 'text', options: '' },
    showProcessFieldModal: false,
    newProcessField: { label: '', type: 'text', options: '' },
    editingField: null,
    editingFieldType: null,
    editingLabel: null,
    editingLabelKey: null,
    showCustomStatModal: false,
    newCustomStat: { label: '', field: '', calculation: 'count', formula: '', formulaFields: [] },
    showCustomCalculationModal: false,
    newCustomCalculation: { name: '', type: 'count' },
    alertedTimers: new Set(),
    showIncidentCategoryChart: true,
    editingHistoryIncident: null,
    editingHistoryItem: null,
    selectedHistoryId: null
  });

  const refs = {
    deferredPrompt: useRef(null),
    mainInterval: useRef(null),
    incidentIntervals: useRef({}),
    audioContext: useRef(null)
  };

  useEffect(() => {
    try {
      refs.audioContext.current = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {}
  }, []);

  const playBeep = (freq = 800, dur = 200) => {
    if (!state.settings.soundsEnabled || !refs.audioContext.current) return;
    try {
      const ctx = refs.audioContext.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + dur / 1000);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + dur / 1000);
    } catch (e) {
      console.error('Erreur audio:', e);
    }
  };

  const vibrate = (pattern = [200]) => {
    if (!state.settings.vibrationsEnabled) return;
    if (navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  };

  useEffect(() => {
    const handleOnline = () => setState(prev => ({ ...prev, isOnline: true }));
    const handleOffline = () => setState(prev => ({ ...prev, isOnline: false }));
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const loadData = async () => {
      const settingsResult = await loadSettings();
      if (settingsResult.success && settingsResult.data) {
        const loadedSettings = settingsResult.data;

        if (loadedSettings.incidentCustomFields) {
          loadedSettings.incidentCustomFields = loadedSettings.incidentCustomFields.map(field => ({
            ...field,
            showInHistory: field.showInHistory !== undefined ? field.showInHistory : true
          }));
        }

        setState(prev => ({
          ...prev,
          settings: { ...prev.settings, ...loadedSettings }
        }));
      }

      const historyResult = await loadHistoryItems();
      if (historyResult.success && historyResult.data) {
        setState(prev => ({
          ...prev,
          historyItems: historyResult.data
        }));
      }
    };

    const saved = localStorage.getItem('chronoData');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        const loadedSettings = data.settings || {};

        if (loadedSettings.incidentCustomFields) {
          loadedSettings.incidentCustomFields = loadedSettings.incidentCustomFields.map(field => ({
            ...field,
            showInHistory: field.showInHistory !== undefined ? field.showInHistory : true
          }));
        }

        setState(prev => ({
          ...prev,
          historyItems: data.history || [],
          customFields: data.customFields || [],
          templates: data.templates || [],
          settings: { ...prev.settings, ...loadedSettings }
        }));
      } catch (e) {}
    }

    loadData();

    if (!saved) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(9, 15, 0, 0);

      const sampleData = {
        id: Date.now() - 86400000,
        type: 'Process Principal',
        category: 'Process',
        description: 'Process audité: Waterspider2\nStation: Station 1',
        duration: 2294000,
        timestamp: yesterday.toISOString(),
        incidents: [
          {
            id: 1,
            category: 'Qualité',
            description: 'Station 1',
            duration: 416000,
            timestamp: new Date(yesterday.getTime() + 60000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 2,
            category: 'Qualité',
            description: 'Station 2',
            duration: 49000,
            timestamp: new Date(yesterday.getTime() + 120000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 3,
            category: 'Qualité',
            description: 'Station 3',
            duration: 34000,
            timestamp: new Date(yesterday.getTime() + 180000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 4,
            category: 'Qualité',
            description: 'Station 4',
            duration: 47000,
            timestamp: new Date(yesterday.getTime() + 240000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 5,
            category: 'Non Qualité',
            description: 'Aucune description',
            duration: 44000,
            timestamp: new Date(yesterday.getTime() + 300000).toISOString(),
            customFieldValues: { Option: 'Déplacement' }
          },
          {
            id: 6,
            category: 'Non Qualité',
            description: 'Aucune description',
            duration: 36000,
            timestamp: new Date(yesterday.getTime() + 360000).toISOString(),
            customFieldValues: { Option: 'Déplacement' }
          },
          {
            id: 7,
            category: 'Qualité',
            description: 'Station 1',
            duration: 56000,
            timestamp: new Date(yesterday.getTime() + 420000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 8,
            category: 'Qualité',
            description: 'Station 2',
            duration: 43000,
            timestamp: new Date(yesterday.getTime() + 480000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 9,
            category: 'Non Qualité',
            description: 'Aucune description',
            duration: 42000,
            timestamp: new Date(yesterday.getTime() + 540000).toISOString(),
            customFieldValues: { Option: 'Déplacement' }
          },
          {
            id: 10,
            category: 'Qualité',
            description: 'Station 3',
            duration: 38000,
            timestamp: new Date(yesterday.getTime() + 600000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 11,
            category: 'Non Qualité',
            description: 'Aucune description',
            duration: 67000,
            timestamp: new Date(yesterday.getTime() + 660000).toISOString(),
            customFieldValues: { Option: 'Déplacement' }
          },
          {
            id: 12,
            category: 'Qualité',
            description: 'Station 4',
            duration: 51000,
            timestamp: new Date(yesterday.getTime() + 720000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 13,
            category: 'Non Qualité',
            description: 'Aucune description',
            duration: 61000,
            timestamp: new Date(yesterday.getTime() + 780000).toISOString(),
            customFieldValues: { Option: 'Déplacement' }
          },
          {
            id: 14,
            category: 'Qualité',
            description: 'Station 1',
            duration: 46000,
            timestamp: new Date(yesterday.getTime() + 840000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 15,
            category: 'Non Qualité',
            description: 'Aucune description',
            duration: 59000,
            timestamp: new Date(yesterday.getTime() + 900000).toISOString(),
            customFieldValues: { Option: 'Déplacement' }
          },
          {
            id: 16,
            category: 'Qualité',
            description: 'Station 2',
            duration: 44000,
            timestamp: new Date(yesterday.getTime() + 960000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 17,
            category: 'Qualité',
            description: 'Station 3',
            duration: 41000,
            timestamp: new Date(yesterday.getTime() + 1020000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 18,
            category: 'Non Qualité',
            description: 'Aucune description',
            duration: 48000,
            timestamp: new Date(yesterday.getTime() + 1080000).toISOString(),
            customFieldValues: { Option: 'Déplacement' }
          },
          {
            id: 19,
            category: 'Qualité',
            description: 'Station 4',
            duration: 52000,
            timestamp: new Date(yesterday.getTime() + 1140000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 20,
            category: 'Non Qualité',
            description: 'Aucune description',
            duration: 45000,
            timestamp: new Date(yesterday.getTime() + 1200000).toISOString(),
            customFieldValues: { Option: 'Déplacement' }
          },
          {
            id: 21,
            category: 'Qualité',
            description: 'Station 1',
            duration: 39000,
            timestamp: new Date(yesterday.getTime() + 1260000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 22,
            category: 'Qualité',
            description: 'Station 2',
            duration: 50000,
            timestamp: new Date(yesterday.getTime() + 1320000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 23,
            category: 'Non Qualité',
            description: 'Aucune description',
            duration: 53000,
            timestamp: new Date(yesterday.getTime() + 1380000).toISOString(),
            customFieldValues: { Option: 'Chargement uboat' }
          },
          {
            id: 24,
            category: 'Qualité',
            description: 'Station 3',
            duration: 37000,
            timestamp: new Date(yesterday.getTime() + 1440000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 25,
            category: 'Non Qualité',
            description: 'Aucune description',
            duration: 55000,
            timestamp: new Date(yesterday.getTime() + 1500000).toISOString(),
            customFieldValues: { Option: 'Déplacement' }
          },
          {
            id: 26,
            category: 'Qualité',
            description: 'Station 4',
            duration: 48000,
            timestamp: new Date(yesterday.getTime() + 1560000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 27,
            category: 'Qualité',
            description: 'Station 1',
            duration: 43000,
            timestamp: new Date(yesterday.getTime() + 1620000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 28,
            category: 'Non Qualité',
            description: 'Aucune description',
            duration: 62000,
            timestamp: new Date(yesterday.getTime() + 1680000).toISOString(),
            customFieldValues: { Option: 'Déplacement' }
          },
          {
            id: 29,
            category: 'Qualité',
            description: 'Station 2',
            duration: 40000,
            timestamp: new Date(yesterday.getTime() + 1740000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 30,
            category: 'Qualité',
            description: 'Station 3',
            duration: 35000,
            timestamp: new Date(yesterday.getTime() + 1800000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 31,
            category: 'Non Qualité',
            description: 'Aucune description',
            duration: 58000,
            timestamp: new Date(yesterday.getTime() + 1860000).toISOString(),
            customFieldValues: { Option: 'Déplacement' }
          },
          {
            id: 32,
            category: 'Qualité',
            description: 'Station 4',
            duration: 49000,
            timestamp: new Date(yesterday.getTime() + 1920000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          },
          {
            id: 33,
            category: 'Qualité',
            description: 'Station 1',
            duration: 47000,
            timestamp: new Date(yesterday.getTime() + 1980000).toISOString(),
            customFieldValues: { Option: 'Livraison' }
          }
        ]
      };

      setState(prev => ({
        ...prev,
        historyItems: [sampleData]
      }));
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('chronoData', JSON.stringify({
        history: state.historyItems,
        customFields: state.customFields,
        templates: state.templates,
        settings: state.settings
      }));
    } catch (e) {}
  }, [state.historyItems, state.customFields, state.templates, state.settings]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      saveSettings(state.settings);
    }, 1000);

    return () => clearTimeout(timeoutId);
  }, [state.settings]);

  useEffect(() => {
    if (state.mainTimer.running && !state.mainTimer.paused) {
      refs.mainInterval.current = setInterval(() => {
        setState(prev => ({
          ...prev,
          mainTimer: { ...prev.mainTimer, time: Date.now() - prev.mainTimer.startTime }
        }));
      }, 100);
    } else {
      if (refs.mainInterval.current) {
        clearInterval(refs.mainInterval.current);
        refs.mainInterval.current = null;
      }
    }
    return () => { if (refs.mainInterval.current) clearInterval(refs.mainInterval.current); };
  }, [state.mainTimer.running, state.mainTimer.paused, state.mainTimer.startTime]);

  useEffect(() => {
    state.activeIncidents.forEach(inc => {
      if (inc.running && !inc.paused) {
        if (!refs.incidentIntervals.current[inc.id]) {
          refs.incidentIntervals.current[inc.id] = setInterval(() => {
            setState(prev => ({
              ...prev,
              activeIncidents: prev.activeIncidents.map(i =>
                i.id === inc.id ? { ...i, time: Date.now() - i.startTime } : i
              )
            }));
          }, 100);
        }
      } else {
        if (refs.incidentIntervals.current[inc.id]) {
          clearInterval(refs.incidentIntervals.current[inc.id]);
          delete refs.incidentIntervals.current[inc.id];
        }
      }
    });
    return () => {
      Object.values(refs.incidentIntervals.current).forEach(i => { if (i) clearInterval(i); });
      refs.incidentIntervals.current = {};
    };
  }, [state.activeIncidents]);

  const formatTime = (ms) => {
    const s = Math.floor(ms / 1000);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const evaluateFormula = (formula, fieldValues) => {
    if (!formula) return 0;

    let expression = formula;
    const matches = formula.match(/\[([^\]]+)\]/g);

    if (matches) {
      matches.forEach(match => {
        const fieldName = match.slice(1, -1);
        const value = parseFloat(fieldValues[fieldName]) || 0;
        expression = expression.replace(match, value);
      });
    }

    try {
      return eval(expression);
    } catch (e) {
      console.error('Formula evaluation error:', e);
      return 0;
    }
  };

  const openModal = (title, message, buttons) => {
    setState(prev => ({ ...prev, showModal: true, modalConfig: { title, message, buttons } }));
  };

  const closeModal = () => {
    setState(prev => ({ ...prev, showModal: false, modalConfig: {} }));
  };

  const startMainTimer = () => {
    playBeep(600, 150);
    vibrate([100]);
    setState(prev => ({
      ...prev,
      mainTimer: { running: true, paused: false, time: 0, startTime: Date.now() },
      completedIncidents: [],
      alertedTimers: new Set()
    }));
  };

  const togglePauseMain = () => {
    playBeep(700, 100);
    vibrate([50]);
    setState(prev => ({
      ...prev,
      mainTimer: prev.mainTimer.paused
        ? { ...prev.mainTimer, paused: false, startTime: Date.now() - prev.mainTimer.time }
        : { ...prev.mainTimer, paused: true }
    }));
  };

  const stopMainTimer = () => {
    openModal('Arrêter le chronomètre', 'Que voulez-vous faire ?', [
      { label: 'Continuer', onClick: closeModal, color: 'blue' },
      {
        label: 'Enregistrer',
        onClick: () => {
          const allInc = [
            ...state.completedIncidents,
            ...state.activeIncidents.map(i => ({
              id: i.id,
              category: i.category || 'Non catégorisé',
              description: i.description || 'Aucune description',
              duration: i.time,
              timestamp: new Date().toISOString(),
              customFieldValues: i.customFieldValues || {}
            }))
          ];

          let desc = '';
          state.customFields.forEach(f => {
            if (desc) desc += '\n';
            desc += `${f.label}: ${f.value || 'Non renseigné'}`;
          });
          
          if (state.settings.processCustomFields) {
            state.settings.processCustomFields.forEach(field => {
              const value = state[`processField_${field.label}`] || 'Non renseigné';
              if (desc) desc += '\n';
              desc += `${field.label}: ${value}`;
            });
          }

          if (!desc) desc = 'Process';
          
          setState(prev => ({
            ...prev,
            historyItems: [...prev.historyItems, {
              id: Date.now(),
              type: 'Process Principal',
              category: 'Process',
              description: desc,
              duration: prev.mainTimer.time,
              timestamp: new Date().toISOString(),
              incidents: allInc
            }],
            mainTimer: { running: false, paused: false, time: 0, startTime: null },
            activeIncidents: [],
            completedIncidents: [],
            customFields: []
          }));
          closeModal();
          playBeep(900, 200);
          vibrate([200, 100, 200]);
        },
        color: 'green'
      },
      {
        label: 'Supprimer',
        onClick: () => {
          setState(prev => ({
            ...prev,
            mainTimer: { running: false, paused: false, time: 0, startTime: null },
            activeIncidents: [],
            completedIncidents: []
          }));
          closeModal();
          vibrate([300]);
        },
        color: 'red'
      }
    ]);
  };

  const addIncident = () => {
    if (!state.mainTimer.running) {
      openModal('Chrono principal requis', 'Démarrez le chronomètre principal avant.', [
        { label: 'OK', onClick: closeModal, color: 'orange' }
      ]);
      return;
    }
    if (state.activeIncidents.length >= 3) {
      openModal('Limite atteinte', 'Maximum 3 incidents simultanés.', [
        { label: 'OK', onClick: closeModal, color: 'blue' }
      ]);
      return;
    }
    playBeep(600, 150);
    vibrate([100]);
    setState(prev => ({
      ...prev,
      activeIncidents: [...prev.activeIncidents, {
        id: Date.now(),
        running: true,
        paused: false,
        time: 0,
        startTime: Date.now(),
        category: '',
        description: '',
        showForm: false,
        customFieldValues: {}
      }]
    }));
  };

  const stopIncident = (id) => {
    const inc = state.activeIncidents.find(i => i.id === id);
    if (!inc) return;
    openModal('Arrêter l\'incident', 'Que voulez-vous faire ?', [
      { label: 'Continuer', onClick: closeModal, color: 'blue' },
      {
        label: 'Enregistrer',
        onClick: () => {
          setState(prev => ({
            ...prev,
            completedIncidents: [...prev.completedIncidents, {
              id: inc.id,
              category: inc.category || 'Non catégorisé',
              description: inc.description || 'Aucune description',
              duration: inc.time,
              timestamp: new Date().toISOString(),
              customFieldValues: inc.customFieldValues || {}
            }],
            activeIncidents: prev.activeIncidents.filter(i => i.id !== id)
          }));
          if (refs.incidentIntervals.current[id]) {
            clearInterval(refs.incidentIntervals.current[id]);
            delete refs.incidentIntervals.current[id];
          }
          closeModal();
          playBeep(900, 200);
          vibrate([200, 100, 200]);
        },
        color: 'green'
      },
      {
        label: 'Supprimer',
        onClick: () => {
          setState(prev => ({
            ...prev,
            activeIncidents: prev.activeIncidents.filter(i => i.id !== id)
          }));
          if (refs.incidentIntervals.current[id]) {
            clearInterval(refs.incidentIntervals.current[id]);
            delete refs.incidentIntervals.current[id];
          }
          closeModal();
          vibrate([300]);
        },
        color: 'red'
      }
    ]);
  };

  const exportToJSON = () => {
    const data = JSON.stringify({
      history: state.historyItems,
      templates: state.templates,
      exportDate: new Date().toISOString()
    }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `chronometrage_backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    playBeep(1000, 200);
    vibrate([100, 50, 100]);
  };

  const exportToCSV = () => {
    if (state.historyItems.length === 0) {
      openModal('Aucune donnée', 'Aucune donnée à exporter.', [{ label: 'OK', onClick: closeModal, color: 'blue' }]);
      return;
    }

    let csv = 'Date,Durée Process,Nombre Incidents,Durée Total Incidents\n';

    state.historyItems.forEach(item => {
      const date = new Date(item.timestamp).toLocaleString('fr-FR');
      const duration = formatTime(item.duration * 1000);
      const incidentCount = item.incidents?.length || 0;
      const totalIncidentDuration = item.incidents?.reduce((sum, inc) => sum + inc.duration, 0) || 0;
      const incidentDurationFormatted = formatTime(totalIncidentDuration * 1000);

      csv += `"${date}","${duration}",${incidentCount},"${incidentDurationFormatted}"\n`;

      item.incidents?.forEach(inc => {
        const incDuration = formatTime(inc.duration * 1000);
        const firstField = state.settings.incidentCustomFields?.[0];
        const category = firstField ? (inc.customFieldValues?.[firstField.label] || '') : '';
        csv += `,"${incDuration}","${category}","${inc.description || ''}"\n`;
      });
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `chronometrage_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    playBeep(1000, 200);
    vibrate([100, 50, 100]);
  };

  const exportToTXT = () => {
    if (state.historyItems.length === 0) {
      openModal('Aucune donnée', 'Aucune donnée à exporter.', [{ label: 'OK', onClick: closeModal, color: 'blue' }]);
      return;
    }

    let txt = '='.repeat(60) + '\n';
    txt += 'RAPPORT DE CHRONOMÉTRAGE\n';
    txt += `Date d'export: ${new Date().toLocaleString('fr-FR')}\n`;
    txt += '='.repeat(60) + '\n\n';

    state.historyItems.forEach((item, idx) => {
      txt += `----- Process #${idx + 1} -----\n`;
      txt += `Date: ${new Date(item.timestamp).toLocaleString('fr-FR')}\n`;
      txt += `Durée: ${formatTime(item.duration * 1000)}\n`;
      txt += `Nombre d'incidents: ${item.incidents?.length || 0}\n`;

      if (item.customFieldValues && Object.keys(item.customFieldValues).length > 0) {
        txt += '\nChamps personnalisés:\n';
        Object.entries(item.customFieldValues).forEach(([key, value]) => {
          txt += `  - ${key}: ${value}\n`;
        });
      }

      if (item.incidents && item.incidents.length > 0) {
        txt += '\nIncidents:\n';
        item.incidents.forEach((inc, incIdx) => {
          txt += `  ${incIdx + 1}. Durée: ${formatTime(inc.duration * 1000)}\n`;

          if (inc.customFieldValues && Object.keys(inc.customFieldValues).length > 0) {
            Object.entries(inc.customFieldValues).forEach(([key, value]) => {
              txt += `     ${key}: ${value}\n`;
            });
          }

          if (inc.description) {
            txt += `     Description: ${inc.description}\n`;
          }
          txt += '\n';
        });
      }

      txt += '\n';
    });

    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `chronometrage_${new Date().toISOString().split('T')[0]}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    playBeep(1000, 200);
    vibrate([100, 50, 100]);
  };

  const exportToPDF = () => {
    if (state.historyItems.length === 0) {
      openModal('Aucune donnée', 'Aucune donnée à exporter.', [{ label: 'OK', onClick: closeModal, color: 'blue' }]);
      return;
    }

    let html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Rapport de Chronométrage</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; }
    h1 { color: #7c3aed; border-bottom: 3px solid #7c3aed; padding-bottom: 10px; }
    h2 { color: #f97316; margin-top: 30px; }
    .info { background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0; }
    .incident { background: #fef3c7; padding: 10px; margin: 10px 0; border-left: 4px solid #f59e0b; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
    th { background-color: #7c3aed; color: white; }
    tr:nth-child(even) { background-color: #f9fafb; }
    .footer { margin-top: 50px; text-align: center; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <h1>📊 RAPPORT DE CHRONOMÉTRAGE</h1>
  <div class="info">
    <strong>Date d'export:</strong> ${new Date().toLocaleString('fr-FR')}<br>
    <strong>Nombre de process:</strong> ${state.historyItems.length}<br>
    <strong>Total incidents:</strong> ${state.historyItems.reduce((sum, item) => sum + (item.incidents?.length || 0), 0)}
  </div>

  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Date</th>
        <th>Durée Process</th>
        <th>Incidents</th>
      </tr>
    </thead>
    <tbody>`;

    state.historyItems.forEach((item, idx) => {
      html += `
      <tr>
        <td>${idx + 1}</td>
        <td>${new Date(item.timestamp).toLocaleString('fr-FR')}</td>
        <td>${formatTime(item.duration * 1000)}</td>
        <td>${item.incidents?.length || 0}</td>
      </tr>`;
    });

    html += `
    </tbody>
  </table>

  <h2>Détails des Process</h2>`;

    state.historyItems.forEach((item, idx) => {
      html += `
  <div style="page-break-inside: avoid;">
    <h3>Process #${idx + 1} - ${new Date(item.timestamp).toLocaleString('fr-FR')}</h3>
    <p><strong>Durée:</strong> ${formatTime(item.duration * 1000)}</p>`;

      if (item.customFieldValues && Object.keys(item.customFieldValues).length > 0) {
        html += '<p><strong>Champs personnalisés:</strong></p><ul>';
        Object.entries(item.customFieldValues).forEach(([key, value]) => {
          html += `<li>${key}: ${value}</li>`;
        });
        html += '</ul>';
      }

      if (item.incidents && item.incidents.length > 0) {
        html += '<h4>Incidents:</h4>';
        item.incidents.forEach((inc, incIdx) => {
          html += `<div class="incident">
            <strong>Incident ${incIdx + 1}</strong> - Durée: ${formatTime(inc.duration * 1000)}<br>`;

          if (inc.customFieldValues && Object.keys(inc.customFieldValues).length > 0) {
            Object.entries(inc.customFieldValues).forEach(([key, value]) => {
              html += `${key}: ${value}<br>`;
            });
          }

          if (inc.description) {
            html += `Description: ${inc.description}<br>`;
          }
          html += '</div>';
        });
      }
      html += '</div>';
    });

    html += `
  <div class="footer">
    Généré par Application de Chronométrage - ${new Date().toLocaleDateString('fr-FR')}
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `chronometrage_${new Date().toISOString().split('T')[0]}.html`;
    link.click();
    URL.revokeObjectURL(url);

    openModal(
      'Export PDF',
      'Le fichier HTML a été téléchargé. Ouvrez-le dans votre navigateur et utilisez "Imprimer > Enregistrer au format PDF" pour créer un PDF.',
      [{ label: 'OK', onClick: closeModal, color: 'blue' }]
    );

    playBeep(1000, 200);
    vibrate([100, 50, 100]);
  };

  const getStats = () => {
    const totalProcTime = state.historyItems.reduce((s, i) => s + i.duration, 0);
    const avgProcTime = state.historyItems.length > 0 ? totalProcTime / state.historyItems.length : 0;
    const allInc = state.historyItems.flatMap(i => i.incidents || []);
    const totalIncTime = allInc.reduce((s, i) => s + i.duration, 0);
    const avgIncTime = allInc.length > 0 ? totalIncTime / allInc.length : 0;
    const avgIncPerProc = state.historyItems.length > 0 ? allInc.length / state.historyItems.length : 0;
    const incByCat = {};
    return {
      totalProcess: state.historyItems.length,
      totalIncidents: allInc.length,
      totalProcessTime: totalProcTime,
      avgProcessTime: avgProcTime,
      totalIncidentTime: totalIncTime,
      avgIncidentTime: avgIncTime,
      avgIncidentsPerProcess: avgIncPerProc,
      incidentsByCategory: incByCat
    };
  };

  const stats = getStats();

  const getTimerStyle = () => {
    switch (state.settings.mainTimerStyle) {
      case 'distinct':
        return { container: 'bg-gradient-to-br from-purple-500 to-purple-700 border border-white/20', timeSize: 'text-6xl', timeColor: 'text-white', label: 'text-white', badge: true };
      case 'moderate':
        return { container: 'bg-white/70 backdrop-blur-xl border border-white/20', timeSize: 'text-5xl', timeColor: 'text-purple-700', label: 'text-purple-700', badge: true };
      default:
        return { container: 'bg-white/70 backdrop-blur-xl border border-white/20', timeSize: 'text-5xl', timeColor: 'text-purple-700', label: 'text-purple-700', badge: true };
    }
  };

  const styles = getTimerStyle();

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50 p-4 pb-24">
      {state.mainTimer.running && state.currentTab === 'chronos' && (
        <div className="fixed top-0 left-0 right-0 bg-gradient-to-br from-white/90 via-purple-50/90 to-blue-50/90 backdrop-blur-2xl border-b-4 border-purple-300/50 p-5 shadow-[0_10px_40px_rgba(139,92,246,0.3)] z-40">
          <div className="max-w-md mx-auto">
            <div className="flex items-center justify-between mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <div className="text-xs font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">
                    {state.settings.customLabels.process || 'PROCESS'}
                  </div>
                  {state.mainTimer.paused && (
                    <div className="text-xs font-bold text-orange-700 bg-orange-100 px-2 py-0.5 rounded-full animate-pulse">
                      PAUSE
                    </div>
                  )}
                </div>
                <div className="text-5xl font-bold text-purple-600 font-mono tracking-tight">
                  {formatTime(state.mainTimer.time)}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <button onClick={togglePauseMain} className="bg-gradient-to-br from-orange-400 to-orange-500 text-white p-3 rounded-2xl shadow-lg hover:shadow-xl active:scale-95 transition-all">
                  {state.mainTimer.paused ? <Play size={18} /> : <Pause size={18} />}
                </button>
                <button onClick={stopMainTimer} className="bg-gradient-to-br from-red-400 to-red-500 text-white p-3 rounded-2xl shadow-lg hover:shadow-xl active:scale-95 transition-all">
                  <Square size={18} />
                </button>
              </div>
            </div>

            {/* Afficher les champs personnalisés du process */}
            {state.customFields.length > 0 && state.customFields.some(f => f.value) && (
              <div className="mb-3 p-3 bg-gradient-to-br from-blue-50/80 to-purple-50/80 backdrop-blur-sm rounded-2xl border border-blue-200/50">
                <div className="text-xs font-bold text-blue-700 mb-2 flex items-center gap-1">
                  <FileText size={12} />
                  DÉTAILS DU PROCESS
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {state.customFields.filter(f => f.value).map((field, idx) => (
                    <div key={idx} className="bg-white/60 px-2 py-1.5 rounded-xl">
                      <div className="text-[10px] text-gray-600 font-semibold">{field.label}</div>
                      <div className="text-xs font-bold text-gray-900 truncate">{field.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>
      )}

      <div className={state.mainTimer.running && state.currentTab === 'chronos' ? 'h-[280px]' : 'h-0'} />

      <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 flex gap-2">
        <div className={`flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-xl shadow-lg border ${state.isOnline ? 'bg-green-500/20 text-green-700 border-green-200' : 'bg-red-500/20 text-red-700 border-red-200'}`}>
          {state.isOnline ? <Wifi size={14} /> : <WifiOff size={14} />}
          <span className="text-xs font-bold">{state.isOnline ? 'En ligne' : 'Hors ligne'}</span>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-xl shadow-lg border bg-blue-500/20 text-blue-700 border-blue-200">
          <Save size={14} />
          <span className="text-xs font-bold">Auto-save</span>
        </div>
      </div>

      <div className="mb-8 text-center">
        <div className="inline-flex items-center gap-3 mb-4 bg-gradient-to-r from-purple-600 to-purple-500 p-1 rounded-full">
          <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center">
            <Activity size={28} className="text-purple-600" />
          </div>
        </div>
        <h1 className="text-5xl font-extrabold bg-gradient-to-r from-purple-700 via-purple-600 to-blue-600 bg-clip-text text-transparent tracking-tight mb-2">
          Audit Process Pro
        </h1>
        <p className="text-sm text-gray-500 font-semibold">Suivi d'audit en temps réel · Par Vang Long</p>
      </div>

      {state.currentTab === 'chronos' && (
        <div>
          <div className="bg-white rounded-3xl p-6 mb-6 shadow-[0_20px_60px_rgba(0,0,0,0.08)] relative transition-all hover:shadow-[0_25px_70px_rgba(0,0,0,0.12)] border-2 border-blue-200">
            <div className="absolute top-4 right-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white px-4 py-1.5 rounded-full text-xs font-bold shadow-lg">
              PRINCIPAL
            </div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <Activity size={24} className="text-blue-600" />
                {state.settings.customLabels.process}
              </h2>
              <div className={`px-3 py-1 rounded-full text-xs font-semibold ${
                state.mainTimer.running && !state.mainTimer.paused ? 'bg-green-500/20 text-green-700' :
                state.mainTimer.paused ? 'bg-orange-500/20 text-orange-700' : 'bg-gray-500/20 text-gray-700'
              }`}>
                {state.mainTimer.running && !state.mainTimer.paused ? 'En cours' :
                 state.mainTimer.paused ? 'Pause' : 'Arrêté'}
              </div>
            </div>

            <div className="text-6xl font-bold text-gray-900 text-center mb-6 font-mono bg-gradient-to-br from-gray-50 to-blue-50 py-4 rounded-2xl border-2 border-blue-200">
              {formatTime(state.mainTimer.time)}
            </div>

            {state.customFields.map((f, i) => (
              <div key={i} className="mb-4 flex gap-2">
                <div className="flex flex-col gap-1">
                  <button
                    onClick={() => {
                      if (i > 0) {
                        setState(prev => {
                          const fields = [...prev.customFields];
                          [fields[i - 1], fields[i]] = [fields[i], fields[i - 1]];
                          return { ...prev, customFields: fields };
                        });
                      }
                    }}
                    disabled={i === 0}
                    className="text-blue-600 hover:bg-blue-100 rounded-lg p-1 disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 transition-all font-bold"
                  >
                    ▲
                  </button>
                  <button
                    onClick={() => {
                      if (i < state.customFields.length - 1) {
                        setState(prev => {
                          const fields = [...prev.customFields];
                          [fields[i], fields[i + 1]] = [fields[i + 1], fields[i]];
                          return { ...prev, customFields: fields };
                        });
                      }
                    }}
                    disabled={i === state.customFields.length - 1}
                    className="text-blue-600 hover:bg-blue-100 rounded-lg p-1 disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 transition-all font-bold"
                  >
                    ▼
                  </button>
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-semibold mb-2 text-gray-700">{f.label}</label>
                  <input
                    type="text"
                    value={f.value}
                    onChange={(e) => setState(prev => ({
                      ...prev,
                      customFields: prev.customFields.map((field, idx) => idx === i ? { ...field, value: e.target.value } : field)
                    }))}
                    className="w-full px-4 py-3 rounded-xl bg-white border-2 border-gray-200 focus:border-blue-500 focus:outline-none shadow-sm"
                  />
                </div>
                <button
                  onClick={() => openModal('Supprimer le champ', `Supprimer "${f.label}" ?`, [
                    { label: 'Annuler', onClick: closeModal, color: 'gray' },
                    {
                      label: 'Supprimer',
                      onClick: () => {
                        setState(prev => ({ ...prev, customFields: prev.customFields.filter((_, idx) => idx !== i) }));
                        closeModal();
                      },
                      color: 'red'
                    }
                  ])}
                  className="mt-7 px-4 py-3 bg-red-100 text-red-700 rounded-xl hover:bg-red-200 hover:shadow-xl active:scale-95 transition-all border-2 border-red-300"
                >
                  <X size={20} />
                </button>
              </div>
            ))}

            {state.settings.processCustomFields && state.settings.processCustomFields.map((field, idx) => (
              <div key={`preset-${idx}`} className="mb-4">
                <label className="block text-sm font-semibold mb-2 text-gray-700">{field.label}</label>
                {field.type === 'select' ? (
                  <select
                    value={state[`processField_${field.label}`] || ''}
                    onChange={(e) => setState(prev => ({ ...prev, [`processField_${field.label}`]: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl bg-white border-2 border-gray-200 focus:border-blue-500 focus:outline-none shadow-sm"
                  >
                    <option value="">Sélectionner...</option>
                    {field.options?.split(',').map((opt, i) => (
                      <option key={i} value={opt.trim()}>{opt.trim()}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={field.type === 'number' ? 'number' : 'text'}
                    value={state[`processField_${field.label}`] || ''}
                    onChange={(e) => setState(prev => ({ ...prev, [`processField_${field.label}`]: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl bg-white border-2 border-gray-200 focus:border-blue-500 focus:outline-none shadow-sm"
                    placeholder={field.label}
                  />
                )}
              </div>
            ))}

            <div className="flex gap-2 mb-4">
              <button
                onClick={() => setState(prev => ({ ...prev, showFieldModal: true }))}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-400 to-blue-600 text-white rounded-xl hover:shadow-xl active:scale-95 transition-all font-semibold flex items-center justify-center gap-2 shadow-lg"
              >
                <Plus size={20} />
                Ajouter champ
              </button>
              <button
                onClick={() => setState(prev => ({ ...prev, showTemplateModal: true }))}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-green-400 to-green-600 text-white rounded-xl hover:shadow-xl active:scale-95 transition-all font-semibold flex items-center justify-center gap-2 shadow-lg"
              >
                <Save size={20} />
                Template
              </button>
            </div>

            <div className="flex gap-3">
              {!state.mainTimer.running ? (
                <button onClick={startMainTimer} className="flex-1 bg-gradient-to-r from-green-400 to-green-600 text-white font-bold py-5 rounded-3xl flex items-center justify-center gap-3 shadow-[0_20px_60px_rgba(34,197,94,0.3)] hover:shadow-[0_25px_70px_rgba(34,197,94,0.4)] active:scale-95 transition-all">
                  <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                    <Play size={22} fill="white" />
                  </div>
                  <span className="text-lg">Démarrer</span>
                </button>
              ) : (
                <>
                  <button onClick={togglePauseMain} className="flex-1 bg-gradient-to-r from-orange-400 to-orange-600 text-white font-bold py-5 rounded-3xl flex items-center justify-center gap-2 shadow-lg hover:shadow-xl active:scale-95 transition-all">
                    {state.mainTimer.paused ? <Play size={22} fill="white" /> : <Pause size={22} />}
                    <span>{state.mainTimer.paused ? 'Reprendre' : 'Pause'}</span>
                  </button>
                  <button onClick={stopMainTimer} className="flex-1 bg-gradient-to-r from-red-400 to-red-600 text-white font-bold py-5 rounded-3xl flex items-center justify-center gap-2 shadow-lg hover:shadow-xl active:scale-95 transition-all">
                    <Square size={22} />
                    <span>Arrêter</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {state.completedIncidents.length > 0 && (
            <div className="bg-gradient-to-br from-green-50 to-blue-50 backdrop-blur-xl rounded-3xl p-5 mb-4 border border-white/40 shadow-[0_10px_40px_rgba(34,197,94,0.1)]">
              <div className="text-sm font-bold text-green-700 mb-3 flex items-center gap-2">
                <Check size={16} className="bg-green-500 text-white rounded-full p-0.5" />
                {state.completedIncidents.length} action{state.completedIncidents.length > 1 ? 's' : ''} enregistrée{state.completedIncidents.length > 1 ? 's' : ''}
              </div>
              <div className="space-y-1.5">
                {state.completedIncidents.map(inc => (
                  <div key={inc.id} className="text-xs text-gray-700 bg-white/60 px-3 py-2 rounded-2xl backdrop-blur-sm flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                    <span className="font-semibold">{inc.category}</span>
                    <span className="text-gray-500">•</span>
                    <span className="font-mono">{formatTime(inc.duration)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {state.activeIncidents.map((inc, idx) => {
            const borderColors = ['border-orange-300', 'border-pink-300', 'border-yellow-300', 'border-red-300', 'border-purple-300', 'border-blue-300'];
            const shadowColors = [
              'shadow-[0_20px_60px_rgba(251,146,60,0.15)] hover:shadow-[0_25px_70px_rgba(251,146,60,0.25)]',
              'shadow-[0_20px_60px_rgba(236,72,153,0.15)] hover:shadow-[0_25px_70px_rgba(236,72,153,0.25)]',
              'shadow-[0_20px_60px_rgba(234,179,8,0.15)] hover:shadow-[0_25px_70px_rgba(234,179,8,0.25)]',
              'shadow-[0_20px_60px_rgba(239,68,68,0.15)] hover:shadow-[0_25px_70px_rgba(239,68,68,0.25)]',
              'shadow-[0_20px_60px_rgba(168,85,247,0.15)] hover:shadow-[0_25px_70px_rgba(168,85,247,0.25)]',
              'shadow-[0_20px_60px_rgba(59,130,246,0.15)] hover:shadow-[0_25px_70px_rgba(59,130,246,0.25)]'
            ];
            const borderClass = borderColors[idx % borderColors.length];
            const shadowClass = shadowColors[idx % shadowColors.length];

            const firstFieldValue = inc.customFieldValues?.[state.settings.incidentCustomFields?.[0]?.label] || '';

            return (
            <div key={inc.id} className={`bg-white/70 backdrop-blur-xl rounded-3xl p-6 mb-4 border-2 ${borderClass} ${shadowClass} transition-all`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg">
                    <AlertCircle size={24} className="text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-orange-900 text-sm">Action #{idx + 1}</h3>
                    <div className="text-xs text-gray-600">{state.settings.customLabels.incident}</div>
                  </div>
                </div>
                <button
                  onClick={() => openModal('Supprimer l\'incident', 'Voulez-vous vraiment supprimer cet incident ?', [
                    { label: 'Annuler', onClick: closeModal, color: 'gray' },
                    {
                      label: 'Supprimer',
                      onClick: () => {
                        setState(prev => ({ ...prev, activeIncidents: prev.activeIncidents.filter(i => i.id !== inc.id) }));
                        if (refs.incidentIntervals.current[inc.id]) {
                          clearInterval(refs.incidentIntervals.current[inc.id]);
                          delete refs.incidentIntervals.current[inc.id];
                        }
                        closeModal();
                      },
                      color: 'red'
                    }
                  ])}
                  className="w-10 h-10 bg-red-50 hover:bg-red-100 rounded-2xl flex items-center justify-center text-red-600 transition-all active:scale-95"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="text-5xl font-bold bg-gradient-to-r from-orange-600 to-orange-500 bg-clip-text text-transparent mb-4 font-mono tracking-tight">{formatTime(inc.time)}</div>

              {state.settings.customStats && state.settings.customStats.length > 0 && (
                <div className="mb-4 p-4 bg-gradient-to-br from-purple-50/80 to-blue-50/80 backdrop-blur-sm rounded-2xl border border-purple-100/50">
                  <div className="text-xs font-semibold text-gray-600 mb-3">STATISTIQUES</div>
                  <div className="grid grid-cols-2 gap-3">
                    {state.settings.customStats.map((stat, statIdx) => {
                      let displayValue = '';

                      if (stat.calculation === 'formula' && stat.formula) {
                        const result = evaluateFormula(stat.formula, inc.customFieldValues || {});
                        displayValue = result.toFixed(2);
                      } else {
                        const field = state.settings.incidentCustomFields?.find(f => f.label === stat.field);
                        if (!field) return null;

                        const value = inc.customFieldValues?.[stat.field];
                        if (!value && stat.calculation !== 'formula') return null;

                        const calcDef = state.settings.customCalculations?.find(c => c.name === stat.calculation) || { name: stat.calculation, type: stat.calculation };

                        if (field.type === 'number') {
                          if (calcDef.type === 'sum' || stat.calculation === 'sum') {
                            displayValue = value;
                          } else {
                            displayValue = value;
                          }
                        } else if (field.type === 'duration') {
                          displayValue = value;
                        } else if (field.type === 'select') {
                          displayValue = value;
                        }
                      }

                      const colorClasses = {
                        purple: 'bg-purple-100 text-purple-700 border-purple-200',
                        blue: 'bg-blue-100 text-blue-700 border-blue-200',
                        green: 'bg-green-100 text-green-700 border-green-200',
                        red: 'bg-red-100 text-red-700 border-red-200',
                        orange: 'bg-orange-100 text-orange-700 border-orange-200',
                        yellow: 'bg-yellow-100 text-yellow-700 border-yellow-200'
                      };

                      return (
                        <div key={statIdx} className={`px-3 py-2 rounded-lg border ${colorClasses[stat.color] || colorClasses.purple}`}>
                          <div className="text-[10px] font-semibold opacity-70 mb-0.5">{stat.label}</div>
                          <div className="text-sm font-bold">{displayValue}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {inc.showForm && (
                <div className="mb-4 space-y-3 p-5 bg-gradient-to-br from-orange-50/80 to-pink-50/80 backdrop-blur-sm rounded-2xl border border-orange-100/50">
                  {state.settings.incidentCustomFields && state.settings.incidentCustomFields.map((field, idx) => (
                    <div key={idx}>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">{field.label}</label>
                      {field.type === 'select' ? (
                        <select
                          value={inc.customFieldValues?.[field.label] || ''}
                          onChange={(e) => setState(prev => ({
                            ...prev,
                            activeIncidents: prev.activeIncidents.map(i => 
                              i.id === inc.id ? { 
                                ...i, 
                                customFieldValues: { ...(i.customFieldValues || {}), [field.label]: e.target.value }
                              } : i
                            )
                          }))}
                          className="w-full px-4 py-3 rounded-xl bg-white border border-orange-200 focus:border-orange-500 focus:outline-none"
                        >
                          <option value="">Sélectionner...</option>
                          {field.options?.split(',').map((opt, i) => (
                            <option key={i} value={opt.trim()}>{opt.trim()}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={field.type === 'number' ? 'number' : 'text'}
                          value={inc.customFieldValues?.[field.label] || ''}
                          onChange={(e) => setState(prev => ({
                            ...prev,
                            activeIncidents: prev.activeIncidents.map(i => 
                              i.id === inc.id ? { 
                                ...i, 
                                customFieldValues: { ...(i.customFieldValues || {}), [field.label]: e.target.value }
                              } : i
                            )
                          }))}
                          className="w-full px-4 py-3 rounded-xl bg-white border border-orange-200 focus:border-orange-500 focus:outline-none"
                          placeholder={field.label}
                        />
                      )}
                    </div>
                  ))}
                  <textarea
                    value={inc.description}
                    onChange={(e) => setState(prev => ({
                      ...prev,
                      activeIncidents: prev.activeIncidents.map(i => i.id === inc.id ? { ...i, description: e.target.value } : i)
                    }))}
                    className="w-full px-4 py-3 rounded-xl bg-white border border-orange-200 focus:border-orange-500 focus:outline-none"
                    rows="3"
                    placeholder="Description..."
                  />
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => setState(prev => ({
                    ...prev,
                    activeIncidents: prev.activeIncidents.map(i => i.id === inc.id ? { ...i, showForm: !i.showForm } : i)
                  }))}
                  className="flex-1 bg-gradient-to-r from-orange-400 to-orange-500 text-white font-bold py-4 rounded-2xl shadow-lg hover:shadow-xl active:scale-95 transition-all"
                >
                  {inc.showForm ? 'Fermer' : 'Remplir'}
                </button>
                <button onClick={() => stopIncident(inc.id)} className="flex-1 bg-gradient-to-r from-red-400 to-red-500 text-white font-bold py-4 rounded-2xl shadow-lg hover:shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2">
                  <Square size={20} />
                  <span>Stop{firstFieldValue ? ` ${firstFieldValue}` : ''}</span>
                </button>
              </div>
            </div>
          );
          })}

          <button
            onClick={addIncident}
            disabled={!state.mainTimer.running}
            className={`w-full font-bold py-5 rounded-3xl flex items-center justify-center gap-3 transition-all shadow-[0_20px_60px_rgba(0,0,0,0.1)] ${
              state.mainTimer.running ? 'bg-gradient-to-r from-orange-400 to-orange-600 text-white hover:shadow-[0_25px_70px_rgba(251,146,60,0.3)] active:scale-95' : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <Plus size={24} />
            </div>
            <span className="text-lg">Nouvelle Action</span>
          </button>
        </div>
      )}

      {state.currentTab === 'history' && (
        <div>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg">
              <History size={24} className="text-white" />
            </div>
            <div>
              <h2 className="text-4xl font-bold text-purple-700 tracking-tight">Historique</h2>
              <p className="text-sm text-gray-500">Vos audits précédents</p>
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={exportToPDF}
                className="bg-gradient-to-r from-red-400 to-red-600 text-white px-5 py-4 rounded-3xl flex items-center justify-center gap-3 font-bold shadow-[0_20px_60px_rgba(239,68,68,0.3)] hover:shadow-[0_25px_70px_rgba(239,68,68,0.4)] active:scale-95 transition-all"
              >
                <Download size={22} />
                PDF
              </button>
              <button
                onClick={exportToCSV}
                className="bg-gradient-to-r from-green-400 to-green-600 text-white px-5 py-4 rounded-3xl flex items-center justify-center gap-3 font-bold shadow-[0_20px_60px_rgba(34,197,94,0.3)] hover:shadow-[0_25px_70px_rgba(34,197,94,0.4)] active:scale-95 transition-all"
              >
                <Download size={22} />
                CSV
              </button>
              <button
                onClick={exportToTXT}
                className="bg-gradient-to-r from-purple-400 to-purple-600 text-white px-5 py-4 rounded-3xl flex items-center justify-center gap-3 font-bold shadow-[0_20px_60px_rgba(168,85,247,0.3)] hover:shadow-[0_25px_70px_rgba(168,85,247,0.4)] active:scale-95 transition-all"
              >
                <Download size={22} />
                TXT
              </button>
              <button
                onClick={exportToJSON}
                className="bg-gradient-to-r from-blue-400 to-blue-600 text-white px-5 py-4 rounded-3xl flex items-center justify-center gap-3 font-bold shadow-[0_20px_60px_rgba(59,130,246,0.3)] hover:shadow-[0_25px_70px_rgba(59,130,246,0.4)] active:scale-95 transition-all"
              >
                <Download size={22} />
                JSON
              </button>
            </div>
          </div>

          {/* Statistiques et compteurs */}
          {state.historyItems.length > 0 && (() => {
            const allIncidents = state.historyItems.flatMap(h => h.incidents || []);
            const totalActions = allIncidents.length;

            // Statistiques configurables
            const configuredStats = state.customStats && state.customStats.length > 0
              ? state.customStats
              : [
                  { label: 'TOTAL', calculation: 'count', color: 'purple' },
                  { label: 'QUALITÉ', calculation: 'countQuality', color: 'green' },
                  { label: 'NON Q.', calculation: 'countNonQuality', color: 'red' }
                ];

            const calculateStat = (stat) => {
              if (stat.calculation === 'count') return totalActions;
              if (stat.calculation === 'countQuality') return allIncidents.filter(inc => inc.category === 'Qualité').length;
              if (stat.calculation === 'countNonQuality') return allIncidents.filter(inc => inc.category === 'Non Qualité').length;
              if (stat.calculation === 'totalTime') {
                const total = allIncidents.reduce((sum, inc) => sum + (inc.duration || 0), 0);
                const h = Math.floor(total / 3600);
                const m = Math.floor((total % 3600) / 60);
                return h > 0 ? `${h}h${m}m` : `${m}m`;
              }
              if (stat.calculation === 'countByField' && stat.field) {
                const value = stat.value || '';
                return allIncidents.filter(inc => inc.customFieldValues?.[stat.field] === value).length;
              }
              return 0;
            };

            const getStatColor = (stat) => {
              if (stat.color) return stat.color;
              if (stat.calculation === 'countQuality') return 'green';
              if (stat.calculation === 'countNonQuality') return 'red';
              return 'purple';
            };

            // Compteurs par champ select
            const fieldCounts = {};
            if (state.settings.incidentCustomFields) {
              state.settings.incidentCustomFields
                .filter(f => f.type === 'select')
                .forEach(field => {
                  fieldCounts[field.label] = {};
                  allIncidents.forEach(inc => {
                    const value = inc.customFieldValues?.[field.label];
                    if (value) {
                      fieldCounts[field.label][value] = (fieldCounts[field.label][value] || 0) + 1;
                    }
                  });
                });
            }

            const hasAnyCounts = Object.values(fieldCounts).some(counts => Object.keys(counts).length > 0);

            return (
              <div className="mb-4 space-y-3">
                {/* Statistiques */}
                {totalActions > 0 && (
                  <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-4 shadow-[0_20px_60px_rgba(0,0,0,0.08)] border border-white/40">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="text-sm font-bold text-purple-700 flex items-center gap-1">
                        <Activity size={14} />
                        {state.settings.customLabels.incident || 'ACTIONS'} - {totalActions} TOTAL
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {configuredStats.slice(0, 6).map((stat, idx) => {
                        const color = getStatColor(stat);
                        return (
                          <div key={idx} className={`bg-gradient-to-br from-${color}-100 to-${color}-200 px-3 py-2 rounded-xl border border-${color}-300/50 text-center`}>
                            <div className={`text-[10px] text-${color}-700 font-bold uppercase`}>{stat.label}</div>
                            <div className={`text-2xl font-bold text-${color}-600`}>{calculateStat(stat)}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Compteurs par catégories configurables */}
                {state.settings.countCategories && state.settings.countCategories.length > 0 && (
                  <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-4 shadow-[0_20px_60px_rgba(0,0,0,0.08)] border border-white/40 space-y-3">
                    {state.settings.countCategories.map((category, catIdx) => {
                      const categoryIncidents = allIncidents.filter(inc => {
                        const firstFieldValue = inc.customFieldValues?.[state.settings.incidentCustomFields?.[0]?.label];
                        return firstFieldValue === category.label;
                      });

                      if (categoryIncidents.length === 0) return null;

                      const categoryCounts = {};
                      state.settings.incidentCustomFields
                        ?.filter(f => f.type === 'select')
                        .slice(1)
                        .forEach(field => {
                          categoryIncidents.forEach(inc => {
                            const value = inc.customFieldValues?.[field.label];
                            if (value) {
                              if (!categoryCounts[field.label]) categoryCounts[field.label] = {};
                              categoryCounts[field.label][value] = (categoryCounts[field.label][value] || 0) + 1;
                            }
                          });
                        });

                      return (
                        <div key={catIdx} className="space-y-2">
                          <div className="text-sm font-bold text-orange-700 uppercase">{category.label}</div>
                          {Object.entries(categoryCounts).map(([fieldLabel, counts]) => (
                            <div key={fieldLabel} className="ml-2">
                              <div className="text-xs font-semibold text-gray-600 mb-1">{fieldLabel}</div>
                              <div className="flex gap-2 flex-wrap">
                                {Object.entries(counts).map(([option, count]) => (
                                  <div key={option} className="bg-orange-50 px-2 py-1 rounded-lg border border-orange-200 flex items-center gap-1.5">
                                    <span className="text-xs font-medium text-gray-700">{option}</span>
                                    <span className="text-sm font-bold text-orange-600">{count}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Compteurs par champs (fallback si pas de catégories) */}
                {hasAnyCounts && (!state.settings.countCategories || state.settings.countCategories.length === 0) && (
                  <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-4 shadow-[0_20px_60px_rgba(0,0,0,0.08)] border border-white/40 space-y-2">
                    {Object.entries(fieldCounts).map(([fieldLabel, counts]) => {
                      if (Object.keys(counts).length === 0) return null;
                      return (
                        <div key={fieldLabel}>
                          <div className="text-xs font-bold text-orange-700 mb-2 uppercase">{fieldLabel}</div>
                          <div className="flex gap-2 flex-wrap">
                            {Object.entries(counts).map(([option, count]) => (
                              <div key={option} className="bg-white/80 backdrop-blur-sm px-3 py-1.5 rounded-xl border border-orange-300/30 flex items-center gap-2">
                                <span className="text-xs font-semibold text-gray-700">{option}</span>
                                <span className="text-base font-bold text-orange-600">{count}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {state.historyItems.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Clock size={48} className="mx-auto mb-4 opacity-30" />
              <p>Aucun enregistrement</p>
            </div>
          ) : (
            state.historyItems.map(item => (
              <div key={item.id} className="bg-white/70 backdrop-blur-xl rounded-3xl p-6 mb-4 shadow-[0_20px_60px_rgba(139,92,246,0.15)] border border-white/40 hover:shadow-[0_25px_70px_rgba(139,92,246,0.25)] transition-all">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 bg-gradient-to-br from-purple-400 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                      <Activity size={28} className="text-white" />
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-purple-700 text-lg">
                        {item.description.split('\n')[0] || 'Process'}
                      </div>
                      <div className="text-xs text-gray-500 font-medium">{new Date(item.timestamp).toLocaleString('fr-FR')}</div>

                      {state.settings.customStats && state.settings.customStats.length > 0 && (
                        <div className="flex gap-2 mt-2 flex-wrap">
                          {state.settings.customStats.map((stat, idx) => {
                            const colorClasses = {
                              purple: 'bg-purple-100 text-purple-700',
                              blue: 'bg-blue-100 text-blue-700',
                              green: 'bg-green-100 text-green-700',
                              red: 'bg-red-100 text-red-700',
                              orange: 'bg-orange-100 text-orange-700',
                              yellow: 'bg-yellow-100 text-yellow-700'
                            };
                            return (
                              <div key={idx} className={`px-3 py-1 rounded-full text-xs font-bold ${colorClasses[stat.color]}`}>
                                {stat.label}: 0
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-purple-500 bg-clip-text text-transparent font-mono">{formatTime(item.duration)}</div>
                </div>

                {/* Bandeau des compteurs d'incidents par catégorie */}
                {item.incidents && item.incidents.length > 0 && state.settings.incidentCustomFields && state.settings.incidentCustomFields.length > 0 && (() => {
                  const firstField = state.settings.incidentCustomFields[0];
                  if (!firstField) return null;

                  const categoriesInIncidents = [...new Set(item.incidents.map(inc => inc.customFieldValues?.[firstField.label]).filter(Boolean))];
                  if (categoriesInIncidents.length === 0) return null;

                  return (
                    <div className="mb-4 bg-gradient-to-br from-orange-50/80 to-pink-50/80 backdrop-blur-sm rounded-2xl p-4 border border-orange-100/50">
                      <div className="grid grid-cols-2 gap-3">
                        {categoriesInIncidents.map((categoryValue, catIdx) => {
                          const categoryIncidents = item.incidents.filter(inc =>
                            inc.customFieldValues?.[firstField.label] === categoryValue
                          );

                          const visibleFields = state.settings.incidentCustomFields?.filter(f => f.showInHistory).slice(1) || [];
                          const fieldStats = {};

                          visibleFields.forEach(field => {
                            fieldStats[field.label] = { field, values: {} };

                            categoryIncidents.forEach(inc => {
                              const value = inc.customFieldValues?.[field.label];
                              if (value) {
                                if (field.type === 'select') {
                                  fieldStats[field.label].values[value] = (fieldStats[field.label].values[value] || 0) + 1;
                                } else if (field.type === 'number' && field.formula) {
                                  if (!fieldStats[field.label].values['total']) {
                                    fieldStats[field.label].values['total'] = 0;
                                  }
                                  fieldStats[field.label].values['total'] += parseFloat(value) || 0;
                                } else if (field.type === 'duration' && field.formula) {
                                  if (!fieldStats[field.label].values['total']) {
                                    fieldStats[field.label].values['total'] = 0;
                                  }
                                  const parts = value.split(':');
                                  const seconds = parseInt(parts[0]) * 3600 + parseInt(parts[1]) * 60 + parseInt(parts[2]);
                                  fieldStats[field.label].values['total'] += seconds;
                                }
                              }
                            });
                          });

                          return (
                            <div key={catIdx} className="bg-white/70 backdrop-blur-sm rounded-xl p-3 border border-orange-200/50">
                              <div className="text-sm font-bold text-orange-700 uppercase mb-2 flex items-center gap-2">
                                <div className="w-6 h-6 bg-gradient-to-br from-orange-400 to-orange-500 rounded-full flex items-center justify-center text-white text-xs">
                                  {categoryIncidents.length}
                                </div>
                                {categoryValue}
                              </div>
                              {Object.entries(fieldStats).map(([fieldLabel, stat]) => {
                                if (Object.keys(stat.values).length === 0) return null;

                                if (stat.field.type === 'select') {
                                  return (
                                    <div key={fieldLabel} className="mb-2 last:mb-0">
                                      <div className="text-[10px] font-semibold text-gray-600 mb-1">{fieldLabel}</div>
                                      <div className="flex gap-1 flex-wrap">
                                        {Object.entries(stat.values).map(([option, count]) => (
                                          <div key={option} className="bg-orange-50 px-2 py-0.5 rounded-lg border border-orange-200 flex items-center gap-1">
                                            <span className="text-[10px] font-medium text-gray-700">{option}</span>
                                            <span className="text-xs font-bold text-orange-600">{count}</span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                } else if (stat.field.type === 'duration') {
                                  const totalSeconds = stat.values['total'] || 0;
                                  const hours = Math.floor(totalSeconds / 3600);
                                  const minutes = Math.floor((totalSeconds % 3600) / 60);
                                  const seconds = totalSeconds % 60;
                                  const formatted = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

                                  return (
                                    <div key={fieldLabel} className="mb-2 last:mb-0">
                                      <div className="text-[10px] font-semibold text-gray-600 mb-1">{fieldLabel}</div>
                                      <div className="bg-orange-50 px-2 py-1 rounded-lg border border-orange-200 inline-block">
                                        <span className="text-xs font-bold text-orange-600">{formatted}</span>
                                      </div>
                                    </div>
                                  );
                                } else if (stat.field.type === 'number') {
                                  return (
                                    <div key={fieldLabel} className="mb-2 last:mb-0">
                                      <div className="text-[10px] font-semibold text-gray-600 mb-1">{fieldLabel}</div>
                                      <div className="bg-orange-50 px-2 py-1 rounded-lg border border-orange-200 inline-block">
                                        <span className="text-xs font-bold text-orange-600">{stat.values['total']}</span>
                                      </div>
                                    </div>
                                  );
                                }

                                return null;
                              })}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {item.customFieldValues && Object.keys(item.customFieldValues).length > 0 && (
                  <div className="bg-gradient-to-br from-purple-50 to-blue-50 backdrop-blur-sm rounded-2xl p-4 mb-4 border border-purple-200/40">
                    <div className="space-y-1">
                      {Object.entries(item.customFieldValues).map(([key, value]) => (
                        value && (
                          <div key={key} className="text-sm">
                            <span className="font-semibold text-purple-700">{key}:</span>{' '}
                            <span className="text-gray-700">{value}</span>
                          </div>
                        )
                      ))}
                    </div>
                  </div>
                )}

                {item.incidents && item.incidents.length > 0 && (
                  <div className="bg-gradient-to-br from-orange-50 to-pink-50 backdrop-blur-sm rounded-2xl p-4 mt-4 border border-orange-200/40">
                    <div className="font-bold text-orange-700 mb-3 flex items-center gap-2">
                      <div className="w-8 h-8 bg-gradient-to-br from-orange-400 to-orange-500 rounded-full flex items-center justify-center text-white text-sm">{item.incidents.length}</div>
                      <span>Action{item.incidents.length > 1 ? 's' : ''}</span>
                    </div>
                    {state.settings.historyExpandedView && (
                      <div className="space-y-2">
                        {item.incidents.map((inc, i) => (
                          <div key={i} className="bg-white/60 backdrop-blur-sm rounded-xl p-3 shadow-sm border border-orange-100/50">
                            {state.editingHistoryIncident === `${item.id}-${i}` ? (
                              <div className="space-y-2">
                                <select
                                  value={inc.category}
                                  onChange={(e) => setState(prev => ({
                                    ...prev,
                                    historyItems: prev.historyItems.map(h =>
                                      h.id === item.id ? {
                                        ...h,
                                        incidents: h.incidents.map((incident, idx) =>
                                          idx === i ? { ...incident, category: e.target.value } : incident
                                        )
                                      } : h
                                    )
                                  }))}
                                  className="w-full px-3 py-2 rounded-lg bg-white border-2 border-blue-300 focus:border-blue-500 focus:outline-none text-sm"
                                >
                                  <option value="">Type...</option>
                                </select>

                                {state.settings.incidentCustomFields?.map((field, fieldIdx) => (
                                  <div key={fieldIdx}>
                                    <label className="block text-xs font-semibold text-gray-700 mb-1">{field.label}</label>
                                    {field.type === 'select' ? (
                                      <select
                                        value={inc.customFieldValues?.[field.label] || ''}
                                        onChange={(e) => setState(prev => ({
                                          ...prev,
                                          historyItems: prev.historyItems.map(h =>
                                            h.id === item.id ? {
                                              ...h,
                                              incidents: h.incidents.map((incident, idx) =>
                                                idx === i ? {
                                                  ...incident,
                                                  customFieldValues: {
                                                    ...incident.customFieldValues,
                                                    [field.label]: e.target.value
                                                  }
                                                } : incident
                                              )
                                            } : h
                                          )
                                        }))}
                                        className="w-full px-3 py-2 rounded-lg bg-white border-2 border-gray-200 focus:border-blue-500 focus:outline-none text-sm"
                                      >
                                        <option value="">Sélectionner...</option>
                                        {field.options?.split(',').map((opt, i) => (
                                          <option key={i} value={opt.trim()}>{opt.trim()}</option>
                                        ))}
                                      </select>
                                    ) : (
                                      <input
                                        type={field.type === 'number' ? 'number' : 'text'}
                                        value={inc.customFieldValues?.[field.label] || ''}
                                        onChange={(e) => setState(prev => ({
                                          ...prev,
                                          historyItems: prev.historyItems.map(h =>
                                            h.id === item.id ? {
                                              ...h,
                                              incidents: h.incidents.map((incident, idx) =>
                                                idx === i ? {
                                                  ...incident,
                                                  customFieldValues: {
                                                    ...incident.customFieldValues,
                                                    [field.label]: e.target.value
                                                  }
                                                } : incident
                                              )
                                            } : h
                                          )
                                        }))}
                                        className="w-full px-3 py-2 rounded-lg bg-white border-2 border-gray-200 focus:border-blue-500 focus:outline-none text-sm"
                                        placeholder={field.label}
                                      />
                                    )}
                                  </div>
                                ))}

                                <textarea
                                  value={inc.description}
                                  onChange={(e) => setState(prev => ({
                                    ...prev,
                                    historyItems: prev.historyItems.map(h =>
                                      h.id === item.id ? {
                                        ...h,
                                        incidents: h.incidents.map((incident, idx) =>
                                          idx === i ? { ...incident, description: e.target.value } : incident
                                        )
                                      } : h
                                    )
                                  }))}
                                  className="w-full px-3 py-2 rounded-lg bg-white border-2 border-gray-200 focus:border-blue-500 focus:outline-none text-xs"
                                  rows="2"
                                  placeholder="Description..."
                                />
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => setState(prev => ({ ...prev, editingHistoryIncident: null }))}
                                    className="flex-1 bg-green-500 text-white py-2 rounded-lg hover:bg-green-600 active:scale-95 transition-all text-sm font-semibold"
                                  >
                                    <Check size={16} className="inline mr-1" />
                                    Valider
                                  </button>
                                  <button
                                    onClick={() => openModal('Supprimer l\'incident', 'Supprimer cet incident ?', [
                                      { label: 'Annuler', onClick: closeModal, color: 'gray' },
                                      {
                                        label: 'Supprimer',
                                        onClick: () => {
                                          setState(prev => ({
                                            ...prev,
                                            historyItems: prev.historyItems.map(h =>
                                              h.id === item.id ? {
                                                ...h,
                                                incidents: h.incidents.filter((_, idx) => idx !== i)
                                              } : h
                                            ),
                                            editingHistoryIncident: null
                                          }));
                                          closeModal();
                                        },
                                        color: 'red'
                                      }
                                    ])}
                                    className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 active:scale-95 transition-all text-sm font-semibold"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="flex justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    <div className="bg-orange-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold">{i + 1}</div>
                                    <div className="font-semibold text-orange-900 text-sm">
                                      {inc.customFieldValues && Object.keys(inc.customFieldValues).length > 0
                                        ? Object.entries(inc.customFieldValues).find(([k, v]) => v)?.[1] || 'Non catégorisé'
                                        : inc.category || 'Non catégorisé'}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <div className="font-mono text-sm text-orange-700 font-bold">{formatTime(inc.duration)}</div>
                                    <button
                                      onClick={() => setState(prev => ({ ...prev, editingHistoryIncident: `${item.id}-${i}` }))}
                                      className="text-blue-600 hover:bg-blue-100 rounded-lg p-1 active:scale-95 transition-all"
                                    >
                                      <Edit2 size={14} />
                                    </button>
                                  </div>
                                </div>
                                {inc.customFieldValues && Object.keys(inc.customFieldValues).length > 0 && (
                                  <div className="ml-8 mb-2 space-y-1">
                                    {Object.entries(inc.customFieldValues).map(([key, value]) => (
                                      value && (
                                        <div key={key} className="text-xs">
                                          <span className="font-semibold text-gray-700">{key}:</span>{' '}
                                          <span className="text-gray-600">{value}</span>
                                        </div>
                                      )
                                    ))}
                                  </div>
                                )}
                                {inc.description && (
                                  <div className="text-xs text-gray-600 ml-8 italic">{inc.description}</div>
                                )}
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <button
                  onClick={() => openModal('Supprimer', 'Supprimer cette entrée ?', [
                    { label: 'Annuler', onClick: closeModal, color: 'gray' },
                    {
                      label: 'Supprimer',
                      onClick: () => {
                        setState(prev => ({ ...prev, historyItems: prev.historyItems.filter(h => h.id !== item.id) }));
                        closeModal();
                      },
                      color: 'red'
                    }
                  ])}
                  className="mt-3 w-full bg-red-500/20 text-red-700 py-2 rounded-xl flex items-center justify-center gap-2 hover:bg-red-500/30 hover:shadow-xl active:scale-95 transition-all"
                >
                  <X size={16} />
                  Supprimer
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {state.currentTab === 'stats' && (
        <div>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
              <BarChart3 size={24} className="text-white" />
            </div>
            <div>
              <h2 className="text-4xl font-bold text-purple-700 tracking-tight">Statistiques</h2>
              <p className="text-sm text-gray-500">Analyses et métriques</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-6 shadow-[0_20px_60px_rgba(139,92,246,0.15)] border border-white/40 hover:shadow-[0_25px_70px_rgba(139,92,246,0.25)] transition-all">
              <div className="text-5xl font-bold bg-gradient-to-r from-purple-600 to-purple-500 bg-clip-text text-transparent mb-2">{stats.totalProcess}</div>
              <div className="text-sm font-semibold text-gray-600">Process audités</div>
            </div>
            <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-6 shadow-[0_20px_60px_rgba(251,146,60,0.15)] border border-white/40 hover:shadow-[0_25px_70px_rgba(251,146,60,0.25)] transition-all">
              <div className="text-5xl font-bold bg-gradient-to-r from-orange-600 to-orange-500 bg-clip-text text-transparent mb-2">{stats.totalIncidents}</div>
              <div className="text-sm font-semibold text-gray-600">Actions totales</div>
            </div>
          </div>

          <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-6 mb-4 shadow-[0_20px_60px_rgba(0,0,0,0.08)] border border-white/40">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-purple-700 text-lg">Statistiques personnalisées</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => setState(prev => ({ ...prev, settings: { ...prev.settings, showCustomStatsPanel: !prev.settings.showCustomStatsPanel } }))}
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg hover:shadow-xl active:scale-95 transition-all ${
                    state.settings.showCustomStatsPanel
                      ? 'bg-gradient-to-br from-blue-400 to-blue-600 text-white'
                      : 'bg-gray-200 text-gray-600'
                  }`}
                  title={state.settings.showCustomStatsPanel ? 'Masquer' : 'Afficher'}
                >
                  <Eye size={20} />
                </button>
                <button
                  onClick={() => setState(prev => ({ ...prev, showCustomStatModal: true }))}
                  className="w-10 h-10 bg-gradient-to-br from-purple-400 to-purple-600 text-white rounded-2xl flex items-center justify-center shadow-lg hover:shadow-xl active:scale-95 transition-all"
                >
                  <Plus size={20} />
                </button>
              </div>
            </div>

            {state.settings.showCustomStatsPanel && ((!state.settings.customStats || state.settings.customStats.length === 0) ? (
              <p className="text-sm text-gray-500 text-center py-4">Aucune statistique personnalisée</p>
            ) : (
              <div className="space-y-3">
                {state.settings.customStats.map((stat, idx) => {
                  const allInc = state.historyItems.flatMap(i => i.incidents || []);
                  let value: any = 0;
                  let displayValue = '';

                  // Find calculation definition
                  const calcDef = state.settings.customCalculations?.find(c => c.name === stat.calculation) ||
                    { name: stat.calculation, type: stat.calculation };

                  if (calcDef.type === 'count' || stat.calculation === 'count') {
                    value = allInc.filter(inc => inc.customFieldValues?.[stat.field]).length;
                    displayValue = value.toString();
                  } else if (calcDef.type === 'sum' || stat.calculation === 'sum') {
                    value = allInc.reduce((sum, inc) => {
                      const val = parseFloat(inc.customFieldValues?.[stat.field]) || 0;
                      return sum + val;
                    }, 0);
                    displayValue = value.toString();
                  } else if (calcDef.type === 'totalTime' || stat.calculation === 'totalTime') {
                    value = allInc.reduce((sum, inc) => {
                      if (inc.customFieldValues?.[stat.field]) {
                        return sum + inc.duration;
                      }
                      return sum;
                    }, 0);
                    displayValue = formatTime(value);
                  } else if (calcDef.type === 'average') {
                    const values = allInc
                      .map(inc => parseFloat(inc.customFieldValues?.[stat.field]))
                      .filter(v => !isNaN(v));
                    value = values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
                    displayValue = value.toFixed(2);
                  } else if (calcDef.type === 'min') {
                    const values = allInc
                      .map(inc => parseFloat(inc.customFieldValues?.[stat.field]))
                      .filter(v => !isNaN(v));
                    value = values.length > 0 ? Math.min(...values) : 0;
                    displayValue = value.toString();
                  } else if (calcDef.type === 'max') {
                    const values = allInc
                      .map(inc => parseFloat(inc.customFieldValues?.[stat.field]))
                      .filter(v => !isNaN(v));
                    value = values.length > 0 ? Math.max(...values) : 0;
                    displayValue = value.toString();
                  }

                  const calcLabel = calcDef.name || (stat.calculation === 'count' ? 'Compte' :
                                   stat.calculation === 'sum' ? 'Somme' :
                                   stat.calculation === 'totalTime' ? 'Temps total' : stat.calculation);

                  return (
                    <div key={idx} className="bg-gradient-to-br from-purple-50/80 to-blue-50/80 backdrop-blur-sm rounded-2xl p-5 border border-purple-100/50">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="text-sm font-semibold text-gray-600 mb-1">{stat.label}</div>
                          <div className="text-xs text-gray-500 mb-2">{stat.field} • {calcLabel}</div>
                          <div className="font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent text-4xl">
                            {displayValue}
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => {
                              if (idx > 0) {
                                setState(prev => {
                                  const stats = [...prev.settings.customStats];
                                  [stats[idx - 1], stats[idx]] = [stats[idx], stats[idx - 1]];
                                  return { ...prev, settings: { ...prev.settings, customStats: stats } };
                                });
                              }
                            }}
                            disabled={idx === 0}
                            className="w-8 h-8 flex items-center justify-center text-purple-600 hover:bg-purple-100 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 transition-all font-bold"
                          >
                            ▲
                          </button>
                          <button
                            onClick={() => {
                              if (idx < state.settings.customStats.length - 1) {
                                setState(prev => {
                                  const stats = [...prev.settings.customStats];
                                  [stats[idx], stats[idx + 1]] = [stats[idx + 1], stats[idx]];
                                  return { ...prev, settings: { ...prev.settings, customStats: stats } };
                                });
                              }
                            }}
                            disabled={idx === state.settings.customStats.length - 1}
                            className="w-8 h-8 flex items-center justify-center text-purple-600 hover:bg-purple-100 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 transition-all font-bold"
                          >
                            ▼
                          </button>
                          <button
                            onClick={() => openModal('Supprimer la statistique', `Supprimer "${stat.label}" ?`, [
                              { label: 'Annuler', onClick: closeModal, color: 'gray' },
                              {
                                label: 'Supprimer',
                                onClick: () => {
                                  setState(prev => ({ ...prev, settings: { ...prev.settings, customStats: prev.settings.customStats.filter((_, i) => i !== idx) } }));
                                  closeModal();
                                },
                                color: 'red'
                              }
                            ])}
                            className="w-8 h-8 flex items-center justify-center text-red-600 hover:bg-red-100 rounded-xl active:scale-95 transition-all"
                          >
                            <X size={18} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-6 mb-4 shadow-[0_20px_60px_rgba(139,92,246,0.15)] border border-white/40">
            <h3 className="font-bold text-purple-700 text-lg mb-3">Temps Process</h3>
            <div className="text-5xl font-bold bg-gradient-to-r from-purple-600 to-purple-500 bg-clip-text text-transparent font-mono mb-2">{formatTime(stats.totalProcessTime)}</div>
            <div className="text-sm font-semibold text-gray-600">Temps total</div>
          </div>

          <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-6 shadow-[0_20px_60px_rgba(0,0,0,0.08)] border border-white/40">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-purple-700 text-lg">Actions par type</h3>
              <button
                onClick={() => setState(prev => ({ ...prev, showIncidentCategoryChart: !prev.showIncidentCategoryChart }))}
                className="bg-gradient-to-r from-purple-400 to-purple-600 text-white px-4 py-2 rounded-2xl shadow-lg hover:shadow-xl active:scale-95 transition-all text-sm font-bold"
              >
                {state.showIncidentCategoryChart ? 'Masquer' : 'Afficher'}
              </button>
            </div>
          </div>
        </div>
      )}

      {state.currentTab === 'templates' && (
        <div>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-orange-600 rounded-2xl flex items-center justify-center shadow-lg">
              <FileText size={24} className="text-white" />
            </div>
            <div>
              <h2 className="text-4xl font-bold text-purple-700 tracking-tight">{state.settings.customLabels.template}s</h2>
              <p className="text-sm text-gray-500">Modèles pré-configurés</p>
            </div>
          </div>
          {state.templates.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <FileText size={48} className="mx-auto mb-4 opacity-30" />
              <p>Aucun template</p>
            </div>
          ) : (
            state.templates.map(t => (
              <div key={t.id} className="bg-white/70 backdrop-blur-xl rounded-3xl p-6 mb-4 shadow-[0_20px_60px_rgba(0,0,0,0.08)] border border-white/40 hover:shadow-[0_25px_70px_rgba(0,0,0,0.12)] transition-all">
                <div className="font-bold text-purple-700 text-xl mb-2">{t.name}</div>
                <div className="text-sm text-gray-600 font-semibold mb-4">{t.fields.length} champs</div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      if (state.mainTimer.running) {
                        openModal('Chrono actif', 'Arrêtez le chrono avant.', [{ label: 'OK', onClick: closeModal, color: 'orange' }]);
                        return;
                      }
                      setState(prev => ({
                        ...prev,
                        customFields: t.fields.map(f => ({ ...f })),
                        settings: {
                          ...prev.settings,
                          incidentCustomFields: t.incidentFields || [],
                          processCustomFields: t.processFields || [],
                          customStats: t.customStats || [],
                          customCalculations: t.customCalculations || [],
                          countCategories: t.countCategories || prev.settings.countCategories,
                          customLabels: t.customLabels || prev.settings.customLabels
                        },
                        currentTab: 'chronos'
                      }));
                    }}
                    className="flex-1 bg-gradient-to-r from-purple-400 to-purple-600 text-white py-4 rounded-2xl flex items-center justify-center gap-2 font-bold shadow-lg hover:shadow-xl active:scale-95 transition-all"
                  >
                    <Play size={18} />
                    Charger
                  </button>
                  <button
                    onClick={() => openModal('Supprimer template', 'Supprimer ?', [
                      { label: 'Annuler', onClick: closeModal, color: 'gray' },
                      { label: 'Supprimer', onClick: () => { setState(prev => ({ ...prev, templates: prev.templates.filter(tmp => tmp.id !== t.id) })); closeModal(); }, color: 'red' }
                    ])}
                    className="px-5 bg-gradient-to-r from-red-400 to-red-600 text-white py-4 rounded-2xl shadow-lg hover:shadow-xl active:scale-95 transition-all"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {state.currentTab === 'settings' && (
        <div>
          <h2 className="text-4xl font-bold text-purple-700 tracking-tight mb-6">Paramètres</h2>

          <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-6 mb-4 shadow-[0_20px_60px_rgba(0,0,0,0.08)] border border-white/40">
            <h3 className="font-bold text-purple-700 text-lg mb-4">Personnalisation des labels</h3>
            
            <div className="space-y-3">
              {Object.entries(state.settings.customLabels).map(([key, value]) => (
                <div key={key}>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Label "{key === 'incident' ? 'Incident' : key === 'process' ? 'Process Principal' : 'Template'}"
                  </label>
                  <div className="flex gap-2">
                    {state.editingLabel === key ? (
                      <input
                        type="text"
                        value={value}
                        onChange={(e) => setState(prev => ({
                          ...prev,
                          settings: {
                            ...prev.settings,
                            customLabels: { ...prev.settings.customLabels, [key]: e.target.value }
                          }
                        }))}
                        onBlur={() => setState(prev => ({ ...prev, editingLabel: null }))}
                        autoFocus
                        className="flex-1 px-4 py-3 rounded-xl bg-white border-2 border-purple-400 focus:border-purple-500 focus:outline-none"
                      />
                    ) : (
                      <>
                        <input
                          type="text"
                          value={value}
                          readOnly
                          className="flex-1 px-5 py-4 rounded-2xl bg-white/80 border-2 border-purple-200 font-medium"
                        />
                        <button
                          onClick={() => setState(prev => ({ ...prev, editingLabel: key }))}
                          className="w-14 h-14 bg-gradient-to-br from-blue-400 to-blue-600 text-white rounded-2xl flex items-center justify-center shadow-lg hover:shadow-xl active:scale-95 transition-all"
                        >
                          <Edit2 size={20} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-6 mb-4 shadow-[0_20px_60px_rgba(0,0,0,0.08)] border border-white/40">
            <h3 className="font-bold text-purple-700 text-lg mb-4">Champs personnalisés pour actions</h3>
            
            {state.settings.incidentCustomFields && state.settings.incidentCustomFields.map((field, idx) => (
              <div key={idx} className="mb-4 p-4 bg-gradient-to-br from-orange-50/80 to-pink-50/80 backdrop-blur-sm rounded-2xl border border-orange-100/50">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    {state.editingField === idx && state.editingFieldType === 'incident' ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={field.label}
                          onChange={(e) => setState(prev => ({
                            ...prev,
                            settings: {
                              ...prev.settings,
                              incidentCustomFields: prev.settings.incidentCustomFields.map((f, i) =>
                                i === idx ? { ...f, label: e.target.value } : f
                              )
                            }
                          }))}
                          className="font-semibold text-gray-700 px-2 py-1 border border-orange-300 rounded w-full"
                        />
                        {field.type === 'select' && (
                          <input
                            type="text"
                            value={field.options}
                            onChange={(e) => setState(prev => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                incidentCustomFields: prev.settings.incidentCustomFields.map((f, i) =>
                                  i === idx ? { ...f, options: e.target.value } : f
                                )
                              }
                            }))}
                            placeholder="Options séparées par virgules"
                            className="text-xs text-gray-600 px-2 py-1 border border-orange-300 rounded w-full"
                          />
                        )}
                        <button
                          onClick={() => setState(prev => ({ ...prev, editingField: null, editingFieldType: null }))}
                          className="text-xs text-blue-600 hover:underline"
                        >
                          Terminer
                        </button>
                      </div>
                    ) : (
                      <div className="font-semibold text-gray-700">{field.label}</div>
                    )}
                    {!(state.editingField === idx && state.editingFieldType === 'incident') && (
                      <div className="text-xs text-gray-500">Type: {field.type}</div>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        if (idx > 0) {
                          setState(prev => {
                            const fields = [...prev.settings.incidentCustomFields];
                            [fields[idx - 1], fields[idx]] = [fields[idx], fields[idx - 1]];
                            return { ...prev, settings: { ...prev.settings, incidentCustomFields: fields } };
                          });
                        }
                      }}
                      disabled={idx === 0}
                      className="w-8 h-8 flex items-center justify-center text-purple-600 hover:bg-purple-100 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 transition-all font-bold"
                    >
                      ▲
                    </button>
                    <button
                      onClick={() => {
                        if (idx < state.settings.incidentCustomFields.length - 1) {
                          setState(prev => {
                            const fields = [...prev.settings.incidentCustomFields];
                            [fields[idx], fields[idx + 1]] = [fields[idx + 1], fields[idx]];
                            return { ...prev, settings: { ...prev.settings, incidentCustomFields: fields } };
                          });
                        }
                      }}
                      disabled={idx === state.settings.incidentCustomFields.length - 1}
                      className="w-8 h-8 flex items-center justify-center text-purple-600 hover:bg-purple-100 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 transition-all font-bold"
                    >
                      ▼
                    </button>
                    <button
                      onClick={() => {
                        setState(prev => ({
                          ...prev,
                          settings: {
                            ...prev.settings,
                            incidentCustomFields: prev.settings.incidentCustomFields.map((f, i) =>
                              i === idx ? { ...f, showInHistory: !f.showInHistory } : f
                            )
                          }
                        }));
                      }}
                      className={`w-8 h-8 flex items-center justify-center rounded-xl active:scale-95 transition-all ${
                        field.showInHistory
                          ? 'bg-green-100 text-green-600 hover:bg-green-200'
                          : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                      }`}
                      title="Afficher dans l'historique"
                    >
                      <Eye size={18} />
                    </button>
                    <button
                      onClick={() => setState(prev => ({ ...prev, editingField: idx, editingFieldType: 'incident' }))}
                      className="w-8 h-8 flex items-center justify-center text-blue-600 hover:bg-blue-100 rounded-xl active:scale-95 transition-all"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={() => openModal('Supprimer le champ', `Supprimer "${field.label}" ?`, [
                        { label: 'Annuler', onClick: closeModal, color: 'gray' },
                        {
                          label: 'Supprimer',
                          onClick: () => {
                            setState(prev => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                incidentCustomFields: prev.settings.incidentCustomFields.filter((_, i) => i !== idx)
                              }
                            }));
                            closeModal();
                          },
                          color: 'red'
                        }
                      ])}
                      className="w-8 h-8 flex items-center justify-center text-red-600 hover:bg-red-100 rounded-xl active:scale-95 transition-all"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>
                {field.type === 'select' && field.options && (
                  <div className="text-xs text-gray-600">Options: {field.options}</div>
                )}
              </div>
            ))}

            <button
              onClick={() => setState(prev => ({ ...prev, showIncidentFieldModal: true }))}
              className="w-full px-5 py-4 bg-gradient-to-r from-orange-400 to-orange-600 text-white rounded-2xl shadow-lg hover:shadow-xl active:scale-95 transition-all font-bold flex items-center justify-center gap-2"
            >
              <Plus size={20} />
              Ajouter un champ incident
            </button>
          </div>

          <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-6 mb-4 shadow-[0_20px_60px_rgba(0,0,0,0.08)] border border-white/40">
            <h3 className="font-bold text-purple-700 text-lg mb-4">Champs personnalisés pour process</h3>
            
            {state.settings.processCustomFields && state.settings.processCustomFields.map((field, idx) => (
              <div key={idx} className="mb-4 p-4 bg-gradient-to-br from-purple-50/80 to-blue-50/80 backdrop-blur-sm rounded-2xl border border-purple-100/50">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    {state.editingField === idx && state.editingFieldType === 'process' ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={field.label}
                          onChange={(e) => setState(prev => ({
                            ...prev,
                            settings: {
                              ...prev.settings,
                              processCustomFields: prev.settings.processCustomFields.map((f, i) =>
                                i === idx ? { ...f, label: e.target.value } : f
                              )
                            }
                          }))}
                          className="font-semibold text-gray-700 px-2 py-1 border border-violet-300 rounded w-full"
                        />
                        {field.type === 'select' && (
                          <input
                            type="text"
                            value={field.options}
                            onChange={(e) => setState(prev => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                processCustomFields: prev.settings.processCustomFields.map((f, i) =>
                                  i === idx ? { ...f, options: e.target.value } : f
                                )
                              }
                            }))}
                            placeholder="Options séparées par virgules"
                            className="text-xs text-gray-600 px-2 py-1 border border-violet-300 rounded w-full"
                          />
                        )}
                        <button
                          onClick={() => setState(prev => ({ ...prev, editingField: null, editingFieldType: null }))}
                          className="text-xs text-blue-600 hover:underline"
                        >
                          Terminer
                        </button>
                      </div>
                    ) : (
                      <div className="font-semibold text-gray-700">{field.label}</div>
                    )}
                    {!(state.editingField === idx && state.editingFieldType === 'process') && (
                      <div className="text-xs text-gray-500">Type: {field.type}</div>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        if (idx > 0) {
                          setState(prev => {
                            const fields = [...prev.settings.processCustomFields];
                            [fields[idx - 1], fields[idx]] = [fields[idx], fields[idx - 1]];
                            return { ...prev, settings: { ...prev.settings, processCustomFields: fields } };
                          });
                        }
                      }}
                      disabled={idx === 0}
                      className="w-8 h-8 flex items-center justify-center text-purple-600 hover:bg-purple-100 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 transition-all font-bold"
                    >
                      ▲
                    </button>
                    <button
                      onClick={() => {
                        if (idx < state.settings.processCustomFields.length - 1) {
                          setState(prev => {
                            const fields = [...prev.settings.processCustomFields];
                            [fields[idx], fields[idx + 1]] = [fields[idx + 1], fields[idx]];
                            return { ...prev, settings: { ...prev.settings, processCustomFields: fields } };
                          });
                        }
                      }}
                      disabled={idx === state.settings.processCustomFields.length - 1}
                      className="w-8 h-8 flex items-center justify-center text-purple-600 hover:bg-purple-100 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 transition-all font-bold"
                    >
                      ▼
                    </button>
                    <button
                      onClick={() => setState(prev => ({ ...prev, editingField: idx, editingFieldType: 'process' }))}
                      className="text-blue-600 hover:bg-blue-100 rounded-lg p-1 active:scale-95 transition-all"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={() => openModal('Supprimer le champ', `Supprimer "${field.label}" ?`, [
                        { label: 'Annuler', onClick: closeModal, color: 'gray' },
                        {
                          label: 'Supprimer',
                          onClick: () => {
                            setState(prev => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                processCustomFields: prev.settings.processCustomFields.filter((_, i) => i !== idx)
                              }
                            }));
                            closeModal();
                          },
                          color: 'red'
                        }
                      ])}
                      className="w-8 h-8 flex items-center justify-center text-red-600 hover:bg-red-100 rounded-xl active:scale-95 transition-all"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>
                {field.type === 'select' && field.options && (
                  <div className="text-xs text-gray-600">Options: {field.options}</div>
                )}
              </div>
            ))}

            <button
              onClick={() => setState(prev => ({ ...prev, showProcessFieldModal: true }))}
              className="w-full px-5 py-4 bg-gradient-to-r from-purple-400 to-purple-600 text-white rounded-2xl shadow-lg hover:shadow-xl active:scale-95 transition-all font-bold flex items-center justify-center gap-2"
            >
              <Plus size={20} />
              Ajouter un champ process
            </button>
          </div>

          <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-6 mb-4 shadow-[0_20px_60px_rgba(0,0,0,0.08)] border border-white/40">
            <h3 className="font-bold text-purple-700 text-lg mb-4">Catégories de compteurs</h3>
            <p className="text-xs text-gray-600 mb-4">Personnalisez les catégories affichées dans l'historique (QUALITÉ, NON QUALITÉ, etc.)</p>

            {state.settings.countCategories && state.settings.countCategories.map((cat, idx) => (
              <div key={idx} className="mb-3 p-4 bg-gradient-to-br from-orange-50/80 to-pink-50/80 backdrop-blur-sm rounded-2xl border border-orange-100/50">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    {state.editingCategory === idx ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={cat.label}
                          onChange={(e) => setState(prev => ({
                            ...prev,
                            settings: {
                              ...prev.settings,
                              countCategories: prev.settings.countCategories.map((c, i) =>
                                i === idx ? { ...c, label: e.target.value } : c
                              )
                            }
                          }))}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-orange-300 focus:border-orange-500 focus:outline-none font-semibold"
                          placeholder="Nom de la catégorie"
                        />
                        <button
                          onClick={() => setState(prev => ({ ...prev, editingCategory: null }))}
                          className="text-xs px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                          Terminer
                        </button>
                      </div>
                    ) : (
                      <div className="font-semibold text-gray-700 text-lg">{cat.label}</div>
                    )}
                  </div>
                  <div className="flex gap-1 ml-2">
                    <button
                      onClick={() => {
                        if (idx > 0) {
                          setState(prev => {
                            const cats = [...prev.settings.countCategories];
                            [cats[idx - 1], cats[idx]] = [cats[idx], cats[idx - 1]];
                            return { ...prev, settings: { ...prev.settings, countCategories: cats } };
                          });
                        }
                      }}
                      disabled={idx === 0}
                      className="w-8 h-8 flex items-center justify-center text-orange-600 hover:bg-orange-100 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 transition-all font-bold"
                    >
                      ▲
                    </button>
                    <button
                      onClick={() => {
                        if (idx < state.settings.countCategories.length - 1) {
                          setState(prev => {
                            const cats = [...prev.settings.countCategories];
                            [cats[idx], cats[idx + 1]] = [cats[idx + 1], cats[idx]];
                            return { ...prev, settings: { ...prev.settings, countCategories: cats } };
                          });
                        }
                      }}
                      disabled={idx === state.settings.countCategories.length - 1}
                      className="w-8 h-8 flex items-center justify-center text-orange-600 hover:bg-orange-100 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 transition-all font-bold"
                    >
                      ▼
                    </button>
                    <button
                      onClick={() => setState(prev => ({ ...prev, editingCategory: idx }))}
                      className="w-8 h-8 flex items-center justify-center text-blue-600 hover:bg-blue-100 rounded-xl active:scale-95 transition-all"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={() => openModal('Supprimer la catégorie', `Supprimer "${cat.label}" ?`, [
                        { label: 'Annuler', onClick: closeModal, color: 'gray' },
                        {
                          label: 'Supprimer',
                          onClick: () => {
                            setState(prev => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                countCategories: prev.settings.countCategories.filter((_, i) => i !== idx)
                              }
                            }));
                            closeModal();
                          },
                          color: 'red'
                        }
                      ])}
                      className="w-8 h-8 flex items-center justify-center text-red-600 hover:bg-red-100 rounded-xl active:scale-95 transition-all"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}

            <button
              onClick={() => {
                setState(prev => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    countCategories: [
                      ...(prev.settings.countCategories || []),
                      { label: 'Nouvelle catégorie', id: Date.now() }
                    ]
                  }
                }));
              }}
              className="w-full px-5 py-4 bg-gradient-to-r from-orange-400 to-orange-600 text-white rounded-2xl shadow-lg hover:shadow-xl active:scale-95 transition-all font-bold flex items-center justify-center gap-2"
            >
              <Plus size={20} />
              Ajouter une catégorie
            </button>
          </div>

          <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-6 mb-4 shadow-[0_20px_60px_rgba(0,0,0,0.08)] border border-white/40">
            <h3 className="font-bold text-purple-700 text-lg mb-4">Statistiques personnalisées (Historique)</h3>
            <p className="text-xs text-gray-600 mb-4">Configurez les statistiques globales affichées dans l'historique</p>

            {state.settings.customStats && state.settings.customStats.map((stat, idx) => (
              <div key={idx} className="mb-3 p-4 bg-gradient-to-br from-purple-50/80 to-blue-50/80 backdrop-blur-sm rounded-2xl border border-purple-100/50">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    {state.editingStat === idx ? (
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1">Label</label>
                          <input
                            type="text"
                            value={stat.label}
                            onChange={(e) => setState(prev => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                customStats: prev.settings.customStats.map((s, i) =>
                                  i === idx ? { ...s, label: e.target.value } : s
                                )
                              }
                            }))}
                            className="w-full px-3 py-2 rounded-lg bg-white border border-purple-300 focus:border-purple-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1">Calcul</label>
                          <select
                            value={stat.calculation}
                            onChange={(e) => setState(prev => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                customStats: prev.settings.customStats.map((s, i) =>
                                  i === idx ? { ...s, calculation: e.target.value } : s
                                )
                              }
                            }))}
                            className="w-full px-3 py-2 rounded-lg bg-white border border-purple-300 focus:border-purple-500 focus:outline-none"
                          >
                            <option value="count">Compter total</option>
                            <option value="countQuality">Compter Qualité</option>
                            <option value="countNonQuality">Compter Non Qualité</option>
                            <option value="totalTime">Temps total</option>
                            <option value="countByField">Compter par champ</option>
                          </select>
                        </div>
                        {stat.calculation === 'countByField' && (
                          <>
                            <div>
                              <label className="block text-xs font-semibold text-gray-700 mb-1">Champ</label>
                              <select
                                value={stat.field || ''}
                                onChange={(e) => setState(prev => ({
                                  ...prev,
                                  settings: {
                                    ...prev.settings,
                                    customStats: prev.settings.customStats.map((s, i) =>
                                      i === idx ? { ...s, field: e.target.value } : s
                                    )
                                  }
                                }))}
                                className="w-full px-3 py-2 rounded-lg bg-white border border-purple-300 focus:border-purple-500 focus:outline-none"
                              >
                                <option value="">Sélectionner...</option>
                                {state.settings.incidentCustomFields?.map((f, fi) => (
                                  <option key={fi} value={f.label}>{f.label}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-gray-700 mb-1">Valeur</label>
                              <input
                                type="text"
                                value={stat.value || ''}
                                onChange={(e) => setState(prev => ({
                                  ...prev,
                                  settings: {
                                    ...prev.settings,
                                    customStats: prev.settings.customStats.map((s, i) =>
                                      i === idx ? { ...s, value: e.target.value } : s
                                    )
                                  }
                                }))}
                                className="w-full px-3 py-2 rounded-lg bg-white border border-purple-300 focus:border-purple-500 focus:outline-none"
                              />
                            </div>
                          </>
                        )}
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1">Couleur</label>
                          <select
                            value={stat.color}
                            onChange={(e) => setState(prev => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                customStats: prev.settings.customStats.map((s, i) =>
                                  i === idx ? { ...s, color: e.target.value } : s
                                )
                              }
                            }))}
                            className="w-full px-3 py-2 rounded-lg bg-white border border-purple-300 focus:border-purple-500 focus:outline-none"
                          >
                            <option value="purple">Violet</option>
                            <option value="blue">Bleu</option>
                            <option value="green">Vert</option>
                            <option value="red">Rouge</option>
                            <option value="orange">Orange</option>
                            <option value="yellow">Jaune</option>
                            <option value="pink">Rose</option>
                            <option value="gray">Gris</option>
                          </select>
                        </div>
                        <button
                          onClick={() => setState(prev => ({ ...prev, editingStat: null }))}
                          className="text-xs px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                          Terminer
                        </button>
                      </div>
                    ) : (
                      <div>
                        <div className="font-semibold text-gray-700">{stat.label}</div>
                        <div className="text-xs text-gray-500">
                          {stat.calculation === 'count' && 'Compte le nombre total'}
                          {stat.calculation === 'countQuality' && 'Compte Qualité'}
                          {stat.calculation === 'countNonQuality' && 'Compte Non Qualité'}
                          {stat.calculation === 'totalTime' && 'Temps total'}
                          {stat.calculation === 'countByField' && `Compte ${stat.field}: ${stat.value}`}
                          {' • '}
                          Couleur: {stat.color}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1 ml-2">
                    <button
                      onClick={() => {
                        if (idx > 0) {
                          setState(prev => {
                            const stats = [...prev.settings.customStats];
                            [stats[idx - 1], stats[idx]] = [stats[idx], stats[idx - 1]];
                            return { ...prev, settings: { ...prev.settings, customStats: stats } };
                          });
                        }
                      }}
                      disabled={idx === 0}
                      className="w-8 h-8 flex items-center justify-center text-purple-600 hover:bg-purple-100 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 transition-all font-bold"
                    >
                      ▲
                    </button>
                    <button
                      onClick={() => {
                        if (idx < state.settings.customStats.length - 1) {
                          setState(prev => {
                            const stats = [...prev.settings.customStats];
                            [stats[idx], stats[idx + 1]] = [stats[idx + 1], stats[idx]];
                            return { ...prev, settings: { ...prev.settings, customStats: stats } };
                          });
                        }
                      }}
                      disabled={idx === state.settings.customStats.length - 1}
                      className="w-8 h-8 flex items-center justify-center text-purple-600 hover:bg-purple-100 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 transition-all font-bold"
                    >
                      ▼
                    </button>
                    <button
                      onClick={() => setState(prev => ({ ...prev, editingStat: idx }))}
                      className="w-8 h-8 flex items-center justify-center text-blue-600 hover:bg-blue-100 rounded-xl active:scale-95 transition-all"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={() => openModal('Supprimer la statistique', `Supprimer "${stat.label}" ?`, [
                        { label: 'Annuler', onClick: closeModal, color: 'gray' },
                        {
                          label: 'Supprimer',
                          onClick: () => {
                            setState(prev => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                customStats: prev.settings.customStats.filter((_, i) => i !== idx)
                              }
                            }));
                            closeModal();
                          },
                          color: 'red'
                        }
                      ])}
                      className="w-8 h-8 flex items-center justify-center text-red-600 hover:bg-red-100 rounded-xl active:scale-95 transition-all"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}

            <button
              onClick={() => setState(prev => ({ ...prev, showCustomStatModal: true }))}
              className="w-full px-5 py-4 bg-gradient-to-r from-purple-400 to-purple-600 text-white rounded-2xl shadow-lg hover:shadow-xl active:scale-95 transition-all font-bold flex items-center justify-center gap-2"
              disabled={state.settings.customStats?.length >= 6}
            >
              <Plus size={20} />
              Ajouter une statistique ({state.settings.customStats?.length || 0}/6)
            </button>
          </div>

          <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-6 mb-4 shadow-[0_20px_60px_rgba(0,0,0,0.08)] border border-white/40">
            <h3 className="font-bold text-purple-700 text-lg mb-4">Affichage</h3>
            
            <div className="flex justify-between items-center mb-4 pb-4 border-b">
              <div>
                <div className="font-semibold text-gray-700">Vue historique étendue</div>
                <div className="text-xs text-gray-500">Afficher tous les incidents</div>
              </div>
              <button
                onClick={() => setState(prev => ({ ...prev, settings: { ...prev.settings, historyExpandedView: !prev.settings.historyExpandedView } }))}
                className={`w-14 h-8 rounded-full transition-colors ${state.settings.historyExpandedView ? 'bg-gradient-to-r from-purple-500 to-purple-600 shadow-lg' : 'bg-gray-300'}`}
              >
                <div className={`w-6 h-6 bg-white rounded-full shadow-md transition-transform ${state.settings.historyExpandedView ? 'translate-x-7' : 'translate-x-1'}`} />
              </button>
            </div>

            <div>
              <div className="font-semibold text-gray-700 mb-2">Style chrono principal</div>
              <div className="space-y-2">
                {['distinct', 'moderate', 'subtle'].map(s => (
                  <label key={s} className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      checked={state.settings.mainTimerStyle === s}
                      onChange={() => setState(prev => ({ ...prev, settings: { ...prev.settings, mainTimerStyle: s } }))}
                      className="w-4 h-4"
                    />
                    <span className="text-sm">{s === 'distinct' ? 'Très différent' : s === 'moderate' ? 'Modéré' : 'Subtil'}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-6 mb-4 shadow-[0_20px_60px_rgba(0,0,0,0.08)] border border-white/40">
            <h3 className="font-bold text-purple-700 text-lg mb-4">Notifications</h3>
            
            <div className="flex justify-between items-center mb-4 pb-4 border-b">
              <div className="flex items-center gap-3">
                <Vibrate size={20} className="text-violet-600" />
                <div>
                  <div className="font-semibold text-gray-700">Vibrations</div>
                  <div className="text-xs text-gray-500">Vibre lors des actions</div>
                </div>
              </div>
              <button
                onClick={() => setState(prev => ({ ...prev, settings: { ...prev.settings, vibrationsEnabled: !prev.settings.vibrationsEnabled } }))}
                className={`w-14 h-8 rounded-full transition-colors ${state.settings.vibrationsEnabled ? 'bg-gradient-to-r from-purple-500 to-purple-600 shadow-lg' : 'bg-gray-300'}`}
              >
                <div className={`w-6 h-6 bg-white rounded-full shadow-md transition-transform ${state.settings.vibrationsEnabled ? 'translate-x-7' : 'translate-x-1'}`} />
              </button>
            </div>

            <div className="flex justify-between items-center mb-4 pb-4 border-b">
              <div className="flex items-center gap-3">
                {state.settings.soundsEnabled ? <Volume2 size={20} className="text-violet-600" /> : <VolumeX size={20} className="text-gray-400" />}
                <div>
                  <div className="font-semibold text-gray-700">Sons</div>
                  <div className="text-xs text-gray-500">Bip lors des actions</div>
                </div>
              </div>
              <button
                onClick={() => setState(prev => ({ ...prev, settings: { ...prev.settings, soundsEnabled: !prev.settings.soundsEnabled } }))}
                className={`w-14 h-8 rounded-full transition-colors ${state.settings.soundsEnabled ? 'bg-gradient-to-r from-purple-500 to-purple-600 shadow-lg' : 'bg-gray-300'}`}
              >
                <div className={`w-6 h-6 bg-white rounded-full shadow-md transition-transform ${state.settings.soundsEnabled ? 'translate-x-7' : 'translate-x-1'}`} />
              </button>
            </div>

            <div>
              <div className="font-semibold text-gray-700 mb-2">Seuil d'alerte</div>
              <div className="text-xs text-gray-500 mb-3">Alertes tous les X minutes</div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="1"
                  max="30"
                  value={state.settings.alertThreshold}
                  onChange={(e) => setState(prev => ({ ...prev, settings: { ...prev.settings, alertThreshold: parseInt(e.target.value) } }))}
                  className="flex-1"
                />
                <div className="text-lg font-bold bg-gradient-to-r from-purple-600 to-purple-500 bg-clip-text text-transparent w-16 text-right">{state.settings.alertThreshold} min</div>
              </div>
            </div>
          </div>

          <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-6 mb-4 shadow-[0_20px_60px_rgba(0,0,0,0.08)] border border-white/40">
            <h3 className="font-bold text-purple-700 text-lg mb-4">Gestion des données</h3>
            <div className="space-y-3">
              <button
                onClick={() => openModal(
                  'Réinitialiser les données',
                  'Cette action supprimera uniquement l\'historique et les données sauvegardées. Vos templates et paramètres seront conservés.',
                  [
                    { label: 'Annuler', onClick: closeModal, color: 'gray' },
                    {
                      label: 'Réinitialiser les données',
                      onClick: () => {
                        setState(prev => ({
                          ...prev,
                          historyItems: [],
                          activeIncidents: [],
                          completedIncidents: [],
                          mainTimer: { running: false, paused: false, time: 0, startTime: null }
                        }));
                        closeModal();
                        playBeep(800, 200);
                      },
                      color: 'orange'
                    }
                  ]
                )}
                className="w-full py-4 rounded-2xl font-bold bg-gradient-to-r from-orange-400 to-orange-600 text-white shadow-lg hover:shadow-xl active:scale-95 transition-all"
              >
                Réinitialiser les données uniquement
              </button>

              <button
                onClick={() => openModal(
                  'Réinitialisation complète',
                  'ATTENTION : Cette action supprimera TOUTES vos données, templates, paramètres personnalisés et l\'historique. Cette action est irréversible !',
                  [
                    { label: 'Annuler', onClick: closeModal, color: 'gray' },
                    {
                      label: 'Tout réinitialiser',
                      onClick: () => {
                        setState({
                          isOnline: navigator.onLine,
                          currentTab: 'chronos',
                          mainTimer: { running: false, paused: false, time: 0, startTime: null },
                          customFields: [],
                          activeIncidents: [],
                          completedIncidents: [],
                          historyItems: [],
                          templates: [],
                          settings: {
                            vibrationsEnabled: true,
                            soundsEnabled: true,
                            alertThreshold: 5,
                            historyExpandedView: true,
                            mainTimerStyle: 'distinct',
                            showCustomStatsPanel: true,
                            customLabels: {
                              incident: 'Incident',
                              process: 'Process Principal',
                              template: 'Template'
                            },
                            incidentCustomFields: [],
                            processCustomFields: [],
                            customStats: [],
                            customCalculations: [],
                            countCategories: [
                              { label: 'QUALITÉ', id: 1 },
                              { label: 'NON QUALITÉ', id: 2 }
                            ]
                          },
                          showInstallPrompt: false,
                          editingHistory: null,
                          showModal: false,
                          modalConfig: {},
                          showFieldModal: false,
                          newFieldLabel: '',
                          showTemplateModal: false,
                          newTemplateName: '',
                          showIncidentFieldModal: false,
                          newIncidentField: { label: '', type: 'text', options: '' },
                          showProcessFieldModal: false,
                          newProcessField: { label: '', type: 'text', options: '' },
                          editingField: null,
                          editingFieldType: null,
                          editingLabel: null,
                          editingLabelKey: null,
                          showCustomStatModal: false,
                          newCustomStat: { label: '', field: '', calculation: 'count', formula: '', formulaFields: [] },
                          showCustomCalculationModal: false,
                          newCustomCalculation: { name: '', type: 'count' },
                          alertedTimers: new Set(),
                          showIncidentCategoryChart: true,
                          editingHistoryIncident: null,
                          editingHistoryItem: null,
                          selectedHistoryId: null
                        });
                        localStorage.removeItem('chronoData');
                        closeModal();
                        playBeep(400, 300);
                      },
                      color: 'red'
                    }
                  ]
                )}
                className="w-full py-4 rounded-2xl font-bold bg-gradient-to-r from-red-400 to-red-600 text-white shadow-lg hover:shadow-xl active:scale-95 transition-all"
              >
                Réinitialisation complète (Reset par défaut)
              </button>
            </div>
          </div>

          <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-6 shadow-[0_20px_60px_rgba(0,0,0,0.08)] border border-white/40">
            <h3 className="font-bold text-purple-700 text-lg mb-4">À propos</h3>
            <div className="text-sm text-gray-600 space-y-2">
              <p><strong>Version:</strong> 2.1 PWA</p>
              <p><strong>Créé par:</strong> Vang Long</p>
              <p><strong>Date:</strong> {new Date().toLocaleDateString('fr-FR')}</p>
            </div>
          </div>
        </div>
      )}

      {state.showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-8 max-w-sm w-full shadow-[0_30px_90px_rgba(0,0,0,0.3)] border border-white/40">
            <h3 className="text-2xl font-bold text-purple-700 mb-3">{state.modalConfig.title}</h3>
            <p className="text-gray-600 mb-6 leading-relaxed">{state.modalConfig.message}</p>
            <div className="space-y-3">
              {state.modalConfig.buttons?.map((btn, i) => (
                <button
                  key={i}
                  onClick={btn.onClick}
                  className={`w-full py-4 rounded-2xl font-bold hover:shadow-xl active:scale-95 transition-all ${
                    btn.color === 'green' ? 'bg-gradient-to-r from-green-400 to-green-600 text-white shadow-lg' :
                    btn.color === 'red' ? 'bg-gradient-to-r from-red-400 to-red-600 text-white shadow-lg' :
                    btn.color === 'blue' ? 'bg-gradient-to-r from-blue-400 to-blue-600 text-white shadow-lg' :
                    btn.color === 'orange' ? 'bg-gradient-to-r from-orange-400 to-orange-600 text-white shadow-lg' :
                    'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {state.showFieldModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-8 max-w-sm w-full shadow-[0_30px_90px_rgba(0,0,0,0.3)] border border-white/40">
            <h3 className="text-2xl font-bold text-purple-700 mb-4">Nouveau champ</h3>
            <input
              type="text"
              value={state.newFieldLabel}
              onChange={(e) => setState(prev => ({ ...prev, newFieldLabel: e.target.value }))}
              placeholder="Nom du champ..."
              className="w-full px-5 py-4 rounded-2xl border-2 border-purple-200 focus:border-purple-500 focus:outline-none mb-5 font-medium"
              autoFocus
              onKeyPress={(e) => {
                if (e.key === 'Enter' && state.newFieldLabel.trim()) {
                  setState(prev => ({
                    ...prev,
                    customFields: [...prev.customFields, { label: prev.newFieldLabel.trim(), value: '' }],
                    newFieldLabel: '',
                    showFieldModal: false
                  }));
                }
              }}
            />
            <div className="flex gap-3">
              <button
                onClick={() => setState(prev => ({ ...prev, showFieldModal: false, newFieldLabel: '' }))}
                className="flex-1 py-4 rounded-2xl font-bold bg-gray-200 text-gray-700 hover:bg-gray-300 hover:shadow-xl active:scale-95 transition-all"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  if (state.newFieldLabel.trim()) {
                    setState(prev => ({
                      ...prev,
                      customFields: [...prev.customFields, { label: prev.newFieldLabel.trim(), value: '' }],
                      newFieldLabel: '',
                      showFieldModal: false
                    }));
                  }
                }}
                className="flex-1 py-4 rounded-2xl font-bold bg-gradient-to-r from-purple-400 to-purple-600 text-white shadow-lg hover:shadow-xl active:scale-95 transition-all"
              >
                Ajouter
              </button>
            </div>
          </div>
        </div>
      )}

      {state.showTemplateModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-8 max-w-sm w-full shadow-[0_30px_90px_rgba(0,0,0,0.3)] border border-white/40">
            <h3 className="text-2xl font-bold text-purple-700 mb-4">Sauver template</h3>
            <input
              type="text"
              value={state.newTemplateName}
              onChange={(e) => setState(prev => ({ ...prev, newTemplateName: e.target.value }))}
              placeholder="Nom du template..."
              className="w-full px-5 py-4 rounded-2xl border-2 border-purple-200 focus:border-purple-500 focus:outline-none mb-5 font-medium"
              autoFocus
              onKeyPress={(e) => {
                if (e.key === 'Enter' && state.newTemplateName.trim()) {
                  setState(prev => ({
                    ...prev,
                    templates: [...prev.templates, {
                      id: Date.now(),
                      name: prev.newTemplateName.trim(),
                      fields: prev.customFields.map(f => ({ ...f, value: '' })),
                      incidentFields: prev.settings.incidentCustomFields || [],
                      processFields: prev.settings.processCustomFields || [],
                      customStats: prev.settings.customStats || [],
                      customCalculations: prev.settings.customCalculations || [],
                      countCategories: prev.settings.countCategories || [],
                      customLabels: prev.settings.customLabels
                    }],
                    newTemplateName: '',
                    showTemplateModal: false
                  }));
                  playBeep(900, 150);
                }
              }}
            />
            <div className="flex gap-3">
              <button
                onClick={() => setState(prev => ({ ...prev, showTemplateModal: false, newTemplateName: '' }))}
                className="flex-1 py-4 rounded-2xl font-bold bg-gray-200 text-gray-700 hover:bg-gray-300 hover:shadow-xl active:scale-95 transition-all"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  if (state.newTemplateName.trim()) {
                    setState(prev => ({
                      ...prev,
                      templates: [...prev.templates, {
                        id: Date.now(),
                        name: prev.newTemplateName.trim(),
                        fields: prev.customFields.map(f => ({ ...f, value: '' })),
                        incidentFields: prev.settings.incidentCustomFields || [],
                        processFields: prev.settings.processCustomFields || [],
                        customStats: prev.settings.customStats || [],
                        customCalculations: prev.settings.customCalculations || [],
                        countCategories: prev.settings.countCategories || [],
                        customLabels: prev.settings.customLabels
                      }],
                      newTemplateName: '',
                      showTemplateModal: false
                    }));
                    playBeep(900, 150);
                  }
                }}
                className="flex-1 py-4 rounded-2xl font-bold bg-gradient-to-r from-blue-400 to-blue-600 text-white shadow-lg hover:shadow-xl active:scale-95 transition-all"
              >
                Sauver
              </button>
            </div>
          </div>
        </div>
      )}

      {state.showIncidentFieldModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-8 max-w-sm w-full shadow-[0_30px_90px_rgba(0,0,0,0.3)] border border-white/40">
            <h3 className="text-2xl font-bold text-purple-700 mb-4">Nouveau champ action</h3>
            
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-semibold mb-2">Nom du champ</label>
                <input
                  type="text"
                  value={state.newIncidentField.label}
                  onChange={(e) => setState(prev => ({
                    ...prev,
                    newIncidentField: { ...prev.newIncidentField, label: e.target.value }
                  }))}
                  placeholder="Ex: Durée arrêt"
                  className="w-full px-5 py-4 rounded-2xl border-2 border-purple-200 focus:border-purple-500 focus:outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Type</label>
                <select
                  value={state.newIncidentField.type}
                  onChange={(e) => setState(prev => ({
                    ...prev,
                    newIncidentField: { ...prev.newIncidentField, type: e.target.value }
                  }))}
                  className="w-full px-5 py-4 rounded-2xl border-2 border-purple-200 focus:border-purple-500 focus:outline-none font-medium"
                >
                  <option value="text">Texte</option>
                  <option value="number">Nombre</option>
                  <option value="select">Liste déroulante</option>
                </select>
              </div>

              {state.newIncidentField.type === 'select' && (
                <div>
                  <label className="block text-sm font-semibold mb-2">Options (séparées par virgules)</label>
                  <input
                    type="text"
                    value={state.newIncidentField.options}
                    onChange={(e) => setState(prev => ({
                      ...prev,
                      newIncidentField: { ...prev.newIncidentField, options: e.target.value }
                    }))}
                    placeholder="Ex: Faible,Moyen,Élevé"
                    className="w-full px-5 py-4 rounded-2xl border-2 border-purple-200 focus:border-purple-500 focus:outline-none font-medium"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setState(prev => ({
                  ...prev,
                  showIncidentFieldModal: false,
                  newIncidentField: { label: '', type: 'text', options: '' }
                }))}
                className="flex-1 py-4 rounded-2xl font-bold bg-gray-200 text-gray-700 hover:bg-gray-300 hover:shadow-xl active:scale-95 transition-all"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  if (!state.newIncidentField.label.trim()) {
                    alert('Le nom du champ est requis');
                    return;
                  }
                  setState(prev => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      incidentCustomFields: [...(prev.settings.incidentCustomFields || []), { ...prev.newIncidentField, showInHistory: true }]
                    },
                    showIncidentFieldModal: false,
                    newIncidentField: { label: '', type: 'text', options: '' }
                  }));
                }}
                className="flex-1 py-4 rounded-2xl font-bold bg-gradient-to-r from-orange-400 to-orange-600 text-white shadow-lg hover:shadow-xl active:scale-95 transition-all"
              >
                Ajouter
              </button>
            </div>
          </div>
        </div>
      )}

      {state.showProcessFieldModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-8 max-w-sm w-full shadow-[0_30px_90px_rgba(0,0,0,0.3)] border border-white/40">
            <h3 className="text-2xl font-bold text-purple-700 mb-4">Nouveau champ process</h3>
            
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-semibold mb-2">Nom du champ</label>
                <input
                  type="text"
                  value={state.newProcessField.label}
                  onChange={(e) => setState(prev => ({
                    ...prev,
                    newProcessField: { ...prev.newProcessField, label: e.target.value }
                  }))}
                  placeholder="Ex: Shift"
                  className="w-full px-5 py-4 rounded-2xl border-2 border-purple-200 focus:border-purple-500 focus:outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Type</label>
                <select
                  value={state.newProcessField.type}
                  onChange={(e) => setState(prev => ({
                    ...prev,
                    newProcessField: { ...prev.newProcessField, type: e.target.value }
                  }))}
                  className="w-full px-5 py-4 rounded-2xl border-2 border-purple-200 focus:border-purple-500 focus:outline-none font-medium"
                >
                  <option value="text">Texte</option>
                  <option value="number">Nombre</option>
                  <option value="select">Liste déroulante</option>
                </select>
              </div>

              {state.newProcessField.type === 'select' && (
                <div>
                  <label className="block text-sm font-semibold mb-2">Options (séparées par virgules)</label>
                  <input
                    type="text"
                    value={state.newProcessField.options}
                    onChange={(e) => setState(prev => ({
                      ...prev,
                      newProcessField: { ...prev.newProcessField, options: e.target.value }
                    }))}
                    placeholder="Ex: Matin,Après-midi,Nuit"
                    className="w-full px-5 py-4 rounded-2xl border-2 border-purple-200 focus:border-purple-500 focus:outline-none font-medium"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setState(prev => ({
                  ...prev,
                  showProcessFieldModal: false,
                  newProcessField: { label: '', type: 'text', options: '' }
                }))}
                className="flex-1 py-4 rounded-2xl font-bold bg-gray-200 text-gray-700 hover:bg-gray-300 hover:shadow-xl active:scale-95 transition-all"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  if (!state.newProcessField.label.trim()) {
                    alert('Le nom du champ est requis');
                    return;
                  }
                  setState(prev => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      processCustomFields: [...(prev.settings.processCustomFields || []), { ...prev.newProcessField }]
                    },
                    showProcessFieldModal: false,
                    newProcessField: { label: '', type: 'text', options: '' }
                  }));
                }}
                className="flex-1 py-4 rounded-2xl font-bold bg-gradient-to-r from-purple-400 to-purple-600 text-white shadow-lg hover:shadow-xl active:scale-95 transition-all"
              >
                Ajouter
              </button>
            </div>
          </div>
        </div>
      )}


      {state.showCustomStatModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-8 max-w-sm w-full shadow-[0_30px_90px_rgba(0,0,0,0.3)] border border-white/40 max-h-[90vh] overflow-y-auto">
            <h3 className="text-2xl font-bold text-purple-700 mb-4">Nouvelle statistique</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2">Nom de la statistique</label>
                <input
                  type="text"
                  value={state.newCustomStat.label}
                  onChange={(e) => setState(prev => ({
                    ...prev,
                    newCustomStat: { ...prev.newCustomStat, label: e.target.value }
                  }))}
                  placeholder="Ex: Total pièces défectueuses"
                  className="w-full px-5 py-4 rounded-2xl border-2 border-purple-200 focus:border-purple-500 focus:outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Champ à analyser</label>
                <select
                  value={state.newCustomStat.field}
                  onChange={(e) => setState(prev => ({
                    ...prev,
                    newCustomStat: { ...prev.newCustomStat, field: e.target.value }
                  }))}
                  className="w-full px-5 py-4 rounded-2xl border-2 border-purple-200 focus:border-purple-500 focus:outline-none font-medium"
                >
                  <option value="">Sélectionner un champ...</option>
                  {state.settings.incidentCustomFields?.map((field, idx) => (
                    <option key={idx} value={field.label}>{field.label}</option>
                  ))}
                </select>
                {state.settings.incidentCustomFields?.length === 0 && (
                  <p className="text-xs text-orange-600 mt-2">⚠️ Créez d'abord des champs personnalisés dans Paramètres</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-semibold">Type de calcul</label>
                  <button
                    onClick={() => setState(prev => ({ ...prev, showCustomCalculationModal: true }))}
                    className="text-xs px-3 py-1 bg-blue-500 text-white rounded-lg hover:bg-blue-600 active:scale-95 transition-all flex items-center gap-1"
                  >
                    <Plus size={12} />
                    Nouveau type
                  </button>
                </div>
                <select
                  value={state.newCustomStat.calculation}
                  onChange={(e) => setState(prev => ({
                    ...prev,
                    newCustomStat: { ...prev.newCustomStat, calculation: e.target.value }
                  }))}
                  className="w-full px-5 py-4 rounded-2xl border-2 border-purple-200 focus:border-purple-500 focus:outline-none font-medium"
                >
                  <option value="count">Compte - Nombre d'incidents avec ce champ</option>
                  <option value="sum">Somme - Addition de toutes les valeurs</option>
                  <option value="totalTime">Temps total - Durée totale des incidents</option>
                  <option value="formula">Formule personnalisée - Calcul entre plusieurs champs</option>
                  {state.settings.customCalculations?.map((calc, idx) => (
                    <option key={idx} value={calc.name}>{calc.name}</option>
                  ))}
                </select>
              </div>

              {state.newCustomStat.calculation === 'formula' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-semibold mb-2">Formule</label>
                    <input
                      type="text"
                      value={state.newCustomStat.formula}
                      onChange={(e) => setState(prev => ({
                        ...prev,
                        newCustomStat: { ...prev.newCustomStat, formula: e.target.value }
                      }))}
                      placeholder="Ex: [Quantité] + [Rebuts] ou [Total] - [Défauts] * 2"
                      className="w-full px-5 py-4 rounded-2xl border-2 border-purple-200 focus:border-purple-500 focus:outline-none font-medium"
                    />
                    <p className="text-xs text-gray-500 mt-2">Utilisez [NomDuChamp] pour référencer les champs. Opérateurs: +, -, *, /</p>
                  </div>
                  <div className="bg-purple-50 border border-purple-200 rounded-xl p-3">
                    <div className="text-xs font-semibold text-purple-900 mb-2">Champs disponibles:</div>
                    <div className="flex flex-wrap gap-1">
                      {state.settings.incidentCustomFields?.filter(f => f.type === 'number').map((field, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            const currentFormula = state.newCustomStat.formula;
                            setState(prev => ({
                              ...prev,
                              newCustomStat: { ...prev.newCustomStat, formula: currentFormula + `[${field.label}]` }
                            }));
                          }}
                          className="px-2 py-1 bg-purple-100 text-purple-700 rounded-lg text-xs hover:bg-purple-200 active:scale-95 transition-all"
                        >
                          {field.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <div className="text-xs font-semibold text-blue-900 mb-2">💡 Exemple d'utilisation</div>
                <div className="text-xs text-blue-800 space-y-1">
                  {state.newCustomStat.calculation === 'count' && (
                    <p>Compte combien d'incidents ont ce champ renseigné</p>
                  )}
                  {state.newCustomStat.calculation === 'sum' && (
                    <p>Additionne toutes les valeurs (ex: 5 + 10 + 3 = 18)</p>
                  )}
                  {state.newCustomStat.calculation === 'totalTime' && (
                    <p>Durée totale de tous les incidents ayant ce champ</p>
                  )}
                  {state.newCustomStat.calculation === 'formula' && (
                    <div>
                      <p className="mb-1">Exemples de formules:</p>
                      <p className="font-mono text-[10px]">[Quantité] + [Rebuts]</p>
                      <p className="font-mono text-[10px]">[Total] - [Défauts] * 2</p>
                      <p className="font-mono text-[10px]">([Prix] * [Quantité]) / 100</p>
                    </div>
                  )}
                  {state.settings.customCalculations?.find(c => c.name === state.newCustomStat.calculation) && (
                    <p>Type: {state.settings.customCalculations.find(c => c.name === state.newCustomStat.calculation).type}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setState(prev => ({
                  ...prev,
                  showCustomStatModal: false,
                  newCustomStat: { label: '', field: '', calculation: 'count', formula: '', formulaFields: [] }
                }))}
                className="flex-1 py-4 rounded-2xl font-bold bg-gray-200 text-gray-700 hover:bg-gray-300 hover:shadow-xl active:scale-95 transition-all"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  if (!state.newCustomStat.label.trim()) {
                    alert('Le nom est requis');
                    return;
                  }
                  if (!state.newCustomStat.field) {
                    alert('Sélectionnez un champ à analyser');
                    return;
                  }
                  setState(prev => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      customStats: [...(prev.settings.customStats || []), { ...prev.newCustomStat }]
                    },
                    showCustomStatModal: false,
                    newCustomStat: { label: '', field: '', calculation: 'count', formula: '', formulaFields: [] }
                  }));
                }}
                className="flex-1 py-4 rounded-2xl font-bold bg-gradient-to-r from-purple-400 to-purple-600 text-white shadow-lg hover:shadow-xl active:scale-95 transition-all"
              >
                Ajouter
              </button>
            </div>
          </div>
        </div>
      )}

      {state.showCustomCalculationModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-8 max-w-sm w-full shadow-[0_30px_90px_rgba(0,0,0,0.3)] border border-white/40">
            <h3 className="text-2xl font-bold text-blue-700 mb-4">Nouveau type de calcul</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2">Nom du calcul</label>
                <input
                  type="text"
                  value={state.newCustomCalculation.name}
                  onChange={(e) => setState(prev => ({
                    ...prev,
                    newCustomCalculation: { ...prev.newCustomCalculation, name: e.target.value }
                  }))}
                  placeholder="Ex: Moyenne, Total défauts..."
                  className="w-full px-5 py-4 rounded-2xl border-2 border-blue-200 focus:border-blue-500 focus:outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Type de calcul</label>
                <select
                  value={state.newCustomCalculation.type}
                  onChange={(e) => setState(prev => ({
                    ...prev,
                    newCustomCalculation: { ...prev.newCustomCalculation, type: e.target.value }
                  }))}
                  className="w-full px-5 py-4 rounded-2xl border-2 border-blue-200 focus:border-blue-500 focus:outline-none font-medium"
                >
                  <option value="count">Compte - Nombre d'occurrences</option>
                  <option value="sum">Somme - Addition des valeurs</option>
                  <option value="average">Moyenne - Moyenne des valeurs</option>
                  <option value="min">Minimum - Plus petite valeur</option>
                  <option value="max">Maximum - Plus grande valeur</option>
                  <option value="totalTime">Temps total - Durée cumulée</option>
                </select>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <div className="text-xs font-semibold text-blue-900 mb-2">ℹ️ Description</div>
                <div className="text-xs text-blue-800">
                  {state.newCustomCalculation.type === 'count' && 'Compte le nombre d\'incidents ayant ce champ renseigné'}
                  {state.newCustomCalculation.type === 'sum' && 'Additionne toutes les valeurs numériques du champ'}
                  {state.newCustomCalculation.type === 'average' && 'Calcule la moyenne des valeurs numériques'}
                  {state.newCustomCalculation.type === 'min' && 'Trouve la plus petite valeur numérique'}
                  {state.newCustomCalculation.type === 'max' && 'Trouve la plus grande valeur numérique'}
                  {state.newCustomCalculation.type === 'totalTime' && 'Additionne la durée de tous les incidents concernés'}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setState(prev => ({
                  ...prev,
                  showCustomCalculationModal: false,
                  newCustomCalculation: { name: '', type: 'count' }
                }))}
                className="flex-1 py-4 rounded-2xl font-bold bg-gray-200 text-gray-700 hover:bg-gray-300 hover:shadow-xl active:scale-95 transition-all"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  if (!state.newCustomCalculation.name.trim()) {
                    alert('Le nom est requis');
                    return;
                  }
                  setState(prev => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      customCalculations: [...(prev.settings.customCalculations || []), { ...prev.newCustomCalculation }]
                    },
                    newCustomStat: { ...prev.newCustomStat, calculation: prev.newCustomCalculation.name },
                    showCustomCalculationModal: false,
                    newCustomCalculation: { name: '', type: 'count' }
                  }));
                }}
                className="flex-1 py-4 rounded-2xl font-bold bg-gradient-to-r from-blue-400 to-blue-600 text-white shadow-lg hover:shadow-xl active:scale-95 transition-all"
              >
                Créer
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-2xl border-t border-white/40 p-3 shadow-[0_-20px_60px_rgba(0,0,0,0.08)] z-30">
        <div className="max-w-md mx-auto grid grid-cols-5 gap-2">
          {[
            { id: 'chronos', icon: Clock, label: 'Chronos' },
            { id: 'history', icon: History, label: 'Historique' },
            { id: 'stats', icon: BarChart3, label: 'Stats' },
            { id: 'templates', icon: FileText, label: 'Templates' },
            { id: 'settings', icon: Settings, label: 'Réglages' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setState(prev => ({ ...prev, currentTab: tab.id }))}
              className={`py-3 rounded-2xl transition-all flex flex-col items-center justify-center gap-1.5 active:scale-95 ${
                state.currentTab === tab.id
                  ? 'bg-gradient-to-br from-purple-500 to-purple-600 text-white shadow-[0_10px_30px_rgba(168,85,247,0.4)]'
                  : 'bg-purple-50/60 text-purple-600 hover:bg-purple-100/60'
              }`}
            >
              <tab.icon size={22} />
              <span className="text-[10px] font-semibold">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default App;
