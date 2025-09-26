"use client";

import { useState, useEffect } from "react";
import ConversationSidebar from "../components/ConversationSidebar";
import ChatContainer from "../components/chat/ChatContainer";
import { Conversation } from "../types";

export default function Home() {
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const createNewConversation = async () => {
    try {
      const response = await fetch("/api/conversations", {
        method: "POST",
      });
      
      if (response.ok) {
        const data = await response.json();
        setCurrentConversationId(data.id);
        setCurrentConversation({
          id: data.id,
          title: data.title,
          created_at: data.created_at,
          updated_at: data.created_at,
          message_count: 0,
          messages: []
        });
        // 触发侧边栏刷新
        setRefreshTrigger(prev => prev + 1);
      }
    } catch (error) {
      console.error("创建新对话失败:", error);
    }
  };

  const selectConversation = async (conversationId: string) => {
    try {
      const response = await fetch(`/api/conversations/${conversationId}`);
      
      if (response.ok) {
        const data = await response.json();
        
        // 检查是否为空对话（没有消息或消息数量为0）
        if (data.message_count === 0 || !data.messages || data.messages.length === 0) {
          // 自动删除空对话
          const deleteResponse = await fetch(`/api/conversations/${conversationId}`, {
            method: "DELETE",
          });
          
          if (deleteResponse.ok) {
            // 删除成功后创建新对话
            await createNewConversation();
            // 触发侧边栏刷新
            setRefreshTrigger(prev => prev + 1);
            return;
          }
        }
        
        setCurrentConversationId(conversationId);
        setCurrentConversation(data);
      }
    } catch (error) {
      console.error("加载对话失败:", error);
    }
  };

  // 初始化时创建第一个对话，并检查是否有空对话需要清理
  useEffect(() => {
    const initializeApp = async () => {
      if (!currentConversationId) {
        // 先检查是否有现有对话
        try {
          const response = await fetch("/api/conversations");
          if (response.ok) {
            const data = await response.json();
            if (data.conversations && data.conversations.length > 0) {
              // 如果有有效对话，选择第一个
              const firstConversation = data.conversations[0];
              setCurrentConversationId(firstConversation.id);
              setCurrentConversation(firstConversation);
              return;
            }
          }
        } catch (error) {
          console.error("检查现有对话失败:", error);
        }
        
        // 如果没有有效对话，创建新对话
        await createNewConversation();
      }
    };
    
    initializeApp();
  }, []);

  return (
    <div className="flex min-h-screen max-h-screen bg-white overflow-hidden">
      {/* 侧边栏 */}
      {sidebarVisible && (
        <ConversationSidebar
          currentConversationId={currentConversationId}
          onConversationSelect={selectConversation}
          onNewConversation={createNewConversation}
          refreshTrigger={refreshTrigger}
        />
      )}
      
      {/* 主聊天区域 */}
      <div className="flex-1 flex flex-col min-h-0">
        {/* 顶部工具栏 */}
        <div className="h-12 bg-white border-b border-gray-200 flex items-center justify-between px-4 flex-shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSidebarVisible(!sidebarVisible)}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              title={sidebarVisible ? "隐藏侧边栏" : "显示侧边栏"}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-semibold text-gray-900 truncate">
                {currentConversation?.title || "数据分析助手"}
              </h1>
              {currentConversation?.currentFile && (
                <div className="flex items-center mt-1 text-sm text-gray-500">
                  <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                  </svg>
                  <span className="truncate">
                    关联文件: {currentConversation.currentFile.name}
                  </span>
                </div>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {/* 新建对话按钮已移至侧边栏 */}
          </div>
        </div>
        
        {/* 聊天容器 */}
        <div className="flex-1 overflow-hidden min-h-0">
          <ChatContainer 
            conversationId={currentConversationId}
            conversation={currentConversation}
            onConversationUpdate={setCurrentConversation}
            onRefreshTrigger={() => setRefreshTrigger(prev => prev + 1)}
            onNewConversation={createNewConversation}
          />
        </div>
      </div>
    </div>
  );
}
