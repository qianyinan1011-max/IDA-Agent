import { NextRequest, NextResponse } from 'next/server';

// 使用全局存储以便在不同API路由间共享数据
declare global {
  var conversationsStore: any[];
  var nextIdStore: number;
}

// 初始化全局存储
if (!global.conversationsStore) {
  global.conversationsStore = [];
}
if (!global.nextIdStore) {
  global.nextIdStore = 1;
}

// 获取对话列表
export async function GET() {
  try {
    // 自动清理空对话（没有消息或消息数量为0的对话）
    const validConversations = global.conversationsStore.filter(conversation => {
      const hasMessages = conversation.message_count > 0 || 
                         (conversation.messages && conversation.messages.length > 0);
      return hasMessages;
    });
    
    // 更新全局存储，移除空对话
    global.conversationsStore = validConversations;
    
    // 按更新时间倒序排列
    const sortedConversations = validConversations
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
    
    return NextResponse.json({
      conversations: sortedConversations
    });
  } catch (error) {
    console.error('获取对话列表失败:', error);
    return NextResponse.json(
      { error: '获取对话列表失败' },
      { status: 500 }
    );
  }
}

// 创建新对话
export async function POST() {
  try {
    const now = new Date().toISOString();
    const newConversation = {
      id: global.nextIdStore.toString(),
      title: "新提问",
      created_at: now,
      updated_at: now,
      message_count: 0,
      messages: [],
      currentFile: null // 初始时没有文件
    };
    
    global.conversationsStore.push(newConversation);
    global.nextIdStore++;
    
    return NextResponse.json(newConversation);
  } catch (error) {
    console.error('创建对话失败:', error);
    return NextResponse.json(
      { error: '创建对话失败' },
      { status: 500 }
    );
  }
}