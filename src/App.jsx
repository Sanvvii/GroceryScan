import React, { useState, useEffect, useRef } from 'react';
import { ScanLine, Home, History, Settings, Zap, ShieldAlert, CheckCircle, AlertTriangle, ArrowRight, Search, ChevronLeft, Activity, TrendingUp, Camera, Edit3 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Load Tesseract from the global window object (injected via CDN in index.html)
const Tesseract = window.Tesseract;

function App() {
  const [activeTab, setActiveTab] = useState('scan');
  const [isScanning, setIsScanning] = useState(true);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [extractedText, setExtractedText] = useState('');
  const [scannedItem, setScannedItem] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loadingMsg, setLoadingMsg] = useState('');
  const videoRef = useRef(null);

  useEffect(() => {
    let localStream;
    
    // Start camera if we are in scan mode and haven't captured a result yet
    if (activeTab === 'scan' && isScanning && !scannedItem && !isCapturing && !isReviewing) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', advanced: [{ focusMode: 'continuous' }] } })
        .then((stream) => {
          localStream = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.setAttribute("playsinline", true);
            videoRef.current.play();
          }
        })
        .catch(err => {
          console.error(err);
          setErrorMsg('Camera access denied or unavailable.');
        });
    }

    return () => {
      // Always clean up stream on unmount or state change to save battery
      if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [activeTab, isScanning, scannedItem, isCapturing, isReviewing]);

  const captureImage = () => {
    if (!videoRef.current) return;

    setIsCapturing(true);
    setLoadingMsg('Reading image... Keep still!');
    setErrorMsg('');

    // Draw the current video frame to a hidden canvas
    const canvas = document.createElement('canvas');
    if (!videoRef.current.videoWidth) {
      setLoadingMsg('');
      setIsCapturing(false);
      setIsReviewing(true);
      setErrorMsg('Video feed error. Please enter ingredients manually.');
      return;
    }

    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const imageData = canvas.toDataURL('image/jpeg');

    setLoadingMsg('Extracting text (this might take a few seconds)...');
    
    // Use Tesseract to read text off the image
    Tesseract.recognize(imageData, 'eng', {
      logger: m => {
         if (m.status === 'recognizing text') {
             setLoadingMsg(`AI Reading Text... ${Math.round(m.progress * 100)}%`);
         }
      }
    }).then(({ data: { text } }) => {
      setExtractedText(text || '');
      setIsReviewing(true);
      setIsCapturing(false);
      setLoadingMsg('');
      if (!text || text.trim().length < 5) {
         setErrorMsg('OCR struggled to read the image. Please manually adjust or enter the ingredients below.');
      }
    }).catch(err => {
      console.error(err);
      setExtractedText('');
      setIsReviewing(true);
      setIsCapturing(false);
      setLoadingMsg('');
      setErrorMsg('OCR Engine failed. Please enter manually.');
    });
  };

  const submitTextToBackend = async () => {
    if (!extractedText.trim() || extractedText.trim().length < 3) {
      setErrorMsg('Please enter some valid ingredients before analyzing.');
      setTimeout(() => setErrorMsg(''), 4000);
      return;
    }

    setLoadingMsg('Analyzing ingredients...');
    setErrorMsg('');
    try {
      const res = await fetch('http://localhost:5000/api/analyze-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: extractedText })
      });
      const data = await res.json();
      
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to analyze text.');
        setTimeout(() => setErrorMsg(''), 4000);
      } else {
        setScannedItem(data.product);
        setIsScanning(false);
        setIsReviewing(false);
      }
    } catch (err) {
      setErrorMsg('Network error. Is the backend running?');
      setTimeout(() => setErrorMsg(''), 4000);
    }
    setLoadingMsg('');
  };

  const handleTestText = () => {
    setExtractedText("Filtered Water, High Fructose Corn Syrup, Natural Flavors, Citric Acid, Red 40, Sodium Benzoate");
    setIsReviewing(true);
    setIsCapturing(false);
  };

  const handleManualEntry = () => {
    setExtractedText("");
    setIsReviewing(true);
    setIsCapturing(false);
    setErrorMsg('Enter ingredients separated by commas.');
  };

  const handleResetScan = () => {
    setScannedItem(null);
    setIsScanning(true);
    setIsCapturing(false);
    setIsReviewing(false);
    setExtractedText('');
    setErrorMsg('');
  };

  return (
    <div className="mobile-container">
      <div className="header">
        <div>
          <h1 style={{ marginBottom: 0 }}>NutriScan</h1>
          <p style={{ fontSize: '0.75rem', marginTop: '0.2rem' }}>Smart Ingredient Analyzer</p>
        </div>
        <button className="icon-btn">
          <Settings size={20} />
        </button>
      </div>

      <div className="content" style={{ display: 'flex', flexDirection: 'column', flex: 1, paddingBottom: '0' }}>
        <AnimatePresence mode="wait">
          {activeTab === 'scan' && (
            <motion.div 
              key="scan-tab"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
            >
              {!scannedItem && !isReviewing ? (
                <>
                  <div className="scanner-viewport" style={{ position: 'relative' }}>
                    {isScanning && !isCapturing && (
                      <video 
                        ref={videoRef} 
                        style={{ width: '100%', height: '100%', objectFit: 'cover', background: '#000' }}
                      />
                    )}
                    {(!isScanning || isCapturing) && (
                      <div style={{ width: '100%', height: '100%', background: 'linear-gradient(45deg, #1e293b, #0f172a)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                         {loadingMsg && <p style={{ color: '#fff', fontSize: '1.2rem', textAlign:'center', padding: '0 2rem' }}>{loadingMsg}</p>}
                      </div>
                    )}
                    
                    {!isCapturing && (
                      <div className="scanner-overlay">
                        <div className="target-box" style={{ width: '90%', height: '60%', aspectRatio: 'auto', border: '1px solid rgba(255,255,255,0.2)' }}>
                          <div className="target-corners corner-tl"></div>
                          <div className="target-corners corner-tr"></div>
                          <div className="target-corners corner-bl"></div>
                          <div className="target-corners corner-br"></div>
                        </div>
                        <p style={{ marginTop: 'auto', marginBottom: '1rem', color: '#fff', fontWeight: 500, letterSpacing: '1px', background: 'rgba(0,0,0,0.6)', padding: '6px 16px', borderRadius: '1rem', textAlign: 'center' }}>
                          ALIGN INGREDIENTS TEXT IN BOX
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="glass-panel" style={{ marginTop: 'auto', marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <button 
                      className="glow-btn" 
                      onClick={captureImage}
                      disabled={isCapturing}
                      style={{ width: '100%', display: 'flex', justifyContent: 'center', gap: '0.75rem', padding: '1rem', fontSize: '1.1rem' }}
                    >
                      <Camera size={22} /> CAPTURE TEXT
                    </button>
                    
                    <div style={{ display: 'flex', gap: '1rem' }}>
                      <button className="glow-btn" style={{ flex: 1, background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', boxShadow: 'none', padding: '0.75rem', fontSize: '0.85rem' }} onClick={handleManualEntry}>
                        <Edit3 size={16} /> Type Manually
                      </button>
                      <button className="glow-btn" style={{ flex: 1, background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', boxShadow: 'none', padding: '0.75rem', fontSize: '0.85rem' }} onClick={handleTestText}>
                        <Search size={16} /> Load Demo
                      </button>
                    </div>
                  </div>
                </>
              ) : isReviewing && !scannedItem ? (
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1, marginTop: '0.5rem', marginBottom: '1.5rem' }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                      <button onClick={handleResetScan} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', padding: '0.5rem 0' }}>
                        <ChevronLeft size={16} /> Retake Photo
                      </button>
                   </div>
                   
                   <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: '1.5rem' }}>
                      <h2 style={{ fontSize: '1.4rem', marginBottom: '0.2rem', color: '#fff' }}>Review Text</h2>
                      <p style={{ marginBottom: '1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        Ensure the AI correctly read the ingredients. You can edit the text directly if needed.
                      </p>
                      
                      {errorMsg && <p style={{ color: '#ef4444', marginBottom: '1rem', backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '0.5rem', borderRadius: '0.5rem' }}>{errorMsg}</p>}

                      <textarea 
                        value={extractedText}
                        onChange={(e) => setExtractedText(e.target.value)}
                        style={{
                          flex: 1, width: '100%', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--glass-border)', 
                          borderRadius: '0.75rem', color: '#fff', padding: '1rem', fontSize: '1rem', resize: 'none',
                          outline: 'none', marginBottom: '1.5rem', minHeight: '150px', fontFamily: 'inherit'
                        }}
                        placeholder="Type ingredients here (e.g. Water, Sugar, Citric Acid)..."
                      />
                      
                      <button 
                        className="glow-btn" 
                        style={{ width: '100%', padding: '1rem', fontSize: '1.1rem' }}
                        onClick={submitTextToBackend}
                        disabled={!!loadingMsg}
                      >
                        {loadingMsg ? loadingMsg : 'Analyze Ingredients'} <ArrowRight size={18} />
                      </button>
                   </div>
                </div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="glass-panel" 
                  style={{ flex: 1, display: 'flex', flexDirection: 'column', margin: 0, marginBottom: '1.5rem', overflowY: 'auto' }}
                >
                  <button 
                    onClick={handleResetScan}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', marginBottom: '1.5rem', padding: '0.5rem 0' }}
                  >
                    <ChevronLeft size={16} /> Scan Another
                  </button>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                    <div>
                      <h2 style={{ fontSize: '1.75rem', color: '#fff' }}>Detailed Analysis</h2>
                      <p>Ingredients Parsed from Text</p>
                    </div>
                  </div>

                  <div style={{ margin: '0.5rem 0 1.5rem', display: 'flex', alignItems: 'center' }}>
                    {scannedItem.category === 'Mildly Processed' ? (
                      <div className="badge mild">
                        <AlertTriangle size={14} /> Mildly Processed
                      </div>
                    ) : scannedItem.category === 'Healthy' ? (
                      <div className="badge healthy">
                        <CheckCircle size={14} /> Natural / Healthy
                      </div>
                    ) : (
                      <div className="badge danger">
                        <ShieldAlert size={14} /> Ultra Processed
                      </div>
                    )}
                    <span style={{ marginLeft: '1rem', fontSize: '0.875rem', fontWeight: 'bold', color: 'var(--text-secondary)' }}>
                      Score: <span style={{ color: '#fff' }}>{scannedItem.healthScore}/100</span>
                    </span>
                  </div>

                  <div style={{ flex: 1 }}>
                    <h3 style={{ marginBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem' }}>
                      Ingredient Analysis - {scannedItem.ingredients.length} found
                    </h3>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {scannedItem.ingredients.map((ing, idx) => (
                        <motion.div 
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.1 * idx }}
                          key={idx} 
                          style={{ 
                            background: 'rgba(255,255,255,0.03)', 
                            borderRadius: '0.75rem', 
                            padding: '0.75rem 1rem',
                            borderLeft: `3px solid ${ing.status === 'good' ? 'var(--primary)' : ing.status === 'warn' ? 'var(--warning)' : 'var(--danger)'}`
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                            <span style={{ fontWeight: 600, color: '#fff', textTransform: 'capitalize' }}>{ing.name}</span>
                            {ing.status === 'good' && <CheckCircle size={14} color="var(--primary)" />}
                            {ing.status === 'warn' && <AlertTriangle size={14} color="var(--warning)" />}
                            {ing.status === 'bad' && <ShieldAlert size={14} color="var(--danger)" />}
                          </div>
                          <p style={{ fontSize: '0.75rem' }}>{ing.desc}</p>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}

          {activeTab === 'home' && (
            <motion.div 
              key="home-tab"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              style={{ overflowY: 'auto', flex: 1, paddingBottom: '2rem' }}
              className="custom-scrollbar"
            >
              <div className="glass-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 style={{ marginBottom: 0 }}>Weekly Summary</h2>
                  <p>Your nutrition breakdown</p>
                </div>
                <div style={{ background: 'rgba(16, 185, 129, 0.2)', padding: '0.5rem', borderRadius: '50%' }}>
                  <TrendingUp color="#10b981" />
                </div>
              </div>

              <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2rem 1rem' }}>
                <div style={{ position: 'relative', width: '150px', height: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="rgba(255,255,255,0.1)"
                      strokeWidth="3"
                    />
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a. 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="3"
                      strokeDasharray="78, 100"
                    />
                  </svg>
                  <div style={{ position: 'absolute', textAlign: 'center' }}>
                    <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#fff', lineHeight: 1 }}>78</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Avg Score</div>
                  </div>
                </div>
                <p style={{ marginTop: '1.5rem', textAlign: 'center' }}>
                  <span style={{ color: '#10b981', fontWeight: 'bold' }}>Good job!</span> You've chosen more natural foods than 65% of users this week.
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                <div className="glass-panel" style={{ margin: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                  <CheckCircle size={28} color="#10b981" style={{ marginBottom: '0.5rem' }} />
                  <h3 style={{ fontSize: '1.5rem', margin: 0, color: '#fff' }}>12</h3>
                  <p style={{ fontSize: '0.75rem' }}>Natural Items</p>
                </div>
                <div className="glass-panel" style={{ margin: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                  <ShieldAlert size={28} color="#ef4444" style={{ marginBottom: '0.5rem' }} />
                  <h3 style={{ fontSize: '1.5rem', margin: 0, color: '#fff' }}>3</h3>
                  <p style={{ fontSize: '0.75rem' }}>Too Processed</p>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'history' && (
            <motion.div 
              key="history-tab"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <h2>Scan History</h2>
              <div className="glass-panel" style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100px' }}>
                <p>No recent scans to show yet.</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="bottom-nav">
        <button 
          className={`nav-item ${activeTab === 'home' ? 'active' : ''}`}
          onClick={() => setActiveTab('home')}
        >
          <Home />
          <span>Home</span>
        </button>
        <button 
          className={`nav-item ${activeTab === 'scan' ? 'active' : ''}`}
          onClick={() => setActiveTab('scan')}
        >
          <div style={{ 
            background: activeTab === 'scan' ? 'linear-gradient(to right, var(--primary), #059669)' : 'rgba(255,255,255,0.1)', 
            padding: '0.75rem', 
            borderRadius: '50%',
            color: activeTab === 'scan' ? '#fff' : 'var(--text-secondary)',
            transform: 'translateY(-15px)',
            boxShadow: activeTab === 'scan' ? '0 4px 14px 0 var(--primary-glow)' : 'none'
          }}>
            <ScanLine size={24} />
          </div>
          <span style={{ transform: 'translateY(-10px)' }}>Scan</span>
        </button>
        <button 
          className={`nav-item ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <History />
          <span>History</span>
        </button>
      </div>
    </div>
  );
}

export default App;
