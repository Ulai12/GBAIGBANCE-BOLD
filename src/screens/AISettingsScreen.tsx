import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  Sparkles,
  ShieldCheck,
  MapPin,
  CheckCircle2,
  RotateCcw,
  Zap,
  Server,
  HelpCircle,
  Loader2,
  Cpu,
  SlidersHorizontal,
  RefreshCw,
  Mic,
  Eye,
  EyeOff,
  KeyRound,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import {
  getUserGeminiApiKey,
  removeUserGeminiApiKey,
  setUserGeminiApiKey,
  testGeminiApiKey,
} from '@/services/gemini';
import { useApp } from '@/hooks/useApp';

/* =====================================================================
   GBAIGBANCE — ÉCRAN RÉGLAGES IA (SERVEUR NATIF GEMINI & CONFIDENTIALITÉ)
   ===================================================================== */

interface AISettings {
  model: string;
  temperature: number;
  maxOutputTokens: number;
  thinking: 'auto' | 'low' | 'high';
  answerStyle: 'concise' | 'balanced' | 'detailed';
  shareLocation: boolean;
}

const SETTINGS_KEY = 'gbaigbance_ai_settings_v1';

const DEFAULT_SETTINGS: AISettings = {
  model: 'gemini-2.5-flash',
  temperature: 0.7,
  maxOutputTokens: 2048,
  thinking: 'auto',
  answerStyle: 'balanced',
  shareLocation: true,
};

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function loadSettings(): AISettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const merged = { ...DEFAULT_SETTINGS, ...(raw ? (JSON.parse(raw) as Partial<AISettings>) : {}) };
    merged.temperature = clamp(Number(merged.temperature) || 0, 0, 2);
    merged.maxOutputTokens = clamp(Number(merged.maxOutputTokens) || 2048, 256, 8192);
    return merged;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings(patch: Partial<AISettings>): AISettings {
  const next = { ...loadSettings(), ...patch };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // Session fallback
  }
  return next;
}

function resetSettings(): AISettings {
  try {
    localStorage.removeItem(SETTINGS_KEY);
  } catch {
    // Ignoré
  }
  return { ...DEFAULT_SETTINGS };
}

const AI_SETTINGS_FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6600FF] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#111116]';

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex p-1 rounded-xl bg-gray-100 dark:bg-white/5 gap-1" role="radiogroup">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`flex-1 min-h-[44px] px-2 py-1.5 rounded-lg text-xs font-bold transition-colors ${AI_SETTINGS_FOCUS_RING} ${
            value === o.value
              ? 'bg-white dark:bg-[#2A2A3A] text-[#6600FF] dark:text-[#A855F7] shadow-xs'
              : 'text-gray-500 dark:text-zinc-400'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative min-h-[44px] min-w-[44px] w-11 h-6 rounded-full transition-colors shrink-0 ${AI_SETTINGS_FOCUS_RING} ${checked ? 'bg-[#6600FF]' : 'bg-gray-300 dark:bg-zinc-600'}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${checked ? 'translate-x-5' : ''}`} />
    </button>
  );
}

interface AISettingsScreenProps {
  onBack: () => void;
  onToast?: (toast: { message: string; type?: 'success' | 'error' | 'info' }) => void;
}

export const AISettingsScreen: React.FC<AISettingsScreenProps> = ({ onBack, onToast }) => {
  const { userLocation } = useApp();

  const [settings, setSettings] = useState<AISettings>(loadSettings);
  const [apiKey, setApiKey] = useState(getUserGeminiApiKey);
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKeySaved, setApiKeySaved] = useState(Boolean(getUserGeminiApiKey()));
  const [storedApiKey, setStoredApiKey] = useState(Boolean(getUserGeminiApiKey()));
  const [serverStatus, setServerStatus] = useState<{
    loading: boolean;
    online: boolean;
    model: string;
    message: string;
  }>({
    loading: true,
    online: false,
    model: 'gemini-2.5-flash',
    message: 'Vérification du service serveur...',
  });

  const [showFaq, setShowFaq] = useState(false);

  const checkStatus = async () => {
    setServerStatus((prev) => ({ ...prev, loading: true }));
    const res = await testGeminiApiKey();
    setServerStatus({
      loading: false,
      online: res.success,
      model: res.model || 'gemini-2.5-flash',
      message: res.message,
    });
  };

  useEffect(() => {
    checkStatus();
  }, []);

  const update = <K extends keyof AISettings>(key: K, value: AISettings[K]) =>
    setSettings(saveSettings({ [key]: value } as Partial<AISettings>));

  const handleReset = () => {
    setSettings(resetSettings());
    onToast?.({ message: 'Préférences IA réinitialisées aux valeurs par défaut.', type: 'success' });
  };

  const handleSaveApiKey = async () => {
    try {
      if (apiKey.trim()) {
        setUserGeminiApiKey(apiKey);
        setApiKey(apiKey.trim());
        setApiKeySaved(true);
        setStoredApiKey(true);
        onToast?.({ message: 'Clé Gemini enregistrée sur cet appareil.', type: 'success' });
      } else {
        removeUserGeminiApiKey();
        setApiKeySaved(false);
        setStoredApiKey(false);
        onToast?.({ message: 'La clé personnelle a été supprimée.', type: 'success' });
      }
      await checkStatus();
    } catch {
      onToast?.({ message: 'Impossible d’enregistrer la clé dans le stockage local.', type: 'error' });
    }
  };

  const handleRemoveApiKey = () => {
    try {
      removeUserGeminiApiKey();
      setApiKey('');
      setApiKeySaved(false);
      setStoredApiKey(false);
      setServerStatus({
        loading: false,
        online: false,
        model: 'gemini-2.5-flash',
        message: 'La clé personnelle a été supprimée. Le serveur utilisera sa clé par défaut si elle est configurée.',
      });
      onToast?.({ message: 'La clé personnelle a été supprimée de cet appareil.', type: 'success' });
    } catch {
      onToast?.({ message: 'Impossible de supprimer la clé du stockage local.', type: 'error' });
    }
  };

  const cardClass = 'p-5 rounded-3xl bg-white dark:bg-[#181822] border border-black/[0.06] dark:border-white/5 space-y-4 shadow-xs';
  const smallCard = 'p-4 rounded-2xl bg-white dark:bg-[#181822] border border-black/[0.06] dark:border-white/5 shadow-2xs';

  return (
    <div className="min-h-screen bg-[#F5F3FB] dark:bg-[#111116] text-[#17131D] dark:text-white flex flex-col antialiased transition-colors duration-200">
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 pt-safe-header pb-4 bg-white/85 dark:bg-[#111116]/90 backdrop-blur-md border-b border-black/[0.06] dark:border-white/5">
        <button
          id="ai-settings-back-button"
          type="button"
          onClick={onBack}
          aria-label="Retour aux paramètres"
          className={`flex items-center gap-1 min-h-[44px] px-2 text-sm font-semibold text-gray-700 dark:text-zinc-300 hover:text-black dark:hover:text-white transition-colors ${AI_SETTINGS_FOCUS_RING}`}
        >
          <ChevronLeft className="w-5 h-5" />
          <span>Retour</span>
        </button>
        <h1 className="text-base font-bold flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[#6600FF]" />
          <span>Assistant IA & Performances</span>
        </h1>
        <div className="w-16" />
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-6 space-y-6">
        {/* Statut Serveur Actif */}
        <div className="p-5 rounded-3xl bg-gradient-to-br from-[#6600FF]/10 via-[#9333EA]/5 to-transparent border border-[#6600FF]/25 shadow-xs flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#6600FF] text-white flex items-center justify-center shrink-0 shadow-md shadow-[#6600FF]/30">
            <Server className="w-6 h-6" />
          </div>
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-base font-extrabold">Concierge Gbaigbance IA</h2>
              <button
                type="button"
                onClick={checkStatus}
                disabled={serverStatus.loading}
                aria-label="Vérifier le statut du service IA"
                className={`inline-flex items-center gap-1 min-h-[44px] px-2.5 py-0.5 rounded-full border text-xs font-bold transition-colors cursor-pointer ${AI_SETTINGS_FOCUS_RING} ${
                  serverStatus.online
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25'
                    : 'bg-gray-100 border-gray-200 text-gray-600 dark:bg-white/5 dark:border-white/10 dark:text-zinc-300'
                }`}
              >
                {serverStatus.loading ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  serverStatus.online
                    ? <CheckCircle2 className="w-3 h-3" />
                    : <AlertCircle className="w-3 h-3" />
                )}
                <span>{serverStatus.loading ? 'Vérification' : serverStatus.online ? 'Disponible' : 'À vérifier'}</span>
                <RefreshCw className="w-3 h-3 ml-0.5 opacity-60" />
              </button>
            </div>
            <p className="text-xs text-gray-600 dark:text-zinc-400 leading-relaxed">
              {serverStatus.message} {serverStatus.online && <>Modèle disponible : <strong>{serverStatus.model}</strong>.</>}
            </p>
          </div>
        </div>

        <div className={cardClass}>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#6600FF]/10 text-[#6600FF] flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">Votre clé Google Gemini</h3>
              <p className="text-xs text-gray-500 dark:text-zinc-400">Facultative — elle remplace la clé serveur pour vos requêtes. Sans clé personnelle, le serveur utilise sa clé par défaut si elle est configurée.</p>
            </div>
          </div>
          <label htmlFor="gemini-api-key" className="block text-xs font-bold text-gray-700 dark:text-zinc-300">
            Clé API Gemini {storedApiKey && apiKeySaved && <span className="font-medium text-emerald-600 dark:text-emerald-400">· enregistrée sur cet appareil</span>}
          </label>
          <div className="flex gap-2">
            <input
              id="gemini-api-key"
              type={showApiKey ? 'text' : 'password'}
              autoComplete="off"
              spellCheck={false}
              value={apiKey}
              onChange={(event) => {
                setApiKey(event.target.value);
                setApiKeySaved(false);
              }}
              placeholder="Collez votre clé Google AI Studio"
              className={`min-w-0 flex-1 min-h-[44px] px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-black/20 border border-black/10 dark:border-white/10 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#6600FF]/40 ${AI_SETTINGS_FOCUS_RING}`}
            />
            <button
              type="button"
              onClick={() => setShowApiKey((visible) => !visible)}
              className={`min-h-[44px] min-w-[44px] px-3 rounded-xl bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-zinc-300 ${AI_SETTINGS_FOCUS_RING}`}
              aria-label={showApiKey ? 'Masquer la clé API' : 'Afficher la clé API'}
            >
              {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11px] text-gray-500 dark:text-zinc-400 leading-relaxed">
            La clé est conservée uniquement dans le stockage local de ce navigateur, jamais dans votre profil. Lors d’une requête, elle est transmise au service IA Gbaigbance puis à Google. Une clé Google AI Studio peut être soumise aux quotas et conditions de Google.
          </p>
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center min-h-[44px] px-1 text-xs font-semibold text-[#6600FF] dark:text-[#C084FC] underline underline-offset-2 ${AI_SETTINGS_FOCUS_RING}`}
          >
            Créer ou gérer une clé Google AI Studio
          </a>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSaveApiKey}
              disabled={!apiKey.trim() && !apiKeySaved}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl bg-[#6600FF] text-white text-xs font-bold disabled:opacity-40 ${AI_SETTINGS_FOCUS_RING}`}
            >
              Enregistrer et vérifier
            </button>
            {storedApiKey && (
              <button
                type="button"
                onClick={handleRemoveApiKey}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-300 text-xs font-bold inline-flex items-center gap-1.5 ${AI_SETTINGS_FOCUS_RING}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Supprimer
              </button>
            )}
          </div>
        </div>

        {/* Capacités IA disponibles */}
        <div className={cardClass}>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#6600FF]/10 text-[#6600FF] flex items-center justify-center shrink-0">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">Capacités Multimodales</h3>
              <p className="text-xs text-gray-500 dark:text-zinc-400">Services propulsés par les modèles Gemini de dernière génération</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-white/5 border border-black/[0.06] dark:border-white/5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-gray-900 dark:text-white">
                <Sparkles className="w-4 h-4 text-[#6600FF]" />
                <span>Streaming & Recherche</span>
              </div>
              <p className="text-[11px] text-gray-500 dark:text-zinc-400 leading-relaxed">
                Réponses instantanées caractère par caractère avec cartes d'événements interactives et coordonnées géolocalisées.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-white/5 border border-black/[0.06] dark:border-white/5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-gray-900 dark:text-white">
                <Mic className="w-4 h-4 text-emerald-500" />
                <span>Conversation Vocale Directe</span>
              </div>
              <p className="text-[11px] text-gray-500 dark:text-zinc-400 leading-relaxed">
                Échangez en direct à la voix avec l'assistant via l'API Live bidirectionnelle sur WebSocket.
              </p>
            </div>
          </div>
        </div>

        {/* Réglages de l’assistant */}
        <div className={cardClass}>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#6600FF]/10 text-[#6600FF] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">Préférences de réponse</h3>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-bold text-gray-700 dark:text-zinc-300">Style des réponses</p>
            <Segmented<AISettings['answerStyle']>
              value={settings.answerStyle}
              onChange={(v) => update('answerStyle', v)}
              options={[
                { value: 'concise', label: 'Concis' },
                { value: 'balanced', label: 'Équilibré' },
                { value: 'detailed', label: 'Détaillé' },
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-gray-700 dark:text-zinc-300">Créativité (température)</p>
              <span className="text-xs font-mono text-[#6600FF] dark:text-[#A855F7]">{settings.temperature.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.1}
              value={settings.temperature}
              onChange={(e) => update('temperature', Number(e.target.value))}
              aria-label="Créativité de l'assistant (température)"
              className={`w-full min-h-[44px] accent-[#6600FF] ${AI_SETTINGS_FOCUS_RING}`}
            />
            <p className="text-[11px] text-gray-400 dark:text-zinc-500">
              Bas = rigoureux et factuel. Haut = suggestions plus imagées et expressives.
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-bold text-gray-700 dark:text-zinc-300">Longueur maximale de réponse</p>
            <Segmented<string>
              value={String(settings.maxOutputTokens)}
              onChange={(v) => update('maxOutputTokens', Number(v))}
              options={[
                { value: '512', label: 'Courte' },
                { value: '1024', label: 'Standard' },
                { value: '2048', label: 'Longue' },
                { value: '4096', label: 'Complète' },
              ]}
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="flex items-start gap-2.5 min-w-0">
              <MapPin className="w-4 h-4 text-[#6600FF] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-bold text-gray-700 dark:text-zinc-300">Partager ma position avec l’assistant</p>
                <p className="text-[11px] text-gray-400 dark:text-zinc-500">
                  {userLocation ? 'Permet de recommander automatiquement les événements les plus proches de vous.' : 'Position GPS inactive.'}
                </p>
              </div>
            </div>
            <Toggle checked={settings.shareLocation} onChange={(v) => update('shareLocation', v)} />
          </div>
        </div>

        {/* Sécurité et gouvernance des données */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-zinc-500 px-1">
            Garanties et sécurité des données
          </h3>

          <div className={`${smallCard} flex items-start gap-3`}>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900 dark:text-white">Données locales uniquement</p>
              <p className="text-[11px] text-gray-500 dark:text-zinc-400 leading-relaxed mt-0.5">
                Tes préférences et ta clé API personnelle restent dans ce navigateur. Aucune information sensible n’est stockée côté serveur Gbaigbance.
              </p>
            </div>
          </div>

          <div className={`${smallCard} flex items-start gap-3`}>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900 dark:text-white">Traitement via Google Gemini</p>
              <p className="text-[11px] text-gray-500 dark:text-zinc-400 leading-relaxed mt-0.5">
                Les requêtes sont envoyées à l’API Gemini. Consulte les conditions Google AI pour les détails de traitement et de rétention.
              </p>
            </div>
          </div>
        </div>

        {/* FAQ rapide */}
        <div className={cardClass}>
          <button
            type="button"
            onClick={() => setShowFaq((v) => !v)}
            className={`w-full flex items-center justify-between min-h-[44px] text-left ${AI_SETTINGS_FOCUS_RING}`}
            aria-expanded={showFaq}
          >
            <div className="flex items-center gap-2.5">
              <HelpCircle className="w-4 h-4 text-[#6600FF]" />
              <h3 className="text-sm font-bold">Questions fréquentes</h3>
            </div>
            <span className="text-xs text-gray-500">{showFaq ? 'Masquer' : 'Afficher'}</span>
          </button>
          {showFaq && (
            <div className="space-y-3 pt-2 text-xs text-gray-600 dark:text-zinc-400 leading-relaxed">
              <p><strong>La clé est-elle obligatoire ?</strong><br />Non. Sans clé personnelle, le serveur utilise sa configuration par défaut si elle est active.</p>
              <p><strong>Mes conversations sont-elles stockées ?</strong><br />Les messages passent par le proxy Gbaigbance puis Google. Aucun historique complet n’est conservé côté Gbaigbance au-delà du traitement de la requête.</p>
              <p><strong>Puis-je réinitialiser ?</strong><br />Oui, le bouton ci-dessous remet les préférences aux valeurs d’usine (la clé API n’est pas touchée).</p>
            </div>
          )}
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleReset}
            className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 dark:text-zinc-300 bg-gray-100 dark:bg-white/5 ${AI_SETTINGS_FOCUS_RING}`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Réinitialiser les préférences
          </button>
        </div>
      </main>
    </div>
  );
}
