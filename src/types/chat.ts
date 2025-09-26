export interface Message {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  code?: string;
  result?: string;
  error?: string;
  thinking?: string; // AI思考过程
  chartData?: string; // 图表base64数据（向后兼容）
  chartDataList?: string[]; // 多个图表base64数据
  executionResult?: string; // 代码执行结果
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
  file: File | null; // 文件对象，可能为null（从历史对话恢复时）
  savedFilename?: string; // 保存到服务器的文件名
  apiPath?: string; // API访问路径
  uploadedAt?: string; // 上传时间
}

export interface ChatState {
  messages: Message[];
  currentFile: CurrentFile | null; // 当前对话基于的文件
  isLoading: boolean;
  error: string | null;
}
