import { Suspense, useState, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment, ContactShadows, RoundedBox, Float } from '@react-three/drei';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, ChevronDown, RotateCcw, X, ChevronRight, ChevronLeft, Sparkles, Star, Zap, Trophy, Gift, Music, Moon, HeartHandshake, Smile, Coffee, BookOpen, Map, Phone, Mail, ExternalLink, Command, Terminal, Cpu } from 'lucide-react';
import confetti from 'canvas-confetti';
import * as THREE from 'three';

// --- Sub-Components ---

// Effect 1-10: Particle Systems
const VisualEffects = () => {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* Floating Blobs (3 Effects) */}
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-blue-600/10 rounded-full blur-[150px] animate-blob"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-purple-600/10 rounded-full blur-[150px] animate-blob" style={{ animationDelay: '2s' }}></div>
      <div className="absolute top-[30%] right-[20%] w-[30%] h-[30%] bg-pink-600/5 rounded-full blur-[100px] animate-blob" style={{ animationDelay: '4s' }}></div>

      {/* Twinkling Stars (1 Effect) */}
      {[...Array(40)].map((_, i) => (
        <div
          key={`star-${i}`}
          className="absolute bg-white rounded-full opacity-20"
          style={{
            top: `${Math.random() * 100}%`,
            left: `${Math.random() * 100}%`,
            width: `${Math.random() * 3}px`,
            height: `${Math.random() * 3}px`,
            animation: `star-twinkle ${Math.random() * 3 + 2}s infinite ease-in-out`
          }}
        />
      ))}

      {/* Floating Icons (5 Effects) */}
      {[Gift, Music, Heart, Star, Sparkles].map((Icon, idx) => (
        <motion.div
          key={`float-icon-${idx}`}
          className="absolute text-white/5 hidden md:block"
          initial={{ x: Math.random() * 100 + '%', y: '110%' }}
          animate={{ y: '-10%', rotate: 360 }}
          transition={{ duration: Math.random() * 20 + 20, repeat: Infinity, ease: "linear", delay: idx * 4 }}
        >
          <Icon size={Math.random() * 40 + 20} />
        </motion.div>
      ))}
    </div>
  );
};

// Effect 11: Heart Rain
const HeartRain = () => (
  <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
    {[...Array(20)].map((_, i) => (
      <div
        key={`heart-${i}`}
        className="heart-rain-particle text-red-500/30"
        style={{
          left: `${Math.random() * 100}%`,
          animationDuration: `${Math.random() * 5 + 5}s`,
          animationDelay: `${Math.random() * 10}s`,
          fontSize: `${Math.random() * 25 + 15}px`
        }}
      >
        ❤️
      </div>
    ))}
  </div>
);

// Effect 12: Pro Candle
const ProCandle = ({ className }: { className?: string }) => (
  <div className={`flex flex-col items-center group ${className}`}>
    <div className="candle-flame-pro mb-2 group-hover:scale-125 transition-transform" />
    <div className="w-6 h-20 bg-gradient-to-b from-slate-200 to-slate-400 rounded-t-lg shadow-[inset_0_0_10px_rgba(0,0,0,0.2)] relative">
      <div className="absolute top-2 left-1/2 -translate-x-1/2 w-1 h-2 bg-slate-800 rounded-full" />
    </div>
  </div>
);

// --- 3D Rubik Component (Merged for simplicity & performance) ---

const CubePiece = ({ position, isHighlighted }: { position: [number, number, number], isHighlighted: boolean }) => {
  return (
    <group position={position}>
      <RoundedBox args={[0.92, 0.92, 0.92]} radius={0.06} smoothness={4}>
        <meshPhysicalMaterial 
          color={isHighlighted ? "#3b82f6" : "#1e293b"}
          emissive={isHighlighted ? "#3b82f6" : "#000"}
          emissiveIntensity={isHighlighted ? 2 : 0}
          transparent={true}
          opacity={isHighlighted ? 0.9 : 0.15}
          roughness={0.1}
          metalness={0.8}
          transmission={isHighlighted ? 0 : 0.5}
          thickness={1}
          wireframe={!isHighlighted}
        />
      </RoundedBox>
    </group>
  );
};

const AbstractRubiksCube = ({ currentMove = '' }: { currentMove?: string }) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.getElapsedTime() * 0.4;
      groupRef.current.rotation.x = Math.sin(state.clock.getElapsedTime() * 0.25) * 0.15;
    }
  });

  const pieces = useMemo(() => {
    const p = [];
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          let isHighlighted = false;
          if (currentMove.includes('R') && x === 1) isHighlighted = true;
          if (currentMove.includes('L') && x === -1) isHighlighted = true;
          if (currentMove.includes('F') && z === 1) isHighlighted = true;
          if (currentMove.includes('B') && z === -1) isHighlighted = true;
          if (currentMove.includes('E') && y === 0) isHighlighted = true;
          
          p.push(<CubePiece key={`${x}-${y}-${z}`} position={[x, y, z]} isHighlighted={isHighlighted} />);
        }
      }
    }
    return p;
  }, [currentMove]);

  return <group ref={groupRef}>{pieces}</group>;
};

// --- Modal Component ---

const RubikChallengeModal = ({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) => {
  const formula = useMemo(() => ['R', 'L', 'F', 'B', 'R', 'L', 'F', 'B', 'R', 'L', 'F', 'B', 'E2'], []);
  const [step, setStep] = useState(0);

  const moveDetails: Record<string, { fa: string, en: string, icon: any }> = {
    'R': { fa: 'لایه راست (Right)', en: 'Right face clockwise', icon: ChevronRight },
    'L': { fa: 'لایه چپ (Left)', en: 'Left face clockwise', icon: ChevronLeft },
    'F': { fa: 'وجه جلو (Front)', en: 'Front face clockwise', icon: Zap },
    'B': { fa: 'وجه پشت (Back)', en: 'Back face clockwise', icon: Moon },
    'E2': { fa: 'لایه وسط ۱۸۰ درجه', en: 'Horizontal middle layer 180°', icon: RotateCcw }
  };

  if (!isOpen) return null;

  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-3xl overflow-y-auto"
    >
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 animate-pulse"></div>
      
      <button onClick={onClose} className="fixed top-6 right-6 z-[110] p-3 rounded-full bg-white/5 text-white/50 hover:text-white transition-all hover:rotate-90">
        <X size={32} />
      </button>

      <div className="w-full max-w-6xl p-4 md:p-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center min-h-screen lg:min-h-0">
        {/* 3D Viewport */}
        <div className="h-[40vh] lg:h-[600px] relative order-2 lg:order-1">
          <Canvas shadows>
            <PerspectiveCamera makeDefault position={[0, 0, 7]} />
            <ambientLight intensity={0.1} />
            <pointLight position={[10, 10, 10]} intensity={2} color="#3b82f6" />
            <spotLight position={[-10, 20, 10]} angle={0.2} penumbra={1} intensity={2} color="#8b5cf6" />
            <Environment preset="night" />
            <Suspense fallback={null}>
              <Float speed={2} rotationIntensity={0.5} floatIntensity={1}>
                <AbstractRubiksCube currentMove={formula[step]} />
              </Float>
              <ContactShadows opacity={0.6} scale={15} blur={2.5} far={10} color="#000" />
            </Suspense>
            <OrbitControls enableZoom={false} />
          </Canvas>
          <div className="absolute top-4 left-4 flex gap-2">
            <div className="px-3 py-1 rounded-full bg-blue-500/20 text-blue-400 text-xs border border-blue-500/30 font-mono">STEP {step + 1}/{formula.length}</div>
            <div className="px-3 py-1 rounded-full bg-purple-500/20 text-purple-400 text-xs border border-purple-500/30 font-mono uppercase tracking-widest">Live Preview</div>
          </div>
        </div>

        {/* Instructions */}
        <div className="order-1 lg:order-2 space-y-8 text-right px-4">
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 mb-4">
            <Terminal size={18} />
            <span className="text-sm font-mono tracking-tighter">RUBIK_ALGORITHM_MODE</span>
          </div>
          
          <h2 className="text-4xl md:text-6xl font-black text-white leading-tight">
            فرمول اختصاصی <br />
            <span className="text-gradient-neon">برای بهترین بابا</span>
          </h2>

          <div className="space-y-6">
            <div className="p-8 rounded-[2.5rem] bg-white/5 border border-white/10 relative overflow-hidden group">
              <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
                {(() => {
                  const IconComp = moveDetails[formula[step]].icon;
                  return IconComp ? <IconComp size={150} /> : null;
                })()}
              </div>
              
              <div className="text-7xl md:text-9xl font-black text-white mb-6 font-mono tracking-tighter italic">
                {formula[step]}
              </div>
              
              <div className="space-y-2">
                <p className="text-3xl font-bold text-slate-100">{moveDetails[formula[step]].fa}</p>
                <p className="text-xl text-slate-500 font-mono">{moveDetails[formula[step]].en}</p>
              </div>
            </div>

            <div className="flex gap-4">
              <button 
                disabled={step === 0}
                onClick={() => setStep(s => s - 1)}
                className="flex-1 py-6 rounded-2xl bg-white/5 hover:bg-white/10 disabled:opacity-10 transition-all border border-white/5 flex items-center justify-center gap-3 text-xl"
              >
                <ChevronRight size={24} /> قبلی
              </button>
              <button 
                disabled={step === formula.length - 1}
                onClick={() => {
                  setStep(s => s + 1);
                  if (step === formula.length - 2) {
                    confetti({ particleCount: 150, spread: 100, origin: { y: 0.6 } });
                  }
                }}
                className="flex-[2] py-6 rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 hover:shadow-[0_0_40px_rgba(59,130,246,0.5)] transition-all flex items-center justify-center gap-3 text-xl font-bold"
              >
                مرحله بعد <ChevronLeft size={24} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// --- Main Page ---

export default function App() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    // Effect 20: Auto Confetti
    const timer = setInterval(() => {
      confetti({
        particleCount: 30,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#3b82f6', '#8b5cf6']
      });
      confetti({
        particleCount: 30,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#ec4899', '#f59e0b']
      });
    }, 8000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-[#010409] selection:bg-blue-500/50 overflow-x-hidden relative">
      <VisualEffects />
      <HeartRain />

      {/* Hero (Effects 21-25) */}
      <section className="h-screen flex flex-col items-center justify-center px-6 text-center relative">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          className="z-10"
        >
          <div className="flex justify-center gap-6 mb-12 animate-float-slow">
            <Trophy className="text-yellow-400 animate-glow-pulse" size={48} />
            <Gift className="text-pink-400 animate-glow-pulse" style={{ animationDelay: '1s' }} size={48} />
            <HeartHandshake className="text-blue-400 animate-glow-pulse" style={{ animationDelay: '2s' }} size={48} />
          </div>
          
          <h1 className="text-7xl md:text-[10rem] font-black leading-none tracking-tighter mb-8">
            <span className="text-gold-3d block">روز پدر</span>
            <span className="text-white block opacity-90">مبارک</span>
          </h1>
          
          <p className="text-xl md:text-3xl text-slate-500 font-light tracking-[0.3em] uppercase">
            Designed with love by <span className="text-blue-400 font-bold">Raybod</span>
          </p>
        </motion.div>

        <motion.div
          animate={{ y: [0, 20, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute bottom-10 opacity-20"
        >
          <ChevronDown size={48} />
        </motion.div>
      </section>

      {/* Message Area (Effects 26-28) */}
      <section className="py-40 px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -100 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="lg:col-span-8 glass-premium p-8 md:p-20 rounded-[4rem] relative overflow-hidden group"
          >
            {/* Inner Decoration */}
            <div className="absolute top-0 left-0 w-2 h-full bg-gradient-to-b from-blue-600 via-purple-600 to-pink-600 opacity-50"></div>
            
            <div className="flex items-center gap-6 mb-12">
              <div className="w-20 h-20 rounded-3xl bg-blue-500/10 flex items-center justify-center text-blue-400 border border-blue-500/20 group-hover:scale-110 transition-transform">
                <Smile size={40} />
              </div>
              <h2 className="text-4xl md:text-6xl font-bold text-white">برای قهرمان زندگی‌ام</h2>
            </div>

            <div className="text-2xl md:text-4xl leading-[1.6] text-slate-300 text-right space-y-10 font-light italic">
              <p>
                بابای عزیزم، این سایت کوچک هدیه‌ای است از طرف من تا بدونی چقدر برام ارزشمندی.
              </p>
              <p>
                تو همیشه با قدرت و مهربونی‌ت مسیر درست رو بهم نشون دادی. مرسی که هستی و مرسی که بهترین الگوی منی.
              </p>
              <p className="text-5xl font-black text-white not-italic border-r-8 border-blue-600 pr-6">
                خیلی دوستت دارم بابا! ❤️
              </p>
            </div>
          </motion.div>

          {/* Effects Grid */}
          <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-6">
            <div className="glass-premium p-8 rounded-3xl flex flex-col items-center text-center gap-4 hover:border-blue-500/40 transition-all group">
              <Coffee className="text-orange-400 group-hover:rotate-12 transition-transform" size={40} />
              <h4 className="text-lg font-bold">همیشه صبور</h4>
            </div>
            <div className="glass-premium p-8 rounded-3xl flex flex-col items-center text-center gap-4 hover:border-purple-500/40 transition-all group">
              <BookOpen className="text-blue-400 group-hover:scale-110 transition-transform" size={40} />
              <h4 className="text-lg font-bold">دانای کل</h4>
            </div>
            <div className="col-span-2 lg:col-span-1 flex justify-center items-end h-40 gap-6">
              <ProCandle className="scale-75 opacity-40" />
              <ProCandle className="scale-125" />
              <ProCandle className="scale-90 opacity-60" />
            </div>
          </div>
        </div>
      </section>

      {/* CTA (Effects 29-30) */}
      <section className="py-40 px-6">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          whileInView={{ scale: 1, opacity: 1 }}
          viewport={{ once: true }}
          className="max-w-4xl mx-auto neon-border rounded-[4rem]"
        >
          <div className="neon-border-inner p-12 md:p-24 text-center space-y-12 rounded-[3.9rem]">
            <div className="w-32 h-32 mx-auto rounded-full bg-blue-600/10 flex items-center justify-center border border-blue-600/30">
              <Cpu className="text-blue-500 animate-pulse" size={64} />
            </div>
            
            <h2 className="text-5xl md:text-7xl font-black text-white">چالش الگوریتم روبیک</h2>
            
            <p className="text-xl md:text-2xl text-slate-400 leading-relaxed max-w-2xl mx-auto">
              بابا، یک فرمول سری برای روبیکت آماده کردم. با کلیک روی دکمه زیر، وارد دنیای سه‌بعدی حرکات شو و این معما رو حل کن!
            </p>

            <button 
              onClick={() => setIsModalOpen(true)}
              className="group relative px-16 py-8 bg-blue-600 text-white font-black text-2xl rounded-3xl overflow-hidden hover:shadow-[0_0_60px_rgba(59,130,246,0.6)] transition-all active:scale-95"
            >
              <span className="relative z-10 flex items-center gap-4">
                ورود به چالش <Command size={32} />
              </span>
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
            </button>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="py-32 text-center border-t border-white/5 bg-black/20">
        <div className="flex justify-center gap-8 mb-12 opacity-30">
          <Map size={24} /> <Phone size={24} /> <Mail size={24} /> <ExternalLink size={24} />
        </div>
        <p className="text-slate-500 text-lg tracking-widest uppercase">
          Happy Father's Day 2026 • Exclusive Digital Gift
        </p>
        <div className="mt-4 flex items-center justify-center gap-2 text-red-500/50">
          <Heart size={16} fill="currentColor" /> <span>FOR THE BEST DAD</span>
        </div>
      </footer>

      <AnimatePresence>
        {isModalOpen && (
          <RubikChallengeModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
