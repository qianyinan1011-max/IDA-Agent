"use client";

import { useState, useRef, useEffect } from "react";
import { Message, CurrentFile } from "../../types/chat";
import MessageBubble from "./MessageBubble";
import ChatInput from "./ChatInput";

interface ChatContainerProps {
  conversationId?: string | null;
  conversation?: any | null;
  onConversationUpdate?: (conversation: any) => void;
  onRefreshTrigger?: () => void;
  onNewConversation?: () => void;
}

export default function ChatContainer({ 
  conversationId, 
  conversation, 
  onConversationUpdate,
  onRefreshTrigger,
  onNewConversation
}: ChatContainerProps = {}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentFile, setCurrentFile] = useState<CurrentFile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 当对话切换时，加载对应的消息
  useEffect(() => {
    if (conversation && conversation.messages && conversation.messages.length > 0) {
      const formattedMessages: Message[] = conversation.messages.map((msg: any) => ({
        id: msg.id,
        type: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content,
        timestamp: new Date(msg.timestamp),
        code: msg.code,
        result: msg.result,
        error: msg.error,
        thinking: msg.thinking,
        chartData: msg.chart_data,
        chartDataList: msg.chart_data_list,
        file: msg.file
      }));
      setMessages(formattedMessages);
      
      // 根据对话中保存的文件信息设置文件状态
      if (conversation.currentFile) {
        // 如果有保存的文件路径信息，自动恢复文件
        if (conversation.currentFile.savedFilename && conversation.currentFile.apiPath) {
          // 尝试自动恢复文件
          restoreFileFromServer(conversation.currentFile);
        } else {
          // 旧版本数据，显示文件信息但标记为需要重新上传
          setCurrentFile({
            name: conversation.currentFile.name,
            size: conversation.currentFile.size,
            type: conversation.currentFile.type,
            file: null,
            savedFilename: conversation.currentFile.savedFilename,
            apiPath: conversation.currentFile.apiPath,
            uploadedAt: conversation.currentFile.uploadedAt
          });
        }
      } else {
        setCurrentFile(null);
      }
    } else {
      setMessages([]);
      setCurrentFile(null); // 切换到新对话时清空文件状态
    }
    
    // 清空错误状态
    setError(null);
  }, [conversation?.id]); // 改为监听conversation.id的变化

  const sendMessage = async (content: string, file?: File) => {
    if (!content.trim() && !file) return;
    if (!conversationId) return; // 确保有对话ID

    // 检查文件状态
    if (!file && currentFile && !currentFile.file) {
      // 对话中有文件信息，但没有实际文件，提示用户重新上传
      setError(`请重新上传文件 "${currentFile.name}" 或上传新文件来继续对话。`);
      return;
    }

    // 如果上传了新文件，更新当前文件状态
    if (file) {
      const newFile: CurrentFile = {
        name: file.name,
        size: file.size,
        type: file.type,
        file: file,
        // 新上传的文件，服务器路径信息将在响应中返回
        savedFilename: undefined,
        apiPath: undefined,
        uploadedAt: new Date().toISOString()
      };
      setCurrentFile(newFile);
    }

    // 添加用户消息
    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: content || `上传了文件: ${file?.name}`,
      timestamp: new Date(),
      file: file ? {
        name: file.name,
        size: file.size,
        type: file.type
      } : undefined
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("instruction", content);

      // 使用当前文件或新上传的文件
      const fileToSend = file || currentFile?.file;
      if (fileToSend) {
        formData.append("file", fileToSend);
      }

      // 根据是否有conversationId使用不同的API端点
      const apiUrl = conversationId
        ? `/api/conversations/${conversationId}/messages`
        : "/api/process";

      console.log('发送请求:', {
        apiUrl,
        conversationId,
        instruction: content,
        hasFile: !!fileToSend,
        fileName: fileToSend?.name
      });

      const response = await fetch(apiUrl, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();

        // 如果是文件相关错误，显示特殊提示
        if (errorData.requiresFile) {
          setError(errorData.error);
          return;
        }

        // 检查是否是token限制错误
        if (errorData.error_type === "token_limit" || errorData.error === "token_limit_exceeded") {
          const errorMessage: Message = {
            id: (Date.now() + 1).toString(),
            type: 'assistant',
            content: errorData.response || "不好意思，生成内容过长，请选择更优化的表述方式",
            timestamp: new Date(),
            error: "token_limit_exceeded"
          };
          setMessages(prev => [...prev, errorMessage]);
          return;
        }

        throw new Error(errorData.detail || errorData.error || "请求处理失败");
      }

      const result = await response.json();
      
      // 检查响应中是否包含token限制错误
      if (result.error_type === "token_limit" || result.error === "token_limit_exceeded") {
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'assistant',
          content: result.response || "不好意思，生成内容过长，请选择更优化的表述方式",
          timestamp: new Date(),
          error: "token_limit_exceeded"
        };
        setMessages(prev => [...prev, errorMessage]);
        return;
      }
      
      // 解析响应，提取代码、结果、思考过程和图表数据
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: result.response || result.message || "分析完成",
        timestamp: new Date(),
        code: result.code,
        result: result.result,
        error: result.error,
        thinking: result.thinking, // AI思考过程
        chartData: result.chart_data, // 图表base64数据（向后兼容）
        chartDataList: result.chart_data_list // 多个图表base64数据
      };

      setMessages(prev => [...prev, assistantMessage]);
      
      // 使用从 API 返回的对话信息来更新前端状态
      if (result.conversation && onConversationUpdate) {
        onConversationUpdate(result.conversation);

        // 如果上传了新文件，更新当前文件状态包含服务器保存的路径信息
        if (file && result.conversation.currentFile && currentFile) {
          setCurrentFile({
            ...currentFile,
            savedFilename: result.conversation.currentFile.savedFilename,
            apiPath: result.conversation.currentFile.apiPath
          });
        }

        // 触发侧边栏刷新
        if (onRefreshTrigger) {
          onRefreshTrigger();
        }
      } else if (conversation && onConversationUpdate) {
        // 向后兼容：如果 API 没有返回对话信息，使用本地更新
        const updatedConversation = {
          ...conversation,
          message_count: conversation.message_count + 2, // 用户消息 + AI回复
          updated_at: new Date().toISOString()
        };
        onConversationUpdate(updatedConversation);
        
        // 触发侧边栏刷新
        if (onRefreshTrigger) {
          onRefreshTrigger();
        }
      }
      
    } catch (err: unknown) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: "处理请求时出错",
        timestamp: new Date(),
        error: err instanceof Error ? err.message : "未知错误"
      };
      
      setMessages(prev => [...prev, errorMessage]);
      setError(err instanceof Error ? err.message : "未知错误");
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    if (conversationId && onNewConversation) {
      // 如果有对话ID，创建新对话而不是清空当前对话
      onNewConversation();
    } else {
      setMessages([]);
      setCurrentFile(null);
      setError(null);
    }
  };

  const removeCurrentFile = () => {
    setCurrentFile(null);
  };

  // 从服务器恢复文件
  const restoreFileFromServer = async (fileInfo: any) => {
    try {
      const response = await fetch(fileInfo.apiPath);
      if (response.ok) {
        const blob = await response.blob();
        const restoredFile = new File([blob], fileInfo.name, { type: fileInfo.type });
        
        setCurrentFile({
          name: fileInfo.name,
          size: fileInfo.size,
          type: fileInfo.type,
          file: restoredFile,
          savedFilename: fileInfo.savedFilename,
          apiPath: fileInfo.apiPath,
          uploadedAt: fileInfo.uploadedAt
        });
        
        // 清除之前的错误状态
        setError(null);
      } else {
        // 文件恢复失败，显示需要重新上传
        setCurrentFile({
          name: fileInfo.name,
          size: fileInfo.size,
          type: fileInfo.type,
          file: null,
          savedFilename: fileInfo.savedFilename,
          apiPath: fileInfo.apiPath,
          uploadedAt: fileInfo.uploadedAt
        });
        setError(`文件 "${fileInfo.name}" 无法自动恢复，请重新上传。`);
      }
    } catch (error) {
      console.error('恢复文件失败:', error);
      setCurrentFile({
        name: fileInfo.name,
        size: fileInfo.size,
        type: fileInfo.type,
        file: null,
        savedFilename: fileInfo.savedFilename,
        apiPath: fileInfo.apiPath,
        uploadedAt: fileInfo.uploadedAt
      });
      setError(`文件 "${fileInfo.name}" 恢复失败，请重新上传。`);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-900">
      {/* 头部 */}
      <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex-shrink-0">
        <div className="flex items-center">
          <div className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center mr-2">
            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-semibold text-gray-900 dark:text-white">数据分析助手</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {currentFile ? (
                currentFile.file ? 
                  `当前文件: ${currentFile.name}` : 
                  `文件: ${currentFile.name} (需要重新上传)`
              ) : "智能数据分析与可视化"}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          {currentFile && (
            <button
              onClick={removeCurrentFile}
              className="px-2 py-1 text-sm text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200 border border-red-300 dark:border-red-600 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20"
            >
              移除文件
            </button>
          )}
          <button
            onClick={clearChat}
            className="px-2 py-1 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            清空对话
          </button>
        </div>
      </div>

      {/* 消息列表 */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center mb-3">
              <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">欢迎使用数据分析助手</h3>
            <p className="text-base text-gray-500 dark:text-gray-400 mb-3">上传数据文件或直接输入分析需求开始对话</p>
            <div className="text-sm text-gray-400 dark:text-gray-500">
              <p>支持的功能：</p>
              <ul className="mt-2 space-y-1">
                <li>• 数据文件分析（Excel、CSV）</li>
                <li>• 自动生成图表和可视化</li>
                <li>• 数据统计和洞察</li>
                <li>• 连续对话和追问</li>
              </ul>
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))
        )}
        
        {isLoading && (
          <div className="flex justify-start">
            <div className="max-w-[80%]">
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <div className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span className="text-gray-600 dark:text-gray-400">正在分析数据...</span>
                </div>
                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  如果处理时间较长，可能是在进行复杂的数据分析或AI推理...
                </div>
                <div className="mt-1 text-xs text-gray-400 dark:text-gray-500">
                  请检查浏览器控制台查看详细日志
                </div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* 错误提示 */}
      {error && (
        <div className="mx-3 mb-2 p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex-shrink-0">
          <div className="flex items-center">
            <svg className="w-4 h-4 mr-2 text-red-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <span className="text-sm text-red-800 dark:text-red-200">{error}</span>
          </div>
        </div>
      )}

      {/* 输入区域 */}
      <div className="flex-shrink-0">
        <ChatInput 
          onSendMessage={sendMessage} 
          isLoading={isLoading}
          currentFile={currentFile}
          onRemoveFile={removeCurrentFile}
        />
      </div>
    </div>
  );
}
