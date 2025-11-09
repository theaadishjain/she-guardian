import React, { useState, useEffect, useRef } from "react";

export default function FakeCallSimulator({ isOpen, onClose, onCallEnd }) {
  console.log("FakeCallSimulator render - isOpen:", isOpen);
  const [callStatus, setCallStatus] = useState("incoming"); // incoming, ringing, answered, ended
  const [callDuration, setCallDuration] = useState(0);
  const [callerName, setCallerName] = useState("Mom");
  const [callerNumber, setCallerNumber] = useState("+1 (555) 123-4567");
  const [isRinging, setIsRinging] = useState(false);
  const [isCallActive, setIsCallActive] = useState(false);
  
  // Audio refs
  const ringtoneRef = useRef(null);
  const callAudioRef = useRef(null);
  const voiceRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      // Reset state when opened
      setCallStatus("incoming");
      setCallDuration(0);
      setIsRinging(false);
      setIsCallActive(false);
      
      // Simulate incoming call
      setTimeout(() => {
        setCallStatus("ringing");
        setIsRinging(true);
        playRingtone();
      }, 1000);
    }
  }, [isOpen]);

  useEffect(() => {
    let interval;
    if (callStatus === "answered") {
      interval = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [callStatus]);

  // Cleanup audio when component unmounts
  useEffect(() => {
    return () => {
      stopRingtone();
      stopCallAudio();
    };
  }, []);

  const playRingtone = () => {
    try {
      // Create realistic phone ringtone using Web Audio API
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator1 = audioContext.createOscillator();
      const oscillator2 = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator1.connect(gainNode);
      oscillator2.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      // Classic phone ringtone frequencies (like old landline phones)
      oscillator1.frequency.setValueAtTime(480, audioContext.currentTime);
      oscillator2.frequency.setValueAtTime(620, audioContext.currentTime);
      
      oscillator1.type = 'sine';
      oscillator2.type = 'sine';
      
      // Phone ringtone pattern: 2 seconds on, 4 seconds off
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      gainNode.gain.setValueAtTime(0.25, audioContext.currentTime + 0.1);
      gainNode.gain.setValueAtTime(0.25, audioContext.currentTime + 1.9);
      gainNode.gain.setValueAtTime(0, audioContext.currentTime + 2);
      
      oscillator1.start();
      oscillator2.start();
      oscillator1.stop(audioContext.currentTime + 2);
      oscillator2.stop(audioContext.currentTime + 2);
      
      ringtoneRef.current = { audioContext, oscillator1, oscillator2, gainNode };
      
      // Classic phone ringtone timing: 2 seconds ring, 4 seconds pause
      const ringInterval = setInterval(() => {
        if (isRinging) {
          playRingtone();
        } else {
          clearInterval(ringInterval);
        }
      }, 6000); // Total cycle: 6 seconds (2s ring + 4s pause)
      
    } catch (error) {
      console.log("Audio not supported, using fallback");
    }
  };

  const stopRingtone = () => {
    if (ringtoneRef.current) {
      try {
        ringtoneRef.current.oscillator1.stop();
        ringtoneRef.current.oscillator2.stop();
        ringtoneRef.current.audioContext.close();
      } catch (error) {
        console.log("Error stopping ringtone:", error);
      }
      ringtoneRef.current = null;
    }
    setIsRinging(false);
  };

  const playCallAudio = () => {
    try {
      // Create ambient call audio (white noise + subtle tones)
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.setValueAtTime(2000, audioContext.currentTime);
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.05, audioContext.currentTime);
      
      oscillator.start();
      
      callAudioRef.current = { audioContext, oscillator, gainNode };
      setIsCallActive(true);
      
    } catch (error) {
      console.log("Call audio not supported");
    }
  };

  const stopCallAudio = () => {
    if (callAudioRef.current) {
      try {
        callAudioRef.current.oscillator.stop();
        callAudioRef.current.audioContext.close();
      } catch (error) {
        console.log("Error stopping call audio:", error);
      }
      callAudioRef.current = null;
    }
    setIsCallActive(false);
  };

  const playVoiceMessage = () => {
    try {
      // Use Web Speech API for realistic female voice
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance();
        
        // Set female voice
        const voices = speechSynthesis.getVoices();
        const femaleVoice = voices.find(voice => 
          voice.lang.includes('en') && 
          (voice.name.includes('female') || voice.name.includes('Samantha') || voice.name.includes('Victoria'))
        ) || voices.find(voice => voice.lang.includes('en'));
        
        if (femaleVoice) {
          utterance.voice = femaleVoice;
        }
        
        // Voice settings for natural sound
        utterance.text = "Hey honey, just checking in on you! Everything okay? I was getting a bit worried. Are you safe?";
        utterance.rate = 0.9; // Slightly slower for natural feel
        utterance.pitch = 1.1; // Slightly higher pitch for female voice
        utterance.volume = 0.8;
        
        // Add some realistic phone call effects
        utterance.onstart = () => {
          console.log("Voice message started");
        };
        
        utterance.onend = () => {
          console.log("Voice message ended");
          // Play a follow-up message after a pause
          setTimeout(() => {
            if (callStatus === "answered") {
              const followUp = new SpeechSynthesisUtterance();
              if (femaleVoice) followUp.voice = femaleVoice;
              followUp.text = "Just let me know you're alright, okay? Love you!";
              followUp.rate = 0.9;
              followUp.pitch = 1.1;
              followUp.volume = 0.8;
              speechSynthesis.speak(followUp);
            }
          }, 2000);
        };
        
        speechSynthesis.speak(utterance);
        voiceRef.current = utterance;
        
      } else {
        // Fallback to oscillator if speech synthesis not available
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        // Simulate voice frequencies
        oscillator.frequency.setValueAtTime(150, audioContext.currentTime);
        oscillator.frequency.setValueAtTime(200, audioContext.currentTime + 0.5);
        oscillator.frequency.setValueAtTime(180, audioContext.currentTime + 1);
        
        oscillator.type = 'sine';
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.setValueAtTime(0, audioContext.currentTime + 2);
        
        oscillator.start();
        oscillator.stop(audioContext.currentTime + 2);
        
        voiceRef.current = { audioContext, oscillator, gainNode };
      }
      
    } catch (error) {
      console.log("Voice audio not supported:", error);
    }
  };

  const handleAnswer = () => {
    console.log("Call answered");
    setCallStatus("answered");
    stopRingtone();
    playCallAudio();
    
    // Play voice message after a short delay
    setTimeout(() => {
      playVoiceMessage();
    }, 1500); // Slightly longer delay for more realistic feel
  };

  const handleDecline = () => {
    console.log("Call declined");
    setCallStatus("ended");
    stopRingtone();
    stopCallAudio();
    setTimeout(() => {
      onClose();
      if (onCallEnd) onCallEnd();
    }, 1000);
  };

  const handleEndCall = () => {
    console.log("Call ended");
    setCallStatus("ended");
    stopRingtone();
    stopCallAudio();
    setTimeout(() => {
      onClose();
      if (onCallEnd) onCallEnd();
    }, 1000);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-6 shadow-lg max-w-sm w-full mx-4">
        {/* Caller Info */}
        <div className="text-center mb-6">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">👩</span>
          </div>
          <h2 className="text-xl font-bold text-gray-800">{callerName}</h2>
          <p className="text-gray-600">{callerNumber}</p>
          
          {callStatus === "incoming" && (
            <p className="text-sm text-gray-500 mt-2">Incoming call...</p>
          )}
          
          {callStatus === "ringing" && (
            <div className="mt-4">
              <div className="animate-pulse text-red-500 text-lg">📞</div>
              <p className="text-sm text-gray-500 mt-2">Ringing...</p>
              {isRinging && (
                <div className="mt-2">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse mx-auto"></div>
                  <p className="text-xs text-red-500 mt-1">🔊 Ringing</p>
                </div>
              )}
            </div>
          )}
          
          {callStatus === "answered" && (
            <div className="mt-4">
              <p className="text-lg font-semibold text-green-600">
                {formatTime(callDuration)}
              </p>
              <p className="text-sm text-gray-500">Call in progress</p>
              {isCallActive && (
                <div className="mt-2">
                  <div className="flex justify-center space-x-1">
                    <div className="w-1 h-3 bg-green-500 rounded animate-pulse"></div>
                    <div className="w-1 h-5 bg-green-500 rounded animate-pulse" style={{animationDelay: '0.1s'}}></div>
                    <div className="w-1 h-4 bg-green-500 rounded animate-pulse" style={{animationDelay: '0.2s'}}></div>
                    <div className="w-1 h-6 bg-green-500 rounded animate-pulse" style={{animationDelay: '0.3s'}}></div>
                    <div className="w-1 h-3 bg-green-500 rounded animate-pulse" style={{animationDelay: '0.4s'}}></div>
                  </div>
                  <p className="text-xs text-green-500 mt-1">🔊 Connected</p>
                </div>
              )}
            </div>
          )}
          
          {callStatus === "ended" && (
            <div className="mt-4">
              <p className="text-lg font-semibold text-gray-600">
                Call ended
              </p>
              <p className="text-sm text-gray-500">
                Duration: {formatTime(callDuration)}
              </p>
            </div>
          )}
        </div>

        {/* Call Controls */}
        <div className="flex justify-center gap-6">
          {callStatus === "ringing" && (
            <>
              <button
                onClick={handleDecline}
                className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center text-white hover:bg-red-600 transition shadow-lg"
              >
                📞
              </button>
              <button
                onClick={handleAnswer}
                className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center text-white hover:bg-green-600 transition shadow-lg"
              >
                📞
              </button>
            </>
          )}
          
          {callStatus === "answered" && (
            <button
              onClick={handleEndCall}
              className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center text-white hover:bg-red-600 transition shadow-lg"
            >
              📞
            </button>
          )}
        </div>

        {/* Call Status Messages */}
        {callStatus === "answered" && (
          <div className="mt-6 p-3 bg-green-50 rounded-lg">
            <p className="text-sm text-green-700 text-center">
              "Hey honey, just checking in on you! Everything okay? I was getting a bit worried. Are you safe?"
            </p>
            <p className="text-xs text-green-600 text-center mt-2">
              🔊 Voice message playing...
            </p>
          </div>
        )}

        {/* Emergency Note */}
        <div className="mt-4 p-2 bg-yellow-50 rounded text-center">
          <p className="text-xs text-yellow-700">
            💡 This is a simulated call for safety purposes
          </p>
        </div>

        {/* Close Button */}
        {callStatus === "ended" && (
          <div className="mt-4 text-center">
            <button
              onClick={onClose}
              className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 transition"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
} 