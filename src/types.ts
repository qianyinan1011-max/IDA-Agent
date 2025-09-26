export interface Chart {
  type: 'bar' | 'line';
  data: {
    labels: string[];
    values: number[];
  };
}

// 对话历史相关类型
export interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  message_count: number;
  messages?: Message[];
  currentFile?: {
    name: string;
    size: number;
    type: string;
    uploadedAt: string; // 文件上传时间
  };
}

export interface Message {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  code?: string;
  result?: string;
  error?: string;
  thinking?: string;
  chartData?: string;
  chartDataList?: string[];
  file?: {
    name: string;
    size: number;
    type: string;
  };
}

export interface CurrentFile {
  name: string;
  size: number;
  type: string;
  file: File;
}