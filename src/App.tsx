/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useAnimation } from 'motion/react';
import { 
  Eye, 
  EyeOff, 
  History, 
  AlertTriangle, 
  MessageSquareWarning,
  RefreshCcw, 
  Copy, 
  Trash2,
  Send,
  Skull,
  Coins,
  Zap,
  Share2,
  Ghost,
  Info
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

// Initialize Gemini
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const RUDE_ANSWERS = [
  "Nem a pau. Nem se o universo conspirasse a seu favor.",
  "Pergunta lá no posto Ipiranga. Ou melhor, não pergunte nada.",
  "Acha que eu sou a Mãe Dináh? Eu sou um oráculo, não um milagreiro.",
  "Faz o que você quiser, você não me escuta mesmo. É perda de tempo.",
  "Sério que você gastou um neurônio pra pensar nisso? Que desperdício.",
  "O universo disse 'não', e eu também. Estamos em sintonia no seu fracasso.",
  "Tanto faz, você vai dar errado de qualquer jeito. É estatístico.",
  "Minhas fontes dizem que você é preguiçoso. E as fontes nunca erram.",
  "Tente novamente quando tiver uma pergunta inteligente. Ou seja, nunca.",
  "Não conte com isso. Nem com nada na sua vida medíocre.",
  "A resposta está no seu coração, mas seu coração é tão burro quanto você.",
  "Vá ler um livro em vez de me encher o saco com futilidades.",
  "Claramente não. Até um cego veria que isso é uma má ideia.",
  "Minha paciência acabou antes da sua pergunta. Parabéns pelo recorde.",
  "Se eu te contar, você vai chorar. E eu não tenho lenços pra você.",
  "O 'não' você já tem, agora corre atrás da humilhação pública.",
  "Você de novo? Pelo amor de Deus, arrume um hobby ou um emprego.",
  "A resposta é óbvia, mas sua lentidão mental é fascinante.",
  "Não me pergunte nada antes do meu café. E depois também não.",
  "Estou ocupado ignorando outras pessoas mais importantes que você.",
  "A probabilidade de sucesso é a mesma de você ganhar na loteria sem jogar.",
  "Seu futuro é tão brilhante quanto um buraco negro.",
  "Eu vi o seu futuro. Recomendo que você comece a gostar de miojo.",
  "A resposta é sim, mas só no mundo da sua imaginação fértil.",
  "Você realmente acha que merece uma resposta séria pra isso?"
];

const AURAS = [
  { name: "Aura de Fracasso", color: "text-red-400", bg: "bg-red-400/20" },
  { name: "Energia de Segunda-feira", color: "text-gray-400", bg: "bg-gray-400/20" },
  { name: "Vibe de Desempregado", color: "text-yellow-400", bg: "bg-yellow-400/20" },
  { name: "Karma Negativo", color: "text-purple-400", bg: "bg-purple-400/20" },
  { name: "Pura Perda de Tempo", color: "text-orange-400", bg: "bg-orange-400/20" },
  { name: "Entusiasmo de Porta", color: "text-blue-400", bg: "bg-blue-400/20" }
];

// Moving Eyes Component
const MovingEyes = ({ isThinking, isAnnoyed, mood }: { isThinking: boolean, isAnnoyed: boolean, mood: number }) => {
  const pupilControls = useAnimation();

  useEffect(() => {
    const animatePupils = async () => {
      if (isThinking) {
        await pupilControls.start({
          x: [0, 10, -10, 10, -10, 0],
          y: [0, -5, 5, -5, 5, 0],
          transition: { repeat: Infinity, duration: 1.5 }
        });
      } else if (isAnnoyed) {
        await pupilControls.start({
          y: -15,
          scaleY: 0.2,
          transition: { duration: 0.5 }
        });
      } else {
        await pupilControls.start({
          x: 0,
          y: 0,
          scaleY: 1,
          transition: { type: 'spring', stiffness: 100 }
        });
      }
    };
    animatePupils();
  }, [isThinking, isAnnoyed, pupilControls]);

  return (
    <div className="flex gap-8">
      {[1, 2].map((i) => (
        <div key={i} className="w-12 h-12 md:w-16 md:h-16 rounded-full eye-socket relative overflow-hidden flex items-center justify-center">
          <motion.div 
            animate={pupilControls}
            className="w-6 h-6 md:w-8 md:h-8 rounded-full pupil absolute"
          />
          {/* Eyelid for annoyed state */}
          <motion.div 
            animate={isAnnoyed ? { height: '80%' } : { height: '0%' }}
            className="absolute top-0 left-0 w-full bg-black/80 z-10"
          />
        </div>
      ))}
    </div>
  );
};

// Mouth Component
const Mouth = ({ isThinking, isAnnoyed, hasResponse }: { isThinking: boolean, isAnnoyed: boolean, hasResponse: boolean }) => {
  return (
    <div className={`mouth-container mt-6 ${hasResponse ? 'sarcastic-smile' : ''} ${isThinking ? 'muttering' : ''}`}>
      <div className="lip-upper" />
      <div className="lip-lower" />
      {isThinking && (
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 0.5 }}
          className="absolute w-2 h-2 bg-white/20 rounded-full blur-sm"
        />
      )}
    </div>
  );
};

export default function App() {
  const [response, setResponse] = useState<string>("");
  const [isThinking, setIsThinking] = useState(false);
  const [mood, setMood] = useState(0); 
  const [history, setHistory] = useState<{ q: string, a: string, aura: string }[]>([]);
  const [question, setQuestion] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [isAnnoyed, setIsAnnoyed] = useState(false);
  const [currentAura, setCurrentAura] = useState<typeof AURAS[0] | null>(null);
  const [isGhosting, setIsGhosting] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  useEffect(() => {
    if (mood >= 100 && !isGhosting) {
      setIsGhosting(true);
      setTimeout(() => {
        setIsGhosting(false);
        setMood(50);
      }, 5000);
    }
    setIsAnnoyed(mood > 70);
  }, [mood, isGhosting]);

  const getGeminiInsult = async (userQuestion: string) => {
    try {
      const model = "gemini-3-flash-preview";
      const result = await genAI.models.generateContent({
        model,
        contents: `Você é uma bola de cristal extremamente passivo-agressiva, mal-humorada e sarcástica. 
        O usuário fez a seguinte pergunta: "${userQuestion}". 
        Responda com uma frase curta, grossa e desmotivadora. Não seja amigável. 
        Use gírias brasileiras se necessário. Máximo 15 palavras.`,
      });
      return result.text || RUDE_ANSWERS[Math.floor(Math.random() * RUDE_ANSWERS.length)];
    } catch (e) {
      return RUDE_ANSWERS[Math.floor(Math.random() * RUDE_ANSWERS.length)];
    }
  };

  const askOracle = async () => {
    if (isThinking || isGhosting || !question.trim()) return;
    
    setIsThinking(true);
    setResponse("");
    setCurrentAura(null);
    setMood(prev => Math.min(prev + 12, 100));

    // Ritual delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    const finalAnswer = await getGeminiInsult(question);
    const aura = AURAS[Math.floor(Math.random() * AURAS.length)];

    setResponse(finalAnswer);
    setCurrentAura(aura);
    setHistory(prev => [{ q: question, a: finalAnswer, aura: aura.name }, ...prev].slice(0, 10));
    
    setIsThinking(false);
    setQuestion("");
  };

  const copyToClipboard = () => {
    if (!response) return;
    navigator.clipboard.writeText(`O Oráculo disse: "${response}" - Pare de me encher.`);
    alert("Copiado. Agora suma daqui.");
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-8 relative">
      {/* Esoteric Background Elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full esoteric-aura" />
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ 
              opacity: [0, 0.15, 0], 
              scale: [0.5, 1.2, 0.5],
              x: Math.random() * window.innerWidth,
              y: Math.random() * window.innerHeight,
              rotate: 360
            }}
            transition={{ duration: Math.random() * 15 + 15, repeat: Infinity }}
            className="absolute text-white/10 font-serif text-5xl"
          >
            {['☾', '★', '👁', '⚕', '☿', '♄', '♃', '♂', '♀', '☉', '☽', '✧', '✦'][i % 13]}
          </motion.div>
        ))}
      </div>

      {/* Header */}
      <motion.header 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-10 relative z-10"
      >
        <div className="inline-block mb-2 px-4 py-1 border-x border-mystic/30 relative">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-px bg-mystic/50" />
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-px bg-mystic/50" />
          <span className="text-[10px] font-mono text-mystic uppercase tracking-[0.4em] font-bold">O Altar do Desprezo</span>
        </div>
        <h1 className="text-5xl md:text-7xl font-black tracking-tighter uppercase italic mb-3 text-transparent bg-clip-text bg-gradient-to-b from-white via-mystic to-annoyed drop-shadow-[0_0_15px_rgba(109,40,217,0.5)]">
          Bola de Cristal
        </h1>
        <div className="flex items-center justify-center gap-3 text-[11px] font-mono text-gray-400 uppercase tracking-[0.2em]">
          <Zap size={12} className="text-yellow-500 animate-pulse" />
          <span>Consultas de alto risco e baixo retorno</span>
        </div>
      </motion.header>

      {/* Main Shrine */}
      <main className="w-full max-w-4xl shrine-container rounded-[40px] p-8 md:p-12 flex flex-col items-center gap-12 relative z-10 border border-white/5">
        
        {/* Stats Row */}
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="stat-card rounded-2xl p-4 flex flex-col items-center justify-center relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-mystic/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <span className="text-[10px] uppercase font-black text-gray-500 mb-2 tracking-widest">Paciência do Oráculo</span>
            <div className="w-full max-w-[120px] bg-white/5 h-1.5 rounded-full overflow-hidden mt-1">
              <motion.div 
                className={`h-full ${isAnnoyed ? 'bg-annoyed' : 'bg-mystic'}`}
                animate={{ width: `${100 - mood}%` }}
              />
            </div>
            <span className={`text-[10px] mt-2 font-bold uppercase ${isAnnoyed ? 'text-annoyed' : 'text-mystic'}`}>
              {100 - mood}% Restante
            </span>
          </div>

          <div className="stat-card rounded-2xl p-4 flex flex-col items-center justify-center relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-red-500/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <span className="text-[10px] uppercase font-black text-gray-500 mb-2 tracking-widest">Estado Astral</span>
            <div className={`text-xs font-bold uppercase tracking-widest ${isGhosting ? 'text-gray-600' : isAnnoyed ? 'text-annoyed' : 'text-mystic'}`}>
              {isGhosting ? 'Ausente' : isAnnoyed ? 'Irritado' : 'Sarcástico'}
            </div>
          </div>
        </div>

        {/* The Ball Section */}
        <div className="relative flex flex-col items-center">
          <AnimatePresence mode="wait">
            {!isGhosting ? (
              <motion.div
                key="ball"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.2, filter: 'blur(30px)' }}
                className={`w-80 h-80 md:w-[450px] md:h-[450px] rounded-full flex items-center justify-center relative cursor-pointer glass-ball animate-float
                  ${isAnnoyed ? 'annoyed-glow' : 'crystal-ball-glow'}`}
                onClick={askOracle}
              >
                <div className="flex flex-col items-center gap-6">
                  <MovingEyes isThinking={isThinking} isAnnoyed={isAnnoyed} mood={mood} />
                  
                  <div className="relative">
                    {isThinking && (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="absolute inset-0 flex items-center justify-center pointer-events-none"
                      >
                        <div className="relative w-full h-full">
                          {[...Array(8)].map((_, i) => (
                            <motion.div
                              key={i}
                              initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                              animate={{ 
                                opacity: [0, 0.6, 0], 
                                scale: [0.5, 1.5, 0.5],
                                x: (Math.random() - 0.5) * 180,
                                y: (Math.random() - 0.5) * 180
                              }}
                              transition={{ duration: 2, repeat: Infinity, delay: i * 0.2 }}
                              className="absolute left-1/2 top-1/2 text-white/30 font-serif italic text-xl"
                            >
                              {['?', '!', '∞', '†', '∅', '✧', '🧿', '🪬'][i % 8]}
                            </motion.div>
                          ))}
                        </div>
                      </motion.div>
                    )}

                    <Mouth isThinking={isThinking} isAnnoyed={isAnnoyed} hasResponse={!!response} />
                  </div>
                  
                  {isThinking && (
                    <motion.div 
                      animate={{ opacity: [0.4, 1, 0.4] }}
                      transition={{ repeat: Infinity, duration: 1.2 }}
                      className="text-xs font-mono uppercase tracking-[0.6em] text-white/50 mt-4"
                    >
                      Consultando o Vazio...
                    </motion.div>
                  )}
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="ghost"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-80 h-80 md:w-[450px] md:h-[450px] flex flex-col items-center justify-center text-center gap-6"
              >
                <Ghost size={80} className="text-gray-700 animate-pulse" />
                <div className="space-y-2">
                  <p className="text-gray-400 font-black uppercase text-xl italic tracking-tighter">
                    O Oráculo te deu ghosting
                  </p>
                  <p className="text-gray-600 font-mono uppercase text-[10px] tracking-widest">
                    Volte quando sua energia for menos deplorável
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Response & Aura Area */}
        <div className="w-full min-h-[180px] flex flex-col items-center justify-center text-center px-6 relative">
          <AnimatePresence mode="wait">
            {currentAura && !isThinking && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`px-4 py-1.5 rounded-full text-[11px] uppercase font-black mb-6 ${currentAura.bg} ${currentAura.color} border border-current/30 shadow-[0_0_20px_rgba(0,0,0,0.5)]`}
              >
                <span className="mr-2">✧</span>
                {currentAura.name} Detectada
                <span className="ml-2">✧</span>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {response && !isThinking && (
              <motion.div
                key={response}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-8 max-w-2xl"
              >
                <h2 className={`text-3xl md:text-5xl font-serif italic font-bold leading-[1.1] tracking-tight ${isAnnoyed ? 'text-annoyed' : 'text-white'} drop-shadow-lg`}>
                  "{response}"
                </h2>
                <div className="flex gap-4 justify-center">
                  <button 
                    onClick={copyToClipboard}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 transition-all text-[11px] font-black uppercase tracking-widest text-gray-400 hover:text-white border border-white/10 hover:border-white/20"
                  >
                    <Copy size={14} /> Copiar Decepção
                  </button>
                  <button 
                    onClick={() => setShowShareModal(true)}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-mystic/20 hover:bg-mystic/30 transition-all text-[11px] font-black uppercase tracking-widest text-mystic hover:text-white border border-mystic/30"
                  >
                    <Share2 size={14} /> Espalhar o Mal
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Ritual Input Area */}
        <div className="w-full max-w-2xl relative">
          <div className="absolute -top-3 left-6 px-3 bg-black text-[10px] font-black uppercase tracking-[0.3em] text-gray-500 z-10">
            Sua Oferta Mental
          </div>
          <div className="ritual-input rounded-3xl p-6 relative group overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-mystic/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
            <div className="flex flex-col gap-4 relative z-10">
              <textarea 
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Qual dúvida inútil você tem hoje?"
                rows={2}
                className="w-full bg-transparent border-none focus:ring-0 p-0 font-serif italic text-xl md:text-2xl text-white placeholder:text-gray-700 resize-none"
                disabled={isThinking || isGhosting}
              />
              <div className="flex justify-between items-center pt-2 border-t border-white/5">
                <div className="flex items-center gap-2 text-[10px] font-mono text-gray-600 uppercase">
                  <MessageSquareWarning size={12} />
                  <span>Cuidado com o que deseja</span>
                </div>
                <button 
                  onClick={askOracle}
                  disabled={isThinking || isGhosting || !question.trim()}
                  className={`flex items-center gap-2 px-6 py-2 rounded-xl transition-all font-black text-xs uppercase tracking-widest
                    ${isThinking || isGhosting || !question.trim() 
                      ? 'bg-white/5 text-gray-700' 
                      : 'bg-mystic text-white hover:bg-mystic-dark shadow-[0_0_20px_rgba(109,40,217,0.3)]'}`}
                >
                  Invocar <Send size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex gap-4 justify-center flex-wrap">
          <button 
            onClick={() => setShowHistory(!showHistory)}
            className="mystic-border px-6 py-3 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all hover:bg-white/5 text-gray-400 hover:text-white"
          >
            <History size={16} className="inline mr-2" /> Arquivo Morto
          </button>
          <button 
            onClick={() => { setMood(0); setResponse("Tanto faz. Recomece seu ciclo de erros."); }}
            className="mystic-border px-6 py-3 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all hover:bg-white/5 text-gray-400 hover:text-white"
          >
            <RefreshCcw size={16} className="inline mr-2" /> Purificar Altar
          </button>
        </div>
      </main>

      {/* Share Modal */}
      <AnimatePresence>
        {showShareModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/95 z-[100] flex items-center justify-center p-4 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-md bg-gradient-to-b from-gray-900 to-black border border-white/10 rounded-[40px] p-10 flex flex-col items-center text-center gap-8 shadow-2xl"
            >
              <div className="w-24 h-24 rounded-full glass-ball flex items-center justify-center border-2 border-mystic/30">
                <Skull size={40} className="text-mystic" />
              </div>
              <div className="space-y-4">
                <p className="text-[11px] uppercase font-black text-gray-500 tracking-[0.3em]">O Oráculo Proferiu:</p>
                <h3 className="text-2xl md:text-3xl font-serif italic font-bold leading-tight">"{response}"</h3>
                <div className="inline-block px-3 py-1 rounded bg-annoyed/10 text-annoyed text-[10px] font-bold uppercase tracking-widest">
                  {currentAura?.name}
                </div>
              </div>
              <div className="w-full h-px bg-white/10" />
              <div className="flex flex-col gap-3 w-full">
                <button className="w-full py-4 bg-mystic hover:bg-mystic-dark rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg">
                  Propagar no Instagram
                </button>
                <button 
                  onClick={() => setShowShareModal(false)}
                  className="w-full py-4 bg-white/5 hover:bg-white/10 rounded-2xl font-black text-xs uppercase tracking-widest text-gray-500 transition-all"
                >
                  Voltar ao Silêncio
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* History Sidebar */}
      <AnimatePresence>
        {showHistory && (
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="fixed top-0 right-0 h-full w-full md:w-80 bg-black/95 border-l border-white/10 z-50 p-6 flex flex-col"
          >
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-xl font-black uppercase italic text-mystic">Arquivo Morto</h3>
              <button onClick={() => setHistory([])} className="text-gray-500 hover:text-white">
                <Trash2 size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-6 pr-2 custom-scrollbar">
              {history.length === 0 ? (
                <p className="text-gray-600 text-sm font-mono">Vazio. Como sua vida.</p>
              ) : (
                history.map((item, i) => (
                  <div key={i} className="border-b border-white/5 pb-4 group">
                    <p className="text-[9px] text-gray-600 uppercase font-bold mb-1">Q: {item.q}</p>
                    <p className="text-sm italic mb-2 text-gray-300">"{item.a}"</p>
                    <span className="text-[8px] uppercase font-bold px-2 py-0.5 rounded bg-white/5 text-gray-500">{item.aura}</span>
                  </div>
                ))
              )}
            </div>

            <button 
              onClick={() => setShowHistory(false)}
              className="mt-6 w-full py-3 bg-white/5 hover:bg-white/10 rounded-lg text-xs font-bold uppercase"
            >
              Voltar ao sofrimento
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="mt-auto py-8 text-center opacity-20 hover:opacity-100 transition-opacity flex flex-col gap-2">
        <p className="text-[10px] font-mono uppercase tracking-[0.3em]">
          © 2026 Oráculo do Mal-Estar • Sem garantias de felicidade
        </p>
        <div className="flex justify-center gap-4 text-[8px] uppercase font-bold text-gray-600">
          <span className="flex items-center gap-1"><Info size={8} /> Versão 2.0.4-beta</span>
          <span className="flex items-center gap-1"><AlertTriangle size={8} /> Contém Sarcasmo</span>
        </div>
      </footer>
    </div>
  );
}
