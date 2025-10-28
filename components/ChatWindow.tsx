
import React, { useEffect, useRef } from 'react';
import type { Message, Translations } from '../types';

interface ChatWindowProps {
  messages: Message[];
  isLoading: boolean;
  t: Translations;
}

const ChatMessage: React.FC<{ message: Message; t: Translations }> = ({ message, t }) => {
  const isUser = message.role === 'user';
  const bgColor = isUser ? 'bg-secondary' : 'bg-surface-bg';
  const align = isUser ? 'self-end' : 'self-start';
  const textAlign = isUser ? 'text-right' : 'text-left';
  const name = isUser ? t.user : t.model;
  
  const formattedText = message.text.split('\n').map((line, index) => (
    <React.Fragment key={index}>
      {line}
      <br />
    </React.Fragment>
  ));

  return (
    <div className={`w-full max-w-2xl flex flex-col ${align} my-2`}>
      <span className={`text-xs text-text-secondary px-1 ${textAlign}`}>{name as string}</span>
      <div className={`p-4 rounded-lg ${bgColor} text-text-primary whitespace-pre-wrap`}>
        {formattedText}
      </div>
    </div>
  );
};


export const ChatWindow: React.FC<ChatWindowProps> = ({ messages, isLoading, t }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  return (
    <div className="bg-surface-bg p-4 md:p-6 rounded-lg shadow-lg h-[75vh] flex flex-col">
      {messages.length === 0 && !isLoading ? (
        <div className="flex flex-col items-center justify-center h-full text-center">
          <WrenchScrewdriverIconLarge />
          <h2 className="mt-6 text-xl font-semibold text-text-primary">{t.chat_welcome_title as string}</h2>
          <p className="mt-2 max-w-md text-text-secondary">{t.chat_welcome_desc as string}</p>
        </div>
      ) : (
        <div className="flex-grow overflow-y-auto pr-2">
          {messages.map((msg, index) => (
            <ChatMessage key={index} message={msg} t={t} />
          ))}
          {isLoading && (
            <div className="flex items-center space-x-2 rtl:space-x-reverse self-start my-2">
                <div className="p-4 rounded-lg bg-surface-bg">
                    <div className="flex items-center justify-center space-x-2">
                        <div className="w-2 h-2 rounded-full bg-primary animate-pulse"></div>
                        <div className="w-2 h-2 rounded-full bg-primary animate-pulse [animation-delay:0.2s]"></div>
                        <div className="w-2 h-2 rounded-full bg-primary animate-pulse [animation-delay:0.4s]"></div>
                    </div>
                </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      )}
    </div>
  );
};

const WrenchScrewdriverIconLarge: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 text-primary/50">
        <path strokeLinecap="round" strokeLinejoin="round" d="M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.664 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 1 1-3.586-3.586l6.837-5.63m5.108-.233c.55-.162 1.163-.188 1.743-.14a4.5 4.5 0 0 0 4.486-6.336l-3.276 3.277a3.004 3.004 0 0 1-4.243-4.243l3.275-3.275a4.5 4.5 0 0 0-6.336 4.486c.046.58.143 1.163.304 1.743m-4.5 2.06-2.06-2.06a4.5 4.5 0 0 0-6.336 6.336l2.06 2.06a4.5 4.5 0 0 0 6.336-6.336Z" />
    </svg>
);
