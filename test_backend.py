#!/usr/bin/env python3
"""
测试后端API连接的脚本
"""
import requests
import json
import os

# 测试模式已在后端直接启用

def test_backend_connection():
    """测试后端基本连接"""
    try:
        print("🔍 测试后端连接...")
        
        # 测试根路径
        response = requests.get("http://127.0.0.1:8000/", timeout=10)
        print(f"✅ 后端根路径响应: {response.status_code} - {response.json()}")
        
        # 测试简单的POST请求
        print("\n🔍 测试API处理...")
        data = {
            'instruction': '你好，这是一个测试'
        }
        
        response = requests.post(
            "http://127.0.0.1:8000/api/process", 
            data=data,
            timeout=30
        )
        
        print(f"📤 请求状态: {response.status_code}")
        print(f"📥 响应内容: {response.text[:500]}...")
        
        if response.status_code == 200:
            result = response.json()
            print("✅ 后端处理成功!")
            print(f"📋 响应摘要: {result.get('response', 'None')[:100]}...")
        else:
            print(f"❌ 后端处理失败: {response.status_code}")
            
    except requests.exceptions.ConnectionError:
        print("❌ 无法连接到后端服务，请确保后端正在运行在 http://127.0.0.1:8000")
    except requests.exceptions.Timeout:
        print("⏰ 后端响应超时，可能是AI模型调用时间过长")
    except Exception as e:
        print(f"❌ 测试出错: {str(e)}")

if __name__ == "__main__":
    test_backend_connection()
