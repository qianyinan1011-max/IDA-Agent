import { NextRequest, NextResponse } from 'next/server';

// Python后端API地址
const PYTHON_API_URL = 'http://127.0.0.1:8000/api/process';

// 确保运行在 Node.js 环境（不是 Edge），以完整支持 FormData 文件转发
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const instruction = formData.get('instruction') as string;
    const file = formData.get('file') as File | null;
    
    if (!instruction) {
      return NextResponse.json({ error: '指令不能为空' }, { status: 400 });
    }
    
    // 创建新的FormData对象发送到Python后端
    const newFormData = new FormData();
    newFormData.append('instruction', instruction);
    
    // 如果有文件，处理文件
    if (file) {
      // 显式把文件转为二进制 Blob，并保留原始文件名与类型，避免在中转时丢失内容
      const arrayBuffer = await file.arrayBuffer();
      const blob = new Blob([arrayBuffer], { type: file.type || 'application/octet-stream' });
      newFormData.append('file', blob, file.name || 'upload');
    }
    
    // 发送请求到Python后端
    const response = await fetch(PYTHON_API_URL, {
      method: 'POST',
      body: newFormData,
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json({ error: `Python后端错误: ${errorText}` }, { status: response.status });
    }
    
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('处理请求时出错:', error);
    return NextResponse.json({ error: `处理请求时出错: ${error}` }, { status: 500 });
  }
}