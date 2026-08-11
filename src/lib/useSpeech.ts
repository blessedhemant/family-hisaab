import { useState, useEffect, useRef } from 'react';
import { ExpenseCategory } from '../types';

export function useSpeechRecognition() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isSupported, setIsSupported] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      setIsSupported(true);
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'hi-IN'; // Default Hindi/English speech model

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        setTranscript(currentTranscript);
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } else {
      setIsSupported(false);
    }
  }, []);

  const startListening = (lang: string = 'hi-IN') => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.lang = lang;
        setTranscript('');
        recognitionRef.current.start();
      } catch (err) {
        console.warn('Speech recognition start failed:', err);
      }
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (err) {
        console.warn('Speech recognition stop failed:', err);
      }
    }
  };

  return {
    isListening,
    transcript,
    isSupported,
    startListening,
    stopListening,
    setTranscript
  };
}

// Smart Voice Parsing: parse speech text to extract Amount & Expense Category
export function parseVoiceInput(text: string): { amount?: number; category?: ExpenseCategory; notes?: string } {
  const lower = text.toLowerCase().trim();
  let amount: number | undefined;
  let category: ExpenseCategory | undefined;

  // Extract digits or numbers in text
  const numMatch = lower.match(/(\d+)/);
  if (numMatch) {
    amount = parseInt(numMatch[1], 10);
  }

  // Detect Categories
  if (lower.includes('doodh') || lower.includes('milk') || lower.includes('दूध')) {
    category = 'doodh';
  } else if (lower.includes('sabzi') || lower.includes('subzi') || lower.includes('veggie') || lower.includes('vegetable') || lower.includes('सब्जी')) {
    category = 'sabzi';
  } else if (lower.includes('kirana') || lower.includes('ration') || lower.includes('grocery') || lower.includes('किराना') || lower.includes('राशन')) {
    category = 'kirana';
  } else if (lower.includes('dawai') || lower.includes('medicine') || lower.includes('dawa') || lower.includes('दवाई') || lower.includes('दवा')) {
    category = 'dawai';
  } else if (lower.includes('dhobi') || lower.includes('maid') || lower.includes('safai') || lower.includes('nai') || lower.includes('कपडे')) {
    category = 'dhobi';
  } else if (lower.includes('bijli') || lower.includes('bill') || lower.includes('light') || lower.includes('utility') || lower.includes('बिजली')) {
    category = 'utility';
  }

  return {
    amount,
    category,
    notes: text
  };
}
