#!/usr/bin/env python3
"""
测试API Key是否有效
"""
import os
from openai import OpenAI

# 使用与后端相同的配置
os.environ['OPENAI_API_KEY'] = 'sk-STWXO2qwDG8ZgzbU69Ae6714232f4cE0Ba7929019d5bF9Bd'
os.environ['OPENAI_API_BASE'] = 'https://api.ganjiuwanshi.com/v1'

def test_openai_connection():
    try:
        print("🔍 测试OpenAI API连接...")
        
        client = OpenAI(
            api_key=os.environ['OPENAI_API_KEY'],
            base_url=os.environ['OPENAI_API_BASE']
        )
        
        print("📤 发送测试请求...")
        response = client.chat.completions.create(
            model="gpt-4o",
            messages=[{"role": "user", "content": "你好，请回复'测试成功'"}],
            max_tokens=50,
            timeout=10
        )
        
        print(f"✅ API调用成功!")
        print(f"📥 响应内容: {response.choices[0].message.content}")
        
    except Exception as e:
        print(f"❌ API调用失败: {str(e)}")
        if "timeout" in str(e).lower():
            print("⏰ 可能是网络超时问题")
        elif "unauthorized" in str(e).lower():
            print("🔑 可能是API Key无效")
        elif "not found" in str(e).lower():
            print("🔗 可能是API地址错误")

if __name__ == "__main__":
    test_openai_connection()
