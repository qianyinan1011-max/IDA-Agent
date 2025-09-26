import { NextRequest, NextResponse } from 'next/server';

// 这里应该从同一个存储源获取数据
// 在实际应用中，应该使用数据库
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

// 获取单个对话
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: conversationId } = await params;
    const conversation = global.conversationsStore.find(c => c.id === conversationId);
    
    if (!conversation) {
      return NextResponse.json(
        { error: '对话不存在' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(conversation);
  } catch (error) {
    console.error('获取对话失败:', error);
    return NextResponse.json(
      { error: '获取对话失败' },
      { status: 500 }
    );
  }
}

// 删除对话
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: conversationId } = await params;
    const index = global.conversationsStore.findIndex(c => c.id === conversationId);
    
    if (index === -1) {
      return NextResponse.json(
        { error: '对话不存在' },
        { status: 404 }
      );
    }
    
    global.conversationsStore.splice(index, 1);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('删除对话失败:', error);
    return NextResponse.json(
      { error: '删除对话失败' },
      { status: 500 }
    );
  }
}

// 更新对话
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: conversationId } = await params;
    const body = await request.json();
    
    const conversation = global.conversationsStore.find(c => c.id === conversationId);
    if (!conversation) {
      return NextResponse.json(
        { error: '对话不存在' },
        { status: 404 }
      );
    }
    
    // 更新对话信息
    Object.assign(conversation, body, {
      updated_at: new Date().toISOString()
    });
    
    return NextResponse.json(conversation);
  } catch (error) {
    console.error('更新对话失败:', error);
    return NextResponse.json(
      { error: '更新对话失败' },
      { status: 500 }
    );
  }
}