"use client";

import { Message } from "@/types/chat";
import { useState } from "react";

interface MessageBubbleProps {
  message: Message;
}

export default function MessageBubble({ message }: MessageBubbleProps) {
  const [showCode, setShowCode] = useState(false);

  const formatTimestamp = (date: Date) => {
    return date.toLocaleTimeString('zh-CN', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch (err) {
      console.error('复制失败:', err);
    }
  };

  const downloadChart = (chartData: string, filename: string = 'chart.png') => {
    try {
      // 创建下载链接
      const link = document.createElement('a');
      link.href = chartData;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('下载失败:', err);
    }
  };

  return (
    <div className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className={`max-w-[80%] ${message.type === 'user' ? 'order-2' : 'order-1'}`}>
        {/* 消息头部 */}
        <div className={`flex items-center mb-2 ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
          <div className={`text-xs text-gray-500 ${message.type === 'user' ? 'order-2' : 'order-1'}`}>
            {message.type === 'user' ? '你' : '数据分析助手'}
          </div>
          <div className={`text-xs text-gray-400 mx-2 ${message.type === 'user' ? 'order-1' : 'order-2'}`}>
            {formatTimestamp(message.timestamp)}
          </div>
        </div>

        {/* 消息内容 */}
        <div className={`rounded-lg p-3 ${
          message.type === 'user' 
            ? 'bg-blue-500 text-white' 
            : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
        }`}>
          {/* 文件信息 */}
          {message.file && (
            <div className="mb-3 p-2 bg-gray-100 dark:bg-gray-700 rounded text-sm">
              <div className="flex items-center">
                <svg className="w-4 h-4 mr-2 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                </svg>
                <span className="font-medium">{message.file.name}</span>
                <span className="text-gray-500 ml-2">({(message.file.size / 1024).toFixed(1)} KB)</span>
              </div>
            </div>
          )}

          {/* AI思考过程 */}
          {message.thinking && (
            <div className="mb-3 p-2 bg-gray-100 dark:bg-gray-700 rounded text-xs text-gray-500 dark:text-gray-400">
              <div className="flex items-center mb-1">
                <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" clipRule="evenodd" />
                </svg>
                <span className="font-medium">思考过程</span>
              </div>
              <div className="whitespace-pre-wrap text-sm break-words overflow-wrap-anywhere">{message.thinking}</div>
            </div>
          )}

          {/* 主要内容 */}
          <div className="whitespace-pre-wrap text-base leading-relaxed break-words overflow-wrap-anywhere">{message.content}</div>

          {/* 代码块 */}
          {message.code && (
            <div className="mt-3">
              <div className="flex items-center justify-between mb-2">
                <button
                  onClick={() => setShowCode(!showCode)}
                  className="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 flex items-center"
                >
                  <svg className={`w-4 h-4 mr-1 transition-transform ${showCode ? 'rotate-90' : ''}`} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                  {showCode ? '隐藏代码' : '显示代码'}
                </button>
                <button
                  onClick={() => copyToClipboard(message.code || '')}
                  className="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                >
                  复制代码
                </button>
              </div>
              
              {showCode && (
                <div className="bg-gray-900 text-gray-100 p-3 rounded-lg overflow-x-auto">
                  <pre className="text-sm font-mono">
                    <code>{message.code}</code>
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* 执行结果 */}
          {message.result && (
            <div className="mt-3 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <div className="flex items-center mb-2">
                <svg className="w-4 h-4 mr-2 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="text-sm font-medium text-green-800 dark:text-green-200">执行结果</span>
              </div>
              <div className="text-base text-green-700 dark:text-green-300 whitespace-pre-wrap break-words overflow-wrap-anywhere">
                {message.result}
              </div>
            </div>
          )}

          {/* 图表显示 - 支持多个图表 */}
          {(message.chartData || (message.chartDataList && message.chartDataList.length > 0)) && (
            <div className="mt-3 space-y-4">
              {/* 如果有多个图表，显示所有图表 */}
              {message.chartDataList && message.chartDataList.length > 0 ? (
                message.chartDataList.map((chartData, index) => (
                  <div key={index} className="p-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center">
                        <svg className="w-4 h-4 mr-2 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11.707 4.707a1 1 0 00-1.414-1.414L10 9.586 8.707 8.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <span className="text-sm font-medium text-gray-800 dark:text-gray-200">图表 {index + 1}</span>
                      </div>
                      <button
                        onClick={() => downloadChart(chartData, `chart_${index + 1}_${Date.now()}.png`)}
                        className="px-2 py-1 text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200 border border-blue-300 dark:border-blue-600 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                      >
                        <svg className="w-3 h-3 mr-1 inline" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                        下载
                      </button>
                    </div>
                    <div className="flex justify-center">
                      <img 
                        src={chartData} 
                        alt={`生成的图表 ${index + 1}`} 
                        className="max-w-full h-auto rounded border border-gray-300 dark:border-gray-600 shadow-sm"
                        style={{ maxHeight: '400px' }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                /* 向后兼容：显示单个图表 */
                message.chartData && (
                  <div className="p-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center">
                        <svg className="w-4 h-4 mr-2 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11.707 4.707a1 1 0 00-1.414-1.414L10 9.586 8.707 8.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <span className="text-sm font-medium text-gray-800 dark:text-gray-200">生成图表</span>
                      </div>
                      <button
                        onClick={() => downloadChart(message.chartData!, `chart_${Date.now()}.png`)}
                        className="px-2 py-1 text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200 border border-blue-300 dark:border-blue-600 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                      >
                        <svg className="w-3 h-3 mr-1 inline" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                        下载
                      </button>
                    </div>
                    <div className="flex justify-center">
                      <img 
                        src={message.chartData} 
                        alt="生成的图表" 
                        className="max-w-full h-auto rounded border border-gray-300 dark:border-gray-600 shadow-sm"
                        style={{ maxHeight: '400px' }}
                      />
                    </div>
                  </div>
                )
              )}
            </div>
          )}

          {/* 错误信息 */}
          {message.error && (
            <div className={`mt-3 p-3 border rounded-lg ${
              message.error === 'token_limit_exceeded' 
                ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800'
                : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
            }`}>
              <div className="flex items-center mb-2">
                <svg className={`w-4 h-4 mr-2 ${
                  message.error === 'token_limit_exceeded' 
                    ? 'text-yellow-600' 
                    : 'text-red-600'
                }`} fill="currentColor" viewBox="0 0 20 20">
                  {message.error === 'token_limit_exceeded' ? (
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  ) : (
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  )}
                </svg>
                <span className={`text-sm font-medium ${
                  message.error === 'token_limit_exceeded' 
                    ? 'text-yellow-800 dark:text-yellow-200' 
                    : 'text-red-800 dark:text-red-200'
                }`}>
                  {message.error === 'token_limit_exceeded' ? '内容长度提醒' : '执行错误'}
                </span>
              </div>
              <div className={`text-base whitespace-pre-wrap break-words overflow-wrap-anywhere ${
                message.error === 'token_limit_exceeded' 
                  ? 'text-yellow-700 dark:text-yellow-300' 
                  : 'text-red-700 dark:text-red-300'
              }`}>
                {message.error === 'token_limit_exceeded' 
                  ? message.content 
                  : message.error}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
