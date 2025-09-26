#!/usr/bin/env python3
"""
测试文件上传和保存功能
"""
import requests
import io
import os

def test_file_upload():
    """测试文件上传到前端API"""
    try:
        print("🔍 测试文件上传功能...")
        
        # 创建一个测试CSV文件
        test_csv_content = """name,age,city
张三,25,北京
李四,30,上海
王五,28,广州"""
        
        # 模拟文件上传
        files = {
            'file': ('test_data.csv', io.StringIO(test_csv_content), 'text/csv')
        }
        
        print("📤 上传测试文件到前端API...")
        response = requests.post('http://localhost:3000/api/files', files=files, timeout=10)
        
        if response.status_code == 200:
            result = response.json()
            print("✅ 文件上传成功!")
            print(f"📋 文件信息: {result}")
            
            # 测试文件下载
            if 'file' in result and 'apiPath' in result['file']:
                api_path = result['file']['apiPath']
                print(f"📥 测试文件下载: {api_path}")
                
                download_response = requests.get(f'http://localhost:3000{api_path}', timeout=10)
                if download_response.status_code == 200:
                    print("✅ 文件下载成功!")
                    print(f"📄 文件内容预览: {download_response.text[:100]}...")
                else:
                    print(f"❌ 文件下载失败: {download_response.status_code}")
            
            return result
        else:
            print(f"❌ 文件上传失败: {response.status_code}")
            print(f"错误信息: {response.text}")
            return None
            
    except requests.exceptions.ConnectionError:
        print("❌ 无法连接到前端服务，请确保前端正在运行在 http://localhost:3000")
    except Exception as e:
        print(f"❌ 测试失败: {str(e)}")
    
    return None

def test_conversation_with_file():
    """测试带文件的对话创建"""
    try:
        print("\n🔍 测试对话中的文件保存...")
        
        # 首先创建一个新对话
        print("📝 创建新对话...")
        response = requests.post('http://localhost:3000/api/conversations', timeout=10)
        
        if response.status_code == 200:
            conversation = response.json()
            conversation_id = conversation['id']
            print(f"✅ 对话创建成功: {conversation_id}")
            
            # 创建测试文件
            test_csv_content = """产品,销量,价格
苹果,100,5.5
香蕉,80,3.2
橙子,120,4.8"""
            
            # 发送带文件的消息
            print("📤 发送带文件的消息...")
            form_data = {
                'instruction': '请分析这个销售数据'
            }
            files = {
                'file': ('sales_data.csv', test_csv_content, 'text/csv')
            }
            
            message_response = requests.post(
                f'http://localhost:3000/api/conversations/{conversation_id}/messages',
                data=form_data,
                files=files,
                timeout=30
            )
            
            if message_response.status_code == 200:
                result = message_response.json()
                print("✅ 消息发送成功!")
                
                # 检查对话是否保存了文件信息
                conv_response = requests.get(f'http://localhost:3000/api/conversations/{conversation_id}', timeout=10)
                if conv_response.status_code == 200:
                    conv_data = conv_response.json()
                    if 'currentFile' in conv_data and conv_data['currentFile']:
                        print("✅ 对话中保存了文件信息!")
                        print(f"📋 文件信息: {conv_data['currentFile']}")
                        
                        # 测试文件路径是否有效
                        if 'apiPath' in conv_data['currentFile']:
                            file_path = conv_data['currentFile']['apiPath']
                            file_test = requests.get(f'http://localhost:3000{file_path}', timeout=10)
                            if file_test.status_code == 200:
                                print("✅ 保存的文件路径有效，可以下载!")
                            else:
                                print("❌ 保存的文件路径无效")
                    else:
                        print("❌ 对话中没有保存文件信息")
                
                return conversation_id
            else:
                print(f"❌ 消息发送失败: {message_response.status_code}")
                print(f"错误信息: {message_response.text}")
        else:
            print(f"❌ 对话创建失败: {response.status_code}")
            
    except Exception as e:
        print(f"❌ 测试失败: {str(e)}")
    
    return None

if __name__ == "__main__":
    # 测试文件上传API
    upload_result = test_file_upload()
    
    # 测试对话中的文件保存
    conversation_id = test_conversation_with_file()
    
    if upload_result and conversation_id:
        print("\n🎉 所有测试通过！文件上传和保存功能正常工作。")
    else:
        print("\n⚠️ 部分测试失败，请检查前端服务状态。")
