import { useState, useEffect, useRef } from 'react'
import { URL } from './constants'
import Answer from './components/Answer'

function App() {
  const [input, setInput] = useState('')
  const [chatSessions, setChatSessions] = useState([])
  const [currentChatId, setCurrentChatId] = useState(null)
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    const savedChats = localStorage.getItem('gemini_chat_sessions')
    if (savedChats) {
      try {
        const parsedChats = JSON.parse(savedChats)
        setChatSessions(parsedChats)
        if (parsedChats.length > 0) {
          setCurrentChatId(parsedChats[0].id)
        } else {
          createNewChat()
        }
      } catch (error) {
        console.error("Failed to load chats from storage:", error)
        createNewChat()
      }
    } else {
      createNewChat()
    }
  }, [])

  useEffect(() => {
    if (chatSessions.length > 0) {
      localStorage.setItem('gemini_chat_sessions', JSON.stringify(chatSessions))
    }
  }, [chatSessions])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatSessions, currentChatId, loading])

  const createNewChat = () => {
    const newChat = {
      id: Date.now().toString(),
      title: "New Chat",
      messages: []
    }
    setChatSessions(prev => [newChat, ...prev])
    setCurrentChatId(newChat.id)
    setInput('')
  }

  const askQuestion = async () => {
    if (!input.trim()) return

    const question = input
    setInput('')
    setLoading(true)

    setChatSessions(prev => prev.map(chat => {
      if (chat.id === currentChatId) {
        const updatedMessages = [...chat.messages, { role: "user", text: question }]
        let updatedTitle = chat.title
        if (chat.messages.length === 0) {
          updatedTitle = question.slice(0, 20) + (question.length > 20 ? "..." : "")
        }
        return { ...chat, title: updatedTitle, messages: updatedMessages }
      }
      return chat
    }))

    const payload = {
      "contents": [{
        "parts": [{ "text": question }]
      }]
    }

    try {
      let response = await fetch(URL, {
        method: "POST",
        body: JSON.stringify(payload)
      })
      response = await response.json()


      let dataString = response.candidates?.[0]?.content?.parts?.[0]?.text || "Sorry, I couldn't understand that.";

      const formattedResponse = dataString.split("* ").map((item) => item.trim());

      setChatSessions(prev => prev.map(chat => {
        if (chat.id === currentChatId) {
          return {
            ...chat,
            messages: [...chat.messages, { role: "ai", text: formattedResponse }]
          }
        }
        return chat
      }))
    } catch (error) {
      console.error("API Error:", error)
      setChatSessions(prev => prev.map(chat => {
        if (chat.id === currentChatId) {
          return {
            ...chat,
            messages: [...chat.messages, { role: "ai", text: ["Error: Could not connect to Gemini API."] }]
          }
        }
        return chat
      }))
    } finally {
      setLoading(false)
    }
  }

  const deleteChat = (e, chatId) => {
    e.stopPropagation()
    const updatedChats = chatSessions.filter(chat => chat.id !== chatId)
    setChatSessions(updatedChats)

    if (chatId === currentChatId) {
      if (updatedChats.length > 0) {
        setCurrentChatId(updatedChats[0].id)
      } else {
        createNewChat()
      }
    }
  }

  const activeChat = chatSessions.find(c => c.id === currentChatId)

  return (
    <div className='flex h-screen bg-[#131314] text-white font-sans overflow-hidden'>

      {/* SIDEBAR */}
      <div className='w-64 bg-[#1E1F20] flex flex-col border-r border-gray-800 hidden md:flex'>
        <div className='p-4'>
          <button
            onClick={createNewChat}
            className='flex items-center gap-2 bg-[#282A2C] hover:bg-[#37393B] text-sm text-[#E3E3E3] py-2.5 px-4 rounded-full transition-colors w-fit mb-4 cursor-pointer font-medium select-none'
          >
            <span className="text-xl">+</span> New Chat
          </button>
        </div>

        <div className='flex-1 overflow-y-auto custom-scrollbar px-2'>
          <div className='text-xs font-medium text-gray-400 px-4 mb-2'>Recent</div>
          {chatSessions.map(chat => (
            <div
              key={chat.id}
              onClick={() => setCurrentChatId(chat.id)}
              className={`group flex items-center justify-between gap-3 p-2.5 rounded-full cursor-pointer text-sm mb-1 transition-colors pr-4
                ${currentChatId === chat.id ? 'bg-[#004A77] text-[#C3E7FF]' : 'hover:bg-[#282A2C] text-gray-300'}`}
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="min-w-4">💬</div>
                <div className='truncate'>{chat.title}</div>
              </div>

              <button
                onClick={(e) => deleteChat(e, chat.id)}
                className={`opacity-0 group-hover:opacity-100 p-1 hover:bg-white/10 rounded-full transition-all
                  ${currentChatId === chat.id ? 'text-[#C3E7FF]' : 'text-gray-400 hover:text-white'}`}
                title="Delete chat"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                  <path fillRule="evenodd" d="M16.5 4.478v.227a48.816 48.816 0 0 1 3.878.512.75.75 0 1 1-.256 1.478l-.209-.035-1.005 13.07a3 3 0 0 1-2.991 2.77H8.084a3 3 0 0 1-2.991-2.77L4.087 6.66l-.209.035a.75.75 0 0 1-.256-1.478A48.567 48.567 0 0 1 7.5 4.705v-.227c0-1.564 1.213-2.9 2.816-2.951a52.662 52.662 0 0 1 3.369 0c1.603.051 2.815 1.387 2.815 2.951Zm-6.136-1.452a51.196 51.196 0 0 1 3.273 0C14.39 3.05 15 3.684 15 4.478v.113a49.488 49.488 0 0 0-6 0v-.113c0-.794.609-1.428 1.364-1.452Zm-3.553 3.763 6.666 7.496-1.489 6.602a.75.75 0 1 1-1.465-.33l1.102-4.885-5.27-5.928a.75.75 0 0 1 1.118-.994L12.5 14.15l-1.332-1.498-5.334-5.996a.75.75 0 0 1 1.077-.958l5.334 5.996 5.334-5.996a.75.75 0 0 1 1.077.958l-5.334 5.996 1.332 1.498.056.063.456 2.023 1.02-13.255A47.34 47.34 0 0 0 12 5.25a47.34 47.34 0 0 0-4.184.238Z" clipRule="evenodd" />
                  <path d="M16.5 4.478v.227a48.816 48.816 0 0 1 3.878.512.75.75 0 1 1-.256 1.478l-.209-.035-1.005 13.07a3 3 0 0 1-2.991 2.77H8.084a3 3 0 0 1-2.991-2.77L4.087 6.66l-.209.035a.75.75 0 0 1-.256-1.478A48.567 48.567 0 0 1 7.5 4.705v-.227c0-1.564 1.213-2.9 2.816-2.951a52.662 52.662 0 0 1 3.369 0c1.603.051 2.815 1.387 2.815 2.951Zm-6.136-1.452a51.196 51.196 0 0 1 3.273 0C14.39 3.05 15 3.684 15 4.478v.113a49.488 49.488 0 0 0-6 0v-.113c0-.794.609-1.428 1.364-1.452Z" />
                </svg>
              </button>
            </div>
          ))}
        </div>

        {/* User Profile / Settings Mockup */}
        <div className='p-4 border-t border-gray-700 mt-auto'>
          <div className='flex items-center gap-2 text-sm text-gray-400'>
            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">U</div>
            <div>User</div>
          </div>
        </div>
      </div>

      {/* MAIN CHAT AREA */}
      <div className='flex-1 flex flex-col relative'>

        {/* Top Bar (Mobile/Header) */}
        <div className='h-16 flex items-center justify-between px-6'>
          <div className='text-xl font-medium text-gray-200'>Gemini Clone</div>
        </div>

        {/* Chat History */}
        <div className='flex-1 overflow-y-auto custom-scrollbar p-4 md:p-10 pb-36'>
          <div className='max-w-3xl mx-auto flex flex-col gap-6'>
            {activeChat?.messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-64 text-center opacity-50">
                <div className="text-4xl mb-4">✨</div>
                <div className="text-2xl font-medium">Hello, User</div>
                <div className="text-lg">How can I help you today?</div>
              </div>
            )}

            {activeChat?.messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'ai' && (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-red-500 flex-shrink-0 mr-4 mt-1 animate-pulse-slow"></div>
                )}

                <div className={`max-w-[80%] ${msg.role === 'user'
                  ? 'bg-[#282A2C] text-white rounded-[20px] rounded-br-[4px] px-5 py-3'
                  : 'text-gray-100 w-full'
                  }`}>
                  {msg.role === 'user' ? (
                    msg.text
                  ) : (
                    <div className="space-y-2 leading-7">
                      {msg.text.map((line, lineIdx) => (
                        <Answer key={lineIdx} ans={line} totalResult={msg.text.length} index={lineIdx} type="a" />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Loading Indicator */}
            {loading && (
              <div className="flex justify-start">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-red-500 flex-shrink-0 mr-4"></div>
                <div className="flex items-center gap-1 mt-2">
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className='absolute bottom-0 left-0 w-full bg-[#131314] pt-4 pb-6 px-4'>
          <div className='max-w-3xl mx-auto relative'>
            <div className={`bg-[#1E1F20] rounded-full border border-gray-700 flex items-center px-2 py-2 focus-within:bg-[#282A2C] focus-within:border-gray-500 transition-colors ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !loading && askQuestion()}
                placeholder="Enter a prompt here"
                disabled={loading}
                className='flex-1 bg-transparent border-none outline-none text-white px-4 placeholder-gray-400'
              />
              <button
                onClick={askQuestion}
                disabled={!input.trim() || loading}
                className={`p-2 rounded-full transition-colors ${input.trim() && !loading ? 'bg-white text-black hover:bg-gray-200 cursor-pointer' : 'bg-gray-700 text-gray-500 cursor-default'}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                  <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                </svg>
              </button>
            </div>
            <div className="text-center text-xs text-gray-500 mt-2">
              Gemini may display inaccurate info, including about people, so double-check its responses.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App