from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
import os
from typing import Optional
import tempfile
from .langgraph_workflow import process_query
import time

app = FastAPI()

# 配置CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 在生产环境中应该限制为特定域名
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {"message": "DAagent API is running"}

@app.post("/api/process")
async def process_request(
    instruction: str = Form(...),
    file: Optional[UploadFile] = File(None)
):
    print(f"📥 收到请求: instruction='{instruction[:50]}...', file={file.filename if file else None}")
    import time
    start_time = time.time()
    file_path = None
    
    # 如果上传了文件，保存到项目 data/ 目录
    if file:
        try:
            # 确保 data 目录存在（项目根目录下）
            base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
            data_dir = os.path.join(base_dir, 'data')
            os.makedirs(data_dir, exist_ok=True)

            # 生成保存文件名，避免覆盖
            original_name = os.path.basename(file.filename)
            name, ext = os.path.splitext(original_name)
            timestamp = int(time.time())
            safe_name = f"{name}_{timestamp}{ext}"
            file_path = os.path.join(data_dir, safe_name)

            # 写入上传内容
            content = await file.read()
            with open(file_path, 'wb') as f:
                f.write(content)
        except Exception as e:
            return {"error": f"文件处理错误: {str(e)}"}
    
    # 调用LangGraph工作流处理请求
    try:
        print("🚀 开始调用LangGraph工作流...")
        result = process_query(instruction, file_path)
        
        processing_time = time.time() - start_time
        print(f"✅ LangGraph处理完成，耗时: {processing_time:.2f}秒")
        print(f"📤 返回结果类型: {type(result)}, 包含键: {list(result.keys()) if isinstance(result, dict) else 'Not dict'}")
        
        # 检查result中是否包含错误信息，并确保正确传递
        if "error" in result or "error_type" in result:
            print(f"⚠️ 返回结果包含错误: {result.get('error', 'Unknown')}")
            return result
        
        print(f"📋 响应摘要: {str(result.get('response', 'None'))[:100]}...")
        return result
    except Exception as e:
        processing_time = time.time() - start_time
        print(f"❌ 处理出错，耗时: {processing_time:.2f}秒, 错误: {str(e)}")
        
        # 检查是否是token长度相关的错误
        error_message = str(e).lower()
        if any(keyword in error_message for keyword in [
            'token', 'context', 'length', 'limit', 'maximum', 'exceeded', 
            'too long', 'context_length_exceeded', '上下文长度', 'max_tokens'
        ]):
            print("🔄 检测到token限制错误")
            return {
                "response": "不好意思，生成内容过长，请选择更优化的表述方式",
                "error": "token_limit_exceeded",
                "error_type": "token_limit"
            }
        
        return {
            "response": "处理请求时出现问题，请稍后重试",
            "error": str(e),
            "error_type": "processing_error"
        }