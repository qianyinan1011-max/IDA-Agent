import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir, readFile } from 'fs/promises';
import { join } from 'path';

// 文件管理的存储，使用简单的JSON文件
const getFilesDataPath = () => join(process.cwd(), 'data', 'files_management.json');

// 读取文件管理数据
const readFilesData = async () => {
  try {
    const dataPath = getFilesDataPath();
    const data = await readFile(dataPath, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    return { files: [] }; // 如果文件不存在，返回空数组
  }
};

// 保存文件管理数据
const saveFilesData = async (data: any) => {
  try {
    const dataPath = getFilesDataPath();
    const dataDir = join(process.cwd(), 'data');
    await mkdir(dataDir, { recursive: true });
    await writeFile(dataPath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error('保存文件管理数据失败:', error);
  }
};

// 获取所有文件列表
export async function GET() {
  try {
    const filesData = await readFilesData();
    return NextResponse.json({
      success: true,
      files: filesData.files || []
    });
  } catch (error) {
    console.error('获取文件列表失败:', error);
    return NextResponse.json(
      { error: '获取文件列表失败' },
      { status: 500 }
    );
  }
}

// 文件上传API
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: '没有文件上传' }, { status: 400 });
    }

    // 生成唯一的文件名以避免冲突
    const fileExtension = file.name.split('.').pop();
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    const uniqueFilename = `${timestamp}_${randomSuffix}.${fileExtension}`;
    
    // 创建上传目录（如果不存在）
    const uploadDir = join(process.cwd(), 'public', 'uploads');
    try {
      await mkdir(uploadDir, { recursive: true });
    } catch (error) {
      // 目录已存在，忽略错误
    }

    // 保存文件
    const filePath = join(uploadDir, uniqueFilename);
    const arrayBuffer = await file.arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);
    await writeFile(filePath, buffer);

    // 创建文件信息对象
    const fileInfo = {
      id: uniqueFilename, // 使用文件名作为唯一ID
      originalName: file.name,
      filename: uniqueFilename,
      size: file.size,
      type: file.type,
      uploadedAt: new Date().toISOString(),
      path: `/uploads/${uniqueFilename}`, // 用于前端访问的路径
      apiPath: `/api/files/${uniqueFilename}` // 用于API访问的路径
    };

    // 保存到文件管理数据
    try {
      const filesData = await readFilesData();
      filesData.files = filesData.files || [];
      filesData.files.push(fileInfo);
      await saveFilesData(filesData);
      console.log('文件信息已保存到文件管理:', fileInfo.originalName);
    } catch (error) {
      console.error('保存文件信息到管理系统失败:', error);
    }

    // 返回文件信息
    return NextResponse.json({
      success: true,
      file: fileInfo
    });
  } catch (error) {
    console.error('文件上传失败:', error);
    return NextResponse.json(
      { error: '文件上传失败' },
      { status: 500 }
    );
  }
}