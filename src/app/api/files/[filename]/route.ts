import { NextRequest, NextResponse } from 'next/server';
import { readFile, stat, writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

// 文件管理数据路径
const getFilesDataPath = () => join(process.cwd(), 'data', 'files_management.json');

// 读取文件管理数据
const readFilesData = async () => {
  try {
    const dataPath = getFilesDataPath();
    const data = await readFile(dataPath, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    return { files: [] };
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

// 文件下载API
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await params;
    const uploadDir = join(process.cwd(), 'public', 'uploads');
    const filePath = join(uploadDir, filename);
    
    console.log('文件下载请求:', { filename, uploadDir, filePath });

    // 检查文件是否存在
    try {
      const fileStats = await stat(filePath);
      const fileBuffer = await readFile(filePath);
      
      // 根据文件扩展名设置正确的Content-Type
      const ext = filename.split('.').pop()?.toLowerCase();
      let contentType = 'application/octet-stream';
      
      switch (ext) {
        case 'csv':
          contentType = 'text/csv';
          break;
        case 'xlsx':
        case 'xls':
          contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
          break;
        case 'json':
          contentType = 'application/json';
          break;
        case 'txt':
          contentType = 'text/plain';
          break;
      }

      console.log('文件下载成功:', { size: fileStats.size, contentType });

      return new NextResponse(fileBuffer, {
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Content-Length': fileStats.size.toString(),
        },
      });
    } catch (error) {
      console.error('文件不存在:', { filename, error: error.message });
      return NextResponse.json(
        { error: '文件不存在' },
        { status: 404 }
      );
    }
  } catch (error) {
    console.error('获取文件失败:', error);
    return NextResponse.json(
      { error: '获取文件失败' },
      { status: 500 }
    );
  }
}

// 删除文件
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await params;
    const uploadDir = join(process.cwd(), 'public', 'uploads');
    const filePath = join(uploadDir, filename);

    // 删除物理文件
    const fs = require('fs');
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log('物理文件删除成功:', filename);
    }

    // 从文件管理数据中删除记录
    try {
      const filesData = await readFilesData();
      filesData.files = filesData.files || [];
      const originalLength = filesData.files.length;
      
      // 过滤掉要删除的文件
      filesData.files = filesData.files.filter(file => file.filename !== filename);
      
      if (filesData.files.length < originalLength) {
        await saveFilesData(filesData);
        console.log('文件管理记录删除成功:', filename);
      }
    } catch (error) {
      console.error('删除文件管理记录失败:', error);
    }

    return NextResponse.json({ 
      success: true,
      message: '文件删除成功'
    });
  } catch (error) {
    console.error('删除文件失败:', error);
    return NextResponse.json(
      { error: '删除文件失败' },
      { status: 500 }
    );
  }
}