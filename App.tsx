
import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { Language, Message, EquipmentType, KnowledgeFile, User, EquipmentCategory } from './types';
import { translations } from './constants';
import { ControlPanel } from './components/ControlPanel';
import { ChatWindow } from './components/ChatWindow';
import { Header } from './components/Header';
import { KnowledgeBase } from './components/KnowledgeBase';
import { generateSolution } from './services/geminiService';

// FIX: Add a global declaration for window.google to fix TypeScript errors.
declare global {
  interface Window {
    google: any;
  }
}

const GOOGLE_CLIENT_ID = 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com';

// A simple JWT decoder
function decodeJwt(token: string) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error("Failed to decode JWT", error);
    return null;
  }
}


const App: React.FC = () => {
  const [language, setLanguage] = useState<Language>('en');
  const [faultCode, setFaultCode] = useState<string>('');
  const [equipmentType, setEquipmentType] = useState<EquipmentType>('');
  const [equipmentModel, setEquipmentModel] = useState<string>('');
  const [files, setFiles] = useState<File[]>([]);
  const [additionalText, setAdditionalText] = useState<string>('');
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [knowledgeFiles, setKnowledgeFiles] = useState<KnowledgeFile[]>([]);
  const [selectedFileIds, setSelectedFileIds] = useState<Set<string>>(new Set());

  const [user, setUser] = useState<User | null>(null);
  const [welcomeMessage, setWelcomeMessage] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // FIX: Cast translations for the selected language to an object to resolve type errors.
  // The `Translations` type is too broad, but we know `en` and `ar` are objects.
  const t = translations[language] as { [key: string]: string };

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);
  
  // --- Auth Effects ---
  const handleCredentialResponse = useCallback((response: any) => {
    const idToken = response.credential;
    const decodedToken = decodeJwt(idToken);
    if (decodedToken) {
      const userData: User = {
        name: decodedToken.name,
        email: decodedToken.email,
        picture: decodedToken.picture,
      };
      setUser(userData);
      localStorage.setItem('user', JSON.stringify(userData));
      
      const currentTranslations = translations[language] as { [key: string]: string };
      setWelcomeMessage(`${currentTranslations.welcome}, ${userData.name}!`);
    }
  }, [language]);

  useEffect(() => {
    // Check for stored user on mount
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }

    if (GOOGLE_CLIENT_ID === 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com') {
        const currentTranslations = translations[language] as { [key: string]: string };
        setAuthError(currentTranslations.auth_error_google_client_id);
        return;
    }
    setAuthError(null);


    // Initialize Google Sign-In
    if (window.google) {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredentialResponse
      });
      
      // Render the button, but only if the user is not logged in
      if (!storedUser) {
        const signInButton = document.getElementById('google-signin-button');
        if (signInButton) {
            window.google.accounts.id.renderButton(
              signInButton,
              { theme: 'outline', size: 'large', type: 'standard', text: 'signin_with' }
            );
        }
      }
      
      window.google.accounts.id.prompt();
    }
  }, [handleCredentialResponse, language]);

  const handleSignOut = () => {
    setUser(null);
    localStorage.removeItem('user');
    if (window.google) {
      window.google.accounts.id.disableAutoSelect();
    }
    // We need to re-render the button after sign out
    setTimeout(() => {
      if (window.google && !authError && document.getElementById('google-signin-button')) {
          window.google.accounts.id.renderButton(
              document.getElementById('google-signin-button')!,
              { theme: 'outline', size: 'large', type: 'standard', text: 'signin_with' }
          );
      }
    }, 100);
  };
  // --- End Auth Effects ---
  
  useEffect(() => {
    if (welcomeMessage) {
        const timer = setTimeout(() => {
            setWelcomeMessage(null);
        }, 5000); // Auto-dismiss after 5 seconds
        return () => clearTimeout(timer);
    }
  }, [welcomeMessage]);


  useEffect(() => {
    try {
        const storedFiles = localStorage.getItem('knowledgeBaseFiles');
        if (storedFiles) {
            setKnowledgeFiles(JSON.parse(storedFiles));
        }
    } catch (error) {
        console.error("Failed to load knowledge base files from localStorage", error);
        setError("Failed to load saved files.");
    }
  }, []);

  const addFiles = useCallback((newFiles: File[]) => {
    setFiles(prevFiles => [...prevFiles, ...newFiles]);
  }, []);

  const removeFile = useCallback((fileNameToRemove: string) => {
    setFiles(prevFiles => prevFiles.filter(file => file.name !== fileNameToRemove));
  }, []);

  const addKnowledgeFiles = useCallback(async (newFiles: File[], category: EquipmentCategory) => {
    const knowledgeFilePromises = newFiles.map(async (file): Promise<KnowledgeFile> => {
        const fileData = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
            reader.onerror = (error) => reject(error);
            reader.readAsDataURL(file);
        });

        return {
            id: `${file.name}-${Date.now()}`, // simple unique id
            name: file.name,
            mimeType: file.type,
            data: fileData,
            category: category
        };
    });

    try {
        const newKnowledgeFiles = await Promise.all(knowledgeFilePromises);
        setKnowledgeFiles(prev => {
            const updatedFiles = [...prev, ...newKnowledgeFiles];
            localStorage.setItem('knowledgeBaseFiles', JSON.stringify(updatedFiles));
            return updatedFiles;
        });
    } catch (error) {
        console.error("Failed to read files for knowledge base", error);
        setError((translations[language] as { [key: string]: string }).failed_add_knowledge_files);
    }
  }, [language]);

  const toggleFileSelection = (fileId: string) => {
      setSelectedFileIds(prev => {
          const newSet = new Set(prev);
          if (newSet.has(fileId)) {
              newSet.delete(fileId);
          } else {
              newSet.add(fileId);
          }
          return newSet;
      });
  };

  const handleDiagnose = async () => {
    if (!faultCode && !additionalText && files.length === 0 && selectedFileIds.size === 0) {
      setError(t.error_no_input);
      return;
    }

    setIsLoading(true);
    setError(null);

    const allSelectedKnowledgeFiles = knowledgeFiles.filter(kf => selectedFileIds.has(kf.id));

    let knowledgeFilesForAI = allSelectedKnowledgeFiles;
    // If an equipment type is selected, filter the knowledge files to match that type.
    if (equipmentType) {
        knowledgeFilesForAI = allSelectedKnowledgeFiles.filter(kf => kf.category === equipmentType);
    }
    
    const knowledgeFilesMessagePart = () => {
        if (knowledgeFilesForAI.length === 0) return null;
        
        let title = t.attached_knowledge_files;
        if (equipmentType && t[equipmentType]) {
            title += ` (${t[equipmentType]})`;
        }
        return `${title}: ${knowledgeFilesForAI.map(f => f.name).join(', ')}`;
    };

    const userMessageContent = [
      `${t.fault_code}: ${faultCode || t.not_provided}`,
      `${t.equipment_type}: ${equipmentType || t.not_provided}`,
      `${t.equipment_model}: ${equipmentModel || t.not_provided}`,
      `${t.additional_info}: ${additionalText || t.not_provided}`,
      files.length > 0 ? `${t.attached_files}: ${files.map(f => f.name).join(', ')}` : null,
      knowledgeFilesMessagePart(),
    ].filter(Boolean).join('\n');


    const newUserMessage: Message = {
      role: 'user',
      text: userMessageContent,
    };

    setMessages(prev => [...prev, newUserMessage]);

    try {
      const responseText = await generateSolution({
        faultCode,
        equipmentType,
        equipmentModel,
        files,
        additionalText,
        language,
        knowledgeFiles: knowledgeFilesForAI,
      });

      const modelMessage: Message = {
        role: 'model',
        text: responseText,
      };
      setMessages(prev => [...prev, modelMessage]);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(errorMessage);
       const modelErrorMessage: Message = {
        role: 'model',
        text: `${t.error_api} ${errorMessage}`,
      };
      setMessages(prev => [...prev, modelErrorMessage]);
    } finally {
      setIsLoading(false);
      // clear inputs
      setFaultCode('');
      setEquipmentType('');
      setEquipmentModel('');
      setFiles([]);
      setAdditionalText('');
    }
  };


  return (
    <div className="bg-base-bg text-text-primary min-h-screen font-sans flex flex-col">
      <Header 
        language={language} 
        setLanguage={setLanguage} 
        t={t} 
        user={user}
        onSignOut={handleSignOut}
        authError={authError}
      />
      <main className="container mx-auto p-4 md:p-6 flex flex-col gap-8 flex-grow">
        <ControlPanel
          t={t}
          faultCode={faultCode}
          setFaultCode={setFaultCode}
          equipmentType={equipmentType}
          setEquipmentType={setEquipmentType}
          equipmentModel={equipmentModel}
          setEquipmentModel={setEquipmentModel}
          files={files}
          addFiles={addFiles}
          removeFile={removeFile}
          additionalText={additionalText}
          setAdditionalText={setAdditionalText}
          onDiagnose={handleDiagnose}
          isLoading={isLoading}
        />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7">
                <ChatWindow messages={messages} isLoading={isLoading} t={t} />
            </div>
            <div className="lg:col-span-5">
                <KnowledgeBase 
                    t={t}
                    knowledgeFiles={knowledgeFiles}
                    selectedFileIds={selectedFileIds}
                    onToggleSelect={toggleFileSelection}
                    onAddFiles={addKnowledgeFiles}
                />
            </div>
        </div>
      </main>
      {welcomeMessage && (
        <div className="fixed top-20 right-4 bg-secondary text-white p-4 rounded-lg shadow-lg z-50">
          <p>{welcomeMessage}</p>
          <button onClick={() => setWelcomeMessage(null)} className="absolute top-1 right-2 font-bold">X</button>
        </div>
      )}
      {error && (
        <div className="fixed bottom-4 right-4 bg-red-500 text-white p-4 rounded-lg shadow-lg z-50">
          <p>{error}</p>
          <button onClick={() => setError(null)} className="absolute top-1 right-2 font-bold">X</button>
        </div>
      )}
      <footer className="text-center py-4 text-xs text-text-secondary">
          <p dangerouslySetInnerHTML={{ __html: t.footer_support_message }} />
      </footer>
    </div>
  );
};

export default App;