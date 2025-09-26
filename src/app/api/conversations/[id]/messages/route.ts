import { NextRequest, NextResponse } from 'next/server';

// 发送消息到特定对话
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: conversationId } = await params;
    const formData = await request.formData();
    const instruction = formData.get('instruction') as string;
    const file = formData.get('file') as File | null;

    if (!instruction) {
      return NextResponse.json({ error: '指令不能为空' }, { status: 400 });
    }

    // 找到对应的对话，如果不存在则创建新对话
    let conversation = global.conversationsStore?.find(c => c.id === conversationId);
    if (!conversation) {
      // 对话不存在（可能被自动清理），创建新对话
      const now = new Date().toISOString();
      conversation = {
        id: conversationId, // 使用原来的ID保持一致性
        title: "新提问",
        created_at: now,
        updated_at: now,
        message_count: 0,
        messages: [],
        currentFile: null
      };
      
      // 添加到存储中
      if (!global.conversationsStore) {
        global.conversationsStore = [];
      }
      global.conversationsStore.push(conversation);
    }

    // 处理文件逻辑：如果上传了新文件，先保存到文件系统，然后更新对话的当前文件
    let fileToUse = null;
    if (file) {
      // 先保存文件到文件系统
      try {
        const fileFormData = new FormData();
        fileFormData.append('file', file);
        
        const uploadResponse = await fetch(`${process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : ''}/api/files`, {
          method: 'POST',
          body: fileFormData,
        });
        
        if (!uploadResponse.ok) {
          throw new Error('文件保存失败');
        }
        
        const uploadResult = await uploadResponse.json();
        
        // 用户上传了新文件，更新对话的当前文件信息，包括保存的文件路径
        conversation.currentFile = {
          name: file.name,
          size: file.size,
          type: file.type,
          uploadedAt: new Date().toISOString(),
          savedFilename: uploadResult.file.filename, // 保存的文件名
          apiPath: uploadResult.file.apiPath // API访问路径
        };
        fileToUse = file;
      } catch (error) {
        console.error('保存文件失败:', error);
        return NextResponse.json({
          error: '文件保存失败，请重试。',
        }, { status: 500 });
      }
    } else if (conversation.currentFile) {
      // 没有上传新文件，但对话中有保存的文件信息
      // 尝试从文件系统中恢复文件
      if (conversation.currentFile.savedFilename && conversation.currentFile.apiPath) {
        try {
          // 从保存的路径获取文件
          const fileResponse = await fetch(`${process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : ''}${conversation.currentFile.apiPath}`);
          
          if (fileResponse.ok) {
            // 文件存在，创建一个新的File对象供后续使用
            const fileBlob = await fileResponse.blob();
            const restoredFile = new File([fileBlob], conversation.currentFile.name, { 
              type: conversation.currentFile.type 
            });
            fileToUse = restoredFile;
          } else {
            // 文件不存在，要求重新上传
            return NextResponse.json({
              error: `文件 "${conversation.currentFile.name}" 已丢失，请重新上传文件来继续对话。`,
              requiresFile: true,
              expectedFile: conversation.currentFile
            }, { status: 400 });
          }
        } catch (error) {
          console.error('恢复文件失败:', error);
          return NextResponse.json({
            error: `无法恢复文件 "${conversation.currentFile.name}"，请重新上传文件来继续对话。`,
            requiresFile: true,
            expectedFile: conversation.currentFile
          }, { status: 400 });
        }
      } else {
        // 旧版本数据，没有保存路径信息，要求重新上传
        return NextResponse.json({
          error: `请重新上传文件 "${conversation.currentFile.name}" 或上传新文件来继续对话。`,
          requiresFile: true,
          expectedFile: conversation.currentFile
        }, { status: 400 });
      }
    } else {
      // 没有文件也没有历史文件信息，可以进行一般对话
      // 但如果用户要求数据分析，应该提示上传文件
      if (instruction.includes('分析') || instruction.includes('数据') || instruction.includes('图表')) {
        return NextResponse.json({
          error: "请上传数据文件以进行分析。",
          requiresFile: true
        }, { status: 400 });
      }
    }

    // 创建新的FormData发送到Python后端
    const newFormData = new FormData();
    newFormData.append('instruction', instruction);
    
    if (fileToUse) {
      const fileBlob = new Blob([await fileToUse.arrayBuffer()], { type: fileToUse.type });
      newFormData.append('file', fileBlob, fileToUse.name);
    }

    // 发送请求到Python后端
    const PYTHON_API_URL = 'http://127.0.0.1:8000/api/process';
    console.log('发送请求到Python后端:', PYTHON_API_URL);
    console.log('请求内容:', {
      instruction,
      hasFile: !!fileToUse,
      fileName: fileToUse?.name
    });
    
    const response = await fetch(PYTHON_API_URL, {
      method: 'POST',
      body: newFormData,
    });
    
    console.log('Python后端响应状态:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json(
        { error: `Python后端错误: ${errorText}` },
        { status: response.status }
      );
    }

    const result = await response.json();

    // 更新对话信息
    conversation.message_count += 2; // 用户消息 + AI回复
    conversation.updated_at = new Date().toISOString();
    
    // 如果这是第一条消息，根据内容生成标题
    if (conversation.message_count === 2 && conversation.title === '新提问') {
      const truncatedInstruction = instruction.length > 20 
        ? instruction.substring(0, 20) + '...' 
        : instruction;
      conversation.title = truncatedInstruction;
    }

    // 保存消息到对话历史（可选）
    if (!conversation.messages) {
      conversation.messages = [];
    }
    
    const userMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: instruction,
      timestamp: new Date().toISOString(),
      file: file ? {
        name: file.name,
        size: file.size,
        type: file.type
      } : undefined
    };

    const assistantMessage = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: result.response || result.message || "分析完成",
      timestamp: new Date().toISOString(),
      code: result.code,
      result: result.result,
      error: result.error,
      thinking: result.thinking,
      chart_data: result.chart_data,
      chart_data_list: result.chart_data_list,
      execution_result: result.execution_result
    };

    conversation.messages.push(userMessage, assistantMessage);

    return NextResponse.json({
      ...result,
      conversation: {
        id: conversation.id,
        title: conversation.title,
        created_at: conversation.created_at,
        updated_at: conversation.updated_at,
        message_count: conversation.message_count,
        messages: conversation.messages
      }
    });
  } catch (error) {
    console.error('处理消息失败:', error);
    return NextResponse.json(
      { error: `处理消息失败: ${error}` },
      { status: 500 }
    );
  }
}